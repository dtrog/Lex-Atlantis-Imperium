"""Immersive cast Wave 2 — deterministic GIMP 3.2 PBR skins (procedural, no provider).

Outputs: public/textures/immersive-cast/wave2/icw2_*.jpg|png
Manifest: docs/blender/immersive_cast_wave2_manifest.json

Every map is authored from fixed-seed periodic noise and stroke geometry in this
file, exported through GIMP's file-jpeg-export / file-png-export PDB procedures,
then read back to assert dimensions and the frozen byte caps. No network, no
clock, no generated-image credits.

Run from the repo root:
  /Applications/GIMP.app/Contents/MacOS/gimp -n -i -d -f --no-shm \
    --batch-interpreter=python-fu-eval \
    -b "exec(open('scripts/gimp/immersive_cast_wave2.py').read())" --quit
"""
import hashlib
import json
import math
import os
import random
import time

ROOT = os.getcwd()
OUT = "public/textures/immersive-cast/wave2/"
SCRIPT = "scripts/gimp/immersive_cast_wave2.py"
MANIFEST = "docs/blender/immersive_cast_wave2_manifest.json"
N = 1024
HN = 512
TAU = math.pi * 2
BASE_CAP = 900000
NORMAL_CAP = 360000
EMISSIVE_CAP = 300000
FMT3, FMT4 = "R'G'B' u8", "R'G'B'A u8"

# Frozen look-up of every shipped map. Names are final; byte caps above apply.
FILES = []


def rgb(h):
    return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16))


def clamp8(v):
    return 0 if v < 0 else 255 if v > 255 else int(v + 0.5)


def sstep(lo, hi, v):
    t = min(max((v - lo) / (hi - lo), 0), 1)
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def mix3(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def plane(rng, k, octaves=3, n=N):
    """Periodic fractal value noise 0..1 (same lattice construction as wave 1)."""
    out, amp, tot = [0.0] * (n * n), 1.0, 0.0
    for _ in range(octaves):
        v = [[rng.random() for _ in range(k)] for _ in range(k)]
        ax = []
        for i in range(n):
            f = i * k / n
            j = int(f)
            u = f - j
            ax.append((j % k, (j + 1) % k, u * u * (3 - 2 * u)))
        for y in range(n):
            j0, j1, w = ax[y]
            row = [a + (b - a) * w for a, b in zip(v[j0], v[j1])]
            m = y * n
            for x in range(n):
                i0, i1, u = ax[x]
                out[m + x] += amp * (row[i0] + (row[i1] - row[i0]) * u)
        tot, amp, k = tot + amp, amp * .5, k * 2
    return [v / tot for v in out]


# ------------------------------------------------------------------ motif masks
def add_leaf(mask, cx, cy, ang, la, lb, strength=1.0, n=N):
    """Soft pointed laurel leaf stamped into a wrapped 0..1 mask."""
    ca, sa = math.cos(ang), math.sin(ang)
    ext = max(la, lb) + 2
    for yy in range(int(cy - ext), int(cy + ext) + 1):
        dy = yy + .5 - cy
        row = (yy % n) * n
        for xx in range(int(cx - ext), int(cx + ext) + 1):
            dx = xx + .5 - cx
            a = dx * ca + dy * sa
            b = -dx * sa + dy * ca
            # pointed leaf: width tapers towards tip
            q = (a / la) ** 2 + (b / (lb * (1 - .38 * (a / la)))) ** 2
            if q < 1.0:
                edge = 1 - sstep(.52, 1.0, q)
                mid = math.exp(-(b / (lb * .22)) ** 2) * .18
                val = min(1.0, strength * edge * (.82 + .18 * (1 - (a / la) ** 2)) + mid)
                i = row + xx % n
                if val > mask[i]:
                    mask[i] = val


def add_sprig(mask, cx, cy, ang, L, strength=1.0, n=N, leaves=4):
    ca, sa = math.cos(ang), math.sin(ang)
    add_leaf(mask, cx, cy, ang, L * .54, L * .038, strength, n)
    for k in range(leaves):
        t = -.36 + k * (.78 / max(1, leaves - 1))
        px, py = cx + ca * t * L, cy + sa * t * L
        la, lb = L * (.27 - .022 * k), L * .085
        for side in (-1, 1):
            a2 = ang + side * (.98 - .06 * k)
            add_leaf(mask, px + math.cos(a2) * la * .72, py + math.sin(a2) * la * .72, a2, la, lb, strength, n)
    add_leaf(mask, cx + ca * L * .56, cy + sa * L * .56, ang, L * .24, L * .066, strength, n)


def add_wreath(mask, cx, cy, R, strength=1.0, n=N):
    # Two staggered rows of slender laurel leaves, veins via twin micro leaves.
    for ring, (rr, count, la, lb, tw) in enumerate(((R, 26, R * .27, R * .062, .24), (R * .72, 19, R * .20, R * .052, -.30))):
        for k in range(count):
            th = TAU * k / count + (.12 if ring else 0)
            px, py = cx + rr * math.cos(th), cy + rr * math.sin(th)
            tang = th + math.pi / 2
            a2 = tang + (tw if k % 2 == 0 else -tw)
            add_leaf(mask, px + math.cos(a2) * la * .55, py + math.sin(a2) * la * .55, a2, la, lb, strength * (.90 if ring else 1.0), n)
    # inner seed-knot rosette: 12 slender leaves and a soft bud
    for k in range(12):
        th = TAU * k / 12 + .26
        la, lb = R * .16, R * .042
        add_leaf(mask, cx + math.cos(th) * (R * .15 + la * .5), cy + math.sin(th) * (R * .15 + la * .5), th + .35, la, lb, strength * .86, n)
    add_leaf(mask, cx, cy, .4, R * .085, R * .085, strength * .94, n)


def sprig_mask(rows, cols, L, angle=-.82, alternate=True, strength=1.0, n=N):
    rng = random.Random("icw2-sprig-%d-%d-%d" % (rows, cols, int(L * 10)))
    mask = [0.0] * (n * n)
    cw, ch = n / cols, n / rows
    for j in range(rows):
        for i in range(cols):
            cx = (i + .5 + (.5 if (alternate and j % 2) else 0)) * cw
            cy = (j + .5) * ch
            a = angle + (rng.uniform(-.10, .10))
            if alternate and ((i + j) % 2):
                a = -angle * .72 + rng.uniform(-.08, .08)
            add_sprig(mask, cx % n, cy, a, L * rng.uniform(.94, 1.06), strength, n)
    return mask


def wreath_mask(centers, R, count=20, strength=1.0, n=N):
    mask = [0.0] * (n * n)
    for cx, cy in centers:
        add_wreath(mask, cx, cy, R, strength, n)
    return mask


def lauhgt(mask, n=N):
    return mask[:]

# ------------------------------------------------------------------ shared output helpers
def to_bytes(rows):
    """rows: flat list of float (r,g,b), 0..255 -> RGB bytearray."""
    out = bytearray(len(rows) * 3)
    j = 0
    for r, g, b in rows:
        out[j] = clamp8(r)
        out[j + 1] = clamp8(g)
        out[j + 2] = clamp8(b)
        j += 3
    return out


def mean_rgb(data):
    n = len(data) // 3
    return tuple(sum(data[c::3]) / n for c in range(3))


def luma_of(data):
    return [.2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2] for i in range(0, len(data), 3)]


