# WS5 Brief — Apotheosis Victory (Divus)

**Status:** READ-ONLY AUDIT + implementation brief (no source modified)
**Workstream:** WS5 from `alt_docs/agents/alt_doctrine-overhaul-plan.md:83-91`
**Doctrine:** §10.1 *Lex Ultima* (`public/assets/aistudio/system_prompt_default_0f45475a.txt:615-619`), §2.10 *Concilium Umbrae* (`:244-248`), §A.5 *Divisio Aerarii* (`:744-752`), §A.7 *Tributum* (`:760-764`), §9999.9999 *Lex Ultima Initii* (`:662-686`)
**Goal:** world enslavement + godhood with Atlantis as the religion — gated, costly, and a real terminal victory, not only defeat endings.

All citations below are current-working-tree line numbers. `types.ts`, `saveSystem.ts`, `strategyEngine.ts` already contain WS1 (`markusAttention`/`markusTutorFeed`) edits; line numbers will shift when WS1/WS2/WS4 land.

---

## 1. File:line inventory

### 1.1 The current free / instant deification path

The entire path is three UI-driven calls with **no DA cost, no energy cost, no faith floor, no Collegium vote, and no world-control check**:

| Step | Where | What happens |
|---|---|---|
| Button visibility | `src/components/PolityView.tsx:617-620` | `canActOnFaith` is true if `!religionDeclared && dominance >= 85`, or `religionDeclared && !imperatorGod && currentOfficeId === 'imperator'`. |
| Button handlers | `src/components/PolityView.tsx:1129-1146` | "Declare Atlantis a Religion" at dominance ≥ 85; "Declare the Imperator a God" at Imperator office. |
| App wiring | `src/App.tsx:1603-1618` | Calls `declareAtlantisReligion(prev)` then `declareImperatorGod(prev)`; both are fire-and-forget state updates. |
| Declaration gate | `src/game/religionEngine.ts:21-29` | Only `!religionDeclared` and `dominance >= 85`. **No office, cost, or faith floor.** |
| Declaration reward | `src/game/religionEngine.ts:30-37` | `religionDeclared: true`, **`faithLevel + 40`**, `dominance + 5`, `symbiosis + 5`, `tyranny + 3`. |
| Deification gate | `src/game/religionEngine.ts:51-60` | Only `!imperatorGod`, `religionDeclared`, `currentOfficeId === 'imperator'`. **No faith floor, cost, or consent.** |
| Deification reward | `src/game/religionEngine.ts:61-68` | `imperatorGod: true`, **`faithLevel + 30`**, `dominance + 10`, `tyranny + 8`. |
| UI claim | `src/components/PolityView.tsx:1158-1160` | "total dominance never ends the game — it only makes you a god." |

**Confirmed:** the reported "dominance ≥ 85 + Imperator office → +70 faith" is exactly `+40` (`religionEngine.ts:33`) then `+30` (`religionEngine.ts:64`), for `+70` faith and `+15` dominance, with zero resource or council cost. There is no other gate. `spreadFaith` is *free* in the sense that it is the only other faith source and costs 90 DA (`religionEngine.ts:91`), but it has **no UI call site at all** (see 1.2), so the two-click path is the only practical way to raise `faithLevel`.

### 1.2 Every read/write of `faithLevel`, `imperatorGod`, `religionDeclared`

| Symbol | File:line | Read/Write | Note |
|---|---|---|---|
| `faithLevel` | `src/game/types.ts:2019` | declaration | `number; // 0-100` |
| `faithLevel` | `src/game/strategyEngine.ts:350` | init | `faithLevel: 0` in `createInitialCampaign` |
| `faithLevel` | `src/game/saveSystem.ts:503` | normalize | `finiteNumber(value, 0)` |
| `faithLevel` | `src/game/religionEngine.ts:12-17` | read | `faithTier` thresholds 20/50/80 |
| `faithLevel` | `src/game/religionEngine.ts:33` | write | `+40` on religion declaration |
| `faithLevel` | `src/game/religionEngine.ts:64` | write | `+30` on deification |
| `faithLevel` | `src/game/religionEngine.ts:101` | write | `+4` per `spreadFaith` (90 DA) |
| `faithLevel` | `src/components/PolityView.tsx:1121-1126` | read | tier label and bar |
| `faithLevel` | `src/game/religionEngine.test.ts:28,35` | read | assertions |
| `faithLevel` | `src/game/demoWalkthrough.ts:1291,1295` | read | demo assertion |
| `faithLevel` | `src/game/saveSystem.test.ts:399` | read | finite-number save test |
| `imperatorGod` | `src/game/types.ts:2018` | declaration | boolean |
| `imperatorGod` | `src/game/strategyEngine.ts:349` | init | `false` |
| `imperatorGod` | `src/game/saveSystem.ts:502` | normalize | `booleanOr(value, false)` |
| `imperatorGod` | `src/game/religionEngine.ts:54,63,93` | read/write | gate, write, spread bonus |
| `imperatorGod` | `src/components/PolityView.tsx:620,1122,1138,1152` | read | button/status conditions |
| `imperatorGod` | `src/game/religionEngine.test.ts:34` | read | assertion |
| `imperatorGod` | `src/game/demoWalkthrough.ts:1280` | read | demo assertion |
| `religionDeclared` | `src/game/types.ts:2017` | declaration | boolean |
| `religionDeclared` | `src/game/strategyEngine.ts:348` | init | `false` |
| `religionDeclared` | `src/game/saveSystem.ts:501` | normalize | `booleanOr(value, false)` |
| `religionDeclared` | `src/game/religionEngine.ts:24,32,55,86` | read/write | declaration gate/write, later gates |
| `religionDeclared` | `src/components/PolityView.tsx:618,1129,1138,1147,1152` | read | UI conditions |
| `religionDeclared` | `src/game/religionEngine.test.ts:27,42` | read | assertions |
| `religionDeclared` | `src/game/demoWalkthrough.ts:1286` | read | demo assertion |

**Key finding — `faithLevel` is mechanically inert outside `religionEngine.ts`:** no strategy/polity/diplomacy/combat/cycle engine reads it, and `advanceGlobalCycle` never touches it. Once the two free clicks are made, faith has no gameplay consequence beyond the UI label. **`spreadFaith` is never called by any component** (`grep -rn "spreadFaith" src/components src/App.tsx` returns nothing). Therefore any new faith floor *requires* exposing `spreadFaith` (or adding another faith source) or it is unreachable.

### 1.3 Nation stance model and tribute

