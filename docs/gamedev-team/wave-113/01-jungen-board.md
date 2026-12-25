# Wave 113 — Seat 01: the Atlantis Jungen mission board

**Status:** engine + tests landed, lint clean. UI wiring and save normalisation are outside this seat's write scope and are requested below.
**Naming (Imperator's final rule):** this report and the code name the two schools exactly **"Atlantis Mädchen"** and **"Atlantis Jungen"** — no translation, no substitution.

## Files

| File | Change |
| --- | --- |
| [`src/game/jungenMissionBoard.ts`](../../../src/game/jungenMissionBoard.ts) | **new** — the mission-board engine (pure, zero React) |
| [`src/game/jungenMissionBoard.test.ts`](../../../src/game/jungenMissionBoard.test.ts) | **new** — 15 node:test cases |
| [`src/game/types.ts`](../../../src/game/types.ts) | additive: `JungenOperationKind` gains `'mission'`; `JungenRecord.missionBoard?: JungenMissionBoardRecord`; new `JungenMission*` interfaces (`Method`, `PatronClass`, `PerkId`, `Target`, `Reward`, `Offer`, `TargetOutcome`, `ResolutionRecord`, `BoardRecord`, `Result`) |
| [`docs/gamedev-team/wave-113/01-jungen-board.md`](../../../docs/gamedev-team/wave-113/01-jungen-board.md) | this report |

No UI, no `jungenEngine.ts`, no `saveSystem.ts`, no manifest was touched.

## Exported API (`jungenMissionBoard.ts`)

```ts
generateJungenMissionBoard(campaign, jungeId): JungenMissionOffer[]          // pure, seeded, [] unless Junge · Elite
ensureJungenMissionBoard(campaign, jungeId): { state, offers, created }     // persists this cycle's offers
jungenMissionQueue(campaign, jungeId): JungenMissionOffer[]                  // sorted queue for rendering (no write)
jungenMissionBoardLock(campaign, jungeId): { ok: boolean; reason: string }
jungenMissionCanServe(campaign, jungeId, missionId): { ok: boolean; reason: string }
jungenMissionBid(offer): number                                              // reward.bidScore + sweetener
jungenMissionBidScore(reward): number
jungenMissionRewardLine(reward): string
jungenMissionBoardSeed(campaign, jungeId): string
isJungenMissionMethod(value): value is JungenMissionMethod
heirJungenHeat(heir): number                                                 // 0–100 clamp
jungenMissionTargetOutcome(campaign, jungeId, offer, target, method): JungenMissionTargetOutcome  // pure preview of the roll
outbidJungenMission(campaign, jungeId, missionId): JungenMissionResult       // sweeten the bid, jump the queue
resolveJungenMission(campaign, jungeId, missionId, methods, options?): JungenMissionResult
```

Constants: `JUNGEN_MISSION_BOARD_OFFERS=4`, `TARGET_MIN=2`, `TARGET_MAX=4`, `RESOLVE_MIN=12`, `RESOLVE_MAX=34`, `HEAT_MAX=100`, `FAVOUR_WEIGHT=25`, `SILENCE_WEIGHT=10`, `PERK_WEIGHT=40`, `TALK_DARKNESS_SCALING=0.003`, `ESCALATION_DARKNESS=6`, `ESCALATION_HEAT=4`, `RIVAL_INFLUENCE_PER_TARGET=3`, `RESOLUTION_LIMIT=12`; tables `JUNGEN_MISSION_METHOD_TABLE`, `JUNGEN_MISSION_PERKS`, `JUNGEN_MISSION_PATRON_CLASSES`, `JUNGEN_MISSION_PATRON_LABELS`, `JUNGEN_MISSION_METHODS`.

`JungenMissionResult = { state; ok; message; outcomes?; paid?; cost? }` — on refusal `state` is the **same reference** passed in (nothing spent).

## What the board does

- **Four petitions per cycle, one per patron class**: authority — official errand; authority — private errand (deniable: destroy the jealous spouse, destroy the adulterating spouse, or a family member sent to the asylum; the brief never names the petitioner); council rival (aimed at a named `RivalFaction`, its `leaderName` is target #1); neighbour dispute. Three authored errands per class; 2–4 named targets each (`id`, `name`, `role`, `resolve` 12–34).
- **Patronage is first come, first served.** `bid = dinarii + favour×25 + silence×10 + perks×40` (`reward.bidScore`). Only the leader can be answered; others are refused with the exact shortfall in DA. `outbidJungenMission` tops the bid up from `campaign.dinarii` (cost = leaderBid − offerBid + 1) and the petition becomes leader; `offer.sweetener` records the house coin.
- **Five methods, one per target** (`talk`, `extort`, `intimidate`, `hire_actors`, `destroy_character`); each differs in cost / chance / darkness / heat / erosion / belief / deed (`JUNGEN_MISSION_METHOD_TABLE`). Roll = `hashUnit(\`${offer.id}|${target.id}|${method}|jungen_mission_roll\`)`, independent of the Junge's state, so `jungenMissionTargetOutcome` (preview) and settlement always agree. `talk` erosion is sharpened by darkness above 10 (×1 + 0.3%/pt); `hire_actors` costs 25 DA each, up front.
- **A broken target** = `resolve − erosion ≤ 0`. `destroy_character` (erosion 36) breaks on any hit.
- **Ledgers only — no parallel currency**: darkness through `addJungenDarkness`; heat on `jungen.heat` (gross − silence, clamped 0–100, `heatDelta` is the realised move); city belief through `addPropagandaBelief`; notoriety through **one** `recordDeed` per answered petition (the harshest breaking method's brand) plus a `torture` deed when `escalate` is chosen (the extra wickedness: +6 darkness, +4 heat, +1 fear, +1 resentment); a council-rival petition lowers that faction's `influence` by 3 per broken target; favour is added to the patron agent's existing `relationship.owedFavors` (`lastInteraction` set), or — when no citizen record exists — to `missionBoard.patronFavours[patronId]`. Per-target attempts are appended to `jungen.operations` (`kind: 'mission'`, with `darknessDelta`, `heatDelta`, `detail`) and one `JungenMissionResolutionRecord` is prepended (cap 12).
- **Rewards are not denarii alone**: dinarii, favour and silence are paid pro-rata for targets broken (round / floor); named perks (`blind_eye`, `keep_post`, `indulgence`) and the patron's silence are granted only when **every** target broke. Perks and fallback patron favours carry into the next cycle; offers are redrawn and resolutions reset with the cycle (`ensureJungenMissionBoard` on a new `campaign.cycle`).
- **Lock**: the board exists only for an enrolled **and** graduated Junge (`isGraduatedJunge`, "Junge · Elite"). `generateJungenMissionBoard` returns `[]` otherwise; every writer checks the lock and returns `{ ok: false, reason, state: campaign }`.
- **Purity**: all generators and writers clone; the input campaign is never mutated (tests deep-freeze the input and compare a baseline clone after settlement).

## Verification

```
./node_modules/.bin/tsx --test src/game/jungenMissionBoard.test.ts
  ℹ tests 15 · pass 15 · fail 0
npm run lint   (tsc --noEmit over the whole repo)
  exit 0
```

Cases cover: the lock ladder and 4 petitions; determinism / purity / cycle redraw; the three private errands + rival-faction targeting; queue order, weighted bid, refusal with exact shortfall; outbid (success, already-leading, too poor, non-graduate); full settlement ledger effects and the spent offer; refusals (missing / bogus method, non-leader, non-graduate, unknown mission, unpaid hire fee); the seeded roll and five distinct methods with darkness-scaled talk; hire fee and destroy-character always breaking on a hit; all-broken full reward + patron `owedFavors` + perk carried across a cycle; all-slip zero reward; silence + heat cap 100; rival influence drop; escalation rider; fallback patron favour ledger + reward line.

## Wiring asks (outside this seat's write scope)

- **`src/components/PolityView.tsx`** — next to `<JungenOperationsPanel … />` (line ~4896), pass two new **optional** props through from props destructuring (line ~562):
  - `onOutbidJungenMission?: (heirId: string, missionId: string) => void | JungenPanelResult`
  - `onResolveJungenMission?: (heirId: string, missionId: string, methods: Record<string, JungenMissionMethod>, escalate?: boolean) => void | JungenPanelResult`
  A board card renders `jungenMissionQueue(campaign, heirId)` (call `ensureJungenMissionBoard(campaign, heirId).state` for display only if a persisted board is wanted — `jungenMissionQueue` already returns the drawn queue without writing). `jungenMissionBoardLock(...).reason` and `jungenMissionCanServe(...).reason` supply disabled-state text; `jungenMissionRewardLine(offer.reward)` the reward chip; `jungenMissionTargetOutcome(...)` can preview each target/method roll and `methodLabel` is the button label.
- **`src/App.tsx`** — mirror the existing `onTreatJungen` handler (line ~3792):
  ```tsx
  onOutbidJungenMission={(heirId, missionId) => {
    const res = outbidJungenMission(campaign, heirId, missionId);
    if (res.ok) { setCampaign(res.state); audioEngine.playClick(); }
    showToast(res.message); return { ok: res.ok, message: res.message };
  }}
  onResolveJungenMission={(heirId, missionId, methods, escalate) => {
    const res = resolveJungenMission(campaign, heirId, missionId, methods, { escalate });
    if (res.ok) { setCampaign(res.state); audioEngine.playSealStamp(); }
    showToast(res.message); return { ok: res.ok, message: res.message };
  }}
  ```
  A new `JungenMissionBoardPanel` (or a section inside `JungenOperationsPanel`) is the natural home; its props would be `{ campaign: CampaignState; onOutbidMission?: (missionId: string) => void; onResolveMission?: (missionId: string, methods: Record<string, JungenMissionMethod>, escalate?: boolean) => void }`.

## Save normalisation ask (Lead / saveSystem owner)

`normalizeJungenRecord` in `src/game/saveSystem.ts` rebuilds `JungenRecord` from a fixed field list, so an existing-save round trip would drop `missionBoard`. It needs to carry `missionBoard` when valid: `cycle` (finite int), `offers` (array of offers with `id/title/targets/reward`), `resolutions` (array), `perks` (array of known ids), `patronFavours` (record of finite ints); anything malformed → `undefined` (the board simply redraws). `JungenOperationRecord.kind: 'mission'` already survives (open `string & {}`).