def height512(height):
    h = [(height[(2 * y) * N + 2 * x] + height[(2 * y) * N + 2 * x + 1] +
          height[(2 * y + 1) * N + 2 * x] + height[(2 * y + 1) * N + 2 * x + 1]) * .25
         for y in range(HN) for x in range(HN)]
    s = sorted(h)
    a, b = s[int(.02 * len(s))], s[int(.98 * len(s))]
    if b <= a:
        return [.5] * (HN * HN)
    return [min(1.0, max(0.0, (v - a) / (b - a))) for v in h]


def normal_bytes(h, strength, n=HN):
    out = bytearray()
    for y in range(n):
        u, m, d = ((y - 1) % n) * n, y * n, ((y + 1) % n) * n
        for x in range(n):
            l, r = (x - 1) % n, (x + 1) % n
            gx = (h[u + r] + 2 * h[m + r] + h[d + r] - h[u + l] - 2 * h[m + l] - h[d + l]) / 4
            gy = (h[d + l] + 2 * h[d + x] + h[d + r] - h[u + l] - 2 * h[u + x] - h[u + r]) / 4
            nx, ny = -gx * strength, gy * strength
            k = 127.5 / math.sqrt(nx * nx + ny * ny + 1)
            out += bytes((clamp8(127.5 + nx * k), clamp8(127.5 + ny * k), clamp8(127.5 + k)))
    return out


# ------------------------------------------------------------------ MAEDCHEN teal court silk
def gen_maedchen_teal():
    rng = random.Random("icw2-maedchen-teal")
    broad = plane(rng, 3, 3)
    sheen = plane(rng, 5, 2)
    fine = plane(rng, 90, 2)
    micro = plane(rng, 20, 2)
    mask = wreath_mask([(256, 256), (768, 256), (256, 768), (768, 768)], 188)
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        v = y / N
        for x in range(N):
            u = x / N
            k = y * N + x
            # fine satin warp rib + faint diagonal twill, periodic
            rib = math.cos(TAU * (v * 192 + .35 * math.sin(TAU * (u * 8 + v * 2))))
            twl = math.cos(TAU * (u * 80 + v * 80 + .25 * math.sin(TAU * v * 4)))
            slub = math.sin(TAU * (v * 46 + .6 * micro[k]))  # broad irregular weft bands
            lum = .52 * (broad[k] - .5) + .40 * (sheen[k] - .5) + .10 * (fine[k] - .5) + .10 * (micro[k] - .5)
            s = 1.0 + .42 * lum + .022 * rib + .014 * twl + .022 * slub
            base = (21.0 * s, 80.0 * s, 92.0 * s)
            m = mask[k]
            hi = lerp(0.30, 0.95, sstep(.2, .9, sheen[k] + .35 * (broad[k] - .5)))
            # tone-on-tone woven wreath: lighter teal satin floats
            target = (38.0 + 24.0 * hi, 108.0 + 30.0 * hi, 121.0 + 29.0 * hi)
            col = mix3(base, target, m * (.42 + .20 * hi))
            # faint warm silver thread catch on motif crest + warp sparkle
            glint = m * m * sstep(.66, .96, sheen[k]) * .55
            col = (col[0] + 17 * glint + 1.6 * rib, col[1] + 15 * glint + 1.4 * twl, col[2] + 10 * glint)
            rows[k] = col
            hgt[k] = 34.0 * m + 5.0 * sheen[k] + 2.2 * broad[k] + .9 * rib + .6 * micro[k]
    return to_bytes(rows), hgt


# ------------------------------------------------------------------ MAEDCHEN ivory brocade
def gen_maedchen_ivory():
    rng = random.Random("icw2-maedchen-ivory")
    broad = plane(rng, 3, 3)
    sheen = plane(rng, 6, 2)
    fine = plane(rng, 110, 2)
    micro = plane(rng, 24, 2)
    mask = sprig_mask(4, 4, 134, angle=-.86, alternate=True)
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        v = y / N
        for x in range(N):
            u = x / N
            k = y * N + x
            twl = math.cos(TAU * (u * 96 + v * 96 + .25 * math.sin(TAU * v * 5)))
            rib = math.cos(TAU * (v * 224 + .4 * math.sin(TAU * (u * 10 + v * 2))))
            slub = math.sin(TAU * (v * 38 + .8 * micro[k]))
            lum = .58 * (broad[k] - .5) + .40 * (sheen[k] - .5) + .10 * (micro[k] - .5) + .06 * (fine[k] - .5)
            s = 1.0 + .21 * lum + .016 * rib + .013 * twl + .018 * slub
            base = (158.0 * s, 145.0 * s, 119.0 * s)
            m = mask[k]
            hi = sstep(.25, .85, sheen[k] + .25 * (broad[k] - .5))
            target = (190.0 + 16.0 * hi, 174.0 + 16.0 * hi, 138.0 + 16.0 * hi)
            col = mix3(base, target, m * (.46 + .16 * hi))
            # a little warm stitch-shadow right beneath motif edges keeps it woven not printed
            bevel = m - mask[y * N + (x - 1) % N]
            col = (col[0] + 8 * bevel, col[1] + 7 * bevel, col[2] + 4 * bevel)
            glint = m * m * sstep(.68, .97, sheen[k]) * .5
            col = (col[0] + 10 * glint, col[1] + 9 * glint, col[2] + 4 * glint)
            rows[k] = col
            hgt[k] = 30.0 * m + 5.0 * sheen[k] + 2.0 * broad[k] + .8 * rib + .7 * micro[k]
    return to_bytes(rows), hgt


