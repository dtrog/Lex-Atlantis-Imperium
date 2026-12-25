"""Immersive-cast slave ensemble (four adult female variants) on the frozen 19-joint kit.

Rebuild (DSH Blender plugin, headless Blender 5.3.1):
  blender_run(kind="headless", script_file="scripts/blender/immersive_cast_slave.py",
              args="ancilla_alba | ancilla_oliva | ancilla_umbra | ancilla_bronze | all [--no-preview] [--no-deform]")
Standalone equivalent: /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/blender/immersive_cast_slave.py -- all
The shared kit scripts/blender/immersive_cast_kit.py is imported READ-ONLY.  A synthetic brief is written to
/tmp/immersive-cast/slave_brief.json.  Skin uses the GIMP-3.2 PBR atlases in public/textures/immersive-cast/slaves
(albedo + normal + absolute roughness, one atlas per tone) wired through a local Principled material factory;
every other surface is flat-colour metal, gem, cord, bead or cloth.  Anatomy (areolae, nipples, navel, lips,
vulva) is modelled relief over the evaluated body/face fields, not painted on.
"""
import os, sys, json, math, time, argparse, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
if HERE not in sys.path: sys.path.insert(0, HERE)
import numpy as np
import bpy
import immersive_cast_kit as kit
from immersive_cast_kit import *
import immersive_cast_female as F

Z = vec(0, 0, 1)
TMPT = "/tmp/immersive-cast"
os.makedirs(TMPT, exist_ok=True)
BRIEF_OUT = os.path.join(TMPT, "slave_brief.json")
SKIN_DIR = "public/textures/immersive-cast/slaves/"
ATLAS_KEY = SKIN_DIR + "ic_slave_%s_skin_1024.jpg"
PBR_TONES = ("alabaster", "olive", "umber", "bronze")
# caps (bytes) of the embedded copies; albedo+normal+roughness of one tone stay well under the 450 kB audit cap
CAP_ALB, CAP_NRM, CAP_RGH = 120000, 65000, 42000
TONE_CAPS = {"alabaster": (120000, 65000), "olive": (95000, 60000), "umber": (120000, 65000), "bronze": (90000, 65000)}

# top-left atlas rectangles (u0, v0, u1, v1) from docs/blender/immersive_cast_slave_textures_manifest.json
REG = {
    "general_skin": (0.0, 0.0, 0.5, 0.25), "cheek_nose": (0.5, 0.0, 1.0, 0.25),
    "underjaw_neck": (0.0, 0.25, 0.25, 0.5), "wrist_forearm": (0.25, 0.25, 0.5, 0.5),
    "shoulders": (0.5, 0.25, 1.0, 0.5), "joints_elbow_knee": (0.0, 0.5, 0.25, 0.75),
    "lower_abdomen": (0.25, 0.5, 0.5, 0.75), "hip_stretch": (0.5, 0.5, 0.75, 0.75),
    "navel": (0.75, 0.5, 1.0, 0.75), "areola_nipple": (0.0, 0.75, 0.25, 1.0),
    "vulva_labia": (0.25, 0.75, 0.5, 1.0), "lips": (0.5, 0.75, 0.75, 1.0),
}
M_TILE = 0.30          # world metres covered by one repeat of general_skin before it wraps inside the atlas region
ATLAS_W = 256           # every swatch cell is 256 px of the 1024 atlas


def region_uv(region, a, b):
    """a,b in [0,1] measured from the top-left of the swatch -> Blender (u, v) with v up."""
    u0, v0, u1, v1 = REG[region]
    a = np.clip(a, 0.0, 1.0); b = np.clip(b, 0.0, 1.0)
    return np.stack([u0 + a * (u1 - u0), 1.0 - (v0 + b * (v1 - v0))], -1)


def wrap_fit(raw):
    """raw (nf,3) tile coordinates -> (nf,3) positions inside the unit repeat, keeping each triangle whole."""
    mean = raw.mean(1, keepdims=True)
    rel = raw - mean
    mean = mean - np.floor(mean)
    half = np.maximum(np.abs(rel).max(1), 1e-6)
    half = np.minimum(half, 0.44)
    lo = half + 0.02; hi = 1.0 - half - 0.02
    center = np.clip(mean, lo[:, None], hi[:, None])
    return center + np.clip(rel, -half[:, None], half[:, None])


def tile_uv(coords2d, region="general_skin", period=M_TILE):
    """coords2d (nf,3,2) metres -> uv (nf,3,2) tiled inside a repeating atlas region."""
    raw = coords2d / period
    a = wrap_fit(raw[..., 0]); b = wrap_fit(raw[..., 1])
    return region_uv(region, a, b)


# ------------------------------------------------------------------ materials
PBR_MAT = {}            # slot -> d for skin-zone PBR materials
_IMG = {}


def lin(hexs):
    return kit.lin(hexs)


def _skin_images(tone):
    if tone not in _IMG:
        alb = SKIN_DIR + "ic_slave_%s_skin_1024.jpg" % tone
        nrm = SKIN_DIR + "ic_slave_%s_normal_512.jpg" % tone
        rgh = SKIN_DIR + "ic_slave_%s_rough_512.jpg" % tone
        ca, cn = TONE_CAPS.get(tone, (CAP_ALB, CAP_NRM))
        ia, ma = kit.texture(alb, ca, False, 1024)
        ia.name = "atlas_%s_albedo" % tone
        inn, mn = kit.texture(nrm, cn, True, 512)
        inn.name = "atlas_%s_normal" % tone
        ir, mr = kit.texture(rgh, CAP_RGH, True, 256)  # packed to PNG on export; 256 keeps the GLB inside the texture budget
        ir.name = "atlas_%s_rough" % tone
        print("ATLAS", tone, "albedo mean", np.round(ma, 4), "normal slope", round(mn, 3), "rough mean", round(mr, 3))
        _IMG[tone] = (ia, inn, ir)
    return _IMG[tone]


CLOTH_MEAN_RGB = np.array([.6779, .6548, .6006])


def _ensure_cloth_maps():
    """Self-contained procedural coarse plain-weave maps (384 px, seamless): warp/weft over-under relief,
    slubs, lengthwise fibre streaks and mottled natural dye variation. Written as JPEG copies to TMP once.
    Pure numpy texture synthesis; no donor or painted colour blob: both maps are shared by all rag cloths."""
    import struct, zlib
    alb = os.path.join(kit.TMP, "rag_plainweave_albedo.jpg")
    nrm = os.path.join(kit.TMP, "rag_plainweave_normal.jpg")
    if os.path.exists(alb) and os.path.exists(nrm):
        return alb, nrm
    N, NT = 384, 24
    y, x = np.mgrid[0:N, 0:N].astype(float) / N
    u = x * NT; v = y * NT
    i = np.floor(u); j = np.floor(v); fu = u - i; fv = v - j
    warp = np.sin(np.pi * fu) ** .72; weft = np.sin(np.pi * fv) ** .72
    mwr = .5 + .5 * np.cos(np.pi * (j - i)); mwt = .5 + .5 * np.cos(np.pi * (j - i) + np.pi)
    hw = warp * (.20 + .80 * mwr ** 1.25); hf = weft * (.20 + .80 * mwt ** 1.25)
    H = np.maximum(hw, hf)
    rng = np.random.default_rng(721)
    warp_var = rng.normal(0, 1, NT); weft_var = rng.normal(0, 1, NT)
    slub = .035 * np.sin(2 * np.pi * (v * 3 + .3 * np.sin(2 * np.pi * u / 6)) + i * 1.17) * warp + .035 * np.sin(2 * np.pi * (u * 3 + .3 * np.sin(2 * np.pi * v / 6)) + j * .71) * weft
    fib = .025 * np.sin(2 * np.pi * (v * 14 + .4 * np.sin(2 * np.pi * u / 8)) + i * .9) * warp + .025 * np.sin(2 * np.pi * (u * 14 + .4 * np.sin(2 * np.pi * v / 8)) + j * 1.3) * weft
    mottling = .075 * np.sin(2 * np.pi * x * 3 + .7) * np.sin(2 * np.pi * y * 2 + .4) + .045 * np.sin(2 * np.pi * (x * 5 - y * 4) + 1.3) + .035 * np.sin(2 * np.pi * (x + y) * 7 + .2)
    H2 = np.clip(H + slub + fib * .55, 0, 1)
    val = np.clip(.37 + .43 * H2 + .11 * mottling + .09 * fib + .055 * slub + .04 * (warp_var[(i % NT).astype(int)] * (hw > hf) + weft_var[(j % NT).astype(int)] * (hf >= hw)), 0, 1)
    warm = .035 * np.sin(2 * np.pi * (x * 4 + .16 * np.sin(2 * np.pi * y * 3))) + .022 * np.sin(2 * np.pi * y * 6 + .8)
    rgb = np.stack([val * (1.018 + warm), val * (.984 + .5 * warm), val * .904 * (1 - .6 * warm)], -1)
    arr = np.clip(np.clip(rgb ** (1 / 2.2), 0, 1) * 255 + .5, 0, 255).astype(np.uint8)
    gx = (np.roll(H2, -1, 1) - np.roll(H2, 1, 1)) * .5 * 18.0
    gy = (np.roll(H2, -1, 0) - np.roll(H2, 1, 0)) * .5 * 18.0
    nn = np.stack([-gx, -gy, np.ones_like(H2)], -1); nn /= np.linalg.norm(nn, axis=2, keepdims=True)
    na = np.clip((nn * .5 + .5) * 255 + .5, 0, 255).astype(np.uint8)

    def wpng(path, a):
        h, w, c = a.shape
        raw = b"".join(b"\x00" + a[yy].astype(np.uint8).tobytes() for yy in range(h))
        def chunk(tag, data):
            return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)
        png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
        open(path, "wb").write(png)
    os.makedirs(kit.TMP, exist_ok=True)
    for arr_, path, out, cap in ((arr, os.path.join(kit.TMP, "rag_pw_albedo.png"), alb, 24000), (na, os.path.join(kit.TMP, "rag_pw_normal.png"), nrm, 74000)):
        wpng(path, arr_)
        im = bpy.data.images.load(path)
        if arr_ is na:
            im.colorspace_settings.name = "Non-Color"
        im.file_format = "JPEG"
        for q in range(88, 30, -2):
            im.save(filepath=out, quality=q)
            if os.path.getsize(out) <= cap:
                break
        print("CLOTH", os.path.basename(out), "quality", q, "bytes", os.path.getsize(out))
        bpy.data.images.remove(im)
    return alb, nrm


def _cloth_images():
    if "cloth" not in _IMG:
        alb, nrm = _ensure_cloth_maps()
        ia = bpy.data.images.load(alb); ia.name = "rag_plainweave_albedo"; ia.colorspace_settings.name = "sRGB"
        inn = bpy.data.images.load(nrm); inn.name = "rag_plainweave_normal"; inn.colorspace_settings.name = "Non-Color"
        _IMG["cloth"] = (ia, inn, CLOTH_MEAN_RGB)
    return _IMG["cloth"]


