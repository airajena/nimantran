"""Other colours of a design. Only the ground cloth or paper changes; the original work keeps its own lightness.
Usage: python colours.py <web folder>
"""
import sys
import numpy as np
from PIL import Image

FACES = f"{sys.argv[1]}/public/images/faces"
# hue turn, saturation, lightness, and the band of hues that moves (centre, width), all on a 0 to 255 scale
COLOURS = {
    "rani": {"emerald": (-135, .85, .80, (240, 16)), "indigo": (-82, .72, .72, (240, 16)), "rust": (20, 1, 1, (240, 16))},
    "raat": {"forest": (-70, 1, 1.05, (165, 34)), "wine": (75, 1.1, 1, (165, 34))},
    "kesar": {"mauve": (100, .95, .95, (138, 24)), "sage": (-50, .9, .95, (138, 24))},
    "kashida": {"emerald": (115, .9, 1, (248, 22)), "aubergine": (-20, .8, 1, (248, 22))},
    "gulshan": {"rose": (-18, .5, 1.03, (29, 9)), "mint": (60, .28, 1.03, (29, 9)), "sky": (100, .30, .98, (29, 9))},
}

def turn(im, dh, sat, val, band, soft=14):
    a = np.asarray(im, np.float32); h = np.asarray(im.convert("HSV"), np.float32)
    away = np.abs((h[..., 0] - band[0] + 128) % 256 - 128); w = np.clip((band[1] + soft - away) / soft, 0, 1)[..., None]
    t = h.copy(); t[..., 0] = (h[..., 0] + dh) % 256; t[..., 1] = np.clip(h[..., 1] * sat, 0, 255); t[..., 2] = np.clip(h[..., 2] * val, 0, 255)
    b = np.asarray(Image.fromarray(t.astype(np.uint8), "HSV").convert("RGB"), np.float32)
    la, lb = (a @ [.3, .59, .11])[..., None], (b @ [.3, .59, .11])[..., None]
    b = np.clip(b * np.clip((la * val + 6) / (lb + 6), .4, 2.2), 0, 255)
    return Image.fromarray((a * (1 - w) + b * w).astype(np.uint8))

for design, colours in COLOURS.items():
    for shape in ("phone", "card"):
        original = Image.open(f"{FACES}/{design}-{shape}.webp").convert("RGB")
        for name, how in colours.items(): turn(original, *how).save(f"{FACES}/{design}-{name}-{shape}.webp", quality=84, method=4)