# ------------------------------------------------------------------ MAEDCHEN / IMPERATOR cyan glyph emissive
def gen_aether_glyphs():
    """Sparing cyan aether accents: a ring of small invented runes + drifting sparks on black.
    Used only on the heirs' codex/scroll and the Vanguard holo ring; not a base colour."""
    rng = random.Random("icw2-aether-glyph")
    n = 512
    mask = [0.0] * (n * n)
    # outer thin partial rings broken into arcs with gaps
    for R, segs, wd, amp in ((196, 18, 1.6, .75), (186, 12, 1.0, .45), (112, 9, 1.3, .60)):
        for s in range(segs):
            a0 = TAU * s / segs + rng.uniform(.03, .12)
            span = TAU / segs * rng.uniform(.42, .68)
            for q in range(int(span * R * 1.6)):
                th = a0 + q / (span * R * 1.6) * span
                rr = R + 2.0 * math.sin(th * 7 + s)
                cx, cy = 256 + rr * math.cos(th), 256 + rr * math.sin(th)
                for yy in range(int(cy - wd - 1), int(cy + wd + 2)):
                    for xx in range(int(cx - wd - 1), int(cx + wd + 2)):
                        d2 = (xx + .5 - cx) ** 2 + (yy + .5 - cy) ** 2
                        if d2 < wd * wd:
                            v = amp * (1 - d2 / (wd * wd)) ** .7 * rng.uniform(.86, 1.0)
                            i = yy * n + xx
                            if v > mask[i]:
                                mask[i] = v
    # invented angular glyphs: short rune strokes drawn from a tiny deterministic vocabulary
    def seg(x0, y0, x1, y1, wd, amp):
        dx, dy = x1 - x0, y1 - y0
        ln = math.hypot(dx, dy)
        for q in range(int(ln * 2) + 1):
            t = q / max(1, ln * 2)
            cx, cy = x0 + dx * t, y0 + dy * t
            for yy in range(int(cy - wd - 1), int(cy + wd + 2)):
                for xx in range(int(cx - wd - 1), int(cx + wd + 2)):
                    if not (0 <= xx < n and 0 <= yy < n):
                        continue
                    d2 = (xx + .5 - cx) ** 2 + (yy + .5 - cy) ** 2
                    if d2 < wd * wd:
                        v = amp * (1 - d2 / (wd * wd)) ** .65
                        i = yy * n + xx
                        if v > mask[i]:
                            mask[i] = v
    for R, count, amp in ((196, 18, .78), (112, 10, .55)):
        for k in range(count):
            th = TAU * k / count + .1
            cx, cy = 256 + R * math.cos(th), 256 + R * math.sin(th)
            # local basis: radial r, tangent t
            rx, ry = math.cos(th), math.sin(th)
            tx, ty = -math.sin(th), math.cos(th)
            # 3-4 stroke rune chosen from tiny stroke vocabulary
            for h in range(3):
                a = rng.uniform(-9, 9); b = rng.uniform(-9, 9)
                c = rng.uniform(-9, 9); d = rng.uniform(-9, 9)
                if h == 0:
                    x0, y0 = cx - tx * 7 + rx * 8, cy - ty * 7 + ry * 8
                    x1, y1 = cx + tx * 7 + rx * 8, cy + ty * 7 + ry * 8
                else:
                    x0, y0 = cx + tx * a - rx * 9, cy + ty * a - ry * 9
                    x1, y1 = cx + tx * c + rx * b, cy + ty * c + ry * b
                seg(x0, y0, x1, y1, 1.15, amp)
    # sparse motes on the ring side, kept clear of borders
    for _ in range(24):
        th = rng.uniform(0, TAU); rr = rng.uniform(120, 212)
        cx, cy = 256 + rr * math.cos(th), 256 + rr * math.sin(th)
        if not (40 < cx < 472 and 40 < cy < 472):
            continue
        r = rng.uniform(.8, 1.9)
        for yy in range(int(cy - r * 3), int(cy + r * 3) + 1):
            for xx in range(int(cx - r * 3), int(cx + r * 3) + 1):
                d = math.hypot(xx + .5 - cx, yy + .5 - cy)
                v = max(0.0, 1 - d / (r * 2.4)) ** 1.6
                i = yy * n + xx
                if 0 <= i < n * n and v > mask[i]:
                    mask[i] = v
    # tint cyan/aqua only where there is light; pure black elsewhere
    rgba = bytearray(n * n * 4)
    for i in range(n * n):
        a = min(1.0, mask[i])
        g = min(255.0, 255.0 * a ** .85)
        rgba[i * 4] = int(18 * g / 255 + 0.5)
        rgba[i * 4 + 1] = int(226 * g / 255 + 0.5)
        rgba[i * 4 + 2] = int(255 * g / 255 + 0.5)
        rgba[i * 4 + 3] = 255
    return bytes(rgba)


# ------------------------------------------------------------------ HEIR MALE teal tailcoat
def gen_heir_male_teal():
    rng = random.Random("icw2-heir-male-teal")
    broad = plane(rng, 4, 3)
    sheen = plane(rng, 7, 2)
    fine = plane(rng, 100, 2)
    micro = plane(rng, 22, 2)
    mask = sprig_mask(4, 4, 132, angle=-.72, alternate=True)
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        v = y / N
        for x in range(N):
            u = x / N
            k = y * N + x
            # broken chevron suiting weave under the jacquard
            col_id = int(u * 12)
            sx = (u * 12) % 1.0
            dirn = 1.0 if col_id % 2 == 0 else -1.0
            rib = math.cos(TAU * (v * 88 + dirn * sx * 2.2 + .3 * math.sin(TAU * v * 3)))
            twl = math.cos(TAU * (u * 144 - v * 72 + .3 * micro[k]))
            lum = .50 * (broad[k] - .5) + .40 * (sheen[k] - .5) + .12 * (micro[k] - .5)
            s = 1.0 + .30 * lum + .035 * rib + .018 * twl
            base = (15.0 * s, 64.0 * s, 74.0 * s)
            m = mask[k]
            hi = sstep(.22, .86, sheen[k] + .30 * (broad[k] - .5))
            target = (37.0 + 22.0 * hi, 105.0 + 27.0 * hi, 113.0 + 25.0 * hi)
            col = mix3(base, target, m * (.44 + .16 * hi))
            bevel = m - mask[y * N + (x - 1) % N]
            col = (col[0] + 7 * bevel, col[1] + 10 * bevel, col[2] + 9 * bevel)
            # tiny old-gold metallic thread at sprig joints (sparing, sparse)
            glint = m * m * sstep(.70, .97, sheen[k]) * .55
            col = (col[0] + 17 * glint, col[1] + 14 * glint, col[2] + 5 * glint)
            rows[k] = col
            hgt[k] = 30.0 * m + 3.0 * rib + 5.0 * sheen[k] + 2.0 * broad[k] + .6 * micro[k]
    return to_bytes(rows), hgt


# ------------------------------------------------------------------ SOVEREIGN (vanguard) obsidian barathea
def gen_sovereign_ink_coat():
    rng = random.Random("icw2-sovereign-ink")
    broad = plane(rng, 4, 3)
    sheen = plane(rng, 5, 2)
    fine = plane(rng, 120, 2)
    micro = plane(rng, 28, 2)
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        v = y / N
        for x in range(N):
            u = x / N
            k = y * N + x
            # small broken herringbone (barathea): 16 woven columns, fine repping
            cols = 16
            col_id = int(u * cols)
            sx = u * cols - col_id
            dirn = 1.0 if col_id % 2 == 0 else -1.0
            rib = math.cos(TAU * (v * 86 + dirn * sx * 2.1))
            rep = math.cos(TAU * (v * 150 + .25 * dirn * sx))
            denier = math.sin(TAU * (u * 5 + .22 * math.sin(TAU * (v * 3 + .2))))
            lum = .52 * (broad[k] - .5) + .42 * (sheen[k] - .5) + .12 * (micro[k] - .5) + .06 * (fine[k] - .5)
            s = 1.0 + .62 * lum + .074 * rib + .026 * rep + .028 * denier
            r, g, b = 27.0 * s, 31.0 * s, 44.0 * s
            # cool indigo sheen on raised twill crowns
            crown = sstep(.35, .95, rib)
            g += 3.0 * crown * (.4 + sheen[k]); b += 6.0 * crown * (.4 + sheen[k]); r += 1.5 * crown
            # sparse old-gold pin-thread flecks, hand-finished officer cloth
            fl = sstep(.80, .93, fine[k]) * sstep(.55, .82, micro[k])
            r += 36.0 * fl; g += 25.0 * fl; b += 7.0 * fl
            rows[k] = (r, g, b)
            hgt[k] = 10.0 * rib + 3.0 * rep + 12.0 * sheen[k] + 8.0 * broad[k] + 2.5 * micro[k] + 3.0 * fl
    return to_bytes(rows), hgt


