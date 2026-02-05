import time
import aiofiles
from sqlalchemy.future import select
from app.db.session import AsyncSessionLocal
from app import models
from app.ai.pipeline import run_analysis_pipeline
import asyncio  

async def process_tags_in_background(photo_id: int, file_path: str):
    tags = []
    status = "FAILED"

    duration = 0.0
    tags_count = 0

    try:
        async with aiofiles.open(file_path, 'rb') as f:
            image_bytes = await f.read()
        
        start_time = time.time()

        result = await asyncio.to_thread(run_analysis_pipeline, image_bytes)

        duration = time.time() - start_time
        
        tags = result.get("ai_tags", [])

        tags_count = len(tags)

        status = "COMPLETED"
        
        print(f"DATA_LOG;TAGS_AI;{photo_id};{duration:.4f};{tags_count}")
        
    except Exception as e:
        print(f"{e}") 
        status = "FAILED"

    async with AsyncSessionLocal() as db:
        try: 
            query = select(models.Photo).where(models.Photo.id == photo_id)
            result = await db.execute(query)
            photo = result.scalars().first()

            if photo:
                photo.ai_tags = tags
                photo.processing_status = status

                db.add(photo)
                await db.commit()
                
        except Exception as db_e:
            print(f"[DB Error] {db_e}")