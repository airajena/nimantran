"""The picture studio. Renders every product picture from the invitation faces.
blender -b --factory-startup -P studio.py -- <faces> <fabric textures> <art> <output> <samples> <scale %> <job> [job ...]
Jobs: phone:gulshan  cards:rani  sign:raat  video:bundi  function:haldi  hero  hero-mobile  set  table  band  doors
Next to each picture a .json file records where the live text belongs.
"""
import bpy, sys, math, json, os, zlib
import numpy as np
from mathutils import Vector, Matrix, Euler
from bpy_extras.object_utils import world_to_camera_view

FACES, FAB, ART, OUT, SPP, SCALE, *JOBS = sys.argv[sys.argv.index("--") + 1:]
sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---- meshes -------------------------------------------------------------
def mesh(name, V, F, uv=None, mat=None, tint=None):
    m = bpy.data.meshes.new(name); m.from_pydata(np.asarray(V, float).tolist(), [], [tuple(int(i) for i in f) for f in F]); m.update()
    if uv is not None:
        l = m.uv_layers.new(name="UVMap"); idx = np.empty(len(m.loops), int); m.loops.foreach_get("vertex_index", idx)
        l.data.foreach_set("uv", np.asarray(uv, float)[idx].ravel())
    m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
    if tint is not None: m.color_attributes.new("tint", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.asarray(tint, float).ravel())
    if mat: m.materials.append(mat)
    o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); return o
def grid(nu, nv):
    i = np.arange(nu * nv).reshape(nv, nu); return np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
def lathe(prof, mat, n=128):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); V = [(r * math.cos(t), r * math.sin(t), z) for r, z in prof for t in a]
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]
    return mesh("lathe", V, F, None, mat)
def rrect(w, h, r, n=20):
    p = []
    for cx, cy, a0 in ((w - r, h - r, 0), (-w + r, h - r, 90), (-w + r, -h + r, 180), (w - r, -h + r, 270)):
        p += [(cx + r * math.cos(math.radians(a0 + 90 * i / n)), cy + r * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]
    return p
def slab(w, h, r, z0, z1, bev, mat):
    """Rounded plate. UVs run 0 to 1 over the front, so a face image can be mapped straight on."""
    rings = [(bev, z0)] + [(bev * (1 - math.sin(a)), z0 + bev * (1 - math.cos(a))) for a in np.linspace(.2, math.pi / 2, 6)] + [(bev * (1 - math.cos(a)), z1 - bev * (1 - math.sin(a))) for a in np.linspace(0, math.pi / 2, 7)]
    V = [(x, y, z) for ins, z in rings for x, y in rrect(w - ins, h - ins, max(r - ins, 1e-4))]; n = len(V) // len(rings)
    F = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rings) - 1) for i in range(n)]
    m = bpy.data.meshes.new("slab"); m.from_pydata(V, [], F + [tuple(range((len(rings) - 1) * n, len(rings) * n)), tuple(reversed(range(n)))]); m.update()
    l = m.uv_layers.new(name="UVMap")
    for lp in m.loops: x, y, _ = V[lp.vertex_index]; l.data[lp.index].uv = ((x + w) / (2 * w), (y + h) / (2 * h))
    m.polygons.foreach_set("use_smooth", [len(p.vertices) == 4 for p in m.polygons]); m.materials.append(mat)
    o = bpy.data.objects.new("slab", m); sc.collection.objects.link(o); return o
def copy(o, x=0, y=0, z=0, rot=(0, 0, 0), s=1):
    c = bpy.data.objects.new(o.name, o.data); sc.collection.objects.link(c); c.location = (x, y, z); c.rotation_euler = rot; c.scale = (s,) * 3 if not isinstance(s, tuple) else s; return c

# ---- materials ----------------------------------------------------------
CACHE = {}
def new(name):
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]
def image(nt, path, data=False, scale=None, rot=0):
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(path, check_existing=True)
    if data: t.image.colorspace_settings.name = "Non-Color"
    if scale:
        u = nt.nodes.new("ShaderNodeUVMap"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (scale,) * 3; mp.inputs["Rotation"].default_value[2] = rot
        nt.links.new(u.outputs[0], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs[0])
    return t
def plain(name, col, rough=.5, metal=0, **k):
    if name in CACHE: return CACHE[name]
    m, nt, b = new(name); b.inputs["Base Color"].default_value = srgb(col); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    for a, v in k.items(): b.inputs[a.replace("_", " ")].default_value = v
    CACHE[name] = m; return m
def printed(path, emit=0, rough=.55, grain=True):
    key = (path, emit)
    if key in CACHE: return CACHE[key]
    m, nt, b = new("print"); t = image(nt, path); nt.links.new(t.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough
    if emit: nt.links.new(t.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = emit; b.inputs["Specular IOR Level"].default_value = .2
    elif grain:
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 90; n.inputs["Detail"].default_value = 4; bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .10; bp.inputs["Distance"].default_value = .003
        nt.links.new(n.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    CACHE[key] = m; return m
def silk(col, zari=False):
    key = ("silk", col, zari)
    if key in CACHE: return CACHE[key]
    m, nt, b = new("silk"); L = nt.links; tex = "crepe_satin" if zari else "rough_linen"
    n = image(nt, f"{FAB}/{tex}/nor_gl.jpg", True, 2.2 if zari else 1.6, .4); d = image(nt, f"{FAB}/{tex}/diffuse.jpg", True, 2.2 if zari else 1.6, .4)
    bw = nt.nodes.new("ShaderNodeRGBToBW"); L.new(d.outputs[0], bw.inputs[0]); r = nt.nodes.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = .05; r.inputs["From Max"].default_value = .6; r.inputs["To Min"].default_value = .78; r.inputs["To Max"].default_value = 1; L.new(bw.outputs[0], r.inputs[0])
    mx = nt.nodes.new("ShaderNodeVectorMath"); mx.operation = "SCALE"; mx.inputs[0].default_value = srgb(col)[:3]; L.new(r.outputs[0], mx.inputs["Scale"]); out = mx.outputs[0]
    nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = .5; L.new(n.outputs[0], nm.inputs["Color"]); prev = nm.outputs[0]
    u = nt.nodes.new("ShaderNodeUVMap")
    if zari:
        s = nt.nodes.new("ShaderNodeSeparateXYZ"); L.new(u.outputs[0], s.inputs[0]); acc = None
        for lo, hi in ((-.985, -.80), (-.775, -.762), (-.745, -.738), (.80, .985), (.762, .775), (.738, .745)):
            a, c, e = (nt.nodes.new("ShaderNodeMath") for _ in range(3)); a.operation = "GREATER_THAN"; c.operation = "LESS_THAN"; e.operation = "MULTIPLY"; a.inputs[1].default_value = lo; c.inputs[1].default_value = hi
            L.new(s.outputs[1], a.inputs[0]); L.new(s.outputs[1], c.inputs[0]); L.new(a.outputs[0], e.inputs[0]); L.new(c.outputs[0], e.inputs[1])
            if acc: q = nt.nodes.new("ShaderNodeMath"); q.operation = "MAXIMUM"; L.new(acc.outputs[0], q.inputs[0]); L.new(e.outputs[0], q.inputs[1]); acc = q
            else: acc = e
        # The broad band carries a real woven gold brocade from the museum sari.
        mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.05, 2.6, 1); L.new(u.outputs[0], mp.inputs[0]); t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f"{ART}/zari.png", check_existing=True); L.new(mp.outputs[0], t.inputs[0])
        g = nt.nodes.new("ShaderNodeRGBToBW"); L.new(t.outputs[0], g.inputs[0]); gr = nt.nodes.new("ShaderNodeMapRange"); gr.inputs["From Min"].default_value = .10; gr.inputs["From Max"].default_value = .34; L.new(g.outputs[0], gr.inputs[0])
        gm = nt.nodes.new("ShaderNodeMix"); gm.data_type = "RGBA"; L.new(gr.outputs[0], gm.inputs[0]); gm.inputs[6].default_value = srgb("#A8692A"); gm.inputs[7].default_value = srgb("#F2CB78")
        mm = nt.nodes.new("ShaderNodeMix"); mm.data_type = "RGBA"; L.new(acc.outputs[0], mm.inputs[0]); L.new(out, mm.inputs[6]); L.new(gm.outputs[2], mm.inputs[7]); out = mm.outputs[2]
        ml = nt.nodes.new("ShaderNodeMath"); ml.operation = "MULTIPLY"; L.new(acc.outputs[0], ml.inputs[0]); ml.inputs[1].default_value = .7; L.new(ml.outputs[0], b.inputs["Metallic"])
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Distance"].default_value = .004; L.new(acc.outputs[0], bp.inputs["Strength"]); L.new(gr.outputs[0], bp.inputs["Height"]); L.new(prev, bp.inputs["Normal"]); prev = bp.outputs[0]
    else:
        for sx, sy, st, ds in ((3, 150, .5, .004), (170, 4, .28, .003)):
            mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (sx, sy, 1); mp.inputs["Rotation"].default_value[2] = .4; L.new(u.outputs[0], mp.inputs[0]); no = nt.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 1; no.inputs["Detail"].default_value = 3; L.new(mp.outputs[0], no.inputs["Vector"])
            bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = st; bp.inputs["Distance"].default_value = ds; L.new(no.outputs[0], bp.inputs["Height"]); L.new(prev, bp.inputs["Normal"]); prev = bp.outputs[0]
    L.new(out, b.inputs["Base Color"]); L.new(prev, b.inputs["Normal"]); b.inputs["Roughness"].default_value = .52; b.inputs["Sheen Weight"].default_value = .30; b.inputs["Sheen Roughness"].default_value = .35; b.inputs["Specular IOR Level"].default_value = .32
    CACHE[key] = m; return m
def petalmat(name, tip, base, sub=.3, rough=.6, spec=.25):
    m, nt, b = new(name); L = nt.links; u = nt.nodes.new("ShaderNodeUVMap"); s = nt.nodes.new("ShaderNodeSeparateXYZ"); L.new(u.outputs[0], s.inputs[0])
    r = nt.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].color = srgb(base); e[1].color = srgb(tip); e[0].position = .08; e[1].position = .85; L.new(s.outputs[1], r.inputs[0])
    a = nt.nodes.new("ShaderNodeVertexColor"); a.layer_name = "tint"; mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1; L.new(r.outputs[0], mx.inputs[6]); L.new(a.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], b.inputs["Base Color"])
    w = nt.nodes.new("ShaderNodeTexWave"); w.inputs["Scale"].default_value = 6; w.inputs["Distortion"].default_value = 1.5; L.new(u.outputs[0], w.inputs[0]); bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .18; bp.inputs["Distance"].default_value = .004; L.new(w.outputs[1], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = spec
    t = nt.nodes.new("ShaderNodeBsdfTranslucent"); L.new(mx.outputs[2], t.inputs[0]); ms = nt.nodes.new("ShaderNodeMixShader"); ms.inputs[0].default_value = sub; L.new(b.outputs[0], ms.inputs[1]); L.new(t.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], nt.nodes["Material Output"].inputs[0]); return m
