# Wave 115 — Wave-2 backlog (deferred findings)

Wave 115 diagnosed the Jungen path end to end. Wave 116 (see `docs/gamedev-team/wave-116/00-synthesis.md`) takes the Block-A items that need no new content. Everything this page lists was **recorded, measured, and deferred** — it is not lost and not rejected.

Source anchors live in the sixteen Wave 115 seat reports; the consolidated priority list is in `00-synthesis.md`.

## How to read a Wave-2 item

Each item names a goal, the measured evidence that put it on the backlog, the files it owns, and the acceptance a later wave can test. Nothing here authorises Wave 116 work; items marked *(Wave 117 candidate)* are the smallest follow-ups.

---

## W2-EUG-115-01 — Splicing rite for the Jungen (mindRites.splicing writer)

- **Goal:** the fourth sealed rite has a real writer: a Junge genetics splice that uses the eugenics ledger, costs something, and is gated by the family's eugenics office.
- **Evidence:** `mindRites` is initialised `{}` at enrol and no engine writes `splicing` (`src/game/jungenEngine.ts` ~:155); `experimentGenetics` is office-gated (eugenicist/imperator) but `hybridBreedSentient` (`src/game/beastLabEngine.ts:487–499`) is not, and `SentientTargetKind` has no `prisoner` though `campaign.prisoners` exists. `jungenEngine` and `jungeTargetOps` never reference `eugenicsPolicy`, `isHeirFit` or `inheritedTraitIds`.
- **Files:** `src/game/jungenEngine.ts`, `src/game/eugenicsEngine.ts`, `src/game/beastLabEngine.ts`, `src/game/types.ts`, their tests.
- **Acceptance:** a spliced Junge gets a trait through the existing inheritance ledger; the rite refuses without the office; `hybridBreedSentient` refuses a Junge/prisoner target it cannot lawfully use.
- **Wave 116 status:** graduation requires all four rites; Wave 116 chose the "splicing-gated-or-documented" option and records this writer as deferred.

## W2-EUG-115-02 — Trait Standard guard for enrolled Jungen

- **Goal:** an enrolled Junge is no longer offered to the Trait Standard / eugenics kill-or-enslave paths as an ordinary heir.
- **Evidence:** an enrolled Junge still appears in the Trait Standard panel and can be executed or enslaved by `eugenicsEngine`; enrolment gate is intellect+cunning ≥ 16 (`src/game/jungenEngine.ts:31,95–110`).
- **Acceptance:** Trait Standard lists the Junge with a sealed status, and the eugenics execution/enlist actions refuse or route through the school while enrolled.

## W2-ZERSETZUNG-115-01 — One Zersetzung pipeline

- **Goal:** `applyZersetzung` (11 techniques, `zersetzungRecords`, psyche→Asylum, office-gated — `src/game/propagandaEngine.ts:119–158`) and `jungeStrike('zersetzung')` stop being two parallel systems.
- **Evidence:** `applyZersetzung` has no per-target cycle cap (four clicks per cycle = 340 DA takes a citizen 100→0); `zersetzungRecords` is never rendered; the Speculator edge is copy only; the §9.4 warrant does −40 Influence/+3 Ethical Debt and the spy blackmail +12 Shadow/+2 Ethical Debt, neither in the guide.
- **Acceptance:** one shared technique table and one per-target cycle cap; the records are shown; the guide names the warrant and blackmail costs.

## W2-PROPAGANDIST-115-01 — Belief scaling and the whisper

- **Goal:** a landed Junge strike moves `propagandaBelief` by doctrine: +3/1000 per darkness point above 10 (today flat trust −1 / resentment +1 at darkness 0 and 80 alike); pet/beast strikes stop moving city belief; `res.message` names the belief shift; the Acta whisper line comes from the same writer.
- **Evidence:** `src/game/jungeTargetOps.ts` landed-strike belief block; `src/game/actaDiurna.ts:450–477` board has no Jungen line; `jungenStory.ts` (Wave 116 Lane C) supplies the line.
- **Acceptance:** belief delta differs measurably at darkness 0 vs 80; a message names it; a failed roll changes nothing.
- **Depends on:** Wave 116 Lane C whisper helper.

