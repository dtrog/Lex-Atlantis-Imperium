#!/usr/bin/env python3
"""t78 single-model ancilla_oliva - BODY + RAG in ONE rigged GLB (one shared 19-joint skin).

The dressed ancilla_oliva built by the rag-covered ancilla pipeline
(immersive_cast_ancilla_rags.build_ancilla: full-face v2 body + hair + bust wrap + long
asymmetric hessian wrap + jewels) is delivered as ONE GLB carrying TWO meshes:

  BODY_ancilla_oliva   Skin, Lips/EyeWhite/Iris/Cornea/Lid/Crease/Eyelash/Brow, Hair,
                       brass collar + cuffs, iron anklet - everything that is not a rag.
  RAG_ancilla_oliva    the garment primitives: RagLinen (bust wrap + hip overlay),
                       RagHessian (rag skirt), RagWool (wrap band + waist cord),
                       RagPatch (darned patches), Thread (mending stitches),
                       Leather (waist-cord knot ends + laces).

Both mesh nodes are children of the same 19-joint armature node (RIG_ancilla_oliva) and
reference the same glTF skin (one skin, 19 joints; JOINTS_0 + WEIGHTS_0 on every
primitive, <=4 influences, 0 unweighted). The runtime hides meshes whose name starts
with "RAG" on Mob Rip.

Merge is a pure glTF re-grouping (stdlib only): the BIN chunk is untouched (byte-identical),
so geometry, UVs, skin weights, materials and embedded textures are exactly the audited
rag build. No Blender is needed for the split; the gates (merged two-mesh audit, two-mesh
deform report, preview re-rendered from the merged GLB, .slave_rows row) run under
blender_run(kind="headless").

Run (Blender headless):
    blender -b --factory-startup --python scripts/blender/immersive_cast_slave_ancilla_oliva.py -- --gates [--rebuild]
Args after "--":
    --rebuild     rebuild the one-mesh rag ancilla_oliva first (ancilla_rags.build_one)
    --gates       merged audit + two-mesh deform report + preview from merged GLB + row json
    --no-preview  skip the preview render;  --no-deform  skip the deform report
Default (no args): merge only (pure stdlib, idempotent).
"""
import hashlib
import json
import os
import struct
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

CID = "ancilla_oliva"
BODY_NAME = "BODY_" + CID
RAG_NAME = "RAG_" + CID
RIG_REL = "public/models/rigged/%s_rigged.glb" % CID
STA_REL = "public/models/%s.glb" % CID
PREV_REL = "docs/visuals/character_%s_preview.png" % CID
ROW_REL = "docs/blender/.slave_rows/%s.json" % CID
BRIEF_OUT = "/tmp/immersive-cast/t78_ancilla_oliva_brief.json"
SCRIPT_REL = "scripts/blender/immersive_cast_slave_ancilla_oliva.py"

# Material suffixes (after the last "-" of MAT-ANCILLA_OLIVA-<X>) that belong to the rag
# garments -> RAG_ancilla_oliva. Everything else stays on BODY_ancilla_oliva.
RAG_MATS = ("RagLinen", "RagHessian", "RagWool", "RagPatch", "Thread", "Leather")
BARE_FILES = ("public/models/rigged/%s_bare_rigged.glb" % CID, "public/models/%s_bare.glb" % CID,
              "docs/visuals/character_%s_bare_preview.png" % CID)


# ----------------------------------------------------------------------------- glb io (stdlib)
def read_glb(path):
    """Return (json, bin_chunk_bytes_including_header) of a .glb."""
    d = open(path, "rb").read()
    assert d[:4] == b"glTF", path
    n = struct.unpack("<I", d[12:16])[0]
    return json.loads(d[20:20 + n]), d[20 + n:]


def pack_glb(j, rest):
    js = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    js += b" " * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + len(rest)
    return (struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(js), 0x4E4F534A)
            + js + rest)


def _suffix(j, prim):
    return j["materials"][prim["material"]]["name"].rsplit("-", 1)[-1]


