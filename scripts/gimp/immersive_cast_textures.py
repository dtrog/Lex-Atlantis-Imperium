"""Immersive cast + VFX textures: deterministic GIMP 3.2 batch.

Run from the repo root:
  /Applications/GIMP.app/Contents/MacOS/gimp -n -i -d -f --no-shm \
    --batch-interpreter=python-fu-eval \
    -b "exec(open('scripts/gimp/immersive_cast_textures.py').read())" --quit

Inputs : docs/art/immersive-cast/source_*.jpg (generated plates)
Outputs: public/textures/immersive-cast/, public/textures/immersive-vfx/,
         docs/blender/immersive_cast_textures_manifest.json

GIMP loads, scales and exports. GIMP's bundled Python has no numpy, so the
wrap-aware maths (period search, minimum-error cuts, tone mapping, normals)
works on GEGL buffers in plain Python. Fixed seeds, no clock, no network.
"""
import hashlib
import json
import math
import os
import random

import gi
gi.require_version("Gimp", "3.0")
gi.require_version("Gegl", "0.4")
from gi.repository import Gegl, Gimp, Gio

ROOT = os.getcwd()
SRC = "docs/art/immersive-cast/"
CAST = "public/textures/immersive-cast/"
VFX = "public/textures/immersive-vfx/"
SCRIPT = "scripts/gimp/immersive_cast_textures.py"
MANIFEST = "docs/blender/immersive_cast_textures_manifest.json"
FMT3, FMT4 = "R'G'B' u8", "R'G'B'A u8"
CROP, OVERLAP = 8, 64

# ramp: (source-luma percentile, output colour). chroma: share of the plate's own
# hue variation kept on top of the ramp. normal: relief strength. rough: (centre, swing).
MAPS = {
    "ic_ink_twill": dict(ramp=[(1, "07080E"), (50, "10121D"), (97, "2A2D3C")], chroma=0.0),
    "ic_basalt_wool": dict(ramp=[(2, "0B0C12"), (50, "1E1D26"), (97, "35313D")], chroma=0.0, normal=2.2),
    "ic_oxblood_felt": dict(ramp=[(2, "3A0E14"), (50, "641C24"), (97, "7C2A30")], chroma=0.25),
    "ic_ivory_linen": dict(ramp=[(1, "6B5E4C"), (10, "8A7C66"), (50, "C7B899"), (98, "D6C9AC")], chroma=0.1),
    "ic_umber_leather": dict(ramp=[(2, "2E1C12"), (50, "5B3A28"), (98, "8A6042")], chroma=0.1, normal=1.8, rough=(0.68, 0.14)),
    "ic_frost_fur": dict(ramp=[(3, "14131A"), (50, "2A2932"), (90, "6D6A78"), (99.5, "C7B998")], chroma=0.6, normal=2.4),
    "ic_bronze_filigree": dict(ramp=[(3, "2A1F12"), (25, "8A6A32"), (90, "C79A4A"), (99, "D4A44A")], chroma=0.1, normal=2.4, rough=(0.37, 0.2)),
    "ic_blackened_steel": dict(ramp=[(2, "0B0B10"), (50, "24242C"), (85, "33333E"), (98, "4B4B58")], chroma=0.0, normal=1.6, rough=(0.46, 0.16)),
    "ic_honed_steel": dict(ramp=[(2, "4B463E"), (15, "A59F93"), (50, "C9C2B4"), (97, "E4DDCC")], chroma=0.0, rough=(0.22, 0.1)),
    "ic_skin_hatch": dict(ramp=[(0.5, "949494"), (8, "C0C0C0"), (50, "DCDCDC"), (97, "E8E8E8")], chroma=0.0),
}


def rgb(h):
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def clamp8(v):
    return 0 if v < 0 else 255 if v > 255 else int(v + 0.5)


def rect(w, h):
    return Gegl.Rectangle.new(0, 0, w, h)


def load(path, size=1024):
    img = Gimp.file_load(Gimp.RunMode.NONINTERACTIVE, Gio.File.new_for_path(os.path.join(ROOT, path)))
    img.flatten()
    if img.get_width() != size or img.get_height() != size:
        Gimp.context_set_interpolation(Gimp.InterpolationType.LOHALO)
        img.scale(size, size)
    data = img.get_layers()[0].get_buffer().get(rect(size, size), 1.0, FMT3, Gegl.AbyssPolicy.NONE)
    img.delete()
    return bytes(data)


def save(path, w, h, data, alpha=False, quality=0.85):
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
        opts.update({"compression": 9, "interlaced": False, "save-transparent": True, "bkgd": False,
                     "offs": False, "phys": False, "time": False})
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


def reload(path, w, h, fmt):
    img = Gimp.file_load(Gimp.RunMode.NONINTERACTIVE, Gio.File.new_for_path(os.path.join(ROOT, path)))
    if (img.get_width(), img.get_height()) != (w, h):
        raise RuntimeError("bad size: " + path)
    data = bytes(img.get_layers()[0].get_buffer().get(rect(w, h), 1.0, fmt, Gegl.AbyssPolicy.NONE))
    img.delete()
    return data


def luma(px):
    return [0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in px]


def flatten_light(px, n, strength=0.85, g=16):
    """Remove uneven lighting: subtract a bilinear g x g low-pass of the luma."""
    lum, cell = luma(px), n / g
    s, c = [[0.0] * g for _ in range(g)], [[0] * g for _ in range(g)]
    for y in range(0, n, 2):
        gy = int(y / cell)
        for x in range(0, n, 2):
            gx = int(x / cell)
            s[gy][gx] += lum[y * n + x]
            c[gy][gx] += 1
    m = [[s[y][x] / c[y][x] for x in range(g)] for y in range(g)]
    mean = sum(map(sum, m)) / g / g

    def axis(i):
        f = min(max((i + 0.5) / cell - 0.5, 0), g - 1.001)
        return int(f), f - int(f)
    ax = [axis(i) for i in range(n)]
    out = []
    for y in range(n):
        y0, fy = ax[y]
        row = [(m[y0][x] * (1 - fy) + m[y0 + 1][x] * fy - mean) * strength for x in range(g)]
        for x in range(n):
            x0, fx = ax[x]
            d = row[x0] * (1 - fx) + row[x0 + 1] * fx
            r, gg, b = px[y * n + x]
            out.append((r - d, gg - d, b - d))
    return out


def best_period(rows, n):
    """Period N in 800..n-OVERLAP whose overlap strips agree best."""
    def cost(p, step, sub):
        t = c = 0
        for y in range(0, len(rows), step):
            r = rows[y]
            for x in range(0, OVERLAP, sub):
                t += abs(r[x] - r[x + p])
                c += 1
        return t / c
    coarse = sorted((cost(p, 16, 2), p) for p in range(800, n - OVERLAP + 1))[:8]
    return min((cost(p, 3, 1), p) for _, p in coarse)[1]