## W2-CHEM-115-01 — Vice dosing actually costs and actually reaches a rite

- **Goal:** `doseJungeVice` (`src/game/jungenOperations.ts`) is reachable, books the darkness when the next rite lands (not at purchase), and the viceDoses ledger is read by the rite.
- **Evidence:** no caller; darkness booked immediately; nobody reads `viceDoses`; `viceEngine.ts` has 33 cases with no market depth; Dust lab dominates Soma 3.9× at the floor; household dosing is a net buff; Nectar at darkness 50 costs 88 DA + 35 DA stock for +6 darkness.
- **Acceptance:** a UI call site; the ledger is consumed by the rite path; the numbers are documented.

## W2-CHEM-115-02 — Vice market depth and price recovery

- **Goal:** the vice market has depth and recovers, so the lab cannot print money.
- **Evidence:** `viceEngine.ts` price model; Dust vs Soma at floor (3.9×); `src/game/jungenOperations.ts` `JUNGEN_DOSE_COST_DIVISOR 20`.
- **Acceptance:** a scripted dump moves the price and a rest cycle recovers it; the arbitrage ratio is bounded in a test.

## W2-ECON-115-01 — Fines, heat settlement, die latch

- **Goal:** adopt the economy seat's proposals where Wave 116 left them: treat fee 25 DA/session (if a fee is adopted), heat settlement `min(dinarii, max(0, heat-40))` DA at cycle settle, cool heat 10, and a `darknessRolledCycle` latch.
- **Evidence:** graduate earns 7.5 DA/cycle vs 300 DA/cycle household upkeep; board leader worth 78 DA/cycle expected (max 115.7); heat is write-only; treatment and the dice are free; optimal play never doses or talks.
- **Acceptance:** a settlement test; the optimal-play probe no longer says "never dose".
- **Wave 116 status:** the per-cycle latches landed in Lane A; fees and settlement economics were not changed.

## W2-JUNGEN-AUDIO-115-01 — Jungen cues

- **Goal:** `src/game/jungenAudio.ts` with `playJungenCue`, `darknessDroneFor`, `jungenSeizureCuesIn`, ten procedural recipes, seven wired; supersedes the stale Wave 109 plan.
- **Evidence:** zero Jungen cues; `WorldCueKind` has six kinds (`src/game/audio.ts:5`); the audio seat's Wave 115 report is the spec.
- **Files:** `src/game/audio.ts`, new `src/game/jungenAudio.ts`, world view wiring, tests.

## W2-ART-115-01 — Jungen GLB re-material (deferred from W2-UMBRA-THREAD)

- **Goal:** rebuild `scripts/blender/jungen_umbra.py` output to the doctrine materials: tris 15,800–18,000, meshes ≤ 30, mats ≤ 26, gold nodes ≤ 6, crimson 0, emissive ≤ 1.0, ThreadGlyph chest mesh, no octahedron.
- **Evidence:** current GLB: 16,270 tris, 196 nodes/objects, 26 mats, 1.72 m, sha `50af8bae…11374d4`, gold on 61 meshes, crimson sash, emissive to 4.5× (`scripts/blender/jungen_umbra.py:659–670`).
- **Acceptance:** a fresh audit of the rebuilt GLB against every target; Wave 116 did the 2D palette/ThreadGlyph only.

## W2-AMBIENT-115-01 — Runner-up set-pieces (art/reviewer notes)

- A shadow-ledger prop and the asylum march from seat 07; the board E2E and a `jungen-shadow-seizure` verb from seat 10. Both recorded, neither in Wave 116.

---

## Wave 116 hand-off notes

- **Wired in 116:** missionBoard save round-trip; four sealed rites + graduation gate; psychiatrist per-cycle gate; strike consequence ledgers; consort grief; per-cycle roll/strike gates; gang of four; firstDemolitionCycle; forged-save repair; mission-board panel + handlers; guide steps; story module + Acta line + dynamic dossier; palette tokens + ThreadGlyph; Jungen E2E + fleet honesty.
- **Not in 116 (this page):** eugenics integration, the shared Zersetzung pipeline, belief scaling, vice market, fees/settlement economics, audio cues, GLB re-material, runner-up set pieces.