# ------------------------------------------------------------------ SOVEREIGN (male citizen) soot regalia
def gen_sovereign_soot():
    rng = random.Random("icw2-sovereign-soot")
    broad = plane(rng, 4, 3)
    sheen = plane(rng, 6, 2)
    fine = plane(rng, 92, 2)
    micro = plane(rng, 24, 2)
    mask = sprig_mask(4, 4, 126, angle=-.90, alternate=True)
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        v = y / N
        for x in range(N):
            u = x / N
            k = y * N + x
            # diagonal soot twill of a heavy court doublet
            twl = math.cos(TAU * (u * 112 + v * 112 + .25 * math.sin(TAU * u * 4)))
            rep = math.cos(TAU * (v * 208 + .3 * math.sin(TAU * (u * 12))))
            lum = .55 * (broad[k] - .5) + .40 * (sheen[k] - .5) + .12 * (micro[k] - .5) + .06 * (fine[k] - .5)
            s = 1.0 + .36 * lum + .045 * twl + .018 * rep
            base = (32.0 * s, 31.0 * s, 35.0 * s)
            m = mask[k]
            hi = sstep(.22, .88, sheen[k] + .3 * (broad[k] - .5))
            # antique bronze thread: muted, not bright gold
            target = (108.0 + 34.0 * hi, 84.0 + 26.0 * hi, 48.0 + 13.0 * hi)
            col = mix3(base, target, m * (.34 + .20 * hi))
            bevel = m - mask[y * N + (x - 1) % N]
            col = (col[0] + 6 * bevel, col[1] + 5 * bevel, col[2] + 4 * bevel)
            rows[k] = col
            hgt[k] = 28.0 * m + 3.0 * twl + 4.0 * sheen[k] + 2.0 * broad[k] + .6 * micro[k]
    return to_bytes(rows), hgt


# ------------------------------------------------------------------ IMPERATOR oxblood velvet
def gen_imperator_velvet():
    rng = random.Random("icw2-imperator-velvet")
    broad = plane(rng, 3, 3)
    sheen = plane(rng, 5, 2)
    fine = plane(rng, 150, 2)
    micro = plane(rng, 36, 2)
    mask = wreath_mask([(256, 256), (768, 256), (256, 768), (768, 768)], 176)
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        v = y / N
        for x in range(N):
            u = x / N
            k = y * N + x
            # silk-pile velvet: broad soft sheen drifts + directional pile grain
            drape = math.cos(TAU * (v * 3 + .25 * math.sin(TAU * (u * 2 + .3))))
            pile = math.cos(TAU * (u * 160 + .6 * math.sin(TAU * v * 32)) ) * .5 + .5
            lum = .58 * (broad[k] - .5) + .44 * (sheen[k] - .5) + .10 * (micro[k] - .5) + .05 * (fine[k] - .5)
            s = 1.0 + .30 * lum + .035 * drape + .020 * pile
            base = (70.0 * s, 16.0 * s, 23.0 * s)
            m = mask[k]
            hi = sstep(.25, .85, sheen[k] + .25 * (broad[k] - .5))
            # crushed-velvet jacquard: slightly lighter cardinal-crimson pile where the wreath lies
            target = (93.0 + 22.0 * hi, 24.0 + 12.0 * hi, 31.0 + 13.0 * hi)
            col = mix3(base, target, m * (.42 + .18 * hi))
            bevel = m - mask[y * N + (x - 1) % N]
            col = (col[0] + 7 * bevel, col[1] + 3 * bevel, col[2] + 3 * bevel)
            # tiny wine-red pile sheen on crests
            crest = sstep(.66, .95, sheen[k]) * (.25 + .75 * m)
            col = (col[0] + 13 * crest, col[1] + 4 * crest, col[2] + 5 * crest)
            rows[k] = col
            hgt[k] = 22.0 * m + 5.0 * sheen[k] + 2.0 * broad[k] + 1.4 * pile + 1.0 * micro[k]
    return to_bytes(rows), hgt



# ------------------------------------------------------------------ IMPERATOR gilded bronze featherwork
def gen_imperator_bronze():
    rng = random.Random("icw2-imperator-bronze")
    broad = plane(rng, 4, 3)
    bloom = plane(rng, 9, 4)
    fine = plane(rng, 96, 2)
    micro = plane(rng, 42, 2)
    cols, nrows = 6, 8
    pu, pv = N / cols, N / nrows
    cover = [0.0] * (N * N)
    relief = [0.0] * (N * N)
    for r in range(-1, nrows + 1):
        cy = (r + .5) * pv
        for c in range(cols):
            cx = (c + .5 + (.5 if r & 1 else 0)) * pu
            ang = math.pi / 2 + rng.uniform(-.105, .105)
            ca, sa = math.cos(ang), math.sin(ang)
            la, lb = 112.0, 56.0
            ext = int(la + 2)
            for yy in range(int(cy) - ext, int(cy) + ext + 1):
                dy = yy + .5 - cy
                row = (yy % N) * N
                for xx in range(int(cx) - ext, int(cx) + ext + 1):
                    dx = xx + .5 - cx
                    a = dx * ca + dy * sa
                    b = -dx * sa + dy * ca
                    wb = lb * (1 - .37 * (a / la))
                    if wb <= 1:
                        continue
                    q = (a / la) ** 2 + (b / wb) ** 2
                    if q >= 1.0:
                        continue
                    edge = 1 - sstep(.50, 1.0, q)
                    rach = math.exp(-(b / (lb * .072 + .45)) ** 2)
                    # barbs sweep out and down from the quill; slightly wanders along the vane
                    sweep = math.cos(TAU * (a * .098 - abs(b) * .135 + .16 * math.sin(a * .06)))
                    sweep = .5 + .5 * sweep
                    tipfade = 1 - .35 * sstep(.45, 1.0, a / la)
                    val = edge * (.45 + .25 * rach + .19 * sweep * tipfade + .055 * math.sin(a * .46 + b * .08))
                    k = row + xx % N
                    cover[k] = 1.0
                    relief[k] = val
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        for x in range(N):
            k = y * N + x
            b0 = broad[k] - .5
            f0 = fine[k] - .5
            bl = bloom[k]
            if cover[k] > 0.0:
                t = min(1.0, max(0.0, (relief[k] - .40) / .55))
                if t < .5:
                    col = mix3((64.0, 40.0, 21.0), (196.0, 141.0, 67.0), t * 2)
                else:
                    col = mix3((196.0, 141.0, 67.0), (250.0, 205.0, 120.0), (t - .5) * 2)
                shade = 1.0 + .22 * b0 + .10 * f0 + .05 * (micro[k] - .5)
                col = (col[0] * shade, col[1] * shade, col[2] * shade)
                recess = 1.0 - t
                pat = recess * recess * (.12 + .88 * sstep(.42, .68, bl + .16 * f0)) * (.78 + .22 * sstep(.30, .70, micro[k]))
                # rubbed gilding catches the highest relief
                gl = sstep(.70, 1.0, t) * .35
                col = (col[0] + 22 * gl, col[1] + 18 * gl, col[2] + 8 * gl)
                pat_amt = min(.46, .70 * pat)
                col = mix3(col, (60.0, 108.0, 92.0), pat_amt)
                hgt[k] = relief[k] + .035 * f0 + .02 * b0
            else:
                # hammered, oxidised field between the feathertips; patina settles here
                s = .90 + .28 * b0 + .16 * f0 + .10 * (micro[k] - .5)
                col = (160.0 * s, 118.0 * s, 62.0 * s)
                # bronze glints on hammer peaks
                gl = sstep(.55, .85, fine[k]) * .4
                col = (col[0] + 15 * gl, col[1] + 11 * gl, col[2] + 4 * gl)
                pat = sstep(.46, .70, bl + .12 * b0)
                col = mix3(col, (60.0, 108.0, 92.0), .34 * pat)
                hgt[k] = .16 + .12 * f0 + .10 * b0
            rows[k] = col
    return to_bytes(rows), hgt



