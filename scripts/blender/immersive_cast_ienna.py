"""Immersive cast · Jovia (Latin: dies Iovis, Thursday) — wave-2 adult slave, clothed + nude states (task t42).

Jovia is the team's SECOND gothic slave, deliberately distinct from mercuria (gimp-artist-ds, t37):
  * jovia       — clothed: deep PLUM (aubergine) gothic dress with an OXBLOOD satin waist sash, cuff bands and plait ribbon,
                  dusky antique-ROSE rounded collar and wrist cuffs, long sleeves, full gathered A-line skirt,
                  plum-black stockings, smoked-plum eyes, rose-berry lips, plum-black hair with a blunt fringe and
                  ONE thick plait falling over the left shoulder across the chest to the waist, loose wavy locks on the right,
                  thin plum-black slave collar with an aged bronze O-ring.
  * jovia_bare  — nude: the same adult woman without the dress; full classical anatomical sculpt, same hair and collar.
Adult (26). No props, no acts. Built strictly on the shared t25/t29 slave anatomy path (immersive_cast_slave.py, imported
read-only) plus this file's own materials, single-braid hair, dress and manifest. Run headless:
  blender -b -P scripts/blender/immersive_cast_ienna.py -- --ids jovia,jovia_bare
"""
import os, sys, json, math, time, hashlib, argparse, struct
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import numpy as np
import bpy
import immersive_cast_kit as kit
from immersive_cast_kit import *
import immersive_cast_slave as S

TMPT = "/tmp/immersive-cast"
BRIEF_OUT = os.path.join(TMPT, "ienna_brief.json")
os.makedirs(TMPT, exist_ok=True)
GEN_REL = "scripts/blender/immersive_cast_ienna.py"
TON = "alabaster"

# ------------------------------------------------------------------ materials
def mats_ienna(outfit):
    """PBR slot table. Skin and Lid use the shared t49 donor skin detail/normal cards on the painted face UVs
    (t90 FACE-02); lips use the donor lip cards, iris the donor iris card; garments use the shared procedural
    plain-weave cloth maps dyed black / ivory; hair, brows, lashes are flat PBR."""
    cloth = outfit == "dress"
    zs = dict(rough_gain=.96, normal_strength=1.22, subsurface=.085, specular=.50)

    def _donor_skin(d, srgb, normal_strength=1.30):
        # t90 FACE-02: t49 donor skin detail + normal cards on the painted face UVs (same path as the ancillas)
        d.update(pbr="face_skin", base_color_texture="__face_skin_donor__", srgb=srgb, roughness=.48,
                 normal_strength=normal_strength, specular=.50, subsurface=.085, color_cap=22000, normal_cap=22000)
        return d

    # srgb = donor-card mean colour, equal (linear) to the old alabaster atlas x tint product so the tone is unchanged
    M = [_donor_skin(S.SK("MAT-JOV-Skin", TON, "#F1DDD1", "Pale warm porcelain skin: t49 donor skin detail + normal cards, soft warm rose tint, soft subsurface", **zs), "#D5B6A3")]
    if not cloth:
        M += [S.SK("MAT-JOV-Areola", TON, "#D9A295", "Rose-brown areola pigment zones on the shared atlas (mound, papillae, Montgomery glands)", **zs),
              S.SK("MAT-JOV-Vulva", TON, "#DDA59E", "Soft plum-rose labia / hood pigment zones of the shared atlas", **zs)]
    M += [S.SK("MAT-JOV-Lips", TON, "#D08E97", "Rose-berry lip tint over the atlas lips swatch with modelled vermilion relief", **zs),
          S.SK("MAT-JOV-Lid", TON, ("#C4A0A0" if cloth else "#E6C3B7"), ("Smoked plum tinted eyelid skin and margin with t49 donor skin cards (evening make-up, clothed state only)" if cloth else "Eyelid skin and margin with t49 donor skin cards"), **zs),
          S.PM("MAT-JOV-EyeWhite", "#EDE6DF", 0.0, .22, "Sclerae: warm off-white with soft specular"),
          dict(slot="MAT-JOV-Iris", srgb="#7B8897", metallic=0.0, roughness=.20, use="Green-hazel t49 photo-donor iris card with limbus and pupil on modelled corneal disc", pbr="face_iris", iris_color="green", base_color_texture="__face_iris_donor__"),
          S.PM("MAT-JOV-Cornea", "#FFFFFF", 0.0, .035, "Clear corneal dome with sharp studio catchlight", alpha=.085),
          S.PM("MAT-JOV-Crease", ("#3A2230" if cloth else "#6E4640"), 0.0, .58, ("Smoked plum upper-lid crease (gothic eye make-up, clothed state only)" if cloth else "Warm umber upper-lid crease")),
          S.PM("MAT-JOV-Eyelash", "#141014", 0.0, .46, "Dense black upper lash line, lower lash roots and tapered lashes"),
          S.PM("MAT-JOV-Brow", ("#241A1C" if cloth else "#33241F"), 0.0, .55, "Full dark brown feathered brows, softly arched and tapered"),
          S.PM("MAT-JOV-HairLow", "#120A10", 0.0, .42, "Plum-black hair under-layer and roots"),
          S.PM("MAT-JOV-Hair", "#241322", 0.0, .36, "Glossy plum-black hair: straight blunt fringe, face strands, loose locks and plait lobes"),
          S.PM("MAT-JOV-HairLight", "#4A2A3E", 0.0, .33, "Cool mulberry specular highlight strands in the fringe and braid"),
          S.PM("MAT-JOV-Collar", "#1A1018", 0.0, .40, "Thin plum-black leather slave collar band with soft sheen"),
              S.PM("MAT-JOV-Iron", "#A9865A", 0.90, .34, "Aged bronze O-ring and clasp stud of the slave collar")]
    if cloth:
        M += [S.PM("MAT-JOV-Dress", "#3C1B36", 0.0, .88, "Deep plum (aubergine) gothic dress cloth: bodice, sleeves and full skirt; plain-weave yarn albedo + relief normal", pbr="cloth", cloth_normal=1.22, specular=.28),
              S.PM("MAT-JOV-CollarRose", "#D9B8B2", 0.0, .84, "Dusky antique-rose collar and wrist cuffs: soft cotton weave with relief normal", pbr="cloth", cloth_normal=1.05, specular=.30),
              S.PM("MAT-JOV-Stocking", "#1F1222", 0.0, .78, "Dark plum-black opaque stockings: fine knit with subtle woven relief", pbr="cloth", cloth_normal=.72, specular=.36),
              S.PM("MAT-JOV-DressTrim", "#70182A", 0.0, .62, "Oxblood wine satin waist sash, cuff bands and plait ribbon")]
    for d in M:   # t90 FACE-02: the eyelid shelves/margins take the same donor skin detail + normal cards
        if d["slot"] == "MAT-JOV-Lid":
            _donor_skin(d, ("#AD837C" if cloth else "#CBA08E"), 1.10)
    return M


def base_cfg(outfit):
    cloth = outfit == "dress"
    return dict(outfit=outfit, tone=TON, age=26, H=1.63, hu=7.42, sh=.346, hip=.364, leg=.505, bbox=1.654,
                arms=dict(L=(8, 19, 24, 3), R=(8, 20, 26, -3)),
                body=dict(muscle=.89, belly=.08, bust=1.07, limb=.95, depth=.99, neck=1.02, stance=.100),
                tear=(.008, .010, 1.05),
                face=dict(w=1.00, jaw=.95, chin=.98, brow=1.0, nose=.95, nose_w=.90, bend=.02, cheek=1.06, hollow=.028, lips=1.08, eye=1.035, ears=.94, crease=.07),
                hair_tris=400, vulva=dict(wf=.96, pf=.97, lf=.98), areola=(.0255, 1.0), lips_full=1.08, lips_w=.97,

                tris=dict(body=2600, head=2400, hand=0, foot=250), reach=.071, hand_r=.012,
                mats=lambda: mats_ienna(outfit))


CFG = {
    "jovia": dict(base_cfg("dress"),
        label="Jovia · Gothic Ward", name="Jovia", dress=True,
        silhouette="Adult woman (26, 1.63 m), Jovia: pale porcelain skin, plum-black hair with a straight blunt fringe and ONE thick plait falling over her left shoulder diagonally across the chest to the waist, loose wavy locks on the right, smoked-plum eyes and rose-berry lips, wearing a deep plum gothic dress with an oxblood satin waist sash, dusky antique-rose rounded collar and wrist cuffs, long sleeves, full gathered A-line skirt, plum-black stockings and a thin plum-black slave collar with an aged bronze O-ring.",
        parts=["deep plum gothic dress: fitted bodice, long sleeves, oxblood satin sash, full gathered A-line skirt", "dusky antique-rose rounded collar", "pair of antique-rose wrist cuffs with oxblood bands", "plum-black stockings", "plum-black blunt fringe, face-framing strands, one thick plait over the left shoulder, loose wavy locks on the right", "thin plum-black slave collar with bronze O-ring"]),
    "jovia_bare": dict(base_cfg("bare"),
        label="Jovia · Unclothed State", name="Jovia", dress=False,
        silhouette="Jovia (26, 1.63 m) without garments: pale porcelain skin from the alabaster PBR atlas, natural medium teardrop bust with pigmented rose-brown areolae and papillae, sculpted navel, explicit vulva relief (labia majora, labia minora, clitoral hood), relaxed open hands, plum-black hair with straight blunt fringe, one thick plait over the left shoulder across the chest and loose wavy locks on the right, thin plum-black slave collar with bronze O-ring. Classical nude figure study, no props.",
        parts=["full anatomical skin sculpt with modelled areolae/papillae, navel and vulva relief", "relaxed open hands with fingers", "plum-black straight fringe, face strands, one thick plait over the left shoulder, loose wavy locks on the right", "thin plum-black slave collar with bronze O-ring"]),
}


# t83 single-model: one GLB (BODY_jovia + RAG_jovia). The retired _bare twin is no longer built.
CFG = {"jovia": CFG["jovia"]}


