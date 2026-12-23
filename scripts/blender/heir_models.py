#!/usr/bin/env python3
"""Build the two bespoke imperial heir models from the established portraits.
heir_female: the daughter portrait — teal/ivory court dress, gold laurel, crimson sash and glowing codex scroll.
heir_male: the son portrait — youthful bare-faced patrician in teal court tunic, gold laurel and red sash.
Reuses the validated mesh helper libraries and exports only the character objects.
"""
import bpy, json, math, os, sys, time, hashlib
from pathlib import Path
from mathutils import Matrix, Vector
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import madchen_vanguard as mv
import civic_characters as cc

def _sex_arg():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    for a in argv:
        if a.startswith("sex="): return a.split("=",1)[1]
    return os.environ.get("HEIR_SEX", "female")

def _set(mat, rgb, metallic=None, roughness=None, emission=None, strength=None):
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None: return
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
    mat.diffuse_color = (*rgb, 1.0)
    if metallic is not None: bsdf.inputs["Metallic"].default_value = metallic
    if roughness is not None: bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        try:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = strength or 1.0
        except Exception: pass

def build_female():
    mv.reset_scene()
    col = mv.new_collection("COL_HEIR_FEMALE")
    ctx = mv.Ctx("HFE", col, {})
    mv._ACTIVE = ctx
    m = mv.make_materials_madchen()
    ctx.mats = m
    # daughter art: deep teal silk with ivory draped bands, crimson/gold sash, gold laurel.
    m["coat"] = mv.make_material("MAT-HFE-TealCourtSilk", (0.016, .145, .175), 0.12, 0.38)
    m["coat_dark"] = mv.make_material("MAT-HFE-TealShadow", (0.006, .040, .060), 0.10, 0.46)
    m["trouser"] = mv.make_material("MAT-HFE-IvoryLinen", (0.42, .34, .235), 0.0, 0.70)
    m["crimson"] = mv.make_material("MAT-HFE-CrimsonSash", (0.30, .030, .035), 0.05, 0.53)
    m["leather"] = mv.make_material("MAT-HFE-Leather", (0.12, .035, .022), 0.0, 0.52)
    _set(m["crimson"], (0.30,.030,.035), 0.05, .53)
    for fn in (mv.build_boots, mv.build_legs, mv.build_skirt, mv.build_bodice, mv.build_collar,
               mv.build_front, mv.build_sash, mv.build_arms, mv.build_head, mv.build_hair,
               mv.build_diadem):
        fn(m)
    # Distinctive female heir prop: a vertically held, glowing codex scroll instead of a sword.
    cx, cy, cz = 0.350, -0.197, 1.040
    mv.box("HeirScrollPage", (0.112, 0.014, 0.360), (cx, cy, cz), m["cyan"], bevel=0.012, segments=2)
    mv.box("HeirScrollInnerGlow", (0.077, 0.006, 0.300), (cx, cy-0.009, cz), m["cyan_dim"], bevel=0.004, segments=1)
    for i, z in enumerate((1.188, 1.105, 1.020, .935)):
        w = (0.056, 0.069, 0.047, .063)[i]
        mv.box("HeirScrollGlyph%d" % i, (w, .008, .010), (cx - .032 + w*.5, cy - .017, z), m["gold_hi"], bevel=.002, segments=1)
        if i < 3:
            mv.box("HeirScrollGlyphDot%d" % i, (.014, .008, .010), (cx + .044, cy - .017, z - .025), m["cyan_hi"], bevel=.002, segments=1)
    for tag, z in (("Top", 1.244), ("Bottom", .836)):
        mv.limb("HeirScrollRoller"+tag, (cx-.073, cy-.002, z), (cx+.073, cy-.002, z), .0165, .0165, m["gold"], segs=14)
        for sgn, st in ((1,"L"),(-1,"R")):
            mv.ellipsoid("HeirScrollRollerKnob"+tag+st, (.022,.022,.022), (cx+sgn*.083, cy-.002, z), m["gold_hi"], segs=12, rings=5)
    for sgn in (1,-1):
        mv.box("HeirScrollEdge%s" % ("L" if sgn>0 else "R"), (.009,.018,.364), (cx+sgn*.061,cy,cz), m["gold"], bevel=.003, segments=1)
    mv.box("HeirScrollSeal", (.032,.019,.036), (cx, cy-.018, 1.050), m["gold"], bevel=.007, segments=2)
    mv.ellipsoid("HeirScrollSealGem", (.012,.007,.015), (cx, cy-.030, 1.050), m["crimson"], segs=10, rings=4)
    # an ivory shoulder mantle echoes the daughter portrait without masking the crimson sash
    for sgn, tag in ((1,"L"),(-1,"R")):
        mv.leaf("HeirMantle"+tag, (sgn*.185,-.060,1.540), (sgn*.305,-.005,1.315), .122,.030,m["trouser"],normal=(sgn*.35,-1,.30),widest=.46)
        mv.leaf("HeirMantleTrim"+tag, (sgn*.185,-.078,1.548), (sgn*.300,-.025,1.325), .022,.024,m["gold_hi"],normal=(sgn*.35,-1,.30),widest=.44)
    return ctx

