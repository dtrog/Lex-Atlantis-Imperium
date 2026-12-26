# Art Director Review

Seat 06 — Art Director + merged Asset Forge · Wave 216 elicitation review · read-only at HEAD `5c90f73` · 2026-12-26

## Verdict

**CONDITIONAL PASS — grade C.** The ink-woodcut reading is unchanged from Wave 206 and still uneven.
The Zersetzung office (`src/components/Zersetzung3D.tsx:344-369`), the shadow-violet thread palette
(`src/game/jungenPalette.ts:1-44`) and the thread glyph are the strongest surfaces in the tree; viewed this
wave, `docs/screenshots/wave-215-office-2of2.png` and `docs/screenshots/jungen-shadow-proof-live.png` do read
as ink-woodcut cyberpunk — near-black basalt plates, thin outlines, violet thread bands, one cyan accent.
The Imperator court still spends undocumented soft-UX pastels
(`src/components/ImperatorDispositionPanel.tsx:16,26,36`) and the style bible still lists neither the
shadow-violet thread nor the mood triad (`docs/dev/civic-art-direction.md:35-43`). Waves 207–215 landed no
art at all, so Wave 206's W2-ART-206-01 is not closed.

The new failure is the asset gate's own green light. `npm run asset:check` exits 0 with
`26 manifests · 249 artifacts · 0 mismatches`, but 16 live public art files — 11 GLBs (6.65 MB) and 5 textures
(1.38 MB) — are named in none of those 26 manifests, and the gate only checks claims a manifest happens to make
(`scripts/asset-provenance.mjs:79-98`). It never asks whether a live `/models` or `/textures` file is unclaimed.
The headline is a claim about 26 manifests, not about the 174 public art files. One P1, no P0.
Severity reading: P0 = a shipped look that breaks the ink-woodcut frame outright; P1 = a green check that
misstates live asset coverage; P2 = register or gate hygiene that drifts while an older task stays open.

## Evidence inspected

- Read: `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`,
  `docs/gamedev-team/wave-206/06-art-director.md`, `docs/gamedev-team/wave-206/00-synthesis.md`,
  `docs/gamedev-team/wave-215/00-synthesis.md`, README rows 206–215 (`docs/gamedev-team/README.md:188-197`),
  the LEARNINGS tail (`docs/gamedev-team/LEARNINGS.md:1290-1373`), and the current source.
- Also read this-wave seat reports 01, 02, 05 and 08 only to check that W2-ART-216-01 is not already used and
  that the other verdicts do not claim an art fix; none does.
- Tree: HEAD `5c90f73`. `git status --short` shows only lead edits to `.agents/skills/lex-gamedev-team/SKILL.md`
  and `docs/gamedev-team/ELICITATION-CADENCE.md` plus untracked `docs/gamedev-team/wave-216/`; nothing under
  `src/` is modified. Since `49499a9`, the only `docs/dev/civic-art-direction.md` diff is one copy-edit line
  (a key-provider note removed at `:197`) — the palette table is unchanged, and no art code changed.

### Commands (read-only, this session)

- `npm run --silent asset:check` → EXIT 0, `26 manifests · 249 artifacts · 0 mismatches`;
  `generator pins 19/19 verified · 20 missing provenance (warn) · 4 advisories (non-fatal)`.
  Four advisories: 3 screenshot-drift (`living-atmosphere-overview.png`, `-immersive.png`, `-palace.png`) and
  the superseded `public/textures/arena_sand.jpg` baseline; the run also notes `2 digest field(s) could not be
  attributed to a path (e.g. summary.previewSha256)`.
- `./node_modules/.bin/tsx --test src/game/jungenPalette.test.ts src/game/assetProvenance.test.ts` → 2 files,
  20 cases (13 + 7), pass 2, fail 0, 2,138 ms.
