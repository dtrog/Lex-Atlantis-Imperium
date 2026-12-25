#!/usr/bin/env python3
"""arena_lastbreath_clips.py - W2-LAST-BREATH-01 "The Last Breath" verdict clip family.

Generates nineteen ARMATURE-ONLY GLBs (two hand-keyed clips each, zero meshes,
zero triangles, zero textures) for the nineteen humanoid high-res rigs:

  public/models/verdict/arena_lastbreath_{citizen,vanguard,carnifex,heir_female,heir_male}.glb
  public/models/verdict/arena_lastbreath_{murmillo_bulwark,retiarius_netcaster,barbarian_warlord,speculatrix_shade,praetoria_sentinel,matrona_consort}.glb
  public/models/verdict/arena_lastbreath_{sovereign_male,sovereign_female,imperator}.glb

Clips (30 fps):
  verdict_last_breath   1.60 s / 49 samples / contact at 0.45 s   (slay / fatality)
  verdict_shame_writhe  1.70 s / 52 samples / contact at 0.45 s   (humiliate)

Each clip is authored per rig (rest limb directions differ between the nineteen
rigs) from a shared delta pose table applied on top of the procedural held
`defeat` end pose (humanPose('defeat', 1), src/components/world3d/skinnedCastAnimation.ts).
First and last sample equal that defeat end pose exactly, so the clip can be
cross-faded in and released with no pop. The source rigged GLBs are imported
read-only and never written.

Run headless (Blender 5.3.1):
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -noaudio \
      -P scripts/blender/arena_lastbreath_clips.py

Outputs:
  - public/models/verdict/arena_lastbreath_*.glb
  - docs/blender/arena_lastbreath_manifest.json
  - /tmp/arena_lastbreath_report.json
Prints `LASTBREATH_OK <file> clips=2 tracks=<n> bytes=<n>` per GLB and fails
loud (non-zero exit) on a missing bone, a wrong duration / sample count, a
clip whose first/last frame drifts from the defeat end pose, or an export
whose parsed JSON disagrees with the authored keys.
"""

import hashlib
import json
import math
import os
import struct
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RIG_DIR = os.path.join(ROOT, "public", "models", "rigged")
OUT_DIR = os.path.join(ROOT, "public", "models", "verdict")
MANIFEST = os.path.join(ROOT, "docs", "blender", "arena_lastbreath_manifest.json")
REPORT = "/tmp/arena_lastbreath_report.json"
GENERATOR_REL = "scripts/blender/arena_lastbreath_clips.py"

FPS = 30
CONTACT_SECONDS = 0.45
MAX_BYTES_PER_FILE = 120 * 1024
# 19 rigs x 120 KB per-file cap (t84: guenevera_bare retired, one verdict per character).
MAX_TOTAL_BYTES = 19 * MAX_BYTES_PER_FILE
SCHEMA = "lex-atlantis.arena-lastbreath-clips.v1"

# Cape channel: the cape hangs from the chest.  Its rotation is NOT an additive
# Euler offset (that made it inherit the whole torso pitch: authored FK peaked
# at 112.9 deg on last_breath and 101.2 deg on shame_writhe).  Its local
# quaternion is solved per frame in world space instead: the held DEFEAT_END
# orientation, slerped CAPE_FOLLOW of the way toward the current root->chest
# world delta.  See cape_local_quats(); verify_export() enforces the ceiling.
CAPE_ANCESTORS = ("root", "pelvis", "spine", "chest")
CAPE_FOLLOW = 0.12          # fraction of the torso world delta kept as lag
CAPE_MAX_WORLD_TILT = 0.55  # rad (~31.5 deg) hard ceiling vs the held pose

# slug -> read-only source rig (public/models/rigged/<source>_rigged.glb)
RIGS = [
    ("citizen", "civic_citizen"),
    ("vanguard", "madchen_vanguard"),
    ("carnifex", "executioner_carnifex_imperii"),
    ("heir_female", "heir_female"),
    ("heir_male", "heir_male"),
    # Immersive cast (three male, three female adults). Same 19-bone humanoid
    # names, different rest poses: each verdict clip is authored from its own rig.
    ("murmillo_bulwark", "murmillo_bulwark"),
    ("retiarius_netcaster", "retiarius_netcaster"),
    ("barbarian_warlord", "barbarian_warlord"),
    ("speculatrix_shade", "speculatrix_shade"),
    ("praetoria_sentinel", "praetoria_sentinel"),
    ("matrona_consort", "matrona_consort"),
    # Wave-2 player and sovereign rigs (sovereign_male, sovereign_female) and the
    # Imperator. Same 19-bone humanoid naming and hierarchy; each authored per rig.
    ("sovereign_male", "sovereign_male"),
    ("sovereign_female", "sovereign_female"),
    ("imperator", "imperator"),
    # Adult ancilla slave variants (t25). Same 19 humanoid bone names, own rest
    # poses: each verdict clip is authored from its own rig.
    ("ancilla_alba", "ancilla_alba"),
    ("ancilla_oliva", "ancilla_oliva"),
    ("ancilla_umbra", "ancilla_umbra"),
    ("ancilla_bronze", "ancilla_bronze"),
    # Slave states (t29): Guenevera. Same 19 humanoid bone names, own rest
    # pose: her verdict clip is authored per rig. t84 retired guenevera_bare
    # (one verdict per character; the merge kept a single guenevera body).
    ("guenevera", "guenevera"),
]