def metal(name, dark, light, r0=.45, r1=.2):
    m, nt, b = new(name); L = nt.links; b.inputs["Metallic"].default_value = 1; tc = nt.nodes.new("ShaderNodeTexCoord"); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 7; n.inputs["Detail"].default_value = 8; L.new(tc.outputs["Object"], n.inputs["Vector"])
    c = nt.nodes.new("ShaderNodeValToRGB"); c.color_ramp.elements[0].color = srgb(dark); c.color_ramp.elements[1].color = srgb(light); c.color_ramp.elements[0].position = .28; c.color_ramp.elements[1].position = .55; L.new(n.outputs[0], c.inputs[0]); L.new(c.outputs[0], b.inputs["Base Color"])
    r = nt.nodes.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value = r0; r.inputs["To Max"].default_value = r1; L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs["Roughness"]); return m
def powder(name, col):
    m, nt, b = new(name); b.inputs["Base Color"].default_value = srgb(col); b.inputs["Roughness"].default_value = .95; n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 55; n.inputs["Detail"].default_value = 9; bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .8; bp.inputs["Distance"].default_value = .012; tc = nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(tc.outputs["Object"], n.inputs["Vector"]); nt.links.new(n.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"]); return m
def plaster(col):
    key = ("plaster", col)
    if key in CACHE: return CACHE[key]
    m, nt, b = new("plaster"); L = nt.links; tc = nt.nodes.new("ShaderNodeTexCoord"); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 1.6; n.inputs["Detail"].default_value = 10; L.new(tc.outputs["Object"], n.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = .3; r.inputs["From Max"].default_value = .7; r.inputs["To Min"].default_value = .86; r.inputs["To Max"].default_value = 1.04; L.new(n.outputs[0], r.inputs[0]); v = nt.nodes.new("ShaderNodeVectorMath"); v.operation = "SCALE"; v.inputs[0].default_value = srgb(col)[:3]; L.new(r.outputs[0], v.inputs["Scale"]); L.new(v.outputs[0], b.inputs["Base Color"])
    n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 22; n2.inputs["Detail"].default_value = 8; L.new(tc.outputs["Object"], n2.inputs["Vector"]); bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .22; bp.inputs["Distance"].default_value = .015; L.new(n2.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"]); b.inputs["Roughness"].default_value = .85; CACHE[key] = m; return m

# ---- flowers and props, built once and copied ---------------------------
def petal(L, W, curl, ruffle, seed, point=0., nu=11, nv=11, cup=.30):
    q = np.random.default_rng(seed); U, V = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv))
    blunt = .20 + .80 * np.sin(np.clip(V * 1.02, 0, 1) * math.pi * .60) ** 1.1; sharp = np.clip(np.sin(np.pi * np.clip(V, 0, 1) ** .82), 0, 1) ** .72 + .05 * (1 - V)
    w = W * (blunt * (1 - point) + sharp * point); fr = ruffle * V ** 2.2 * (np.sin(U * 7 + q.uniform(0, 6)) + .6 * np.sin(U * 13 + q.uniform(0, 6)))
    return np.stack([U * w, L * V * (1 - .10 * U ** 2 * V * (1 - point)) + fr * .35 * L, curl * L * V ** 2 + cup * W * U ** 2 * (.4 + V) + fr * L * .8], -1).reshape(-1, 3), grid(nu, nv), np.stack([U * .5 + .5, V], -1).reshape(-1, 2)
def place(v, m): return v @ np.array(m.to_3x3()).T + np.array(m.translation)
def join(name, parts, mat):
    V, F, UV, C, k = [], [], [], [], 0
    for v, f, uv, c in parts: V.append(v); F.append(f + k); UV.append(uv); C.append(np.tile([*c, 1.], (len(v), 1))); k += len(v)
    return mesh(name, np.concatenate(V), np.concatenate(F), np.concatenate(UV), mat, np.concatenate(C))
def bloom(name, mat, seed, n, R, el0, el1, len0, len1, wide, ruffle, rise, spread, curl=.25, point=0., gamma=.85, res=11, cup=.30):
    q = np.random.default_rng(seed); parts = []
    for i in range(n):
        f = (i + .5) / n; a = i * 2.39996 + q.normal(0, .10); el = math.radians(el0 + (el1 - el0) * f ** gamma + q.normal(0, 4)); L = R * (len0 + (len1 - len0) * f) * q.uniform(.92, 1.08)
        v, F, uv = petal(L, L * wide * q.uniform(.9, 1.1), curl, ruffle * q.uniform(.7, 1.3), int(q.integers(1e9)), point, res, res, cup)
        r0 = R * spread * f ** .62; z0 = R * rise * (1 - .7 * f ** 1.5)
        m = Matrix.Translation((r0 * math.cos(a), r0 * math.sin(a), z0)) @ Matrix.Rotation(a - math.pi / 2, 4, "Z") @ Matrix.Rotation(el, 4, "X") @ Matrix.Rotation(q.normal(0, .15), 4, "Y"); t = q.uniform(.82, 1.1) * (.82 + .18 * f)
        parts.append((place(v, m), F, uv, (t, t * q.uniform(.95, 1.03), t)))
    return join(name, parts, mat)
amber = petalmat("amber", "#FFC93F", "#EE9716", .34); orange = petalmat("orange", "#F79A22", "#D5600E", .32); rose = petalmat("rose", "#F6B6C4", "#D2527E", .36); fuchsia = petalmat("fuchsia", "#E77AA0", "#A92358", .34); blush = petalmat("blush", "#FBE1DD", "#EBA0A8", .38); white = petalmat("white", "#FFFBF1", "#EEF0CC", .35); green = petalmat("leaf", "#3F6B2E", "#5E8A3C", .18, .32, .55); gold = metal("gold", "#A8742A", "#F0C878", .32, .12); brass = metal("brass", "#7A5626", "#D9B060")
LIB = {}
LIB["mari1"] = bloom("mari1", amber, 1, 230, .20, 86, 8, .30, .60, .48, .08, .52, .50); LIB["mari2"] = bloom("mari2", orange, 2, 210, .20, 86, 8, .30, .60, .48, .08, .52, .50)
LIB["peony1"] = bloom("peony1", rose, 3, 95, .27, 82, 14, .42, .80, .62, .035, .55, .30, .34, gamma=1.0); LIB["peony2"] = bloom("peony2", blush, 4, 90, .25, 82, 14, .42, .80, .62, .035, .55, .30, .34, gamma=1.0)
LIB["peony3"] = bloom("peony3", fuchsia, 5, 100, .27, 82, 14, .42, .80, .62, .035, .55, .30, .34, gamma=1.0)
LIB["mogra"] = bloom("mogra", white, 6, 15, .085, 76, 14, .7, .95, .36, .02, .2, .10, .1)
def sprig(seed, n=9, L=.34, W=.075):
    q = np.random.default_rng(seed); parts = []; stem = []
    for i in range(n):
        f = i / (n - 1); y = f * .55; x = .05 * math.sin(f * 2.4); side = 1 if i % 2 else -1; s = (1 - .45 * f) * q.uniform(.85, 1.1); v, F, uv = petal(L * s, W * s, -.12 + q.normal(0, .08), .01, int(q.integers(1e9)), 1., 9, 15)
        ang = (side * (.95 - .55 * f) if i < n - 1 else 0) + q.normal(0, .08); m = Matrix.Translation((x, y, .03)) @ Matrix.Rotation(-ang, 4, "Z") @ Matrix.Rotation(q.uniform(.05, .28), 4, "X") @ Matrix.Rotation(q.normal(0, .25), 4, "Y"); t = q.uniform(.75, 1.15); parts.append((place(v, m), F, uv, (t, t, t * .9)))
    v, F, uv = petal(.6, .007, 0, 0, 1, 0, 3, 9); parts.append((v + [0, -.05, .03], F, uv, (.8, .8, .6))); return join("sprig", parts, green)
LIB["leaf1"] = sprig(21); LIB["leaf2"] = sprig(22, 7, .30, .085)
def bangle(mat, R, r, twist=0, beads=0):
    nu, nv = 200, 14; a, c = np.meshgrid(np.linspace(0, 2 * np.pi, nu), np.linspace(0, 2 * np.pi, nv)); rr = r * (1 + twist * np.sin(a * 46 + c * 2)); V = np.stack([(R + rr * np.cos(c)) * np.cos(a), (R + rr * np.cos(c)) * np.sin(a), r + rr * np.sin(c) * 1.5], -1).reshape(-1, 3); return mesh("bangle", V, grid(nu, nv), None, mat)
glassw = plain("glassw", "#8E1230", .06, 0, Transmission_Weight=.55, Coat_Weight=1.); glassg = plain("glassg", "#0F6A48", .06, 0, Transmission_Weight=.55, Coat_Weight=1.)
B = [bangle(gold, .31, .014, .22), bangle(glassw, .305, .009), bangle(glassg, .305, .009), bangle(gold, .315, .020, .30)]
bowl = lathe([(.001, 0), (.07, 0), (.075, .008), (.11, .03), (.145, .07), (.155, .10), (.161, .104), (.155, .108), (.146, .10), (.13, .07), (.09, .045), (.001, .04)], brass)
haldi = powder("haldi", "#F0A818"); kumkum = powder("kumkum", "#B4122A"); heap = [lathe([(.001, .118), (.05, .108), (.10, .092), (.139, .078)], m) for m in (haldi, kumkum)]
LAMP = lathe([(.001, 0), (.05, .004), (.085, .022), (.105, .050), (.110, .056), (.104, .058), (.082, .036), (.045, .022), (.001, .020)], brass, 72); OIL = lathe([(.001, .046), (.092, .046)], plain("oil", "#7A4C14", .04, 0, Coat_Weight=1.), 48)
HENNA = lathe([(.001, .112), (.05, .104), (.10, .090), (.139, .078)], powder("henna", "#5C5A22")); INDIGO = lathe([(.001, .115), (.05, .106), (.10, .091), (.139, .078)], powder("indigo", "#27418C"))
flame, fnt, fb = new("fire"); fb.inputs["Emission Color"].default_value = (1, .50, .12, 1); fb.inputs["Emission Strength"].default_value = 5.; FLAME = lathe([(.0001, 0), (.012, .012), (.016, .030), (.010, .058), (.0001, .090)], flame, 28)
BELL = lathe([(.0001, .034), (.008, .033), (.022, .024), (.028, .008), (.027, -.008), (.018, -.024), (.0001, -.030)], gold, 32)
for o in list(sc.objects): o.location.z = -50
STOCK = set(o.name for o in sc.objects)
def bowlof(x, y, z, k, s=1):
    copy(bowl, x, y, z, (0, 0, 0), s); copy(heap[k], x, y, z, (0, 0, 0), s)
def bangles(x, y, z, seed=1, s=1):
    q = np.random.default_rng(seed); h = z
    for i, k in enumerate((3, 1, 0, 2, 1, 0)): copy(B[k], x + q.normal(0, .025) + i * .012, y + q.normal(0, .025), h, (q.normal(0, .03), q.normal(0, .03), q.uniform(0, 6)), s); h += (.040 if k in (0, 3) else .024) * s

# ---- cloth --------------------------------------------------------------
R5 = np.random.default_rng(5); WV = [(R5.uniform(.6, 1.8), R5.uniform(0, 6.28), R5.uniform(0, 6.28)) for _ in range(7)]
def warp(x, y, k=0): return sum(np.sin(f * (x * math.cos(a) + y * math.sin(a)) + p + k * 1.7) / f for f, a, p in WV) / 3.2
class Cloth:
    def __init__(s, flats, calm=None, amp=1., shift=(0, 0)): s.f, s.c, s.a, s.o = flats, calm, amp, shift
    def __call__(s, x, y):
        x = np.asarray(x, float); y = np.asarray(y, float); X, Y = x + s.o[0], y + s.o[1]; w, w2 = warp(X, Y), warp(X * 1.3 + 2, Y * 1.3 - 1, 1); h = 0
        for ang, fr, am, k in ((.72, 8.5, .15, .9), (.42, 13.5, .06, 1.1), (1.10, 23., .014, .8)):
            p = fr * (X * math.cos(ang) + Y * math.sin(ang)) + k * 2.1 * w + .9 * w2 * k; h = h + am * (.5 + .5 * np.sin(p + .55 * np.sin(p))) ** 2 * (.6 + .4 * np.sin(1.9 * p / fr + k * 3))
        flat = 1.
        for cx, cy, a, hw, hh in s.f:
            u = (x - cx) * math.cos(a) + (y - cy) * math.sin(a); v = -(x - cx) * math.sin(a) + (y - cy) * math.cos(a); flat = np.minimum(flat, smooth(-.03, .24, np.maximum(np.abs(u) - hw, np.abs(v) - hh)))
        return h * s.a * (.08 + .92 * flat) * (1 if s.c is None else s.c(x, y))
def lay(H, col, x0, x1, y0, y1, mat=None):
    nx, ny = int((x1 - x0) * 230), int((y1 - y0) * 230); X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny))
    return mesh("cloth", np.stack([X, Y, H(X, Y)], -1).reshape(-1, 3), grid(nx, ny), np.stack([X, Y], -1).reshape(-1, 2), mat or silk(col))
