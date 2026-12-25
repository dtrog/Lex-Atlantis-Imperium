"""Shared body kit for the immersive cast (Lex Atlantis: Imperium).

Used by immersive_cast_male.py and immersive_cast_female.py. Deterministic,
headless, no random seeds. Blender metres, Z up, facing -Y; character left = +X.

  c = Cast("murmillo_bulwark", arms={...}, body={...})   # reads the frozen brief
  c.body(); c.hand("R", axis, r); c.foot("L"); c.head(...)
  c.band(...), c.shell(...), c.revolve(...), c.plate(...), c.tube(...), c.box(...)
  report = c.finish()        # unrigged + rigged GLB, audited from the files
  render_preview(id)         # re-imports the rigged GLB and renders it

Skin is sculpted as signed distance fields and polygonised once, so shoulders,
hips, elbows and knees are continuous surfaces. Every soft part takes its
weights from Cast.weights(position), so cloth and skin bend together.
"""
import bpy, ast, hashlib, json, math, os, struct
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BRIEF = os.path.join(ROOT, "docs/art/immersive-cast/brief.json")
TMP = "/tmp/immersive-cast"
JOINTS = ["root", "pelvis", "spine", "chest", "cape", "neck", "head"] + [
    b + s for s in "LR" for b in ("upperArm", "foreArm", "hand", "thigh", "shin", "foot")]
JI = {n: i for i, n in enumerate(JOINTS)}


def human_bones(S):
    """Exactly rig_highres_cast.py's function: compiled from its source, because
    importing that script would re-export the whole existing cast."""
    src = open(os.path.join(ROOT, "scripts/blender/rig_highres_cast.py")).read()
    fn = next(n for n in ast.parse(src).body if isinstance(n, ast.FunctionDef) and n.name == "human_bones")
    ns = {}
    exec(compile(ast.Module([fn], []), "human_bones", "exec"), ns)
    return ns["human_bones"](S)


# ---------------------------------------------------------------- maths
def vec(*a):
    return np.array(a[0] if len(a) == 1 else a, float)


def unit(v):
    v = np.asarray(v, float)
    return v / max(1e-12, np.linalg.norm(v))


def ss(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def frame(axis, ref=(0, 0, 1)):
    """Right-handed (e1, e2, axis)."""
    a = unit(axis)
    r = vec(ref)
    if abs(a @ unit(r)) > .95:
        r = vec(0, -1, 0) if abs(a[1]) < .9 else vec(1, 0, 0)
    e1 = unit(np.cross(r, a))
    return e1, np.cross(a, e1), a


def dirv(pitch, spread, side):
    """Limb direction: pitch 0 hangs down, 90 points forward (-Y); spread outwards."""
    p, s = math.radians(pitch), math.radians(spread)
    return unit((side * math.sin(s), -math.sin(p) * math.cos(s), -math.cos(p) * math.cos(s)))


# ---------------------------------------------------------------- distance fields
def ell(c, r):
    c, r = vec(c), vec(r)
    def f(p):
        q = p - c
        k0 = np.linalg.norm(q / r, axis=1)
        return k0 * (k0 - 1) / np.maximum(1e-9, np.linalg.norm(q / (r * r), axis=1))
    return f


def cone(a, b, ra, rb, flat=None):
    """Round cone; flat=(axis, k) squashes the section along axis by k > 1."""
    a, b = vec(a), vec(b)
    ba = b - a
    n = max(1e-12, ba @ ba)
    def f(p):
        t = np.clip((p - a) @ ba / n, 0, 1)
        q = p - a - t[:, None] * ba
        if flat is not None:
            ax = unit(flat[0])
            q = q + (flat[1] - 1) * (q @ ax)[:, None] * ax
        return np.linalg.norm(q, axis=1) - (ra + (rb - ra) * t)
    return f


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def blend(items, k):
    """Smooth union; an item may be (field, own_k)."""
    def f(p):
        d = None
        for it in items:
            g, kk = it if isinstance(it, tuple) else (it, k)
            e = g(p)
            d = e if d is None else smin(d, e, kk)
        return d
    return f


def carve(base, cuts, k):
    def f(p):
        d = base(p)
        for c in cuts:
            d = -smin(-d, c(p), k)
        return d
    return f


def polygonise(f, lo, hi, h):
    """Naive surface nets plus one Newton step. Outward triangles."""
    lo = vec(lo)
    n = np.ceil((vec(hi) - lo) / h).astype(int) + 1
    ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]
    P = np.stack(np.meshgrid(*ax, indexing="ij"), -1).reshape(-1, 3)
    F = np.concatenate([f(P[i:i + 200000]) for i in range(0, len(P), 200000)]).reshape(n)
    if min(F[0].min(), F[-1].min(), F[:, 0].min(), F[:, -1].min(), F[:, :, 0].min(), F[:, :, -1].min()) < 0:
        raise RuntimeError("field touches its bounds %s %s" % (lo, hi))
    F = np.where(F == 0, 1e-9, F)
    acc, cnt = np.zeros(tuple(n - 1) + (3,)), np.zeros(tuple(n - 1))
    corner = lambda o: F[o[0]:n[0] - 1 + o[0], o[1]:n[1] - 1 + o[1], o[2]:n[2] - 1 + o[2]]
    for a in range(3):
        b, c = [i for i in range(3) if i != a]
        for i in (0, 1):
            for j in (0, 1):
                o = [0, 0, 0]; o[b] = i; o[c] = j
                q = list(o); q[a] = 1
                A, B = corner(o), corner(q)
                x = (A < 0) != (B < 0)
                t = np.where(x, A / np.where(x, A - B, 1), 0)
                for d in range(3):
                    acc[..., d] += np.where(x, t if d == a else o[d], 0)
                cnt += x
    live = cnt > 0
    idx = -np.ones(live.shape, int)
    idx[live] = np.arange(live.sum())
    V = lo + h * (np.argwhere(live) + acc[live] / cnt[live][:, None])
    T = []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3
        A = np.take(F, range(n[a] - 1), a)
        B = np.take(F, range(1, n[a]), a)
        e = np.argwhere((A < 0) != (B < 0))
        e = e[(e[:, b] > 0) & (e[:, c] > 0) & (e[:, b] < n[b] - 1) & (e[:, c] < n[c] - 1)]
        inside = A[tuple(e.T)] < 0
        def cell(db, dc):
            q = e.copy(); q[:, b] -= db; q[:, c] -= dc
            return idx[tuple(q.T)]
        q = np.stack([cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)], 1)
        q[~inside] = q[~inside][:, ::-1]
        T += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    e = h * .1
    d = f(V)
    G = np.stack([(f(V + e * np.eye(3)[i]) - f(V - e * np.eye(3)[i])) / (2 * e) for i in range(3)], 1)
    step = (d / np.maximum(.25, (G * G).sum(1)))[:, None] * G
    ln = np.linalg.norm(step, axis=1, keepdims=True)
    return V - step * np.minimum(1, .5 * h / np.maximum(ln, 1e-9)), np.concatenate(T)


def decimate(V, T, target):
    if len(T) <= target:
        return V, T
    me = bpy.data.meshes.new("dec")
    me.from_pydata(V.tolist(), [], T.tolist())
    ob = bpy.data.objects.new("dec", me)
    bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new("d", "DECIMATE")
    m.ratio = target / len(T)
    m.use_collapse_triangulate = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    out = ev.to_mesh()
    out.calc_loop_triangles()
    V2 = np.array([v.co[:] for v in out.vertices])
    T2 = np.array([t.vertices[:] for t in out.loop_triangles])
    ev.to_mesh_clear()
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return V2, T2


def volume(V, T):
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    return float((a * np.cross(b, c)).sum() / 6)


