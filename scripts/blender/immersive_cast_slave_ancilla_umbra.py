"""Ancilla Umbra - single-model two-mesh (BODY + RAG) merge, t79.

Design: the validated full-face-v2 rag-covered ancilla_umbra GLB (t50, one mesh, 18 material
primitives, 19 joints, 17,656 tris) is re-grouped into TWO skinned meshes that share the SAME
skin and armature:
  * BODY_ancilla_umbra - Skin, EyeWhite, Hair, Brass, Iron, Lips, Iris, Cornea, Lid, Crease,
    Eyelash, Brow  (the adult body + donor face v2 + hair + metal fittings)
  * RAG_ancilla_umbra  - RagLinen, RagHessian, RagWool, RagPatch, Thread, Leather
    (wrapband, bustwrap, ragskirt, patches, mending stitches, waist cord + leather tie)
The runtime hides any mesh whose name starts with "RAG" on Mob Rip, leaving the body.
Geometry, skin weights, materials, textures and buffer data are NOT touched: only the glTF
mesh/node grouping and the skin name ("Skin") change.  Pure-stdlib GLB post-process (no
Blender needed for the merge); when run inside Blender the same script also runs the merged
audit, merged deformation probe, re-renders the preview from the merged GLB, re-applies the
caption strip and writes docs/blender/.slave_rows/ancilla_umbra.json.

Run merge : python3 scripts/blender/immersive_cast_slave_ancilla_umbra.py [RIGGED [STATIC]] [--no-bare]
Run gates : Blender -b --factory-startup --python scripts/blender/immersive_cast_slave_ancilla_umbra.py -- [--no-preview]
            (use --no-bare to skip deletion of the stale _bare pair; default deletes it)
Idempotent: an already merged pair is recognised and left alone (only the skin name is enforced).
"""
import os, sys, json, struct, hashlib, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CID = "ancilla_umbra"
RIGGED = os.path.join(ROOT, "public/models/rigged/%s_rigged.glb" % CID)
STATIC = os.path.join(ROOT, "public/models/%s.glb" % CID)
PREVIEW_REL = "docs/visuals/character_%s_preview.png" % CID
PREVIEW = os.path.join(ROOT, PREVIEW_REL)
ROW = os.path.join(ROOT, "docs/blender/.slave_rows/%s.json" % CID)
BUILDER_REL = "scripts/blender/immersive_cast_slave_ancilla_umbra.py"
BODY_NAME = "BODY_" + CID
RAG_NAME = "RAG_" + CID
SKIN_NAME = "Skin"
MAT_PREFIX = "MAT-ANCILLA_UMBRA-"
# material-slot split.  RagLinen=wrapband, RagHessian=bustwrap, RagWool=ragskirt+waistcord,
# RagPatch=mended patches, Thread=mending stitches, Leather=waist knot + tie laces.
RAG_SLOTS = ("RagLinen", "RagHessian", "RagWool", "RagPatch", "Thread", "Leather")
BODY_SLOTS = ("Skin", "EyeWhite", "Hair", "Brass", "Iron", "Lips", "Iris", "Cornea", "Lid", "Crease", "Eyelash", "Brow")
EXPECT_RAG = dict(prims=6, tris=3942, verts=3083)
EXPECT_BODY = dict(prims=12, tris=13714, verts=9580)
BARE_FILES = ("public/models/rigged/ancilla_umbra_bare_rigged.glb", "public/models/ancilla_umbra_bare.glb",
              "docs/visuals/character_ancilla_umbra_bare_preview.png")


def _read(path):
    d = open(path, "rb").read()
    magic, ver, total = struct.unpack("<III", d[:12])
    assert magic == 0x46546C67 and ver == 2 and total == len(d), "not a GLB v2"
    n, typ = struct.unpack("<II", d[12:20])
    assert typ == 0x4E4F534A, "first chunk is not JSON"
    j = json.loads(d[20:20 + n])
    assert d[20 + n + 4:20 + n + 8] == b"BIN\x00", "second chunk is not BIN"
    return j, d[20 + n + 8:]


def _pack(j, binpart):
    js = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    js += b" " * ((4 - len(js) % 4) % 4)          # JSON chunk padded with spaces
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binpart))
    out += struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(binpart), 0x004E4942) + binpart
    return out