def sari(H, p0, p1, p2, width, col, pleats=5, seed=3, lift=.012):
    ns, nt = 760, 420; q = np.random.default_rng(seed); s = np.linspace(0, 1, ns); S, T = np.meshgrid(s, np.linspace(-1, 1, nt)); p0, p1, p2 = map(np.array, (p0, p1, p2))
    c = np.outer((1 - s) ** 2, p0) + np.outer(2 * s * (1 - s), p1) + np.outer(s * s, p2); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; n = np.stack([-d[:, 1], d[:, 0]], 1); wv = width * (1 + .1 * np.sin(4.2 * s + q.uniform(0, 6)))
    inner = smooth(.98, .62, np.abs(T)); ph = pleats * np.pi * (T + .10 * np.sin(3.1 * S + 1.4 * T + q.uniform(0, 6)) + .05 * np.sin(7 * S + q.uniform(0, 6))); amp = (.35 + .65 * (.5 + .5 * np.sin(2.3 * T + 5.7 * S + q.uniform(0, 6)))) * (.25 + .75 * inner)
    off = T * wv + .030 * amp * np.sin(2 * ph); x = c[:, 0] + n[:, 0] * off; y = c[:, 1] + n[:, 1] * off; z = H(x, y) + lift + .085 * amp * (.5 + .5 * np.cos(ph)) ** 1.35 * smooth(1., .86, np.abs(T))
    ln = np.linalg.norm(np.diff(c, axis=0), axis=1).sum(); o = mesh("sari", np.stack([x, y, z], -1).reshape(-1, 3), grid(ns, nt), np.stack([S * ln, T], -1).reshape(-1, 2), silk(col, True)); m = o.modifiers.new("s", "SOLIDIFY"); m.thickness = .004; return o

