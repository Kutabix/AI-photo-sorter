from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from uuid import UUID
from datetime import datetime

class PersonList(BaseModel):
    id: int
    name: str
    count: int
    thumbnail_url: str

    model_config = ConfigDict(from_attributes=True)

class PersonPhoto(BaseModel):
    id: UUID
    url: str
    uploaded_at: datetime
    taken_at: Optional[datetime] = None
    
    # DODAJ TO POLE:
    ai_tags: Optional[List[str]] = None 
    
    model_config = ConfigDict(from_attributes=True)