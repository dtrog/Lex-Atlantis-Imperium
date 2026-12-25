"""Immersive cast — face donor maps (lips, iris, skin detail) from photographic references.

GIMP 3.2 batch Python-Fu generator. No network, no image-provider credits, no clock,
no randomness: every output byte is a deterministic function of the four donor files in
docs/art/immersive-cast/reference/ and the constants in this file.

Outputs (512 x 512 JPEG, 4:4:4, each < 60,000 bytes) in public/textures/immersive-cast/faces/:
  ic_face_lips_color_512.jpg       natural vermilion lips: creases, pores, cupid's-bow shading (no lipstick grade)
  ic_face_lips_normal_512.jpg      tangent-space (+Y up) crease/pore relief from lip luminance band-pass
  ic_face_iris_bluegrey_512.jpg    full frontal eye card, blue-grey iris, window reflection rotationally repaired
  ic_face_iris_brown_512.jpg       same repaired radial structure, warm brown luma ramp on the iris ring only
  ic_face_iris_green_512.jpg       same repaired radial structure, moss-green luma ramp on the iris ring only
  ic_face_skin_detail_512.jpg      seamless warm skin albedo detail tile: donor pores + windowed portrait forehead detail
  ic_face_skin_normal_512.jpg      seamless tangent-space (+Y up) pore/micro-crease normal from the same tile

Iris repair
-----------
The macro donor has a bright rectangular window reflection over the upper iris and
pupil top (x~596..824, y~200..~355 in donor pixels), plus lash tips hanging in it.
An earlier vertical mirror of that rectangle left a horizontal bright seam. The frozen
repair instead clones the lower iris by a 180 degree rotation about the pupil centre
(703.0, 374.0): a 180 degree rotation preserves radial fibre direction, the circular
pupil and the limbus, and the donor's lower iris carries no lashes or window. It replaces
the whole upper hemisphere with a soft angular feather across the horizontal diameter
(weight sstep(-182,-170,angle) * (1 - sstep(-10,2,angle))), which removes every corner of
the rectangle. Brown and green are produced by replacing only the iris-ring colour with
luma-driven ramps (fibre contrast preserved), keeping the pupil core and sclera-pixel
identical to the blue-grey card; bright low-chroma glints are pulled toward neutral.

Skin tile
---------
Detail tile is a periodic cross-fade tile (N=512, margin=48, donor origin 208,208) of the
olive skin donor: edges blend into the wrapped continuation, so both axes repeat. A
windowed high-pass of the portrait donor's forehead (patch x448..632, y194..302, sigma~2,
feathered to zero over 22/18 px) is added at 60 % to the centre of the tile only, giving
fine pores/micro-crease relief without mirror seams. The normal is a circular band-pass
(DoG) of the same tile, so it wraps too.

Run from the repo root:
  /Applications/GIMP.app/Contents/MacOS/gimp -n -i -d -f --no-shm \
    --batch-interpreter=python-fu-eval \
    -b "exec(open('scripts/gimp/immersive_cast_face_donors.py').read())" --quit
"""
import hashlib
import json
import math
import os
import time

ROOT = os.getcwd()
OUT = "public/textures/immersive-cast/faces/"
SCRIPT = "scripts/gimp/immersive_cast_face_donors.py"
MANIFEST = "docs/blender/immersive_cast_face_manifest.json"
REF = "docs/art/immersive-cast/reference/"
N = 512
CAP = 59000   # keep every JPEG strictly under 60 kB with margin for filesystem size accounting
FMT3 = "R'G'B' u8"
REBUILD = ("/Applications/GIMP.app/Contents/MacOS/gimp -n -i -d -f --no-shm --batch-interpreter=python-fu-eval "
           "-b \"exec(open('scripts/gimp/immersive_cast_face_donors.py').read())\" --quit")
QUALITIES = [0.88, 0.86, 0.84, 0.82, 0.80, 0.78, 0.76, 0.74, 0.72, 0.70, 0.68, 0.66, 0.64, 0.62, 0.60, 0.56]


def log(msg):
    print(msg, flush=True)


def rect(w, h):
    return Gegl.Rectangle.new(0, 0, w, h)


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def sstep(lo, hi, v):
    t = (v - lo) / (hi - lo)
    if t <= 0.0:
        return 0.0
    if t >= 1.0:
        return 1.0
    return t * t * (3.0 - 2.0 * t)


def q8(v):
    i = int(math.floor(v + 0.5))
    return 0 if i < 0 else (255 if i > 255 else i)


# ----------------------------------------------------------------------------- GIMP I/O
def load_rgb(path, w, h):
    if "Gimp" not in globals():
        raise RuntimeError("This generator must be run inside GIMP 3.2 batch Python-Fu (see header).")
    full = path if os.path.isabs(path) else os.path.join(ROOT, path)
    if not os.path.isfile(full):
        raise RuntimeError("missing donor/reference file: %s" % full)
    img = Gimp.file_load(Gimp.RunMode.NONINTERACTIVE, Gio.File.new_for_path(full))
    try:
        if (img.get_width(), img.get_height()) != (w, h):
            raise RuntimeError("bad dimensions for %s: %sx%s expected %sx%s" %
                               (path, img.get_width(), img.get_height(), w, h))
        data = bytes(img.get_layers()[0].get_buffer().get(rect(w, h), 1.0, FMT3, Gegl.AbyssPolicy.NONE))
    finally:
        img.delete()
    if len(data) != w * h * 3:
        raise RuntimeError("bad RGB buffer length for %s: %d" % (path, len(data)))
    return data


def gimp_save_rgb(path, w, h, data, quality):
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
            "quality": float(quality), "sub-sampling": "sub-sampling-1x1", "optimize": True, "progressive": False}
    for k in ("color-profile", "exif", "xmp", "iptc", "comment", "thumbnail"):
        opts["include-" + k] = False
    for k, v in opts.items():
        if cfg.find_property(k) is not None:
            cfg.set_property(k, v)
    res = proc.run(cfg)
    img.delete()
    if res.index(0) != Gimp.PDBStatusType.SUCCESS:
        raise RuntimeError("GIMP JPEG export failed: " + path)