# ---- products -----------------------------------------------------------
frame = plain("frame", "#3A3633", .26, 1); glass = plain("glass", "#050505", .06)
PW, PH = .334, .7236
FACE = []
def phone(face, x, y, z, a=0, s=1, upright=False, name="phone"):
    root = bpy.data.objects.new("phone", None); sc.collection.objects.link(root)
    parts = [slab(.362, .752, .118, 0, .082, .016, frame), slab(.350, .740, .108, .07, .0835, .003, glass), slab(PW, PH, .094, .08, .0842, .0004, printed(f"{FACES}/{face}-phone.png", .55)), slab(.052, .0155, .0154, .08, .0848, .0004, glass)]
    parts[3].location.y = .678
    for by, l in ((.30, .07), (.12, .05), (0, .05)): k = slab(.006, l, .0055, .03, .052, .002, frame); k.location = (-.364, by, 0); parts.append(k)
    for o in parts: o.parent = root
    root.location = (x, y, z); root.rotation_euler = (math.pi / 2 if upright else 0, 0, 0) if upright else (0, 0, a); root.scale = (s,) * 3; FACE.append((name, root, PW, PH, .0842)); return root
def card(face, x, y, z, a, w=.46, name="card", kind="card", edge="#E9DCC6", tilt=(0, 0)):
    h = w * 1.4; root = bpy.data.objects.new("card", None); sc.collection.objects.link(root)
    b = slab(w, h, .004, 0, .014, .002, plain("edge" + edge, edge, .7)); f = slab(w - .0005, h - .0005, .004, .012, .0146, .0004, printed(f"{FACES}/{face}-card.png")); b.parent = f.parent = root; root.location = (x, y, z); root.rotation_euler = (*tilt, a); FACE.append((name, root, w, h, .0146)); return root
def photo(path, x, y, z, a, w=.40, h=.50):
    root = bpy.data.objects.new("photo", None); sc.collection.objects.link(root); b = slab(w, h, .004, 0, .010, .002, plain("white paper", "#F7F1E6", .6)); f = slab(w - .035, h - .075, .001, .009, .0104, .0002, printed(path, 0, .28, False)); f.location.y = .035
    b.parent = f.parent = root; root.location = (x, y, z); root.rotation_euler = (0, 0, a)
def petals(H, spots, n, mats, seed, avoid=()):
    q = np.random.default_rng(seed); k = 0; tries = 0; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    while k < n and tries < 400:
        tries += 1; cx, cy, r = spots[int(q.integers(len(spots)))]; x, y = q.normal(cx, r), q.normal(cy, r)
        if any(abs((x - a) * math.cos(t) + (y - b) * math.sin(t)) < w and abs(-(x - a) * math.sin(t) + (y - b) * math.cos(t)) < h for a, b, t, w, h in avoid): continue
        hits = [sc.ray_cast(dg, (x + i, y + j, 3), (0, 0, -1))[1].z for i in (-.03, 0, .03) for j in (-.03, 0, .03)]
        if max(hits) - min(hits) > .06: continue
        v, F, uv = petal(.10 * q.uniform(.7, 1.2), .044 * q.uniform(.8, 1.2), q.uniform(.1, .35), .04, int(q.integers(1e9))); t = q.uniform(.88, 1.1); o = join("loose", [(v, F, uv, (t, t, t))], mats[int(q.integers(len(mats)))]); o.location = (x, y, max(hits) + .012); o.rotation_euler = (q.normal(0, .12), q.normal(0, .12), q.uniform(0, 6.28)); k += 1