# ------------------------------------------------------------------ fur engine (layered short fibres, no woodgrain)
def fur_fields(rng, count, flow, lrange, wrange, curl, light_frac=.62, jitter=.20, length_power=1.0, curl_bias=0.0, root_dark=1.0):
    """Stamp thousands of short, curved, tapered fibres following a smooth local flow field.
    Returns signed fibre light (for colour) and positive piled height (for normal)."""
    signed = [0.0] * (N * N)
    piled = [0.0] * (N * N)
    for k in range(count):
        x = rng.random() * N
        y = rng.random() * N
        ang = flow(x / N, y / N) + rng.gauss(0, jitter)
        L = rng.uniform(lrange[0], lrange[1]) ** length_power if length_power != 1.0 else rng.uniform(lrange[0], lrange[1])
        hw = rng.uniform(wrange[0], wrange[1])
        curv = rng.gauss(curl_bias, curl)
        sign = 1.0 if rng.random() < light_frac else -1.0
        amp = rng.uniform(.42, 1.0) * (1.0 if sign > 0 else rng.uniform(.55, 1.0) * root_dark)
        steps = max(4, int(L))
        for q in range(steps):
            t = q / steps
            ang += curv / steps
            x += math.cos(ang)
            y += math.sin(ang)
            env = math.sin(math.pi * (t * .97 + .015)) ** .58
            half = hw * (.30 + .70 * env)
            nx, ny = -math.sin(ang), math.cos(ang)
            reach = int(half * 1.75) + 1
            core = amp * env
            for d in range(-reach, reach + 1):
                prof = math.exp(-(d / (half * .82 + .18)) ** 2)
                if prof < .055:
                    continue
                px = int(x + nx * d)
                py = int(y + ny * d)
                i = (py % N) * N + (px % N)
                signed[i] += sign * core * prof
                piled[i] += core * prof * hw
    return signed, piled


# ------------------------------------------------------------------ LION tawny coat
def gen_lion_coat():
    rng = random.Random("icw2-lion-coat")
    broad = plane(rng, 4, 3)
    tuft = plane(rng, 17, 3)
    fine = plane(rng, 54, 2)
    # a varigrained warm flow: flank fur lying in soft whorls, never vertical columns
    def flow(u, v):
        return (.52 * math.sin(TAU * (v * 1.10 + .20 * math.sin(TAU * u)))
                + .36 * math.sin(TAU * (u * 1.0 + v * .35 + .2))
                + .22 * math.cos(TAU * (v * 2.0 - u * .5)))
    signed, piled = fur_fields(rng, 15000, flow, (15, 40), (1.05, 2.45), .32, light_frac=.64, jitter=.24)
    # three colour planes: shadow, body and sunlit golden tips
    shadow = (98.0, 66.0, 37.0)
    body = (158.0, 114.0, 65.0)
    tip = (206.0, 163.0, 103.0)
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        for x in range(N):
            k = y * N + x
            b = broad[k]
            t = tuft[k]
            # deeper russet in hollows, tawny gold on the rises
            base = mix3(shadow, body, sstep(.28, .68, .55 * b + .45 * t))
            f = math.tanh(signed[k] * .55)
            if f >= 0:
                col = mix3(base, tip, .72 * f)
            else:
                col = mix3(base, (69.0, 44.0, 26.0), .58 * (-f))
            shade = 1.0 + .22 * (b - .5) + .14 * (t - .5) + .05 * (fine[k] - .5)
            # warm rim on the crest of each tuft
            crest = sstep(.58, .90, t + .22 * f) * .18
            col = (col[0] * shade + 14 * crest, col[1] * shade + 11 * crest, col[2] * shade + 6 * crest)
            rows[k] = col
            hgt[k] = piled[k] + 900.0 * (t - .5) + 420.0 * (b - .5)
    return to_bytes(rows), hgt



# ------------------------------------------------------------------ LION russet mane
def gen_lion_mane():
    rng = random.Random("icw2-lion-mane")
    broad = plane(rng, 5, 3)
    lock = plane(rng, 13, 3)
    fine = plane(rng, 60, 2)
    def flow(u, v):
        return (1.02 * math.sin(TAU * (v * .94 + .26 * math.sin(TAU * u)))
                + .52 * math.sin(TAU * (u * .82 - v * .37 + .12))
                + .26 * math.cos(TAU * (v * 2.15 + u * .4)))
    signed, piled = fur_fields(rng, 5600, flow, (42, 118), (2.4, 5.0), .62, light_frac=.58, jitter=.32, root_dark=1.0)
    deep = (34.0, 18.0, 13.0)
    auburn = (100.0, 49.0, 25.0)
    gold = (181.0, 110.0, 53.0)
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        for x in range(N):
            k = y * N + x
            b, l = broad[k], lock[k]
            base = mix3(deep, auburn, sstep(.24, .70, .50 * b + .50 * l))
            f = math.tanh(signed[k] * .50)
            if f >= 0:
                col = mix3(base, gold, .78 * f)
            else:
                col = mix3(base, (24.0, 13.0, 10.0), .55 * (-f))
            shade = 1.0 + .26 * (b - .5) + .16 * (l - .5) + .06 * (fine[k] - .5)
            # copper glints on the bends of each lock
            glint = sstep(.62, .93, l + .20 * f) * .22
            col = (col[0] * shade + 24 * glint, col[1] * shade + 14 * glint, col[2] * shade + 6 * glint)
            rows[k] = col
            hgt[k] = piled[k] + 1300.0 * (l - .5) + 700.0 * (b - .5)
    return to_bytes(rows), hgt


# ------------------------------------------------------------------ HOUND obsidian coat
def gen_hound_coat():
    rng = random.Random("icw2-hound-coat")
    broad = plane(rng, 4, 3)
    sheen = plane(rng, 9, 2)
    fine = plane(rng, 48, 2)
    def flow(u, v):
        return (.38 * math.sin(TAU * (v * 1.15 + .22 * math.sin(TAU * u)))
                + .34 * math.sin(TAU * (u * .72 + v * .58 + .08))
                + .18 * math.cos(TAU * (v * 2.05 - u * .35)) + .20 * math.sin(TAU * (u * 1.7 + .2)) - .10)
    signed, piled = fur_fields(rng, 12500, flow, (26, 62), (1.15, 2.45), .34, light_frac=.58, jitter=.23)
    shadow = (23.0, 25.0, 34.0)
    body = (47.0, 51.0, 65.0)
    tip = (94.0, 103.0, 127.0)
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        for x in range(N):
            k = y * N + x
            b, t = broad[k], sheen[k]
            base = mix3(shadow, body, sstep(.25, .72, .55 * b + .45 * t))
            f = math.tanh(signed[k] * .56)
            if f >= 0:
                col = mix3(base, tip, .58 * f)
            else:
                col = mix3(base, (15.0, 16.0, 23.0), .55 * (-f))
            shade = 1.0 + .24 * (b - .5) + .18 * (t - .5) + .05 * (fine[k] - .5)
            # cold blue gleam where the short coat lies smooth
            gleam = sstep(.58, .90, t + .18 * f) * .24
            col = (col[0] * shade + 4 * gleam, col[1] * shade + 10 * gleam, col[2] * shade + 22 * gleam)
            # a few warm brindle undertones in the undercoat, very muted
            under = (.3 + .7 * f) * sstep(.60, .82, b) * .12
            col = (col[0] + 16 * under, col[1] + 8 * under, col[2] - 4 * under)
            rows[k] = col
            hgt[k] = piled[k] + 650.0 * (t - .5) + 320.0 * (b - .5)
    return to_bytes(rows), hgt