def _slot(j, prim):
    name = j["materials"][prim["material"]]["name"]
    assert name.startswith(MAT_PREFIX), name
    return name[len(MAT_PREFIX):]


def _write(path, d):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".t79tmp"
    with open(tmp, "wb") as f:
        f.write(d)
    os.replace(tmp, path)


def split_one(src, dst, rigged):
    """Return (json, bytes).  src may be the original one-mesh GLB or the already merged file."""
    j, binpart = _read(src)
    if len(j["meshes"]) == 1:
        prims = j["meshes"][0]["primitives"]
        rag = [p for p in prims if _slot(j, p) in RAG_SLOTS]
        body = [p for p in prims if _slot(j, p) not in RAG_SLOTS]
        assert sorted(_slot(j, p) for p in rag) == sorted(RAG_SLOTS), [_slot(j, p) for p in rag]
        assert sorted(_slot(j, p) for p in body) == sorted(BODY_SLOTS), [_slot(j, p) for p in body]
        acc = j["accessors"]
        tb = sum(acc[p["indices"]]["count"] for p in body) // 3
        tr = sum(acc[p["indices"]]["count"] for p in rag) // 3
        vb = sum(acc[p["attributes"]["POSITION"]]["count"] for p in body)
        vr = sum(acc[p["attributes"]["POSITION"]]["count"] for p in rag)
        assert (len(body), tb, vb) == (EXPECT_BODY["prims"], EXPECT_BODY["tris"], EXPECT_BODY["verts"]), (len(body), tb, vb)
        assert (len(rag), tr, vr) == (EXPECT_RAG["prims"], EXPECT_RAG["tris"], EXPECT_RAG["verts"]), (len(rag), tr, vr)
        j["meshes"][0]["name"] = BODY_NAME
        j["meshes"][0]["primitives"] = body
        j["meshes"].append({"name": RAG_NAME, "primitives": rag})
        if rigged:
            assert len(j["skins"]) == 1 and len(j["skins"][0]["joints"]) == 19
            j["skins"][0]["name"] = SKIN_NAME
            bi = [i for i, n in enumerate(j["nodes"]) if n.get("mesh") == 0]
            assert len(bi) == 1 and j["nodes"][bi[0]].get("skin") == 0
            j["nodes"][bi[0]]["name"] = BODY_NAME
            rig = next(n for n in j["nodes"] if n.get("name", "").startswith("RIG_"))
            assert bi[0] in rig["children"], rig["children"]
            i = len(j["nodes"])
            j["nodes"].append({"name": RAG_NAME, "mesh": 1, "skin": 0})
            rig["children"].append(i)                 # RAG is parented to the same armature node / skin 0
        else:
            assert not j.get("skins")
            b0 = j["nodes"][0]
            assert b0.get("mesh") == 0 and b0.get("name") == BODY_NAME
            i = len(j["nodes"])
            j["nodes"].append({"name": RAG_NAME, "mesh": 1})
            j["scenes"][0]["nodes"].append(i)         # static: both mesh roots are in the scene
        d = _pack(j, binpart)
    else:
        assert [m["name"] for m in j["meshes"]] == [BODY_NAME, RAG_NAME], [m["name"] for m in j["meshes"]]
        assert [len(m["primitives"]) for m in j["meshes"]] == [EXPECT_BODY["prims"], EXPECT_RAG["prims"]]
        changed = False
        if rigged and j["skins"][0].get("name") != SKIN_NAME:
            j["skins"][0]["name"] = SKIN_NAME
            changed = True
        d = _pack(j, binpart) if changed else open(src, "rb").read()
    _write(dst, d)
    return j, d


def merge_all(src_rigged=None, src_static=None):
    jr, dr = split_one(src_rigged or RIGGED, RIGGED, True)
    js, ds = split_one(src_static or STATIC, STATIC, False)
    return jr, dr, js, ds


def _stats(j, d):
    out = {}
    for m in j["meshes"]:
        ps = m["primitives"]
        out[m["name"]] = dict(prims=len(ps), tris=sum(j["accessors"][p["indices"]]["count"] for p in ps) // 3,
                              verts=sum(j["accessors"][p["attributes"]["POSITION"]]["count"] for p in ps),
                              materials=[_slot(j, p) for p in ps])
    out["imagesBytes"] = sum(j["bufferViews"][im["bufferView"]]["byteLength"] for im in j.get("images", []))
    return out