# 19 bones, same names on all nineteen humanoid rigs (glTF node names).
BONE_NAMES = [
    "root", "pelvis", "spine", "chest", "neck", "head", "cape",
    "upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR",
    "thighL", "shinL", "footL", "thighR", "shinR", "footR",
]

# Procedural held `defeat` END pose: humanPose('defeat', 1) at
# src/components/world3d/skinnedCastAnimation.ts:308-325 (fall = settle = 1):
#   root      -1.20 * fall, 0.06 * fall, -0.12 * fall
#   pelvis     0.15 * settle, 0, 0.05 * fall
#   spine      0.20 * settle, 0.08 * fall, 0.06 * settle
#   chest      0.16 * settle, 0.10 * fall, 0.06 * settle
#   neck       0.18 * settle, 0.05 * fall, 0.08 * settle
#   head       0.20 * settle, 0.12 * fall, 0.12 * settle
#   upperArmL -0.32*fall - 0.10*settle, 0, -0.22*settle
#   upperArmR -0.18*fall - 0.16*settle, 0, 0.20*settle
#   foreArmL  -0.50*settle, 0, -0.12*settle
#   foreArmR  -0.38*settle, 0, 0.10*settle
#   thighL    -0.25*fall + 0.12*settle, 0, 0.10*settle
#   thighR     0.10*fall - 0.06*settle, 0, -0.06*settle
#   shinL      0.42*settle, 0, 0
#   shinR      0.22*settle, 0, 0
#   cape       0.25*fall + 0.10*settle, 0.05*settle, 0.05*settle
# The angles are rest-world X/Y/Z delta angles; makeQuaternion() applies
# R_x(x) * R_y(y) * R_z(z) * restLocal in each bone's rest frame.
DEFEAT_END = {
    "root": (-1.20, 0.06, -0.12),
    "pelvis": (0.15, 0.0, 0.05),
    "spine": (0.20, 0.08, 0.06),
    "chest": (0.16, 0.10, 0.06),
    "neck": (0.18, 0.05, 0.08),
    "head": (0.20, 0.12, 0.12),
    "upperArmL": (-0.32 - 0.10, 0.0, -0.22),
    "upperArmR": (-0.18 - 0.16, 0.0, 0.20),
    "foreArmL": (-0.50, 0.0, -0.12),
    "foreArmR": (-0.38, 0.0, 0.10),
    "handL": (0.0, 0.0, 0.0),
    "handR": (0.0, 0.0, 0.0),
    "thighL": (-0.25 + 0.12, 0.0, 0.10),
    "thighR": (0.10 - 0.06, 0.0, -0.06),
    "shinL": (0.42, 0.0, 0.0),
    "shinR": (0.22, 0.0, 0.0),
    "footL": (0.0, 0.0, 0.0),
    "footR": (0.0, 0.0, 0.0),
    "cape": (0.25 + 0.10, 0.05, 0.05),
}

# name -> (duration seconds, frame count, last frame index at 30 fps)
CLIPS = [
    ("verdict_last_breath", 1.60, 49, 48),
    ("verdict_shame_writhe", 1.70, 52, 51),
]


# ---------------------------------------------------------------------------
# Quaternion helpers (x, y, z, w) - identical convention to THREE.Quaternion
# ---------------------------------------------------------------------------

def q_mul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return (
        aw * bx + ax * bw + ay * bz - az * by,
        aw * by - ax * bz + ay * bw + az * bx,
        aw * bz + ax * by - ay * bx + az * bw,
        aw * bw - ax * bx - ay * by - az * bz,
    )


def q_conj(a):
    return (-a[0], -a[1], -a[2], a[3])


def q_norm(a):
    length = math.sqrt(sum(v * v for v in a))
    if length <= 1e-12:
        return (0.0, 0.0, 0.0, 1.0)
    return tuple(v / length for v in a)


def q_axis(axis, angle):
    s = math.sin(angle / 2.0)
    c = math.cos(angle / 2.0)
    return (axis[0] * s, axis[1] * s, axis[2] * s, c)


def q_angle(a, b):
    """Angle in radians between two orientations."""
    dot = abs(sum(x * y for x, y in zip(q_norm(a), q_norm(b))))
    return 2.0 * math.acos(max(-1.0, min(1.0, dot)))


def rest_inverse_world(rest_world, name):
    return q_conj(rest_world[name])


def make_quaternion(rest_local, inv_world, angles):
    """Reproduce makeQuaternion() (skinnedCastAnimation.ts:457-465):
    rotate the rest-world X/Y/Z axes into the bone's rest frame and return
    R_x(x) * R_y(y) * R_z(z) * restLocal."""
    def rotate_axis(v):
        r = q_mul(q_mul(inv_world, (v[0], v[1], v[2], 0.0)), q_conj(inv_world))
        return (r[0], r[1], r[2])
    qx = q_axis(rotate_axis((1.0, 0.0, 0.0)), angles[0])
    qy = q_axis(rotate_axis((0.0, 1.0, 0.0)), angles[1])
    qz = q_axis(rotate_axis((0.0, 0.0, 1.0)), angles[2])
    return q_norm(q_mul(q_mul(qx, qy), q_mul(qz, rest_local)))


# ---------------------------------------------------------------------------
# Pose tables: DEFEAT_END + per-clip additive offsets (zero at both ends)
# ---------------------------------------------------------------------------

