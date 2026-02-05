from PIL import Image, ExifTags
from datetime import datetime

def get_decimal_from_dms(dms, ref):
    degrees = dms[0]
    minutes = dms[1]
    seconds = dms[2]

    decimal = degrees + (minutes / 60.0) + (seconds / 3600.0)
    
    if ref in ['S', 'W']:
        decimal = -decimal
        
    return decimal

def extract_exif_data(image_path: str):
    exif_data = {
        "taken_at": None,
        "latitude": None,
        "longitude": None,
        "camera_model": None
    }

    try:
        img = Image.open(image_path)
        raw_exif = img._getexif()

        if not raw_exif:
            return exif_data

        exif = {
            ExifTags.TAGS[k]: v
            for k, v in raw_exif.items()
            if k in ExifTags.TAGS
        }

        if "DateTimeOriginal" in exif:
            try:
                date_str = exif["DateTimeOriginal"]
                exif_data["taken_at"] = datetime.strptime(date_str, "%Y:%m:%d %H:%M:%S")
            except ValueError:
                pass 

        if "Model" in exif:
            exif_data["camera_model"] = exif["Model"].strip()

        
        if "GPSInfo" in exif:
            gps_info = exif["GPSInfo"]
            
            
            if 2 in gps_info and 1 in gps_info and 4 in gps_info and 3 in gps_info:
                lat_dms = gps_info[2]
                lat_ref = gps_info[1]
                lon_dms = gps_info[4]
                lon_ref = gps_info[3]

                exif_data["latitude"] = get_decimal_from_dms(lat_dms, lat_ref)
                exif_data["longitude"] = get_decimal_from_dms(lon_dms, lon_ref)

    except Exception as e:
        print(f"Error reading exif data for {image_path}: {e}")

    return exif_data