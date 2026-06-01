from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.schemas.user import UserRegister, UserLogin, UserResponse
from app.core.security import hash_password, verify_password, create_access_token
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.db.session import get_db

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