def write_brief():
    chars = []
    for cid, cfg in CFG.items():
        chars.append(dict(id=cid, label=cfg["label"], gender="female", age="adult (%d)" % cfg["age"],
                          builder=GEN_REL + "::" + cid, figure_height_m=cfg["H"], bbox_height_m=cfg["bbox"],
                          proportions=dict(head_units=cfg["hu"], shoulder_width_m=cfg["sh"], hip_width_m=cfg["hip"], leg_length_ratio=cfg["leg"]),
                          silhouette=cfg["silhouette"], costume_parts=cfg["parts"], materials=cfg["mats"](),
                          outputs=dict(unrigged="public/models/%s.glb" % cid, rigged="public/models/rigged/%s_rigged.glb" % cid,
                                       preview="docs/visuals/character_%s_preview.png" % cid)))
    out = dict(schema="lex-atlantis.immersive-cast.slave-brief/1", status="jovia / jovia_bare states (derived from the t25 slave anatomy standard)",
               owner="team immersive-cast", texture_library=[], characters=chars)
    with open(BRIEF_OUT, "w") as fh:
        json.dump(out, fh, indent=1)
    return out


# ------------------------------------------------------------------ geometry helpers
def _lobe(c, name, center, e_t, e_s, e_n, rt, rs, rn, mat, bone="auto", seg=8, rings=4):
    """Rotated ellipsoid lobe: unit sphere mapped on the (tangent, side, front) frame."""
    center = np.asarray(center, float); e_t = np.asarray(e_t, float); e_s = np.asarray(e_s, float); e_n = np.asarray(e_n, float)
    V = [center + e_t * rt]
    for i in range(1, rings):
        a = math.pi * i / rings
        ca, sa = math.cos(a), math.sin(a)
        for j in range(seg):
            b = 2 * math.pi * j / seg
            V.append(center + e_t * (rt * ca) + e_s * (rs * sa * math.cos(b)) + e_n * (rn * sa * math.sin(b)))
    V.append(center - e_t * rt)
    F = [(0, 1 + j, 1 + (j + 1) % seg) for j in range(seg)]
    for i in range(rings - 2):
        F += [(1 + i * seg + j, 1 + i * seg + (j + 1) % seg, 1 + (i + 1) * seg + (j + 1) % seg, 1 + (i + 1) * seg + j) for j in range(seg)]
    e, k = len(V) - 1, 1 + (rings - 2) * seg
    F += [(e, k + (j + 1) % seg, k + j) for j in range(seg)]
    V = np.array(V)
    # consistent outward winding: signed volume of the fan must be positive
    idx = len(c.parts)
    c.add(name, V, F, mat, bone=bone)
    # verify orientation via signed tetra volume and flip if needed
    p = c.parts[idx]; Vt = np.asarray(p["V"], float); Tt = np.asarray(p["T"], int)
    vol = np.einsum("ij,ij->i", Vt[Tt[:, 0]], np.cross(Vt[Tt[:, 1]], Vt[Tt[:, 2]])).sum() / 6.0
    if vol < 0:
        p["T"] = Tt[:, ::-1].copy()
        if p.get("UV") is not None: p["UV"] = np.asarray(p["UV"])[:, ::-1]
    return idx


def _catmull(pts, n):
    """Centripetal-ish Catmull-Rom through control points, resampled to n nodes by arc length."""
    P = np.asarray(pts, float); m = len(P)
    ext = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    dense = []
    for i in range(m - 1):
        p0, p1, p2, p3 = ext[i], ext[i + 1], ext[i + 2], ext[i + 3]
        for t in np.linspace(0, 1, 14, endpoint=False):
            t2, t3 = t * t, t * t * t
            dense.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    dense.append(P[-1]); dense = np.array(dense)
    seg = np.linalg.norm(np.diff(dense, axis=0), axis=1); cl = np.concatenate([[0], np.cumsum(seg)])
    s = np.linspace(0, cl[-1], n)
    return np.stack([np.interp(s, cl, dense[:, k]) for k in range(3)], 1)


class _FrontProbe:
    """First-hit depth of the evaluated body mesh along rays cast from the front (+Y side, direction -Y)."""
    def __init__(self, c):
        from mathutils.bvhtree import BVHTree
        body = next(p for p in c.parts if p["name"] == "body")
        V = np.asarray(body["V"], float); T = np.asarray(body["T"], int)
        cen = V[T].mean(1); armd = np.full(len(T), 1e9); s = c.s
        for sd in ("L", "R"):
            for a, b in ((c.S["sh" + sd], c.S["el" + sd]), (c.S["el" + sd], c.S["wr" + sd])):
                ab = b - a; tpar = np.clip(((cen - a) @ ab) / (ab @ ab), 0, 1)
                armd = np.minimum(armd, np.linalg.norm(cen - (a + tpar[:, None] * ab), axis=1))
        self.bvh = BVHTree.FromPolygons(V.tolist(), T[armd > .070 * s].tolist(), all_triangles=True)
        self.bvh_full = BVHTree.FromPolygons(V.tolist(), T.tolist(), all_triangles=True)

    def y(self, x, z):
        from mathutils import Vector
        hit = self.bvh.ray_cast(Vector((float(x), 0.30, float(z))), Vector((0.0, -1.0, 0.0)), 1.0)
        if hit[0] is None:
            raise RuntimeError("front probe missed at x=%.3f z=%.3f" % (x, z))
        return float(hit[0].y)

    def yf(self, x, z):
        """First hit seen from the FRONT (-Y side, the side the character faces): the chest/belly surface."""
        from mathutils import Vector
        hit = self.bvh.ray_cast(Vector((float(x), -0.30, float(z))), Vector((0.0, 1.0, 0.0)), 1.0)
        if hit[0] is None:
            hit = self.bvh_full.ray_cast(Vector((float(x), -0.30, float(z))), Vector((0.0, 1.0, 0.0)), 1.0)
        if hit[0] is None:
            for dz in (.012, -.012, .024, -.024, .04, -.04):
                hit = self.bvh_full.ray_cast(Vector((float(x), -0.30, float(z + dz))), Vector((0.0, 1.0, 0.0)), 1.0)
                if hit[0] is not None:
                    break
        if hit[0] is None:
            raise RuntimeError("front probe (chest) missed at x=%.3f z=%.3f" % (x, z))
        return float(hit[0].y)


def _bytes(path):
    b = open(path, "rb").read()
    return dict(bytes=len(b), md5=hashlib.md5(b).hexdigest(), sha256=hashlib.sha256(b).hexdigest())


# ------------------------------------------------------------------ hair: sculpted jet-black cap, blunt fringe, face strands, two twin braids
def _ien_lock(c, name, sg, a_deg, ztip, mat, width, thick, off, wamp, wfreq, phase, npts=7, sides=5, blunt=False):
    """Tapered lock swept down the radial hair guide (head-local units). blunt=True keeps a broad squared-off end."""
    cy, rx, ry, cz, rz = .030, .086, .101, .170, .094
    def rbase(a, z):
        if z >= .074:
            sf = math.sqrt(max(1e-4, 1.0 - ((z - cz) / rz) ** 2))
            return 1.0 / math.sqrt((math.sin(a) / (rx * sf)) ** 2 + (math.cos(a) / (ry * sf)) ** 2)
        ca = abs(((a + math.pi) % (2 * math.pi)) - math.pi)
        r0 = 1.0 / math.sqrt((math.sin(ca) / rx) ** 2 + (math.cos(ca) / (ry * math.sqrt(max(1e-4, 1 - ((.074 - cz) / rz) ** 2)))) ** 2)
        fac = np.interp(z, [-.135, -.10, -.06, -.020, .020, .050, .074], [.955, .930, .962, 1.020, 1.010, .998, 1.0])
        return float(r0 * fac)
    a_t = math.radians(a_deg); ar = math.radians(abs(a_deg))
    yr = cy - .16 * math.cos(ar)
    xr = -.004 + sg * .0015
    zr = cz + .094 * math.sqrt(max(.02, 1 - (xr / rx) ** 2 - ((yr - cy) / ry) ** 2)) + .001
    ph0 = math.atan2(xr, -(yr - cy))
    if sg > 0 and (yr - cy) > 0: ph0 += 2 * math.pi
    ts = np.linspace(0, 1, npts); C = []
    for t in ts:
        az = ph0 + (a_t - ph0) * float(ss(t, 0, .68))
        az += sg * .020 * math.sin(2 * math.pi * (t * 1.1) + phase * .7) * float(ss(t, .18, .55))
        z = zr + (ztip - zr) * (t ** 1.06)
        r = rbase(az, z) + off * (.42 + .58 * float(ss(t, 0, .16)))
        r += wamp * math.sin(2 * math.pi * wfreq * t + phase) * float(ss(t, .10, .34))
        C.append(vec(r * math.sin(az), cy - r * math.cos(az), z))
    C = np.array(C); ycw = c.at(0, cy, 0)[1]; zcw = c.chin + cz * c.u
    R = []
    for i in range(npts):
        t = ts[i]
        T = C[min(i + 1, npts - 1)] - C[max(i - 1, 0)]; T = unit(T)
        az = math.atan2(C[i][0], -(C[i][1] - cy))
        er = vec(math.sin(az), -math.cos(az), 0)
        et = unit(np.cross(er, T)); en = unit(np.cross(T, et))
        if blunt:
            w = width * (.52 + .48 * float(ss(t, 0, .15))) * (1 - .74 * float(ss(t, .88, 1.0)))
            th = thick * (.52 + .48 * float(ss(t, 0, .13))) * (1 - .82 * float(ss(t, .90, 1.0)))
        else:
            w = width * (.50 + .50 * float(ss(t, 0, .15))) * (1 - .88 * float(ss(t, .66, 1.0)))
            th = thick * (.52 + .48 * float(ss(t, 0, .13))) * (1 - .76 * float(ss(t, .60, 1.0)))
        row = []
        for j in range(sides):
            ang = 2 * math.pi * j / sides
            q = C[i] + w * math.cos(ang) * et + th * math.sin(ang) * en
            row.append(c.at(q[0], q[1], q[2]))
        R.append(row)
    idx = len(c.parts)
    c.grid(name, np.array(R, float), mat, closed_u=False, closed_v=True, bone="head")
    S._fix_outward(c, idx, lambda p: np.stack([p[:, 0], p[:, 1] - ycw, .10 * (p[:, 2] - zcw)], 1))


