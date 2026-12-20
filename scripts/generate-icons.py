"""Generate the PWA icons from the supplied DXlation wordmark.

Requires Pillow: python -m pip install Pillow
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / "public"
source = Image.open(ROOT / "dxlation-logo.png").convert("RGB")
wordmark = source.crop((280, 150, 1260, 800))
wordmark.save(ROOT / "dxlation-wordmark.png", optimize=True)
background = wordmark.getpixel((0, 0))

for size in (192, 512):
    canvas = Image.new("RGB", (size, size), background)
    fitted = wordmark.copy()
    fitted.thumbnail((round(size * 0.9), round(size * 0.9)), Image.Resampling.LANCZOS)
    canvas.paste(fitted, ((size - fitted.width) // 2, (size - fitted.height) // 2))
    canvas.save(ROOT / f"icon-{size}.png", optimize=True)
