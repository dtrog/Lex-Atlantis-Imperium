# Wave 115 — Zersetzung Officer Review: Two Zersetzungs, Neither a System

Seat: Zersetzunger (review only). Question: after Wave 115's capability split
(Jungen = torture + Zersetzung), how should Zersetzung grow as a first-class gameplay
system — targets, escalation, the Speculator office, in-world traces — and what does
the doctrine demand that the code lacks?

## Verdict

**CONDITIONAL FAIL — the verb exists twice, and neither copy is the doctrine's Zersetzung. Grade: C−.**

The eleven-technique table and psyche maths are real and tested (`propagandaEngine.ts:119-158`);
the fair-game split is correctly reflected in the palette (`SchoolStrikePanel.tsx:48-53`).
But there are **two disconnected Zersetzung pipelines that share no state**. The office-gated
`applyZersetzung` erodes psyche and commits to the Asylum; the Junge's graduate-gated
`jungeStrike('zersetzung')` is one flat 60 DA / 55% roll that moves affinity −6 and a belief
pair, and never touches psyche, the Asylum, `zersetzungRecords`, `mindRites`, `firstDemolitionCycle`
or Shadow. Measured: 12 cycles / 6 landed strikes on the same citizen left psyche undefined,
asylum 0, `zersetzungRecords` 0, `mindRites` `{}` and heat 84 with no reader. Meanwhile
`applyZersetzung` has no per-target cycle cap: **4 clicks of Time Is a Circle = 340 DA in one
cycle takes a citizen 100→70→40→10→0 and into the Asylum**. The Speculator's advertised
"Zersetzung edge" is a string in the office card, not a code path. There is no humiliation
gauge, no informant, no district, and no visible ledger — `zersetzungRecords` is written and
never rendered. Zersetzung today is a button, not a decomposition.

## Evidence inspected

- `doctrine/zersetzung-and-propaganda.md` (99 lines): definition :15, eleven techniques and
  their costs :25-39, `+3 Shadow` / `−16` ethical :41, Speculator `250 DA`, `+12` Scheme,
  `+5` State Control/cycle, `120 DA` sweep :45, interrogation :81-83.
- `doctrine/atlantis-jungen.md` (497 lines): darkness erosion maths :60-66, seizure :74-83,
  Mädchen/Jungen split :103-110, Zersetzung rite + gang 2+ :116-125, gang boost :137-148,
  mission-board Talk method :158-163, 3D dialogue + eleven techniques + informant + district
  :247-266, humiliation gauge / walking ghost :268-275, street combat :281-297, graduate
  solo lead :359-374.
- `src/game/propagandaEngine.ts`: techniques :119-131, `PSYCHE_HIT` :134-146,
  `zersetzungPsycheHit` :155-158, target kinds :232-237, `applyZersetzung` :396-577
  (office gate :402, rival per-cycle cap :413-425, cost :426-434, `+3 Shadow` :433,
  rival drop 15/9 :447, heir branch :456-499, agent branch :500-523, psyche-0 removal
  :516-521, slave branch :524-535, record append :538-552, rival `schemesExecuted` :558-572,
  deed :573).
- `src/game/jungeTargetOps.ts`: kinds :45-51, methods :59, `JUNGE_STRIKE_METHOD_TABLE`
  :89-114 (zersetzung: cost 60, chance 0.55, darkness 10, heat 8, failHeat 6, belief
  `{trust:-1, resentment:1}`), relationship deltas :117-120, `jungeTargetList` :222-265,
  `applyStrikeSuccess` :285-332 (`removed: false` :331), graduate gate :352-358, seeded
  roll :378, heat :396, operations record :399-423, deed :425-427.
- `src/components/SchoolStrikePanel.tsx`: split :45-53, target label :155, disabled until
  Elite :167, engine target list :229; `src/components/Zersetzung3D.tsx:18-24` props;
  `src/components/PolityView.tsx:963, :3254-3268, :4842-4856, :5263-5276, :2114-2121`;
  `src/components/JungenOperationsPanel.tsx:102, :246-250`.
- `src/game/actionGating.ts:66, :89-91, :93-120`; `src/game/stateSecurityEngine.ts:20, :27,
  :43-57, :60-83`; `src/game/polityEngine.ts:741-771`; `src/game/jungenEngine.ts:47-52,
  :123-128, :155, :323-337, :347-415`; `src/game/saveSystem.ts:1474-1510, :1556-1562`;
  `src/game/types.ts:147-155, :569-582, :603-632`; `src/game/jungenMissionBoard.ts:679-681`.
