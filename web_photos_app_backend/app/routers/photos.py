import asyncio
from datetime import date, datetime, timezone
from typing import List, Optional
from uuid import UUID
import os
import io
import time

from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status, BackgroundTasks
from fastapi.responses import StreamingResponse, FileResponse 
import imagehash
from pydantic import BaseModel
from sqlalchemy import String, cast, extract, func, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.db.dependencies import get_db
from app import models
from app.schemas import photo as photo_schema
from app.services.storage import save_upload_file_simple
from app.auth import get_current_user
from app.services.tags import process_tags_in_background

from app.services.face_detection import process_faces_in_photo
from app.services.location import process_location_and_metadata
from PIL import Image, ImageOps
from sqlalchemy.orm import selectinload

from fastapi.security import OAuth2PasswordBearer

from app.utils.image_utils import calculate_phash, create_thumbnail_bytes
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")
# ------------------------

router = APIRouter(prefix="/photos", tags=["photos"])


faces_semaphore = asyncio.Semaphore(1)
tags_semaphore = asyncio.Semaphore(2)
metadata_semaphore = asyncio.Semaphore(10)

async def task_process_metadata(photo_id: int, file_path: str):
    async with metadata_semaphore:
        try:
            await process_location_and_metadata(photo_id, file_path)
        except Exception as e:
            print(f"[{photo_id}] Metadata error: {e}")

async def task_process_tags(photo_id: int, file_path: str):
    async with tags_semaphore:
        try:
            await process_tags_in_background(photo_id, file_path)
        except Exception as e:
            print(f"[{photo_id}] Tags error: {e}")

async def task_process_faces(photo_id: int, file_path: str):
    async with faces_semaphore:
        try:
            await process_faces_in_photo(photo_id, file_path)
        except Exception as e:
            print(f"[{photo_id}] Faces error: {e}")


@router.post("/upload", response_model=List[photo_schema.PhotoResponse])
async def upload_photos(
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    saved_photos_db = []
    
    for file in files:
        if not file.content_type.startswith("image/"):
            continue
        try:
            file_content = await file.read()
            img_hash = calculate_phash(file_content)
            await file.seek(0)
            
            metadata = await save_upload_file_simple(file, str(current_user.id))
            
            new_photo = models.Photo(
                user_id=current_user.id,
                file_path=metadata["file_path"],
                original_filename=file.filename,
                file_size_bytes=metadata["file_size_bytes"],
                mime_type=metadata["mime_type"],
                width=0, height=0, image_hash=img_hash, 
                taken_at=None, processing_status="PENDING", ai_tags=[] 
            )
            db.add(new_photo)
            saved_photos_db.append(new_photo)
        except Exception:
            continue

    if saved_photos_db:
        await db.commit()
        
        response_list = []
        
        for photo in saved_photos_db:
            await db.refresh(photo)
            
            web_url = f"http://localhost:8000/photos/{photo.id}/view"
            resp = photo_schema.PhotoResponse(
                id=photo.id,
                url=web_url,
                title=photo.original_filename,
                width=0, height=0, tags=[],
                uploadedAt=datetime.now(timezone.utc), 
                status="PENDING"
            )
            response_list.append(resp)

        for photo in saved_photos_db:
            background_tasks.add_task(task_process_metadata, photo.id, photo.file_path)

        for photo in saved_photos_db:
            background_tasks.add_task(task_process_tags, photo.id, photo.file_path)

        for photo in saved_photos_db:
            background_tasks.add_task(task_process_faces, photo.id, photo.file_path)
            
        return response_list
    
    else:
        return []
    

@router.get("/", response_model=List[photo_schema.PhotoResponse])
async def get_photos(
    skip: int = 0,    
    limit: int = 20,  
    search: Optional[str] = None,
    sort_order: str = "desc",
    sort_by: str = "uploaded_at", 
    only_favorites: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = select(models.Photo).filter(models.Photo.user_id == current_user.id)
    
    if only_favorites:
        query = query.filter(models.Photo.is_favorite == True)

    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                models.Photo.city.ilike(search_pattern),
                models.Photo.country.ilike(search_pattern),
                cast(models.Photo.ai_tags, String).ilike(search_pattern),
                models.Photo.original_filename.ilike(search_pattern)
            )
        )

    if sort_by == "uploaded_at":
        sort_column = models.Photo.uploaded_at
    elif sort_by == "taken_at":
        sort_column = func.coalesce(models.Photo.taken_at, models.Photo.uploaded_at)
    else:
        sort_column = models.Photo.uploaded_at

    if sort_order == "asc":
        query = query.order_by(sort_column.asc(), models.Photo.id.asc())
    else: # desc
        query = query.order_by(sort_column.desc(), models.Photo.id.desc())

    query = query.options(selectinload(models.Photo.albums)) \
                 .offset(skip) \
                 .limit(limit)
        
    result = await db.execute(query)
    photos = result.scalars().all()
    
    response = []
    for photo in photos:
        web_url = f"http://localhost:8000/photos/{photo.id}/view"
        albums_list = [{"id": str(a.id), "title": a.title} for a in (photo.albums or [])]

        response.append(photo_schema.PhotoResponse(
            id=photo.id,
            url=web_url,
            title=photo.original_filename,
            width=photo.width,
            height=photo.height,
            tags=photo.ai_tags or [], 
            ai_tags=photo.ai_tags or [],
            uploadedAt=photo.uploaded_at,
            status=photo.processing_status,
            is_favorite=photo.is_favorite,
            taken_at=photo.taken_at,
            city=photo.city,      
            country=photo.country, 
            albums=albums_list 
        ))
        
    return response

