# Heir Identity: Two New Blender Heirs, Mädchen Routing and a Visible Domus Household

Atlantis now shows the right heir for the right child. Two new Blender-built, 19-bone skinned heir models replace the old one-size regal silhouette: **`heir_female`** for daughters and every **Mädchen**, **`heir_male`** for sons and **Unterkinder**. The Domus household also stands on an actual open terrace where the camera can see them. This later pass extends [skeletal cast animation](skeletal-cast-animation.md) and supersedes the older vanguard-only Mädchen look described in [arena clarity and full screen](arena-clarity-and-fullscreen.md).

## 1 · The two models

Both exports were authored by `scripts/blender/heir_models.py` through the Blender plugin pipeline, then skinned by `scripts/blender/rig_heir_cast.py` with the shared 19-bone humanoid hierarchy (root, pelvis, spine, chest, neck, head, shoulders, arms, hands, thighs, shins, feet, cape). The rig retains one skin and every exported primitive has JOINTS_0/WEIGHTS_0 attributes. Each source GLB also remains at its original public path.

| Guide | Source | Rigged at runtime | Geometry | Design read |
| :--- | :--- | :--- | :--- | :--- |
| `heir_female` | `public/models/heir_female.glb` | `public/models/rigged/heir_female_rigged.glb` | 19,528 tris, 300 source parts, 19 bones, 20 skinned primitives | Slim teal court coat with gold piping and flared hem, crimson sash, tiara, a long braided lock down the front, and a jeweled scroll |
| `heir_male` | `public/models/heir_male.glb` | `public/models/rigged/heir_male_rigged.glb` | 12,376 tris, 149 source parts, 19 bones, 13 skinned primitives | Broader teal court coat with a crimson diagonal sash, short curls, gold laurel and a glowing court-tablet |

![The new female heir: long teal court coat, gold tiara, braid and scroll](visuals/character_heir_female_preview.png)