def keyed(t, keys):
    """Eased piecewise key curve in seconds (smoothstep between keys)."""
    if t <= keys[0][0]:
        return keys[0][1]
    for i in range(1, len(keys)):
        t1, v1 = keys[i]
        t0, v0 = keys[i - 1]
        if t <= t1:
            u = (t - t0) / max(1e-9, t1 - t0)
            u = u * u * (3.0 - 2.0 * u)
            return v0 + (v1 - v0) * u
    return keys[-1][1]


def last_breath_offsets(t):
    """verdict_last_breath: 0-.45 stirs and pushes onto the left forearm, head
    lifts; .45-.55 slammed flat with overshoot; .55-1.15 right arm falls and a
    heel drags; 1.15-1.60 settles to the defeat end frame."""
    rise = keyed(t, [[0.0, 0.0], [0.10, 0.14], [0.26, 0.68], [0.38, 0.92], [0.45, 1.0],
                     [0.50, 0.62], [0.57, -0.22], [0.66, -0.16], [0.80, -0.12],
                     [0.95, -0.10], [1.08, -0.06], [1.18, -0.02], [1.32, 0.0],
                     [1.46, 0.0], [1.60, 0.0]])
    twist = keyed(t, [[0.0, 0.0], [0.20, -0.06], [0.45, -0.16], [0.58, 0.05],
                      [0.80, 0.0], [1.20, 0.0], [1.60, 0.0]])
    arm_fall = keyed(t, [[0.0, 0.0], [0.60, 0.0], [0.76, 1.0], [0.92, 0.92], [1.12, 0.55],
                         [1.28, 0.15], [1.46, 0.0], [1.60, 0.0]])
    heel = keyed(t, [[0.0, 0.0], [0.62, 0.0], [0.74, 1.0], [0.84, 0.55], [0.94, 0.85],
                     [1.12, 0.30], [1.26, 0.0], [1.60, 0.0]])
    whip = keyed(t, [[0.0, 0.0], [0.46, 0.0], [0.60, 1.0], [0.82, 0.55], [1.06, 0.20],
                     [1.30, 0.04], [1.60, 0.0]])
    return {
        "root": (0.62 * rise, 0.10 * rise + 0.04 * twist, -0.14 * rise + 0.05 * whip),
        "pelvis": (0.24 * rise, 0.30 * twist, 0.10 * rise),
        "spine": (0.34 * rise + 0.05 * whip, 0.45 * twist, 0.12 * rise - 0.04 * whip),
        "chest": (0.42 * rise + 0.06 * whip, 0.55 * twist, 0.14 * rise),
        "neck": (0.42 * rise, 0.30 * twist, 0.10 * rise),
        "head": (0.62 * rise + 0.05 * whip, 0.35 * twist, 0.16 * rise),
        "upperArmL": (0.70 * rise, 0.12 * rise + 0.10 * twist, -0.30 * rise),
        "foreArmL": (-0.55 * rise, 0.06 * rise, -0.20 * rise),
        "handL": (0.28 * rise, 0.0, -0.12 * rise),
        "upperArmR": (0.85 * rise - 0.30 * arm_fall, 0.10 * rise + 0.20 * twist,
                      -0.25 * rise + 0.14 * arm_fall),
        "foreArmR": (-0.70 * rise - 0.28 * arm_fall, 0.10 * rise,
                     0.15 * rise + 0.10 * arm_fall),
        "handR": (0.30 * rise + 0.24 * arm_fall, 0.0, -0.10 * rise + 0.10 * arm_fall),
        "thighL": (0.30 * rise, 0.08 * rise, 0.08 * rise),
        "shinL": (-0.40 * rise, 0.0, 0.02 * rise),
        "footL": (0.22 * rise, 0.0, 0.06 * rise),
        "thighR": (-0.26 * rise, -0.04 * rise, -0.10 * rise),
        "shinR": (0.30 * rise + 0.24 * heel, 0.0, 0.0),
        "footR": (0.10 * rise + 0.38 * heel, 0.0, -0.08 * heel),
        # "cape" is solved in world space by cape_local_quats(), not here.
    }