def cloth_material(d):
    """Matte rough woven rag: one shared procedural coarse weave. Base Color = yarn albedo * dye tint;
    Normal = warp/weft relief; constant high roughness (dielectric cloth). One image pair embedded once."""
    m = bpy.data.materials.new(d["slot"]); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    ia, inn, mean = _cloth_images()
    want = lin(d["srgb"]); k = want / mean
    ta = nt.nodes.new("ShaderNodeTexImage"); ta.image = ia; ta.interpolation = "Linear"; ta.extension = "REPEAT"; ta.location = (-650, 260)
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1.0
    mx.inputs[7].default_value = (*[float(min(1.0, v)) for v in k], 1.0); mx.location = (-320, 260)
    nt.links.new(ta.outputs["Color"], mx.inputs[6]); nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    b.inputs["Metallic"].default_value = 0.0; b.inputs["Roughness"].default_value = float(d.get("roughness", .95))
    if "Specular IOR Level" in b.inputs:
        b.inputs["Specular IOR Level"].default_value = float(d.get("specular", .30))
    tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = inn; tn.extension = "REPEAT"; tn.location = (-650, -260)
    nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = float(d.get("cloth_normal", 1.10)); nm.location = (-320, -260)
    nt.links.new(tn.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    m.use_backface_culling = True
    print("CLOTH MATERIAL", d["slot"], "dye", d["srgb"], "mean", np.round(mean, 4))
    return m


def pbr_material(d):
    if d["slot"].rsplit("-", 1)[-1] == "Lips":
        dd = dict(d); dd.update(pbr="face_lips", base_color_texture="__face_lips_donor__", roughness=.43, normal_strength=1.15, specular=.55, coat=.10)
        return kit.face_material(dd)
    m = bpy.data.materials.new(d["slot"])
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    ia, inn, ir = _skin_images(d["tone"])
    tint = lin(d.get("skin_tint", "#FFFFFF"))
    ta = nt.nodes.new("ShaderNodeTexImage"); ta.image = ia; ta.interpolation = "Cubic"; ta.location = (-700, 300)
    if max(abs(float(t) - 1.0) for t in tint) > 1e-4:
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
        mx.inputs[7].default_value = (*tint, 1); mx.location = (-330, 300)
        nt.links.new(ta.outputs["Color"], mx.inputs[6]); nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    else:
        nt.links.new(ta.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Metallic"].default_value = 0.0
    tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = inn; tn.location = (-700, -300)
    nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = float(d.get("normal_strength", 1.0)); nm.location = (-330, -300)
    nt.links.new(tn.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    tr = nt.nodes.new("ShaderNodeTexImage"); tr.image = ir; tr.location = (-700, 0)
    rg = float(d.get("rough_gain", .76))
    rm = nt.nodes.new("ShaderNodeMath"); rm.operation = "MULTIPLY"; rm.inputs[1].default_value = rg; rm.location = (-330, 0)
    nt.links.new(tr.outputs["Color"], rm.inputs[0]); nt.links.new(rm.outputs[0], b.inputs["Roughness"])
    for nm_, val_ in (("Subsurface Weight", float(d.get("subsurface", .055))), ("Specular IOR Level", float(d.get("specular", .55))), ("Coat Weight", float(d.get("coat", 0.0)))):
        if nm_ in b.inputs:
            try: b.inputs[nm_].default_value = val_
            except Exception: pass
    if d.get("alpha", 1.0) < 1.0:
        b.inputs["Alpha"].default_value = float(d["alpha"])
        for attr, val in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
            try: setattr(m, attr, val)
            except Exception: pass
        m.use_backface_culling = False
    else:
        m.use_backface_culling = bool(d.get("backface_cull", True))
    return m


ORIG_MATERIAL = kit.material  # captured before main() installs this wrapper

def _iris_image():
    if "iris" not in _IMG:
        ia, ma = kit.texture(SKIN_DIR + "ic_slave_iris_bluegrey_512.jpg", 110000, False, 512)
        ia.name = "atlas_iris_bluegrey"
        print("IRIS atlas mean", np.round(ma, 4))
        _IMG["iris"] = ia
    return _IMG["iris"]

def iris_material(d):
    """t49 photo-donor iris card (bluegrey / brown / green) on the modelled corneal disc."""
    col = d.get("iris_color") or ("brown" if "-JEN-" in d["slot"] else "bluegrey")
    dd = dict(d); dd.update(pbr="face_iris", iris_color=col, base_color_texture="__face_iris_donor__")
    return kit.face_material(dd)

def my_material(d):
    if str(d.get("pbr", "")).startswith("face_"):
        return kit.face_material(d)
    if d.get("pbr") == "skin":
        return pbr_material(d)
    if d.get("pbr") == "iris":
        return iris_material(d)
    if d.get("pbr") == "cloth":
        return cloth_material(d)
    m = ORIG_MATERIAL(d)
    if d.get("alpha", 1.0) < 1.0:
        nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Alpha"].default_value = float(d["alpha"])
        for attr, val in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
            try: setattr(m, attr, val)
            except Exception: pass
        m.use_backface_culling = False
    return m


def SK(slot, tone, tint="#FFFFFF", tint_note="", **kw):
    # The atlas key makes kit.add() keep the final 0..1 atlas coordinates produced by paint_*_seamless,
    # region_uv and the anatomy patches at tile=1.0; without it kit.add() divides them by its default
    # flat-colour tile of 0.3 and the whole skin / areola / vulva / lips mapping wraps across other swatches.
    d = dict(slot=slot, srgb=tone_srgb.get(tone, "#FFFFFF"), metallic=0.0, roughness=0.5, use=tint_note or "skin atlas zone",
             pbr="skin", tone=tone, skin_tint=tint, base_color_texture=ATLAS_KEY % tone)
    d.update(kw); return d


tone_srgb = dict(alabaster="#E1D2C7", olive="#A58A6B", umber="#6F4F3A", bronze="#BB8353")


def PM(slot, srgb, metallic, roughness, use, **kw):
    d = dict(slot=slot, srgb=srgb, metallic=metallic, roughness=roughness, use=use); d.update(kw); return d


# ------------------------------------------------------------------ anatomy overlays
def _fix_outward(c, idx, outward):
    """add() may flip a patch by its signed volume; enforce the anatomical outward side."""
    p = c.parts[idx]
    V, T, UV = p["V"], p["T"], p["UV"]
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    cen = V[T].mean(1)
    if callable(outward):
        des = outward(cen)
    else:
        des = np.broadcast_to(np.asarray(outward, float), n.shape)
    bad = np.einsum("ij,ij->i", n, des) < 0
    if bad.any():
        T = T.copy(); UV = UV.copy()
        T[bad] = T[bad][:, ::-1]; UV[bad] = UV[bad][:, ::-1]
        p["T"] = T; p["UV"] = UV
    return p


def add_patch(c, name, V, tris, UV, mat, bone="auto", outward=(0, -1, 0)):
    idx = len(c.parts)
    polys = [tuple(int(i) for i in t) for t in tris]
    c.add(name, V, polys, mat, bone=bone, uv=[[(float(p[0]), float(p[1])) for p in u] for u in UV])
    return _fix_outward(c, idx, outward)


def field_normal(field, p, eps=0.0012):
    g = np.zeros(3)
    for k in range(3):
        e = np.zeros(3); e[k] = eps
        g[k] = float(field((p + e)[None])[0]) - float(field((p - e)[None])[0])
    return unit(g)


def _vray(field, O, D, tmax, it=26):
    """Vectorised inside-to-outside ray march (bisection); O starts inside, exit at tmax."""
    O = np.asarray(O, float); D = np.broadcast_to(np.asarray(D, float), O.shape)
    lo = np.zeros(len(O)); hi = np.full(len(O), float(tmax))
    for _ in range(it):
        mid = (lo + hi) * .5
        g = field(O + D * mid[:, None])
        ins = g < 0          # kit fields are negative inside, positive outside
        lo = np.where(ins, mid, lo); hi = np.where(ins, hi, mid)
    return O + D * hi[:, None]


def _snap_body(c, V, prof=None, clamp=None):
    """Seat anatomy relief on the exported body surface. Every vertex is moved along the nearest
    body-mesh normal until its signed stand-off (metres, + outside) equals the requested profile.
    prof=(per-ring targets, nseg) for radial patches; clamp=(min, max) keeps carved relief in range.
    The analytic-field ray fit alone deviates by up to ~10 mm from the decimated mesh, which buried
    the areolae and floated the vulva; this snaps the overlays to what is actually shipped."""
    from mathutils.bvhtree import BVHTree
    bp = next(q for q in c.parts if q["name"] == "body")
    Vb = np.nan_to_num(np.asarray(bp["V"], float), nan=0.0, posinf=1e6, neginf=-1e6)
    Tb = np.asarray(bp["T"], int)
    tree = BVHTree.FromPolygons([tuple(map(float, v)) for v in Vb],
                                [tuple(map(int, t)) for t in Tb], all_triangles=True)
    tgt = np.zeros(len(V))
    if prof is not None:
        arr, nseg = prof
        for i in range(len(V)):
            tgt[i] = arr[0] if i == 0 else arr[min(len(arr) - 1, 1 + (i - 1) // nseg)]
    out = np.array(V, float)
    for i in range(len(out)):
        hit = tree.find_nearest(tuple(out[i]))
        if hit[0] is None: continue
        loc = np.asarray(hit[0]); n = np.asarray(hit[1])
        d = float((out[i] - loc) @ n)
        t = tgt[i] if prof is not None else min(max(d, clamp[0]), clamp[1])
        out[i] = out[i] + n * (t - d)
    return out


def areola(c, sd, tone, R=0.024, pf=1.0, pw=0.31, nseg=24):
    """Areola mound + Montgomery glands + projecting papilla, draped over the evaluated breast."""
    S, s = c.S, c.s
    sg = 1 if sd == "L" else -1
    zt = S["hips"] + .68 * (S["neck"] - S["hips"])
    # find the apex: march outward from the chest interior in the breast's own axis direction
    Cb = vec(sg * (c.W * .285) * .47, (-.088 * c.b.get("depth", 1.0) + .012) * s, zt)
    d0 = unit(vec(sg * .22, -1.0, -.02))
    Pc = c.ray("body", Cb, d0)
    nrm = field_normal(c.f_body, Pc)
    e2 = unit(Z - (Z @ nrm) * nrm); e1 = unit(np.cross(e2, nrm)) * 1.0
    if e1[0] * sg < 0: e1 = -e1                      # e1 points outward on the breast side
    Rm = R * s
    rr = np.array([.12, .22, .32, .40, .50, .62, .73, .83, .91, .98, 1.05, 1.14, 1.22, 1.29])
    Hn = .0110 * s * pf
    def height(rho, phi):
        h = np.zeros_like(rho)
        ins = rho <= 1.0
        h[ins] += .0017 * s * (1 - rho[ins] ** 2)
        q = np.clip(rho / pw, 0, 1)
        h += Hn * np.sqrt(np.clip(1 - q * q, 0, 1)) * (rho < pw)
        g = np.exp(-((rho - .70) / .075) ** 2) * ins
        h += .00055 * s * pf * g * (.5 + .5 * np.cos(11 * phi))
        h += -0.0026 * s * ss(rho, 1.0, 1.27)
        return h
    UV = [region_uv("areola_nipple", np.array([.30]), np.array([.50]))[0]]
    offs, hs, ab = [], [], []
    for r in rr:
        for j in range(nseg):
            ph = 2 * math.pi * j / nseg
            offs.append(e1 * (Rm * r * math.cos(ph)) + e2 * (Rm * r * math.sin(ph)))
            hs.append(height(np.array([r]), np.array([ph]))[0])
            a = .30 + .21 * min(r, 1.05) * math.cos(ph); b = .50 - .21 * min(r, 1.05) * math.sin(ph)
            ab.append((a, b))
    offs = np.array(offs); hs = np.array(hs)
    Pn = _vray(c.f["body"], Pc + offs - nrm * .045 * s, nrm, .11 * s)
    V = np.vstack([(Pc + nrm * height(np.array([0.0]), np.array([0.0]))[0])[None, :], Pn + nrm * hs[:, None]])
    # seat the disc on the real body surface: papilla proud, areola mound low, outer rim tucked under skin
    V = _snap_body(c, V, prof=(np.array([.0072, .0068, .0056, .0026, .0016, .0011, .0008, .0005, .0003, .0001, -.0003, -.0007, -.0011, -.0016, -.0022]) * s, nseg))
    UV = np.vstack([np.array(UV), region_uv("areola_nipple", np.array([q[0] for q in ab]), np.array([q[1] for q in ab]))])
    tris = [(0, 1 + j, 1 + (j + 1) % nseg) for j in range(nseg)]
    for i in range(len(rr) - 1):
        for j in range(nseg):
            a = 1 + i * nseg + j; b = 1 + i * nseg + (j + 1) % nseg
            a2 = a + nseg; b2 = b + nseg
            tris.append((a, a2, b2)); tris.append((a, b2, b))
    tris = np.array(tris)
    pts = add_patch(c, "areola_" + sd, V, tris, UV[tris], "Areola", bone=None or (lambda P: _wn(c, P, "chest")), outward=lambda cen: _normals_facing(c, V, tris, Pc))
    return Pc


def _normals_facing(c, V, tris, Pc):
    # not used as a constant; the patch faces away from the breast core (outward along the local radial)
    n = np.cross(V[tris[:, 1]] - V[tris[:, 0]], V[tris[:, 2]] - V[tris[:, 0]])
    # heuristic: dot with (mean vertex - Pc) is inconclusive at apex, so orient by global -y and breast side
    return np.broadcast_to(np.array([0.0, -1.0, 0.0]), n.shape)


def _wn(c, P, bone):
    W = c.weights(P, "torso")
    return W


def _patch_out(v):
    def f(cen):
        d = cen - np.asarray(v); d[:, 1] *= .2
        return d
    return f


def navel(c, rx=0.0072, rz=0.0105, depth=0.0044):
    s = c.s
    zn = c.S["waist"] + .048 * s
    Pc = vec(0.0, .012 * s, zn)
    Pc = c.ray("body", Pc, vec(0, -1, 0))
    T = .012 * s
    d = c.ray("body", Pc - vec(0, .012, 0), vec(0, -1, 0)); nrm = field_normal(c.f_body, Pc)
    e2 = unit(Z - (Z @ nrm) * nrm); e1 = unit(np.cross(e2, nrm))
    rr = np.array([.14, .28, .42, .56, .70, .82, .92, 1.0, 1.09, 1.19])
    nseg = 16
    D = depth * s
    def height(rho):
        h = np.zeros_like(rho)
        ins = rho < 1.0
        h[ins] += -D * (1 - rho[ins] ** 2) ** 1.55
        h += .0009 * s * np.exp(-((rho - .95) / .15) ** 2) * (rho < 1.12)
        h += -0.0013 * s * ss(rho, 1.0, 1.19)
        return h
    UV = [region_uv("navel", np.array([.5]), np.array([.5]))[0]]
    offs, hs, ab = [], [], []
    for r in rr:
        for j in range(nseg):
            ph = 2 * math.pi * j / nseg
            offs.append(e1 * (rx * s * r * math.cos(ph)) + e2 * (rz * s * r * math.sin(ph)))
            hs.append(height(np.array([r]))[0])
            a = .5 + .455 * min(r, 1.2) * math.cos(ph); b = .5 - .455 * min(r, 1.2) * math.sin(ph)
            ab.append((a, b))
    offs = np.array(offs); hs = np.array(hs)
    Pn = _vray(c.f["body"], Pc + offs - nrm * .035 * s, nrm, .09 * s)
    V = np.vstack([(Pc + nrm * height(np.array([0.0]))[0])[None, :], Pn + nrm * hs[:, None]])
    # concave dish seated on the real surface: recessed centre, soft raised rim, faded skirt
    V = _snap_body(c, V, prof=(np.array([-.0032, -.0036, -.0032, -.0022, -.0011, -.0002, .0005, .0007, .0003, -.0004, -.0011]) * s, nseg))
    UV = np.vstack([np.array(UV), region_uv("navel", np.array([q[0] for q in ab]), np.array([q[1] for q in ab]))])
    tris = [(0, 1 + j, 1 + (j + 1) % nseg) for j in range(nseg)]
    for i in range(len(rr) - 1):
        for j in range(nseg):
            a = 1 + i * nseg + j; b = 1 + i * nseg + (j + 1) % nseg
            tris.append((a, a + nseg, b + nseg)); tris.append((a, b + nseg, b))
    tris = np.array(tris)
    return add_patch(c, "navel", V, tris, UV[tris], "Skin", bone="auto", outward=_patch_out(Pc + nrm * .02 * s))


def _quantile_grid(lo, hi, n, weight_fn):
    xs = np.linspace(lo, hi, 4001); w = weight_fn(xs)
    cum = np.concatenate([[0], np.cumsum((w[1:] + w[:-1]) * .5 * np.diff(xs))]); cum /= cum[-1]
    return np.interp(np.linspace(0, 1, n), cum, xs)


def vulva(c, cfg):
    """Sculpted relief: mons pad, paired labia majora, labia minora folds, clitoral hood + glans,
    pudendal cleft and posterior fourchette, each fading under the surrounding skin at the rim."""
    s, S = c.s, c.S
    wf = cfg.get("vulva_w", 1.0); pf = cfg.get("vulva_p", 1.0); lf = cfg.get("vulva_l", 1.0)
    zc = S["hips"] - .030 * s
    zb = zc - .046 * s * lf
    zt = zc + .040 * s * lf
    zend = zt + .034 * s
    X = .036 * s * wf
    zg = zt - .020 * s * lf                          # glans centre
    def hfun(x, z):
        ax = np.abs(x)
        tau = np.clip((z - zb) / (zt - zb), 0, 1)
        h = np.zeros_like(x)
        # mons pubis soft pad above the anterior commissure
        h += .0062 * s * pf * np.exp(-(x / (.030 * s * wf)) ** 2 - ((z - (zt + .006 * s)) / (.024 * s)) ** 2)
        # labia majora: two full outer swellings tapering at both commissures
        W = .0185 * s * wf * np.clip(np.sin(np.pi * tau), 0, 1) ** .58
        x0 = .40 * W + .0022 * s
        sg = .40 * W + .0016 * s
        A = .0104 * s * pf * np.clip(np.sin(np.pi * tau), 0, 1) ** .42
        h += A * np.exp(-((ax - x0) / sg) ** 2)
        # labia minora: thin inner folds within the cleft, shorter than the majora
        z0m = zb + .012 * s * lf; z1m = zt - .029 * s * lf
        taum = np.clip((z - z0m) / (z1m - z0m), 0, 1)
        g = np.clip(np.sin(np.pi * taum), 0, 1) ** .75
        xmin = .0022 * s * wf + .0011 * s * (1 - g)
        sm = .00205 * s * (0.75 + 0.25 * wf)
        h += .0058 * s * pf * g * np.exp(-((ax - xmin) / sm) ** 2)
        # pudendal cleft valley between the minora, deepest mid-way
        h += -.0022 * s * pf * g * np.exp(-(x / (.0019 * s)) ** 2)
        # glans clitoridis: small rounded tubercle under the hood
        rg = .0035 * s * math.sqrt(pf) * (0.82 + 0.18 * lf)
        q = (x / rg) ** 2 + ((z - zg) / (rg * 1.12)) ** 2
        h += .0037 * s * pf * np.sqrt(np.clip(1 - q, 0, 1))
        # preputium (clitoral hood): inverted-U fold arching over the glans and fading onto the minora
        sh = .0046 * s * math.sqrt(wf)
        env = ss(z, zg - .0042 * s, zg + .0012 * s) * (1 - ss(z, zg + .017 * s, zg + .032 * s))
        h += .0068 * s * pf * np.exp(-(x / sh) ** 2) * env
        # fine groove between the hood rim and the glans (coronal sulcus)
        h += -.0009 * s * np.exp(-((ax - .0049 * s) / (.0013 * s)) ** 2) * env * (1 - ss(z, zg + .004 * s, zg + .014 * s))
        # posterior fourchette tuck
        h += -.0012 * s * np.exp(-((z - zb) / (.006 * s)) ** 2 - (x / (.006 * s)) ** 2)
        # relax the outer rim under the body skin
        rim = ss(X - ax, 0, .0065 * s) * ss(z - zb, 0, .005 * s) * ss(zend - z, 0, .008 * s)
        return h * rim - .0019 * s * (1 - rim)
    def wfn(z):
        return 1 + 3.2 * np.exp(-((z - (zg - .008 * s)) / (.026 * s)) ** 2)
    nx, nz = int(cfg.get("nx", 33)), int(cfg.get("nz", 41))
    tt = np.linspace(-1, 1, nx)
    xs = X * np.sign(tt) * np.abs(tt) ** 1.55
    zs = _quantile_grid(zb, zend, nz, wfn)
    Xg, Zg = np.meshgrid(xs, zs, indexing="ij")
    O = np.stack([Xg, np.full(Xg.shape, .02 * s), Zg], -1).reshape(-1, 3)
    Ps = _vray(c.f["body"], O, vec(0, -1, 0), .5 * s)
    hh = hfun(Xg.reshape(-1), Zg.reshape(-1))
    V = np.stack([Xg.reshape(-1), Ps[:, 1] - hh, Zg.reshape(-1)], -1)
    # pull the relief slab onto the real surface and clamp its stand-off: no floating patch, cleft kept
    V = _snap_body(c, V, clamp=(-.0032 * s, .0022 * s))
    tris = []
    def vid(i, k): return i * nz + k
    for i in range(nx - 1):
        for k in range(nz - 1):
            a, b, c2, d = vid(i, k), vid(i + 1, k), vid(i + 1, k + 1), vid(i, k + 1)
            if (i + k) % 2 == 0:
                tris += [(a, b, c2), (a, c2, d)]
            else:
                tris += [(a, b, d), (b, c2, d)]
    tris = np.array(tris)
    a = np.repeat(((xs + X) / (2 * X))[:, None], nz, 1).reshape(-1)
    b = np.repeat(((zend - zs) / (zend - zb))[None, :], nx, 0).reshape(-1)
    UV = region_uv("vulva_labia", .32 + .36 * a, .30 + .55 * b)
    return add_patch(c, "vulva", V, tris, UV[tris], "Vulva", bone="pelvis", outward=(0, -1, 0))


def lips(c, fullness=1.0, width=1.0):
    """Cupid's-bow upper lip, fuller lower lip, closed commissures, laid on the carved mouth."""
    at, u = c.at, c.u
    s = c.s
    o = at(0, -.02, .06); zc = .0542
    def hfun(x, dz):
        ax = np.abs(x)
        zu = .0040 * (1 - .20 * (x / .012) ** 2) * (1 - .32 * np.exp(-(x / .0036) ** 2)) + .0010 * np.exp(-((ax - .0075) / .0045) ** 2)
        zl = -.0044 * (1 - .26 * (x / .022) ** 2)
        bow = 1 - .42 * np.exp(-(x / .0032) ** 2) + .10 * np.exp(-((ax - .007) / .0045) ** 2)
        hu = .0028 * bow * np.exp(-((dz - zu) / .0021) ** 2)
        hl = .0037 * (1 - .22 * (x / .024) ** 2) * np.exp(-((dz - zl) / .0027) ** 2)
        envx = 1 - ss(ax, .014, .0265)
        envz = (1 - ss(dz, .0095, .0145)) * (1 - ss(-dz, .0095, .0145))
        groove = .00125 * np.exp(-(dz / .00095) ** 2) * (1 - ss(ax, .012, .019))
        return ((hu + hl) * envx * envz - groove * envx * envz) * fullness
    def bury(x, dz):
        return .0011 * (1 - (1 - ss(np.abs(x), .019, .027)) * (1 - ss(dz, .009, .0145)) * (1 - ss(-dz, .009, .0145)))
    nx, nz = 21, 13
    xs = .0275 * width * np.sign(np.linspace(-1, 1, nx)) * np.abs(np.linspace(-1, 1, nx)) ** 1.25
    dzs = .0148 * np.linspace(-1, 1, nz)
    Xg, Dg = np.meshgrid(xs, dzs, indexing="ij")
    xf, df = Xg.reshape(-1), Dg.reshape(-1)
    Tg = np.stack([xf * u, np.full(xf.shape, (-.15 + c.b.get("hunch", 0.0) * -.03) * u), c.chin + (zc + df) * u], -1)
    Dr = Tg - o; Lr = np.linalg.norm(Dr, axis=1); Dr = Dr / Lr[:, None]
    Ps = _vray(c.f_head, np.broadcast_to(o, Tg.shape), Dr, float(Lr.max()) + .01)
    hh = hfun(xf, df) - bury(xf, df) * u
    V = np.stack([Ps[:, 0], Ps[:, 1] - hh * u, Ps[:, 2]], -1); tris = []
    def vid(i, k): return i * nz + k
    for i in range(nx - 1):
        for k in range(nz - 1):
            a, b, c2, d = vid(i, k), vid(i + 1, k), vid(i + 1, k + 1), vid(i, k + 1)
            tris += [(a, b, c2), (a, c2, d)]
    tris = np.array(tris)
    a = np.repeat(((xs + .028) / .056)[:, None], nz, 1).reshape(-1)
    b = np.repeat(((dzs + .015) / .030)[None, :], nx, 0).reshape(-1)
    UV = np.stack([a, b], -1)   # t49 donor card: mouth corners span the full crop
    return add_patch(c, "lips", V, tris, UV[tris], "Lips", bone="head", outward=(0, -1, 0))


# ------------------------------------------------------------------ skin UV painting on kit parts
def paint_body(c, idx=None):
    p = c.parts[idx] if idx is not None else next(q for q in c.parts if q["name"] == "body")
    V, T, W = p["V"], p["T"], p["W"]; S, s = c.S, c.s
    nf = len(T); cen = V[T].mean(1)
    m = W[T].mean(1)
    g = lambda names: m[:, [JI[n] for n in names]].sum(1)
    cls = np.stack([1 - (g(["upperArmL", "foreArmL", "handL"]) + g(["upperArmR", "foreArmR", "handR"]) + g(["thighL", "shinL", "footL"]) + g(["thighR", "shinR", "footR"])),
                    g(["upperArmL", "foreArmL", "handL"]), g(["upperArmR", "foreArmR", "handR"]),
                    g(["thighL", "shinL", "footL"]), g(["thighR", "shinR", "footR"])], 1)
    lab = np.argmax(cls, 1)
    raw_u = np.zeros(nf); raw_v = np.zeros(nf)
    eps = 1e-9
    def cyl(sel, origin, axis, ref):
        if not sel.any(): return
        q = V[T[sel]] - origin
        ax = unit(axis)
        e1 = np.cross(ax, ref)
        if np.linalg.norm(e1) < 1e-6: e1 = np.cross(ax, np.array([1.0, 0, 0]))
        e1 = unit(e1); e2 = np.cross(ax, e1)
        th = np.arctan2(q @ e2, q @ e1); rr = np.linalg.norm(q - (q @ ax)[..., None] * ax, axis=2)
        mt = np.arctan2(np.sin(th).mean(1), np.cos(th).mean(1))
        dth = (th - mt[:, None] + np.pi) % (2 * np.pi) - np.pi
        reps = max(1, int(round(2 * np.pi * float(rr.mean()) / M_TILE)))
        raw_u[sel] = dth.mean(1) / (2 * np.pi) * reps + .173; raw_v[sel] = (q @ ax).mean(1) / M_TILE
    # torso: upright cylinder about the body midline
    sel = lab == 0
    yc = .010 * s
    q = V[T[sel]] - vec(0, yc, 0)
    th = np.arctan2(q[..., 0], -q[..., 1]); rr = np.sqrt(q[..., 0] ** 2 + q[..., 1] ** 2)
    mt = np.arctan2(np.sin(th).mean(1), np.cos(th).mean(1)); dth = (th - mt[:, None] + np.pi) % (2 * np.pi) - np.pi
    reps = max(1, int(round(2 * np.pi * float(rr.mean()) / M_TILE)))
    raw_u[sel] = dth.mean(1) / (2 * np.pi) * reps + .173; raw_v[sel] = V[T[sel]][..., 2].mean(1) / M_TILE
    for sd, k in (("L", 1), ("R", 2)):
        sel = lab == k
        if not sel.any(): continue
        sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
        upper = m[sel][:, JI["upperArm" + sd]] >= m[sel][:, JI["foreArm" + sd]]
        w1 = sel.copy(); w1[sel] = upper; w2 = sel.copy(); w2[sel] = ~upper
        cyl(w1, sh, el - sh, np.array([0, 0, 1.0])); cyl(w2, el, wr - el, np.array([0, 0, 1.0]))
    for sd, k in (("L", 3), ("R", 4)):
        sel = lab == k
        if not sel.any(): continue
        hp, kn, an = S["hp" + sd], S["kn" + sd], S["an" + sd]
        thu = m[sel][:, JI["thigh" + sd]] >= m[sel][:, JI["shin" + sd]]
        w1 = sel.copy(); w1[sel] = thu; w2 = sel.copy(); w2[sel] = ~thu
        cyl(w1, hp, kn - hp, np.array([1.0, 0, 0])); cyl(w2, kn, an - kn, np.array([1.0, 0, 0]))
    a = wrap_fit(raw_u[:, None] * np.ones((1, 3))); b = wrap_fit(raw_v[:, None] * np.ones((1, 3)))
    p["UV"] = region_uv("general_skin", a, b)


def _face_override(c, p, U, face_mask=None):
    """Front-of-face triangles use the cheek_nose swatch, the rest of the head tiles with general_skin."""
    V, T = p["V"], p["T"]; u, chin = c.u, c.chin; hn = c.b["hunch"] * -.03
    cen = V[T].mean(1)
    lx = cen[:, 0] / u; ly = cen[:, 1] / u - hn; lz = (cen[:, 2] - chin) / u
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    face = (ly < -.030) & (lz > .030) & (lz < .236) & (n[:, 1] < -.10) & (np.abs(lx) < .082)
    # only front-of-face triangles take the swatch; keep the general tiling everywhere else
    idx = np.where(face)[0]
    for k in range(3):
        w = np.clip(.5 + (V[T[idx, k], 0] / u) / .176, 0.0, 1.0)
        zz = (V[T[idx, k], 2] - chin) / u
        bb = np.clip((.238 - zz) / (.238 - .036), 0.0, 1.0)
        U[idx, k] = region_uv("cheek_nose", w, bb)
    p["UV"] = U


def paint_head(c, name="head"):
    p = next(q for q in c.parts if q["name"] == name)
    V, T = p["V"], p["T"]; nf = len(T); u = c.u
    yc = c.at(0, .010, .1)[1]
    q = V[T] - vec(0, yc, 0)
    th = np.arctan2(q[..., 0], -q[..., 1]); rr = np.sqrt(q[..., 0] ** 2 + q[..., 1] ** 2)
    mt = np.arctan2(np.sin(th).mean(1), np.cos(th).mean(1)); dth = (th - mt[:, None] + np.pi) % (2 * np.pi) - np.pi
    reps = max(1, int(round(2 * np.pi * float(rr.mean()) / M_TILE)))
    a = wrap_fit(dth / (2 * np.pi) * reps + .31); b = wrap_fit(V[T][..., 2] / M_TILE)
    U = region_uv("general_skin", a, b)
    _face_override(c, p, U)


def paint_box(c, names, period=M_TILE):
    for nm in names:
        p = next((q for q in c.parts if q["name"] == nm), None)
        if p is None: continue
        V, T = p["V"], p["T"]
        n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        ax = np.argmax(np.abs(n), 1)
        uv = np.zeros((len(T), 3, 2))
        for k, (i, j) in enumerate(((1, 2), (0, 2), (0, 1))):
            sel = ax == k
            if sel.any(): uv[sel] = V[T[sel]][..., [i, j]]
        p["UV"] = tile_uv(uv, "general_skin", period)



# ---------------------------------------------------------------- t29 seamless per-corner UV painting (Jennifer only)
def _seam_fit(vals, T):
    """vals (nv,3) continuous tile coordinates -> (nf,3) corners wrapped to one repeat without per-triangle tearing."""
    low = vals[T] - np.floor(vals[T])
    cross = (low.max(1) - low.min(1)) > .5
    return np.clip(low + np.where(cross[:, None] & (low < .5), 1.0, 0.0), 0.0, 1.0)

def _seam_region(a, b, region):
    u0, v0, u1, v1 = REG[region]
    UV = np.zeros(a.shape + (2,)); UV[..., 0] = u0 + a * (u1 - u0); UV[..., 1] = 1 - (v0 + b * (v1 - v0))
    return UV

def paint_body_seamless(c, idx=None):
    """Texture-space continuity: one UV per skin vertex (splits only at a few hidden wrap seams), not one per triangle."""
    p = c.parts[idx] if idx is not None else next(q for q in c.parts if q["name"] == "body")
    V, T, W = p["V"], p["T"], p["W"]; S, s = c.S, c.s; nv = len(V)
    lab = np.argmax(np.stack([1 - (W[:, [JI[n] for n in ("upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR", "thighL", "shinL", "footL", "thighR", "shinR", "footR")]].sum(1)),
                              W[:, [JI[n] for n in ("upperArmL", "foreArmL", "handL")]].sum(1), W[:, [JI[n] for n in ("upperArmR", "foreArmR", "handR")]].sum(1),
                              W[:, [JI[n] for n in ("thighL", "shinL", "footL")]].sum(1), W[:, [JI[n] for n in ("thighR", "shinR", "footR")]].sum(1)], 1), 1)
    ru = np.zeros(nv); rv = np.zeros(nv)
    sel = lab == 0; yc = .010 * s
    q = V[sel] - vec(0, yc, 0)
    th = np.arctan2(q[:, 0], -q[:, 1]); rr = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2)
    reps = max(1, int(round(2 * math.pi * float(rr.mean()) / M_TILE)))
    ru[sel] = (th / (2 * math.pi) + .5) * reps + .5; rv[sel] = V[sel][:, 2] / M_TILE + .17
    def cyl(vmask, origin, axis, ref):
        if not vmask.any(): return
        q = V[vmask] - origin; ax = unit(axis)
        e1 = np.cross(ax, ref)
        if np.linalg.norm(e1) < 1e-6: e1 = np.cross(ax, np.array([1.0, 0, 0]))
        e1 = unit(e1); e2 = np.cross(ax, e1)
        th = np.arctan2(q @ e2, q @ e1); rr = np.linalg.norm(q - (q @ ax)[:, None] * ax, axis=1)
        reps = max(1, int(round(2 * math.pi * float(rr.mean()) / M_TILE)))
        ru[vmask] = (th / (2 * math.pi) + .5) * reps + .31; rv[vmask] = (q @ ax) / M_TILE + .17
    for sd, k in (("L", 1), ("R", 2)):
        sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
        upper = W[:, JI["upperArm" + sd]] >= W[:, JI["foreArm" + sd]]
        cyl((lab == k) & upper, sh, el - sh, np.array([0, 0, 1.0])); cyl((lab == k) & ~upper, el, wr - el, np.array([0, 0, 1.0]))
    for sd, k in (("L", 3), ("R", 4)):
        hp, kn, an = S["hp" + sd], S["kn" + sd], S["an" + sd]
        thu = W[:, JI["thigh" + sd]] >= W[:, JI["shin" + sd]]
        cyl((lab == k) & thu, hp, kn - hp, np.array([1.0, 0, 0])); cyl((lab == k) & ~thu, kn, an - kn, np.array([1.0, 0, 0]))
    _a, _b = _seam_fit(ru, T), _seam_fit(rv, T)
    if c.slotdef[p["slot"]].get("pbr") == "face_skin":       # t88: repeat the whole donor tile rather than the atlas swatch
        p["UV"] = np.stack([_a, _b], -1)
    else:
        p["UV"] = _seam_region(_a, _b, "general_skin")

def paint_head_seamless(c, name="head"):
    p = next(q for q in c.parts if q["name"] == name)
    V, T = p["V"], p["T"]; yc = c.at(0, .010, .1)[1]
    q = V - vec(0, yc, 0); th = np.arctan2(q[:, 0], -q[:, 1]); rr = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2)
    reps = max(1, int(round(2 * math.pi * float(rr.mean()) / M_TILE)))
    ru = (th / (2 * math.pi) + .5) * reps + .29; rv = V[:, 2] / M_TILE + .11
    _a, _b = _seam_fit(ru, T), _seam_fit(rv, T)
    if c.slotdef[p["slot"]].get("pbr") == "face_skin":       # t88 donor tile: no atlas cheek-swatch rectangle
        p["UV"] = np.stack([_a, _b], -1); return
    U = _seam_region(_a, _b, "general_skin")
    _face_override(c, p, U)

def paint_box_seamless(c, names, period=M_TILE):
    for nm in names:
        p = next((q for q in c.parts if q["name"] == nm), None)
        if p is None: continue
        V, T = p["V"], p["T"]; nf = len(T)
        n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ax = np.argmax(np.abs(n), 1)
        U = np.zeros((nf, 3, 2))
        for k, (i, j) in enumerate(((1, 2), (0, 2), (0, 1))):
            sel = ax == k
            if not sel.any(): continue
            Ts = T[sel]; ca = _seam_fit(V[:, i] / period + .13, Ts); cb = _seam_fit(V[:, j] / period + .21, Ts)
            U[sel] = np.stack([ca, cb], -1) if c.slotdef[p["slot"]].get("pbr") == "face_skin" else _seam_region(ca, cb, "general_skin")
        p["UV"] = U

# ------------------------------------------------------------------ hair masses (SDF, rigid to head)
def hair_mass(c, style, tris=1000, hfactor=.0042):
    u, chin = c.u, c.chin; hn = c.b["hunch"] * -.03
    inv = lambda P: np.stack([P[:, 0] / u, P[:, 1] / u - hn, (P[:, 2] - chin) / u], 1)
    E = lambda cc, rr: ell(cc, rr)
    if style == "updo":
        items = [E((0, .035, .166), (.082, .097, .094)), E((0, .042, .208), (.062, .072, .048)),
                 E((0, .124, .100), (.053, .043, .052)), E((.062, .048, .158), (.032, .070, .050)),
                 E((-.062, .048, .158), (.032, .070, .050))]
        g = blend(items, .014); lo = (-.14, -.13, -.03); hi = (.14, .20, .29)
    elif style == "waves_olive":
        items = [E((0, .039, .163), (.088, .100, .096)), E((0, .002, .213), (.064, .064, .044)),
                 E((.076, .018, .116), (.032, .054, .070)), E((-.076, .018, .116), (.032, .054, .070)),
                 E((0, .116, .098), (.055, .046, .052)), E((.040, .110, .072), (.040, .038, .044)),
                 E((-.040, .110, .072), (.040, .038, .044))]
        g = blend(items, .020); lo = (-.15, -.14, -.03); hi = (.15, .20, .29)
    elif style == "coils_umbra":
        C = np.array([0, .039, .172]); R = np.array([.0795, .094, .085])
        items = [E(C, R)]
        for lat in (.22, .55, .90, 1.25):
            nring = max(3, int(round(11 * math.cos(lat))))
            for j in range(nring):
                ph = 2 * math.pi * (j + .5 * (lat > .5)) / nring
                p = C + np.array([R[0] * math.sin(lat) * math.cos(ph), R[1] * math.sin(lat) * math.sin(ph), R[2] * math.cos(lat)])
                if p[1] < -.062 and p[2] < .205: continue          # keep the forehead hairline clear
                items.append((E(p, (.017, .019, .015)), .012))
        g = blend(items, .010); lo = (-.14, -.13, -.02); hi = (.14, .19, .29)
    else:   # chignon_long
        items = [E((0, .039, .167), (.086, .100, .094)), E((0, .006, .215), (.060, .064, .046)),
                 E((0, .086, .228), (.052, .048, .042)), E((.070, .020, .136), (.034, .055, .062)),
                 E((-.070, .020, .136), (.034, .055, .062)), E((0, .112, .190), (.040, .040, .052)),
                 E((.012, .142, .140), (.036, .034, .050)), E((-.010, .148, .080), (.035, .032, .052)),
                 E((.013, .136, .010), (.030, .028, .050)), E((-.010, .122, -.060), (.025, .024, .045)),
                 E((.010, .112, -.118), (.018, .018, .038))]
        g = blend(items, .018); lo = (-.15, -.14, -.20); hi = (.15, .21, .29)
    lo_w = np.array([lo[0] * u, (lo[1] + hn) * u, chin + lo[2] * u])
    hi_w = np.array([hi[0] * u, (hi[1] + hn) * u, chin + hi[2] * u])
    f = lambda P: g(inv(P))
    c.sculpt("hair", f, tuple(lo_w), tuple(hi_w), hfactor * u, tris, "Hair", bone="head")
    return g


# ------------------------------------------------------------------ variant configurations
def mats_alba():
    T = "alabaster"
    return [SK("MAT-ALB-Skin", T, "#FFFFFF", "Alabaster skin: atlas general_skin tiling on torso/limbs/head, cheek_nose on the face, dedicated swatches on nipples, navel, lips, vulva"),
            SK("MAT-ALB-Areola", T, "#FFEDE6", "Areolae and nipples: areola_nipple swatch, same atlas maps", rough_gain=.52),
            SK("MAT-ALB-Vulva", T, "#FFE9E2", "Vulva relief: vulva_labia swatch, same atlas maps", rough_gain=.50),
            SK("MAT-ALB-Lips", T, "#FFF0EC", "Lips: lips swatch, same atlas maps", rough_gain=.45),
            PM("MAT-ALB-InkRecess", "#140F0E", 0.0, .50, "Irises, lashes, brows' shadow line and mouth line"),
            PM("MAT-ALB-EyeWhite", "#EFE7DD", 0.0, .22, "Sclerae"),
            PM("MAT-ALB-Hair", "#B48F58", .05, .42, "Honey-ash blonde hair swept into a braided low updo"),
            PM("MAT-ALB-Gold", "#D9A94E", .92, .30, "Hammered gold neck-collar, wrist cuffs and ear studs"),
            PM("MAT-ALB-GoldBright", "#F7DB8E", .96, .20, "Polished gold rims, filigree and settings"),
            PM("MAT-ALB-Linen", "#D8CBAB", 0.0, .70, "Thin undyed linen string loincloth"),
            PM("MAT-ALB-Pearl", "#F3EADB", .12, .22, "Freshwater pearl drops on collar and loincloth"),
            PM("MAT-ALB-GemTeal", "#17707A", 0.0, .12, "Deep teal cabochon on the collar")]


def mats_oliva():
    T = "olive"
    return [SK("MAT-OLV-Skin", T, "#FFFFFF", "Warm olive skin: general_skin tiling with cheek_nose face and dedicated nipple/navel/lip/vulva swatches"),
            SK("MAT-OLV-Areola", T, "#FFEBE0", "Areolae and nipples: areola_nipple swatch, same atlas maps", rough_gain=.52),
            SK("MAT-OLV-Vulva", T, "#FFE6DA", "Vulva relief: vulva_labia swatch, same atlas maps", rough_gain=.50),
            SK("MAT-OLV-Lips", T, "#FFEDE4", "Lips: lips swatch, same atlas maps", rough_gain=.45),
            PM("MAT-OLV-InkRecess", "#160E0B", 0.0, .50, "Irises, lashes and lash line"),
            PM("MAT-OLV-EyeWhite", "#E9DEC9", 0.0, .22, "Sclerae"),
            PM("MAT-OLV-Hair", "#4A2E20", .06, .40, "Dark espresso hair in soft waves with a low curl cluster"),
            PM("MAT-OLV-Bronze", "#A8683A", .90, .36, "Warm cast-bronze chain links, clasps and belt fittings"),
            PM("MAT-OLV-BronzeDark", "#5E3A22", .85, .46, "Blackened bronze spacer beads and wire cores"),
            PM("MAT-OLV-Amber", "#D9862E", 0.0, .22, "Honey-amber beads and pendant drop"),
            PM("MAT-OLV-Turquoise", "#3FA9A0", 0.0, .20, "Turquoise inlay beads"),
            PM("MAT-OLV-Garnet", "#8A2030", 0.0, .18, "Deep garnet beads"),
            PM("MAT-OLV-Cord", "#8C7450", 0.0, .80, "Waxed linen bead-string cord")]


def mats_umbra():
    T = "umber"
    return [SK("MAT-UMB-Skin", T, "#FFFFFF", "Deep umber skin: general_skin tiling with cheek_nose face and dedicated nipple/navel/lip/vulva swatches"),
            SK("MAT-UMB-Areola", T, "#FFE4D6", "Areolae and nipples: areola_nipple swatch, same atlas maps", rough_gain=.52),
            SK("MAT-UMB-Vulva", T, "#FFE2D4", "Vulva relief: vulva_labia swatch, same atlas maps", rough_gain=.50),
            SK("MAT-UMB-Lips", T, "#FFE8DA", "Lips: lips swatch, same atlas maps", rough_gain=.45),
            PM("MAT-UMB-InkRecess", "#0E0A08", 0.0, .48, "Irises, lashes and lash line"),
            PM("MAT-UMB-EyeWhite", "#E4D6C2", 0.0, .22, "Sclerae"),
            PM("MAT-UMB-Hair", "#1E1512", .04, .46, "Close-cropped natural coils"),
            PM("MAT-UMB-Leather", "#5A3A26", 0.0, .52, "Vegetable-tanned leather under-bust strap and hip wrap lacing"),
            PM("MAT-UMB-LeatherDark", "#2E1D14", 0.0, .50, "Dark leather edging and buckle keepers"),
            PM("MAT-UMB-Brass", "#B9924A", .90, .32, "Hammered brass buckle, rivets and armlet"),
            PM("MAT-UMB-Ochre", "#C58A3A", 0.0, .76, "Hand-woven ochre dyed wool hip wrap"),
            PM("MAT-UMB-BeadRed", "#B03A2A", 0.0, .24, "Red glass beads at the wrap ties"),
            PM("MAT-UMB-Ivory", "#E6DAC0", .05, .32, "Carved ivory toggles and tooth charms")]


def mats_bronze():
    T = "bronze"
    return [SK("MAT-BRZ-Skin", T, "#FFFFFF", "Sun-warmed bronze skin: general_skin tiling with cheek_nose face and dedicated nipple/navel/lip/vulva swatches"),
            SK("MAT-BRZ-Areola", T, "#FFE6DA", "Areolae and nipples: areola_nipple swatch, same atlas maps", rough_gain=.52),
            SK("MAT-BRZ-Vulva", T, "#FFE4D8", "Vulva relief: vulva_labia swatch, same atlas maps", rough_gain=.50),
            SK("MAT-BRZ-Lips", T, "#FFEADF", "Lips: lips swatch, same atlas maps", rough_gain=.45),
            PM("MAT-BRZ-InkRecess", "#120C09", 0.0, .48, "Irises, lashes and lash line"),
            PM("MAT-BRZ-EyeWhite", "#EBDFC8", 0.0, .22, "Sclerae"),
            PM("MAT-BRZ-Hair", "#2A1810", .06, .38, "Dark auburn-black hair in a high chignon with a long wavy tail"),
            PM("MAT-BRZ-Coral", "#C9523E", 0.0, .28, "Red Mediterranean coral necklace beads"),
            PM("MAT-BRZ-CoralLight", "#E8846A", 0.0, .26, "Pale coral pendant branch and spacers"),
            PM("MAT-BRZ-Gold", "#E0B25A", .92, .28, "Gilded waist belt, belt drops and ear hoops"),
            PM("MAT-BRZ-GoldBright", "#FBE29A", .96, .18, "Burnished gold medallion rim and settings"),
            PM("MAT-BRZ-Silk", "#35A39B", 0.0, .36, "Sheer teal silk gauze hip cloth (alpha-blended)", alpha=.40),
            PM("MAT-BRZ-SilkTrim", "#E8C97A", .70, .32, "Gold-woven silk hem binding and tassels"),
            PM("MAT-BRZ-GemTeal", "#12606E", 0.0, .10, "Teal cabochon in the belt medallion"),
            PM("MAT-BRZ-Pearl", "#F4EBE0", .12, .20, "Baroque pearl drops at the medallion")]



# ================================================================ t29 · Jennifer Anniston
# Fifth adult ancilla: warm sunlit tan, slim-athletic hourglass, ash-blonde layered hair.
# Authored from the user's primary three-view reference (ash-blonde, blue-grey eyes); the older
# auburn-chestnut text was superseded by that sheet. Everything below is new geometry on the
# frozen t25 kit; the four earlier ancilla variants and the shared kit are not modified.

def mats_jennifer():
    T = "bronze"
    zs = dict(rough_gain=.98, normal_strength=1.28, subsurface=.075, specular=.50)
    # t88 FACE-02: the clothed Guenevera binds GIMP t49 photo-donor skin onto her real Skin and Lid slots.
    # Both slots share the same embedded albedo/normal images; her lips and brown iris remain t49 donor cards.
    return [dict(slot="MAT-JEN-Skin", srgb="#D8AA83", metallic=0.0, roughness=.49, use="Sun-warmed golden-tan skin: t49 ic_face_skin_detail_512.jpg + ic_face_skin_normal_512.jpg pores/freckles tiled on the real Skin slot", pbr="face_skin", base_color_texture="__face_skin_donor__", normal_strength=1.28, specular=.50),
            SK("MAT-JEN-Lips", T, "#FFE9E1", "Full lips, lips swatch of same atlas with modelled vermilion volume", **zs),
            dict(slot="MAT-JEN-Lid", srgb="#C79879", metallic=0.0, roughness=.50, use="Eyelid skin and margin: shared t49 donor skin detail/normal, warm darker lid tint", pbr="face_skin", base_color_texture="__face_skin_donor__", normal_strength=1.06, specular=.48),
            PM("MAT-JEN-EyeWhite", "#E7DED2", 0.0, .24, "Sclerae: warm off-white with soft specular"),
            dict(slot="MAT-JEN-Iris", srgb="#7B8897", metallic=0.0, roughness=.20, use="Warm brown iris with limbus, radial fibres and pupil from t49 ic_face_iris_brown_512.jpg on the modelled corneal disc", pbr="face_iris", iris_color="brown", base_color_texture="__face_iris_donor__"),
            PM("MAT-JEN-Cornea", "#FFFFFF", 0.0, .035, "Clear corneal dome with sharp studio catchlight", alpha=.085),
            PM("MAT-JEN-Crease", "#6A4135", 0.0, .58, "Warm umber upper-lid crease"),
            PM("MAT-JEN-Eyelash", "#1E1612", 0.0, .48, "Upper lash line, lower lash roots and tapered lashes"),
            PM("MAT-JEN-Brow", "#6B5541", 0.0, .52, "Shaped ash-brown eyebrows"),
            PM("MAT-JEN-HairLow", "#7E6249", 0.0, .44, "Darker honey-brown under-layer and warm lowlights"),
            PM("MAT-JEN-Hair", "#B79B78", .0, .40, "Ash-blonde layered hair, main clumps"),
            PM("MAT-JEN-HairLight", "#D9C3A1", 0.0, .37, "Pale sun-lit strands and face-framing highlights"),
            PM("MAT-JEN-Gold", "#E3B65F", .92, .24, "Slim pale-gold slave collar and wrist cuffs"),
            PM("MAT-JEN-GoldBright", "#FFE6A6", .96, .16, "Burnished rim line and clasp stud of the slim gold collar"),
            PM("MAT-JEN-RagLinen", "#AD9C80", 0.0, .90, "Opaque coarse bone-beige hand-woven linen rag across the bust: woven yarn albedo + weft/warp relief normal map, matte rough yarn", pbr="cloth", cloth_normal=1.35),
            PM("MAT-JEN-RagBurlap", "#6F5C48", 0.0, .93, "Opaque weathered grey-brown burlap binding strip and ragged hip skirt: woven yarn albedo + coarse relief normal map", pbr="cloth", cloth_normal=1.55),
            PM("MAT-JEN-RagPatch", "#4E3F33", 0.0, .92, "Darned dark umber-brown linen repair patch sewn onto the hip rag: woven yarn albedo + relief normal map", pbr="cloth", cloth_normal=1.30),
            PM("MAT-JEN-RagEcru", "#B3A180", 0.0, .90, "Raw unbleached flax repair patch with darning stitches on the front hip rag: woven yarn albedo + relief normal map", pbr="cloth", cloth_normal=1.35),
            PM("MAT-JEN-RagStitch", "#2E231B", 0.0, .82, "Dark waxed coarse thread: hand stitched repairs and running darning"),
            PM("MAT-JEN-RagHem", "#A69374", 0.0, .90, "Loose pale flax fibres at frayed hems: twisted yarn with relief normal map", pbr="cloth", cloth_normal=1.20)]

def mats_guenevera_bare():
    """Nude state materials: the same bronze skin atlas family plus the dedicated areola_nipple and vulva_labia zones; no rag slots."""
    zs = dict(rough_gain=.98, normal_strength=1.28, subsurface=.075, specular=.50)
    base = [SK("MAT-JEN-Skin", "bronze", "#FFFFFF", "Sun-warmed golden-tan skin, general_skin tiles with cheek_nose face swatch", **zs),
            SK("MAT-JEN-Areola", "bronze", "#FFE8DC", "Areolae and nipples: areola_nipple swatch of the same bronze skin atlas (albedo, normal, roughness, rough_gain=.52)", **zs),
            SK("MAT-JEN-Vulva", "bronze", "#FFE6DA", "Vulva relief: vulva_labia swatch of the same bronze skin atlas (albedo, normal, roughness, rough_gain=.50)", **zs),
            SK("MAT-JEN-Lips", "bronze", "#FFE9E1", "Full lips, lips swatch of same atlas with modelled vermilion volume", **zs),
            SK("MAT-JEN-Lid", "bronze", "#E9C8B4", "Eyelid skin and margin, warm darker skin-zone tint of the same atlas", **zs)]
    keep = [m for m in mats_jennifer() if m["slot"].split("-")[-1] in ("EyeWhite", "Iris", "Cornea", "Crease", "Eyelash", "Brow", "HairLow", "Hair", "HairLight", "Gold", "GoldBright")]
    return base + keep


# ================================================================ t39 · bare states (after the rags are torn away)
# Full-detail anatomical sculpt of each ancilla with only the permanent jewellery retained; no cloth covers bust or pelvis.
# t63: the bare twin is the same woman as the dressed ancilla. Use the identical kit face
# palette upgrade and per-character iris/donor assignment as immersive_cast_ancilla_rags.mats_for.
# The skin tint is the dressed palette tint so the twin's face reads identically; anatomy and
# permanent jewellery remain the bare state's own tone-atlas / metal materials.
_BARE_IRIS = {"ancilla_alba": "bluegrey", "ancilla_oliva": "brown", "ancilla_umbra": "brown", "ancilla_bronze": "green"}
_BARE_SKIN_TINT = {"ancilla_alba": "#C9A385", "ancilla_oliva": "#BE8F6B", "ancilla_umbra": "#85604A", "ancilla_bronze": "#A97750"}


def _mats_bare(cid, base, keep):
    # InkRecess was the old painted-eye material; full face detail replaces it with
    # dedicated Iris/Lid/Crease/Eyelash/Brow slots, so drop it before finish() validation.
    defs = [m for m in base() if m["slot"].split("-")[-1] in keep and m["slot"].split("-")[-1] != "InkRecess"]
    return kit.apply_face_materials(defs, iris=_BARE_IRIS[cid], skin_tint=_BARE_SKIN_TINT[cid])


def mats_alba_bare():
    return _mats_bare("ancilla_alba", mats_alba, ("Skin", "Areola", "Vulva", "Lips", "EyeWhite", "Hair", "Gold", "GoldBright", "Pearl", "GemTeal"))


def mats_oliva_bare():
    return _mats_bare("ancilla_oliva", mats_oliva, ("Skin", "Areola", "Vulva", "Lips", "EyeWhite", "Hair", "Bronze", "BronzeDark", "Amber", "Turquoise", "Garnet", "Cord"))


def mats_umbra_bare():
    return _mats_bare("ancilla_umbra", mats_umbra, ("Skin", "Areola", "Vulva", "Lips", "EyeWhite", "Hair", "Leather", "LeatherDark", "Brass", "BeadRed"))


def mats_bronze_bare():
    return _mats_bare("ancilla_bronze", mats_bronze, ("Skin", "Areola", "Vulva", "Lips", "EyeWhite", "Hair", "Coral", "CoralLight", "Gold", "GoldBright", "GemTeal", "Pearl"))


def _polar_cap(c, name, center, rx, ry, rz, rad, mat, nseg=20, nr=4, proud=0.0, uv_radius=None, outward=(0, -1, 0)):
    """Smooth polar dome on a tri-axial eyeball; optional UV radial map into the iris donor."""
    xc, yc, zc = center
    def surf(dx, dz, extra=0.0):
        q = max(0.030, 1.0 - (dx / rx) ** 2 - (dz / rz) ** 2)
        return yc - ry * math.sqrt(q) - extra
    V = [vec(xc, surf(0, 0, proud), zc)]
    uvs = [(.5, .5)] if uv_radius is not None else [(0.0, 0.0)]
    for k in range(1, nr + 1):
        rho = k / nr
        for j in range(nseg):
            th = 2 * math.pi * j / nseg
            dx = rad * rho * math.cos(th); dz = rad * rho * math.sin(th)
            V.append(vec(xc + dx, surf(dx, dz, proud * (1 - .35 * rho * rho)), zc + dz))
            if uv_radius is not None:
                uvs.append((.5 + math.cos(th) * uv_radius * rho, .5 + math.sin(th) * uv_radius * rho))
            else:
                uvs.append((0.0, 0.0))
    tris = []
    for j in range(nseg):
        a = 1 + j; b = 1 + (j + 1) % nseg
        tris.append((0, a, b))
    for k in range(nr - 1):
        o0 = 1 + k * nseg; o1 = 1 + (k + 1) * nseg
        for j in range(nseg):
            jn = (j + 1) % nseg
            tris.append((o0 + j, o1 + j, o1 + jn)); tris.append((o0 + j, o1 + jn, o0 + jn))
    tris = np.array(tris, int)
    UV = [(uvs[i], uvs[j], uvs[k]) for i, j, k in tris]
    add_patch(c, name, np.array(V), tris, UV, mat, bone="head", outward=outward)
    return surf, np.array(V)

def _globe_y(dx, dz, rx, rz, ry, yc):
    return yc - ry * math.sqrt(max(.035, 1.0 - (dx / rx) ** 2 - (dz / rz) ** 2))

def eyes_jennifer(c):
    """Modelled sclera, blue-grey iris discs, glossy corneal domes, sculpted lids, lashes and brows."""
    at, u = c.at, c.u; q_eye = float(c.q.get("eye", 1.0)) if hasattr(c, "q") else 1.02
    lid_names = []
    for sx in (1, -1):
        x0, y0, z0 = sx * .031, -.0705, .1128
        rx, ry, rz = .0162 * u * q_eye, .0120 * u * q_eye, .0104 * u * q_eye
        cen = vec(at(x0, y0, z0))
        c.ball("eye%d_white" % sx, cen, vec(rx, ry, rz), "EyeWhite", "head", 14, 8)
        rad_iris = .00625 * u * q_eye
        _polar_cap(c, "eye%d_iris" % sx, cen, rx, ry, rz, rad_iris, "Iris", nseg=18, nr=4, proud=.00016 * u, uv_radius=.356)
        _polar_cap(c, "eye%d_cornea" % sx, cen, rx, ry, rz, rad_iris * 1.06, "Cornea", nseg=14, nr=3, proud=.00034 * u)
        # margins of the palpebral fissure (t=0 inner canthus, t=1 outer canthus)
        def x_of(t):
            return x0 + sx * (-.0134 + .0286 * t) * u
        def corner(t):
            return z0 + ((-.0018 * (1 - t) + .0008 * t)) * u
        def zU(t):
            return corner(t) + (math.sin(math.pi * t) ** .86) * .0059 * u * q_eye
        def zL(t):
            return corner(t) - (math.sin(math.pi * t) ** .92) * .0039 * u * q_eye
        def zF(t):
            return corner(t) + (math.sin(math.pi * t) ** .74) * .0132 * u * q_eye
        def zB(t):
            return corner(t) - (math.sin(math.pi * t) ** .88) * .0078 * u * q_eye
        def on_globe(xl, zl, extra=0.0):
            return _globe_y(xl - x0, zl - z0, rx, rz, ry, y0) - extra
        # upper lid skin shelf: from margin up to the crease fold on a slightly larger lid globe
        rxl, rzl, ryl = .0184 * u, .0138 * u, .0132 * u
        nxu, nwu = 13, 4
        ts = np.linspace(.015, .985, nxu)
        P = []
        for w in np.linspace(0, 1, nwu):
            row = []
            for t in ts:
                xl = x_of(t); zl = (1 - w) * zU(t) + w * zF(t)
                yy = _globe_y(xl - x0, zl - z0, rxl, rzl, ryl, y0) - u * .0009 * (1 - w) ** 2 * (math.sin(math.pi * t) ** .5)
                row.append(at(xl, yy, zl))
            P.append(row)
        P = np.array(P)
        # grid indexes [nu=w rows, nv=t cols]
        uvgrid = (.5 * (.08 + .055 * np.arange(nwu)), 1 - .25 * (.06 + .018 * np.arange(nxu)))
        idx = len(c.parts)
        c.grid("eye%d_upperlid" % sx, P, "Lid", closed_u=False, closed_v=False, bone="head", uv=uvgrid)
        _fix_outward(c, idx, (0, -1, .2))
        lid_names.append("eye%d_upperlid" % sx)
        nxv, nwv = 11, 3
        tsv = np.linspace(.03, .97, nxv); Pv = []
        for w in np.linspace(0, 1, nwv):
            row = []
            for t in tsv:
                xl = x_of(t); zl = (1 - w) * zL(t) + w * zB(t)
                yy = _globe_y(xl - x0, zl - z0, rxl, rzl, ryl, y0) - u * .00065 * (1 - w) ** 2 * (math.sin(math.pi * t) ** .5)
                row.append(at(xl, yy, zl))
            Pv.append(row)
        idx = len(c.parts)
        c.grid("eye%d_lowerlid" % sx, np.array(Pv), "Lid", bone="head", uv=(.5 * (.08 + .06 * np.arange(nwv)), 1 - .25 * (.06 + .022 * np.arange(nxv))))
        _fix_outward(c, idx, (0, -1, .2)); lid_names.append("eye%d_lowerlid" % sx)
        # upper skin margin roll (hides the sclera/iris cut edge)
        nt = 13
        pts = []; rad = []
        for i, t in enumerate(np.linspace(.015, .985, nt)):
            xl = x_of(t); zl = zU(t) - .00035 * u * math.sin(math.pi * t)
            pts.append(at(xl, on_globe(xl, zl) - .00015 * u, zl))
            rad.append(u * (.00055 + .00052 * math.sin(math.pi * t) ** .6))
        c.tube("eye%d_lidrolU" % sx, pts, np.array(rad), "Lid", "head", sides=4); lid_names.append("eye%d_lidrolU" % sx)
        pts = []; rad = []
        for i, t in enumerate(np.linspace(.03, .97, 11)):
            xl = x_of(t); zl = zL(t) + .0003 * u * math.sin(math.pi * t)
            pts.append(at(xl, on_globe(xl, zl) - .00010 * u, zl))
            rad.append(u * (.00042 + .00040 * math.sin(math.pi * t) ** .6))
        c.tube("eye%d_lidrolL" % sx, pts, np.array(rad), "Lid", "head", sides=4); lid_names.append("eye%d_lidrolL" % sx)
        # upper lash line and upper crease
        pts = []
        for t in np.linspace(.07, .955, 11):
            xl = x_of(t); zl = zU(t) - .00025 * u * math.sin(math.pi * t)
            pts.append(at(xl, on_globe(xl, zl) - .00042 * u, zl))
        c.tube("eye%d_lashlineU" % sx, pts, u * (.00035 + .00038 * np.sin(np.linspace(.12, .94, 11) * np.pi) ** .8), "Eyelash", "head", sides=4)
        pts = []
        for t in np.linspace(.11, .92, 11):
            xl = x_of(t); zl = (1 - .96) * zU(t) + .96 * zF(t)
            yy = _globe_y(xl - x0, zl - z0, rxl, rzl, ryl, y0) - u * .00025
            pts.append(at(xl, yy, zl))
        c.tube("eye%d_crease" % sx, pts, u * (.00025 + .00032 * np.sin(np.linspace(.1, .95, 11) * np.pi) ** .7), "Crease", "head", sides=4)
        # upper lashes: individual curved tapered hairs, longest toward the outer third
        nl = 9
        for i in range(nl):
            t = .11 + .83 * i / (nl - 1)
            xl = x_of(t); zl = zU(t) - .00025 * u
            dxl = xl - x0; dzl = zl - z0
            yl = on_globe(xl, zl)
            root = at(xl, yl - .00045 * u, zl)
            e_r = unit(vec(dxl / rx, -1.0, dzl / rz))
            e_up = vec(0, 0, 1); e_lat = vec(sx, 0, 0)
            ln = u * (.0027 + .0030 * (math.sin(math.pi * t) ** .7) * (.82 + .30 * t))
            pts = []
            for ss_ in (0, .32, .66, 1.0):
                pts.append(root + u * (e_r * ln / u * (ss_ * (1 - .22 * ss_)) + e_up * (ln / u) * (.22 * ss_ + .52 * ss_ * ss_ + .05 * ss_) + e_lat * (ln / u) * (.10 + .34 * t) * ss_ * ss_))
            c.tube("eye%d_lashU%02d" % (sx, i), pts, u * np.array([.00048, .00037, .00023, .00005]) * (.85 + .22 * t), "Eyelash", "head", sides=3)
        # lower lashes: fewer, shorter, gently downward
        for i, t in enumerate((.26, .43, .60, .76, .90)):
            xl = x_of(t); zl = zL(t) + .00022 * u
            root = at(xl, on_globe(xl, zl) - .00033 * u, zl)
            e_r = unit(vec((xl - x0) / rx, -1.0, (zl - z0) / rz)); e_down = vec(0, 0, -1); e_lat = vec(sx, 0, 0)
            ln = u * (.00155 + .00075 * math.sin(math.pi * t) ** .8)
            pts = [root + u * (e_r * ln / u * s_ + e_down * (ln / u) * (.45 * s_ * s_ + .08 * s_) + e_lat * (ln / u) * .18 * s_ * s_) for s_ in (0, .45, .85, 1.0)]
            c.tube("eye%d_lashL%02d" % (sx, i), pts, u * np.array([.00030, .00024, .00014, .00004]), "Eyelash", "head", sides=3)
        # shaped eyebrow: arched tapered ridge sitting on the forehead surface
        nb = 10; pts = []; rad = []
        for i, t in enumerate(np.linspace(0, 1, nb)):
            xl = sx * (.0102 + .0440 * t)
            zl = .1332 + .0086 * math.sin(math.pi * (t ** .84)) - .0011 * t
            # start and end inside the dermis, body proud of the brow ridge
            depth = .00028 + .00038 * math.sin(math.pi * t) ** .5
            rr = c.ray("head", vec(xl * u, -.020 * u, c.chin + zl * u), vec(0, -1, 0), depth)
            pts.append(rr)
            rad.append(u * (.00055 + .00095 * math.sin(math.pi * (t ** .72)) ** .8) * (1 - .12 * t))
        c.tube("eye%d_brow" % sx, pts, np.array(rad), "Brow", "head", sides=5)
    paint_box_seamless(c, lid_names, period=.14)
    print("  .. eyes/brows/lids added", flush=True)


def _jen_rbase(a, z):
    """Radial guide surface (head-local units) for the layered ash-blonde style."""
    cy, rx, ry, cz, rz = .030, .084, .103, .166, .094
    if z >= .074:
        sf = math.sqrt(max(1e-4, 1.0 - ((z - cz) / rz) ** 2))
        return 1.0 / math.sqrt((math.sin(a) / (rx * sf)) ** 2 + (math.cos(a) / (ry * sf)) ** 2)
    ca = abs(((a + math.pi) % (2 * math.pi)) - math.pi)      # folded to 0..pi
    zc = .074
    r0 = 1.0 / math.sqrt((math.sin(ca) / rx) ** 2 + (math.cos(ca) / (ry * math.sqrt(max(1e-4, 1 - ((zc - cz) / rz) ** 2)))) ** 2)
    # hanging guide: gently waves out at cheek/jaw, draws in at the neck then kicks out at the tips
    fac = np.interp(z, [-.135, -.10, -.06, -.020, .020, .050, .074], [.965, .938, .968, 1.028, 1.018, 1.002, 1.0])
    return float(r0 * fac)

def _jen_lock(c, name, sg, a_deg, ztip, mat, width, thick, off, wamp, wfreq, phase, npts=8, sides=5):
    u = c.u; cy, cz = .030, .166
    a_t = sg * math.radians(a_deg)
    ar = math.radians(a_deg)
    if a_deg <= 90:
        yr = cy - .16 * math.cos(ar)
    else:
        yr = min(.105, cy + .105 * (-math.cos(ar)))
    xr = -.008 + sg * .0015
    zr = cz + .094 * math.sqrt(max(.02, 1 - (xr / .084) ** 2 - ((yr - cy) / .103) ** 2)) + .001
    ph0 = math.atan2(xr, -(yr - cy))
    if sg > 0 and (yr - cy) > 0: ph0 += 2 * math.pi
    if sg > 0 and ph0 > math.pi * 1.5: pass
    ts = np.linspace(0, 1, npts); C = []
    for t in ts:
        az = ph0 + (a_t - ph0) * float(ss(t, 0, .68))
        az += sg * .028 * math.sin(2 * math.pi * (t * 1.15) + phase * .7) * float(ss(t, .18, .55))
        z = zr + (ztip - zr) * (t ** 1.06)
        r = _jen_rbase(az, z) + off * (.42 + .58 * float(ss(t, 0, .16)))
        r += wamp * math.sin(2 * math.pi * wfreq * t + phase) * float(ss(t, .10, .34))
        C.append(vec(r * math.sin(az), cy - r * math.cos(az), z))
    C = np.array(C); ycw = c.at(0, cy, 0)[1]; zcw = c.chin + cz * u
    R = []
    for i in range(npts):
        t = ts[i]
        T = C[min(i + 1, npts - 1)] - C[max(i - 1, 0)]; T = unit(T)
        er = vec(math.sin(math.atan2(C[i][0], -(C[i][1] - cy))), -math.cos(math.atan2(C[i][0], -(C[i][1] - cy))), 0)
        et = np.cross(er, T); et = unit(et); en = unit(np.cross(T, et))
        w = width * (.50 + .50 * float(ss(t, 0, .15))) * (1 - .88 * float(ss(t, .66, 1.0)))
        th = thick * (.52 + .48 * float(ss(t, 0, .13))) * (1 - .74 * float(ss(t, .60, 1.0)))
        row = []
        for j in range(sides):
            ang = 2 * math.pi * j / sides
            q = C[i] + w * math.cos(ang) * et + th * math.sin(ang) * en
            row.append(c.at(q[0], q[1], q[2]))
        R.append(row)
    idx = len(c.parts)
    c.grid(name, np.array(R), mat, closed_u=False, closed_v=True, bone="head")
    _fix_outward(c, idx, lambda p: np.stack([p[:, 0], p[:, 1] - ycw, .10 * (p[:, 2] - zcw)], 1))

def hair_jennifer(c, tris=420):
    """Hand-laid clumped locks: dark honey under-layer, ash-blonde main layers and pale fine strands."""
    u = c.u; hn = c.b.get("hunch", 0.0) * -.03
    hn = c.b.get("hunch", 0.0) * -.03
    def inv(P):
        return np.stack([P[:, 0] / u, P[:, 1] / u - hn, (P[:, 2] - c.chin) / u], 1)
    E = kit.ell(vec(0, .033, .172), vec(.085, .099, .092))
    def f(P): return E(inv(P))
    lo = c.at(-.100, -.086, .068); hi = c.at(.100, .151, .276)
    c.sculpt("hair_cap", f, lo, hi, .0058 * u, tris, "HairLow", bone="head")
    A = [(74, -.074, .002), (92, -.096, .003), (114, -.112, .004), (138, -.120, .0035), (166, -.122, .003)]
    for sg in (1, -1):
        for i, (ang, zt, wm) in enumerate(A):
            _jen_lock(c, "hair_A%d_%02d" % (sg, i), sg, ang, zt, "HairLow", .0150, .0052, .0082, wm, 1.05, .6 * i + sg * .4, npts=7, sides=5)
    B = [(60, -.058), (72, -.080), (85, -.097), (99, -.106), (115, -.112), (136, -.117), (160, -.123)]
    for sg in (1, -1):
        for i, (ang, zt) in enumerate(B):
            _jen_lock(c, "hair_B%d_%02d" % (sg, i), sg, ang, zt, "Hair", .0142, .0048, .0142, .0032, 1.28, .55 * i + sg * .9, npts=7, sides=5)
    Cc = [(58, -.022, "HairLight"), (70, -.038, "Hair"), (86, -.055, "HairLight"), (104, -.072, "Hair")]
    for sg in (1, -1):
        for i, (ang, zt, mt) in enumerate(Cc):
            _jen_lock(c, "hair_C%d_%02d" % (sg, i), sg, ang, zt, mt, .0132, .0044, .0178, .0039, 1.36, .8 * i + sg * .3 + .4, npts=7, sides=5)
    for sg in (1, -1):
        for i, (ang, zt) in enumerate(((66, -.078), (93, -.110), (138, -.126))):
            _jen_lock(c, "hair_wisp%d_%02d" % (sg, i), sg, ang, zt, "HairLight", .00135, .00110, .0225, .0052, 1.62, .7 * i + sg * .9 + .2, npts=7, sides=3)
    print("  .. layered hair added", flush=True)


def open_hands_jennifer(c):
    """Relaxed open hands replacing the kit's closed fists: flattened palm, four jointed tapering fingers and an opposed thumb."""
    s, S = c.s, c.S; names = []
    for sd in ("L", "R"):
        sg = 1.0 if sd == "L" else -1.0
        wr = vec(S["wr" + sd]); ht = vec(S["ht" + sd]); a = unit(ht - wr)
        din = vec(-sg, 0, 0); n = unit(din - a * float(a @ din))
        e = unit(np.cross(a, n))
        if e[1] > 0: e = -e          # e points anteriorly = thumb side
        bone = "hand" + sd
        ds = [-.016, -.002, .014, .030, .046, .060, .073, .084, .091]
        hw = [.017, .021, .026, .031, .035, .038, .037, .033, .021]
        ht_ = [.016, .014, .012, .011, .0095, .0085, .0072, .0060, .0034]
        sides = 8; R = []
        for d, w, th in zip(ds, hw, ht_):
            row = []
            for j in range(sides):
                ang = 2 * math.pi * j / sides
                row.append(wr + a * (d * s) + e * (math.cos(ang) * w * s) + n * (math.sin(ang) * th * s - .0012 * s * (d / .08) ** 2))
            R.append(row)
        R = np.array(R); nm = "hand%s_palm" % sd; idx = len(c.parts)
        c.grid(nm, R, "Skin", closed_u=False, closed_v=True, bone=lambda P, sd=sd: c.weights(P, "arm" + sd))
        _fix_outward(c, idx, lambda p, wr=wr, a=a: p - (wr + np.outer((p - wr) @ a, a)))
        names.append(nm)
        # fingers: progressively curled relaxed cascade, index -> little
        fnames = ("index", "middle", "ring", "little")
        e0 = [.0280, .0092, -.0092, -.0262]; fl = [.064, .072, .066, .053]; fmax = [30, 35, 41, 47]; fb = [.0084, .0090, .0083, .0069]
        for k in range(4):
            npt = 7; L = fl[k] * s; phi0 = math.radians(5.0 + 1.2 * k); phim = math.radians(fmax[k]); pts = []
            spread = (1.5 - k) * .0016 * s
            p = wr + a * (.071 * s) + e * (e0[k] * s + spread) + n * (.0008 * s)
            pts.append(p)
            for i in range(1, npt):
                t = i / (npt - 1); tt = t - .5 / (npt - 1); ph = phi0 + (phim - phi0) * (tt ** 1.25)
                tang = math.cos(ph) * a + math.sin(ph) * n
                p = p + tang * (L / (npt - 1)) + e * (spread * .10)
                pts.append(p)
            prof = np.array([1.0, .99, .95, .89, .80, .66, .30])
            radii = fb[k] * s * prof
            nm = "hand%s_%s" % (sd, fnames[k]); c.tube(nm, pts, radii, "Skin", bone, sides=5); names.append(nm)
        # opposed thumb: forward, down and slightly palmar, gently curved
        tb = wr + a * (.026 * s) + e * (.022 * s) + n * (.0015 * s)
        dirs = (unit(e * .78 + a * .48 + n * .28), unit(e * .72 + a * .62 + n * .27), unit(e * .58 + a * .79 + n * .20), unit(e * .44 + a * .89 + n * .12))
        lens = (.018, .017, .014, .010)
        pts = [tb]
        for dv, dl in zip(dirs, lens): pts.append(pts[-1] + dv * (dl * s))
        radii = np.array([.0128, .0118, .0104, .0084, .0026]) * s
        nm = "hand%s_thumb" % sd; c.tube(nm, pts, radii, "Skin", bone, sides=6); names.append(nm)
    paint_box_seamless(c, names, period=M_TILE)
    print("  .. open hands added", len(names), "parts", flush=True)

CFG = {
    "ancilla_alba": dict(
        label="Ancilla Alba · Alabaster Handmaid", name="Ancilla Alba", age=27, tone="alabaster", H=1.60, hu=7.55, sh=.345, hip=.330, leg=.51, bbox=1.616,
        arms=dict(L=(6, 17, 20, -12), R=(5, 18, 24, 10)),
        body=dict(muscle=.82, belly=.10, bust=.98, limb=.92, depth=.94, neck=1.02, stance=.088),
        tear=(.012, .016, 1.16),
        face=dict(w=.94, jaw=.92, chin=.92, brow=.95, nose=.94, nose_w=.90, bend=0., cheek=.96, hollow=.10, lips=1.02, eye=1.02, ears=.96, crease=.15),
        hair="updo", hair_tris=1050, vulva=dict(wf=.92, pf=.92, lf=.96), areola=(.0235, 1.0), mats=mats_alba,
        tris=dict(body=3000, head=1900, hand=340, foot=320), reach=.070, hand_r=.012,
        silhouette="Slender alabaster handmaid: cool ivory skin, honey-ash blonde braided low updo, fine gold neck-collar with teal cabochon and pearl drops, gold wrist cuffs, a single thin undyed linen string loincloth.",
        parts=["gold neck-collar with filigree rims", "teal cabochon pendant and pearl drops", "pair of gold wrist cuffs", "thin linen string loincloth with pearl weights"]),
    "ancilla_oliva": dict(
        label="Ancilla Oliva · Olive Courtesan", name="Ancilla Oliva", age=25, tone="olive", H=1.66, hu=7.40, sh=.365, hip=.380, leg=.495, bbox=1.671,
        arms=dict(L=(8, 20, 30, -16), R=(7, 21, 34, 12)),
        body=dict(muscle=.80, belly=.55, bust=1.22, limb=1.12, depth=1.08, neck=1.02, stance=.098),
        tear=(.011, .015, 1.13),
        face=dict(w=1.03, jaw=1.04, chin=1.0, brow=1.0, nose=1.02, nose_w=1.08, bend=.001, cheek=1.08, hollow=0., lips=1.12, eye=1.03, ears=1., crease=0.),
        hair="waves_olive", hair_tris=1150, vulva=dict(wf=1.08, pf=1.06, lf=1.04), areola=(.0255, 1.05), mats=mats_oliva,
        tris=dict(body=2600, head=1800, hand=340, foot=320), reach=.070, hand_r=.012,
        silhouette="Soft fuller Mediterranean olive beauty: warm olive skin with a gentle belly, dark espresso waves gathered in a low curl cluster, a harness of interlocking cast-bronze chains joining neck ring, shoulder straps and under-bust band, and an amber, turquoise and garnet bead loincloth on waxed cord.",
        parts=["bronze chain neck ring", "bronze shoulder chain straps", "bronze under-bust chain band with clasp", "bead loincloth: amber, turquoise, garnet and blackened bronze beads on cord", "amber pendant drop"]),
    "ancilla_umbra": dict(
        label="Ancilla Umbra · Umber Runner", name="Ancilla Umbra", age=24, tone="umber", H=1.70, hu=7.55, sh=.405, hip=.345, leg=.515, bbox=1.720,
        arms=dict(L=(5, 18, 16, -10), R=(4, 19, 20, 8)),
        body=dict(muscle=1.10, belly=.10, bust=.94, limb=1.04, depth=.97, neck=1.08, stance=.112),
        tear=(.010, .014, 1.14),
        face=dict(w=.99, jaw=1.02, chin=1.02, brow=1.06, nose=1.04, nose_w=.98, bend=.001, cheek=1.02, hollow=.18, lips=1.06, eye=1.03, ears=1., crease=.25),
        hair="coils_umbra", hair_tris=1050, vulva=dict(wf=.96, pf=.98, lf=1.02), areola=(.024, .98), mats=mats_umbra,
        tris=dict(body=3000, head=1900, hand=340, foot=320), reach=.071, hand_r=.012,
        silhouette="Athletic deep-umber runner: long-limbed and firm, close-cropped natural coils, a studded dark leather under-bust strap with brass buckle and rivets, brass armlet, and a hand-woven ochre wool wrap tied short over the hips with ivory toggles and red beads.",
        parts=["studded leather under-bust strap", "brass buckle, rivets and armlet", "short ochre wool hip wrap with high-low hem", "ivory toggles and red beads on wrap ties"]),
    "ancilla_bronze": dict(
        label="Ancilla Bronze · Bronze Venus", name="Ancilla Bronze", age=29, tone="bronze", H=1.73, hu=7.50, sh=.385, hip=.390, leg=.505, bbox=1.754,
        arms=dict(L=(8, 19, 26, -15), R=(6, 20, 30, 12)),
        body=dict(muscle=.92, belly=.28, bust=1.30, limb=1.12, depth=1.08, neck=1.03, stance=.100),
        tear=(.014, .017, 1.17),
        face=dict(w=1.04, jaw=1.02, chin=1.02, brow=1.0, nose=1.04, nose_w=1.06, bend=.0005, cheek=1.10, hollow=.02, lips=1.18, eye=1.05, ears=1., crease=.05),
        hair="chignon_long", hair_tris=1350, vulva=dict(wf=1.10, pf=1.08, lf=1.06), areola=(.027, 1.08), mats=mats_bronze,
        tris=dict(body=3000, head=1900, hand=340, foot=320), reach=.071, hand_r=.012,
        silhouette="Tall sun-warmed bronze voluptuary: full bust and curving hips, dark auburn-black hair in a high chignon with a long wavy tail, a red-coral necklace with pale branch pendant, gilded embossed waist belt with medallion and pearl drops, and a sheer teal silk gauze hip cloth with gold-woven hem.",
        parts=["red coral necklace with pale coral pendant", "gilded waist belt with embossed rim", "round belt medallion with teal cabochon and pearl drops", "gold hoop earrings", "sheer teal silk gauze hip cloth with gold-woven hem"]),
    "guenevera": dict(
        label="Guenevera · Sunlit Favorite", name="Guenevera", age=30, tone="bronze", H=1.66, hu=7.55, sh=.350, hip=.380, leg=.505, bbox=1.688,
        arms=dict(L=(8, 19, 23, 3), R=(7, 20, 26, -3)),
        body=dict(muscle=.96, belly=.10, bust=1.08, limb=.96, depth=1.0, neck=1.04, stance=.098),
        tear=(.007, .009, 1.04),
        face=dict(w=1.0, jaw=.99, chin=.98, brow=1.0, nose=1.0, nose_w=.90, bend=0.0, cheek=.98, hollow=.06, lips=1.05, eye=1.02, ears=.95, crease=.06),
        hair="jennifer_layers", hair_tris=420, vulva=dict(wf=.97, pf=.98, lf=1.0, nx=31, nz=37), areola=(.023, 1.0), mats=mats_jennifer,
        tris=dict(body=3100, head=2500, hand=0, foot=260), reach=.071, hand_r=.012,
        silhouette="Sunlit warm-tan adult favourite (30): 1.66 m slender-athletic hourglass with softly defined oval face, straight narrow nose, full lips, blue-grey eyes and ash-blonde layered shoulder-length hair built from individually laid clumped locks with honey-dark underlayers and pale sun-lit strands. Modestly dressed in opaque, weathered hand-made rags: a coarse bone-beige linen bust wrap with irregular torn edges and compression ridges covers both breasts, crossed diagonally by a dark grey-brown burlap binding strip; a separate solid burlap hip skirt falls in hanging pleats to a ragged torn mid-thigh hem, darning-patched at the front hip and back, with crossed hand stitches and loose frayed flax yarn at the hem. Relaxed open hands; neck, shoulders, arms, midriff and legs remain bare skin. Retains her slim pale-gold slave collar with burnished rim and clasp stud and matching slender wrist cuffs. Face/hair follow the user's primary three-view reference (ash-blonde, blue-grey). No explicit anatomy patches are present; the opaque cloth covers the bust and pelvic region in every preview and pose.",
        parts=["opaque bone-beige coarse linen bust wrap with torn edges and compression ridges", "opaque dark grey-brown burlap diagonal binding strip across the bust", "opaque tattered burlap hip skirt with asymmetric ragged hem and hanging pleats", "raw ecru darning patch hand-stitched on the front-left hip", "dark umber repair patch hand-stitched on the back-right hip", "loose frayed flax yarn along the torn hem", "slim pale-gold slave collar with burnished rim and clasp stud", "slim pale-gold wrist cuffs"]),
    "guenevera_bare": dict(
        label="Guenevera · Bare Form (full anatomical sculpt)", name="Guenevera", age=30, tone="bronze", H=1.66, hu=7.55, sh=.350, hip=.380, leg=.505, bbox=1.688,
        arms=dict(L=(8, 19, 23, 3), R=(7, 20, 26, -3)),
        body=dict(muscle=.96, belly=.10, bust=1.08, limb=.96, depth=1.0, neck=1.04, stance=.098),
        tear=(.007, .009, 1.04),
        face=dict(w=1.0, jaw=.99, chin=.98, brow=1.0, nose=1.0, nose_w=.90, bend=0.0, cheek=.98, hollow=.06, lips=1.05, eye=1.02, ears=.95, crease=.06),
        hair="jennifer_layers", hair_tris=420, vulva=dict(wf=.97, pf=.98, lf=1.0, nx=31, nz=37), areola=(.023, 1.0), mats=mats_guenevera_bare,
        tris=dict(body=3100, head=2500, hand=0, foot=260), reach=.071, hand_r=.012,
        silhouette="Bare state of Guenevera (same adult woman, 30, 1.66 m): stripped of the rag garments so the full classical anatomical sculpt is visible. Sun-warmed golden-tan PBR skin from the shared slave atlas maps; individually modelled areolae with pigmented areola texture zones and projecting papillae, a sculpted navel, and the complete vulva relief (labia majora, labia minora, clitoral hood and glans) fused into the pelvis; neck, clavicles, shoulders, ribcage, waist, hips, buttocks, thighs and perineum blend as one continuous skin surface. Relaxed open hands, layered ash-blonde and honey-brown hair, blue-grey eyes. Retains only the slim pale-gold slave collar with burnished rim and clasp stud and matching slender wrist cuffs as the slave markers; no cloth covers the body in this state.",
        parts=["full anatomical skin sculpt with pigmented modelled areolae/nipples, sculpted navel and explicit vulva relief (labia majora, labia minora, clitoral hood)", "relaxed open hands with individually modelled fingers and nails", "ash-blonde layered hair with honey-dark underlayers and pale sun-lit strands", "slim pale-gold slave collar with burnished rim and clasp stud", "slim pale-gold wrist cuffs"]),
}


# t39: *_bare = the same woman after the arena rags have been torn away: full detailed nude anatomy, jewellery only.
_BARE_CFG = {
    "ancilla_alba": dict(
        label="Ancilla Alba · Bare Form (after the rags are torn away)", mats=mats_alba_bare,
        silhouette="Bare after-rip state of Ancilla Alba (same adult alabaster handmaid, 27, 1.60 m, slender build): full classical anatomical sculpt with alabaster PBR skin, individually modelled areolae with pigmented areola_nipple texture zones and projecting papillae, sculpted navel, and complete vulva relief (labia majora, labia minora, clitoral hood and glans, fourchette) blended into the perineum; collarbones, shoulders, ribs, waist, hips, buttocks and thighs are bare skin. The thin linen loincloth is gone; only the hammered gold neck-collar with teal cabochon and pearl drops, gold wrist cuffs and gold ear studs remain. Honey-ash blonde braided low updo, sculpted face, pigmented lips. No cloth covers the bust or pelvis in this state.",
        parts=["full anatomical skin sculpt: pigmented modelled areolae/nipples, sculpted navel, explicit vulva relief", "hammered gold neck-collar with teal cabochon and pearl drops", "pair of gold wrist cuffs", "gold ear studs", "no cloth garments in this state"]),
    "ancilla_oliva": dict(
        label="Ancilla Oliva · Bare Form (after the rags are torn away)", mats=mats_oliva_bare,
        silhouette="Bare after-rip state of Ancilla Oliva (same adult olive courtesan, 25, 1.66 m, soft fuller build): full classical anatomical sculpt with warm olive PBR skin, individually modelled areolae with pigmented areola_nipple texture zones and projecting papillae, sculpted navel, and complete vulva relief (labia majora, labia minora, clitoral hood and glans, fourchette) blended into the perineum; soft abdomen, full bust, curving hips, buttocks and thighs are bare skin. The rag garments, chain harness and bead loincloth are gone; only the cast-bronze neck ring and the amber, turquoise and garnet bead belt at the waist remain as jewellery. Dark espresso waves in a low curl cluster, sculpted face, pigmented lips. No cloth covers the bust or pelvis in this state.",
        parts=["full anatomical skin sculpt: pigmented modelled areolae/nipples, sculpted navel, explicit vulva relief", "cast-bronze chain neck ring", "amber, turquoise, garnet and blackened-bronze bead belt on waxed cord", "no cloth garments or covering harness in this state"]),
    "ancilla_umbra": dict(
        label="Ancilla Umbra · Bare Form (after the rags are torn away)", mats=mats_umbra_bare,
        silhouette="Bare after-rip state of Ancilla Umbra (same adult deep-umber runner, 24, 1.70 m, athletic firm build): full classical anatomical sculpt with deep umber PBR skin, individually modelled areolae with pigmented areola_nipple texture zones and projecting papillae, sculpted navel, and complete vulva relief (labia majora, labia minora, clitoral hood and glans, fourchette) blended into the perineum; defined collarbones and shoulders, ribcage, waist, hips, buttocks and long thighs are bare skin. The ochre wool hip wrap is gone; only the studded dark leather under-bust strap with brass buckle and rivets, the brass armlet and small red-glass drop earrings remain. Close-cropped natural coils, sculpted face, pigmented lips. No cloth covers the bust or pelvis in this state.",
        parts=["full anatomical skin sculpt: pigmented modelled areolae/nipples, sculpted navel, explicit vulva relief", "studded leather under-bust strap with brass buckle and rivets", "brass armlet", "red-glass drop earrings on brass wires", "no cloth garments in this state"]),
    "ancilla_bronze": dict(
        label="Ancilla Bronze · Bare Form (after the rags are torn away)", mats=mats_bronze_bare,
        silhouette="Bare after-rip state of Ancilla Bronze (same adult bronze voluptuary, 29, 1.73 m, tall full figure): full classical anatomical sculpt with sun-warmed bronze PBR skin, individually modelled areolae with pigmented areola_nipple texture zones and projecting papillae, sculpted navel, and complete vulva relief (labia majora, labia minora, clitoral hood and glans, fourchette) blended into the perineum; full bust, soft waist, curving hips, buttocks and thighs are bare skin. The sheer teal silk hip cloth is gone; only the red-coral necklace with pale branch pendant, gilded embossed waist belt with teal medallion and pearl drops, and gold hoop earrings remain. Dark auburn-black high chignon with long wavy tail, sculpted face, pigmented lips. No cloth covers the bust or pelvis in this state.",
        parts=["full anatomical skin sculpt: pigmented modelled areolae/nipples, sculpted navel, explicit vulva relief", "red coral necklace with pale coral branch pendant", "gilded embossed waist belt with medallion, teal cabochon and pearl drops", "gold hoop earrings", "no cloth garments in this state"]),
}
for _base, _ov in _BARE_CFG.items():
    _e = dict(CFG[_base]); _e["mats"] = _ov["mats"]; _e.update(label=_ov["label"], silhouette=_ov["silhouette"], parts=_ov["parts"])
    CFG[_base + "_bare"] = _e
# t39: the after-rip bare states must share the dressed (t38 rag rebuild) skeleton rest
# pose and figure envelope, so the runtime can swap them on one animated rig.
# The t38 clothed ancilla were rebuilt with these arm/body parameters; the t25
# nude configurations above had a more open arm pose.  Re-use the dressed ones.
_DRESSED_POSE = {
    "ancilla_alba": dict(arms=dict(L=(11, 19, 30, -12), R=(9, 19, 33, 10)),
                         body=dict(muscle=.86, bust=.86, belly=.12, limb=.93, depth=.95, neck=1.02, hunch=.0, stance=.088)),
    "ancilla_oliva": dict(arms=dict(L=(10, 24, 33, -12), R=(8, 24, 35, 10)),
                          body=dict(muscle=.83, bust=.85, belly=.13, limb=.94, depth=.96, neck=1.02, hunch=.0, stance=.096)),
    "ancilla_umbra": dict(arms=dict(L=(10, 21, 32, -12), R=(8, 21, 36, 10)),
                          body=dict(muscle=1.06, bust=.82, belly=.08, limb=1.05, depth=.96, neck=1.07, hunch=.0, stance=.108)),
    "ancilla_bronze": dict(arms=dict(L=(10, 24, 34, -12), R=(8, 24, 36, 10)),
                           body=dict(muscle=.95, bust=.88, belly=.11, limb=.96, depth=.97, neck=1.04, hunch=.0, stance=.10)),
}
for _base, _pose in _DRESSED_POSE.items():
    CFG[_base + "_bare"]["arms"] = dict(_pose["arms"])
    CFG[_base + "_bare"]["body"] = dict(_pose["body"])



def build_brief(core_only=False):
    chars = []
    for cid, cfg in CFG.items():
        mats = cfg["mats"]()
        if core_only:
            mats = [m for m in mats if m["slot"].split("-")[-1] in ("Skin", "Areola", "Vulva", "Lips", "InkRecess", "EyeWhite", "Hair")]
        chars.append(dict(id=cid, label=cfg["label"], gender="female", age="adult (%d)" % cfg["age"], builder="scripts/blender/immersive_cast_slave.py::" + cid,
                          figure_height_m=cfg["H"], bbox_height_m=cfg["bbox"],
                          proportions=dict(head_units=cfg["hu"], shoulder_width_m=cfg["sh"], hip_width_m=cfg["hip"], leg_length_ratio=cfg["leg"]),
                          silhouette=cfg["silhouette"], costume_parts=cfg["parts"], materials=mats,
                          outputs=dict(unrigged="public/models/%s.glb" % cid, rigged="public/models/rigged/%s_rigged.glb" % cid,
                                       preview="docs/visuals/character_%s_preview.png" % cid)))
    out = dict(schema="lex-atlantis.immersive-cast.slave-brief/1", status="derived for the t25 slave ensemble",
               owner="team immersive-cast", texture_library=[], characters=chars)
    with open(BRIEF_OUT, "w") as fh: json.dump(out, fh, indent=1)
    return out


# ------------------------------------------------------------------ build core
HEAD_SLOTS = ("Skin", "Areola", "Vulva", "Lips", "InkRecess", "EyeWhite", "Hair")


def build_core(cid, core_only=False):
    cfg = CFG[cid]
    c = Cast(cid, arms=cfg["arms"], body=cfg["body"])
    if cfg.get("tear"):
        _tf, _td, _tk = cfg["tear"]; _base = c.f_body; _cs, _S = c.s, c.S; _dep = cfg["body"].get("depth", 1.0)
        _zt = _S["hips"] + .68 * (_S["neck"] - _S["hips"])
        def _aug(p, _base=_base, _tf=_tf, _td=_td, _tk=_tk, _cs=_cs, _dep=_dep, _zt=_zt):
            q = _base(p)
            for sg in (-1.0, 1.0):
                C = vec(sg * c.W * .285 * .47, (-.088 * _dep + .012) * _cs - _tf * _cs, _zt - _td * _cs)
                Rr = vec(.060 * _cs, .060 * _cs * cfg["body"].get("bust", 1.0) * _tk, .064 * _cs)
                q = kit.smin(q, ell(C, Rr)(p), .016 * _cs)
            return q
        c.f_body = _aug
    c.tiles[ATLAS_KEY % cfg["tone"]] = 1.0
    for _d in cfg["mats"]():
        if _d.get("base_color_texture"):
            c.tiles[_d["base_color_texture"]] = 1.0   # atlas UVs (region_uv) are already in final 0..1 atlas space
    for _t in ("__face_skin_donor__", "__face_lips_donor__", "__face_iris_donor__"): c.tiles[_t] = 1.0   # t50 donor cards: UVs already final 0..1
    _bare_base = cid[:-5] if cid.endswith("_bare") else ""
    _full_face = _bare_base in _BARE_IRIS   # t63: bare twins use the dressed ancilla full face v2 path
    bpar = c.parts
    _t = [time.time()]
    def _tick(msg):
        now = time.time(); print("  .. %-8s %.1fs" % (msg, now - _t[0]), flush=True); _t[0] = now
    c.body(tris=cfg["tris"]["body"], mat="Skin"); _tick("body")
    if not _full_face: paint_body(c)
    for sd in ("L", "R"):
        c.foot(sd, tris=cfg["tris"]["foot"], bare=True)
    if not _full_face: paint_box(c, ["footL", "footR"])
    _tick("feet")
    for sd in ("L", "R"):
        axis = unit(c.S["ht" + sd] - c.S["wr" + sd])
        c.hand(sd, axis, r=cfg["hand_r"], tris=cfg["tris"]["hand"], mat="Skin", reach=cfg["reach"])
    if not _full_face: paint_box(c, ["handL", "handR"])
    _tick("hands")
    if _full_face:
        # Same donor-backed palette (already upgraded in mats_*_bare), modelled eyes/lids/lashes/brows
        # and separate lips as the dressed ancilla; no old painted inlays or mouthline.
        c.head(tris=cfg["tris"]["head"], hair="Hair", white="EyeWhite", p=cfg["face"], features=False); _tick("head")
        c.face_detail(iris=_BARE_IRIS[_bare_base], fullness=float(cfg["face"].get("lips", 1.0)), width=.98); _tick("eyes+lips")
    else:
        c.head(tris=cfg["tris"]["head"], hair="Hair", white="EyeWhite", p=cfg["face"]); _tick("head")
        paint_head(c)
        lips(c); _tick("lips")
    navel(c); _tick("navel")
    # Bronze bare gains the dressed twin's full eye detail; trim only her nipple ring tessellation 24->20 to stay <=18000 tris.
    _an = 20 if cid == "ancilla_bronze_bare" else 24
    areola(c, "L", cfg["tone"], R=cfg["areola"][0], pf=cfg["areola"][1], nseg=_an)
    areola(c, "R", cfg["tone"], R=cfg["areola"][0], pf=cfg["areola"][1], nseg=_an); _tick("areola")
    vulva(c, cfg["vulva"]); _tick("vulva")
    hair_mass(c, cfg["hair"], tris=cfg["hair_tris"]); _tick("hair")
    for p in c.parts: p["soft"] = True      # organic forms: no 46-degree normal splits, compact smooth-shaded export
    return c


def build_jennifer(cid, core_only=False):
    """t29 bespoke build: bronze atlas PBR skin, open hands, sculpt-only head + custom eyes, layered hair."""
    cfg = CFG[cid]
    c = Cast(cid, arms=cfg["arms"], body=cfg["body"])
    if cfg.get("tear"):
        _tf, _td, _tk = cfg["tear"]; _base = c.f_body; _cs, _S = c.s, c.S; _dep = cfg["body"].get("depth", 1.0)
        _zt = _S["hips"] + .68 * (_S["neck"] - _S["hips"])
        def _aug(p, _base=_base, _tf=_tf, _td=_td, _tk=_tk, _cs=_cs, _dep=_dep, _zt=_zt):
            q = _base(p)
            for sg in (-1.0, 1.0):
                C = vec(sg * c.W * .285 * .47, (-.088 * _dep + .012) * _cs - _tf * _cs, _zt - _td * _cs)
                Rr = vec(.060 * _cs, .060 * _cs * cfg["body"].get("bust", 1.0) * _tk, .064 * _cs)
                q = kit.smin(q, ell(C, Rr)(p), .016 * _cs)
            return q
        c.f_body = _aug
        c._jen_torso_aug = lambda p, _a=_aug, _ft=c.f_torso: _a(p, _base=_ft)
    c.tiles[ATLAS_KEY % cfg["tone"]] = 1.0
    for _d in cfg["mats"]():
        if _d.get("base_color_texture"):
            c.tiles[_d["base_color_texture"]] = 1.0
    for _t in ("__face_skin_donor__", "__face_lips_donor__", "__face_iris_donor__"): c.tiles[_t] = 1.0   # t50 donor cards: UVs already final 0..1
    _t = [time.time()]
    def _tick(msg):
        now = time.time(); print("  .. %-8s %.1fs" % (msg, now - _t[0]), flush=True); _t[0] = now
    c.body(tris=cfg["tris"]["body"], mat="Skin"); _tick("body")
    paint_body_seamless(c)
    for sd in ("L", "R"):
        c.foot(sd, tris=cfg["tris"]["foot"], bare=True)
    paint_box_seamless(c, ["footL", "footR"]); _tick("feet")
    open_hands_jennifer(c); _tick("hands")
    c.head(tris=cfg["tris"]["head"], hair=None, white=None, p=cfg["face"], features=False); _tick("head")
    paint_head_seamless(c)
    eyes_jennifer(c); _tick("eyes")
    lips(c, fullness=1.10, width=.97); _tick("lips")
    if cid.endswith("_bare"):
        # t29 bare state: full anatomical detail on the skin, no cloth garments (the *_bare states stay nude per the user's direction)
        navel(c); _tick("navel")
        for sd in ("L", "R"):
            areola(c, sd, cfg["tone"], R=cfg["areola"][0], pf=cfg["areola"][1], nseg=18)
        _tick("areola")
        vulva(c, cfg["vulva"]); _tick("vulva")
    # clothed default: opaque hand-sewn rag garments built in acc_guenevera (no exposed anatomy patches in that state)
    hair_jennifer(c, tris=cfg["hair_tris"]); _tick("hair")
    for p in c.parts: p["soft"] = True
    return c


BUILDERS = {}



# ------------------------------------------------------------------ jewellery / cloth helpers
def torus(c, name, center, normal, R, r, mat, seg=14, sides=5, bone="auto", ref=None):
    n = unit(normal)
    e1 = unit(np.cross(n, vec(0, 0, 1) if abs(n[2]) < .9 else vec(1, 0, 0)))
    e2 = np.cross(n, e1)
    pts = [vec(center) + R * (math.cos(2 * math.pi * i / seg) * e1 + math.sin(2 * math.pi * i / seg) * e2) for i in range(seg)]
    c.tube(name, pts, r, mat, bone, sides=sides, closed=True, ref=n)


def ring_rows(c, name, o, axis, count, width, thick, mat, rows=3, off=.002, bulge=0., ref=(0, -1, 0), bone="auto", weight=None, rim_mat=None, rim_r=None, field="body", rim_sides=4):
    """Belt / collar / cuff fitted to the body field: closed slab of rows around a plane."""
    wk = weight if weight is not None else bone
    lo, hi = [], []
    for t in np.linspace(-1, 1, rows):
        P, D = c.surface_ring(field, o, axis, count, ref=ref, off=off, shift=t * width / 2)
        lo.append(P - D * .0018)
        hi.append(P + D * (thick + bulge * (1 - t * t)))
    Q = np.stack(lo + hi[::-1], 1)
    c.grid(name, Q, mat, closed_u=True, closed_v=True, bone=wk)
    if rim_mat:
        rr = rim_r or .0015
        for k, t in enumerate((-.93, .93)):
            P, D = c.surface_ring(field, o, axis, count, ref=ref, off=off, shift=t * width / 2)
            c.tube(name + "_rim%d" % k, P + D * (thick + rr * .35), rr, rim_mat, wk, sides=rim_sides, closed=True)


def resample(pts, spacing, closed=False):
    P = np.asarray(pts, float)
    P2 = np.vstack([P, P[0]]) if closed else P
    seg = np.linalg.norm(np.diff(P2, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)])
    n = max(3, int(round(cum[-1] / spacing)))
    targets = np.linspace(0, cum[-1], n, endpoint=not closed)
    return np.stack([np.interp(targets, cum, P2[:, k]) for k in range(3)], 1)


def chain(c, name, pts, la, wb, wire, mat, closed=False, sides=3, seg=6, axis_xy=None, bone="auto", rad=None):
    """Interlocking oval chain links along a polyline, alternating in-plane / out-of-plane."""
    P = resample(pts, la * .72 if not closed else la * .72, closed)
    n = len(P)
    T = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0)
    T = T / np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)
    for i in range(n):
        cen = P[i]; t = T[i]
        if axis_xy is None: ax = np.array([P[:, 0].mean(), P[:, 1].mean()])
        else: ax = np.array(axis_xy)
        e_r = vec(cen[0] - ax[0], cen[1] - ax[1], 0.0)
        if np.linalg.norm(e_r) < 1e-5: e_r = vec(0, -1, 0)
        e_r = unit(e_r); e_b = unit(np.cross(t, e_r))
        if i % 2 == 0: across = e_b
        else: across = e_r
        pl = []
        for j in range(seg):
            ph = 2 * math.pi * j / seg
            pl.append(cen + t * (math.cos(ph) * la * .5) + across * (math.sin(ph) * wb * .5))
        c.tube("%s_l%02d" % (name, i), pl, wire, mat, bone, sides=sides, closed=True, ref=np.cross(t, across))


