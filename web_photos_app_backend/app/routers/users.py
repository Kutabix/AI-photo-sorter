from fastapi import APIRouter, Depends, HTTPException, status
from datetime import timedelta
from fastapi.security import OAuth2PasswordRequestForm

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.db.dependencies import get_db
from app import models
from app.schemas import user as user_schema 
from app.security import get_password_hash, verify_password, create_access_token
from app.auth import get_current_user 
from app.config import settings
from app.schemas.user import Token

router = APIRouter(
    tags=["Authentication"]
)


@router.post("/register", response_model=Token)
async def register_user(
    user_in: user_schema.UserCreate,
    db: AsyncSession = Depends(get_db)
):
    query_email = select(models.User).filter(models.User.email == user_in.email)
    result_email = await db.execute(query_email)
    if result_email.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email already exists"
        )

    query_username = select(models.User).filter(models.User.username == user_in.username)
    result_username = await db.execute(query_username)
    if result_username.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this username already exists"
        )

    hashed_password = get_password_hash(user_in.password)

    db_user = models.User(
        email=user_in.email,
        username=user_in.username,
        hashed_password=hashed_password,
    )

    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)

    # 4. Generowanie tokena
    token_data = {"sub": db_user.username, "user_id": str(db_user.id)}
    access_token = create_access_token(data=token_data)
    
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/token", response_model=user_schema.Token)
async def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db) 
):
    query = select(models.User).filter(models.User.username == form_data.username)
    result = await db.execute(query)
    user = result.scalars().first()
    
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Niepoprawna nazwa użytkownika lub hasło",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username, "user_id": str(user.id)},
        expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/users/me", response_model=user_schema.User)
async def read_users_me(
    current_user: models.User = Depends(get_current_user)
):
    return current_user