from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import re
import secrets
from urllib.parse import urlencode

import httpx
from fastapi import HTTPException, status
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.config import settings
from app.core.security import create_access_token, hash_password
from app.models.user import User

OAUTH_STATE_COOKIE = "dataly_oauth_state"
OAUTH_STATE_MAX_AGE_SECONDS = 600

@dataclass(frozen=True)
class OAuthProviderConfig:
    auth_url: str
    token_url: str
    userinfo_url: str
    scope: str
    client_id: str | None
    client_secret: str | None
    redirect_uri: str

@dataclass(frozen=True)
class OAuthProfile:
    provider: str
    provider_user_id: str
    email: str
    name: str
    email_verified: bool

def get_provider_config(provider: str):
    if provider == "google":
        return OAuthProviderConfig(
            auth_url="https://accounts.google.com/o/oauth2/v2/auth",
            token_url="https://oauth2.googleapis.com/token",
            userinfo_url="https://openidconnect.googleapis.com/v1/userinfo",
            scope="openid email profile",
            client_id=settings.GOOGLE_CLIENT_ID,
            client_secret=settings.GOOGLE_CLIENT_SECRET,
            redirect_uri=settings.GOOGLE_REDIRECT_URI,
        )
    
    if provider == "github":
        return OAuthProviderConfig(
            auth_url="https://github.com/login/oauth/authorize",
            token_url="https://github.com/login/oauth/access_token",
            userinfo_url="https://api.github.com/user",
            scope="read:user user:email",
            client_id=settings.GITHUB_CLIENT_ID,
            client_secret=settings.GITHUB_CLIENT_SECRET,
            redirect_uri=settings.GITHUB_REDIRECT_URI,
        )
    
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Unsupported OAuth provider"
    )

def create_oauth_state(provider: str):
    get_provider_config(provider)

    payload = {
        "provider": provider,
        "nonce": secrets.token_urlsafe(24),
        "exp": datetime.now(timezone.utc) + timedelta(seconds=OAUTH_STATE_MAX_AGE_SECONDS)
    }

    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def validate_oauth_state(provider: str, state: str | None, cookie_state: str | None):
    if not state or not cookie_state or state != cookie_state:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OAuth state"
        )
    
    try:
        payload = jwt.decode(cookie_state, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OAuth state"
        ) from exc
    
    if payload.get("provider") != provider:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OAuth provider state"
        )
    
def build_auth_url(provider: str, state: str):
    config = get_provider_config(provider)

    if not config.client_id or not config.client_secret:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"{provider.capitalize()} OAuth is not configured"
        )
    
    params = {
        "client_id": config.client_id,
        "redirect_uri": config.redirect_uri,
        "response_type": "code",
        "scope": config.scope,
        "state": state,
    }

    if provider == "google":
        params["prompt"] = "select_account"

    return f"{config.auth_url}?{urlencode(params)}"

def complete_oath_login(provider: str, code: str, db: Session):
    config = get_provider_config(provider)
    provider_token = _exchange_code(config, code)
    profile = _fetch_profile(provider, config, provider_token)

    if not profile.email_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{provider.capitalize()} account email is not verified"
        )
    
    user = _get_or_create_user(db, profile)

    return create_access_token(
        data= {
            "user_id": str(user.id),
            "username": user.username
        }
    )

def _exchange_code(config: OAuthProviderConfig, code: str):
    try:
        with httpx.Client(timeout=10.0) as client:
            response = client.post(
                config.token_url,
                data={
                    "client_id": config.client_id,
                    "client_secret": config.client_secret,
                    "code": code,
                    "grant_type": "authorization_code",
                    "redirect_uri": config.redirect_uri,
                },
                headers={"Accept": "application/json"}
            )
            response.raise_for_status()
        
    except httpx.HTTPError as err:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="OAuth token exchange failed"
        ) from err
    
    data = response.json()
    access_token = data.get("access_token")

    if not access_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OAuth access token is missing"
        )
    return access_token

def _fetch_profile(provider: str, config: OAuthProviderConfig, access_token: str):
    if provider == "google":
        return _fetch_google_profile(config, access_token)
    
    if provider == "github":
        return _fetch_github_profile(config, access_token)
    
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Unsupported OAuth provider"
    )

def _fetch_google_profile(config: OAuthProviderConfig, access_token: str):
    try:
        with httpx.Client(timeout=10.0) as client:
            response = client.get(
                config.userinfo_url,
                headers={"Authorization": f"Bearer {access_token}"}
            )
            response.raise_for_status()
    
    except httpx.HTTPError as err:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to fetch Google user profile"
        ) from err
    
    data = response.json()
    email = data.get("email")

    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google account has no email"
        )
    
    return OAuthProfile(
        provider="google",
        provider_user_id=str(data.get("sub")),
        email=email.lower(),
        name=data.get("name") or email.split("@")[0],
        email_verified=bool(data.get("email_verified"))
    )

def _fetch_github_profile(config: OAuthProviderConfig, access_token: str):
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Accept": "application/vnd.github+json"
    }

    try:
        with httpx.Client(timeout=10.0) as client:
            user_response = client.get(config.userinfo_url, headers=headers)
            user_response.raise_for_status()

            emails_response = client.get("https://api.github.com/user/emails", headers=headers)
            emails_response.raise_for_status()

    except httpx.HTTPError as err:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="GitHub profile request failed"
        ) from err
    
    user_data = user_response.json()
    emails = emails_response.json()

    verified_email = next(
        (
            item["email"]
            for item in emails
            if item.get("primary") and item.get("verified") and item.get("email")
        ), None
    )

    if not verified_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="GitHub account has no verified email"
        )
    
    return OAuthProfile(
        provider="github",
        provider_user_id=str(user_data.get("id")),
        email=verified_email.lower(),
        name=user_data.get("name") or user_data.get("login") or verified_email.split("@")[0],
        email_verified=True
    )

def _get_or_create_user(db: Session, profile: OAuthProfile):
    user = db.query(User).filter(User.email == profile.email).first()

    if user:
        if profile.email_verified and not user.is_email_verified:
            user.is_email_verified = True
            db.commit()
            db.refresh(user)
        
        return user
    
    user = User(
        username=_unique_username(db, profile.name or profile.email.split("@")[0]),
        email=profile.email,
        hashed_psw=hash_password(secrets.token_urlsafe(32)),
        is_email_verified=profile.email_verified
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user

def _unique_username(db: Session, value: str):
    base = re.sub(r"[^a-zA-Z0-9_]+", "_", value.strip()).strip("_").lower()
    base = (base or "user")[:40]

    username = base
    suffix = 1

    while db.query(User.id).filter(User.username == username).first():
        suffix += 1
        username = f"{base}_{suffix}"

    return username