# ---- light, camera, output ----------------------------------------------
def aim(o, t): o.rotation_euler = (Vector(t) - o.location).to_track_quat("-Z", "Y").to_euler()
def area(loc, target, size, energy, col):
    l = bpy.data.lights.new("a", "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = size; l.energy = energy; l.color = col; o = bpy.data.objects.new("a", l); o.location = loc; aim(o, target); sc.collection.objects.link(o)
w = sc.world or bpy.data.worlds.new("w"); sc.world = w
if not w.node_tree: w.use_nodes = True
BG = w.node_tree.nodes["Background"]
def toplight(power=1., amb=.50):
    BG.inputs[0].default_value = (1, .96, .91, 1); BG.inputs[1].default_value = amb; area((-4.0, 3.4, 3.8), (0, 0, 0), (1.6, 2.1), 500 * power, (1, .93, .85)); area((3.5, -2.5, 4), (0, 0, 0), (4, 4), 34, (1, .95, .90))
def camera(loc, rot, width, lens=80, focus=None, fstop=1.4):
    c = bpy.data.cameras.new("c"); c.sensor_width = 54; c.sensor_fit = "HORIZONTAL"; c.lens = lens; o = bpy.data.objects.new("c", c); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; sc.camera = o
    if focus: c.dof.use_dof = True; c.dof.focus_distance = focus; c.dof.aperture_fstop = fstop
def above(cx, cy, width, top=.12): d = width * 80 / 54; camera((cx, cy, d + .05), (0, 0, 0), width, 80, d + .05 - top)
def render(name, W, H, exposure=-.05):
    r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, int(SCALE); r.filepath = f"{OUT}/{name}.png"; r.image_settings.color_depth = "8"; sc.view_settings.exposure = exposure; bpy.context.view_layer.update(); faces = []
    for nm, root, hw, hh, z in FACE:
        P = [world_to_camera_view(sc, sc.camera, root.matrix_world @ Vector(p)) for p in ((-hw, hh, z), (hw, hh, z), (-hw, -hh, z), (hw, -hh, z))]; P = [np.array((p.x * W, (1 - p.y) * H)) for p in P]; mid = sum(P) / 4; e = P[1] - P[0]
        faces.append(dict(name=nm, cx=round(mid[0] / W * 100, 3), cy=round(mid[1] / H * 100, 3), w=round(float(np.linalg.norm(e)) / W * 100, 3), h=round(float(np.linalg.norm(P[2] - P[0])) / H * 100, 3), rot=round(math.degrees(math.atan2(e[1], e[0])), 3)))
    json.dump(faces, open(f"{OUT}/{name}.json", "w")); bpy.ops.render.render(write_still=True); print("DONE", name, flush=True)
def clear():
    FACE.clear()
    for o in list(sc.objects):
        if o.name not in STOCK: bpy.data.objects.remove(o, do_unlink=True)
    for m in [m for m in bpy.data.meshes if m.users == 0]: bpy.data.meshes.remove(m)

# ---- scenes -------------------------------------------------------------
LOOK = dict(  # cloth, second cloth, flowers, loose petals
    gulshan=("#8C1B33", "#E7CFA6", ("peony1", "mari1", "peony2"), rose), bundi=("#C9673F", "#7E1A2B", ("peony2", "mari2", "peony1"), blush), baraat=("#D79A2C", "#A3202F", ("mari2", "mari1", "peony3"), orange), jharokha=("#A02E58", "#E2A33A", ("peony3", "mari1", "peony2"), amber),
    kesar=("#EBB596", "#A8283F", ("mari1", "mari2", "peony2"), amber), rani=("#EAD3BF", "#A81F56", ("peony3", "peony1", "peony2"), rose), raat=("#D9C09A", "#27305F", ("peony2", "mogra", "peony1"), blush), bagicha=("#1F5444", "#D8A540", ("peony1", "peony3", "mari1"), rose),
    kashida=("#E8D2AC", "#7C1A2C", ("peony1", "mari2", "peony2"), rose), phulkari=("#E29A24", "#8E1B2C", ("mari1", "mari2", "peony1"), amber), kantha=("#A3283A", "#E9D2AE", ("peony3", "mari1", "peony2"), amber), dakhan=("#8FA06B", "#B03A4C", ("peony1", "peony2", "mari1"), rose))
def seeded(s): return np.random.default_rng(zlib.crc32(s.encode()))
def corner(H, x, y, look, q, s=1., big=True):
    """A loose gathering of flowers and leaves, as if just put down."""
    z = float(H(x, y)) + .01
    for i in range(3 if big else 2): a = q.uniform(0, 6.28); copy(LIB["leaf1" if i % 2 else "leaf2"], x, y, z + .02 * i, (0, 0, a), s * q.uniform(.85, 1.05))
    f = look[2]; n0 = f[0]; dz = z + .06
    copy(LIB[n0], x, y, dz, (q.normal(0, .15), q.normal(0, .15), q.uniform(0, 6)), s * 1.15)
    for i, k in enumerate(f[1:3] if big else f[1:2]):
        a = q.uniform(0, 6.28) if not big else i * 2.3 + q.uniform(-.4, .4) + 1; d = .38 * s; xx, yy = x + d * math.cos(a), y + d * math.sin(a); zz = float(H(xx, yy)) + .05
        if k == "mogra": [copy(LIB[k], xx + q.normal(0, .07), yy + q.normal(0, .07), zz, (q.normal(0, .3), q.normal(0, .3), q.uniform(0, 6)), s * 1.1) for _ in range(5)]
        else: copy(LIB[k], xx, yy, zz, (q.normal(0, .2), q.normal(0, .2), a), s * .85)
def s_phone(k):
    q = seeded("phone" + k); L = LOOK[k]; a = math.radians(q.choice([-7, -5, 6, 8])); H = Cloth([(0, 0, a, .40, .80)], shift=(q.uniform(-4, 4), q.uniform(-4, 4))); side = 1 if a > 0 else -1
    lay(H, L[0], -1.15, 1.15, -1.35, 1.35); sari(H, (side * -1.3, .35), (side * -.55, .95), (side * .25, 1.6), .30, L[1], 5, int(q.integers(99))); z = float(H(0, 0)) + .012; phone(k, 0, 0, z, a)
    corner(H, side * .62, -.80, L, q, .95); v = q.integers(3); x, y = side * -.66, -.62
    if v == 0: bangles(side * -.72, -.78, float(H(x, y)) + .03, int(q.integers(99)), .8)
    elif v == 1: bowlof(side * -.60, -.70, float(H(x, y)) + .01, int(q.integers(2)), 1.0)
    else: copy(LIB[L[2][1]] if L[2][1] in ("mari1", "mari2", "peony1") else LIB["mari1"], side * -.60, -.80, float(H(x, y)) + .02, (.1, 0, 1), .9)
    petals(H, [(side * .56, -.30, .10), (side * -.55, -.35, .10), (side * .60, .25, .12)], 9, [L[3]], int(q.integers(999)), [(0, 0, a, .42, .82)]); toplight(); above(0, 0, 1.56); render(f"phone-{k}", 1200, 1500)
def s_cards(k):
    q = seeded("cards" + k); L = LOOK[k]; H = Cloth([(0, 0, 0, .75, .85)], shift=(q.uniform(-4, 4), q.uniform(-4, 4)), amp=.9); lay(H, L[0], -1.35, 1.35, -1.6, 1.6); sari(H, (-1.5, -.6), (-.6, -1.0), (.1, -1.8), .32, L[1], 5, int(q.integers(99)))
    z = float(H(0, 0)) + .06; m = q.choice([-1, 1]); card(k, m * -.36, .27, z, math.radians(m * 13), .40, "first"); card(k, m * .38, .12, z + .02, math.radians(m * -9), .40, "second"); card(k, m * -.02, -.20, z + .055, math.radians(m * 2.5), .43, "main")
    corner(H, m * .78, -.92, L, q, 1.0); bowlof(m * -.80, -.80, .06, int(q.integers(2)), 1.05); petals(H, [(m * .72, -.35, .12), (m * -.75, -.45, .10), (0, 1.0, .2)], 9, [L[3]], int(q.integers(999)), [(0, -.1, 0, .78, .9)]); toplight(); above(0, -.02, 1.95, .2); render(f"cards-{k}", 1200, 1500)
def wall(col, floor, cam_w, niche=False):
    p = mesh("wall", [(-6, 0, -2), (6, 0, -2), (6, 0, 7), (-6, 0, 7)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], plaster(col)); f = mesh("floor", [(-6, -6, 0), (6, -6, 0), (6, 0, 0), (-6, 0, 0)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], plaster(floor))
def leafshadow(seed):
    q = np.random.default_rng(seed)
    for i in range(16): copy(LIB["leaf1"], -3.1 + q.normal(0, .5), -2.9 + q.normal(0, .5), 3.0 + q.normal(0, .55), (q.uniform(0, 3), q.uniform(0, 3), q.uniform(0, 6)), q.uniform(1.3, 2.2))
def frontlight(): BG.inputs[0].default_value = (1, .93, .85, 1); BG.inputs[1].default_value = .55; area((-4.2, -4.0, 4.0), (0, 0, 1), (.7, .7), 560, (1, .90, .77)); area((3.5, -5, 2.5), (0, 0, 1), (4, 4), 70, (1, .95, .9))
def cyl(a, b, r, mat): a, b = Vector(a), Vector(b); d = b - a; o = lathe([(.0001, 0), (r, 0), (r, d.length), (.0001, d.length)], mat, 28); o.location = a; o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); return o
def heapup(x, y, look, q, s=1., n=7):
    F = [i for i in look[2] if i != "mogra"]
    for i in range(n): copy(LIB["leaf1" if i % 2 else "leaf2"], x + q.normal(0, .16 * s), y + q.normal(0, .06), .06 + abs(q.normal(0, .08)), (q.uniform(.5, 1.5), q.normal(0, .5), q.uniform(-1.4, 1.4)), s * 1.05)
    for i in range(n + 2):
        k = F[i % len(F)]; xx = x + q.uniform(-.34, .34) * s; zz = .13 + q.uniform(0, .34) * s * max(.2, 1 - abs(xx - x) / (.4 * s)); r = (1.15 + q.normal(0, .25), q.normal(0, .3), q.uniform(-.5, .5)); yy = y - .10 - q.uniform(0, .12)
        copy(LIB[k], xx, yy, zz, r, s * q.uniform(.8, 1.08))