def file_rec(abs_path, rel=None):
    d = open(abs_path, "rb").read()
    return dict(path=rel or os.path.relpath(abs_path, ROOT), bytes=len(d), md5=hashlib.md5(d).hexdigest(), sha256=hashlib.sha256(d).hexdigest())


def remove_bare():
    removed = []
    for rel in BARE_FILES:
        p = os.path.join(ROOT, rel)
        if os.path.exists(p):
            os.remove(p)
            removed.append(rel)
            print("REMOVED_BARE", rel, flush=True)
    return removed

# ====================================================================== Blender-side gates
def merged_audit():
    """Contract audit over BOTH skinned meshes of the merged GLB (kit.audit only reads meshes[0])."""
    import numpy as np
    import immersive_cast_kit as K
    spec = next(c for c in json.load(open(K.BRIEF))["characters"] if c["id"] == CID)
    out = {}
    for kind, path in (("rigged", RIGGED), ("unrigged", STATIC)):
        d, j, blob = K.read_glb(path)
        P = []; N = []; I = []; rec = dict(mesh_names=[], mesh_primitives=[], mesh_triangles=[], mesh_materials={})
        for m in j["meshes"]:
            mp = []; mn = []; mi = []; mats = []
            for p in m["primitives"]:
                mp.append(K.accessor(j, blob, p["attributes"]["POSITION"]))
                mn.append(K.accessor(j, blob, p["attributes"]["NORMAL"]))
                mi.append(K.accessor(j, blob, p["indices"]).reshape(-1, 3).astype(int))
                mats.append(_slot(j, p))
            P += mp; N += mn; I += mi
            rec["mesh_names"].append(m["name"]); rec["mesh_primitives"].append(len(mp))
            rec["mesh_triangles"].append(int(sum(len(i) for i in mi))); rec["mesh_materials"][m["name"]] = mats
        allp = np.concatenate(P); alln = np.concatenate(N)
        area = np.concatenate([np.linalg.norm(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), axis=1) / 2 for p, i in zip(P, I)])
        face = np.concatenate([np.einsum("ij,ij->i", np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), n[i].sum(1)) for p, n, i in zip(P, N, I)])
        r = dict(path=os.path.relpath(path, ROOT), bytes=len(d), md5=hashlib.md5(d).hexdigest(), sha256=hashlib.sha256(d).hexdigest(),
                 triangles=int(sum(len(i) for i in I)), vertices=int(len(allp)), primitives=int(sum(len(m["primitives"]) for m in j["meshes"])),
                 meshes=len(j["meshes"]), skins=len(j.get("skins", [])), animations=len(j.get("animations", [])), cameras=len(j.get("cameras", [])),
                 lights="KHR_lights_punctual" in j.get("extensionsUsed", []), extensions=j.get("extensionsUsed", []),
                 bbox_min=[round(float(x), 4) for x in allp.min(0)], bbox_max=[round(float(x), 4) for x in allp.max(0)],
                 materials=[j["materials"][p["material"]]["name"] for m in j["meshes"] for p in m["primitives"]],
                 images=[dict(name=i.get("name"), mime=i["mimeType"], bytes=j["bufferViews"][i["bufferView"]]["byteLength"]) for i in j.get("images", [])],
                 degenerate_triangles=int((area < 1e-10).sum()), bad_normals=int((np.abs(np.linalg.norm(alln, axis=1) - 1) > .01).sum()),
                 normals_against_face=int((face < 0).sum()), unreferenced_vertices=int(sum(len(p) - len(np.unique(i)) for p, i in zip(P, I))),
                 uv_primitives=int(sum("TEXCOORD_0" in p["attributes"] for m in j["meshes"] for p in m["primitives"])),
                 scenes=[s.get("nodes") for s in j.get("scenes", [])],
                 mesh_nodes=[dict(name=n.get("name"), mesh=n.get("mesh"), skin=n.get("skin"), parent=next((p.get("name") for p in j["nodes"] if idx in (p.get("children") or [])), None)) for idx, n in enumerate(j["nodes"]) if "mesh" in n],
                 skin_names=[s.get("name") for s in j.get("skins", [])], **rec)
        if kind == "rigged":
            js = [j["nodes"][n]["name"] for n in j["skins"][0]["joints"]] if j.get("skins") else []
            w = np.concatenate([K.accessor(j, blob, p["attributes"]["WEIGHTS_0"]) for m in j["meshes"] for p in m["primitives"]]).astype(float)
            if w.max() > 1.5:
                w /= 255 if w.max() <= 255 else 65535
            r["joints"] = js
            r["weights"] = dict(max_influences=int((w > 0).sum(1).max()), unweighted=int((w.sum(1) < .5).sum()),
                                worst_sum_error=float(np.abs(w.sum(1) - 1).max()),
                                second_set=any("WEIGHTS_1" in p["attributes"] or "JOINTS_1" in p["attributes"] for m in j["meshes"] for p in m["primitives"]))
        out[kind] = r
    r = out["rigged"]; u = out["unrigged"]
    tex = sum(i["bytes"] for i in r["images"])
    out["texture_bytes"] = tex
    nodes = {n["name"]: n for n in r["mesh_nodes"]}
    checks = {
        "two meshes BODY_ancilla_umbra + RAG_ancilla_umbra": r["meshes"] == 2 and r["mesh_names"] == [BODY_NAME, RAG_NAME],
        "one skin named Skin": r["skins"] == 1 and r["skin_names"] == [SKIN_NAME],
        "19 joints": sorted(r["joints"]) == sorted(K.JOINTS) and len(r["joints"]) == 19,
        "BODY and RAG share the same skin 0 on the RIG armature": nodes[BODY_NAME]["skin"] == 0 and nodes[RAG_NAME]["skin"] == 0 and nodes[BODY_NAME]["parent"] == nodes[RAG_NAME]["parent"] == "RIG_" + CID,
        "at least 11 primitives": r["primitives"] >= 11,
        "every slot exported in its mesh": r["mesh_materials"][BODY_NAME] == list(BODY_SLOTS) and sorted(r["mesh_materials"][RAG_NAME]) == sorted(RAG_SLOTS),
        "12000-18000 triangles": 12000 <= r["triangles"] <= 18000,
        "250 kB-1.5 MB": 250000 < r["bytes"] <= 1500000,
        "textures at most 450 kB": tex <= 450000,
        "no clips, cameras, lights": not (r["animations"] or r["cameras"] or r["lights"]),
        "lowest point at 0 (5 mm)": abs(r["bbox_min"][1]) <= .005,
        "bbox height (20 mm)": abs(r["bbox_max"][1] - spec["bbox_height_m"]) <= .02,
        "weights max 4, normalised, no unweighted": r["weights"]["unweighted"] == 0 and r["weights"]["worst_sum_error"] < .01 and not r["weights"]["second_set"] and r["weights"]["max_influences"] <= 4,
        "clean triangles and normals": r["degenerate_triangles"] == r["bad_normals"] == r["unreferenced_vertices"] == 0,
        "uvs everywhere": r["uv_primitives"] == r["primitives"],
        "unrigged: two meshes, no skin, both in scene": u["meshes"] == 2 and u["mesh_names"] == [BODY_NAME, RAG_NAME] and u["skins"] == 0 and u["scenes"] == [[0, 1]] and u["triangles"] == r["triangles"],
    }
    out["checks"] = checks
    out["failures"] = [k for k, v in checks.items() if not v]
    return out


