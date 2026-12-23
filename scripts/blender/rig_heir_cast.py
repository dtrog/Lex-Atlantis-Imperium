
import bpy, bmesh, os, json, math, re, hashlib
from mathutils import Vector, Quaternion, Matrix

ROOT = "/Users/damientrog/antigravity/Lex-Atlantis-Imperium"
SRC = os.path.join(ROOT, "public", "models")
OUT = os.path.join(ROOT, "public", "models", "rigged")
REPORT = "/tmp/rig-heir-classification-report.json"

MODELS = [m.strip() for m in os.environ.get("HEIR_RIG_MODELS", "heir_female,heir_male").split(",") if m.strip()]

# Rest-pose joint centres measured from the authored meshes (Blender metres, Z-up, faces -Y for humans; quadrupeds face +Y).
HS = {
 "civic_citizen": dict(hips=.87, waist=1.02, chest=1.29, neck=1.53, head=1.62, top=1.84, shL=(.30,-.02,1.48), shR=(-.30,-.02,1.48), elL=(.47,-.04,1.24), elR=(-.49,-.04,1.27), wrL=(.447,-.125,.93), wrR=(-.306,-.153,1.10), htL=(.44,-.16,.82), htR=(-.24,-.20,1.04), hpL=(.15,0,.87), hpR=(-.15,0,.87), knL=(.15,-.04,.57), knR=(-.15,-.04,.57), anL=(.15,0,.14), anR=(-.15,0,.14), toeL=(.15,-.19,.06), toeR=(-.15,-.19,.06), shoulderX=.29, kneeZ=.57, hipZ=.87, ankleZ=.14),
 "madchen_vanguard": dict(hips=.88, waist=1.03, chest=1.29, neck=1.51, head=1.60, top=1.85, shL=(.21,0,1.46), shR=(-.21,0,1.46), elL=(.30,.02,1.205), elR=(-.292,.02,1.20), wrL=(.33,-.10,1.01), wrR=(-.25,-.09,.99), htL=(.34,-.15,.91), htR=(-.25,-.12,.90), hpL=(.104,.01,.88), hpR=(-.104,.01,.88), knL=(.104,.0,.52), knR=(-.104,.0,.52), anL=(.104,.0,.14), anR=(-.104,.0,.14), toeL=(.104,-.16,.055), toeR=(-.104,-.16,.055), shoulderX=.20, kneeZ=.52, hipZ=.88, ankleZ=.14),
 "executioner_carnifex_imperii": dict(hips=.97, waist=1.15, chest=1.42, neck=1.64, head=1.80, top=2.13, shL=(.37,0,1.61), shR=(-.37,0,1.61), elL=(.48,-.065,1.30), elR=(-.371,-.165,1.35), wrL=(.27,-.20,1.17), wrR=(0.0,-.21,1.40), htL=(.24,-.21,1.08), htR=(.01,-.21,1.35), hpL=(.15,-.02,.96), hpR=(-.15,.01,.96), knL=(.17,-.04,.573), knR=(-.17,-.02,.573), anL=(.18,-.02,.15), anR=(-.18,.0,.15), toeL=(.18,-.18,.05), toeR=(-.18,-.16,.05), shoulderX=.36, kneeZ=.573, hipZ=.96, ankleZ=.15),
 "chancery_scribe": dict(hips=.86, waist=1.00, chest=1.22, neck=1.38, head=1.50, top=1.80, shL=(.18,-.05,1.38), shR=(-.18,-.05,1.38), elL=(.281,-.13,1.183), elR=(-.267,-.152,1.216), wrL=(.254,-.323,1.061), wrR=(-.061,-.311,1.322), htL=(.21,-.36,1.04), htR=(-.03,-.32,1.32), hpL=(.095,0,.85), hpR=(-.095,0,.85), knL=(.095,0,.48), knR=(-.095,0,.48), anL=(.095,0,.11), anR=(-.095,0,.11), toeL=(.095,-.16,.04), toeR=(-.095,-.16,.04), shoulderX=.18, kneeZ=.48, hipZ=.85, ankleZ=.11),
 "psychiatrist_medicus_mentis": dict(hips=.88, waist=1.04, chest=1.25, neck=1.43, head=1.57, top=1.90, shL=(.205,-.02,1.43), shR=(-.205,-.02,1.43), elL=(.301,-.075,1.205), elR=(-.304,-.072,1.21), wrL=(.27,-.334,1.124), wrR=(-.241,-.346,1.186), htL=(.25,-.37,1.07), htR=(-.22,-.40,1.15), hpL=(.096,.01,.88), hpR=(-.096,.01,.88), knL=(.097,.006,.515), knR=(-.095,.006,.515), anL=(.098,0,.12), anR=(-.098,0,.12), toeL=(.098,-.20,.035), toeR=(-.098,-.20,.035), shoulderX=.20, kneeZ=.515, hipZ=.88, ankleZ=.12),
}
# The heirs reuse the measured human proportions of the models they were built from,
# corrected to their final measured heights (female 1.8629m; male 1.86m).
def _heir_scale(S,k):
    return {key:(tuple(round(v*k,4) for v in val) if isinstance(val,tuple) else round(val*k,4)) for key,val in S.items()}