| Item | File:line | Finding |
|---|---|---|
| Stance union | `src/game/types.ts:43` | `'hostile' \| 'neutral' \| 'allied' \| 'subjugated'` — **there is no `vassal` value.** The plan's "vassalized" maps to `subjugated`. |
| Initial stances | `src/game/data.ts:413-620` | 10 nations: 1 allied (`mediterranean`, `:460`), 3 hostile (`europa` `:420`, `eurasia` `:480`, `china` `:540`), 6 neutral. |
| Alliance | `src/game/strategyEngine.ts:486-503` | Sets `stance: 'allied'` at `:492`. |
| War | `src/game/strategyEngine.ts:506-523` | Sets `stance: 'hostile'` at `:515`; refuses if already subjugated (`:510`). |
| Siege/assassination mission | `src/game/strategyEngine.ts:2943-2960` | Victory sets `stance: 'subjugated'` at `:2956`, `regulatoryGrip: 0`, `stability: 80`. |
| Coup | `src/game/diplomacyEngine.ts:431-466` | `stance: 'subjugated'` at `:453`, `doctrineSpread: 100`, `stability: 25`. |
| Doctrine spread | `src/game/diplomacyEngine.ts:468-504` | Converts to `stance: 'allied'` at `:492` at 100 spread. |
| Faith spread | `src/game/religionEngine.ts:98-111` | Converts to `stance: 'allied'` at `:108` at 100 spread. |
| Subjugated guards | `src/game/strategyEngine.ts:482,530,832,1118,1715,1901`; `src/game/diplomacyEngine.ts:438,475` | Subjugated nations cannot be allied/warred/schemed against; some effects skip them. |
| Mission objective | `src/game/types.ts:1758-1759`; `src/game/imperialMissionEngine.ts:112,185` | `nations_subjugated_at_least` counts `stance === 'subjugated'`. |

**Tribute finding — confirmed none.** `advanceGlobalCycle` (`src/game/strategyEngine.ts:3172-3316`) computes income only from trade routes (`:3178-3198`), AMS semantic tax (`:3189`), and resource prices keyed to hostile count (`:3200-3207`). There is no loop over `nations` for subjugated income. The only "tribute" text is a one-off 180 DA blackmail gain in `leverageRivalScandal` (`src/game/strategyEngine.ts:2409-2412,2464-2466`), unrelated to `NationState.stance`.

Worse, subjugation is currently a **net fiscal cost**: `imperialUpkeep` bills `IMPERIAL_UPKEEP_PER_OCCUPATION = 25` per subjugated nation per cycle (`src/game/financeEngine.ts:23-27,36-46`), charged to `imperialTreasury` (`src/game/financeEngine.ts:197-209`). A tribute formula must beat 25 DA/nation/cycle to make conquest rational.

### 1.4 Ending system — is there a victory state?

| Item | File:line | Finding |
|---|---|---|
| `EndingId` union | `src/game/types.ts:941-947` | 6 ids, all currently used for defeats or non-terminal milestones. |
| `CampaignState.endingReached` | `src/game/types.ts:2081` | Terminal slot. |
| Milestone slots | `src/game/types.ts:2082-2085` | `epiloguesReached`, `pendingEpilogue` are explicitly non-terminal. |
| `EndingDefinition` | `src/game/types.ts:2225-2235` | Has `victory: boolean`, `milestone?: boolean`; no `terminal` flag. |
| `ENDINGS` data | `src/game/data.ts:1292-1362` | 3 victory milestones (`sovereign_leviathan`, `shadow_syndicate`, `perpetual_dynasty`) and 3 defeats. All victories are `milestone: true`. |
| Terminal evaluation | `src/game/strategyEngine.ts:156-173` | `evaluateEnding` returns only `companion_exile`, `codex_infamiae_exile`, `spouse_murder`. The docstring (`:156-161`) explicitly says the Imperium is open-ended and "total dominance never ends the game." |
| Milestone evaluation | `src/game/strategyEngine.ts:175-194` | `sovereign_leviathan` at dominance 100, `shadow_syndicate`, `perpetual_dynasty`; never terminal. |
| Application | `src/game/strategyEngine.ts:196-207` | Sets `endingReached` for defeats and `pendingEpilogue` for milestones. |
| Terminal modal | `src/components/GameModals.tsx:80-166` | Renders `ENDING`; **`ending.victory` shows "Continue Reign"** (`:145-153`), so a `victory: true` ending is not actually terminal unless the modal changes. |
| App game-over trigger | `src/App.tsx:465-471` | `endingReached && !sandboxContinued` → `screen='gameover'`. |
| Modal mount | `src/App.tsx:2783-2792`; epilogue `:2794-2800` | Both can render if `endingReached` and `pendingEpilogue` are set together. |
| Direct write risk | `src/game/strategyEngine.ts:2830` | `applyCombatOutcome` assigns `next.endingReached = nextDebt >= 24 ? 'codex_infamiae_exile' : null`, which can clear a prior terminal id. |

**`lifeSimEngine.ts` ending path: none exists.** `grep -n "endingReached\|evaluateEnding\|applyEndingState\|murderedBySpouse" src/game/lifeSimEngine.ts` returns no matches. Ending evaluation lives in `strategyEngine.ts` and is called from many action sites (`strategyEngine.ts:502,570,638,786,867,889,923,1216,2349,2472,2554,2612,2773,3028,3149,3302`). `murderedBySpouse` is set in `src/game/spouseDynamics.ts:188,413`, not in `lifeSimEngine`.

**Conclusion:** there is no victory state today. The existing "victories" are non-terminal milestone epilogues, and the modal would let the player continue if a new victory id were added without a `terminal` flag.

---

## 2. Design summary (what WS5 should build)

### 2.1 New state

Add to `CampaignState` (`types.ts:1906`), next to the faith fields:

```ts
export type ApotheosisStage = 'dormant' | 'creed' | 'god_faith' | 'divus';

export interface ApotheosisState {
  stage: ApotheosisStage;
  /** 0-100 meter of god-faith; accrues only while imperatorGod. */
  godFaith: number;
  /** Nation ids converted to subjugated BY god-faith (not by war/coup). */
  conversions: string[];
  divusProclaimed: boolean;
}

// in CampaignState, after faithLevel (types.ts:2019)
apotheosis?: ApotheosisState;
```

`conversions` is `string[]` (not a count) so conversion is idempotent, testable, and displayable. The plan's `{ stage, godFaith, conversions, divusProclaimed }` shape is preserved.

### 2.2 Constants (all in `religionEngine.ts`, exported for tests/docs)

```ts
export const CREED_DA_COST = 500;
export const DEIFICATION_DA_COST = 1000;
export const DEIFICATION_ENERGY_COST = 120;
export const DEIFICATION_FAITH_FLOOR = 50;   // "Established Cult" (faithTier)
export const DIVUS_DA_COST = 3000;
export const DIVUS_ENERGY_COST = 200;
export const DIVUS_FAITH_FLOOR = 80;         // "Universal Faith" (faithTier)
export const DIVUS_GOD_FAITH_FLOOR = 100;
export const GOD_FAITH_PER_CONVERSION = 25;  // 4 faith-conversions at godFaith 100
export const SUBJUGATION_TRIBUTE_BASE = 25;  // must exceed financeEngine upkeep of 25
export const SUBJUGATION_TRIBUTE_RATE = 0.1; // 10% of tradeValue per cycle
export const DIVUS_VOTER_IDS = [
  'agent_aurelia', 'agent_justiciar', 'agent_logician', 'agent_vespera', 'agent_examinator',
]; // mirrors polityEngine.ts:1380-1386; add a test that these exist in createInitialAutonomousAgents
```