def lin(hexs):
    c = np.array([int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


# ---------------------------------------------------------------- the character
class Cast:
    def __init__(self, cid, arms, body=None):
        brief = json.load(open(BRIEF))
        self.id = cid
        self.spec = next(c for c in brief["characters"] if c["id"] == cid)
        self.tiles = {t["file"]: t["tile_world_m"] for t in brief["texture_library"]}
        self.slots = [m["slot"] for m in self.spec["materials"]]
        self.slotdef = {m["slot"]: m for m in self.spec["materials"]}
        self.parts = []
        pr = self.spec["proportions"]
        H = self.H = self.spec["figure_height_m"]
        s = self.s = H / 1.8
        fem = self.fem = self.spec["gender"] == "female"
        b = self.b = dict(muscle=1., belly=0., bust=1. if fem else 0., limb=1., depth=1., neck=1., hunch=0., stance=.105)
        b.update(body or {})
        hh = self.hh = H / pr["head_units"]
        self.chin = H - hh
        hip = pr["leg_length_ratio"] * H + .03 * s
        ank = .085 * s
        neck = self.chin - .055 * s
        waist = hip + .15 * s
        st = b["stance"] * s
        W = self.W = pr["shoulder_width_m"]
        self.Hw = pr["hip_width_m"]
        self.rdelt = (.050 if fem else .062) * s * b["limb"]
        S = self.S = dict(hips=hip, waist=waist, chest=waist + .53 * (neck - waist), neck=neck,
                          head=self.chin + .035 * s, top=H, hipZ=hip, ankleZ=ank, shoulderX=W / 2 - self.rdelt)
        S["kneeZ"] = ank + .53 * (hip - ank)
        for sd, sg in (("L", 1), ("R", -1)):
            a = arms[sd]
            u, f = dirv(a[0], a[1], sg), dirv(a[2], a[3], sg)
            sh = vec(sg * S["shoulderX"], .005, neck - .045 * s)
            el = sh + u * .168 * H
            wr = el + f * .142 * H
            S["sh" + sd], S["el" + sd], S["wr" + sd], S["ht" + sd] = sh, el, wr, wr + f * .10 * s
            S["hp" + sd] = vec(sg * min(self.Hw * .27, .105 * s), 0, hip)
            S["kn" + sd] = vec(sg * (st + .004), -.012 * s, S["kneeZ"])
            S["an" + sd] = vec(sg * st * 1.03, .012 * s, ank)
            S["toe" + sd] = vec(sg * st * 1.12, -.165 * s, .03 * s)
        self.bones = human_bones({k: (tuple(float(x) for x in v) if isinstance(v, np.ndarray) else v) for k, v in S.items()})
        self._fields()

    # -- anatomy
    def _fields(self):
        S, s, b, W, Hw = self.S, self.s, self.b, self.W, self.Hw
        m, dp, fem = b["muscle"], b["depth"], self.fem
        z = lambda t: S["hips"] + t * (S["neck"] - S["hips"])
        hy = -.03 * b["hunch"]
        rib = W * (.285 if fem else .30)
        wst = Hw * (.36 if fem else .42) + .06 * b["belly"]
        T = [ell((0, .012 + hy, z(.68)), (rib, .115 * s * dp, .175 * s)),
             ell((0, .008 + hy, z(.86)), (rib * .92, .092 * s * dp, .085 * s)),
             cone((0, .012, z(.05)), (0, .005, z(.55)), wst, wst * 1.02, ((0, 1, 0), wst / (.098 * s * dp + .035 * b["belly"]))),
             ell((0, .012, S["hips"] - .01 * s), (Hw * .5, .112 * s * dp, .115 * s))]
        if b["belly"]:
            T.append(ell((0, -.05 * dp, z(.30)), (wst * .92, .085 * s, .13 * s)))
        for x in (1, -1):
            T += [ell((x * rib * .50, (-.070 * dp + hy) * s, z(.76)), (rib * .52, .046 * s * m, .068 * s)),
                  ell((x * rib * .78, .045 * s, z(.62)), (.045 * s * m, .060 * s, .12 * s)),
                  ell((x * rib * .50, .085 * s * dp + hy, z(.80)), (.070 * s, .032 * s * m, .080 * s)),
                  ell((x * Hw * .24, .070 * s, S["hips"] - .035 * s), (Hw * .245, .075 * s, .085 * s)),
                  cone((x * .012, -.055 * s * dp + hy, z(.985)), (x * S["shoulderX"] * .95, -.02 * s, S["shL"][2] + .042 * s), .012 * s, .014 * s),
                  cone((x * .03 * s, .03 * s + hy, S["neck"] + .045 * s), (x * S["shoulderX"] * .86, .02 * s, S["shL"][2] + .022 * s), .034 * s * m, .030 * s * m)]
            if fem and b["bust"]:
                T.append(ell((x * rib * .47, -.088 * s * dp, z(.68)), (.058 * s, .052 * s * b["bust"], .058 * s)))
            if not fem and not b["belly"]:
                for i in range(3):
                    T.append((ell((x * .030 * s, -.084 * s * dp, z(.24 + .125 * i)), (.031 * s, .024 * s * m, .030 * s)), .012 * s))
        nr = (.047 if fem else .056) * s * b["neck"]
        self.f_neck = cone((0, .022 * s + hy, S["neck"] - .05 * s), (0, .014 * s + hy, self.chin + .06 * s), nr * 1.12, nr)
        self.f_torso = blend(T + [(self.f_neck, .03 * s)], .030 * s)
        self.f_arm, self.f_leg = {}, {}
        L = b["limb"]
        k = .86 if fem else 1.
        for sd, sg in (("L", 1), ("R", -1)):
            sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
            u, f = unit(el - sh), unit(wr - el)
            back = unit(np.cross(u, (sg, 0, 0)) * sg)
            back = back if back[1] > 0 else -back
            la, lf = np.linalg.norm(el - sh), np.linalg.norm(wr - el)
            r = s * L * k
            self.f_arm[sd] = blend([
                cone(sh, el, .046 * r, .036 * r), cone(el, wr, .037 * r, .025 * r),
                ell(sh + vec(sg * .008, 0, -.018) * s, (self.rdelt * .98, self.rdelt * 1.05, self.rdelt * 1.35)),
                cone(sh + u * la * .38 - back * .017 * r, sh + u * la * .78 - back * .014 * r, .034 * r * m, .026 * r * m),
                cone(sh + u * la * .30 + back * .018 * r, sh + u * la * .72 + back * .014 * r, .033 * r * m, .022 * r * m),
                cone(el + f * lf * .10, el + f * lf * .42, .040 * r * m, .031 * r)], .018 * s)
            hp, kn, an = S["hp" + sd], S["kn" + sd], S["an" + sd]
            self.f_leg[sd] = blend([
                cone(hp + vec(sg * .012 * s, .004, -.02 * s), kn, .078 * r / k * (.98 if fem else 1), .046 * r),
                cone(kn, an, .046 * r, .031 * r),
                cone(hp + vec(sg * .02 * s, -.026 * s, -.10 * s), kn + vec(sg * .008, -.008, .07 * s), .058 * r * m, .036 * r),
                cone(hp + vec(0, .030 * s, -.12 * s), kn + vec(0, .014, .06 * s), .055 * r, .032 * r),
                ell(kn + vec(0, -.024 * s, .004), (.031 * r, .024 * r, .034 * r)),
                ell(kn * .70 + an * .30 + vec(-sg * .008, .028 * s, 0), (.043 * r * m, .043 * r * m, .092 * s)),
                ell(kn * .66 + an * .34 + vec(sg * .016, .020 * s, .01), (.034 * r, .036 * r, .080 * s))], .020 * s)
        self.f_body = blend([self.f_torso, (self.f_arm["L"], .026 * s), (self.f_arm["R"], .026 * s),
                             (self.f_leg["L"], .024 * s), (self.f_leg["R"], .024 * s)], .02)
        self.f = dict(torso=self.f_torso, body=self.f_body, armL=self.f_arm["L"], armR=self.f_arm["R"],
                      legL=self.f_leg["L"], legR=self.f_leg["R"])

    # -- weights
    def weights(self, P, group=None, split=.05):
        """Smooth weights from rest position. group: None (skin), "pants" (leg cloth
        that follows the knees), "torso", "arm", "leg" (hanging cloth) or "armL" etc.
        split: half-width in metres of the left/right thigh blend."""
        S, s = self.S, self.s
        P = np.asarray(P, float)
        w = np.zeros((len(P), 19))
        x, z = P[:, 0], P[:, 2]
        ax = np.abs(x)
        hips = S["hips"]
        cloth, pants = group == "leg", group == "pants"
        soft = group in (None, "pants")
        A = np.zeros((2, len(P)))
        if soft or group.startswith("arm"):
            dt = self.f_torso(P)
            for i, sd in enumerate("LR"):
                if soft or group in ("arm", "arm" + sd):
                    if soft:   # field blend at the shoulder joint, saturated along the arm so torso bones never leak into forearms/hands
                        d = dt - self.f_arm[sd](P)
                        A[i] = ss(d, -.10 * s, .125 * s)
                    else:      # sleeves and arm bands follow the arm from the shoulder cap outward
                        along = (P - S["sh" + sd]) @ unit(S["el" + sd] - S["sh" + sd])
                        f0 = unit(S["wr" + sd] - S["el" + sd])
                        e0 = ss((P - S["el" + sd]) @ unit(unit(S["el" + sd] - S["sh" + sd]) + f0), -.078 * s, .078 * s)
                        A[i] = np.maximum(ss(along, -.015 * s, .105 * s), e0)   # anything below the elbow belongs wholly to the arm
            if soft:       # below the elbow the arm owns the vertex outright: no torso residual may reach forearm or hand
                for i, sd in enumerate("LR"):
                    f0 = unit(S["wr" + sd] - S["el" + sd])
                    e0 = ss((P - S["el" + sd]) @ unit(unit(S["el" + sd] - S["sh" + sd]) + f0), -.078 * s, .078 * s)
                    d0 = dt - self.f_arm[sd](P)
                    A[i] = A[i] + (1 - A[i]) * e0 * ss(d0, -.04 * s, .01 * s)
            A /= np.maximum(1, A.sum(0))
        rest = 1 - A.sum(0)
        if cloth:      # skirts: wide, soft thigh blend; below the knee they stay with the thigh
            sw = max(split, .14) * 1.6
            lg = 1 - ss(z, hips - .46 * s, hips + .09 * s)
            lg = lg * (1 - .70 * (1 - ss(ax, 0, sw * 1.25)))
            left = np.clip((x / sw + 1) / 2, 0, 1)
        elif pants:    # trousers: follow both knees, softer crotch than skin
            lg = 1 - ss(z, hips - .30 * s, hips + .10 * s)
            wd = (.024 + .055 * ss(z, hips - .30 * s, hips - .08 * s)) * s
            left = np.clip((x / wd + 1) / 2, 0, 1)
            lg = lg * (1 - .30 * (1 - ss(ax, 0, .085 * s)) * ss(z, hips - .34 * s, hips + .03 * s))
        else:          # skin / torso / single-limb parts: the crotch gusset stays with the pelvis
            lg = 1 - ss(z, hips - .28 * s, hips + .075 * s)
            wd = (.030 + .070 * ss(z, hips - .30 * s, hips - .04 * s)) * s
            t = np.clip((x / wd + 1) / 2, 0, 1)
            left = t * t * (3 - 2 * t)
            lg = lg * (1 - .55 * (1 - ss(ax, 0, .10 * s)) * ss(z, hips - .34 * s, hips + .04 * s))
        if group == "torso":
            lg = lg * 0
        a1 = ss(z, S["waist"] - .08 * s, S["waist"] + .08 * s)
        a2 = ss(z, S["chest"] - .09 * s, S["chest"] + .09 * s)
        a3 = ss(z, S["neck"] - .03 * s, S["neck"] + .04 * s) * (1 - ss(np.abs(x), .065 * s, .12 * s))
        a4 = ss(z, S["head"] - .035 * s, S["head"] + .02 * s) * (a3 > 0)
        tr = rest * (1 - lg)
        w[:, JI["pelvis"]] = tr * (1 - a1)
        w[:, JI["spine"]] = tr * a1 * (1 - a2)
        w[:, JI["chest"]] = tr * a1 * a2 * (1 - a3)
        w[:, JI["neck"]] = tr * a1 * a2 * a3 * (1 - a4)
        w[:, JI["head"]] = tr * a1 * a2 * a3 * a4
        if group in ("legL", "legR"):       # one leg only: never blend across
            left = np.full(len(P), 1. if group == "legL" else 0.)
        for i, (sd, side) in enumerate((("L", left), ("R", 1 - left))):
            sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
            f = unit(wr - el)
            e = ss((P - el) @ unit(unit(el - sh) + f), -.092 * s, .092 * s)
            h = ss((P - wr) @ f, -.032 * s, .024 * s) * e
            w[:, JI["upperArm" + sd]] = A[i] * (1 - e)
            w[:, JI["foreArm" + sd]] = A[i] * (e - h)
            w[:, JI["hand" + sd]] = A[i] * h
            q = rest * lg * side
            k = 1 - ss(z, S["kneeZ"] - .065 * s, S["kneeZ"] + .065 * s)
            a = 1 - ss(z, S["ankleZ"] - .035 * s, S["ankleZ"] + .035 * s)
            if cloth:
                k = 0.
            w[:, JI["thigh" + sd]] = q * (1 - k)
            w[:, JI["shin" + sd]] = q * (k - a)
            w[:, JI["foot" + sd]] = q * a
        return w

    # -- part store
    def add(self, name, V, F, mat, bone="auto", group=None, uv=None, split=.05, cull=None, cyl=False):
        """F: polygons or a triangle array. bone: "auto", a joint name, or f(P)->Nx19.
        uv: one list of per-corner uv in metres per polygon; otherwise projected."""
        slot = next(m for m in self.slots if m.endswith("-" + mat))
        V = np.asarray(V, float)
        T, UV = [], []
        if isinstance(F, np.ndarray):
            T = F
        else:
            for i, f in enumerate(F):
                for j in range(1, len(f) - 1):
                    T.append((f[0], f[j], f[j + 1]))
                    if uv is not None:
                        UV.append((uv[i][0], uv[i][j], uv[i][j + 1]))
            T = np.array(T)
        vol = volume(V - V.mean(0), T)
        edges = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1)
        ec = np.unique(edges, axis=0, return_counts=True)[1]
        holes, multi = int((ec == 1).sum()), int((ec > 2).sum())
        closed = holes == 0
        if vol < 0:
            T = T[:, ::-1]
            UV = [u[::-1] for u in UV]
        if callable(bone):
            W = bone(V)
        elif bone == "auto":
            W = self.weights(V, group, split)
            if cyl:
                W = self._relax(V, T, W)
        else:
            W = np.zeros((len(V), 19)); W[:, JI[bone]] = 1
        order = np.argsort(-W, axis=1)[:, 4:]
        np.put_along_axis(W, order, 0, 1)
        W[W < .004] = 0
        W /= W.sum(1, keepdims=True)
        n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        keep = np.linalg.norm(n, axis=1) > 2e-9
        culled = 0
        if cull is not None:
            hid = cull(V)
            hide = hid[T].all(1)
            culled = int(hide.sum())
            keep &= ~hide
        tex = self.slotdef[slot].get("base_color_texture")
        tile = self.tiles.get(tex, .3)
        if len(UV):
            uvs = np.array(UV, float)[keep] / tile
            T = T[keep]
        else:
            T, n = T[keep], n[keep]
            if tex is None:         # flat colour: one oblique projection, so no UV seams split vertices
                uvs = (V[T] @ np.array([[1, 0], [.45, .35], [0, 1]])) / tile
            else:
                uvs = self._cyl_uv(V, T, W, tile) if cyl else self._box_uv(V, T, n, tile)
        # decimation can fold a sliver flat: faces on the same three vertices are doubled
        _, inv, cnt = np.unique(np.sort(T, 1), axis=0, return_inverse=True, return_counts=True)
        inv = inv.reshape(-1)
        doubled = 0
        if (cnt > 1).any():
            first = np.zeros(len(T), bool); first[np.unique(inv, return_index=True)[1]] = True
            good = np.where(cnt[inv] == 2, False, first) if self._opposed(T, inv, cnt) else first
            doubled = int((~good).sum())
            T, uvs = T[good], uvs[good]
        used = np.unique(T)
        remap = -np.ones(len(V), int); remap[used] = np.arange(len(used))
        self.parts.append(dict(name=name, V=V[used], T=remap[T], W=W[used], UV=uvs, slot=slot,
                               closed=closed, holes=holes, multi=multi, culled=culled, doubled=doubled, soft=bool(cyl and any(k in mat for k in ("Fur", "Hair"))), volume=abs(vol)))

    def _relax(self, V, T, W, rounds=0):
        """Spread steep weight changes along the surface at the crotch and armpits, where
        two limbs are close in space but far apart on the mesh. The knee is left alone so
        shin weights never creep up the thigh."""
        S, s = self.S, self.s
        lo = S["kneeZ"] + .16 * s
        m = ss(V[:, 2], lo, max(S["hips"] - .08 * s, lo + .05 * s)) * (1 - ss(V[:, 2], S["hips"] + .04 * s, S["hips"] + .12 * s))
        for sd in "LR":
            m = np.maximum(m, 1 - ss(np.linalg.norm(V - S["sh" + sd] - (0, 0, -.03 * s), axis=1), .11 * s, .17 * s))
        if not (m > 0).any():
            return W
        e = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
        i, j = np.concatenate([e[:, 0], e[:, 1]]), np.concatenate([e[:, 1], e[:, 0]])
        deg = np.maximum(1, np.bincount(i, minlength=len(V)))[:, None]
        m = m[:, None]
        for _ in range(rounds):
            A = np.zeros_like(W)
            np.add.at(A, i, W[j])
            W = W * (1 - .6 * m) + A / deg * .6 * m
        return W

    @staticmethod
    def _opposed(T, inv, cnt):
        """True when every doubled face is a pair with opposite winding (a flat flap)."""
        for k in np.nonzero(cnt > 1)[0]:
            t = T[inv == k]
            if len(t) != 2 or any((np.roll(t[1], r) == t[0]).all() for r in range(3)):
                return False
        return True

    def _box_uv(self, V, T, n, tile):
        a = np.abs(n).argmax(1)
        U = np.array([1, 0, 0])[a]; Q = np.array([2, 2, 1])[a]
        return np.stack([V[T, U[:, None]], V[T, Q[:, None]]], -1) / tile

    def _cyl_uv(self, V, T, W, tile):
        """Wrap around the dominant bone with a whole number of repeats, so the
        tileable plates close without a seam."""
        dom = W[T].sum(1).argmax(1)
        out = np.zeros((len(T), 3, 2))
        ends = {b[0]: (vec(b[1]), vec(b[2])) for b in self.bones}
        for d in np.unique(dom):
            nm = JOINTS[d]
            o, e = ends[nm]
            if nm in ("pelvis", "spine", "chest", "neck", "head", "cape"):
                o, e = vec(0, .01, 0), vec(0, .01, 1)
            e1, e2, a = frame(e - o, (0, 1, 0))
            m = dom == d
            q = V[T[m]] - o
            x, y = q @ e1, q @ e2
            th = np.arctan2(y, x)
            th = th - 2 * np.pi * np.round((th - th[:, :1]) / (2 * np.pi))
            reps = max(1, round(2 * np.pi * float(np.hypot(x, y).mean()) / tile))
            uv = np.stack([th / (2 * np.pi) * reps, (q @ a) / tile], -1)
            n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
            cap = np.abs(n @ a) > .80 * np.maximum(1e-12, np.linalg.norm(n, axis=1))    # soles, hems, shoulder tops
            uv[cap] = np.stack([x, y], -1)[cap] / tile
            out[m] = uv
        return out

    # -- sculpted parts
    def sculpt(self, name, f, lo, hi, h, tris, mat, **kw):
        V, T = polygonise(f, lo, hi, h)
        V, T = decimate(V, T, tris)
        self.add(name, V, T, mat, **kw)

    def body(self, tris=4200, mat="Skin", cull=None, h=.0105):
        s = self.s
        xs = [abs(self.S[k][0]) for k in ("elL", "elR", "wrL", "wrR")] + [self.W / 2]
        ys = [self.S[k][1] for k in ("wrL", "wrR", "elL", "elR")]
        X = max(xs) + .12 * s
        cut = self.chin + .03 * s
        f = lambda p: np.maximum(self.f_body(p), np.maximum(p[:, 2] - cut, self.S["ankleZ"] - .015 * s - p[:, 2]))
        self.sculpt("body", f, (-X, min(ys) - .25, .02), (X, .30, cut + .03), h, tris, mat, cull=cull, cyl=True)

    def shell(self, name, field, offset, clip, lo, hi, tris, mat, h=.011, wrinkle=None, **kw):
        """Cloth cut from the body field: offset metres outside it, where clip(p) < 0."""
        g = self.f[field] if isinstance(field, str) else field
        w = wrinkle or (lambda p: 0)
        self.sculpt(name, lambda p: np.maximum(g(p) - offset - w(p), clip(p)), lo, hi, h, tris, mat, cyl=True, **kw)

    def foot(self, sd, tris=420, mat="Skin", bare=True, grow=0.):
        S, s, sg = self.S, self.s, 1 if sd == "L" else -1
        an, toe = S["an" + sd], S["toe" + sd]
        k = .92 if self.fem else 1.
        x0, x1 = an[0], toe[0]
        it = [cone((x0, .012 * s, .115 * s), (x0, .022 * s, .055 * s), .031 * s * k, .034 * s * k),
              ell((x0, .045 * s, .032 * s), (.032 * s * k, .038 * s, .031 * s)),
              cone((x0, .0, .055 * s), (x1, -.115 * s, .028 * s), .034 * s * k, .026 * s, ((0, 0, 1), 1.15)),
              cone((x1 - sg * .024 * s * k, -.11 * s, .022 * s), (x1 + sg * .026 * s * k, -.092 * s, .021 * s), .022 * s, .020 * s)]
        for i in range(5):
            t = (i - 1.6) * .0155 * s * k * sg
            r = (.0135 if i == 0 else .0095) * s
            it.append((cone((x1 + t * .95, -.125 * s, .020 * s), (x1 + t * 1.08, (-.178 + .011 * i) * s, r), r * 1.1, r), .006 if bare else .02))
        g = blend(it, .018 * s)
        self.f["foot" + sd] = f = lambda p: np.maximum(g(p) - grow, np.maximum(.002 - p[:, 2], p[:, 2] - .112 * s))
        self.sculpt("foot" + sd, f, (x0 - .09 * s, -.24 * s, -.02), (x0 + .11 * s, .11 * s, .14 * s), .0062, tris, mat, group="leg" + sd)

    def ray(self, field, o, d, off=0.):
        """First point outside a field along d, starting from inside at o."""
        g = self.f[field] if isinstance(field, str) else field
        o, d, t = vec(o), unit(d), .004
        for _ in range(70):
            t = max(.002, t - .75 * (float(g((o + d * t)[None])[0]) - off))
        return o + d * t

    def hand(self, sd, axis, r=.016, tris=560, mat="Skin", reach=.072):
        """Fist closed around a bar of radius r along axis (thumb end = +axis).
        Returns the grip centre."""
        S, s, sg = self.S, self.s, 1 if sd == "L" else -1
        k = .88 if self.fem else 1.
        wr = S["wr" + sd]
        F = unit(S["ht" + sd] - wr)
        A = unit(axis)
        Fp = F - (F @ A) * A
        Fp = unit(Fp) if np.linalg.norm(Fp) > .25 else frame(A, (sg, 0, 0))[1]
        N = np.cross(A, Fp)
        N = N if N[0] * -sg >= 0 else -N
        R = r + .0095 * s * k
        G = wr + F * reach * s * k + N * (R * .75)
        ring = lambda ph, z, q=1.: G + A * z + (-N * math.cos(math.radians(ph)) + Fp * math.sin(math.radians(ph))) * R * q
        it = [cone(wr - F * .03 * s, wr + F * .015 * s, .026 * s * k, .025 * s * k, (N, 1.2))]
        for i in range(4):
            z = (1.5 - i) * .0185 * s * k
            rf = (.0092, .0096, .0092, .0080)[i] * s * k
            it.append((cone(wr + F * .012 * s + A * z * .55, ring(15, z, 1.25), .017 * s * k, .0125 * s * k), .014))
            for a, b2 in ((15, 85), (85, 160), (160, 228)):
                it.append((cone(ring(a, z), ring(b2, z), rf, rf * .94), .0035))
        z = .030 * s * k
        it += [(cone(wr + F * .015 * s, ring(-60, z * .8, 1.35), .017 * s * k, .0135 * s * k), .014),
               (cone(ring(-60, z * .8, 1.35), ring(-125, z * .75, 1.25), .0125 * s * k, .0108 * s * k), .005),
               (cone(ring(-125, z * .75, 1.25), ring(-178, z * .45, 1.45), .0108 * s * k, .0092 * s * k), .005)]
        f = blend(it, .012)
        pts = np.array([wr - F * .03 * s, G])
        self.sculpt("hand" + sd, f, pts.min(0) - .085 * s, pts.max(0) + .085 * s, .0048, tris, mat, group="arm" + sd)
        return G

    def head(self, tris=2400, mat="Skin", hair="Hair", white=None, p=None, features=True):
        """Carved adult face. Coordinates are relative to the chin, scaled by head height."""
        q = dict(w=1., jaw=1., chin=1., brow=1., nose=1., nose_w=1., bend=0., cheek=1., hollow=0., lips=1., eye=1., ears=1., crease=0.)
        q.update(p or {})
        u = self.hh / .245
        at = lambda x, y, z: vec(x * u, (y + self.b["hunch"] * -.03) * u, self.chin + z * u)
        self.at, self.u = at, u
        w = q["w"]
        E = lambda x, y, z, a, b, c: ell(at(x, y, z), vec(a, b, c) * u)
        C = lambda a, b, ra, rb, f=None: cone(at(*a), at(*b), ra * u, rb * u, f)
        it = [E(0, .020, .153, .074 * w, .097, .087), E(0, -.022, .105, .062 * w, .070, .088),
              E(0, -.074, .019, .020 * q["chin"], .016, .017 * q["chin"])]
        cut = []
        for x in (1, -1):
            it += [C((x * .056 * q["jaw"], .012, .058), (x * .012, -.066, .017), .016, .016),
                   C((x * .058 * w, .010, .105), (x * .056 * q["jaw"], .010, .058), .016, .015),
                   (E(x * .046 * w, -.052, .092, .021 * q["cheek"], .021, .013), .014 * u),
                   (C((x * .046, -.064, .134), (x * .010, -.083, .128), .0085 * q["brow"], .0095 * q["brow"]), .009 * u),
                   (E(x * .0095 * q["nose_w"] + q["bend"], -.093, .079, .0085 * q["nose_w"], .011, .0075), .006 * u),
                   (E(x * .077 * w, .014, .104, .0075 * q["ears"], .018, .030), .005 * u)]
            cut += [E(x * .031, -.094, .113, .0195, .017, .0115)]
            if q["hollow"]:
                cut.append(E(x * .056, -.062, .066, .013 * q["hollow"], .024, .018))
            if q["crease"]:
                cut.append(C((x * .017, -.096, .078), (x * .031, -.084, .052), .0026 * q["crease"], .0022 * q["crease"]))
        nb = q["bend"]
        it += [(C((0, -.082, .126), (nb, -.097 * (.5 + .5 * q["nose"]), .103), .0068, .0082 * q["nose_w"]), .008 * u),
               (C((nb, -.097 * (.5 + .5 * q["nose"]), .103), (nb * .5, -.108 * (.6 + .4 * q["nose"]), .083), .0078 * q["nose_w"], .0095 * q["nose_w"]), .006 * u),
               (C((-.017, -.081, .0575), (.017, -.081, .0575), .0058 * q["lips"], .0058 * q["lips"]), .007 * u),
               (E(0, -.086, .0585, .014, .0062, .0050 * q["lips"]), .004 * u),
               (E(0, -.0855, .0475, .015, .0068, .0062 * q["lips"]), .004 * u)]
        base = carve(blend(it, .020 * u), cut, .007 * u)
        self.f_head = base
        f = lambda P: np.maximum(smin(base(P), self.f_neck(P), .016 * u), self.chin - .035 * u - P[:, 2])
        self.f["head"] = f
        self.sculpt("head", f, at(-.105, -.135, -.05), at(.105, .135, .262), .0048 * u, tris, mat, cyl=True)
        if not features:        # face fully hidden by a closed helmet
            return
        for x in (1, -1):
            n = "eye%d" % x
            e = q["eye"]
            c = at(x * .031, -.0705, .1125)
            if white:
                self.ball(n + "white", c, vec(.0150, .0125, .0098) * u * e, white, "head", 10, 7)
            self.ball(n + "iris", c + vec(0, -.0084 * u, 0), vec(.0056, .0050, .0060) * u * e, "InkRecess", "head", 8, 6)
            self.tube(n + "lid", [at(x * a, y, z) for a, y, z in ((.0175, -.0815, .1125), (.025, -.0855, .1205), (.034, -.0835, .1212), (.0455, -.0745, .1130))], .0021 * u, "InkRecess", "head", 5)
            if hair:
                self.tube(n + "brow", [at(x * a, y, z) for a, y, z in ((.011, -.0935, .1315), (.026, -.0885, .1395), (.040, -.0775, .1405), (.050, -.0660, .1345))], np.array([.0045, .0052, .0044, .0022]) * u * q["brow"], hair, "head", 6)
        self.tube("mouthline", [at(x, y, .0530) for x, y in ((-.0225, -.0800), (-.011, -.0895), (0, -.0922), (.011, -.0895), (.0225, -.0800))], .0016 * u, "InkRecess", "head", 5)

    # -- constructed parts
    def grid(self, name, P, mat, closed_u=False, closed_v=False, uv=None, **kw):
        """P[nu, nv, 3] quads; caps are the caller's job."""
        nu, nv = P.shape[:2]
        V = P.reshape(-1, 3)
        F, U = [], []
        if uv is None:
            du = np.linalg.norm(np.diff(P, axis=0, append=P[:1]), axis=2).mean(1)
            dv = np.linalg.norm(np.diff(P, axis=1, append=P[:, :1]), axis=2).mean(0)
            uu, vv = np.concatenate([[0], np.cumsum(du)]), np.concatenate([[0], np.cumsum(dv)])
        else:
            uu, vv = uv
        for i in range(nu if closed_u else nu - 1):
            for j in range(nv if closed_v else nv - 1):
                a, b = (i + 1) % nu, (j + 1) % nv
                F.append((i * nv + j, a * nv + j, a * nv + b, i * nv + b))
                U.append(((uu[i], vv[j]), (uu[i + 1], vv[j]), (uu[i + 1], vv[j + 1]), (uu[i], vv[j + 1])))
        if not closed_u and closed_v:
            c = P.mean(1)
            for i, rev in ((0, False), (nu - 1, True)):
                f = [i * nv + j for j in range(nv)]
                o = P[i] - c[i]
                e1 = unit(o[0]); e2 = unit(np.cross(unit(np.cross(o[0], o[max(1, nv // 4)])), e1))
                q = [(float(v @ e1), float(v @ e2)) for v in o]
                F.append(f[::-1] if rev else f); U.append(q[::-1] if rev else q)
        self.add(name, V, F, mat, uv=U, **kw)

    def surface_ring(self, field, o, n, count, ref=(0, -1, 0), span=None, rmax=.5, shift=0., off=0.):
        """Trace a closed ring (or an arc of span degrees centred on ref) on a field,
        in the plane through o with normal n."""
        n = unit(n)
        e1 = unit(vec(ref) - (vec(ref) @ n) * n)
        e2 = np.cross(n, e1)
        if span is None:
            th = np.linspace(0, 2 * np.pi, count, endpoint=False)
        else:
            th = np.radians(np.linspace(-span / 2, span / 2, count))
        D = np.cos(th)[:, None] * e1 + np.sin(th)[:, None] * e2
        c = vec(o) + n * shift
        g = self.f[field] if isinstance(field, str) else field
        r = np.full(count, float(rmax))
        for _ in range(60):
            r = np.maximum(.004, r - .7 * (g(c + D * r[:, None]) - off))
        return c + D * r[:, None], D

    def band(self, name, field, o, n, width, thick, mat, off=.002, count=28, rows=3, span=None,
             ref=(0, -1, 0), bulge=0., ink=.004, rmax=.5, flare=0., **kw):
        """Fitted belt, strap, cuff or plate: rows across follow the surface. ink > 0
        lays a slightly wider ink strip underneath as the drawn outline."""
        if ink and "InkRecess" not in mat:
            self.band(name + "-ink", field, o, n, width + 2 * ink, max(.0015, thick * .45), "InkRecess", off, count, 2,
                      None if span is None else span + 4, ref, 0, 0, rmax, flare, **kw)
        lo, hi = [], []
        for i in range(rows):
            t = 2 * i / (rows - 1) - 1
            P, D = self.surface_ring(field, o, n, count, ref, span, rmax, t * width / 2, off)
            if span is None:
                P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
            lo.append(P - D * .003)
            hi.append(P + D * (thick + bulge * (1 - t * t) + flare * (t + 1) / 2))
        Q = np.stack(lo + hi[::-1], 1)
        Q[..., 2] = np.maximum(Q[..., 2], .0005)        # straps under a sole stay above ground
        self.grid(name, Q, mat, closed_u=span is None, closed_v=True, **kw)

    def pteruges(self, name, mat, z, length, n, off=.02, thick=.005, fill=.94, flare=.03, rows=4, span=(0, 360), ink=True, split=.14, taper=1., field="body"):
        """Hanging strips around the hips (pteruges, kilt panels), weighted with the legs."""
        g = self.f[field]
        for i in range(n):
            a = math.radians(span[0] + (span[1] - span[0]) * (i + .5) / n)
            half = math.radians((span[1] - span[0]) / n / 2) * fill
            P = []
            for u in (-1, 0, 1):
                col = []
                for j in range(rows):
                    t = j / (rows - 1)
                    b = a + u * half * (1 - (1 - taper) * t)
                    d = vec(math.sin(b), -math.cos(b), 0)
                    q = self.ray(g, (0, .01, max(z - .02, self.S["hips"] - .03)), d, off)
                    zz = z - t * length * (1 if u else 1.03)
                    if t > .3:
                        m = self.ray("body", (0, .01, max(zz, self.S["hips"] - .10 * self.s)), d, off)
                        if np.linalg.norm(m[:2]) > np.linalg.norm(q[:2]):
                            q = m
                    q = q + d * (flare * t + (.004 if u == 0 else 0))
                    col.append((q[0], q[1], zz))
                P.append(col)
            P = np.array(P)
            nrm = vec(math.sin(a), -math.cos(a), 0)
            self.plate("%s%d" % (name, i), P, thick, mat, normal=nrm, group="leg", split=split)
            if ink:
                self.tube("%sink%d" % (name, i), P[1] + nrm * (thick + .0005), .0026, "InkRecess", sides=3, group="leg", split=split)

    def cape(self, name, mat, rows, thick=.008, ink=0, top=.10):
        """Cloak slab from a point grid rows[across][down]. Weights run from the
        shoulders into the cape bone over the first top metres."""
        P = np.array(rows, float)
        z0 = P[:, 0, 2].max()
        def w(V):
            W = self.weights(V, "torso")
            k = ss(z0 - V[:, 2], .02, .02 + top)[:, None]
            C = np.zeros_like(W); C[:, JI["cape"]] = 1
            return W * (1 - k) + C * k
        self.plate(name, P, thick, mat, normal=(0, 1, 0), bone=w)
        for i in range(1, len(P) - 1, ink) if ink else ():
            self.tube("%sfold%d" % (name, i), P[i] + (0, thick + .001, 0), .0035, "InkRecess", sides=3, bone=w)

    def tube(self, name, pts, r, mat, bone="auto", sides=6, closed=False, flat=1., ref=(0, 0, 1), **kw):
        P = np.array(pts, float)
        n = len(P)
        r = np.broadcast_to(r, (n,))
        t = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)
        e1 = None
        R = []
        for i in range(n):
            a = unit(t[i])
            if e1 is None:
                e1 = frame(a, ref)[0]
            e1 = unit(e1 - (e1 @ a) * a)
            e2 = np.cross(a, e1)
            th = np.arange(sides) * 2 * np.pi / sides
            R.append(P[i] + r[i] * (np.cos(th)[:, None] * e1 + flat * np.sin(th)[:, None] * e2))
        self.grid(name, np.array(R), mat, closed_u=closed, closed_v=True, bone=bone, **kw)

    def ball(self, name, c, r, mat, bone="auto", seg=8, rings=5, **kw):
        c = vec(c); r = np.broadcast_to(r, (3,))
        V = [c + (0, 0, r[2])]
        for i in range(1, rings):
            a = math.pi * i / rings
            V += [c + r * (math.sin(a) * math.cos(2 * math.pi * j / seg), math.sin(a) * math.sin(2 * math.pi * j / seg), math.cos(a)) for j in range(seg)]
        V.append(c - (0, 0, r[2]))
        F = [(0, 1 + j, 1 + (j + 1) % seg) for j in range(seg)]
        for i in range(rings - 2):
            F += [(1 + i * seg + j, 1 + (i + 1) * seg + j, 1 + (i + 1) * seg + (j + 1) % seg, 1 + i * seg + (j + 1) % seg) for j in range(seg)]
        e, k = len(V) - 1, 1 + (rings - 2) * seg
        F += [(e, k + (j + 1) % seg, k + j) for j in range(seg)]
        self.add(name, V, F, mat, bone=bone, **kw)

    def box(self, name, c, size, mat, bone="auto", axes=None, bevel=.0025, **kw):
        """Box with hard chamfers. axes: rows are the local x, y, z directions."""
        h = vec(size) / 2
        b = min(bevel, h.min() * .45)
        M = np.eye(3) if axes is None else np.array(axes, float)
        V, key = [], {}
        sg = [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        for q in sg:
            for a in range(3):
                v = h - b; v[a] = h[a]
                key[q, a] = len(V); V.append(vec(c) + (v * q) @ M)
        F = [[key[q, 0], key[q, 1], key[q, 2]] for q in sg]
        for a in range(3):
            i, j = [k for k in range(3) if k != a]
            for s1 in (-1, 1):
                loop = []
                for d in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    q = [0, 0, 0]; q[a] = s1; q[i], q[j] = d
                    loop.append(key[tuple(q), a])
                F.append(loop)
                for s2 in (-1, 1):
                    q = [0, 0, 0]; q[i], q[j] = s1, s2
                    lo2, hi2 = list(q), list(q); lo2[a] = -1; hi2[a] = 1
                    F.append([key[tuple(lo2), i], key[tuple(hi2), i], key[tuple(hi2), j], key[tuple(lo2), j]])
        V = np.array(V)
        for k, f in enumerate(F):
            m = V[f].mean(0) - vec(c)
            if np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]) @ m < 0:
                F[k] = f[::-1]
        self.add(name, V, F, mat, bone=bone, **kw)

    def revolve(self, name, o, axis, prof, mat, seg=24, scale=(1, 1), span=None, ref=(0, -1, 0), bone="auto", wave=None, **kw):
        """Revolve a closed profile [(radius, height), ...]; span in degrees leaves an arc."""
        a = unit(axis)
        e1 = unit(vec(ref) - (vec(ref) @ a) * a)
        e2 = np.cross(a, e1)
        th = np.linspace(0, 2 * np.pi, seg, endpoint=False) if span is None else np.radians(np.linspace(-span / 2, span / 2, seg))
        P = np.array([[vec(o) + (e1 * math.cos(t) * scale[0] + e2 * math.sin(t) * scale[1]) * r * (1 + (wave(t, r, z) if wave else 0)) + a * z
                       for r, z in prof] for t in th])
        self.grid(name, P, mat, closed_u=span is None, closed_v=True, bone=bone, **kw)

    def plate(self, name, P, thick, mat, normal=None, **kw):
        """Thicken a point grid P[nu, nv, 3] into a closed slab."""
        P = np.asarray(P, float)
        du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1)
        N = np.cross(du, dv)
        N /= np.maximum(1e-12, np.linalg.norm(N, axis=2, keepdims=True))
        if normal is not None and (N.sum((0, 1)) @ vec(normal)) < 0:
            N = -N
        nu, nv = P.shape[:2]
        V = np.concatenate([P.reshape(-1, 3), (P + N * thick).reshape(-1, 3)])
        k = nu * nv
        I = lambda i, j: i * nv + j
        ul = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1))])
        vl = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2).mean(0))])
        F, U = [], []
        for i in range(nu - 1):
            for j in range(nv - 1):
                q = [I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)]
                t = [(ul[i], vl[j]), (ul[i + 1], vl[j]), (ul[i + 1], vl[j + 1]), (ul[i], vl[j + 1])]
                F += [[x + k for x in q], q[::-1]]; U += [t, t[::-1]]
        rim = [(i, 0) for i in range(nu)] + [(nu - 1, j) for j in range(1, nv)] + [(i, nv - 1) for i in range(nu - 2, -1, -1)] + [(0, j) for j in range(nv - 2, 0, -1)]
        for a, b in zip(rim, rim[1:] + rim[:1]):
            F.append([I(*a), I(*b), I(*b) + k, I(*a) + k])
            l = float(np.linalg.norm(P[a] - P[b]))
            U.append([(0, 0), (l, 0), (l, thick), (0, thick)])
        self.add(name, V, F, mat, uv=U, **kw)

    def prism(self, name, outline, o, ex, ey, thick, mat, edge=None, **kw):
        """Extrude a star-shaped 2D outline, centred on its plane; edge scales the rim
        of both faces (a ground blade when small)."""
        Q = np.array(outline, float)
        ex, ey = unit(ex), unit(ey)
        ez = np.cross(ex, ey)
        c = Q.mean(0)
        at = lambda q, z: vec(o) + q[:, :1] * ex + q[:, 1:] * ey + ez * z
        n = len(Q)
        rows = [at(Q, -thick / 2), at(Q, thick / 2)]
        if edge is not None:
            I = c + (Q - c) * edge
            rows = [at(I, -thick / 2), at(Q, 0), at(I, thick / 2)]
        V = np.concatenate(rows + [at(c[None], -thick / 2), at(c[None], thick / 2)])
        F = []
        for k in range(len(rows) - 1):
            F += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
        b, t = len(rows) * n, len(rows) * n + 1
        F += [(b, (i + 1) % n, i) for i in range(n)] + [(t, (len(rows) - 1) * n + i, (len(rows) - 1) * n + (i + 1) % n) for i in range(n)]
        self.add(name, V, F, mat, **kw)

    # -- output
    def finish(self):
        spec = self.spec
        for p in self.parts:
            if p["volume"] <= 0 or not len(p["T"]):
                raise RuntimeError("empty part " + p["name"])
        missing = [m for m in self.slots if not any(p["slot"] == m for p in self.parts)]
        if missing:
            raise RuntimeError("unused material slots %s" % missing)
        scene = bpy.context.scene
        off = np.cumsum([0] + [len(p["V"]) for p in self.parts])
        V = np.concatenate([p["V"] for p in self.parts])
        T = np.concatenate([p["T"] + o for p, o in zip(self.parts, off)])
        W = np.concatenate([p["W"] for p in self.parts])
        UV = np.concatenate([p["UV"] for p in self.parts])
        mi = np.concatenate([np.full(len(p["T"]), self.slots.index(p["slot"])) for p in self.parts])
        nf = {f.replace("_1024", "_normal_512") for f in (self.slotdef[m].get("base_color_texture") for m in self.slots) if f}
        face_budget = any(d.get("pbr") in ("face_skin", "face_lips", "face_iris") for d in (self.slotdef[m] for m in self.slots))
        NORMAL_CAP[0] = min(43500 if face_budget else 62000, 184000 // max(1, sum(os.path.exists(os.path.join(ROOT, f)) for f in nf)))
        me = bpy.data.meshes.new("BODY_" + self.id)
        me.from_pydata(V.tolist(), [], T.tolist())
        me.uv_layers.new(name="UVMap").data.foreach_set("uv", UV.reshape(-1).astype(np.float32))
        for m in self.slots:
            me.materials.append(material(self.slotdef[m]))
        me.polygons.foreach_set("material_index", mi.astype(np.int32))
        me.polygons.foreach_set("use_smooth", np.ones(len(T), bool))
        me.set_sharp_from_angle(angle=math.radians(46))
        # noisy fur and hair sculpts shade smooth; the relief comes from form and normal map
        soft = np.concatenate([np.full(len(p["V"]), p["soft"]) for p in self.parts])
        sh = me.attributes.get("sharp_edge")
        if sh and soft.any():
            ev = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get("vertices", ev)
            v = np.empty(len(me.edges), bool); sh.data.foreach_get("value", v)
            v &= ~soft[ev.reshape(-1, 2)].all(1)
            sh.data.foreach_set("value", v)
        me.update()
        if me.validate(verbose=True):
            raise RuntimeError("mesh.validate changed the mesh")
        ob = bpy.data.objects.new("BODY_" + self.id, me)
        scene.collection.objects.link(ob)
        src, out = os.path.join(ROOT, spec["outputs"]["unrigged"]), os.path.join(ROOT, spec["outputs"]["rigged"])
        opts = dict(export_format="GLB", use_selection=True, export_apply=False, export_animations=False,
                    export_cameras=False, export_lights=False, export_image_format="AUTO", export_yup=True)
        select(ob)
        bpy.ops.export_scene.gltf(filepath=src, export_skins=False, **opts)
        ad = bpy.data.armatures.new("RIG_" + self.id)
        arm = bpy.data.objects.new("RIG_" + self.id, ad)
        scene.collection.objects.link(arm)
        select(arm)
        bpy.ops.object.mode_set(mode="EDIT")
        eb = {}
        for n, h, t, par in self.bones:
            b = eb[n] = ad.edit_bones.new(n)
            b.head, b.tail, b.use_connect = h, t, False
            if par:
                b.parent = eb[par]
        bpy.ops.object.mode_set(mode="OBJECT")
        for j, n in enumerate(JOINTS):
            g = ob.vertex_groups.new(name=n)
            for i in np.nonzero(W[:, j])[0]:
                g.add([int(i)], float(W[i, j]), "REPLACE")
        ob.parent = arm
        ob.modifiers.new("Armature", "ARMATURE").object = arm
        select(arm, ob)
        bpy.ops.export_scene.gltf(filepath=out, export_skins=True, export_def_bones=False, export_rest_position_armature=True,
                                  export_influence_nb=4, **opts)
        rep = audit(self.id)
        multi = (W > 0).sum(1)
        rep["weights"].update(source_vertices=len(V), blended_vertices=int((multi > 1).sum()))
        rep["parts"] = {p["name"]: len(p["T"]) for p in self.parts}
        # 1.0 = motif printed at the brief's tile_world_m; per textured slot, area-weighted percentiles
        rep["uv_scale"] = {}
        for m in self.slots:
            tile = self.tiles.get(self.slotdef[m].get("base_color_texture"))
            if tile:
                q = mi == self.slots.index(m)
                a, b, c = (V[T[q][:, i]] for i in range(3))
                A = np.linalg.norm(np.cross(b - a, c - a), axis=1)
                d1, d2 = UV[q][:, 1] - UV[q][:, 0], UV[q][:, 2] - UV[q][:, 0]
                r = np.sqrt(A / np.maximum(1e-12, np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) * tile * tile))
                o = np.argsort(r); cs = np.cumsum(A[o]) / A.sum()
                rep["uv_scale"][m] = [round(float(r[o][np.searchsorted(cs, t)]), 2) for t in (.05, .5, .95)]
        rep["open_parts"] = [p["name"] for p in self.parts if not p["closed"]]
        rep["edge_defects"] = {p["name"]: dict(boundary=p["holes"], shared_by_3_or_more=p["multi"]) for p in self.parts if p["holes"] or p["multi"]}
        rep["doubled_faces_removed"] = {p["name"]: p["doubled"] for p in self.parts if p["doubled"]}
        rep["hidden_triangles_removed"] = {p["name"]: p["culled"] for p in self.parts if p["culled"]}
        return rep