HS["heir_female"] = _heir_scale(HS["madchen_vanguard"], 1.8629/1.85)
HS["heir_male"] = _heir_scale(HS["civic_citizen"], .9858)


def human_bones(S):
    B=[]
    def add(n,h,t,p): B.append((n,tuple(h),tuple(t),p))
    add("root",(0,0,0),(0,0,.16),None)
    add("pelvis",(0,0,S["hips"]),(0,0,S["waist"]),"root")
    add("spine",(0,0,S["waist"]),(0,0,S["chest"]),"pelvis")
    add("chest",(0,0,S["chest"]),(0,0,S["neck"]),"spine")
    add("neck",(0,0,S["neck"]),(0,0,S["head"]),"chest")
    add("head",(0,0,S["head"]),(0,0,S["top"]),"neck")
    add("cape",(0,.14,S["chest"]),(0,.26,S["hips"]+.04),"chest")
    for sd in ("L","R"):
        add("upperArm"+sd,S["sh"+sd],S["el"+sd],"chest")
        add("foreArm"+sd,S["el"+sd],S["wr"+sd],"upperArm"+sd)
        add("hand"+sd,S["wr"+sd],S["ht"+sd],"foreArm"+sd)
        add("thigh"+sd,S["hp"+sd],S["kn"+sd],"pelvis")
        add("shin"+sd,S["kn"+sd],S["an"+sd],"thigh"+sd)
        add("foot"+sd,S["an"+sd],S["toe"+sd],"shin"+sd)
    return B

def quad_bones(model):
    islion = model == "arena_lion_highres"
    hi=.755 if islion else .700; kn=.58 if islion else .52; an=.16 if islion else .17
    sx=.28 if islion else .224; fy=.42 if islion else .50; hy=-.23 if islion else -.25
    B=[]
    def add(n,h,t,p): B.append((n,tuple(h),tuple(t),p))
    add("root",(0,0,0),(0,0,.14),None)
    add("spine",(0,.23,.89),(0,-.22,.94),"root")
    add("neck",(0,-.28,1.00),(0,-.54,1.25),"spine")
    add("head",(0,-.54,1.25),(0,-.99,1.45),"neck")
    add("jaw",(0,-.68,1.40),(0,-1.03,1.22),"head")
    add("tail1",(0,.79,1.045),(0,.94,1.21),"spine")
    add("tail2",(0,.94,1.21),(0,.89,1.38),"tail1")
    add("tail3",(0,.89,1.38),(0,.82,1.56),"tail2")
    for sd,sgn in (("L",1),("R",-1)):
        # front: shoulder -> knee -> hock -> paw
        add("foreUpper"+sd,(sgn*sx,fy,hi),(sgn*(sx+.02),fy+.02,kn),"spine")
        add("foreLower"+sd,(sgn*(sx+.02),fy+.02,kn),(sgn*(sx+.01),fy-.07,an),"foreUpper"+sd)
        add("forePaw"+sd,(sgn*(sx+.01),fy-.07,an),(sgn*sx,fy-.19,.05),"foreLower"+sd)
        add("hindUpper"+sd,(sgn*sx,hy+.01,hi-.01),(sgn*(sx+.02),hy+.05,kn),"spine")
        add("hindLower"+sd,(sgn*(sx+.02),hy+.05,kn),(sgn*(sx+.01),hy-.03,an),"hindUpper"+sd)
        add("hindPaw"+sd,(sgn*(sx+.01),hy-.03,an),(sgn*sx,hy-.13,.05),"hindLower"+sd)
    return B

