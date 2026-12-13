# 08 · Wave 2 Spec — The Purse and More Voices

Wave 1 shipped Barker's Box, crowd/grade, three interventions, and a living world with six dispatch
kinds. Wave 2 adds **money on the sand** and **two more kinds of world agency**, plus the residual
fixes from the review. Keep everything deterministic, save-safe, documented, and test-covered.

---

## 1. Arena wagers — "The Purse and the Odds"

The sovereign may back their own card before the first blow. One wager per bout, two markets:

| Market | Pays when | Odds |
| :--- | :--- | :--- |
| **Win** | the bout ends in victory | `1.4`–`3.5`, derived from the power ratio |
| **Spectacle** | the final grade's `spectacle >= 65` | `1.6`–`2.4`, derived from the card's volatility |

Rules:
- Only `missionType === 'gladiator_games'`, `phase === 'player'`, `turn === 1`, and before any action
  (`!combat.lastActionSeq`). One wager per bout (durable on `CombatState`).
- Stakes: integer DA, `25 <= amount <= 500`, and `amount <= floor(campaign.dinarii * 0.25)`.
- The stake is deducted immediately. Payout is `round(amount * odds)` on a win; the stake is lost otherwise.
- No payout for a settlement that already paid (`settled` guard).

New file `src/game/arenaWager.ts`, no React imports:

```ts
export const WAGER_LIMITS = { min: 25, max: 500, maxShare: 0.25 } as const;
export function computeWagerOdds(combat: CombatState): { win: number; spectacle: number };
export function placeArenaWager(
  campaign: CampaignState,
  combat: CombatState,
  kind: ArenaBetKind,
  amount: number
): { campaign: CampaignState; combat: CombatState; ok: boolean; message: string; odds: number };
export function settleArenaWager(
  campaign: CampaignState,
  combat: CombatState,
  outcome: CombatOutcome,
  grade: SpectacleGrade | null
): { campaign: CampaignState; message: string; won: boolean; payout: number };
```

Power ratio = `sum(enemy hp + attack + armor) / max(1, sum(player hp + attack + armor))`; clamp the
win odds to `1.4–3.5`, spectacle odds to `1.6–2.4`. `NaN`/missing stats are treated as 0. Spectacle
wins only with a graded bout at or above 65.

UI in `CombatArena3D` (all props optional): a pre-fight wager dock with the two markets, three stake
buttons (`25/50/100/250`, disabled when over the share), the live odds, and a placed state. Test ids:
`arena-wager`, `arena-wager-win`, `arena-wager-spectacle`, `arena-wager-amount-<n>`,
`arena-wager-placed`. New prop: `onPlaceWager?: (kind: ArenaBetKind, amount: number) => void`.

Integration: App handler calls `placeArenaWager`; `handleConcludeCombat` calls `settleArenaWager` once
after `applyCombatOutcome` and adds the payout before the battle summary diff.

## 2. Nation dispatch — Alliance Offer (`alliance_offer`)

A non-hostile, non-subjugated nation with pair standing `>= 20` and no pending alliance offer may
propose a pact. Stage gate: `magistrate`+. Responses (2–4):
- **accept**: cost `200 DA`, set stance `allied`, standing `+15`, Opposition `-3`;
- **decline**: standing `-8`, stability of the court `-2`, no stance change;
- **counter**: cost `120 DA`, standing `+8`, stance stays neutral, a follow-up tribute demand is
  chained next cycle (`chainId`).
Add it to the nation planner after tribute and before raid; same caps/expiry. It must not fire for a
nation already allied or at war with the Imperium.

Payload:

```ts
export interface AllianceOfferPayload { nationId: string; terms: 'pact' | 'trade' | 'tribute'; }
```

## 3. Character dispatch — Court Scandal (`npc_scandal`)

A citizen with `ambition`/`cruelty` leans into a rival's scandal and brings it to the throne.
Stage gate: `citizen`+. Pick two distinct living agents; `severity` is `20–60` from a deterministic
roll. Responses:
- **expose**: Opposition `+4`, ethics `+2`, target loyalty `-12`, bond `-10`;
- **blackmail**: dinarii `+80`, Shadow `+4`, Imperial Suspicion `+3`, target loyalty `-8`;
- **suppress**: target loyalty `+10`, bond `+8`, ethics `-2`, Opposition `+2`;
- **ignore** is the TTL lapse: both named agents lose `2` loyalty; no coin moves.
Payload:

