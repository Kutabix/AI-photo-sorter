import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Optional, List


class AlbumBase(BaseModel):
    title: str
    description: Optional[str] = None

class AlbumCreate(AlbumBase):
    pass 

class Album(AlbumBase):
    id: uuid.UUID
    created_at: datetime
    photo_count: int
    cover_photo_id: Optional[str] = None 
    model_config = ConfigDict(from_attributes=True)

class AlbumSimple(BaseModel):
    id: uuid.UUID
    title: str
    model_config = ConfigDict(from_attributes=True)

class PhotoInAlbum(BaseModel):
    id: uuid.UUID
    url: str
    taken_at: Optional[datetime] = None
    uploaded_at: Optional[datetime] = None
    ai_tags: List[str] = []
    tags: List[str] = [] 
    albums: List[AlbumSimple] = [] 
    model_config = ConfigDict(from_attributes=True)

class AlbumDetails(Album):
    photos: List[PhotoInAlbum] = []