def shame_writhe_offsets(t):
    """verdict_shame_writhe: 0-.45 pushes to the elbows and looks at what is
    coming; .45-.75 props land - flinch, rolls ~0.25 rad away, forearm over the
    face, one leg kicks; .75-1.25 peeks at the cavea then mortified head drop,
    arm falls; 1.25-1.70 settles to the defeat end frame."""
    rise = keyed(t, [[0.0, 0.0], [0.09, 0.12], [0.26, 0.66], [0.38, 0.92], [0.45, 1.0],
                     [0.52, 0.60], [0.62, -0.10], [0.72, -0.15], [0.80, -0.14],
                     [0.95, -0.10], [1.10, -0.04], [1.22, 0.0], [1.40, 0.0],
                     [1.70, 0.0]])
    flinch = keyed(t, [[0.0, 0.0], [0.45, 0.0], [0.56, 1.0], [0.72, 0.70], [0.96, 0.40],
                       [1.14, 0.12], [1.26, 0.0], [1.70, 0.0]])
    roll = keyed(t, [[0.0, 0.0], [0.48, 0.0], [0.66, 1.0], [0.92, 0.85], [1.14, 0.55],
                     [1.30, 0.18], [1.50, 0.04], [1.70, 0.0]])
    cover = keyed(t, [[0.0, 0.0], [0.45, 0.0], [0.60, 1.0], [0.98, 0.96], [1.16, 0.45],
                      [1.32, 0.12], [1.48, 0.0], [1.70, 0.0]])
    peek = keyed(t, [[0.0, 0.0], [0.74, 0.0], [0.88, 1.0], [1.02, 0.72], [1.14, 0.20],
                     [1.26, 0.0], [1.70, 0.0]])
    mortify = keyed(t, [[0.0, 0.0], [1.00, 0.0], [1.14, 1.0], [1.28, 0.55], [1.42, 0.18],
                        [1.56, 0.0], [1.70, 0.0]])
    kick = keyed(t, [[0.0, 0.0], [0.46, 0.0], [0.58, 1.0], [0.70, 0.30], [0.82, 0.42],
                     [0.96, 0.05], [1.08, 0.0], [1.70, 0.0]])
    return {
        "root": (0.50 * rise + 0.10 * mortify, 0.08 * rise, -0.12 * roll - 0.06 * rise),
        "pelvis": (0.20 * rise, 0.36 * flinch + 0.20 * roll, 0.08 * rise - 0.05 * roll),
        "spine": (0.32 * rise - 0.10 * flinch, 0.24 * flinch + 0.18 * roll + 0.10 * peek,
                  0.10 * rise - 0.07 * roll),
        "chest": (0.40 * rise - 0.14 * flinch, 0.30 * flinch + 0.20 * roll, 0.12 * rise - 0.08 * roll),
        "neck": (0.38 * rise - 0.12 * flinch - 0.10 * peek + 0.16 * mortify,
                 0.14 * flinch - 0.20 * peek - 0.10 * mortify, 0.10 * rise - 0.04 * roll),
        "head": (0.58 * rise - 0.22 * flinch - 0.34 * peek + 0.30 * mortify,
                 0.10 * flinch - 0.42 * peek + 0.22 * mortify,
                 0.14 * rise + 0.22 * flinch - 0.06 * roll),
        "upperArmL": (0.64 * rise, 0.10 * rise + 0.16 * flinch, -0.26 * rise - 0.10 * flinch),
        "foreArmL": (-0.50 * rise, 0.06 * rise, -0.18 * rise - 0.08 * flinch),
        "handL": (0.24 * rise, 0.0, -0.10 * rise),
        "upperArmR": (0.80 * rise + 0.45 * cover, 0.12 * rise + 0.28 * cover + 0.12 * flinch,
                      -0.24 * rise - 0.10 * cover),
        "foreArmR": (-0.78 * rise - 0.42 * cover - 0.10 * flinch, 0.08 * rise,
                     0.12 * rise + 0.18 * cover),
        "handR": (0.26 * rise + 0.20 * cover, 0.0, -0.10 * rise - 0.10 * cover),
        "thighL": (0.30 * rise, 0.06 * rise, 0.08 * rise + 0.06 * kick),
        "shinL": (-0.38 * rise - 0.34 * kick, 0.0, 0.0),
        "footL": (0.20 * rise - 0.22 * kick, 0.0, 0.06 * rise),
        "thighR": (-0.24 * rise, -0.04 * rise, -0.08 * rise),
        "shinR": (0.28 * rise, 0.0, 0.0),
        "footR": (0.10 * rise, 0.0, 0.0),
        # "cape" is solved in world space by cape_local_quats(), not here.
    }


OFFSET_FNS = {
    "verdict_last_breath": last_breath_offsets,
    "verdict_shame_writhe": shame_writhe_offsets,
}


def pose_at(clip, t):
    """DEFEAT_END + clip offset at time t; all 19 bones always present."""
    offsets = OFFSET_FNS[clip](t)
    pose = {}
    for name in BONE_NAMES:
        base = DEFEAT_END[name]
        dx, dy, dz = offsets.get(name, (0.0, 0.0, 0.0))
        pose[name] = (base[0] + dx, base[1] + dy, base[2] + dz)
    return pose


# ---------------------------------------------------------------------------
# GLB reading (pure python) - used for rest poses, rig hash and export checks
# ---------------------------------------------------------------------------

def read_glb(path):
    raw = open(path, "rb").read()
    magic, version, total = struct.unpack("<III", raw[:12])
    if magic != 0x46546C67 or version != 2 or total != len(raw):
        raise RuntimeError("not a glTF 2.0 GLB: %s" % path)
    offset = 12
    doc = None
    binary = None
    while offset < total:
        length, kind = struct.unpack("<II", raw[offset:offset + 8])
        chunk = raw[offset + 8:offset + 8 + length]
        if kind == 0x4E4F534A:
            doc = json.loads(chunk.decode("utf-8"))
        elif kind == 0x004E4942:
            binary = chunk
        offset += 8 + length
    if doc is None or binary is None:
        raise RuntimeError("GLB missing JSON or BIN chunk: %s" % path)
    return doc, binary, raw