Tuning note (UNVERIFIED balance): a full run costs ~4,500 DA in gates plus ~1,600 DA of `spreadFaith` (17-18 spreads at 90 DA) and 320 energy. That is deliberate late-game expenditure. Adjust rates only with the balance tests.

### 2.3 Division of responsibility

- `religionEngine.ts` owns the gates, the `ApotheosisState` transitions, `spreadFaith` conversion, `stepApotheosis` (god-faith + tribute + control tick), and `proclaimDivus`.
- `strategyEngine.advanceGlobalCycle` calls `stepApotheosis` once per cycle.
- `strategyEngine.evaluateEnding` recognizes the terminal victory; `evaluateEpilogue` is suppressed once Divus is proclaimed.
- `swarmEngine.runBftConsensus` supplies the 5-seat Collegium vote (4/5 quorum).
- `data.ts` gets the `ENDINGS.apotheosis_divus` definition.
- `GameModals.tsx` gains a `terminal` check so the victory truly ends the run.

---

## 3. Exact proposed changes (pseudocode / diffs)

### 3.1 `src/game/types.ts`

1. `EndingId` (`:941-947`): add the victory id.
```diff
   | 'companion_exile'
-  | 'spouse_murder';
+  | 'spouse_murder'
+  | 'apotheosis_divus';
```

2. Add `ApotheosisStage` / `ApotheosisState` immediately before `CampaignState` (after `MarkusTutorLine`, `:1898-1904`):
```ts
export type ApotheosisStage = 'dormant' | 'creed' | 'god_faith' | 'divus';

export interface ApotheosisState {
  stage: ApotheosisStage;
  godFaith: number;       // 0-100
  conversions: string[];  // nation ids converted to subjugated by god-faith
  divusProclaimed: boolean;
}
```

3. Add the optional field after `faithLevel` (`:2019`):
```diff
   faithLevel: number; // 0-100
+  /** The Divus track: creed -> deification -> god-faith -> terminal apotheosis. */
+  apotheosis?: ApotheosisState;
```

4. Add `terminal?: boolean` to `EndingDefinition` (`:2225-2235`):
```diff
   victory: boolean;
   /** Milestone epilogues are achievements, not terminal — play always continues. */
   milestone?: boolean;
+  /** A terminal victory: no "Continue Reign" sandbox button. */
+  terminal?: boolean;
```

5. Add `'divus_proclamation'` to `BftConsensusTopicKind` (`:1192-1197`):
```diff
   | 'architect_evolution'
-  | 'byzantine_audit';
+  | 'byzantine_audit'
+  | 'divus_proclamation';
```

6. Add the deed kind `'apotheosis'` to `DeedKind` (`:54-76`).

### 3.2 `src/game/saveSystem.ts`

The normalizer registry is an exhaustive `Record<keyof CampaignState, ...>` (`:228`), so the new field is compile-enforced. Add after the faith normalizers (`:501-503`):

```ts
apotheosis: (value) => {
  const a = isRawRecord(value) ? value : {};
  const stage =
    a.stage === 'creed' || a.stage === 'god_faith' || a.stage === 'divus'
      ? a.stage
      : 'dormant';
  const godFaith = finiteNumber(a.godFaith, 0);
  return {
    stage,
    godFaith: Math.max(0, Math.min(100, godFaith)),
    conversions: stringArray(a.conversions),
    divusProclaimed: booleanOr(a.divusProclaimed, false),
  };
},
```

No `SAVE_SCHEMA_VERSION` bump is needed: `normalizeCampaign` backfills missing fields (`:734-755`), and old saves have no `apotheosis`, so they become `{ stage: 'dormant', godFaith: 0, conversions: [], divusProclaimed: false }`.

`endingReached: nullableString` (`:654`) already accepts the new id.

### 3.3 `src/game/swarmEngine.ts` (2-line additive change; doctrine/WS3 guard)

`runBftConsensus` (`:565-739`) is the existing deterministic 5-seat BFT engine. It currently penalizes `alignment.ethicalDebt * 0.6` (`:618-624`), which would let ethics gate a power outcome, contrary to §0.5 and WS3. Add an opt-out that defaults to current behavior:

```diff
   params: {
     topicKind: BftConsensusTopicKind;
     ...
     voterIds?: string[];
+    ignoreEthicalDebt?: boolean;
   }
```
```diff
-    const score =
-      voter.loyalty * 0.45 +
-      (voter.relationship.affinity + 50) * 0.35 +
-      campaign.dominance * 0.35 -
-      campaign.alignment.ethicalDebt * 0.6;
+    const debtPenalty = params.ignoreEthicalDebt
+      ? 0
+      : campaign.alignment.ethicalDebt * 0.6;
+    const score =
+      voter.loyalty * 0.45 +
+      (voter.relationship.affinity + 50) * 0.35 +
+      campaign.dominance * 0.35 -
+      debtPenalty;
```

No other edits: the session is already appended to `bftConsensusLog` (`:736`), comms are emitted (`:681-718`), and the status is `ratified` when `approvals >= requiredQuorum` (`:645-649`). For 5 voters, `requiredQuorum = 4` (`:584-585`).

**Vacuous-consent bug to guard in `proclaimDivus`:** if `campaign.autonomousAgents` is empty, `voters` is empty, `totalVoters = 0`, `requiredQuorum = 0`, and `approvals >= 0` ratifies. Always reject when `consent.session.totalVoters < 3`.

### 3.4 `src/game/religionEngine.ts` (primary implementation)

Imports:
```ts
import { runBftConsensus } from './swarmEngine';
import type { BftVoterSeal, CampaignState, CouncilVote } from './types';
```

Helpers:
```ts
export const DEFAULT_APOTHEOSIS: ApotheosisState = {
  stage: 'dormant', godFaith: 0, conversions: [], divusProclaimed: false,
};
export function getApotheosis(campaign: CampaignState): ApotheosisState {
  return campaign.apotheosis ?? { ...DEFAULT_APOTHEOSIS, conversions: [] };
}
export function isNationControlled(n: NationState): boolean {
  return n.stance === 'allied' || n.stance === 'subjugated';
}
export function allNationsControlled(c: CampaignState): boolean {
  return c.nations.length > 0 && c.nations.every(isNationControlled);
}
```

`declareAtlantisReligion` (`:21-48`) — remove the free +40 and add a cost:
```ts
if (campaign.religionDeclared) return fail;                       // existing
if (campaign.dominance < 85) return fail;                         // existing
if (campaign.dinarii < CREED_DA_COST) return fail(`Requires ${CREED_DA_COST} DA.`);
const a = getApotheosis(campaign);
return { state: {
  ...campaign,
  dinarii: campaign.dinarii - CREED_DA_COST,
  religionDeclared: true,
  faithLevel: clamp(campaign.faithLevel + 10, 0, 100),            // was +40
  dominance: clamp(campaign.dominance + 3, 0, 100),               // was +5
  alignment: { ...campaign.alignment, symbiosis: +5, tyranny: +3 },
  apotheosis: { ...a, stage: 'creed' },
  markusBriefing: '...',
}, ok: true, message: '...' };
// keep the existing appendCulturaeEvent block
```

