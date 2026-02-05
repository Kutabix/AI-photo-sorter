from PIL import Image

img = Image.open("pies.jpg")

img = img.rotate(1, expand=False)

width, height = img.size
img = img.crop((0, 0, width, height - 50))

new_size = (int(width * 0.5), int(height * 0.5))
img = img.resize(new_size)

img.save("foto_edit.jpg", quality=80) 
print("Zapisano foto_edit.jpg")