def deform_merged():
    """Edge stretch of BOTH meshes under the two kit preview poses, measured on the re-imported merged GLB."""
    import numpy as np
    import bpy
    import immersive_cast_kit as K
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=RIGGED)
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == "ARMATURE")
    obs = [o for o in sc.objects if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers)]
    names_ob = sorted(o.name for o in obs)
    assert names_ob == sorted([BODY_NAME, RAG_NAME]), names_ob
    dat = {}
    for ob in obs:
        me = ob.data
        E = np.array([e.vertices[:] for e in me.edges]); F = np.array([p.vertices[:] for p in me.polygons])
        names = {g.index: g.name for g in ob.vertex_groups}
        vm = {}
        for p in me.polygons:
            for v in p.vertices:
                vm[v] = me.materials[p.material_index].name.split("-")[-1]
        dom = [names[max(v.groups, key=lambda g: g.weight).group] + "/" + vm.get(v.index, "?") for v in me.vertices]
        dat[ob.name] = dict(ob=ob, E=E, F=F, dom=dom)

    def coords(ob):
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m = ev.to_mesh()
        a = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get("co", a); ev.to_mesh_clear()
        return a.reshape(-1, 3).astype(float)

    ar = lambda P, F: np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2
    K.pose(arm, [])
    for n, dd in dat.items():
        A = coords(dd["ob"])
        dd["la"] = np.linalg.norm(A[dd["E"][:, 0]] - A[dd["E"][:, 1]], axis=1); dd["a0"] = ar(A, dd["F"])
    out = {}
    for pn, moves in K.POSES.items():
        K.pose(arm, moves)
        rr = []; where = {}; under = 0; per = {}; ne = 0
        for n, dd in dat.items():
            B = coords(dd["ob"]); E = dd["E"]; la = dd["la"]
            r = np.linalg.norm(B[E[:, 0]] - B[E[:, 1]], axis=1) / np.maximum(la, 1e-9)
            big = la > .006; bad = np.nonzero(big & (r > 2))[0]
            ww = {}
            for e in bad:
                k = dd["dom"][E[e, 0]]; ww[k] = ww.get(k, 0) + 1; where[k] = where.get(k, 0) + 1
            q = ar(B, dd["F"]) / np.maximum(dd["a0"], 1e-12); u = int(((q < .1) & (dd["a0"] > 2e-5)).sum()); under += u
            rb = r[big]; rr.append(rb); ne += int(big.sum())
            per[n] = dict(edges=int(big.sum()), p99_stretch=round(float(np.percentile(rb, 99)), 3), max_stretch=round(float(rb.max()), 3), min_ratio=round(float(rb.min()), 3), edges_over_2x=ww, triangles_under_10pct_area=u)
        rall = np.concatenate(rr)
        out[pn] = dict(edges=ne, p99_stretch=round(float(np.percentile(rall, 99)), 3), max_stretch=round(float(rall.max()), 3), min_ratio=round(float(rall.min()), 3),
                       edges_over_2x=where, triangles_under_10pct_area=under, per_mesh=per,
                       passed=bool(np.percentile(rall, 99) <= 2.0 and rall.max() <= 2.5 and not where),
                       method="merged: edges and areas of BODY_ancilla_umbra and RAG_ancilla_umbra pooled; rest-length filter > 6 mm and poses identical to kit.deform_report")
    return out