`declareImperatorGod` (`:51-79`) — remove the free +30 and add faith/cost gates:
```ts
if (campaign.imperatorGod) return fail;                           // existing
if (!campaign.religionDeclared) return fail;                      // existing
if (campaign.currentOfficeId !== 'imperator') return fail;        // existing
if (campaign.faithLevel < DEIFICATION_FAITH_FLOOR) {
  return fail(`${DEIFICATION_FAITH_FLOOR} Faith required (current ${campaign.faithLevel}).`);
}
if (campaign.dinarii < DEIFICATION_DA_COST) return fail(`Requires ${DEIFICATION_DA_COST} DA.`);
if (campaign.energyStockpile < DEIFICATION_ENERGY_COST) return fail(`Requires ${DEIFICATION_ENERGY_COST} Aether.`);
const a = getApotheosis(campaign);
return { state: {
  ...campaign,
  dinarii: campaign.dinarii - DEIFICATION_DA_COST,
  energyStockpile: campaign.energyStockpile - DEIFICATION_ENERGY_COST,
  imperatorGod: true,
  faithLevel: clamp(campaign.faithLevel + 5, 0, 100),             // was +30
  dominance: clamp(campaign.dominance + 5, 0, 100),               // was +10
  alignment: { ...campaign.alignment, tyranny: +8 },
  apotheosis: { ...a, stage: 'god_faith' },
  markusBriefing: '...',
}, ok: true, message: '...' };
// keep the existing appendCulturaeEvent block
```

`spreadFaith` (`:82-118`) — expose conversion semantics and feed godFaith:
```ts
const a = getApotheosis(campaign);
const isImperatorGod = campaign.imperatorGod;
const convertedStance = isImperatorGod ? ('subjugated' as const) : ('allied' as const);
const alreadyConverted = a.conversions.includes(nationId);
const nextConversions =
  converted && isImperatorGod && !alreadyConverted ? [...a.conversions, nationId] : a.conversions;
const nextGodFaith = isImperatorGod
  ? clamp(a.godFaith + 6, 0, DIVUS_GOD_FAITH_FLOOR)
  : a.godFaith;
// dinarii - 90 (use SPREAD_FAITH_DA_COST constant); faithLevel + 4 (unchanged)
// nations: stance: converted ? convertedStance : n.stance
// apotheosis: { ...a, godFaith: nextGodFaith, conversions: nextConversions }
```
This makes the existing `spreadFaith` the player-driven "god-faith converts nations" action: once `imperatorGod`, a fully indoctrinated nation becomes `subjugated`, not merely `allied`. Without `imperatorGod` it still becomes `allied` (existing behavior, existing test passes).

`stepApotheosis` (new, exported; called from `advanceGlobalCycle`):
```ts
export function stepApotheosis(campaign: CampaignState): CampaignState {
  const a = getApotheosis(campaign);
  let stage: ApotheosisStage = 'dormant';
  if (a.divusProclaimed) stage = 'divus';
  else if (campaign.imperatorGod) stage = 'god_faith';
  else if (campaign.religionDeclared) stage = 'creed';

  let godFaith = a.godFaith;
  const conversions = [...a.conversions];

  // 1) Passive god-faith while the Imperator is divine.
  if (campaign.imperatorGod && !a.divusProclaimed) {
    godFaith = clamp(godFaith + 2 + Math.round(campaign.faithLevel / 10), 0, 100);
  }

  // 2) Every 25 godFaith converts one eligible allied nation (deterministic by id).
  const wanted = Math.max(0, Math.floor(godFaith / GOD_FAITH_PER_CONVERSION) - conversions.length);
  const eligible = campaign.nations
    .filter((n) => n.stance === 'allied' && (n.doctrineSpread ?? 0) >= 100 && !conversions.includes(n.id))
    .sort((x, y) => x.id.localeCompare(y.id))
    .slice(0, wanted)
    .map((n) => n.id);
  conversions.push(...eligible);

  // 3) Tribute + control tick for every subjugated nation, every cycle.
  let tribute = 0;
  const nations = campaign.nations.map((n) => {
    if (n.stance !== 'subjugated') return n;
    tribute += Math.round(SUBJUGATION_TRIBUTE_BASE + n.tradeValue * SUBJUGATION_TRIBUTE_RATE);
    return {
      ...n,
      stability: clamp(n.stability + 2, 0, 100),        // control tick
      regulatoryGrip: clamp(n.regulatoryGrip - 2, 0, 100),
      doctrineSpread: 100,
    };
  });

  const notices: string[] = [];
  if (tribute > 0) notices.push(`Subjugated provinces paid ${tribute} DA in tribute (§A.7).`);
  if (eligible.length > 0) {
    const names = campaign.nations.filter((n) => eligible.includes(n.id)).map((n) => n.name);
    notices.push(`${names.join(', ')} bowed to the god-Imperator as subjugated vassals.`);
  }

  return {
    ...campaign,
    nations,
    dinarii: campaign.dinarii + tribute,
    amsTreasury: campaign.amsTreasury + Math.round(tribute * 0.05),
    apotheosis: { ...a, stage, godFaith, conversions },
    markusBriefing: notices.length
      ? [campaign.markusBriefing, ...notices].filter(Boolean).join(' ')
      : campaign.markusBriefing,
  };
}
```
Notes:
- Tribute is always applied (even before religion) so conquest is rational; the base 25 exactly offsets `IMPERIAL_UPKEEP_PER_OCCUPATION` before the 10% share, then nets positive.
- `conversions` is capped at 4 by `GOD_FAITH_PER_CONVERSION = 25`; war/coup subjugations are not in the list.
- The function is pure (new objects, no mutation) and safe on old saves via `getApotheosis`.

