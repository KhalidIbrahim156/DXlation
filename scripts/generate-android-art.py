"""Generate Android launcher and splash images from the DXlation logo. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "android/app/src/main/res"
WORDMARK = Image.open(ROOT / "public/dxlation-wordmark.png").convert("RGB")
ICON = Image.open(ROOT / "public/icon-512.png").convert("RGB")
BACKGROUND = (0, 21, 12)

for density in ("mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"):
    folder = RES / f"mipmap-{density}"
    for name in ("ic_launcher.png", "ic_launcher_round.png"):
        path = folder / name
        size = Image.open(path).size
        icon = ICON.resize(size, Image.Resampling.LANCZOS).convert("RGBA")
        if name == "ic_launcher_round.png":
            mask = Image.new("L", size, 0)
            ImageDraw.Draw(mask).ellipse((0, 0, size[0] - 1, size[1] - 1), fill=255)
            icon.putalpha(mask)
        icon.save(path, optimize=True)
    path = folder / "ic_launcher_foreground.png"
    size = Image.open(path).size
    foreground = Image.new("RGBA", size, (0, 0, 0, 0))
    mark = WORDMARK.copy()
    mark.thumbnail((round(size[0] * 0.54), round(size[1] * 0.54)), Image.Resampling.LANCZOS)
    foreground.paste(mark, ((size[0] - mark.width) // 2, (size[1] - mark.height) // 2))
    foreground.save(path, optimize=True)

for path in RES.rglob("splash.png"):
    width, height = Image.open(path).size
    splash = Image.new("RGB", (width, height), BACKGROUND)
    mark = WORDMARK.copy()
    mark.thumbnail((round(width * 0.72), round(height * 0.55)), Image.Resampling.LANCZOS)
    splash.paste(mark, ((width - mark.width) // 2, (height - mark.height) // 2))
    splash.save(path, optimize=True)
