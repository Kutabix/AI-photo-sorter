from typing import List
from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select, delete, update

from app.db.dependencies import get_db
from app.auth import get_current_user
from app.models import Album, User, Photo, album_photos_table
from app.schemas.album import Album as AlbumSchema, AlbumCreate, AlbumDetails

router = APIRouter(prefix="/albums", tags=["albums"])

class AlbumListUpdate(BaseModel):
    album_ids: List[UUID]

@router.get("/", response_model=List[AlbumSchema])
async def get_albums(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt = (
        select(Album)
        .options(selectinload(Album.photos))
        .where(Album.user_id == current_user.id)
        .order_by(Album.created_at.desc())
    )
    
    result = await db.execute(stmt)
    albums = result.scalars().all()
    
    response_data = []
    for album in albums:
        count = len(album.photos)
        cover_id = str(album.photos[0].id) if count > 0 else None
        
        response_data.append(AlbumSchema(
            id=album.id,
            user_id=str(album.user_id),
            title=album.title,
            description=album.description,
            created_at=album.created_at,
            photo_count=count,
            cover_photo_id=cover_id
        ))
        
    return response_data

@router.post("/", response_model=AlbumSchema, status_code=status.HTTP_201_CREATED)
async def create_album(
    album_in: AlbumCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_album = Album(
        title=album_in.title,
        description=album_in.description,
        user_id=current_user.id
    )
    
    db.add(new_album)
    await db.commit()
    await db.refresh(new_album)
    
    return AlbumSchema(
        id=new_album.id,
        user_id=str(new_album.user_id),
        title=new_album.title,
        description=new_album.description,
        created_at=new_album.created_at,
        photo_count=0,
        cover_photo_id=None
    )

@router.delete("/{album_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_album(
    album_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt = select(Album).where(Album.id == album_id)
    result = await db.execute(stmt)
    album = result.scalar_one_or_none()
    
    if not album:
        raise HTTPException(status_code=404, detail="Album not found")
        
    if album.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    await db.delete(album)
    await db.commit()
    return None

@router.get("/{album_id}", response_model=AlbumDetails)
async def get_album_details(
    album_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt = (
        select(Album)
        .options(
            selectinload(Album.photos).selectinload(Photo.albums)
        )
        .where(Album.id == album_id)
        .where(Album.user_id == current_user.id)
    )
    
    result = await db.execute(stmt)
    album = result.scalar_one_or_none()
    
    if not album:
        raise HTTPException(status_code=404, detail="Album not found")
    
    count = len(album.photos)
    cover_id = str(album.photos[0].id) if count > 0 else None
    
    photos_data = []
    for p in album.photos:
        photos_data.append({
            "id": p.id,
            "url": f"http://localhost:8000/people/photo/{p.id}/view",
            "taken_at": p.taken_at,
            "uploaded_at": p.uploaded_at,
            "ai_tags": p.ai_tags,
            # [NOWOŚĆ] Przekazujemy listę albumów dla Frontendu (do checkboxów)
            "albums": [{"id": a.id, "title": a.title} for a in p.albums]
        })

    return AlbumDetails(
        id=album.id,
        user_id=str(album.user_id),
        title=album.title,
        description=album.description,
        created_at=album.created_at,
        photo_count=count,
        cover_photo_id=cover_id,
        photos=photos_data
    )

class AddPhotosRequest(BaseModel):
    photo_ids: List[str]

@router.post("/{album_id}/photos", status_code=status.HTTP_201_CREATED)
async def add_photos_to_album(
    album_id: str,
    payload: AddPhotosRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt_album = select(Album).options(selectinload(Album.photos)).where(Album.id == album_id, Album.user_id == current_user.id)
    album = (await db.execute(stmt_album)).scalar_one_or_none()
    
    if not album:
        raise HTTPException(status_code=404, detail="Album not found")

    stmt_photos = select(Photo).where(Photo.id.in_(payload.photo_ids), Photo.user_id == current_user.id)
    result_photos = await db.execute(stmt_photos)
    photos_to_add = result_photos.scalars().all()

    if not photos_to_add:
        raise HTTPException(status_code=400, detail="No valid photos found")

    current_photo_ids = {str(p.id) for p in album.photos}
    
    added_count = 0
    for photo in photos_to_add:
        if str(photo.id) not in current_photo_ids:
            album.photos.append(photo)
            added_count += 1
            
    await db.commit()
    return {"message": f"Added {added_count} photos to album"}

@router.delete("/{album_id}/photos/{photo_id}")
async def remove_photo_from_album(
    album_id: UUID,
    photo_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt_check = select(Album).where(Album.id == album_id, Album.user_id == current_user.id)
    result = await db.execute(stmt_check)
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Album not found")

    stmt = delete(album_photos_table).where(
        album_photos_table.c.album_id == album_id,
        album_photos_table.c.photo_id == photo_id
    )
    
    await db.execute(stmt)
    await db.commit()
    
    return {"message": "Photo removed from album"}


@router.put("/photo/{photo_id}/albums")
async def update_photo_albums(
    photo_id: UUID,
    album_update: AlbumListUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt = (
        select(Photo)
        .options(selectinload(Photo.albums))
        .where(Photo.id == photo_id, Photo.user_id == current_user.id)
    )
    result = await db.execute(stmt)
    photo = result.scalar_one_or_none()
    
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")

    if album_update.album_ids:
        stmt_albums = select(Album).where(
            Album.id.in_(album_update.album_ids),
            Album.user_id == current_user.id
        )
        result_albums = await db.execute(stmt_albums)
        new_albums = result_albums.scalars().all()
    else:
        new_albums = []

    photo.albums = new_albums
    
    await db.commit()
    
    return {"message": "Albums updated successfully"}