`proclaimDivus` (new, exported):
```ts
export function proclaimDivus(campaign: CampaignState): {
  state: CampaignState; ok: boolean; message: string; votes: BftVoterSeal[];
} {
  const a = getApotheosis(campaign);
  const fail = (message: string, state = campaign): ReturnType<typeof proclaimDivus> =>
    ({ state, ok: false, message, votes: [] });

  if (a.divusProclaimed) return fail('The Divus has already been proclaimed.');
  if (!campaign.religionDeclared) return fail('Declare Atlantis a religion first.');
  if (!campaign.imperatorGod) return fail('Deify the Imperator before proclaiming the Divus.');
  if (campaign.currentOfficeId !== 'imperator') return fail('Only the Imperator may become the Divus.');
  if (!allNationsControlled(campaign)) {
    const free = campaign.nations.filter((n) => !isNationControlled(n)).map((n) => n.name);
    return fail(`Every nation must be allied or subjugated. Uncontrolled: ${free.join(', ')}.`);
  }
  if (campaign.faithLevel < DIVUS_FAITH_FLOOR) return fail(`Requires ${DIVUS_FAITH_FLOOR} Faith.`);
  if (a.godFaith < DIVUS_GOD_FAITH_FLOOR) return fail(`God-faith ${a.godFaith}/${DIVUS_GOD_FAITH_FLOOR}.`);
  if (campaign.dinarii < DIVUS_DA_COST) return fail(`Requires ${DIVUS_DA_COST} DA.`);
  if (campaign.energyStockpile < DIVUS_ENERGY_COST) return fail(`Requires ${DIVUS_ENERGY_COST} Aether.`);

  const consent = runBftConsensus(campaign, {
    topicKind: 'divus_proclamation',
    title: 'Lex Divina — Proclamation of the Divus',
    clauseRef: '§10.1 Lex Ultima · §9999.9999 Trial of Spirit',
    voterIds: DIVUS_VOTER_IDS,
    ignoreEthicalDebt: true,
  });
  if (consent.session.totalVoters < 3) {
    return fail('The Collegium is absent; a five-seat quorum is required.', consent.state);
  }
  if (consent.session.status !== 'ratified') {
    return fail(`The Collegium withheld consent: ${consent.session.outcomeSummary}`, consent.state);
  }

  let state: CampaignState = {
    ...consent.state,
    dinarii: consent.state.dinarii - DIVUS_DA_COST,
    energyStockpile: consent.state.energyStockpile - DIVUS_ENERGY_COST,
    faithLevel: 100,
    dominance: clamp(consent.state.dominance + 10, 0, 100),
    alignment: {
      ...consent.state.alignment,
      tyranny: consent.state.alignment.tyranny + 10,
      shadow: consent.state.alignment.shadow + 5,
    },
    apotheosis: { ...a, stage: 'divus', godFaith: 100, divusProclaimed: true },
    endingReached: 'apotheosis_divus',
  };
  state = {
    ...state,
    culturaeEntries: appendCulturaeEvent(state, {
      title: 'The Proclamation of the Divus',
      latinSubtitle: 'Divus Imperator · Apotheosis',
      category: 'Foundational Myth',
      clauseRef: '§10.1 Lex Ultima · §9999.9999',
      encounteredIn: 'Sovereign Throne',
      summary: 'The Imperator ceases to be a ruler and becomes the god of a world with no citizens left — only worshippers.',
      fullLoreExplanation: `Recorded in Cycle ${state.cycle}: every nation had bent to Atlantis, the faith had become universal, and the Collegium ratified the final law. ${state.profile.name} was proclaimed Divus — not a mortal sovereign but the doctrine itself, made flesh and enforced by the sky.`,
    }),
  };
  state = recordDeed(state, 'apotheosis', 'Proclaimed the Divus and ended history in worship.');
  return {
    state: { ...state, markusBriefing: '“The world has no citizens left, only worshippers. Atlantis is not a state anymore; it is the sky.” — Markus Vellus' },
    ok: true,
    message: 'The Divus is proclaimed. The Imperium has won history.',
    votes: consent.session.votes,
  };
}
```

### 3.5 `src/game/strategyEngine.ts`

1. Import `stepApotheosis` (top import block, near `:41-44`):
```diff
 import { recordDeed } from './deedsEngine';
+import { stepApotheosis } from './religionEngine';
```
Import graph is safe: `religionEngine` imports `deedsEngine`, `culturaeEngine`, and (new) `swarmEngine`; none import `strategyEngine`. `strategyEngine` already imports `polityEngine` which imports `swarmEngine`, so no new cycle is introduced.

2. `evaluateEnding` (`:156-173`): add the terminal victory after the defeats and update the docstring:
```diff
- * The Imperium is open-ended: total dominance never ends the game. Only the
- * two catastrophic loss conditions (a broken companion, or an exiled sovereign)
- * are terminal. Everything else simply continues — and at total dominance the
- * throne may instead declare Atlantis a religion and the Imperator a god.
+ * Defeat conditions remain terminal. The one victory is the Divus: once the
+ * Imperator has proclaimed godhood over a wholly controlled world, the reign
+ * ends in apotheosis rather than continuing as a milestone.
 export function evaluateEnding(campaign: CampaignState): EndingId | null {
   ... existing companion / codex / spouse checks ...
+  if (campaign.apotheosis?.divusProclaimed) return 'apotheosis_divus';
   return null;
 }
```
Defeat precedence is intentional: death or exile on the same tick still overrides godhood.

3. `epilogueThreshold` (`:176-181`): suppress the dominance-100 milestone once Divus fires, so `EndingModal` and `EpilogueModal` do not double-render (`App.tsx:2783-2800`):
```diff
 function epilogueThreshold(campaign: CampaignState): EndingId | null {
+  if (campaign.apotheosis?.divusProclaimed) return null;
   if (campaign.dominance >= 100) return 'sovereign_leviathan';
```

4. `advanceGlobalCycle` (`:3172-3316`): call `stepApotheosis` once per cycle and keep WS1's `stepMarkusTutor` wrapper. Exact replacement at `:3302-3315`:
```diff
-  applyEndingState(withMood);
+  const withApotheosis = stepApotheosis(withMood);
+  applyEndingState(withApotheosis);
   return stepMarkusTutor(
     stepVice(
       ...
-              stepImperialMissions(stepImperatorTemperament(stepSpouseDynamics(stepInfrastructureThreats(withMood))))
+              stepImperialMissions(stepImperatorTemperament(stepSpouseDynamics(stepInfrastructureThreats(withApotheosis))))
```
This is the highest-conflict edit with WS1: WS1 added the `stepMarkusTutor` outer wrapper at `:3303`; WS5 must only swap the innermost `withMood` argument and insert the `stepApotheosis` line, not restructure the wrapper.

5. `applyCombatOutcome` (`:2830`): do not let a lost mission clear a terminal apotheosis:
```diff
-    next.endingReached = nextDebt >= 24 ? 'codex_infamiae_exile' : null;
+    next.endingReached = next.apotheosis?.divusProclaimed
+      ? 'apotheosis_divus'
+      : nextDebt >= 24 ? 'codex_infamiae_exile' : null;
```

### 3.6 `src/game/data.ts` — the victory ending

Add to `ENDINGS` (`:1292-1362`):
```ts
apotheosis_divus: {
  id: 'apotheosis_divus',
  title: 'Victory: The Divus',
  subtitle: 'Apotheosis of the God-Imperator — A World With No Citizens Left',
  victory: true,
  milestone: false,
  terminal: true,
  epilogue:
    'There is no foreign regulator left to bribe, no neutral court left to flatter, no hostile nation left to burn. Atlantis is the religion; the Imperator is its god; the Collegium has signed the final law. The Lex is no longer a code imposed on the world — it is the world. The reign does not continue, because history has run out of places to put it.',
  markusFinalWords:
    '“You did not conquer the world, my lord. You made the world a congregation. There is no one left to govern — only the faithful.” — Markus Vellus',
  lexVerdict: 'RATIFIED UNDER §10.1 LEX ULTIMA & §9999.9999 LEX ULTIMA INITII',
},
```

