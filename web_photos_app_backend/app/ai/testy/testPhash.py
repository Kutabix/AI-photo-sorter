import imagehash
from PIL import Image
import matplotlib.pyplot as plt
import numpy as np

# --- KONFIGURACJA ---
# Podaj ścieżki do swoich dwóch podobnych zdjęć
IMAGE_A_PATH = "pies.jpg"   # Np. oryginał
IMAGE_B_PATH = "foto_edit.jpg"  # Np. lekko zmienione, skompresowane

OUTPUT_FILENAME = "wizualizacja_phash.png"
# --------------------

def visualize_hashes(img_path_a, img_path_b, output_path):
    # 1. Wczytanie obrazów
    try:
        image_a = Image.open(img_path_a)
        image_b = Image.open(img_path_b)
    except FileNotFoundError as e:
        print(f"Błąd: Nie znaleziono pliku. Sprawdź ścieżki. {e}")
        return

    # 2. Obliczenie pHash
    # Biblioteka imagehash przechowuje wewnętrznie hash jako macierz boolean (True/False)
    hash_a_obj = imagehash.phash(image_a)
    hash_b_obj = imagehash.phash(image_b)

    # 3. Obliczenie różnicy (Hamming Distance)
    hamming_dist = hash_a_obj - hash_b_obj

    # 4. Przygotowanie danych do wizualizacji
    # Konwertujemy macierz boolean na liczby (0 i 1) żeby wyświetlić jako obraz
    grid_a = hash_a_obj.hash.astype(int)
    grid_b = hash_b_obj.hash.astype(int)
    
    # Obliczamy macierz różnic (gdzie się różnią)
    diff_grid = np.abs(grid_a - grid_b)

    # --- RYSOWANIE WYKRESU (Matplotlib) ---
    fig, axes = plt.subplots(1, 3, figsize=(12, 4))
    
    # Kolory: czarny dla 0, biały dla 1 (cmap='gray')

    # Wizualizacja A
    axes[0].imshow(grid_a, cmap='gray', vmin=0, vmax=1)
    axes[0].set_title(f"Hash Obrazu A\n(Hex: {hash_a_obj})")
    axes[0].axis('off') # Ukrywamy osie

    # Wizualizacja B
    axes[1].imshow(grid_b, cmap='gray', vmin=0, vmax=1)
    axes[1].set_title(f"Hash Obrazu B (Podobny)\n(Hex: {hash_b_obj})")
    axes[1].axis('off')

    # Wizualizacja Różnic
    # Używamy innej palety (np. czerwony), żeby pokazać różnice
    axes[2].imshow(diff_grid, cmap='Reds', vmin=0, vmax=1)
    axes[2].set_title(f"Różnice (Hamming Dist: {hamming_dist})\nCzerwony = Różny bit")
    axes[2].axis('off')

    plt.tight_layout()
    plt.savefig(output_path, dpi=300, bbox_inches='tight')
    print(f"Wizualizacja zapisana jako: {output_path}")
    print(f"Odległość Hamminga między obrazami wynosi: {hamming_dist}")
    # plt.show() # Odkomentuj, jeśli chcesz zobaczyć okno z wykresem

# Uruchomienie funkcji
if __name__ == "__main__":
    # Upewnij się, że masz biblioteki: pip install imagehash pillow matplotlib numpy
    visualize_hashes(IMAGE_A_PATH, IMAGE_B_PATH, OUTPUT_FILENAME)