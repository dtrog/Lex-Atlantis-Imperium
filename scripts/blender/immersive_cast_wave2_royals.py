"""Wave 2 regal rig models: sovereign_male, sovereign_female (the player's two variants) and imperator.

Run headless (one character or several; --no-preview skips the Cycles sheet):
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/blender/immersive_cast_wave2_royals.py -- [ids...] [--no-preview] [--no-deform]

Design notes
  * Same 19-joint rig, rest axes and human_bones() table as the six-cast set (compiled from
    scripts/blender/rig_highres_cast.py by the frozen kit). Same facing (-Y), Z up, ground at 0.
  * scripts/blender/immersive_cast_kit.py and the six-cast builders are read-only here. The kit
    resolves its character spec through K.BRIEF; this script points K.BRIEF at a generated
    /tmp brief holding the three wave-2 specs plus the six-cast texture tiles, so Cast, finish,
    audit, deform_report and render_preview run unmodified.
  * K.material is wrapped (not edited) to embed an optional emissive texture (the wave-2 aether
    glyph map) on top of the kit's Principled wiring.
  * Textures: public/textures/immersive-cast/wave2/icw2_{sovereign_ink_coat,sovereign_soot_brocade,
    imperator_oxblood_velvet,imperator_gilded_bronze}_{1024,normal_512}.jpg and icw2_aether_glyphs_512.png
    (frozen GIMP output t14, docs/blender/immersive_cast_wave2_manifest.json), plus the six-cast
    ic_skin_hatch / ic_umber_leather / ic_bronze_filigree / ic_ink_twill / ic_blackened_steel plates.
"""
import hashlib, json, math, os, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.path.join(os.getcwd(), "scripts/blender")
sys.path.insert(0, HERE)
import bpy
from immersive_cast_kit import *
import immersive_cast_kit as K

Z = vec(0, 0, 1)
REAL_BRIEF = K.BRIEF
W2 = "public/textures/immersive-cast/wave2/"
IC = "public/textures/immersive-cast/"
OUT_TMP = K.TMP
HERE_ROOT = ROOT


# ---------------------------------------------------------------- registers of the three royals
def tex(file, tile, content):
    return dict(file=file, tile_world_m=tile, content=content)


TILES = {
    W2 + "icw2_sovereign_ink_coat_1024.jpg": tex(W2 + "icw2_sovereign_ink_coat_1024.jpg", .58,
        "Ink-black court barathea with tone-on-tone laurel wreaths (female sovereign coat)."),
    W2 + "icw2_sovereign_soot_brocade_1024.jpg": tex(W2 + "icw2_sovereign_soot_brocade_1024.jpg", .46,
        "Charcoal soot brocade with antique bronze laurel sprigs (male sovereign coat, mantle, cloak)."),
    W2 + "icw2_imperator_oxblood_velvet_1024.jpg": tex(W2 + "icw2_imperator_oxblood_velvet_1024.jpg", .52,
        "Oxblood crushed-velvet wreath jacquard (imperator sash, cloak, pteruges)."),
    W2 + "icw2_imperator_gilded_bronze_1024.jpg": tex(W2 + "icw2_imperator_gilded_bronze_1024.jpg", .31,
        "Gilded bronze overlapping eagle feathers (imperator cuirass, greaves, pauldrons)."),
    W2 + "icw2_aether_glyphs_512.png": tex(W2 + "icw2_aether_glyphs_512.png", .30,
        "Cyan aether rune ring on black; emissive-only texture, mapped explicitly on round emblems."),
}


def M(token, srgb, metallic, roughness, use, **kw):
    d = dict(slot=token, srgb=srgb, metallic=metallic, roughness=roughness, use=use)
    d.update(kw)
    return d


# ---------------------------------------------------------------- generated brief + material wrapper
_EMIT = {}
ORIG_K_MATERIAL = K.material


def _pack_node_images(m):
    # TMP texture JPEGs are shared by every Blender run on this machine (kit.texture writes
    # /tmp/immersive-cast/<name>.jpg); a concurrent run with different caps can overwrite a file
    # between material creation and glTF export.  Packing pins each map's bytes at creation time.
    try:
        for n in m.node_tree.nodes:
            if n.type == "TEX_IMAGE" and n.image is not None and not n.image.packed_file:
                n.image.pack()
    except Exception as e:      # packing is best-effort; export still works from the file
        print("PACK_WARN", d.get("slot"), e)