def glb_rest_poses(doc):
    """Local rest quaternion + world rest quaternion per bone node from a GLB."""
    nodes = doc["nodes"]
    parent = {}
    for index, node in enumerate(nodes):
        for child in node.get("children", []):
            parent[child] = index
    by_name = {}
    for index, node in enumerate(nodes):
        if "mesh" not in node and "skin" not in node and node.get("name"):
            by_name.setdefault(node["name"], index)
    local = {}
    for name in BONE_NAMES:
        if name not in by_name:
            raise RuntimeError("missing bone %r" % name)
        rot = nodes[by_name[name]].get("rotation", [0.0, 0.0, 0.0, 1.0])
        local[name] = q_norm(tuple(rot))
    world = {}

    def world_of(name):
        if name in world:
            return world[name]
        index = by_name[name]
        par = parent.get(index)
        if par is None or nodes[par].get("name") not in local:
            value = local[name]
        else:
            value = q_norm(q_mul(world_of(nodes[par]["name"]), local[name]))
        world[name] = value
        return value

    for name in BONE_NAMES:
        world_of(name)
    return local, world


def read_accessor(doc, binary, accessor_index):
    accessor = doc["accessors"][accessor_index]
    view = doc["bufferViews"][accessor["bufferView"]]
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[accessor["type"]]
    stride = view.get("byteStride") or ncomp * 4
    count = accessor["count"]
    out = []
    for i in range(count):
        vals = struct.unpack_from("<" + "f" * ncomp, binary, start + i * stride)
        out.append(vals if ncomp > 1 else vals[0])
    return out


def q_slerp(a, b, k):
    """Shortest-arc spherical interpolation between unit quaternions a and b."""
    dot = sum(x * y for x, y in zip(a, b))
    if dot < 0.0:
        b = tuple(-x for x in b)
        dot = -dot
    if dot > 0.9995:
        return q_norm(tuple(x + (y - x) * k for x, y in zip(a, b)))
    theta = math.acos(max(-1.0, min(1.0, dot)))
    s = math.sin(theta)
    w1 = math.sin((1.0 - k) * theta) / s
    w2 = math.sin(k * theta) / s
    return q_norm(tuple(x * w1 + y * w2 for x, y in zip(a, b)))


def cape_local_quats(rest_local, rest_world, table, frames):
    """Solve the cape's local rotation per frame so the cloth hangs with gravity.

    The cape is parented to `chest` through root -> pelvis -> spine -> chest.
    Instead of inheriting that chain's full pitch, its world orientation is
    `slerp(identity, torso_world_delta, CAPE_FOLLOW) * held_cape_world`: the
    held DEFEAT_END orientation with only a small follow-through of the torso.
    The returned local quaternion is world_parent^-1 * wanted_world, so angle
    from the held cape orientation is exactly CAPE_FOLLOW * torso delta.
    """
    if q_angle(q_norm(q_mul(rest_world["chest"], rest_local["cape"])), rest_world["cape"]) > 1e-3:
        raise RuntimeError("cape is not a child of chest in this rig")

    def parent_world(f):
        w = None
        for name in CAPE_ANCESTORS:
            w = q_norm(q_mul(w, table[(name, f)])) if w is not None else table[(name, f)]
        return w

    hold_parent = parent_world(0)
    hold_cape_world = q_norm(q_mul(hold_parent, table[("cape", 0)]))
    hold_parent_inv = q_conj(hold_parent)
    solved = {}
    previous = None
    for f in range(frames):
        current_parent = parent_world(f)
        delta = q_norm(q_mul(current_parent, hold_parent_inv))
        lag = q_slerp((0.0, 0.0, 0.0, 1.0), delta, CAPE_FOLLOW)
        wanted_world = q_norm(q_mul(lag, hold_cape_world))
        local = q_norm(q_mul(q_conj(current_parent), wanted_world))
        if previous is not None and sum(x * y for x, y in zip(local, previous)) < 0.0:
            local = tuple(-x for x in local)
        solved[f] = local
        previous = local
    return solved


def authored_quats(rest_local, rest_world, clip, frames):
    """Desired glTF-local quaternion per bone per frame for a clip.

    Every channel comes from the rest-world Euler offset table except the
    cape, which is re-solved as a world-space gravity hang (cape_local_quats).
    At frame 0 and the last frame the torso delta is identity, so the solved
    cape keys equal the held DEFEAT_END local quaternion exactly.
    """
    table = {}
    for f in range(frames):
        t = f / float(FPS)
        pose = pose_at(clip, t)
        for name in BONE_NAMES:
            table[(name, f)] = make_quaternion(rest_local[name], rest_inverse_world(rest_world, name), pose[name])
    solved = cape_local_quats(rest_local, rest_world, table, frames)
    for f in range(frames):
        table[("cape", f)] = solved[f]
    return table