def _cast_face_detail(self, iris="brown", fullness=1.0, width=.98):
    """t50 opt-in face v2 for any Cast created from a brief: upgrades Skin/Lips and adds
    Iris/Cornea/Lid/Crease/Eyelash/Brow, then sculpts real eyeballs, lids, lashes, brows and
    separate upper/lower lips. Call AFTER c.head(..., features=False). The six new slots are
    written back to the active runtime brief so finish()/audit() agree. Returns the new slots."""
    global BRIEF
    new = apply_face_materials(self.spec["materials"], iris=iris)
    self.spec["materials"] = new
    self.slots = [m["slot"] for m in new]; self.slotdef = {m["slot"]: m for m in new}
    data = json.load(open(BRIEF)); cc = next(x for x in data["characters"] if x["id"] == self.id); cc["materials"] = new
    path = os.path.join(TMP, "face_v2_brief_%s.json" % self.id); os.makedirs(TMP, exist_ok=True)
    json.dump(data, open(path, "w")); BRIEF = path
    for f in ("__face_skin_donor__", "__face_lips_donor__", "__face_iris_donor__"): self.tiles[f] = 1.0
    from immersive_cast_slave import eyes_jennifer, lips as donor_lips
    eyes_jennifer(self); donor_lips(self, fullness=fullness, width=width)
    return [m["slot"] for m in new]