def write_row(aud, deform, removed, preview_path):
    r, u = aud["rigged"], aud["unrigged"]
    d = {}
    for pn, dd in deform.items():
        short = "stride" if pn.startswith("stride") else "deep"
        d[pn] = dict(p99_stretch=dd["p99_stretch"], max_stretch=dd["max_stretch"], min_ratio=dd["min_ratio"], edges=dd["edges"], edges_over_2x=dd["edges_over_2x"],
                     triangles_under_10pct_area=dd["triangles_under_10pct_area"], per_mesh=dd["per_mesh"], limits="p99 <= 2.0 and max <= 2.5", passed=dd["passed"], method=dd["method"], pose=pn)
    row = dict(
        id=CID, task="t79", kind="single-model two-mesh BODY+RAG merged GLB", generatedUTC=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        generatedBy=file_rec(os.path.join(ROOT, BUILDER_REL), BUILDER_REL), preview=file_rec(PREVIEW, PREVIEW_REL) if os.path.exists(PREVIEW) else None,
        riggedPath=r["path"], unriggedPath=u["path"], previewPath=PREVIEW_REL,
        md5=dict(rigged=r["md5"], unrigged=u["md5"]), sha256=dict(rigged=r["sha256"], unrigged=u["sha256"]), bytes=dict(rigged=r["bytes"], unrigged=u["bytes"]),
        tris=dict(rigged=r["triangles"], unrigged=u["triangles"]), verts=dict(rigged=r["vertices"], unrigged=u["vertices"]), prims=dict(rigged=r["primitives"], unrigged=u["primitives"]),
        texBytes=aud["texture_bytes"], meshNames=r["mesh_names"], skinNames=r["skin_names"], joints=r["joints"], jointCount=len(r["joints"]),
        materialSplit=dict(bodySlots=list(BODY_SLOTS), ragSlots=list(RAG_SLOTS)),
        meshSplit=dict((n, dict(primitives=r["mesh_primitives"][i], triangles=r["mesh_triangles"][i], materials=r["mesh_materials"][n])) for i, n in enumerate(r["mesh_names"])),
        rigged=r, unrigged=u, deform=d,
        deformSummary=dict((("stride" if pn.startswith("stride") else "deep"), dict(p99=dd["p99_stretch"], max=dd["max_stretch"], edges_over_2x=dd["edges_over_2x"])) for pn, dd in deform.items()),
        auditChecks=aud["checks"], auditFailures=aud["failures"], removedBare=removed,
        rebuild="python3 scripts/blender/immersive_cast_slave_ancilla_umbra.py  |  Blender -b --factory-startup --python scripts/blender/immersive_cast_slave_ancilla_umbra.py --",
    )
    os.makedirs(os.path.dirname(ROW), exist_ok=True)
    tmp = ROW + ".tmp"
    with open(tmp, "w") as f:
        json.dump(row, f, indent=1, ensure_ascii=False); f.write("\n")
    os.replace(tmp, ROW)
    print("ROW", ROW, os.path.getsize(ROW), flush=True)
    return row