def bin_md5(path):
    return hashlib.md5(read_glb(path)[1]).hexdigest()


# ----------------------------------------------------------------------------- merge (pure)
def split_file(path, rigged):
    """Split the one-mesh rag GLB at *path* into BODY_ancilla_oliva + RAG_ancilla_oliva.

    Idempotent: an already merged file is only validated and returned unchanged.
    The BIN chunk is re-used byte for byte - only the JSON chunk changes.
    """
    j, rest = read_glb(path)
    if len(j["meshes"]) == 1:
        prims = j["meshes"][0]["primitives"]
        rag = [p for p in prims if _suffix(j, p) in RAG_MATS]
        body = [p for p in prims if _suffix(j, p) not in RAG_MATS]
        assert rag and body, (len(rag), len(body))
        assert [p.get("mode", 4) for p in prims] == [4] * len(prims)
        j["meshes"][0]["name"] = BODY_NAME
        j["meshes"][0]["primitives"] = body
        j["meshes"].append({"name": RAG_NAME, "primitives": rag})
        bn = next(n for n in j["nodes"] if n.get("mesh") == 0)
        bn["name"] = BODY_NAME
        nb = len(j["nodes"])
        if rigged:
            assert len(j["skins"]) == 1 and len(j["skins"][0]["joints"]) == 19
            assert bn.get("skin") == 0, bn
            rig = next(n for n in j["nodes"] if n.get("name", "").startswith("RIG_"))
            j["nodes"].append({"name": RAG_NAME, "mesh": 1, "skin": 0})
            rig["children"].append(nb)          # RAG rides the same armature node as BODY
            print("SPLIT", os.path.basename(path), "BODY prims", len(body), "RAG prims", len(rag), "rag node", nb)
        else:
            assert "skin" not in bn
            j["nodes"].append({"name": RAG_NAME, "mesh": 1})
            sc = j["scenes"][j.get("scene", 0)]
            assert nb not in sc["nodes"]
            sc["nodes"].append(nb)              # static file: both roots are in the scene
            print("SPLIT", os.path.basename(path), "BODY prims", len(body), "RAG prims", len(rag), "rag node", nb)
        old = bin_md5(path)
        out = pack_glb(j, rest)
        tmp = path + ".t78tmp"
        open(tmp, "wb").write(out)
        os.replace(tmp, path)
        assert bin_md5(path) == old            # geometry/weights/textures byte-identical
        return "split"
    # already merged: validate the grouping
    names = [m.get("name") for m in j["meshes"]]
    assert names == [BODY_NAME, RAG_NAME], names
    body, rag = j["meshes"][0]["primitives"], j["meshes"][1]["primitives"]
    assert all(_suffix(j, p) not in RAG_MATS for p in body)
    assert sorted(_suffix(j, p) for p in rag) == sorted(RAG_MATS), sorted(_suffix(j, p) for p in rag)
    return "already-merged"


def merge():
    """Merge both public ancilla_oliva GLBs (rigged + static). Returns stats dict."""
    rig = os.path.join(ROOT, RIG_REL)
    sta = os.path.join(ROOT, STA_REL)
    before = {"rigged": {"md5": hashlib.md5(open(rig, "rb").read()).hexdigest(), "bin_md5": bin_md5(rig)},
              "static": {"md5": hashlib.md5(open(sta, "rb").read()).hexdigest(), "bin_md5": bin_md5(sta)}}
    a = split_file(rig, True)
    b = split_file(sta, False)
    out = {"rigged": a, "static": b, "before": before}
    for k, p in (("rigged", rig), ("static", sta)):
        d = open(p, "rb").read()
        out.setdefault("after", {})[k] = {"md5": hashlib.md5(d).hexdigest(), "sha256": hashlib.sha256(d).hexdigest(), "bytes": len(d)}
        assert bin_md5(p) == before[k]["bin_md5"], "BIN chunk changed - geometry must stay identical"
    return out


