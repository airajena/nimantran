"""Builds the invitation faces: artwork with an empty area where live names are placed.
Usage: python plates.py <art folder> <output folder> [slug ...]
Every face is made in two shapes: phone (1080 x 2340) and card (1500 x 2100).
"""
import json, math, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

Image.MAX_IMAGE_PIXELS = None
ART, OUT = sys.argv[1:3]
ONLY = set(sys.argv[3:])
SIZES = {"phone": (1080, 2340), "card": (1500, 2100)}


def art(name, box=(0, 0, 1, 1)):
    im = Image.open(f"{ART}/{name}.jpg").convert("RGB")
    w, h = im.size
    return im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))


def cover(im, w, h, fx=0.5, fy=0.5):
    s = max(w / im.width, h / im.height)
    im = im.resize((math.ceil(im.width * s), math.ceil(im.height * s)), Image.LANCZOS)
    x, y = int((im.width - w) * fx), int((im.height - h) * fy)
    return im.crop((x, y, x + w, y + h))


def to_width(im, w):
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def quilt(patches, w, h, size=360, seed=3):
    """Extends bare paper or cloth by overlapping soft-edged samples of the original."""
    rng = np.random.default_rng(seed)
    total = np.zeros((h + size * 2, w + size * 2, 3), np.float32)
    weight = np.zeros((h + size * 2, w + size * 2, 1), np.float32)
    ramp = np.sin(np.linspace(0.02, np.pi - 0.02, size)) ** 2
    mask = np.outer(ramp, ramp)[..., None].astype(np.float32) + 1e-4
    mask = mask ** 2.5
    source = [np.asarray(p, np.float32) for p in patches]
    mean = np.mean([p.mean((0, 1)) for p in source], 0)
    step = size // 3
    for y in range(0, h + size, step):
        for x in range(0, w + size, step):
            p = source[rng.integers(len(source))]
            n = min(size, p.shape[0], p.shape[1])
            a, b = rng.integers(p.shape[0] - n + 1), rng.integers(p.shape[1] - n + 1)
            t = p[a:a + n, b:b + n]
            t = np.rot90(t, rng.integers(4)) if rng.random() < 0.5 else t[:, ::-1]
            t = t - (t.mean((0, 1)) - mean) * 0.8
            if n != size:
                t = np.asarray(Image.fromarray(np.clip(t, 0, 255).astype(np.uint8)).resize((size, size), Image.LANCZOS), np.float32)
            total[y:y + size, x:x + size] += t * mask
            weight[y:y + size, x:x + size] += mask
    out = (total / np.maximum(weight, 1e-6))[size // 2:size // 2 + h, size // 2:size // 2 + w]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def feather(size, left=0, top=0, right=0, bottom=0):
    w, h = size
    x = np.ones(w, np.float32); y = np.ones(h, np.float32)
    f = lambda n: 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, n))
    if left: x[:left] = f(left)
    if right: x[-right:] = np.minimum(x[-right:], f(right)[::-1])
    if top: y[:top] = f(top)
    if bottom: y[-bottom:] = np.minimum(y[-bottom:], f(bottom)[::-1])
    return Image.fromarray((np.outer(y, x) * 255).astype(np.uint8))


def shape(kind, w, h, box, grow=0):
    k = 2
    m = Image.new("L", (w * k, h * k), 0)
    d = ImageDraw.Draw(m)
    x0, y0, x1, y1 = [(v + g) * k for v, g in zip(box, (-grow, -grow, grow, grow))]
    W, H = x1 - x0, y1 - y0
    if kind == "arch":
        # Nine-lobed palace arch: circles along a pointed curve above straight sides.
        spring = y0 + W * 0.52
        d.rectangle((x0, spring, x1, y1), fill=255)
        pts = []
        for i in range(61):
            t = i / 60
            a = math.pi * (1 - t)
            px = (x0 + x1) / 2 + W / 2 * math.cos(a) * 0.93
            lift = 0.10 * max(0, 1 - abs(t - 0.5) * 5)
            py = spring - W * (0.40 * math.sin(a) ** 0.9 + lift)
            pts.append((px, py))
        d.polygon(pts + [(x1 - W * 0.035, spring + 4), (x0 + W * 0.035, spring + 4)], fill=255)
        r = W * 0.075
        for i in range(9):
            px, py = pts[round(60 * i / 8)]
            if i != 4: d.ellipse((max(x0, px - r), py - r, min(x1, px + r), py + r), fill=255)
    elif kind == "round":
        d.rounded_rectangle((x0, y0, x1, y1), radius=min(W, H) / 2, fill=255)
    elif kind == "oval":
        d.ellipse((x0, y0, x1, y1), fill=255)
    elif kind == "notch":
        r = W * 0.09
        d.rectangle((x0, y0, x1, y1), fill=255)
        for cx, cy in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=0)
    return m.resize((w, h), Image.LANCZOS)