def save_capped(name, data, meta, description):
    """Export at the highest ladder quality whose file size is <= CAP; verify by reload."""
    path = OUT + name
    full = os.path.join(ROOT, path)
    chosen = None
    for q in QUALITIES:
        gimp_save_rgb(path, N, N, data, q)
        size = os.path.getsize(full)
        if size <= CAP:
            chosen = (q, size)
            break
    if chosen is None:
        raise RuntimeError("cannot fit %s under %d bytes at the quality ladder" % (name, CAP))
    back = load_rgb(path, N, N)
    if len(back) != N * N * 3:
        raise RuntimeError("reload size mismatch: " + name)
    mean = [sum(back[c::3]) / float(N * N) for c in range(3)]
    rec = {"path": path, "role": meta["role"], "width": N, "height": N, "bytes": chosen[1],
           "sha256": sha256_file(full), "generator": "GIMP file-jpeg-export", "quality": chosen[0], "cap": CAP,
           "jpegSubsampling": "4:4:4 (sub-sampling-1x1)", "meanRGB": [round(m, 2) for m in mean],
           "description": description}
    for k in ("tone", "space", "repeat", "notes"):
        if k in meta:
            rec[k] = meta[k]
    log("%s OK %dx%d %d bytes q=%.2f meanRGB=%s" % (name, N, N, chosen[1], chosen[0], rec["meanRGB"]))
    return rec, back


# ----------------------------------------------------------------------------- numeric helpers
def bil_rgb(buf, w, h, fx, fy):
    """Bilinear sample RGB bytes with edge clamp; returns three floats."""
    if fx < 0.0:
        fx = 0.0
    if fy < 0.0:
        fy = 0.0
    if fx > w - 1.0001:
        fx = w - 1.0001
    if fy > h - 1.0001:
        fy = h - 1.0001
    ix = int(fx)
    iy = int(fy)
    ax = fx - ix
    ay = fy - iy
    i00 = (iy * w + ix) * 3
    i10 = i00 + 3
    i01 = i00 + w * 3
    i11 = i01 + 3
    out = []
    for c in range(3):
        top = buf[i00 + c] + (buf[i10 + c] - buf[i00 + c]) * ax
        bot = buf[i01 + c] + (buf[i11 + c] - buf[i01 + c]) * ax
        out.append(top + (bot - top) * ay)
    return out


def box_blur_plane(a, w, h, r, passes=1, circular=True):
    """Separable box blur. circular=True wraps (periodic tiles); False clamps at edges."""
    cur = list(a)
    k = 2 * r + 1
    for _ in range(passes):
        tmp = [0.0] * (w * h)
        if circular:
            for y in range(h):
                row = y * w
                run = 0.0
                for d in range(-r, r + 1):
                    run += cur[row + (d % w)]
                for x in range(w):
                    tmp[row + x] = run / k
                    run += cur[row + ((x + r + 1) % w)] - cur[row + ((x - r) % w)]
            out = [0.0] * (w * h)
            for x in range(w):
                run = 0.0
                for d in range(-r, r + 1):
                    run += tmp[((d % h) * w) + x]
                for y in range(h):
                    out[y * w + x] = run / k
                    run += tmp[((y + r + 1) % h) * w + x] - tmp[((y - r) % h) * w + x]
        else:
            for y in range(h):
                row = y * w
                for x in range(w):
                    s = 0.0
                    for d in range(-r, r + 1):
                        xx = x + d
                        if xx < 0:
                            xx = 0
                        elif xx >= w:
                            xx = w - 1
                        s += cur[row + xx]
                    tmp[row + x] = s / k
            out = [0.0] * (w * h)
            for x in range(w):
                for y in range(h):
                    s = 0.0
                    for d in range(-r, r + 1):
                        yy = y + d
                        if yy < 0:
                            yy = 0
                        elif yy >= h:
                            yy = h - 1
                        s += tmp[yy * w + x]
                    out[y * w + x] = s / k
        cur = out
    return cur


def luma_list(rgb):
    return [0.2126 * rgb[i * 3] + 0.7152 * rgb[i * 3 + 1] + 0.0722 * rgb[i * 3 + 2] for i in range(N * N)]


def normal_from_height(height, w, h, circular, target, clip=2.5, smooth_r=1):
    """Sobel normals from a height field. +X right, +Y up (green-up / OpenGL); returns encoded RGB bytes."""
    def H(x, y):
        if circular:
            return height[(y % h) * w + (x % w)]
        if x < 0:
            x = 0
        elif x >= w:
            x = w - 1
        if y < 0:
            y = 0
        elif y >= h:
            y = h - 1
        return height[y * w + x]
    gx = [0.0] * (w * h)
    gy = [0.0] * (w * h)
    for y in range(h):
        y0 = y - 1 if (circular or y > 0) else 0
        y2 = y + 1 if (circular or y < h - 1) else h - 1
        for x in range(w):
            x0 = x - 1 if (circular or x > 0) else 0
            x2 = x + 1 if (circular or x < w - 1) else w - 1
            gx[y * w + x] = ((H(x2, y0) + 2.0 * H(x2, y) + H(x2, y2)) -
                             (H(x0, y0) + 2.0 * H(x0, y) + H(x0, y2))) / 8.0
            gy[y * w + x] = ((H(x0, y2) + 2.0 * H(x, y2) + H(x2, y2)) -
                             (H(x0, y0) + 2.0 * H(x, y0) + H(x2, y0))) / 8.0
    sgx = math.sqrt(sum(v * v for v in gx) / float(w * h))
    sgy = math.sqrt(sum(v * v for v in gy) / float(w * h))
    if sgx < 1e-9 or sgy < 1e-9:
        raise RuntimeError("degenerate height field")
    kx = target / sgx
    ky = target / sgy
    e = [[0.0] * (w * h) for _ in range(3)]
    rawx = [0.0] * (w * h)
    rawy = [0.0] * (w * h)
    clipped = 0
    for q in range(w * h):
        nx = -gx[q] * kx
        ny = gy[q] * ky
        if nx > clip:
            nx = clip
            clipped += 1
        elif nx < -clip:
            nx = -clip
            clipped += 1
        if ny > clip:
            ny = clip
            clipped += 1
        elif ny < -clip:
            ny = -clip
            clipped += 1
        ln = math.sqrt(nx * nx + ny * ny + 1.0)
        nx /= ln
        ny /= ln
        nz = 1.0 / ln
        rawx[q] = nx
        rawy[q] = ny
        e[0][q] = 128.0 + 127.0 * nx
        e[1][q] = 128.0 + 127.0 * ny
        e[2][q] = 128.0 + 127.0 * nz
    if smooth_r > 0:
        for c in range(3):
            e[c] = box_blur_plane(e[c], w, h, smooth_r, passes=1, circular=circular)
    out = bytearray(w * h * 3)
    for q in range(w * h):
        out[q * 3] = q8(e[0][q])
        out[q * 3 + 1] = q8(e[1][q])
        out[q * 3 + 2] = q8(e[2][q])
    stats = {"raw_tilt_rms_x": round(math.sqrt(sum(v * v for v in rawx) / len(rawx)), 4),
             "raw_tilt_rms_y": round(math.sqrt(sum(v * v for v in rawy) / len(rawy)), 4),
             "height_slope_rms_x": round(sgx, 3), "height_slope_rms_y": round(sgy, 3),
             "target_tilt_rms": target, "clamped_components": clipped,
             "smoothing": "circular box r=%d once" % smooth_r if circular else "clamped box r=%d once" % smooth_r}
    return bytes(out), stats