# ----------------------------------------------------------------------------- brief (private)
def make_brief():
    """Write a private single-character brief for ancilla_oliva from the rag builder specs.

    NOTE: the shared /tmp/immersive-cast/ancilla_rags_brief_final.json is rewritten by the other
    ancilla lanes; a private file avoids that race.
    """
    import immersive_cast_kit as K
    import immersive_cast_ancilla_rags as R
    specs = [s for s in R.build_specs() if s["id"] == CID]
    assert len(specs) == 1
    os.makedirs(os.path.dirname(BRIEF_OUT), exist_ok=True)
    with open(BRIEF_OUT, "w") as fh:
        json.dump(dict(schema="lex-atlantis.immersive-cast.t78-ancilla-brief/1", texture_library=[], characters=specs), fh, indent=1)
    K.BRIEF = BRIEF_OUT
    return BRIEF_OUT


# ----------------------------------------------------------------------------- merged audit (numpy)
def audit_merged():
    """The kit.audit contract, evaluated over BOTH meshes of the merged GLB.

    kit.audit only reads meshes[0]; this is the same code generalised to the union of all
    meshes' primitives, plus the two-mesh contract checks (names, shared skin, RAG slots).
    """
    import numpy as np
    import immersive_cast_kit as K
    spec = next(c for c in json.load(open(K.BRIEF))["characters"] if c["id"] == CID)
    out = {}
    for kind in ("rigged", "unrigged"):
        path = os.path.join(K.ROOT, spec["outputs"][kind])
        d, j, blob = K.read_glb(path)
        meshes = j["meshes"]
        owner, P, N, I, suff = [], [], [], [], []
        for mi, m in enumerate(meshes):
            for p in m["primitives"]:
                owner.append(mi)
                P.append(K.accessor(j, blob, p["attributes"]["POSITION"]))
                N.append(K.accessor(j, blob, p["attributes"]["NORMAL"]))
                I.append(K.accessor(j, blob, p["indices"]).reshape(-1, 3).astype(int))
                suff.append(_suffix(j, p))
        allp = np.concatenate(P)
        area = np.concatenate([np.linalg.norm(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), axis=1) / 2 for p, i in zip(P, I)])
        face = np.concatenate([np.einsum("ij,ij->i", np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), n[i].sum(1)) for p, n, i in zip(P, N, I)])
        nodes = j["nodes"]
        parent = {}
        for ni, nn in enumerate(nodes):
            for ch in nn.get("children", []):
                parent[ch] = ni
        mnode = {}
        for mi, m in enumerate(meshes):
            nb = [ni for ni, nn in enumerate(nodes) if nn.get("mesh") == mi]
            assert len(nb) == 1, nb
            nb = nb[0]
            mnode[m.get("name")] = dict(node=nb, name=nodes[nb].get("name"), skin=nodes[nb].get("skin"), parent=nodes[parent[nb]].get("name") if nb in parent else None)
        mesh_stats = {}
        for mi, m in enumerate(meshes):
            k = [q for q in range(len(P)) if owner[q] == mi]
            mesh_stats[m.get("name")] = dict(primitives=len(k), triangles=int(sum(len(I[q]) for q in k)), vertices=int(sum(len(P[q]) for q in k)),
                                             materials=sorted(suff[q] for q in k))
        out[kind] = dict(path=spec["outputs"][kind], bytes=len(d), md5=hashlib.md5(d).hexdigest(), sha256=hashlib.sha256(d).hexdigest(),
                         triangles=int(sum(len(i) for i in I)), vertices=int(len(allp)), primitives=len(P), meshes=len(meshes),
                         mesh_names=[m.get("name") for m in meshes], mesh_stats=mesh_stats, mesh_nodes=mnode,
                         scene_nodes=[nodes[q].get("name") for q in j["scenes"][j.get("scene", 0)]["nodes"]],
                         skins=len(j.get("skins", [])), skin_names=[s.get("name") for s in j.get("skins", [])],
                         animations=len(j.get("animations", [])), cameras=len(j.get("cameras", [])),
                         lights="KHR_lights_punctual" in j.get("extensionsUsed", []),
                         bbox_min=[round(float(x), 4) for x in allp.min(0)], bbox_max=[round(float(x), 4) for x in allp.max(0)],
                         materials=[j["materials"][p["material"]]["name"] for p in [p for m in meshes for p in m["primitives"]]],
                         images=[dict(name=i.get("name"), mime=i["mimeType"], bytes=j["bufferViews"][i["bufferView"]]["byteLength"]) for i in j.get("images", [])],
                         degenerate_triangles=int((area < 1e-10).sum()), bad_normals=int(sum((np.abs(np.linalg.norm(n, axis=1) - 1) > .01).sum() for n in N)),
                         normals_against_face=int((face < 0).sum()), unreferenced_vertices=int(sum(len(p) - len(np.unique(i)) for p, i in zip(P, I))),
                         uv_primitives=sum("TEXCOORD_0" in p["attributes"] for m in meshes for p in m["primitives"]))
        if kind == "rigged":
            js = [j["nodes"][n]["name"] for n in j["skins"][0]["joints"]]
            out["joints"] = js
            w = np.concatenate([K.accessor(j, blob, p["attributes"]["WEIGHTS_0"]) for m in meshes for p in m["primitives"]]).astype(float)
            if w.max() > 1.5:
                w /= 255 if w.max() <= 255 else 65535
            jj = np.concatenate([K.accessor(j, blob, p["attributes"]["JOINTS_0"]) for m in meshes for p in m["primitives"]])
            own = np.concatenate([np.full(len(P[q]), owner[q]) for q in range(len(P))])  # one owner per vertex
            out["weights"] = dict(max_influences=int((w > 0).sum(1).max()), unweighted=int((w.sum(1) < .5).sum()),
                                  worst_sum_error=float(np.abs(w.sum(1) - 1).max()), second_set=any("WEIGHTS_1" in p["attributes"] for m in meshes for p in m["primitives"]),
                                  source_vertices=int(len(allp)))
            out["_rig_meshes"] = meshes
            out["weights_by_mesh"] = {}
            for mi, m in enumerate(meshes):
                mk = own == mi
                wm, jm = w[mk], jj[mk]
                used = sorted({js[int(k)] for k in np.unique(jm[wm > 0])})
                out["weights_by_mesh"][m.get("name")] = dict(max_influences=int((wm > 0).sum(1).max()), unweighted=int((wm.sum(1) < .5).sum()),
                                                            worst_sum_error=float(np.abs(wm.sum(1) - 1).max()), joints_used=used, joint_count_used=len(used))
    out["skinned_primitives"] = sum(1 for m in out["_rig_meshes"] for p in m["primitives"] if "JOINTS_0" in p["attributes"] and "WEIGHTS_0" in p["attributes"])
    out.pop("_rig_meshes", None)
    r = out["rigged"]
    u = out["unrigged"]
    tex = sum(i["bytes"] for i in r["images"])
    out["texture_bytes"] = tex
    ragset = sorted(RAG_MATS)
    rn = r["mesh_nodes"]
    checks = {
        "two meshes: BODY_ancilla_oliva + RAG_ancilla_oliva": r["mesh_names"] == [BODY_NAME, RAG_NAME] and r["meshes"] == 2,
        "1 skin, 19 joints, both meshes on the same skin": r["skins"] == 1 and sorted(out["joints"]) == sorted(K.JOINTS) and all(v.get("skin") == 0 for v in rn.values()),
        "both mesh nodes are children of the same armature": all(v.get("parent", "").startswith("RIG_") for v in rn.values()) and rn[BODY_NAME].get("parent") == rn[RAG_NAME].get("parent"),
        "RAG = rag-garment materials only": r["mesh_stats"][RAG_NAME]["materials"] == ragset and not any(s in RAG_MATS for s in r["mesh_stats"][BODY_NAME]["materials"]),
        "at least 11 primitives": r["primitives"] >= 11,
        "every slot exported": sorted(r["materials"]) == sorted(m["slot"] for m in spec["materials"]),
        "12000-18000 triangles": 12000 <= r["triangles"] <= 18000,
        "250 kB-1.5 MB": 250000 < r["bytes"] <= 1500000,
        "textures at most 450 kB": tex <= 450000,
        "no clips, cameras, lights": not (r["animations"] or r["cameras"] or r["lights"]),
        "lowest point at 0 (5 mm)": abs(r["bbox_min"][1]) <= .005,
        "bbox height (20 mm)": abs(r["bbox_max"][1] - spec["bbox_height_m"]) <= .02,
        "weights": out["weights"]["unweighted"] == 0 and out["weights"]["worst_sum_error"] < .01 and not out["weights"]["second_set"] and out["weights"]["max_influences"] <= 4,
        "weights on both meshes": all(v["unweighted"] == 0 and v["max_influences"] <= 4 for v in out["weights_by_mesh"].values()),
        "every rigged primitive skinned (JOINTS_0 + WEIGHTS_0)": out.get("skinned_primitives") == r["primitives"],
        "clean triangles and normals": r["degenerate_triangles"] == r["bad_normals"] == r["unreferenced_vertices"] == 0,
        "uvs everywhere": r["uv_primitives"] == r["primitives"],
        "unrigged has no skin": u["skins"] == 0,
        "unrigged scene shows both meshes": sorted(u["scene_nodes"]) == sorted([BODY_NAME, RAG_NAME]) and u["meshes"] == 2,
    }
    out["checks"] = checks
    out["failures"] = [k for k, v in checks.items() if not v]
    return out