def material_wave2(d):
    m = ORIG_K_MATERIAL(d)
    _pack_node_images(m)
    f = d.get("emissive_texture")
    if f:
        nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        if f not in _EMIT:
            _EMIT[f] = bpy.data.images.load(os.path.join(HERE_ROOT, f))
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = _EMIT[f]
        nt.links.new(t.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = d.get("emission_strength", 1.0)
    return m


K.material = material_wave2

# ---------------------------------------------------------------- per-character texture byte budget
# Face v2 (t49 donors) embeds 14 images on the female sovereign: the eleven base maps plus the skin
# detail, lips colour/normal and green iris.  At the kit's default colour cap (52 kB) the sum lands at
# 479,604 B, over the 450 kB contract.  Texture bytes are therefore traded from three large colour
# maps of this one character only (JPEG quality is lowered until each fits its cap; the linear mean
# used for tinting is measured before compression, and normal maps / face donors are untouched).
# K._TEX is reset per character in main(), so the male sovereign and imperator keep default caps.
TEXTURE_CAPS = {
    "sovereign_female": {
        IC + "ic_ink_twill_1024.jpg": 26000,
        IC + "ic_bronze_filigree_1024.jpg": 30000,
        IC + "ic_umber_leather_1024.jpg": 34000,
    },
}


def budget_textures(cid):
    for f, cap in TEXTURE_CAPS.get(cid, {}).items():
        im, mean = K.texture(f, cap)      # writes & loads the capped JPEG
        im.pack()                         # pin those exact bytes in memory before another run can
        K._TEX[f] = (im, mean)            # overwrite the shared TMP file of the same name
        print("TEXCAP", cid, f, cap, len(im.packed_file.data))


SPECS = []


def sovereign_male_spec():
    P = "MAT-W2SOVM-"
    mats = [
        M(P + "Skin", "#A87350", 0, .58, "Face, neck, hands", base_color_texture=IC + "ic_skin_hatch_1024.jpg"),
        M(P + "Hair", "#241A16", 0, .80, "Swept dark hair, brows"),
        M(P + "SootBrocade", "#4E4744", .06, .70, "Sovereign coat, sleeves, shoulder caps, cloak exterior",
          base_color_texture=W2 + "icw2_sovereign_soot_brocade_1024.jpg"),
        M(P + "OxbloodLining", "#5E1622", 0, .78, "Cloak lining edge, braid piping"),
        M(P + "BootLeather", "#6A4630", .03, .58, "Boots, belt, bracers, baldric", base_color_texture=IC + "ic_umber_leather_1024.jpg"),
        M(P + "Bronze", "#C08A45", .88, .36, "Circlet, buckle, sword furniture", base_color_texture=IC + "ic_bronze_filigree_1024.jpg"),
        M(P + "BrassEdge", "#E0B45C", .94, .24, "Rivets, rims, studs, embroidery cord"),
        M(P + "HonedSteel", "#C9C2B4", .95, .22, "Sword blade"),
        M(P + "DawnHolo", "#0E2630", .1, .3, "Circlet dawn-stone and sword rune inlay", emission_srgb="#4FD6FF", emission_strength=2.4),
        M(P + "GiltSilk", "#8E6A32", .45, .42, "Woven waist sash", ),
        M(P + "InkRecess", "#0B0C12", 0, .95, "Carved seams, eye sockets, fuller"),
    ]
    return dict(
        id="sovereign_male", label="Sovereign of the Dawn (male player)", gender="male", age=32, builder="immersive_cast_wave2_royals.py",
        figure_height_m=1.86, bbox_height_m=1.95, proportions=dict(head_units=7.6, shoulder_width_m=.525, hip_width_m=.36, leg_length_ratio=.475),
        silhouette="Broad, upright officer of the realm: swept-back dark hair under a bronze dawn circlet, charcoal-and-bronze brocade coat with a pleated knee-length skirt, gilded sash, a soot brocade cloak with oxblood lining on the cape bone, tall riding boots, longsword upright in the right hand.",
        archetypes=["hero", "player_male", "sovereign"],
        materials=mats,
        outputs=dict(rigged="public/models/rigged/sovereign_male_rigged.glb", unrigged="public/models/sovereign_male.glb", preview="docs/visuals/character_sovereign_male_preview.png"),
    )


def sovereign_female_spec():
    P = "MAT-W2SOVF-"
    mats = [
        M(P + "Skin", "#B8896A", 0, .56, "Face, neck, hands", base_color_texture=IC + "ic_skin_hatch_1024.jpg"),
        M(P + "Hair", "#2A1A15", 0, .78, "Braided crown updo, escaped locks, brows"),
        M(P + "InkCoat", "#2B3040", .05, .62, "Fitted barathea coat, sleeves, flared skirt panels", base_color_texture=W2 + "icw2_sovereign_ink_coat_1024.jpg"),
        M(P + "SootBrocade", "#4E4744", .06, .70, "Shoulder capelet, high collar facing, cuffs", base_color_texture=W2 + "icw2_sovereign_soot_brocade_1024.jpg"),
        M(P + "InkTwill", "#2A2D3C", 0, .80, "Fitted court trousers", base_color_texture=IC + "ic_ink_twill_1024.jpg"),
        M(P + "BootLeather", "#5E3E2C", .03, .56, "Tall boots, belt, bracers", base_color_texture=IC + "ic_umber_leather_1024.jpg"),
        M(P + "Bronze", "#C08A45", .88, .36, "Diadem, girdle, sword furniture", base_color_texture=IC + "ic_bronze_filigree_1024.jpg"),
        M(P + "BrassEdge", "#E0B45C", .94, .24, "Rivets, rims, hem braid"),
        M(P + "HonedSteel", "#CDD0CE", .96, .20, "Slender sabre blade"),
        M(P + "DawnHolo", "#0E2630", .1, .3, "Diadem dawn-stone, girdle jewel, blade rune", emission_srgb="#4FD6FF", emission_strength=2.4),
        M(P + "InkRecess", "#0B0C12", 0, .95, "Carved seams, eye sockets, fuller"),
    ]
    return dict(
        id="sovereign_female", label="Sovereign of the Hearth (female player, vanguard)", gender="female", age=29, builder="immersive_cast_wave2_royals.py",
        figure_height_m=1.76, bbox_height_m=1.82, proportions=dict(head_units=7.8, shoulder_width_m=.405, hip_width_m=.345, leg_length_ratio=.495),
        silhouette="Athletic heroine: braided crown updo with a winged bronze diadem and dawn-stone, fitted ink barathea coat with a brocade shoulder capelet and high collar, flared knee-length coat skirts over dark trousers, tall boots, bronze girdle, slender dawn sabre in the right hand.",
        archetypes=["hero", "player_female", "sovereign", "vanguard"],
        materials=mats,
        outputs=dict(rigged="public/models/rigged/sovereign_female_rigged.glb", unrigged="public/models/sovereign_female.glb", preview="docs/visuals/character_sovereign_female_preview.png"),
    )


def imperator_spec():
    P = "MAT-W2IMP-"
    mats = [
        M(P + "Skin", "#B48A6B", 0, .56, "Face, neck, arms, legs, hands", base_color_texture=IC + "ic_skin_hatch_1024.jpg"),
        M(P + "Hair", "#8E8983", 0, .82, "Silver-grey hair, short curled beard, brows"),
        M(P + "EyeWhite", "#E9E2D0", 0, .32, "Warm off-white sclera of the modelled eyeballs (t49 face v2 keeps this slot)"),
        M(P + "GildedBronze", "#9A7E4A", .82, .36, "Eagle-feather cuirass, pauldrons, greaves, orb", base_color_texture=W2 + "icw2_imperator_gilded_bronze_1024.jpg"),
        M(P + "OxbloodVelvet", "#6A2028", .0, .84, "Sash, cloak, pteruges, cuff facings", base_color_texture=W2 + "icw2_imperator_oxblood_velvet_1024.jpg"),
        M(P + "RegalLeather", "#6A4630", .03, .58, "Cincture, sandals, sceptre wrap", base_color_texture=IC + "ic_umber_leather_1024.jpg"),
        M(P + "BrassEdge", "#E6BA62", .94, .24, "Laurel wreath, rims, rays, studs, fibulae"),
        M(P + "Ebony", "#1A1412", .12, .45, "Sceptre haft core"),
        M(P + "AetherGlyph", "#04070B", .0, .40, "Aether rune-wheel disc on the sceptre and chest cuirass",
          emissive_texture=W2 + "icw2_aether_glyphs_512.png", emission_strength=3.2),
        M(P + "AetherCore", "#08222A", .0, .3, "Rune-wheel hub, chest gem, orb finial", emission_srgb="#5CE8FF", emission_strength=3.0),
    ]
    return dict(
        id="imperator", label="Imperator (emperor)", gender="male", age=52, builder="immersive_cast_wave2_royals.py",
        figure_height_m=1.90, bbox_height_m=2.00, proportions=dict(head_units=7.45, shoulder_width_m=.55, hip_width_m=.38, leg_length_ratio=.47),
        silhouette="Unmistakable ruler: gilded laurel wreath over silver-grey hair and a short curled beard, gilded-bronze eagle-feather muscle cuirass with feather pauldrons, oxblood velvet sash, pteruges and great cloak, gilded greaves and sandals, aether rune-wheel sceptre in the right hand and a gilded orb with a glowing finial in the left.",
        archetypes=["antagonist", "imperator", "emperor"],
        materials=mats,
        outputs=dict(rigged="public/models/rigged/imperator_rigged.glb", unrigged="public/models/imperator.glb", preview="docs/visuals/character_imperator_preview.png"),
    )


def install_brief():
    """Point the kit at a generated brief holding only the wave-2 specs + tiles."""
    base = json.load(open(REAL_BRIEF))
    lib = list(base["texture_library"]) + list(TILES.values())
    data = dict(schema="lex-atlantis/immersive-cast-wave2-brief/1", texture_library=lib, characters=SPECS)
    os.makedirs(OUT_TMP, exist_ok=True)
    path = os.path.join(OUT_TMP, "brief_wave2_royals.json")
    with open(path, "w") as f:
        json.dump(data, f, indent=1)
    K.BRIEF = path
    return path


SPECS.extend([sovereign_male_spec(), sovereign_female_spec(), imperator_spec()])


# ---------------------------------------------------------------- shared helpers (wave-2 only live here)
GLYPH_TILE = .30


def emblem(c, name, C, R, normal=(0, -1, 0), mat="AetherGlyph", thick=.006, bone="auto", n=30, squash=1.0, inward=False):
    """Round double-sided rune disc in the slot's emissive map: planar UV so the cyan ring reads as a wheel.
    The slot has no base-colour map, so the kit's tile for it is 0.3 m; uv corners are given in metres."""
    nrm = unit(vec(normal)); C = vec(C)
    ref = Z if abs(nrm[2]) < .9 else vec(0, 1, 0)
    e1 = unit(np.cross(ref, nrm)); e2 = np.cross(nrm, e1)
    a = np.arange(n) * 2 * np.pi / n
    ring = np.cos(a)[:, None] * e1 + squash * np.sin(a)[:, None] * e2
    V = [C + nrm * thick * .5]
    V += [C + nrm * thick * .5 + R * q for q in ring]
    V += [C - nrm * thick * .5]
    V += [C - nrm * thick * .5 + R * q for q in ring]
    V = np.array(V)
    F = []
    for i in range(n):
        j = (i + 1) % n
        F.append((0, 1 + i, 1 + j))
        F.append((1 + n, 1 + n + j, 1 + n + i))
        F.append((1 + i, 1 + n + i, 1 + n + j, 1 + j))
    UV = []
    for f in F:
        row = []
        for vi in f:
            q = V[vi] - C
            row.append(((GLYPH_TILE * (.5 + float(q @ e1) / (2 * R))), (GLYPH_TILE * (.5 + float(q @ e2) / (2 * R * squash)))))
        UV.append(row)
    c.add(name, V, F, mat, bone=bone, uv=UV)


def ringpts(centre, normal, r, n=24, phase=0.):
    nrm = unit(vec(normal)); ref = Z if abs(nrm[2]) < .9 else vec(0, 1, 0)
    e1 = unit(np.cross(ref, nrm)); e2 = np.cross(nrm, e1)
    return [vec(centre) + r * (math.cos(phase + 2 * math.pi * i / n) * e1 + math.sin(phase + 2 * math.pi * i / n) * e2) for i in range(n)]


def hairclip(c, front, side, nape):
    """clip(p) > 0 where hair grows; heights in head units above the chin."""
    def f(p):
        y = (p[:, 1] - c.at(0, 0, 0)[1]) / c.u
        z = (p[:, 2] - c.chin) / c.u
        line = np.where(y < 0, side + (front - side) * ss(-y, .025, .066), side + (nape - side) * ss(y, .02, .06))
        return (line - z) * c.u
    return f


def limb_bands(c, name, field, a, b, ts, width, thick, mat, tilt=0., **kw):
    ax = unit(vec(b) - a)
    for i, t in enumerate(ts):
        n = unit(ax + vec(0, tilt * (-1) ** i, 0))
        c.band("%s%d" % (name, i), field, vec(a) + (vec(b) - a) * t, n, width, thick, mat, rmax=.16, **kw)


def skirt_w(c, zt0, sd, span=.54):
    jt = JI["thigh" + sd]
    def w(V):
        W = c.weights(V, "torso")
        k = ss(zt0 - V[:, 2], .02, span)
        W = W * (1 - k)[:, None]
        W[:, jt] += k
        return W
    return w


def capeweight(c, top, z0):
    def w(V):
        W = c.weights(V, "torso")
        k = ss(z0 - V[:, 2], .02, .02 + top)[:, None]
        C = np.zeros_like(W); C[:, JI["cape"]] = 1
        return W * (1 - k) + C * k
    return w


def hemline(c, mat, zt0, zt1, rx0, rxh, ry0, ryh, yc, kf, amp, skspec, thick, hem_mat=None, hem_r=.006, cols=8, rows=9, edge_mat=None, edge_cols=(), span=.54):
    """Flared panelled coat skirt above the knees. Every panel is bound to its own thigh below the
    hip and to the torso under the belt, so each half follows its leg in a stride. Returns panels."""
    zt0 = float(zt0); zt1 = float(zt1)
    def sk_r(t):
        return rx0 + (rxh - rx0) * t ** .9, ry0 + (ryh - ry0) * t ** .9
    def fac(t, th):
        return 1 + amp * t ** 1.2 * np.sin(kf * th + .35 + .45 * t)
    out = []
    for ths, nm, nrm, sd in skspec:
        off_ = .0042 if sd == "R" else 0.0
        P = []
        for th in ths:
            col = []
            for t in np.linspace(0, 1, rows):
                rx, ry = sk_r(t); f = fac(t, th)
                col.append(vec((rx + off_) * f * math.sin(th), yc - (ry + off_) * f * math.cos(th), zt0 + (zt1 - zt0) * t + .006 * t ** 1.5 * math.sin(kf * th + 1.2)))
            P.append(col)
        P = np.array(P)
        wpan = skirt_w(c, zt0, sd, span)
        c.plate(nm, P, thick, mat, normal=nrm, bone=wpan)
        if hem_mat:
            pts = [P[i, -1] + unit(vec(P[i, -1, 0], P[i, -1, 1] - yc, 0)) * .0045 + vec(0, 0, .0008) for i in range(len(ths))]
            c.tube(nm + "hem", pts, hem_r * (1.25 if sd == "L" else 1.0), hem_mat, bone=wpan, sides=5)
        for ic in edge_cols:
            pts = [P[ic, j] + unit(vec(P[ic, j, 0] - .0, P[ic, j, 1] - yc, 0)) * .0042 for j in range(rows)]
            c.tube("%sedge%s%d" % (nm, sd, ic), pts, (hem_r * .72) * (1.2 if sd == "L" else 1.0), edge_mat or hem_mat, bone=wpan, sides=4)
        out.append((nm, P, wpan))
    return out


# ================================================================ SOVEREIGN MALE
def sovereign_male():
    c = Cast("sovereign_male", dict(L=(13, 20, 34, -8), R=(-9, 18, 86, 6)),
             dict(muscle=1.08, belly=.10, limb=1.06, depth=1.04, neck=1.14, stance=.108))
    S, s, H, u = c.S, c.s, c.H, c.hh / .245
    shL, shR, elL, elR, wrL, wrR = (S[k] for k in ("shL", "shR", "elL", "elR", "wrL", "wrR"))
    zb = S["hips"] + .078 * s
    print("SOVM S", {k: [round(float(x), 3) for x in v] for k, v in S.items() if isinstance(v, np.ndarray)})

    # ---- skin: only what the coat and the gloves leave open
    c.body(2700, cull=lambda p: p[:, 2] < S["neck"] - .016 * s)
    c.head(1350, hair="Hair", features=False, p=dict(w=1.02, jaw=1.07, chin=1.10, brow=1.20, nose=1.10, nose_w=1.05, bend=.0025, cheek=1.08, hollow=.72, lips=.96, eye=1.0, ears=.95, crease=.55))
    # t49 face v2: photo-donor skin/lips/iris + modelled eyeballs, lids, lashes, brows and separate lips
    c.face_detail(iris="bluegrey", fullness=.92, width=.99)
    at, u = c.at, c.u

    # swept-back dark hair with combed ridges
    yc0 = float(at(0, 0, 0)[1])
    hw = lambda p: (.0015 * np.sin(np.arctan2(p[:, 0], p[:, 1] - yc0) * 19 + (p[:, 2] - c.chin) / u * 26) + .0008 * np.sin((p[:, 2] - c.chin) / u * 70 + p[:, 0] * 21)) * ss((p[:, 2] - c.chin) / u, .05, .15)
    c.shell("hair", "head", .0125, hairclip(c, .215, .132, .070), at(-.112, -.14, -.02), at(.112, .148, .305), 400, "Hair", h=.0062, wrinkle=hw, bone="head")

    # bronze dawn circlet with a cyan dawn-stone at the brow
    o = at(0, .012, .172)
    pts = []
    for i in range(28):
        th = 2 * math.pi * i / 28
        tgt = at(math.sin(th) * .135, .010 - math.cos(th) * .150, .188 + .009 * math.cos(th) + .003 * abs(math.sin(th)))
        pts.append(c.ray(c.f_head, o, tgt - o, .0182))
    c.tube("circlet", pts, .0064 * u, "Bronze", "head", 4, closed=True)
    for dz, rr in ((.0080, .0026), (-.0080, .0026)):
        c.tube("circletrim%.3f" % dz, [p + Z * dz * u + unit(vec(p[0], p[1] - o[1], 0)) * .0015 for p in pts], rr * u, "BrassEdge", "head", 4, closed=True)
    pf = pts[0]; nf = unit(vec(pf[0], pf[1] - o[1], 0))
    c.revolve("circletbezel", pf + nf * .001, nf, [(.0235 * u, -.002), (.0235 * u, .0035), (.0185 * u, .0075), (.0115 * u, .0095), (0, .0098), (0, -.002)], "Bronze", 18, bone="head", ref=Z)
    c.ball("circletstone", pf + nf * .0125, vec(.0108, .0072, .0140) * u, "DawnHolo", "head", 10, 5)
    for th in (.62, -.62):
        p = c.ray(c.f_head, o, at(math.sin(th) * .13, .01 - math.cos(th) * .145, .205) - o, .0205)
        nr = unit(vec(p[0], p[1] - o[1], 0))
        c.revolve("circletwing%.1f" % th, p, nr, [(.014 * u, -.001), (.014 * u, .003), (.008 * u, .0055), (0, .0062), (0, -.001)], "BrassEdge", 10, bone="head", ref=Z)

    # ---- riding boots (closed leather foot field + tall wrinkled shaft + cuff)
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        an, toe, kn = S["an" + sd], S["toe" + sd], S["kn" + sd]
        x0, x1 = an[0], toe[0]
        c.foot(sd, 220, mat="BootLeather", bare=False, grow=.0075)
        out = [(x0 - .036 * s, .060 * s), (x0 - .040 * s, 0), (x1 - .045 * s, -.10 * s), (x1 - .038 * s, -.175 * s), (x1 - sg * .012 * s, -.200 * s),
               (x1 + .038 * s, -.166 * s), (x1 + .046 * s, -.10 * s), (x0 + .039 * s, 0), (x0 + .036 * s, .060 * s), (x0, .092 * s)]
        c.prism("sole" + sd, out, (0, 0, .0075), (1, 0, 0), (0, 1, 0), .015, "InkRecess", bone="foot" + sd)
        ztop = S["kneeZ"] - .046 * s
        wr = lambda p, an=an: (.0034 * np.sin(p[:, 2] * 118 + 2.0 * np.sin(np.arctan2(p[:, 0] - an[0], p[:, 1] - an[1]) * 3 + .6)) + .0015 * np.sin(p[:, 2] * 59 + 1.2)) * ss(ztop - p[:, 2], 0, .10)
        c.shell("bootshaft" + sd, "leg" + sd, .0175, lambda p, ztop=ztop: np.maximum(p[:, 2] - ztop, .042 * s - p[:, 2]),
                (an[0] - .15, -.20, .02), (an[0] + .15, .17, ztop + .035), 200, "BootLeather", h=.0115, group="leg" + sd, wrinkle=wr)
        ax = unit(kn - an)
        c.band("bootcuff" + sd, "leg" + sd, vec(an[0], an[1], ztop - .026 * s), ax, .052 * s, .0075, "BootLeather", off=.0195, count=12, rows=3, bulge=.0035, flare=.008, ink=0, rmax=.16, group="leg" + sd)
        c.band("bootrim" + sd, "leg" + sd, vec(an[0], an[1], ztop - .004 * s), ax, .011 * s, .014, "BrassEdge", off=.0195, count=12, rows=2, bulge=.002, ink=0, rmax=.16, group="leg" + sd)
        c.band("ankstrap" + sd, "leg" + sd, vec(an[0], an[1], an[2] + .052 * s), ax, .021 * s, .005, "BootLeather", off=.0185, count=12, rows=2, bulge=.002, ink=0, rmax=.16, group="leg" + sd)
        pk = c.surface_ring("leg" + sd, vec(an[0], an[1], an[2] + .052 * s), ax, 8, ref=(sg, 0, 0), rmax=.16, off=.0235)[0][0]
        c.box("ankbuckle" + sd, pk, (.012, .026, .028), "Bronze", "shin" + sd, bevel=.003)

    # ---- brocade coat body, sleeves, puffed shoulder caps with bronze arm rings
    c.shell("coat", "torso", .015, lambda p: np.maximum(p[:, 2] - (S["neck"] + .006 * s), (S["hips"] - .03 * s) - p[:, 2]),
            (-.34, -.30, S["hips"] - .07 * s), (.34, .32, S["neck"] + .03 * s), 900, "SootBrocade", h=.0115, group="torso",
            wrinkle=lambda p: .0016 * np.sin((p[:, 2] - S["waist"]) * 82 + np.arctan2(p[:, 0], -(p[:, 1] - .012)) * 3) * np.exp(-((p[:, 2] - S["waist"] + .03 * s) / (.085 * s)) ** 2) + .0011 * np.sin(p[:, 0] * 150 + p[:, 2] * 42))
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
        ax, fx = unit(el - sh), unit(wr - el)
        top = -.062 * s
        def sclip(p, sh=sh, wr=wr, ax=ax, fx=fx, top=top):
            a = (p - sh) @ ax; b = (p - wr) @ fx
            return np.maximum(top - a, b + .008 * s)
        c.shell("sleeve" + sd, "arm" + sd, .0125, sclip, np.minimum(np.minimum(sh, el), wr) - .17, np.maximum(np.maximum(sh, el), wr) + .15, 330, "SootBrocade", h=.0105, group="arm" + sd,
                wrinkle=lambda p, el=el, fx=fx: .0022 * np.sin(((p - el) @ fx) * 96) * np.exp(-(((p - el) @ fx) / (.055 * s)) ** 2))
        cen = sh + vec(sg * .010 * s, 0, -.022 * s); rad = .112 * s
        c.shell("shouldercap" + sd, "arm" + sd, .024, lambda p, cen=cen, rad=rad, sh=sh, ax=ax: np.maximum(np.linalg.norm(p - cen, axis=1) - rad, ((p - sh) @ ax) - .098 * s),
                cen - rad - .02, cen + rad + .02, 245, "SootBrocade", h=.0102, bone="upperArm" + sd,
                wrinkle=lambda p, cen=cen: .0016 * np.sin(np.arctan2(p[:, 2] - cen[2], p[:, 0] - cen[0]) * 14) * ss(cen[2] - p[:, 2], 0, rad))
        c.band("capring" + sd, "arm" + sd, sh + ax * .107 * s, ax, .018 * s, .0075, "Bronze", off=.021, count=12, rows=2, bulge=.002, ink=0, rmax=.16, bone="upperArm" + sd)
        for j in (-1, 1):
            pp = c.surface_ring("arm" + sd, sh + ax * .107 * s, ax, 16, ref=(sg, 0, 0), rmax=.16, off=.029)[0][j * 3]
            c.ball("capstud%s%d" % (sd, j), pp, .0062 * s, "BrassEdge", "upperArm" + sd, seg=6, rings=4)
        # turned-back oxblood cuffs with gold piping
        c.band("cuff" + sd, "arm" + sd, wr - fx * .030 * s, fx, .074 * s, .0085, "OxbloodLining", off=.0145, count=12, rows=3, bulge=.004, flare=.007, ink=0, rmax=.14, group="arm" + sd)
        c.band("cuffrim" + sd, "arm" + sd, wr - fx * .066 * s, fx, .011 * s, .016, "BrassEdge", off=.0145, count=12, rows=2, bulge=.002, ink=0, rmax=.14, group="arm" + sd)
        # leather bracer over the sleeve
        bo = el + (wr - el) * .52
        c.band("bracer" + sd, "arm" + sd, bo, fx, .088 * s, .008, "BootLeather", off=.016, count=12, rows=3, bulge=.0035, ink=0, rmax=.14, group="arm" + sd)
        for t in (-.030, .030):
            pp = c.surface_ring("arm" + sd, bo + fx * t * s, fx, 8, ref=(sg, 0, 0), rmax=.14, off=.0245)[0][0]
            c.ball("bracerstud%s%.3f" % (sd, t), pp, .0064 * s, "BrassEdge", group="arm" + sd, seg=6, rings=4)

    # ---- gilded silk sash, leather belt with bronze dawn buckle
    c.band("sash", "torso", (0, .012, zb), Z, .088 * s, .012, "GiltSilk", off=.0205, count=20, rows=3, bulge=.005, ink=0, group="torso")
    for dz in (-.036, .036):
        c.band("sashcord%.3f" % dz, "torso", (0, .012, zb + dz * s), Z, .008 * s, .0165, "BrassEdge", off=.0205, count=16, rows=2, bulge=.001, ink=0, group="torso")
    c.band("belt", "torso", (0, .012, zb), Z, .040 * s, .008, "BootLeather", off=.028, count=18, rows=3, bulge=.003, ink=0, group="torso")
    pb = c.ray("torso", (0, .012, zb), (0, -1, 0), .040)
    c.revolve("buckle", pb, (0, -1, 0), [(.040 * s, 0), (.040 * s, .006), (.033 * s, .011), (.022 * s, .014), (0, .014), (0, 0)], "Bronze", 20, ref=Z, bone="pelvis")
    c.ball("bucklegem", pb + vec(0, -.0145, 0), vec(.0115, .008, .0138) * s, "DawnHolo", "pelvis", 10, 5)
    for i in range(8):
        a = 2 * math.pi * (i + .5) / 8
        c.ball("bucklerivet%d" % i, pb + vec(math.cos(a) * .0345 * s, -.0085, math.sin(a) * .0345 * s), .0042 * s, "BrassEdge", "pelvis", 6, 4)

    # ---- baldric from right shoulder to left hip with brass studs
    o = vec(0, .012, S["chest"] + .012 * s); nbd = unit(vec(.72, 0, .70))
    c.band("baldric", "torso", o, nbd, .046 * s, .0065, "BootLeather", off=.0195, count=18, rows=3, bulge=.0022, ink=0, group="torso")
    PP, DD = c.surface_ring("torso", o, nbd, count=48, off=.026, rmax=.5)
    kstud = 0
    for i in range(48):
        if DD[i][1] < -.35:
            kstud += 1
            if kstud % 4 == 2:
                c.ball("baldricstud%d" % kstud, PP[i] + DD[i] * .002, .0072 * s, "BrassEdge", group="torso", seg=6, rings=4)
    # empty scabbard frog ring at the left hip
    pl = c.ray("torso", (.158 * s, .012, zb - .010 * s), (1, 0, 0), .021)
    c.revolve("baldricring", pl, (1, 0, 0), [(.032 * s, -.006), (.032 * s, .002), (.026 * s, .006), (.021 * s, .006), (.021 * s, -.006), (.032 * s, -.006)], "Bronze", 16, ref=Z, bone="pelvis")

    # ---- cloak on the cape bone: soot brocade, gold hem, oxblood side lining
    nu, nv = 9, 11
    rows = []
    for i in range(nu):
        uu = -1 + 2 * i / (nu - 1)
        col = []
        for j in range(nv):
            t = j / (nv - 1)
            zt_ = S["neck"] + (.022 - .050 * uu * uu) * s
            x = uu * (.208 + .175 * t ** 1.05) * s + .022 * s * t * math.sin(uu * 4.2 + t * 1.3)
            y = (.098 + .135 * t + .105 * t ** 1.9) * s + .020 * s * t * math.sin(uu * 6.0 + .8) + .009 * s * t * math.sin(uu * 11 + t * 2)
            z = zt_ - t * (S["neck"] - .300 + (.022 - .050 * uu * uu) * s)
            col.append(vec(x, y, z))
        rows.append(col)
    rows = np.array(rows)
    c.cape("cloak", "SootBrocade", rows, thick=.0085, ink=0, top=.13)
    zc0 = rows[:, 0, 2].max()
    wcap = capeweight(c, .13, zc0)
    c.tube("cloakhem", [p + vec(0, .0048, .001) for p in rows[:, -1]], .0072 * s, "BrassEdge", wcap, 5)
    for i in (0, nu - 1):
        c.tube("cloakedge%d" % i, [p + vec(0, .0048, 0) + vec(0, .002 * math.sin(j * 1.3), 0) for j, p in enumerate(rows[i])], .0058 * s, "OxbloodLining", wcap, 5)
    for i in (2, 6):
        c.tube("cloakfold%d" % i, [p + vec(0, .0048, 0) for p in rows[i]], .0040 * s, "OxbloodLining", wcap, 4)

    # ---- gilded chain across the breastbone between two shoulder brooches
    zch = S["shL"][2] + .012 * s
    x0 = .086 * s
    for sg in (-1, 1):
        p = c.ray("torso", (sg * x0, .012, zch), (sg * .35, -1, 0), .022)
        nb = unit(vec(sg * .35, -1, -.08)); nb = unit(nb)
        c.revolve("fibula%d" % sg, p, nb, [(.029 * s, -.002), (.029 * s, .005), (.023 * s, .009), (.012 * s, .012), (0, .0125), (0, -.002)], "Bronze", 16, ref=Z, bone="chest")
        c.ball("fibulagem%d" % sg, p + nb * .0128, vec(.008, .008, .008) * s, "BrassEdge", "chest", 8, 5)
    pts = []
    for t in np.linspace(-1, 1, 13):
        x = t * x0
        z = zch - .035 * s * (1 - t * t)
        pts.append(c.ray("torso", (x, .012, z), (0, -1, 0), .0245 + .008 * (1 - t * t)))
    c.tube("chaingold", pts, .0036 * s, "BrassEdge", "chest", 5)

    # ---- flared brocade coat skirt (four thigh-bound panels) with gold hem braid and front edges
    zt0 = zb + .004 * s
    zt1 = S["kneeZ"] + .070 * s
    skspec = ((np.radians(np.linspace(-94, -4, 8)), "coatTailFrontR", (0, -1, 0), "R"),
              (np.radians(np.linspace(4, 94, 8)), "coatTailFrontL", (0, -1, 0), "L"),
              (np.radians(np.linspace(184, 272, 8)), "coatTailBackR", (0, 1, 0), "R"),
              (np.radians(np.linspace(88, 176, 8)), "coatTailBackL", (0, 1, 0), "L"))
    hemline(c, "SootBrocade", zt0, zt1, .200 * s, .292 * s, .150 * s, .222 * s, .012, 5.0, .050, skspec, .008,
            hem_mat="BrassEdge", hem_r=.0062, cols=8, rows=9, edge_mat="BrassEdge", edge_cols=(0,))
    # oxblood under-line peeking below each hem: a folded ribbon just inside the gold braid
    # (thin tube tucked behind the hem edge, attached to the same thigh weights)
    for ths, sd in ((np.radians(np.linspace(-90, -8, 8)), "R"), (np.radians(np.linspace(8, 90, 8)), "L")):
        pts = []
        for th in ths:
            rx, ry = .292 * s, .222 * s
            pts.append(vec(rx * .985 * math.sin(th), .012 - ry * .985 * math.cos(th), zt1 - .013 * s))
        wpan = skirt_w(c, zt0, sd)
        c.tube("coatLip" + sd, pts, .0062 * s, "OxbloodLining", wpan, 5)

    # ---- longsword upright in the right hand
    axs = unit(vec(-.12, -.26, .96))
    gR = c.hand("R", axs, .0155 * s, tris=340)
    ex = unit(np.cross(vec(0, 1, 0), axs)); ez = unit(np.cross(axs, ex))
    c.tube("grip", [gR + axs * t * s for t in (-.074, -.050, -.020, .010, .040, .060)], np.array([.0125, .0162, .0152, .0158, .0162, .0135]) * s, "BootLeather", "handR", 9)
    for t in (-.058, -.032, -.006, .020, .046):
        c.tube("gripwire%.3f" % t, ringpts(gR + axs * t * s, axs, .0168 * s, 8), .0017 * s, "BrassEdge", "handR", 4, closed=True)
    c.ball("pommel", gR - axs * .088 * s, vec(.0225, .0225, .0225) * s, "Bronze", "handR", 10, 6)
    c.ball("pommelgem", gR - axs * .112 * s, vec(.0095, .0095, .0125) * s, "DawnHolo", "handR", 8, 5)
    c.box("guard", gR + axs * .070 * s, (.128 * s, .022 * s, .026 * s), "Bronze", "handR", axes=(ex, ez, axs), bevel=.0045 * s)
    for sg in (-1, 1):
        c.ball("quillon%d" % sg, gR + axs * .070 * s + ex * sg * .064 * s, vec(.0115, .011, .0115) * s, "BrassEdge", "handR", 8, 5)
        c.ball("guardstud%d" % sg, gR + axs * .070 * s + ex * sg * .026 * s + ez * .0112 * s, .0052 * s, "DawnHolo", "handR", 6, 4)
    bl = [(-.020, .082), (-.028, .150), (-.027, .280), (-.025, .420), (-.028, .550), (-.030, .640), (-.021, .722), (0, .760), (.021, .722), (.030, .640), (.028, .550), (.025, .420), (.027, .280), (.028, .150), (.020, .082)]
    bl = [(x * s, z * s) for x, z in bl]
    c.prism("blade", bl, gR, ex, axs, .011 * s, "HonedSteel", edge=.5, bone="handR")
    c.box("fuller", gR + axs * .390 * s, (.010 * s, .0128 * s, .500 * s), "InkRecess", "handR", axes=(ex, ez, axs), bevel=.001)
    for q in (-1, 1):
        ptsr = [gR + axs * t * s + ez * q * .0066 * s for t in (.108, .142, .176, .210, .244, .278, .300)]
        c.tube("runeglow%d" % q, ptsr, np.array([.0018, .0028, .0026, .0030, .0026, .0028, .0018]) * s, "DawnHolo", "handR", 4)

    # ---- left hand: bare fist, relaxed at the side
    axl = unit(vec(.10, -.16, .97))
    gL = c.hand("L", axl, .0145 * s, tris=310)
    c.tube("signet", ringpts(gL + axl * .028 * s + vec(-.016, 0, 0) * s, axl, .0125 * s, 10), .0026 * s, "BrassEdge", "handL", 4, closed=True)
    return c




# ================================================================ SOVEREIGN FEMALE
def sovereign_female():
    c = Cast("sovereign_female", dict(L=(14, 22, 52, -8), R=(-6, 20, 74, 6)),
             dict(muscle=.96, bust=.88, belly=.12, limb=.95, depth=.97, neck=1.06, stance=.088))
    S, s, H, u = c.S, c.s, c.H, c.hh / .245
    shL, shR, elL, elR, wrL, wrR = (S[k] for k in ("shL", "shR", "elL", "elR", "wrL", "wrR"))
    zb = S["hips"] + .072 * s
    print("SOVF S", {k: [round(float(x), 3) for x in v] for k, v in S.items() if isinstance(v, np.ndarray)})

    # ---- skin: only the head and neck show above the high collar
    c.body(2500, cull=lambda p: p[:, 2] < S["neck"] + .006 * s)
    c.head(1560, hair="Hair", features=False, p=dict(w=.965, jaw=.95, chin=.97, brow=1.10, nose=1.06, nose_w=.9, bend=.0018, cheek=1.08, hollow=.82, lips=.94, eye=1.03, ears=.84, crease=.5))
    # t49 face v2 (same opt-in path as the six-cast families): donor skin, lips, iris + sculpted lids/lashes/brows
    c.face_detail(iris="green", fullness=1.04, width=1.0)
    at, u = c.at, c.u

    # ---- braided crown updo: swept hair cap with combed ridges, two interwoven crown braids, low chignon and a brass pin
    yc0 = float(at(0, 0, 0)[1])
    hw = lambda p: (.0014 * np.sin(np.arctan2(p[:, 0], p[:, 1] - yc0) * 21 + (p[:, 2] - c.chin) / u * 28) + .0007 * np.sin((p[:, 2] - c.chin) / u * 74 + p[:, 0] * 23)) * ss((p[:, 2] - c.chin) / u, .05, .15)
    c.shell("hair", "head", .0125, hairclip(c, .215, .132, .072), at(-.112, -.145, -.02), at(.112, .150, .30), 510, "Hair", h=.0062, wrinkle=hw, bone="head")
    Cb = at(0, .016, .190); Rx, Ry = .088, .104
    for ph in (0, math.pi):
        pts = []
        for i in range(26):
            th = 2 * math.pi * i / 26
            pts.append(Cb + vec(Rx * math.sin(th) + .007 * math.sin(th) * math.cos(5 * th + ph), -Ry * math.cos(th) - .007 * math.cos(th) * math.cos(5 * th + ph), .0075 * math.sin(5 * th + ph) + .004 * math.cos(th)))
        c.tube("braid%d" % int(ph), pts, .0072 * u, "Hair", "head", 4, closed=True)
    c.ball("bun", at(0, .034, .238), vec(.050, .050, .046) * u, "Hair", "head", 10, 6)
    c.tube("hairpin", [at(-.050, .030, .240), at(-.022, .026, .238), at(.012, .026, .240), at(.050, .030, .238)], .0034 * u, "BrassEdge", "head", 5)
    c.ball("hairpinstud", at(.054, .030, .238), vec(.0085, .0075, .0085) * u, "DawnHolo", "head", 8, 5)

    # ---- winged bronze diadem with a dawn-stone on the brow
    o = at(0, .012, .163)
    c.band("diadem", "head", o, Z, .030 * u, .0065, "Bronze", off=.0195, count=18, rows=3, bulge=.0022, ink=0, rmax=.5, span=120, ref=(0, -1, 0), bone="head")
    pf = c.ray(c.f_head, o, vec(0, -1, 0), .0285)
    c.revolve("diadembezel", pf, (0, -1, 0), [(.022 * u, -.002), (.022 * u, .0035), (.017 * u, .0075), (.010 * u, .0095), (0, .0098), (0, -.002)], "Bronze", 14, bone="head", ref=Z)
    c.ball("diademstone", pf + vec(0, -.0125, 0), vec(.010, .0072, .0135) * u, "DawnHolo", "head", 10, 5)
    for sg in (-1, 1):
        th = sg * .82
        p = c.ray(c.f_head, o, at(math.sin(th) * .135, .010 - math.cos(th) * .150, .178) - o, .0225)
        n = unit(vec(p[0] - o[0], p[1] - o[1], 0)); exw = sg * unit(np.cross(Z, n))
        out = [(-.004, -.010), (.008, -.014), (.026, -.008), (.052, .008), (.060, .028), (.046, .022), (.050, .044), (.030, .030), (.008, .018), (-.008, .002)]
        c.prism("diademwing%d" % sg, [(x * u, z * u) for x, z in out], p + n * .003 - Z * (.006 * u), exw, Z, .0048, "BrassEdge", bone="head")

    # ---- tall court boots: shaped foot, sole, wrinkled shaft to below the knee, brocade cuff, brass rim, ankle strap
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        an, toe, kn = S["an" + sd], S["toe" + sd], S["kn" + sd]
        x0, x1 = an[0], toe[0]
        c.foot(sd, 235, mat="BootLeather", bare=False, grow=.0065)
        out = [(x0 - .034 * s, .060 * s), (x0 - .038 * s, 0), (x1 - .043 * s, -.10 * s), (x1 - .036 * s, -.172 * s), (x1 - sg * .011 * s, -.198 * s),
               (x1 + .036 * s, -.164 * s), (x1 + .044 * s, -.10 * s), (x0 + .037 * s, 0), (x0 + .034 * s, .060 * s), (x0, .090 * s)]
        c.prism("sole" + sd, out, (0, 0, .0072), (1, 0, 0), (0, 1, 0), .0145, "InkRecess", bone="foot" + sd)
        ztop = S["kneeZ"] - .040 * s
        wr = lambda p, an=an, ztop=ztop: (.0030 * np.sin(p[:, 2] * 125 + 2.0 * np.sin(np.arctan2(p[:, 0] - an[0], p[:, 1] - an[1]) * 3 + .6)) + .0014 * np.sin(p[:, 2] * 61 + 1.2)) * ss(ztop - p[:, 2], 0, .10)
        c.shell("bootshaft" + sd, "leg" + sd, .0165, lambda p, ztop=ztop: np.maximum(p[:, 2] - ztop, .040 * s - p[:, 2]),
                (an[0] - .15, -.20, .02), (an[0] + .15, .17, ztop + .035), 200, "BootLeather", h=.0115, group="leg" + sd, wrinkle=wr)
        ax = unit(kn - an)
        c.band("bootcuff" + sd, "leg" + sd, vec(an[0], an[1], ztop - .024 * s), ax, .048 * s, .0075, "SootBrocade", off=.0185, count=12, rows=3, bulge=.0035, flare=.008, ink=0, rmax=.16, group="leg" + sd)
        c.band("bootrim" + sd, "leg" + sd, vec(an[0], an[1], ztop - .003 * s), ax, .010 * s, .0135, "BrassEdge", off=.0185, count=12, rows=2, bulge=.002, ink=0, rmax=.16, group="leg" + sd)
        c.band("ankstrap" + sd, "leg" + sd, vec(an[0], an[1], an[2] + .050 * s), ax, .020 * s, .005, "BootLeather", off=.0175, count=12, rows=2, bulge=.002, ink=0, rmax=.16, group="leg" + sd)
        pk = c.surface_ring("leg" + sd, vec(an[0], an[1], an[2] + .050 * s), ax, 8, ref=(sg, 0, 0), rmax=.16, off=.0225)[0][0]
        c.ball("ankgem" + sd, pk, vec(.0085, .0065, .0105) * s, "Bronze", "shin" + sd, 8, 5)

    # ---- court trousers (thigh-bound, shown between coat hem and boot cuffs)
    zt = S["kneeZ"] - .030 * s
    c.shell("trousers", "body", .0105, lambda p: np.maximum(p[:, 2] - (S["hips"] + .075 * s), zt - p[:, 2]),
            (-.32, -.28, zt - .03), (.32, .30, S["hips"] + .12 * s), 630, "InkTwill", h=.0115, group="pants",
            wrinkle=lambda p: .0014 * np.sin(p[:, 2] * 150 + np.arctan2(p[:, 0], -(p[:, 1])) * 4) * ss(p[:, 2] - S["kneeZ"], .0, .10))

    # ---- fitted ink barathea coat bodice from the hips to the high collar
    c.shell("bodice", "torso", .0125, lambda p: np.maximum(p[:, 2] - (S["neck"] + .010 * s), (S["hips"] + .012 * s) - p[:, 2]),
            (-.27, -.26, S["hips"] - .02 * s), (.27, .27, S["neck"] + .035 * s), 1080, "InkCoat", h=.0112, group="torso",
            wrinkle=lambda p: .0013 * np.sin((p[:, 2] - S["waist"]) * 80 + np.arctan2(p[:, 0], -(p[:, 1] - .012)) * 3) * np.exp(-((p[:, 2] - S["waist"] + .02 * s) / (.075 * s)) ** 2) + .0008 * np.sin(p[:, 0] * 160 + p[:, 2] * 44))
    c.band("collar", "torso", (0, .012, S["neck"] + .028 * s), Z, .086 * s, .0065, "SootBrocade", off=.020, count=14, rows=3, bulge=.002, flare=.010, ink=0, rmax=.17, group="torso")
    c.band("collarrim", "torso", (0, .012, S["neck"] + .072 * s), Z, .009 * s, .011, "BrassEdge", off=.027, count=14, rows=2, bulge=.001, ink=0, rmax=.17, group="torso")

    # ---- sleeves, brocade shoulder puffs with brass piping, bell cuffs, studded leather bracers
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
        ax, fx = unit(el - sh), unit(wr - el)
        top = -.062 * s
        def sclip(p, sh=sh, wr=wr, ax=ax, fx=fx, top=top):
            a = (p - sh) @ ax; b = (p - wr) @ fx
            return np.maximum(top - a, b + .004 * s)
        c.shell("sleeve" + sd, "arm" + sd, .0125, sclip, np.minimum(np.minimum(sh, el), wr) - .17, np.maximum(np.maximum(sh, el), wr) + .15, 330, "InkCoat", h=.0105, group="arm" + sd,
                wrinkle=lambda p, el=el, fx=fx: .0020 * np.sin(((p - el) @ fx) * 92) * np.exp(-(((p - el) @ fx) / (.058 * s)) ** 2))
        c.band("epaule" + sd, "arm" + sd, sh + ax * .052 * s, ax, .070 * s, .0085, "SootBrocade", off=.018, count=12, rows=3, bulge=.0075, flare=.012, ink=0, rmax=.14, bone="upperArm" + sd)
        c.band("epaulerim" + sd, "arm" + sd, sh + ax * .099 * s, ax, .011 * s, .0125, "BrassEdge", off=.018, count=12, rows=2, bulge=.001, ink=0, rmax=.14, bone="upperArm" + sd)
        c.band("cuff" + sd, "arm" + sd, wr - fx * .040 * s, fx, .092 * s, .0078, "SootBrocade", off=.0145, count=12, rows=3, bulge=.004, flare=.015, ink=0, rmax=.14, group="arm" + sd)
        c.band("cuffrim" + sd, "arm" + sd, wr - fx * .004 * s, fx, .010 * s, .014, "BrassEdge", off=.0145, count=12, rows=2, bulge=.002, flare=.010, ink=0, rmax=.14, group="arm" + sd)
        bo = el + (wr - el) * .52
        c.band("bracer" + sd, "arm" + sd, bo, fx, .086 * s, .008, "BootLeather", off=.017, count=12, rows=3, bulge=.0035, ink=0, rmax=.14, group="arm" + sd)
        for t in (-.029, .029):
            pp = c.surface_ring("arm" + sd, bo + fx * t * s, fx, 8, ref=(sg, 0, 0), rmax=.14, off=.0255)[0][0]
            c.ball("bracerstud%s%.3f" % (sd, t), pp, .0060 * s, "BrassEdge", group="arm" + sd, seg=6, rings=4)

    # ---- soot-brocade sash worn cross-body, brass studs
    o = vec(0, .012, S["chest"] + .020 * s); nbd = unit(vec(-.74, 0, .67))
    c.band("sash", "torso", o, nbd, .052 * s, .0065, "SootBrocade", off=.020, count=18, rows=3, bulge=.0022, ink=0, rmax=.5, group="torso")
    PP, DD = c.surface_ring("torso", o, nbd, count=48, off=.0275, rmax=.5)
    ks = 0
    for i in range(48):
        if DD[i][1] < -.35:
            ks += 1
            if ks % 4 == 2:
                c.ball("sashstud%d" % ks, PP[i] + DD[i] * .002, .0066 * s, "BrassEdge", group="torso", seg=6, rings=4)

    # ---- girdle: wide leather with brass rims, bronze dawn buckle
    c.band("girdle", "torso", (0, .012, zb), Z, .060 * s, .008, "BootLeather", off=.0215, count=18, rows=3, bulge=.003, ink=0, group="torso")
    for dz in (-.030, .030):
        c.band("girdledge%.3f" % dz, "torso", (0, .012, zb + dz * s), Z, .009 * s, .0135, "BrassEdge", off=.0215, count=18, rows=2, bulge=.001, ink=0, group="torso")
    pb = c.ray("torso", (0, .012, zb), (0, -1, 0), .033)
    c.revolve("buckle", pb, (0, -1, 0), [(.036 * s, 0), (.036 * s, .006), (.029 * s, .011), (.019 * s, .014), (0, .014), (0, 0)], "Bronze", 18, ref=Z, bone="pelvis")
    c.ball("bucklegem", pb + vec(0, -.0145, 0), vec(.0105, .0075, .0128) * s, "DawnHolo", "pelvis", 10, 5)
    for i in range(6):
        a = (-.62 + 1.24 * i / 5)
        pq = c.ray("torso", (math.sin(a) * .16 * s, .012, zb), (math.sin(a), -math.cos(a), 0), .035)
        c.ball("girdlestud%d" % i, pq, .0058 * s, "BrassEdge", "pelvis", 6, 4)

    # ---- short pleated brocade capelet on the cape bone, gold hem
    nu, nv = 7, 6
    rows = []
    for i in range(nu):
        uu = -1 + 2 * i / (nu - 1)
        col = []
        for j in range(nv):
            t = j / (nv - 1)
            zt_ = S["neck"] + (.026 - .034 * uu * uu) * s
            x = uu * (.168 + .075 * t) * s + .014 * s * t * math.sin(uu * 5.5 + t * 1.2)
            y = (.094 + .038 * t + .028 * t * t) * s + .010 * s * t * math.sin(uu * 7 + .5)
            z = zt_ - t * (S["neck"] + .026 * s - (S["waist"] - .045 * s)) * (1 - .10 * uu * uu)
            col.append(vec(x, y, z))
        rows.append(col)
    rows = np.array(rows)
    c.cape("capelet", "SootBrocade", rows, thick=.0072, ink=0, top=.095)
    zc0 = rows[:, 0, 2].max(); wcap = capeweight(c, .095, zc0)
    c.tube("capelethem", [p + vec(0, .0042, .0008) for p in rows[:, -1]], .0058 * s, "BrassEdge", wcap, 5)
    for i in (0, nu - 1, 3):
        c.tube("capeletrib%d" % i, [p + vec(0, .0042, 0) for p in rows[i]], (.0042 if i != 3 else .0036) * s, "BrassEdge", wcap, 4)

    # ---- flared knee-length ink coat skirt: four thigh-bound panels with gold hem braid and front edging
    zt0 = zb - .010 * s; zt1 = S["kneeZ"] + .085 * s
    skspec = ((np.radians(np.linspace(-95, -8, 8)), "coatTailFrontR", (0, -1, 0), "R"),
              (np.radians(np.linspace(8, 95, 8)), "coatTailFrontL", (0, -1, 0), "L"),
              (np.radians(np.linspace(185, 272, 8)), "coatTailBackR", (0, 1, 0), "R"),
              (np.radians(np.linspace(88, 175, 8)), "coatTailBackL", (0, 1, 0), "L"))
    hemline(c, "InkCoat", zt0, zt1, .178 * s, .288 * s, .140 * s, .230 * s, .012, 5.5, .055, skspec, .008,
            hem_mat="BrassEdge", hem_r=.0058, cols=8, rows=8, edge_mat="BrassEdge", edge_cols=(0,), span=.46)

    # ---- slender dawn sabre upright in the right hand, curved blade with glowing rune fuller
    axs = unit(vec(-.10, -.22, .97))
    gR = c.hand("R", axs, .0140 * s, tris=350)
    ex = unit(np.cross(vec(0, 1, 0), axs)); ez = unit(np.cross(axs, ex))
    c.tube("grip", [gR + axs * t * s for t in (-.070, -.046, -.018, .010, .036, .056)], np.array([.0118, .0152, .0148, .0152, .0152, .0128]) * s, "BootLeather", "handR", 8)
    for t in (-.052, -.026, 0, .026, .048):
        c.tube("gripwire%.3f" % t, ringpts(gR + axs * t * s, axs, .0160 * s, 8), .0016 * s, "BrassEdge", "handR", 4, closed=True)
    c.ball("pommel", gR - axs * .084 * s, vec(.0205, .0205, .0205) * s, "Bronze", "handR", 10, 6)
    c.ball("pommelgem", gR - axs * .106 * s, vec(.0085, .0085, .0115) * s, "DawnHolo", "handR", 8, 5)
    c.box("guard", gR + axs * .066 * s, (.112 * s, .020 * s, .024 * s), "Bronze", "handR", axes=(ex, ez, axs), bevel=.0042 * s)
    for sg in (-1, 1):
        c.ball("quillon%d" % sg, gR + axs * .066 * s + ex * sg * .055 * s, vec(.0105, .010, .0105) * s, "BrassEdge", "handR", 8, 5)
        c.ball("guardstud%d" % sg, gR + axs * .066 * s + ex * sg * .024 * s + ez * .0105 * s, .0048 * s, "DawnHolo", "handR", 6, 4)
    bow = [gR + axs * (.066 - .130 * t) * s + ex * (.050 * (1 - t) + .020 * t + .045 * math.sin(math.pi * t)) * s + ez * .003 * s for t in np.linspace(0, 1, 7)]
    c.tube("knuckle", bow, .0040 * s, "BrassEdge", "handR", 5)
    zs = [.076, .140, .260, .380, .500, .600, .680, .745]
    ws = [.019, .022, .021, .019, .018, .018, .022, .026]
    cb = lambda z: .040 * ((z - .076) / .73) ** 2
    out = [((cb(z) + w), z) for z, w in zip(zs, ws)] + [(cb(.800), .800)] + [(cb(z) - w, z) for z, w in zip(reversed(zs), reversed(ws))]
    c.prism("blade", [(x * s, z * s) for x, z in out], gR, ex, axs, .0085 * s, "HonedSteel", edge=.45, bone="handR")
    zr = [.105, .160, .220, .280, .340, .400, .460, .520, .565]
    rr = np.array([.0016, .0024, .0022, .0026, .0024, .0026, .0024, .0022, .0016]) * s
    for q in (-1, 1):
        c.tube("runeglow%d" % q, [gR + ex * (cb(z) * s) + axs * (z * s) + ez * (q * .0052 * s) for z in zr], rr, "DawnHolo", "handR", 4)

    # ---- left hand: relaxed fist with a brass signet
    axl = unit(vec(.10, -.16, .97))
    gL = c.hand("L", axl, .0135 * s, tris=320)
    c.tube("signet", ringpts(gL + axl * .028 * s + vec(-.015, 0, 0) * s, axl, .0120 * s, 10), .0025 * s, "BrassEdge", "handL", 4, closed=True)
    return c




# ================================================================ IMPERATOR
def imperator():
    c = Cast("imperator", dict(L=(18, 24, 60, -18), R=(-8, 20, 86, 6)),
             dict(muscle=1.18, belly=.22, limb=1.10, depth=1.10, neck=1.16, stance=.118, hunch=.15))
    S, s, H, u = c.S, c.s, c.H, c.hh / .245
    shL, shR, elL, elR, wrL, wrR = (S[k] for k in ("shL", "shR", "elL", "elR", "wrL", "wrR"))
    zb = S["hips"] + .060 * s
    print("IMP S", {k: [round(float(x), 3) for x in v] for k, v in S.items() if isinstance(v, np.ndarray)})

    # ---- skin: full body under the armour (bare arms and knees), head with pearl whites
    c.body(1200)
    c.head(1220, hair="Hair", features=False, p=dict(w=1.04, jaw=1.12, chin=1.12, brow=1.35, nose=1.18, nose_w=1.12, bend=.003, cheek=1.10, hollow=1.15, crease=1.2, lips=.9, eye=.98))
    # t49 face v2: donor skin/lips/iris, warm EyeWhite sclera, sculpted lids/lashes/brows under the laurel wreath
    c.face_detail(iris="brown", fullness=.86, width=.98)
    at, u = c.at, c.u

    # ---- silver-grey hair and short curled beard
    yc0 = float(at(0, 0, 0)[1])
    hw = lambda p: (.0015 * np.sin(np.arctan2(p[:, 0], p[:, 1] - yc0) * 23 + (p[:, 2] - c.chin) / u * 24) + .0008 * np.sin((p[:, 2] - c.chin) / u * 66 + p[:, 0] * 19)) * ss((p[:, 2] - c.chin) / u, .05, .15)
    c.shell("hair", "head", .0115, hairclip(c, .205, .128, .066), at(-.112, -.14, -.02), at(.112, .148, .29), 270, "Hair", h=.0064, wrinkle=hw, bone="head")
    def beardclip(p):
        xl = p[:, 0] / u; yl = (p[:, 1] - yc0) / u; zl = (p[:, 2] - c.chin) / u
        top = .036 + .022 * ss(np.abs(xl), .018, .055)
        return np.maximum(np.maximum(zl - top, -.028 - zl), np.maximum((yl - .008) * 8, (np.abs(xl) - .078) * 10))
    bw = lambda p: (.0022 * np.sin((p[:, 0] / u) * 78 + (p[:, 2] - c.chin) / u * 42) + .0013 * np.sin((p[:, 1] / u) * 86 - (p[:, 2] - c.chin) / u * 31)) * ss(.11 - (p[:, 2] - c.chin) / u, .0, .03)
    c.shell("beard", "head", .0080, beardclip, at(-.095, -.125, -.036), at(.095, .028, .075), 235, "Hair", h=.0070, wrinkle=bw, bone="head")
    # silver moustache sweeping round the upper lip from beneath the nose
    for sg in (-1, 1):
        mp = []
        for t in np.linspace(0, 1, 6):
            xl = sg * (.004 + .038 * t + .012 * t * t); zl = .069 + .002 * t - .013 * t * t
            mp.append(c.ray(c.f_head, at(xl, .030, zl), vec(0, -1, 0), .0030))
        c.tube("moustache%d" % sg, mp, np.array([.0036, .0046, .0048, .0042, .0034, .0022]) * u, "Hair", "head", 4)

    # ---- gilded laurel wreath: two stems from the nape to the brow, each carrying 5 trailing gold leaves
    o = at(0, .014, .160)
    stem = {}
    for sg in (-1, 1):
        pts = []
        for t in np.linspace(0, 1, 13):
            th = sg * math.radians(174 - 168 * t)
            zloc = .210 + .024 * math.sin(math.pi * t)
            tgt = at(math.sin(th) * .152, .012 - math.cos(th) * .164, zloc)
            pts.append(c.ray(c.f_head, o, tgt - o, .0195))
        stem[sg] = np.array(pts)
        c.tube("laurelstem%d" % sg, pts, .0056 * u, "BrassEdge", "head", 4)
        for i in range(2, 12, 2):
            p = stem[sg][i]; p0 = stem[sg][i - 1]; p1 = stem[sg][min(i + 1, 12)]
            tg = unit(p1 - p0)
            nrad = unit(vec(p[0] - o[0], p[1] - o[1], p[2] - o[2]))
            for tilt in (-.55, .55):
                dirv = unit(unit(tg + Z * .42) + sg * unit(np.cross(Z, nrad)) * tilt)
                L = .040 * u
                lp = [p + nrad * .0035 + dirv * (L * q) + Z * (.004 * u * q * q) for q in (0, .30, .62, .88, 1.0)]
                rr = np.array([.0022, .0068, .0080, .0060, .0016]) * u * (1.0 if tilt > 0 else .82)
                c.tube("laurel%s%d%+d" % (sg, i, int(tilt * 100)), lp, rr, "BrassEdge", "head", 4, flat=.30, ref=unit(np.cross(dirv, nrad)))
        c.ball("laurelberry%d" % sg, stem[sg][12] + Z * .004 * u + vec(0, -.003 * u, 0), .0062 * u, "BrassEdge", "head", 6, 4)

    # ---- gilded-bronze feather cuirass with brass neckline and hem, aether rune-wheel on the right breast
    c.shell("cuirass", "torso", .021, lambda p: np.maximum(p[:, 2] - (S["neck"] - .022 * s), (S["hips"] + .050 * s) - p[:, 2]),
            (-.36, -.32, S["hips"] + .01 * s), (.36, .34, S["neck"] + .02 * s), 760, "GildedBronze", h=.0108, group="torso",
            wrinkle=lambda p: .0011 * np.sin(np.arctan2(p[:, 0], -(p[:, 1] - .012)) * 12 + (p[:, 2] - S["hips"]) * 24) * ss(S["hips"] + .18 * s - p[:, 2], 0, .12))
    c.band("necktrim", "torso", (0, .012, S["neck"] - .026 * s), Z, .013 * s, .0115, "BrassEdge", off=.024, count=14, rows=2, bulge=.0015, ink=0, rmax=.34, group="torso")
    c.band("cuirasshem", "torso", (0, .012, S["hips"] + .055 * s), Z, .017 * s, .0135, "BrassEdge", off=.025, count=14, rows=2, bulge=.0015, ink=0, rmax=.34, group="torso")
    pchest = c.ray("torso", (-.072 * s, .012, S["chest"] + .022 * s), (0, -1, 0), .030)
    wtor = lambda V: c.weights(V, "torso")
    emblem(c, "chestglyph", pchest + vec(0, -.004, 0), .046 * s, (0, -1, 0), mat="AetherGlyph", thick=.008 * s, bone=wtor)
    c.tube("chestring", ringpts(pchest + vec(0, -.006, 0), (0, -1, 0), .052 * s, 18), .0055 * s, "BrassEdge", wtor, 4, closed=True)
    c.ball("chesthub", pchest + vec(0, -.010, 0), vec(.0095, .007, .0095) * s, "AetherCore", wtor, 6, 4)

    # ---- oxblood velvet sash worn from the left shoulder to the right hip, brass embroidered borders
    o = vec(0, .012, S["chest"] - .010 * s); ns = unit(vec(-.80, 0, .60)); ps = vec(.60, 0, .80)
    c.band("sash", "torso", o, ns, .118 * s, .010, "OxbloodVelvet", off=.029, count=16, rows=3, bulge=.0045, ink=0, rmax=.5, group="torso")
    for sg in (-1, 1):
        c.band("sashborder%d" % sg, "torso", o + ps * (sg * .060 * s), ns, .009 * s, .0125, "BrassEdge", off=.029, count=16, rows=2, bulge=.001, ink=0, rmax=.5, group="torso")
    # a small velvet rosette where the sash crosses the heart, with an aether core
    qr = c.ray("torso", (.055 * s, .012, S["chest"] + .085 * s), (0, -1, 0), .044)
    c.revolve("sashbrooch", qr, (0, -1, 0), [(.026 * s, 0), (.026 * s, .005), (.020 * s, .009), (.011 * s, .012), (0, .0125), (0, 0)], "BrassEdge", 12, ref=Z, bone=wtor)
    c.ball("sashgem", qr + vec(0, -.0135, 0), vec(.0095, .0075, .0095) * s, "AetherCore", wtor, 6, 4)

    # ---- bare arms: gilded feather pauldrons rigid on the upper arms, bronze arm rings, brass studs
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
        ax, fx = unit(el - sh), unit(wr - el)
        c.band("pauldron" + sd, "arm" + sd, sh + ax * .060 * s, ax, .086 * s, .011, "GildedBronze", off=.018, count=12, rows=3, bulge=.0065, flare=.014, ink=0, rmax=.15, bone="upperArm" + sd)
        c.band("pauldroncrown" + sd, "arm" + sd, sh + ax * .026 * s, ax, .050 * s, .010, "GildedBronze", off=.015, count=10, rows=2, bulge=.008, flare=.018, ink=0, rmax=.15, bone="upperArm" + sd)
        c.band("pauldronrim" + sd, "arm" + sd, sh + ax * .106 * s, ax, .012 * s, .0145, "BrassEdge", off=.019, count=10, rows=2, bulge=.0015, ink=0, rmax=.15, bone="upperArm" + sd)
        for j in (-2, 0, 2):
            pp = c.surface_ring("arm" + sd, sh + ax * .106 * s, ax, 12, ref=(sg, 0, 0), rmax=.15, off=.0345)[0][j]
            c.ball("pauldronstud%s%d" % (sd, j), pp, .0062 * s, "BrassEdge", bone="upperArm" + sd, seg=6, rings=4)
        c.band("armilla" + sd, "arm" + sd, sh + ax * .215 * s, ax, .022 * s, .0075, "GildedBronze", off=.007, count=10, rows=2, bulge=.0025, ink=0, rmax=.13, group="arm" + sd)
        c.band("armillarim" + sd, "arm" + sd, sh + ax * .228 * s, ax, .007 * s, .010, "BrassEdge", off=.007, count=10, rows=2, bulge=.001, ink=0, rmax=.13, group="arm" + sd)

    # ---- oxblood velvet pteruges with brass-tipped stole weights, wide leather cincture, bronze aether buckle
    c.pteruges("pteruges", "OxbloodVelvet", z=zb - .010 * s, length=.235 * s, n=12, off=.030, thick=.006, fill=.90, flare=.040, rows=4, ink=False)
    c.band("cincture", "torso", (0, .012, zb), Z, .070 * s, .010, "RegalLeather", off=.030, count=16, rows=3, bulge=.004, ink=0, rmax=.5, group="torso")
    for dz in (-.034, .034):
        c.band("cincturetrim%.3f" % dz, "torso", (0, .012, zb + dz * s), Z, .0085 * s, .015, "BrassEdge", off=.030, count=14, rows=2, bulge=.001, ink=0, rmax=.5, group="torso")
    pb = c.ray("torso", (0, .012, zb), (0, -1, 0), .044)
    c.revolve("buckle", pb, (0, -1, 0), [(.050 * s, 0), (.050 * s, .007), (.044 * s, .013), (.032 * s, .017), (.016 * s, .018), (0, .018), (0, 0)], "BrassEdge", 16, ref=Z, bone="pelvis")
    c.ball("bucklegem", pb + vec(0, -.0185, 0), vec(.015, .009, .015) * s, "AetherCore", "pelvis", 8, 4)
    for i in range(10):
        a = 2 * math.pi * (i + .5) / 10
        c.ball("bucklerivet%d" % i, pb + vec(math.cos(a) * .043 * s, -.0105, math.sin(a) * .043 * s), .0045 * s, "BrassEdge", "pelvis", 6, 4)
    # brass weights on the computed tips of all 14 velvet pteruges strips (same ray/flare maths as kit.pteruges)
    zpt = zb - .010 * s
    for i in range(12):
        th = math.radians((i + .5) / 12 * 360)
        d = vec(math.sin(th), -math.cos(th), 0)
        zz = zpt - .235 * s * 1.03
        q = c.ray("body", (0, .01, max(zpt - .02, S["hips"] - .03)), d, .030)
        mm = c.ray("body", (0, .01, max(zz, S["hips"] - .10 * s)), d, .030)
        if np.linalg.norm(mm[:2]) > np.linalg.norm(q[:2]):
            q = mm
        tip = vec(q[0], q[1], zz) + d * (.040 + .004 + .0028)
        c.ball("pterweight%d" % i, tip, vec(.0105, .0105, .0135), "BrassEdge", lambda V: c.weights(V, "leg", split=.14), 5, 3)

    # ---- gilded feather greaves with brass rims, a front ridge and a bronze knee boss on each shin
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        an, kn = S["an" + sd], S["kn" + sd]
        ax = unit(kn - an)
        oc = an + (kn - an) * .52
        c.band("greave" + sd, "leg" + sd, oc, ax, .270 * s, .0065, "GildedBronze", off=.008, count=12, rows=3, bulge=.004, ink=0, rmax=.16, span=230, ref=(0, -1, 0), bone="shin" + sd)
        for tt in (-.132, .132):
            c.band("greavetrim%s%+.3f" % (sd, tt), "leg" + sd, oc + ax * tt * s, ax, .010 * s, .010, "BrassEdge", off=.008, count=12, rows=2, bulge=.001, ink=0, rmax=.16, span=230, ref=(0, -1, 0), bone="shin" + sd)
        pts = []
        for t in (.12, .24, .36, .48, .60, .72, .84, .94):
            zz = kn[2] + (an[2] - kn[2]) * t
            pts.append(c.ray("leg" + sd, vec(an[0], an[1], zz), (0, -1, 0), .0150))
        c.tube("greavridge" + sd, pts, np.array([.0062, .0070, .0068, .0064, .0060, .0056, .0050, .0044]) * s, "BrassEdge", "shin" + sd, 4)
        pk = c.ray("leg" + sd, vec(kn[0], kn[1], kn[2] - (kn[2] - an[2]) * .155), (0, -1, 0), .017)
        c.ball("kneeboss" + sd, pk, vec(.022, .015, .024) * s, "BrassEdge", "shin" + sd, 8, 5)
        c.ball("kneegem" + sd, pk + vec(0, -.015 * s, 0), vec(.0085, .006, .0095) * s, "AetherCore", "shin" + sd, 6, 4)

    # ---- bare feet in leather sandals: shaped toes, sole, two instep straps, a gilded anklet
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        an, toe, kn = S["an" + sd], S["toe" + sd], S["kn" + sd]
        x0, x1 = an[0], toe[0]
        c.foot(sd, 200, mat="Skin", bare=True)
        out = [(x0 - .036 * s, .060 * s), (x0 - .040 * s, 0), (x1 - .045 * s, -.10 * s), (x1 - .038 * s, -.172 * s), (x1 - sg * .012 * s, -.198 * s),
               (x1 + .038 * s, -.164 * s), (x1 + .046 * s, -.10 * s), (x0 + .039 * s, 0), (x0 + .036 * s, .060 * s), (x0, .090 * s)]
        c.prism("sole" + sd, out, (0, 0, .0065), (1, 0, 0), (0, 1, 0), .013, "RegalLeather", bone="foot" + sd)
        for i, (y, top, r) in enumerate(((-.085, .078, .0062), (-.138, .050, .0058))):
            src = [vec(x0 - sg * .036 * s, y * s, .018 * s), vec(x0 - sg * .024 * s, y * s - .004 * s, top * .90 * s), vec(x0 + sg * .004, y * s - .008 * s, top * s * 1.02 + .010 * s), vec(x0 + sg * .030 * s, y * s - .004 * s, top * .90 * s), vec(x0 + sg * .040 * s, y * s, .018 * s)]
            c.tube("sandstrap%s%d" % (sd, i), src, r * s, "RegalLeather", "foot" + sd, 4)
        c.band("anklet" + sd, "leg" + sd, an + unit(kn - an) * .060 * s, unit(kn - an), .024 * s, .0075, "BrassEdge", off=.012, count=12, rows=2, bulge=.0025, ink=0, rmax=.12, bone="shin" + sd)

    # ---- great oxblood velvet cloak with gold hem, side braid and folds, on the cape bone
    nu, nv = 8, 10
    rows = []
    for i in range(nu):
        uu = -1 + 2 * i / (nu - 1)
        col = []
        for j in range(nv):
            t = j / (nv - 1)
            zt_ = S["neck"] + (.024 - .052 * uu * uu) * s
            x = uu * (.232 + .170 * t ** 1.05) * s + .024 * s * t * math.sin(uu * 4.0 + t * 1.3)
            y = (.150 + .110 * t + .106 * t ** 1.9) * s + .022 * s * t * math.sin(uu * 5.6 + .8) + .010 * s * t * math.sin(uu * 10 + t * 2)
            z = zt_ - t * (S["neck"] + .024 * s - .245) * (1 - .10 * uu * uu)
            col.append(vec(x, y, z))
        rows.append(col)
    rows = np.array(rows)
    c.cape("cloak", "OxbloodVelvet", rows, thick=.009, ink=0, top=.12)
    zc0 = rows[:, 0, 2].max(); wcap = capeweight(c, .12, zc0)
    c.tube("cloakhem", [p + vec(0, .0052, .001) for p in rows[:, -1]], np.array([.0085 * s] * nu), "BrassEdge", wcap, 4)
    for i in (0, nu - 1):
        c.tube("cloakedge%d" % i, [p + vec(0, .0052, 0) for p in rows[i]], .0062 * s, "BrassEdge", wcap, 4)
    for i in (2, 4, 6):
        c.tube("cloakfold%d" % i, [p + vec(0, .0052, 0) for p in rows[i]], .0042 * s, "BrassEdge", wcap, 4)

    # ---- gilded fibulae with aether stones and a gold chain across the collar bones
    zch = shL[2] + .018 * s; x0 = .095 * s
    for sg in (-1, 1):
        p = c.ray("torso", (sg * x0, .012, zch), (sg * .32, -1, 0), .030)
        nb = unit(vec(sg * .32, -1, -.08))
        c.revolve("fibula%d" % sg, p, nb, [(.032 * s, -.002), (.032 * s, .005), (.026 * s, .009), (.014 * s, .012), (0, .0125), (0, -.002)], "BrassEdge", 12, ref=Z, bone="chest")
        c.ball("fibulagm%d" % sg, p + nb * .0128, vec(.0105, .0105, .0105) * s, "AetherCore", "chest", 6, 4)
    pts = []
    for t in np.linspace(-1, 1, 11):
        pts.append(c.ray("torso", (t * x0, .012, zch - .040 * s * (1 - t * t)), (0, -1, 0), .041 + .006 * (1 - t * t)))
    c.tube("chaingold", pts, .0040 * s, "BrassEdge", "chest", 4)

    # ---- sceptre of the aether wheel upright in the right hand
    ax = unit(vec(-.05, -.12, 1.0))
    gR = c.hand("R", ax, .0160 * s, tris=340)
    c.tube("haft", [gR + ax * t * s for t in (-.470, -.40, -.30, -.20, -.10, 0, .10, .20, .30, .40, .47, .52, .565)], .0125 * s, "Ebony", "handR", 6)
    c.tube("haftwrap", [gR + ax * t * s for t in (-.118, -.095, -.060, -.025, .010, .045, .078, .112)], np.array([.0145, .0172, .0168, .0174, .0170, .0174, .0168, .0148]) * s, "RegalLeather", "handR", 6)
    for t in (-.122, -.004, .116):
        c.tube("haftring%.3f" % t, ringpts(gR + ax * t * s, ax, .0192 * s, 12), .0042 * s, "BrassEdge", "handR", 4, closed=True)
    c.ball("butt", gR - ax * .478 * s, vec(.022, .022, .027) * s, "BrassEdge", "handR", 8, 5)
    c.ball("buttgem", gR - ax * .508 * s, vec(.010, .010, .012) * s, "AetherCore", "handR", 6, 4)
    c.revolve("finialcollar", gR + ax * .530 * s, ax, [(.020 * s, 0), (.031 * s, .004 * s), (.034 * s, .014 * s), (.026 * s, .028 * s), (.017 * s, .040 * s), (.015 * s, .056 * s), (0, .057 * s)], "BrassEdge", 12, ref=vec(1, 0, 0), bone="handR")
    C = gR + ax * .650 * s
    emblem(c, "sceptreward", C, .062 * s, (0, -1, 0), mat="AetherGlyph", thick=.011 * s, bone="handR", n=24)
    emblem(c, "sceptrewardb", C + vec(0, .003 * s, 0), .062 * s, (0, 1, 0), mat="AetherGlyph", thick=.011 * s, bone="handR", n=24)
    ringp = ringpts(C, (0, -1, 0), .068 * s, 16)
    c.tube("wheelrim", ringp, .0062 * s, "BrassEdge", "handR", 4, closed=True)
    c.tube("wheelrimb", [p + vec(0, .022 * s, 0) for p in ringp], .0062 * s, "BrassEdge", "handR", 4, closed=True)
    for i in range(10):
        a = 2 * math.pi * i / 10 + .1
        rad = vec(math.cos(a), 0, math.sin(a))
        c.tube("wheelray%d" % i, [C + vec(0, .005 * s, 0) + rad * (.070 * s) + vec(0, -.004 * s, 0), C + vec(0, .005 * s, 0) + rad * (.088 * s) + vec(0, -.002 * s, 0), C + vec(0, .005 * s, 0) + rad * (.106 * s) + (rad * .004 * s) * 0], np.array([.0080, .0050, .0012]) * s, "BrassEdge", "handR", 4)
    c.ball("wheelhub", C + vec(0, -.010 * s, 0), vec(.015, .009, .015) * s, "AetherCore", "handR", 8, 4)
    c.ball("wheelhubb", C + vec(0, .012 * s, 0), vec(.015, .009, .015) * s, "AetherCore", "handR", 8, 4)
    for sg in (-1, 1):
        hp = []
        for a in np.radians(np.linspace(-98, 46, 8)):
            hp.append(C + vec(sg * .088 * s * math.cos(a), 0.0, -.006 * s + .088 * s * math.sin(a) - .006 * s * 0))
        rads = np.array([.0125, .0135, .0125, .0108, .0088, .0070, .0052, .0034]) * s
        c.tube("wheelhorn%d" % sg, hp, rads, "BrassEdge", "handR", 5)
        c.ball("wheelhorngem%d" % sg, hp[0] + vec(0, -.008 * s, 0), vec(.010, .007, .012) * s, "AetherCore", "handR", 6, 4)

    # ---- gilded orb with aether finial cupped in the left hand
    gL = c.hand("L", Z, .0300 * s, tris=320, reach=.060)
    c.ball("orb", gL, vec(.050, .050, .050) * s, "GildedBronze", "handL", 12, 8)
    c.tube("orbring1", ringpts(gL + vec(0, 0, .012 * s), Z, .0505 * s, 18), .0052 * s, "BrassEdge", "handL", 4, closed=True)
    c.tube("orbring2", ringpts(gL + vec(0, 0, -.012 * s), Z, .0505 * s, 18), .0052 * s, "BrassEdge", "handL", 4, closed=True)
    c.ball("orbfinial", gL + vec(0, 0, .056 * s), vec(.016, .016, .020) * s, "AetherCore", "handL", 8, 5)
    c.revolve("orbcrown", gL + vec(0, 0, .046 * s), Z, [(.020 * s, 0), (.024 * s, .004 * s), (.016 * s, .010 * s), (.010 * s, .013 * s), (0, .014 * s)], "BrassEdge", 10, ref=vec(1, 0, 0), bone="handL")
    return c


BUILDERS = {"sovereign_male": sovereign_male, "sovereign_female": sovereign_female, "imperator": imperator}


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ids = [a for a in argv if not a.startswith("--")] or list(BUILDERS)
    install_brief()
    os.makedirs(OUT_TMP, exist_ok=True)
    for cid in ids:
        if cid not in BUILDERS:
            print("NO_BUILDER", cid); continue
        bpy.ops.wm.read_homefile(use_empty=True)
        K._TEX.clear(); _EMIT.clear()
        budget_textures(cid)
        t0 = time.time()
        c = BUILDERS[cid]()
        rep = c.finish()
        print("BUILT", cid, "%.1fs" % (time.time() - t0), "tris", rep["rigged"]["triangles"], "bytes", rep["rigged"]["bytes"], "parts", len(rep.get("parts", [])))
        print("FAILURES", cid, rep["failures"])
        print("WEIGHTS", cid, rep["weights"])
        print("BBOX", cid, rep["rigged"]["bbox_min"], rep["rigged"]["bbox_max"])
        print("IMAGES", cid, [(i["name"], i["bytes"]) for i in rep["rigged"]["images"]], sum(i["bytes"] for i in rep["rigged"]["images"]))
        pt = rep.get("parts", {})
        print("PARTS_TABLE", cid, json.dumps(pt if isinstance(pt, dict) else pt)[:3000])
        with open(os.path.join(OUT_TMP, cid + "_audit.json"), "w") as f:
            json.dump(rep, f, indent=1, default=float)
        if "--no-deform" not in argv:
            d = K.deform_report(cid)
            rep["deformation"] = d
            with open(os.path.join(OUT_TMP, cid + "_audit.json"), "w") as f:
                json.dump(rep, f, indent=1, default=float)
            for pn, pv in d.items():
                if isinstance(pv, dict) and "edges_over_2x" in pv:
                    print("DEFORM", cid, pn, "p99", round(pv["p99_stretch"], 3), "max", round(pv["max_stretch"], 3), "min", round(pv["min_ratio"], 3), "under10", pv["triangles_under_10pct_area"], "over2x", pv["edges_over_2x"])
        if "--no-preview" not in argv:
            K.render_preview(cid)
            print("PREVIEW", cid, "done %.1fs" % (time.time() - t0))
    print("ROYALS_DONE")


if __name__ == "__main__":
    main()