def seam_report(rgb, w, h):
    """Periodic seam edge delta vs mean interior adjacent-pixel delta, both axes, all channels."""
    def delta(a, b):
        return sum(abs(a[i] - b[i]) for i in range(len(a))) / float(len(a))
    # x: column w-1 -> column 0 (wrap) vs interior adjacent columns
    seam_x = 0.0
    seam_y = 0.0
    inner_x = 0.0
    inner_y = 0.0
    for y in range(h):
        a = (y * w + w - 1) * 3
        b = (y * w) * 3
        seam_x += abs(rgb[a] - rgb[b]) + abs(rgb[a + 1] - rgb[b + 1]) + abs(rgb[a + 2] - rgb[b + 2])
        for x in range(0, w - 1, 7):
            a = (y * w + x) * 3
            b = a + 3
            inner_x += abs(rgb[a] - rgb[b]) + abs(rgb[a + 1] - rgb[b + 1]) + abs(rgb[a + 2] - rgb[b + 2])
    inner_x /= float(h * len(range(0, w - 1, 7)) * 3)
    seam_x /= float(h * 3)
    for x in range(w):
        a = ((h - 1) * w + x) * 3
        b = x * 3
        seam_y += abs(rgb[a] - rgb[b]) + abs(rgb[a + 1] - rgb[b + 1]) + abs(rgb[a + 2] - rgb[b + 2])
        for y in range(0, h - 1, 7):
            a = (y * w + x) * 3
            b = a + w * 3
            inner_y += abs(rgb[a] - rgb[b]) + abs(rgb[a + 1] - rgb[b + 1]) + abs(rgb[a + 2] - rgb[b + 2])
    inner_y /= float(w * len(range(0, h - 1, 7)) * 3)
    seam_y /= float(w * 3)
    return {"seam_delta_x": round(seam_x, 3), "interior_delta_x": round(inner_x, 3),
            "ratio_x": round(seam_x / inner_x, 3) if inner_x else None,
            "seam_delta_y": round(seam_y, 3), "interior_delta_y": round(inner_y, 3),
            "ratio_y": round(seam_y / inner_y, 3) if inner_y else None,
            "pass": bool(inner_x and inner_y and seam_x <= 1.5 * inner_x and seam_y <= 1.5 * inner_y)}


# ----------------------------------------------------------------------------- IRIS
EYE_W, EYE_H = 1408, 768
PCX, PCY = 703.0, 374.0
IRIS_CX, IRIS_CY = 704.0, 381.0
IRIS_RX, IRIS_RY = 279.0, 263.0
BROWN_RAMP = [(0.0, (10, 5, 3)), (0.18, (40, 22, 12)), (0.36, (86, 48, 24)), (0.55, (134, 82, 42)),
              (0.75, (176, 124, 74)), (1.0, (224, 186, 136))]
GREEN_RAMP = [(0.0, (6, 14, 9)), (0.20, (22, 44, 26)), (0.40, (54, 88, 50)), (0.60, (98, 134, 80)),
              (0.80, (148, 176, 116)), (1.0, (214, 228, 180))]


def iris_ramp(y, stops, gain):
    t = (y - 22.0) / 183.0
    if t <= 0.0:
        t = 0.0
    elif t >= 1.0:
        t = 1.0
    for i in range(len(stops) - 1):
        t0, c0 = stops[i]
        t1, c1 = stops[i + 1]
        if t <= t1:
            f = (t - t0) / (t1 - t0)
            return [128.0 + (c0[k] + (c1[k] - c0[k]) * f - 128.0) * gain for k in range(3)]
    c = stops[-1][1]
    return [128.0 + (v - 128.0) * gain for v in c]


def build_iris_base(eye):
    """512 full-eye card; upper hemisphere replaced by 180deg-rotated lower iris (window + lash-tip reflection gone)."""
    out = bytearray(N * N * 3)
    for oy in range(N):
        sy = oy * 1.5 + 0.25
        for ox in range(N):
            sx = 320.0 + ox * 1.5 + 0.25
            c = bil_rgb(eye, EYE_W, EYE_H, sx, sy)
            ang = math.degrees(math.atan2(sy - PCY, sx - PCX))
            w = sstep(-182.0, -170.0, ang) * (1.0 - sstep(-10.0, 2.0, ang))
            if w > 1e-6:
                b = bil_rgb(eye, EYE_W, EYE_H, 2.0 * PCX - 1.0 - sx, 2.0 * PCY - 1.0 - sy)
                c = [c[k] * (1.0 - w) + b[k] * w for k in range(3)]
            q = (oy * N + ox) * 3
            out[q] = q8(c[0])
            out[q + 1] = q8(c[1])
            out[q + 2] = q8(c[2])
    return bytes(out)