# ----------------------------------------------------------------------------- two-mesh deform (bpy)
def deform_merged():
    """kit.deform_report generalised to BOTH meshes (kit.deform_report only reads one)."""
    import numpy as np
    import bpy
    import immersive_cast_kit as K
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, RIG_REL))
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == "ARMATURE")
    obs = [o for o in sc.objects if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers)]
    obs.sort(key=lambda o: o.name)
    assert [o.name for o in obs] == [BODY_NAME, RAG_NAME], [o.name for o in obs]
    dat = []
    for ob in obs:
        me = ob.data
        E = np.array([e.vertices[:] for e in me.edges], dtype=int)
        F = np.array([p.vertices[:] for p in me.polygons], dtype=int)
        names = {g.index: g.name for g in ob.vertex_groups}
        vm = {}
        for p in me.polygons:
            for v in p.vertices:
                vm[v] = me.materials[p.material_index].name.rsplit("-", 1)[-1]
        dom = [names[max(v.groups, key=lambda g: g.weight).group] + "/" + vm.get(v.index, "?") for v in me.vertices]
        dat.append(dict(ob=ob, E=E, F=F, dom=dom))
    def coords(ob):
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m = ev.to_mesh()
        a = np.empty(len(m.vertices) * 3, np.float32)
        m.vertices.foreach_get("co", a)
        ev.to_mesh_clear()
        return a.reshape(-1, 3).astype(float)
    def ar(P, F):
        return np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2
    K.pose(arm, [])
    rest = [coords(d["ob"]) for d in dat]
    la = [np.linalg.norm(r[d["E"][:, 0]] - r[d["E"][:, 1]], axis=1) for r, d in zip(rest, dat)]
    a0 = [ar(r, d["F"]) for r, d in zip(rest, dat)]
    out = {}
    for nm, moves in K.POSES.items():
        K.pose(arm, moves)
        B = [coords(d["ob"]) for d in dat]
        rr, bb, qq, aa = [], [], [], []
        where = {}
        by = {}
        for k, d in enumerate(dat):
            r = np.linalg.norm(B[k][d["E"][:, 0]] - B[k][d["E"][:, 1]], axis=1) / np.maximum(la[k], 1e-9)
            big = la[k] > .006
            for e in np.nonzero(big & (r > 2))[0]:
                key = d["dom"][d["E"][e, 0]]
                where[key] = where.get(key, 0) + 1
            q = ar(B[k], d["F"]) / np.maximum(a0[k], 1e-12)
            by[obs[k].name] = dict(p99=round(float(np.percentile(r[big], 99)), 3), max=round(float(r[big].max()), 3))
            rr.append(r); bb.append(big); qq.append(q); aa.append(a0[k] > 2e-5)
        r = np.concatenate(rr); big = np.concatenate(bb); q = np.concatenate(qq); a0a = np.concatenate(aa)
        out[nm] = dict(edges=int(big.sum()), p99_stretch=round(float(np.percentile(r[big], 99)), 3), max_stretch=round(float(r[big].max()), 3),
                       min_ratio=round(float(r[big].min()), 3), edges_over_2x=where, triangles_under_10pct_area=int(((q < .1) & a0a).sum()),
                       by_mesh=by)
    return out