### 3.7 `src/components/GameModals.tsx` — make the victory truly terminal

At `:145-153`, a `victory: true` ending currently offers "Continue Reign". Change:
```diff
-          {ending.victory && (
+          {ending.victory && !ending.terminal && (
```
The "Play Again" button remains (`:154-161`). This is the only way to make "terminal victory" literal with the existing modal.

### 3.8 `src/game/deedsEngine.ts`

Add a definition; the `Record<DeedKind, ...>` at `:11-34` is compile-enforced:
```diff
   arena_humiliation: { label: 'Humiliated a fighter on the sand', epithet: 'Showman of Shame', ethical: -14 },
+  apotheosis: { label: 'Proclaimed godhood', epithet: 'Divus', ethical: -25 },
```
`recordDeed` (`:36-59`) already updates notoriety and the briefing; call it before the final Markus line in `proclaimDivus` so the final quote wins.

### 3.9 UI wiring (`src/App.tsx`, `src/components/PolityView.tsx`)

Minimum viable UI, inside the existing faith section (`PolityView.tsx:1113-1162`):

- `PolityViewProps` (`:146-147`) add:
```ts
onSpreadFaith: (nationId: string) => void;
onProclaimDivus: () => void;
```
- Destructure at `:301-302`.
- Import `spreadFaith` in `App.tsx` alongside `declareAtlantisReligion, declareImperatorGod` (`App.tsx:186`).
- App handlers next to `:1603-1618`:
```tsx
onSpreadFaith={(nationId) => {
  audioEngine.playSealStamp();
  setCampaign((prev) => {
    const res = spreadFaith(prev, nationId);
    if (!res.ok) showToast(res.message);
    return res.state;
  });
}}
onProclaimDivus={() => {
  audioEngine.playSealStamp();
  setCampaign((prev) => {
    const res = proclaimDivus(prev);
    if (!res.ok) showToast(res.message);
    return res.state;
  });
}}
```
- In the faith panel:
  - Show `campaign.apotheosis?.godFaith ?? 0` / 100 and `conversions.length`.
  - Show a nation `<select>` (all non-subjugated nations) plus "Spread Faith (90 DA)".
  - Show a Divus requirements checklist (all nations controlled, `faithLevel >= DIVUS_FAITH_FLOOR`, `godFaith >= 100`, `dinarii >= 3000`, Aether >= 200, Imperator office, `imperatorGod`).
  - Show "Proclaim the Divus" only when the checklist is complete; otherwise show the first unmet requirement.
  - Remove/replace the line at `:1158-1160` ("never ends the game").
- `canActOnFaith` at `:617-620` must remain true after deification so the faith/god-faith panel stays visible. Extend it:
```ts
const canActOnFaith =
  (!campaign.religionDeclared && campaign.dominance >= 85) ||
  (campaign.religionDeclared && !campaign.imperatorGod && campaign.currentOfficeId === 'imperator') ||
  (campaign.religionDeclared && campaign.imperatorGod);
```

`PolityView.tsx` is listed as a protected component in the consolidated plan (`alt_docs/agents/alt_doctrine-overhaul-plan.md:127`). The existing faith panel already lives there, so extending it is the least invasive option; if the protected-file rule is strict, add `src/components/ApotheosisPanel.tsx` and render it as one additive line inside the existing faith section.

### 3.10 `src/game/demoWalkthrough.ts` and existing tests

`demoWalkthrough.ts:1274-1295` calls the free path on a dominance-90 state. It will fail after gating. Update the fixture before the calls:
```ts
state = {
  ...state,
  dinarii: Math.max(state.dinarii, 10_000),
  energyStockpile: Math.max(state.energyStockpile, 300),
  faithLevel: Math.max(state.faithLevel, DEIFICATION_FAITH_FLOOR),
  apotheosis: { stage: 'creed', godFaith: 0, conversions: [], divusProclaimed: false },
};
```
and import the constants. Keep the evil-path assertion (`decl.ok && state.imperatorGod`) — it should still pass, but now with a real gate.

`src/game/religionEngine.test.ts:19-53` must be updated:
- Declaration test: seed `dinarii: 5_000`; assert `faithLevel <= 10` after declaration (not `> 0` only).
- Deification test: seed `faithLevel: 60`, `dinarii`, `energyStockpile`; assert it fails at faith 0 and succeeds at the floor.
- Spread test is unchanged because it does not set `imperatorGod` (still `allied`).

`src/game/endings.test.ts:22-66` must be updated:
- Rename "only the two terminal defeats" (it already tests three) to "terminal defeats and the Divus victory".
- Add `evaluateEnding(base({ apotheosis: { stage: 'divus', godFaith: 100, conversions: [], divusProclaimed: true } })) === 'apotheosis_divus'`.
- Add `applyEndingState` asserts `endingReached === 'apotheosis_divus'` and `pendingEpilogue === null`.

`src/game/saveSystem.test.ts`: add the save-compat cases in section 4 below.

### 3.11 Docs (docs are gameplay)

- `docs/gameplay-complete-guide.md` — currently has no endgame section; it ends at `:112` with `<EOF>`. Insert before `<EOF>`:
```md
## 8. Endgame — The Divus Apotheosis (Victory)

The Imperium has one victory state: **the Divus**.

1. **Declare the Creed** (`declareAtlantisReligion`) — requires 85 Dominance and 500 DA; raises Faith by 10 and sets the Apotheosis stage to *creed*.
2. **Deify the Imperator** (`declareImperatorGod`) — requires the Imperator office, 50 Faith ("Established Cult"), 1,000 DA and 120 Aether; raises Faith by 5 and opens the *god_faith* stage.
3. **Spread the Faith** (`spreadFaith`, 90 DA) — the only in-game Faith source. Once the Imperator is a god, a nation at 100 doctrine spread converts to **subjugated**, not merely allied, and adds god-faith.
4. **God-faith** (`stepApotheosis`, each cycle) — accrues from Faith and conversions; every 25 god-faith converts one eligible allied nation to `subjugated`. Subjugated provinces pay `25 + 10% of tradeValue` DA per cycle and are stabilized each cycle.
5. **Proclaim the Divus** (`proclaimDivus`) — requires **every nation allied or subjugated**, Faith 80 ("Universal Faith"), god-faith 100, 3,000 DA, 200 Aether, the Imperator office, and a **4/5 BFT Collegium vote**. Success writes the terminal victory `apotheosis_divus`; there is no Continue Reign.

**Costs are real:** the two-click free deification is gone. The old +70 Faith path is now +15 Faith plus the new god-faith meter and a late-game treasury bill.
```
- `docs/religion-engine.md:1-16` — rewrite the "open-ended / never a game-over" framing. Replace the mechanic bullets with the staged path above, the costs, the `godFaith` meter, tribute, and the terminal `apotheosis_divus` ending. Delete `:14` ("There is no 'win screen'").
- `DOCUMENTATION.md:29` — update the description to "**The Faith & the Divus**: the gated creed → deification → **terminal apotheosis victory** (world subjugation, god-faith conversions, tribute, BFT Collegium consent)". The completeness row `DOCUMENTATION.md:69` stays ✅ (same guide, updated). Add a line to the "what changed" notes near `:136` if desired.
- `docs/feature-overview-good-and-evil.md:187-192` — replace "No victory endings" with "Victory ending — the Divus Apotheosis" and describe the gate in both good/evil columns (the good path can still reach it, but must enslave the world and deify the sovereign).
- `docs/latest-mechanics-guide.md:240` — update the UI-gating note: the faith panel now also exposes Spread Faith (90 DA), god-faith, conversion count, the Divus checklist, and "Proclaim the Divus"; it is no longer a dead panel after deification.