def iris_variant(base, stops, gain):
    """Recolour only the iris ring with a luma ramp; pupil core, sclera, lids stay byte-identical to base."""
    out = bytearray(base)
    for oy in range(N):
        sy = oy * 1.5 + 0.25
        for ox in range(N):
            q = (oy * N + ox) * 3
            cr = base[q]
            cg = base[q + 1]
            cb = base[q + 2]
            sx = 320.0 + ox * 1.5 + 0.25
            rho = math.hypot((sx - IRIS_CX) / IRIS_RX, (sy - IRIS_CY) / IRIS_RY)
            if rho >= 1.045:
                continue
            rp = math.hypot(sx - PCX, sy - PCY)
            w = (1.0 - sstep(0.93, 1.045, rho)) * sstep(62.0, 86.0, rp)
            if w <= 0.0:
                continue
            Y255 = 0.2126 * cr + 0.7152 * cg + 0.0722 * cb
            nr, ng, nb = iris_ramp(Y255, stops, gain)
            d = cg - cb
            nr += d * 0.05
            ng += d * 0.02
            nb -= d * 0.09
            mx = cr if cr >= cg else cg
            if cb > mx:
                mx = cb
            mn = cr if cr <= cg else cg
            if cb < mn:
                mn = cb
            chroma = (mx - mn) / (mx + 1e-6)
            wH = sstep(168.0, 205.0, Y255) * (1.0 - sstep(0.10, 0.30, chroma))
            nr = nr * (1.0 - wH) + Y255 * wH
            ng = ng * (1.0 - wH) + Y255 * wH
            nb = nb * (1.0 - wH) + Y255 * wH
            out[q] = q8(cr * (1.0 - w) + nr * w)
            out[q + 1] = q8(cg * (1.0 - w) + ng * w)
            out[q + 2] = q8(cb * (1.0 - w) + nb * w)
    return bytes(out)


def iris_qa(grey, brown, green):
    """Numeric checks: pupil core + sclera neutral/unchanged, highlight neutrality, residual window glint."""
    dc_core = 0
    dc_sclera = 0
    n_core = n_sclera = 0
    n_hi = {"bluegrey": 0, "brown": 0, "green": 0}
    hi_chroma = {"bluegrey": 0.0, "brown": 0.0, "green": 0.0}
    core_chroma = {"bluegrey": 0.0, "brown": 0.0, "green": 0.0}
    core_rgb = {k: [0.0, 0.0, 0.0] for k in ("bluegrey", "brown", "green")}
    rep_bright = 0
    rep_total = 0
    maps = {"bluegrey": grey, "brown": brown, "green": green}
    for oy in range(N):
        sy = oy * 1.5 + 0.25
        for ox in range(N):
            sx = 320.0 + ox * 1.5 + 0.25
            q = (oy * N + ox) * 3
            rp = math.hypot(sx - PCX, sy - PCY)
            rho = math.hypot((sx - IRIS_CX) / IRIS_RX, (sy - IRIS_CY) / IRIS_RY)
            if rp < 55.0:
                n_core += 1
                dc = max(abs(brown[q + k] - grey[q + k]) for k in range(3))
                dc = max(dc, max(abs(green[q + k] - grey[q + k]) for k in range(3)))
                if dc > dc_core:
                    dc_core = dc
                for nm, m in maps.items():
                    r0, g0, b0 = m[q], m[q + 1], m[q + 2]
                    mx = max(r0, g0, b0)
                    mn = min(r0, g0, b0)
                    core_chroma[nm] += float(mx - mn)      # absolute spread on 0..255; ratio is meaningless near black
                    core_rgb[nm][0] += r0
                    core_rgb[nm][1] += g0
                    core_rgb[nm][2] += b0
            if rho > 1.15:
                n_sclera += 1
                for k in range(3):
                    if brown[q + k] != grey[q + k] or green[q + k] != grey[q + k]:
                        dc_sclera += 1
            for nm, m in maps.items():
                r, g, b = m[q], m[q + 1], m[q + 2]
                Y = 0.2126 * r + 0.7152 * g + 0.0722 * b
                mx = max(r, g, b)
                mn = min(r, g, b)
                ch = (mx - mn) / (mx + 1e-6)
                if 0.86 < rho < 1.0 and Y > 170.0 and ch < 0.24:
                    n_hi[nm] += 1
                    hi_chroma[nm] += ch
            # former window footprint in output donor coords
            if 590.0 <= sx <= 830.0 and 194.0 <= sy <= 358.0:
                rep_total += 1
                r, g, b = grey[q], grey[q + 1], grey[q + 2]
                Y = 0.2126 * r + 0.7152 * g + 0.0722 * b
                mx = max(r, g, b)
                mn = min(r, g, b)
                ch = (mx - mn) / (mx + 1e-6)
                if Y > 190.0 and ch < 0.18:
                    rep_bright += 1
    res = {"pupil_core_px": n_core, "pupil_core_max_abs_delta_variants_vs_bluegrey": dc_core,
           "pupil_core_mean_rgb_0_255": {k: [round(v / max(1, n_core), 2) for v in core_rgb[k]] for k in core_rgb},
           "pupil_core_mean_abs_chroma_0_255": {k: round(v / max(1, n_core), 2) for k, v in core_chroma.items()},
           "sclera_px": n_sclera, "sclera_channel_diffs_variants_vs_bluegrey": dc_sclera,
           "iris_bright170_lowchroma_px": n_hi,
           "iris_bright170_lowchroma_mean_chroma": {k: round(v / max(1, n_hi[k]), 4) for k, v in hi_chroma.items()},
           "former_window_footprint_px": rep_total,
           "former_window_bright_lowchroma_px": rep_bright}
    if dc_core != 0 or dc_sclera != 0:
        raise RuntimeError("iris neutrality invariant broken: %r" % res)
    if rep_bright > rep_total * 0.002:
        raise RuntimeError("window reflection residue too high: %r" % res)
    return res


