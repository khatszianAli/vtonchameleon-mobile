"""Compose website | app screenshot pairs side by side.

Usage: python3 scripts/pair.py <shots_dir> <out_dir>
For each <name>.web.png with a matching <name>.app.png writes <out_dir>/<name>.png.
"""
import os
import sys

from PIL import Image, ImageDraw

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
for f in sorted(os.listdir(src)):
    if not f.endswith(".web.png"):
        continue
    name = f[: -len(".web.png")]
    app = os.path.join(src, f"{name}.app.png")
    if not os.path.exists(app):
        continue
    a, b = Image.open(os.path.join(src, f)), Image.open(app)
    w, h = a.width + b.width + 24, max(a.height, b.height) + 28
    canvas = Image.new("RGB", (w, h), "#cccccc")
    canvas.paste(a, (0, 28))
    canvas.paste(b, (a.width + 24, 28))
    d = ImageDraw.Draw(canvas)
    d.text((8, 8), "WEBSITE", fill="#000000")
    d.text((a.width + 32, 8), "APP", fill="#000000")
    canvas.save(os.path.join(out, f"{name}.png"), optimize=True)
    print("paired", name)
