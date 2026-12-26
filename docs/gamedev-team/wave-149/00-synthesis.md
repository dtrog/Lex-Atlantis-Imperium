# Wave 149 — Synthesis: the office Zersetzung joins the ledger

Lead-solo implementation wave, 2026-12-25 (goal round 31). No seats were dispatched. Closes W2-ZERSETZUNG-148-01: the office path now obeys the school's twice-a-cycle per-target cap, the Speculator's Commission earns its edge, `zersetzungRecords` is rendered, and the doctrine states the warrant and blackmail costs.

## Verdict

**PASS** — the office Zersetzung is capped per target per cycle off the shared record ledger, the Speculator adds +2 psyche to heir and citizen strikes with a named line, the Polity overview renders a Zersetzung Ledger, and the guide names the §9.4 warrant and spy-blackmail costs. New `src/game/zersetzungOffice149.test.ts` 10 cases; full suite 312/312; parity 312 files / 3331 cases / 32143 raw=lexical; tsc 0; build exit 0.

## What landed

### One shared cap (`src/game/propagandaEngine.ts`)

- `ZERSETZUNG_TARGET_CYCLE_CAP = 2` (:166) and `ZERSETZUNG_SPECULATOR_PSYCHE_BONUS = 2` (:169) are now exported from the propaganda engine; the resolver imports (:52) and re-exports the same constant (:72), so the two pipelines read one number.
- `zersetzungOfficeStrikesThisCycle` (:172) counts `campaign.zersetzungRecords` where `cycle === campaign.cycle`, `targetId` and `targetKind` match — the ledger both paths already append to, not a second counter.
- `applyZersetzung` cap check at :488–496 sits after the Dinarii check and before any state is built. `zersetzungTargetName` (:200) returning null (unknown target) leaves the old "Unknown …" answers first. Refusal returns `state: campaign` by reference: no DA, Shadow, deed or record is written; the message is "<name> has already been worked N times this cycle — the shadow leaves the target in peace until the next cycle."
- The school resolver still uses its own `zersetzungAttemptsThisCycle` gate; because it also appends a record, two school strikes already close the office path on that target (test case 5).

### The Speculator's edge (`src/game/propagandaEngine.ts:187–196`)

- `zersetzungOfficePsycheHit(techniqueId, targetKind, officeId)` adds `+ZERSETZUNG_SPECULATOR_PSYCHE_BONUS` when `officeId === 'speculator'` and the target is a heir or a citizen agent.
- The heir branch (:533) and the citizen branch (:577) both call it. The `speculatorEdgeNote` (:505–508) is appended to those two summaries only: "The Speculator's Commission adds +2 psyche." Rivals and slaves are untouched (test case 8).

### The ledger the player reads (`src/components/PolityView.tsx:2282`)

- The Polity overview now has a `<details data-testid="zersetzung-ledger">` "Zersetzung Ledger" after the Deeds Ledger: the count and the newest eight `zersetzungRecords` (`.slice(0, 8)`), each a `data-testid="zersetzung-record-<id>"` row (:2291) with `techniqueName`, `targetName (targetKind) · cycle N` and the summary.
- The block renders only when records exist; no new state, no new persistence — it reads `campaign.zersetzungRecords` as saved.

### Doctrine (`doctrine/zersetzung-and-propaganda.md`)

- :60 new "Twice a cycle per target." paragraph: one shared limit, refusal before any cost, the ledger in the Polity overview, the +2 Speculator edge on heir and citizen strikes only.
- :137 spy blackmail now adds **+12 Shadow**, **+2 Ethical Debt**, **+10 Imperial Suspicion**.
- :177 §9.4 Imprisonment Warrant now names **−40 Influence**, **+3 Ethical Debt** (2 with the Justiciar companion).
- The Zersetzung Office Gate line also states the **Speculator's Commission** adds **+2 psyche** to every heir or citizen strike.

### Tests re-derived and new

- NEW `src/game/zersetzungOffice149.test.ts` (269 lines, 10 cases): constants; third strike refused by reference with no cost; per-target/per-kind isolation; unknown targets still answer first; two seeded school records close the office path and last-cycle records do not count; Speculator agent and heir (+2, message names the edge; custos message does not); rival influence and slave health/work untouched; PolityView source tokens and placement; doctrine tokens.
- `src/game/psychwarEngine.test.ts:30` new helper `strikeFourAcrossCycles` (asserts every strike ok, moves to `cycle + 1` after the second) replaces the four 4-strike loops (:55, :65, :93, :112) that assumed no cap.
- `src/game/asylumDischarge.test.ts:217–219` — the collapse loop now advances the cycle after every second strike.
- Parity after refresh: 312 files, 3331 cases, 32143 raw=lexical; `npm test` 312/312 pass; `npx tsc --noEmit` 0; `npm run build` exit 0; fleet 3/3.

## Limits

- The cap is counted from records only; a refused strike writes no record (by design) and the school gate is still its own operations count — the two agree because both paths append one record per landed strike.
- Unknown-target answers and the DA check run before the cap, so a capped, poor Junge still hears about the money first.
- The ledger is a source-level UI proof only (no browser run this wave); the rendered block does not show a click or a per-target count beside the button.
- The +2 psyche edge is in the engine and the message; the Coerce tab does not yet label it. Records window is the newest 8 only.

## Evidence inspected

- Anchors above: `propagandaEngine.ts:166,169,172,187,200,488–496,505–508,533,577`; `zersetzungResolver.ts:52,72`; `PolityView.tsx:2282,2291`; doctrine :60,:137,:177; `psychwarEngine.test.ts:30`; `asylumDischarge.test.ts:217`.
- `tsx --test src/game/zersetzungOffice149.test.ts` → 10 cases pass; `npm test` → 312/312, 0 fail; parity → PARITY OK 312 files / 3331 cases / 32143; tsc 0; build exit 0 (2.31 s); fleet 3/3.

## Unverified

- No rendered browser proof of the Zersetzung Ledger (source tokens only), no click-through of a third-strike refusal, and no browser screenshot this wave.
- No separate round-trip assertion for the new ledger UI (the record array was already normalised in `saveSystem.ts`); no 3D-stage chips (W2-HARNESS-123-01), no audio by ear.

## Wave-2 task

**W2-ZERSETZUNG-149-01 — Show the shared strike count and the Speculator edge beside the Coerce button, and browser-prove one refused third Zersetzung and one rendered Zersetzung Ledger row.**

## Confidence

**High** on the cap, the Speculator arithmetic and the doctrine text (unit-pinned); **Medium** on the ledger presentation, which is source-asserted only.