def bead(c, name, ctr, r, mat, bone="auto", seg=6, rings=4):
    c.ball(name, vec(ctr), r, mat, bone, seg, rings)


# ------------------------------------------------------------------ ancilla_alba accessories
def acc_alba(c, bare=False):
    s, S = c.s, c.S
    Wt = lambda P: c.weights(P, "torso")
    # gold neck-collar
    zc = S["neck"] + .012 * s
    ring_rows(c, "collar", vec(0, .012 * s, zc), Z, 44, .026 * s, .0040 * s, "Gold", rows=3, off=.0012 * s, bulge=.0016 * s,
              weight=Wt, rim_mat="GoldBright", rim_r=.0017 * s)
    # embossed beading row on the collar centre
    P, D = c.surface_ring("body", vec(0, .012 * s, zc), Z, 44, ref=(0, -1, 0), off=.0012 * s)
    c.tube("collar_bead", P + D * (.0056 * s), .0015 * s, "GoldBright", Wt, sides=4, closed=True)
    # pendant: bail, bezel, teal cabochon
    zp = zc - .016 * s
    pf = c.ray("body", vec(0, .012 * s, zp), vec(0, -1, 0))
    gm = pf + vec(0, -.0045 * s, -.004 * s)
    torus(c, "pendant_bezel", gm, (0, -1, 0), .0082 * s, .0017 * s, "GoldBright", seg=12, sides=4, bone=Wt, ref=None)
    c.ball("pendant_gem", gm, vec(.0060 * s, .0040 * s, .0080 * s), "GemTeal", Wt, 9, 5)
    c.ball("pendant_bail", pf + vec(0, -.002 * s, .003 * s), vec(.0028 * s, .0022 * s, .0032 * s), "Gold", Wt, 6, 4)
    for k, xo in enumerate((-.019, -.0105, .0105, .019)):
        pk = c.ray("body", vec(xo * s, .012 * s, zp + .003 * s), vec(0, -1, 0))
        c.ball("collar_pearl%d" % k, pk + vec(0, -.0022 * s, -.004 * s), .0033 * s, "Pearl", Wt, 7, 4)
    # wrist cuffs
    for sd in ("L", "R"):
        wr, el = S["wr" + sd], S["el" + sd]
        f = unit(wr - el); O = wr - f * .046 * s
        ring_rows(c, "cuff" + sd, O, f, 24, .024 * s, .0026 * s, "Gold", rows=3, off=.0020 * s, bulge=.0011 * s,
                  ref=(0, -1, 0), weight=None, bone="foreArm" + sd, rim_mat="GoldBright", rim_r=.0013 * s)
        P, D = c.surface_ring("body", O, f, 24, ref=(0, -1, 0), off=.0020 * s)
        c.ball("cuff_gem" + sd, P[0] + D[0] * (.0042 * s + .0016 * s), vec(.0030 * s, .0024 * s, .0034 * s), "GemTeal", "foreArm" + sd, 7, 4)
    if not bare:
        # linen string loincloth: waist cord, front and back strips, pearls
        zb = S["waist"] - .085 * s
        P, D = c.surface_ring("body", vec(0, .010 * s, zb), Z, 52, ref=(0, -1, 0), off=.0018 * s)
        c.tube("loin_string", P + D * .0022 * s, .0022 * s, "Linen", Wt, sides=5, closed=True)
        c.ball("loin_knot", P[13] + D[13] * .004 * s, vec(.0055 * s, .0045 * s, .0050 * s), "Linen", Wt, 7, 4)
        zc2 = S["hips"] - .030 * s
        ze = zc2 + .040 * s * .96 + .010 * s
        def strip(nm, front):
            nu, nv = 5, 9
            ti = np.linspace(0, 1, nu)[None, :]; tj = np.linspace(0, 1, nv)[:, None]
            T_, I_ = np.meshgrid(np.linspace(0, 1, nv), np.linspace(0, 1, nu), indexing="ij")   # shape (nv, nu)
            z = zb + (ze - zb) * T_
            w = (.0118 - .0034 * T_) * s
            xo = .0035 * s * np.sin(np.pi * T_)
            xx = (-1 + 2 * I_) * w + xo
            O = np.stack([xx.reshape(-1), np.full(xx.size, .02 * s if front else -.02 * s), z.reshape(-1)], -1)
            Dv = vec(0, -1, 0) if front else vec(0, 1, 0)
            Ps = _vray(c.f["body"], O, Dv, .5 * s)
            gap = .0022 * s + (.0065 if front else .0085) * s * T_.reshape(-1) ** (1.6 if front else 1.5) + .0013 * s * np.sin((7.0 if front else 6.0) * T_.reshape(-1) + I_.reshape(-1) * .8) * T_.reshape(-1)
            yy = Ps[:, 1] + (-gap if front else gap)
            Pg = np.stack([xx.reshape(-1), yy, z.reshape(-1)], -1).reshape(nv, nu, 3).transpose(1, 0, 2)   # (nu, nv, 3)
            c.plate(nm, Pg, .0020 * s, "Linen", normal=(0, -1, 0) if front else (0, 1, 0), bone=Wt)
            return Pg
        Pf = strip("loin_front", True); Pb = strip("loin_back", False)
        for k, i in enumerate((0, 2, 4)):
            bead(c, "loin_pearl_f%d" % k, Pf[i, -1] + vec(0, -.0016 * s, -.0036 * s), .0031 * s, "Pearl", Wt, 7, 4)
        for k, i in enumerate((0, 4)):
            bead(c, "loin_pearl_b%d" % k, Pb[i, -1] + vec(0, .0019 * s, -.0032 * s), .0029 * s, "Pearl", Wt, 7, 4)
    # small gold ear studs
    for x in (1, -1):
        pe = c.at(x * .0835 * c.b.get("ears", 1.0), .017, .099)
        c.ball("ear_stud%d" % x, pe, vec(.0026 * s, .0022 * s, .0028 * s), "GoldBright", "head", 6, 4)
