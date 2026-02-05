import face_recognition
from PIL import Image, ImageDraw
import os

FILES_TO_TEST = [
    "twarz_1_low.jpg",      
    "twarz_5.jpg",
    "twarz_9.jpg",
    "profil.jpg",
    "obiekty.jpg",
    "ludzie_okulary.jpg",
    "grupa_ludzi.jpg",
    "duzo_ludzi.jpg"
]

OUTPUT_FOLDER = "wyniki_wizualizacji"

MODEL_TYPE = "hog" 
# --------------------

def mark_faces(file_path):
    
    try:
        image = face_recognition.load_image_file(file_path)
        
        face_locations = face_recognition.face_locations(image, model=MODEL_TYPE)
        
        print(f" -> Znaleziono twarzy: {len(face_locations)}")

        pil_image = Image.fromarray(image)
        draw = ImageDraw.Draw(pil_image)

        for (top, right, bottom, left) in face_locations:
            draw.rectangle(
                [(left, top), (right, bottom)], 
                outline="red", 
                width=15
            )

        if not os.path.exists(OUTPUT_FOLDER):
            os.makedirs(OUTPUT_FOLDER)
            
        filename = os.path.basename(file_path)
        output_path = os.path.join(OUTPUT_FOLDER, f"checked_{filename}")
        
        pil_image.save(output_path)
        print(f" -> Zapisano w: {output_path}\n")

    except Exception as e:
        print(f" -> Błąd: {e}")

if __name__ == "__main__":
    print(f"--- START WIZUALIZACJI (Model: {MODEL_TYPE}) ---")
    
    for file in FILES_TO_TEST:
        if os.path.exists(file):
            mark_faces(file)
        else:
            print(f"Błąd: Nie znaleziono pliku {file}")
            