def s_sign(k):
    q = seeded("sign" + k); L = LOOK[k]; light = {"gulshan": "#E9D3B4", "bundi": "#E8C3A6", "baraat": "#EBCB8E", "jharokha": "#E7B7B0", "kesar": "#EFCDB4", "rani": "#EBCFC4", "raat": "#DCCBB0", "bagicha": "#BFC9AE", "kashida": "#E7D5B6", "phulkari": "#EDC27E", "kantha": "#DDA89B", "dakhan": "#CFD0AE"}[k]
    wall(light, "#D9BFA0", 3); y = -.55; w, h = .62, .868; zc = 1.42
    for sx in (-1, 1): cyl((sx * .62, y - .02, 0), (sx * .20, y + .10, 2.62), .018, brass)
    cyl((0, y + .5, 0), (0, y + .10, 2.6), .018, brass); cyl((-.66, y - .045, zc - h - .03), (.66, y - .045, zc - h - .03), .022, brass)
    root = card(k, 0, y - .06, zc, 0, w, "sign", tilt=(math.pi / 2, 0))
    for px, pz, sx, sz in ((0, zc + h + .02, w + .04, .022), (0, zc - h - .02, w + .04, .022), (-w - .02, zc, .022, h + .04), (w + .02, zc, .022, h + .04)): f = slab(sx, sz, .004, 0, .05, .006, gold); f.location = (px, y - .035, pz); f.rotation_euler = (math.pi / 2, 0, 0)
    m = q.choice([-1, 1]); heapup(m * .62, y - .22, L, q, 1.05, 8); heapup(-m * .74, y - .15, L, q, .7, 4); leafshadow(int(q.integers(99))); frontlight(); camera((0, -7.2, 1.30), (math.pi / 2, 0, 0), 2, 54 * 6.55 / 2.24, 6.55, 2.0); render(f"sign-{k}", 1200, 1500)
def s_video(k):
    q = seeded("video" + k); L = LOOK[k]; wall(L[0], "#E2C9A6", 3); m = q.choice([-1, 1]); y = -.55
    st = slab(1.6, .55, .02, 0, .16, .012, plaster("#E6CDA8")); st.location = (0, y, 0); phone(k, 0, y - .02, .16 + .752, upright=True, name="phone")
    for o0, (x, s, n) in enumerate(((m * .66, .72, 6), (-m * .60, .40, 2))):
        before = set(sc.objects); heapup(x, y - .02, L, q, s, n)
        for o in set(sc.objects) - before: o.location.z += .14
    leafshadow(int(q.integers(99))); frontlight(); camera((0, -7.2, .93), (math.pi / 2, 0, 0), 2, 54 * 6.6 / 1.62, 6.6, 2.0); render(f"video-{k}", 1200, 1500)
def s_hero(mobile):
    q = np.random.default_rng(8); L = LOOK["gulshan"]; paper = plaster("#F6EBDD")
    if mobile: px, py, a = .04, -.10, math.radians(-6); cx, W = 0, 1.78
    else: px, py, a = .30, 0, math.radians(-6); cx, W = -.42, 3.72
    base = lambda x, y: np.zeros_like(np.asarray(x, float)); mesh("table", [(-4, -3, 0), (4, -3, 0), (4, 3, 0), (-4, 3, 0)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], paper); H = base
    if mobile: sari(H, (.10, 1.75), (.75, .80), (1.35, -.35), .42, "#98193A", 6, 3)
    else: sari(H, (.35, 1.9), (1.10, .75), (2.1, -.35), .56, "#98193A", 7, 3)
    card("bagicha", px + .52, py + .28, .10, math.radians(11), .40, "right"); card("kesar", px - .50, py + .20, .02, math.radians(9), .38, "left"); photo(f"{ART}/a14.jpg", px + .62, py - .42, .125, math.radians(-10), .33, .42)
    phone("gulshan", px, py, .15, a, name="phone")
    for x, y, r, k, s in ((px - .60, py - .62, .4, "peony1", 1.15), (px - .88, py - .78, 1.4, "mari1", 1.0), (px - .52, py - .92, 2.0, "peony2", 1.0), (px + .50, py - .93, .8, "mari2", 1.05)): copy(LIB[k], x, y, .10, (q.normal(0, .15), q.normal(0, .15), r), s)
    for x, y, r, s in ((px - .72, py - .66, 1.9, 1.1), (px - .62, py - .80, .9, 1.15), (px - .85, py - .72, 2.9, .95), (px - .60, py - .75, -.3, .9), (px + .55, py - .85, -1.9, 1.0)): copy(LIB["leaf1"], x, y, .03, (0, 0, r), s)
    copy(LIB["peony3"], px + 1.02, py + .58, .16, (.08, -.05, .4), 1.1); copy(LIB["mari1"], px + .74, py + .84, .14, (.1, 0, 1), .95); copy(LIB["leaf2"], px + 1.0, py + .6, .12, (0, 0, -1.2), 1.1); copy(LIB["leaf1"], px + .95, py + .62, .12, (0, 0, .5), 1.0)
    if not mobile: bangles(px + 1.13, py - .62, .02, 4, .9); copy(LIB["peony2"], px + 1.28, py - .05, .16, (.1, .1, 2), .95)
    petals(H, [(px - .72, py - .30, .12), (px - 1.15, py - .72, .12), (px + .95, py + .15, .10), (px - .5, py + .82, .10)], 13, [rose, amber, blush], 5, [(px, py, a, .40, .80)]); toplight(1.0, .55); above(cx, 0, W, .23); render("hero-mobile" if mobile else "hero-wide", *((1200, 1500) if mobile else (2880, 1620)), 0)
