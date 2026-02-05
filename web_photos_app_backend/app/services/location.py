import asyncio
import time
import reverse_geocoder as rg
import pycountry
from uuid import UUID
from sqlalchemy import select

from app.db.session import AsyncSessionLocal
from app.models import Photo
from app.utils.exif import extract_exif_data

def get_location_offline_sync(lat, lon):
    try:
        results = rg.search((lat, lon)) 
        data = results[0]
        
        city = data.get('name')
        
        country_code = data.get('cc')
        country_name = country_code
        
        if country_code:
            country_obj = pycountry.countries.get(alpha_2=country_code)
            if country_obj:
                country_name = country_obj.name
        
        return city, country_name
    except Exception as e:
        print(f"Błąd reverse geocoder: {e}")
        return None, None

async def process_location_and_metadata(photo_id: UUID, file_path: str):
    start_time = time.time()
    exif_data = await asyncio.to_thread(extract_exif_data, image_path=file_path)
    
    lat = exif_data.get("latitude")
    lon = exif_data.get("longitude")
    taken_at = exif_data.get("taken_at")
    
    city = None
    country = None

    if lat is not None and lon is not None:
        city, country = await asyncio.to_thread(get_location_offline_sync, lat, lon)

    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(select(Photo).where(Photo.id == photo_id))
            photo = result.scalars().first()
            
            if photo:
                if lat is not None: photo.latitude = lat
                if lon is not None: photo.longitude = lon
                if city: photo.city = city
                if country: photo.country = country
                if taken_at: photo.taken_at = taken_at
                
                db.add(photo)
                await db.commit()
                
        except Exception as e:
            print(f"{e}")
            await db.rollback()
    duration = time.time() - start_time
    
    has_gps = 1 if (lat is not None and lon is not None) else 0
    
    print(f"DATA_LOG;METADATA;{photo_id};{duration:.4f};{has_gps}")