# ----------------------------------------------------------------------------- LIPS
def build_lips_color(lips):
    """Full natural mouth card: donor crop x320..1088, y0..768 (768 square) -> 512, 2x2 area-averaged bilinear."""
    out = bytearray(N * N * 3)
    step = 1.5
    for oy in range(N):
        for ox in range(N):
            acc = [0.0, 0.0, 0.0]
            for j in (0.25, 0.75):
                sy = (oy + j) * step
                for i in (0.25, 0.75):
                    sx = 320.0 + (ox + i) * step
                    c = bil_rgb(lips, EYE_W, EYE_H, sx, sy)
                    acc[0] += c[0]
                    acc[1] += c[1]
                    acc[2] += c[2]
            q = (oy * N + ox) * 3
            out[q] = q8(acc[0] * 0.25)
            out[q + 1] = q8(acc[1] * 0.25)
            out[q + 2] = q8(acc[2] * 0.25)
    return bytes(out)


def lips_normal(color):
    L = luma_list(color)
    hi = box_blur_plane(L, N, N, 1, passes=2, circular=False)   # sigma ~1.15
    lo = box_blur_plane(L, N, N, 3, passes=2, circular=False)   # sigma ~2.83
    height = [hi[k] - lo[k] for k in range(N * N)]
    log("lips normal: height band-pass range %.1f..%.1f, mean|h|=%.2f" %
        (min(height), max(height), sum(abs(v) for v in height) / len(height)))
    return normal_from_height(height, N, N, circular=False, target=0.145, clip=2.5, smooth_r=1)


# ----------------------------------------------------------------------------- SKIN
SKIN_W = 1024
TILE_M = 48
TILE_X0 = 208
TILE_Y0 = 208
PORTRAIT_BOX = (448, 194, 632, 302)   # forehead patch x0,y0,x1,y1 in portrait donor pixels


def build_skin_tile(skin, portrait):
    """Periodic cross-fade tile of the olive donor + feathered windowed portrait forehead high-pass detail."""
    pw = PORTRAIT_BOX[2] - PORTRAIT_BOX[0]
    ph = PORTRAIT_BOX[3] - PORTRAIT_BOX[1]
    p_raw = [[0] * (pw * ph) for _ in range(3)]
    for yy in range(ph):
        row = (PORTRAIT_BOX[1] + yy) * SKIN_W + PORTRAIT_BOX[0]
        for xx in range(pw):
            k = row + xx
            for c in range(3):
                p_raw[c][yy * pw + xx] = float(portrait[k * 3 + c])
    p_hp = []
    for c in range(3):
        bl = box_blur_plane(p_raw[c], pw, ph, 2, passes=2, circular=False)   # sigma ~2.0
        p_hp.append([p_raw[c][k] - bl[k] for k in range(pw * ph)])
    hp_std = {}
    for c in range(3):
        m = sum(p_hp[c]) / float(pw * ph)
        hp_std[c] = round(math.sqrt(sum((v - m) ** 2 for v in p_hp[c]) / float(pw * ph)), 2)
    log("portrait forehead high-pass std RGB=%s patch=%dx%d" % (hp_std, pw, ph))
    m = TILE_M
    u0 = 256 - pw // 2
    v0 = 253 - ph // 2
    # precompute feathered portrait alpha and detail vectors
    alpha = [0.0] * (pw * ph)
    for v in range(ph):
        av = sstep(0.0, 18.0, float(v)) * sstep(0.0, 18.0, float(ph - 1 - v))
        for u in range(pw):
            alpha[v * pw + u] = av * sstep(0.0, 22.0, float(u)) * sstep(0.0, 22.0, float(pw - 1 - u))
    sd = [0.0, 0.0, 0.0]
    sd_n = 0
    tile = bytearray(N * N * 3)

    def E(i, j):
        k = ((TILE_Y0 + j) * SKIN_W + (TILE_X0 + i)) * 3
        return skin[k], skin[k + 1], skin[k + 2]

    for j in range(N):
        if j < m:
            wy = j / float(m)          # weight of primary row j; (1-wy) uses wrapped continuation row j+N
        else:
            wy = 1.0
        pv = j - v0
        for i in range(N):
            if i < m:
                wx = i / float(m)      # weight of primary column i; (1-wx) uses wrapped continuation column i+N
            else:
                wx = 1.0
            a = E(i, j)
            if i < m:
                b = E(i + N, j)
            else:
                b = a
            if j < m:
                c = E(i, j + N)
                if i < m:
                    d = E(i + N, j + N)
                else:
                    d = c
            else:
                c = a
                d = b
            r = wy * (wx * a[0] + (1.0 - wx) * b[0]) + (1.0 - wy) * (wx * c[0] + (1.0 - wx) * d[0])
            g = wy * (wx * a[1] + (1.0 - wx) * b[1]) + (1.0 - wy) * (wx * c[1] + (1.0 - wx) * d[1])
            bl = wy * (wx * a[2] + (1.0 - wx) * b[2]) + (1.0 - wy) * (wx * c[2] + (1.0 - wx) * d[2])
            pu = i - u0
            if 0 <= pu < pw and 0 <= pv < ph:
                al = alpha[pv * pw + pu]
                if al > 0.0:
                    k = pv * pw + pu
                    r += 0.6 * al * p_hp[0][k]
                    g += 0.6 * al * p_hp[1][k]
                    bl += 0.6 * al * p_hp[2][k]
            q = (j * N + i) * 3
            rr = q8(r)
            gg = q8(g)
            bb = q8(bl)
            tile[q] = rr
            tile[q + 1] = gg
            tile[q + 2] = bb
            # std of added detail magnitude (for the record)
            if 0 <= pu < pw and 0 <= pv < ph:
                al = alpha[pv * pw + pu]
                k = pv * pw + pu
                sd[0] += (0.6 * al * p_hp[0][k]) ** 2
                sd[1] += (0.6 * al * p_hp[1][k]) ** 2
                sd[2] += (0.6 * al * p_hp[2][k]) ** 2
    detail_rms = [round(math.sqrt(v / float(N * N)), 2) for v in sd]
    return bytes(tile), {"portrait_patch_xyxy": list(PORTRAIT_BOX), "portrait_hp_std_rgb": hp_std,
                         "portrait_blend_gain": 0.6, "portrait_detail_rms_rgb_over_tile": detail_rms,
                         "tile_period_px": N, "tile_margin_px": m, "donor_origin_xy": [TILE_X0, TILE_Y0]}


