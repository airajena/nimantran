import json, sys
from PIL import Image, ImageDraw
folder, fmt, out = sys.argv[1:4]
z = json.load(open(f"{folder}/zones.json")); s = list(z)
w, h = (300, 650) if fmt == "phone" else (300, 420)
sheet = Image.new("RGB", (6 * (w + 14), 2 * (h + 14)), "white")
for i, k in enumerate(s):
    im = Image.open(f"{folder}/{k}-{fmt}.png").resize((w, h)); d = ImageDraw.Draw(im); q = z[k][fmt]
    d.rectangle((q["x"] * w / 100, q["y"] * h / 100, (q["x"] + q["w"]) * w / 100, (q["y"] + q["h"]) * h / 100), outline=q["ink"])
    d.text((q["x"] * w / 100 + 6, q["y"] * h / 100 + 6), k, fill=q["ink"]); sheet.paste(im, (i % 6 * (w + 14), i // 6 * (h + 14)))
sheet.save(out)