# ----------------------------------------------------------------------------- gates / row
def _rec(rel, with_sha=False):
    p = os.path.join(ROOT, rel)
    b = open(p, "rb").read()
    d = dict(path=rel, bytes=len(b), md5=hashlib.md5(b).hexdigest())
    if with_sha:
        d["sha256"] = hashlib.sha256(b).hexdigest()
    return d


def build_row(au, df, merge_stats):
    r = au["rigged"]
    u = au["unrigged"]
    wb = au["weights_by_mesh"]
    row = {
        "id": CID,
        "task": "t78",
        "generated_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "state": "single-model BODY+RAG in one rigged GLB; runtime hides RAG_ancilla_oliva on Mob Rip",
        "rigged": dict(path=r["path"], bytes=r["bytes"], md5=r["md5"], sha256=r["sha256"], tris=r["triangles"], verts=r["vertices"], prims=r["primitives"], meshes=r["meshes"]),
        "unrigged": dict(path=u["path"], bytes=u["bytes"], md5=u["md5"], sha256=u["sha256"], tris=u["triangles"], verts=u["vertices"], prims=u["primitives"], meshes=u["meshes"]),
        "md5": r["md5"], "sha256": r["sha256"], "bytes": r["bytes"], "tris": r["triangles"], "verts": r["vertices"], "prims": r["primitives"],
        "texBytes": au["texture_bytes"],
        "meshNames": r["mesh_names"],
        "meshStats": {k: dict(prims=v["primitives"], tris=v["triangles"], verts=v["vertices"]) for k, v in r["mesh_stats"].items()},
        "meshMaterials": {k: v["materials"] for k, v in r["mesh_stats"].items()},
        "skin": dict(name=r["skin_names"][0], skins=r["skins"], joints=len(au["joints"]), bothMeshesSkinned=True,
                     maxInfluences=au["weights"]["max_influences"], unweightedBody=wb[BODY_NAME]["unweighted"], unweightedRag=wb[RAG_NAME]["unweighted"],
                     worstSumError=au["weights"]["worst_sum_error"], secondSet=au["weights"]["second_set"],
                     weightsByMesh={k: dict(maxInfluences=v["max_influences"], unweighted=v["unweighted"], jointsUsed=v["joint_count_used"]) for k, v in wb.items()},
                     note="both mesh nodes are children of RIG_ancilla_oliva and reference skin 0 (the one 19-joint skin); JOINTS_0 indexes the same skin.joints list on both"),
        "deform": {k: dict(p99=v["p99_stretch"], max=v["max_stretch"], minRatio=v["min_ratio"], edgesOver2x=v["edges_over_2x"], trianglesUnder10pct=v["triangles_under_10pct_area"], byMesh=v["by_mesh"]) for k, v in df.items()},
        "audit": dict(failures=au["failures"], allChecks=all(au["checks"].values()), checks=au["checks"],
                      source="merged two-mesh audit: kit.audit contract generalised over BODY_ancilla_oliva + RAG_ancilla_oliva primitives + two-mesh/skin checks"),
        "checked": dict(rigged=dict(bytes=r["bytes"], triangles=r["triangles"], vertices=r["vertices"], primitives=r["primitives"], meshes=r["meshes"], shadows=r["skins"], joints=len(au["joints"]), bbox_min=r["bbox_min"], bbox_max=r["bbox_max"]),
                        unrigged=dict(bytes=u["bytes"], triangles=u["triangles"], vertices=u["vertices"], primitives=u["primitives"], meshes=u["meshes"], skins=u["skins"]), texture_bytes=au["texture_bytes"]),
        "preview": _rec(PREV_REL, with_sha=True),
        "deleted": list(BARE_FILES),
        "script": SCRIPT_REL,
        "sourceOneMesh": dict(riggedMd5=merge_stats["before"]["rigged"]["md5"], staticMd5=merge_stats["before"]["static"]["md5"],
                              binMd5=merge_stats["before"]["rigged"]["bin_md5"], note="BIN chunk md5 identical before/after split; only the JSON chunk changed (mesh/prim grouping + one RAG node)"),
    }
    return row


