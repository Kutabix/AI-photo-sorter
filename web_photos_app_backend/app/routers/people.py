import io
import os
import asyncio
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse, FileResponse 
from sqlalchemy.ext.asyncio import AsyncSession 
from sqlalchemy import select, func
from PIL import Image

from app.db.dependencies import get_db
from app.models import Person, Face, Photo, User
from app.auth import get_current_user 
from app.schemas.people import PersonList, PersonPhoto

router = APIRouter(prefix="/people", tags=["people"])

def crop_face_sync(file_path: str, coords: dict) -> io.BytesIO:
    try:
        img = Image.open(file_path)
        
        face_width = coords['right'] - coords['left']
        margin = int(face_width * 0.6) # Margines 60%

        top = max(0, coords['top'] - margin)
        bottom = min(img.height, coords['bottom'] + margin)
        left = max(0, coords['left'] - margin)
        right = min(img.width, coords['right'] + margin)
        
        face_crop = img.crop((left, top, right, bottom))
        
        if face_crop.mode in ("RGBA", "LA", "P"):
            face_crop = face_crop.convert("RGB")
        
        img_io = io.BytesIO()
        face_crop.save(img_io, 'JPEG', quality=85)
        img_io.seek(0)
        return img_io
    except Exception as e:
        print(f"Error in crop_face_sync: {e}")
        return None


@router.get("/", response_model=List[PersonList])
async def get_my_people(
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    stmt = (
        select(Person.id, Person.name, func.count(Face.id).label("face_count"))
        .join(Face, Face.person_id == Person.id)
        .join(Photo, Face.photo_id == Photo.id)
        .where(Photo.user_id == current_user.id) 
        .group_by(Person.id)
        .order_by(func.count(Face.id).desc())
    )
    result = await db.execute(stmt)
    people = result.all()

    response = []

    for person in people:
        response.append({
            "id": person.id,
            "name": person.name,
            "count": person.face_count,
            "thumbnail_url": f"http://localhost:8000/people/{person.id}/thumbnail"
        })
    return response

@router.get("/{person_id}/thumbnail")
async def get_person_thumbnail(
    person_id: int, 
    token: str, 
    db: AsyncSession = Depends(get_db) 
):
    try:
        current_user = await get_current_user(token=token, db=db)
    except Exception:
         raise HTTPException(status_code=401, detail="Invalid token")

    stmt = (
        select(Face, Photo)
        .join(Photo)
        .where(Face.person_id == person_id)
        .where(Photo.user_id == current_user.id)
        .limit(1)
    )
    result = await db.execute(stmt)
    record = result.first()
    
    if not record:
        raise HTTPException(status_code=404, detail="Face not found")

    face, photo = record
    
    if not os.path.exists(photo.file_path):
         raise HTTPException(status_code=404, detail="Image file missing")

    coords = {
        'top': face.location_top,
        'bottom': face.location_bottom,
        'left': face.location_left,
        'right': face.location_right
    }

    loop = asyncio.get_event_loop()
    img_io = await loop.run_in_executor(None, crop_face_sync, photo.file_path, coords)

    if img_io is None:
        raise HTTPException(status_code=500, detail="Error processing image")

    return StreamingResponse(
        img_io, 
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=3600"} 
    )


@router.get("/{person_id}/photos", response_model=List[PersonPhoto]) 
async def get_person_photos(
    person_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt = (
        select(Photo)
        .join(Face, Face.photo_id == Photo.id)
        .where(Face.person_id == person_id)
        .where(Photo.user_id == current_user.id)
        .distinct()
    )
       
    result = await db.execute(stmt)
    photos = result.scalars().all()
    
    BACKEND_URL = "http://localhost:8000"

    return [
        {
            "id": p.id,
            "url": f"{BACKEND_URL}/people/photo/{p.id}/view", 
            "uploaded_at": p.uploaded_at, 
            "taken_at": p.taken_at,
            "ai_tags": p.ai_tags
        } 
        for p in photos
    ]

@router.get("/photo/{photo_id}/view")
async def serve_photo_file(
    photo_id: str, 
    token: str,
    db: AsyncSession = Depends(get_db)
):
    try:
        current_user = await get_current_user(token=token, db=db) 
    except Exception:
         raise HTTPException(status_code=401, detail="Invalid token")

    result = await db.execute(
        select(Photo)
        .where(Photo.id == photo_id)
        .where(Photo.user_id == current_user.id)
    )
    photo = result.scalars().first()
    
    if not photo or not os.path.exists(photo.file_path):
        raise HTTPException(status_code=404, detail="Photo not found")
    
    return FileResponse(
        path=photo.file_path,
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=3600"} 
    )