def build_male():
    mv.reset_scene()
    ctx = cc.build_citizen()
    m = ctx.mats
    m["gold_hi"] = m["gold"]
    m["cyan"] = cc._new_material("MAT-HFE-MaleCodexCyan", (0.01, .36, .44), 0.08, 0.28, emission=(0.02, .68, .78), emission_strength=1.4)
    # Remove the old veteran armour, scars, beard and gun to leave a young clean-shaven patrician.
    drop = ("Pauldron","ChestCuirass","CuirassEdge","CuirassTop","CuirassRivet","ChestEagle",
            "Gorget","GorgetTrim","HighCollar","CollarTrim","CollarWing","CollarWingTrim",
            "LapelSkull","Purity","Holster","Sidearm","BeltPouch","FaceScar","TempleGrey",
            "JawBeard","SideBeard","Moustache","ChinBeard","ChinBeardGrey")
    for obj in list(ctx.objects):
        if any(obj.name.startswith(p) or ("-"+p) in obj.name for p in drop):
            ctx.objects.remove(obj)
            bpy.data.objects.remove(obj, do_unlink=True)
    # teal-and-gold patrician palette from the son portrait; crimson sash remains.
    _set(m["charcoal"], (0.020,.117,.148), 0.02, .56)
    _set(m["worn"], (0.050,.208,.238), 0.02, .50)
    _set(m["dark"], (0.007,.035,.052), 0.0, .64)
    _set(m["crimson"], (0.32,.035,.040), 0.04, .55)
    cc._ACTIVE = ctx
    # Youthful short curls around the crown.
    for k, (x,y,z,rx,rz) in enumerate([(-.060,-.058,1.836,.030,.025),(-.026,-.071,1.850,.032,.025),
        (.014,-.074,1.855,.034,.027),(.050,-.060,1.845,.030,.025),(.075,-.024,1.815,.025,.025),
        (-.076,-.024,1.815,.025,.025),(.0,-.058,1.866,.035,.021)]):
        cc.ellipsoid("HeirHeadCurl%d" % k, (rx,.034,rz), (x,y,z), m["hair"], segs=12, rings=5, rot=(-.15,0,0))
    # golden laurel, matching both son and daughter plates.
    rx, ry, cy, zc = .093, .100, -.032, 1.800
    cc.ellipse_band("HeirHeadLaurelBand", rx, ry, .0052, m["gold"], loc=(0,cy,zc), major_seg=28, minor_seg=5)
    for k in range(13):
        a = math.radians(-68 + 136*k/12)
        sa, ca = math.sin(a), math.cos(a)
        base = (rx*sa, cy - ry*ca, zc + .001)
        tip = ((rx+.018)*sa, cy - (ry+.018)*ca, zc + .001 + .038*(0.55+0.45*math.cos(a)))
        cc.leaf("HeirHeadLaurelLeaf%02d" % k, base, tip, .0150, .0062, m["gold"], normal=(sa,-ca,.35), widest=.40)
    cc.ellipsoid("HeirHeadLaurelGem", (.010,.006,.012), (0,cy-ry-.007,zc+.006), m["cyan"], segs=10, rings=4)
    # A small glowing household codex at his belt echoes the son portrait tablet.
    cc.box("HeirChestTabletFrame", (.116,.024,.152), (0.155,-.212,1.152), m["gold"], rot=(.10,.05,-.08), bevel=.012, segments=2)
    cc.box("HeirChestTabletGlass", (.089,.010,.111), (0.155,-.230,1.152), m["cyan"], rot=(.10,.05,-.08), bevel=.005, segments=1)
    for k in range(4): cc.box("HeirChestTabletCircuit%d" % k, (.036+(k%2)*.022,.007,.006), (0.149,-.239,1.190-k*.022), m["gold_hi"], rot=(.10,.05,-.08), bevel=.002)
    cc.torus("HeirChestBroochRim", .029, .008, m["gold"], loc=(0,-.186,1.330), rot=(math.pi/2,0,0))
    cc.ellipsoid("HeirChestBroochGem", (.018,.009,.019), (0,-.199,1.330), m["cyan"], segs=12, rings=4)
    # High-resolution half-cloak: teal court mantle behind both arms, leaving the
    # crossed crimson sash, brooch and son-portrait codex tablet visible from the front.
    cloak_rows = [(1.600,.235,.152,.018),(1.540,.300,.196,.016),(1.460,.346,.226,.014),
                  (1.350,.378,.244,.015),(1.230,.397,.250,.018),(1.090,.404,.252,.022),
                  (0.950,.394,.248,.026),(0.825,.376,.244,.028),(0.700,.360,.240,.030)]
    cc.wrap_sheet("HeirCourtMantle", cloak_rows, 44, 316, 43, .030, m["worn"], bulge=1.045)
    rim = []
    for j in range(45):
        a = math.radians(44 + (316-44)*j/44)
        rim.append((.360*math.sin(a)*1.045, .030 - .240*math.cos(a)*1.045, .700))
    cc.tube("HeirCourtMantleTrim", rim, .012, m["gold"], sides=6)
    return ctx

