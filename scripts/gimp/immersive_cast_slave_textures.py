"""Immersive cast — adult complexion skin library v2 "living skin" (GIMP 3.2 batch Python-Fu).

Fixed-seed procedural skin atlas for four adult complexions: warm rosy porcelain alabaster,
warm Mediterranean olive with rose undertone, deep warm chestnut umber and sun-warmed golden
brown bronze. v2 reworks chroma, anatomy zones and micro-detail in place (same 13 rects). No network, no clock,
no image-provider credits. Each of alabaster / olive / umber / bronze is one
1024 px albedo atlas + matching 512 px tangent normal and roughness atlases:

  public/textures/immersive-cast/slaves/ic_slave_<tone>_skin_1024.jpg
  public/textures/immersive-cast/slaves/ic_slave_<tone>_normal_512.jpg
  public/textures/immersive-cast/slaves/ic_slave_<tone>_rough_512.jpg

ATLAS LAYOUT (same pixel rectangles in all three maps; origin top-left):
  row 0   [general_skin 512x256, wrap-repeat]  [cheek_nose 512x256]
  row 1   [underjaw_neck] [wrist_forearm] [shoulders 512x256]
  row 2   [joints_elbow_knee] [lower_abdomen] [hip_stretch] [navel]
  row 3   [areola_nipple] [vulva_labia] [lips] [scar_brand]
Every single-cell zone is 256 x 256. The exact rectangles / normalised UVs are
written to the manifest (atlas.regions) for the Blender builder.

Run from the repo root:
  /Applications/GIMP.app/Contents/MacOS/gimp -n -i -d -f --no-shm \
    --batch-interpreter=python-fu-eval \
    -b "exec(open('scripts/gimp/immersive_cast_slave_textures.py').read())" --quit
"""
import hashlib
import json
import math
import os
import random
import time

ROOT = os.getcwd()
OUT = "public/textures/immersive-cast/slaves/"
SCRIPT = "scripts/gimp/immersive_cast_slave_textures.py"
MANIFEST = "docs/blender/immersive_cast_slave_textures_manifest.json"
N = 1024
HN = 512
TAU = math.pi * 2
BASE_CAP = 900000
NORMAL_CAP = 360000
ROUGH_CAP = 300000
NORMAL_GAIN = 0.85   # applied to per-tone authored strength after percent normalisation
FMT3 = "R'G'B' u8"

TONES = ["alabaster", "olive", "umber", "bronze"]

# Atlas regions in pixels. general_skin is the only repeat-tiling region; every
# other rectangle is a self-contained detail swatch to be UV-mapped onto its zone.
REGIONS = [
    dict(id="general_skin", x=0, y=0, w=512, h=256, repeat=True,
         use="Seamless repeat base skin for limbs, torso, shoulders and neck; flat skin with pores and vellus."),
    dict(id="cheek_nose", x=512, y=0, w=512, h=256, repeat=False,
         use="Front-of-face swatch: soft malar blush, nasal bridge highlight, clustered freckles / moles."),
    dict(id="underjaw_neck", x=0, y=256, w=256, h=256, repeat=False,
         use="Under-jaw and throat: cool cast shadow and faint branching veins."),
    dict(id="wrist_forearm", x=256, y=256, w=256, h=256, repeat=False,
         use="Inner wrist / forearm: faint veins and one soft wrist crease."),
    dict(id="shoulders", x=512, y=256, w=512, h=256, repeat=False,
         use="Both shoulders and clavicles: soft sun warmth, freckle/mole clusters, fine vellus."),
    dict(id="joints_elbow_knee", x=0, y=512, w=256, h=256, repeat=False,
         use="Elbow or knee cap: darker joint pigment, concentric fine creases, rougher bend."),
    dict(id="lower_abdomen", x=256, y=512, w=256, h=256, repeat=False,
         use="Lower abdomen: faint pale silvery stretch marks and downward vellus."),
    dict(id="hip_stretch", x=512, y=512, w=256, h=256, repeat=False,
         use="Hip / flank: curved faint stretch marks, soft warm blush and satin sheen."),
    dict(id="navel", x=768, y=512, w=256, h=256, repeat=False,
         use="Umbilicus: pigmented halo, recessed shadowed funnel and raised soft rim."),
    dict(id="areola_nipple", x=0, y=768, w=256, h=256, repeat=False,
         use="Nipple/areola pigmentation band: soft-edged pigmented disc, Montgomery glands, raised papilla."),
    dict(id="vulva_labia", x=256, y=768, w=256, h=256, repeat=False,
         use="Soft central cleft, deeper mucosal line."),
    dict(id="lips", x=512, y=768, w=256, h=256, repeat=False,
         use="Lips: vermilion bow and fuller lower lip, fine vertical lip lines, satin highlight."),
    dict(id="scar_brand", x=768, y=768, w=256, h=256, repeat=False,
         use="Optional marks: healed diagonal scar upper-left and small raised XII brand lower-right; choose one or neither."),
]

# Tone palettes in sRGB bytes. shadow/mid/high drive the dermal ground; accent
# pigments are mixed at photographic strength, never painted as hard decals.
TONE_DATA = {
    "alabaster": dict(
        seed="ic-slave-alabaster-v2", label="Warm rosy porcelain ivory", lips_k=1.05,
        donor=(.55, .45, .058, .0014),
        shadow=(205, 176, 162), mid=(232, 209, 196), high=(248, 233, 221),
        target=(231, 206, 192),
        blush=(224, 158, 148), blush_a=.42, flush=(234, 150, 142), cap_a=.30, cool_a=.10,
        sheen_gain=.05, dermis=(-3.5, 1.5, 5.0), flow_off=(.13, .21),
        pore=(.080, .80), rough=.50, normal=1.45,
        mole=(108, 78, 62), mole_dark=(84, 58, 46), freckle=(196, 154, 132),
        vein=(142, 170, 192), vein_a=1.0,
        areola=(176, 122, 112), areola_dark=(132, 82, 82), areola_edge=(216, 178, 166), areola_hi=(216, 170, 156),
        labia=(182, 126, 120), labia_dark=(140, 84, 88), mucosa=(204, 148, 144),
        lip=(186, 112, 114), lip_dark=(144, 76, 86), lip_hi=(224, 168, 160), lip_edge=(204, 150, 142),
        joint=(206, 164, 158), joint_a=.40, navel=(196, 152, 138), navel_deep=(118, 76, 72),
        stretch=(250, 233, 223), stretch_a=.55, scar=(251, 228, 218), scar_rim=(198, 146, 140), brand=(170, 118, 106),
        hair_hi=(250, 236, 222), hair_lo=(190, 160, 146), hair_hi_a=.17, hair_lo_a=.11,
        freckles=9, moles=17,
    ),
    "olive": dict(
        seed="ic-slave-olive-v2", label="Warm Mediterranean olive with rose undertone", lips_k=.95,
        donor=(.80, .80, .056, .0016),
        shadow=(130, 98, 82), mid=(172, 140, 118), high=(206, 174, 148),
        target=(170, 136, 112),
        blush=(180, 106, 90), blush_a=.44, flush=(184, 102, 88), cap_a=.34, cool_a=.07,
        sheen_gain=.055, dermis=(3.5, 1.5, -3.0), flow_off=(.37, .08),
        pore=(.090, .86), rough=.47, normal=1.60,
        mole=(74, 48, 36), mole_dark=(56, 34, 26), freckle=(124, 88, 66),
        vein=(126, 138, 128), vein_a=.40,
        areola=(124, 84, 68), areola_dark=(88, 54, 48), areola_edge=(158, 120, 100), areola_hi=(176, 136, 114),
        labia=(122, 78, 66), labia_dark=(88, 52, 48), mucosa=(158, 106, 94),
        lip=(152, 92, 84), lip_dark=(118, 62, 62), lip_hi=(180, 118, 106), lip_edge=(168, 112, 100),
        joint=(140, 108, 88), joint_a=.36, navel=(138, 104, 84), navel_deep=(78, 48, 40),
        stretch=(204, 176, 152), stretch_a=.46, scar=(208, 172, 150), scar_rim=(130, 96, 78), brand=(120, 78, 62),
        hair_hi=(218, 186, 158), hair_lo=(100, 74, 58), hair_hi_a=.28, hair_lo_a=.20,
        freckles=26, moles=15,
    ),
    "umber": dict(
        seed="ic-slave-umber-v2", label="Deep warm chestnut brown", lips_k=1.0,
        donor=(.62, .55, .060, .0015),
        shadow=(98, 68, 50), mid=(142, 100, 76), high=(180, 134, 102),
        target=(138, 98, 74),
        blush=(160, 92, 78), blush_a=.42, flush=(172, 98, 82), cap_a=.30, cool_a=.05,
        sheen_gain=.085, dermis=(5.0, 1.5, -2.0), flow_off=(.61, .44),
        pore=(.078, .80), rough=.42, normal=1.65,
        mole=(68, 40, 28), mole_dark=(48, 29, 20), freckle=(94, 62, 46),
        vein=(112, 84, 76), vein_a=.22,
        areola=(104, 60, 48), areola_dark=(70, 36, 32), areola_edge=(142, 98, 78), areola_hi=(162, 118, 94),
        labia=(102, 58, 50), labia_dark=(68, 34, 32), mucosa=(142, 88, 76),
        lip=(128, 68, 64), lip_dark=(94, 42, 46), lip_hi=(160, 98, 86), lip_edge=(146, 86, 76),
        joint=(116, 78, 60), joint_a=.38, navel=(116, 78, 60), navel_deep=(56, 32, 26),
        stretch=(192, 150, 118), stretch_a=.44, scar=(194, 152, 120), scar_rim=(98, 62, 48), brand=(88, 54, 40),
        hair_hi=(184, 142, 110), hair_lo=(74, 48, 36), hair_hi_a=.28, hair_lo_a=.20,
        freckles=8, moles=13,
    ),
    "bronze": dict(
        seed="ic-slave-bronze-v2", label="Sun-warmed golden brown", lips_k=.95,
        donor=(.72, .68, .058, .0016),
        shadow=(140, 104, 82), mid=(186, 142, 112), high=(224, 180, 142),
        target=(180, 138, 108),
        blush=(190, 116, 96), blush_a=.38, flush=(198, 118, 100), cap_a=.34, cool_a=.05,
        sheen_gain=.065, dermis=(4.0, 1.5, -3.0), flow_off=(.82, .17),
        pore=(.084, .84), rough=.46, normal=1.55,
        mole=(110, 72, 50), mole_dark=(84, 52, 36), freckle=(150, 102, 72),
        vein=(150, 118, 102), vein_a=.25,
        areola=(132, 86, 66), areola_dark=(98, 58, 46), areola_edge=(168, 122, 100), areola_hi=(190, 146, 118),
        labia=(132, 82, 66), labia_dark=(102, 58, 50), mucosa=(176, 116, 96),
        lip=(162, 98, 84), lip_dark=(126, 68, 64), lip_hi=(198, 134, 114), lip_edge=(182, 118, 102),
        joint=(154, 108, 84), joint_a=.30, navel=(146, 102, 78), navel_deep=(88, 52, 40),
        stretch=(228, 188, 156), stretch_a=.42, scar=(232, 190, 158), scar_rim=(142, 94, 70), brand=(136, 88, 66),
        hair_hi=(242, 196, 158), hair_lo=(116, 76, 52), hair_hi_a=.27, hair_lo_a=.19,
        freckles=96, moles=14,
    ),
}


def clamp(v, lo, hi):
    return lo if v < lo else hi if v > hi else v


def clamp8(v):
    return 0 if v < 0 else 255 if v > 255 else int(v + .5)