Cast.face_detail = _cast_face_detail


def select(*obs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]


def slopes(im):
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(-1, 4)[:, :2] * 2 - 1


def texture(path, cap, data=False, size=512):
    """512 px JPEG copy at the best quality under cap bytes. Returns the image, its linear
    mean colour and, for normal maps, the share of the relief slope that survived.
    (256 px normals kept only 16-39% of the slope, so normals stay at 512 px.)"""
    os.makedirs(TMP, exist_ok=True)
    out = os.path.join(TMP, os.path.basename(path).replace("_1024", "").replace("_512", "") if not data else os.path.basename(path).replace("_512", ""))
    im = bpy.data.images.load(os.path.join(ROOT, path))
    if data:
        im.colorspace_settings.name = "Non-Color"
    px = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(px)
    c = px.reshape(-1, 4)[:, :3]
    mean = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).mean(0)
    im.scale(size, size)
    ref = slopes(im) if data else None
    im.file_format = "JPEG"
    for q in range(90, 20, -2):
        im.save(filepath=out, quality=q)
        if os.path.getsize(out) <= cap:
            break
    bpy.data.images.remove(im)
    new = bpy.data.images.load(out)
    if data:
        new.colorspace_settings.name = "Non-Color"
        got = slopes(new)
        mean = float((ref * got).sum() / (ref * ref).sum())
        print("NORMAL", os.path.basename(out), "quality", q, "bytes", os.path.getsize(out), "slope kept %.2f" % mean)
    return new, mean