def panel(im, kind, box, paper, line, shadow=0.45):
    """Lays a cut paper panel over the artwork with a soft shadow and flat zari lines."""
    w, h = im.size
    base = shape(kind, w, h, box)
    sh = ImageChops.offset(base, 0, int(w * 0.008)).filter(ImageFilter.GaussianBlur(w * 0.022)).point(lambda v: int(v * shadow))
    im = Image.composite(Image.new("RGB", (w, h), (30, 8, 10)), im, sh)
    im.paste(paper, (0, 0), base)
    u = w / 1080
    for inset, thick in ((0, 7), (15, 2.4), (24, 2.4)):
        a, b = shape(kind, w, h, box, -inset * u), shape(kind, w, h, box, -(inset + thick) * u)
        im.paste(Image.new("RGB", (w, h), line), (0, 0), ImageChops.subtract(a, b))
    return im


def paper(w, h, colour, seed=1):
    rng = np.random.default_rng(seed)
    fine = rng.normal(0, 1, (h, w)).astype(np.float32)
    broad = np.asarray(Image.fromarray((rng.random((h // 24 + 2, w // 24 + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255 - 0.5
    t = 1 + fine * 0.010 + broad * 0.012
    return Image.fromarray(np.clip(np.array(colour, np.float32) * t[..., None], 0, 255).astype(np.uint8))


CREAM = (250, 243, 230); GOLD = (178, 138, 78)

def gulshan(w, h, f):
    a = art("170895", (0.045, 0.045, 0.955, 0.955)); s = a.size
    bare = [a.crop((0, 0, int(s[0] * .36), int(s[1] * .15))), a.crop((int(s[0] * .64), 0, s[0], int(s[1] * .15)))]
    im = quilt(bare, w, h, 300)
    warm = lambda i: Image.fromarray(np.clip(np.asarray(i, np.float32) * [1.10, 1.07, 0.98], 0, 255).astype(np.uint8))
    b = to_width(a.crop((0, int(s[1] * .055), s[0], s[1])), w); y = h - b.height
    if f == "card":
        b = to_width(a.crop((0, int(s[1] * .055), s[0], s[1])), int(w * .74)); x = (w - b.width) // 2
        im.paste(b, (x, h - b.height), feather(b.size, 120, 90, 120, 0))
        return warm(im), dict(x=9, y=5, w=82, h=33, ink="#5A1520", accent="#8A4B16")
    im.paste(b, (0, y), feather(b.size, 0, 130, 0, 0))
    return warm(im), dict(x=8, y=9, w=84, h=35, ink="#5A1520", accent="#8A4B16")

def bundi(w, h, f):
    a = art("314466", (0.085, 0.062, 0.915, 0.945)); s = a.size
    im = quilt([a.crop((0, 0, int(s[0] * .22), int(s[1] * .30))), a.crop((int(s[0] * .80), 0, s[0], int(s[1] * .24)))], w, h, 340)
    b = to_width(a, w if f == "phone" else int(w * .80)); x = (w - b.width) // 2
    im.paste(b, (x, h - b.height + (40 if f == "phone" else 90)), feather(b.size, 0 if f == "phone" else 150, 260, 0 if f == "phone" else 150, 0))
    d = ImageDraw.Draw(im); m = int(w * .028)
    d.rectangle((0, 0, w - 1, h - 1), outline=(166, 52, 40), width=m); d.rectangle((m + 8, m + 8, w - m - 9, h - m - 9), outline=(226, 190, 120), width=4)
    return im, dict(x=10, y=9 if f == "phone" else 6, w=80, h=32 if f == "phone" else 30, ink="#4A1018", accent="#7A2A1C")

def baraat(w, h, f):
    a = art("163797", (0.105, 0.115, 0.915, 0.915)); s = a.size
    im = quilt([a.crop((0, int(s[1] * .02), int(s[0] * .42), int(s[1] * .26)))], w, h, 420)
    m = int(w * .045); b = to_width(a, w - 2 * m); y = h - m - b.height
    im.paste(b, (m, y), feather(b.size, 0, 200, 0, 0))
    red = quilt([art("163797", (0.03, 0.2, 0.085, 0.9))], w, h, 170)
    frame = Image.new("L", (w, h), 255); ImageDraw.Draw(frame).rectangle((m, m, w - m, h - m), fill=0); im.paste(red, (0, 0), frame)
    d = ImageDraw.Draw(im); d.rectangle((m, m, w - m, h - m), outline=(40, 26, 24), width=5); d.rectangle((m + 11, m + 11, w - m - 11, h - m - 11), outline=(225, 188, 110), width=4)
    return im, dict(x=11, y=11 if f == "phone" else 7, w=78, h=40 if f == "phone" else 33, ink="#4A1018", accent="#7A2A1C")

def jharokha(w, h, f):
    a = art("314488", (0.075, 0.045, 0.935, 0.42)); m = int(w * .035)
    b = to_width(a, w - 2 * m); im = quilt([art("314488", (0.30, 0.20, 0.44, 0.30)), art("314488", (0.60, 0.20, 0.80, 0.28))], w, h, 260)
    lower = to_width(art("170873", (0.09, 0.21, 0.91, 0.80)), w - 2 * m); strip = lower.height
    # Only the painted arch is kept. The window it frames is refilled with the same bare paper.
    clear = Image.new("L", b.size, 0); bw, bh = b.size
    ImageDraw.Draw(clear).rounded_rectangle((int(bw * .17), int(bh * .52), int(bw * .83), bh * 2), radius=int(bw * .12), fill=255)
    b.paste(im.crop((0, 0, bw, bh)), (0, 0), clear.filter(ImageFilter.GaussianBlur(bw * .02)))
    im.paste(b, (m, m), feather(b.size, 0, 0, 0, 120))
    im.paste(lower, (m, h - m - strip))
    d = ImageDraw.Draw(im); black = (30, 20, 18)
    d.rectangle((m, h - m - strip - 14, w - m, h - m - strip), fill=(178, 44, 40)); d.rectangle((m, h - m - strip - 24, w - m, h - m - strip - 15), fill=(226, 170, 50))
    side = quilt([art("314488", (0.02, 0.35, 0.065, 0.75))], w, h, 120); frame = Image.new("L", (w, h), 255); ImageDraw.Draw(frame).rectangle((m, m, w - m, h - m), fill=0); im.paste(side, (0, 0), frame)
    d.rectangle((m, m, w - m, h - m), outline=black, width=9)
    return im, dict(x=13, y=25 if f == "phone" else 30, w=74, h=44 if f == "phone" else 32, ink="#5A1520", accent="#9A5A12")

def kesar(w, h, f):
    p = art("170890", (0.596, 0.112, 0.894, 0.880)); back = art("170890", (0.52, 0.03, 0.575, 0.97))
    im = quilt([back], w, h, 180)
    if f == "phone":
        b = to_width(p, int(w * .80)); x, y = (w - b.width) // 2, h - b.height - int(w * .10)
    else:
        b = p.resize((round(p.width * h * .60 / p.height), int(h * .60)), Image.LANCZOS); x, y = (w - b.width) // 2, h - b.height - int(w * .055)
    im.paste(b, (x, y)); d = ImageDraw.Draw(im); g = (224, 190, 120)
    d.rectangle((x - 16, y - 16, x + b.width + 15, y + b.height + 15), outline=g, width=5)
    m = int(w * .035); d.rectangle((m, m, w - m, h - m), outline=g, width=4)
    return im, dict(x=9, y=7 if f == "phone" else 5.5, w=82, h=22.5 if f == "phone" else 23, ink="#FFF3DC", accent="#F1CF8C")

def rani(w, h, f):
    band = art("98465", (0.255, 0.245, 0.925, 0.555)); plain = art("98465", (0.27, 0.62, 0.90, 0.92))
    im = quilt([plain], w, h, 520)
    b = band.resize((int(band.width * (h * .235) / band.height), int(h * .235)), Image.LANCZOS)
    b = cover(b, w, int(h * .235)); b = Image.fromarray(np.clip(np.asarray(b, np.float32) * [1.18, 1.22, 1.0], 0, 255).astype(np.uint8))
    im = Image.fromarray(np.clip(np.asarray(im, np.float32) * [1.02, .86, .95], 0, 255).astype(np.uint8))
    im.paste(b, (0, 0)); im.paste(b.transpose(Image.FLIP_TOP_BOTTOM), (0, h - b.height))
    d = ImageDraw.Draw(im); g = (214, 170, 88)
    for y, s in ((b.height, 1), (h - b.height, -1)):
        for off, t in ((6, 9), (24, 3), (34, 3)): d.rectangle((0, min(y + s * off, y + s * (off + t)), w, max(y + s * off, y + s * (off + t))), fill=g)
    return im, dict(x=8, y=28, w=84, h=44, ink="#FFEBC2", accent="#F0C878")

def raat(w, h, f):
    a = art("108064", (0.09, 0.08, 0.88, 0.90)); a = Image.fromarray(np.clip(np.asarray(a, np.float32) * [1.25, 1.2, 1.35] + [2, 3, 12], 0, 255).astype(np.uint8))
    im = cover(a if f == "card" else a.crop((0, 0, int(a.width * .47), a.height)), w, h)
    centre = quilt([a.crop((int(a.width * .20), int(a.height * .335), int(a.width * .32), int(a.height * .44)))], w, h, 200)
    x = np.linspace(-1, 1, w)[None]; y = np.linspace(-1, 1, h)[:, None]
    r = np.sqrt((x / .92) ** 2 + ((y + .02) / .52) ** 2); m = np.clip((1.18 - r) / .30, 0, 1)
    im.paste(centre, (0, 0), Image.fromarray((m * 255).astype(np.uint8)))
    d = ImageDraw.Draw(im); g = (200, 164, 96)
    for o, t in ((30, 6), (44, 2), (52, 2)): d.rectangle((o, o, w - o, h - o), outline=g, width=t)
    return im, dict(x=11, y=29, w=78, h=42, ink="#F6E3B8", accent="#D9B36C")

def framed(name, box, kind, rect, paper_colour=CREAM, line=GOLD, ink="#5A1520", accent="#8A5A1E", rotate=0, gain=(1, 1, 1), focus=(.5, .5)):
    def build(w, h, f):
        a = art(name, box)
        if rotate: a = a.rotate(rotate, expand=True)
        im = cover(a, w, h, *focus); im = Image.fromarray(np.clip(np.asarray(im, np.float32) * gain, 0, 255).astype(np.uint8))
        r = rect[f]; b = (w * r[0], h * r[1], w * r[2], h * r[3])
        im = panel(im, kind, b, paper(w, h, paper_colour), line)
        top = .30 if kind == "arch" else .16
        ph = (r[3] - r[1]); pw = r[2] - r[0]
        return im, dict(x=round((r[0] + pw * .09) * 100, 1), y=round((r[1] + ph * top) * 100, 1), w=round(pw * 82, 1), h=round(ph * (1 - top - .13) * 100, 1), ink=ink, accent=accent)
    return build

BUILD = dict(
    gulshan=gulshan, bundi=bundi, baraat=baraat, jharokha=jharokha, kesar=kesar, rani=rani, raat=raat,
    bagicha=framed("95555", (.04, .03, .955, .975), "arch", dict(phone=(.13, .17, .87, .83), card=(.18, .13, .82, .87)), gain=(1.03, 1.0, .98)),
    kashida=framed("107873", (.05, .07, .93, .90), "notch", dict(phone=(.12, .24, .88, .76), card=(.15, .20, .85, .80)), paper_colour=(74, 14, 26), line=(214, 176, 104), ink="#F8E6C0", accent="#E3BE7C", gain=(1.06, 1.0, .95)),
    phulkari=framed("107844", (.165, .06, .84, .90), "arch", dict(phone=(.12, .15, .88, .85), card=(.17, .11, .83, .89)), gain=(1.05, .96, .86), ink="#7A1526", accent="#A85A10"),
    kantha=framed("159636", (.045, .05, .50, .95), "oval", dict(phone=(.08, .27, .92, .73), card=(.13, .20, .87, .80)), gain=(1.05, 1.02, .97), paper_colour=(253, 247, 236), line=(168, 40, 44), ink="#8E1F2A", accent="#2F5C62"),
    dakhan=framed("95648", (.05, .035, .95, .965), "notch", dict(phone=(.15, .25, .85, .75), card=(.19, .21, .81, .79)), gain=(1.03, 1.0, .94), ink="#4C5A1C", accent="#A02C3A"),
)

def make(slug):
    zones = {}
    for f, (w, h) in SIZES.items():
        im, zones[f] = BUILD[slug](w, h, f)
        im.save(f"{OUT}/{slug}-{f}.png", compress_level=2)
    return slug, zones


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    zones_file = f"{OUT}/zones.json"
    old = json.load(open(zones_file)) if os.path.exists(zones_file) else {}
    with ProcessPoolExecutor(5) as pool:
        old.update(pool.map(make, [s for s in BUILD if not ONLY or s in ONLY]))
    json.dump({s: old[s] for s in BUILD if s in old}, open(zones_file, "w"), indent=1)
