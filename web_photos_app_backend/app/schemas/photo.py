from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
from uuid import UUID

class AlbumSimple(BaseModel):
    id: UUID
    title: str
    
    class Config:
        from_attributes = True

class PhotoResponse(BaseModel):
    id: UUID
    url: str
    title: str
    width: int
    height: int
    tags: List[str] = Field(default_factory=list)
    ai_tags: List[str] = []
    taken_at: Optional[datetime] = None
    uploadedAt: datetime
    is_favorite: bool = False
    city: Optional[str] = None
    country: Optional[str] = None
    status: str = Field(..., alias="processing_status") 
    albums: List[AlbumSimple] = []
    file_size_bytes: int | None = 0
    class Config:
        from_attributes = True 
        populate_by_name = True 

class DuplicateGroup(BaseModel):
    photos: List[PhotoResponse]