def hair_ienna(c, tris=420, cloth=False, braid_n=18):
    """Jovia hair: dark plum-black under-cap, straight blunt fringe across the brow, long face-framing strands,
    ONE thick plait falling from behind the left ear over the shoulder and diagonally across the chest to the waist,
    and loose wavy locks on the right side. Distinct arrangement from the twin-braided mercuria build."""
    u = c.u; hn = c.b.get("hunch", 0.0) * -.03
    def inv(P):
        return np.stack([P[:, 0] / u, P[:, 1] / u - hn, (P[:, 2] - c.chin) / u], 1)
    E = kit.ell(vec(0, .033, .172), vec(.085, .099, .092))
    def f(P): return E(inv(P))
    lo = c.at(-.100, -.086, .068); hi = c.at(.100, .151, .276)
    c.sculpt("hair_cap", f, lo, hi, .0058 * u, tris, "HairLow", bone="head")
    # ---- straight blunt fringe, slightly longer on the right brow (parted sweep)
    angs = [-42, -33, -24, -15, -6, 3, 12, 21, 30, 39]
    tips = [.1570, .1556, .1558, .1550, .1562, .1578, .1588, .1596, .1602, .1612]
    for i, (a, zt) in enumerate(zip(angs, tips)):
        mt = "HairLight" if i in (3, 8) else "Hair"
        _ien_lock(c, "fringe_%02d" % i, 1 if a >= 0 else -1, a, zt, mt, .0080, .0049, .0062, .0018, .8, i * 1.31 + .4, npts=8, sides=5, blunt=True)
    # ---- face-framing tendrils in front of the ears down to the jaw
    for sg in (1, -1):
        _ien_lock(c, "facetrend_%d_a" % sg, sg, sg * 51, .020, "Hair", .0066, .0042, .0080, .0028, 1.3, sg * .5 + .2, npts=10, sides=5)
        _ien_lock(c, "facetrend_%d_b" % sg, sg, sg * 62, -.030, "Hair", .0052, .0034, .0086, .0030, 1.5, sg * .9 + .7, npts=10, sides=5)
        _ien_lock(c, "facetrend_%d_c" % sg, sg, sg * 45, .060, "HairLight", .0034, .0026, .0100, .0024, 1.8, sg * .3 + 1.1, npts=9, sides=4)
    # ---- side-back coverage locks tucked behind the ears
    for sg in (1, -1):
        for i, (a, zt) in enumerate(((80, .020), (104, .000), (130, .012))):
            _ien_lock(c, "hair_back%d_%d" % (sg, i), sg, sg * a, zt, "HairLow" if i == 0 else "Hair", .0125, .0050, .0050, .0022, 1.1, i * .9 + sg * .3, npts=8, sides=5)
    # ---- one thick plait: left ear -> shoulder -> diagonally across the chest to the waist
    FP = _FrontProbe(c)
    s = c.s
    zN = c.chin + .045 * u
    extra = (.0105 if cloth else 0.0)
    # ---- loose wavy locks on the right side (no braid there): fall from behind the right ear forward over the shoulder, down the right breast
    for nm, xx, zend, w0, w1, mt, ph, side in (("lockR_a", -.100, 1.085, .0125, .0022, "Hair", .3, .012), ("lockR_b", -.110, 1.205, .0080, .0020, "HairLight", 1.2, .017)):
        zs_ = [zN - .020, 1.330, 1.285, 1.240, 1.195, 1.150, 1.110, zend]
        pts = []
        for i, zz_ in enumerate(zs_):
            tt = i / (len(zs_) - 1.0)
            xo = xx * (1 - .38 * tt) + side * .6 * math.sin(6.5 * tt + ph)
            if i == 0:
                pts.append(vec(xo, .020, zz_))
            else:
                pts.append(vec(xo, FP.yf(xo, zz_) - .0130 - extra - .002 * tt, zz_))
        rr = np.linspace(w0, w1, len(zs_)) * (1.0 - .25 * np.linspace(0, 1, len(zs_)) ** 3)
        c.tube(nm, pts, rr, mt, bone="auto", sides=6)
    tk = 1.30                               # single plait is 30% thicker than the twin plaits of the earlier design
    ctrl = [(.058, .034, zN - .005), (.090, .020, zN - .030), (.104, -.014, zN - .072)]
    chest = [(.100, 1.286, .0135), (.092, 1.228, .0155), (.076, 1.150, .0155), (.054, 1.066, .0145), (.032, .988, .0125)]
    for (xx, zz, off) in chest:
        ctrl.append((xx, FP.yf(xx, zz) - off - extra, zz))
    ctrl.append((.022, FP.yf(.022, .920) - .010 - extra, .920))
    P = _catmull(ctrl, braid_n)
    seg = np.linalg.norm(np.diff(P, axis=0), axis=1); Ltot = float(seg.sum()); sp = Ltot / (braid_n - 1)
    print("  .. braid L length %.3f spacing %.3f" % (Ltot, sp), flush=True)
    core = [P[i] + vec(0, .0022, .0012) for i in range(braid_n)]
    c.tube("braid_core_L", core, .0112 * tk * (1 - .38 * np.linspace(0, 1, braid_n) ** 2.2), "HairLow", bone="auto", sides=6)
    for i in range(1, braid_n - 1):
        t = i / (braid_n - 1.0)
        T = unit(P[i + 1] - P[i - 1])
        Ee = unit(np.cross(T, vec(0, -1, 0)))
        Nn = unit(np.cross(Ee, T))
        if Nn[1] > 0: Nn = -Nn
        wv = .0158 * tk * (.78 + .22 * math.sin(math.pi * min(1.0, t * 1.25)) ** .6) * (1 - .34 * float(ss(t, .86, 1.0)))
        sgn = 1.0 if (i % 2 == 0) else -1.0
        ax_t = unit(T + Ee * (sgn * .34))
        cc = P[i] + Ee * (sgn * .0048 * tk * wv / (.0158 * tk)) + Nn * .0008
        mt = "HairLight" if (i % 5 == 2) else "Hair"
        wc = c.weights(np.array([cc]), None)[0]
        _lobe(c, "braid_L_%02d" % i, cc, ax_t, unit(np.cross(ax_t, Nn)) * (1 if np.cross(ax_t, Nn) @ Ee > 0 else -1), Nn,
              rt=sp * .60, rs=wv * .86, rn=wv * .70, mat=mt, bone=lambda P_, wc=wc: np.tile(wc, (len(P_), 1)), seg=7, rings=3)
    # tied tip tuft
    tip = [P[-1] + (0, .0006, .0), P[-1] + vec(0, -.0010, -.016), P[-1] + vec(-.002, -.0024, -.038), P[-1] + vec(-.004, -.0028, -.056)]
    c.tube("braid_tip_L", tip, np.array([.0118, .0106, .0074, .0026]) * tk, "Hair", bone="auto", sides=6)
    # plait tie: oxblood ribbon wrap wound around the braid above the tuft
    Pt = P[-3]; Tt = unit(P[-2] - P[-4]); E1 = unit(np.cross(Tt, vec(0, -1, 0))); E2 = unit(np.cross(E1, Tt))
    ring = []
    for k in range(10):
        a = 2 * math.pi * k / 10
        ring.append(Pt + (E1 * math.cos(a) + E2 * math.sin(a)) * .0128 * tk)
    c.tube("braid_tie_L", ring, .0026, ("DressTrim" if cloth else "Collar"), bone="auto", sides=5, closed=True)
    print("  .. hair added", flush=True)


def slave_band(c, probe):
    """Thin black slave collar with a small dark-steel O-ring at the throat."""
    s, S_ = c.s, c.S; yc = .012 * s
    zc = S_["neck"] + .034 * s
    c.band("collar_band", "torso", vec(0, yc, zc), vec(0, 0, 1), .0125 * s, .0034 * s, "Collar", off=.0034 * s, count=26, rows=3, ink=0., bulge=.0012 * s, bone="neck")
    yf = probe.yf(0.0, zc) - .0062 * s
    S.torus(c, "collar_ring", vec(0, yf - .0075 * s, zc - .0015 * s), vec(0, -1, 0), .0115 * s, .0028 * s, "Iron", seg=16, sides=5, bone="neck")
    c.ball("collar_stud", vec(0, yf + .0030 * s, zc + .0075 * s), vec(.0042 * s, .0034 * s, .0042 * s), "Iron", bone="neck", seg=7, rings=4)