- **Commands run:** `./node_modules/.bin/tsx --test src/game/jungeFairGame.test.ts
  src/game/propagandaEngine.test.ts src/game/stateSecurityEngine.test.ts` → 3 files pass,
  14 + 24 + 11 = 49 cases, 0 fail (304 ms).
- **Probes (throwaway `/tmp/w115_*.ts`, tsx, no repo writes):**
  - `/tmp/w115_zersetzung_measure.ts` — elite Junge, cycle 7, dinarii 2000, graduated via
    4× `stepJungenTraining`. `jungeStrike(...,'zersetzung')` on `agent_aurelia`: ok, landed;
    dinarii 1940; affinity 12→6; belief `{trust:-1,fear:0,resentment:1}`; **psyche undefined,
    loyalty 95 unchanged, asylum 0, `zersetzungRecords` 0, `mindRites` `{}`**,
    `firstDemolitionCycle` undefined; heat 8; one `operations` row (kind `strike`).
    Default office `aspirans` → `applyZersetzung` false; `custos_umbrae` → true, psyche
    100→70, loyalty 95→75, record 1, −85 DA. 12 cycles: 12 attempts / 6 landed, target still
    present, psyche undefined, asylum 0, records 0, heat 84, darkness 60. Same-cycle 5
    clicks: **5/5 landed**, dinarii 2000→1700, affinity 12→−18, belief −5/+5, darkness 50,
    heat 40, deeds 5, psyche undefined, asylum 0. Non-graduate refused. Target list
    `{citizen:21, beast:21, pet:4}`; target keys `id,name,kind`, no `detail`.
  - `/tmp/w115_apply_measure.ts` — custos with 2000 DA, `applyZersetzung(agent,
    'time_is_a_circle')` ×4 in one cycle: psyche 100→70→40→10→removed; dinarii 2000→1660;
    asylum 0→1; click 5 "Unknown citizen." Rival second same-cycle click refused: "A rival
    legation was already decomposed this cycle — the legation is watching until the next
    cycle."
  - `/tmp/w115_shadow_measure.ts` — after a landed `jungeStrike('zersetzung')`:
    `alignment.shadow` 10→10, tyranny 10→10, notoriety 8, deed "Undermined a person" −16.
    Doctrine's `+3 Shadow` per strike is absent from the Junge path.
  - Earlier probe (this session): darkness 95 → `checkJungenShadowSeizure` books
    `kind:'seizure'`, `darknessDelta:-38`, headline "The shadow took him: Octavius Vex
    breaks Aurelia-VII"; victim still present, psyche undefined, loyalty 95,
    `asylumInmates` 0. Confirms 08-programmer's finding from the Zersetzung side.
- **Grep census:** `zersetzungRecords` readers in `src/components` → 0; `heat` readers in
  `src/components` → 0; writers of `mindRites.*` → only `saveSystem.ts` (normalizer) and
  enrolment `{}`; `.gang` readers → only `pickJungenSeizureVictim`; `schemeBonus` read by
  Zersetzung → 0.

## Findings

### What is already strong (keep)
- The eleven-technique table matches the doctrine's names and prices exactly (45–95 DA),
  carries real-world `sourceRef` provenance, and lives in one export reused by the office
  UI, the autonomous Zersetzer and the 3D scene (`propagandaEngine.ts:119-131`).
- `applyZersetzung`'s per-heir / per-agent psyche maths, disorder thresholds, Asylum
  commit-with-dedupe and rival-faction one-per-cycle cap are careful and tested
  (`propagandaEngine.ts:409-425, :456-523`; 24 cases green).
- The rival strike path counts toward `schemesExecuted` / `rivalSchemesExecuted`
  (`propagandaEngine.ts:558-572`), so a rival Zersetzung already feeds office progression.
- `Zersetzung3D` is a real 3D performance keyed to the chosen technique
  (`Zersetzung3D.tsx:18-33`) — the right seed for an in-world ceremony.
- The Wave 115 split in `SchoolStrikePanel.tsx:48-53` is correct (Jungen: torture +
  Zersetzung; Mädchen: assassinate + humiliate). `Zersetzung` deed is −16 ethical, matching
  the doctrine (`deedsEngine.ts:22`, measured).