_TEX = {}
NORMAL_CAP = [60000]        # set per character by finish(): 184 kB shared by its normal maps


FACE_DIR = "public/textures/immersive-cast/faces/"


def _face_tex(name, cap, data=False):
    k = ("face-donor", name, cap, data)
    if k not in _TEX:
        _TEX[k] = texture(FACE_DIR + name, cap, data, 512)
    return _TEX[k]


def face_material(d):
    """GIMP t49 donor maps on real material slots. Kept separate from the painted flat slots so
    the original kit/material() path and every older caller remain byte-compatible."""
    kind = d.get("pbr")
    m = bpy.data.materials.new(d["slot"]); m.use_nodes = True; m.use_backface_culling = True
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Metallic"].default_value = float(d.get("metallic", 0.0))
    b.inputs["Roughness"].default_value = float(d.get("roughness", .46))
    if kind == "face_skin":
        im, mean = _face_tex("ic_face_skin_detail_512.jpg", int(d.get("color_cap", 22000)), False)
        want = lin(d["srgb"]); k = np.clip(want / np.maximum(mean, 1e-5), 0, 3.0)
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = im; t.interpolation = "Cubic"
        x = nt.nodes.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1
        x.inputs[7].default_value = (*k, 1)
        nt.links.new(t.outputs["Color"], x.inputs[6]); nt.links.new(x.outputs[2], b.inputs["Base Color"])
        _, slope = _face_tex("ic_face_skin_normal_512.jpg", int(d.get("normal_cap", 22000)), True)
        tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = _face_tex("ic_face_skin_normal_512.jpg", int(d.get("normal_cap", 22000)), True)[0]
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = float(d.get("normal_strength", 1.30))
        nt.links.new(tn.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    elif kind == "face_lips":
        im, mean = _face_tex("ic_face_lips_color_512.jpg", int(d.get("color_cap", 18000)), False)
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = im; t.interpolation = "Cubic"; t.extension = "EXTEND"
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
        tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = _face_tex("ic_face_lips_normal_512.jpg", int(d.get("normal_cap", 18000)), True)[0]
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = float(d.get("normal_strength", 1.15))
        nt.links.new(tn.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    elif kind == "face_iris":
        col = d.get("iris_color", "bluegrey")
        if col not in ("bluegrey", "brown", "green"): col = "bluegrey"
        im, mean = _face_tex("ic_face_iris_%s_512.jpg" % col, int(d.get("cap", 28000)), False)
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = im; t.interpolation = "Cubic"; t.extension = "EXTEND"
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if "Specular IOR Level" in b.inputs: b.inputs["Specular IOR Level"].default_value = float(d.get("specular", .52))
    if "Coat Weight" in b.inputs and d.get("coat", 0) > 0: b.inputs["Coat Weight"].default_value = float(d["coat"])
    if float(d.get("alpha", 1.0)) < 1.0:
        b.inputs["Alpha"].default_value = float(d["alpha"]); m.use_backface_culling = False
        for attr, val in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
            try: setattr(m, attr, val)
            except Exception: pass
    return m


def apply_face_materials(defs, iris="brown", skin_tint=None, lip_tint=None):
    """Opt-in v2 palette: upgrade Skin/Lips in place and add the six eye/brow/lid slots.
    Existing flat slot names and all other materials are preserved. Call on the list that is
    written into the brief before Cast(...) so the audit sees the same slots as the exporter."""
    out = [dict(d) for d in defs]; by = {}
    for d in out:
        suffix = d["slot"].rsplit("-", 1)[-1]; by[suffix] = d
        if suffix == "Skin":
            if skin_tint: d["srgb"] = skin_tint
            d.update(pbr="face_skin", base_color_texture="__face_skin_donor__", roughness=.48, normal_strength=1.30)
        elif suffix == "Lips":
            d.update(pbr="face_lips", base_color_texture="__face_lips_donor__", roughness=.43, normal_strength=1.15, specular=.55, coat=.10)
            if lip_tint: d["lip_tint"] = lip_tint
    pre = out[0]["slot"].rsplit("-", 1)[0]
    skin = next((d for d in out if d["slot"].endswith("-Skin")), dict(srgb="#C6A78F"))
    skc = skin["srgb"]
    add = [dict(slot=pre + "-Iris", srgb="#6F7C88", metallic=0.0, roughness=.18, coat=.22, specular=.55, use="t49 donor iris card: radial iris pigment, limbus and pupil on a real corneal cap", pbr="face_iris", iris_color=iris, base_color_texture="__face_iris_donor__"),
           dict(slot=pre + "-Cornea", srgb="#FFFFFF", metallic=0.0, roughness=.035, use="Clear glossy corneal dome over iris cap", alpha=.085),
           dict(slot=pre + "-Lid", srgb="#D9B9A2", metallic=0.0, roughness=.48, use="Sculpted upper/lower eyelid shelves and margin rolls, t49 skin detail tinted to eyelid", pbr="face_skin", base_color_texture="__face_skin_donor__", normal_strength=1.1),
           dict(slot=pre + "-Crease", srgb="#5E382E", metallic=0.0, roughness=.58, use="Upper-lid crease fold"),
           dict(slot=pre + "-Eyelash", srgb="#1B1310", metallic=0.0, roughness=.46, use="Lash line and individual tapered upper/lower lashes"),
           dict(slot=pre + "-Brow", srgb="#4A3324", metallic=0.0, roughness=.52, use="Shaped tapered eyebrow ridge")]
    if "EyeWhite" not in by:
        add.insert(0, dict(slot=pre + "-EyeWhite", srgb="#E6DDD2", metallic=0.0, roughness=.24, use="Warm off-white sclera of the modelled eyeball"))
    if "Lips" not in by:
        add.insert(0, dict(slot=pre + "-Lips", srgb="#9A5A52", metallic=0.0, roughness=.43, normal_strength=1.15, use="t49 vermilion donor card on the modelled separate upper/lower lip volume", pbr="face_lips", base_color_texture="__face_lips_donor__"))
    for d in add:
        if d["slot"].rsplit("-", 1)[-1] not in by:
            out.append(d); by[d["slot"].rsplit("-", 1)[-1]] = d
    return out


def _detach_flat_material(): pass


def material(d):
    if str(d.get("pbr", "")).startswith("face_"):
        return face_material(d)
    m = bpy.data.materials.new(d["slot"])
    m.use_nodes = True
    m.use_backface_culling = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    want = lin(d["srgb"])
    b.inputs["Metallic"].default_value = d["metallic"]
    b.inputs["Roughness"].default_value = d["roughness"]
    b.inputs["Base Color"].default_value = (*want, 1)
    if d.get("emission_srgb"):
        b.inputs["Emission Color"].default_value = (*lin(d["emission_srgb"]), 1)
        b.inputs["Emission Strength"].default_value = d["emission_strength"]
    f = d.get("base_color_texture")
    if f:
        if f not in _TEX:
            _TEX[f] = texture(f, 40000 if "skin_hatch" in f else 52000)
        im, mean = _TEX[f]
        k = want if "skin_hatch" in f else np.minimum(1, want / mean)
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = im
        x = nt.nodes.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"
        x.inputs[0].default_value = 1
        x.inputs[7].default_value = (*k, 1)
        nt.links.new(t.outputs["Color"], x.inputs[6])
        nt.links.new(x.outputs[2], b.inputs["Base Color"])
        nf = f.replace("_1024", "_normal_512")
        if os.path.exists(os.path.join(ROOT, nf)):
            if nf not in _TEX:
                _TEX[nf] = texture(nf, NORMAL_CAP[0], True)
            t = nt.nodes.new("ShaderNodeTexImage"); t.image = _TEX[nf][0]
            nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = round(min(1.6, .9 / _TEX[nf][1]), 3)
            nt.links.new(t.outputs["Color"], nm.inputs["Color"])
            nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    if float(d.get("alpha", 1.0)) < 1.0:
        b.inputs["Alpha"].default_value = float(d["alpha"]); m.use_backface_culling = False
        for attr, val in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
            try: setattr(m, attr, val)
            except Exception: pass
    return m


# ---------------------------------------------------------------- audit from the files
def read_glb(path):
    d = open(path, "rb").read()
    n = struct.unpack("<I", d[12:16])[0]
    return d, json.loads(d[20:20 + n]), d[28 + n:]


def accessor(j, blob, i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]
    dt = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a["componentType"]]
    k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
    return np.frombuffer(blob, dt, a["count"] * k, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, k)


def audit(cid):
    """Every number comes from the exported GLBs. "failures" lists contract breaks."""
    spec = next(c for c in json.load(open(BRIEF))["characters"] if c["id"] == cid)
    out = {}
    for kind in ("rigged", "unrigged"):
        path = os.path.join(ROOT, spec["outputs"][kind])
        d, j, blob = read_glb(path)
        pr = j["meshes"][0]["primitives"]
        P = [accessor(j, blob, p["attributes"]["POSITION"]) for p in pr]
        N = [accessor(j, blob, p["attributes"]["NORMAL"]) for p in pr]
        I = [accessor(j, blob, p["indices"]).reshape(-1, 3).astype(int) for p in pr]
        allp = np.concatenate(P)
        area = np.concatenate([np.linalg.norm(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), axis=1) / 2 for p, i in zip(P, I)])
        face = np.concatenate([np.einsum("ij,ij->i", np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), n[i].sum(1)) for p, n, i in zip(P, N, I)])
        out[kind] = dict(path=spec["outputs"][kind], bytes=len(d), md5=hashlib.md5(d).hexdigest(), sha256=hashlib.sha256(d).hexdigest(),
                         triangles=int(sum(len(i) for i in I)), vertices=int(len(allp)), primitives=len(pr), meshes=len(j["meshes"]),
                         skins=len(j.get("skins", [])), animations=len(j.get("animations", [])), cameras=len(j.get("cameras", [])),
                         lights="KHR_lights_punctual" in j.get("extensionsUsed", []),
                         bbox_min=[round(float(x), 4) for x in allp.min(0)], bbox_max=[round(float(x), 4) for x in allp.max(0)],
                         materials=[j["materials"][p["material"]]["name"] for p in pr],
                         images=[dict(name=i.get("name"), mime=i["mimeType"], bytes=j["bufferViews"][i["bufferView"]]["byteLength"]) for i in j.get("images", [])],
                         degenerate_triangles=int((area < 1e-10).sum()), bad_normals=int(sum((np.abs(np.linalg.norm(n, axis=1) - 1) > .01).sum() for n in N)),
                         normals_against_face=int((face < 0).sum()), unreferenced_vertices=int(sum(len(p) - len(np.unique(i)) for p, i in zip(P, I))),
                         uv_primitives=sum("TEXCOORD_0" in p["attributes"] for p in pr))
        if kind == "rigged":
            js = [j["nodes"][n]["name"] for n in j["skins"][0]["joints"]] if j.get("skins") else []
            w = np.concatenate([accessor(j, blob, p["attributes"]["WEIGHTS_0"]) for p in pr]).astype(float)
            if w.max() > 1.5:
                w /= 255 if w.max() <= 255 else 65535
            out["joints"] = js
            out["weights"] = dict(max_influences=int((w > 0).sum(1).max()), unweighted=int((w.sum(1) < .5).sum()),
                                  worst_sum_error=float(np.abs(w.sum(1) - 1).max()), second_set=any("WEIGHTS_1" in p["attributes"] for p in pr))
    r = out["rigged"]
    tex = sum(i["bytes"] for i in r["images"])
    out["texture_bytes"] = tex
    checks = {"1 mesh and 1 skin": r["meshes"] == 1 and r["skins"] == 1, "19 joints": sorted(out["joints"]) == sorted(JOINTS),
              "at least 11 primitives": r["primitives"] >= 11, "every slot exported": sorted(r["materials"]) == sorted(m["slot"] for m in spec["materials"]),
              "12000-18000 triangles": 12000 <= r["triangles"] <= 18000, "250 kB-1.5 MB": 250000 < r["bytes"] <= 1500000,
              "textures at most 450 kB": tex <= 450000, "no clips, cameras, lights": not (r["animations"] or r["cameras"] or r["lights"]),
              "lowest point at 0 (5 mm)": abs(r["bbox_min"][1]) <= .005, "bbox height (20 mm)": abs(r["bbox_max"][1] - spec["bbox_height_m"]) <= .02,
              "weights": out["weights"]["unweighted"] == 0 and out["weights"]["worst_sum_error"] < .01 and not out["weights"]["second_set"],
              "clean triangles and normals": r["degenerate_triangles"] == r["bad_normals"] == r["unreferenced_vertices"] == 0,
              "uvs everywhere": r["uv_primitives"] == r["primitives"], "unrigged has no skin": out["unrigged"]["skins"] == 0}
    out["checks"] = checks
    out["failures"] = [k for k, v in checks.items() if not v]
    return out


