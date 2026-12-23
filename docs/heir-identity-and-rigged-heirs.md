# Heir Identity: Two New Blender Heirs, Mädchen Routing and a Visible Domus Household

Atlantis now shows the right heir for the right child. Two new Blender-built, 19-bone skinned heir models replace the old one-size regal silhouette: **`heir_female`** for daughters and every **Mädchen**, **`heir_male`** for sons and **Unterkinder**. The Domus household also stands on an actual open terrace where the camera can see them. This later pass extends [skeletal cast animation](skeletal-cast-animation.md) and supersedes the older vanguard-only Mädchen look described in [arena clarity and full screen](arena-clarity-and-fullscreen.md).

## 1 · The two models

Both exports were authored by `scripts/blender/heir_models.py` through the Blender plugin pipeline, then skinned by `scripts/blender/rig_heir_cast.py` with the shared 19-bone humanoid hierarchy (root, pelvis, spine, chest, neck, head, shoulders, arms, hands, thighs, shins, feet, cape). The rig retains one skin and every exported primitive has JOINTS_0/WEIGHTS_0 attributes. Each source GLB also remains at its original public path.

| Guide | Source | Rigged at runtime | Geometry | Design read |
| :--- | :--- | :--- | :--- | :--- |
| `heir_female` | `public/models/heir_female.glb` | `public/models/rigged/heir_female_rigged.glb` | 19,528 tris, 300 source parts, 19 bones, 20 skinned primitives | Slim teal court coat with gold piping and flared hem, crimson sash, tiara, a long braided lock down the front, and a jeweled scroll |
| `heir_male` | `public/models/heir_male.glb` | `public/models/rigged/heir_male_rigged.glb` | 12,376 tris, 149 source parts, 19 bones, 13 skinned primitives | Broader teal court coat with a crimson diagonal sash, short curls, gold laurel and a glowing court-tablet |

![The new female heir: long teal court coat, gold tiara, braid and scroll](visuals/character_heir_female_preview.png)

![The new male heir: broader coat, short hair, gold laurel and tablet](visuals/character_heir_male_preview.png)

## 2 · Who gets which heir

The choice is made by the same canonical precedence in the world, tactical battles, the real-time show and child races:

- `ImperiumWorld3DView.tsx` computes `heirGender = heir.gender === 'female' || heir.madchen?.enrolled ? 'female' : 'male'` and sets `rig.root.userData.highResModel` to `heir_female` or `heir_male`. Default ward slots also alternate by index; ordinary household children no longer fall back to an adult male citizen body.
- The Mädchen training yard and its drillmaster both set `highResModel = 'heir_female'`. The old static `madchen_vanguard.glb` hand-off was removed so it cannot hide the skinned female heir. The yard's `data-madchen-vanguard-loaded='1'` marker now belongs to the working heir_female attach.
- `CombatArena3D.skeletalModelForCombatUnit` checks the role title first: a role containing Mädchen/Maedchen selects `heir_female`, Unterkind selects `heir_male`; the visual archetype `heir` then selects by canonical gender. A stale legacy `gender` field cannot turn a Mädchen into a man.
- `RaceTrack3D` receives the dynasty's heir-gender map from `App.tsx` and uses it for child racers. Adult racers keep their normal role models.
- The universal `heirModelIdForGender(gender)` helper defines the two-way mapping. All nine rows of the shared high-res cast library are now loaded: the seven previous rigs plus the two heir exports.

## 3 · The Domus household finally stands in view

The heirs and spouse used to wander at z≈7–9, inside the villa roof and behind its columns; only nameplates peeked through. `worldSimulators.ts` now places the family on the open south terrace:

- **Heirs:** `homeX = -9.05 + index * 1.02`, `homeZ = 10.6`, with a restrained idle drift of ±0.22 m in x and ±0.26 m in z. In the previous placement the third heir walked into a roof; the tightened, slightly narrower line keeps all three positions – and the head, braid and sash – clear of the terrace pillar. When idle they face south toward the visitor (`yaw = 0`); movement and attack-facing still follow their travel direction.
- **Spouse:** centre (-7.6, 10.55), a small patrol. **Hound:** orbit centre (-8.0, 10.55), radius 1.2.
- **Domus camera:** `pos [-9.2, 2.2, 15.0] → target [-8.0, 1.05, 10.5]`, a close three-quarter group portrait with the house behind. `worldEntities` positions follow the same terrace math so roster focus lands on the person, not a wall.

Opening the Domus landmark now hides the overlapping household nameplates automatically (the same layered-plate collision filter hides ordinary 'other' labels that would overlap a kept label). The toggle button changes to **Show Labels**, and leaving the Domus restores the previous preference. If the visitor manually toggles labels while inside, that choice is respected. The clean, label-free Domus portrait is the result.

![Live Domus portrait: two braided female heirs (teal coat, scroll) flank the female spouse; the short-haired gold-laurel male heir is on the right (red sash), with all three skinned and animated](screenshots/heir-models-live.png)

![The same seeded family in Immersive Mode, with the app chrome hidden](screenshots/heir-models-immersive-live.png)

## 4 · Browser evidence

`tests/e2e/heir-identity.mjs` opens the world, seeds one saved family through the Save/Autosave dialog: **Seraphina** (female), **Lyra** (female Mädchen, enrolled and graduated) and **Aurelian** (male). It then verifies the three roster rows, walks the read-only browser QA projection helper and checks each entity maps to the correct model id and screen position, opens **Domus: Spouse & Children**, confirms labels auto-hide, and captures the screenshots above.

Latest measured run: BEFORE eligible **34**, applied **34**, female **3**, male **1**, animators **50**; AFTER LOAD eligible **35**, applied **35**, **heir_female 4**, **heir_male 1**, **51 animators**, **20 bones**, **51 moving**, non-zero skeletal motion; loaded ids are all nine: `vanguard,citizen,scribe,hound,heir_female,lion,heir_male,executioner,psychiatrist`. The DOMUS cast rows measured Seraphina at x=-8.87, z=10.51 (screen x=680), Lyra at x=-8.11, z=10.34 (screen x=810), and Aurelian at x=-7.01, z=10.42 (screen x=990), all inside the measured canvas rectangle with a horizontal spread well over 80 px. The final DOMUS state still has 35/35 applied, female 4, male 1, 51 animators, labels hidden true. `tests/e2e/madchen-yard.mjs` also shows the training yard using the new female teal braided heirs.

## 5 · Gate

- `npm run lint && npm run build` pass; `npm test` — **2,304 tests, 2,304 pass, 0 fail**.
- Real Chrome: `node tests/e2e/heir-identity.mjs` exits 0 at 1440×900 after the final lineup tightening; screenshots have no toast obscuring the family.
- Evidence file: [heir-identity-proof.json](art/arena-realtime-theatre-heir-proof.json) (source/model hashes, counts, measured run, screenshot checksums).
- **Limits:** the heirs are stylised low/mid-poly Blender art and use the existing six shared clips; there is no lip-sync or new bespoke animation set. Seed names in the proof are test fixtures and are not part of a player's save. Label hiding applies to the Domus view; a global Hide Labels toggle remains for other landmarks.