### Findings table

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| Z-01 | P1 | `src/game/jungeTargetOps.ts:89-114, :285-332` vs `src/game/propagandaEngine.ts:456-523`; probe: landed Junge Zersetzung → psyche undefined, asylum 0, `zersetzungRecords` 0, `mindRites` `{}` | Two disconnected Zersetzung verbs. The Junge's (the school's signature rite) cannot break a mind: only affinity −6 and a global belief nudge. 12 landed attempts never hospitalize; `applyZersetzung` path ignores the Junge entirely. | Route `jungeStrike('zersetzung')` through the same psyche/record writer as `applyZersetzung` (technique-typed), or have it call a shared core. |
| Z-02 | P1 | `propagandaEngine.ts:409-425` caps rival only; `/tmp/w115_apply_measure.ts`: 4 clicks → 340 DA → psyche 0 → Asylum in one cycle; `/tmp/w115_zersetzung_measure.ts`: same-cycle 5/5 Junge clicks land | No escalation for person targets. A single cycle decomposes any citizen for 340–384 DA with no cooldown, resistance or rising cost; the Junge strike seed is constant within a cycle, so one click is always repeatable. | One Zersetzung strike per target per cycle (same guard as rival), or diminishing psyche hit / rising cost per repeat; show the guard's reason. |
| Z-03 | P2 | `jungeTargetOps.ts:396` writes heat; grep census: no readers, no UI; probe: heat 84 after 12 cycles, nothing happens | `heat` is a write-only number. The Junge can be dosed, strike, heat 100 and face no scrutiny, investigation or refusal — exposure has no cost. | Consume `jungen.heat` in the cycle step (e.g. ≥ 60 triggers an investigation / Authority event, ≥ 85 disables strikes) and render it in `JungenOperationsPanel`. |
| Z-04 | P1 | `polityEngine.ts:753, :766` promises "+12 Shadow Scheme potency; Zersetzung, sabotage & infiltration edge"; `propagandaEngine.ts:402, :447, :426` has no office term; `stateSecurityEngine.ts:20-83` only +5 SC/cycle and 120 DA sweep | The Speculator (Rank 6, 250 DA + Legifer office) buys only a permission bit in `actionGating.ts:89-91`. The privilege string is false; holding the office changes no Zersetzung number. | Give the office a concrete, tested Zersetzung edge in `applyZersetzung`/shared core (e.g. +2 psyche per technique, or −10 DA / one free rival strike), and surface it in the summary; else delete the promise. |
| Z-05 | P2 | `jungeTargetOps.ts:89-114`: single flat `chance: 0.55`, no technique; doctrine `atlantis-jungen.md:60-66` (darkness → 3/1000 erosion) and `:258-266` (11 techniques); `/tmp/w115_shadow_measure.ts`: shadow 10→10 | The Junge path ignores all eleven techniques, ignores darkness in its roll, and adds no Shadow (doctrine `zersetzung-and-propaganda.md:41` says +3 per strike). Darkness only accrues for the seizure. | Let the Junge choose a technique (price + psyche hit from `ZERSETZUNG_TECHNIQUES`), scale erosion with darkness, add `+3 Shadow`; keep a cheap default for existing callers. |
| Z-06 | P2 | `types.ts:147-155` has no humiliation/exposure; `propagandaEngine.ts:516-521` removes the agent at psyche 0; doctrine `:268-275` wants a "walking ghost" and a pacified informant `:263-266` | The escalation ladder is missing: no humiliation gauge, no walking-ghost state, no informant recruitment, no district Zersetzung bonus. Collapse is an instant Asylum removal instead. | Add a target `humiliation` / `exposure` pair on agents (and in `ZersetzungRecord`), keep psyche-0 targets present as ghosts or recruit them as informants with a district bonus; or rewrite the doctrine to match the Asylum outcome. |
| Z-07 | P2 | `jungeTargetOps.ts:222-265` (46 targets: 21 citizens + 21 beasts + 4 pets + heirs/spouse/psychiatrist); `SchoolStrikePanel.tsx:155` renders `{t.name} · {t.detail}`; probe target keys `id,name,kind` | Zersetzung is offered against beasts/pets that have no beliefs, and the palette's target label prints a blank detail ("Aurelia-VII · "). | Filter the Zersetzung method to mind-bearing targets (citizen/heir/spouse/psychiatrist), or adapt the engine target to carry `detail` (`kind`→"Citizen"/"Family"/"Consort"). |
| Z-08 | P2 | `PolityView.tsx:3262` (apply) vs `:3265` (3D button → `onViewZersetzung3D` only); `Zersetzung3D.tsx:18-24` has only `onClose` | The 3D performance is a free viewer of the act, not the act: "Watch X performed in 3D" changes no state and can be watched from the dossier without paying; the paid button is a silent toast. | Make the apply button open `Zersetzung3D` and settle the engine result on its completion (or before it opens); label the preview "Preview only" if kept. |
| Z-09 | P2 | `propagandaEngine.ts:538-552` writes `zersetzungRecords`; grep: 0 component readers; `PolityView.tsx:2114-2121` shows only the last 8 deeds | No in-world trace a player can audit: only a toast, `markusBriefing` and a deed label. There is no "Shadow Ledger" panel and no chronicle entry for a Zersetzung. | Render the last 5–8 records in the citizen's Coerce tab or a Shadow Ledger (technique, target, psyche delta, cycle); add a `polityChronicle` headline for a collapse. |
| Z-10 | P2 | `jungenEngine.ts:324` is the only `.gang` reader; no writer/UI; `JUNGEN_MAX_GANG` unused; `jungeTargetOps.ts:352-358` gate; doctrine `:120, :137-148, :370-371` | Gang-up is inert. No boy can be added to a gang, and if one could, only the seizure victim picker would read it. The doctrine's non-graduate "2+ gang" Zersetzung and +25% erosion boost do not exist; being Elite is the only route. | Add a gang picker (cap 4) on the Junge card; allow a non-graduate Zersetzung when gang ≥ 2 with a +25% erosion / extra-turn bonus; test both the boost and the 4 cap. |
| Z-11 | P2 | `JungenOperationsPanel.tsx:246-250` still advertises "four methods answer: assassinate, Zersetzung, torture, humiliate" | Wave 115's split leaves stale copy claiming Mädchen verbs for the Junge. Already logged by 08-programmer (F-stale copy); listed here for the Zersetzung surface only. | Copy "two methods answer: Zersetzung, torture". |