# ---------------------------------------------------------------- preview
POSES = {
    "stride and guard": [("spine", "x", -.10), ("chest", "z", .25), ("thighL", "x", -.85), ("shinL", "x", .75), ("thighR", "x", .45), ("shinR", "x", .55),
                         ("upperArmR", "x", -1.1), ("foreArmR", "x", -.7), ("upperArmL", "x", -.7), ("foreArmL", "x", -.5)],
    "deep bend": [("pelvis", "x", .15), ("spine", "x", .35), ("chest", "x", .25), ("head", "x", -.3), ("thighL", "x", -1.45), ("shinL", "x", 1.7),
                  ("thighR", "x", -.55), ("shinR", "x", 1.35), ("upperArmR", "y", 1.25), ("foreArmR", "x", -1.2), ("upperArmL", "y", -.9), ("foreArmL", "x", -.9)],
}


def pose(arm, moves):
    from mathutils import Matrix
    for pb in arm.pose.bones:
        pb.matrix_basis = Matrix()
    bpy.context.view_layer.update()
    for n, ax, ang in moves:
        pb = arm.pose.bones[n]
        h = pb.head.copy()
        pb.matrix = Matrix.Translation(h) @ Matrix.Rotation(ang, 4, ax.upper()) @ Matrix.Translation(-h) @ pb.matrix
        bpy.context.view_layer.update()