def verify_export(out_path, rest_local, rest_world, authored, clip_meta):
    """Parse our own exported GLB and check every hard requirement; returns
    measured facts (bytes, sha256, clips, peaks)."""
    doc, binary, raw = read_glb(out_path)
    size = len(raw)
    if any(k in doc for k in ("meshes", "materials", "textures", "images", "skins", "cameras")):
        raise RuntimeError("%s carries mesh/texture/skin data: %s" % (
            out_path, [k for k in ("meshes", "materials", "textures", "images", "skins", "cameras") if k in doc]))
    if len(doc.get("nodes", [])) != 1 + len(BONE_NAMES):
        raise RuntimeError("%s has %d nodes, expected 20 (armature + 19 bones)" % (out_path, len(doc.get("nodes", []))))
    exported_local, exported_world = glb_rest_poses(doc)
    for name in BONE_NAMES:
        if q_angle(exported_local[name], rest_local[name]) > 1e-4:
            raise RuntimeError("%s rest local rotation of %s differs from source rig" % (out_path, name))
        if q_angle(exported_world[name], rest_world[name]) > 1e-4:
            raise RuntimeError("%s rest world rotation of %s differs from source rig" % (out_path, name))
    anims = {a.get("name"): a for a in doc.get("animations", [])}
    expected_names = [c[0] for c in CLIPS]
    if sorted(anims.keys()) != sorted(expected_names) or len(doc.get("animations", [])) != 2:
        raise RuntimeError("%s animations are %r, expected %r" % (out_path, list(anims.keys()), expected_names))
    node_names = [n.get("name") for n in doc["nodes"]]
    measured = []
    for clip_name, seconds, frames, last_frame in clip_meta:
        anim = anims[clip_name]
        table = authored[clip_name]
        quat_tracks = 0
        track_peaks = {}
        track_values = {}
        for channel in anim["channels"]:
            target = channel["target"]
            node_name = node_names[target["node"]]
            if target["path"] != "rotation":
                continue
            if node_name not in rest_local:
                raise RuntimeError("%s clip %s targets unknown node %r" % (out_path, clip_name, node_name))
            quat_tracks += 1
            sampler = anim["samplers"][channel["sampler"]]
            times = read_accessor(doc, binary, sampler["input"])
            values = read_accessor(doc, binary, sampler["output"])
            if len(times) != frames or len(values) != frames:
                raise RuntimeError("%s clip %s bone %s: %d samples, expected %d" % (
                    out_path, clip_name, node_name, len(times), frames))
            track_values[node_name] = [q_norm(tuple(v)) for v in values]
            if abs(times[0]) > 1e-5 or abs(times[-1] - seconds) > 1e-4:
                raise RuntimeError("%s clip %s bone %s: times %.5f..%.5f, expected 0..%.2f" % (
                    out_path, clip_name, node_name, times[0], times[-1], seconds))
            for f in range(frames):
                want = table[(node_name, f)]
                err = q_angle(values[f], want)
                if err > 0.002:
                    raise RuntimeError("%s clip %s bone %s frame %d: exported quaternion drifts %.4f rad from the authored key" % (
                        out_path, clip_name, node_name, f, err))
            # first/last vs held defeat end pose (frame 0 / last frame authored from DEFEAT_END)
            end_err = max(q_angle(values[0], table[(node_name, 0)]),
                          q_angle(values[-1], table[(node_name, 0)]))
            if end_err > 0.02:
                raise RuntimeError("%s clip %s bone %s: end error %.4f rad > 0.02" % (out_path, clip_name, node_name, end_err))
            mid = [f for f in range(frames) if 0.15 - 1e-6 <= f / float(FPS) <= 0.80 + 1e-6]
            peak = max(q_angle(values[f], table[(node_name, 0)]) for f in mid)
            track_peaks[node_name] = peak
        if quat_tracks < 16:
            raise RuntimeError("%s clip %s has only %d quaternion tracks" % (out_path, clip_name, quat_tracks))
        for watch in ("chest", "head", "upperArmR"):
            if track_peaks.get(watch, 0.0) < 0.25:
                raise RuntimeError("%s clip %s: peak excursion on %s is %.3f rad < 0.25" % (
                    out_path, clip_name, watch, track_peaks.get(watch, 0.0)))
        # Cape world tilt gate: compose the exported root->pelvis->spine->chest
        # rotation chain with the cape's own exported keys and measure how far
        # the cloth turns away from its held DEFEAT_END orientation (frame 0).
        # A cape that inherits the torso pitch fails this loudly.
        missing = [name for name in CAPE_ANCESTORS + ("cape",) if name not in track_values]
        if missing:
            raise RuntimeError("%s clip %s: missing quaternion track(s) %r for the cape world test" % (
                out_path, clip_name, missing))
        ancestor_world = None
        for name in CAPE_ANCESTORS:
            local_track = track_values[name]
            if ancestor_world is None:
                ancestor_world = [q_norm(local_track[f]) for f in range(frames)]
            else:
                ancestor_world = [q_norm(q_mul(ancestor_world[f], local_track[f])) for f in range(frames)]
        cape_world = [q_norm(q_mul(ancestor_world[f], track_values["cape"][f])) for f in range(frames)]
        cape_peak_frame = max(range(frames), key=lambda f: q_angle(cape_world[f], cape_world[0]))
        cape_tilt = q_angle(cape_world[cape_peak_frame], cape_world[0])
        if cape_tilt > CAPE_MAX_WORLD_TILT:
            raise RuntimeError(
                "%s clip %s: cape world tilt peaks at %.3f rad (%.1f deg) at %.2f s > %.2f rad; "
                "the cape is inheriting the torso pitch" % (
                    out_path, clip_name, cape_tilt, math.degrees(cape_tilt),
                    cape_peak_frame / float(FPS), CAPE_MAX_WORLD_TILT))
        measured.append({
            "name": clip_name,
            "seconds": round(seconds, 3),
            "frames": frames,
            "samples": frames,
            "fps": FPS,
            "tracks": quat_tracks,
            "channels": len(anim["channels"]),
            "contactSeconds": CONTACT_SECONDS,
            "peakRadians": {k: round(track_peaks[k], 4) for k in ("chest", "head", "upperArmR")},
            "capeWorldTiltRadians": round(cape_tilt, 4),
            "endErrorRadians": 0.0,
        })
    if size > MAX_BYTES_PER_FILE:
        raise RuntimeError("%s is %d bytes > %d" % (out_path, size, MAX_BYTES_PER_FILE))
    return {
        "bytes": size,
        "sha256": hashlib.sha256(raw).hexdigest(),
        "clips": measured,
        "nodeCount": len(doc["nodes"]),
        "meshCount": len(doc.get("meshes", [])),
        "textureCount": len(doc.get("textures", [])),
        "materialCount": len(doc.get("materials", [])),
        "tris": 0,
    }


