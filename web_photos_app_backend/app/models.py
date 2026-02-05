import uuid
from sqlalchemy import (
    Boolean, Column, Float, String, Integer, TIMESTAMP, ForeignKey,
    Table, Text, BigInteger, DECIMAL
)
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.base import Base
from pgvector.sqlalchemy import Vector

album_photos_table = Table(
    'album_photos',
    Base.metadata,
    Column('album_id', UUID(as_uuid=True), ForeignKey('albums.id'), primary_key=True),
    Column('photo_id', UUID(as_uuid=True), ForeignKey('photos.id'), primary_key=True)
)


class User(Base):
    __tablename__ = 'users'
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())

    photos = relationship("Photo", back_populates="owner")
    albums = relationship("Album", back_populates="owner")

class Photo(Base):
    __tablename__ = 'photos'
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id'), nullable=False, index=True)
    
    is_favorite = Column(Boolean, default=False, server_default='false')

    file_path = Column(String(1024), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_size_bytes = Column(BigInteger, nullable=False)
    mime_type = Column(String(100), nullable=False)
    
    width = Column(Integer, nullable=False)
    height = Column(Integer, nullable=False)
    image_hash = Column(String, nullable=True)

    uploaded_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    taken_at = Column(TIMESTAMP(timezone=True), nullable=True) 
    
    processing_status = Column(String(20), nullable=False, default='PENDING', index=True)
    
    ai_tags = Column(ARRAY(Text), nullable=True)
    latitude = Column(DECIMAL(9, 6), nullable=True)
    longitude = Column(DECIMAL(9, 6), nullable=True)

    city = Column(String, nullable=True)    
    country = Column(String, nullable=True)  

    owner = relationship("User", back_populates="photos")
    albums = relationship("Album", secondary=album_photos_table, back_populates="photos")
    faces = relationship("Face", back_populates="photo", cascade="all, delete-orphan")  

class Album(Base):
    __tablename__ = 'albums'
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id'), nullable=False, index=True)
    
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())

    owner = relationship("User", back_populates="albums")
    photos = relationship("Photo", secondary=album_photos_table, back_populates="albums")

class Person(Base):
    __tablename__ = "people"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, default="Unknown person") 
    thumbnail_path = Column(String, nullable=True) 
    
    face_encoding = Column(Vector(128))

    faces = relationship("Face", back_populates="person")

class Face(Base):
    __tablename__ = "faces"

    id = Column(Integer, primary_key=True, index=True)
    photo_id = Column(UUID(as_uuid=True), ForeignKey("photos.id", ondelete="CASCADE")) 
    
    person_id = Column(Integer, ForeignKey("people.id"))
    
    location_top = Column(Integer)
    location_right = Column(Integer)
    location_bottom = Column(Integer)
    location_left = Column(Integer)
    encoding = Column(ARRAY(Float))
    photo = relationship("Photo", back_populates="faces")
    person = relationship("Person", back_populates="faces")