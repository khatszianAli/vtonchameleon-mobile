"""Generate app icon / adaptive icon / splash from the website's "VTON" wordmark.

Usage: python3 scripts/make-brand-assets.py
Brand: cyan #0891b2 (site theme color), white Inter Light wordmark with wide tracking
(same style as the site header). Replace with a high-res chameleon logo when available.
"""
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "images"
FONTS = ROOT / "node_modules/@expo-google-fonts/inter"
LIGHT = FONTS / "300Light/Inter_300Light.ttf"  # site header wordmark
MEDIUM = FONTS / "500Medium/Inter_500Medium.ttf"  # legible at home-screen icon size
CYAN = (8, 145, 178, 255)
WHITE = (255, 255, 255, 255)
SITE_FAVICON = ROOT.parent / "vtonchameleon-frontend/public/brand/vton-tab-light-v2-48.png"


def wordmark(width: int, color=WHITE, font_path: Path = MEDIUM, tracking_em: float = 0.3) -> Image.Image:
    """Render 'VTON' with letter tracking, trimmed to its bounding box, scaled to `width`."""
    size = 400
    font = ImageFont.truetype(str(font_path), size)
    tracking = int(size * tracking_em)
    letters = "VTON"
    widths = [font.getbbox(ch)[2] - font.getbbox(ch)[0] for ch in letters]
    total = sum(widths) + tracking * (len(letters) - 1)
    canvas = Image.new("RGBA", (total + 40, size + 40), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)
    x = 20
    for ch, w in zip(letters, widths):
        left = font.getbbox(ch)[0]
        draw.text((x - left, 20), ch, font=font, fill=color)
        x += w + tracking
    canvas = canvas.crop(canvas.getbbox())
    ratio = width / canvas.width
    return canvas.resize((width, round(canvas.height * ratio)), Image.LANCZOS)


def centered(size: tuple[int, int], mark: Image.Image, bg=(0, 0, 0, 0)) -> Image.Image:
    img = Image.new("RGBA", size, bg)
    img.alpha_composite(mark, ((size[0] - mark.width) // 2, (size[1] - mark.height) // 2))
    return img


# iOS / default icon: full-bleed cyan square (iOS applies its own corner mask).
centered((1024, 1024), wordmark(720), CYAN).convert("RGB").save(OUT / "icon.png")
# Android adaptive icon: content inside the 66% safe zone.
centered((512, 512), wordmark(300)).save(OUT / "android-icon-foreground.png")
Image.new("RGBA", (512, 512), CYAN).save(OUT / "android-icon-background.png")
centered((432, 432), wordmark(250)).save(OUT / "android-icon-monochrome.png")
# Splash: white wordmark on the cyan splash background (app.json backgroundColor).
centered((800, 200), wordmark(760, font_path=LIGHT, tracking_em=0.55)).save(OUT / "splash-icon.png")
# Web favicon: the website's own browser-tab icon.
if SITE_FAVICON.exists():
    shutil.copy(SITE_FAVICON, OUT / "favicon.png")
print("brand assets written to", OUT)