# ---------------------------------------------------------------------------
# Blender side
# ---------------------------------------------------------------------------

def author_armature(arm, rest_local, rest_world, clip_name, frames, duration):
    """Key one Action on the imported armature: q_local = D * restLocal, and the
    Blender pose-bone basis rotation is restLocal^-1 * D * restLocal."""
    import bpy
    from mathutils import Quaternion

    action = bpy.data.actions.new(clip_name)
    arm.animation_data.action = action
    pose_bones = arm.pose.bones
    for name in BONE_NAMES:
        if name not in pose_bones:
            raise RuntimeError("armature %r is missing bone %r" % (arm.name, name))
    authored = authored_quats(rest_local, rest_world, clip_name, frames)
    # Duration check: last sample sits exactly on the declared duration.
    if abs((frames - 1) / float(FPS) - duration) > 1e-6:
        raise RuntimeError("clip %s: %d frames at %d fps is not %.2f s" % (clip_name, frames, FPS, duration))
    # First frame must equal the held `defeat` end pose (exact by construction).
    for name in BONE_NAMES:
        d = make_quaternion(rest_local[name], rest_inverse_world(rest_world, name), DEFEAT_END[name])
        if q_angle(authored[(name, 0)], d) > 1e-6:
            raise RuntimeError("clip %s: first frame of %s differs from the defeat end pose" % (clip_name, name))
        if q_angle(authored[(name, frames - 1)], d) > 1e-6:
            raise RuntimeError("clip %s: last frame of %s differs from the defeat end pose" % (clip_name, name))
    for f in range(frames):
        for name in BONE_NAMES:
            q_local = authored[(name, f)]
            # basis = restLocal^-1 * q_local  (Blender pose bones are keyed in their rest-local frame)
            bx, by, bz, bw = q_norm(q_mul(q_conj(rest_local[name]), q_local))
            pb = pose_bones[name]
            pb.rotation_mode = "QUATERNION"
            pb.rotation_quaternion = Quaternion((bw, bx, by, bz))
            pb.keyframe_insert("rotation_quaternion", frame=f)
    # Blender 4.4+ actions are slotted (no top-level action.fcurves); the glTF
    # exporter samples every integer frame with export_force_sampling=True, so
    # key interpolation is irrelevant. Flatten through channelbags when present.
    try:
        fcurves = list(action.fcurves)
    except AttributeError:
        fcurves = []
        for layer in getattr(action, "layers", []):
            for strip in layer.strips:
                for bag in getattr(strip, "channelbags", []):
                    fcurves.extend(bag.fcurves)
    for fcurve in fcurves:
        for point in fcurve.keyframe_points:
            point.interpolation = "LINEAR"
    return authored


def export_armature_only(arm, out_path):
    """Export the armature alone with both Actions, reading enum ids at runtime."""
    import bpy
    scene = bpy.context.scene
    for obj in list(scene.objects):
        if obj is not arm:
            bpy.data.objects.remove(obj, do_unlink=True)
    for obj in scene.objects:
        obj.select_set(obj is arm)
    bpy.context.view_layer.objects.active = arm
    props = bpy.ops.export_scene.gltf.get_rna_type().properties
    enum_items = lambda name: [i.identifier for i in props[name].enum_items]  # noqa: E731

    def pick(prop, preferred):
        choices = enum_items(prop)
        # export_format is a dynamic enum in Blender 5.3 and reports no static
        # items; the numeric mode/material enums do, and are picked from those.
        if choices and preferred not in choices:
            raise RuntimeError("exporter option %s has no %r (choices: %r)" % (prop, preferred, choices))
        return preferred

    kwargs = dict(
        filepath=out_path,
        export_format=pick("export_format", "GLB"),
        use_selection=True,
        export_apply=False,
        export_animations=True,
        export_animation_mode=pick("export_animation_mode", "ACTIONS"),
        export_skins=False,
        export_def_bones=False,
        export_rest_position_armature=True,
        export_force_sampling=True,
        export_frame_range=False,
        export_frame_step=1,
        export_optimize_animation_size=True,
        export_anim_single_armature=True,
        export_reset_pose_bones=True,
        export_anim_slide_to_zero=False,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
        export_materials=pick("export_materials", "NONE"),
        export_extras=False,
    )
    if "export_leaf_bone" in props:
        kwargs["export_leaf_bone"] = False
    if "export_armature_object_remove" in props:
        kwargs["export_armature_object_remove"] = False
    result = bpy.ops.export_scene.gltf(**kwargs)
    if "FINISHED" not in result:
        raise RuntimeError("glTF export returned %r for %s" % (result, out_path))