def min_cut(err, closed):
    """Minimum-error path, one column per row of err; closed joins last to first."""
    w = len(err[0])

    def solve(start=None):
        acc = [[e if start is None or i == start else 1e18 for i, e in enumerate(err[0])]]
        for r in err[1:]:
            p = acc[-1]
            acc.append([r[i] + min(p[max(i - 1, 0):i + 2]) for i in range(w)])
        ends = range(w) if start is None else range(max(start - 1, 0), min(start + 2, w))
        i = min(ends, key=lambda k: acc[-1][k])
        path = [i]
        for r in range(len(err) - 2, -1, -1):
            i = min(range(max(i - 1, 0), min(i + 2, w)), key=lambda k: acc[r][k])
            path.append(i)
        return path[::-1]
    path = solve()
    return solve(path[len(path) // 2]) if closed else path


def wrap_axis(rows, closed):
    """Make rows (lists of rgb) periodic along x. Returns rows, period, cut stats."""
    lum = [luma(r) for r in rows]
    n = len(rows[0])
    p = best_period(lum, n)
    err = [[(r[x] - r[x + p]) ** 2 if 6 <= x < OVERLAP - 6 else 1e9 for x in range(OVERLAP)] for r in lum]
    cut, out = min_cut(err, closed), []
    for r, c in zip(rows, cut):
        new = list(r[:p])
        for x in range(OVERLAP):
            k = min(max((x - c + 2.5) / 5, 0), 1)  # 5 px feather across the cut
            a, b = r[x + p], r[x]
            new[x] = tuple(a[i] * (1 - k) + b[i] * k for i in range(3))
        out.append(new)
    lo = [luma(r) for r in out]
    at = sum(abs(r[c + 1] - r[c - 1]) for r, c in zip(lo, cut)) / len(lo)
    ref = sum(abs(r[x + 1] - r[x - 1]) for r in lo[::4] for x in range(100, p - 1, 3))
    ref /= len(lo[::4]) * len(range(100, p - 1, 3))
    return out, p, round(at / max(ref, 1e-6), 3)


def transpose(rows):
    return [list(c) for c in zip(*rows)]


def resample(rows, size):
    """Periodic resize along x: Catmull-Rom up, area average down."""
    n = len(rows[0])
    s, taps = n / size, []
    for i in range(size):
        if s > 1:
            a, b = i * s, (i + 1) * s
            taps.append([(j % n, (min(b, j + 1) - max(a, j)) / s) for j in range(int(a), math.ceil(b - 1e-9))])
        else:
            f = (i + 0.5) * s - 0.5
            j = math.floor(f)
            t = f - j
            w = (-.5*t + t*t - .5*t**3, 1 - 2.5*t*t + 1.5*t**3, .5*t + 2*t*t - 1.5*t**3, -.5*t*t + .5*t**3)
            taps.append([((j - 1 + k) % n, w[k]) for k in range(4)])
    return [[tuple(sum(r[j][c] * w for j, w in tp) for c in range(3)) for tp in taps] for r in rows]


def tile(name, size):
    raw = load(SRC + "source_" + name + ".jpg")
    n = 1024 - 2 * CROP
    px = [tuple(raw[3 * ((y + CROP) * 1024 + x + CROP):3 * ((y + CROP) * 1024 + x + CROP) + 3])
          for y in range(n) for x in range(n)]
    if name not in ("ic_holo_glyph", "ic_ember_ink"):
        px = flatten_light(px, n)
    rows = [px[y * n:(y + 1) * n] for y in range(n)]
    rows, pu, cu = wrap_axis(rows, False)
    cols, pv, cv = wrap_axis(transpose(rows), True)
    cols = resample(cols, size)
    rows = resample(transpose(cols), size)
    return [p for r in rows for p in r], dict(periodPx=[pu, pv], cutRatio=[cu, cv])


def pctl(sorted_vals, p):
    return sorted_vals[min(len(sorted_vals) - 1, int(len(sorted_vals) * p / 100))]


def tone(px, ramp, chroma):
    lum = luma(px)
    s = sorted(lum[::7])
    stops = []
    for p, h in ramp:
        v = pctl(s, p)
        stops.append((max(v, stops[-1][0] + 0.5) if stops else v, rgb(h)))
    mr = [sum(p[c] for p in px[::7]) / len(px[::7]) for c in range(3)]
    ml = 0.2126 * mr[0] + 0.7152 * mr[1] + 0.0722 * mr[2]
    bias = [m - ml for m in mr]
    lut = []
    for i in range(1024):
        v = i / 4
        if v <= stops[0][0]:
            lut.append(stops[0][1])
        elif v >= stops[-1][0]:
            lut.append(stops[-1][1])
        else:
            for (a, ca), (b, cb) in zip(stops, stops[1:]):
                if v <= b:
                    t = (v - a) / (b - a)
                    lut.append([ca[c] + (cb[c] - ca[c]) * t for c in range(3)])
                    break
    out = bytearray()
    for p, l in zip(px, lum):
        base = lut[min(max(int(l * 4), 0), 1023)]
        for c in range(3):
            out.append(clamp8(base[c] + chroma * (p[c] - l - bias[c])))
    return out


def lum_bytes(d, ch=3):
    return [0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] for i in range(0, len(d), ch)]


def half_height(px):
    """512 px height field 0..1 (2nd..98th percentile) from the tiled 1024 plate."""
    l = luma(px)
    h = [(l[2*y*1024 + 2*x] + l[2*y*1024 + 2*x + 1] + l[(2*y+1)*1024 + 2*x] + l[(2*y+1)*1024 + 2*x + 1]) / 4
         for y in range(512) for x in range(512)]
    s = sorted(h)
    a, b = pctl(s, 2), pctl(s, 98)
    return [min(max((v - a) / (b - a), 0), 1) for v in h]


def normal_map(h, strength, n=512):
    """OpenGL (+Y up) tangent normals from a wrapped Sobel."""
    out = bytearray()
    for y in range(n):
        u, m, d = ((y - 1) % n) * n, y * n, ((y + 1) % n) * n
        for x in range(n):
            l, r = (x - 1) % n, (x + 1) % n
            gx = (h[u+r] + 2*h[m+r] + h[d+r] - h[u+l] - 2*h[m+l] - h[d+l]) / 4
            gy = (h[d+l] + 2*h[d+x] + h[d+r] - h[u+l] - 2*h[u+x] - h[u+r]) / 4
            nx, ny = -gx * strength, gy * strength
            k = 127.5 / math.sqrt(nx * nx + ny * ny + 1)
            out += bytes((clamp8(127.5 + nx * k), clamp8(127.5 + ny * k), clamp8(127.5 + k)))
    return out


def rough_map(h, centre, swing):
    """glTF layout: R=255, G=roughness, B=255 so metallicFactor passes through."""
    mean = sum(h) / len(h)
    out = bytearray()
    for v in h:
        out += bytes((255, clamp8(255 * (centre - (v - mean) * swing)), 255))
    return out


def emissive(px, name):
    out = bytearray()
    for r, g, b in px:
        hi = max(r, g, b)
        t = min(max((hi - 90) / 70, 0), 1)
        core = min(max((hi - 170) / 70, 0), 1)
        if name == "ic_holo_glyph":
            a, c = rgb("22CCB8"), rgb("3EE8D2")
        elif g < 0.42 * r:
            a = c = rgb("C3372C")
        else:
            a, c = rgb("E69C32"), rgb("FFCF78")
        out += bytes(clamp8(t * (a[i] + (c[i] - a[i]) * core)) for i in range(3))
    return out


def widen(d, n):
    """Periodic 2x2 brightest-pixel dilation, so no stroke is thinner than 2 px."""
    out = bytearray()
    for y in range(n):
        for x in range(n):
            at = [3 * (((y + j) % n) * n + (x + i) % n) for j in (0, 1) for i in (0, 1)]
            k = max(at, key=lambda q: d[q] + d[q + 1] + d[q + 2])
            out += d[k:k + 3]
    return out


def seam_stats(d, n):
    """Wrap-edge luma step over the mean step between interior neighbours (1.0 = invisible)."""
    l = lum_bytes(d)
    eu = sum(abs(l[y*n] - l[y*n + n - 1]) for y in range(n)) / n
    ev = sum(abs(l[x] - l[(n-1)*n + x]) for x in range(n)) / n
    iu = [sum(abs(l[y*n + x] - l[y*n + x - 1]) for y in range(n)) / n for x in range(1, n)]
    iv = [sum(abs(l[y*n + x] - l[(y-1)*n + x]) for x in range(n)) / n for y in range(1, n)]
    s = sorted(l)
    # Neighbouring steps, 16 columns/rows on each side of the wrap edge.
    nu, nv = iu[:16] + iu[-16:], iv[:16] + iv[-16:]
    return dict(wrapOverLocalU=round(eu * 32 / max(sum(nu), 1e-6), 3), wrapOverLocalV=round(ev * 32 / max(sum(nv), 1e-6), 3),
                wrapStepU=round(eu, 3), wrapStepV=round(ev, 3),
                interiorStepU=round(sum(iu) / len(iu), 3), interiorStepV=round(sum(iv) / len(iv), 3),
                interiorMaxStepU=round(max(iu), 3), interiorMaxStepV=round(max(iv), 3),
                blockStepU=round(sum(iu[7::8]) / len(iu[7::8]), 3), blockStepV=round(sum(iv[7::8]) / len(iv[7::8]), 3),
                wrapRatioU=round(eu * len(iu) / max(sum(iu), 1e-6), 3),
                wrapRatioV=round(ev * len(iv) / max(sum(iv), 1e-6), 3),
                lumaP1=round(pctl(s, 1), 1), lumaP50=round(pctl(s, 50), 1), lumaP99=round(pctl(s, 99), 1),
                lumaMin=round(s[0], 1), lumaMax=round(s[-1], 1),
                meanRgb=[round(sum(d[c::3]) / (n * n), 1) for c in range(3)])


def plane(rng, k, octaves=3, n=1024):
    """Periodic fractal value noise, n x n, about 0..1; k lattice cells across the tile."""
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


def strokes(rng, count, length, width, angle, spread, n=1024):
    """Tapered strokes on a torus: yields (pixel index, along 0..1, across -1..1, stroke random)."""
    for _ in range(count):
        cx, cy, ln, wd = rng.random() * n, rng.random() * n, rng.uniform(*length), rng.uniform(*width)
        t, pick = angle + rng.uniform(-spread, spread), rng.random()
        c, s, seen = math.cos(t), math.sin(t), set()
        for q in range(int(ln) + 1):
            f = q / ln
            half = wd * (1 - f) ** .6 * min(1, f * 6 + .3)
            for w in range(-int(half + 1), int(half + 1) + 1):
                if abs(w) <= half + .3:
                    i = int(cy + q * s + w * c) % n * n + int(cx + q * c - w * s) % n
                    if i not in seen:
                        seen.add(i)
                        yield i, f, w / (half + .3), pick


def cyc(v):
    return abs(v - math.floor(v + .5))


def smooth(lo, hi, v):
    t = min(max((v - lo) / (hi - lo), 0), 1)
    return t * t * (3 - 2 * t)


FRET = ("########", "#.......", "#.#####.", "#.#...#.", "#.#.#.#.", "#.###.#.", "#.....#.", "#######.")


def sewn_dashes(rows, col, n=1024):
    """Return {pixel: (coverage, colour, relief)} for a few short hand-sewn stitches.
    rows = (cx, cy, angle, count, pitch, length, width, sag), all in 1024 px tile space."""
    out = {}
    for cx, cy, angle, count, pitch, length, width, sag in rows:
        c, s = math.cos(angle), math.sin(angle)
        for k in range(count):
            d = (k - (count - 1) / 2) * pitch
            h = max(pitch * (count - 1) / 2, 1)
            off = sag * (1 - (d / h) ** 2)
            slope = -2 * sag * d / (h * h)
            sx, sy = cx + d * c - off * s, cy + d * s + off * c
            ta = angle + math.atan(slope)
            ct, st = math.cos(ta), math.sin(ta)
            hl, hw = length / 2, width / 2
            for yy in range(int(sy - hl) - 2, int(sy + hl) + 3):
                for xx in range(int(sx - hl) - 2, int(sx + hl) + 3):
                    dx, dy = xx + .5 - sx, yy + .5 - sy
                    al, ac = dx * ct + dy * st, -dx * st + dy * ct
                    q = (al / hl) ** 2 + (ac / hw) ** 2
                    if q < 1:
                        cov = 1 - smooth(.52, 1.0, q)
                        lift = .40 + .28 * (1 - (ac / hw) ** 2)   # lengthwise thread crown
                        i = (yy % n) * n + (xx % n)
                        if cov > out.get(i, (0,))[0]:
                            out[i] = (cov, col, lift)
    return out

def enrich(name, base, n=1024):
    """Second print layer: woven, tooled or worked pattern plus wear. Everything repeats on the
    tile, and straight seams sit at 1/4 and 3/4 so none lands on the wrap edge.
    Returns the recoloured map and a relief plane (-1 carved .. +1 raised)."""
    rng = random.Random("lex-" + name)
    broad, fine = plane(rng, 5, 3), plane(rng, 40, 2)
    # Material-specific secondary fields. Only the reworked maps consume these, so the
    # untouched twill, linen, fur and blackened-steel streams stay byte-for-byte identical.
    flesh = bloom = None
    if name == "ic_umber_leather":
        fine = plane(rng, 112, 2)      # pebble grain of the hide
    elif name == "ic_bronze_filigree":
        bloom = plane(rng, 11, 4)      # irregular corrosion blooms for the recesses
    elif name == "ic_skin_hatch":
        flesh = plane(rng, 13, 3)      # soft mid-scale mottling
        fine = plane(rng, 150, 1)      # tiny pore field
    shade, relief, ink = [1.0] * (n * n), [0.0] * (n * n), {}
    dome = lambda dx, dy, r: .62 - .5 * (dx + dy) / r      # lit from the upper left

    def twill(u, v, b, f):          # goose-eye diamonds
        ph = 16 * (cyc(4 * u) + cyc(4 * v))
        rib = .5 + .5 * math.cos(math.tau * ph)
        eye = cyc(4 * u) + cyc(4 * v)
        return (.55 + .95 * rib) * (.82 + .5 * b) * (.85 + .3 * f), rib - .5, "4A5270", .55 * (eye < .10) + .35 * rib * smooth(.55, .72, b)

    def wool(u, v, b, f):           # one pattern: let the plate's slow hand-cut herringbone lead
        # Only a low-amplitude lanolin nap and fibre fuzz are added. No overcheck, no second
        # chevron phase and no dark spine that could fight the woven V's.
        nap = .17 * (b - .5) + .06 * (f - .4)
        return 1 + nap, .42 * (f - .5) + .30 * (b - .5), "000000", 0

    def felt(u, v, b, f):           # matted oxblood felt: soft nap variation and rubbed wear
        # The plate already carries dense matted fibres. Here: broad blushing of the nap,
        # tiny fibre hair (layered below) and a few low-contrast rubbed patches. No motif.
        nap = .30 * (b - .5) + .11 * (f - .5)
        wear = smooth(.55, .78, b + .18 * (f - .5))
        s = 1 + nap + .13 * wear
        return s, .26 * (f - .5) + .20 * (b - .5), "8E3F46", .22 * wear

    def linen(u, v, b, f):          # plain weave, slubs and one worked meander band
        x, y = u * 128, v * 128
        i, j = int(x), int(y)
        fx, fy = math.sin(math.pi * (x - i)), math.sin(math.pi * (y - j))
        th = fx * (.7 + .3 * fy) if (i + j) & 1 else fy * (.7 + .3 * fx)
        s = (.70 + .40 * th) * (.84 + .3 * b) * (.86 + .26 * f)
        d = v * 1024 - 224
        if 0 <= d < 64 and FRET[int(d / 8)][int(u * 128) % 8] == "#":
            return s, .4 + .5 * th, "8A5E2E", .86
        if -14 <= d < -7 or 71 <= d < 78:
            return s, .4 + .5 * th, "641C24", .80
        return s, th - .6, "8A7C66", .5 * smooth(.62, .74, f)

    def leather(u, v, b, f):        # natural hide: pebble grain, pores, rubbed high spots
        # Fine pebble valleys from the high-frequency field; no quilting, no studs, no lattice.
        pit = 1 - smooth(.30, .50, f)
        worn = smooth(.56, .80, b + .18 * (f - .5))
        s = 1 + .30 * (b - .5) + .10 * (f - .5) - .13 * pit + .10 * worn
        rel = .52 * (f - .5) + .32 * (b - .5) - .18 * pit
        return s, rel, "A87850", .24 * worn

    def bronze(u, v, b, f):         # engraved bronze, patina gathering in recesses, soft burnished bands
        i = int(v * n) * n + int(u * n)
        bl = (0.2126 * base[3 * i] + 0.7152 * base[3 * i + 1] + 0.0722 * base[3 * i + 2]) / 255.0
        band = math.exp(-(cyc(2 * v - .5) / .045) ** 2)   # wide, gentle sheen at v = .25 and .75
        recess = 1 - smooth(.20, .50, bl)                 # the plate's engraved grooves are the dark pixels
        soft = smooth(.40, .62, bloom[i] + .15 * (f - .5))
        patina = recess * (.34 + .66 * soft) + .20 * soft * smooth(.48, .74, 1 - b)
        patina = min(1.0, patina) * (1 - .92 * band)      # burnishing rubs the bloom off the bands
        s = 1 + .20 * (b - .5) + .09 * (f - .5) + .09 * band
        rel = .32 * (f - .5) + .24 * (b - .5) + .30 * band - .10 * patina
        return s, rel, "4A8470", .58 * patina

    def black(u, v, b, f):          # riveted plates, hammering, heat colours
        du, dv = cyc(2 * u - .5) * 512, cyc(2 * v - .5) * 512
        d = min(du, dv)
        s = (.72 + .62 * b) * (.62 + .80 * f)
        if d < 3.6:
            return .28, -1.0, "000000", 0
        if d < 8:
            return 1.7, .4, "5C6072", .6
        for e, o, sg in ((du, v, u), (dv, u, v)):
            y = (o * 8 % 1 - .5) * 128
            if abs(e - 24) < 11 and abs(y) < 11:
                side = 1 if (2 * sg - .5) - math.floor(2 * sg) > 0 else -1
                x = (e - 24) * side
                r = math.hypot(x, y)
                if r < 8:
                    return .8 + 1.5 * dome(x, y, 9), 1 - r / 16, "6A6C7C", .5
                if r < 11:
                    return .38, -.7, "000000", 0
        heat = 1 - smooth(10, 130, d)
        col = "3A5078" if b < .50 else "54406C" if b < .58 else "7A6038"
        return s * 1.12, 1.3 * (f - .5), col, .08 + .20 * heat * smooth(.02, .06, min(abs(b - .50), abs(b - .58)))

    def honed(u, v, b, f):          # satin: only slow soft tonal drift; no pattern-welded swirls
        w = 1.5 * v + .42 * (b - .5) + .07 * (f - .5)
        drift = .5 + .5 * math.cos(math.tau * w)
        s = 1 + .14 * (b - .5) + .05 * (f - .5) + .07 * (drift - .5)
        return s, .42 * (f - .5) + .30 * (b - .5) + .14 * (drift - .5), "000000", 0

    def skin(u, v, b, f):           # neutral light skin: quiet mottling and pores; soft hatch is layered below
        i = int(v * n) * n + int(u * n)
        m = flesh[i]
        mot = .58 * (b - .5) + .42 * (m - .5)
        pore = 1 - smooth(.30, .46, f)        # small soft pits where the high-frequency pore field dips
        s = 1 + .19 * mot + .03 * (f - .5) - .065 * pore
        return s, .30 * mot - .26 * pore, "000000", 0

    fn = dict(ic_ink_twill=twill, ic_basalt_wool=wool, ic_oxblood_felt=felt, ic_ivory_linen=linen, ic_umber_leather=leather,
              ic_bronze_filigree=bronze, ic_blackened_steel=black, ic_honed_steel=honed, ic_skin_hatch=skin).get(name)
    if fn:
        for i in range(n * n):
            s, relief[i], col, amt = fn((i % n) / n, (i // n) / n, broad[i], fine[i])
            shade[i] = s
            if amt > .01:
                ink[i] = (col, amt)

    def scratch(count, length, width, angle, spread, gain, depth):
        for i, f, w, pick in strokes(rng, count, length, width, angle, spread):
            shade[i] *= 1 + gain * (1 - f) * (1 if pick < .6 else -.7)
            relief[i] += depth * (1 - f)

    def hide_creases(count, length, width, angle, spread, gain, depth, curve=.55):
        """Soft, gently meandering valleys with a faint lifted shoulder: natural hide creases, not ruled tooling."""
        for _ in range(count):
            x, y = rng.random() * n, rng.random() * n
            t = angle + rng.uniform(-spread, spread)
            ln, wd = rng.uniform(*length), rng.uniform(*width)
            phase, freq = rng.random() * math.tau, rng.uniform(.018, .055)
            turn = rng.uniform(.35, 1.0) * curve * rng.choice((-1, 1))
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
                            k = math.exp(-1.65 * dd * dd)
                            i = int(y + w * ci) % n * n + int(x - w * si) % n
                            shade[i] *= (1 - g * k) * (1 + g * .16 * math.exp(-((abs(dd) - 1.35) / .38) ** 2))
                            relief[i] += -depth * k + depth * .22 * math.exp(-((abs(dd) - 1.35) / .38) ** 2)
                x += ci
                y += si

    def soft_hatch(clusters, per, length, width, angle, spread, gain, depth):
        """Grouped, short, low-contrast woodcut hatch marks with tapered ends. No long scratches."""
        for _ in range(clusters):
            cx, cy = rng.random() * n, rng.random() * n
            a0 = angle + rng.uniform(-spread, spread)
            k = rng.randint(per[0], per[1])
            gap = rng.uniform(*width) * rng.uniform(2.4, 3.4)
            ci, si = math.cos(a0), math.sin(a0)
            for j in range(k):
                off = (j - (k - 1) / 2) * gap + rng.uniform(-.5, .5)
                ln, hw = rng.uniform(*length), rng.uniform(*width)
                slide = rng.uniform(-.22, .22) * ln
                px, py = cx - off * si + slide * ci, cy + off * ci + slide * si
                hl = ln / 2
                for yy in range(int(py - hl) - 3, int(py + hl) + 4):
                    for xx in range(int(px - hl) - 3, int(px + hl) + 4):
                        dx, dy = xx + .5 - px, yy + .5 - py
                        al, ac = dx * ci + dy * si, -dx * si + dy * ci
                        if abs(al) < hl and abs(ac) < hw + 1:
                            bell = math.sin(math.pi * (al + hl) / (2 * hl)) ** .8
                            q = ac / (hw * (.25 + .75 * bell) + .35)
                            if abs(q) < 1:
                                k0 = bell * math.cos(q * 1.5708) ** 2
                                i = (yy % n) * n + (xx % n)
                                shade[i] *= 1 - gain * k0
                                relief[i] -= depth * k0
    if name == "ic_frost_fur":       # layered guard hairs, dark at the root and pale at the tip
        for count, ln, wd, lift in ((2600, (50, 110), (4, 7), -.45), (2600, (45, 95), (3, 5.5), 0), (1900, (40, 85), (2, 4), .45)):
            for i, f, w, pick in strokes(rng, count, ln, wd, 1.45, .42):
                tip = "C7B998" if pick > .86 else "5E7F92" if pick > .70 else "8A8796"
                k = .20 + .75 * f
                shade[i] = (.34 + .85 * f + .25 * lift) * (1 - .55 * max(w, 0)) * (.8 + .5 * broad[i])
                relief[i] = lift + .5 * (1 - abs(w)) - .2
                ink[i] = (tip, k)
    elif name == "ic_blackened_steel":
        scratch(420, (30, 190), (.5, .9), .5, .9, .9, -.25)
    elif name == "ic_honed_steel":
        scratch(4200, (36, 250), (.35, .8), 0, .018, .085, -.02)     # fine satin brushing
        scratch(38, (3, 15), (.4, .9), .35, 1.45, -.26, -.45)        # small dings, both dark and bright lip
    elif name == "ic_bronze_filigree":
        scratch(240, (18, 100), (.45, .8), .8, 1.2, .22, -.16)       # light handling wear only
    elif name == "ic_umber_leather":
        hide_creases(120, (36, 260), (1.2, 3.0), .5, 1.25, .30, .55)  # sparse natural creases
    elif name == "ic_oxblood_felt":
        scratch(9000, (4, 18), (.45, .9), 0, 3.2, .21, .08)          # short fuzzy felt hair
        scratch(1200, (20, 44), (.45, .85), 0, 3.2, .12, .07)        # a few longer matted fibres
    elif name == "ic_basalt_wool":
        scratch(1100, (4, 14), (.35, .7), 0, 3.2, .14, .05)          # faint halo fuzz, no second pattern
    elif name == "ic_ivory_linen":
        scratch(420, (30, 150), (.8, 1.8), 0, .02, .16, .2)
    elif name == "ic_skin_hatch":
        soft_hatch(18, (3, 5), (12, 26), (.65, 1.0), -.72, .24, .12, .10)   # sparse soft hatch clusters only
    marks = {}
    if name == "ic_oxblood_felt":       # two small darned repairs, tone-on-tone terracotta thread
        marks = sewn_dashes([(268, 322, -.22, 6, 17, 13, 3.8, 7), (724, 690, 1.12, 5, 16, 12, 3.6, -5)], "9E4E3C", n)
    elif name == "ic_umber_leather":    # sparse waxed-linen stitches along two short repaired seams
        marks = sewn_dashes([(280, 246, .18, 11, 19, 12, 3.4, 12), (712, 742, -1.02, 6, 19, 12, 3.4, 8)], "B48C62", n)
    for i, (cov, col, lift) in marks.items():
        ink[i] = (col, .78 * cov)
        relief[i] += lift * cov
    tint, out = {}, bytearray()
    # Skin keeps a luma floor of 150 AFTER export; JPEG ringing undershoots by ~10 levels, so hold
    # the pre-encode floor at 162 and the decoded map never drops below 150.
    low = 162 if name == "ic_skin_hatch" else 0

    def lum3(c):
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    was = now = 0.0                      # keep the brief's overall brightness
    for i in range(0, n * n, 7):
        l = lum3(base[3 * i:3 * i + 3])
        h, a = ink.get(i, ("000000", 0))
        was, now = was + l, now + (l * (1 - a) + lum3(rgb(h)) * a) * shade[i]
    gain = was / max(now, 1e-6)
    shade = [v * gain for v in shade]
    for i in range(n * n):
        c, s = base[3 * i:3 * i + 3], shade[i]
        if i in ink:
            h, a = ink[i]
            t = tint.get(h) or tint.setdefault(h, rgb(h))
            c = [c[j] * (1 - a) + t[j] * a for j in range(3)]
        out += bytes(max(clamp8(v * s), low) for v in c)
    return out, relief


def carve(h, relief):
    """Blend the 512 px plate height with the 1024 px relief plane."""
    out = []
    for y in range(512):
        for x in range(512):
            i = 2 * y * 1024 + 2 * x
            r = (relief[i] + relief[i + 1] + relief[i + 1024] + relief[i + 1025]) / 4
            out.append(min(max(.42 * h[y * 512 + x] + .58 * (.5 + .5 * r), 0), 1))
    return out


def noise1(rng, k):
    """Periodic value noise on the circle with k knots."""
    v = [rng.random() for _ in range(k)]

    def f(t):
        t = (t % 1.0) * k
        i = int(t)
        u = t - i
        u = u * u * (3 - 2 * u)
        return v[i % k] * (1 - u) + v[(i + 1) % k] * u
    return f


def raster(n, fn, ss=3):
    """fn(x, y) -> (coverage 0/1, grey); supersampled to straight-alpha RGBA."""
    out = bytearray()
    for y in range(n):
        for x in range(n):
            a = g = 0
            for j in range(ss):
                for i in range(ss):
                    c, v = fn(x + (i + .5) / ss, y + (j + .5) / ss)
                    if c:
                        a += 1
                        g += v
            grey = clamp8(g / a) if a else 255
            out += bytes((grey, grey, grey, clamp8(255 * a / ss / ss)))
    return out


def spark():
    raw = load(SRC + "source_vfx_spark.jpg")
    a = [min(max((max(raw[i:i + 3]) - 110) / 70, 0), 1) for i in range(0, len(raw), 3)]
    parts = components([v > 0 for v in a], 1024)[:8]  # star + the 7 largest splinters
    on = [i for c in parts for i in c]
    keep = set(on)
    a = [v if i in keep else 0 for i, v in enumerate(a)]
    xs, ys = [i % 1024 for i in on], [i // 1024 for i in on]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    s = max(max(xs) - min(xs), max(ys) - min(ys)) / 232.0
    out, m = bytearray(), max(2, math.ceil(s))
    for y in range(256):
        for x in range(256):
            t = 0
            for j in range(m):
                for i in range(m):
                    u = int(cx + (x + (i + .5) / m - 128) * s)
                    v = int(cy + (y + (j + .5) / m - 128) * s)
                    if 0 <= u < 1024 and 0 <= v < 1024:
                        t += a[v * 1024 + u]
            inside = 9 <= x < 247 and 9 <= y < 247
            out += bytes((255, 255, 255, clamp8(255 * t / m / m) if inside else 0))
    return out


def noise2(rng):
    """Smooth 2D value noise in 0..1 on a repeating 64 x 64 lattice."""
    v = [[rng.random() for _ in range(64)] for _ in range(64)]

    def at(x, y):
        i, j = math.floor(x), math.floor(y)
        u, w = x - i, y - j
        u, w = u * u * (3 - 2 * u), w * w * (3 - 2 * w)
        p, q = v[j & 63], v[(j + 1) & 63]
        i, k = i & 63, (i + 1) & 63
        top = p[i] + (p[k] - p[i]) * u
        return top + (q[i] + (q[k] - q[i]) * u - top) * w
    return at


def fbm(noise, x, y, octaves=4):
    s, amp, tot = 0.0, 1.0, 0.0
    for _ in range(octaves):
        s, tot = s + amp * noise(x, y), tot + amp
        x, y, amp = x * 2.03 + 7.1, y * 2.03 + 3.7, amp * .5
    return s / tot


def halve(n, alpha, grey):
    """2 x 2 box filter of alpha (0..1) and grey (0..255) planes, 2n wide, to straight-alpha RGBA."""
    out, w = bytearray(), 2 * n
    for y in range(n):
        for x in range(n):
            i = 2 * y * w + 2 * x
            c = (i, i + 1, i + w, i + w + 1)
            a = sum(alpha[k] for k in c)
            g = clamp8(sum(alpha[k] * grey[k] for k in c) / a) if a > 1e-6 else 255
            out += bytes((g, g, g, clamp8(255 * a / 4)))
    return out


def halve_rgb(n, alpha, red, green, blue):
    """2 x 2 box filter of alpha and three colour planes to straight-alpha RGBA (RGB weighted by alpha)."""
    out, w = bytearray(), 2 * n
    for y in range(n):
        for x in range(n):
            i = 2 * y * w + 2 * x
            c = (i, i + 1, i + w, i + w + 1)
            a = sum(alpha[k] for k in c)
            if a > 1e-6:
                rgb3 = [clamp8(sum(alpha[k] * ch[k] for k in c) / a) for ch in (red, green, blue)]
            else:
                rgb3 = [255, 255, 255]
            out += bytes(rgb3 + [clamp8(255 * a / 4)])
    return out


def relief(h, w, x, y, step=2):
    """Unit normal of a height plane, in sprite pixels (the plane is 2x)."""
    x0, x1, y0, y1 = max(x - step, 0), min(x + step, w - 1), max(y - step, 0), min(y + step, w - 1)
    gx = (h[y * w + x0] - h[y * w + x1]) / step
    gy = (h[y0 * w + x] - h[y1 * w + x]) / step
    k = 1 / math.sqrt(gx * gx + gy * gy + 1)
    return gx * k, gy * k, k


def dust():
    """Drifting dust: one soft billowing head pulled along the upper-right drift axis into a torn, feathery veil.
    Density is built from slow, medium and drift-stretched noise, then lit only by its soft internal gradient:
    thin translucent fringes, lifted billows, no outlines, carved hatch or grit strokes. Neutral grey, straight alpha."""
    dscale, dmul, dshift = .18, 2.5, .26
    sx, sy, base, gain = 1.3, 1.6, 214, 38
    th, sat = .06, .80
    leadmix, tailmix, tailwidth = (.64, .30, .06), (.30, .20, .50), (66, 28)
    rng, w = random.Random(4101), 512
    warp, body, veil, wisp = noise2(rng), noise2(rng), noise2(rng), noise2(rng)
    dx, dy = math.cos(-.23), math.sin(-.23)
    dens = [0.0]*(w*w)
    for j in range(w):
        for i in range(w):
            x, y = (i+.5)/2, (j+.5)/2
            rx, ry = x-116, y-137
            s, t = rx*dx+ry*dy, -rx*dy+ry*dx
            ws = 26*(fbm(warp, s/54+3.1, t/42+8.7, 3)-.5)
            wt = 22*(fbm(warp, s/47+17.3, t/38+2.4, 3)-.5)
            s2, t2 = s+ws, t+wt
            if s2 >= 0: rho = math.sqrt((s2/94.0)**2 + (t2/64.0)**2)
            else:
                taper = tailwidth[0] - tailwidth[1]*smooth(0,-.95,s2/116)
                rho = math.sqrt((s2/118.0)**2 + (t2/taper)**2)
            if rho >= 1.06: continue
            env = 1 - smooth(.22, 1.06, rho)
            lead = smooth(-.55, .45, s2/100)
            puff = fbm(body, s2/40+5.3, t2/30+1.7, 4)
            micro = fbm(veil, s2/16+2.2, t2/13+4.4, 3)
            lane = fbm(wisp, s2/78+6.1, t2/5.2+3.8, 3)
            p = lead*(leadmix[0]*puff+leadmix[1]*micro+leadmix[2]*lane) + (1-lead)*(tailmix[0]*puff+tailmix[1]*micro+tailmix[2]*lane)
            d = env*(dscale + dmul*(p-dshift))
            dens[j*w+i]=max(0.0,min(1.5,d))
    alpha=[0.0]*(w*w); grey=[255.0]*(w*w)
    for j in range(w):
        for i in range(w):
            k=j*w+i; d=dens[k]
            if d <= .02: continue
            l=dens[k-1] if i>0 else 0; r=dens[k+1] if i<w-1 else 0
            u=dens[k-w] if j>0 else 0; dn=dens[k+w] if j<w-1 else 0
            gx=r-l; gy=dn-u
            lam = max(0.0, min(1.0, .5 - sx*gx - sy*gy))
            a = smooth(th, sat, d)*.88 + .07*smooth(.5,.95,d)
            if a<=0: continue
            g = min(255,max(178, base + gain*lam + 6*smooth(.35,.9,d)))
            alpha[k]=min(.96,a); grey[k]=g
    return halve(256, alpha, grey)


def slash():
    """One clean cut: a single unbroken, fully solid bright leading edge of the brief arc (r 220, 130 deg CCW
    from +X, 34 px belly). Dry-brush gaps and tapered streaks break up only the inner, trailing side of the belly;
    small torn flecks sit behind it. No echo arc, no breakup on the leading rim."""
    rng, w = random.Random(4202), 1024
    lanes, tongues, ragged = noise2(rng), noise2(rng), noise1(rng, 37)
    flecks = []
    for _ in range(14):
        t = rng.uniform(.09, .92)
        half = 17 * math.sin(math.pi * t ** .8) ** .75
        flecks.append((t, 220 - half - rng.uniform(4, 24), rng.uniform(.010, .035), rng.uniform(.45, 1.25), rng.uniform(.36, .72)))
    alpha, grey = [0.0] * (w * w), [255.0] * (w * w)
    for j in range(w):
        for i in range(w):
            dx, dy = (i + .5) / 2 - 256, 256 - (j + .5) / 2
            rad = math.hypot(dx, dy)
            if not 170 < rad < 246:
                continue
            t = math.degrees(math.atan2(dy, dx)) / 130.0
            if not 0 <= t <= 1:
                continue
            belly = 34 * math.sin(math.pi * t ** .8) ** .75
            if belly < .05:
                continue
            r = rad - 220 + belly / 2
            a, g = 0.0, 255.0
            if 0 <= r <= belly:
                v = r / belly
                v0 = .52 + .14 * ragged(t * 2.7 + .13)       # ragged rear boundary; v >= v0 is one solid band
                if v >= v0:
                    a, g = 1.0, 255.0
                else:
                    depth = v0 - v
                    lane = fbm(lanes, v * 13 + 3.0, t * 3.8 + 1.0, 3)
                    coarse = fbm(tongues, v * 5 + 1.7, t * 1.9 + 6.0, 3)
                    dens = .58 * lane + .42 * coarse
                    reach = .50 + .30 * ragged(t * 3.6 + 2.0)
                    fall = 1 - smooth(reach * .30, reach, depth)
                    dry = smooth(.425, .575, dens + .08 * (1 - depth / reach))
                    a = min(1.0, fall * dry * (.62 + .48 * coarse))
                    g = 196 + 58 * smooth(.40, .64, dens)
            for ft, fr, fl, fw, op in flecks:                 # only trailing / inside the belly footprint
                if abs(t - ft) < fl and abs(rad - fr) < fw * (1 - abs(t - ft) / fl) and op > a:
                    a, g = op, 232.0
            alpha[j * w + i], grey[j * w + i] = a, g
    return halve(512, alpha, grey)


def blood():
    """Directional cast-off blood thrown up-right at -0.38 rad: a broad lobed wet body, a dense fan of smoothly
    sampled tapering spines, teardrops only in the throw cone, three thin trailing spines and a red respray veil.
    RGB is baked: a darker glossy maroon wet core/droplets and saturated red atomised mist and specks, straight alpha."""
    nspines, ndrops, mistk, mist_width = 11, 16, 1.24, 74.0
    rng, w = random.Random(4303), 512
    _warp, film, drift = noise2(rng), noise2(rng), noise2(rng)   # _warp only advances the fixed stream
    theta = -.38; dx, dy = math.cos(theta), math.sin(theta); cx, cy = 121.0, 138.0
    def at(s,t): return cx+s*dx-t*dy, cy+s*dy+t*dx
    # main body ellipses: (s,t,ax,ay,rotation)
    lobes=[(-1,0,34.0,20.0,0.0),(22,4,14.0,13.5,0.0),(15,-9,11.5,10.5,0.0),(32,-4,7.5,7.0,0.0),(-28,1,12.0,11.5,0.0),(-41,-2,8.0,7.5,0.0),(-53,1,4.8,4.6,0.0),(-3,12,7.5,6.5,0.25),(-6,-13,7.0,6.0,-.2)]
    balls=[]   # spheres: x,y,r
    # forward fan of smoothly sampled tapering spines, each ending in a small bead
    for k in range(nspines):
        off=(k-(nspines-1)/2)/max(1,(nspines-1)/2)*1.02 + rng.uniform(-.05,.05)
        phi=theta+off
        reach=rng.uniform(58,104)*(1-.19*abs(off)/1.02)
        bend=rng.uniform(-.26,.26)
        start=rng.uniform(16,22)
        d=start
        while d<reach:
            u=(d-start)/(reach-start)
            rr=(4.6*(1-u)**1.18+.55)*rng.uniform(.9,1.05)
            ang=phi+bend*u
            px,py=cx+d*math.cos(ang),cy+d*math.sin(ang)
            balls.append((px,py,rr))
            d+=max(.5, rr*.50)
        # terminal bead, pulled slightly beyond the taper
        ang=phi+bend; px,py=cx+(reach+1.5)*math.cos(ang),cy+(reach+1.5)*math.sin(ang)
        balls.append((px,py,rng.uniform(1.5,2.3)))
    # three trailing spines pulled down-left along the opposite ray, thin, wavy, ending in beads
    for off,reach in ((-.25,60),(.02,88),(.28,68)):
        phi=theta+math.pi+off; bend=rng.uniform(-.22,.22); start=14.0; d=start
        while d<reach:
            u=(d-start)/(reach-start)
            rr=3.6*(1-u)**1.22+.45
            ang=phi+bend*u
            balls.append((cx+d*math.cos(ang),cy+d*math.sin(ang),rr))
            d+=max(.5,rr*.55)
        ang=phi+bend; balls.append((cx+(reach+1.2)*math.cos(ang),cy+(reach+1.2)*math.sin(ang),rng.uniform(1.5,2.2)))
    # teardrops thrown only into the forward cone
    drops=[]; guard=0
    while len(drops)<ndrops and guard<4000:
        guard+=1
        off=rng.uniform(-1.02,1.02)
        if abs(off)>.90 and rng.random()<.55: continue
        ang=theta+off
        dist=rng.uniform(58,117)*(1-.20*abs(off))
        big=rng.random()<.34
        r=rng.uniform(3.2,5.6) if big else rng.uniform(1.4,3.0)
        r*=(1.10-(dist-58)/250.0)
        px,py=cx+dist*math.cos(ang),cy+dist*math.sin(ang)
        if not (16<px<240 and 16<py<240): continue
        ok=all(math.hypot(px-ox,py-oy)>1.9*r+1.15*orr+2.0 for ox,oy,orr in balls)
        ok=ok and all(math.hypot(px-ox,py-oy)>1.9*r+1.9*orr+3.0 for ox,oy,orr,_ in drops)
        if ok: drops.append((px,py,r,ang))
    # accumulate cubed dome heights
    acc=[0.0]*(w*w)
    def accum(bx,by,ax,ay,ang):
        ca,sa=math.cos(ang),math.sin(ang); ext=max(ax,ay)
        x0,x1=max(0,int(2*(bx-ext))-1),min(w,int(2*(bx+ext))+2)
        y0,y1=max(0,int(2*(by-ext))-1),min(w,int(2*(by+ext))+2)
        ia,ib=1.0/(ax*ax),1.0/(ay*ay)
        for j in range(y0,y1):
            py=(j+.5)/2-by; row=j*w
            for i in range(x0,x1):
                px=(i+.5)/2-bx; u=px*ca+py*sa; v=-px*sa+py*ca
                q=1-u*u*ia-v*v*ib
                if q>0:
                    h=min(ax,ay)*q**.62
                    acc[row+i]+=h*h*h
    for s,t,ax,ay,rot in lobes:
        bx,by=at(s,t); accum(bx,by,ax,ay,theta+rot)
    for bx,by,br in balls: accum(bx,by,br,br,0.0)
    for bx,by,br,ang in drops:
        ca,sa=math.cos(ang),math.sin(ang); ext=1.95*br+1
        x0,x1=max(0,int(2*(bx-ext))),min(w,int(2*(bx+ext))+2)
        y0,y1=max(0,int(2*(by-ext))),min(w,int(2*(by+ext))+2)
        for j in range(y0,y1):
            py=(j+.5)/2-by; row=j*w
            for i in range(x0,x1):
                px=(i+.5)/2-bx; u=px*ca+py*sa; v=-px*sa+py*ca
                q=1-(u/(1.95*br))**2-(v/(br*(.82+.22*(u/(1.95*br)+.5))))**2
                if q>0:
                    h=br*.95*q**.62
                    acc[row+i]+=h*h*h
    height=[0.0]*(w*w)
    for k in range(w*w):
        if acc[k]>0: height[k]=acc[k]**(1/3)*.42
    alpha=[0.0]*(w*w); red=[255.0]*(w*w); green=[255.0]*(w*w); blue=[255.0]*(w*w)
    for j in range(w):
        for i in range(w):
            k=j*w+i; x,y=(i+.5)/2,(j+.5)/2
            h=height[k]; m=fbm(film,x/10+4.1,y/10+9.2,4)
            if h>0:
                nx,ny,nz=relief(height,w,i,j,1)
                lam=max(0.0,-.48*nx-.58*ny+.68*nz)
                g=90+112*lam+36*(m-.5)
                rr,gg,bb=110+.56*g,16+.17*g,24+.19*g
                if lam>.90 and nz<.93:
                    rr,gg,bb=255,170,172
                alpha[k]=.93+.07*smooth(.35,.6,m)
                red[k],green[k],blue[k]=rr,gg,bb
            else:
                rx,ry=x-cx,y-cy; s,t=rx*dx+ry*dy,-rx*dy+ry*dx
                tw=mist_width*(.34+.66*smooth(-96,14,s))
                rho=math.sqrt(((s-4)/108.0)**2+(t/tw)**2)
                env=1-smooth(.30,1.0,rho)
                if env>0:
                    front=.34+.66*smooth(-.95,.45,s/108.0)
                    warp1=11*(fbm(drift,s/42+2.3,t/28+7.1,3)-.5)
                    veil=fbm(film,(s+warp1)/24+1.7,t/10+4.4,4)
                    ray=fbm(drift,s/52+9.3,t/5.2+3.1,3)
                    mist=smooth(.45,.66,veil+.14*env+.08*(front-.5))
                    spray=smooth(.53,.70,ray+.10*env)*.7
                    a=env*front*(.62*mist+.38*spray)*mistk
                    if a>.002:
                        k2=smooth(.25,.75,veil)
                        alpha[k]=a
                        red[k],green[k],blue[k]=255.0,70+34*k2+12*(ray-.5),78+32*k2+10*(ray-.5)
    specks=[(rng.gauss(0,.52),rng.uniform(.24,.48),rng.uniform(.4,.95)) for _ in range(170)]
    specks+=[(math.pi+rng.gauss(0,.22),rng.uniform(.18,.34),rng.uniform(.35,.8)) for _ in range(26)]
    for off,op,r in specks:
        off=max(-1.4,min(1.4,off))
        d=26+86*rng.random()**.82 if abs(off)<2 else 40+66*rng.random()**.9
        ang=theta+off; sx,sy=cx+d*math.cos(ang),cy+d*math.sin(ang)
        if not (12<sx<244 and 12<sy<244): continue
        for j in range(int(2*(sy-r)),int(2*(sy+r))+2):
            for i in range(int(2*(sx-r)),int(2*(sx+r))+2):
                if 0<=i<w and 0<=j<w and math.hypot((i+.5)/2-sx,(j+.5)/2-sy)<r and alpha[j*w+i]<op:
                    k=j*w+i; alpha[k]=op; red[k],green[k],blue[k]=255.0,88.0,96.0
    return halve_rgb(256,alpha,red,green,blue)


def components(mask, n):
    seen, found = bytearray(n * n), []
    for s in range(n * n):
        if mask[s] and not seen[s]:
            seen[s], stack, c = 1, [s], []
            while stack:
                i = stack.pop()
                c.append(i)
                x, y = i % n, i // n
                for j, k in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)):
                    if 0 <= j < n and 0 <= k < n and mask[k*n + j] and not seen[k*n + j]:
                        seen[k*n + j] = 1
                        stack.append(k*n + j)
            found.append(c)
    return sorted(found, key=len, reverse=True)


def islands(mask, n):
    return [len(c) for c in components(mask, n) if len(c) >= 6]


def alpha_stats(d, n):
    a = d[3::4]
    on = [i for i, v in enumerate(a) if v]
    xs, ys = [i % n for i in on], [i // n for i in on]
    clear = min(min(xs), min(ys), n - 1 - max(xs), n - 1 - max(ys))
    soft = sum(0 < v < 255 for v in a)
    sizes = islands([v > 127 for v in a], n)
    return dict(corners=[a[0], a[n-1], a[-n], a[-1]], clearBorderPx=clear,
                bbox=[min(xs), min(ys), max(xs), max(ys)], coverage=round(sum(v > 127 for v in a) / n / n, 4),
                softEdgeShare=round(soft / len(on), 4), alphaMax=max(a),
                islands=len(sizes), islandPx=sizes[:20])


def digest(path):
    b = open(os.path.join(ROOT, path), "rb").read()
    return dict(path=path, bytes=len(b), sha256=hashlib.sha256(b).hexdigest())


def main():
    files, bad = [], []

    def record(path, w, h, role, source, fmt, stats):
        files.append(dict(digest(path), width=w, height=h, role=role, source=source, checks=stats))
        print("TEX_OK", path, w, files[-1]["bytes"], json.dumps(stats), flush=True)

    def tiled(path, n, data, role, src, cut, quality=0.85):
        pre = seam_stats(data, n)
        cut = dict(cut, preEncodeWrapRatio=[pre["wrapRatioU"], pre["wrapRatioV"]])
        save(path, n, n, data, quality=quality)
        st = dict(seam_stats(reload(path, n, n, FMT3), n), **cut)
        # Gate: the wrap edge may not exceed the strongest interior column/row step by
        # more than 5 %. The wrap joins plate neighbours; the real joint is the cut.
        for ax in "UV":
            if st["wrapStep" + ax] > st["interiorMaxStep" + ax] * 1.05:
                bad.append(path + " wrap " + ax)
        if max(cut["cutRatio"]) > 2.0:
            bad.append(path + " cut")
        record(path, n, n, role, src, FMT3, st)

    for name, m in MAPS.items():
        src = SRC + "source_" + name + ".jpg"
        px, cut = tile(name, 1024)
        worked, relief = enrich(name, tone(px, m["ramp"], m["chroma"]))
        tiled(CAST + name + "_1024.jpg", 1024, worked, "baseColor", src, cut, m.get("q", 0.92))
        if "normal" in m or "rough" in m:
            h = carve(half_height(px), relief)
        if "normal" in m:
            tiled(CAST + name + "_normal_512.jpg", 512, normal_map(h, m["normal"]), "normal-opengl", src, cut, 0.88)
        if "rough" in m:
            tiled(CAST + name + "_rough_512.jpg", 512, rough_map(h, *m["rough"]), "metallicRoughness", src, cut, 0.95)
    for name in ("ic_holo_glyph", "ic_ember_ink"):
        px, cut = tile(name, 512)
        d = widen(emissive(px, name), 512)
        lit = [max(d[i:i + 3]) > 100 for i in range(0, len(d), 3)]
        keep = bytearray(512 * 512)
        for y in range(511):
            for x in range(511):
                i = y * 512 + x
                if lit[i] and lit[i + 1] and lit[i + 512] and lit[i + 513]:
                    keep[i] = keep[i + 1] = keep[i + 512] = keep[i + 513] = 1
        cut.update(litShare=round(sum(lit) / 262144, 4), litAtLeast2pxShare=round(sum(keep) / max(sum(lit), 1), 4))
        tiled(CAST + name + "_emissive_512.png", 512, d, "emissive", SRC + "source_" + name + ".jpg", cut)
    for name, n, fn, src in (("vfx_spark", 256, spark, SRC + "source_vfx_spark.jpg"), ("vfx_dust", 256, dust, "procedural seed 4101"),
                             ("vfx_slash", 512, slash, "procedural seed 4202"), ("vfx_blood_mist", 256, blood, "procedural seed 4303")):
        path = VFX + name + "_%d.png" % n
        save(path, n, n, fn(), alpha=True)
        st = alpha_stats(reload(path, n, n, FMT4), n)
        if any(st["corners"]) or st["clearBorderPx"] < 8:
            bad.append(path + " border")
        record(path, n, n, "sprite", src, FMT4, st)

    sources = [digest(SRC + f) for f in sorted(os.listdir(os.path.join(ROOT, SRC))) if f.startswith("source_") and f.endswith(".jpg")]
    manifest = dict(
        schema="lex-atlantis/immersive-cast-textures/1",
        generator=SCRIPT, generatorSha256=digest(SCRIPT)["sha256"],
        tool="GIMP %d.%d.%d batch Python-Fu" % (Gimp.MAJOR_VERSION, Gimp.MINOR_VERSION, Gimp.MICRO_VERSION),
        rebuildCommand="/Applications/GIMP.app/Contents/MacOS/gimp -n -i -d -f --no-shm --batch-interpreter=python-fu-eval -b \"exec(open('%s').read())\" --quit" % SCRIPT,
        sourceProvider="google-sub gemini-3.1-flash-image; prompts in docs/art/immersive-cast/source_prompts.json",
        notes=[
            "wrapRatio: wrap-edge luma step over mean interior step. cutRatio: step across the blended minimum-error cut over mean interior step. 1.0 means no excess.",
            "wrapOverLocal: wrap step over the mean of the 32 nearest columns/rows; informational, not gated.",
            "Gates: wrapStep <= 1.05 x interiorMaxStep on the encoded file; cutRatio <= 2.0; sprites need zero-alpha corners and >= 8 px clear border.",
            "A low cutRatio can also come from the 5 px feather, so it does not exclude a faint soft line along the cut.",
            "metallicRoughness maps hold absolute roughness in G; use roughnessFactor 1 and keep metallicFactor from the brief.",
            "Base maps carry a second script-made print layer (enrich): weave, tooling, rivets, patina and wear; normal and roughness maps include its relief.",
            "Normal maps are OpenGL (+Y), as glTF and three.js expect.",
            "Sprites are full-opacity straight alpha; apply the brief's peak opacity at runtime.",
        ],
        sources=sources, files=files)
    with open(os.path.join(ROOT, MANIFEST), "w") as f:
        json.dump(manifest, f, indent=1)
        f.write("\n")
    if bad:
        raise RuntimeError("CHECK_FAILED " + "; ".join(bad))
    print("IMMERSIVE_TEXTURES_OK", len(files), "files", flush=True)


main()
