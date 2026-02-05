import time
import uuid
import asyncio
import numpy as np
import face_recognition
from PIL import Image, ImageOps
from concurrent.futures import ProcessPoolExecutor
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import Face, Person, Photo
from app.db.session import AsyncSessionLocal

TOLERANCE = 0.6

process_pool = ProcessPoolExecutor(max_workers=2)

def _analyze_image_process(file_path: str):
    try:
        pil_image = Image.open(file_path)
        pil_image = ImageOps.exif_transpose(pil_image)
        pil_image = pil_image.convert("RGB")
        image = np.array(pil_image, dtype=np.uint8)

        face_locations = face_recognition.face_locations(image, model="hog")
        
        if not face_locations:
            return [], []
            
        face_encodings = face_recognition.face_encodings(image, face_locations)
        
        return face_locations, face_encodings
    except Exception as e:
        print(f"Process Error: {e}")
        return None, None


async def process_faces_in_photo(photo_id: str, file_path: str):
    loop = asyncio.get_running_loop()

    try:
        start_time = time.time()
        
        face_locations, face_encodings = await loop.run_in_executor(
            process_pool, 
            _analyze_image_process, 
            file_path
        )
        
        duration = time.time() - start_time
        
        faces_count = len(face_locations) if face_locations else 0
        
        print(f"DATA_LOG;FACES_AI;{photo_id};{duration:.4f};{faces_count}")

        if face_locations is None:
            raise Exception("Image processing failed in worker process")

    except Exception as e:
        print(f"Błąd AI dla {photo_id}: {e}")
        async with AsyncSessionLocal() as db:
            await _mark_photo_completed(photo_id, db, status="ERROR")
        return

    if not face_encodings:
        async with AsyncSessionLocal() as db:
            await _mark_photo_completed(photo_id, db)
        return

    async with AsyncSessionLocal() as db:
        try:
            for (top, right, bottom, left), new_encoding in zip(face_locations, face_encodings):
                embedding_list = new_encoding.tolist()
                
                distance_col = Person.face_encoding.l2_distance(embedding_list)

                stmt = (
                    select(Person, distance_col)
                    .order_by(distance_col)
                    .limit(1)
                )
                
                result = await db.execute(stmt)

                
                match = result.first() 
                print(match)
                person_id = None
                
                if match:
                    best_person, distance = match
                    if distance < TOLERANCE:
                        person_id = best_person.id
                
                if person_id is None:
                    new_person = Person(
                        name="Nieznana osoba", 
                        face_encoding=embedding_list
                    )
                    db.add(new_person)
                    await db.flush() 
                    person_id = new_person.id

                new_face = Face(
                    photo_id=photo_id,
                    person_id=person_id,
                    location_top=top,
                    location_right=right,
                    location_bottom=bottom,
                    location_left=left,
                    encoding=embedding_list
                )
                db.add(new_face)

            await db.commit()
            await _mark_photo_completed(photo_id, db, status="COMPLETED")

        except Exception as e:
            print(f"{e}")
            await db.rollback()
            await _mark_photo_completed(photo_id, db, status="ERROR")


async def _mark_photo_completed(photo_id, db: AsyncSession, status="COMPLETED"):
    try:
        result = await db.execute(select(Photo).where(Photo.id == photo_id))
        photo = result.scalars().first()
        if photo: 
            photo.processing_status = status
            await db.commit()
    except Exception as e:
        print(f"{e}")