# ------------------------------------------------------------------ gothic dress (clothed state only)
def _ien_env(c, th, zz, dilate=2, sigma=.72, arm_clear=.058):
    """Outermost radial hit of the evaluated body mesh for every (angle, height) column; arm triangles filtered out."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    s = c.s
    body = next(p for p in c.parts if p["name"] == "body")
    V, T = np.asarray(body["V"], float), np.asarray(body["T"], int)
    cen = V[T].mean(1); armd = np.full(len(T), 1e9)
    for sd in ("L", "R"):
        for a, b in ((c.S["sh" + sd], c.S["el" + sd]), (c.S["el" + sd], c.S["wr" + sd])):
            ab = b - a; tpar = np.clip(((cen - a) @ ab) / (ab @ ab), 0, 1)
            armd = np.minimum(armd, np.linalg.norm(cen - (a + tpar[:, None] * ab), axis=1))
    bvh = BVHTree.FromPolygons(V.tolist(), T[armd > arm_clear * s].tolist(), all_triangles=True)
    th = np.asarray(th, float); zz = np.broadcast_to(np.asarray(zz, float), (len(th), np.shape(zz)[1])).copy()
    nu, nr = zz.shape; yc = .012 * s
    raw = np.full((nu, nr), np.nan)
    for i in range(nu):
        D = Vector((math.sin(float(th[i])), -math.cos(float(th[i])), 0.0))
        for j in range(nr):
            hit = bvh.ray_cast(Vector((0.0, yc, float(zz[i, j]))), D, .8)
            if hit[0] is not None:
                raw[i, j] = math.hypot(hit[0].x, hit[0].y - yc)
    for j in range(nr):
        r = raw[:, j]; good = np.isfinite(r)
        if not good.any():
            raise RuntimeError("dress envelope: no surface at row %d z=%.3f" % (j, zz[0, j]))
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


def _ien_arm_mix(c):
    """Weight fn for the sleeved bodice, mirroring the kit skin rule: arm coverage from the SDF
    field difference (inside the arm sheath vs the torso) with the same elbow/hand falloffs, so
    the sleeve deforms exactly like the skin it wraps instead of tearing at the shoulder."""
    s, S = c.s, c.S
    def w(V):
        V = np.asarray(V, float)
        Wt = c.weights(V, "torso")  # Nx19, torso columns only
        W = np.zeros_like(Wt); cov = np.zeros(len(V))
        for sd in ("L", "R"):
            sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
            ue = unit(el - sh); uf = unit(wr - el)
            dt = c.f_torso(V); da = c.f_arm[sd](V)
            a = ss(dt - da, -.10 * s, .125 * s)
            e = ss((V - el) @ unit(ue + uf), -.092 * s, .092 * s)
            h = ss((V - wr) @ uf, -.032 * s, .024 * s) * e
            W[:, kit.JI["upperArm" + sd]] += a * (1 - e)
            W[:, kit.JI["foreArm" + sd]] += a * (e - h)
            W[:, kit.JI["hand" + sd]] += a * h
            cov += a
        tot = W.sum(1, keepdims=True)
        ok = tot[:, 0] > 1e-9
        W[ok] /= tot[ok]
        cov = np.clip(cov, 0.0, 1.0)[:, None]
        return cov * W + (1 - cov) * Wt
    return w


def _ien_skirt_w(c, ztop):
    """Skirt weights: pelvis/spine base with a thigh-follow fraction growing down the hip, then a
    second ramp below the knee so the swinging hem tracks the legs instead of shearing against them."""
    s, S = c.s, c.S
    dep = .30 * s; kn = S["kneeZ"]
    def w(V):
        V = np.asarray(V, float); x, y, z = V[:, 0], V[:, 1], V[:, 2]
        f = .38 * np.clip((ztop - z) / dep, 0.0, 1.0)
        f = np.clip(f + .50 * np.clip(((kn - .08 * s) - z) / (.14 * s), 0.0, 1.0), 0.0, .90)
        # t47 W2V2-04: in the deep bend the raised knee swings forward past the rest-pose env and
        # spears the front panel (thigh-follow is only ~.38 there). Give the FRONT sector a strong
        # leg-follow over the whole hip-to-hem span so the panel rides with the knee instead of
        # being pressed through, with a sharper L/R split so the lifted side tracks its own thigh.
        th = np.arctan2(x, .012 * s - y)
        front = ss(np.cos(th), np.cos(1.05), np.cos(0.45))
        zb = 1 - ss(z, ztop - .36 * s, ztop - .22 * s)   # boost grows DOWNWARD from the upper hip to the hem
        fb = .92
        f = f + (fb - f) * front * zb
        W = np.zeros((len(V), 19))
        a = ss(z, S["waist"] - .10 * s, S["waist"] + .10 * s)
        base = 1 - f
        W[:, JI["pelvis"]] += base * (1 - a)
        W[:, JI["spine"]] += base * a
        side = ss(x, -.075 * s, .075 * s)
        side = side + (ss(x, -.022 * s, .022 * s) - side) * front * zb
        W[:, JI["thighL"]] += f * side
        W[:, JI["thighR"]] += f * (1 - side)
        return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
    return w


def _dress_top(c, tris=1500):
    """One-piece high-neck bodice with long sleeves: the augmented body SDF inflated by the cloth thickness and cut
    to the garment region (torso between under-bust sash line and the neckline; both arms out to the wrists)."""
    s, S = c.s, c.S
    zw = S["waist"]; zn = S["neck"]
    zbot = zw - .052 * s
    def clip(p):
        x, z = p[:, 0], p[:, 2]
        ax = np.abs(x)
        zline = zn + .004 * s - .050 * s * ss(ax, .020, .090)
        reg_torso = np.maximum(zbot - z, z - zline)
        d_arm = np.full(len(p), 1e9)
        for sd, sg in (("L", 1.0), ("R", -1.0)):
            sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
            for a, b, ra, rb in ((sh, el, .068 * s, .050 * s), (el, wr, .050 * s, .0445 * s)):
                ab = b - a; tt = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
                d = np.linalg.norm(p - (a + tt[:, None] * ab), axis=1) - (ra + (rb - ra) * tt)
                d_arm = np.minimum(d_arm, d)
        return np.minimum(reg_torso, d_arm)
    zlo = min(S["htL"][2], S["htR"][2]) - .16 * s
    lo = (-.40 * s, -.24 * s, zlo); hi = (.40 * s, .22 * s, zn + .06)
    off = .0088 * s
    wr = lambda p: .0011 * s * np.sin(46 * p[:, 0] / s + 17 * p[:, 2] / s) + .0006 * s * np.sin(71 * p[:, 2] / s - 23 * p[:, 0] / s + 1.0)
    if os.environ.get("IEN_DEBUG"):
        lin = [np.linspace(lo[i], hi[i], 21) for i in range(3)]
        bad = []
        for ax in range(3):
            for v in (lo[ax], hi[ax]):
                g0, g1 = [i for i in range(3) if i != ax]
                A, B = np.meshgrid(lin[g0], lin[g1]); P = np.zeros((A.size, 3)); P[:, ax] = v; P[:, g0] = A.ravel(); P[:, g1] = B.ravel()
                f = np.maximum(c.f_body(P) - off - wr(P), clip(P))
                k = np.argmin(f)
                print("  DBBOX ax", ax, "v", round(v, 4), "minf", round(float(f[k]), 5), "at", np.round(P[k], 4), "g", round(float(c.f_body(P[k:k+1])[0] - off), 4), "clip", round(float(clip(P[k:k+1])[0]), 4), "nbad", int((f <= 0).sum()), flush=True)
        raise SystemExit(3)
    c.shell("dress_top", c.f_body, off, clip, lo, hi, tris, "Dress", h=.0082, wrinkle=wr)
    print("  .. dress_top tris", len(next(p for p in c.parts if p["name"] == "dress_top")["T"]), flush=True)
def _dress_skirt(c):
    """Full A-line gothic skirt: fitted waist, flaring to a gathered mid-calf hem. The radial body hull is measured at 25
    rows from hem to waist and smeared by one row; every skirt row is clamped outside hull+clearance and the pleat waves
    only add material where that margin exists, so no skin can poke through."""
    s, S = c.s, c.S; yc = .012 * s
    zw = S["waist"]; ztop = zw + .014 * s
    zhem = .398
    nu = 30
    nv = 8
    th = np.linspace(0.0, 2 * np.pi, nu, endpoint=False)
    thd = np.linspace(0.0, 2 * np.pi, 96, endpoint=False)
    hem = zhem + .010 * np.cos(3 * th + .5) + .006 * np.cos(7 * th + 1.3) + .004 * np.sin(11 * th + .2)
    rr = np.linspace(0.0, 1.0, nv)[None, :]
    zz = ztop + (hem[:, None] - ztop) * rr            # [nu,nv]
    t = rr                                             # 0 waist -> 1 hem (rr=0 at ztop)
    zrows = np.linspace(zhem - .034 * s, ztop + .008 * s, 25)
    rd = _ien_env(c, thd, np.broadcast_to(zrows[None, :], (len(thd), len(zrows))).copy(), dilate=0, sigma=.6)
    hr = rd.max(axis=0)
    hr = np.maximum(hr, np.maximum(np.roll(hr, 1), np.roll(hr, -1)))
    HR = np.stack([np.interp(np.clip(zz[:, j], zrows[0], zrows[-1]), zrows, hr) for j in range(nv)], axis=1)
    waistR = float(np.interp(ztop, zrows, hr)) + s * .010
    hemR = s * .360
    base = waistR + (hemR - waistR) * t ** 1.28 + s * .024 * np.exp(-(((t - .34) / .26) ** 2))  # t47: hip-band A-line ease so pleat troughs clear the hip skin
    need = HR + s * (.0066 + .0024 * t) + s * .006 * np.exp(-(((t - .40) / .25) ** 2))  # t47: hip-band ease, skin pokes at hip height
    rad0 = np.maximum(base, need)
    margin = np.clip((rad0 - need) / (s * .0045), 0.0, 1.0)
    TH = th[:, None]
    w = t ** .80 * s * (.0165 * np.sin(7 * TH + .55 * t + .3) + .0080 * np.sin(11 * TH - .9 * t + 1.1) + .0038 * np.sin(17 * TH + 1.4 * t + .7))
    w = w * (1 - .45 * np.exp(-(((t - .36) / .22) ** 2)))  # t47: calm pleat troughs at hip band
    rad = rad0 + w * margin
    P = np.stack([np.sin(TH) * rad, yc - np.cos(TH) * rad, zz], axis=-1)
    P = np.concatenate([P, P[:1]], axis=0)
    wk = _ien_skirt_w(c, ztop)
    c.plate("dress_skirt", P, .0036 * s, "Dress", bone=wk)
    print("  .. dress_skirt tris", len(next(p for p in c.parts if p["name"] == "dress_skirt")["T"]), flush=True)


def _dress_sash(c):
    s, S = c.s, c.S; yc = .012 * s
    zw = S["waist"]
    nu = 26
    th = np.linspace(0.0, 2 * np.pi, nu, endpoint=False)[:, None]
    z0, z1 = zw - .030 * s + .004 * s * np.cos(2 * th + .3), zw - .004 * s + .004 * s * np.cos(2 * th + .3)
    tt = np.linspace(0.0, 1.0, 3)[None, :]
    zz = z0 + (z1 - z0) * tt
    env = _ien_env(c, th[:, 0], zz, dilate=2, sigma=.80)
    TH = np.broadcast_to(th, zz.shape); T = np.broadcast_to(tt, zz.shape)
    R = env + s * (.0122 + .0007 * np.sin(9 * TH + 6.0 * T) + .0005 * np.sin(15 * TH - 5.0 * T + .8))
    P = np.stack([np.sin(TH) * R, yc - np.cos(TH) * R, zz], axis=-1)
    P = np.concatenate([P, P[:1]], axis=0)
    c.plate("dress_sash", P, .0034 * s, "DressTrim", bone=lambda V: c.weights(V, "torso"))
    print("  .. dress_sash tris", len(next(p for p in c.parts if p["name"] == "dress_sash")["T"]), flush=True)


def _dress_collar(c, tris=360):
    """White Peter Pan collar: a broad rounded yoke lying over the shoulders around the neck, raised above the black bodice."""
    s, S = c.s, c.S; yc = .012 * s; zn = S["neck"]
    def clip(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        th = np.arctan2(x, -(y - yc)); rho = np.hypot(x, y - yc)
        rout = s * (.101 + .0125 * np.cos(2 * th) + .0065 * np.cos(6 * th + .3) - .004 * np.abs(np.sin(3 * th + .2)))
        rin = s * .047
        return np.maximum(np.maximum(np.maximum(rho - rout, rin - rho), (zn - .107 * s) - z), z - (zn - .018 * s))
    lo = (-.135 * s, -.135 * s, zn - .118 * s); hi = (.135 * s, .135 * s, zn + .040 * s)
    c.shell("dress_collar", c.f_body, .0195 * s, clip, lo, hi, tris, "CollarRose", h=.0060, group="torso")
    print("  .. dress_collar tris", len(next(p for p in c.parts if p["name"] == "dress_collar")["T"]), flush=True)


def _dress_cuffs(c):
    s, S = c.s, c.S
    for sd in ("L", "R"):
        el, wr = S["el" + sd], S["wr" + sd]
        ax = unit(wr - el)
        o = wr - ax * .034 * s + vec(0, 0, -.010 * s)
        c.band("dress_cuff" + sd, "arm" + sd, o, ax, .046, .0030, "CollarRose", off=.0142 * s, count=16, rows=2, ink=0., bulge=.0022, group="arm" + sd)
        o2 = wr - ax * .074 * s + vec(0, 0, -.022 * s)
        c.band("dress_cuffband" + sd, "arm" + sd, o2, ax, .010, .0026, "DressTrim", off=.0158 * s, count=16, rows=2, ink=0., group="arm" + sd)
    print("  .. dress_cuffs added", flush=True)


def _stockings(c, tris=240):
    s, S = c.s, c.S
    for sd in ("L", "R"):
        zlo = S["an" + sd][2] + .030 * s; zhi = S["hips"] - .030 * s
        clip = lambda p, zlo=zlo, zhi=zhi: np.maximum(zlo - p[:, 2], p[:, 2] - zhi)
        xc = S["hp" + sd][0]
        lo = (xc - .115 * s, -.125 * s, zlo - .03); hi = (xc + .115 * s, .150 * s, zhi + .03)
        c.shell("stocking" + sd, "leg" + sd, .0042 * s, clip, lo, hi, tris, "Stocking", h=.0078, group="leg" + sd)
        print("  .. stocking%s tris" % sd, len(next(p for p in c.parts if p["name"] == "stocking" + sd)["T"]), flush=True)


def dress_ienna(c):
    _dress_top(c)
    _dress_skirt(c)
    _dress_sash(c)
    _dress_collar(c)
    _dress_cuffs(c)
    _stockings(c)


_THETA = {}
for _moves in kit.POSES.values():
    for _n, _ax, _a in _moves:
        _THETA[_n] = max(_THETA.get(_n, 0.0), abs(_a))

def _lipschitz(c, cap=1.10, rounds=16, lmin=.006):
    """Clamp per-edge weight gradients so no measured edge can stretch past ~cap under POSES."""
    th = np.array([2 * np.sin(_THETA.get(n, 0.0) * .5) for n in kit.JOINTS])
    head = {n: np.asarray(h, float) for n, h, t, p in c.bones}
    H = np.array([head.get(n, np.zeros(3)) for n in kit.JOINTS])
    for part in c.parts:
        V, T, W = part["V"], np.asarray(part["T"]), part["W"]
        if len(W) != len(V) or len(T) == 0:
            continue
        E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1), axis=0)
        L = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1)
        E, L = E[L > lmin], L[L > lmin]
        if len(E) == 0:
            continue
        for _ in range(rounds):
            dW = W[E[:, 0]] - W[E[:, 1]]
            r = np.linalg.norm(V[E].mean(1)[:, None, :] - H[None, :, :], axis=2)   # E x 19
            S = (np.abs(dW) * th * r).sum(1)
            bad = S > cap * L
            if not bad.any():
                break
            f = np.ones(len(E))
            f[bad] = cap * L[bad] / S[bad]
            dW = dW * f[:, None]
            mid = (W[E[:, 0]] + W[E[:, 1]]) * .5
            tgt = np.zeros_like(W); cnt = np.zeros(len(W))
            np.add.at(tgt, E[:, 0], mid + dW * .5); np.add.at(cnt, E[:, 0], 1)
            np.add.at(tgt, E[:, 1], mid - dW * .5); np.add.at(cnt, E[:, 1], 1)
            upd = cnt > 0
            Wn = W.copy()
            Wn[upd] = tgt[upd] / cnt[upd][:, None]
            Wn[Wn < .002] = 0
            W = Wn / np.maximum(Wn.sum(1, keepdims=True), 1e-9)
        part["W"] = W


def _deform_polish(ctx, cid, target=1.85, rounds=14):
    """t47 W2V2-03: measured feedback loop on the live rig. The analytic _lipschitz clamp
    under-estimates the composed bone-chain Jacobian (armpit edges stayed ~2.1x), so after
    finish() builds the armature we pose it with kit.POSES, measure every edge's true stretch,
    pull violating edges' skinning weights toward their mean, rewrite the vertex groups and
    re-export the rigged GLB until every edge stays under target. Returns the final worst ratio."""
    ob = bpy.data.objects["BODY_" + cid]
    arm = bpy.data.objects["RIG_" + cid]
    me = ob.data
    E = np.array([e.vertices[:] for e in me.edges])
    Vr = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", Vr); Vr = Vr.reshape(-1, 3)
    L = np.linalg.norm(Vr[E[:, 0]] - Vr[E[:, 1]], axis=1)
    def _W():
        names = {g.index: g.name for g in ob.vertex_groups}
        W = np.zeros((len(me.vertices), len(kit.JOINTS)))
        for v in me.vertices:
            for g in v.groups:
                W[v.index, kit.JI[names[g.group]]] = g.weight
        return W
    def _posed():
        out = {}
        for pname, moves in kit.POSES.items():
            kit.pose(arm, moves)
            ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = ev.to_mesh()
            P = np.empty(len(m.vertices) * 3); m.vertices.foreach_get("co", P); ev.to_mesh_clear()
            out[pname] = P.reshape(-1, 3).astype(float)
        return out
    worst = 9.9
    big = L > .006   # deform_report only measures edges above 6 mm rest length
    for _ in range(rounds):
        P = _posed()
        R = {k: np.linalg.norm(p[E[:, 0]] - p[E[:, 1]], axis=1) / np.maximum(L, 1e-9) for k, p in P.items()}
        rho = np.maximum.reduce(list(R.values()))
        worst = float(rho[big].max())
        print("T47 polish worst stretch %.3f (%d big edges over %.2f)" % (worst, int((big & (rho > target)).sum()), target), flush=True)
        if worst <= target:
            break
        bad = big & (rho > target)
        W = _W()
        # Gauss-Seidel projection: stretch is linear in the weight difference for fixed posed
        # positions, so scaling one edge's dW by target/rho sets its stretch to target exactly;
        # direct row writes keep row sums at 1 (dW sums to 0), so no renormalisation is needed -
        # the earlier per-vertex averaging + renorm step is what oscillated.
        idx = np.nonzero(bad)[0]
        idx = idx[np.argsort(-rho[idx])]
        w2 = W.copy()
        for ei in idx:
            a, b = E[ei]
            dW = (w2[a] - w2[b]) * (target / rho[ei])
            mid = (w2[a] + w2[b]) * .5
            w2[a] = mid + dW * .5
            w2[b] = mid - dW * .5
        for gp in list(ob.vertex_groups): ob.vertex_groups.remove(gp)
        for j, n in enumerate(kit.JOINTS):
            grp = ob.vertex_groups.new(name=n)
            for i in np.nonzero(w2[:, j])[0]:
                grp.add([int(i)], float(w2[i, j]), "REPLACE")
    out = os.path.join(kit.ROOT, next(ch for ch in json.load(open(BRIEF_OUT))["characters"] if ch["id"] == cid)["outputs"]["rigged"])
    kit.select(arm, ob)
    bpy.ops.export_scene.gltf(filepath=out, export_skins=True, export_def_bones=False, export_rest_position_armature=True,
                              export_influence_nb=4, export_format="GLB", use_selection=True, export_apply=False,
                              export_animations=False, export_cameras=False, export_lights=False,
                              export_image_format="AUTO", export_yup=True)
    print("T47 polish exported %s %d B" % (out, os.path.getsize(out)), flush=True)
    return worst


# ------------------------------------------------------------------ build + delivery
def build_ienna(cid):
    cfg = CFG[cid]; cloth = cfg["dress"]
    c = Cast(cid, arms=cfg["arms"], body=cfg["body"])
    _tf, _td, _tk = cfg["tear"]; _base = c.f_body; _cs, _S = c.s, c.S; _dep = cfg["body"].get("depth", 1.0)
    _zt = _S["hips"] + .68 * (_S["neck"] - _S["hips"]); _bust = cfg["body"].get("bust", 1.0)
    def _aug(p, _base=_base, _tf=_tf, _td=_td, _tk=_tk, _cs=_cs, _dep=_dep, _zt=_zt, _bust=_bust):
        q = _base(p)
        for sg in (-1.0, 1.0):
            C = vec(sg * c.W * .285 * .47, (-.088 * _dep + .012) * _cs - _tf * _cs, _zt - _td * _cs)
            Rr = vec(.060 * _cs, .060 * _cs * _bust * _tk, .064 * _cs)
            q = kit.smin(q, ell(C, Rr)(p), .016 * _cs)
        return q
    c.f_body = _aug
    for _d in cfg["mats"]():
        if _d.get("base_color_texture"):
            c.tiles[_d["base_color_texture"]] = 1.0
    _t = [time.time()]
    def _tick(msg):
        now = time.time(); print("  .. %-9s %.1fs" % (msg, now - _t[0]), flush=True); _t[0] = now
    c.body(tris=cfg["tris"]["body"], mat="Skin"); _tick("body")
    S.paint_body_seamless(c)
    for sd in ("L", "R"):
        c.foot(sd, tris=cfg["tris"]["foot"], bare=True)
    S.paint_box_seamless(c, ["footL", "footR"]); _tick("feet")
    S.open_hands_jennifer(c); _tick("hands")
    c.head(tris=cfg["tris"]["head"], hair=None, white=None, p=cfg["face"], features=False); _tick("head")
    S.paint_head_seamless(c)
    S.eyes_jennifer(c); _tick("eyes")
    S.lips(c, fullness=cfg["lips_full"], width=cfg["lips_w"]); _tick("lips")
    if not cloth:
        S.navel(c); _tick("navel")
        for sd in ("L", "R"):
            S.areola(c, sd, cfg["tone"], R=cfg["areola"][0], pf=cfg["areola"][1])
        _tick("areola")
        S.vulva(c, cfg["vulva"]); _tick("vulva")
    FP = _FrontProbe(c)
    slave_band(c, FP); _tick("collar")
    hair_ienna(c, tris=cfg["hair_tris"], cloth=cloth); _tick("hair")
    if cloth:
        dress_ienna(c); _tick("dress")
    _lipschitz(c)   # t47 W2V2-04: clamp weight gradients so every edge stays under 2x
    for p in c.parts: p["soft"] = True
    return c


# ================================================================== t83 single-model BODY + RAG
# Runtime contract: ONE GLB, TWO skinned meshes - BODY_jovia (everything that is not a garment) and
# RAG_jovia (the plum dress, antique-rose collar/cuffs, plum stockings and oxblood trim/sash). The
# runtime hides meshes whose name starts with 'RAG' on Mob Rip. Both meshes are emitted by kit's
# proven single-mesh pipeline (ctx.finish -> _deform_polish) and then split here at the glTF level:
# primitives move between two mesh entries, both nodes reference skin 0 and are children of the same
# 19-joint armature node RIG_jovia. Accessors, binary buffer, UVs, normals, weights and materials are
# untouched by the split, so geometry and skinning are exactly the audited t50 face-v2 build.
RAG_MATS = ("MAT-JOV-Dress", "MAT-JOV-CollarRose", "MAT-JOV-Stocking", "MAT-JOV-DressTrim")


def _glb_read(path):
    d = open(path, "rb").read()
    n = struct.unpack("<I", d[12:16])[0]
    return json.loads(d[20:20 + n]), d[20 + n:]


def _glb_pack(j, binpart):
    js = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    js += b" " * ((4 - len(js) % 4) % 4)
    return struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + len(binpart)) + struct.pack("<II", len(js), 0x4E4F534A) + js + binpart


def _split_rag_glb(path, rigged, cid="jovia"):
    """Split the single-mesh export at path into BODY_<cid> + RAG_<cid> (idempotent)."""
    j, b = _glb_read(path)
    if len(j["meshes"]) == 2:
        assert [m["name"] for m in j["meshes"]] == ["BODY_" + cid, "RAG_" + cid]
        assert all("skin" in n and n["skin"] == 0 for n in j["nodes"] if "mesh" in n) == rigged
        return j
    assert len(j["meshes"]) == 1, len(j["meshes"])
    m0 = j["meshes"][0]
    def _israg(p): return j["materials"][p["material"]]["name"] in RAG_MATS
    rag = [p for p in m0["primitives"] if _israg(p)]
    body = [p for p in m0["primitives"] if not _israg(p)]
    assert rag and body, (len(rag), len(body))
    assert len({p["material"] for p in rag}) == len(RAG_MATS), "a RAG material has no primitive"
    m0["name"] = "BODY_" + cid; m0["primitives"] = body
    j["meshes"].append({"name": "RAG_" + cid, "primitives": rag})
    if rigged:
        assert len(j["skins"]) == 1 and len(j["skins"][0]["joints"]) == 19
        bn = next(n for n in j["nodes"] if n.get("mesh") == 0)
        assert bn.get("skin") == 0
        bn["name"] = "BODY_" + cid
        i = len(j["nodes"])
        j["nodes"].append({"name": "RAG_" + cid, "mesh": 1, "skin": 0})
        rig = next(n for n in j["nodes"] if n.get("name", "").startswith("RIG_"))
        rig.setdefault("children", []).append(i)
        j["skins"][0]["name"] = "Skin"      # contract: the one shared skin is named Skin
    else:
        bn = next(n for n in j["nodes"] if n.get("mesh") == 0)
        bn["name"] = "BODY_" + cid
        i = len(j["nodes"])
        j["nodes"].append({"name": "RAG_" + cid, "mesh": 1})
        assert not j.get("skins")
    d = _glb_pack(j, b)
    tmp = path + ".t83tmp"
    open(tmp, "wb").write(d); os.replace(tmp, path)
    return j


def _audit_merged(cid):
    """Independent audit of the FINAL two-mesh GLBs (rigged + static): every number read from disk."""
    spec = next(c for c in json.load(open(BRIEF_OUT))["characters"] if c["id"] == cid)
    out = {}
    for kind in ("rigged", "unrigged"):
        path = os.path.join(ROOT, spec["outputs"][kind])
        d, j, blob = kit.read_glb(path)
        pr = [p for m in j["meshes"] for p in m["primitives"]]
        P = [kit.accessor(j, blob, p["attributes"]["POSITION"]) for p in pr]
        N = [kit.accessor(j, blob, p["attributes"]["NORMAL"]) for p in pr]
        I = [kit.accessor(j, blob, p["indices"]).reshape(-1, 3).astype(int) for p in pr]
        allp = np.concatenate(P)
        area = np.concatenate([np.linalg.norm(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), axis=1) / 2 for p, i in zip(P, I)])
        face = np.concatenate([np.einsum("ij,ij->i", np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), n[i].sum(1)) for p, n, i in zip(P, N, I)])
        mesh_stats = {}
        for m in j["meshes"]:
            ps = m["primitives"]
            mesh_stats[m["name"]] = dict(primitives=len(ps), triangles=int(sum(len(kit.accessor(j, blob, p["indices"]).reshape(-1, 3)) for p in ps)),
                                          vertices=int(sum(kit.accessor(j, blob, p["attributes"]["POSITION"]).shape[0] for p in ps)),
                                          materials=[j["materials"][p["material"]]["name"] for p in ps])
        out[kind] = dict(path=spec["outputs"][kind], bytes=len(d), md5=hashlib.md5(d).hexdigest(), sha256=hashlib.sha256(d).hexdigest(),
                         triangles=int(sum(len(i) for i in I)), vertices=int(len(allp)), primitives=len(pr), meshes=len(j["meshes"]),
                         meshNames=[m["name"] for m in j["meshes"]], meshStats=mesh_stats,
                         skins=len(j.get("skins", [])), skinNames=[s.get("name") for s in j.get("skins", [])], animations=len(j.get("animations", [])), cameras=len(j.get("cameras", [])),
                         lights="KHR_lights_punctual" in j.get("extensionsUsed", []),
                         bbox_min=[round(float(x), 4) for x in allp.min(0)], bbox_max=[round(float(x), 4) for x in allp.max(0)],
                         materials=[j["materials"][p["material"]]["name"] for p in pr],
                         images=[dict(name=i.get("name"), mime=i["mimeType"], bytes=j["bufferViews"][i["bufferView"]]["byteLength"]) for i in j.get("images", [])],
                         degenerate_triangles=int((area < 1e-10).sum()), bad_normals=int(sum((np.abs(np.linalg.norm(n, axis=1) - 1) > .01).sum() for n in N)),
                         normals_against_face=int((face < 0).sum()), unreferenced_vertices=int(sum(len(p) - len(np.unique(i)) for p, i in zip(P, I))),
                         uv_primitives=sum("TEXCOORD_0" in p["attributes"] for p in pr))
        if kind == "rigged":
            r = out[kind]
            js = [j["nodes"][n]["name"] for n in j["skins"][0]["joints"]] if j.get("skins") else []
            w = np.concatenate([kit.accessor(j, blob, p["attributes"]["WEIGHTS_0"]) for p in pr]).astype(float)
            if w.max() > 1.5:
                w /= 255 if w.max() <= 255 else 65535
            out["joints"] = js
            out["weights"] = dict(max_influences=int((w > 0).sum(1).max()), unweighted=int((w.sum(1) < .5).sum()),
                                  worst_sum_error=float(np.abs(w.sum(1) - 1).max()), second_set=any("WEIGHTS_1" in p["attributes"] for p in pr))
            for m in j["meshes"]:
                ww = np.concatenate([kit.accessor(j, blob, p["attributes"]["WEIGHTS_0"]) for p in m["primitives"]]).astype(float)
                if ww.max() > 1.5: ww /= 255 if ww.max() <= 255 else 65535
                mesh_stats[m["name"]]["unweighted"] = int((ww.sum(1) < .5).sum())
                mesh_stats[m["name"]]["max_influences"] = int((ww > 0).sum(1).max())
                mesh_stats[m["name"]]["min_weight_sum"] = round(float(ww.sum(1).min()), 6)
                mesh_stats[m["name"]]["max_weight_sum"] = round(float(ww.sum(1).max()), 6)
            meshnodes = [(i, n) for i, n in enumerate(j["nodes"]) if "mesh" in n]
            r["meshNodes"] = [dict(index=i, name=n.get("name"), mesh=n.get("mesh"), skin=n.get("skin")) for i, n in meshnodes]
            r["skinnedPrims"] = int(sum(1 for p in pr if "JOINTS_0" in p["attributes"] and "WEIGHTS_0" in p["attributes"]))
            rigs = [(i, n) for i, n in enumerate(j["nodes"]) if "children" in n and all(mi in n["children"] for mi, _ in meshnodes)]
            r["armatureNode"] = rigs[0][1].get("name") if rigs else None
    r = out["rigged"]; u = out["unrigged"]
    tex = sum(i["bytes"] for i in r["images"])
    out["texture_bytes"] = tex
    checks = {
        "two meshes BODY_jovia + RAG_jovia": r["meshNames"] == ["BODY_jovia", "RAG_jovia"],
        "one shared skin referenced by both meshes": r["skins"] == 1 and len(r["meshNodes"]) == 2 and all(n["skin"] == 0 for n in r["meshNodes"]) and r["skinnedPrims"] == r["primitives"],
        "skin named Skin": r["skinNames"] == ["Skin"],
        "19 joints": sorted(out["joints"]) == sorted(kit.JOINTS),
        "both meshes children of RIG_jovia": r["armatureNode"] == "RIG_" + cid,
        "at least 11 primitives": r["primitives"] >= 11,
        "every slot exported": sorted(set(r["materials"])) == sorted(m["slot"] for m in spec["materials"]),
        "12000-18000 triangles": 12000 <= r["triangles"] <= 18000,
        "250 kB-1.5 MB": 250000 < r["bytes"] <= 1500000,
        "textures at most 450 kB": tex <= 450000,
        "no clips, cameras, lights": not (r["animations"] or r["cameras"] or r["lights"]),
        "lowest point at 0 (5 mm)": abs(r["bbox_min"][1]) <= .005,
        "bbox height (20 mm)": abs(r["bbox_max"][1] - spec["bbox_height_m"]) <= .02,
        "weights": out["weights"]["unweighted"] == 0 and out["weights"]["worst_sum_error"] < .01 and not out["weights"]["second_set"] and out["weights"]["max_influences"] <= 4,
        "clean triangles and normals": r["degenerate_triangles"] == r["bad_normals"] == r["unreferenced_vertices"] == 0,
        "uvs everywhere": r["uv_primitives"] == r["primitives"],
        "unrigged: two meshes, no skin, same triangles": u["meshNames"] == ["BODY_jovia", "RAG_jovia"] and u["skins"] == 0 and u["triangles"] == r["triangles"] and u["primitives"] == r["primitives"],
    }
    out["checks"] = checks
    out["failures"] = [k for k, v in checks.items() if not v]
    return out


def _merged_deform(cid):
    """kit.deform_report equivalent over BOTH re-imported skinned meshes (BODY + RAG) of the merged GLB."""
    spec = next(c for c in json.load(open(BRIEF_OUT))["characters"] if c["id"] == cid)
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, spec["outputs"]["rigged"]))
    arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    obs = [o for o in bpy.context.scene.objects if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers)]
    assert sorted(o.name for o in obs) == ["BODY_" + cid, "RAG_" + cid], [o.name for o in obs]
    ar = lambda P, F: np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2
    dat = {}
    kit.pose(arm, [])
    for ob in obs:
        me = ob.data
        E = np.array([e.vertices[:] for e in me.edges])
        F = np.array([p.vertices[:] for p in me.polygons])
        names = {g.index: g.name for g in ob.vertex_groups}
        vm = {}
        for p in me.polygons:
            for v in p.vertices:
                vm[v] = me.materials[p.material_index].name.split("-")[-1]
        dom = [names[max(v.groups, key=lambda g: g.weight).group] + "/" + vm.get(v.index, "?") for v in me.vertices]
        def coords(ob=ob):
            ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
            m = ev.to_mesh()
            a = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get("co", a); ev.to_mesh_clear()
            return a.reshape(-1, 3).astype(float)
        A = coords()
        la = np.linalg.norm(A[E[:, 0]] - A[E[:, 1]], axis=1)
        dat[ob.name] = dict(ob=ob, E=E, F=F, dom=dom, la=la, a0=ar(A, F), big=la > .006, coords=coords)
    out = {}
    for pose_name, moves in kit.POSES.items():
        kit.pose(arm, moves)
        rs = []; where = {}; tiny = 0; edges = 0; per = {}
        for nm, dd in dat.items():
            E, F, la, big = dd["E"], dd["F"], dd["la"], dd["big"]
            B = dd["coords"]()
            r = np.linalg.norm(B[E[:, 0]] - B[E[:, 1]], axis=1) / np.maximum(la, 1e-9)
            bad = np.nonzero(big & (r > 2))[0]
            for e in bad:
                k = dd["dom"][E[e, 0]]; where[k] = where.get(k, 0) + 1
            q = ar(B, F) / np.maximum(dd["a0"], 1e-12)
            tiny += int(((q < .1) & (dd["a0"] > 2e-5)).sum()); edges += int(big.sum()); rs.append(r[big])
            per[nm] = dict(edges=int(big.sum()), p99_stretch=round(float(np.percentile(r[big], 99)), 3), max_stretch=round(float(r[big].max()), 3))
        rr = np.concatenate(rs)
        out[pose_name] = dict(edges=edges, p99_stretch=round(float(np.percentile(rr, 99)), 3), max_stretch=round(float(rr.max()), 3),
                              min_ratio=round(float(rr.min()), 3), edges_over_2x=where, triangles_under_10pct_area=int(tiny), meshes=per)
    kit.pose(arm, [])
    return out


def write_slave_row(cid, r, prev):
    """Write ONLY docs/blender/.slave_rows/<cid>.json for the integrator's final manifest merge (no shared-manifest edit)."""
    os.makedirs(os.path.join(ROOT, "docs/blender/.slave_rows"), exist_ok=True)
    def entry(k):
        a = r[k]
        return dict(path=a["path"], bytes=a["bytes"], md5=a["md5"], sha256=a["sha256"], tris=a["triangles"], verts=a["vertices"], prims=a["primitives"], meshes=a["meshes"])
    rr = r["rigged"]
    dft = r.get("deformation") or {}
    s, d = dft.get("stride and guard"), dft.get("deep bend")
    prev_e = None
    if prev and os.path.exists(prev):
        pb = open(prev, "rb").read()
        prev_e = dict(path=os.path.relpath(prev, ROOT), bytes=len(pb), md5=hashlib.md5(pb).hexdigest(), sha256=hashlib.sha256(pb).hexdigest())
    row = dict(id=cid, state="single-model BODY+RAG; runtime hides RAG_jovia on Mob Rip", rigged=entry("rigged"), unrigged=entry("unrigged"),
               md5=rr["md5"], sha256=rr["sha256"], bytes=rr["bytes"], tris=rr["triangles"], verts=rr["vertices"], prims=rr["primitives"], texBytes=r["texture_bytes"],
               meshNames=rr["meshNames"], meshStats=rr["meshStats"],
               skin=dict(name=rr["skinNames"][0], skins=rr["skins"], joints=len(r["joints"]), armatureNode=rr["armatureNode"], bothMeshesSkinned=bool(len(rr["meshNodes"]) == 2 and all(n["skin"] == 0 for n in rr["meshNodes"])),
                         maxInfluences=r["weights"]["max_influences"], unweightedBody=rr["meshStats"]["BODY_" + cid]["unweighted"], unweightedRag=rr["meshStats"]["RAG_" + cid]["unweighted"], worstSumError=r["weights"]["worst_sum_error"]),
               deform=dict(({"stride and guard": {"p99": s["p99_stretch"], "max": s["max_stretch"]}, "deep bend": {"p99": d["p99_stretch"], "max": d["max_stretch"]}} if s and d else None)),
               deformDetail=dft or None,
               audit=dict(failures=r["failures"], allChecks=all(r["checks"].values()), checks=r["checks"], source="t83 own two-mesh GLB audit (kit.audit semantics over all meshes/prims) + kit.deform_report equivalent over BOTH skinned meshes"),
               preview=prev_e, deleted=["public/models/rigged/jovia_bare_rigged.glb", "public/models/jovia_bare.glb", "docs/visuals/character_jovia_bare_preview.png"],
               script="scripts/blender/immersive_cast_ienna.py")
    p = os.path.join(ROOT, "docs/blender/.slave_rows/%s.json" % cid)
    tmp = p + ".tmp"; open(tmp, "w").write(json.dumps(row, indent=1) + "\n"); os.replace(tmp, p)
    return p

