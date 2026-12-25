# Wave 110 — Synthesis — The Concilium Umbrae Rises (implementation)

Owner direction: build the Atlantis Jungen from `docs/atlantis-jungen.md`
(Wave 109 review), and merge the multi-substance lab fix raised in the same
turn ("Only for soma a lab can be built in the domus and produced. Have
multiple labs for multiple substances.").

Implementation wave. Four lanes ran in parallel; the lead type-checked,
tested, refreshed the parity manifest, built, and wrote this file.

## What the owner asked for (this wave)

1. Build the Atlantis Jungen as designed — the male counterpart: darkness,
   mind rites, psychiatrist, vice.
2. The Domus must allow **multiple labs for multiple substances**, not only
   Soma (`buildDrugLab` only ever produced soma).
3. "What is morphia?" — the design doc named a fourth substance that does not
   exist in the game. The lead removed Morphia from the doc and the dosing
   table now uses the three shipped substances: Nectar (Zersetzung +6),
   Soma (interrogation +4), Dust (torture +8).
4. Jungen missions: **multiple targets**, extort/intimidate/hire actors/
   destroy character; authority requests that are personal matters; the
   player adds wickedness through interactions and methods (design recorded
   in the doc; build scheduled Wave 111).

## What landed (Wave 110, all in tree)

| Lane | Files | What |
| :--- | :--- | :--- |
| A — engine core | `src/game/jungenEngine.ts` (new, 422 lines), `src/game/types.ts`, `src/game/saveSystem.ts`, `src/game/strategyEngine.ts`, `src/game/jungenEngine.test.ts` (new, 11 cases) | `JungenRecord` + rites/dose/operation types; enrolment (`JUNGEN_POTENTIAL = 16`, intellect + cunning gate), training 4 cycles, graduation (30 DA, +5 glory), darkness (`JUNGEN_DARKNESS_MAX = 100`, `JUNGEN_SHADOW_SEIZURE_THRESHOLD = 85`), psychiatrist (d6+3, 4 sessions), shadow seizure (`pickJungenSeizureVictim` gang→citizen→psychiatrist→guard, "The shadow took him" briefing + chronicle), save normalizer, cycle step (`withJungen = checkJungenShadowSeizure(stepJungenTraining(withKeeper))`). |
| L — labs | `src/game/viceEngine.ts`, `src/game/viceEngine.test.ts` (+4 cases → 33), `src/components/HouseholdHubPanel.tsx` | `buildDrugLab(campaign, produces = 'soma')` validates `SUBSTANCE_META`, stores `lab.produces`, names the lab for its substance; multiple labs allowed and each produces its own substance. Three build cards (`vice-build-lab-{soma,nectar,dust}`). |
| C — UI | `src/components/JungenOperationsPanel.tsx` (new, 262 lines), `src/components/PolityView.tsx`, `src/App.tsx` | Polity Jungen panel: gate reason, enrol CTA (`jungen-enrol-<id>`, `heir-jungen-enrol-<id>`), training x/4, darkness number + bar with 85 threshold marker, mind-rite chips, psychiatrist x/4 + treat button, `Junge · Elite` on graduation. App handlers call `enrollInJungen` / `treatJungeDarkness`. |
| B — vice dosing | `src/game/jungenOperations.ts` (new, 191 lines), `src/game/jungenOperations.test.ts` (new, 12 cases) | `JUNGEN_DOSE_TABLE` (nectar/zersetzung +6, −4 psyche, +12 dependence; soma/interrogation +4, −2 psyche; dust/torture +8, −8 psyche, −10 ethical debt) and `doseJungeVice(campaign, heirId, substanceId)`: consumes stock, one dose per Junge per cycle, adds darkness, applies side effects, charges `round(price × darkness / 20)` DA, refuses unknown substance/unenrolled/already dosed/no stock. |

Docs: `docs/atlantis-jungen.md` — Darkness section, psychiatrist, the
"Where the Mädchen executes, the Jungen breaks" table, the mission-board
section and the Wave 111 plan row; `DOCUMENTATION.md` Jungen row already
existed.

## Verification (lead, after all lanes merged)

- `npx tsc --noEmit` → exit 0
- `npm test` → **274 files, 274 pass, 0 fail**
- `npm run --silent test:parity` → **files=274, raw 27675/27675, lexical
  27675/27675, nameChecks 2859, caseRows 2859, problems=0, PARITY OK**
  (manifest refreshed: new jungenEngine.test.ts 11 cases, jungenOperations
  .test.ts 12 cases, viceEngine +4)
- `npm run build` → built in 1.69s (chunk-size warning only)
- Browser E2E for the Jungen: **not run this wave** (unverified).

## Wave-2 task / next

1. Wave 111: the four mind rites (torture act, interrogation, genetic
   splicing; Zersetzung dialogue engine), gangs, the mission board
   (`w111-mission-board`), propaganda hooks, combat stat bridge,
   newPlayerPath Jungen step, and an E2E for the panel.
2. Wave 110 is engine truth + panel wiring only: no rite is playable from
   the UI beyond enrolment, training (cycle), psychiatrist, and vice dosing.
3. Seizure victim fate (asylum/torture) is not wired — `checkJungenShadowSeizure`
   drops darkness and writes the chronicle only.

## Confidence

Unit + typecheck + build level only. No browser click-through of the new
panel; no E2E. The lane UIs are `data-testid`-pinned for a later E2E.