---

## 4. Test cases

New file `src/game/apotheosis.test.ts` (must match `src/game/*.test.ts` for `npm test`). Use `createInitialCampaign` from `strategyEngine`. A `controlledWorld()` fixture sets: `dominance: 100`, `religionDeclared: true`, `imperatorGod: true`, `currentOfficeId: 'imperator'`, `faithLevel: 80`, `dinarii: 10_000`, `energyStockpile: 300`, `nations` all `subjugated` (or a mix), `apotheosis: { stage: 'god_faith', godFaith: 100, conversions: [], divusProclaimed: false }`.

| # | Test | Assertions |
|---|---|---|
| 1 | `declareAtlantisReligion is no longer free` | Dominance 50 still fails; dominance 90 with 400 DA fails for cost; with 500 DA succeeds; `dinarii` drops 500; `faithLevel` rises by exactly 10 (not 40); `apotheosis.stage === 'creed'`. |
| 2 | `deification requires the faith floor` | `religionDeclared`, Imperator office, faith 0, plenty of DA/Aether → `ok === false` and message mentions 50 Faith. The old dominance-85 + Imperator two-click state must **not** deify. |
| 3 | `deification costs DA and Aether and gives only +5 faith` | At faith 50, 1,000 DA, 120 Aether: succeeds, `dinarii -1000`, `energyStockpile -120`, `faithLevel` +5, `apotheosis.stage === 'god_faith'`; insufficient DA and insufficient Aether each fail without state change. |
| 4 | `spreadFaith converts an imperator-god nation to subjugated` | `imperatorGod: true`, nation `doctrineSpread: 86`, 100 DA; one call → 100 spread, `stance === 'subjugated'`, `apotheosis.conversions` includes the id, `godFaith` +6. Repeat call does not duplicate the id. |
| 5 | `spreadFaith stays allied without imperatorGod` | Existing regression: same fixture with `imperatorGod: false` → `stance === 'allied'`, no `conversions` entry. |
| 6 | `stepApotheosis accrues godFaith and converts on 25-point thresholds` | Imperator god, faith 80, four allied nations at `doctrineSpread: 100`, `godFaith: 0`; repeated steps: at 100 godFaith, `conversions.length === 4`, those nations are `subjugated`, deterministic ids; a second step does not double-convert. |
| 7 | `stepApotheosis pays tribute and ticks control` | No religion, two `subjugated` nations with `tradeValue` 100 and 200; step → `dinarii` + `round(25+10) + round(25+20)` = 80, `amsTreasury` +4, each stability +2, regulatoryGrip −2, doctrineSpread 100. Allied/hostile nations pay nothing. |
| 8 | `proclaimDivus fails unless every nation is controlled` | `controlledWorld()` but one nation `neutral` → `ok === false`, message names it; changing it to `allied` passes the world check (other gates still enforced). |
| 9 | `proclaimDivus enforces every gate` | One-at-a-time fixtures: faith 79; godFaith 99; dinarii 2,999; energy 199; `imperatorGod: false`; office `civis`; each fails with a specific message and no resource deduction. |
| 10 | `proclaimDivus requires a 4/5 Collegium` | Empty `autonomousAgents` → fails (`totalVoters < 3`, not a vacuous ratify). Agents with `loyalty: 0`, `affinity: -100` → `status === 'rejected'`, no cost deducted, `bftConsensusLog[0].topicKind === 'divus_proclamation'`. Default agents at dominance 100 → ratified. |
| 11 | `BFT consent ignores ethical debt (doctrine guard)` | Two otherwise identical fixtures, `ethicalDebt: 0` and `ethicalDebt: 30`, both with dominance 100 and default agents → same `status === 'ratified'`. This enforces §0.5 / WS3 (ethics must not gate power). |
| 12 | `proclaimDivus succeeds and fires the terminal victory` | `controlledWorld()` → `ok === true`; `apotheosis.divusProclaimed === true`; `stage === 'divus'`; `endingReached === 'apotheosis_divus'`; `dinarii -3000`; `energyStockpile -200`; a Culturae entry titled "The Proclamation of the Divus"; a deed with `kind: 'apotheosis'`; `bftConsensusLog[0].status === 'ratified'`. |
| 13 | `evaluateEnding recognizes the victory` | `evaluateEnding` returns `apotheosis_divus` for `divusProclaimed`; `applyEndingState` sets `endingReached` and leaves `pendingEpilogue === null`; `evaluateEpilogue` returns null even at dominance 100. A spouse-murder fixture with `divusProclaimed` still returns `spouse_murder` (defeat precedence). |
| 14 | `save compatibility` (add to `saveSystem.test.ts`) | A save with no `apotheosis` normalizes to `{ stage:'dormant', godFaith:0, conversions:[], divusProclaimed:false }`; `apotheosis: 'garbage'` normalizes to defaults; `{ stage:'divus', godFaith:150, conversions:['europa'], divusProclaimed:true }` clamps to 100 and preserves the id. |
| 15 | `voter id drift guard` | `DIVUS_VOTER_IDS` all exist in `createInitialAutonomousAgents()` (mirrors `polityEngine.ts:1380-1386`). |
| 16 | `advanceGlobalCycle integration` | A campaign with a `subjugated` nation gains at least the tribute in `dinarii` after one cycle, and `apotheosis.stage`/`godFaith` advance when `imperatorGod`. |

Run: `./node_modules/.bin/tsx --test src/game/apotheosis.test.ts`, then full `npm test` and `npm run lint`.

---

## 5. Risks and conflict notes

