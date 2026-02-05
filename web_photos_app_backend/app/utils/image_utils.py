from PIL import Image
import imagehash
import io

def calculate_phash(image_bytes: bytes) -> str | None:
    try:
        image = Image.open(io.BytesIO(image_bytes))
        
        phash = imagehash.phash(image)
        
        return str(phash)
    except Exception as e:
        print(f"Error calculating pHash: {e}")
        return None
    
def create_thumbnail_bytes(file_path: str, max_size=(400, 400), quality=60) -> io.BytesIO:
    try:
        with Image.open(file_path) as img:
            if img.mode in ("RGBA", "P"): 
                img = img.convert("RGB")
            
            img.thumbnail(max_size)

            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=quality)
            buf.seek(0)
            return buf
    except Exception as e:
        print(f"error while generating thumbnail for {file_path}: {e}")
        return None