def side_of(n,cx):
    t=n.lower()
    m=re.match(r'^(l|r)[-_]',t)
    if m: return m.group(1).upper()
    m=re.search(r'(?:^|[-_])(l|r)(?:[-_0-9]|$)',t)
    if m: return m.group(1).upper()
    m=re.search(r'([lr])\d*$',t)
    if m: return m.group(1).upper()
    return "L" if cx>=0 else "R"

def assign_human(model,n,c,S):
    # explicit carried props: the measured left/right grip of each authored pose
    if model=="madchen_vanguard" and any(k in n for k in ("blade","quillon","grip")):
        if not any(k in n for k in ("finger","knuckle","palm","wrist","thumb")): return "handL"
    if model=="heir_female" and "scroll" in n: return "handL"
    if model=="heir_male" and ("courtmantle" in n or "courtmantletrim" in n): return "cape"
    if model=="heir_female" and ("heirmantle" in n): return "chest"
    if model=="executioner_carnifex_imperii" and "axe" in n: return "handR"
    if model=="chancery_scribe" and any(k in n for k in ("page","bookmark","scroll","book")):
        return "handL"
    if model=="psychiatrist_medicus_mentis" and "mirror" in n: return "handR"
    if "cloak" in n or "cape" in n: return "cape"
    # head / neck
    if any(k in n for k in ("cranium","head","face","hair","forelock","forehead","brow","eye","nose","mouth","lip","teeth","tooth","ear","mask","helmet","hood","headband","templelens","beard","braid","crown","diadem","chin","jaw")):
        return "head"
    if "neck" in n: return "neck"
    sd=side_of(n,c[0])
    # arms: upper first, then forearm, then hand
    if any(k in n for k in ("upperarm","uppersleeve","sleeveupper","shoulder","shouldercap","pauldron","epaulette","rerebrace")):
        return "upperArm"+sd
    if any(k in n for k in ("forearm","foresleeve","sleevefore","fore-sleeve","vambrace","cuff","elbow","wristflare")):
        return "foreArm"+sd
    if any(k in n for k in ("hand","palm","finger","thumb","wrist","glove","gauntlet")):
        return "hand"+sd
    # legs: feet details vs shin and thigh
    if any(k in n for k in ("bootshaft","bootcuff","boottop","bootband","bootbuckle","bootstrap","boottrim","greave","shin","calf","knee","ankle-cuff")):
        return "shin"+sd
    if any(k in n for k in ("boot","shoe","sole","toe","heel")):
        return "foot"+sd
    if any(k in n for k in ("thigh","cuisse","breech")):
        return "thigh"+sd
    # lower robe, coat panels, sashes, buckles ride the pelvis; torso pieces ride the chest
    if any(k in n for k in ("skirt","cassock","underskirt","sash-tail","sashtail","coat-hem")):
        return "pelvis"
    # measure-based fallback: unknown parts go to anatomically nearest trunk/limb region
    z=c[2]; x=abs(c[0])
    if z < S["hipZ"]-.05:
        if z < S["ankleZ"]+.04: return "foot"+sd
        if z < S["kneeZ"]+.04: return "shin"+sd
        return "thigh"+sd
    if x > S["shoulderX"]+.10 and z < S["head"]:
        if z < (S["el"+("L" if c[0]>=0 else "R")][2]+.02): return "foreArm"+sd
        return "upperArm"+sd
    if z > S["neck"]+.08: return "head"
    return "chest"

def assign_quad(model,n,c):
    side=side_of(n,c[0])
    t=n.lower()
    if "tail" in t:
        if "mid" in t: return "tail2"
        if "tip" in t or "tuft" in t: return "tail3"
        return "tail1"
    if "forel" in t or "forer" in t:
        sdq = "L" if "forel" in t else "R"
        if any(k in t for k in ("knee","shin","lower")): return "foreLower"+sdq
        if any(k in t for k in ("paw","cuff","claw","toe")): return "forePaw"+sdq
        return "foreUpper"+sdq
    if "hindl" in t or "hindr" in t:
        sdq = "L" if "hindl" in t else "R"
        if any(k in t for k in ("knee","shin","lower")): return "hindLower"+sdq
        if any(k in t for k in ("paw","cuff","claw","toe")): return "hindPaw"+sdq
        return "hindUpper"+sdq
    if "lowerjaw" in t or t.endswith("jaw") or "chin" in t: return "jaw"
    if any(k in t for k in ("skull","muzzle","nose","brow","eye","ear","face","mane","head","frill")):
        # cheek ruff / mane belongs to the head so it travels with snarls
        return "head"
    if "neck" in t or "collar" in t: return "neck"
    if any(k in t for k in ("fore","hind","paw","leg","shin","thigh")):
        # unknown leg fragment: fall back to upper limb using depth
        return ("fore" if c[1]>0 else "hind")+("Paw" if c[2]<.22 else ("Lower" if c[2]<.6 else "Upper"))+side
    return "spine"