- Manifest census (26 `docs/**/manifest*.json` texts vs 174 public art basenames) → 26 · 174 ·
  **16 unreferenced** · 11 GLB.
  - GLBs: `aether_flamen.glb`, `chemist_magister_chemiae.glb`, `eugenicist_magister_generis.glb`,
    `eugenics_shroud.glb`, `executioner_carnifex_imperii.glb`, `jungen_umbra.glb`,
    `libitinarius_undertaker.glb`, `madchen_vanguard.glb`, `psychiatrist_medicus_mentis.glb`,
    `rigged/chancery_scribe_rigged.glb`, `rigged/psychiatrist_medicus_mentis_rigged.glb` — 6,648,104 B.
  - Images: `arena-banner-crimson.jpg`, `arena-banner-lion.jpg`, `arena-banner-teal.jpg`,
    `eugenics_oxblood_shroud.jpg`, `skyline_gothic_facade.jpg` — 1,377,445 B.
- Repro (prints `26 174 16 11`):

  ```
  node -e "const fs=require('fs'),p=require('path');const w=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?w(p.join(d,e.name)):[p.join(d,e.name)]);const m=w('docs').filter(f=>/manifest.*\.json$/.test(f));const t=m.map(f=>fs.readFileSync(f,'utf8')).join('\n');const a=w('public').filter(f=>/\.(glb|gltf|png|jpe?g|webp)$/i.test(f));const u=a.filter(f=>!t.includes(p.basename(f)));console.log(m.length,a.length,u.length,u.filter(f=>f.endsWith('.glb')).length)"
  ```

### Source anchors

- Live references: `src/components/world3d/livingCast.ts:62-65`; `src/components/ImperiumWorld3DView.tsx:561`,
  `:686`, `:693`, `:700`, `:707`, `:3574`, `:6522`; `src/components/EugenicsExperiment3D.tsx:716`, `:754`;
  textures at `src/components/CombatArena3D.tsx:2538-2540`, `src/components/world3d/worldTexturesWave87.ts:40`,
  `src/game/eugenicsCinematic.test.ts:128`.
- Gate scope: `scripts/asset-provenance.mjs:79-98` `discoverManifests` walks only `docs/` and only accepts
  `manifest*.json`. The only real-repo coverage case is `src/game/assetProvenance.test.ts:162-176`, which
  asserts `report.summary.manifests === found.length` — it never asks whether public art files are all claimed.
- Palette: `src/components/ImperatorDispositionPanel.tsx:13-44` (`:16` mint `#7CE0C9`, `:26` amber `#F5DBA0`,
  `:36` coral `#F08E8E`), `:109`, `:144`, `:158`, `:173` label gold `#C89B54`, `:151` arena gradient.
  `docs/dev/civic-art-direction.md:35-43` palette table has 7 families and only `#c792e8` as violet; grep of
  that file for `4a2c5e`, `5c3a72`, `7ce0c9`, `c89b54`, `f08e8e`, `a39887`, `shadow-violet` → **0 hits**;
  no `courtPalette` module exists. `src/game/jungenPalette.ts:54-71` bans `#f08e8e` at `:68`.
- Rigged pair: those two GLBs do carry a sha256 in `docs/art/skeletal-cast-animation-proof.json:69-83`, but a
  proof JSON is not a manifest and the gate does not discover it.
- Thread system details: `src/components/ThreadGlyph.tsx:16-23` exports six paths (eye, lashes, thread, needle,
  needleEye, knot) in `THREAD_GLYPH_VIEWBOX` `'0 0 96 40'` (`:10`), default knot `#22ccb8` (`:29`), and
  `src/components/Zersetzung3D.tsx:196` draws its ring at `0x5c3a72` / emissive `0x4a2c5e` — both on-brief
  shadow-violet, and both absent from the style bible's palette table.
- Screenshot frames are from waves 215 and earlier (no Wave-216 frame exists yet); they are read as current ui
  because none of the rendered components changed since `49499a9`.