MANIFEST = "docs/blender/immersive_cast_jovia_manifest.json"


def _sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def write_manifest(report):
    gen_path = os.path.join(ROOT, GEN_REL)
    out = dict(schema="lex-atlantis.immersive-cast.jovia/1", generator=GEN_REL, generatorSha256=_sha(gen_path),
               rebuildCommand="blender -b -P scripts/blender/immersive_cast_ienna.py -- --ids jovia,jovia_bare",
               blender=bpy.app.version_string, units="metres", forward_axis="-Y in Blender / +Z in glTF", up_axis="+Z in Blender / +Y in glTF",
               owner="team immersive-cast (blender-beast-ds, task t42)", status="adult (26)", slave="Jovia (Latin: dies Iovis, Thursday) — second gothic slave, deliberately distinct from mercuria",
               anatomyStandard="shared t25/t29 slave anatomy path in scripts/blender/immersive_cast_slave.py (imported read-only)",
               reference=["docs/art/immersive-cast/reference/jenna_overview_reference.png", "docs/art/immersive-cast/reference/jenna_overview2_reference.png"],
               sourceTextures=["public/textures/immersive-cast/slaves/ic_slave_alabaster_skin_1024.jpg", "public/textures/immersive-cast/slaves/ic_slave_alabaster_normal_512.jpg",
                               "public/textures/immersive-cast/slaves/ic_slave_alabaster_rough_512.jpg", "public/textures/immersive-cast/slaves/ic_slave_iris_bluegrey_512.jpg"],
               assets={}, files=[])
    for cid, rep in report.items():
        rig = os.path.join(ROOT, "public/models/rigged/%s_rigged.glb" % cid); stat = os.path.join(ROOT, "public/models/%s.glb" % cid)
        prev = rep["preview"]
        row = dict(id=cid, name=CFG[cid]["name"], state=("clothed" if CFG[cid]["dress"] else "nude"), slave="Jovia", costumeKey=("jovia_gothic_plum" if CFG[cid]["dress"] else "jovia_bare"),
                   riggedGlb=dict(path="public/models/rigged/%s_rigged.glb" % cid, **_bytes(rig)),
                   staticGlb=dict(path="public/models/%s.glb" % cid, **_bytes(stat)),
                   preview=dict(path=os.path.relpath(prev, ROOT).replace(os.sep, "/"), **_bytes(prev)) if prev and os.path.exists(prev) else None,
                   triangles=rep["tris"], joints=19, primitives=rep["prims"], textureBytes=rep["texture_bytes"],
                   auditVerdict=("pass" if not rep["failures"] else "fail"), auditChecks=rep["checks"], auditFailures=rep["failures"],
                   weights=rep["weights"], deformation=rep["deformation"], parts=rep["parts"], silhouette=CFG[cid]["silhouette"],
                   description=("Clothed state: deep plum gothic dress with oxblood satin sash and cuff bands, dusky antique-rose collar and cuffs, plum-black stockings, smoked plum eyes and rose-berry lips, plum-black hair with a straight fringe and ONE thick plait over the left shoulder across the chest, bronze O-ring slave collar." if CFG[cid]["dress"] else
                                "Nude state: same adult figure without garments; pigmented areolae and papillae, navel, explicit vulva relief; plum-black straight fringe, single thick plait over the left shoulder, loose wavy locks on the right; bronze-ring collar."))
        out["assets"][cid] = row
        for k in ("riggedGlb", "staticGlb", "preview"):
            if row[k]:
                f = dict(row[k]); f["role"] = "%s.%s" % (cid, k); f["asset"] = cid
                out["files"].append(f)
    path = os.path.join(ROOT, MANIFEST)
    with open(path, "w") as fh:
        json.dump(out, fh, indent=1)
    print("MANIFEST", MANIFEST, flush=True)


