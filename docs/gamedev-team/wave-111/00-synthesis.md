# Wave 111 — Synthesis: Shadow Before the Word

The Jungen art forge. Three parallel agents (doc, illustration, Blender) built
the Concilium Umbrae's face, and the lead integrated it.

## The wave

Wave 110 left the Atlantis Jungen with a working engine core but no face:
no art direction, no lore plates, no character model. Wave 111 closes that gap
with three write-scoped agents running in parallel:

1. **Docs (task-149)** — `doctrine/atlantis-jungen.md` gained the full mission
   board (multiple targets per mission, per-target method menu — talk /
   extort / intimidate / hire actors / destroy character; the authorities'
   private errands; council rivals; neighbour disputes; first-come-first-served
   patronage) and the Markus Vellus "absolute elite · magnum opus" framing;
   the new `doctrine/atlantis-jungen-art.md` pins the art direction
   (*Shadow Before the Word*); `DOCUMENTATION.md` row 155 links both.
2. **Illustration (task-150)** — three plates, XCVIII–C:
   `lore_atlantis_jungen_council.jpg` (The Concilium Umbrae),
   `lore_atlantis_jungen_street.jpg` (The Zersetzung Street),
   `lore_atlantis_jungen_elite.jpg` (The Junge · Elite) — generated via
   `google-sub` after the default google provider returned 402 depleted
   credits; registered in the gallery and the 100-plate catalogue.
3. **Model (task-151)** — `scripts/blender/jungen_umbra.py` → `public/models/
   jungen_umbra.glb` (411,636 B, 16,270 tris, 8,497 verts, 1.72 m, sha256
   `50af8bae…11374d4`) plus `docs/visuals/character_jungen_umbra_preview.png`
   (1200×1200). Hood up, swept collar, ink cloak + gold piping, crimson sash,
   shadow-violet `#5c3a72` thread and spiral sigil.

## Lead integration

- `ASSET_PATHS` gained the three Jungen keys; thumbnails generated; the
  catalogue regenerated to **100 plates / 9 categories**; the four
  `97`-plate pins in `artworkCatalog.test.ts` and the doc-parity prose moved
  to 100 (`docParityRegistry.ts`, `arenaDocParity.test.ts`,
  `doctrine/office-practica.md`, `doctrine/arena-breeding-gambling.md`,
  `doctrine/gameplay-complete-guide.md`, `doctrine/ai-architecture-multi-llm-and-testing.md`,
  `doctrine/civic-art-direction.md`, `doctrine/civic-life-and-quarter.md`,
  `officeCrests.ts`, `ImperiumWorld3DView.tsx`).
- **Owner correction — sex divides the programmes.** The "not already a
  Mädchen" exclusion was nonsense: sons are sons, daughters are daughters.
  Removed from `doctrine/atlantis-jungen.md`, from `hasJungenPotential` and
  `enrollInJungen` in `jungenEngine.ts` (the `gender === 'male'` gate already
  decides), and from `jungenEngine.test.ts`. Terminology fixed everywhere:
  *Junge* singular, *Jungen* plural; the camps and groups are the
  **Atlantis Jungen** and the **Atlantis Mädchen**.

## Verification

`npm run lint` 0 · `npm test` 274/274 pass · parity OK (274 files,
27,673 assertions, 2,859 cases) · `npm run build` green. No save shape
changed. The GLB is an asset only — no `src/game` consumer yet.

## Deferred to Wave 112

Actual in-world wiring: load `jungen_umbra.glb` into the roster/cast stage,
the mission-board engine (multi-target, per-target methods, authority
errands, council rivals, patronage), the Zersetzung 3D street scene, gang
combat, and the Junge E2E.