```ts
export interface NpcScandalPayload { agentId: string; targetId: string | null; severity: number; }
```

## 4. Residual fixes from the Wave 1 review

1. **Durable backed-side lanes (F1-R).** `strategyEngine.isTradeRouteBlocked` currently blocks only the
   belligerent-pair lane. During an active `inter_nation_war`, a route touching a belligerent must also
   stay blocked when the player backed the *other* side. Derive the backed side from the latest
   `inter_nation_war` dispatch (`chosenResponseId` `back_aggressor` / `back_defender`, plus its payload)
   in `livingWorld.dispatches` and `history`. Pair lane is always blocked; the backed side's other lanes
   stay open; peace clears the block. Export a pure helper from `nationAgency.ts` so `strategyEngine`
   stays a thin caller (no new import cycle).
2. **Telemetry reset (F5).** `startNewCampaign` must clear `boutEvents`, `spectacleLedger`, and
   `worldInboxOpen`.
3. **W-13 test gap.** Add an `advanceGlobalCycle` fixture proving a dispatch resolved in cycle *n*
   cannot change `endingReached` in the same cycle (insertion is after `applyEndingState`).
4. **Drawer backdrop (F6).** Keep the documented one-click close; add `aria-modal="true"` and make the
   backdrop's first click close without advancing the cycle. No structural change.

## 5. Schema additions (one writer: integrator/schema-dev)

```ts
export interface ArenaWager {
  kind: ArenaBetKind;
  amount: number;
  odds: number;
  placedTurn: number;
  settled?: boolean;
}
// CombatState:
arenaWager?: ArenaWager;

export type WorldDispatchKind = ... | 'alliance_offer' | 'npc_scandal';
export interface AllianceOfferPayload { nationId: string; terms: 'pact' | 'trade' | 'tribute'; }
export interface NpcScandalPayload { agentId: string; targetId: string | null; severity: number; }
// WorldDispatch union: add the two variants.
```

Normalizer (`src/game/livingWorld/model.ts`):
- add the two kinds to `DISPATCH_KINDS`;
- add payload validators: `alliance_offer` requires `nationId` and a valid `terms`; `npc_scandal`
  requires `agentId`, nullable `targetId`, severity clamped `0..100`;
- everything else stays total/idempotent. No migration.

## 6. Acceptance

- `placeArenaWager` rejects wrong mission/phase/turn/after-action/second wager/over-limit stakes,
  deducts exactly once, and returns finite odds. `settleArenaWager` pays exactly once, pays only the
  winning market, and is deterministic.
- Alliance offers generate only from eligible nations at magistrate+, never duplicate allies/wars;
  accept/decline/counter apply exactly once and counter chains a follow-up.
- Scandals generate at citizen+, pick two distinct living agents, apply the documented deltas, and
  lapse safely when a participant disappears.
- The backed-side lane stays blocked across `advanceGlobalCycle` while the war persists, and reopens
  after peace (new regression test).
- `startNewCampaign` clears transient telemetry; the W-13 fixture passes.
- New tests are flat in `src/game/`; `npm run lint`, `npm test`, `npm run build` green; docs updated.

## 7. Ownership

| Writer | Files |
| :--- | :--- |
| schema-dev | `src/game/types.ts`, `src/game/livingWorld/model.ts` (normalizer only), new `src/game/livingWorldWave2.test.ts` seed cases |
| arena-dev | `src/game/arenaWager.ts`, `src/game/arenaWager.test.ts`, `src/components/CombatArena3D.tsx`, `docs/arena-breeding-gambling.md` |
| world-dev | `src/game/livingWorld/nationAgency.ts`, `src/game/livingWorld/characterAgency.ts`, `src/game/livingWorldNations.test.ts`, `src/game/livingWorldCharacters.test.ts` |
| integrator | `src/App.tsx`, `src/game/strategyEngine.ts`, `src/game/livingWorld/model.ts` (backed-side helper call only if needed), `docs/living-world-dispatches.md`, `DOCUMENTATION.md`, `src/game/docParityRegistry.ts` |

No new dependencies, no new theater, no LLM/network, no changes to `buildCombatOutcome` damage math.
