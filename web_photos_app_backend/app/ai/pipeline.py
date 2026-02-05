from .object_detector import get_object_tags_from_bytes

def run_analysis_pipeline(image_bytes: bytes) -> dict:
    object_tags = get_object_tags_from_bytes(image_bytes)
    
    return {
        "ai_tags": object_tags,
    }