def s_set():
    q = np.random.default_rng(18); H = Cloth([(0, 0, 0, 1.75, .95)], shift=(1, 2), amp=.8); mesh("table", [(-4, -3, 0), (4, -3, 0), (4, 3, 0), (-4, 3, 0)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], plaster("#F5EADB")); H = lambda x, y: np.zeros_like(np.asarray(x, float))
    sari(H, (-2.4, .2), (-1.5, .95), (-.6, 1.9), .46, "#1F5444", 6, 7); sari(H, (.9, -1.8), (1.7, -1.0), (2.6, -.35), .42, "#98193A", 6, 5)
    phone("bagicha", -1.12, -.06, .06, math.radians(5), name="website"); phone("bagicha", -.22, -.14, .06, math.radians(-4), .92, name="video"); card("bagicha", .52, .22, .02, math.radians(8), .33, "haldi"); card("bagicha", .74, -.02, .045, math.radians(-5), .33, "mehndi"); card("bagicha", .66, -.34, .075, math.radians(3), .34, "sangeet")
    root = card("bagicha", 1.56, .16, .16, math.radians(-3), .47, "sign")
    for px, py, sx, sy in ((0, .678, .51, .02), (0, -.678, .51, .02), (-.49, 0, .02, .698), (.49, 0, .02, .698)): f = slab(sx, sy, .004, -.03, .03, .006, gold); f.parent = root; f.location = (px, py, 0)
    for x, y, r, k, s in ((-1.75, -.82, .4, "peony1", 1.1), (-1.98, -.52, 1.4, "mari1", .95), (-1.5, -1.02, 2.0, "mari2", .9), (.12, .98, .8, "peony2", 1.0), (.42, 1.08, .2, "mari1", .85)): copy(LIB[k], x, y, .09, (q.normal(0, .15), q.normal(0, .15), r), s)
    for x, y, r in ((-1.8, -.8, 1.9), (-1.75, -.85, .2), (-1.85, -.7, 3.2), (.2, 1.0, -1.7), (.15, 1.0, 2.2)): copy(LIB["leaf1"], x, y, .03, (0, 0, r), .95)
    bangles(1.95, -.95, .10, 3, .85); petals(H, [(-1.7, -.35, .12), (.15, .65, .08), (1.1, -.95, .15), (-.7, 1.0, .12)], 14, [rose, amber], 6, [(-1.12, -.06, 0, .45, .85), (-.22, -.14, 0, .42, .8), (.65, -.05, 0, .5, .8), (1.56, .16, 0, .6, .8)]); toplight(1.0, .55); above(.06, 0, 4.36, .15); render("set", 2880, 1620, 0)
def s_band():
    H = Cloth([], shift=(2, 1), amp=1.1); lay(H, "#5A1226", -2.3, 2.3, -1.4, 1.4); sari(H, (-2.6, -1.25), (.3, -1.15), (2.7, .55), .50, "#7A1730", 5, 4, .03)
    BG.inputs[0].default_value = (1, .9, .8, 1); BG.inputs[1].default_value = .22; area((-4.5, 2.5, 2.6), (0, 0, 0), (1.2, 2.0), 420, (1, .88, .74)); above(0, 0, 3.7, .1); render("band", 2880, 1440, 0)
def s_doors():
    wood = plain("lacquer", "#6A1226", .32, 0, Coat_Weight=.35); BG.inputs[0].default_value = (1, .93, .84, 1); BG.inputs[1].default_value = .5; area((-3.2, 2.6, 3.4), (0, 0, 0), (1.2, 1.6), 330, (1, .90, .78)); area((3, -2.5, 4), (0, 0, 0), (4, 4), 30, (1, .95, .9)); W, Hh = 1.08, 2.34
    for sx in (-1, 1):
        cx = sx * W / 2; d = slab(W / 2 - .003, Hh, .004, -.10, 0, .010, wood); d.location.x = cx
        for y, h, kind in ((1.62, .56, "door-top"), (.26, .66, "door-mid"), (-1.02, .46, "door-low"), (-1.92, .28, "door-foot")):
            for ins, z, mat in ((.0, .030, gold), (.018, .040, wood), (.040, .046, gold)): f = slab(.41 - ins, h - ins, .012, -.01, z, .008, mat); f.location = (cx, y, 0)
            p = slab(.41 - .05, h - .05, .004, .04, .0475, .0006, printed(f"{ART}/{kind}.png", 0, .5)); p.location = (cx, y, 0)
        for y in (2.25, .99, -.49, -1.56): 
            for i in range(5): s = lathe([(.0001, .05), (.012, .046), (.022, .030), (.027, .008), (.034, .0)], gold, 24); s.location = (cx - .40 + i * .20, y, 0)
        ring = bangle(gold, .085, .012); ring.location = (sx * .10, -.45, .05); boss = lathe([(.0001, .075), (.02, .07), (.04, .045), (.055, .0)], gold, 40); boss.location = (sx * .10, -.36, .02)
    camera((0, 0, 12), (0, 0, 0), 2.16, 54 * 12 / 2.16); render("doors", 1080, 2340, 0)

# ---- one still life for each function, and the maker's table --------------
def diya(x, y, z, a=0, s=1):
    """A small brass lamp with a lit wick."""
    copy(LAMP, x, y, z, (0, 0, a), s); copy(OIL, x, y, z, (0, 0, a), s); copy(FLAME, x + .055 * s * math.cos(a), y + .055 * s * math.sin(a), z + .075 * s, (.9, 0, a - math.pi / 2), s)
    l = bpy.data.lights.new("flame", "POINT"); l.energy = .7 * s; l.color = (1, .62, .25); l.shadow_soft_size = .02; o = bpy.data.objects.new("flame", l); o.location = (x + .06 * s * math.cos(a), y + .06 * s * math.sin(a), z + .17 * s); sc.collection.objects.link(o)
def garland(H, pts, kinds, s=.52, step=.135):
    """Flowers strung close together along a curve."""
    pts = np.array(pts, float); t = np.linspace(0, 1, 400); n = len(pts) - 1; c = sum(np.outer(math.comb(n, i) * (1 - t) ** (n - i) * t ** i, pts[i]) for i in range(n + 1)); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); q = np.random.default_rng(len(pts))
    for i, v in enumerate(np.arange(0, d[-1], step)):
        x, y = np.interp(v, d, c[:, 0]), np.interp(v, d, c[:, 1]); copy(LIB[kinds[i % len(kinds)]], x, y, float(H(x, y)) + .05, (q.normal(0, .25), q.normal(0, .25), q.uniform(0, 6)), s * (1.9 if kinds[i % len(kinds)] == "mogra" else 1))
def bells(H, pts, n=26):
    """A dancer's string of ankle bells."""
    pts = np.array(pts, float)
    for i in range(n): t = i / (n - 1); c = (1 - t) ** 2 * pts[0] + 2 * t * (1 - t) * pts[1] + t * t * pts[2]; q = i * 2.4; copy(BELL, c[0] + .022 * (1 if i % 2 else -1), c[1], float(H(c[0], c[1])) + .045, (.5 * math.sin(q), .5 * math.cos(q), q), 1.0)
FUNCTIONS = dict(  # cloth, second cloth, card, angle
    haldi=("#E8AE34", "#F3E3BE", "jharokha", 5), mehndi=("#2E6045", "#D8A540", "bagicha", -5), sangeet=("#A3215A", "#E2A33A", "phulkari", 6), wedding=("#7E1A2B", "#D9A441", "gulshan", -4), reception=("#1F2B52", "#C7A25A", "kesar", 4))