def sstep(lo, hi, v):
    t = clamp((v - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def mix3(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def ramp3(t, lo, mid, hi):
    t = clamp(t, 0.0, 1.0)
    if t < .5:
        return mix3(lo, mid, t * 2)
    return mix3(mid, hi, (t - .5) * 2)


def plane(rng, k, octaves, w, h):
    """Periodic fractal value noise, square cells, integer lattice periods in x and y."""
    out = [0.0] * (w * h)
    amp, tot = 1.0, 0.0
    kx = max(1, int(round(k * w / 256.0)))
    ky = max(1, int(round(k * h / 256.0)))
    for _ in range(octaves):
        vals = [[rng.random() for _ in range(kx)] for _ in range(ky)]
        ax = []
        for x in range(w):
            f = x * kx / w
            j = int(f)
            u = f - j
            ax.append((j % kx, (j + 1) % kx, u * u * (3 - 2 * u)))
        ay = []
        for y in range(h):
            f = y * ky / h
            j = int(f)
            u = f - j
            ay.append((j % ky, (j + 1) % ky, u * u * (3 - 2 * u)))
        for y in range(h):
            j0, j1, wy = ay[y]
            r0, r1 = vals[j0], vals[j1]
            row = y * w
            for x in range(w):
                i0, i1, ux = ax[x]
                a = r0[i0] + (r0[i1] - r0[i0]) * ux
                b = r1[i0] + (r1[i1] - r1[i0]) * ux
                out[row + x] += amp * (a + (b - a) * wy)
        tot += amp
        amp *= .5
        kx *= 2
        ky *= 2
    return [v / tot for v in out]


def _zscores(arr):
    """Centre and scale a noise plane to zero mean / unit variance so every tile starts on its palette mid-tone."""
    n = len(arr)
    mu = sum(arr) / n
    sd = math.sqrt(sum((v - mu) ** 2 for v in arr) / n) or 1.0
    return [(v - mu) / sd for v in arr]


def _vplane(z):
    return [clamp(.5 + .085 * v, 0.0, 1.0) for v in z]


def make_base(tn, w, h, rng):
    """Living dermal ground: tonal drift, rosy capillary flush islands, cooler venule patches,
    individual pore dots with tiny relief pits, micro-relief and roughness."""
    n = w * h
    zb = _zscores(plane(rng, 4, 3, w, h))
    zm = _zscores(plane(rng, 10, 3, w, h))
    zh = _zscores(plane(rng, 7, 3, w, h))
    zf = _zscores(plane(rng, 50, 2, w, h))
    zp = _zscores(plane(rng, 104, 2, w, h))
    zx = _zscores(plane(rng, 205, 1, w, h))
    zs = _zscores(plane(rng, 7, 3, w, h))
    zc = _zscores(plane(rng, 13, 3, w, h))
    zc2 = _zscores(plane(rng, 29, 2, w, h))
    zc3 = _zscores(plane(rng, 19, 3, w, h))
    R, G, B, H, RG = ([0.0] * n for _ in range(5))
    sh, md, hi = tn["shadow"], tn["mid"], tn["high"]
    dr, dg, db = tn["dermis"]
    fl = tn["flush"]
    ca, cla = tn["cap_a"], tn["cool_a"]
    vn = tn["vein"]
    pg, pscale = tn["pore"]
    rough0 = tn["rough"]
    sg = tn["sheen_gain"]
    for i in range(n):
        b, m, f = zb[i], zm[i], zf[i]
        t = .5 + .040 * b + .028 * m + .005 * f
        r, g, bl = ramp3(t, sh, md, hi)
        # haemoglobin colour drift: warm/cool hue drift
        hw = zh[i]
        r += dr * hw
        g += dg * hw
        bl += db * hw
        # rosy capillary flush islands (subsurface bloom), broken into finer mottled capillaries
        # two coprime low-frequency fields keep the flush from reading as a repeating wallpaper blotch
        cm = sstep(.10, 1.30, .68 * zc[i] + .36 * zc2[i] + .34 * zc3[i] + .22 * m - .15)
        cm2 = sstep(.55, 1.60, zc2[i] + .50 * m + .3 * zc3[i]) * (1 - cm)
        a = ca * (.52 * cm + .26 * cm2)
        if a > .002:
            r += (fl[0] - r) * a
            g += (fl[1] - g) * a
            bl += (fl[2] - bl) * a
        # cooler venule-ward patches where flush is lowest
        cool = sstep(.15, 1.50, -zc[i] - .30 * zc2[i] + .20 * m) * cla
        if cool > .002:
            r += (vn[0] - r) * cool
            g += (vn[1] - g) * cool
            bl += (vn[2] - bl) * cool
        # soft satin lift on micro ridges
        sm = sstep(.50, 1.45, zs[i] + .35 * zf[i])
        sat = sg * (.40 + .60 * sm)
        r += (hi[0] - r) * sat
        g += (hi[1] - g) * sat
        bl += (hi[2] - bl) * sat
        R[i], G[i], B[i] = r, g, bl
        # relief in arbitrary units; height512() percent-normalises at export
        H[i] = .22 * f + .22 * m + .16 * b + .03 * zx[i]
        RG[i] = clamp(rough0 + .060 * m + .055 * f + .030 * zc2[i] - .08 * sg * sm, .16, .86)
    # Micro-detail (pores, fine lines, freckles, vascular grain) is no longer synthetic noise here: it is
    # added per swatch from the photoreal skin donor in donor_apply() (t31).
    return R, G, B, H, RG, dict(broad=_vplane(zb), mid=_vplane(zm), hue=_vplane(zh), fine=_vplane(zf),
                                pores=_vplane(zp), micro=_vplane(zx), sheen=_vplane(zs), cap=_vplane(zc), cap2=_vplane(zc2))


# ------------------------------------------------------------------ photoreal donors (t31)
# Captain-supplied AI photoreal reference plates (provenance docs/art/immersive-cast/photoreal_research.json).
# The skin plate is used ONLY as a high-pass micro-detail donor (pores, fine lines, freckles, vascular
# mottling): its low-frequency tone and lighting gradient are removed so nothing of its olive cast leaks
# into the four palettes. Donors are read inside GIMP; the PIL branch exists only for offline previews.
DONOR_SKIN = "docs/art/immersive-cast/reference/skin_photoreal_olive_1024.jpg"
DONOR_LIPS = "docs/art/immersive-cast/reference/lips_macro_reference.jpg"
DONOR_EYE = "docs/art/immersive-cast/reference/eye_iris_bluegrey_reference.jpg"
_DON = {}


def load_rgb_file(path, w, h):
    full = path if os.path.isabs(path) else os.path.join(ROOT, path)
    if "Gimp" in globals():
        img = Gimp.file_load(Gimp.RunMode.NONINTERACTIVE, Gio.File.new_for_path(full))
        try:
            if (img.get_width(), img.get_height()) != (w, h):
                raise RuntimeError("donor bad dimensions: %s is %sx%s expected %sx%s" % (path, img.get_width(), img.get_height(), w, h))
            return bytes(img.get_layers()[0].get_buffer().get(rect(w, h), 1.0, FMT3, Gegl.AbyssPolicy.NONE))
        finally:
            img.delete()
    from PIL import Image  # offline preview only
    return Image.open(full).convert("RGB").tobytes()


def _box_blur(arr, w, h, r):
    tmp = [0.0] * (w * h)
    for y in range(h):
        row = y * w
        pre = [0.0] * (w + 1)
        acc = 0.0
        for x in range(w):
            acc += arr[row + x]
            pre[x + 1] = acc
        for x in range(w):
            a = x - r
            if a < 0:
                a = 0
            b = x + r + 1
            if b > w:
                b = w
            tmp[row + x] = (pre[b] - pre[a]) / (b - a)
    out = [0.0] * (w * h)
    for x in range(w):
        pre = [0.0] * (h + 1)
        acc = 0.0
        for y in range(h):
            acc += tmp[y * w + x]
            pre[y + 1] = acc
        for y in range(h):
            a = y - r
            if a < 0:
                a = 0
            b = y + r + 1
            if b > h:
                b = h
            out[y * w + x] = (pre[b] - pre[a]) / (b - a)
    return out


def donor_detail():
    """High-pass RGB detail of the 1024 px photoreal skin donor (box radius 20 removes its lighting drift)."""
    if "hp" in _DON:
        return _DON
    w = h = 1024
    raw = load_rgb_file(DONOR_SKIN, w, h)
    n = w * h
    hp = []
    means = []
    for c in range(3):
        arr = [float(raw[i * 3 + c]) for i in range(n)]
        means.append(sum(arr) / n)
        bl = _box_blur(arr, w, h, 20)
        hp.append([a - b for a, b in zip(arr, bl)])
    _DON["hp"] = hp
    _DON["mean"] = means
    return _DON


def _don_idx(x, y, ox, oy, v):
    if v & 1:
        x = 1023 - x
    if v & 2:
        y = 1023 - y
    if v & 4:
        x, y = y, x
    return ((y + oy) & 1023) * 1024 + ((x + ox) & 1023)


def donor_apply(rid, reg, R, G, B, H, RG, tn):
    """Blend the donor's real pore/freckle micro-relief into one swatch, graded to the tone.
    Each swatch gets its own random offset + flip/transpose so the same freckle never lands twice.
    The repeating general_skin swatch crossfades two donor samples exactly one tile-width apart, which
    makes the added detail strictly periodic (no seam) while keeping full detail contrast everywhere."""
    hpR, hpG, hpB = donor_detail()["hp"]
    w, h = reg["w"], reg["h"]
    rng = random.Random("donor|" + tn["name"] + "|" + rid)
    ox, oy, v = rng.randrange(1024), rng.randrange(1024), rng.randrange(8)
    sl, sc, kh, krg = tn["donor"]
    rep = reg["repeat"]
    for y in range(h):
        for x in range(w):
            i = y * w + x
            if rep:
                wx = sstep(0.0, float(w - 1), float(x))
                ia = _don_idx(x, y, ox, oy, v)
                ib = _don_idx(x - w, y, ox, oy, v)
                dr = hpR[ia] + (hpR[ib] - hpR[ia]) * wx
                dg = hpG[ia] + (hpG[ib] - hpG[ia]) * wx
                db = hpB[ia] + (hpB[ib] - hpB[ia]) * wx
            else:
                ia = _don_idx(x, y, ox, oy, v)
                dr, dg, db = hpR[ia], hpG[ia], hpB[ia]
            dl = .2126 * dr + .7152 * dg + .0722 * db
            R[i] += sl * dl + sc * (dr - dl)
            G[i] += sl * dl + sc * (dg - dl)
            B[i] += sl * dl + sc * (db - dl)
            H[i] += kh * dl
            RG[i] += krg * dl
    return ox, oy, v


def donor_border_feather(rid, reg, R, G, B, H, RG, tn):
    """Fade every non-repeating swatch's outer margin into plain donor-textured skin of the tone's own
    target colour, so atlas neighbours never show a rectangular boundary or value step."""
    w, h = reg["w"], reg["h"]
    if reg["repeat"]:
        return
    m = 14
    tg = tn["target"]
    hor = tn["rough"] + .02
    for y in range(h):
        dy = min(y, h - 1 - y)
        for x in range(w):
            dx = min(x, w - 1 - x)
            d = dx if dx < dy else dy
            if d >= m:
                continue
            wgt = sstep(0.0, float(m), float(d))
            # keep the donor microdetail at this pixel so the feathered rim still reads as skin
            i = y * w + x
            k = 1.0 - wgt
            R[i] += (tg[0] - R[i]) * k
            G[i] += (tg[1] - G[i]) * k
            B[i] += (tg[2] - B[i]) * k
            H[i] *= wgt
            RG[i] += (hor - RG[i]) * k


def spot(R, G, B, H, RG, w, h, x, y, r, color, opacity, soft=.55, raise_=0.0, rd=0.0):
    x0, x1 = max(0, int(x - r - 1)), min(w, int(x + r + 2))
    y0, y1 = max(0, int(y - r - 1)), min(h, int(y + r + 2))
    for yy in range(y0, y1):
        for xx in range(x0, x1):
            d = math.hypot(xx + .5 - x, yy + .5 - y) / r
            if d >= 1.0:
                continue
            a = opacity * (1 - sstep(1.0 - soft, 1.0, d))
            i = yy * w + xx
            R[i] += (color[0] - R[i]) * a
            G[i] += (color[1] - G[i]) * a
            B[i] += (color[2] - B[i]) * a
            H[i] += raise_ * a
            RG[i] += rd * a


def add_vellus(R, G, B, H, RG, w, h, rng, tn, flow, count, lrange=(10, 26), wrange=(.5, .95),
               curl=.34, jitter=.30, light_frac=.58, wrap=True, light_a=None, dark_a=None, hpush=.30, agg=.78):
    """Stamp thousands of fine short tapered vellus hairs following a local flow field."""
    signed = [0.0] * (w * h)
    for _ in range(count):
        x = rng.random() * w
        y = rng.random() * h
        ang = flow(x / w, y / h) + rng.gauss(0, jitter)
        # vellus is barely visible: short fine curved hairs, never long scratched fibers
        L = rng.uniform(*lrange) * .52
        wd = rng.uniform(*wrange) * .82
        curv = rng.gauss(0, curl) * 1.7
        sign = 1.0 if rng.random() < light_frac else -1.0
        amp = rng.uniform(.40, 1.0)
        steps = max(5, int(L))
        for q in range(steps):
            t = q / steps
            ang += curv / steps
            x += math.cos(ang)
            y += math.sin(ang)
            env = math.sin(math.pi * (t * .96 + .02)) ** .58
            half = wd * (.28 + .72 * env)
            nx, ny = -math.sin(ang), math.cos(ang)
            reach = int(half * 1.6) + 1
            core = amp * env
            for d in range(-reach, reach + 1):
                prof = math.exp(-(d / (half * .80 + .15)) ** 2)
                if prof < .07:
                    continue
                px = int(x + nx * d)
                py = int(y + ny * d)
                if wrap:
                    px %= w
                    py %= h
                elif px < 0 or px >= w or py < 0 or py >= h:
                    continue
                signed[py * w + px] += sign * core * prof
    hh, hl = tn["hair_hi"], tn["hair_lo"]
    ha = tn["hair_hi_a"] if light_a is None else light_a
    da = tn["hair_lo_a"] if dark_a is None else dark_a
    for i in range(w * h):
        v = math.tanh(signed[i] * agg)
        if v > 0:
            a = ha * v
            R[i] += (hh[0] - R[i]) * a
            G[i] += (hh[1] - G[i]) * a
            B[i] += (hh[2] - B[i]) * a
            H[i] += hpush * v
            RG[i] += .012 * v
        elif v < 0:
            a = da * (-v)
            R[i] += (hl[0] - R[i]) * a
            G[i] += (hl[1] - G[i]) * a
            B[i] += (hl[2] - B[i]) * a
            H[i] += -.06 * v
            RG[i] += .018 * (-v)


def flow_general(u, v):
    return (-.10 + .52 * math.sin(TAU * (v * .95 + .22 * math.sin(TAU * u)))
            + .30 * math.sin(TAU * (u * .85 - v * .25 + .14))
            + .22 * math.cos(TAU * (v * 1.9 + u * .35)))


def flow_face(u, v):
    # vellus leans down and outward from the nasal bridge
    du = (u - .5) * 1.7
    return 1.05 + .75 * math.atan2(du, .55) / 1.5708 + .18 * math.sin(TAU * (v * 1.4 + u * .7))


def flow_down(u, v):
    return 1.15 + .38 * math.sin(TAU * (u * 1.1 + v * .35)) + .18 * math.cos(TAU * (u * 2.4 - v * .6))


def flow_shoulders(u, v):
    return (.28 * math.sin(TAU * (v * 1.15 + .15 * math.sin(TAU * u)))
            + .34 * math.sin(TAU * (u * .72 + v * .45 + .1)) + .08)


def flow_hip(u, v):
    return (.25 + .62 * math.sin(TAU * (v * .85 + .22 * u)) + .24 * math.cos(TAU * (u * 1.2 - v * .3)))


def flow_navel(u, v):
    # whorl of very fine hairs around the umbilicus
    dx, dy = (u - .5) * (2 / 3), v - .52
    return math.atan2(dx, dy) + .25 * math.sin(TAU * (u + v))


def flow_vulva(u, v):
    return 1.2 + .6 * math.sin(TAU * (v * .75 + .15 * math.sin(TAU * u))) + .22 * math.sin(TAU * (u * .9 - v * .2))


# ------------------------------------------------------------------ pigment mark plans
FRECKLE_PLAN = {
    "alabaster": {"cheek_nose": 1, "shoulders": 1},
    "olive": {"cheek_nose": 5, "shoulders": 4},
    "umber": {"cheek_nose": 2, "shoulders": 1},
    "bronze": {"cheek_nose": 12, "shoulders": 20},
}
MOLE_PLAN = {
    "alabaster": {"cheek_nose": 7, "shoulders": 6, "underjaw_neck": 2, "wrist_forearm": 2},
    "olive": {"cheek_nose": 6, "shoulders": 5, "underjaw_neck": 2, "wrist_forearm": 2},
    "umber": {"cheek_nose": 5, "shoulders": 4, "underjaw_neck": 2, "wrist_forearm": 2},
    "bronze": {"cheek_nose": 6, "shoulders": 5, "underjaw_neck": 1, "wrist_forearm": 2},
}


def draw_vein(R, G, B, H, RG, w, h, x, y, ang, length, width, color, alpha,
              bend=0.0, wig=.26, waves=4.6, phase=.0, hum=.04, rd=-.015):
    path = []
    steps = max(8, int(length))
    for q in range(steps):
        t = q / steps
        a = ang + bend * t + wig * math.sin(phase + t * waves)
        x += math.cos(a)
        y += math.sin(a)
        env = math.sin(math.pi * t) ** .52
        wd = max(.32, width * (.30 + .70 * env))
        reach = int(wd * 2.4) + 1
        ca, sa = math.cos(a), math.sin(a)
        for d in range(-reach, reach + 1):
            prof = math.exp(-(d / (wd * .9 + .22)) ** 2)
            if prof < .035:
                continue
            px = int(x - sa * d)
            py = int(y + ca * d)
            if px < 0 or px >= w or py < 0 or py >= h:
                continue
            i = py * w + px
            aa = alpha * prof * (.45 + .55 * env)
            R[i] += (color[0] - R[i]) * aa
            G[i] += (color[1] - G[i]) * aa
            B[i] += (color[2] - B[i]) * aa
            H[i] += hum * prof * env
            RG[i] += rd * prof * env
        path.append((x, y, a, t))
    return path


def draw_stria(R, G, B, H, RG, w, h, x, y, ang, length, width, color, alpha,
               bend=.25, wig=.16, waves=5.0, phase=.0, hum=-.12, rd=.012):
    """One soft, wavy, tapered stretch mark."""
    steps = max(8, int(length))
    for q in range(steps):
        t = q / steps
        a = ang + bend * t + wig * math.sin(phase + t * waves)
        x += math.cos(a)
        y += math.sin(a)
        env = math.sin(math.pi * t) ** .58
        half = max(.28, width * .5 * (.22 + .78 * env))
        reach = int(half * 2.25) + 1
        ca, sa = math.cos(a), math.sin(a)
        for d in range(reach * -1, reach + 1):
            prof = math.exp(-(d / (half * .9 + .17)) ** 2)
            if prof < .035:
                continue
            px = int(x - sa * d)
            py = int(y + ca * d)
            if px < 0 or px >= w or py < 0 or py >= h:
                continue
            i = py * w + px
            aa = alpha * prof * env
            R[i] += (color[0] - R[i]) * aa
            G[i] += (color[1] - G[i]) * aa
            B[i] += (color[2] - B[i]) * aa
            H[i] += hum * aa
            RG[i] += rd * aa


def freckle_cloud(R, G, B, H, RG, w, h, rng, tn, count, centers):
    fac = {"alabaster": .42, "olive": .62, "umber": .45, "bronze": 1.0}[tn["name"]]
    base = tn["freckle"]
    for _ in range(count):
        cx, cy, sx, sy = centers[rng.randrange(len(centers))]
        x = rng.gauss(cx, sx)
        y = rng.gauss(cy, sy)
        if not (8 < x < w - 8 and 8 < y < h - 8):
            continue
        r = .70 + 2.20 * rng.random() ** 2.2
        op = rng.uniform(.16, .42) * fac
        tint = rng.uniform(-14, 12)
        col = (base[0] + tint, base[1] + tint * .72, base[2] + tint * .5)
        spot(R, G, B, H, RG, w, h, x, y, r, col, op, soft=.88, raise_=-.025, rd=.012)
        # irregular cardinal smear makes the freckle less like a perfect dot
        if rng.random() < .72:
            aa = rng.random() * TAU
            spot(R, G, B, H, RG, w, h, x + math.cos(aa) * r * .55, y + math.sin(aa) * r * .55,
                 r * rng.uniform(.45, .75), col, op * .72, soft=.9, raise_=-.015, rd=.008)


def mole_cloud(R, G, B, H, RG, w, h, rng, tn, count, centers):
    for j in range(count):
        cx, cy, sx, sy = centers[j % len(centers)]
        x = clamp(rng.gauss(cx, sx), 10, w - 10)
        y = clamp(rng.gauss(cy, sy), 10, h - 10)
        r = 1.2 + 3.3 * rng.random() ** 2.3
        op = rng.uniform(.54, .80)
        col = mix3(tn["mole"], tn["mole_dark"], rng.random() * .55)
        # soft under-halo, then the darker body, then a pin-point warm centre
        spot(R, G, B, H, RG, w, h, x, y, r * 1.7, col, op * .12, soft=.95, raise_=0.0)
        spot(R, G, B, H, RG, w, h, x, y, r, col, op, soft=.58, raise_=.085 + .035 * r, rd=.015)
        if r > 2.0:
            spot(R, G, B, H, RG, w, h, x - r * .18, y - r * .2, r * .42, tn["mole_dark"],
                 op * .45, soft=.9, raise_=.045, rd=0.0)


# ------------------------------------------------------------------ ROW 0 : seamless general skin
def paint_general(tn):
    w, h = 512, 256
    rng = random.Random(tn["seed"] + "-general")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    add_vellus(R, G, B, H, RG, w, h, rng, tn, flow_general, 5200, lrange=(9, 25), wrange=(.45, .90),
               curl=.36, jitter=.30, hpush=.26)
    return R, G, B, H, RG


# ------------------------------------------------------------------ ROW 0 : front face swatch (cheek / nose)
def paint_cheek_nose(tn):
    w, h = 512, 256
    rng = random.Random(tn["seed"] + "-cheek-nose")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid = F["mid"]
    cheekmask = [0.0] * (w * h)
    for y in range(h):
        for x in range(w):
            i = y * w + x
            # soft malar flush, with one side a little warmer than the other
            ml = 1 - sstep(.05, 1.06, math.sqrt(((x - 96) / 86.0) ** 2 + ((y - 152) / 62.0) ** 2))
            mr = 1 - sstep(.05, 1.06, math.sqrt(((x - 418) / 86.0) ** 2 + ((y - 150) / 62.0) ** 2)) * .86
            cm = max(ml, mr) * (.62 + .38 * sstep(.28, .72, mid[i]))
            cheekmask[i] = max(ml, mr)
            if cm > .004:
                a = tn["blush_a"] * cm
                R[i] += (tn["blush"][0] - R[i]) * a
                G[i] += (tn["blush"][1] - G[i]) * a
                B[i] += (tn["blush"][2] - B[i]) * a
            # nose bridge: a gentle light plane, and shade down each side
            gn = math.exp(-(((x - 256) / 27.0) ** 2 + ((y - 147) / 68.0) ** 2))
            if gn > .01:
                R[i] += (tn["high"][0] - R[i]) * .12 * gn
                G[i] += (tn["high"][1] - G[i]) * .12 * gn
                B[i] += (tn["high"][2] - B[i]) * .12 * gn
                H[i] += .16 * gn
                RG[i] -= .035 * gn
            for sx in (-33, 33):
                gs = math.exp(-(((x - 256 - sx) / 13.0) ** 2 + ((y - 168) / 52.0) ** 2))
                if gs > .01:
                    a = .11 * gs
                    R[i] += (tn["shadow"][0] - R[i]) * a
                    G[i] += (tn["shadow"][1] - G[i]) * a
                    B[i] += (tn["shadow"][2] - B[i]) * a
                    H[i] -= .06 * gs
            # nostril wings: soft shadowed hollows either side of the columella
            for nx in (236, 276):
                q = math.sqrt(((x - nx) / 12.0) ** 2 + ((y - 199) / 6.5) ** 2)
                a = (1 - sstep(.25, 1.05, q)) * .25
                if a > 0.002:
                    dk = mix3(tn["shadow"], (54, 32, 28) if tn["name"] != "alabaster" else (150, 108, 108), .42)
                    R[i] += (dk[0] - R[i]) * a
                    G[i] += (dk[1] - G[i]) * a
                    B[i] += (dk[2] - B[i]) * a
                    H[i] -= .34 * a
                    RG[i] += .08 * a
    add_vellus(R, G, B, H, RG, w, h, rng, tn, flow_face, 3000, lrange=(9, 22), wrange=(.42, .85),
               curl=.32, jitter=.26, hpush=.24, light_a=tn["hair_hi_a"] * .85)
    freckle_cloud(R, G, B, H, RG, w, h, rng, tn, FRECKLE_PLAN[tn["name"]]["cheek_nose"],
                  [(256, 143, 46, 25), (245, 112, 38, 20), (178, 128, 42, 24), (330, 125, 42, 24)])
    mole_cloud(R, G, B, H, RG, w, h, rng, tn, MOLE_PLAN[tn["name"]]["cheek_nose"],
               [(138, 165, 32, 24), (360, 122, 30, 22), (418, 176, 30, 18)])
    return R, G, B, H, RG


# ------------------------------------------------------------------ ROW 1 : under-jaw / throat
def paint_underjaw(tn):
    w = h = 256
    rng = random.Random(tn["seed"] + "-underjaw")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid = F["mid"]
    for y in range(h):
        for x in range(w):
            i = y * w + x
            # cast shadow right under the mandible, cooler than the neck itself
            sh = (1 - sstep(4, 108, y + 16 * math.sin(TAU * (x / w) + .5))) * (.62 + .38 * mid[i])
            if sh > .004:
                cool = mix3(tn["shadow"], tn["vein"], .16 if tn["name"] == "alabaster" else .05)
                a = .30 * sh
                R[i] += (cool[0] - R[i]) * a
                G[i] += (cool[1] - G[i]) * a
                B[i] += (cool[2] - B[i]) * a
            # two very soft tendon light planes
            for tx in (82, 176):
                tg = math.exp(-(((x - tx) / 21.0) ** 2 + ((y - 168) / 74.0) ** 2))
                R[i] += (tn["high"][0] - R[i]) * .055 * tg
                G[i] += (tn["high"][1] - G[i]) * .055 * tg
                B[i] += (tn["high"][2] - B[i]) * .055 * tg
                H[i] += .06 * tg
    v = tn["vein"]
    va = tn["vein_a"]
    p1 = draw_vein(R, G, B, H, RG, w, h, 68, 22, 1.10, 196, 3.0, v, .30 * va, bend=.28, wig=.22, phase=.4)
    draw_vein(R, G, B, H, RG, w, h, *p1[62][:2], p1[62][2] - .75, 86, 1.65, v, .125 * va, bend=-.25, wig=.20, phase=1.6)
    p2 = draw_vein(R, G, B, H, RG, w, h, 164, 12, 1.36, 176, 2.5, v, .24 * va, bend=-.30, wig=.20, phase=2.2)
    draw_vein(R, G, B, H, RG, w, h, *p2[48][:2], p2[48][2] + .55, 72, 1.35, v, .10 * va, bend=.2, wig=.22, phase=.2)
    draw_vein(R, G, B, H, RG, w, h, 30, 130, .78, 100, 1.35, v, .085 * va, bend=.1, wig=.20, phase=3.0)
    add_vellus(R, G, B, H, RG, w, h, rng, tn, flow_down, 1900, lrange=(10, 25), wrange=(.42, .82),
               curl=.34, jitter=.30, wrap=False, hpush=.25)
    mole_cloud(R, G, B, H, RG, w, h, rng, tn, MOLE_PLAN[tn["name"]]["underjaw_neck"],
               [(96, 132, 40, 34), (180, 195, 34, 26)])
    return R, G, B, H, RG


# ------------------------------------------------------------------ ROW 1 : inner wrist / forearm
def paint_wrist(tn):
    w = h = 256
    rng = random.Random(tn["seed"] + "-wrist")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid = F["mid"]
    for y in range(h):
        for x in range(w):
            i = y * w + x
            # faint warm flush low on the wrist
            bm = 1 - sstep(.05, 1.05, math.sqrt(((x - 154) / 86.0) ** 2 + ((y - 188) / 50.0) ** 2))
            bm *= (.55 + .45 * mid[i])
            if bm > .004:
                a = tn["blush_a"] * .34 * bm
                R[i] += (tn["blush"][0] - R[i]) * a
                G[i] += (tn["blush"][1] - G[i]) * a
                B[i] += (tn["blush"][2] - B[i]) * a
            # long soft highlight along the tendon side of the forearm
            g = math.exp(-(((x - 106) / 21.0) ** 2 + ((y - 122) / 90.0) ** 2))
            R[i] += (tn["high"][0] - R[i]) * .055 * g
            G[i] += (tn["high"][1] - G[i]) * .055 * g
            B[i] += (tn["high"][2] - B[i]) * .055 * g
            H[i] += .055 * g
    v = tn["vein"]
    va = tn["vein_a"]
    p1 = draw_vein(R, G, B, H, RG, w, h, 42, 244, -1.04, 214, 2.7, v, .30 * va, bend=.26, wig=.17, phase=.7)
    draw_vein(R, G, B, H, RG, w, h, *p1[92][:2], p1[92][2] + .62, 80, 1.45, v, .12 * va, bend=.12, wig=.16, phase=1.9)
    p2 = draw_vein(R, G, B, H, RG, w, h, 98, 250, -1.17, 182, 2.1, v, .23 * va, bend=.06, wig=.18, phase=2.6)
    draw_vein(R, G, B, H, RG, w, h, *p2[64][:2], p2[64][2] - .58, 68, 1.25, v, .09 * va, bend=-.1, wig=.18, phase=.3)
    # two soft transverse wrist creases, short and broken like real flexure lines
    crease = mix3(tn["shadow"], tn["vein"], .18)
    for k, (sx, sy, ang, ln, ph) in enumerate(((52, 147, .30, 134, .3), (76, 174, .22, 108, 2.1))):
        draw_stria(R, G, B, H, RG, w, h, sx, sy, ang, ln, 2.6, crease,
                   .20 if k == 0 else .14, bend=-.08, wig=.055, waves=6.0, phase=ph, hum=-.22, rd=.03)
    add_vellus(R, G, B, H, RG, w, h, rng, tn, lambda u, v: -1.0 + .30 * math.sin(TAU * (u * .9 + v * .45)) + .14 * math.sin(TAU * (v * 1.5 + .1)),
               1800, lrange=(10, 24), wrange=(.42, .82), curl=.30, jitter=.28, wrap=False, hpush=.24)
    mole_cloud(R, G, B, H, RG, w, h, rng, tn, MOLE_PLAN[tn["name"]]["wrist_forearm"],
               [(88, 112, 29, 30), (170, 190, 32, 24)])
    return R, G, B, H, RG


# ------------------------------------------------------------------ ROW 1 : both shoulders / clavicles
def paint_shoulders(tn):
    w, h = 512, 256
    rng = random.Random(tn["seed"] + "-shoulders")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid = F["mid"]
    for y in range(h):
        for x in range(w):
            i = y * w + x
            # sun-warmed caps over each rounded shoulder
            for cx, cy, rx, ry, st in ((96, 108, 112, 84, 1.0), (414, 106, 112, 84, .90)):
                q = math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
                gm = (1 - sstep(.05, 1.04, q)) * st * (.58 + .42 * mid[i])
                if gm > .004:
                    a = tn["blush_a"] * .36 * gm
                    R[i] += (tn["blush"][0] - R[i]) * a
                    G[i] += (tn["blush"][1] - G[i]) * a
                    B[i] += (tn["blush"][2] - B[i]) * a
                    # satin lift on the crown of the mound
                    hl = math.exp(-(((x - cx) / 66.0) ** 2 + ((y - cy + 14) / 44.0) ** 2))
                    R[i] += (tn["high"][0] - R[i]) * .10 * hl
                    G[i] += (tn["high"][1] - G[i]) * .10 * hl
                    B[i] += (tn["high"][2] - B[i]) * .10 * hl
                    H[i] += .12 * gm
                    RG[i] -= .04 * gm
            # suprasternal hollow (soft, never an outline)
            shd = math.exp(-(((x - 256) / 35.0) ** 2 + ((y - 180) / 52.0) ** 2))
            if shd > .01:
                a = .10 * shd
                R[i] += (tn["shadow"][0] - R[i]) * a
                G[i] += (tn["shadow"][1] - G[i]) * a
                B[i] += (tn["shadow"][2] - B[i]) * a
                H[i] -= .10 * shd
    add_vellus(R, G, B, H, RG, w, h, rng, tn, flow_shoulders, 3300, lrange=(10, 26), wrange=(.46, .9),
               curl=.33, jitter=.28, wrap=False, hpush=.25)
    freckle_cloud(R, G, B, H, RG, w, h, rng, tn, FRECKLE_PLAN[tn["name"]]["shoulders"],
                  [(112, 106, 62, 30), (408, 106, 62, 30), (256, 130, 104, 30)])
    mole_cloud(R, G, B, H, RG, w, h, rng, tn, MOLE_PLAN[tn["name"]]["shoulders"],
               [(118, 124, 46, 26), (402, 98, 42, 26), (278, 146, 70, 24)])
    return R, G, B, H, RG



# ------------------------------------------------------------------ ROW 2 : elbow / knee joint pad
def paint_joints(tn):
    w = h = 256
    rng = random.Random(tn["seed"] + "-joints")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid = F["mid"]
    jc = tn["joint"]
    for y in range(h):
        for x in range(w):
            i = y * w + x
            # pigment gathers over the extensor pad; feather-edge, slightly blotchy
            q = math.sqrt(((x - 128) / 102.0) ** 2 + ((y - 137) / 88.0) ** 2)
            m = (1 - sstep(.20, 1.03, q)) * (.70 + .30 * sstep(.26, .74, mid[i]))
            if m > .004:
                a = tn["joint_a"] * m
                R[i] += (jc[0] - R[i]) * a
                G[i] += (jc[1] - G[i]) * a
                B[i] += (jc[2] - B[i]) * a
                RG[i] += .045 * m
            # the pad has a soft convex swell
            sw = math.exp(-(((x - 128) / 82.0) ** 2 + ((y - 136) / 66.0) ** 2))
            H[i] += .30 * sw
            # five meandering compression folds, longest across the middle
            for k in range(5):
                ky = 137 + (k - 2) * 13.5
                dy = y - (ky + (3.5 + .7 * abs(k - 2)) * math.sin(TAU * x / 168.0 + k * 1.17 + .4))
                ext = 86.0 - abs(k - 2) * 11.0
                ex = (x - 128) / ext
                if abs(ex) < 1.0:
                    env = (1 - ex * ex) ** .62
                    wd = 1.9 + .45 * math.sin(k * 2.1 + x * .031) ** 2
                    prof = math.exp(-(dy / wd) ** 2) * env
                    if prof > .012:
                        a = .36 * prof
                        R[i] += (tn["shadow"][0] * .72 - R[i]) * a
                        G[i] += (tn["shadow"][1] * .72 - G[i]) * a
                        B[i] += (tn["shadow"][2] * .72 - B[i]) * a
                        H[i] -= .58 * prof
                        RG[i] += .035 * prof
            # faint dry highlight riding the top of each fold
            for k in range(4):
                hy = 137 + (k - 1.5) * 13.5 - 5.0
                dy = y - (hy + 3.5 * math.sin(TAU * x / 168.0 + k * 1.3))
                ex = (x - 128) / 82.0
                if abs(ex) < 1.0:
                    prof = math.exp(-(dy / 4.4) ** 2) * (1 - ex * ex) ** .7
                    R[i] += (tn["high"][0] - R[i]) * .11 * prof
                    G[i] += (tn["high"][1] - G[i]) * .11 * prof
                    B[i] += (tn["high"][2] - B[i]) * .11 * prof
    add_vellus(R, G, B, H, RG, w, h, rng, tn,
               lambda u, v: .18 + .54 * math.sin(TAU * (v * .92 + .20 * math.sin(TAU * u)))
               + .20 * math.sin(TAU * (u * 1.05 - v * .3)), 1850, lrange=(9, 23), wrange=(.42, .82),
               curl=.34, jitter=.30, wrap=False, hpush=.24, light_a=tn["hair_hi_a"] * .78, dark_a=tn["hair_lo_a"] * .78)
    return R, G, B, H, RG


# ------------------------------------------------------------------ ROW 2 : lower abdomen (stretch marks)
def paint_lower_abdomen(tn):
    w = h = 256
    rng = random.Random(tn["seed"] + "-abdomen")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid = F["mid"]
    for y in range(h):
        for x in range(w):
            i = y * w + x
            # low warm flush of the hypogastrium, very restrained
            q = math.sqrt(((x - 128) / 112.0) ** 2 + ((y - 185) / 86.0) ** 2)
            gm = (1 - sstep(.05, 1.05, q)) * (.60 + .40 * mid[i])
            if gm > .004:
                a = tn["blush_a"] * .30 * gm
                R[i] += (tn["blush"][0] - R[i]) * a
                G[i] += (tn["blush"][1] - G[i]) * a
                B[i] += (tn["blush"][2] - B[i]) * a
                RG[i] -= .035 * gm
    # silvery striae: two unequal fans at the flanks, one short set low on the midline
    for side in (-1, 1):
        nm = 8 if side < 0 else 7
        for k in range(nm):
            x0 = 128 + side * (20 + 86 * rng.random() ** .85)
            y0 = rng.uniform(138, 235)
            ln = rng.uniform(34, 82)
            ang = -1.38 + rng.uniform(-.22, .22) + side * .025
            wd = rng.uniform(2.2, 4.9)
            al = tn["stretch_a"] * rng.uniform(.52, 1.0)
            draw_stria(R, G, B, H, RG, w, h, x0, y0, ang, ln, wd, tn["stretch"], al,
                       bend=rng.uniform(-.30, .30), wig=rng.uniform(.06, .17), waves=rng.uniform(3.4, 5.6),
                       phase=rng.random() * TAU, hum=-.16, rd=.016)
    for k in range(4):
        x0 = rng.uniform(102, 154)
        y0 = rng.uniform(218, 244)
        draw_stria(R, G, B, H, RG, w, h, x0, y0, -1.57 + rng.uniform(-.12, .12), rng.uniform(24, 46),
                   rng.uniform(2.0, 3.7), tn["stretch"], tn["stretch_a"] * rng.uniform(.50, .86),
                   bend=rng.uniform(-.2, .2), wig=rng.uniform(.05, .12), waves=4.2, phase=rng.random() * TAU,
                   hum=-.12, rd=.014)
    add_vellus(R, G, B, H, RG, w, h, rng, tn,
               lambda u, v: 1.57 + .42 * (u - .5) + .15 * math.sin(TAU * (v * 1.4 + u * .3)),
               1950, lrange=(9, 23), wrange=(.42, .82), curl=.32, jitter=.27, wrap=False, hpush=.24,
               light_a=tn["hair_hi_a"] * .80, dark_a=tn["hair_lo_a"] * .80)
    return R, G, B, H, RG


# ------------------------------------------------------------------ ROW 2 : hip / flank (stretch marks)
def paint_hip(tn):
    w = h = 256
    rng = random.Random(tn["seed"] + "-hip")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid = F["mid"]
    for y in range(h):
        for x in range(w):
            i = y * w + x
            # soft rounded hip warmth, full across the flank
            gm = math.exp(-(((x - 140) / 112.0) ** 2 + ((y - 142) / 98.0) ** 2))
            gm *= (.58 + .42 * mid[i])
            if gm > .006:
                a = tn["blush_a"] * .36 * gm
                R[i] += (tn["blush"][0] - R[i]) * a
                G[i] += (tn["blush"][1] - G[i]) * a
                B[i] += (tn["blush"][2] - B[i]) * a
                RG[i] -= .04 * gm
            # satin light skimming the upper-left curve of the hip
            hl = math.exp(-(((x - 86) / 56.0) ** 2 + ((y - 90) / 50.0) ** 2))
            R[i] += (tn["high"][0] - R[i]) * .11 * hl
            G[i] += (tn["high"][1] - G[i]) * .11 * hl
            B[i] += (tn["high"][2] - B[i]) * .11 * hl
            H[i] += .10 * hl
            RG[i] -= .04 * hl
    # curved striae fanning over the hip, following its contour
    for k in range(13):
        x0 = rng.uniform(22, 166)
        y0 = rng.uniform(146, 242)
        ang = rng.uniform(-.94, -.28)
        ln = rng.uniform(36, 88)
        wd = rng.uniform(2.2, 5.1)
        draw_stria(R, G, B, H, RG, w, h, x0, y0, ang, ln, wd, tn["stretch"],
                   tn["stretch_a"] * rng.uniform(.48, 1.0), bend=rng.uniform(-.42, .36),
                   wig=rng.uniform(.08, .20), waves=rng.uniform(3.4, 5.6), phase=rng.random() * TAU,
                   hum=-.16, rd=.016)
    for k in range(4):
        x0 = rng.uniform(144, 212)
        y0 = rng.uniform(184, 230)
        draw_stria(R, G, B, H, RG, w, h, x0, y0, rng.uniform(-.55, -.12), rng.uniform(24, 48),
                   rng.uniform(1.9, 3.5), tn["stretch"], tn["stretch_a"] * rng.uniform(.45, .78),
                   bend=rng.uniform(-.25, .25), wig=rng.uniform(.06, .14), waves=4.2, phase=rng.random() * TAU,
                   hum=-.11, rd=.012)
    add_vellus(R, G, B, H, RG, w, h, rng, tn, flow_hip, 1950, lrange=(10, 24), wrange=(.42, .84),
               curl=.32, jitter=.28, wrap=False, hpush=.25, light_a=tn["hair_hi_a"] * .82,
               dark_a=tn["hair_lo_a"] * .82)
    return R, G, B, H, RG


# ------------------------------------------------------------------ ROW 2 : navel (pigmented halo + recessed funnel)
def paint_navel(tn):
    w = h = 256
    rng = random.Random(tn["seed"] + "-navel")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid = F["mid"]
    cx, cy = 128.0, 130.0
    ncol = tn["navel"]
    deep = tn["navel_deep"]
    deeper = mix3(deep, tn["shadow"], .45)
    for y in range(h):
        for x in range(w):
            i = y * w + x
            dx, dy = x + .5 - cx, y + .5 - cy
            ang = math.atan2(dy / 1.20, dx)
            rr = math.sqrt(dx * dx + (dy / 1.20) ** 2)
            # broad irregular peri-umbilical pigment ring
            wob = (1 + .045 * math.sin(3 * ang + .6) + .075 * (mid[i] - .5) * 2
                   + .10 * (F["cap"][i] - .5) * 2 + .05 * (F["cap2"][i] - .5) * 2)
            rho = rr / 49.5 * wob
            halo = 1 - sstep(.50, 1.06, rho)
            if halo > .003:
                hm = halo * (.64 + .36 * sstep(.24, .74, mid[i]))
                a = .48 * hm
                R[i] += (ncol[0] - R[i]) * a
                G[i] += (ncol[1] - G[i]) * a
                B[i] += (ncol[2] - B[i]) * a
                RG[i] += .025 * hm
            # soft raised rim just outside the funnel (light on upper-left)
            rq = math.sqrt((dx / 27.0) ** 2 + ((dy + 1) / 33.0) ** 2)
            rim = math.exp(-((rq - 1.02) / .16) ** 2)
            lit = .50 + .50 * max(0.0, (-dx * .55 - dy * .84) / (math.sqrt(dx * dx + dy * dy) + 1e-6))
            R[i] += (tn["high"][0] - R[i]) * .19 * rim * lit
            G[i] += (tn["high"][1] - G[i]) * .19 * rim * lit
            B[i] += (tn["high"][2] - B[i]) * .19 * rim * lit
            H[i] += .20 * rim * lit
            # recessed funnel (vertical oval), noisy puckered edge
            wob2 = 1 + .055 * math.sin(4 * ang + 1.1) + .10 * (mid[i] - .5)
            rrin = math.sqrt((dx / 15.5) ** 2 + ((dy + 1.0) / 19.5) ** 2) * wob2
            depth = 1 - sstep(.38, 1.16, rrin)
            if depth > .003:
                a = .88 * depth
                R[i] += (deep[0] - R[i]) * a
                G[i] += (deep[1] - G[i]) * a
                B[i] += (deep[2] - B[i]) * a
                H[i] -= 1.30 * depth
                RG[i] += .075 * depth
                # soft bounce light on the right-hand wall of the funnel
                wall = sstep(1.5, 10.5, dx) * sstep(.20, .62, rrin) * (1 - sstep(.82, 1.12, rrin))
                if wall > .004:
                    tgt = mix3(deep, ncol, .58)
                    a2 = .36 * wall * depth
                    R[i] += (tgt[0] - R[i]) * a2
                    G[i] += (tgt[1] - G[i]) * a2
                    B[i] += (tgt[2] - B[i]) * a2
                    H[i] += .12 * a2
            # tight dark umbilical slit in the floor of the funnel
            slit = math.exp(-(((dx - 1.1 * math.sin(dy * .24 + .3)) / 2.9) ** 2 + ((dy - .5) / 8.4) ** 2))
            if slit > .004:
                a = .58 * slit
                R[i] += (deeper[0] - R[i]) * a
                G[i] += (deeper[1] - G[i]) * a
                B[i] += (deeper[2] - B[i]) * a
                H[i] -= .42 * slit
                RG[i] += .04 * slit
            # superior hood: the skin above the cavity overhangs and occludes its top wall
            hoodd = math.exp(-((dx / 21.0) ** 2 + ((dy + 26.0) / 9.5) ** 2))
            if hoodd > .006:
                a = .46 * hoodd * (.7 + .3 * mid[i])
                R[i] += (deeper[0] - R[i]) * a
                G[i] += (deeper[1] - G[i]) * a
                B[i] += (deeper[2] - B[i]) * a
                H[i] -= .40 * hoodd
            # two short, asymmetric tension folds pulling down from the lower rim (not rings)
            for (sxu, syu, aln, sgn) in ((-7.0, 31.0, .72, 1.0), (9.0, 24.0, .56, -1.0)):
                ddx, ddy = dx - sxu, dy - syu
                if ddy < -4 or ddy > 46:
                    continue
                fx = sxu + sgn * (.30 * ddy + .010 * ddy * ddy)
                fold = math.exp(-((dx - fx) / 2.0) ** 2) * math.sin(math.pi * clamp((ddy + 2.0) / 40.0, 0, 1)) ** .8 * aln
                if fold > .01:
                    a = .22 * fold * (.6 + .4 * mid[i])
                    R[i] += (tn["shadow"][0] - R[i]) * a
                    G[i] += (tn["shadow"][1] - G[i]) * a
                    B[i] += (tn["shadow"][2] - B[i]) * a
                    H[i] -= .17 * fold
    # a few very fine vellus hairs turning around the rim
    add_vellus(R, G, B, H, RG, w, h, rng, tn, flow_navel, 780, lrange=(8, 19), wrange=(.4, .78),
               curl=.30, jitter=.32, wrap=False, hpush=.2, light_a=tn["hair_hi_a"] * .78,
               dark_a=tn["hair_lo_a"] * .78)
    # vertical crease: a soft groove descending from the rim (linea alba), with a faint lit flank
    for y in range(h):
        yy = y + .5
        env = sstep(136.0, 158.0, yy) * (1 - sstep(188.0, 224.0, yy)) + .40 * (1 - sstep(74.0, 104.0, yy))
        if env < .01:
            continue
        # the midline is only a shallow soft shading, wavering and fading with the dermal noise
        cxv = cx + 2.2 * math.sin(yy * .047 + .4) + .9 * math.sin(yy * .16)
        for x in range(114, 142):
            i = y * w + x
            dxx = x + .5 - cxv
            g = math.exp(-(dxx / 2.5) ** 2) * env * (.42 + .58 * sstep(.25, .75, mid[i]))
            if g > .008:
                a = .17 * g
                R[i] += (deeper[0] - R[i]) * a
                G[i] += (deeper[1] - G[i]) * a
                B[i] += (deeper[2] - B[i]) * a
                H[i] -= .13 * g
                RG[i] += .015 * g
            hl = math.exp(-((dxx - 3.4) / 2.2) ** 2) * env * (.5 + .5 * mid[i])
            if hl > .03:
                R[i] += (tn["high"][0] - R[i]) * .06 * hl
                G[i] += (tn["high"][1] - G[i]) * .06 * hl
                B[i] += (tn["high"][2] - B[i]) * .06 * hl
                H[i] += .018 * hl
    return R, G, B, H, RG



# ------------------------------------------------------------------ ROW 3 : areola / nipple
def _paint_areola_procedural(tn):
    """Nipple / areola: ragged melanin frontier dissolving into skin, mottled areolar pigment,
    darker peripapillary zone, radial furrows, Montgomery glands of varied size and a soft papilla dome."""
    w = h = 256
    rng = random.Random(tn["seed"] + "-areola")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid, cap, cap2, fine = F["mid"], F["cap"], F["cap2"], F["fine"]
    cx, cy, R0 = 128.0, 130.0, 60.0
    are, dark, edge, hi = tn["areola"], tn["areola_dark"], tn["areola_edge"], tn["areola_hi"]
    for y in range(h):
        for x in range(w):
            i = y * w + x
            dx, dy = x + .5 - cx, y + .5 - cy
            ang = math.atan2(dy, dx)
            r = math.sqrt(dx * dx + (dy / 1.03) ** 2)
            # ragged pigment frontier: angular harmonics broken by dermal noise (no circle outline)
            wob = (1 + .045 * math.sin(3 * ang + .8) + .028 * math.sin(5 * ang + 2.1) + .014 * math.sin(11 * ang + .3)
                   + .075 * (cap[i] - .5) * 2 + .10 * (cap2[i] - .5) * 2 + .035 * (mid[i] - .5) * 2)
            rho = r / R0 * wob
            # pigment density: dense centre, dissolving gradually into surrounding skin
            disc = 1 - sstep(.62, 1.13, rho + .05 * (fine[i] - .5) * 2)
            if disc > .0015:
                tgt = mix3(are, edge, .62 * sstep(.50, 1.02, rho))
                blot = sstep(.42, .72, cap2[i] + .35 * (mid[i] - .5))
                tgt = mix3(tgt, dark, .34 * blot * (1 - sstep(.70, 1.05, rho)))
                ring = math.exp(-((rho - .30) / .22) ** 2)
                tgt = mix3(tgt, dark, .42 * ring)
                mott = .82 + .30 * sstep(.25, .75, mid[i]) + .12 * sstep(.3, .7, cap[i])
                a = clamp(.95 * disc * mott, 0, .97)
                R[i] += (tgt[0] - R[i]) * a
                G[i] += (tgt[1] - G[i]) * a
                B[i] += (tgt[2] - B[i]) * a
                RG[i] -= .045 * disc
                # radial furrows around the areola, warped and fading at the border
                rid = math.cos(ang * 31 + 2.6 * math.sin(rho * 5.4 + .35) + 1.5 * math.sin(ang * 2 + rho * 3.1)) * sstep(.28, .40, rho) * (1 - sstep(.74, .98, rho))
                rid2 = math.cos(ang * 17 + 2.0 * math.sin(rho * 4.2 + 1.3)) * sstep(.36, .50, rho) * (1 - sstep(.70, .95, rho))
                rd_ = .62 * rid + .38 * rid2
                if disc > .05:
                    sh = 1.0 + .030 * rd_ * disc * (.45 + .55 * mid[i])
                    R[i] *= sh
                    G[i] *= sh
                    B[i] *= sh
                    H[i] += .030 * rd_ * disc
                    RG[i] += .010 * rd_ * disc
            # papilla: softly raised dome, deeper pigmentation, warm sheen upper-left
            wobp = 1 + .028 * math.sin(2 * ang + .5) + .055 * (mid[i] - .5)
            rp = math.sqrt((dx / 21.0) ** 2 + (dy / 23.6) ** 2) * wobp
            if rp < 1.16:
                pap = 1 - sstep(.72, 1.10, rp)
                dome = math.sqrt(max(0.0, 1 - (min(1.0, rp / 1.14)) ** 2))
                if pap > .003:
                    tgt = mix3(are, dark, .88)
                    tgt = mix3(tgt, hi, .22 * sstep(.2, .8, rp))
                    a = .80 * pap
                    R[i] += (tgt[0] - R[i]) * a
                    G[i] += (tgt[1] - G[i]) * a
                    B[i] += (tgt[2] - B[i]) * a
                    fl = max(0.0, (dx * .48 + dy * .88) / (math.sqrt(dx * dx + dy * dy) + 1e-6))
                    sh = sstep(.25, 1.08, rp) * fl
                    a2 = .26 * sh * pap
                    R[i] += (dark[0] * .72 - R[i]) * a2
                    G[i] += (dark[1] * .72 - G[i]) * a2
                    B[i] += (dark[2] * .72 - B[i]) * a2
                    hl = math.exp(-(((dx + 6.0) / 6.4) ** 2 + ((dy + 7.0) / 8.0) ** 2))
                    a3 = .38 * hl * pap
                    R[i] += (hi[0] + 18 - R[i]) * a3
                    G[i] += (hi[1] + 16 - G[i]) * a3
                    B[i] += (hi[2] + 14 - B[i]) * a3
                    H[i] += 1.08 * dome
                    RG[i] -= .10 * pap
                    dim = math.exp(-((dx / 1.9) ** 2 + ((dy - .6) / 3.7) ** 2))
                    a4 = .40 * dim * pap
                    R[i] += (dark[0] * .80 - R[i]) * a4
                    G[i] += (dark[1] * .80 - G[i]) * a4
                    B[i] += (dark[2] * .80 - B[i]) * a4
                    H[i] -= .18 * dim * pap
                rr_ = math.exp(-((rp - 1.13) / .105) ** 2)
                if rr_ > .01:
                    a5 = .19 * rr_ * disc
                    R[i] += (dark[0] - R[i]) * a5
                    G[i] += (dark[1] - G[i]) * a5
                    B[i] += (dark[2] - B[i]) * a5
                    H[i] -= .07 * rr_
    # Montgomery glands: scattered irregular pale bumps of varied size, each with a soft shadowed halo
    for k in range(17):
        aa = k * 2.39996 + rng.uniform(-.24, .24)
        rr = (.37 + .54 * rng.random()) * R0
        gx = cx + math.cos(aa) * rr
        gy = cy + math.sin(aa) * rr * 1.03
        rad = rng.uniform(1.5, 3.6)
        op = rng.uniform(.24, .52)
        col = mix3(hi, mix3(are, edge, .60), rng.uniform(.08, .30))
        spot(R, G, B, H, RG, w, h, gx + rad * .3, gy + rad * .35, rad * 1.9, mix3(are, dark, .5), .17 * op, soft=.92, raise_=-.02, rd=.02)
        spot(R, G, B, H, RG, w, h, gx, gy, rad, col, op, soft=.80, raise_=.20 * op + .06, rd=-.02 * op)
    return R, G, B, H, RG


# ------------------------------------------------------------------ ROW 3 : vulva / labia
def _paint_vulva_procedural(tn):
    """Vulva / labia: paired labia majora swellings painted as a soft pigment-and-form gradient that
    dissolves into surrounding skin; asymmetric mucosal folds, wandering cleft, fine creases, prepuce."""
    w = h = 256
    rng = random.Random(tn["seed"] + "-vulva")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid, cap, fine = F["mid"], F["cap"], F["fine"]
    add_vellus(R, G, B, H, RG, w, h, rng, tn, flow_vulva, 900, lrange=(9, 22), wrange=(.40, .80),
               curl=.34, jitter=.30, wrap=False, hpush=.22, light_a=tn["hair_hi_a"] * .66, dark_a=tn["hair_lo_a"] * .66)
    lab, dark, muc = tn["labia"], tn["labia_dark"], tn["mucosa"]
    hi = tn["lip_hi"]
    warm = mix3(lab, tn["blush"], .30)
    for y in range(h):
        for x in range(w):
            i = y * w + x
            dy = y + .5 - 130.0
            v = dy / 88.0
            if abs(v) >= 1.08:
                continue
            # the pudendal curve leans gently; the two sides differ slightly (asymmetry)
            xc = 128.0 + 3.8 * math.sin(dy * .046 + .4) + 1.5 * math.sin((y + .5) * .14) + .8 * math.sin(dy * .03)
            dx = x + .5 - xc
            swellv = max(0.0, 1 - abs(v / 1.06) ** 2.3) ** .60
            hw = 52.0 * swellv * (1.0 - .060 * sstep(0.0, 35.0, dx))
            if hw <= 3.0:
                continue
            q = abs(dx) / hw
            # pigment envelope: fades over a wide band so the swelling melts into the thigh/abdomen skin
            outer = 1 - sstep(.52, 1.24, q + .06 * (fine[i] - .5) * 2)
            if outer <= .003 or swellv <= .002:
                continue
            ridgeL = math.exp(-((dx + 15.5) / 22.0) ** 2)
            ridgeR = .93 * math.exp(-((dx - 16.5) / 21.0) ** 2)
            swell = (ridgeL + ridgeR) * swellv ** .30
            mm = .55 + .45 * sstep(.20, .78, mid[i])
            pig = outer * swellv ** .22
            rim = sstep(.52, 1.05, q)
            tgt = mix3(warm, lab, .55 + .25 * sstep(.3, .8, cap[i]))
            tgt = mix3(tgt, dark, .26 * rim + .12 * rim * sstep(.5, .7, fine[i]))
            a = .60 * pig * mm
            R[i] += (tgt[0] - R[i]) * a
            G[i] += (tgt[1] - G[i]) * a
            B[i] += (tgt[2] - B[i]) * a
            # rounded form: lift and shade the two swellings
            H[i] += .40 * swell
            RG[i] -= .035 * swell
            hl = swell * sstep(-26.0, -4.0, dx) * (1 - sstep(-4.0, 4.0, dx)) if dx < 0 else .92 * swell * sstep(4.0, 26.0, dx)
            R[i] += (hi[0] - R[i]) * .14 * hl
            G[i] += (hi[1] - G[i]) * .14 * hl
            B[i] += (hi[2] - B[i]) * .14 * hl
            H[i] += .10 * hl
            RG[i] -= .045 * hl
            # supple longitudinal rugae on the outer lips: broad, irregular, never a lattice
            fmask = sstep(11.0, 22.0, abs(dx)) * outer * swellv * (1 - sstep(.62, .98, abs(v)))
            if fmask > .004:
                wr = math.sin(dx * .70 + 1.9 * math.sin(dy * .061 + dx * .026) + .9 + 2.2 * (cap[i] - .5))
                wr2 = math.sin(dx * .39 - dy * .17 + 2.1 * math.sin(dy * .043 + .3) + .2)
                fm = (.58 * wr + .42 * wr2) * fmask * (.52 + .48 * mid[i])
                fac = 1.0 + .030 * fm
                R[i] *= fac
                G[i] *= fac
                B[i] *= fac
                H[i] += .042 * fm
                RG[i] += .008 * fm
            # inner mucosal folds hugging the cleft: warmer, wetter, asymmetric
            vm = swellv ** .34
            if dx < 0:
                # left labium minus: fuller, more undulating fold
                cen = 9.4 + 1.3 * math.sin(dy * .112 + .4) + .6 * math.sin(dy * .29 + 1.1)
                sig = 4.9
            else:
                # right fold is thinner and sits a little closer to the cleft (natural asymmetry)
                cen = 7.0 + .9 * math.sin(dy * .097 + 1.9) + .4 * math.sin(dy * .26)
                sig = 3.6
            cen += .45 * (fine[i] - .5) * 2
            inner = math.exp(-((abs(dx) - cen) / sig) ** 2) * vm * (1 - sstep(.78, .98, abs(v)))
            if inner > .006:
                tgt = mix3(muc, lab, .16 * sstep(.55, .95, abs(v)))
                a = .56 * inner * (.72 + .28 * mid[i])
                R[i] += (tgt[0] - R[i]) * a
                G[i] += (tgt[1] - G[i]) * a
                B[i] += (tgt[2] - B[i]) * a
                H[i] += .22 * inner
                RG[i] -= .085 * inner
                hly = sstep(108, 138, y + .5) * (1 - sstep(160, 192, y + .5))
                hl2 = math.exp(-((abs(dx) - cen + (1.8 if dx < 0 else -1.2)) / 1.8) ** 2) * vm * hly
                R[i] += (hi[0] - R[i]) * .20 * hl2
                G[i] += (hi[1] - G[i]) * .20 * hl2
                B[i] += (hi[2] - B[i]) * .20 * hl2
                H[i] += .035 * hl2
            # pudendal cleft: soft, slightly wandering darker groove between the folds
            cw = 3.2 + 2.0 * swellv
            dg = dx - 1.7 * math.sin(dy * .09 + .3) * swellv
            groove = math.exp(-(dg / cw) ** 2) * (1 - sstep(.78, 1.0, abs(v)))
            if groove > .004:
                a = .66 * groove * (.80 + .20 * mid[i])
                tgt = mix3(dark, (30, 16, 14) if tn["name"] not in ("alabaster",) else (118, 74, 72), .22)
                R[i] += (tgt[0] - R[i]) * a
                G[i] += (tgt[1] - G[i]) * a
                B[i] += (tgt[2] - B[i]) * a
                H[i] -= .62 * groove
                RG[i] -= .02 * groove
            # clitoral hood / prepuce: soft raised fold at the top of the cleft, blending upward
            hood = math.exp(-((dx / 10.5) ** 2 + ((y + .5 - 96.0) / 19.0) ** 2))
            if hood > .006:
                tgt = mix3(tn["lip"], lab, .52)
                a = .30 * hood * (.72 + .28 * mid[i])
                R[i] += (tgt[0] - R[i]) * a
                G[i] += (tgt[1] - G[i]) * a
                B[i] += (tgt[2] - B[i]) * a
                H[i] += .46 * hood
                RG[i] -= .055 * hood
                hc = math.exp(-((dx / 1.6) ** 2 + ((y + .5 - 90.0) / 11.0) ** 2))
                a2 = .34 * hc
                R[i] += (dark[0] - R[i]) * a2
                G[i] += (dark[1] - G[i]) * a2
                B[i] += (dark[2] - B[i]) * a2
                H[i] -= .16 * hc
            # very soft, irregular micro-creases along the inner swellings; no cross-hatch mesh
            wrm = math.sin(dy * .67 + 2.3 * math.sin(dx * .075 + .7) + 1.2 * math.sin(dy * .041)) * sstep(3.5, 10.0, abs(dx)) * (1 - sstep(21.0, 30.0, abs(dx)))
            if abs(wrm) > .02:
                fmask2 = vm * outer * (.45 + .55 * mid[i])
                fac = 1.0 + .015 * wrm * fmask2
                R[i] *= fac
                G[i] *= fac
                B[i] *= fac
                H[i] += .018 * wrm * fmask2
    return R, G, B, H, RG


# ------------------------------------------------------------------ ROW 3 : lips (Cupid's bow, fuller lower lip)
def _paint_lips_procedural(tn):
    """Lips: soft vermilion border that dissolves into skin, asymmetric cupid bow and fuller lower lip,
    radiating lip creases of two scales, fading corners and restrained satin sheen."""
    w = h = 256
    rng = random.Random(tn["seed"] + "-lips")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid, cap, fine = F["mid"], F["cap"], F["fine"]
    lip, lipd, liph, lipe = tn["lip"], tn["lip_dark"], tn["lip_hi"], tn["lip_edge"]
    for y in range(h):
        yy = y + .5
        for x in range(w):
            i = y * w + x
            t = (x + .5 - 128.0) / 88.0
            at = abs(t)
            if at >= 1.02:
                continue
            ym = 134.0 + 2.4 * at ** 1.7 + .8 * math.sin((x + .5) * .055)
            shape = max(0.0, 1.0 - at ** 1.24)
            n1 = (mid[i] - .5) * 2
            n2 = (fine[i] - .5) * 2
            wobu = .90 + .22 * sstep(.2, .8, mid[i]) + .08 * n2
            wobstruct = .90 + .20 * sstep(.30, .70, mid[i] + .25 * math.sin(x * .11 + y * .07))
            # natural asymmetry: left side of the upper lip is slightly fuller
            asym = 1 + .05 * math.tanh((t + .25) * 2.5)
            tu = 24.6 * shape * asym * (1 - .30 * math.exp(-(t / .14) ** 2)) * (1 + .15 * math.exp(-((at - .25) / .11) ** 2)) * wobu
            tl = 31.5 * max(0.0, 1.0 - at ** 1.80) ** .84 * wobstruct * (1 + .04 * math.exp(-((at - .22) / .2) ** 2))
            endfade = (1 - sstep(.78, 1.015, at)) ** 1.25
            # ragged vermilion border: real lips have no drawn outline
            top = ym - tu + 1.6 * n1 + .7 * n2
            bot = ym + tl - 1.2 * n1
            du = yy - top
            dl = bot - yy
            mu = sstep(-3.4, 6.8, du) * (1 - sstep(-1.4, 2.4, yy - ym)) * endfade
            ml = sstep(-2.6, 2.6, yy - ym) * sstep(-3.4, 7.4, dl) * endfade
            mu = max(0.0, mu) * (.62 + .38 * shape)
            ml = max(0.0, ml) * (.56 + .44 * shape)
            sw = mu + ml
            if sw <= .004:
                continue
            col_u = col_l = None
            if mu > .002:
                dep = clamp(du / max(tu, 1e-6), 0.0, 1.0)
                col_u = mix3(lipe, lip, sstep(.0, .42, dep))
                col_u = mix3(col_u, lipd, .20 * sstep(.56, 1.0, dep))
                hlu = math.exp(-((t / .42) ** 2 + ((yy - (ym - tu * .52)) / (tu * .30 + 1.2)) ** 2))
                col_u = mix3(col_u, liph, .22 * hlu)
            if ml > .002:
                dep = clamp(dl / max(tl, 1e-6), 0.0, 1.0)
                col_l = mix3(lip, lipe, .36 * (1 - sstep(.0, .34, dep)))
                hll = math.exp(-((t / .55) ** 2 + ((yy - (ym + tl * .44)) / (tl * .27 + 1.2)) ** 2))
                col_l = mix3(col_l, liph, .52 * hll)
            if col_u is None:
                tgt = col_l
            elif col_l is None:
                tgt = col_u
            else:
                wu = mu / sw
                wl = ml / sw
                tgt = (col_u[0] * wu + col_l[0] * wl, col_u[1] * wu + col_l[1] * wl, col_u[2] * wu + col_l[2] * wl)
            # pigment mottling: lips are never a flat fill
            mot = .92 + .16 * sstep(.25, .75, cap[i]) + .08 * n2
            tgt = (tgt[0] * mot, tgt[1] * mot, tgt[2] * mot)
            lm = min(1.0, sw)
            # radiating lip creases: two wavering scales, waisted, irregular, low contrast
            ph = TAU * (x + 2.4 * math.sin(y * .092 + x * .021)) / 6.6 + 1.5 * math.sin(TAU * y / 59.0 + .3)
            groove = (.5 + .5 * math.cos(ph)) ** 3
            ph2 = TAU * (x + 1.7 * math.sin(y * .13 + x * .05)) / 3.9 + 2.0 * math.sin(TAU * y / 41.0 + .7)
            groove2 = (.5 + .5 * math.cos(ph2)) ** 4
            g = (.62 * groove + .38 * groove2) * lm * (.36 + .64 * math.exp(-(t / .72) ** 2)) * (.60 + .40 * mid[i])
            fac = 1.0 - .068 * g
            tgt = (tgt[0] * fac, tgt[1] * fac, tgt[2] * fac)
            # soft dark mouth line where the lips meet, tucked away at both corners
            lw = 1.25 + 1.05 * (.5 + .5 * math.sin(x * .043 + 1.1 + 1.6 * math.sin(x * .017)))
            yline = ym + .55 * math.sin(x * .085 + .6)
            line = math.exp(-((yy - yline) / lw) ** 2) * endfade * (.62 + .38 * mid[i]) * (1 - sstep(.82, .995, at))
            tgt = mix3(tgt, lipd, .34 * line)
            a = .84 * lm + .04 * line
            R[i] += (tgt[0] - R[i]) * a
            G[i] += (tgt[1] - G[i]) * a
            B[i] += (tgt[2] - B[i]) * a
            H[i] += (.24 * mu + .32 * ml) - .075 * g - .27 * line
            RG[i] -= .085 * lm + .02 * g
            # restrained satin sheen across the fullest part of the lower lip
            sp = math.exp(-((t / .30) ** 2 + ((yy - (ym + tl * .43 + .4)) / (tl * .20 + 1.3)) ** 2))
            R[i] += 14.0 * sp * .50
            G[i] += 11.0 * sp * .50
            B[i] += 9.0 * sp * .50
            RG[i] -= .085 * sp
    return R, G, B, H, RG


def _donor_sample(raw, w, h, sx, sy):
    """Bilinear RGB sample from a raw RGB byte buffer (clamped)."""
    if sx < 0:
        sx = 0.0
    if sy < 0:
        sy = 0.0
    if sx > w - 1.001:
        sx = w - 1.001
    if sy > h - 1.001:
        sy = h - 1.001
    x0 = int(sx)
    y0 = int(sy)
    fx = sx - x0
    fy = sy - y0
    i00 = (y0 * w + x0) * 3
    i10 = i00 + 3
    i01 = i00 + w * 3
    i11 = i01 + 3
    out = []
    for c in range(3):
        a = raw[i00 + c] + (raw[i10 + c] - raw[i00 + c]) * fx
        b = raw[i01 + c] + (raw[i11 + c] - raw[i01 + c]) * fx
        out.append(a + (b - a) * fy)
    return out


DONOR_AREOLA = "docs/art/immersive-cast/reference/commons_areola_ccby2.jpg"
DONOR_VULVA = "docs/art/immersive-cast/reference/commons_vulva_photo_pd_1600.jpg"   # t31: public-domain real photo, unannotated
_DONRAW = {}


def _donor_raw_cached(path, w, h):
    key = (path, w, h)
    if key not in _DONRAW:
        _DONRAW[key] = load_rgb_file(path, w, h)
    return _DONRAW[key]


def _donor_crop_mean(raw, w, crop):
    x0, y0, x1, y1 = crop
    sr = sg = sb = 0.0
    cnt = 0
    for yy in range(y0, y1, 3):
        i = (yy * w + x0) * 3
        for xx in range(x0, x1, 3):
            sr += raw[i]
            sg += raw[i + 1]
            sb += raw[i + 2]
            cnt += 1
            i += 9
    return (sr / cnt, sg / cnt, sb / cnt)


def _composite_donor_tile(R, G, B, H, RG, tn, donor_path, dw, dh, crop, anchor, k, feather, chroma=1.0):
    """t31 photographic zone composite: a real macro photograph (areola / vulva) is resampled across
    the full 256 px swatch, re-lit into this tone's palette by a Reinhard-style anchor
    (out = anchor + (pixel - donorMean) * k), and cross-faded into the procedural v2 underpaint by a
    distance-to-border weight, so no rectangular decal edge can exist. Luminance only scales relief
    and roughness mildly so the photographic pigment pattern drives the map."""
    w = h = 256
    raw = _donor_raw_cached(donor_path, dw, dh)
    md = _donor_crop_mean(raw, dw, crop)
    x0, y0, x1, y1 = crop
    cw = float(x1 - x0)
    ch = float(y1 - y0)
    Lm = .2126 * md[0] + .7152 * md[1] + .0722 * md[2]
    gre = [.299 * md[0] + .587 * md[1] + .114 * md[2], .595 * md[0] - .274 * md[1] - .321 * md[2], .211 * md[0] - .523 * md[1] + .312 * md[2]]
    for y in range(h):
        dby = min(y, h - 1 - y)
        sy = y0 + (y + .5) * ch / h - .5
        row = y * w
        for x in range(w):
            dbx = min(x, w - 1 - x)
            d = dbx if dbx < dby else dby
            wgt = 1.0 if d >= feather else sstep(0, feather, d)
            sx = x0 + (x + .5) * cw / w - .5
            px = _donor_sample(raw, dw, dh, sx, sy)
            Ld = .2126 * px[0] + .7152 * px[1] + .0722 * px[2]
            grg = [.299 * px[0] + .587 * px[1] + .114 * px[2], .595 * px[0] - .274 * px[1] - .321 * px[2], .211 * px[0] - .523 * px[1] + .312 * px[2]]
            i = row + x
            # tone-graded luminance (scaled by k) + separately scaled photographic chroma deviation
            dl = (Ld - Lm) * k
            # t31b soft highlight knee + lifted shadow floor: baked speculars of the photo must not clip
            # white in albedo, and deep shadows must not crush to black on lighter complexions.
            if dl > 11.0:
                dl = 11.0 + (dl - 11.0) * .30
            elif dl < -26.0:
                dl = -26.0 + (dl + 26.0) * .35
            # NB: Opponent channel 0 (Y') IS luma, already carried by dl: adding its deviation again
            # tints shadows cyan. Chroma opponent deviations are clamped (saturation limiter).
            c1 = clamp((grg[1] - gre[1]) * chroma, -11.0, 11.0)
            c2 = clamp((grg[2] - gre[2]) * chroma, -11.0, 11.0)
            out = [clamp(anchor[0] + dl, 0.0, 250.0), clamp(anchor[1] + dl + c1, 0.0, 250.0), clamp(anchor[2] + dl + c2, 0.0, 250.0)]
            R[i] += (out[0] - R[i]) * wgt
            G[i] += (out[1] - G[i]) * wgt
            B[i] += (out[2] - B[i]) * wgt
            H[i] += wgt * .030 * (Ld - Lm) * k
            RG[i] += wgt * ((.40 + .0010 * (Ld - Lm) * k) - RG[i]) * .7


def paint_areola(tn):
    """t31 areola/nipple: procedural v2 form underpaint + real photographic nipple-areola complex
    (Montgomery glands, irregular pigmented areolar frontier, papilla folds) from the CC BY 2.0 donor.
    Attribution: Areola photo: Elements Of This World, CC BY 2.0, via Wikimedia Commons."""
    R, G, B, H, RG = _paint_areola_procedural(tn)
    # Anchor = the tone's own plain-skin colour: the photograph's real light/dark structure (darker
    # pigmented areola, lighter surrounding breast skin) is kept as deviation and only scaled.
    anchor = mix3(tn["target"], tn["blush"], .10)
    _composite_donor_tile(R, G, B, H, RG, tn, DONOR_AREOLA, 1400, 934, (60, 0, 1240, 934), anchor, .80, 8, chroma=.55)
    return R, G, B, H, RG


def paint_vulva(tn):
    """t31 vulva/labia: procedural v2 form underpaint + real public-domain photograph of the adult
    vulva (labia majora/minora folds, clitoral hood, introitus) graded per tone; source unannotated.
    Attribution: Vulva photo: 'Vulva 01.jpg' by Alexkhandria2K, public domain, via Wikimedia Commons."""
    R, G, B, H, RG = _paint_vulva_procedural(tn)
    anchor = mix3(tn["target"], tn["blush"], .14)
    _composite_donor_tile(R, G, B, H, RG, tn, DONOR_VULVA, 1600, 1200, (560, 140, 1260, 840), anchor, .66, 8, chroma=.50)
    return R, G, B, H, RG


def paint_lips(tn):
    """Lips rebuilt from the photoreal macro donor (t31): the procedural v2 lips remain underneath, and
    the donor's central mouth band is graded into the tone's palette and composited with a soft
    vertical/horizontal feather so its borders dissolve into the surrounding swatch skin. Donor
    luminance drives the height channel so the real vermilion creases appear in the normal map."""
    R, G, B, H, RG = _paint_lips_procedural(tn)
    w = h = 256
    dw, dh = 1408, 768
    raw = load_rgb_file(DONOR_LIPS, dw, dh)
    if "lips_mean" not in _DON:
        sr = sg = sb = 0.0
        cnt = 0
        for yy in range(0, dh, 4):
            for xx in range(0, dw, 4):
                i = (yy * dw + xx) * 3
                sr += raw[i]
                sg += raw[i + 1]
                sb += raw[i + 2]
                cnt += 1
        _DON["lips_mean"] = (sr / cnt, sg / cnt, sb / cnt)
        _DON["lips_sd"] = 26.0
    md = _DON["lips_mean"]
    tg = tn["target"]
    k = tn["lips_k"]
    S = w / float(dw)
    bh = dh * S
    top = (h - bh) * .5
    for y in range(h):
        dy = y + .5 - top
        if dy < 0 or dy >= bh:
            continue
        # t31b: wide soft feather (no straight tonal band). The donor is a macro mouth photo whose
        # own surrounding lip skin is brighter than the tile's skin: brighter-than-mean deviations
        # are compressed below, so the band melts into the body skin instead of reading as a pale strip.
        sy = dy / S - .5
        for x in range(w):
            wig = 7.0 * math.sin(x * .043 + .7) + 4.0 * math.sin(x * .097 + 2.1)
            fyw = sstep(0.0, 46.0 + wig, dy) * (1 - sstep(bh - 46.0 + wig, bh, dy))
            if fyw <= 0.001:
                continue
            fx = sstep(0.0, 30.0, x + .5) * (1 - sstep(w - 30.0, w, x + .5))
            wgt = fx * fyw
            if wgt <= 0.001:
                continue
            sx = (x + .5) / S - .5
            d = _donor_sample(raw, dw, dh, sx, sy)
            Ld = .2126 * d[0] + .7152 * d[1] + .0722 * d[2]
            Lm = .2126 * md[0] + .7152 * md[1] + .0722 * md[2]
            i = y * w + x
            for c, arr in ((0, R), (1, G), (2, B)):
                dev = (d[c] - md[c]) * k
                if dev > 0.0:
                    dev *= .40
                out = tg[c] + dev
                arr[i] += (out - arr[i]) * wgt
            H[i] += wgt * .022 * (Ld - Lm) + wgt * .10
            RG[i] += wgt * ((.40 + .0012 * (Ld - Lm)) - RG[i]) * .8
    return R, G, B, H, RG


# ------------------------------------------------------------------ eye donor: iris + sclera (NEW texture)
EYE_SRC_W, EYE_SRC_H = 1408, 768
EYE_CX, EYE_CY = 704.0, 384.0          # iris centre in donor pixels
EYE_PC_X, EYE_PC_Y = 704.0, 374.0      # pupil centre
EYE_PUPIL_R = 73.0
EYE_REFL = (590, 194, 830, 358)        # reflection repair window x0,y0,x1,y1 (feathered)
EYE_ROT = 2.6179939                     # +150 degrees: source sector never overlaps the reflection window


def _eye_repaired(raw, x, y):
    """Donor eye pixel after removing the rectangular window reflection over the upper iris/pupil.
    Inside the feathered window the iris is re-synthesised by rotating real neighbouring iris fibres
    about the pupil centre (radius is preserved, so pupil stays pupil and limbus stays limbus)."""
    x0, y0, x1, y1 = EYE_REFL
    if x < x0 or x >= x1 or y < y0 or y >= y1:
        i = (y * EYE_SRC_W + x) * 3
        return raw[i], raw[i + 1], raw[i + 2]
    # distance inside the window (soft edge ~12 px)
    dd = min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y)
    m = sstep(0.0, 12.0, float(dd))
    dx = x + .5 - EYE_PC_X
    dy = y + .5 - EYE_PC_Y
    cs, sn = math.cos(EYE_ROT), math.sin(EYE_ROT)
    rx = EYE_PC_X + dx * cs - dy * sn - .5
    ry = EYE_PC_Y + dx * sn + dy * cs - .5
    # bilinear lookup of the rotated source
    ix = int(math.floor(rx))
    iy = int(math.floor(ry))
    ax = rx - ix
    ay = ry - iy
    if ix < 0:
        ix, ax = 0, 0.0
    if iy < 0:
        iy, ay = 0, 0.0
    if ix > EYE_SRC_W - 2:
        ix, ax = EYE_SRC_W - 2, 0.0
    if iy > EYE_SRC_H - 2:
        iy, ay = EYE_SRC_H - 2, 0.0
    i00 = (iy * EYE_SRC_W + ix) * 3
    i10 = i00 + 3
    i01 = i00 + EYE_SRC_W * 3
    i11 = i01 + 3
    i = (y * EYE_SRC_W + x) * 3
    out = []
    for c in range(3):
        s0 = raw[i00 + c] + (raw[i10 + c] - raw[i00 + c]) * ax
        s1 = raw[i01 + c] + (raw[i11 + c] - raw[i01 + c]) * ax
        src = s0 + (s1 - s0) * ay
        out.append(raw[i + c] + (src - raw[i + c]) * m)
    return out[0], out[1], out[2]


def make_iris(n=512):
    """512 px eye texture (iris + sclera + lids/lashes) from the donor with the reflection repaired."""
    raw = load_rgb_file(DONOR_EYE, EYE_SRC_W, EYE_SRC_H)
    x0, y0, x1, y1 = EYE_REFL
    # build the repaired source window once
    win = {}
    for y in range(y0, y1):
        for x in range(x0, x1):
            win[(x, y)] = _eye_repaired(raw, x, y)
    out = bytearray(n * n * 3)
    scale = (768.0 / n)            # 1.5 source px per output px (square crop x320..1088, y0..768)
    ox0 = 320.0
    for y in range(n):
        sy = y * scale + scale * .5 - .5
        iy = int(math.floor(sy))
        ay = sy - iy
        for x in range(n):
            sx = ox0 + x * scale + scale * .5 - .5
            ix = int(math.floor(sx))
            ax = sx - ix
            acc = [0.0, 0.0, 0.0]
            for (xx, yy, ww) in ((ix, iy, (1 - ax) * (1 - ay)), (ix + 1, iy, ax * (1 - ay)), (ix, iy + 1, (1 - ax) * ay), (ix + 1, iy + 1, ax * ay)):
                if xx < x0 or xx >= x1 or yy < y0 or yy >= y1:
                    i = (yy * EYE_SRC_W + xx) * 3
                    p = (raw[i], raw[i + 1], raw[i + 2])
                else:
                    p = win[(xx, yy)]
                acc[0] += p[0] * ww
                acc[1] += p[1] * ww
                acc[2] += p[2] * ww
            o = (y * n + x) * 3
            out[o] = clamp8(acc[0])
            out[o + 1] = clamp8(acc[1])
            out[o + 2] = clamp8(acc[2])
    return bytes(out)


# ------------------------------------------------------------------ ROW 3 : scar + brand option
def paint_scar_brand(tn):
    w = h = 256
    rng = random.Random(tn["seed"] + "-scar")
    R, G, B, H, RG, F = make_base(tn, w, h, rng)
    mid = F["mid"]
    add_vellus(R, G, B, H, RG, w, h, rng, tn, flow_general, 1350, lrange=(9, 22), wrange=(.40, .80),
               curl=.34, jitter=.30, wrap=False, hpush=.24, light_a=tn["hair_hi_a"] * .78,
               dark_a=tn["hair_lo_a"] * .78)
    scar, rim = tn["scar"], tn["scar_rim"]
    # healed diagonal scar: pale raised core, thin hyperpigmented shoulder
    x0, x1 = 40, 196
    for y in range(46, 164):
        for x in range(x0, x1 + 1):
            i = y * w + x
            t = (x - 44.0) / 150.0
            if t <= 0 or t >= 1:
                continue
            env = math.sin(math.pi * t) ** .50
            cy = 76.0 + (x - 44.0) * .322 + 4.8 * math.sin(math.pi * t)
            d = abs(y + .5 - cy)
            a_r = .30 * math.exp(-(d / (6.8 * env + .8)) ** 2) * env
            a_c = .81 * math.exp(-(d / (2.45 * env + .40)) ** 2) * env
            R[i] += (rim[0] - R[i]) * a_r
            G[i] += (rim[1] - G[i]) * a_r
            B[i] += (rim[2] - B[i]) * a_r
            R[i] += (scar[0] - R[i]) * a_c
            G[i] += (scar[1] - G[i]) * a_c
            B[i] += (scar[2] - B[i]) * a_c
            # fine cross-hatch of old interrupted sutures
            for f in (.16, .30, .44, .58, .72, .85):
                cx_ = 44.0 + f * 150.0
                dx_ = x - cx_
                if abs(dx_) < 2.2:
                    tt = f
                    cy_ = 76.0 + (cx_ - 44.0) * .322 + 4.8 * math.sin(math.pi * tt)
                    da = dx_ / (1.0 + .3 * env)
                    a_s = .32 * math.exp(-((da / 1.45) ** 2 + (d / 5.4) ** 2)) * math.exp(-abs(dx_) / 1.4)
                    R[i] += (rim[0] - R[i]) * a_s
                    G[i] += (rim[1] - G[i]) * a_s
                    B[i] += (rim[2] - B[i]) * a_s
            H[i] += .24 * a_c + .045 * a_r
            RG[i] -= .065 * a_c
    # antique serifed XII brand, raised and hyperpigmented (lower-right, optional)
    brand = tn["brand"]
    halo = mix3(brand, rim, .45)
    def stroke(x0_, y0_, x1_, y1_, th, col, al, lift):
        # rasterise a round-capped stroke with soft edges
        pad = th * 2.2 + 2
        lx, ly = x1_ - x0_, y1_ - y0_
        ll = lx * lx + ly * ly + 1e-9
        for yy in range(max(0, int(min(y0_, y1_) - pad)), min(h, int(max(y0_, y1_) + pad) + 1)):
            for xx in range(max(0, int(min(x0_, x1_) - pad)), min(w, int(max(x0_, x1_) + pad) + 1)):
                tt = clamp(((xx + .5 - x0_) * lx + (yy + .5 - y0_) * ly) / ll, 0.0, 1.0)
                d = math.hypot(xx + .5 - (x0_ + tt * lx), yy + .5 - (y0_ + tt * ly))
                if d >= th * 2.1:
                    continue
                aa = al * (1 - sstep(th * .55, th * 1.95, d))
                i = yy * w + xx
                R[i] += (col[0] - R[i]) * aa
                G[i] += (col[1] - G[i]) * aa
                B[i] += (col[2] - B[i]) * aa
                H[i] += lift * aa
                RG[i] += .02 * aa
    bx, by = 137.0, 162.0
    shafts = [
        ((bx, by), (bx + 23.0, by + 37.0)), ((bx + 23.0, by), (bx, by + 37.0)),
        ((bx + 34.0, by), (bx + 34.0, by + 37.0)), ((bx + 44.0, by), (bx + 44.0, by + 37.0)),
        ((bx + 28.5, by), (bx + 39.5, by)), ((bx + 28.5, by + 37.0), (bx + 39.5, by + 37.0)),
        ((bx + 38.5, by), (bx + 49.5, by)), ((bx + 38.5, by + 37.0), (bx + 49.5, by + 37.0)),
        ((bx, by), (bx + 4.6, by - 1.8)), ((bx + 23.0, by), (bx + 18.4, by - 1.8)),
        ((bx, by + 37.0), (bx + 4.6, by + 38.8)), ((bx + 23.0, by + 37.0), (bx + 18.4, by + 38.8)),
    ]
    for p0, p1 in shafts:
        stroke(p0[0], p0[1], p1[0], p1[1], 3.3, halo, .11, .06)
    for p0, p1 in shafts:
        stroke(p0[0], p0[1], p1[0], p1[1], 1.95, brand, .38, .24)
    # two secondary satellite keloid dots from the hot-iron brand
    for dx_, dy_, r_ in ((bx - 9.0, by + 50.0, 1.6), (bx + 54.0, by + 45.0, 1.3)):
        spot(R, G, B, H, RG, w, h, dx_, dy_, r_, brand, .34, soft=.62, raise_=.16, rd=-.02)
    return R, G, B, H, RG



# ================================================================== ATLAS ASSEMBLY + EXPORT
PAINTERS = {
    "general_skin": paint_general, "cheek_nose": paint_cheek_nose, "underjaw_neck": paint_underjaw,
    "wrist_forearm": paint_wrist, "shoulders": paint_shoulders, "joints_elbow_knee": paint_joints,
    "lower_abdomen": paint_lower_abdomen, "hip_stretch": paint_hip, "navel": paint_navel,
    "areola_nipple": paint_areola, "vulva_labia": paint_vulva, "lips": paint_lips, "scar_brand": paint_scar_brand,
}


def assemble(tone):
    """Paint all 13 zones for one complexion and stamp them into 1024 px albedo / height / roughness planes."""
    tn = dict(TONE_DATA[tone])
    tn["name"] = tone
    style = bytearray(N * N * 3)
    HF = [0.0] * (N * N)
    RF = [0.0] * (N * N)
    zones = {}
    for reg in REGIONS:
        rid = reg["id"]
        R, G, B, H, RG = PAINTERS[rid](tn)
        w, h = reg["w"], reg["h"]
        assert len(R) == w * h and len(H) == w * h and len(RG) == w * h, rid
        # photoreal donor pass: real pore/freckle micro-relief graded to this tone, then rim feathering
        donor_apply(rid, reg, R, G, B, H, RG, tn)
        donor_border_feather(rid, reg, R, G, B, H, RG, tn)
        # swatch white-balance: match every tile's mean luma to the tone's target so no
        # rectangle reads brighter or darker than its neighbours when mapped onto skin
        tg = .2126 * tn["target"][0] + .7152 * tn["target"][1] + .0722 * tn["target"][2]
        cur = sum(.2126 * R[i] + .7152 * G[i] + .0722 * B[i] for i in range(w * h)) / (w * h)
        gain = clamp(tg / max(cur, 1e-6), .74, 1.32)
        R = [v * gain for v in R]
        G = [v * gain for v in G]
        B = [v * gain for v in B]
        x0, y0 = reg["x"], reg["y"]
        hs = sorted(H)
        zones[rid] = dict(h_p02=hs[int(.02 * len(hs))], h_p50=hs[len(hs) // 2], h_p98=hs[int(.98 * len(hs))],
                          rg_min=min(RG), rg_max=max(RG))
        for yy in range(h):
            orow = (y0 + yy) * N + x0
            srow = yy * w
            for xx in range(w):
                i = srow + xx
                o = orow + xx
                o3 = o * 3
                style[o3] = clamp8(R[i])
                style[o3 + 1] = clamp8(G[i])
                style[o3 + 2] = clamp8(B[i])
                HF[o] = H[i]
                RF[o] = RG[i]
    return bytes(style), HF, RF, zones


def downsample2(f):
    out = [0.0] * (HN * HN)
    for y in range(HN):
        r0 = (2 * y) * N
        r1 = r0 + N
        orow = y * HN
        for x in range(HN):
            a = 2 * x
            out[orow + x] = (f[r0 + a] + f[r0 + a + 1] + f[r1 + a] + f[r1 + a + 1]) * .25
    return out


def height512(hf):
    """2x2 box downsample, then percent-normalise the whole atlas to 0..1 for the normal pass."""
    h = downsample2(hf)
    s = sorted(h)
    a, b = s[int(.02 * len(s))], s[int(.98 * len(s))]
    if b <= a:
        raise RuntimeError("flat height atlas")
    return [min(1.0, max(0.0, (v - a) / (b - a))) for v in h]


def normal_bytes(h, strength, n=HN):
    """Tangent-space (+X right, +Y up / green-up) Sobel normal from the normalised 512 relief.
    Computed per atlas region: the repeat region wraps inside its own rectangle (so general_skin
    tiles without a normal seam); single-use swatches clamp at their border."""
    out = bytearray(n * n * 3)
    for reg in REGIONS:
        x0, y0, rw, rh = reg["x"] // 2, reg["y"] // 2, reg["w"] // 2, reg["h"] // 2
        wrap = reg["repeat"]
        for yy in range(rh):
            ya = (yy - 1) % rh if wrap else max(0, yy - 1)
            yb = (yy + 1) % rh if wrap else min(rh - 1, yy + 1)
            u, m, d = (y0 + ya) * n, (y0 + yy) * n, (y0 + yb) * n
            for xx in range(rw):
                xa = (xx - 1) % rw if wrap else max(0, xx - 1)
                xb = (xx + 1) % rw if wrap else min(rw - 1, xx + 1)
                x = x0 + xx
                gx = (h[u + x0 + xb] + 2 * h[m + x0 + xb] + h[d + x0 + xb] - h[u + x0 + xa] - 2 * h[m + x0 + xa] - h[d + x0 + xa]) / 4
                gy = (h[d + x0 + xa] + 2 * h[d + x0 + xx] + h[d + x0 + xb] - h[u + x0 + xa] - 2 * h[u + x0 + xx] - h[u + x0 + xb]) / 4
                nx, ny = -gx * strength, gy * strength
                k = 127.5 / math.sqrt(nx * nx + ny * ny + 1)
                o = (m + x0 + xx) * 3
                out[o] = clamp8(127.5 + nx * k)
                out[o + 1] = clamp8(127.5 + ny * k)
                out[o + 2] = clamp8(127.5 + k)
    return bytes(out)


def rough_bytes(rg512):
    """Greyscale roughness atlas: RG is already an absolute [0,1] roughness value."""
    out = bytearray()
    for v in rg512:
        b = clamp8(clamp(v, .08, .95) * 255)
        out += bytes((b, b, b))
    return bytes(out)


def luma_stats(data):
    n = len(data) // 3
    lsum = 0.0
    ssum = 0.0
    rsum = gsum = bsum = 0.0
    for i in range(0, len(data), 3):
        r, g, b = data[i], data[i + 1], data[i + 2]
        rsum += r
        gsum += g
        bsum += b
        lsum += .2126 * r + .7152 * g + .0722 * b
        mx, mn = max(r, g, b), min(r, g, b)
        ssum += 0.0 if mx == 0 else (mx - mn) / mx
    return dict(meanLuma=round(lsum / n, 2), meanHSVSaturation=round(ssum / n, 4), meanRGB=[round(rsum / n, 2), round(gsum / n, 2), round(bsum / n, 2)])


def rect(w, h):
    return Gegl.Rectangle.new(0, 0, w, h)


def save(path, w, h, data, quality=.88):
    """Write RGB pixels into a GIMP image and export through the PDB file-jpeg-export procedure."""
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    img = Gimp.Image.new(w, h, Gimp.ImageBaseType.RGB)
    layer = Gimp.Layer.new(img, "map", w, h, Gimp.ImageType.RGB_IMAGE, 100.0, Gimp.LayerMode.NORMAL)
    img.insert_layer(layer, None, 0)
    buf = layer.get_buffer()
    buf.set(rect(w, h), FMT3, bytes(data))
    buf.flush()
    proc = Gimp.get_pdb().lookup_procedure("file-jpeg-export")
    cfg = proc.create_config()
    opts = {"run-mode": Gimp.RunMode.NONINTERACTIVE, "image": img, "file": Gio.File.new_for_path(full),
            "quality": quality, "sub-sampling": "sub-sampling-1x1", "optimize": True, "progressive": False}
    for k in ("color-profile", "exif", "xmp", "iptc", "comment", "thumbnail"):
        opts["include-" + k] = False
    for k, v in opts.items():
        if cfg.find_property(k) is not None:
            cfg.set_property(k, v)
    res = proc.run(cfg)
    img.delete()
    if res.index(0) != Gimp.PDBStatusType.SUCCESS:
        raise RuntimeError("export failed: " + path)


def reload_rgb(path, w, h):
    img = Gimp.file_load(Gimp.RunMode.NONINTERACTIVE, Gio.File.new_for_path(os.path.join(ROOT, path)))
    try:
        if (img.get_width(), img.get_height()) != (w, h):
            raise RuntimeError("bad dimensions: %s is %sx%s expected %sx%s" % (path, img.get_width(), img.get_height(), w, h))
        return bytes(img.get_layers()[0].get_buffer().get(rect(w, h), 1.0, FMT3, Gegl.AbyssPolicy.NONE))
    finally:
        img.delete()


def digest(path):
    h = hashlib.sha256()
    with open(os.path.join(ROOT, path), "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    t0 = time.time()
    os.makedirs(os.path.join(ROOT, OUT), exist_ok=True)
    files = []
    tone_stats = {}
    for tone in TONES:
        tn = TONE_DATA[tone]
        tz = time.time()
        style, HF, RF, zones = assemble(tone)
        h512 = height512(HF)
        rg512 = downsample2(RF)
        applied = round(tn["normal"] * NORMAL_GAIN, 3)
        nb = normal_bytes(h512, applied)
        rb = rough_bytes(rg512)
        bpath = OUT + "ic_slave_" + tone + "_skin_1024.jpg"
        npath = OUT + "ic_slave_" + tone + "_normal_512.jpg"
        rpath = OUT + "ic_slave_" + tone + "_rough_512.jpg"
        save(bpath, N, N, style, .88)
        save(npath, HN, HN, nb, .88)
        save(rpath, HN, HN, rb, .88)
        db = reload_rgb(bpath, N, N)
        dn = reload_rgb(npath, HN, HN)
        dr = reload_rgb(rpath, HN, HN)
        if db != style and len(db) != len(style):
            raise RuntimeError("reload mismatch base " + tone)
        stats = luma_stats(db)
        lum = [.2126 * db[i] + .7152 * db[i + 1] + .0722 * db[i + 2] for i in range(0, len(db), 3)]
        stats["minLuma"] = round(min(lum), 1)
        stats["maxLuma"] = round(max(lum), 1)
        stats["decodedReloadErrorMax"] = max(abs(db[i] - style[i]) for i in range(0, len(style), 97))
        stats["normalMeanRGB"] = [round(sum(dn[c::3]) / (HN * HN), 2) for c in range(3)]
        stats["roughnessMean"] = round(sum(dr[0::3]) / (HN * HN) / 255.0, 3)
        stats["roughnessMin"] = round(min(dr[0::3]) / 255.0, 3)
        stats["roughnessMax"] = round(max(dr[0::3]) / 255.0, 3)
        stats["seconds"] = round(time.time() - tz, 1)
        stats["label"] = tn["label"]
        stats["normalStrengthApplied"] = applied
        stats["zones"] = zones
        tone_stats[tone] = stats
        print("TONE", tone, json.dumps({k: v for k, v in stats.items() if k != "zones"}), flush=True)
        for p, role, w_, h_, cap, desc in (
            (bpath, "skin_albedo", N, N, BASE_CAP, tn["label"] + " skin atlas: albedo (sRGB) with micro-detail zones"),
            (npath, "skin_normal", HN, HN, NORMAL_CAP, tn["label"] + " skin atlas: tangent-space normal derived from authored relief"),
            (rpath, "skin_roughness", HN, HN, ROUGH_CAP, tn["label"] + " skin atlas: greyscale roughness (linear) matching albedo zones"),
        ):
            nbytes = os.path.getsize(os.path.join(ROOT, p))
            if nbytes > cap:
                raise RuntimeError("CAP_EXCEEDED %s %d > %d" % (p, nbytes, cap))
            rec = dict(path=p, role=role, tone=tone, width=w_, height=h_, bytes=nbytes, sha256=digest(p),
                       generator="GIMP file-jpeg-export", quality=.88, cap=cap, description=desc)
            files.append(rec)
            print("IC_SLAVE_OK", p, nbytes, flush=True)
        del style, HF, RF, h512, rg512, nb, rb, db, dn, dr
    # ---- t31 NEW shared eye texture (iris + sclera + lids) from the photographic eye donor, reflection repaired
    iris = make_iris(512)
    ipath = OUT + "ic_slave_iris_bluegrey_512.jpg"
    save(ipath, 512, 512, iris, .88)
    dib = reload_rgb(ipath, 512, 512)
    inbytes = os.path.getsize(os.path.join(ROOT, ipath))
    IRIS_CAP = 200000
    if inbytes > IRIS_CAP:
        raise RuntimeError("CAP_EXCEEDED %s %d > %d" % (ipath, inbytes, IRIS_CAP))
    files.append(dict(path=ipath, role="eye_iris", tone="shared", width=512, height=512, bytes=inbytes, sha256=digest(ipath),
                      generator="GIMP file-jpeg-export", quality=.88, cap=IRIS_CAP,
                      description="Blue-grey adult eye texture: iris with limbus and pupil, sclera with fine vessels, upper lid/lash margin; upper-iris window reflection repaired by rotational iris-fibre synthesis"))
    iris_stats = dict(meanRGB=[round(sum(dib[c::3]) / (512 * 512), 2) for c in range(3)], maxChannel=255)
    print("IC_SLAVE_OK", ipath, inbytes, iris_stats, flush=True)
    gen_sha = digest(SCRIPT)
    man = dict(
        schema="lex-atlantis/immersive-cast-slave-textures/1",
        generator=SCRIPT,
        generatorSha256=gen_sha,
        tool="GIMP 3.2.8 batch Python-Fu (procedural underpaint + locally tone-graded photographic donor composites; no provider image generation, no network)",
        rebuildCommand="/Applications/GIMP.app/Contents/MacOS/gimp -n -i -d -f --no-shm --batch-interpreter=python-fu-eval -b \"exec(open('scripts/gimp/immersive_cast_slave_textures.py').read())\" --quit",
        sourceProvider="procedural fixed-seed Python underpaint in generator + donor-derived photographic micro-detail from files in docs/art/immersive-cast/reference (see donors); no network, no image-generation credits",
        donors=[
            dict(use="skin micro-detail, pores, freckles, vellus relief — all non-zone swatches", file=DONOR_SKIN, generator="AI image (google-sub) supplied by captain", bytes=os.path.getsize(os.path.join(ROOT, DONOR_SKIN)), sha256=digest(DONOR_SKIN)),
            dict(use="lips vermilion creases and mouth band in every tone's lips rectangle", file=DONOR_LIPS, generator="AI image (google-sub) macro reference supplied by captain", bytes=os.path.getsize(os.path.join(ROOT, DONOR_LIPS)), sha256=digest(DONOR_LIPS)),
            dict(use="new shared iris texture ic_slave_iris_bluegrey_512.jpg (window reflection rotationally repaired)", file=DONOR_EYE, generator="AI image (google-sub) macro reference supplied by captain", bytes=os.path.getsize(os.path.join(ROOT, DONOR_EYE)), sha256=digest(DONOR_EYE)),
            dict(use="areola_nipple rectangle: real nipple-areola complex with Montgomery glands and irregular areolar border, graded per tone", file=DONOR_AREOLA, generator="photograph by Elements Of This World", license="CC BY 2.0", attribution="Areola photo: Elements Of This World, CC BY 2.0, via Wikimedia Commons", bytes=os.path.getsize(os.path.join(ROOT, DONOR_AREOLA)), sha256=digest(DONOR_AREOLA)),
            dict(use="vulva_labia rectangle: real adult vulva photograph (labia majora/minora folds, clitoral hood, introitus), graded per tone; unannotated", file=DONOR_VULVA, generator="photograph by Alexkhandria2K (own work, 2001, adult model described in source metadata)", license="Public domain", attribution="Vulva photo: 'Vulva 01.jpg' by Alexkhandria2K, public domain, via Wikimedia Commons", sourceUrl="https://commons.wikimedia.org/wiki/File:Vulva_01.jpg", bytes=os.path.getsize(os.path.join(ROOT, DONOR_VULVA)), sha256=digest(DONOR_VULVA)),
        ],
        frozen=dict(atlasPx=N, normalPx=HN, roughPx=HN, baseCapBytes=BASE_CAP, normalCapBytes=NORMAL_CAP, roughCapBytes=ROUGH_CAP,
                    jpegQuality=.88, jpegSubsampling="4:4:4 (sub-sampling-1x1)", jpegProgressive=False,
                    colorSpace="albedo sRGB; roughness greyscale linear; normal tangent space",
                    orientation="top-left pixel origin; atlas UV = (x / 1024, y / 1024) with v=0 at the top row; only general_skin repeats",
                    normalConvention="tangent-space +X right +Y up (green-up as authored; flip green for DirectX)"),
        notes=[
            "Adult complexion skin library for the slave ensemble: four tones (alabaster, olive, umber, bronze); each has a 1024 px albedo atlas plus 512 px normal and roughness atlases in identical layout.",
            "Atlas layout: row 0 general_skin 512x256 (seamless repeat) + cheek_nose 512x256; row 1 underjaw_neck, wrist_forearm, shoulders 512x256; row 2 joints, lower_abdomen, hip_stretch, navel; row 3 areola_nipple, vulva_labia, lips, scar_brand. Exact rectangles and UVs in atlas.regions.",
            "v2 living-skin rework (same filenames, same 13 atlas rectangles): dermal ground is z-scored then built from warm/cool haemoglobin drift, rosy capillary flush islands on coprime noise scales, satin micro-ridge lift, thousands of individual pore dots with relief pits and roughness, and shorter curved vellus hair. Every tile is luma-equalised to its tone target so no rectangle reads brighter than its neighbours.",
            "Anatomy zones are painted as form and pigment gradients, not decals: areola has a ragged melanin frontier, mottled areolar pigment, a darker peripapillary ring, radial furrows, low-contrast Montgomery gland bumps of varied size and a soft papilla dome; vulva blends labia majora swellings into surrounding skin with asymmetric labia minora folds, mucosal colour shift, wandering tapered cleft and prepuce; navel has a superior hood occlusion, recessed funnel, asymmetric slit and short tension folds; lips have a broken vermilion border, cupid's bow, two-scale radiating creases and fading corners.",
            "Albedo carries photographic-strength pigment, pores, vellus, moles, stretch marks, joint blush and zone pigmentation bands. scar_brand is an optional healed scar and a subtle XII brand; a builder may use one, both or neither (skip if it reads as text).",
            "Designed for Principled BSDF: Base Color = albedo, Normal Map = normal, Roughness = roughness at Strength 1.0 (values are absolute, not a height mask); Metallic 0. Skin uses no emission.",
            "genital / nipple zones are painted as flat swatches matching the body UV tiles, at adult anatomical scale and with the same palette discipline as the rest of the cast; apply only to adult characters.",
            "t31 photoreal donor pass (12 original filenames and 13 atlas rectangles unchanged): procedural pore-dot speckle removed. Micro-detail now comes from a 1024px photographic skin donor: high-pass luminance/chroma relief is mixed across every non-zone tile with per-swatch random offsets and mirrored variants and a torus crossfade at the general_skin wrap, graded to each complexion (luminance, chroma and relief gains per tone). Non-zone tile rims are feathered to their tone so no rectangle outline remains. All tiles keep per-tone luma equalisation.",
            "Lips rectangle: real macro lip photograph composited over the procedural vermilion with a wavy wide feather; brighter-than-mean donor deviations are compressed so the band blends into body skin; donor luminance now drives lip height/roughness micro-relief.",
            "Areola rectangle: real photograph of an adult nipple-areola complex (Montgomery glands, irregular areolar border) resampled over the whole swatch and re-lit to each tone's own skin colour; photographic luma is soft-kneed so highlights do not clip and deep shadows are lifted. Areola photo: Elements Of This World, CC BY 2.0, via Wikimedia Commons. Attribution is required for any redistribution of this atlas.",
            "Vulva rectangle: real public-domain photograph of an adult vulva (Vulva 01.jpg by Alexkhandria2K, via Wikimedia Commons), resampled over the whole swatch and re-lit per tone; no annotation overlays remain in the pixels (the annotated KaylaEducator28 CC0 photo was used as anatomical reference only and contributes no pixels). Vulva photo: 'Vulva 01.jpg' by Alexkhandria2K, public domain, via Wikimedia Commons.",
            "NEW shared texture ic_slave_iris_bluegrey_512.jpg (512x512, role eye_iris): blue-grey iris, pupil, limbus, sclera vessels and lids from a macro eye donor; the rectangular window reflection over the upper iris was replaced by rotating real neighbouring iris fibres about the pupil centre with a feathered blend. Register as a separate material/map in any consumer; atlas.regions still lists only the 13 skin rectangles.",
            "Design note: all four complexions share the same donor anatomy layout (colour-graded per tone); umber is intentionally the deepest chestnut tone and bronze the sun-warmed golden brown. Areola/vulva are photographic swatches, softer in native resolution than the lips macro.",
        ],
        atlas=dict(px=N, regions=[dict(id=r["id"], x=r["x"], y=r["y"], w=r["w"], h=r["h"], repeat=r["repeat"],
                                    u0=round(r["x"] / N, 6), v0=round(r["y"] / N, 6), u1=round((r["x"] + r["w"]) / N, 6), v1=round((r["y"] + r["h"]) / N, 6),
                                    use=r["use"], mirrorU=not r["repeat"]) for r in REGIONS]),
        tones={t: {k: v for k, v in tone_stats[t].items() if k != "zones"} for t in TONES},
        eye_iris=iris_stats,
        counts=dict(total=len(files), skin_albedo=len(TONES), skin_normal=len(TONES), skin_roughness=len(TONES), eye_iris=1),
        files=files,
    )
    with open(os.path.join(ROOT, MANIFEST), "w") as f:
        json.dump(man, f, indent=2)
        f.write("\n")
    total = sum(r["bytes"] for r in files)
    print("IMMERSIVE_CAST_SLAVE_OK", len(files), "files", total, "bytes", round(time.time() - t0, 1), "s", "generatorSha256", gen_sha, flush=True)


if os.environ.get("IC_SLAVE_LIB_ONLY") != "1":
    main()

