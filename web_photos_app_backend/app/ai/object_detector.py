import os
from pathlib import Path
from ultralytics import YOLO
import numpy as np
import cv2
import pathlib

pathlib.PosixPath = pathlib.WindowsPath

try:
    AI_DIR = Path(__file__).parent.resolve()
except NameError:
    AI_DIR = Path("app/ai").resolve()

MODEL_PATH = AI_DIR / "models" / "yolov8m.pt" 

try:
    if not MODEL_PATH.exists():
        print(f"Model not found at {MODEL_PATH}, downloading or using default...")
        model_detector = YOLO("yolov8m.pt") 
    else:
        model_detector = YOLO(MODEL_PATH) 
except Exception as e:
    print(f"Cannot load model. {e}")
    model_detector = None


def get_object_tags_from_bytes(image_bytes: bytes) -> list[str]:
    if model_detector is None:
        return []

    tags = []
    
    try:
        nparr = np.frombuffer(image_bytes, np.uint8)
        image_bgr = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image_bgr is None:
            print("Cant decode picture from bytes")
            return []

        results = model_detector.predict(
            image_bgr, 
            verbose=False, 
            conf=0.55,  
            iou=0.45
        )
        
        result = results[0] 
        
        for box in result.boxes:
            class_id = int(box.cls[0])
            tag_name = model_detector.names[class_id]
            
            confidence = float(box.conf[0])
            
            tags.append(tag_name)
            
    except Exception as e:
        print(f"Error: {e}")
        return []

    final_tags = list(set([tag.lower() for tag in tags]))
    
    return final_tags