## Wave-2 task
### W2-ZERSETZUNG-115-01 — One Zersetzung pipeline: technique-typed, one strike per cycle per target, with a visible ledger and a real Speculator edge

- **Goal:** After a Junge's Zersetzung lands, the target's own psyche drops by the chosen
  technique's `zersetzungPsycheHit`, a `ZersetzungRecord` is appended, the first success
  stamps `firstDemolitionCycle`, and a second Zersetzung on that target in the same cycle is
  refused — one verb shared with the office path. Holding the Speculator office changes a
  Zersetzung number (e.g. +2 psyche per technique, or a −15 DA edge) and the record list is
  visible to the player.
- **Files:** `src/game/propagandaEngine.ts` (export a shared `applyZersetzungToTarget` /
  per-target cycle-guard helper), `src/game/jungeTargetOps.ts` (`jungeStrike('zersetzung')`
  calls it with a technique id; default `rumor_seeding` to keep the 60 DA cost), 
  `src/game/types.ts` (optional `humiliation`/`exposure` on agents or extend
  `ZersetzungRecord`), `src/components/PolityView.tsx` (render the last five
  `zersetzungRecords` in the Coerce tab; wire the apply button to `Zersetzung3D`),
  `src/game/jungeFairGame.test.ts` + `src/game/propagandaEngine.test.ts`.
- **Acceptance:** `tsx --test` on both files green; new cases assert (1) landed Junge
  Zersetzung lowers citizen psyche by `zersetzungPsycheHit('rumor_seeding')` and appends one
  `ZersetzungRecord` with target/technique/cycle; (2) a second same-cycle Zersetzung on the
  same target returns `ok:false` before any DA/Shadow/deed is written; (3) four clicks no
  longer reach psyche 0 in one cycle; (4) with `currentOfficeId:'speculator'` the psyche
  hit or cost differs from `custos_umbrae` and the message names the edge; (5) the Coerce
  tab renders the last record's technique and target name.
- **Out of scope:** the four sealed rites / graduation rules, the mission board, seizure
  consequences, gang UI, Mädchen verbs, any new nation or 3D art.
- **Runner-up / next:** **W2-ZERSETZUNG-115-02 — make Zersetzung leave a trace**: render
  `zersetzungRecords`, add a `polityChronicle` headline on psyche-0 collapse, route the
  "3D" button through the paid act, and consume `jungen.heat` in the cycle step.

## Confidence

- **High:** Z-01, Z-02, Z-05, Z-07 — read directly from the cited lines and reproduced in
  the `/tmp` probes (numbers quoted above).
- **Medium:** Z-03, Z-04, Z-09 — grep census is strong, but `schemeBonus` may be consumed by
  an office/scheme aggregate outside the files searched; not exhaustively traced. Z-06 is
  medium: the fields are absent from `types.ts` and the probe, but a differently named
  humiliation model (e.g. arena) was not searched.
- **Low:** Z-10's player-facing reach — gang membership may be set by a component not
  caught by the `.gang` grep (e.g. a different property name); the writer count was 0.
- **Unverified:** full `npm test`, `npm run lint`, `npm run build`, any browser/E2E run,
  `wave:check`, save→load round-trip of `zersetzungRecords` in a browser, and whether the
  `Zersetzung3D` scene's animation runs on this host's WebGL tier. No screenshot was taken.
- Only file written is this report. No app/tests/git changes.
