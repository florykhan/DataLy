from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from urllib.parse import quote

from app.schemas.user import UserRegister, UserLogin, UserResponse
from app.core.security import hash_password, verify_password, create_access_token
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.db.session import get_db
from app.config import settings
from app.services.oauth_service import (
    OAUTH_STATE_MAX_AGE_SECONDS,
    OAUTH_STATE_COOKIE,
    validate_oauth_state,
    complete_oath_login,
    create_oauth_state,
    build_auth_url,
)

router = APIRouter()

@router.post("/register", response_model=UserResponse)
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    email = user_data.email.lower()
    existing_user = db.query(User).filter(User.email == email).first()
    print(user_data.username)

    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    new_user = User(
        email=email,
        username=user_data.username,
        hashed_psw=hash_password(user_data.password),
        is_email_verified=False,
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return new_user


@router.post("/login")
def login(user_data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == user_data.email).first()
    print(user_data.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username")
    
    if not verify_password(user_data.password, user.hashed_psw):
        raise HTTPException(status_code=401, detail="Invalid password")
    
    access_token = create_access_token(
        data={
            "user_id": str(user.id),
            "username": user.username
        }
    )

    return {
        "message": "Login successful",
        "access_token": access_token,
        "token_type": "bearer"
    }


@router.post("/token")
def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.username == form_data.username).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    if not verify_password(form_data.password, user.hashed_psw):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    access_token = create_access_token(
        data={
            "user_id": str(user.id),
            "username": user.username
        }
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
    }

@router.get("/oauth/{provider}")
def oauth_start(provider: str):
    state_token = create_oauth_state(provider)
    authorization_url = build_auth_url(provider, state_token)

    response = RedirectResponse(authorization_url, status_code=status.HTTP_302_FOUND)
    response.set_cookie(
        OAUTH_STATE_COOKIE,
        state_token,
        max_age=OAUTH_STATE_MAX_AGE_SECONDS,
        httponly=True,
        secure=settings.OAUTH_COOKIE_SECURE,
        samesite="lax",
        path="/auth/oauth"
    )

    return response


@router.get("/oauth/{provider}/callback")
def oauth_callback(
    provider: str,
    request: Request,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    db: Session = Depends(get_db),
):
    frontend_url = settings.FRONTEND_URL.rstrip("/")

    try:
        if error:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=error
            )
        
        if not code:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="OAuth code is missing"
            )
        
        validate_oauth_state(
            provider=provider,
            state=state,
            cookie_state=request.cookies.get(OAUTH_STATE_COOKIE)
        )

        access_token = complete_oath_login(provider, code, db)
        redirect_url = f"{frontend_url}/oauth/callback#token={quote(access_token)}"

    except HTTPException as err:
        redirect_url = f"{frontend_url}/login?oauth_error={quote(str(err.detail))}"

    response = RedirectResponse(redirect_url, status_code=status.HTTP_303_SEE_OTHER)
    response.delete_cookie(OAUTH_STATE_COOKIE, path="/auth/oauth")

    return response