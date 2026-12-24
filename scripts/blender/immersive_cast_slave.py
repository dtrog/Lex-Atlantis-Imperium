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
CAP_ALB, CAP_NRM, CAP_RGH = 205000, 108000, 42000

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
        ia, ma = kit.texture(alb, CAP_ALB, False, 1024)
        ia.name = "atlas_%s_albedo" % tone
        inn, mn = kit.texture(nrm, CAP_NRM, True, 512)
        inn.name = "atlas_%s_normal" % tone
        ir, mr = kit.texture(rgh, CAP_RGH, True, 512)
        ir.name = "atlas_%s_rough" % tone
        print("ATLAS", tone, "albedo mean", np.round(ma, 4), "normal slope", round(mn, 3), "rough mean", round(mr, 3))
        _IMG[tone] = (ia, inn, ir)
    return _IMG[tone]


def pbr_material(d):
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
    nt.links.new(tr.outputs["Color"], b.inputs["Roughness"])
    b.inputs["Roughness"].default_value = float(d.get("rough_gain", 1.0))
    if d.get("alpha", 1.0) < 1.0:
        b.inputs["Alpha"].default_value = float(d["alpha"])
        for attr, val in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
            try: setattr(m, attr, val)
            except Exception: pass
        m.use_backface_culling = False
    else:
        m.use_backface_culling = bool(d.get("backface_cull", True))
    return m


def my_material(d):
    if d.get("pbr") == "skin":
        return pbr_material(d)
    m = kit.material(d)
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
    d = dict(slot=slot, srgb=tone_srgb.get(tone, "#FFFFFF"), metallic=0.0, roughness=0.5, use=tint_note or "skin atlas zone",
             pbr="skin", tone=tone, skin_tint=tint)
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


