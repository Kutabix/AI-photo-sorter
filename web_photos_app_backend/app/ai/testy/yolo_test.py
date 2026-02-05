from ultralytics import YOLO
import cv2
import numpy as np

model = YOLO("app/ai/models/yolov8m.pt") 

img_path = "test_photo.jpg" 
image = cv2.imread(img_path)

# Wykonaj predykcję
results = model.predict(image, conf=0.55)
result = results[0]

annotated_frame = result.plot()

cv2.imwrite("wynik_detekcji_do_pracy.jpg", annotated_frame)

print(f"Wykryto: {len(result.boxes)} obiektów")
for box in result.boxes:
    print(f"Klasa: {model.names[int(box.cls)]}, Pewność: {float(box.conf):.2f}")