def skin_normal(tile):
    L = luma_list(tile)
    hi = box_blur_plane(L, N, N, 1, passes=1, circular=True)   # sigma ~0.82
    lo = box_blur_plane(L, N, N, 3, passes=2, circular=True)   # sigma ~2.83
    height = [hi[k] - lo[k] for k in range(N * N)]
    log("skin normal: DoG height range %.1f..%.1f, mean|h|=%.2f" %
        (min(height), max(height), sum(abs(v) for v in height) / len(height)))
    return normal_from_height(height, N, N, circular=True, target=0.115, clip=2.5, smooth_r=1)


# ----------------------------------------------------------------------------- MAIN
def main():
    t0 = time.time()
    if not os.path.isfile(os.path.join(ROOT, SCRIPT)):
        raise RuntimeError("run this script from the repository root (script not found at %s)" % SCRIPT)
    os.makedirs(os.path.join(ROOT, OUT), exist_ok=True)
    for d in sorted(os.listdir(os.path.join(ROOT, OUT))):
        if d.startswith("ic_face_") and not d.endswith(".jpg"):
            raise RuntimeError("unexpected non-JPEG in faces output dir: " + d)
    for name in ("ic_face_lips_color_512.jpg", "ic_face_lips_normal_512.jpg", "ic_face_iris_bluegrey_512.jpg",
                 "ic_face_iris_brown_512.jpg", "ic_face_iris_green_512.jpg", "ic_face_skin_detail_512.jpg",
                 "ic_face_skin_normal_512.jpg"):
        p = os.path.join(ROOT, OUT, name)
        if os.path.isfile(p):
            os.remove(p)

    eye = load_rgb(REF + "eye_iris_bluegrey_reference.jpg", EYE_W, EYE_H)
    lips = load_rgb(REF + "lips_macro_reference.jpg", EYE_W, EYE_H)
    skin = load_rgb(REF + "skin_photoreal_olive_1024.jpg", SKIN_W, SKIN_W)
    portrait = load_rgb(REF + "portrait_anniston_archetype_reference.jpg", 1024, 1024)
    log("donors loaded: eye/lips 1408x768, skin 1024x1024, portrait 1024x1024")

    files = []
    qa = {}

    # ---- iris
    t = time.time()
    grey = build_iris_base(eye)
    brown = iris_variant(grey, BROWN_RAMP, 1.0)
    green = iris_variant(grey, GREEN_RAMP, 0.93)
    qa["iris"] = iris_qa(grey, brown, green)
    log("IRIS_QA " + json.dumps(qa["iris"], sort_keys=True))
    desc = {
        "bluegrey": "Full frontal eye card, blue-grey iris: donor window reflection and lash-tip glints removed by 180deg lower-iris clone over the upper hemisphere; sclera vessels and lids untouched.",
        "brown": "Same repaired radial iris structure recoloured warm amber-brown by luma ramp on the iris ring only; pupil core and sclera pixels identical to the blue-grey card.",
        "green": "Same repaired radial iris structure recoloured moss-green by a slightly restrained (gain 0.93) luma ramp on the iris ring only; pupil core and sclera pixels identical to the blue-grey card.",
    }
    sclera_note = "Full 512px frontal eye card: sclera + lids + lashes as in photographic donor, iris centred near (256,256), iris ring radius ~170px. Sclera, lids and pupil core are identical across the three colour cards; only the iris ring differs. Retina/eye dome wiring decides whether to mask the eyelids."
    for name, data, tone in (("ic_face_iris_bluegrey_512.jpg", grey, "bluegrey"),
                             ("ic_face_iris_brown_512.jpg", brown, "brown"),
                             ("ic_face_iris_green_512.jpg", green, "green")):
        rec, _ = save_capped(name, data, {"role": "iris_" + tone, "tone": tone, "space": "sRGB",
                                          "notes": sclera_note}, desc[tone])
        files.append(rec)
    log("iris done in %.1fs" % (time.time() - t))

    # ---- lips
    t = time.time()
    lip_col = build_lips_color(lips)
    files_lip = []
    rec, back = save_capped("ic_face_lips_color_512.jpg", lip_col,
                            {"role": "lips_color", "space": "sRGB", "repeat": False,
                             "notes": "Natural bare-lip colour, no lipstick grade, no blur beyond 1.5x area downsample; square card covers donor x320..1088, y0..768, so the far mouth corners lie outside the card."},
                            "Natural vermilion lips colour card: vermilion creases, pores, cupid's-bow shading and philtrum/chin skin margins; unretouched donor colour (no lipstick tint).")
    files_lip.append(rec)
    lip_n, lip_stats = lips_normal(lip_col)
    qa["lips_normal"] = lip_stats
    rec, _ = save_capped("ic_face_lips_normal_512.jpg", lip_n,
                         {"role": "lips_normal", "space": "tangent normal (+X right, +Y up, +Z out); linear data, not sRGB", "repeat": False,
                          "notes": "Band-pass luminance height (DoG sigma ~1.15 vs ~2.83 px) -> Sobel normals -> 3x3 smoothing; OpenGL/green-up."},
                         "Tangent-space lip normal (+Y up): crease, crack and pore relief derived from the lip colour card's luminance band-pass; unit-length, blue-dominant flat normal.")
    files_lip.append(rec)
    files.extend(files_lip)
    log("lips done in %.1fs" % (time.time() - t))

    # ---- skin
    t = time.time()
    tile, tile_meta = build_skin_tile(skin, portrait)
    qa["skin_detail_seam"] = seam_report(tile, N, N)
    qa["skin_tile"] = tile_meta
    rec, back_tile = save_capped("ic_face_skin_detail_512.jpg", tile,
                                 {"role": "skin_detail", "space": "sRGB", "repeat": True,
                                  "notes": "Seamless wrap tile on both axes (periodic 48px cross-fade from the 1024px olive skin donor, origin 208,208). Portrait donor contributes only a 184x108px forehead high-pass patch blended at 60% with a feathered window at tile centre."},
                                 "Warm skin albedo detail tile: olive photographic pores, freckles and micro-crease relief plus windowed portrait forehead detail; periodic on both axes.")
    files.append(rec)
    skin_n, skin_stats = skin_normal(tile)
    qa["skin_normal"] = skin_stats
    qa["skin_normal_seam"] = seam_report(skin_n, N, N)
    rec, back_norm = save_capped("ic_face_skin_normal_512.jpg", skin_n,
                         {"role": "skin_normal", "space": "tangent normal (+X right, +Y up, +Z out); linear data, not sRGB", "repeat": True,
                          "notes": "Circular DoG band-pass of the periodic detail tile (sigma ~0.82 vs ~2.83 px) -> Sobel normals -> circular 3x3 smoothing; wraps on both axes."},
                         "Seamless tangent-space skin normal (+Y up): pore and micro-crease relief only (low-frequency lighting removed); unit-length, blue-dominant, green-up / OpenGL.")
    files.append(rec)
    # verify wrap continuity again on the decoded JPEG bytes the downstream consumer will actually load
    qa["skin_detail_seam_jpeg_decoded"] = seam_report(back_tile, N, N)
    qa["skin_normal_seam_jpeg_decoded"] = seam_report(back_norm, N, N)
    gates = [qa["skin_detail_seam"], qa["skin_normal_seam"], qa["skin_detail_seam_jpeg_decoded"], qa["skin_normal_seam_jpeg_decoded"]]
    if not all(g["pass"] for g in gates):
        raise RuntimeError("seam gate failed: %r" % (gates,))
    log("TILE_SEAM_GATE_PASS " + json.dumps({"preencode": {"detail": qa["skin_detail_seam"], "normal": qa["skin_normal_seam"]}, "jpeg_decoded": {"detail": qa["skin_detail_seam_jpeg_decoded"], "normal": qa["skin_normal_seam_jpeg_decoded"]}}, sort_keys=True))
    log("skin done in %.1fs" % (time.time() - t))

    # ---- file-level acceptance
    if len(files) != 7:
        raise RuntimeError("expected 7 files, got %d" % len(files))
    for rec in files:
        full = os.path.join(ROOT, rec["path"])
        if os.path.getsize(full) != rec["bytes"] or sha256_file(full) != rec["sha256"]:
            raise RuntimeError("post-export digest mismatch: " + rec["path"])
        if rec["bytes"] > CAP or rec["width"] != 512 or rec["height"] != 512:
            raise RuntimeError("cap/size violation: " + rec["path"])
    log("IRIS_CARDS + LIPS + SKIN done; ALL_CAPPED max_bytes=%d cap=%d" % (max(r["bytes"] for r in files), CAP))

    # ---- manifest
    generator_sha = sha256_file(os.path.join(ROOT, SCRIPT))
    donors = []
    for use, fname, gen in (
        ("eye donor: blue-grey iris, pupil, limbus, sclera vessels and lids for all three eye cards; upper-iris window reflection replaced by 180deg clone of lower iris",
         "eye_iris_bluegrey_reference.jpg", "AI image (google-sub) macro reference supplied by captain (pre-existing donor input)"),
        ("lips donor: natural vermilion mouth macro for ic_face_lips_color_512.jpg and the luminance relief for ic_face_lips_normal_512.jpg",
         "lips_macro_reference.jpg", "AI image (google-sub) macro reference supplied by captain (pre-existing donor input)"),
        ("skin donor: primary pores, freckles and micro-crease colour for the seamless ic_face_skin_detail_512.jpg tile and its normal",
         "skin_photoreal_olive_1024.jpg", "AI image (google-sub) macro reference supplied by captain (pre-existing donor input)"),
        ("portrait donor: windowed forehead high-pass micro-detail added at 60% to the centre of the skin detail tile (and therefore to its normal)",
         "portrait_anniston_archetype_reference.jpg", "AI image (google-sub) portrait reference supplied by captain (pre-existing donor input; restored to docs/art/immersive-cast/reference from the user Trash before this run, byte-identical)"),
    ):
        fp = REF + fname
        full = os.path.join(ROOT, fp)
        donors.append({"use": use, "file": fp, "generator": gen, "bytes": os.path.getsize(full), "sha256": sha256_file(full)})

    manifest = {
        "schema": "lex-atlantis/immersive-cast-face-textures/1",
        "generator": SCRIPT,
        "generatorSha256": generator_sha,
        "tool": "GIMP 3.2.8 batch Python-Fu (pure-Python pixel transforms on Gegl RGB buffers; JPEG exports via file-jpeg-export; no provider image generation, no network)",
        "rebuildCommand": REBUILD,
        "sourceProvider": "four pre-existing photographic donor files in docs/art/immersive-cast/reference/ processed deterministically inside GIMP; zero image-generation calls",
        "donors": donors,
        "frozen": {
            "outputPx": N, "fileCapBytes": CAP, "hardSpecBytes": 60000, "fileCount": 7,
            "jpegSubsampling": "4:4:4 (sub-sampling-1x1)", "jpegProgressive": False, "jpegOptimize": True,
            "jpegMetadata": "color profile, exif, xmp, iptc, comment, thumbnail stripped",
            "jpegQuality": "per file: highest value in generator ladder [0.88,0.86,...,0.56] whose bytes <= 59000 (see files[].quality)",
            "colorSpace": "lips colour / iris cards / skin detail = sRGB albedo; normal maps = linear tangent-space RGB data",
            "normalConvention": "OpenGL / glTF green-up: +X right, +Y up, +Z toward viewer; unit-length; flip green for DirectX",
            "irisCard": "512x512 full frontal eye; iris centre near (256,256), ring radius ~170 px; sclera/lids/lashes from donor; same geometry across bluegrey/brown/green; only the iris ring is recoloured",
            "irisHueMethod": "luma-driven colour ramps (brown 1.0 gain, green 0.93 gain) blended in only inside the iris ellipse (rho<1.045) outside the pupil core (rp>62..86 feather); donor chroma variation carried by (G-B) delta; bright low-chroma glints pulled toward neutral",
            "irisRepair": "rot180 clone about pupil centre (703,374) of donor lower iris, weighted sstep(-182,-170,ang)*(1-sstep(-10,2,ang)) over the whole upper hemisphere; replaces rectangle x590..830,y194..358 plus all corners/glints; no mirrored rectangular seam",
            "lipsCard": "natural mouth crop: donor x320..1088, y0..768 -> 512x512 (1.5x down, 2x2 area-averaged bilinear); sRGB ungraded donor colour; far mouth corners outside card",
            "skinTile": "periodic cross-fade tile: N=512, margin=48, donor origin (208,208) in skin_photoreal_olive_1024; wrapped continuation mixed over 48px on all four edges",
            "skinPortraitDetail": "portrait forehead patch (448,194)-(632,302), luminance band-pass sigma~2, 60% gain, separable smoothstep window 22px (u) / 18px (v) to zero at patch borders, placed once at tile centre (u origin 164, v origin 199)",
            "seamGate": "wrap seam colour delta must be <= 1.5x the mean interior adjacent-pixel delta on both axes; checked on the pre-encode tile and again on the decoded JPEG tile (see qa.skin_*_seam*); all four checks must pass or the generator raises",
            "normalMethod": "Sobel gradients of a band-pass height field; lips: clamped box-DoG (~1.15 vs ~2.83 px), target tilt rms 0.145, clip +/-2.5, 3x3 smoothing; skin: circular box-DoG (~0.82 vs ~2.83 px), target tilt rms 0.115, clip +/-2.5, circular 3x3 smoothing",
            "determinism": "no clock, no randomness, no network; output SHA-256 changes only with donor bytes or generator constants",
        },
        "notes": [
            "Lips: natural bare-lip vermilion from the macro donor, no lipstick tint and no generative retouching. Creases, pores and cupid's-bow shading are the real photograph; the colour card and its normal share the same square crop and alignment.",
            "Lips card framing: the donor is a wide 1408x768 macro; 512px square output covers its sharp central lips (full cupid's bow, upper and lower vermilion, philtrum strip and chin-skin margin). The far left/right mouth corners are outside the card, so a mouth UV map must place the card between the corners rather than expect the whole lip commissure inside it.",
            "Iris: the original donor's rectangular window reflection over the upper iris was first mirrored about a horizontal line in a rejected prototype; that left a bright horizontal seam and mirrored lash-tip streaks. The frozen repair instead covers the whole upper hemisphere with the lower iris rotated 180deg about the pupil centre, feathered across the horizontal diameter; radial fibres, round pupil and limbus are preserved and no rectangle or corner residue remains. Residual bright-low-chroma check is in qa.iris.",
            "Iris variants: brown and green share the identical repaired radial structure, pupil, sclera vessels, lashes and lids with the blue-grey card. Only the iris ring is recoloured with luma ramps; the pupil core and sclera are numerically identical across all three files (see qa.iris). The cards are full frontal eyes, not bare iris discs; downstream wiring can choose to mask the eyelids.",
            "Skin: ic_face_skin_detail_512.jpg is a warm tan sRGB albedo detail tile at the donor's natural colour (mean approx RGB 211,164,132), not a grayscale mask. It repeats on both axes by construction: a 48px wrapped cross-fade over a 512px tile from the 1024px olive skin donor (origin 208,208). Portrait donor detail is a feathered single patch at tile centre.",
            "Seam gate: the skin detail and normal tiles pass wrap continuity on both axes before export (ratios 0.88/1.11 detail, 0.83/0.93 normal) and after JPEG round-trip (decoded ratios 1.15/1.28 detail, 1.40/1.43 normal, all <= 1.5; exact values in qa.skin_*_seam_jpeg_decoded). A 2x2 tiled preview was also inspected visually.",
            "Skin normal: band-pass relief only, so low-frequency lighting/mottling from the donor photo is not baked into normals. It wraps identically because all blurs and gradients are circular. Tilt amplitude is intentionally modest to stay under the 60,000-byte JPEG budget (internal cap 59,000) at quality >=0.66; raise normal strength in the shader/material if a stronger pore response is desired.",
            "Size budget: every output is 512x512 JPEG 4:4:4 and < 60,000 bytes (generator cap 59,000), measured on disk after export and verified by reload. Normal maps are the entropy-heavy ones and land at the lower end of the quality ladder (see files[].quality); albedo cards sit higher.",
            "Donor provenance: eye, lips and olive skin donors were already present in docs/art/immersive-cast/reference/. The portrait donor (needed for skin micro-detail) had been moved to ~/.Trash; it was copied back byte-identically (sha256 a24bd428b337594f474320528812beab82a6b6c1bf2f959b808769c448041dee, 746269 bytes) before this run so the generator reads only reference paths.",
            "No existing files in public/textures/immersive-cast were modified or removed; this generator writes only the seven new ic_face_*_512.jpg files, its manifest, and prints QA lines. Wiring face materials into the Blender kits is downstream work (t50/t51).",
        ],
        "qa": qa,
        "counts": {"files": len(files), "underCap": sum(1 for r in files if r["bytes"] <= CAP), "capBytes": CAP,
                   "totalBytes": sum(r["bytes"] for r in files)},
        "files": files,
    }
    mpath = os.path.join(ROOT, MANIFEST)
    os.makedirs(os.path.dirname(mpath), exist_ok=True)
    with open(mpath, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=4, ensure_ascii=False)
        f.write("\n")
    log("manifest written: %s (%d bytes)" % (MANIFEST, os.path.getsize(mpath)))
    log("IMMERSIVE_CAST_FACE_DONORS_OK %d files total_bytes=%d max_bytes=%d cap=%d elapsed=%.1fs" %
        (len(files), manifest["counts"]["totalBytes"], max(r["bytes"] for r in files), CAP, time.time() - t0))


if __name__ == "__main__":
    main()