def build_model(mid):
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC,mid+".glb"))
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    if mid in HS: S=HS[mid]; bones=human_bones(S); human=True
    else: S=None; bones=quad_bones(mid); human=False
    bm={b[0] for b in bones}
    counts={}; fallback=[]; unknown_bone=0
    for o in meshes:
        # clear imported parent + preserve its exact authored transform
        mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw
        bb=[mw @ Vector(c) for c in o.bound_box]
        c=[sum(v[i] for v in bb)/8 for i in range(3)]
        n=o.name.lower()
        b = assign_human(mid,n,c,S) if human else assign_quad(mid,n,c)
        if b not in bm:
            unknown_bone+=1; b="spine" if not human else "chest"
        o.vertex_groups.clear()
        vg=o.vertex_groups.new(name=b)
        vg.add(list(range(len(o.data.vertices))),1.0,'REPLACE')
        counts[b]=counts.get(b,0)+1
        # record names whose assignment came from the geometric fallback
        if human and b in ("chest","pelvis","head","neck") and not any(k in n for k in ("chest","torso","coat","body","sash","belt","collar","clasp","badge","brooch","buckle","pendant","mantle","epaulette","pauldron","skull","cranium","head","face","hood","neck","skirt","cassock","cloak","cape","ribbon","medallion","lock","ring","medal")):
            fallback.append(n)
    # join all source islands into one multi-material mesh so a single skin drives the whole look
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active=meshes[0]
    bpy.ops.object.join()
    mesh=bpy.context.view_layer.objects.active
    mesh.name="BODY_"+mid
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    # armature
    adata=bpy.data.armatures.new("RIG_"+mid)
    arm=bpy.data.objects.new("RIG_"+mid,adata)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active=arm
    bpy.ops.object.mode_set(mode='EDIT')
    eb={}
    for name,h,t,par in bones:
        b=adata.edit_bones.new(name); b.head=h; b.tail=t
        if par: b.parent=eb[par]
        b.use_connect=False
        eb[name]=b
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.show_in_front=True
    adata.display_type='STICK'
    mesh.parent=arm
    mod=mesh.modifiers.new("Armature · skeletal cast",'ARMATURE'); mod.object=arm
    # make sure the modifier evaluates (and weights are only these single-bone groups)
    unweighted=sum(1 for v in mesh.data.vertices if not v.groups)
    groupnames=[g.name for g in mesh.vertex_groups]
    if unweighted or any(x not in bm for x in groupnames): raise RuntimeError("skin weights invalid for "+mid+" "+str(unweighted))
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    arm.select_set(True); mesh.select_set(True); bpy.context.view_layer.objects.active=arm
    out=os.path.join(OUT,mid+"_rigged.glb")
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_apply=False,export_animations=False,export_skins=True,export_def_bones=False,export_rest_position_armature=True)
    return {"id":mid,"file":out,"bytes":os.path.getsize(out),"verts":len(mesh.data.vertices),"polys":len(mesh.data.polygons),"materials":len(mesh.data.materials),"bones":len(adata.bones),"vertex_groups":len(groupnames),"unweighted":unweighted,"assignments":counts,"fallback":fallback[:60],"unknownBone":unknown_bone}

res=[]
for mid in MODELS:
    try:
        r=build_model(mid); res.append(r); print("RIGGED",mid,r["bytes"],"verts",r["verts"],"bones",r["bones"],"groups",r["vertex_groups"],"unweighted",r["unweighted"],"fallback",len(r["fallback"]))
        print("  FALLBACK",r["fallback"][:20])
        print("  COUNTS",json.dumps(r["assignments"],sort_keys=True))
    except Exception as e:
        print("FAILED",mid,repr(e)); raise
with open(REPORT,"w") as f: json.dump(res,f)
print("RIG_ALL_DONE",len(res))
