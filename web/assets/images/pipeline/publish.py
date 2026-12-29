"""Prepares finished pictures for the site. Usage: python publish.py <faces> <renders> <art> <web folder>"""
import glob, json, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

faces, renders, art, web = sys.argv[1:5]
out = f"{web}/public/images"
for d in ("scenes", "faces", "photos"): os.makedirs(f"{out}/{d}", exist_ok=True)
grain = np.random.default_rng(7).normal(0, 1.7, (1620, 2880, 1)).astype(np.float32)

def scene(path):
    im = np.asarray(Image.open(path).convert("RGB"), np.float32)
    if os.path.basename(path).startswith("sign-"):  # the easel scene is lit softly; lift it so ivory reads as ivory
        light = (im / 255) ** 2.2 * 1.38; im = 255 * np.where(light < .7, light, .7 + .3 * np.tanh((light - .7) / .3)) ** (1 / 2.2)
    im = np.clip(im + grain[: im.shape[0], : im.shape[1]] if im.shape[0] <= 1620 else im, 0, 255).astype(np.uint8)
    Image.fromarray(im).save(f"{out}/scenes/{os.path.basename(path)[:-4]}.webp", quality=88, method=4)
def face(path): Image.open(path).convert("RGB").save(f"{out}/faces/{os.path.basename(path)[:-4]}.webp", quality=84, method=4)
def photo(name, target, box, width):
    im = Image.open(f"{art}/{name}.jpg").convert("RGB"); w, h = im.size
    im = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h))); im.resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(f"{out}/photos/{target}.webp", quality=86)

done = [p for p in sorted(glob.glob(f"{renders}/*.png")) if os.path.exists(p[:-4] + ".json")]
with ThreadPoolExecutor(6) as pool:
    list(pool.map(scene, done)); list(pool.map(face, glob.glob(f"{faces}/*.png")))
photo("a14", "holding-hands", (0, 0.02, 1, 0.98), 1600); photo("a16", "mehndi", (0, 0.05, 1, 0.97), 1600)
hero = Image.open(f"{renders}/hero-wide.png").convert("RGB"); w, h = hero.size; hero.crop((w - int(h * 1.905), 0, w, h)).resize((1200, 630), Image.LANCZOS).save(f"{out}/share.jpg", quality=86)
data = {"zones": json.load(open(f"{faces}/zones.json")), "scenes": {}}
for p in done:
    name = os.path.basename(p)[:-4]; data["scenes"][name] = {"size": Image.open(p).size, "faces": json.load(open(p[:-4] + ".json"))}
json.dump(data, open(f"{web}/src/content/faces.json", "w"), indent=1); print(len(done), "scenes published")