class AlbumBatchUpdate(BaseModel):
    album_ids: List[str]

@router.put("/{photo_id}/albums")
async def update_photo_albums(
    photo_id: str, 
    data: AlbumBatchUpdate, 
    db: AsyncSession = Depends(get_db), 
    current_user: models.User = Depends(get_current_user)
):
    result = await db.execute(
        select(models.Photo)
        .options(selectinload(models.Photo.albums))
        .where(models.Photo.id == photo_id, models.Photo.user_id == current_user.id)
    )
    photo = result.scalars().first()

    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")

    if not data.album_ids:
        photo.albums = [] 
    else:
        result_albums = await db.execute(
            select(models.Album).where(
                models.Album.id.in_(data.album_ids), 
                models.Album.user_id == current_user.id
            )
        )
        selected_albums = result_albums.scalars().all()
        photo.albums = list(selected_albums) 

    db.add(photo)
    await db.commit()
    await db.refresh(photo) 
    return {"status": "success", "linked_albums": len(photo.albums)}

@router.get("/{photo_id}/view")
async def serve_photo(
    photo_id: UUID,
    token: str, # Wymagamy tokena w URL
    db: AsyncSession = Depends(get_db)
):
    try:
        user = await get_current_user(token=token, db=db)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    result = await db.execute(
        select(models.Photo).where(models.Photo.id == photo_id, models.Photo.user_id == user.id)
    )
    photo = result.scalars().first()
    
    if not photo or not os.path.exists(photo.file_path):
        raise HTTPException(status_code=404, detail="Photo not found")
        
    return FileResponse(
        photo.file_path, 
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=3600"}
    )