# ==== ACC END ====

# ------------------------------------------------------------------ ancilla_oliva accessories
def acc_oliva(c, bare=False):
    s, S = c.s, c.S
    Wt = lambda P: c.weights(P, "torso")
    z68 = S["hips"] + .68 * (S["neck"] - S["hips"]); zub = z68 - .072 * s
    P, D = c.surface_ring("body", vec(0, .012 * s, S["neck"] + .010 * s), Z, 40, ref=(0, -1, 0), off=.0030 * s)
    chain(c, "chain_neck", P, .024 * s, .015 * s, .0024 * s, "Bronze", closed=True, seg=4, sides=3, bone=Wt)
    if not bare:
        P2, D2 = c.surface_ring("body", vec(0, .010 * s, zub), Z, 72, ref=(0, -1, 0), off=.0034 * s)
        chain(c, "chain_band", P2, .046 * s, .028 * s, .0042 * s, "Bronze", closed=True, seg=4, sides=3, bone=Wt)
        for sd in (1, -1):
            pts = []
            for t in np.linspace(0, 1, 9):
                x = sd * (.050 + .048 * t) * s
                z = (S["neck"] + .016 * s) * (1 - t) + (zub + .004 * s) * t
                ps = c.ray("body", vec(x, .02 * s, z), vec(0, -1, 0))
                pts.append(ps + vec(0, -.0034 * s, 0))
            chain(c, "chain_strap" + ("L" if sd > 0 else "R"), pts, .028 * s, .018 * s, .0030 * s, "Bronze", closed=False, seg=4, sides=3, bone=Wt)
    if not bare:
        # front clasp with amber drop
        pf = c.ray("body", vec(0, .012 * s, zub), vec(0, -1, 0)) + vec(0, -.0062 * s, 0)
        torus(c, "harness_ring", pf, (0, -1, 0), .0115 * s, .0023 * s, "Bronze", seg=12, sides=4, bone=Wt)
        c.ball("amber_bezel", pf + vec(0, -.0012 * s, -.002 * s), vec(.0072 * s, .0042 * s, .0092 * s), "BronzeDark", Wt, 8, 5)
        c.ball("amber_drop", pf + vec(0, -.0040 * s, -.0125 * s), vec(.0060 * s, .0044 * s, .0086 * s), "Amber", Wt, 9, 5)
    # bead belt on a waxed cord
    zb = S["waist"] - .105 * s
    P, D = c.surface_ring("body", vec(0, .010 * s, zb), Z, 56, ref=(0, -1, 0), off=.0020 * s)
    c.tube("beadbelt_cord", P + D * .0016 * s, .0017 * s, "Cord", Wt, sides=4, closed=True)
    matsB = ["Amber", "Turquoise", "BronzeDark", "Garnet", "Bronze", "Turquoise"]
    for i in range(0, 56, 2):
        mt = matsB[(i // 2) % len(matsB)]
        rr = (.0042 + (.0009 if i % 6 == 0 else 0.0)) * s
        bead(c, "belt_bead%02d" % i, P[i] + D[i] * (rr * .82 + .0018 * s), rr, mt, Wt, 6, 4)
    if not bare:
        # hanging bead strands over the mons, stopping above the vulva
        for k in (-3, -2, -1, 0, 1, 2, 3):
            pk = P[k % 56]; x0 = pk[0]
            nb = 5 if k == 0 else (4 if abs(k) <= 1 else 3)
            for j in range(nb):
                z = zb - (.004 + .0118 * (j + .5) * (1.0 + .02 * abs(k))) * s
                if k == 0 and j == nb - 1: continue
                ps = c.ray("body", vec(x0, .02 * s, z), vec(0, -1, 0))
                ctr = ps + vec(0, -(0.0068 + .0010 * j) * s, 0)
                rr = (.0046 + .0012 * ((k + j * 2) % 3 == 0) - .0005 * j) * s
                mt = matsB[(k * 2 + j * 3 + 7) % len(matsB)]
                bead(c, "strand%d_%d" % (k, j), ctr, rr, mt, "pelvis", 6, 4)
        pc = c.ray("body", vec(0, .02 * s, zb - (.004 + .0118 * 4.6) * s), vec(0, -1, 0)) + vec(0, -.0068 * s, -.002 * s)
        c.ball("amber_pendant", pc, vec(.0062 * s, .0048 * s, .0100 * s), "Amber", "pelvis", 9, 5)
        c.ball("amber_pendant_cap", pc + vec(0, 0, .0092 * s), vec(.0032 * s, .0032 * s, .0034 * s), "BronzeDark", "pelvis", 6, 4)


# ------------------------------------------------------------------ ancilla_umbra accessories
def radial_env(c, zvec, count, rmax=.42, nr=150, cy=None, sm=2):
    s = c.s; cy = .012 * s if cy is None else cy
    th = np.linspace(0, 2 * math.pi, count, endpoint=False)
    D = np.stack([np.sin(th), -np.cos(th), np.zeros(count)], 1)
    R = np.linspace(.004, rmax, nr)
    zz = np.broadcast_to(np.asarray(zvec, float), (count,))
    P = np.zeros((count, nr, 3)); P[..., 0] = D[:, 0:1] * R[None, :]; P[..., 1] = cy + D[:, 1:2] * R[None, :]; P[..., 2] = zz[:, None]
    G = c.f_body(P.reshape(-1, 3)).reshape(count, nr) < 0
    rev = G[:, ::-1]; has = rev.any(1); idx = nr - 1 - np.argmax(rev, axis=1)
    r = np.where(has, R[idx], np.nan)
    if np.isnan(r).any():
        good = np.where(~np.isnan(r))[0]
        if len(good) == 0: r[:] = R[0]
        else:
            miss = np.where(np.isnan(r))[0]
            r[miss] = r[good[np.argmin(np.abs(miss[:, None] - good[None, :]), axis=1)]]
    if sm: r = (np.roll(r, sm) + r + np.roll(r, -sm)) / 3
    return th, D, r


def wrap_weights(c, ztop, depth, follow=.45, kind="pants"):
    """Hip-garment weights without soft arm leakage: pelvis/spine above, a follow fraction handed to the thighs."""
    S, s = c.S, c.s
    def w(V):
        z = V[:, 2]; x = V[:, 0]
        k = ss(ztop - z, 0.0, depth)
        f = follow * k
        W = np.zeros((len(V), len(kit.JOINTS)))
        a = ss(z, S["waist"] - .10 * s, S["waist"] + .10 * s)
        base = 1 - f
        W[:, kit.JI["pelvis"]] += base * (1 - a)
        W[:, kit.JI["spine"]] += base * a
        side = ss(x, -.055 * s, .055 * s)
        W[:, kit.JI["thighL"]] += f * side
        W[:, kit.JI["thighR"]] += f * (1 - side)
        return W / W.sum(1, keepdims=True)
    return w


def draped_cloth(c, name, ztop, Lfun, gapfun, foldfun, cols, rows, mat, thick=None, trim=None, trim_r=.0022, follow=.45, depth=.30, theta0=0.0):
    """Hangs a skirt-like drape as radial rows off the evaluated body field. Single sheet or thickened plate."""
    s = c.s
    th = np.linspace(0, 2 * math.pi, cols, endpoint=False) + theta0
    P = np.zeros((cols, rows, 3)); Dmat = np.zeros((cols, 3))
    for j in range(rows):
        t = j / (rows - 1)
        L = Lfun(th) if callable(Lfun) else np.full(cols, Lfun)
        z = ztop - L * t
        _, D, r = radial_env(c, z, cols, cy=.012 * s)
        r = r + gapfun(th, t) + foldfun(th, t)
        P[:, j, 0] = D[:, 0] * r; P[:, j, 1] = .012 * s + D[:, 1] * r; P[:, j, 2] = z
    wk = wrap_weights(c, ztop, depth, follow)
    idx = len(c.parts)
    if thick:
        c.plate(name, P, thick, mat, normal=(0, -1, 0), bone=wk)
    else:
        c.grid(name, P, mat, closed_u=True, closed_v=False, bone=wk)
        _fix_outward(c, idx, lambda cen: np.stack([cen[:, 0], cen[:, 1] - .012 * s, np.zeros(len(cen))], 1))
    if trim:
        hem = P[:, -1] + np.stack([np.zeros(cols), np.zeros(cols), -np.full(cols, trim_r * .4)], 1)
        c.tube(name + "_hem", hem, trim_r, trim, wk, sides=4, closed=True)
    return P, wk


def acc_umbra(c, bare=False):
    s, S = c.s, c.S
    Wt = lambda P: c.weights(P, "torso")
    z68 = S["hips"] + .68 * (S["neck"] - S["hips"]); zub = z68 - .070 * s
    ring_rows(c, "bust_strap", vec(0, .012 * s, zub), Z, 44, .030 * s, .0038 * s, "Leather", rows=3, off=.0014 * s, bulge=.0016 * s,
              weight=Wt, rim_mat="LeatherDark", rim_r=.0013 * s)
    P, D = c.surface_ring("body", vec(0, .012 * s, zub), Z, 44, ref=(0, -1, 0), off=.0014 * s)
    for k, i in enumerate((0, 3, 6, 9, 35, 38, 41)):
        bead(c, "strap_rivet%d" % k, P[i] + D[i] * (.0060 * s), .0021 * s, "Brass", Wt, 5, 4)
    for k, i in enumerate((37, 40, 42, 39, 43)):
        pass
    # centre-front brass buckle over dark leather inset
    pf = P[0] + D[0] * (.0058 * s)
    c.box("buckle_frame", pf, vec(.042 * s, .0050 * s, .040 * s), "Brass", Wt, bevel=.003 * s)
    c.box("buckle_inset", pf + vec(0, -.0018 * s, 0), vec(.026 * s, .0048 * s, .026 * s), "LeatherDark", Wt, bevel=.002 * s)
    c.box("buckle_bar", pf + vec(0, -.0034 * s, 0), vec(.0040 * s, .0038 * s, .030 * s), "Brass", Wt, bevel=.0012 * s)
    # rivets along the rest of the strap (front arc outside the buckle)
    for k, i in enumerate((44 - 3, 44 - 4, 3, 4)):
        pass
    # brass armlet on the left upper arm
    sh, el = S["shL"], S["elL"]; ax = unit(el - sh); O = sh + (el - sh) * .43
    ring_rows(c, "armlet", O, ax, 20, .014 * s, .0028 * s, "Brass", rows=2, off=.0028 * s, bone="upperArmL", rim_mat=None)
    if not bare:
        # short ochre wool hip wrap: asymmetric high-lift hem, folds deepening toward the hem
        ztop = S["hips"] + .032 * s
        L0 = (ztop - (S["hips"] - .262 * s))
        Lfun = lambda th: L0 * (1.0 - .36 * np.exp(-((((th - .82 + np.pi) % (2 * np.pi)) - np.pi) / .36) ** 2) + .05 * np.cos(2 * th + .4))
        gap = lambda th, t: (.0032 + .0080 * t ** 1.35) * s
        fold = lambda th, t: (.0026 + .0115 * t ** 1.15) * s * (np.sin(6 * th + 1.3 * t + .7) + .42 * np.sin(11 * th - 2.0 * t + 1.9) + .22 * np.sin(17 * th + .8))
        Pw, wk = draped_cloth(c, "hip_wrap", ztop, Lfun, gap, fold, 48, 9, "Ochre", thick=None, trim="LeatherDark", trim_r=.0026 * s, follow=.50, depth=.30 * s)
        # belt lacing at the top edge of the wrap
        c.tube("wrap_lacing", Pw[:, 0] + np.array([0, -0.0018 * s, 0]), .0022 * s, "LeatherDark", wk, sides=4, closed=True)
        # ties, ivory toggles and red beads at the left hip
        k0 = int(round(((.82 - 0.0) % (2 * math.pi)) / (2 * math.pi) * 48)) % 48
        k1 = 12
        pkn = Pw[k1, 1] + vec(0.002 * s, 0.004 * s, 0.0)
        c.ball("wrap_knot", pkn, vec(.0090 * s, .0080 * s, .0075 * s), "LeatherDark", wk, 8, 5)
        for j, (dx, dz, mat) in enumerate(((.000, -.024, "Ivory"), (-.012, -.016, "BeadRed"), (.012, -.014, "BeadRed"), (.004, -.038, "Ivory"))):
            bead(c, "wrap_charm%d" % j, pkn + vec(dx * s, -.004 * s, dz * s), (.0052 if mat == "BeadRed" else .0046) * s, mat, wk, 6, 4)
        # two bone toggles on the front slant
        for j, (kk, zoff) in enumerate(((30, .05), (20, .07))):
            q = Pw[kk, 1] + vec(0, -.004 * s, -.012 * s)
            c.box("wrap_toggle%d" % j, q, vec(.008 * s, .006 * s, .030 * s), "Ivory", wk, bevel=.0028 * s)
    if bare:
        # small red-glass drop earrings on brass wires: adornment that survives when the rags are torn away
        for sd in (1, -1):
            pe = c.at(sd * .0835 * c.b.get("ears", 1.0), .018, .092)
            tag = "L" if sd > 0 else "R"
            c.ball("ear_stud" + tag, pe, vec(.0024 * s, .0020 * s, .0026 * s), "Brass", "head", 6, 4)
            c.ball("ear_drop" + tag, pe + vec(sd * .0012 * s, -.0005 * s, -.0082 * s), vec(.0038 * s, .0032 * s, .0054 * s), "BeadRed", "head", 7, 5)
# ==== ACC2 END ====

# ------------------------------------------------------------------ ancilla_bronze accessories
def acc_bronze(c, bare=False):
    s, S = c.s, c.S
    Wt = lambda P: c.weights(P, "torso")
    # coral-branch necklace: graduated beads dipped above the bust
    zends = S["neck"] + .008 * s; zdip = S["chest"] + .034 * s
    for i, t in enumerate(np.linspace(-1, 1, 23)):
        x = .062 * s * t * (1 + .18 * abs(t)); z = zdip + (zends - zdip) * abs(t) ** 1.7
        ps = c.ray("body", vec(x, .02 * s, z), vec(0, -1, 0))
        rr = (.0040 + .0019 * (1 - abs(t) ** 1.5)) * s
        mt = "Coral" if i % 4 else "CoralLight"
        if i in (2, 20): mt = "Gold"
        bead(c, "coral%02d" % i, ps + vec(0, -.0052 * s, 0), rr, mt, Wt, 7, 4)
    pc = c.ray("body", vec(0, .02 * s, zdip - .012 * s), vec(0, -1, 0)) + vec(0, -.0060 * s, 0)
    c.ball("coral_pendant", pc + vec(0, 0, -.012 * s), vec(.0074 * s, .0060 * s, .0150 * s), "CoralLight", Wt, 9, 6)
    c.ball("coral_pendantL", pc + vec(-.0075 * s, 0, -.006 * s), vec(.0050 * s, .0046 * s, .0105 * s), "Coral", Wt, 8, 5)
    c.ball("coral_pendantR", pc + vec(.0072 * s, 0, -.004 * s), vec(.0048 * s, .0044 * s, .0095 * s), "CoralLight", Wt, 8, 5)
    c.ball("coral_cap", pc + vec(0, -.001 * s, .005 * s), vec(.0042 * s, .0036 * s, .0034 * s), "GoldBright", Wt, 7, 4)
    # gilded belt with embossed beading
    zb = S["waist"] + .010 * s
    ring_rows(c, "girdle", vec(0, .012 * s, zb), Z, 40, .032 * s, .0036 * s, "Gold", rows=3, off=.0016 * s, bulge=.0014 * s,
              weight=Wt, rim_mat="GoldBright", rim_r=.0018 * s)
    P, D = c.surface_ring("body", vec(0, .012 * s, zb), Z, 40, ref=(0, -1, 0), off=.0016 * s)
    c.tube("girdle_bead", P + D * (.0066 * s), .0018 * s, "GoldBright", Wt, sides=4, closed=True)
    pf = P[0]; mc = pf + D[0] * (.0058 * s); ax = unit(D[0])
    c.revolve("medallion", mc, ax, [(.0035, .0038), (.0120, .0038), (.0170, .0022), (.0186, 0.0), (.0170, -.0020), (.0100, -.0028), (.0035, -.0028)],
              "GoldBright", seg=18, ref=(1, 0, 0), bone=Wt)
    c.ball("medallion_stone", mc + ax * .0026 * s, vec(.0060 * s, .0068 * s, .0030 * s), "GemTeal", Wt, 9, 5)
    for k, xo in enumerate((-.011, 0, .011)):
        z = zb - .026 * s; ps = c.ray("body", vec(xo * s, .02 * s, z), vec(0, -1, 0)); ctr = ps + vec(0, -.0072 * s, 0)
        c.ball("girdle_drop%d" % k, ctr, (.0039 if k != 1 else .0045) * s, "Pearl", Wt, 7, 5)
        c.ball("girdle_link%d" % k, ctr + vec(0, 0, .0062 * s), .0020 * s, "Gold", Wt, 6, 4)
    # gold hoop earrings
    for sd in (1, -1):
        pe = c.at(sd * .086, .022, .100)
        torus(c, "ear_hoop%s" % ("L" if sd > 0 else "R"), pe + vec(sd * .003, .002, -.011 * s), vec(sd * .25, 1, 0), .011 * s, .0015 * s, "Gold", seg=12, sides=4, bone="head")
    if not bare:
        # sheer teal silk hip cloth: diagonal drape, high over the right-front thigh
        ztop = S["hips"] + .026 * s; L0 = ztop - (S["hips"] - .238 * s)
        Lfun = lambda th: L0 * (.84 - .24 * np.cos(th + .78) + .055 * np.cos(2 * th + .3))
        gap = lambda th, t: (.0026 + .0072 * t ** 1.25) * s
        fold = lambda th, t: (.0024 + .0095 * t ** 1.1) * s * (np.sin(9 * th + 1.7 * t + .4) + .40 * np.sin(15 * th - 2.1 * t + 1.2) + .2 * np.sin(5 * th + .9))
        Ps, wk = draped_cloth(c, "silk_wrap", ztop, Lfun, gap, fold, 40, 8, "Silk", thick=None, trim=None, follow=.42, depth=.26 * s)
        c.tube("silk_hem", Ps[:, -1] + vec(0, 0, -.0012 * s), .0022 * s, "SilkTrim", wk, sides=4, closed=True)
        c.tube("silk_edge", Ps[:, 0], .0026 * s, "SilkTrim", wk, sides=4, closed=True)


# ==== t29 JENNIFER RAGS BEGIN (jennifer-only helpers) ====
def _jen_wrap_band(c, name, th, zbot, ztop, field, gapfun, foldfun, thick, mat, bone, nrows):
    s = c.s; yc = .012 * s; nu = len(th)
    D = np.column_stack((np.sin(th), -np.cos(th), np.zeros(nu)))
    tt = np.linspace(0.0, 1.0, nrows)[None, :]             # bottom -> top
    zz = zbot[:, None] + (ztop - zbot)[:, None] * tt
    O = np.zeros((nu, nrows, 3)); O[:, :, 1] = yc; O[:, :, 2] = zz
    Dv = np.broadcast_to(D[:, None, :], (nu, nrows, 3)).reshape(-1, 3)
    P = _vray(field, O.reshape(-1, 3), Dv, .8, 30).reshape(nu, nrows, 3)
    TH = np.broadcast_to(th[:, None], (nu, nrows)); T = np.broadcast_to(tt, (nu, nrows))
    off = (gapfun(TH, T) + foldfun(TH, T))[:, :, None] * D[:, None, :]
    P = P + off
    c.plate(name, P, thick, mat, bone=bone)
    return P, D


def _jen_rag_patch(c, name, P, D, i0, i1, j0, j1, base_thick, extra, patch_thick, mat, stitch_mat, wk, stitched=True):
    """A hand-sewn opaque repair patch riding on the outer skirt cloth; running stitches cross its edges."""
    s = c.s
    Q = P[i0:i1, j0:j1, :] + D[i0:i1, None, :] * (base_thick + extra)
    c.plate(name, Q, patch_thick, mat, bone=wk)
    if not stitched:
        return
    Qo = Q + D[i0:i1, None, :] * (patch_thick + .00025 * s)
    nu, nv = Qo.shape[0], Qo.shape[1]
    ls = .0062 * s; r = .00069 * s
    k = 0
    for j in (0, nv - 1):
        for i in range(nu - 1):
            mid = .5 * (Qo[i, j] + Qo[i + 1, j]) + D[i0 + i, None][0] * (.00028 * s)
            dv = unit(Qo[i, j + (1 if j == 0 else -1)] - Qo[i, j])
            nm = D[i0 + i]
            c.tube("%s_stitch_%02d" % (name, k), [mid - dv * ls * .5, mid + dv * ls * .5], r, stitch_mat, wk, sides=3, ref=nm)
            k += 1
    for i in (0, nu - 1):
        for j in range(nv - 1):
            mid = .5 * (Qo[i, j] + Qo[i, j + 1]) + D[i0 + i, None][0] * (.00028 * s)
            du = unit(Qo[i + (1 if i == 0 else -1), j] - Qo[i, j])
            nm = D[i0 + i]
            c.tube("%s_stitch_%02d" % (name, k), [mid - du * ls * .5, mid + du * ls * .5], r, stitch_mat, wk, sides=3, ref=nm)
            k += 1


def _rag_cover_jennifer_legacy(c):
    """Opaque weathered rags: torn linen bust wrap, diagonal burlap binding, tattered hip skirt,
    darned patches with hand stitches and loose frayed hem yarn. All cloth is solid opaque slabs with real thickness."""
    s, S = c.s, c.S
    zt = S["hips"] + .68 * (S["neck"] - S["hips"])
    wtorso = lambda V: c.weights(V, "torso")
    # 1 -- full wrap across both breasts: rough bone-beige linen, irregular torn upper/lower edges, compression ridges
    nu = 42
    th = np.linspace(0.0, 2 * np.pi, nu, endpoint=False)
    ztop = zt + s * (.080 + .0058 * np.cos(th + .55) + .0046 * np.sin(4 * th + .7) + .0030 * np.sin(7 * th + 1.8) + .0024 * np.sin(11 * th + .2) + .0015 * np.sin(15 * th + 2.9))
    zbot = zt + s * (-.103 + .0072 * np.cos(2 * th + .4) + .0056 * np.sin(3 * th + 2.2) + .0038 * np.sin(7 * th + .9) + .0026 * np.sin(11 * th + 1.4) + .0017 * np.sin(15 * th + .1))
    gap = lambda th, t: s * (.0039 + .00050 * np.cos(5 * th + 3 * t + .2) + .00030 * np.sin(11 * th - 4 * t))
    fold = lambda th, t: s * (.50 + .50 * np.sin(np.pi * t)) * (.00105 * np.sin(9 * th + 3.2 * t + .5) + .00085 * np.sin(14 * th - 4.5 * t + 1.1) + .00055 * np.sin(19 * th + 5 * t + 2.1))
    _jen_wrap_band(c, "rag_bust_wrap", th, zbot, ztop, c._jen_torso_aug, gap, fold, .0028 * s, "RagLinen", wtorso, 7)
    # 2 -- diagonal coarse burlap binding strip crossing the bust, ends tapered/tucked toward the back
    nu2 = 30
    th2 = np.linspace(-2.56, 2.56, nu2)
    zc2 = zt + s * (.002 + .032 * np.sin(th2) + .0055 * np.sin(2 * th2 + .35))
    hw2 = s * .031 * (1 + .10 * np.sin(3 * th2 + .4) + .045 * np.sin(8 * th2 + 1.1)) * (1 - .22 * ss(np.abs(th2), 2.05, 2.56))
    gap2 = lambda th, t: s * (.0110 + .00038 * np.cos(7 * th + 9 * t + .5) + .00030 * np.sin(12 * th - 8 * t + .8))
    fold2 = lambda th, t: s * (.00056 * np.sin(6 * th + 7 * t + .3) + .00040 * np.sin(11 * th - 9 * t + 1.7))
    _jen_wrap_band(c, "rag_binding_strip", th2, zc2 - hw2, zc2 + hw2, c._jen_torso_aug, gap2, fold2, .0021 * s, "RagBurlap", wtorso, 4)
    # 3 -- tattered opaque hip skirt to mid-thigh: solid woven burlap, asymmetric torn hem, hanging pleats
    nu3, nv3 = 46, 7
    s_saved = c.f_body
    c.f_body = lambda p: np.minimum(c.f_torso(p), np.minimum(c.f_leg["L"](p), c.f_leg["R"](p)))
    try:
        th3 = np.linspace(0.0, 2 * np.pi, nu3, endpoint=False)
        D3 = np.column_stack((np.sin(th3), -np.cos(th3), np.zeros(nu3)))
        ztop3 = S["hips"] + .048 * s
        L0 = (.238 * s)
        Lfac = (1 + .085 * np.cos(2 * th3 + .45) + .055 * np.sin(3 * th3 + .8) + .047 * np.sin(9 * th3 + .3) + .033 * np.sin(13 * th3 + 1.1) + .026 * np.abs(np.sin(17 * th3 + .4)))
        zbot3 = ztop3 - L0 * Lfac
        rr = np.linspace(0.0, 1.0, nv3)[None, :]            # 0 bottom -> 1 top
        zz3 = zbot3[:, None] + (ztop3 - zbot3)[:, None] * rr
        rr_rad = np.zeros((nu3, nv3))
        for j in range(nv3):
            _, _d, rj = radial_env(c, zz3[:, j], nu3, rmax=.5, nr=220, cy=.012 * s, sm=2)
            rr_rad[:, j] = rj
    finally:
        c.f_body = s_saved
    t = 1.0 - rr                                           # 0 waist -> 1 torn hem
    gap3 = s * (.0030 + .0128 * t ** 1.25)
    fold3 = s * (.0011 + .0056 * t ** 1.05) * (np.sin(7 * th3[:, None] + 1.5 * t + .4) + .44 * np.sin(12 * th3[:, None] - 2.1 * t + 1.15) + .27 * np.sin(18 * th3[:, None] + 2.7 * t + .3))
    rad3 = rr_rad + gap3 + fold3
    P = np.zeros((nu3, nv3, 3))
    P[:, :, 0] = np.sin(th3[:, None]) * rad3
    P[:, :, 1] = .012 * s - np.cos(th3[:, None]) * rad3
    P[:, :, 2] = zz3
    wk = wrap_weights(c, ztop3, depth=.30 * s, follow=.42)
    th_skirt = .0034 * s
    c.plate("rag_hip_skirt", P, th_skirt, "RagBurlap", bone=wk)
    # 4 -- two darning patches sewn onto the skirt (light ecru front-left hip; dark umber back-right thigh)
    _jen_rag_patch(c, "rag_patch_front", P, D3, 3, 9, 1, 4, th_skirt, .0017 * s, .0013 * s, "RagEcru", "RagStitch", wk)
    _jen_rag_patch(c, "rag_patch_back", P, D3, 27, 33, 1, 3, th_skirt, .0017 * s, .0013 * s, "RagPatch", "RagHem", wk)
    # 5 -- frayed loose yarn hanging from the torn hem, uneven lengths with gentle curl
    for k, i in enumerate((1, 4, 7, 10, 13, 17, 20, 24, 27, 31, 34, 37, 41, 45)):
        D = D3[i]; side = vec(-D[1], D[0], 0.0)
        p0 = P[i, 0, :] + D * (th_skirt * .88)
        ll = s * (.013 + .019 * (.5 + .5 * math.sin(i * 2.17 + 1.3)))
        curl = .0034 * s * math.sin(i * 1.7 + .4)
        sw = math.sin(i * 1.3 + .3)
        pts = [p0,
               p0 + vec(0, 0, -.36 * ll) + D * (.0011 * s * sw) + side * (curl * .25),
               p0 + vec(0, 0, -.69 * ll) + D * (.0003 * s * sw) + side * (curl * .68),
               p0 + vec(0, 0, -ll) + D * (-.0007 * s * abs(sw)) + side * curl]
        c.tube("rag_fray_%02d" % k, pts, .00080 * s * (.85 + .25 * (.5 + .5 * math.sin(i * 2.3 + .2))), "RagHem", wk, sides=3, ref=D)
# ==== t29 JENNIFER RAGS END ====
# ==== t29 JENNIFER RAGS v2: actual-body clearance, draped hull, torn layered cloth ====
def _rag2_torso_env(c, th, zz, dilate=2, sigma=.72):
    """Outermost radial hit of the REAL evaluated torso/hip triangles for every column and row.
    Arm triangles are filtered out. Clears actual decimated skin rather than the analytic field.
    Angular max-dilation bridges the intermammary groove / gluteal cleft; Gaussian softens it."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    s, S = c.s, c.S
    body = next(p for p in c.parts if p["name"] == "body")
    V, T = body["V"], body["T"]
    cen = V[T].mean(1); armd = np.full(len(T), 1e9)
    for sd in ("L", "R"):
        for a, b in ((S["sh" + sd], S["el" + sd]), (S["el" + sd], S["wr" + sd])):
            ab = b - a; tpar = np.clip(((cen - a) @ ab) / (ab @ ab), 0, 1)
            armd = np.minimum(armd, np.linalg.norm(cen - (a + tpar[:, None] * ab), axis=1))
    bvh = BVHTree.FromPolygons(V.tolist(), T[armd > .058 * s].tolist(), all_triangles=True)
    th = np.asarray(th, float); zz = np.broadcast_to(np.asarray(zz, float), (len(th), np.shape(zz)[1])).copy()
    nu, nr = zz.shape; yc = .012 * s
    raw = np.full((nu, nr), np.nan)
    for i in range(nu):
        D = Vector((math.sin(float(th[i])), -math.cos(float(th[i])), 0.0))
        for j in range(nr):
            hit = bvh.ray_cast(Vector((0.0, yc, float(zz[i, j]))), D, .6)
            if hit[0] is not None:
                raw[i, j] = math.hypot(hit[0].x, hit[0].y - yc)
    for j in range(nr):
        r = raw[:, j]; good = np.isfinite(r)
        if not good.any():
            raise RuntimeError("rag envelope: no torso surface at row %d" % j)
        if not good.all():
            idx = np.arange(nu)
            raw[:, j] = np.interp(idx, np.r_[idx[good] - nu, idx[good], idx[good] + nu], np.r_[r[good], r[good], r[good]])
    r = raw
    for _ in range(int(dilate)):
        r = np.maximum(r, np.maximum(np.roll(r, 1, axis=0), np.roll(r, -1, axis=0)))
    if sigma > 0:
        d = np.minimum(np.arange(nu), nu - np.arange(nu)); d = np.minimum(d[:, None], d[None, :])
        K = np.exp(-.5 * (d / sigma) ** 2); K /= K.sum(1, keepdims=True)
        r = K @ r
    return r


def _rag2_outer(P, thick):
    """Outer face and normals of a kit plate build (identical gradient convention to Cast.plate)."""
    du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1)
    N = np.cross(du, dv); N /= np.maximum(1e-12, np.linalg.norm(N, axis=2, keepdims=True))
    return P + N * thick, N


def _rag2_darn_patch(c, name, Pout, Nout, i0, i1, j0, j1, extra, patch_thick, mat, stitch_mat, wk):
    """An irregular cloth scrap riding on the true outer cloth face, with waxed running stitches."""
    s = c.s
    Q = Pout[i0:i1, j0:j1] + Nout[i0:i1, j0:j1] * extra
    # slightly wonky hand-cut corners: taper one end of the scrap
    nu, nv = Q.shape[:2]
    for a in range(nu):
        for b in range(nv):
            if a == nu - 1:
                Q[a, b] += (Pout[i0 + a, j0 + b] - Pout[i0 + a - 1, j0 + b]) * (-.22 * (b + .4) / nv)
    c.plate(name, Q, patch_thick, mat, bone=wk)
    Qo, Nq = _rag2_outer(Q, patch_thick)
    off = .00034 * s
    Qo = Qo + Nq * off
    ls = .0074 * s; rad = .00084 * s; k = 0
    for j in (0, nv - 1):
        for i in range(nu - 1):
            mid = .5 * (Qo[i, j] + Qo[i + 1, j]); nm = unit(Nq[i, j] + Nq[i + 1, j])
            dv = unit(Q[i, j + (1 if j == 0 else -1)] - Q[i, j])
            c.tube("%s_stitch_%02d" % (name, k), [mid - dv * ls * .5 + nm * (.00018 * s), mid + dv * ls * .5 + nm * (.00018 * s)], rad, stitch_mat, wk, sides=3, ref=nm)
            k += 1
    for i in (0, nu - 1):
        for j in range(nv - 1):
            mid = .5 * (Qo[i, j] + Qo[i, j + 1]); nm = unit(Nq[i, j] + Nq[i, j + 1])
            du = unit(Q[i + (1 if i == 0 else -1), j] - Q[i, j])
            c.tube("%s_stitch_%02d" % (name, k), [mid - du * ls * .5 + nm * (.00018 * s), mid + du * ls * .5 + nm * (.00018 * s)], rad, stitch_mat, wk, sides=3, ref=nm)
            k += 1


def rag_cover_jennifer(c):
    """t29 rework: opaque weathered rags fitted to the REAL evaluated body surface.
    A torn coarse linen wrap is stretched across the bust (valleys bridged by a tensioned envelope),
    a darker coarse burlap binding strip is layered over it, and a loose gathered burlap hip skirt
    hangs from a measured hip hull with a ragged, asymmetic torn hem, two hand-sewn patches with running
    stitches and loose frayed yarns. All layers are closed thick slabs, never alpha cards or colour blobs."""
    s, S = c.s, c.S
    zt = S["hips"] + .68 * (S["neck"] - S["hips"]); yc = .012 * s
    wtorso = lambda V: c.weights(V, "torso")
    # 1 ------------------------------------------------------------------ bust wrap
    nu = 41
    th = np.linspace(0.0, 2 * np.pi, nu, endpoint=False)[:, None]
    ztop = zt + s * (.076 + .0100 * np.cos(th[:, 0] + .55) + .0110 * np.sin(3 * th[:, 0] + .7) + .0065 * np.sin(6 * th[:, 0] + 1.8) + .0045 * np.abs(np.sin(8 * th[:, 0] + .35)) + .0040 * np.sin(10 * th[:, 0] + .2) + .0030 * np.sin(15 * th[:, 0] + 2.9) + .0024 * np.sin(21 * th[:, 0] + .8))
    zbot = zt + s * (-.104 + .0065 * np.cos(2 * th[:, 0] + .4) + .0085 * np.sin(3 * th[:, 0] + .25) + .0060 * np.sin(6 * th[:, 0] + 2.2) + .0045 * np.cos(9 * th[:, 0] + .9) + .0035 * np.sin(12 * th[:, 0] + 1.4) + .0028 * np.abs(np.sin(13 * th[:, 0] + .15)))
    nv = 7; tt = np.linspace(0.0, 1.0, nv)[None, :]
    zz = zbot[:, None] + (ztop - zbot)[:, None] * tt
    env = _rag2_torso_env(c, th[:, 0], zz, dilate=4, sigma=.86)
    TH = np.broadcast_to(th, (nu, nv)); T = np.broadcast_to(tt, (nu, nv))
    w = (.38 + .62 * np.sin(np.pi * T) ** .6) * (.00230 * np.sin(9 * TH + 3.1 * T + .5) + .00160 * np.sin(14 * TH - 4.7 * T + 1.1) + .00100 * np.sin(19 * TH + 5.0 * T + 2.1) + .00060 * np.sin(25 * TH - 6.6 * T + .4))
    R = env + s * (.0108 + w)
    P = np.stack([np.sin(TH) * R, yc - np.cos(TH) * R, zz], axis=-1)
    P = np.concatenate([P, P[:1]], axis=0)   # periodic closure: plate() does not wrap u, append the first column
    tm = .0031 * s
    c.plate("rag_bust_wrap", P, tm, "RagLinen", bone=wtorso)
    # 2 ------------------------------------------------------------------ diagonal coarse binding strip layered over the wrap
    nu2 = 30
    th2 = np.linspace(-2.56, 2.56, nu2)
    zc2 = zt + s * (.003 + .036 * np.sin(th2) + .0075 * np.sin(2 * th2 + .35) + .0030 * np.sin(5 * th2 + .2))
    hw2 = s * .0295 * (1 + .15 * np.sin(3 * th2 + .4) + .08 * np.sin(6 * th2 + .3) + .055 * np.sin(11 * th2 + 1.1) + .035 * np.sin(17 * th2 + .9)) * (1 - .82 * ss(np.abs(th2), 2.00, 2.56))
    tt2 = np.linspace(0.0, 1.0, 4)[None, :]
    zz2 = (zc2 - hw2)[:, None] + (2 * hw2[:, None]) * tt2
    env2 = _rag2_torso_env(c, th2, zz2, dilate=4, sigma=.86)
    TH2 = np.broadcast_to(th2[:, None], (nu2, 4)); T2 = np.broadcast_to(tt2, (nu2, 4))
    w2 = .00115 * np.sin(6 * TH2 + 7.0 * T2 + .3) + .00080 * np.sin(11 * TH2 - 9.0 * T2 + 1.7) + .00050 * np.sin(17 * TH2 + 5.5 * T2 + .8)
    R2 = env2 + s * (.0240 + w2)
    P2 = np.stack([np.sin(TH2) * R2, yc - np.cos(TH2) * R2, zz2], axis=-1)
    c.plate("rag_binding_strip", P2, .0022 * s, "RagBurlap", bone=wtorso)
    # 3 ------------------------------------------------------------------ hanging hip skirt from the measured hip hull
    nu3, nv3 = 45, 7
    thd = np.linspace(0.0, 2 * np.pi, 144, endpoint=False)
    zs_hull = S["hips"] + s * np.array([.085, .065, .048, .024, .006, -.012, -.030, -.048])
    zzd = np.broadcast_to(zs_hull[None, :], (len(thd), len(zs_hull))).copy()
    rd = _rag2_torso_env(c, thd, zzd, dilate=0, sigma=1.1)
    hull = rd.max(axis=1)
    th3 = np.linspace(0.0, 2 * np.pi, nu3, endpoint=False)
    hull3 = np.interp(th3, thd, hull)
    TH3 = th3[:, None]
    # t47 W2V2-01: the skirt top now follows the bust wrap's torn lower edge (4 mm overlap) so the
    # bare lower-back midriff band between the hip rag and the wrap is closed all the way round
    ztop3v = np.interp(th3, np.r_[th[:, 0], 2 * np.pi], np.r_[zbot, zbot[0]]) + .004 * s
    idx = np.arange(nu3)
    jag = .046 * np.sin(2.399 * idx + .7) + .037 * np.sin(1.117 * idx + 1.9) + .028 * np.sin(4.133 * idx + .2)
    Lfac = 1 + .085 * np.cos(3 * th3 + .45) + .070 * np.sin(4 * th3 + .9) + .055 * np.sin(7 * th3 + 1.3) + .060 * np.sin(11 * th3 + .3) + .048 * np.sin(16 * th3 + .8) + .032 * np.abs(np.sin(23 * th3 + .15)) + jag
    Lfac = np.clip(Lfac, .69, 1.40)
    # t47 W2V2-01: keep the original ragged hemline — lengthen L0 by exactly the top raise so the
    # torn hem lands where t29 put it while the waist now closes against the bust wrap
    L0v = .245 * s + (ztop3v - (S["hips"] + .048 * s)) / Lfac
    zbot3 = ztop3v - L0v * Lfac
    rr = np.linspace(0.0, 1.0, nv3)[None, :]
    zz3 = zbot3[:, None] + (ztop3v - zbot3)[:, None] * rr
    # t47 W2V2-01: enforce real-surface clearance at the skirt's own rows. The smoothed 144-sample
    # hull sank to r 0.144 at the rear where the glute crest reaches ~0.171 — the crest peak sits
    # ~1.2 rad off the cleft and BELOW every hull row (z .82-.88 vs hull rows z >= .89). Guard =
    # fine 31-row env on the skirt's own columns with a wide angular max-dilation (9 cols ~ 1.26 rad)
    # so the cleft columns inherit the cheek/hip-corner crest and the cloth bridges it like real fabric.
    nzf = 31
    zzf = zbot3[:, None] + (ztop3v - zbot3)[:, None] * np.linspace(0.0, 1.0, nzf)[None, :]
    envf = _rag2_torso_env(c, th3, zzf, dilate=9, sigma=.86)
    from numpy.lib.stride_tricks import sliding_window_view
    step = max(1, int(round(nzf / (nv3 - 1) * .5)))
    envw = sliding_window_view(envf, 2 * step + 1, axis=1).max(-1)   # (nu3, nzf-2*step)
    zzf_mid = zzf[:, step:nzf - step]
    guard = np.empty_like(zz3)
    for i in range(nu3):
        for j in range(nv3):
            guard[i, j] = np.interp(zz3[i, j], zzf_mid[i], envw[i])
    import os as _os_dbg
    if _os_dbg.environ.get("T47_DEBUG"):
        for j in range(nv3):
            print("T47 guard col22 row %d z %.3f g %.4f" % (j, float(zz3[22, j]), float(guard[22, j])))
    t = 1.0 - rr
    clearance3 = .0065 + .0085 * t
    w3 = t ** .78 * s * (.0074 * np.sin(8 * TH3 + 1.25 * t + .3) + .0040 * np.sin(13 * TH3 - 1.8 * t + 1.1) + .0020 * np.sin(21 * TH3 + 2.3 * t + .7))
    rad3 = hull3[:, None] * (1 + .048 * t ** 1.25) + s * clearance3 + w3
    rad3 = np.maximum(rad3, guard + s * .0092)   # t47 W2V2-01: >=9 mm real clearance everywhere
    P3 = np.stack([np.sin(TH3) * rad3, yc - np.cos(TH3) * rad3, zz3], axis=-1)
    import os as _os
    if _os.environ.get("T47_DEBUG"):
        for j in range(nv3):
            pp = P3[22, j]
            print("T47 col22 row %d z %.3f guard %.4f rad %.4f r %.3f" % (j, float(zz3[22, j]), float(guard[22, j]), float(rad3[22, j]), math.hypot(float(pp[0]), float(pp[1]))))
        print("T47 hull3 col0", [round(float(v), 3) for v in hull3[:6]], "s", round(float(s), 3))
    # t50 W2V2-13: share less of the stride with the thighs and spread the hand-over over a
    # longer vertical falloff, so the hip rag drapes over the moving leg instead of shearing
    # against the pelvis in ten narrow 2.0-2.25x edges.
    wk = wrap_weights(c, float(ztop3v.min()), depth=.34 * s, follow=.31)
    th_skirt = .0034 * s
    P3 = np.concatenate([P3, P3[:1]], axis=0)   # periodic closure of the thick skirt slab
    c.plate("rag_hip_skirt", P3, th_skirt, "RagBurlap", bone=wk)
    Pout, N3 = _rag2_outer(P3, th_skirt)
    # 4 ------------------------------------------------------------------ sewn repairs: pale ecru scrap front hip, dark umber darn at back thigh
    _rag2_darn_patch(c, "rag_patch_front", Pout, N3, 3, 9, 1, 4, .00165 * s + .0014 * s, .0013 * s, "RagEcru", "RagStitch", wk)
    _rag2_darn_patch(c, "rag_patch_back", Pout, N3, 27, 32, 1, 4, .00165 * s + .0014 * s, .0013 * s, "RagPatch", "RagHem", wk)
    # 5 ------------------------------------------------------------------ loose flax yarns escaping the torn hem
    for k, i in enumerate((1, 4, 7, 10, 13, 17, 20, 24, 27, 31, 34, 37, 40, 44)):
        ni = unit(N3[i, 0]); D = vec(math.sin(th3[i]), -math.cos(th3[i]), 0.0); side = vec(-D[1], D[0], 0.0)
        p0 = Pout[i, 0] + ni * (.00010 * s)
        ll = s * (.014 + .026 * (.5 + .5 * math.sin(i * 2.17 + 1.3)))
        curl = .0040 * s * math.sin(i * 1.7 + .4); sw = math.sin(i * 1.3 + .3)
        pts = [p0, p0 + vec(0, 0, -.34 * ll) + ni * (.0014 * s * sw) + side * (curl * .25), p0 + vec(0, 0, -.68 * ll) + ni * (.0006 * s * sw) + side * (curl * .68), p0 + vec(0, 0, -ll) + ni * (-.0007 * s * abs(sw)) + side * curl]
        c.tube("rag_fray_%02d" % k, pts, .00118 * s * (.82 + .30 * (.5 + .5 * math.sin(i * 2.3 + .2))), "RagHem", wk, sides=3, ref=ni)


def _guenevera_gold(c):
    """Slave markers shared by both Guenevera states: a slim pale-gold collar with a small clasp stud and matching slim wrist cuffs."""
    s, S = c.s, c.S
    Wt = lambda P: c.weights(P, "torso")
    zc = S["neck"] + .011 * s
    ring_rows(c, "collar", vec(0, .012 * s, zc), Z, 32, .0145 * s, .0020 * s, "Gold", rows=2, off=.0016 * s, bulge=.0007 * s,
              weight=Wt, rim_mat="GoldBright", rim_r=.00095 * s, rim_sides=3)
    P, D = c.surface_ring("body", vec(0, .012 * s, zc), Z, 32, ref=(0, -1, 0), off=.0016 * s)
    c.tube("collar_bead", P + D * (.00305 * s), .00078 * s, "GoldBright", Wt, sides=3, closed=True)
    c.ball("collar_clasp", P[0] + D[0] * .00375 * s, vec(.0027 * s, .0019 * s, .0027 * s), "GoldBright", Wt, 8, 4)
    i_side = int(np.argmax(np.abs(P[:, 0])))
    c.ball("collar_clasp2", P[i_side] + D[i_side] * .00375 * s, vec(.0024 * s, .0017 * s, .0024 * s), "GoldBright", Wt, 8, 4)
    for sd in ("L", "R"):
        wr, el = S["wr" + sd], S["el" + sd]
        fdir = unit(wr - el); O = wr - fdir * .050 * s
        ring_rows(c, "cuff" + sd, O, fdir, 18, .0165 * s, .0017 * s, "Gold", rows=2, off=.0016 * s, bulge=.0005 * s,
                  ref=(0, -1, 0), weight=None, bone="foreArm" + sd, rim_mat="GoldBright", rim_r=.00072 * s, rim_sides=3)
        Pc, Dc = c.surface_ring("body", O, fdir, 18, ref=(0, -1, 0), off=.0016 * s)
        isd = int(np.argmax(Pc[:, 0] * (1 if sd == "L" else -1)))
        c.ball("cuff_stud" + sd, Pc[isd] + Dc[isd] * .00285 * s, vec(.0018 * s, .0014 * s, .0018 * s), "GoldBright", "foreArm" + sd, 7, 4)


def acc_guenevera(c):
    """Clothed default: slim gold slave markers + opaque weathered rag bust wrap, binding strip, patched hip skirt and flax yarns."""
    _guenevera_gold(c)
    rag_cover_jennifer(c)


def acc_guenevera_bare(c):
    """Bare state: only the slim gold slave markers; the body stays nude with full sculpted anatomy."""
    _guenevera_gold(c)


ACC = {"ancilla_alba": acc_alba, "ancilla_oliva": acc_oliva, "ancilla_umbra": acc_umbra, "ancilla_bronze": acc_bronze, "guenevera": acc_guenevera, "guenevera_bare": acc_guenevera_bare,
       "ancilla_alba_bare": lambda c: acc_alba(c, bare=True), "ancilla_oliva_bare": lambda c: acc_oliva(c, bare=True), "ancilla_umbra_bare": lambda c: acc_umbra(c, bare=True), "ancilla_bronze_bare": lambda c: acc_bronze(c, bare=True)}
# ==== ACC3 END ====



# ------------------------------------------------------------------ preview + main
def render_slave(cid, size=(930, 880), samples=72, out=None):
    """Four studio panels from the re-imported rigged GLB: front, three-quarter, back, face/anatomy detail."""
    from mathutils import Vector
    spec = next(c for c in json.load(open(BRIEF_OUT))["characters"] if c["id"] == cid)
    out = out or os.path.join(kit.ROOT, spec["outputs"]["preview"])
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(kit.ROOT, spec["outputs"]["rigged"]))
    sc = bpy.context.scene
    for o in list(sc.objects):
        if o.type == "MESH" and not any(m.type == "ARMATURE" for m in o.modifiers):
            bpy.data.objects.remove(o)
    world = sc.world = bpy.data.worlds.new("w")
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (.045, .040, .038, 1); bg.inputs[1].default_value = .55
    for loc, e, col, sz in (((-2.3, -3.1, 2.7), 430, (1, .88, .78), 1.6), ((2.7, -2.3, 1.9), 170, (.76, .85, 1), 2.4),
                            ((1.4, 3.0, 2.7), 360, (1, .86, .70), 1.2), ((-2.6, 1.2, 1.2), 90, (.8, .88, 1), 2.0)):
        l = bpy.data.lights.new("l", "AREA"); l.energy, l.color, l.size = e, col, sz
        o = bpy.data.objects.new("l", l); o.location = loc
        o.rotation_euler = (Vector((0, 0, 1.05)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(o)
    if cid == "mercuria":   # t47 W2V2-05: soot-black velvet soaks up the shared studio key; raise the key so tile means land in the peer range
        for o in sc.objects:
            if o.type == "LIGHT": o.data.energy = o.data.energy * 2.3
    fl = bpy.data.meshes.new("floor"); fl.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
    fo = bpy.data.objects.new("floor", fl); sc.collection.objects.link(fo)
    fm = bpy.data.materials.new("floor"); fm.use_nodes = True
    fb = next(n for n in fm.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); fb.inputs["Base Color"].default_value = (.075, .070, .066, 1); fb.inputs["Roughness"].default_value = .62
    fl.materials.append(fm)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    r = sc.render
    r.engine = "CYCLES"; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.seed = 0
    r.resolution_x, r.resolution_y, r.resolution_percentage = size[0], size[1], 100
    r.image_settings.file_format = "PNG"
    try:
        sc.view_settings.view_transform = "AgX"
        try: sc.view_settings.look = "AgX - Medium High Contrast"
        except Exception: pass
    except Exception:
        sc.view_settings.view_transform = "Standard"
    if cid == "ancilla_alba_bare":
        try: sc.view_settings.exposure = -0.75   # pale alabaster skin: keep highlights from flattening the modelled forms
        except Exception: pass
    H = spec["bbox_height_m"]; z = H / 2
    zc = H * .635   # torso/pelvis detail window: bust, areolae, navel, hips and vulva relief in one view
    views = [("front", (0, -5, z), (0, 0, z), "ORTHO", H * 1.14, 50),
             ("threequarter", (-2.9, -4.1, z + .18), (0, 0, z), "ORTHO", H * 1.14, 50),
             ("back", (.7, 5, z + .05), (0, 0, z), "ORTHO", H * 1.14, 50),
             ("detail", (-.27, -1.74, zc + .02), (0, -.012, zc - .006), "PERSP", 88, 88)]
    tiles = []
    for n, loc, tgt, typ, val, lens in views:
        cam.data.type = typ
        if typ == "ORTHO": cam.data.ortho_scale = val
        else: cam.data.lens = val
        cam.data.sensor_width = 36
        cam.location = loc
        cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        r.filepath = os.path.join(TMPT, "%s_%s.png" % (cid, n))
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(r.filepath)
        a = np.empty(size[0] * size[1] * 4, np.float32); im.pixels.foreach_get(a)
        tiles.append(a.reshape(size[1], size[0], 4))
    # im.pixels rows run bottom-to-top: bottom block [back, detail], top block [front, threequarter]
    sheet = np.concatenate([np.concatenate(tiles[2:], 1), np.concatenate(tiles[:2], 1)], 0)
    im = bpy.data.images.new("sheet", sheet.shape[1], sheet.shape[0])
    im.pixels.foreach_set(sheet.astype(np.float32).reshape(-1))
    im.filepath_raw = out; im.file_format = "PNG"; im.save()
    return out


def _seg_dist(V, a, b):
    ab = b - a; t = np.clip(((V - a) @ ab) / float(ab @ ab), 0.0, 1.0)
    return np.linalg.norm(V - (a + t[:, None] * ab), axis=1)


def clean_skin_weights(c):
    """Matrona-style post-process without kit edits: stop analytic torso residual on the arms and arm leakage onto hip skin."""
    p = next(q for q in c.parts if q["name"] == "body")
    V = p["V"]; W = p["W"].copy(); s, S = c.s, c.S
    ends = {b[0]: (vec(b[1]), vec(b[2])) for b in c.bones}
    arm = [kit.JI[n] for n in ("upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR")]
    tors = [kit.JI[n] for n in ("pelvis", "spine", "chest", "neck", "head")]
    dsh = np.full(len(V), 9.0)
    for sd in ("L", "R"):
        sh = ends["upperArm" + sd][0]
        dsh = np.minimum(dsh, np.linalg.norm(V - np.array(sh), axis=1))
    armw = W[:, arm].sum(1); pel = W[:, kit.JI["pelvis"]]
    arm_owned = (armw > .52) & (dsh > .060 * s) & (V[:, 2] > S["hips"] + .16 * s)
    torso_owned = (pel > .22) | ((dsh > .105 * s) & (armw < .30))
    changed = 0
    for i in np.where(arm_owned & (torso_owned == False))[0]:
        W[i, tors] = 0.0; changed += 1
    for i in np.where(torso_owned & (arm_owned == False))[0]:
        if W[i, arm].sum() > 0: W[i, arm] = 0.0; changed += 1
    rs = W.sum(1); ok = rs > 1e-6
    W[ok] /= rs[ok, None]
    p["W"] = W
    print("CLEAN_SKIN", p["name"], "changed", changed, flush=True)


def repair_jennifer_weights(c):
    """t29 targeted shoulder/armpit skin repair without touching the kit: geodesic arm ownership + radial deltoid lift.
    Moves the inner/back upper-arm skin off the torso residual and widens the shoulder blend so stride/bend do not pinch the sleeve.
    Only the body part is edited; jewellery, eyes, hair and rag weights are untouched."""
    import heapq
    p = next(q for q in c.parts if q["name"] == "body")
    V = p["V"]; T = p["T"]; W0 = p["W"].copy(); s, S, J = c.s, c.S, kit.JI
    E = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1), axis=0)
    n = len(V); adj = [[] for _ in range(n)]
    for (a, b), ln in zip(E, np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1)):
        adj[int(a)].append((int(b), float(ln))); adj[int(b)].append((int(a), float(ln)))
    def geodesic(srcs):
        dist = np.full(n, 1e9); pq = []
        for q in srcs: dist[q] = 0.0; heapq.heappush(pq, (0.0, int(q)))
        while pq:
            dd, u = heapq.heappop(pq)
            if dd > dist[u]: continue
            for vv, ln in adj[u]:
                nd = dd + ln
                if nd < dist[vv]: dist[vv] = nd; heapq.heappush(pq, (nd, vv))
        return dist
    G = {}
    for sd in "LR":
        dw = np.linalg.norm(V - np.array(S["wr" + sd]), axis=1)
        G[sd] = geodesic(np.nonzero(dw < dw.min() + .02)[0])
    # 1) ownership grows smoothly from the wrist geodesic; torso residual is removed from the arm's own territory
    W = W0.copy()
    g0, g1 = .257, .47
    for sd in "LR":
        g = G[sd]
        ci = [J[b + sd] for b in ("upperArm", "foreArm", "hand")]
        A = W0[:, ci].sum(axis=1)               # baseline arm ownership fraction
        a = np.maximum(A, 1.0 - ss(g, g0, g1))
        armfrac = np.where(A > 1e-9, a / np.maximum(A, 1e-12), 0.0)
        othfrac = np.where(A < 1.0 - 1e-9, (1.0 - a) / np.maximum(1.0 - A, 1e-12), 1.0)
        W = W * othfrac[:, None]
        for k in ci: W[:, k] = W0[:, k] * armfrac
    # 2) radial lift: transfer a controlled fraction of nearby torso weight into upperArm around the shoulder cap
    lift = .16
    for sd in "LR":
        g = G[sd]; sh = np.array(S["sh" + sd]); el = np.array(S["el" + sd]); u = (el - sh) / np.linalg.norm(el - sh)
        dv = V - sh; tpar = dv @ u; rv = dv - tpar[:, None] * u; r = np.linalg.norm(rv, axis=1)
        ci = [J[b + sd] for b in ("upperArm", "foreArm", "hand")]
        a = W[:, ci].sum(axis=1)
        core = (1.0 - ss(r, .045 * s, .140 * s)) * (1.0 - ss(g, .25, .44))
        a2 = a + (1.0 - a) * lift * core
        af = np.where(a > 1e-9, a2 / np.maximum(a, 1e-12), 0.0)
        oth = [k for k in range(W.shape[1]) if k not in ci]
        of = np.where(a < 1.0 - 1e-9, (1.0 - a2) / np.maximum(1.0 - a, 1e-12), 1.0)
        W[:, oth] = W[:, oth] * of[:, None]
        for k in ci: W[:, k] = W[:, k] * af
    p["W"] = F._finalise_weights(W)
    print("JENNIFER_SKIN_REPAIR geodesic g0=%.3f g1=%.3f lift=%.2f vertices=%d" % (g0, g1, lift, n), flush=True)


def drop_degenerate(ctx, eps=1e-8):
    """Remove zero-area triangles created where sculpted links overlap, compact the vertex arrays, keep per-triangle UV in step."""
    removed = 0
    for p in ctx.parts:
        V = np.asarray(p["V"], float); T = np.asarray(p["T"], int)
        a = V[T[:, 0]]; cr = np.cross(V[T[:, 1]] - a, V[T[:, 2]] - a); ar = .5 * np.linalg.norm(cr, axis=1)
        bad = ar < eps
        if not bad.any(): continue
        keep = ~bad; T2 = T[keep]; removed += int(bad.sum())
        used = np.unique(T2); remap = -np.ones(len(V), int); remap[used] = np.arange(len(used))
        p["V"] = V[used]; p["T"] = remap[T2]; p["W"] = np.asarray(p["W"], float)[used]
        if p.get("UV") is not None:
            uv = np.asarray(p["UV"]); p["UV"] = uv[keep]
        for k in ("closed", "holes", "multi", "culled", "doubled"):
            p.pop(k, None) if False else None
    print("DROP_DEGENERATE removed", removed, flush=True)


def _refresh_guenevera_manifest():
    """t47: refresh the two guenevera_* manifest entries in place after a rebuild. The t29 writer is
    gone and _rags.update_manifest() only maintains the ancilla_* entries, so the guenevera records
    would keep stale GLB/preview hashes. All t29 descriptive fields are kept verbatim."""
    import hashlib
    mp = os.path.join(kit.ROOT, "docs/blender/immersive_cast_slave_manifest.json")
    m = json.load(open(mp))
    have = {c["id"]: i for i, c in enumerate(m.get("characters", []))}

    def frec(p):
        b = open(os.path.join(kit.ROOT, p), "rb").read()
        return dict(path=p, bytes=len(b), md5=hashlib.md5(b).hexdigest(), sha256=hashlib.sha256(b).hexdigest())

    touched = []
    for cid in ("guenevera", "guenevera_bare"):
        ap = os.path.join(TMPT, cid + "_audit.json")
        if cid not in have or not os.path.exists(ap):
            continue
        rep = json.load(open(ap))
        ent = m["characters"][have[cid]]
        rg, ug = rep["rigged"], rep["unrigged"]
        ent["rigged"] = rg; ent["unrigged"] = ug
        ent["bbox_height_m"] = round(rg["bbox_max"][1] - rg["bbox_min"][1], 4)
        ent["material_slots"] = rg["materials"]; ent["material_slot_count"] = len(rg["materials"])
        ent["joints"] = rep["joints"]; ent["joint_count"] = len(rep["joints"])
        ent["embedded_textures"] = rg["images"]; ent["texture_bytes"] = rep["texture_bytes"]
        ent["weights"] = rep["weights"]; ent["deformation"] = rep["deformation"]
        ent["normals_audit"] = dict(degenerate_triangles=rg["degenerate_triangles"], bad_normals=rg["bad_normals"],
                                     normals_against_face=rg["normals_against_face"], unreferenced_vertices=rg["unreferenced_vertices"],
                                     note=ent.get("normals_audit", {}).get("note", ""))
        ent["geometry_audit"] = dict(open_parts=rep["open_parts"], edge_defects=rep["edge_defects"],
                                     doubled_faces_removed=rep["doubled_faces_removed"], hidden_triangles_removed=rep["hidden_triangles_removed"],
                                     note=ent.get("geometry_audit", {}).get("note", ""))
        ent["checks"] = rep["checks"]; ent["failures"] = rep["failures"]; ent["parts_triangles"] = rep["parts"]
        prev = ent.get("preview", {})
        if prev.get("path"):
            prev.update(frec(prev["path"]))
            ent["preview"] = prev
        touched.append(cid)
    if touched:
        m["generated_utc"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        tmp = mp + ".tmp"
        with open(tmp, "w") as fh: json.dump(m, fh, indent=1)
        os.replace(tmp, mp)
        print("GUENEVERA MANIFEST REFRESHED", touched, flush=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ids = [a for a in argv if not a.startswith("--")]
    if not ids or ids == ["all"]: ids = list(CFG)
    core_only = "--core" in argv
    no_prev = "--no-preview" in argv
    no_def = "--no-deform" in argv
    kit.BRIEF = BRIEF_OUT
    build_brief(core_only=core_only)
    kit.material = my_material
    import immersive_cast_ancilla_rags as _rags   # t38: rag-covered ancilla_* have their own builder module; main() only dispatches
    for cid in ids:
        if cid in _rags.CFG:                       # t38: ancilla_alba / ancilla_oliva / ancilla_umbra / ancilla_bronze (clothed rag rebuild)
            _rags.build_one(cid, preview=(not core_only and not no_prev), deform=(not no_def))
            kit.BRIEF = BRIEF_OUT; kit.material = my_material
            continue
        t0 = time.time()
        bpy.ops.wm.read_homefile(use_empty=True)
        kit._TEX.clear(); _IMG.clear()
        ctx = build_jennifer(cid, core_only=core_only) if cid.startswith("guenevera") else build_core(cid, core_only=core_only)
        if not core_only:
            ACC[cid](ctx)
        if cid.startswith("guenevera"):
            repair_jennifer_weights(ctx)
        elif cid in ("ancilla_alba", "ancilla_umbra", "ancilla_alba_bare", "ancilla_umbra_bare"):
            clean_skin_weights(ctx)
        drop_degenerate(ctx)
        for p in ctx.parts: p["soft"] = True   # smooth-shaded export: beads, links and cloth share vertices
        r = ctx.finish()
        r["deformation"] = {} if no_def else kit.deform_report(cid)
        ap = os.path.join(TMPT, cid + "_audit.json")
        with open(ap, "w") as fh: json.dump(r, fh, indent=1)
        print("BUILT", cid, "tris", r["rigged"]["triangles"], "bytes", r["rigged"]["bytes"], "tex", r["texture_bytes"], "prims", r["rigged"]["primitives"], "FAIL", r["failures"], "t=%.1fs" % (time.time() - t0), flush=True)
        print("BBOX", r["rigged"]["bbox_min"], r["rigged"]["bbox_max"], "bbox_h", r.get("bbox_height_m"), flush=True)
        print("WEIGHTS", r["weights"], flush=True)
        print("IMAGES", [(i["name"], i["bytes"]) for i in r["rigged"]["images"]], flush=True)
        print("PARTS", json.dumps(sorted(r["parts"].items(), key=lambda kv: -kv[1])[:60]), flush=True)
        if r["deformation"]:
            d = r["deformation"]; print("DEFORM", {k: (v.get("p99_stretch"), v.get("max_stretch"), v.get("edges_over_2x"), v.get("triangles_under_10pct_area")) for k, v in d.items()}, flush=True)
        if not core_only and not no_prev:
            kit._TEX.clear(); _IMG.clear(); PBR_MAT.clear()
            out = render_slave(cid)
            print("PREVIEW", out, os.path.getsize(out), flush=True)
    if not core_only and not _rags.STAGE_DIR and "--no-manifest" not in argv:
        _rags.update_manifest()    # t38: refresh the four ancilla_* manifest entries only (other characters kept as written)
        _refresh_guenevera_manifest()   # t47: refresh the two guenevera_* entries after the rag re-drape
    print("SLAVE DONE", flush=True)


if __name__ == "__main__":
    main()