def s_function(k):
    q = seeded("function" + k); c1, c2, face, deg = FUNCTIONS[k]; a = math.radians(deg); H = Cloth([(0, .10, a, .50, .68)], shift=(q.uniform(-4, 4), q.uniform(-4, 4))); lay(H, c1, -1.25, 1.25, -1.5, 1.5); z = lambda x, y: float(H(x, y)); m = 1 if deg > 0 else -1
    sari(H, (m * -1.5, .55), (m * -.55, 1.05), (m * .15, 1.8), .30, c2, 5, int(q.integers(99))); card(face, 0, .10, z(0, .1) + .02, a, .50, k); keep = [(0, .10, a, .54, .74)]
    if k == "haldi":
        bowlof(.52, -.86, z(.52, -.86) + .02, 0, 1.75); bowlof(.88, -.42, z(.88, -.42) + .02, 0, 1.05); bowlof(-.86, -.30, z(-.86, -.3) + .02, 0, .95)
        for x, y, f, s in ((-.66, -.90, "mari1", 1.15), (-.30, -1.06, "mari2", 1.0), (-.92, -.68, "mari2", .9), (.92, -.98, "mari1", .95)): copy(LIB[f], x, y, z(x, y) + .06, (q.normal(0, .15), q.normal(0, .15), q.uniform(0, 6)), s)
        for x, y, r in ((-.55, -.80, 2.2), (-.75, -.98, .8)): copy(LIB["leaf1"], x, y, z(x, y) + .02, (0, 0, r), .9)
        petals(H, [(.2, -.80, .1), (.72, .25, .12), (-.7, .1, .1)], 14, [amber, orange], 3, keep)
    elif k == "mehndi":
        copy(bowl, .60, -.84, z(.6, -.84) + .02, (0, 0, 0), 1.7); copy(HENNA, .60, -.84, z(.6, -.84) + .02, (0, 0, 0), 1.7); bangles(-.66, -.86, z(-.66, -.86) + .03, 7, .95); bangles(.92, -.28, z(.92, -.28) + .03, 12, .62)
        for i, (x, y, r) in enumerate(((-.30, -1.0, .3), (-.98, -.42, 2.0), (.22, -.98, -.8), (.98, -1.0, 1.1), (-.95, -.98, 2.8))): copy(LIB["leaf1" if i % 2 else "leaf2"], x, y, z(x, y) + .03, (0, 0, r), 1.15)
        for x, y in ((-.05, -.92), (.06, -1.02), (-.14, -1.06), (.16, -.86), (-.78, -.36), (-.86, -.24)): copy(LIB["mogra"], x, y, z(x, y) + .05, (q.normal(0, .3), q.normal(0, .3), q.uniform(0, 6)), 1.25)
    elif k == "sangeet":
        bells(H, ((-1.05, -.42), (-.75, -1.05), (.05, -.98)), 46); bells(H, ((-1.08, -.60), (-.70, -1.25), (.15, -1.10)), 50); bangles(.88, -.36, z(.88, -.36) + .03, 9, .66)
        for x, y, f, s in ((.62, -.92, "mari1", 1.15), (.96, -.80, "peony2", 1.0), (.36, -1.10, "mari2", .9)): copy(LIB[f], x, y, z(x, y) + .06, (q.normal(0, .15), q.normal(0, .15), q.uniform(0, 6)), s)
        copy(LIB["leaf1"], .72, -.80, z(.72, -.8) + .03, (0, 0, .6), 1.0); copy(LIB["leaf2"], .50, -.98, z(.5, -.98) + .03, (0, 0, 2.4), 1.0); petals(H, [(-.72, .05, .12), (.74, .20, .10), (.1, -.78, .08)], 14, [blush, amber], 8, keep)
    elif k == "wedding":
        garland(H, ((-.92, .95), (-1.15, -.35), (-.55, -1.25), (.55, -1.05), (1.25, -1.0)), ("mari1", "mari1", "mogra", "mari2", "mari2", "mogra")); bowlof(.74, -.60, z(.74, -.60) + .02, 1, 1.25); diya(.80, -.08, z(.80, -.08) + .02, .5, 1.35); petals(H, [(.76, .34, .08), (-.1, -.76, .08), (-.72, -.30, .06)], 12, [rose, blush], 4, keep)
    else:
        for x, y, r, s in ((-.70, -.72, 2.3, 1.7), (-.32, -.98, 1.7, 1.35), (.80, .60, .4, 1.3), (.86, -.12, .2, 1.2)): diya(x, y, z(x, y) + .02, r, s)
        for x, y, f, s in ((.62, -.90, "peony2", 1.1), (.98, -.62, "peony1", .95), (.28, -1.10, "peony2", .85)): copy(LIB[f], x, y, z(x, y) + .06, (q.normal(0, .15), q.normal(0, .15), q.uniform(0, 6)), s)
        copy(LIB["leaf1"], .75, -.78, z(.75, -.78) + .03, (0, 0, .4), 1.0); copy(LIB["leaf2"], .46, -1.02, z(.46, -1.02) + .03, (0, 0, 2.3), 1.0); petals(H, [(-.78, .10, .10), (.1, -.80, .08), (-.9, -.3, .1)], 12, [blush, white], 6, keep)
    toplight(.62 if k == "reception" else 1., .34 if k == "reception" else .5); above(0, -.12, 1.86, .1); render(f"function-{k}", 1200, 1500)
def brush(x, y, z, a, tip):
    root = bpy.data.objects.new("brush", None); sc.collection.objects.link(root)
    for prof, mat in (([(.0001, 0), (.011, .01), (.016, .30), (.012, .62), (.0001, .70)], plain("handle", "#5A1520", .22, 0, Coat_Weight=.8)), ([(.012, -.09), (.0125, 0), (.0001, .001)], gold), ([(.0001, -.20), (.006, -.17), (.013, -.12), (.011, -.085)], plain("hair" + tip, tip, .8))): lathe(prof, mat, 28).parent = root
    root.location = (x, y, z + .017); root.rotation_euler = (math.pi / 2, 0, a)
def s_table():
    q = np.random.default_rng(4); mesh("table", [(-4, -3, 0), (4, -3, 0), (4, 3, 0), (-4, 3, 0)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], plaster("#F3E6D6")); H = lambda x, y: np.zeros_like(np.asarray(x, float))
    for i, k in enumerate(("kantha", "dakhan", "raat", "phulkari", "kashida")): a = math.radians(38 - i * 17); r = 1.02; card(k, .84 - r * math.sin(a), -.98 + r * math.cos(a), .012 + i * .0165, a, .30)
    FACE.clear(); photo(f"{ART}/a16.jpg", 1.78, .30, .02, math.radians(-7), .30, .40); phone("bundi", -.62, -.02, .02, math.radians(7), name="phone")
    for x, y, m, s in ((-.02, -.86, INDIGO, 1.0), (.34, -.98, heap[0], .85), (-.30, -.98, heap[1], .85), (.06, -.50, HENNA, .7)): copy(bowl, x, y, .005, (0, 0, 0), s); copy(m, x, y, .005, (0, 0, 0), s)
    brush(1.70, -.78, 0, 1.15, "#8E1230"); brush(1.86, -.62, 0, .95, "#27418C"); sari(H, (1.55, 1.7), (2.05, .85), (2.9, .55), .40, "#98193A", 6, 3)
    for x, y, f, s, r in ((-1.62, .80, "peony1", 1.05, .3), (-1.88, .52, "mari1", .95, 1.2), (-1.36, .98, "peony2", .9, 2.)): copy(LIB[f], x, y, .09, (.1, -.05, r), s)
    for x, y, r in ((-1.5, .66, -.9), (-1.75, .7, 2.6), (-1.95, .75, 1.3)): copy(LIB["leaf1"], x, y, .03, (0, 0, r), 1.0)
    petals(H, [(-1.35, .35, .12), (1.45, .78, .10), (-1.3, -.7, .14)], 12, [rose, amber], 5, [(-.62, -.02, 0, .46, .84), (.84, .1, 0, .8, .7)]); toplight(1.0, .55); above(.10, 0, 3.9, .1); render("table", 2880, 1620, 0)

p = bpy.context.preferences.addons["cycles"].preferences; r = sc.render; r.engine = "CYCLES"; c = sc.cycles
try:
    p.compute_device_type = "OPTIX"; p.get_devices()
    for d in p.devices: d.use = d.type == "OPTIX"
    c.device = "GPU"
except Exception as e: print("GPU not available", e)
c.samples = int(SPP); c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.max_bounces = 7
sc.view_settings.view_transform = "Khronos PBR Neutral"; os.makedirs(OUT, exist_ok=True)
SCENES = dict(phone=s_phone, cards=s_cards, sign=s_sign, video=s_video, function=s_function)
for job in JOBS:
    try:
        if ":" in job: kind, k = job.split(":"); SCENES[kind](k)
        else: {"hero": lambda: s_hero(False), "hero-mobile": lambda: s_hero(True), "set": s_set, "table": s_table, "band": s_band, "doors": s_doors}[job]()
    except Exception:
        import traceback; traceback.print_exc()
    clear()
