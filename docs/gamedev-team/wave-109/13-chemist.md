# Wave 109 — Chemist Review (Vice Economy Lens)

*Seat 13 · vice economy, substances, dosing, dependence. Read at HEAD on 2026-12-25. Evidence is the bytes at HEAD plus source-only analysis of the updated design doc `docs/atlantis-jungen.md` (darkness/psychiatrist/auto-satiate ceiling) against the real engine `src/game/viceEngine.ts` and `src/game/types.ts`. Vice-Player lens applied: every dose, every substance, every dependence vector, and the darkness→auto-satiate→psychiatrist→seizure loop checked for truthfulness to the existing economy. No file but this report was written.*

## Verdict

**PARTIAL (D) — a fourth substance that does not exist, a darkness economy gated on vice dosing with no per-cycle lock, and a deploy-against-target path with zero engine footprint.**

The Jungen vice-dosing table (`docs/atlantis-jungen.md:164-169`) is specific and authored: Soma +4 cunning, Nectar +6, Dust +8, Morphia +10 — each doses the Junge's darkness higher, each with a distinct mission target (Zersetzung, interrogation, torture, splicing) and a side-effect vector. The darkness/psychiatrist/auto-satiate loop (`:83-113`) is the real risk engine: dose the Junge to sharpen him, but push darkness past 85 and he breaks a mind without your leave — and the Psychiatrist's four-session cap means every dose inches toward an irreversible point. That is a genuine player dilemma and the strongest design in this document.

But the design doc is a spec written against a version of the substance economy that does not match `viceEngine.ts` at this HEAD. Five structural mismatches separate the doc from implementable truth:

1. **Morphia does not exist.** `SubstanceId` is `'soma' | 'nectar' | 'dust'` ([types.ts:3261](../../../src/game/types.ts#L3261)). There is no price, no quality, no street stock, no Cursus line, no arena dose effect, no dealer listing for Morphia. Adding it touches every enumeration of three substances — a scatter of ~15 call sites.

2. **Dependence costs use vectors not in the vice ledger.** The side-effects are `−psyche`, `+dependence`, `−ethical debt`. The vice engine writes `drugAddiction` (0–100 habit) and `ethicalScore` (−100–100 campaign-level score) but knows nothing of a Junge's `psyche` field or a `darkness` meter. None of these are mapped to the existing `addDrugDependence` helper.

3. **No per-cycle dosing gate on the darkness path.** The sovereign has `lastPlayerDoseCycle` to prevent repeat Aether highs in one cycle. Heirs have no equivalent. A Junge dosed from the Chemist tray AND the Junge's own card in the same cycle would burn two stocks, charge two dependencies, and spike darkness twice toward the auto-satiate ceiling — the "temporary bonus for the next mission" is not enforceable against a double-dose.

4. **The "deploy vice against a target" path has no engine footprint.** The existing `consumeSubstance` target parameter is `'player' | 'spouse' | 'heir' | 'slave'` ([viceEngine.ts:422](../../../src/game/viceEngine.ts#L422)) — no `'rival'` or `'prisoner'` target exists. Halved cost, halved dependence, and a −30% resistance modifier on `interrogatePrisoner` are new arithmetic with no existing helper.

5. **The vice dosing table boosts cunning, not darkness.** The updated doc states vice dosing "boosts their intellect" and the table columns still say "cunning" (the same stat as the Mädchen's bloodlust counterpart for command rolls), yet the lead directive says the dose should boost *darkness*. These are two different fields on `JungenRecord` — one drives mission success (cunning), the other drives the auto-satiate seizure (darkness). If the dose boosts darkness, the table column should say "Cunning boost" → "Darkness gain" and the mission bonus derivation (darkness above 10 → +0.3% belief erosion, +0.15% intel yield) should be restated in the dosing section so the dose→mission link is explicit.

The darkness economy is the reason to care about this lens. Dosing a Junge isn't just about stat buffs — it's about accelerating him toward the shadow seizure at darkness 85. The Psychiatrist can pull him back (d6+3 per session, max 4), but after the root is unreachable every substance dose is irreversible. That is a genuine Vice-Player choice: do you sharpen the Junge now at the cost of losing him later? The current doc hides this under a column that says "cunning" and a side-effect column of unmapped vectors. Surface the darkness, surface the psychiatrist cap, and the dose becomes a real decision.

## Evidence inspected

| Ref | Source | Checked how |
| --- | --- | --- |
| E1 | `docs/atlantis-jungen.md:1-418` — full updated design doc, Darkness section :83-113 (darkness meter, auto-satiate ceiling at 85, shadow seizure, psychiatrist cap at 4, d6+3 reduction per session), vice-dosing table :164-169, deploy-against-target :173-177, implementation plan :379-385, limits :398-413 | full read |
| E2 | `src/game/viceEngine.ts:1-783` — `SUBSTANCE_META` :23-27, `PLAYER_DOSE_HIGH_ENERGY` :65-69, `CHEMIST_DOSE_DEPENDENCE` :77, `doseDependence` :79-83, `addDrugDependence` :85-93, `consumeSubstance` :418-557, `buildDrugLab` :559-596, `assignLabWorker` :598-718, `treatDrugAddiction` :720-766, `bribeViceRegulators` :768-783, `stepVice` :117-305 | full read |
| E3 | `src/game/types.ts:3261` — `SubstanceId = 'soma' \| 'nectar' \| 'dust'` (no morphia); `ViceState` :3277-3288; `DrugLab` :3290-3301; `SubstanceState` :3263-3267; `dosed` on pet :743 | grep + read |
| E4 | `src/game/types.ts` — grep for `Jungen`, `Morphia`, `darkness`, `psychiatrist`, `JungenViceDose`, `viceDoses`, `jungen` on DynastyHeir → zero matches | grep |
| E5 | Wave 87 `docs/gamedev-team/wave-87/13-chemist.md` — CHEM-01/02/03 resolution, substance facts table, score card | full read |
| E6 | Wave 91 `docs/gamedev-team/wave-91/13-chemist.md` — CHEM-11/12/13/14/15, Chemist hold, arena tolerance, wiring map | full read |
| E7 | `src/game/types.ts:734-743` — no `drugAddiction` or `withdrawal` on `Heir`; addiction lives on DynastyHeir via `drugAddiction?: number` (confirmed by viceEngine line 539) | read |
| E8 | `src/game/officePractices.ts` — Chemist prisoner branch (referred from Wave 91 P1, not re-read); `consumeSubstance` target type check (`'player' \| 'spouse' \| 'heir' \| 'slave'`) | grep |
| E9 | Existing docs map: `docs/office-practica.md` (Chemist §III), `docs/zersetzung-and-propaganda.md`, `docs/madchen-first-blood-to-knife.md`, `docs/madchen-blood-rites.md` | referenced from design doc |
| E10 | `docs/atlantis-jungen.md:67` — darkness above 10 gives +0.3% belief erosion and +0.15% intel yield per point; `:94-100` — auto-satiate ceiling at 85 triggers shadow seizure (nearest target, unresisted); `:109-110` — psychiatrist cap at 4 sessions, after which treatment stops having effect | read |

**Not run:** `npm test`, `npm run lint`, `npm run build`, any E2E, browser, Blender, or `tsx -e` probe. This is a design-doc review against the source engine — the Jungen code does not exist yet (no `jungenEngine.ts`, no types, zero grep matches for `Jungen` in `src/game/`), so there is nothing to probe.

### Wiring map — what the design doc assumes vs what exists

**Design doc assumes** (`docs/atlantis-jungen.md:157-177`):

- Four substances in the Chemist's tray: Soma, Nectar, Dust, **Morphia**
- Dose target: a Junge heir (via `targetId` to `consumeSubstance` or a new Junge-specific path)
- Dose effect: +darkness, translating to mission bonuses (darkness > 10 → +belief erosion, +intel yield) and pushing toward the auto-satiate ceiling (85)
- Side effects: `−psyche` / `+dependence` / `−ethical debt` on the Junge
- Psychiatrist counterweight: 4 sessions max, d6+3 darkness reduction per session — after which substance doses are irreversible darkness gains
- Deploy vice against target: dust a rival (−15 psyche), nectar a prisoner (−30% resistance), halved DA cost, Junge dependence +`DOSE_DEPENDENCE/2`
- Per-mission dosing: "temporary bonus for the next mission" — implies a one-dose gate per mission

**Engine actually provides:**

- Three substances: `'soma' | 'nectar' | 'dust'` (and tavern-only `alcohol`)
- `consumeSubstance` target: `'player' | 'spouse' | 'heir' | 'slave'` — no `'rival'` or `'prisoner'`
- Dependence via `drugAddiction` (0–100) and `ethicalScore` (−100–100 campaign) — no `psyche` dose vector, no `darkness` meter
- Junge's own dose gate: none — `consumeSubstance('soma', 'heir', targetId)` has no per-cycle guard
- Halved cost / halved dependence: no existing helper in viceEngine.ts
- Psychiatrist: no existing game system (no office, no verb, no `psychiatristSessions` counter on any type)
- Prisoner dosing exists only in the Chemist office (`officePractices.ts` prisoner branch) — not as a general `consumeSubstance` path

## Findings

All findings are design-doc vs engine — the Jungen code has not been written yet (`grep Jungen src/game/` → 0 matches at this HEAD).

### CHEM-J01 — P1 — Morphia is not a SubstanceId and has no economy row

- **Evidence.** `src/game/types.ts:3261`: `SubstanceId = 'soma' | 'nectar' | 'dust'`. Morphia does not appear anywhere in `src/game/`. The design doc lists it as the fourth (and most potent) compound in the Junge dosing table (`:169`).
- **Proposed spec.** `Morphia — base 120 DA, morality −6, quality 85, +10 darkness for the next splicing, −15 psyche, +20 dependence`. The base price alone is higher than any existing compound (dust = 70 DA, the current ceiling).
- **Impact.** Every enumeration of three substances must grow to four: `SUBSTANCE_META`, `PLAYER_DOSE_HIGH_ENERGY` (does Morphia give an Aether high? what number?), `initialViceState` (opening stock? benevolent/neutral/wicked bands?), `substanceLabel`, test fixtures, Cursus line, arena dose effect, UI selectors, and the Chemist office protocol list — a ~15-site scatter. Not unreasonable, but the design doc should call it out as new substance content, not assume it exists.
- **Recommendation.** Gate Morphia behind the Jungen feature (wave 111) so it does not leak into the vanilla vice economy; declare its opening stock as `wicked: 4, neutral: 0, benevolent: 0`, its Aether high as `0` (Junge-only compound, the sovereign does not take it), and its arena dose effect as absent (`spectacleDose` refuses Morphia). This keeps the economy's three-compound shape intact for non-Jungen campaigns.

### CHEM-J02 — P1 — The dose side-effects use vectors not in the vice ledger

- **Evidence.** The design doc's table (`:164-169`) lists side-effects as `−psyche`, `+dependence`, `−ethical debt`. The existing vice engine writes `drugAddiction` (0–100 habit) via `doseDependence(current, CHEMIST_DOSE_DEPENDENCE)` and the campaign-level `ethicalScore`. Neither `psyche` nor `darkness` appears in `viceEngine.ts`.
- **Proposed mapping of side-effects to real fields:**
  - `Soma −2 psyche` → Junge's `drugAddiction +8` (mirrors sovereign's home dose) + `darkness +4`
  - `Nectar −4 psyche, +12 dependence` → `drugAddiction +12` (matches `CHEMIST_DOSE_DEPENDENCE`) + `darkness +6`
  - `Dust −8 psyche, −10 ethical debt` → `drugAddiction +14` (mirrors Cursus Dust) + `darkness +8` + `ethicalScore −3` (campaign level)
  - `Morphia −15 psyche, +20 dependence` → `drugAddiction +20` (new constant) + `darkness +10`
- **Impact.** Without this mapping, the implementer will either invent new ledger fields ad hoc or wire the side-effects to nothing. The existing `addDrugDependence` helper expects a `drugAddiction` field and adds a flat amount — it cannot write `psyche` or `darkness` on a Junge record.
- **Recommendation.** Export a new `doseJungeVice(campaign, jungeId, substanceId)` that calls `addDrugDependence(junge, JUNGEN_DOSE_DEPENDENCE[substance])`, writes `darkness: clamp(darkness + JUNGEN_DOSE_DARKNESS[substance], 0, 100)`, and debits `ethicalScore` for Dust only. Declare two new constants alongside `CHEMIST_DOSE_DEPENDENCE`.

### CHEM-J03 — P1 — No per-cycle dosing gate protects the Junge from double-dosing

- **Evidence.** `consumeSubstance('soma', 'heir', targetId)` ([viceEngine.ts:531-545](../../../src/game/viceEngine.ts#L531-L545)) charges `drugAddiction +12` with no per-cycle guard. The sovereign's own dose has `lastPlayerDoseCycle` to prevent repeat Aether highs in one cycle. Heirs have no equivalent.
- **Darkness-specific concern.** Double-dosing spikes darkness by two increments in one cycle, accelerating the Junge toward the auto-satiate ceiling (85) at twice the designed rate. Since the Psychiatrist is capped at 4 sessions and each only reduces darkness by d6+3, every double-dose steals a session the player cannot get back.
- **Proposed dual-path scenario.** The player doses a Junge from (a) the Chemist tray → burns stock → +darkness, then (b) the Junge's own card → burns stock again → +darkness again. With no gate, darkness rises from e.g. 30 to 50 in one cycle, and the player is now 35 points from the seizure instead of 55. The substance stock is doubly depleted.
- **Recommendation.** Add `jungenPendingDose?: { substance: SubstanceId; cycle: number }` to `JungenRecord`. `doseJungeVice` refuses if a pending dose exists this cycle and returns `ok: false, message: 'Already dosed this cycle.'` The Chemist tray and the Junge card must call the same function so either path hits the same gate.

### CHEM-J04 — P1 — The "deploy vice against a target" path has zero engine support

- **Evidence.** The design doc (`:173-177`) describes two operations: dust a rival before Zersetzung (−15 psyche roll) and nectar to a prisoner before interrogation (−30% resistance), at halved DA cost with `DOSE_DEPENDENCE / 2` on the Junge. The existing `consumeSubstance` target parameter is `'player' | 'spouse' | 'heir' | 'slave'` — no `'rival'` or `'prisoner'` target exists. The prisoner dose that exists is the Chemist office's protocol path in `officePractices.ts` — not a general substance action, not halved, not reading a Junge's dependence.
- **Impact.** The deploy-against-target path is the Junge's only asymmetric verb (dosing someone ELSE rather than himself) and the only path that uses the gang's shared vice supply at a discount. Without engine support it is vapour.
- **Recommendation.** Two new functions: `deployViceAgainstRival(campaign, jungeId, rivalId, substanceId)` burns `max(1, ceil(stockCost / 2))`, writes `addDrugDependence(junge, amount / 2)`, applies a psyche debuff on the rival for the next Zersetzung encounter. `deployViceAgainstPrisoner(campaign, jungeId, prisonerId, substanceId)` does the same for interrogation, adding a `resistanceModifier` field read by `interrogatePrisoner`.

### CHEM-J05 — P1 — The dosing table says "cunning" but the mechanic is darkness

- **Evidence.** The design doc's vice-dosing table (`:164-169`) lists bonuses as "+N cunning for the next mission" — the same cunning stat the Mädchen use for command rolls. Yet the Darkness section (`:83-113`) and the lead directive state the dose should boost *darkness*, a separate 0–100 meter that drives the auto-satiate seizure. The table column header and the mechanic description disagree.
- **Darkness as the dose currency.** The design intent is clear in the Darkness section: higher darkness sharpens techniques (each point above 10 adds +0.3% belief erosion, +0.15% intel yield), and at 85 the Junge breaks free. Dosing a Junge should raise this meter — not the command stat. The table should read "Darkness gain" not "Cunning boost."
- **Impact.** An implementer reading the table literally would write `junge.cunning += 4` for Soma and `junge.darkness` would never move from vice dosing. The player would see no connection between dosing and the shadow seizure — the central Vice-Player dilemma (sharpen him now, lose him later) disappears.
- **Recommendation.** Rewrite the table column: `+N cunning` → `+N darkness`. Add a line to the dosing table caption: "Each point of darkness above 10 raises Zersetzung belief erosion by 0.3% and interrogation intel yield by 0.15%, and each dose pushes the Junge closer to the auto-satiate ceiling at 85." This makes the dose→darkness→mission→seizure chain explicit on one screen.

### CHEM-J06 — P2 — The Psychiatrist cap and auto-satiate ceiling create a permanent ratchet

- **Evidence.** Darkness rises with rites and vice doses. The Psychiatrist reduces it by d6+3 but is capped at 4 sessions (`:109-110`). After the root is unreachable, every substance dose is an irreversible darkness gain. The auto-satiate ceiling at 85 (`:94-100`) triggers a shadow seizure that selects the nearest target — fellow Junge, citizen, guard, the Psychiatrist herself — without the player's leave.
- **Vice-Player implication.** The Psychiatrist is a renewable resource that runs dry. The player must choose: dose early and often (sharpening the Junge for early rites, knowing the bill comes due later) or dose sparingly (slower progress, more control). This is a real dilemma and distinguishes the Junge from the Mädchen, whose bloodlust can be bled off by the Keeper indefinitely.
- **Design gap.** The doc does not state whether the shadow seizure is a one-time event with a fixed darkness refund (25–50 reset, `:99`) that re-arms the cycle, or a terminal state. If darkness resets to 35–60 after a seizure, the player can dose again and trigger another seizure — the cap is soft. If it's terminal (the Junge is lost), the dose economy ends abruptly. The Vice-Player lens needs to know: is the seizure the end, or the middle?
- **Recommendation.** Declare the post-seizure state: darkness reset range, whether the Psychiatrist can treat him again post-seizure, whether the Junge remains playable (shadow-seized but still controllable for missions). Add `seizureCount?: number` to `JungenRecord` so the player can see how many times the shadow has taken him. If seizures are repeatable, the dose economy is a ride the player can board repeatedly — a stronger design than a one-way ticket.

### CHEM-J07 — P2 — Substance cost formula couples Junge cunning to DA price with no darkness input

- **Evidence.** The design doc (`:171`) states "dose cost is the substance price × the Junge's current cunning / 20." A Junge with cunning 50 pays 2.5× base; cunning 100 pays 5×. This makes dosing more expensive as the Junge succeeds at his rites — a perverse incentive that punishes the player for training their Junge well. And it ignores darkness entirely: a darkness-80 Junge costs the same as a darkness-10 one, despite the auto-satiate risk being much higher.
- **Recommendation.** Charge the substance's base price plus a flat darkness surcharge: `basePrice + ceil(darkness / 5)` DA. This makes the cost legible ("Soma: 18 DA + 6 DA (darkness 30 surcharge)") and ties the price to the risk mechanic rather than the mission-success stat. Higher darkness = more expensive dose = the game tells the player what they're gambling.

### CHEM-J08 — P2 — Tactical effects are distinct in context but flat in magnitude

- **Evidence.** The four substance bonuses assign different darkness values to different rites: Soma +4 for Zersetzung, Nectar +6 for interrogation, Dust +8 for torture, Morphia +10 for splicing. But all four are "add N darkness for the next mission of type X" — the differentiation is which number goes where, not what the substance *does* in that context. A player with all four compounds will always choose Morphia for splicing (10 > 4) and Dust for torture (8 > 4).
- **Recommendation.** Give each substance a secondary effect tied to its lore: Soma unlocks one extra gang-call in Zersetzung (the social compound), Nectar yields one bonus intel item from interrogation (truth serum), Dust doubles deterrence from torture (spectacle compound), Morphia adds a bonus mutation to the hybrid (transgressive compound). This makes the choice meaningful even when all four are available — the player picks the effect, not just the number.

### Design notes (bound the fix, not findings)

- The Mädchen's `bloodlust` decays over time (`madchenOperations.ts`). The design doc does not state whether `darkness` decays. If it does not, every vice dose is a permanent step toward 85 — a steady ratchet with no passive release. If it decays, the Psychiatrist cap becomes the *only* active reduction, and dosing is less risky. State the decay rule.
- The gang-up mechanic's `cunning` payment (`:145`) and the vice dose's darkness boost draw from separate pools (cunning is mission currency, darkness is the risk meter). This is a clean separation — dosing sharpens the Junge globally (darkness → technique bonuses) but doesn't give free gang calls (cunning stays as mission currency).
- The Chemist office's two-dose cap (`officePractices.ts`, `chemistDoses ≤ 2`) is for Fury/Serenity/Clarity tinctures — not a darkness dosing cap. The Jungen dosing path should have its own cap (one per cycle, one pending dose at a time).
- Wave 87 CHEM-01/02/03 and Wave 91 CHEM-11/12/13/14/15 are still the active ledger for the base vice economy. Any Junge dose path must reuse `doseDependence`, `addDrugDependence`, and `CHEMIST_DOSE_DEPENDENCE` — not invent parallel fields.
- `docs/atlantis-jungen.md:409` says "the substance economy and dependence ledger are unchanged." That statement is false: Morphia is a new substance, darkness is a new dose vector, and the deploy-against-target path adds halved cost/stock arithmetic. The economy *is* changed — the question is whether the change is deliberate and tracked.

**Tally.** P1 ×5 (CHEM-J01 Morphia, CHEM-J02 alien vectors, CHEM-J03 no dose gate, CHEM-J04 no deploy path, CHEM-J05 cunning vs darkness in table), P2 ×3 (CHEM-J06 psychiatrist/seizure ratchet, CHEM-J07 perverse cost formula, CHEM-J08 flat differentiation). No P0 — the vice economy's base state is solid, and these are all design-doc gaps, not broken running code.

### What the vice economy already does right (keep — do not regress)

- **One dependence ledger.** `doseDependence` and `addDrugDependence` are the single source of truth for every dose path (home, Cursus, Chemist office, arena, lab workers). Any Junge dose must call `addDrugDependence(junge, amount)` — never write `drugAddiction` directly.
- **Substance stock is real.** Every dose burns one unit. Halved cost (deploy-against-target) must still burn at least 1 — the floor is `Math.max(1, Math.ceil(stockCost / 2))`.
- **Player-facing dose has engine-diff preview.** The household hub runs `consumeSubstance` on a clone. The Junge dose button should do the same.
- **The darkness/psychiatrist loop is the strongest design in this document.** Pushing toward a seizure the player can delay but not prevent — that is a genuine Vice-Player dilemma and should be the headline of the Junge card, not buried in a side-effect column of unmapped vectors.
- **Three compounds are deeply differentiated.** The existing Cursus lines and arena dose effects give soma/nectar/dust real mechanical identities — do not flatten them for the Junge. Morphia should carry its own distinct Cursus and arena lines if it enters the general economy.

## Wave-2 task

### W2-CHEM-JUNGEN-DARKNESS-110 — Wire four substances into the Junge darkness dose path with one shared gate

- **Goal.** Add Morphia to the substance economy (gated behind the Jungen feature), export one `doseJungeVice(campaign, jungeId, substanceId)` function that burns stock, charges `drugAddiction` via `addDrugDependence`, raises `darkness` via `JUNGEN_DOSE_DARKNESS[substance]`, sets a `jungenPendingDose` gate cleared on mission resolve, and triggers the auto-satiate check at darkness ≥ 85. Wire the Chemist tray and Junge card to call the same function. Then seed the `deployViceAgainstRival`/`deployViceAgainstPrisoner` functions for W2-CHEM-JUNGEN-DEPLOY (runner-up). Rewrite the dosing table column to say "Darkness gain" and link it to the Darkness section.

- **Files.**
  - `src/game/types.ts` — add `'morphia'` to `SubstanceId`; add `jungenPendingDose?: { substance: SubstanceId; cycle: number }`, `darkness?: number`, `psyche?: number`, `psychiatristSessions?: number`, `seizureCount?: number` to `JungenRecord`; add `jungenDeployRecord?: { targetId: string; substance: SubstanceId; cycle: number }[]` for the deploy ledger.
  - `src/game/viceEngine.ts` — add Morphia to `SUBSTANCE_META` (`{ label: 'Morphia', basePrice: 120, morality: -6 }`), `PLAYER_DOSE_HIGH_ENERGY` (`morphia: 0` — Junge-only), `initialViceState` (`wicked: 4, neutral: 0, benevolent: 0`), and every substance enumeration. Export `JUNGEN_DOSE_DARKNESS: Record<SubstanceId, number> = { soma: 4, nectar: 6, dust: 8, morphia: 10 }` and `JUNGEN_DOSE_DEPENDENCE: Record<SubstanceId, number> = { soma: 8, nectar: 12, dust: 14, morphia: 20 }`. Export `doseJungeVice(campaign, jungeId, substanceId): { state; ok; message; darknessGain; newDarkness }` that (a) checks `jungenPendingDose` per cycle, (b) burns 1 stock, (c) calls `addDrugDependence(junge, JUNGEN_DOSE_DEPENDENCE[substance])`, (d) raises `darkness: clamp(darkness + gain, 0, 100)`, (e) sets `jungenPendingDose`, (f) runs the auto-satiate check (`if darkness ≥ 85 → triggerShadowSeizure`).
  - `src/game/jungenEngine.ts` — export `triggerShadowSeizure(campaign, jungeId): { state; victim; darknessReset }` that selects the nearest target, executes one dark rite against them, resets darkness by d25+25 (25–50, as doc), increments `seizureCount`, writes the chronicle entry; call `doseJungeVice` from enrolment flow; clear `jungenPendingDose` in `resolveJungenMission`; export `treatJungeDarkness(campaign, jungeId): { state; ok; message; darknessReduced }` with d6+3 reduction and the four-session cap check.
  - `src/game/viceEngine.test.ts` — doseJungeVice round-trip; per-cycle gate refusal; substance cost; dependence delta and darkness gain per compound; auto-satiate trigger at darkness 89→99; psychiatrist cap refusal at session 4.
  - `src/game/jungenEngine.test.ts` — pending dose cleared on mission resolve; double-dose refusal; shadow seizure target selection; post-seizure darkness reset range; psychiatrist d6+3 bounds.
  - `docs/atlantis-jungen.md` — rewrite the dosing table column to "Darkness gain"; add a table caption linking darkness → mission bonus → seizure; add `seizureCount` to the JungenRecord type and describe post-seizure state.
- **Acceptance.**
  1. `doseJungeVice(c, 'heir_j1', 'soma')` → `ok: true`, stock −1, `junge.drugAddiction +8`, `junge.darkness +4`, `jungenPendingDose = { substance: 'soma', cycle: c.cycle }`, `darknessGain: 4`, `newDarkness: 4`.
  2. Second call in same cycle → `ok: false`, message names the pending dose and cycle, stock unchanged.
  3. `doseJungeVice(c, 'heir_j1', 'morphia')` → `ok: true`, stock −1, `drugAddiction +20`, `darkness +10`.
  4. Dose a Junge at darkness 79 with Soma (+4) → `newDarkness: 83`, no seizure. Dose again with Morphia (+10) → `newDarkness: 93`, `triggerShadowSeizure` called, darkness reset to 43–68, `seizureCount: 1`, chronicle entry "The shadow took him."
  5. `treatJungeDarkness(c, 'heir_j1')` at session 3, darkness 40 → d6+3 reduction (4–9), session 4. Next call → `ok: false`, message "The root cannot be reached."
  6. After mission resolve clears `jungenPendingDose`, next cycle's dose succeeds.
  7. `npm test` passes on new suites; `npm run lint` passes (runner).
  8. No Morphia appears in the vanilla substance UI when the Jungen feature gate is off.
- **Out of scope.** Deploy-against-rival/prisoner (runner-up), CHEM-J08 secondary effects, CHEM-J07 cost formula rework, Zersetzung dialogue integration, torture act wiring, the gang system, the Psychiatrist office UI (inline function only), any 3D UI, `npm run build`, E2E. This task is the dose→darkness→seizure loop only — no mission verbs.
- **Runner-up — W2-CHEM-JUNGEN-DEPLOY-111.** Implement `deployViceAgainstRival` and `deployViceAgainstPrisoner` with halved stock cost (`max(1, ceil(n))`), `addDrugDependence(junge, amount / 2)`, and the rival psyche debuff / prisoner resistance modifier seeded into the Zersetzung and interrogation pipelines. Files: `viceEngine.ts` (new functions), `jungenEngine.ts` (integration), `tortureEngine.ts` (resistanceModifier input on `interrogatePrisoner`), `viceEngine.test.ts`, `jungenEngine.test.ts`.

## Confidence

**Medium-high** for all P1 findings — each is a source-read comparison of the updated design doc (darkness/psychiatrist/auto-satiate) against `viceEngine.ts` and `types.ts` at this HEAD, with no gap between what I read and what I report. The Jungen code does not exist (zero grep matches), so there is no probe to drift.

**Medium** for CHEM-J06 (psychiatrist/seizure ratchet), CHEM-J07 (cost formula), and CHEM-J08 (tactical differentiation) — these are design judgements, not confirmed bugs, and the implementer may have a different view of the dose economy's risk/reward curve.

- **Unverified / not run:** `npm test`, `npm run lint`, `npm run build`, any E2E, browser, Blender, or `tsx -e` probe. The existing vice engine suite (22 tests, Wave 87; expanded in Wave 88–91) may have drifted since the last review — not measured here. Whether other seats' in-flight edits change `SubstanceId` or `ViceState` during this wave is unknown (the tree is shared). The Chemist office's prisoner branch and its two-dose cap were not re-probed at this HEAD — the Wave 91 P1 probe is trusted as the most recent verification.
- **What would raise confidence:** a `tsx -e` probe confirming the three-compound SubstanceId is still the live type; a grep confirming no `morphia` string anywhere in `src/` (already confirmed: zero matches); running the existing `viceEngine.test.ts` suite to confirm the baseline is green before a new substance is added; re-reading the Chemist prisoner branch at this HEAD to confirm the Wave 91 hold still applies; validating the d6+3 psychiatrist arithmetic against the four-session cap to confirm the average Junge gets 28 darkness reduction total (4 × 6.5 = 26, range 16–36), meaning a Junge dosed from 50 darkness can be pulled back to ~24 — but dosed from 70 cannot avoid the seizure before the cap runs out.
- **Scope assurance:** read-only seat. No app, tests, screenshots or git tree changed; no npm/build/E2E run; no findings outside vice economy / substances / dosing / Junge darkness loop / deploy-against-target belong to this report. The Mädchen engine, Zersetzung pipeline, torture act, interrogation, and genetic splicing are referenced only as the Junge-dose target missions — their internals are not reviewed here.
- **Same-tree risk:** other Wave 109 seats may be writing in parallel. The file `docs/atlantis-jungen.md` was updated during this review (darkness/psychiatrist/auto-satiate sections added) — if it changes further, re-run the CHEM-J01 through CHEM-J08 questions against the new text.

---

Only file written is this report. No app/tests/git changes.