@router.delete("/duplicates")
async def auto_delete_duplicates(
    threshold: int = 5,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = select(models.Photo).where(
        models.Photo.user_id == current_user.id,
        models.Photo.image_hash.isnot(None)
    )
    result = await db.execute(query)
    all_photos = result.scalars().all()

    processed_ids = set()
    deleted_count = 0

    for i in range(len(all_photos)):
        current_photo = all_photos[i]
        
        if current_photo.id in processed_ids:
            continue

        try:
            current_hash_obj = imagehash.hex_to_hash(current_photo.image_hash)
        except Exception:
            continue

        group = [current_photo]
        
        for j in range(i + 1, len(all_photos)):
            candidate_photo = all_photos[j]
            if candidate_photo.id in processed_ids:
                continue

            try:
                candidate_hash_obj = imagehash.hex_to_hash(candidate_photo.image_hash)
            except Exception:
                continue
            
            diff = current_hash_obj - candidate_hash_obj
            
            if diff <= threshold:
                group.append(candidate_photo)
                processed_ids.add(candidate_photo.id)

        if len(group) > 1:
            processed_ids.add(current_photo.id)

            group.sort(
                key=lambda x: (
                    x.file_size_bytes or 0, 
                    x.taken_at.replace(tzinfo=None) if x.taken_at else datetime.min
                ), 
                reverse=True
            )
            
            photos_to_delete = group[1:] 

            for photo in photos_to_delete:
                if photo.file_path:
                    try:
                        if os.path.exists(photo.file_path):
                            os.remove(photo.file_path)
                        else:
                            print(f"File doesnt exist: {photo.file_path}")
                    except Exception as e:
                        print(f"Error while deleting {photo.file_path}: {e}")

                await db.delete(photo)
                deleted_count += 1

    await db.commit()
    
    return {
        "message": f"Cleanup complete. Deleted {deleted_count} duplicates.", 
        "deleted_count": deleted_count
    }

@router.delete("/{photo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_photo(
    photo_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    try:
        uuid_obj = UUID(photo_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format")

    query = select(models.Photo).filter(
        models.Photo.id == uuid_obj, 
        models.Photo.user_id == current_user.id
    )
    result = await db.execute(query)
    photo = result.scalars().first()
    
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")

    if os.path.exists(photo.file_path):
        try:
            os.remove(photo.file_path)
        except Exception as e:
            print(f"Error deleting file {photo.file_path}: {e}")

    await db.delete(photo)
    await db.commit()
    return None



@router.post("/{photo_id}/favorite", response_model=photo_schema.PhotoResponse)
async def toggle_favorite_status(
    photo_id: str, 
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = (
        select(models.Photo)
        .options(selectinload(models.Photo.albums)) 
        .filter(models.Photo.id == photo_id, models.Photo.user_id == current_user.id)
    )
    
    result = await db.execute(query)
    photo = result.scalars().first()

    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")

    # Przełącz stan
    photo.is_favorite = not photo.is_favorite
    
    await db.commit()
    await db.refresh(photo)
    
    web_url = f"http://localhost:8000/photos/{photo.id}/view"
    albums_list = [{"id": str(a.id), "title": a.title} for a in (photo.albums or [])]

    return photo_schema.PhotoResponse(
            id=photo.id,
            url=web_url,
            title=photo.original_filename,
            width=photo.width,
            height=photo.height,
            tags=photo.ai_tags or [], 
            ai_tags=photo.ai_tags or [],
            uploadedAt=photo.uploaded_at,
            status=photo.processing_status,
            taken_at=photo.taken_at,
            city=photo.city,      
            country=photo.country, 
            albums=albums_list,
            is_favorite=photo.is_favorite 
        )

@router.get("/{photo_id}/thumbnail")
async def get_photo_thumbnail(
    photo_id: UUID,
    token: str,
    db: AsyncSession = Depends(get_db)
):
    try:
        user = await get_current_user(token=token, db=db)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    result = await db.execute(
        select(models.Photo).where(models.Photo.id == photo_id, models.Photo.user_id == user.id)
    )
    photo = result.scalars().first()

    if not photo or not os.path.exists(photo.file_path):
        raise HTTPException(status_code=404, detail="Photo not found")

    loop = asyncio.get_running_loop()
    
    buf = await loop.run_in_executor(None, create_thumbnail_bytes, photo.file_path)

    if buf is None:
        raise HTTPException(status_code=500, detail="Could not process image")

    return StreamingResponse(
        buf, 
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=86400"}
    )