def run_gates(preview=True, remove_bare_flag=True):
    import bpy
    sys.path.insert(0, os.path.join(ROOT, "scripts", "blender"))
    import immersive_cast_kit as K
    import immersive_cast_ancilla_rags as RAGS
    RAGS.install_brief()                    # K.BRIEF -> ancilla rags brief (spec bbox_height_m 1.720)
    aud = merged_audit()
    print("AUDIT_FAILURES", aud["failures"], flush=True)
    print("AUDIT rigged", json.dumps({k: aud["rigged"][k] for k in ("bytes", "triangles", "vertices", "primitives", "meshes", "skins", "skin_names", "mesh_names", "bbox_min", "bbox_max", "materials", "degenerate_triangles", "bad_normals", "normals_against_face", "unreferenced_vertices", "uv_primitives", "animations", "cameras", "lights", "weights", "mesh_nodes")}), flush=True)
    print("AUDIT texture_bytes", aud["texture_bytes"], "images", aud["rigged"]["images"], flush=True)
    deform = deform_merged()
    for pn, dd in deform.items():
        print("DEFORM", pn, json.dumps({k: dd[k] for k in ("edges", "p99_stretch", "max_stretch", "min_ratio", "edges_over_2x", "triangles_under_10pct_area", "passed", "per_mesh")}), flush=True)
    if preview:
        os.makedirs(K.TMP, exist_ok=True)
        K.render_preview(CID, out=PREVIEW)
        assert os.path.exists(PREVIEW) and os.path.getsize(PREVIEW) > 500000
        RAGS.caption_preview(CID, PREVIEW)
        print("PREVIEW", PREVIEW, os.path.getsize(PREVIEW), flush=True)
    removed = remove_bare() if remove_bare_flag else []
    row = write_row(aud, deform, removed, PREVIEW)
    with open(os.path.join(K.TMP, "%s_merged_audit.json" % CID), "w") as f:
        json.dump(dict(audit=aud, deform=deform), f, indent=1)
    ok = (not aud["failures"]) and all(dd["passed"] for dd in deform.values())
    print("GATE", "PASS" if ok else "FAIL", flush=True)
    return ok


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]   # Blender keeps its own argv before "--"
    flags = [a for a in args if a.startswith("--")]
    pos = [a for a in args if not a.startswith("--")]
    src_r = pos[0] if pos else None
    src_s = pos[1] if len(pos) > 1 else None
    jr, dr, js, ds = merge_all(src_r, src_s)
    print("MERGED rigged", json.dumps(_stats(jr, dr)), "bytes", len(dr), "md5", hashlib.md5(dr).hexdigest(), "sha256", hashlib.sha256(dr).hexdigest(), flush=True)
    print("MERGED static", json.dumps(_stats(js, ds)), "bytes", len(ds), "md5", hashlib.md5(ds).hexdigest(), "sha256", hashlib.sha256(ds).hexdigest(), flush=True)
    if "bpy" in sys.modules or any("Blender" in a for a in sys.argv[:1]):
        ok = run_gates(preview="--no-preview" not in flags, remove_bare_flag="--no-bare" not in flags)
        if not ok:
            sys.exit(1)


if __name__ == "__main__":
    main()
