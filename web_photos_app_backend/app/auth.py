from fastapi import Depends, HTTPException, status, Query 
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from sqlalchemy.future import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db.dependencies import get_db
from app import models

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

async def verify_token_data(token: str, db: AsyncSession) -> models.User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Nie można zweryfikować poświadczeń",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        username: str = payload.get("sub")
        user_id: str = payload.get("user_id") 

        if username is None or user_id is None:
            raise credentials_exception

        query = select(models.User).filter(models.User.id == user_id)
        result = await db.execute(query)
        user = result.scalars().first()

        if user is None:
            raise credentials_exception

        return user

    except JWTError:
        raise credentials_exception


async def get_current_user(
    token: str = Depends(oauth2_scheme), 
    db: AsyncSession = Depends(get_db) 
) -> models.User:
    return await verify_token_data(token, db)


async def get_current_user_from_token(
    token: str = Query(...), 
    db: AsyncSession = Depends(get_db)
) -> models.User:
    return await verify_token_data(token, db)