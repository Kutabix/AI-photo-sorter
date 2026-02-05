import os
import aiofiles
from uuid import uuid4
from fastapi import UploadFile
from PIL import Image
from app.utils.exif import extract_exif_data 

UPLOAD_DIR = "uploads"


async def save_upload_file_simple(file: UploadFile, user_id: str):
    user_folder = os.path.join(UPLOAD_DIR, str(user_id))
    os.makedirs(user_folder, exist_ok=True)
    
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["jpg", "jpeg", "png", "webp", "heic"]:
        ext = "jpg"
        
    unique_filename = f"{uuid4()}.{ext}"
    file_path = os.path.join(user_folder, unique_filename)
    
    async with aiofiles.open(file_path, 'wb') as out_file:
        while content := await file.read(1024 * 1024):
            await out_file.write(content)
            
    file_size = os.path.getsize(file_path)
    web_url = f"/static/{user_id}/{unique_filename}"
    
    return {
        "file_path": file_path,
        "url": web_url,
        "file_size_bytes": file_size,
        "mime_type": file.content_type or f"image/{ext}",
        "original_filename": file.filename
    }