def deform_report(cid):
    """Edge stretch under the preview poses, measured on the re-imported rigged GLB."""
    spec = next(c for c in json.load(open(BRIEF))["characters"] if c["id"] == cid)
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, spec["outputs"]["rigged"]))
    arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    ob = next(o for o in bpy.context.scene.objects if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers))
    me = ob.data
    E = np.array([e.vertices[:] for e in me.edges])
    F = np.array([p.vertices[:] for p in me.polygons])
    mat = np.array([p.material_index for p in me.polygons])
    names = {g.index: g.name for g in ob.vertex_groups}
    vm = {}
    for p in me.polygons:
        for v in p.vertices:
            vm[v] = me.materials[p.material_index].name.split("-")[-1]
    dom = [names[max(v.groups, key=lambda g: g.weight).group] + "/" + vm.get(v.index, "?") for v in me.vertices]
    def coords():
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m = ev.to_mesh()
        a = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get("co", a); ev.to_mesh_clear()
        return a.reshape(-1, 3).astype(float)
    pose(arm, [])
    A = coords()
    la = np.linalg.norm(A[E[:, 0]] - A[E[:, 1]], axis=1)
    ar = lambda P: np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2
    a0 = ar(A)
    out = {}
    for n, moves in POSES.items():
        pose(arm, moves)
        B = coords()
        r = np.linalg.norm(B[E[:, 0]] - B[E[:, 1]], axis=1) / np.maximum(la, 1e-9)
        big = la > .006
        bad = np.nonzero(big & (r > 2))[0]
        where = {}
        for e in bad:
            k = dom[E[e, 0]]; where[k] = where.get(k, 0) + 1
        q = ar(B) / np.maximum(a0, 1e-12)
        out[n] = dict(edges=int(big.sum()), p99_stretch=round(float(np.percentile(r[big], 99)), 3), max_stretch=round(float(r[big].max()), 3),
                      min_ratio=round(float(r[big].min()), 3), edges_over_2x=where, triangles_under_10pct_area=int(((q < .1) & (a0 > 2e-5)).sum()))
    return out