def normalise_and_report(ctx, sex):
    bpy.context.view_layer.update()
    lo,hi = cc.object_bounds(ctx.objects)
    raw_h = hi[2]-lo[2]
    k = 1.86/raw_h
    # Always normalise exactly to the cast height (previous tolerance skipped 1.8868m).
    for o in ctx.objects: o.matrix_basis = Matrix.Scale(k,4) @ o.matrix_basis
    bpy.context.view_layer.update()
    verts,tris = cc.mesh_stats(ctx.objects)
    lo,hi = cc.object_bounds(ctx.objects)
    mn=sorted({m.name for o in ctx.objects for m in o.data.materials if m})
    print("HEIR_MODEL_STATS", json.dumps({"sex":sex,"objects":len(ctx.objects),"verts":verts,"tris":tris,"materials":len(mn),"min":[round(v,4) for v in lo],"max":[round(v,4) for v in hi],"height":round(hi[2]-lo[2],4),"k":round(k,5)}),flush=True)
    assert abs(lo[2]) < 1e-3 and abs((hi[2]-lo[2])-1.86)<.01
    assert tris >= 12000, "triangle budget below high-res cast floor: %d"%tris
    return (verts,tris,mn)

def export_preview(ctx, sex):
    name = "heir_"+sex
    src = ROOT/"public"/"models"/(name+".glb")
    prev = ROOT/"docs"/"visuals"/("character_"+name+"_preview.png")
    src.parent.mkdir(parents=True,exist_ok=True); prev.parent.mkdir(parents=True,exist_ok=True)
    cc.export_glb(ctx.objects, src)
    print("HEIR_GLB", str(src), src.stat().st_size, hashlib.sha256(src.read_bytes()).hexdigest(), flush=True)
    # same studio and three-quarter framing as the established cast previews
    scene = bpy.context.scene
    mv._ACTIVE = ctx
    studio = mv.setup_studio_madchen(scene)
    pts = mv.world_points(ctx.objects)
    cam = studio["cam"]
    mv.position_lights_madchen(studio, 1.86, .93)
    cam.data.lens = mv.CAMERA_LENS
    cam_loc, look = mv.fit_view(pts, mv.CAMERA_DIRECTION, mv.CAMERA_LENS, (mv.PREVIEW_SIZE,mv.PREVIEW_SIZE), margin=mv.CAMERA_MARGIN)
    cam.location = cam_loc; mv.look_at(cam, look)
    worst, behind = mv.verify_framing(cam, pts, (mv.PREVIEW_SIZE,mv.PREVIEW_SIZE))
    print("HEIR_CAMERA", round(worst,4), behind, flush=True)
    if behind or worst > 1.0: raise RuntimeError("camera framing failed")
    scene.render.filepath = str(prev)
    bpy.ops.render.render(write_still=True)
    mv.strip_png_text_chunks(prev)
    print("HEIR_PREVIEW", str(prev), prev.stat().st_size, hashlib.sha256(prev.read_bytes()).hexdigest(), flush=True)

def main():
    sex = _sex_arg()
    if sex not in ("female","male"): raise SystemExit("unknown sex: "+sex)
    t0=time.time()
    ctx = build_female() if sex == "female" else build_male()
    normalise_and_report(ctx, sex)
    export_preview(ctx, sex)
    print("HEIR_DONE", sex, round(time.time()-t0,2), flush=True)

if __name__ == "__main__": main()