def areola(c, sd, tone, R=0.024, pf=1.0, pw=0.31):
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
    rr = np.array([.16, .30, .44, .57, .70, .83, .94, 1.05, 1.17, 1.27])
    nseg = 22
    Hn = .0066 * s * pf
    def height(rho, phi):
        h = np.zeros_like(rho)
        ins = rho <= 1.0
        h[ins] += .0008 * s * (1 - rho[ins] ** 2)
        q = np.clip(rho / pw, 0, 1)
        h += Hn * np.sqrt(np.clip(1 - q * q, 0, 1)) * (rho < pw)
        g = np.exp(-((rho - .70) / .075) ** 2) * ins
        h += .00024 * s * pf * g * (.5 + .5 * np.cos(11 * phi))
        h += -0.0026 * s * ss(rho, 1.0, 1.27)
        return h
    V = [Pc - nrm * height(np.array([0.0]), np.array([0.0]))[0]]
    UV = [region_uv("areola_nipple", np.array([.5]), np.array([.5]))[0]]
    for r in rr:
        for j in range(nseg):
            ph = 2 * math.pi * j / nseg
            off = e1 * (Rm * r * math.cos(ph)) + e2 * (Rm * r * math.sin(ph))
            target = Pc + off - nrm * .045 * s
            ps = c.ray("body", target, nrm)
            h = height(np.array([r]), np.array([ph]))[0]
            V.append(ps + nrm * h)
            a = .5 + .46 * min(r, 1.22) * math.cos(ph); b = .5 - .46 * min(r, 1.22) * math.sin(ph)
            UV.append(region_uv("areola_nipple", np.array([a]), np.array([b]))[0])
    V = np.array(V); UV = np.array(UV)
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
    V = [Pc + nrm * height(np.array([0.0]))[0]]; UV = [region_uv("navel", np.array([.5]), np.array([.5]))[0]]
    for r in rr:
        for j in range(nseg):
            ph = 2 * math.pi * j / nseg
            off = e1 * (rx * s * r * math.cos(ph)) + e2 * (rz * s * r * math.sin(ph))
            ps = c.ray("body", Pc + off - nrm * .035 * s, nrm)
            V.append(ps + nrm * height(np.array([r]))[0])
            a = .5 + .455 * min(r, 1.2) * math.cos(ph); b = .5 - .455 * min(r, 1.2) * math.sin(ph)
            UV.append(region_uv("navel", np.array([a]), np.array([b]))[0])
    V = np.array(V); UV = np.array(UV)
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
        A = .0086 * s * pf * np.clip(np.sin(np.pi * tau), 0, 1) ** .42
        h += A * np.exp(-((ax - x0) / sg) ** 2)
        # labia minora: thin inner folds within the cleft, shorter than the majora
        z0m = zb + .012 * s * lf; z1m = zt - .029 * s * lf
        taum = np.clip((z - z0m) / (z1m - z0m), 0, 1)
        g = np.clip(np.sin(np.pi * taum), 0, 1) ** .75
        xmin = .0022 * s * wf + .0011 * s * (1 - g)
        sm = .00205 * s * (0.75 + 0.25 * wf)
        h += .0049 * s * pf * g * np.exp(-((ax - xmin) / sm) ** 2)
        # pudendal cleft valley between the minora, deepest mid-way
        h += -.0022 * s * pf * g * np.exp(-(x / (.0019 * s)) ** 2)
        # glans clitoridis: small rounded tubercle under the hood
        rg = .0035 * s * math.sqrt(pf) * (0.82 + 0.18 * lf)
        q = (x / rg) ** 2 + ((z - zg) / (rg * 1.12)) ** 2
        h += .0031 * s * pf * np.sqrt(np.clip(1 - q, 0, 1))
        # preputium (clitoral hood): inverted-U fold arching over the glans and fading onto the minora
        sh = .0046 * s * math.sqrt(wf)
        env = ss(z, zg - .0042 * s, zg + .0012 * s) * (1 - ss(z, zg + .017 * s, zg + .032 * s))
        h += .0056 * s * pf * np.exp(-(x / sh) ** 2) * env
        # fine groove between the hood rim and the glans (coronal sulcus)
        h += -.0009 * s * np.exp(-((ax - .0049 * s) / (.0013 * s)) ** 2) * env * (1 - ss(z, zg + .004 * s, zg + .014 * s))
        # posterior fourchette tuck
        h += -.0012 * s * np.exp(-((z - zb) / (.006 * s)) ** 2 - (x / (.006 * s)) ** 2)
        # relax the outer rim under the body skin
        rim = ss(X - ax, 0, .0065 * s) * ss(z - zb, 0, .005 * s) * ss(zend - z, 0, .008 * s)
        return h * rim - .0019 * s * (1 - rim)
    def wfn(z):
        return 1 + 3.2 * np.exp(-((z - (zg - .008 * s)) / (.026 * s)) ** 2)
    nx, nz = 37, 45
    tt = np.linspace(-1, 1, nx)
    xs = X * np.sign(tt) * np.abs(tt) ** 1.55
    zs = _quantile_grid(zb, zend, nz, wfn)
    P = np.zeros((nx, nz, 3))
    for i, x in enumerate(xs):
        for k, z in enumerate(zs):
            ys = c.ray("body", vec(x, .02 * s, z), vec(0, -1, 0))
            P[i, k] = (x, ys[1] - hfun(np.array([x]), np.array([z]))[0], z)
    V = P.reshape(-1, 3)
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
    UV = region_uv("vulva_labia", a, b)
    return add_patch(c, "vulva", V, tris, UV[tris], "Vulva", bone="pelvis", outward=(0, -1, 0))


def lips(c):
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
        return (hu + hl) * envx * envz - groove * envx * envz
    def bury(x, dz):
        return .0011 * (1 - (1 - ss(np.abs(x), .019, .027)) * (1 - ss(dz, .009, .0145)) * (1 - ss(-dz, .009, .0145)))
    nx, nz = 21, 13
    xs = .0275 * np.sign(np.linspace(-1, 1, nx)) * np.abs(np.linspace(-1, 1, nx)) ** 1.25
    dzs = .0148 * np.linspace(-1, 1, nz)
    P = np.zeros((nx, nz, 3))
    for i, x in enumerate(xs):
        for k, dz in enumerate(dzs):
            tgt = at(x, -.15, zc + dz) - o
            ps = c.ray(c.f_head, o, tgt, .0003)
            h = hfun(np.array([x]), np.array([dz]))[0] - bury(x, dz) * u
            P[i, k] = (ps[0], ps[1] - h * u, ps[2])
    V = P.reshape(-1, 3); tris = []
    def vid(i, k): return i * nz + k
    for i in range(nx - 1):
        for k in range(nz - 1):
            a, b, c2, d = vid(i, k), vid(i + 1, k), vid(i + 1, k + 1), vid(i, k + 1)
            tris += [(a, b, c2), (a, c2, d)]
    tris = np.array(tris)
    a = np.repeat(((xs + .028) / .056)[:, None], nz, 1).reshape(-1)
    b = np.repeat(((dzs + .015) / .030)[None, :], nx, 0).reshape(-1)
    UV = region_uv("lips", a, b)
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
    # grow the mask to whole triangles so no triangle mixes swatches
    vf = np.zeros(len(V), bool); vf[np.unique(T[face])] = True
    aa = np.zeros(len(T), int)
    for k in range(3):
        w = np.clip(.5 + (V[T[:, k], 0] / u) / .176, 0.0, 1.0)
        zz = (V[T[:, k], 2] - chin) / u
        bb = np.clip((.238 - zz) / (.238 - .036), 0.0, 1.0)
        U[:, k] = region_uv("cheek_nose", w, bb)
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