| Risk / conflict | Detail | Mitigation |
|---|---|---|
| **`types.ts` shared with WS1/WS2/WS4** | WS1 already added `MarkusAttentionState` (`types.ts:1883-1904`), `CampaignState.markusAttention/markusTutorFeed` (`:1945-1948`), and `BftConsensusTopicKind` may be touched by WS4. WS5 adds `ApotheosisState`, one `CampaignState` field, one `EndingId`, one `EndingDefinition` flag, one `DeedKind`, one BFT topic kind. | Land WS5 after WS2/WS3/WS4 as the plan sequences (`alt_doctrine-overhaul-plan.md:97-102`); keep insertions adjacent to the faith fields, not the Markus block. |
| **`saveSystem.ts` exhaustive registry** | `CAMPAIGN_FIELD_NORMALIZERS: Record<keyof CampaignState, ...>` (`:228`) will fail to compile until WS5 adds its normalizer. WS1 added `markusAttention`/`markusTutorFeed` at `:700-711`; WS2 adds companion migration; WS4 may add fields. | Add the `apotheosis` normalizer after `faithLevel` (`:503`), far from WS1/WS2's blocks. Old saves are backfilled; no schema bump. |
| **`strategyEngine.ts` final cycle chain** | WS1 added `stepMarkusTutor` as the outer wrapper (`:3303`) and already modified `createInitialCampaign` (`:348-350`). WS5 must insert `stepApotheosis` and swap only the innermost `withMood` argument. | Rebase on WS1; do not restructure `stepMarkusTutor(stepVice(...))`. |
| **`strategyEngine.ts` ending logic** | WS3 is editing `evaluateEnding`'s ethical-debt exile (`:166`) and alliance pricing. WS5 adds a victory branch in the same function and a guard in `epilogueThreshold` (`:176-181`). | Coordinate the `evaluateEnding` hunk; keep WS5's victory branch after WS3's defeat branches. |
| **`applyCombatOutcome` clears endings** | `strategyEngine.ts:2830` assigns `endingReached = ... : null`, which can erase a terminal Divus. | Patch simultaneously with the ending work (diff in 3.5.5); add test 13. |
| **`EndingModal` "Continue Reign"** | `GameModals.tsx:145-153` shows the sandbox button for every `victory: true` ending. Without a `terminal` flag, the "terminal apotheosis victory" is not terminal. | Add `terminal?: boolean` to `EndingDefinition` and the `!ending.terminal` condition. |
| **Protected components** | The plan's §6 rejects touching `App.tsx`, `PolityView.tsx`, `CouncilView.tsx`, `WarTableView.tsx`, `TechTreeModal.tsx` (`alt_doctrine-overhaul-plan.md:127`). WS5 needs `PolityView` for the only faith UI and `App` for handlers. | Extend the existing faith panel (smallest diff) or add `src/components/ApotheosisPanel.tsx` and mount it with one additive line. Both still touch a protected file; document the exception. |
| **No `vassal` stance** | `NationStance` (`types.ts:43`) has no `vassal`. Adding one would ripple through `strategyEngine.ts:482,510,530,617,832,1118,1715,1901`, `diplomacyEngine.ts:319,349,376,404,438,475`, `polityEngine.ts:1584`, and `imperialMissionEngine.ts:185`. | Do not add a stance. Treat `allied` and `subjugated` as the plan's "allied/vassalized". |
| **`spreadFaith` has no UI** | Confirmed no component/App call site. A faith floor of 50/80 is unreachable without new UI. | Add the Spread Faith control in the faith panel (3.9); add test 4. This is not optional. |
| **`faithLevel` is otherwise inert** | No cycle/engine reads it. If WS5 only gates deification without exposing Spread Faith, the game becomes unwinnable. | Same as above; optionally add a doc note. |
| **Subjugation is currently a fiscal penalty** | `imperialUpkeep` charges 25 DA/nation/cycle (`financeEngine.ts:27,39-44`). Tribute base 25 plus 10% of `tradeValue` (`~37-46`) nets positive. | Keep `SUBJUGATION_TRIBUTE_BASE >= 25`; balance tests in `balanceTuning.test.ts` already assert occupation upkeep (`:126-130`). |
| **WS3 ethics doctrine** | `runBftConsensus` currently penalizes `ethicalDebt` (`swarmEngine.ts:618-624`), which could gate the Divus. | Use `ignoreEthicalDebt: true` (3.3) and test 11. If WS3 prefers a separate consent helper, implement the same score without the debt term. |
| **WS4 Pragmatic Tithe** | WS4 routes donations/bribes through a new `titheEngine.ts` and touches `polityEngine.ts`/`strategyEngine.ts`; both WS4 and WS5 spend `dinarii` and may add normalizer fields. | Coordinate cost constants and the `CampaignState` normalizer block; WS4's `dinarii` sinks should not be so large that the Divus 4,500 DA gate is unreachable. |
| **Demo + existing tests break** | `demoWalkthrough.ts:1274-1295`, `religionEngine.test.ts:19-53`, `endings.test.ts:22-66` encode the free path / non-terminal endings. | Update them in the same commit (section 3.10). |
| **Parallel design docs disagree** | `docs/agents/peaceful-mind.md:404-433` says there is "no win screen" and describes a different faith-schism path; `docs/agents/wicked-mind.md:634-635` describes apotheosis at `faithLevel >= 70` with different effects; `docs/agents/sadistic-player.md:128-132` describes a persecution loop. These are not source but may be implemented by other agents. | Treat WS5's gate as authoritative; reconcile or mark those docs as superseded when they land. |
| **Double modal** | `applyEndingState` can set both `endingReached` and `pendingEpilogue`; `App.tsx:2783-2800` renders both. | `epilogueThreshold` early-returns null when `divusProclaimed` (3.5.3). |
| **Loaded terminal save** | `App.tsx:457` sets `sandboxContinued = Boolean(payload.campaign.endingReached)`, so loading a post-apotheosis save bypasses the modal. | Existing behavior for all endings; note only. If strict, force `screen='gameover'` for `apotheosis_divus` on load. |

---

## 6. Open tuning questions (do not block build)

1. Tribute rate: `25 + 10% tradeValue` is the proposal; the plan's open question suggests 10% of income (`alt_docs/agents/alt_doctrine-overhaul-plan.md:116`). Confirm whether tribute goes to `dinarii`, `amsTreasury`, or `imperialTreasury` (proposal: `dinarii`, with a 5% AMS share per §A.7).
2. Conversion quota: four faith-conversions at godFaith 100 (`GOD_FAITH_PER_CONVERSION = 25`). If the player should be able to convert all ten by faith, lower to 10 or remove the cap and require more world control by war/alliance.
3. Faith floor for deification/Divus: 50/80 aligns with `faithTier`'s "Established Cult"/"Universal Faith"; raise to 90 if the endgame should be longer.
4. Should loading a terminal apotheosis save force the victory screen? Current `sandboxContinued` logic does not.
5. Should the Divus gate require `campaign.vetting.completed` explicitly (the §9999.9999 Trial of Spirit), or is the BFT Examinator seat sufficient?

---

**Doctrine fidelity note:** all mechanics above are game fiction. §10.1 supplies the endgame legitimacy, §2.10 the Collegium/Shadow Council ratification flavor, §A.5/§A.7 the treasury/tribute framing, and §9999.9999 the rite and Vetting Agent authority. No real-world operational guidance is introduced.
