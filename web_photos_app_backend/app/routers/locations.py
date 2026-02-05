import os
from datetime import datetime
from urllib.parse import unquote
from uuid import UUID
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse  
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, cast, String 
from sqlalchemy.orm import selectinload

from app.db.dependencies import get_db
from app.models import Photo, User
from app.auth import get_current_user  
from app.schemas.location import LocationGroup, LocationsResponse
from app.schemas.photo import PhotoResponse

router = APIRouter(prefix="/locations", tags=["Locations"])

@router.get("/", response_model=LocationsResponse)
async def get_locations(
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(get_current_user) 
):
    stmt = (
        select(
            Photo.city,
            Photo.country,
            func.count(Photo.id).label("count"),
            func.max(cast(Photo.id, String)).label("cover_photo_id")
        )
        .where(Photo.city.isnot(None)) 
        .where(Photo.user_id == current_user.id) 
        .group_by(Photo.city, Photo.country)
        .order_by(func.count(Photo.id).desc()) 
    )

    result = await db.execute(stmt)
    rows = result.all()

    items = []
    for row in rows:
        items.append(LocationGroup(
            city=row.city,
            country=row.country,
            count=row.count,
            cover_photo_id=str(row.cover_photo_id) 
        ))

    return LocationsResponse(items=items, total=len(items))


@router.get("/photo/{photo_id}/view")
async def serve_location_photo(
    photo_id: UUID,
    token: str,
    db: AsyncSession = Depends(get_db)
):
    try:
        user = await get_current_user(token=token, db=db)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    result = await db.execute(
        select(Photo).where(Photo.id == photo_id).where(Photo.user_id == user.id)
    )
    photo = result.scalars().first()
    
    if not photo or not os.path.exists(photo.file_path):
        raise HTTPException(status_code=404, detail="Photo not found")

    return FileResponse(
        path=photo.file_path, 
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=3600"}
    )

@router.get("/{city_name}/photos", response_model=List[PhotoResponse])
async def get_photos_by_city(
    city_name: str, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user) 
):
    decoded_city = unquote(city_name)
    effective_date = func.coalesce(Photo.taken_at, Photo.uploaded_at)

    stmt = (
        select(Photo)
        .where(func.lower(Photo.city) == decoded_city.lower())
        .where(Photo.user_id == current_user.id) 
        .options(selectinload(Photo.albums))
        .order_by(effective_date.desc())
    )
    
    result = await db.execute(stmt)
    photos = result.scalars().all()
    
    response_list = []
    
    for p in photos:
        dynamic_url = f"http://localhost:8000/locations/photo/{p.id}/view"
        
        photo_data = {
            "id": p.id,
            "url": dynamic_url,  
            "title": p.title if getattr(p, "title", None) else "",
            "width": getattr(p, "width", 0),
            "height": getattr(p, "height", 0),
        
            "ai_tags": p.ai_tags,  
            "tags": p.ai_tags,    
            "taken_at": p.taken_at,
            "uploadedAt": getattr(p, "uploaded_at", datetime.now()),
            "city": p.city,
            "country": p.country,
            "status": getattr(p, "status", "ready"),
            "albums": p.albums
        }
        
        response_list.append(photo_data)

    return response_list