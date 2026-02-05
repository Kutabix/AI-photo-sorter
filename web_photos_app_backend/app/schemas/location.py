from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID

class LocationGroup(BaseModel):
    city: str
    country: Optional[str]
    count: int
    cover_photo_id: str 

class LocationsResponse(BaseModel):
    items: List[LocationGroup]
    total: int