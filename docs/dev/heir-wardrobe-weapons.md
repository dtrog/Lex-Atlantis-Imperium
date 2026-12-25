# Heir Wardrobe and Weapons

**Short answer.** The thing in the daughter’s hands was not a weapon: it was a jeweled codex scroll left in the shared `heir_female` sculpt. That scroll is now removed from both the source and rigged Blender exports. Each child instead carries a real three-dimensional weapon in their right hand, and the shared heir sculpt is recoloured per sibling so the three Mädchen and two sons read as individuals.

![The rebuilt daughter preview with bare hands and no scroll](visuals/character_heir_female_preview.png)

## What changed

- **Blender scroll removal.** `scripts/blender/heir_models.py` no longer builds the `GEO-CH-HFE-HeirScroll*` objects. `public/models/heir_female.glb` was re-exported and `public/models/rigged/heir_female_rigged.glb` re-rigged: 19 bones, 18 skinned primitives (was 20), 10,244 vertices, and zero unweighted vertices. The old scroll is absent from the in-game hand mesh.
- **A wardrobe per sibling.** `src/components/world3d/heirWardrobe.ts` defines eight palettes — coat, light and shadow colours, sash, linen, hair, metals and glow accent — and recolours the named materials on the clone only. The shared source material is not mutated. Each palette includes a real weapon mesh parented to the skinned `handR` bone with `hand.attach(weapon)`, so it follows the hand through idle, move, attack and hit animations.
- **Family assignments.** Dynamic heirs receive their index: Seraphina → Tidebound Teal / Tideglass Glaive; Lyra → Emberbloom Red / Ember Sabre; Cornelia → Jade Warden Green / Jadefall Trident; Aurelian → Nocturne Blue / Nocturne Longsword; Gaius → Sundown Ochre / Sundial Mace. The Mädchen-yard Vanguard and Drillmaster use the remaining Rose Court / Rosethorn Spear and Ash and Silver / Silver Oath looks. Wisteria Violet / Violet Vigil is an unassigned spare for a larger family.
- **Weapon geometry is real.** `createHeirWeapon` builds extruded blades, shafts, a trident head, a longsword, a flanged mace and spears from `THREE.BufferGeometry`, with metal, inlay, cloth, grip and emissive accent materials. It is not a flat billboard or an appended label. The attached group is named `heir_weapon` and records its kind and display name in user data.
- **No double blades in finishers.** The arena `attachCinematicWeapon` now reuses an armed heir’s existing `heir_weapon` for a Slay. For Humiliation it temporarily hides that weapon while the mock prop (pacifier sceptre or rubber chicken) is placed in the attacking hand, and restores the real weapon when the cinematic resolves. `src/game/arenaSkeletalAction.test.ts` pins this contract.
- **Live inspection counters.** The world container reports `data-highres-heir-wardrobes` and `data-highres-heir-weapons`. `__lexWorldCastList()` now also returns the clone’s wardrobe id and weapon name. Both are read-only QA data and are removed with the rest of the high-res attributes on unmount.

## Live browser receipt

`tests/e2e/heir-wardrobe.mjs` uses the real Save dialog and **Load Autosave** to seed exactly three enrolled Mädchen and two sons, then opens **3D Imperium → Domus: Spouse & Children** (the Domus view auto-hides overlapping nameplates).

| Roster order | Heir | Rig | Wardrobe | Weapon in hand | Screen x |
|---|---|---|---|---|---|
| 1 | Seraphina Corvus | `heir_female` | Tidebound Teal | Tideglass Glaive | 567 |
| 2 | Lyra Corvus | `heir_female` | Emberbloom Red | Ember Sabre | 687 |
| 3 | Cornelia Corvus | `heir_female` | Jade Warden Green | Jadefall Trident | 818 |
| 4 | Aurelian Corvus | `heir_male` | Nocturne Blue | Nocturne Longsword | 920 |
| 5 | Gaius Corvus | `heir_male` | Sundown Ochre | Sundial Mace | 1000 |

- After the seed: **37/37 high-res actors applied**, **5 `heir_female` + 2 `heir_male`** (three daughters + two sons + the two static yard Mädchen), **53 skeletal animators**, **20 bones**, and live motion. The dynamic cast list is exactly the five children in the table above.
- Live container data: `data-highres-heir-wardrobes` contains tidebound, emberbloom, jadewarden, nocturne, sundown, rosecourt and ashsilver; `data-highres-heir-weapons` is 7 (one weapon group per heir clone, not double-counting the clone’s weapon-name field). The forged cast list confirms the five dynamic siblings each have the exact palette and weapon shown in the table.
- The screenshot was captured after the page settled at 1440×900; the second view enters immersive mode. The scene keeps all 37 applied actors and the skinned animation pipeline.

![Five differently dressed heirs with five different hand-held weapons in the Domus](screenshots/heir-wardrobe-live.png)

![The same five heirs in immersive mode, weapons still in hand](screenshots/heir-wardrobe-immersive-live.png)

## Checks run

- `npm run lint` — TypeScript passes.
- `npm test` — **2,323 pass, 0 fail** (unit suite includes 3 new `heirWardrobe` tests and the no-duplicate armed-heir weapon contract).
- `npm run build` — production bundle passes.
- `node tests/e2e/heir-wardrobe.mjs` — exit 0, **HEIR WARDROBE OK** with 3 daughters and 2 sons.
- `node tests/e2e/heir-household.mjs` — still passes; five-child household (37/37, 53 animators) unchanged.

## Limits

- This pass changes **colour, hair tone, weapon type and weapon geometry**, not the base head or body sculpt. All daughters still use one shared 19-bone `heir_female` GLB and both sons the one `heir_male` GLB; the sibling differences are not independent facial sculpts.
- The weapons are authored procedurally in Three.js inside this app, not separate Blender exports. Their mount on `handR` is skinned-hand attachment; there is no cloth or weapon physics.
- The seeded browser proof confirms visible weapons and distinct palettes in the world view. The no-duplicate finisher switch for an armed heir is a source-contract test; the existing live arena-fatality and arena-humiliation E2Es use a non-heir citizen attacker, so that branch was not separately captured with a Mädchen attacker.
- Headless-browser screenshots are 1440×900 software WebGL; they are evidence of layout and assets, not a claim of identical GPU lighting on every machine.

See also: [`doctrine/heir-household-five.md`](heir-household-five.md), [`doctrine/heir-identity-and-rigged-heirs.md`](heir-identity-and-rigged-heirs.md), and the shared arena proof [`docs/art/arena-realtime-theatre-heir-proof.json`](art/arena-realtime-theatre-heir-proof.json).