# ------------------------------------------------------------------ HOUND garnet harness leather
def gen_hound_harness():
    rng = random.Random("icw2-hound-harness")
    broad = plane(rng, 4, 3)
    bloom = plane(rng, 10, 3)
    grain = plane(rng, 108, 2)
    fine = plane(rng, 170, 1)
    micro = plane(rng, 26, 2)
    shade = [1.0] * (N * N)
    relief = [0.0] * (N * N)
    # a handful of natural, meandering hide creases with soft raised shoulders
    for _ in range(128):
        x, y = rng.random() * N, rng.random() * N
        t = .48 + rng.uniform(-1.25, 1.25)
        ln, wd = rng.uniform(48, 280), rng.uniform(1.15, 2.9)
        phase, freq = rng.random() * TAU, rng.uniform(.018, .054)
        turn = rng.uniform(.35, 1.0) * .62 * rng.choice((-1, 1))
        gain = rng.uniform(.24, .42)
        for q in range(int(ln) + 1):
            f = q / ln
            taper = math.sin(math.pi * f) ** .55
            half = wd * taper
            a = t + turn * math.sin(phase + q * freq) * .6
            ci, si = math.cos(a), math.sin(a)
            if half > .3:
                g = gain * taper
                span = int(half * 2.3 + 1.5)
                for w in range(-span, span + 1):
                    dd = w / (half + .35)
                    if abs(dd) < 2.2:
                        kk = math.exp(-1.65 * dd * dd)
                        i = int(y + w * ci) % N * N + int(x - w * si) % N
                        shade[i] *= (1 - g * kk) * (1 + g * .16 * math.exp(-((abs(dd) - 1.35) / .38) ** 2))
                        relief[i] += -.42 * kk + .10 * math.exp(-((abs(dd) - 1.35) / .38) ** 2)
            x += ci
            y += si
    # sparse waxed-flax saddle stitches: two short, gently sagging runs
    marks = {}
    for cx, cy, ang, count, pitch, ln, wd, sag in ((300, 318, .10, 12, 20, 13, 3.8, 10), (744, 718, -.98, 7, 20, 13, 3.6, 9)):
        c, s = math.cos(ang), math.sin(ang)
        for m in range(count):
            d = (m - (count - 1) / 2) * pitch
            h = max(pitch * (count - 1) / 2, 1)
            off = sag * (1 - (d / h) ** 2)
            slope = -2 * sag * d / (h * h)
            sx, sy = cx + d * c - off * s, cy + d * s + off * c
            ta = ang + math.atan(slope)
            ct, st = math.cos(ta), math.sin(ta)
            hl, hw = ln / 2, wd / 2
            for yy in range(int(sy - hl) - 2, int(sy + hl) + 3):
                for xx in range(int(sx - hl) - 2, int(sx + hl) + 3):
                    dx, dy = xx + .5 - sx, yy + .5 - sy
                    al, ac = dx * ct + dy * st, -dx * st + dy * ct
                    q = (al / hl) ** 2 + (ac / hw) ** 2
                    if q < 1:
                        cov = 1 - sstep(.52, 1.0, q)
                        lift = .40 + .28 * (1 - (ac / hw) ** 2)
                        i = (yy % N) * N + (xx % N)
                        if cov > marks.get(i, (0, 0))[0]:
                            marks[i] = (cov, lift)
    thread = (178.0, 139.0, 98.0)
    rows = [None] * (N * N)
    hgt = [0.0] * (N * N)
    for y in range(N):
        for x in range(N):
            k = y * N + x
            b, t, g, f, m = broad[k], bloom[k], grain[k], fine[k], micro[k]
            # variegated garnet hide: deep wine heart, warm worn-brown edges
            s = shade[k] * (1.0 + .34 * (b - .5) + .18 * (t - .5) + .07 * (g - .5) + .05 * (m - .5))
            pit = 1 - sstep(.28, .45, f)
            s *= 1.0 - .11 * pit
            col = (96.0 * s, 32.0 * s, 31.0 * s)
            wear = sstep(.54, .79, b + .20 * (t - .5)) * (.62 + .38 * g)
            worn = (154.0 * shade[k], 79.0 * shade[k], 57.0 * shade[k])
            col = mix3(col, worn, .36 * wear)
            # soft wet-rubbed sheen across the lifted grain
            sheen = sstep(.62, .92, t) * g * .13
            col = (col[0] + 20 * sheen, col[1] + 9 * sheen, col[2] + 8 * sheen)
            # greasy dark bloom gathering in pores and creases
            soil = (1 - shade[k]) * 0.8
            col = (col[0] * (1 - .22 * soil), col[1] * (1 - .16 * soil), col[2] * (1 - .14 * soil))
            lift = 0.0
            if k in marks:
                cov, lift = marks[k]
                col = mix3(col, (thread[0] * (.86 + .12 * lift), thread[1] * (.86 + .12 * lift), thread[2] * (.86 + .12 * lift)), .84 * cov)
                col = (col[0] + 8 * cov * lift, col[1] + 7 * cov * lift, col[2] + 5 * cov * lift)
            rows[k] = col
            hgt[k] = relief[k] + .24 * (g - .5) + .22 * (t - .5) + .045 * (f - .5) - .10 * pit + .42 * lift
    return to_bytes(rows), hgt



# ================================================================== GIMP 3.2 export + verification
import gi
gi.require_version("Gimp", "3.0")
gi.require_version("Gegl", "0.4")
from gi.repository import Gegl, Gimp, Gio


def rect(w, h):
    return Gegl.Rectangle.new(0, 0, w, h)


def save(path, w, h, data, alpha=False, quality=.88):
    """Write pixels into a GIMP image and export via the PDB file-jpeg-export / file-png-export."""
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    img = Gimp.Image.new(w, h, Gimp.ImageBaseType.RGB)
    kind = Gimp.ImageType.RGBA_IMAGE if alpha else Gimp.ImageType.RGB_IMAGE
    layer = Gimp.Layer.new(img, "map", w, h, kind, 100.0, Gimp.LayerMode.NORMAL)
    img.insert_layer(layer, None, 0)
    buf = layer.get_buffer()
    buf.set(rect(w, h), FMT4 if alpha else FMT3, bytes(data))
    buf.flush()
    png = path.endswith(".png")
    proc = Gimp.get_pdb().lookup_procedure("file-png-export" if png else "file-jpeg-export")
    cfg = proc.create_config()
    opts = {"run-mode": Gimp.RunMode.NONINTERACTIVE, "image": img, "file": Gio.File.new_for_path(full)}
    if png:
        opts.update({"compression": 9, "interlaced": False, "bkgd": False, "offs": False, "phys": False, "time": False})
    else:
        opts.update({"quality": quality, "sub-sampling": "sub-sampling-1x1", "optimize": True, "progressive": False})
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


