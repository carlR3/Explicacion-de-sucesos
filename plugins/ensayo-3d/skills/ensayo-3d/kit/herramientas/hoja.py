"""Junta los cuadros de una carpeta en una hoja (para mirarla de un vistazo).
Uso: python3 hoja.py carpeta salida.jpg [ancho_cuadro=270] [columnas=5]"""
import sys, os
from PIL import Image, ImageDraw
carpeta, salida = sys.argv[1], sys.argv[2]
ancho = int(sys.argv[3]) if len(sys.argv) > 3 else 270
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 5
fs = sorted(f for f in os.listdir(carpeta) if f.endswith((".png", ".jpg")) and not f.startswith("hoja"))
ims = []
for f in fs:
    im = Image.open(os.path.join(carpeta, f)).convert("RGB")
    im = im.resize((ancho, int(im.height * ancho / im.width)))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 70, 20], fill=(0, 0, 0))
    d.text((4, 4), f.split("_")[-1].replace(".png", ""), fill=(255, 255, 0))
    ims.append(im)
filas = (len(ims) + cols - 1) // cols
w, h = ims[0].size
hoja = Image.new("RGB", (cols * (w + 6) + 6, filas * (h + 6) + 6), "white")
for i, im in enumerate(ims):
    hoja.paste(im, (6 + (i % cols) * (w + 6), 6 + (i // cols) * (h + 6)))
hoja.save(salida, quality=86)
print(salida)