def render_preview(cid, size=(620, 880), samples=48, out=None):
    """Front, side, back, face and two bent poses, all from the re-imported rigged GLB."""
    from mathutils import Vector
    spec = next(c for c in json.load(open(BRIEF))["characters"] if c["id"] == cid)
    out = out or os.path.join(ROOT, spec["outputs"]["preview"])
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, spec["outputs"]["rigged"]))
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == "ARMATURE")
    for o in list(sc.objects):
        if o.type == "MESH" and not any(m.type == "ARMATURE" for m in o.modifiers):
            bpy.data.objects.remove(o)      # importer's bone-shape helper
    world = sc.world = bpy.data.worlds.new("w")
    world.use_nodes = True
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
    views = [("front", (0, -5, z), z, H * 1.12, None), ("side", (5, 0, z), z, H * 1.12, None), ("back", (0, 5, z), z, H * 1.12, None),
             ("face", (-1.6, -5, chin + .2), chin + .08, .62, None),
             ("bent1", (-3.2, -4, z + .5), z * .95, H * 1.2, "stride and guard"), ("bent2", (2.8, -4, z + .5), z * .85, H * 1.2, "deep bend")]
    tiles = []
    for n, loc, tz, scale, ps in views:
        pose(arm, POSES[ps] if ps else [])
        cam.location = loc
        cam.rotation_euler = (Vector((0, 0, tz)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = scale
        r.filepath = os.path.join(TMP, "%s_%s.png" % (cid, n))
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(r.filepath)
        a = np.empty(size[0] * size[1] * 4, np.float32); im.pixels.foreach_get(a)
        tiles.append(a.reshape(size[1], size[0], 4))
    sheet = np.concatenate([np.concatenate(tiles[3:], 1), np.concatenate(tiles[:3], 1)], 0)
    im = bpy.data.images.new("sheet", sheet.shape[1], sheet.shape[0])
    im.pixels.foreach_set(sheet.astype(np.float32).reshape(-1))
    im.filepath_raw = out; im.file_format = "PNG"; im.save()
    return out