# ------------------------------------------------------------------ hair masses (SDF, rigid to head)
def hair_mass(c, style, tris=1000, hfactor=.0042):
    u, chin = c.u, c.chin; hn = c.b["hunch"] * -.03
    inv = lambda P: np.stack([P[:, 0] / u, P[:, 1] / u - hn, (P[:, 2] - chin) / u], 1)
    E = lambda cc, rr: ell(cc, rr)
    if style == "updo":
        items = [E((0, .025, .164), (.082, .103, .094)), E((0, .040, .208), (.062, .074, .048)),
                 E((0, .124, .100), (.053, .043, .052)), E((.062, .048, .158), (.032, .070, .050)),
                 E((-.062, .048, .158), (.032, .070, .050))]
        g = blend(items, .014); lo = (-.14, -.13, -.03); hi = (.14, .20, .29)
    elif style == "waves_olive":
        items = [E((0, .030, .162), (.088, .106, .096)), E((0, -.004, .212), (.064, .066, .044)),
                 E((.076, .018, .116), (.032, .054, .070)), E((-.076, .018, .116), (.032, .054, .070)),
                 E((0, .116, .098), (.055, .046, .052)), E((.040, .110, .072), (.040, .038, .044)),
                 E((-.040, .110, .072), (.040, .038, .044))]
        g = blend(items, .020); lo = (-.15, -.14, -.03); hi = (.15, .20, .29)
    elif style == "coils_umbra":
        C = np.array([0, .030, .171]); R = np.array([.0795, .099, .085])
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
        items = [E((0, .030, .166), (.086, .106, .094)), E((0, .000, .214), (.060, .066, .046)),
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
            SK("MAT-ALB-Areola", T, "#FFEDE6", "Areolae and nipples: areola_nipple swatch, same atlas maps"),
            SK("MAT-ALB-Vulva", T, "#FFE9E2", "Vulva relief: vulva_labia swatch, same atlas maps"),
            SK("MAT-ALB-Lips", T, "#FFF0EC", "Lips: lips swatch, same atlas maps"),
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
            SK("MAT-OLV-Areola", T, "#FFEBE0", "Areolae and nipples: areola_nipple swatch, same atlas maps"),
            SK("MAT-OLV-Vulva", T, "#FFE6DA", "Vulva relief: vulva_labia swatch, same atlas maps"),
            SK("MAT-OLV-Lips", T, "#FFEDE4", "Lips: lips swatch, same atlas maps"),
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
            SK("MAT-UMB-Areola", T, "#FFE4D6", "Areolae and nipples: areola_nipple swatch, same atlas maps"),
            SK("MAT-UMB-Vulva", T, "#FFE2D4", "Vulva relief: vulva_labia swatch, same atlas maps"),
            SK("MAT-UMB-Lips", T, "#FFE8DA", "Lips: lips swatch, same atlas maps"),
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
            SK("MAT-BRZ-Areola", T, "#FFE6DA", "Areolae and nipples: areola_nipple swatch, same atlas maps"),
            SK("MAT-BRZ-Vulva", T, "#FFE4D8", "Vulva relief: vulva_labia swatch, same atlas maps"),
            SK("MAT-BRZ-Lips", T, "#FFEADF", "Lips: lips swatch, same atlas maps"),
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


CFG = {
    "ancilla_alba": dict(
        label="Ancilla Alba · Alabaster Handmaid", name="Ancilla Alba", age=27, tone="alabaster", H=1.60, hu=7.55, sh=.345, hip=.330, leg=.51, bbox=1.616,
        arms=dict(L=(6, 17, 20, -12), R=(5, 18, 24, 10)),
        body=dict(muscle=.82, belly=.10, bust=.98, limb=.92, depth=.94, neck=1.02, stance=.088),
        face=dict(w=.94, jaw=.92, chin=.92, brow=.95, nose=.94, nose_w=.90, bend=0., cheek=.96, hollow=.10, lips=1.02, eye=1.02, ears=.96, crease=.15),
        hair="updo", hair_tris=1050, vulva=dict(wf=.92, pf=.92, lf=.96), areola=(.0235, 1.0), mats=mats_alba,
        tris=dict(body=3800, head=2200, hand=430, foot=380), reach=.070, hand_r=.012,
        silhouette="Slender alabaster handmaid: cool ivory skin, honey-ash blonde braided low updo, fine gold neck-collar with teal cabochon and pearl drops, gold wrist cuffs, a single thin undyed linen string loincloth.",
        parts=["gold neck-collar with filigree rims", "teal cabochon pendant and pearl drops", "pair of gold wrist cuffs", "thin linen string loincloth with pearl weights"]),
    "ancilla_oliva": dict(
        label="Ancilla Oliva · Olive Courtesan", name="Ancilla Oliva", age=25, tone="olive", H=1.66, hu=7.40, sh=.365, hip=.380, leg=.495, bbox=1.671,
        arms=dict(L=(8, 20, 30, -16), R=(7, 21, 34, 12)),
        body=dict(muscle=.80, belly=.55, bust=1.22, limb=1.12, depth=1.08, neck=1.02, stance=.098),
        face=dict(w=1.03, jaw=1.04, chin=1.0, brow=1.0, nose=1.02, nose_w=1.08, bend=.001, cheek=1.08, hollow=0., lips=1.12, eye=1.03, ears=1., crease=0.),
        hair="waves_olive", hair_tris=1150, vulva=dict(wf=1.08, pf=1.06, lf=1.04), areola=(.0255, 1.05), mats=mats_oliva,
        tris=dict(body=3700, head=2150, hand=420, foot=370), reach=.070, hand_r=.012,
        silhouette="Soft fuller Mediterranean olive beauty: warm olive skin with a gentle belly, dark espresso waves gathered in a low curl cluster, a harness of interlocking cast-bronze chains joining neck ring, shoulder straps and under-bust band, and an amber, turquoise and garnet bead loincloth on waxed cord.",
        parts=["bronze chain neck ring", "bronze shoulder chain straps", "bronze under-bust chain band with clasp", "bead loincloth: amber, turquoise, garnet and blackened bronze beads on cord", "amber pendant drop"]),
    "ancilla_umbra": dict(
        label="Ancilla Umbra · Umber Runner", name="Ancilla Umbra", age=24, tone="umber", H=1.70, hu=7.55, sh=.405, hip=.345, leg=.515, bbox=1.720,
        arms=dict(L=(5, 18, 16, -10), R=(4, 19, 20, 8)),
        body=dict(muscle=1.10, belly=.10, bust=.94, limb=1.04, depth=.97, neck=1.08, stance=.112),
        face=dict(w=.99, jaw=1.02, chin=1.02, brow=1.06, nose=1.04, nose_w=.98, bend=.001, cheek=1.02, hollow=.18, lips=1.06, eye=1.03, ears=1., crease=.25),
        hair="coils_umbra", hair_tris=1050, vulva=dict(wf=.96, pf=.98, lf=1.02), areola=(.024, .98), mats=mats_umbra,
        tris=dict(body=3850, head=2200, hand=430, foot=380), reach=.071, hand_r=.012,
        silhouette="Athletic deep-umber runner: long-limbed and firm, close-cropped natural coils, a studded dark leather under-bust strap with brass buckle and rivets, brass armlet, and a hand-woven ochre wool wrap tied short over the hips with ivory toggles and red beads.",
        parts=["studded leather under-bust strap", "brass buckle, rivets and armlet", "short ochre wool hip wrap with high-low hem", "ivory toggles and red beads on wrap ties"]),
    "ancilla_bronze": dict(
        label="Ancilla Bronze · Bronze Venus", name="Ancilla Bronze", age=29, tone="bronze", H=1.73, hu=7.50, sh=.385, hip=.390, leg=.505, bbox=1.754,
        arms=dict(L=(8, 19, 26, -15), R=(6, 20, 30, 12)),
        body=dict(muscle=.92, belly=.28, bust=1.30, limb=1.12, depth=1.08, neck=1.03, stance=.100),
        face=dict(w=1.04, jaw=1.02, chin=1.02, brow=1.0, nose=1.04, nose_w=1.06, bend=.0005, cheek=1.10, hollow=.02, lips=1.18, eye=1.05, ears=1., crease=.05),
        hair="chignon_long", hair_tris=1350, vulva=dict(wf=1.10, pf=1.08, lf=1.06), areola=(.027, 1.08), mats=mats_bronze,
        tris=dict(body=3600, head=2100, hand=410, foot=360), reach=.071, hand_r=.012,
        silhouette="Tall sun-warmed bronze voluptuary: full bust and curving hips, dark auburn-black hair in a high chignon with a long wavy tail, a red-coral necklace with pale branch pendant, gilded embossed waist belt with medallion and pearl drops, and a sheer teal silk gauze hip cloth with gold-woven hem.",
        parts=["red coral necklace with pale coral pendant", "gilded waist belt with embossed rim", "round belt medallion with teal cabochon and pearl drops", "gold hoop earrings", "sheer teal silk gauze hip cloth with gold-woven hem"]),
}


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
    c.tiles[ATLAS_KEY % cfg["tone"]] = 1.0
    bpar = c.parts
    c.body(tris=cfg["tris"]["body"], mat="Skin")
    paint_body(c)
    for sd in ("L", "R"):
        c.foot(sd, tris=cfg["tris"]["foot"], bare=True)
    paint_box(c, ["footL", "footR"])
    for sd in ("L", "R"):
        axis = unit(c.S["ht" + sd] - c.S["wr" + sd])
        c.hand(sd, axis, r=cfg["hand_r"], tris=cfg["tris"]["hand"], mat="Skin", reach=cfg["reach"])
    paint_box(c, ["handL", "handR"])
    c.head(tris=cfg["tris"]["head"], hair="Hair", white="EyeWhite", p=cfg["face"])
    paint_head(c)
    lips(c)
    navel(c)
    areola(c, "L", cfg["tone"], R=cfg["areola"][0], pf=cfg["areola"][1])
    areola(c, "R", cfg["tone"], R=cfg["areola"][0], pf=cfg["areola"][1])
    vulva(c, cfg["vulva"])
    hair_mass(c, cfg["hair"], tris=cfg["hair_tris"])
    return c


BUILDERS = {}


# ------------------------------------------------------------------ main (temporary core-test harness; full builder registry below)
def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ids = [a for a in argv if not a.startswith("--")]
    if not ids or ids == ["all"]: ids = list(CFG)
    core_only = "--core" in argv
    kit.BRIEF = BRIEF_OUT
    build_brief(core_only=core_only)
    kit.material = my_material
    for cid in ids:
        t0 = time.time()
        bpy.ops.wm.read_homefile(use_empty=True)
        kit._TEX.clear(); _IMG.clear()
        ctx = build_core(cid, core_only=core_only)
        r = ctx.finish()
        r["deformation"] = {}
        ap = os.path.join(TMPT, cid + "_audit.json")
        with open(ap, "w") as fh: json.dump(r, fh, indent=1)
        print("BUILT", cid, "tris", r["rigged"]["triangles"], "bytes", r["rigged"]["bytes"], "tex", r["texture_bytes"], "prims", r["rigged"]["primitives"], "FAIL", r["failures"], "t=%.1fs" % (time.time() - t0))
        print("BBOX", r["rigged"]["bbox_min"], r["rigged"]["bbox_max"], "bbox_h", r.get("bbox_height_m"))
        print("WEIGHTS", r["weights"])
        print("IMAGES", [(i["name"], i["bytes"]) for i in r["rigged"]["images"]])
        print("PARTS", json.dumps(sorted(r["parts"].items(), key=lambda kv: -kv[1])))
    print("SLAVE DONE")


if __name__ == "__main__":
    main()