### Visual check (screenshots opened this session)

- `docs/screenshots/wave-215-office-2of2.png` (1440×900) — near-black page, thin violet outlines on the
  `Zersetzung — Decompose Aurelia-VII` block and its technique buttons, one cyan ring at bottom right.
- `docs/screenshots/jungen-shadow-proof-live.png` (1440×900) — ink panel, violet `DARKNESS ROLL` bands and
  violet-edged Jungen cards; a readable ink-woodcut register.
- `docs/screenshots/office-cast-live.png` (1440×1260) — all five office keepers on the dais (Officina Generis,
  Chemist, Psychiatrist, Executioner, Libitinarius), i.e. the manifest-blind GLBs are on screen.
- The Imperator court was not in these frames; its pastel verdict rests on source, not on an observed frame.

### Closure check

- README rows 207–215 (`docs/gamedev-team/README.md:189-197`) close only W2-RT-206-01, W2-PSY-206-01,
  W2-PSY-208-01, W2-PSY-209-01, W2-ZER-206-01, W2-ZER-211-01, W2-ZER-212-01, W2-ZER-213-01 and
  W2-ZER-214-01 — every one is shadow-seizure or Zersetzung-cap work; none is an art or asset task.
- `grep W2-ART docs/gamedev-team` hits only `wave-206/` reports and synthesis. Nothing from the Wave 206
  art task was actioned in 207–215.

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| F-01 (new) | P1 | `scripts/asset-provenance.mjs:79-98` walks only `docs/**/manifest*.json`; `npm run --silent asset:check` → `26 manifests · 249 artifacts · 0 mismatches`; census → 174 public art files, **16 unreferenced (11 GLB, 5 JPG)** | The 11 blind GLBs are live (`livingCast.ts:62-65`, `ImperiumWorld3DView.tsx:561,686,693,700,707,3574,6522`, `EugenicsExperiment3D.tsx:716,754`) and the 5 textures too (`CombatArena3D.tsx:2538-2540`, `worldTexturesWave87.ts:40`). The gate never sees a stale or swapped file no manifest names; `assetProvenance.test.ts:162-176` only checks manifest count. Repro: census command above prints `16 11`. | Add a manifest entry per orphan (sha256 + generator pin) and a coverage assertion: an unclaimed public art file must fail `asset:check`. That is the Wave-2 task below. |
| F-02 (carried, W2-ART-206-01) | P2 | `docs/dev/civic-art-direction.md:35-43`; grep → 0 hits for the thread palette or court hexes; no `courtPalette`; `ImperatorDispositionPanel.tsx:16,26,36,109` | Mint `#7CE0C9`, amber `#F5DBA0`, coral `#F08E8E`, label gold `#C89B54` remain undocumented and ungated in the most-seen new surface; the bible still omits the shadow-violet thread palette. Re-checked: unchanged since 206. | Land W2-ART-206-01: register both palettes in the bible and gate the court mood tokens from one frozen source. |
| F-03 (carried) | P2 | `src/game/jungenPalette.ts:68` vs `src/components/ImperatorDispositionPanel.tsx:36` | `#f08e8e` is banned on Junge surfaces as the amber/coral darkness meter yet is the court's primary sadistic accent: same hex, opposite meanings, no shared token. | Extract one shared danger token (name it for Sentinel's Red Gauntlet, `framework.txt:202`) read by both the court and the banned-colour guard. |
| F-04 (standing) | P2 | `asset:check` output: `20 missing provenance (warn) · 4 advisories (non-fatal)`; `scripts/asset-provenance.mjs:73-76` says warnings only | Default `asset:check` exits 0 while 20 generator-sha256 / rebuild-recipe fields are absent and 3 screenshot hashes drift + 1 baseline is superseded (`--strict` would fail). A reader quoting only "0 mismatches" loses this. | Add the missing generator pins and refresh the 3 screenshot digests; quote both lines whenever the gate is cited, and run `--strict` for the release claim. |