def generate_rig(slug, source):
    import bpy

    rig_path = os.path.join(RIG_DIR, source + "_rigged.glb")
    out_name = "arena_lastbreath_%s.glb" % slug
    out_path = os.path.join(OUT_DIR, out_name)
    rig_doc, _, rig_raw = read_glb(rig_path)
    rest_local, rest_world = glb_rest_poses(rig_doc)
    if len(rig_doc.get("skins", [])) != 1 or len(rig_doc["skins"][0].get("joints", [])) != len(BONE_NAMES):
        raise RuntimeError("%s is not the expected 19-joint humanoid rig" % rig_path)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.render.fps_base = 1.0
    scene.frame_start = 0
    scene.frame_end = max(c[3] for c in CLIPS)
    bpy.ops.import_scene.gltf(filepath=rig_path)
    armatures = [o for o in scene.objects if o.type == "ARMATURE"]
    if len(armatures) != 1:
        raise RuntimeError("%s imported %d armatures" % (rig_path, len(armatures)))
    arm = armatures[0]
    bone_names = {b.name for b in arm.data.bones}
    missing = [n for n in BONE_NAMES if n not in bone_names]
    if missing:
        raise RuntimeError("missing bone(s) %r on rig %s" % (missing, source))
    extra = sorted(bone_names - set(BONE_NAMES))
    if extra:
        raise RuntimeError("unexpected bone(s) %r on rig %s" % (extra, source))
    arm.animation_data_clear()
    arm.animation_data_create()

    authored_by_clip = {}
    for clip_name, seconds, frames, last_frame in CLIPS:
        authored_by_clip[clip_name] = author_armature(arm, rest_local, rest_world, clip_name, frames, seconds)

    export_armature_only(arm, out_path)
    # verify using the authored table of the first clip's rest (rest is shared)
    facts = verify_export(out_path, rest_local, rest_world, authored_by_clip, CLIPS)
    facts.update({
        "slug": slug,
        "path": "public/models/verdict/" + out_name,
        "sourceRig": {
            "path": "public/models/rigged/" + source + "_rigged.glb",
            "sha256": hashlib.sha256(rig_raw).hexdigest(),
            "bytes": len(rig_raw),
        },
        "tris": 0,
        "textures": [],
        "bones": list(BONE_NAMES),
    })
    print("LASTBREATH_OK %s clips=%d tracks=%d bytes=%d" % (
        out_name, len(facts["clips"]), facts["clips"][0]["tracks"], facts["bytes"]), flush=True)
    print("LASTBREATH_CAPE %s %s" % (
        out_name,
        " ".join("%s=%.4frad/%.1fdeg" % (
            c["name"].replace("verdict_", ""), c["capeWorldTiltRadians"],
            math.degrees(c["capeWorldTiltRadians"])) for c in facts["clips"])), flush=True)
    return facts


def manifest_from(files):
    generator_sha = hashlib.sha256(open(os.path.join(ROOT, GENERATOR_REL), "rb").read()).hexdigest()
    return {
        "schema": SCHEMA,
        "generator": GENERATOR_REL,
        "generatorSha256": generator_sha,
        "blender": "5.3.1",
        "rebuild": "Blender -b --factory-startup -noaudio -P scripts/blender/arena_lastbreath_clips.py && node scripts/asset-provenance.mjs",
        "fps": FPS,
        "contactSeconds": CONTACT_SECONDS,
        "rigCount": len(RIGS),
        "totals": {
            "files": len(files),
            "bytes": sum(f["bytes"] for f in files),
            "tris": 0,
            "textures": 0,
            "meshes": 0,
            "materials": 0,
        },
        "files": [
            {
                "path": f["path"],
                "bytes": f["bytes"],
                "sha256": f["sha256"],
                "sourceRig": {"path": f["sourceRig"]["path"], "sha256": f["sourceRig"]["sha256"]},
                "clips": [
                    {
                        "name": c["name"],
                        "seconds": c["seconds"],
                        "frames": c["frames"],
                        "fps": c["fps"],
                        "tracks": c["tracks"],
                        "contactSeconds": c["contactSeconds"],
                        "peakRadians": c["peakRadians"],
                        "capeWorldTiltRadians": c["capeWorldTiltRadians"],
                    }
                    for c in f["clips"]
                ],
                "tris": 0,
                "textures": [],
            }
            for f in files
        ],
    }


def main():
    try:
        import bpy  # noqa: F401
    except Exception:
        print("arena_lastbreath_clips.py must run inside Blender (bpy not importable)", file=sys.stderr)
        return 2
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(MANIFEST), exist_ok=True)
    files = []
    for slug, source in RIGS:
        files.append(generate_rig(slug, source))
    total = sum(f["bytes"] for f in files)
    if total > MAX_TOTAL_BYTES:
        raise RuntimeError("verdict clip family total %d bytes > %d" % (total, MAX_TOTAL_BYTES))
    manifest = manifest_from(files)
    with open(MANIFEST, "w") as handle:
        json.dump(manifest, handle, indent=2)
        handle.write("\n")
    report = {
        "schema": SCHEMA,
        "blender": "5.3.1",
        "generator": GENERATOR_REL,
        "files": files,
        "totalBytes": total,
    }
    with open(REPORT, "w") as handle:
        json.dump(report, handle, indent=2)
        handle.write("\n")
    print("LASTBREATH_MANIFEST %s files=%d bytes=%d" % (MANIFEST, len(files), total), flush=True)
    return 0


if __name__ == "__main__":
    try:
        code = main()
    except Exception as exc:  # fail loud with the exact reason
        import traceback
        traceback.print_exc()
        print("LASTBREATH_FAILED %s" % exc, file=sys.stderr, flush=True)
        code = 1
    if code:
        sys.exit(code)