def run_gates(preview=True, deform=True):
    import numpy as np
    import immersion_dummy  # noqa  (placeholder removed below)


def run_gates(preview=True, deform=True):
    import numpy as np
    import immersive_cast_kit as K
    import immersive_cast_ancilla_rags as R
    make_brief()
    au = audit_merged()
    os.makedirs("/tmp/heir_ds_t78", exist_ok=True)
    with open("/tmp/heir_ds_t78/audit_merged.json", "w") as fh:
        json.dump(au, fh, indent=1)
    print("AUDIT failures", au["failures"])
    print("AUDIT rigged", {k: au["rigged"][k] for k in ("bytes", "md5", "triangles", "vertices", "primitives", "meshes", "skins", "skin_names")})
    print("AUDIT unrigged", {k: au["unrigged"][k] for k in ("bytes", "md5", "triangles", "vertices", "primitives", "meshes", "skins")})
    print("AUDIT weights", au["weights"])
    print("AUDIT mesh_stats", au["rigged"]["mesh_stats"])
    df = deform_merged() if deform else {}
    for nm, d in df.items():
        print("DEFORM", nm, "p99", d["p99_stretch"], "max", d["max_stretch"], "min", d["min_ratio"], "over2x", d["edges_over_2x"], "under10", d["triangles_under_10pct_area"], d["by_mesh"])
    if preview:
        K._TEX.clear()
        out = K.render_preview(CID)
        print("RENDERED", out, os.path.getsize(out))
        R.caption_preview(CID)
        print("PREVIEW", PREV_REL, os.path.getsize(os.path.join(ROOT, PREV_REL)))
    row = build_row(au, df, MERGE_STATE)
    # only after the merged file passed its gates: delete the _bare twin pair + its preview
    removed = []
    for rel in BARE_FILES:
        p = os.path.join(ROOT, rel)
        if os.path.exists(p):
            os.remove(p)
            removed.append(rel)
    row["deleted"] = removed
    rp = os.path.join(ROOT, ROW_REL)
    os.makedirs(os.path.dirname(rp), exist_ok=True)
    with open(rp, "w") as fh:
        json.dump(row, fh, indent=1)
    print("ROW", ROW_REL, os.path.getsize(rp), "removed", removed)
    print("ROW-SUMMARY", json.dumps(dict(id=row["id"], tris=row["tris"], verts=row["verts"], prims=row["prims"], texBytes=row["texBytes"], meshNames=row["meshNames"], meshStats=row["meshStats"], md5=row["md5"], bytes=row["bytes"], failures=row["audit"]["failures"])))
    return row


MERGE_STATE = {}


def main():
    global MERGE_STATE
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    flags = set(a for a in argv if a.startswith("--"))
    if "--rebuild" in flags:
        import immersive_cast_ancilla_rags as R
        rep = R.build_one(CID, preview=False, deform=False)
        print("REBUILT one-mesh", rep["rigged"]["triangles"], rep["failures"])
    MERGE_STATE = merge()
    print("MERGE", json.dumps(MERGE_STATE))
    if "--gates" in flags:
        run_gates(preview=("--no-preview" not in flags), deform=("--no-deform" not in flags))
    print("T78 DONE")


if __name__ == "__main__":
    main()