def main(argv):
    ap = argparse.ArgumentParser(prog="immersive_cast_ienna")
    ap.add_argument("--ids", default="jovia")
    ap.add_argument("--no-preview", action="store_true")
    ap.add_argument("--no-deform", action="store_true")
    ap.add_argument("--no-row", action="store_true", help="dev QA: do not write docs/blender/.slave_rows/jovia.json")
    ap.add_argument("--samples", type=int, default=48)
    ap.add_argument("--outdir", default=None, help="dev QA: write previews into this directory instead of docs/visuals")
    ap.add_argument("--only-tiles", default=None, help="dev QA: comma list of view names for a reduced preview")
    args, _unknown = ap.parse_known_args(argv)
    ids = [i for i in args.ids.split(",") if i]
    assert all(i in CFG for i in ids), ids
    write_brief(); kit.BRIEF = BRIEF_OUT; kit.material = S.my_material
    report = {}
    for cid in ids:
        t0 = time.time()
        bpy.ops.wm.read_homefile(use_empty=True)
        kit._TEX.clear(); S._IMG.clear(); S.PBR_MAT.clear()
        print("BUILD", cid, flush=True)
        ctx = build_ienna(cid)
        S.drop_degenerate(ctx)
        for p in ctx.parts: p["soft"] = True
        r0 = ctx.finish()          # established single-mesh export path (BODY_jovia only, intermediate)
        _deform_polish(ctx, cid)   # t47 measured weight polish + re-export of the single mesh
        spec = next(ch for ch in json.load(open(BRIEF_OUT))["characters"] if ch["id"] == cid)
        # t83: split the exported primitives into BODY_jovia (non-rag) and RAG_jovia (garments)
        _split_rag_glb(os.path.join(ROOT, spec["outputs"]["unrigged"]), False, cid)
        _jr = _split_rag_glb(os.path.join(ROOT, spec["outputs"]["rigged"]), True, cid)
        print("SPLIT", [(m["name"], len(m["primitives"])) for m in _jr["meshes"]], "skin", _jr["skins"][0].get("name"), "nodes", [(i, n.get("name"), n.get("mesh"), n.get("skin")) for i, n in enumerate(_jr["nodes"]) if "mesh" in n], flush=True)
        r = _audit_merged(cid)
        r["parts"] = r0["parts"]
        r["deformation"] = None if args.no_deform else _merged_deform(cid)
        audit_path = os.path.join(TMPT, "%s_audit.json" % cid)
        with open(audit_path, "w") as fh: json.dump(r, fh, indent=1, default=str)
        rj = r["rigged"]
        print("BUILT %s tris=%d bytes=%s prims=%s tex=%s verts=%s failures=%s meshes=%s skin=%s (%.1fs)" % (cid, rj["triangles"], rj["bytes"], rj["primitives"], r["texture_bytes"], rj["vertices"], r["failures"], rj["meshNames"], rj["skinNames"], time.time() - t0), flush=True)
        print("MESHSTATS", json.dumps(rj["meshStats"], sort_keys=True), flush=True)
        print("PARTS", json.dumps(r["parts"], sort_keys=True), flush=True)
        print("CHECKS", json.dumps(r["checks"], default=str), flush=True)
        if r["deformation"]:
            print("DEFORM", json.dumps(r["deformation"], default=str), flush=True)
        prev = None
        if not args.no_preview:
            kit._TEX.clear(); S._IMG.clear(); S.PBR_MAT.clear()
            if args.outdir:
                os.makedirs(args.outdir, exist_ok=True)
                prev = os.path.join(args.outdir, "character_%s_preview.png" % cid)
            elif args.only_tiles:
                prev = os.path.join(TMPT, "qa_%s_preview.png" % cid)
            else:
                prev = os.path.join(ROOT, "docs/visuals/character_%s_preview.png" % cid)
            if args.only_tiles:
                prev = _qa_preview(cid, prev, args.only_tiles, args.samples)
            else:
                prev = kit.render_preview(cid, samples=args.samples, out=prev)
            print("PREVIEW", prev, os.path.getsize(prev), flush=True)
        if not args.no_row and not args.outdir and not args.only_tiles:
            rp = write_slave_row(cid, r, prev)
            print("ROW", rp, os.path.getsize(rp), flush=True)
        report[cid] = dict(tris=rj["triangles"], prims=rj["primitives"], texture_bytes=r["texture_bytes"], failures=r["failures"], checks=r["checks"],
                           weights=r["weights"], deformation=r["deformation"], parts=r["parts"], preview=prev)
        if r["failures"]:
            raise RuntimeError("t83 audit failures: %s" % r["failures"])
    print("DONE", {k: (v["tris"], v["failures"]) for k, v in report.items()}, flush=True)
    return report