# Every shipped map. Fixed-seed generators above; byte caps frozen at the head of this file.
# primarySlot is the intended Principled BSDF material; otherSlots are same-family candidates the
# consumer may redirect or tint without changing the authored hue.
JOBS = [
    dict(name="ICW2_MAEDCHEN_TEAL_SILK", stem="icw2_maedchen_teal_silk_1024", gen=gen_maedchen_teal,
         normal=1.5, actors=["heir_female", "maedchen"], model="public/models/rigged/heir_female_rigged.glb",
         primarySlot="MAT-HFE-TealCourtSilk", otherSlots=["MAT-HFE-TealShadow"], role="Court silk wreath jacquard, teal/aqua",
         notes="Tone-on-tone woven laurel wreaths; embossed normal; no metallic tint. Pairs with crimson sash and ivory brocade."),
    dict(name="ICW2_MAEDCHEN_IVORY_BROCADE", stem="icw2_maedchen_ivory_brocade_1024", gen=gen_maedchen_ivory,
         normal=1.3, actors=["heir_female", "maedchen"], model="public/models/rigged/heir_female_rigged.glb",
         primarySlot="MAT-HFE-IvoryLinen", otherSlots=["MAT-HFE-CrimsonSash"], role="Ivory laurel-sprig brocade",
         notes="Warm ivory slubbed grounds with sparse half-drop sprigs; soft embossed weave normal. Alternate use: sash if tinted."),
    dict(name="ICW2_SOVEREIGN_INK_COAT", stem="icw2_sovereign_ink_coat_1024", gen=gen_sovereign_ink_coat,
         normal=0.75, actors=["vanguard", "player_female"], model="public/models/rigged/madchen_vanguard_rigged.glb",
         primarySlot="MAT-MA-VGD-CoatInkWool", otherSlots=["MAT-MA-VGD-CoatLining", "MAT-MA-VGD-TrouserCharcoal"], role="Obsidian barathea coat",
         notes="Near-black ink herringbone broken twill, cool indigo sheen, sparse gold pin-flecks. Deliberately quiet; not a printed motif."),
    dict(name="ICW2_SOVEREIGN_SOOT_BROCADE", stem="icw2_sovereign_soot_brocade_1024", gen=gen_sovereign_soot,
         normal=1.4, actors=["citizen", "player_male", "heir_male"], model="public/models/rigged/civic_citizen_rigged.glb",
         primarySlot="MAT-CH-CTZ-Charcoal", otherSlots=["MAT-CH-CTZ-CharcoalDark", "MAT-CH-CTZ-CharcoalWorn"], role="Soot twill with antique bronze sprigs",
         notes="Male sovereign regalia on the civic citizen rig: charcoal diagonal twill with muted bronze laurel sprigs. Also fits heir_male Charcoal slots."),
    dict(name="ICW2_IMPERATOR_OXBLOOD_VELVET", stem="icw2_imperator_oxblood_velvet_1024", gen=gen_imperator_velvet,
         normal=1.4, actors=["imperator"], model="public/models/rigged/executioner_carnifex_imperii_rigged.glb",
         primarySlot="MAT-EX-CNF-OxbloodCloth", otherSlots=["MAT-EX-CNF-OxbloodHaftWrap", "MAT-EX-CNF-OxbloodDeep"], role="Oxblood crushed-velvet wreath jacquard",
         notes="Deep wine pile with soft drape sheen and raised laurel wreaths. Not felt; roughness should stay velvet-matte."),
    dict(name="ICW2_IMPERATOR_GILDED_BRONZE", stem="icw2_imperator_gilded_bronze_1024", gen=gen_imperator_bronze,
         normal=1.7, actors=["imperator"], model="public/models/rigged/executioner_carnifex_imperii_rigged.glb",
         primarySlot="MAT-EX-CNF-EagleBronze", otherSlots=["MAT-EX-CNF-BrassMask", "MAT-EX-CNF-BrassPatina", "MAT-EX-CNF-BrassBright", "MAT-EX-CNF-BrassDark"], role="Gilded bronze overlapping eagle feathers",
         notes="Overlapping relief feathers with rubbed gilding and verdigris confined to valleys/blooms; metallic bronze stays via Principled metallic constant."),
    dict(name="ICW2_LION_TAWNY_COAT", stem="icw2_lion_tawny_coat_1024", gen=gen_lion_coat,
         normal=6.0, actors=["lion"], model="public/models/rigged/arena_lion_highres_rigged.glb",
         primarySlot="MAT-LC-Lion-Fur", otherSlots=["MAT-LC-Lion-FurLight", "MAT-LC-Lion-Belly"], role="Tawny lion coat fur",
         notes="Layered short curved fibres in soft whorls over warm russet underfur; no vertical woodgrain. Fur normal for Principled Normal Map."),
    dict(name="ICW2_LION_RUSSET_MANE", stem="icw2_lion_russet_mane_1024", gen=gen_lion_mane,
         normal=7.0, actors=["lion"], model="public/models/rigged/arena_lion_highres_rigged.glb",
         primarySlot="MAT-LC-Lion-Mane", otherSlots=["MAT-LC-Lion-ManeGold"], role="Shaggy copper-russet mane",
         notes="Long swirling tapered locks with golden-copper edge glints; rough, warm, matte. No metallic tint."),
    dict(name="ICW2_HOUND_OBSIDIAN_COAT", stem="icw2_hound_obsidian_coat_1024", gen=gen_hound_coat,
         normal=12.0, actors=["hound"], model="public/models/rigged/sovereign_hound_highres_rigged.glb",
         primarySlot="MAT-LC-Hound-Coat", otherSlots=["MAT-LC-Hound-CoatLight", "MAT-LC-Hound-Belly"], role="Obsidian blue-black hound coat",
         notes="Sleek cool slate fur with long flowing waves, faint warm brindle in the undercoat; not vertical woodgrain."),
    dict(name="ICW2_HOUND_GARNET_HARNESS", stem="icw2_hound_garnet_harness_1024", gen=gen_hound_harness,
         normal=1.2, actors=["hound"], model="public/models/rigged/sovereign_hound_highres_rigged.glb",
         primarySlot="MAT-LC-Hound-Leather", otherSlots=["MAT-LC-Hound-Crimson"], role="Garnet harness leather",
         notes="Deep variegated wine hide, soft creases, worn warm edges and two short runs of waxed-flax saddle stitching. Matte leather roughness."),
    dict(name="ICW2_HEIR_MALE_TEAL_JACQUARD", stem="icw2_heir_male_teal_jacquard_1024", gen=gen_heir_male_teal,
         normal=1.6, actors=["heir_male"], model="public/models/rigged/heir_male_rigged.glb",
         primarySlot="MAT-CH-CTZ-Charcoal", otherSlots=["MAT-CH-CTZ-CharcoalWorn", "MAT-CH-CTZ-CharcoalDark"], role="Heir male deep-teal tailcoat jacquard",
         notes="Deep teal chevron suiting under half-drop laurel sprigs; subtle old-gold thread glint at sprig joints."),
]