**What is strong (keep).** The shadow-violet thread system is still the template: `jungenPalette.ts` plus its
13-case guard (`jungenPalette.test.ts`, green) bans `#c792e8`/`#f08e8e` on Jungen surfaces and forces the five
core tokens onto every Jungen panel; `ThreadGlyph` is a six-path closed-eye/knot woodcut; `Zersetzung3D.tsx:344-369`
is a literal ink plate (basalt `#10121d`, border `#1e1d26`, soot shadow, speaker gold `#ffcf78`, cyan
whisper-tail `#22ccb8`). Those three surfaces are the look to copy. **Not strong:** the court still reads as
soft-UX status colour pasted into a gothic shell, and the provenance gate's green light covers only 249
manifest-advertised artifacts.

## Wave-2 task

### W2-ART-216-01 — Close the provenance blind spot: manifest the 16 live art files no manifest names

- **Goal:** make `npm run asset:check`'s green mean coverage, not only consistency — every live file in
  `public/models` and `public/textures` is claimed by a manifest with a sha256 (and a generator pin for the
  blind GLBs), and an unclaimed art file fails the gate.
- **Files:** `docs/blender/` — new manifest entries (new `*_manifest.json` or an extension of an existing family
  manifest) for the 16 files, reusing the manifest schema that `scripts/asset-provenance.mjs` already parses, with
  `path`, bytes, sha256, `generator`/`generatorSha256` and the rebuild command from the existing builders
  (`scripts/blender/aether_flamen.py`, `chemist_magister_chemiae.py`, `eugenicist_magister_generis.py`,
  `eugenics_shroud.py`, `executioner_carnifex_imperii.py`, `jungen_umbra.py`, `libitinarius_undertaker.py`,
  `madchen_vanguard.py`, `psychiatrist_medicus_mentis.py`, `rig_heir_cast.py`, `rig_highres_cast.py`);
  `scripts/asset-provenance.mjs` — add a public-art coverage ledger (unclaimed files are errors);
  `src/game/assetProvenance.test.ts` — add the coverage case. No other files.
- **Acceptance:** the census prints `0` unreferenced public art files (today 16); `asset:check` reports at least
  16 more verified artifacts than today's 249 and still 0 mismatches; a fixture with an unclaimed
  `public/models/*.glb` fails the gate while the real scan passes; every new entry carries a sha256 computed from
  disk plus a generator pin or recorded rebuild recipe; `npm run lint` and
  `./node_modules/.bin/tsx --test src/game/assetProvenance.test.ts` pass.
- **Out of scope:** no re-bake, re-export or edits to the GLBs; no palette or style-bible edits (carried
  W2-ART-206-01); no doctrine edits; no doc-parity machinery.
- **Runner-up:** land carried W2-ART-206-01 — register the shadow-violet thread and the court mood triad in
  `docs/dev/civic-art-direction.md:35-43` and gate `ImperatorDispositionPanel.tsx:13-44` from one token source.

## Confidence

- **High** on the coverage numbers and the palette state: the census, `asset:check`, both focused test files,
  the greps and byte counts were run this session; the two rigged GLBs have sha256 only in
  `docs/art/skeletal-cast-animation-proof.json:69-83`, which the gate does not discover.
- **Medium** on "does it read as ink-woodcut": three screenshots were opened this session, but not the
  Imperator court and no fresh Wave-216 frame; no browser run.
- **Unverified:** no fresh Chrome/E2E, no full `npm test` fleet, no Blender/GIMP rebuild, no re-read of all 19
  doctrine volumens this wave (relied on Wave 206's colour-silence finding, not re-executed), and no verification
  that a manifest built from these notes would pass its hash check until it is written. The default gate's
  20 warnings were read from its output, not fixed.

Read-only review: only file written is this report; no app/tests/git changes.