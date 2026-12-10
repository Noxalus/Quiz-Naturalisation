# Génère les icônes de l'appli (drapeau stylisé + coche).
from PIL import Image, ImageDraw
import sys

def icon(size, maskable=False):
    img = Image.new("RGB", (size, size), "#ffffff")
    d = ImageDraw.Draw(img)
    pad = int(size * (0.18 if maskable else 0.08))
    w = size - 2 * pad
    third = w / 3
    r = int(size * 0.06)
    d.rounded_rectangle([pad, pad, size - pad, size - pad], radius=r, fill="#ffffff", outline="#1f2a44", width=max(2, size // 64))
    d.rectangle([pad + 2, pad + 2, pad + third, size - pad - 2], fill="#1d4ed8")
    d.rectangle([pad + 2 * third, pad + 2, size - pad - 2, size - pad - 2], fill="#dc2626")
    # coche verte au centre
    cx, cy = size / 2, size / 2
    s = w * 0.22
    pts = [(cx - s, cy), (cx - s * 0.3, cy + s * 0.75), (cx + s, cy - s * 0.8)]
    d.line(pts, fill="#16a34a", width=max(4, int(size * 0.07)), joint="curve")
    return img

out = sys.argv[1]
icon(192).save(f"{out}/pwa-192.png")
icon(512).save(f"{out}/pwa-512.png")
icon(512, maskable=True).save(f"{out}/pwa-maskable-512.png")
icon(180, maskable=True).save(f"{out}/apple-touch-icon.png")
icon(64).save(f"{out}/favicon.png")