def main():
    t0 = time.time()
    os.makedirs(os.path.join(ROOT, OUT), exist_ok=True)
    files = []
    bad = []
    for job in JOBS:
        actor0 = job["actors"][0]
        data, hgt = job["gen"]()
        if len(data) != N * N * 3:
            raise RuntimeError("generator returned wrong base size: " + job["stem"])
        base_path = OUT + job["stem"] + ".jpg"
        save(base_path, N, N, data, quality=.88)
        back = reload_rgb(base_path, N, N)
        if len(back) != N * N * 3:
            raise RuntimeError("readback size mismatch: " + base_path)
        b = os.path.getsize(os.path.join(ROOT, base_path))
        if b > BASE_CAP:
            bad.append("%s %d > %d" % (job["stem"], b, BASE_CAP))
        rec = dict(path=base_path, role="baseColor", actors=job["actors"], model=job["model"],
                   materialSlot=job["primarySlot"], alternateSlots=job["otherSlots"],
                   description=job["role"], notes=job["notes"], width=N, height=N, bytes=b,
                   sha256=digest(base_path), generator="GIMP file-jpeg-export", quality=.88, cap=BASE_CAP)
        files.append(rec)
        print("%s_OK %s (%d B)" % (job["name"], base_path, b), flush=True)
        # normal derived from the same authored relief; 512 x 512 tiling tangent-space
        npath = OUT + job["stem"][:-5] + "_normal_512.jpg"
        hh = height512(hgt)
        nb = normal_bytes(hh, job["normal"])
        save(npath, HN, HN, nb, quality=.88)
        nback = reload_rgb(npath, HN, HN)
        if len(nback) != HN * HN * 3:
            raise RuntimeError("readback size mismatch: " + npath)
        nbytes = os.path.getsize(os.path.join(ROOT, npath))
        if nbytes > NORMAL_CAP:
            bad.append("%s %d > %d" % (npath, nbytes, NORMAL_CAP))
        nrec = dict(path=npath, role="normal", actors=job["actors"], model=job["model"],
                    materialSlot=job["primarySlot"], alternateSlots=job["otherSlots"],
                    description=job["role"] + " — tangent-space normal", width=HN, height=HN,
                    bytes=nbytes, sha256=digest(npath), generator="GIMP file-jpeg-export",
                    quality=.88, cap=NORMAL_CAP, strength=job["normal"],
                    derivedFrom=base_path)
        files.append(nrec)
        print("%s_NORMAL_OK %s (%d B)" % (job["name"], npath, nbytes), flush=True)
    # sparse cyan aether/neon glyph ring; RGB on pure black, authored as a small emissive accent only
    g = gen_aether_glyphs()
    if len(g) != 512 * 512 * 4 or any(g[i * 4 + 3] != 255 for i in range(512 * 512)):
        raise RuntimeError("glyph layer must be opaque RGBA")
    g_rgb = bytearray(512 * 512 * 3)
    for i in range(512 * 512):
        g_rgb[i * 3:i * 3 + 3] = g[i * 4:i * 4 + 3]
    gpath = OUT + "icw2_aether_glyphs_512.png"
    save(gpath, 512, 512, g_rgb, alpha=False)
    gb = reload_rgb(gpath, 512, 512)
    if len(gb) != 512 * 512 * 3:
        raise RuntimeError("glyph readback size mismatch")
    gbytes = os.path.getsize(os.path.join(ROOT, gpath))
    if gbytes > EMISSIVE_CAP:
        bad.append("%s %d > %d" % (gpath, gbytes, EMISSIVE_CAP))
    grec = dict(path=gpath, role="emissive", actors=["heir_female", "heir_male", "vanguard", "maedchen"],
                model="shared accent (heir female/male codex; vanguard holo)",
                materialSlot="MAT-HFE-MaleCodexCyan", alternateSlots=["MAT-MA-VGD-HoloCyan", "MAT-MA-VGD-HoloCyanDim", "MAT-MA-VGD-HoloCyanBright"],
                description="Cyan aether rune ring on black; sparse emissive accent only",
                notes="RGB on pure black (#000000); additive or emissive-slot use only, never a baseColor. 512 px to keep it light.",
                width=512, height=512, bytes=gbytes, sha256=digest(gpath), generator="GIMP file-png-export",
                compression=9, cap=EMISSIVE_CAP)
    files.append(grec)
    print("ICW2_AETHER_GLYPHS_OK %s (%d B)" % (gpath, gbytes), flush=True)
    if bad:
        raise RuntimeError("CHECK_FAILED " + "; ".join(bad))
    with open(os.path.join(ROOT, SCRIPT), "rb") as f:
        script_sha = hashlib.sha256(f.read()).hexdigest()
    manifest = dict(
        schema="lex-atlantis/immersive-cast-wave2-textures/1",
        generator=SCRIPT, generatorSha256=script_sha,
        tool="GIMP 3.2.8 batch Python-Fu (procedural maps; no provider image generation)",
        rebuildCommand="/Applications/GIMP.app/Contents/MacOS/gimp -n -i -d -f --no-shm --batch-interpreter=python-fu-eval -b \"exec(open('scripts/gimp/immersive_cast_wave2.py').read())\" --quit",
        sourceProvider="procedural fixed-seed Python in generator (no network, no image-generation credits)",
        frozen=dict(basePx=1024, normalPx=512, emissivePx=512, baseCapBytes=BASE_CAP, normalCapBytes=NORMAL_CAP, emissiveCapBytes=EMISSIVE_CAP,
                    jpegQuality=.88, jpegSubsampling="4:4:4", jpegProgressive=False, orientation="top-left UV origin; tiling periodic; 1 texture unit = one assembled repeat",
                    normalConvention="tangent-space +X right +Y up (GIMP green-up as authored; flip green if consumer uses DirectX)"),
        notes=[
            "Wave 2 PBR skins for the real-time show, authored procedurally after provider image credits were exhausted.",
            "Each base is 1024 px JPEG; each entry with normal has a 512 px tangent-space JPEG derived from its authored relief.",
            "The single PNG is a sparse cyan emissive accent on black; use only on HoloCyan / codex-cyan emissive slots, never as base colour.",
            "Designed for Principled BSDF: wire baseColor to Base Color, normal to Normal Map. Metallic and roughness stay at the material's existing constants (metals: gilded bronze; cloth/fur/leather: dielectric).",
            "Palette matches the rigged actors' glTF factors: heir_female TealCourtSilk/IvoryLinen, vanguard CoatInkWool, executioner OxbloodCloth/EagleBronze, lion Fur/Mane, hound Coat/Leather, heir_male teal Charcoal.",
            "Player sovereign covers both rigs: vanguard (female hero, ink coat) and citizen (male hero, soot brocade), matching runtime gender selection.",
            "Materials were kept rich but restrained: large tonal laurel motifs, quiet dark barathea, embossed featherwork, directional layered fur. No damask all-over repeats, quilt grids or plaid noise.",
            "Wiring note: named materialSlots/alternateSlots are targets for the existing cast kit; the textures are inert until a material node consumes them.",
        ],
        counts=dict(total=len(files), baseColor=sum(1 for r in files if r["role"] == "baseColor"),
                    normal=sum(1 for r in files if r["role"] == "normal"), emissive=sum(1 for r in files if r["role"] == "emissive")),
        files=files,
    )
    with open(os.path.join(ROOT, MANIFEST), "w") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")
    print("IMMERSIVE_CAST_WAVE2_OK %d files, %d bytes, %.1f s" % (len(files), sum(r["bytes"] for r in files), time.time() - t0), flush=True)


main()