def _qa_preview(cid, out, tiles, samples):
    """Dev-only reduced preview: subset of kit.render_preview views (names: front,side,back,face,bent1,bent2), half size."""
    from mathutils import Vector
    spec = next(c for c in json.load(open(BRIEF_OUT))["characters"] if c["id"] == cid)
    names = [t for t in tiles.split(",") if t]
    size = (310, 440)
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, spec["outputs"]["rigged"]))
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == "ARMATURE")
    for o in list(sc.objects):
        if o.type == "MESH" and not any(m.type == "ARMATURE" for m in o.modifiers):
            bpy.data.objects.remove(o)
    world = sc.world = bpy.data.worlds.new("w"); world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (.40, .37, .34, 1); bg.inputs[1].default_value = .75
    for loc, e, col, sz in (((-2.4, -3, 3.4), 260, (1, .86, .68), 1.2), ((3, -1.5, 2.2), 110, (.7, .82, 1), 2), ((1.2, 3.2, 3), 300, (1, .8, .6), 1.2)):
        l = bpy.data.lights.new("l", "AREA"); l.energy, l.color, l.size = e, col, sz
        o = bpy.data.objects.new("l", l); o.location = loc
        o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(o)
    fl = bpy.data.meshes.new("floor"); fl.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
    fo = bpy.data.objects.new("floor", fl); sc.collection.objects.link(fo)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"
    r = sc.render
    r.engine = "CYCLES"; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.seed = 0
    r.resolution_x, r.resolution_y, r.resolution_percentage = size[0], size[1], 100
    r.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "Standard"
    H = spec["bbox_height_m"]; z = H / 2
    chin = spec["figure_height_m"] * (1 - 1 / spec["proportions"]["head_units"])
    views = dict(front=((0, -5, z), z, H * 1.12, None), side=((5, 0, z), z, H * 1.12, None), back=((0, 5, z), z, H * 1.12, None),
                 face=((-1.6, -5, chin + .2), chin + .08, .62, None), bent1=((-3.2, -4, z + .5), z * .95, H * 1.2, "stride and guard"), bent2=((2.8, -4, z + .5), z * .85, H * 1.2, "deep bend"),
                 bust=((-.7, -5, chin - .20), chin - .20, .60, None), profile=((5, 0, chin + .05), chin + .05, .70, None), waist=((.9, -5, z * .78), z * .78, .95, None), legs=((1.2, -5, z * .30), z * .30, .95, None))
    tiles_px = []
    for n in names:
        (loc, tz, scale, ps) = views[n]
        kit.pose(arm, kit.POSES[ps] if ps else [])
        cam.location = loc
        cam.rotation_euler = (Vector((0, 0, tz)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = scale
        r.filepath = os.path.join(TMPT, "qa_%s_%s.png" % (cid, n))
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(r.filepath)
        a = np.empty(size[0] * size[1] * 4, np.float32); im.pixels.foreach_get(a)
        tiles_px.append(a.reshape(size[1], size[0], 4))
    cols = 3 if len(tiles_px) > 2 else len(tiles_px)
    rows = (len(tiles_px) + cols - 1) // cols
    blank = np.zeros_like(tiles_px[0]); blank[..., 3] = 1.0; blank[..., :3] = .12
    grid = [[tiles_px[r_ * cols + c] if r_ * cols + c < len(tiles_px) else blank for c in range(cols)] for r_ in range(rows)]
    sheet = np.concatenate([np.concatenate(row, 1) for row in grid[::-1]], 0)
    im = bpy.data.images.new("qa_sheet", sheet.shape[1], sheet.shape[0])
    im.pixels.foreach_set(sheet.astype(np.float32).reshape(-1))
    im.filepath_raw = out; im.file_format = "PNG"; im.save()
    return out


if __name__ == "__main__":
    av = sys.argv
    argv = av[av.index("--") + 1:] if "--" in av else []
    main(argv)
