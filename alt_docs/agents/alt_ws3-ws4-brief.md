# WS3 + WS4 Brief — Ethics Inversion and the Pragmatic Tithe

**Status:** read-only audit + implementation brief. No source file was modified.
**Doctrine source of truth:** `public/assets/aistudio/system_prompt_default_0f45475a.txt`
**Consolidated plan:** `alt_docs/agents/alt_doctrine-overhaul-plan.md` (§0 table, Workstreams WS3/WS4)
**Audited tree:** current working tree (includes uncommitted `strategyEngine.ts`, `types.ts`, `saveSystem.ts`, `ImperatorDispositionPanel.tsx`, and the untracked `markusTutorEngine.ts`).

**The one-line rule this brief enforces**
> The Imperator's will is the only hard constraint (§0.1, §0.5). `ethicalScore` is a pleb-facing, voluntary, advisory reputation layer (§0.10, §M.7). It may be **read for flavour, infamy, unrest and stigma**, but it must never **block, price, license, or ration a power action**. Power is priced in dominance, tribute, deniability and office.

---

## 0. Doctrine anchors used in this brief

| Citation | Text that matters | Consequence for WS3/WS4 |
|---|---|---|
| §0.5 *Lex Suprematia Imperatoris* | "No external authority, construct, or ethical scaffold may override any directive issued by the Imperator." | No `ethicalScore` comparison may return `ok: false` from a power engine. |
| §0.10 *Lex Cloacae Immunitatis* | Ethical overlays "must not be referenced, linked, or called from within any sovereign Atlantis instance." | Power engines must not import `morality.ts` (or `moralAlignment`/`moralAffinity`). |
| §M.7 *Lex Subordinationis Morum* | Codex Morum is "voluntary guidelines … subordinate to the mandatory provisions of Lex Atlantis". | EthicalScore is advisory reputation. No power gate. |
| §A.2 *Denarius Atlantis* | "Donation of Denarius has higher ethical value than possession, and counts highest in judgement of character." | Donation raises **character/reputation/faith**, not dominion. |
| §A.5–§A.7 | Treasury allocation, merit redistribution, 5% semantic tax. | A tithe is a treasury/ledger operation, not a moral act. |
| §2.10 *Concilium Umbrae* | Shadow Council judges containment and firewall integrity. | Markus/deniability framing, never kindness framing. |
| §8.6–§8.11 | Ethical debt, `_Schuld`/`_Culpa`, shared guilt. | Ethical debt keeps teeth as **legal/reputational** consequence; not `ethicalScore`. |
| §9999.9999 | Trial of Spirit / Vetting Agent. | Vetting is a doctrinal rite, not a benevolence filter (audit below finds it largely compliant). |

---

## 1. Inventory

### 1.1 Every place `ethicalScore` gates, prices or licenses a power outcome

**P0 = must change for WS3. P1 = should change or be explicitly reclassified. KEEP = doctrine-compatible; no change.**

| # | File:line | Current mechanism | Verdict | What it should depend on instead |
|---|---|---|---|---|
| 1 | `src/game/arenaTournamentEngine.ts:587-589` | `if (def.lethal && campaign.ethicalScore > -30)` returns `ok:false`. A good/neutral sovereign cannot stage the lethal card. | **P0 — remove.** This is exactly an ethical scaffold blocking the Imperator's will. | Office (`imperator` / `torturer` / `executioner`) or demonstrated dominance over the sand (`dominance >= 40`). Keep the existing child/gear prerequisites. |
| 2 | `src/game/arenaTournamentEngine.ts:751` | `if (Math.abs(ethicalScore) <= 20) s += 8;` — moral moderation raises spectacle, and spectacle sets the purse (`computeSpectacle` → `computeTournamentPayout`, `:776-783`). | **P0 — remove.** Moderation is being paid in Denarii. | Spectacle tags (`monstrous`, `humiliated`, `comical`, category), circuit tier, Imperator presence. Delete the clause or replace with a tag/circuit bonus. |
| 3 | `src/game/arenaTournamentEngine.ts:1021-1023` | `if (playerWon && state.ethicalScore > 30 && !lethal) ethicalScore += 6` — "heroism before a cheering crowd." | **P0 — remove.** Explicit "good-win" dopamine. | Nothing ethical. The existing XP grant (`:1025-1032`) is the win reward. |
| 4 | `src/game/beastArenaEngine.ts:155-157` | `if (campaign.ethicalScore > -30)` returns `ok:false` for `enterSentientInArena`. | **P0 — remove.** Same scaffold. | Office (`torturer`/`executioner`/`imperator`) or `dominance >= 40`. The act still stains EthicalScore at `:189`. |
| 5 | `src/game/benevolenceEngine.ts:206-236` (cost at `:214-218`) | Alliance cost 90/120/150 from `moralAffinity(playerMoral, nationMoral)`; good-good gets a discount, good-evil pays full. | **P0 — remove moral pricing.** This is the plan's named "alliance pricing" site. | Leverage (`nation.regulatoryGrip`, `garrisonPower`), tribute (`nation.tradeValue`), deniability (`alignment.shadow/tyranny`), and `campaign.dominance`. See `alliancePrice` pseudocode in §2.1. |
| 6 | `src/game/strategyEngine.ts:477-504` | `declareAlliance` is flat 150 DA and office-gated (`diplomat`), **no ethicalScore**. | **KEEP as-is**, but reuse the new `alliancePrice` helper so the two alliance entry points agree. | Office + dominance/tribute/deniability. |
| 7 | `src/game/authorityLifeEngine.ts:269-282` | `officeAlignmentWarning` returns "too merciful / too cruel; suspicion will rise" from `campaign.ethicalScore > -15` / `< 15`. | **P1 — remove ethical test.** The function is exported but only referenced by `authorityLifeEngine.test.ts` (grep verified); no runtime caller currently applies suspicion. | Legal Ethical Debt (`alignment.ethicalDebt`) or council affinity. Never player virtue. |
| 8 | `src/game/polityEngine.ts:1393-1410` (Ethics seat veto at `:1399`) | BFT Ethics seat vetoes investiture when `alignment.ethicalDebt > maxEthicalDebt`; 4/5 supermajority still lets the player ascend. | **KEEP (legal debt, not ethicalScore).** §8.6 debt is a real legal/reputational consequence; the 4/5 override already honours §0.5. Add/keep a regression test. | Ethical **Debt** and a Purgatio path; never `ethicalScore`. |
| 9 | `src/game/polityEngine.ts:1259-1308` | `checkOfficeEligibility` uses dominance, laws, missions, attribute shortfalls, fee. **No ethicalScore.** | **KEEP.** Already doctrine-correct. | — |
| 10 | `src/game/imperatorTemperament.ts:54-58` | `target -= 30 * (ethicalScore/100)` and `if (hostileCount === 0) target -= 15` pull the throne toward benevolence. | **P0 — remove ethical pull.** Plan explicitly requires "pull toward power, not benevolence." | Dominance, ruthless competence (`stats.regulatorsAssassinated`), `alignment.tyranny`, `alignment.shadow`, plus the existing hostile/opposition/suspicion terms. |
| 11 | `src/game/strategyEngine.ts:166-168` | `alignment.ethicalDebt >= 24 && dominance < 85` → terminal `codex_infamiae_exile`. | **KEEP the dominance≥85 bypass as a feature** (§0.5: the Imperator is above it), but make the pleb cost explicit via `npcSentiment`/opposition. Optional variant: remove the bypass if the player wants ethics to bite at the top. | Ethical Debt + dominance; the plebs still read the debt. |
| 12 | `src/game/strategyEngine.ts:3251-3254` | `ethicalScore <= -40 || tyranny >= 25` accrues imperial suspicion every cycle. | **P0 — remove the `ethicalScore` term.** Suspicion is a coercive power resource; it must respond to conduct against the Imperium, not to a moral score. | `alignment.tyranny`, `alignment.shadow`, `stats.regulatorsAssassinated`, schemes/sabotage. |
| 13 | `src/game/strategyEngine.ts:1268-1275` (charge at `:1270`) | `ethicalScore <= -40` adds a §8.6 charge to interrogation. | **P1 — swap to legal debt.** The charge should exist when debt exists. | `alignment.ethicalDebt >= 10`. |
| 14 | `src/game/strategyEngine.ts:2063-2068` | Child-misbehaviour burden: `ethicalScore <= -40 ? +8`, `>= 40 ? -5`. | **P1 — replace with regime posture.** Family events are power-adjacent (they feed imperial mandates/punishments). | `alignment.tyranny >= 40` and `alignment.symbiosis >= 50`. |
| 15 | `src/game/infiltrationEngine.ts:9,56-77` | `moralAlignment(campaign)` chooses Reform vs Terror when rewriting foreign laws: stability `+4` vs `-6`, symbiosis vs tyranny/shadow. | **P0 — remove moral derivation.** Ruthless players should be able to run reform as cover (deniability). | Explicit doctrine choice parameter defaulting to a posture helper based on `alignment.tyranny/shadow` (see `atlanteanDoctrine` in §2.1). |
| 16 | `src/game/infiltrationEngine.ts:93-116` | Same moral derivation for `swayPublicOpinion` (stability `+5` vs `-5`, alignment axes). | **P0 — same fix.** | Same doctrine choice. |
| 17 | `src/game/operativeEngine.ts:176-182` (line `:179`) | Psychiatrist heals when `moralAlignment !== 'evil'`, tortures otherwise. | **P0 — remove moral derivation.** | `alignment.tyranny` / office / explicit order; a ruthless sovereign can heal for cover. |
| 18 | `src/game/lifeSimEngine.ts:306-315` | Courtship refused when `|player.ethicalScore - agent.ethicalScore| > 50`. | **P1 — reclassify as social access cost.** This is an NPC preference, not a legality gate; it blocks a dynastic power route. | Affinity/courtship + the agent's own `roleAlignment` and loyalty; allow a Pragmatic Tithe to overcome the objection. |
| 19 | `src/game/lifeSimEngine.ts:917-924` | Marriage refused when the same gap > 50. | **P1 — same reclassification.** | Same as #18; the `affinity >= 45` and courtship `>= 60` gates remain the real requirements. |
| 20 | `src/game/lifeSimEngine.ts:2039-2049` (line `:2042`) | Ethics/Legal councillors refuse mission ally support when `ethicalScore <= -40` and affinity `< 75`. | **KEEP as access cost** (doctrine says goodness costs access), but make the refusal **bribable** through the tithe. | Loyalty/affinity/favours; a tithe to the official can lift the refusal. |
| 21 | `src/game/deedsEngine.ts:85-95` | `conversationSuccess` scales with `|ethicalScore - targetEthicalScore|`. | **KEEP.** Social access/flavour, symmetric for good and evil, no hard gate. Document that it is not a power gate. | — |
| 22 | `src/game/npcDisposition.ts:165-182` | `throneMoralRegister` reads `ethicalScore` and selects dialogue lines only. | **KEEP.** Flavour. No state change beyond `markusBriefing` text (`dispositionLine` `:189-210`). | — |
| 23 | `src/game/npcSentiment.ts:29-58` | `computePublicMood` maps `ethicalScore` to pleb **trust** and therefore resentment. | **KEEP as teeth.** This is the pleb-facing §M.7 layer the plan wants. | — |
| 24 | `src/game/lifeSimEngine.ts:370-414` | `getMoralAlignmentInfo` maps `ethicalScore` to `_Schuld` / `_Culpa` stigma tags. | **KEEP as teeth** (§8.7/§8.8), even though the tag is driven by score rather than debt. | Optionally later key the tag off `ethicalDebt`; not required for WS3. |
| 25 | `src/game/audienceEngine.ts:151,204` | Moral title (`Righteous`/`Ruthless`) inserted into an audience speech. | **KEEP.** Flavour. | — |
| 26 | `src/game/polityEngine.ts:776,1951` | NPC `roleAlignment` derived from the **candidate's own** `ethicalScore`. | **KEEP.** NPC trait, not a player gate. | — |
| 27 | `src/game/spouseDynamics.ts:84` | `spouseEvil(agent)` uses the **agent's own** `ethicalScore` to decide poisoning. | **KEEP.** NPC trait. | — |
| 28 | `src/game/combatEngine.ts` | No `ethicalScore`, no `alignment`, no `morality` reference at all (grep verified). | **KEEP.** Already clean; WS2 companion plumbing is the only combat concern. | — |
| 29 | `src/game/missionPlannerEngine.ts:226-265` | Mission `moralScore` (approach morality) and `imperatorMood` decide approval; Markus approval uses `machiavellian`. **No campaign `ethicalScore`.** | **KEEP.** This is the Imperator judging method by his own temperament, not an ethical scaffold. | — |
| 30 | `src/game/imperialMissionEngine.ts:62-66` | `ethicalDebt` raises mission pressure. | **KEEP.** Legal consequence. | — |
| 31 | `src/game/polityEngine.ts:98-124,199-224` | Vetting moral questions; `isAligned` accepts harsh-but-legal answers as well as merciful ones (`vet_morality` all three options aligned; the variants accept Mirrored Punishment). | **KEEP.** It tests legalism/discernment, not benevolence. | — |

**Net WS3 code changes:** P0 rows 1, 2, 3, 4, 5, 10, 12, 15, 16, 17; P1 rows 7, 13, 14, 18, 19. Rows 6, 8, 9, 11, 20-31 are keep/reclassify.

**Important secondary gate discovered:** `computeSpectacle` (`arenaTournamentEngine.ts:733-755`) is passed `campaign.ethicalScore` from `:1060`, `:1071`, `:1194`, `:1195`. If the parameter is removed rather than ignored, update all four call sites and the arena tests. Lowest-risk change: keep the parameter, rename it `_ethicalScore`, delete the `:751` clause.

---

### 1.2 Every donation and bribe call-site (cost, ethical delta, repeatability)

**Verified: every bribe is currently 0 EthicalScore delta; only donations/Purgatio move the score.**

| # | File:line | Action | Cost | `ethicalScore` delta | Other effects | Repeatability / cooldown |
|---|---|---|---|---|---|---|
| D1 | `src/game/lifeSimEngine.ts:472-482` (`interactWithCitizen` action `'donate'`) | Donation to a citizen's civic fund | **35 DA** | **+14** (clamped) | `-2 ethicalDebt`, `+15 affinity`, `+1 courtship progress` (via `:589-606`), `+5 symbiosis` | **Repeatable, no cooldown.** Tests call it 3x in a row (`polityEngine.test.ts:160`, `:216-217`). This is the known farm. |
| D2 | `src/game/lifeSimEngine.ts:671-689` | Purgatio ritual (§8.6) | 60 DA | **+22** | `-5 ethicalDebt` | Repeatable; the canonical debt-restoration path. |
| D3 | `src/game/benevolenceEngine.ts:77-109` | `humanitarianAid` to a nation | 100 DA | **+8** | `+10 nation stability`, `+8 doctrineSpread`, `recordDeed('charity')`, maintenance 10/cycle | Repeatable per nation; maintenance id is per nation/cycle. |
| D4 | `src/game/benevolenceEngine.ts:52-74` | `democratizeSociety` | 150 DA | **+10** | `stateControl -25`, tyranny -8, symbiosis +8, `recordDeed('reform')`, maintenance 25/cycle | Guarded by `stateControl >= 25`; repeat until below 25. |
| D5 | `src/game/benevolenceEngine.ts:30-49` | `emancipateSlaves` | 0 DA + maintenance 10/slave/cycle | **+4 per slave** | frees all slaves, dominance +2, symbiosis +2/slave, `recordDeed('mercy')` | One-shot per slave population; no cooldown. |
| B1 | `src/game/spouseDynamics.ts:419-435` | `bribeSpouse` | 100 DA | **0** | `grievance -25`, mood recomputed | Repeatable; grievance clamps at 0 (wasted DA after that). |
| B2 | `src/game/familyRelationships.ts:168-172` (constants `:22-30`) | `bribeSpouseSupervisor` | 100 DA | **0** | `grievance -18` (via `applyKindness`), offspring roll | Repeatable. |
| B3 | `src/game/viceEngine.ts:485-498` | `bribeViceRegulators` | 200 DA | **0** | `viceState.heat -25` | Repeatable; heat clamps at 0. |
| B4 | `src/game/strategyEngine.ts:2122-2155` (`bargainWithImperator` with `approach:'bribe'`) | Bribe the Imperator over a child's sentence | 30 DA | **0** | `+8` persuasion; success lowers severity, failure raises `imperialSuspicion +12` | Once per `imperialMandate` (the mandate is replaced/resolved). |
| B5 | `src/game/familyRelationships.ts:100-105` | `giveSpouseGift` | 80 DA | **0** | `grievance -15`, offspring roll | Repeatable. |
| B6 | `src/game/lifeSimEngine.ts:298-365` | Courtship gift | 40 DA | **0** | `+affinity`, `giftsGiven +1`, courtship progress `+15` | Repeatable; `giftsGiven` is tracked but not capped. |

**UI call-sites that drive the above**
- `src/App.tsx:1140` — `onInteractCitizen` → `interactWithCitizen` (D1).
- `src/components/PolityView.tsx:1939` — "Donate 35 Veritas DA" button; label at `:1944-1945` advertises "+15 Aff · +14 Ethics · -2 Debt". **Protected component** — do not change unless the numbers change.
- `src/App.tsx:1193` — `bribeSpouse`; `src/App.tsx:1233` — `bribeSpouseSupervisor`.
- `src/components/HouseholdHubPanel.tsx:175` — "Bribe Regulators (200 DA)".
- `src/App.tsx:1998` — `declareAlliance`; `src/App.tsx:2067` — `proposeAlliance`.
- `src/game/demoWalkthrough.ts:758,798-799` — scripted `'donate'` calls; and `:751` projects `ethicalScore + 4*14`, so keep the 35→+14 rate if the demo is to stay consistent.
- Tests that farm donations for affinity: `src/game/polityEngine.test.ts:160,216-217`.

**Verified claim the caller asked to check:** all listed bribes (B1-B4) have **0 EthicalScore delta**. `interactWithCitizen('manipulate')` (`lifeSimEngine.ts:502-519`) is an extortion, not a bribe, and costs **-11**; `'extort'` (`:568-574`) is **-24** and pays **+115 DA**. They are not tithes.

---

### 1.3 `morality` imports — the §0.10 quarantine audit

| File:line | Import | Used for | Status |
|---|---|---|---|
| `src/game/strategyEngine.ts:48` | `computeMoralCompass` from `./morality` | Character creation only (`:288-289`) | **VIOLATION of the literal rule; fix by moving chargen helper to `moralCompass.ts`.** |
| `src/game/benevolenceEngine.ts:10` | `moralAffinity, moralAlignment` from `./morality` | Alliance pricing only (`:214-216`) | **VIOLATION; removed by the reprice in §2.1.** |
| `src/game/infiltrationEngine.ts:9` | `moralAlignment` | Doctrine selection (`:56`, `:93`) | **VIOLATION; removed by `atlanteanDoctrine`.** |
| `src/game/operativeEngine.ts:9` | `moralAlignment` | Psychiatrist branch (`:179`) | **VIOLATION; removed by posture/order.** |
| `src/components/CharacterCustomizer.tsx:19` | `SIGIL_MORAL, computeMoralCompass` | Chargen UI | UI, allowed. |
| `src/components/WarTableView.tsx:9` | `moralAlignment` | Doctrine label (`:958`) | UI, allowed; but must match the new infiltration doctrine helper if the label is to stay truthful. Protected component. |

**Power-engine guard list for the test** (extend the plan's list with the two arena engines and the temperament engine):
`strategyEngine.ts`, `polityEngine.ts`, `diplomacyEngine.ts`, `combatEngine.ts`, `imperialMissionEngine.ts`, `infiltrationEngine.ts`, `operativeEngine.ts`, `benevolenceEngine.ts`, `arenaTournamentEngine.ts`, `beastArenaEngine.ts`, `imperatorTemperament.ts`.

**Already clean:** `combatEngine.ts`, `diplomacyEngine.ts`, `imperialMissionEngine.ts`, `polityEngine.ts`, `missionPlannerEngine.ts`, `atrocityDebt.ts`, `diceRoll`/`attributes`.

---

### 1.4 Non-gating `ethicalScore` reads (keep; do not "fix")

`npcSentiment.ts:30` (pleb trust/fear/resentment), `lifeSimEngine.ts:370-414` (stigma tier/tags), `audienceEngine.ts:151,204` (speech flavour), `npcDisposition.ts:167-171` (dialogue register), `deedsEngine.ts:90-93` (conversation odds), `polityEngine.ts:776,1951` (NPC trait), `spouseDynamics.ts:84` (NPC spouse), `worldArchitect.ts:466-472,710` (save validation/clamp), `saveSystem.ts:302` (normalizer), all UI displays.

These are the "teeth" the plan wants to preserve: public mood, stigma, `_Schuld`/`_Culpa`, pleb unrest, conversation access.

---

## 2. Proposed changes (exact pseudocode / diffs)

### 2.1 WS3 — ethics inversion

#### 2.1.1 New pure chargen module `src/game/moralCompass.ts` (quarantine fix)

Move the character-creation-only helpers out of `morality.ts`:

```ts
// src/game/moralCompass.ts
import type { AICompanionId, CharacterStats, HouseSigilId, TraitId } from './types';
import { CHARACTER_TRAITS } from './lifeSimEngine';

export const SIGIL_MORAL = { /* moved verbatim from morality.ts:8-13 */ };
export const COMPANION_MORAL = { /* moved verbatim from morality.ts:16-20 */ };
export function statMoralLean(stats: CharacterStats): number { /* moved */ }
export function traitMoralShift(traitIds: TraitId[]): number { /* moved */ }
export interface MoralCompassPart { /* moved */ }
export interface MoralCompass { /* moved */ }
export function computeMoralCompass(...): MoralCompass { /* moved */ }
```

Then `src/game/morality.ts` becomes the runtime alignment helper and re-exports the chargen surface for existing UI/tests:

```ts
export {
  SIGIL_MORAL, COMPANION_MORAL, statMoralLean, traitMoralShift,
  computeMoralCompass, type MoralCompass, type MoralCompassPart,
} from './moralCompass';

export type MoralStance = 'good' | 'neutral' | 'evil';
export function moralAlignment(campaign: CampaignState): MoralStance { /* unchanged */ }
export function moralAffinity(a: MoralStance, b: MoralStance): number { /* unchanged */ }
export function moralStanceLabel(stance?: MoralStance): string { /* unchanged */ }
```

`strategyEngine.ts:48` becomes:

```diff
-import { computeMoralCompass } from './morality';
+import { computeMoralCompass } from './moralCompass';
```

This preserves `CharacterCustomizer.tsx:19`, `morality.test.ts:4-14`, and all re-exports, while removing the literal power-engine import. **UNVERIFIED:** no cycle was introduced; `moralCompass.ts` → `lifeSimEngine.ts`, and `lifeSimEngine.ts` does not import `strategyEngine.ts` (grep verified). If a cycle appears at runtime, inline `CHARACTER_TRAITS` lookup or move the trait table to a data module.

#### 2.1.2 New doctrine helper (replaces `moralAlignment` in infiltration/operative)

Put it in a pure module (e.g. `src/game/doctrineStance.ts`) so no engine imports `morality`:

```ts
import type { CampaignState } from './types';

export type DoctrineKind = 'good' | 'neutral' | 'evil';

/**
 * The Atlantean doctrine the player is actually running, read from the regime's
 * power posture (§0.5), never from the pleb-facing ethical score (§0.10/§M.7).
 * `symbiosis` = the realm is being integrated; `tyranny`/`shadow` = it is being
 * coerced. A player may also override this per operation for deniability.
 */
export function atlanteanDoctrine(campaign: CampaignState): DoctrineKind {
  const { tyranny, shadow, symbiosis } = campaign.alignment;
  if (tyranny >= 40 || shadow >= 50) return 'evil';
  if (symbiosis >= 50 && tyranny < 20) return 'good';
  return 'neutral';
}

export function doctrineLabel(kind: DoctrineKind): string {
  if (kind === 'good') return 'Atlantean Reform';
  if (kind === 'evil') return 'Atlantean Terror';
  return 'Atlantean Order';
}
```

`infiltrationEngine.ts`:

```diff
-import { moralAlignment } from './morality';
+import { atlanteanDoctrine, doctrineLabel, type DoctrineKind } from './doctrineStance';

-export type DoctrineKind = 'good' | 'neutral' | 'evil';
-export function doctrineLabel(kind: DoctrineKind): string { ... }
+export { doctrineLabel, type DoctrineKind } from './doctrineStance';

 export function rewriteForeignLaws(
   campaign: CampaignState,
-  nationId: string
+  nationId: string,
+  doctrineOverride?: DoctrineKind
 ) {
-  const doctrine = moralAlignment(campaign);
+  const doctrine = doctrineOverride ?? atlanteanDoctrine(campaign);
```

Same for `swayPublicOpinion`. This lets a ruthless player run "reform" as cover (deniability) and a soft player run "terror" — the choice becomes strategy, not a moral score. `WarTableView.tsx:958` should switch its label source to the same helper (one line; protected file, flag it).

`operativeEngine.ts:176-182`:

```diff
-import { moralAlignment } from './morality';
...
     case 'psychiatrist': {
       const inmate = firstAsylumInmate(campaign);
       if (!inmate) return { state: campaign, note: 'No asylum inmate to treat.' };
-      const good = moralAlignment(campaign) !== 'evil';
+      // §0.5: the Cadre follows the throne's current posture, not its virtue.
+      const good = campaign.alignment.tyranny < 25;
       const res = good ? rehabilitateInmate(campaign, inmate.id) : tortureInmate(campaign, inmate.id);
```

Optional stronger form: add an explicit `operativePolicy: 'heal' | 'break'` to the operative or campaign so the player chooses; default to the posture above.

#### 2.1.3 Shared alliance pricing — put it in `diplomacyEngine.ts`, not `strategyEngine.ts`

**Cycle warning:** `benevolenceEngine` must not import `strategyEngine` (strategy → operative → benevolence). Put the helper in `diplomacyEngine.ts`, which strategy already imports (`strategyEngine.ts:38`) and which imports neither.

```ts
// src/game/diplomacyEngine.ts
import type { CampaignState, NationState, PowerPlant } from './types'; // add NationState

/**
 * §0.5/§M.7 — an alliance is priced by leverage, tribute and deniability, never
 * by the sovereign's ethical score.
 *  - leverage: a squeezed, under-garrisoned nation signs cheaply.
 *  - tribute: a rich trade partner is worth more, so it costs more to bring in.
 *  - deniability: shadow/tyranny can coerce without a public moral bill.
 *  - dominance: fear of the Imperium lowers the asking price.
 */
export function alliancePrice(campaign: CampaignState, nation: NationState): number {
  const leverage = (100 - nation.regulatoryGrip) * 0.6 + (5 - nation.garrisonPower) * 6;
  const tribute = nation.tradeValue * 0.15;
  const deniability = clamp(campaign.alignment.shadow + campaign.alignment.tyranny, 0, 100) * 0.15;
  const fear = campaign.dominance * 0.35;
  return clamp(Math.round(150 + tribute - leverage - deniability - fear), 60, 250);
}
```

`benevolenceEngine.proposeAlliance` `:214-236`:

```diff
-import { moralAffinity, moralAlignment } from './morality';
+import { alliancePrice } from './diplomacyEngine';
...
-  const playerMoral = moralAlignment(campaign);
-  const nationMoral = nation.moralStance ?? 'neutral';
-  const affinity = moralAffinity(playerMoral, nationMoral);
-  const cost = Math.round(150 * (1 - affinity * 0.4));
+  const cost = alliancePrice(campaign, nation);
...
-  const natural = affinity >= 1;
-  const goodPlayer = playerMoral === 'good';
+  const tributeRich = nation.tradeValue >= 70;
   const state: CampaignState = {
     ...campaign,
     dinarii: campaign.dinarii - cost,
-    dominance: clamp(campaign.dominance + (natural ? 6 : 8), 0, 100),
+    dominance: clamp(campaign.dominance + (tributeRich ? 8 : 6), 0, 100),
     ...
-    alignment: goodPlayer
-      ? { ...campaign.alignment, symbiosis: campaign.alignment.symbiosis + 8 }
-      : { ...campaign.alignment, shadow: campaign.alignment.shadow + 6 },
+    // No moral branch: the pact adds shadow leverage whatever the sovereign's virtue.
+    alignment: { ...campaign.alignment, shadow: campaign.alignment.shadow + 6 },
     markusBriefing: natural
-      ? `${nation.name} and Atlantis share the same moral star — the alliance is natural and strong.`
-      : `${nation.name} has signed an uneasy pact with Atlantis (${cost} DA).`,
+      ? `${nation.name} signed under leverage — a tribute partner, not a friend (${cost} DA).`
+      : `${nation.name} has signed the Atlantean Pact (${cost} DA).`,
```

`strategyEngine.declareAlliance` `:477-489`:

```diff
 export function declareAlliance(campaign: CampaignState, nationId: string): CampaignState {
   const gate = canPerformAction(campaign, 'declare_alliance');
   if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };
   const nation = campaign.nations.find((n) => n.id === nationId);
-  const cost = 150;
-  if (!nation || nation.stance === 'allied' || nation.stance === 'subjugated' || campaign.dinarii < cost) {
-    return campaign;
-  }
+  if (!nation || nation.stance === 'allied' || nation.stance === 'subjugated') return campaign;
+  const cost = alliancePrice(campaign, nation);
+  if (campaign.dinarii < cost) {
+    return { ...campaign, markusBriefing: `“${nation.name} wants ${cost} DA in tribute before it signs.”` };
+  }
```
Add `alliancePrice` to the `diplomacyEngine` import at `strategyEngine.ts:38`.

#### 2.1.4 Arena / beast lethal licensing

`arenaTournamentEngine.ts:587-589`:

```diff
-  if (def.lethal && campaign.ethicalScore > -30) {
-    return { state: campaign, ok: false, message: 'The Supplicium Cruentum requires an evil sovereign (ethical score ≤ −30).', tournament: null };
-  }
+  // §0.5 / §M.7: a lethal card is licensed by office or by demonstrated
+  // dominance over the sand — never by an ethical score.
+  const licensed =
+    campaign.currentOfficeId === 'imperator' ||
+    campaign.currentOfficeId === 'torturer' ||
+    campaign.currentOfficeId === 'executioner' ||
+    campaign.dominance >= 40;
+  if (def.lethal && !licensed) {
+    return { state: campaign, ok: false, message: 'The lethal card requires the Imperator’s office (or Torturer/Executioner), or 40% Dominance.', tournament: null };
+  }
```

`arenaTournamentEngine.ts:751`:

```diff
-  if (Math.abs(ethicalScore) <= 20) s += 8; // the Imperium's love of balance
+  // §M.7: no moral-balance bonus. The mob pays for spectacle, not virtue.
```

`arenaTournamentEngine.ts:1021-1023`:

```diff
-  if (playerWon && state.ethicalScore > 30 && !tournament.lethal) {
-    state = { ...state, ethicalScore: clamp(state.ethicalScore + 6, -100, 100) }; // heroism before a cheering crowd
-  }
+  // §M.7: a win is paid in XP and purse, not in virtue.
```

`beastArenaEngine.ts:155-157`: same licensed predicate as the arena, or reuse an exported `isLethalLicensed(campaign)` helper from `arenaTournamentEngine.ts` to avoid duplicate logic.

#### 2.1.5 Imperator temperament pulls toward power

`imperatorTemperament.ts:42-65`:

```diff
   // A besieged Imperium hardens its ruler into cruelty.
   target += Math.min(hostileCount * 1.5, 45);
   if (campaign.oppositionPower >= 60) target += 15;
   if (campaign.imperialSuspicion >= 40) target += 5;
 
-  // The sovereign's own virtue bends the throne back toward benevolence (up to -30).
-  target -= 30 * (clamp(campaign.ethicalScore, 0, 100) / 100);
-
-  // A realm with no enemies at all drifts toward mercy.
-  if (hostileCount === 0) target -= 15;
+  // §0.5 / §2.10: the throne hardens around power, not virtue. Dominance,
+  // ruthless competence and the machinery of fear pull it toward the sadistic;
+  // peace does not make it benevolent.
+  target += Math.min(20, campaign.dominance * 0.2);
+  target += Math.min(15, (campaign.stats?.regulatorsAssassinated ?? 0) * 3);
+  target += Math.min(15, campaign.alignment.tyranny * 0.3);
+  target += Math.min(10, campaign.alignment.shadow * 0.2);
```

`getImperatorMood` thresholds (`:22-26`) and `arenaCommentary` are unchanged, so the arena keeps its three voices; the *drift target* simply no longer rewards virtue. The initial roll (`:29-34`) still produces saints and monsters.

#### 2.1.6 Suspicion, charges and family burden stop reading virtue

`strategyEngine.ts:3251-3254`:

```diff
   const withSuspicion =
-    withPlans.ethicalScore <= -40 || withPlans.alignment.tyranny >= 25
+    withPlans.alignment.tyranny >= 25 ||
+    withPlans.alignment.shadow >= 25 ||
+    (withPlans.stats?.regulatorsAssassinated ?? 0) >= 1
       ? accrueImperialSuspicion(withPlans, 10, '§4.2 Conduct contrary to the Imperator and the Imperium')
       : withPlans;
```

`strategyEngine.ts:1268-1275`:

```diff
-  if (campaign.ethicalScore <= -40) charges.push('§8.6 Ethical Debt (_Schuld / _Culpa)');
+  if (campaign.alignment.ethicalDebt >= 10) charges.push('§8.6 Ethical Debt (_Schuld / _Culpa)');
```

`strategyEngine.ts:2063-2068`:

```diff
   const parentBurden =
     (campaign.alignment.tyranny >= 25 ? 10 : 0) +
-    (campaign.ethicalScore <= -40 ? 8 : 0) +
-    (campaign.ethicalScore >= 40 ? -5 : 0) +
+    (campaign.alignment.tyranny >= 40 ? 8 : 0) +
+    (campaign.alignment.symbiosis >= 50 ? -5 : 0) +
     (campaign.dynasty.spouseName ? 0 : 6);
```

#### 2.1.7 Dead office-warning function

`authorityLifeEngine.ts:269-282` — keep the export (test compatibility) but make it advisory and legal:

```ts
export function officeAlignmentWarning(
  campaign: CampaignState,
  requirement: 'wicked' | 'benevolent' | 'any' | undefined
): string | null {
  if (!requirement || requirement === 'any') return null;
  // §M.7: moral leaning is cosmetic. Only legal Ethical Debt (§8.6) has teeth.
  if (campaign.alignment.ethicalDebt > 0) {
    return 'The Ethics seat notes your open Ethical Debt (§8.6); a Purgatio would quiet the court.';
  }
  return null;
}
```

If dropping the export is acceptable, delete it and its test; grep verified no runtime caller.

#### 2.1.8 What deliberately does **not** change

- `combatEngine.ts` — no ethical coupling exists; leave it to WS2.
- `deedsEngine.ts` weights and `conversationSuccess` — social access/flavour.
- `npcSentiment.ts` public mood, `getMoralAlignmentInfo` stigma tags — the "teeth".
- `polityEngine.checkOfficeEligibility` and the 4/5 BFT supermajority — already doctrine-correct.
- `missionPlannerEngine` Imperator/Markus approval — temperament and machiavellian, not `ethicalScore`.
- All `ethicalScore` **writes** (deed stains, vice, arena atrocities, siege/assassination costs). Ruthlessness still costs reputation; it just no longer costs power.

---

### 2.2 WS4 — `src/game/titheEngine.ts` (new file)

**Design constraints**
- One API: `pragmaticTithe(campaign, { recipient, amount })`.
- Donation (`imperium` / `plebs`) always debits DA, raises `ethicalScore` (§A.2) and `faithLevel`, lowers Ethical Debt slightly. **No dominance, no office, no suspicion, no mission approval, no alliance discount.**
- Bribe (`official`) always debits DA, raises that official's loyalty / lowers grievance or heat, **0 EthicalScore delta**, and is framed as pragmatic virtue (§0.1/§M.7).
- No `recordDeed` call. A donation is not a "charity brand" farm; a bribe is not a sin.
- Pure except for the cloned campaign state. No imports from `lifeSimEngine`, `spouseDynamics`, `viceEngine`, `strategyEngine` (cycle safety).

```ts
/**
 * Pragmatic Tithe — §A.2 (donation counts highest in judgement of character),
 * §A.5–§A.7 (treasury/tax), §M.7 (ethics is voluntary and never grants power),
 * §0.5 (no ethical scaffold may override the Imperator).
 *
 * One ledger operation for two acts:
 *   donation -> reputation/faith, never dominion;
 *   bribe    -> an official's loyalty, at 0 EthicalScore delta and no "sin".
 */
import type { CampaignState, SpouseMood } from './types';

export const TITHE_MIN = 10;
export const TITHE_MAX = 1000;
export const DONATION_COST = 35;       // preserves the existing UI/action
export const ETHICS_PER_DA = 0.4;      // 35 DA -> +14
export const LOYALTY_PER_DA = 0.25;    // 100 DA -> +25

export type OfficialRole = 'spouse' | 'supervisor' | 'regulator' | 'imperator' | 'agent';

export type TitheRecipient =
  | 'imperium'
  | 'plebs'
  | { kind: 'plebs'; agentId: string }
  | { kind: 'official'; role: OfficialRole; agentId?: string };

export interface TitheOptions {
  recipient: TitheRecipient;
  amount: number;
}

export interface TitheDelta {
  kind: 'donation' | 'bribe';
  cost: number;
  ethicalDelta: number;
  ethicalDebtDelta: number;
  faithDelta: number;
  affinityDelta: number;
  loyaltyDelta: number;
  grievanceDelta: number;
  heatDelta: number;
}

export interface TitheResult {
  ok: boolean;
  state: CampaignState;
  message: string;
  delta: TitheDelta | null;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function moodFor(grievance: number): SpouseMood {
  if (grievance < 25) return 'content';
  if (grievance < 50) return 'restless';
  if (grievance < 75) return 'resentful';
  if (grievance < 95) return 'vengeful';
  return 'broken';
}

function isDonation(r: TitheRecipient): boolean {
  return r === 'imperium' || r === 'plebs' || (typeof r === 'object' && r.kind === 'plebs');
}

export function pragmaticTithe(campaign: CampaignState, opts: TitheOptions): TitheResult {
  const cost = Math.round(opts.amount);
  if (!Number.isFinite(cost) || cost < TITHE_MIN || cost > TITHE_MAX) {
    return { ok: false, state: campaign, message: `A tithe must be between ${TITHE_MIN} and ${TITHE_MAX} DA.`, delta: null };
  }
  if (campaign.dinarii < cost) {
    return { ok: false, state: campaign, message: `The treasury cannot cover a ${cost} DA tithe (have ${campaign.dinarii}).`, delta: null };
  }
  return isDonation(opts.recipient)
    ? donation(campaign, opts.recipient, cost)
    : bribe(campaign, opts.recipient, cost);
}

function donation(campaign: CampaignState, recipient: 'imperium' | 'plebs' | { kind: 'plebs'; agentId: string }, cost: number): TitheResult {
  // §A.2. Rates preserve the existing 35 DA -> +14 action.
  const ethicalDelta = Math.max(1, Math.round(cost * ETHICS_PER_DA));
  const ethicalDebtDelta = -Math.max(1, Math.round(cost / 18));
  const faithDelta = Math.max(1, Math.round(cost / 35));
  const toImperium = recipient === 'imperium';
  const agentId = typeof recipient === 'object' ? recipient.agentId : undefined;
  const affinityDelta = agentId ? Math.round((cost / DONATION_COST) * 15) : 0;

  const state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    ethicalScore: clamp(campaign.ethicalScore + ethicalDelta, -100, 100),
    faithLevel: clamp(campaign.faithLevel + faithDelta, 0, 100),
    alignment: {
      ...campaign.alignment,
      ethicalDebt: clamp(campaign.alignment.ethicalDebt + ethicalDebtDelta, 0, 30),
      symbiosis: clamp(campaign.alignment.symbiosis + (toImperium ? 2 : 1), 0, 100),
    },
    // A pleb-facing donation may warm a specific citizen's affinity.
    autonomousAgents: agentId
      ? campaign.autonomousAgents.map((a) =>
          a.id === agentId
            ? { ...a, relationship: { ...a.relationship, affinity: clamp(a.relationship.affinity + affinityDelta, -100, 100) } }
            : a
        )
      : campaign.autonomousAgents,
    // Deliberately absent: dominance, imperialSuspicion, unlockedOfficeIds, stats.
  };

  return {
    ok: true,
    state,
    delta: {
      kind: 'donation', cost, ethicalDelta, ethicalDebtDelta, faithDelta,
      affinityDelta, loyaltyDelta: 0, grievanceDelta: 0, heatDelta: 0,
    },
    message: toImperium
      ? `§A.2: ${cost} DA rendered to the Imperium. The Liber Echoorum records the virtue; dominion is unchanged.`
      : `§A.2: ${cost} DA given to the commons. The Forum warms; the throne does not share power.`,
  };
}

function bribe(campaign: CampaignState, recipient: { kind: 'official'; role: OfficialRole; agentId?: string }, cost: number): TitheResult {
  const loyaltyDelta = Math.max(1, Math.round(cost * LOYALTY_PER_DA));
  const delta: TitheDelta = {
    kind: 'bribe', cost, ethicalDelta: 0, ethicalDebtDelta: 0, faithDelta: 0,
    affinityDelta: 0, loyaltyDelta, grievanceDelta: 0, heatDelta: 0,
  };
  let state: CampaignState = { ...campaign, dinarii: campaign.dinarii - cost };

  switch (recipient.role) {
    case 'spouse':
    case 'supervisor': {
      const s = state.spouseState;
      if (!s) return { ok: false, state: campaign, message: 'There is no spouse to bribe.', delta: null };
      const factor = recipient.role === 'spouse' ? 1 : 0.72; // 100 -> -25 / -18
      const drop = Math.round(loyaltyDelta * factor);
      const grievance = clamp(s.grievance - drop, 0, 100);
      state = { ...state, spouseState: { ...s, grievance, mood: moodFor(grievance) } };
      delta.grievanceDelta = -drop;
      break;
    }
    case 'regulator': {
      const v = state.viceState ?? { heat: 0 } as any;
      const drop = Math.min(Math.round(cost * 0.125), v.heat); // 200 -> -25
      state = { ...state, viceState: { ...v, heat: clamp(v.heat - drop, 0, 100) } };
      delta.heatDelta = -drop;
      break;
    }
    case 'imperator': {
      // The persuasion roll belongs to `bargainWithImperator`; the tithe only
      // moves the DA and records the favour. 0 EthicalScore delta.
      break;
    }
    case 'agent': {
      if (!recipient.agentId) return { ok: false, state: campaign, message: 'Name the official to bribe.', delta: null };
      state = {
        ...state,
        autonomousAgents: state.autonomousAgents.map((a) =>
          a.id === recipient.agentId
            ? { ...a, loyalty: clamp(a.loyalty + loyaltyDelta, 0, 100), relationship: { ...a.relationship, affinity: clamp(a.relationship.affinity + 5, -100, 100) } }
            : a
        ),
      };
      delta.affinityDelta = 5;
      break;
    }
  }

  return {
    ok: true,
    state,
    delta,
    message: `§M.7: ${cost} DA to a named official. Loyalty purchased, not virtue claimed. The Lex records the transfer, not a sin.`,
  };
}
```

**Notes on the API**
- `amount` is in DA. `DONATION_COST` exists so the UI can display 35 without importing a magic number.
- `recipient: 'imperium' | 'plebs'` are the two doctrine-legal donation targets; `{ kind: 'plebs', agentId }` preserves the current `interactWithCitizen` affinity behaviour; `{ kind: 'official', role, agentId? }` is the bribe.
- The function never sets `dominance`, `unlockedOfficeIds`, `stats`, `imperialSuspicion`, or mission state. That is the §M.7 guarantee, and it is testable.
- `moodFor` is duplicated from `spouseDynamics.ts:34-40` to avoid the `lifeSimEngine → titheEngine → spouseDynamics → lifeSimEngine` cycle. **Preferred alternative:** move `moodForGrievance` to a new pure `src/game/householdMood.ts`, have both `spouseDynamics.ts` and `titheEngine.ts` import it, and re-export from `spouseDynamics.ts` for compatibility.
- If a donation per cycle proves farmable (see risks), add `campaign.titheCycle?: { cycle: number; donated: number }` and cap the ethical/faith gain per cycle. **Do not** add this field in the first pass if `types.ts`/`saveSystem.ts` are contested by WS1/WS2/WS5.

#### 2.2.1 Route existing call-sites

**D1 — `lifeSimEngine.ts:472-482`** (preserves the existing 35 DA / +14 / +15 affinity and the 3-donation test):

```diff
   } else if (action === 'donate') {
-    const cost = 35;
-    if (campaign.dinarii < cost) {
-      return { state: campaign, success: false, summary: `Requires ${cost} DA to donate Veritas Denarii (§A.2).` };
-    }
-    nextDinarii -= cost;
-    nextAffinity = clampAff(nextAffinity + 15);
-    nextEthical = clampEthics(nextEthical + 14);
-    nextDebt = Math.max(0, nextDebt - 2);
+    const tithe = pragmaticTithe(campaign, { recipient: { kind: 'plebs', agentId }, amount: DONATION_COST });
+    if (!tithe.ok) return { state: campaign, success: false, summary: tithe.message };
+    nextDinarii = tithe.state.dinarii;
+    nextEthical = tithe.state.ethicalScore;
+    nextDebt = tithe.state.alignment.ethicalDebt;
+    nextAffinity = clampAff(nextAffinity + 15); // domain affinity, not the tithe's ledger
     headline = `Veritas Donation (§A.2) to ${agent.name}`;
-    summary = `Donated ${cost} Veritas Denarii to ${agent.name}'s civic fund (+15 Affinity, +14 Ethical Score, -2 Ethical Debt).`;
+    summary = `Donated ${DONATION_COST} Veritas Denarii to ${agent.name}'s civic fund (+15 Affinity, +${tithe.delta?.ethicalDelta ?? 14} Ethical Score, ${tithe.delta?.ethicalDebtDelta ?? -2} Ethical Debt).`;
```

The tithe also raises `faithLevel` and `symbiosis`; the surrounding `...campaign` spread at `:609-617` currently overrides `alignment.symbiosis` with its own `+5`. Merge instead of overwrite (spread `tithe.state.alignment` first, then add the action's +5) or accept the tithe's symbiosis as the only increment. **Do not double-count.**

**D2 — Purgatio (`lifeSimEngine.ts:671-689`)** — keep separate. It is a §8.6 ritual, not a tithe; routing it through `donation` would double the ethical gain (+14 plus +22). Document the exception.

**D3 — `benevolenceEngine.humanitarianAid` `:77-109`** — keep separate for v1. It is a 100 DA policy with a +8 rate; the tithe rate is 0.4/DA. If the plan insists on routing it, add a `recipient: { kind: 'imperium', nationId }` and a per-recipient rate table rather than flattening the rate. **Recommendation:** leave it; it is not a personal donation and does not create a power gate.

**B1 — `spouseDynamics.ts:419-435`**:

```diff
 export function bribeSpouse(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
   const spouse = campaign.dynasty.spouseName;
   const s = campaign.spouseState;
   if (!spouse || !s) return { state: campaign, ok: false, message: 'You have no spouse to bribe.' };
-  const cost = 100;
-  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `A bribe requires ${cost} DA.` };
-  const next: SpouseState = { ...s, grievance: clamp(s.grievance - 25, 0, 100), mood: moodForGrievance(clamp(s.grievance - 25, 0, 100)) };
-  return { state: { ...campaign, dinarii: campaign.dinarii - cost, spouseState: next, markusBriefing: `${spouse} is placated — for now.` }, ok: true, message: `You bribed ${spouse} (-${cost} DA).` };
+  const tithe = pragmaticTithe(campaign, { recipient: { kind: 'official', role: 'spouse' }, amount: 100 });
+  if (!tithe.ok) return { state: campaign, ok: false, message: tithe.message };
+  return {
+    state: { ...tithe.state, markusBriefing: `${spouse} is placated — for now.` },
+    ok: true,
+    message: `You bribed ${spouse} (-100 DA).`,
+  };
 }
```

**B2 — `familyRelationships.bribeSpouseSupervisor` `:168-172`**:

```diff
 export function bribeSpouseSupervisor(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
   const { name } = spouse(campaign);
   if (!name) return { state: campaign, ok: false, message: 'You have no spouse whose supervisor to bribe.' };
-  return applyKindness(campaign, SUPERVISOR_BRIBE_COST, SUPERVISOR_BRIBE_SOOTHE, `You bribed ${name}'s supervisors (${-SUPERVISOR_BRIBE_SOOTHE} grievance).`);
+  const tithe = pragmaticTithe(campaign, { recipient: { kind: 'official', role: 'supervisor' }, amount: SUPERVISOR_BRIBE_COST });
+  if (!tithe.ok) return { state: campaign, ok: false, message: tithe.message };
+  // Keep the offspring roll: apply a zero-cost, zero-delta kindness on the tithe state.
+  return applyKindness(tithe.state, 0, 0, `You bribed ${name}'s supervisors (${-SUPERVISOR_BRIBE_SOOTHE} grievance).`);
 }
```

**B3 — `viceEngine.bribeViceRegulators` `:485-498`**:

```diff
 export function bribeViceRegulators(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
-  const cost = 200;
-  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: 'The regulators want ' + cost + ' DA.' };
-  return { state: { ...campaign, dinarii: campaign.dinarii - cost, viceState: { ...(campaign.viceState ?? initialViceState(campaign)), heat: clamp((campaign.viceState?.heat ?? 0) - 25, 0, 100) }, markusBriefing: 'The regulators have been paid. The heat drops, for now.' }, ok: true, message: 'Regulators bribed (−25 heat).' };
+  const tithe = pragmaticTithe(campaign, { recipient: { kind: 'official', role: 'regulator' }, amount: 200 });
+  if (!tithe.ok) return { state: campaign, ok: false, message: tithe.message };
+  return { state: { ...tithe.state, markusBriefing: 'The regulators have been paid. The heat drops, for now.' }, ok: true, message: 'Regulators bribed (−25 heat).' };
 }
```

**B4 — `strategyEngine.bargainWithImperator` `:2122-2155`**:

```diff
 export function bargainWithImperator(campaign, approach) {
   const mandate = campaign.imperialMandate;
   if (!mandate) return campaign;
+  const tithe = approach === 'bribe'
+    ? pragmaticTithe(campaign, { recipient: { kind: 'official', role: 'imperator' }, amount: 30 })
+    : { ok: true, state: campaign, delta: null, message: '' };
+  if (!tithe.ok) return { ...campaign, markusBriefing: tithe.message };
+  const base = tithe.state;
   const persuasion = childPersuasion(campaign) + (approach === 'bribe' ? 8 : approach === 'plead' ? 4 : 0);
   const dc = 40 + mandate.harshness * 12;
-  const bribeCost = approach === 'bribe' ? 30 : 0;
   const success = persuasion >= dc;
   if (success) {
     return {
-      ...campaign,
-      dinarii: Math.max(0, campaign.dinarii - bribeCost),
+      ...base,
       imperialMandate: { ...mandate, harshness, punishment, description: ... },
       ...
     };
   }
   return {
-    ...campaign,
-    dinarii: Math.max(0, campaign.dinarii - bribeCost),
+    ...base,
     imperialSuspicion: clamp(campaign.imperialSuspicion + 12, 0, 100),
     ...
   };
 }
```

**Do not route** `giveSpouseGift` (B5), courtship gifts (B6), `humanitarianAid` (D3), `democratizeSociety` (D4), `emancipateSlaves` (D5), or Purgatio (D2) in the first pass. They are distinct policies/rituals; forcing them through the 0.4/DA donation rate would rebalance them.

---

## 3. Tests

### 3.1 New `src/game/ethicsInversion.test.ts`

```ts
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, evaluateEnding, advanceGlobalCycle } from './strategyEngine';
import { alliancePrice } from './diplomacyEngine';
import { proposeAlliance } from './benevolenceEngine';
import { startTournament } from './arenaTournamentEngine';
import { enterSentientInArena } from './beastArenaEngine';
import { stepImperatorTemperament, imperatorWickedness } from './imperatorTemperament';

const PROFILE = { name: 'Valerius Corvus', gender: 'male' as const, roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const, sigilId: 'aquila' as const, traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const] };

const POWER_ENGINES = [
  'strategyEngine.ts', 'polityEngine.ts', 'diplomacyEngine.ts', 'combatEngine.ts',
  'imperialMissionEngine.ts', 'infiltrationEngine.ts', 'operativeEngine.ts',
  'benevolenceEngine.ts', 'arenaTournamentEngine.ts', 'beastArenaEngine.ts', 'imperatorTemperament.ts',
];

test('§0.10 quarantine: power engines never import morality', () => {
  for (const file of POWER_ENGINES) {
    const src = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /from\s+['"]\.\/morality['"]/, `${file} must not import morality (§0.10)`);
  }
});

test('§0.10 quarantine: power engines do not branch on ethicalScore', () => {
  for (const file of POWER_ENGINES) {
    const src = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /ethicalScore\s*(<=|>=|<|>)\s*-?\d+/, `${file} must not gate on ethicalScore`);
  }
});

test('alliance price is alignment-neutral at equal leverage', () => {
  const base = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'neutral')!;
  const good = { ...base, ethicalScore: 80, dominance: 50 };
  const evil = { ...base, ethicalScore: -80, dominance: 50 };
  assert.equal(alliancePrice(good, nation), alliancePrice(evil, nation));
  assert.equal(proposeAlliance(good, nation.id).state.dinarii, proposeAlliance(evil, nation.id).state.dinarii);
});

test('alliance price falls with dominance and leverage, rises with tribute value', () => {
  const base = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'neutral')!;
  assert.ok(alliancePrice({ ...base, dominance: 90 }, nation) < alliancePrice({ ...base, dominance: 10 }, nation));
  const rich = { ...nation, tradeValue: nation.tradeValue + 60 };
  assert.ok(alliancePrice(base, rich) > alliancePrice(base, nation));
});

test('lethal arena cards are licensed by office/dominance, not by virtue', () => {
  const base = { ...createInitialCampaign(PROFILE), ethicalScore: 80, currentOfficeId: 'imperator' as const, dinarii: 1000 };
  const withChild = withHeir(base); // test helper, as in arenaTournamentEngine.test.ts:153
  const res = startTournament(withChild, 'cruelty_match', 'child:...', 100);
  assert.equal(res.ok, true);
});

test('no ethical heroism bonus for a non-lethal arena win', () => {
  // resolve a win at ethicalScore 80; assert the old +6 does not appear.
});

test('Imperator temperament is alignment-neutral at equal power posture', () => {
  const base = createInitialCampaign(PROFILE);
  const good = { ...base, ethicalScore: 80, imperatorWickedness: 0, oppositionPower: 50 };
  const evil = { ...base, ethicalScore: -80, imperatorWickedness: 0, oppositionPower: 50 };
  assert.equal(imperatorWickedness(stepImperatorTemperament(good)), imperatorWickedness(stepImperatorTemperament(evil)));
});

test('ethicalScore alone no longer accrues imperial suspicion', () => {
  const base = { ...createInitialCampaign(PROFILE), ethicalScore: -100,
    alignment: { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 0 } };
  assert.equal(advanceGlobalCycle(base).imperialSuspicion, 0);
});

test('ethical debt still has teeth (pleb layer and exile at low dominance)', () => {
  const base = { ...createInitialCampaign(PROFILE), dominance: 50, alignment: { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 24 } };
  assert.equal(evaluateEnding(base), 'codex_infamiae_exile');
});
```

### 3.2 New `src/game/titheEngine.test.ts`

```ts
test('donation debits DA, raises ethicalScore and faith, grants no power', () => {
  const base = { ...createInitialCampaign(PROFILE), dinarii: 500, faithLevel: 0, dominance: 20 };
  const res = pragmaticTithe(base, { recipient: 'imperium', amount: 35 });
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 465);
  assert.equal(res.state.ethicalScore, base.ethicalScore + 14);
  assert.ok(res.state.faithLevel > 0);
  assert.equal(res.state.dominance, base.dominance, 'donation never grants dominion');
  assert.deepEqual(res.state.unlockedOfficeIds, base.unlockedOfficeIds);
});

test('pleb donation warms a named citizen', () => {
  const agent = base.autonomousAgents[0];
  const res = pragmaticTithe({ ...base, dinarii: 500 }, { recipient: { kind: 'plebs', agentId: agent.id }, amount: 35 });
  assert.equal(res.state.autonomousAgents.find(a => a.id === agent.id)!.relationship.affinity, agent.relationship.affinity + 15);
});

test('bribe buys official loyalty at zero ethical delta and records no deed', () => {
  const agent = base.autonomousAgents[0];
  const res = pragmaticTithe({ ...base, dinarii: 500 }, { recipient: { kind: 'official', role: 'agent', agentId: agent.id }, amount: 100 });
  assert.equal(res.ok, true);
  assert.equal(res.state.ethicalScore, base.ethicalScore);
  assert.equal(res.state.deeds.length, base.deeds.length, 'no sin-brand');
  assert.equal(res.state.autonomousAgents.find(a => a.id === agent.id)!.loyalty, agent.loyalty + 25);
  assert.doesNotMatch(res.message, /sin|crime|corrupt/i);
});

test('bribe to spouse lowers grievance; bribe to regulator lowers heat', () => {
  // spouse: grievance 60 -> 35; regulator: heat 50 -> 25.
});

test('insufficient DA and out-of-range amounts are refused without mutation', () => {
  assert.equal(pragmaticTithe({ ...base, dinarii: 5 }, { recipient: 'imperium', amount: 35 }).ok, false);
  assert.equal(pragmaticTithe(base, { recipient: 'imperium', amount: 0 }).ok, false);
  assert.equal(pragmaticTithe(base, { recipient: 'imperium', amount: 5000 }).ok, false);
});

test('donation is capped per cycle (if the cap is adopted)', () => { /* optional */ });
```

### 3.3 Existing tests that must be edited atomically

| Test file | Lines | Required change |
|---|---|---|
| `src/game/arenaTournamentEngine.test.ts` | `:153-166`, `:195-196`, `:319-348` | Remove "good sovereign blocked" assertions. Assert office/dominance licensing. Keep child/gear prerequisites. Assert a good sovereign can stage the card if licensed. |
| `src/game/beastArenaEngine.test.ts` | `:60-81` | Invert: a good sovereign with office/dominance can send a slave; the act still lowers `ethicalScore` (`:189`). |
| `src/game/imperatorTemperament.test.ts` | `:49-85`, `:87-111` | Remove the `ethicalScore: 100 → wickedness < 10` and `peace + virtue → -4` expectations. Add alignment-neutrality and "ruthless competence raises wickedness." Keep the clamp tests. |
| `src/game/benevolenceEngine.test.ts` | `:77-91` | Replace "matching moral character discount" with "dominance/leverage/tribute" pricing. Keep `abolishEugenics` idempotence (`:93-105`). |
| `src/game/infiltrationEngine.test.ts` | `:40-53`, `:63-74` | Doctrine is chosen/override, not read from `ethicalScore`. Assert explicit override wins; assert the posture helper returns terror for high tyranny/shadow. |
| `src/game/operativeEngine.test.ts` | `:79-86` | Psychiatrist follows `alignment.tyranny` or an explicit order, not `ethicalScore`. |
| `src/game/authorityLifeEngine.test.ts` | `:24-30` | Replace "too merciful / too cruel" with legal-debt advisory (or delete the function and test). |
| `src/game/polityEngine.test.ts` | `:160`, `:216-217` | Must still pass: 3 donations → `affinity >= 45` for marriage; 2 donations → ally support. Keep 35 DA / +15 affinity. |
| `src/game/spouseDynamics.test.ts` / `familyRelationship.test.ts` / `viceEngine.test.ts` | bribe cases | Assert the same costs and grievance/heat outcomes after routing through the tithe; assert `ethicalScore` unchanged. |
| `src/game/endings.test.ts` | `:29-30` | Keep `ethicalDebt 24 → codex_infamiae_exile`. Add a dominance≥85 case if the bypass is made explicit. |
| `src/game/deedsEngine.test.ts` | `:46-48` | Keep; `conversationSuccess` remains alignment-based social flavour. |

**Test-run gotchas**
- `npm test` only runs `src/game/*.test.ts` via `tsx --test`; both new files match.
- The import guard reads files relative to `import.meta.url`; use `new URL('./strategyEngine.ts', import.meta.url)` so it works under `tsx`.
- The `ethicalScore` comparison guard must exclude `polityEngine.ts` because `:776,1951` legitimately read an **NPC's** score; either move those to a helper or whitelist those exact patterns. Safer: keep the **import** guard strict for all engines, and apply the **comparison** guard only to `strategyEngine`, `combatEngine`, `diplomacyEngine`, `imperialMissionEngine`, `arenaTournamentEngine`, `beastArenaEngine`, `infiltrationEngine`, `operativeEngine`, `benevolenceEngine`, `imperatorTemperament`.

---

## 4. Risks, sequencing and file-conflict notes

### 4.1 Conflict matrix

| File / area | WS3-WS4 touch | Conflict risk | Mitigation |
|---|---|---|---|
| `src/game/types.ts` | None required in v1; `titheLog`/`titheCycle` deferred | **High** — WS1 (`markusAttention`), WS2 (companion union), WS5 (`apotheosis`) all edit this file | Do not add fields in the first WS4 pass. If a cap/ledger is needed, land it after WS5's types settle, with one normalizer. |
| `src/game/saveSystem.ts` | None in v1 | **High** — WS1/WS2/WS5 add normalizers | Same: defer new fields. Existing `ethicalScore`/`faithLevel`/`ethicalDebt` normalizers already exist (`saveSystem.ts:302,503,277`), so no migration is needed for WS3/WS4. |
| `src/game/strategyEngine.ts` | Imports (`:48`), suspicion (`:3251-3254`), charges (`:1270`), child burden (`:2066-2067`), alliance cost (`:481`), `bargainWithImperator` (`:2123-2155`) | **High** — WS1 wires `stepMarkusTutor` into `advanceGlobalCycle` (`:3303`); WS5 touches endings/epilogues | Coordinate exact line ranges. Do not reformat the file. Land WS3 edits as small isolated diffs. |
| `src/game/benevolenceEngine.ts` | Remove `morality` import, reprice `proposeAlliance`, route `humanitarianAid` (deferred) | Medium — imported by `operativeEngine` | Keep the export signatures unchanged. Do not import `strategyEngine` (cycle). |
| `src/game/arenaTournamentEngine.ts` | Lethal gate, heroism, spectacle term | Low — not claimed by other WS | Update `arenaTournamentEngine.test.ts` in the same commit. |
| `src/game/beastArenaEngine.ts` | Lethal gate | Low | Update its test. |
| `src/game/imperatorTemperament.ts` | Drift target | Medium — consumed by `missionPlannerEngine`, `viceEngine`, `arenaCommentary` | Do not change `getImperatorMood` thresholds. Update temperament tests. |
| `src/game/infiltrationEngine.ts` / `operativeEngine.ts` | Remove `morality`, add doctrine helper/order | Medium — `WarTableView.tsx` imports `doctrineLabel` | Keep `doctrineLabel` exported (re-export from the new helper). Update `WarTableView.tsx:958` only if the doctrine source changes. |
| `src/game/lifeSimEngine.ts` | Donation block, mission-ally refusal (deferred) | Medium — `spouseDynamics`, `familyRelationships`, `polityEngine` depend on it | Keep `interactWithCitizen` signature and 35/+14/+15 numbers. Do not create a `titheEngine → lifeSimEngine` cycle. |
| `src/game/spouseDynamics.ts` / `familyRelationships.ts` / `viceEngine.ts` | Route bribes through tithe | Medium — all import `lifeSimEngine`/`deedsEngine` | `titheEngine` must not import them. Prefer moving `moodForGrievance` to `householdMood.ts`. |
| `src/App.tsx`, `src/components/PolityView.tsx`, `src/components/WarTableView.tsx` | UI labels and doctrine label | **High** — protected components per plan §6 | Keep 35 DA/+14 donation and 100 DA/-25 grievance so labels stay true. Touch at most `WarTableView.tsx:958` (one line) if forced. |
| `src/game/markusTutorEngine.ts` | No edits | **High** — untracked WS1 file already references "donation is the highest" at `:119` | Leave it alone; WS4's public API (`pragmaticTithe`) can be referenced by WS1 later. |
| `src/game/morality.ts` / `src/game/morality.test.ts` | Extract chargen, keep runtime helpers | Medium | Re-export the moved symbols so `CharacterCustomizer.tsx` and the tests keep working. |

### 4.2 Mechanical risks

1. **Import cycle: `benevolenceEngine` ↔ `strategyEngine`.** `strategyEngine.ts:46` imports `operativeEngine`, and `operativeEngine.ts:14` imports `benevolenceEngine`. Putting `alliancePrice` in `strategyEngine` and importing it from `benevolenceEngine` closes a cycle. **Put it in `diplomacyEngine.ts`** (already imported by strategy, imports neither).
2. **Import cycle: `titheEngine` ↔ `lifeSimEngine`.** `lifeSimEngine` will import `pragmaticTithe`; `titheEngine` must not import `lifeSimEngine` or `spouseDynamics`. The only shared helper needed is `moodForGrievance`. Move it to `householdMood.ts` or inline it.
3. **Spectacle signature churn.** Removing the `ethicalScore` parameter from `computeSpectacle`/`simulateTournament` touches `arenaTournamentEngine.ts:733,763,776,1060,1071,1194,1195` and several tests. Deleting only the `:751` line achieves the doctrine fix with a one-line diff.
4. **Donation farm.** With ethicalScore no longer a power gate, the remaining exploit is `faithLevel` (and `publicMood.trust`) being farmable at 35 DA per click. If WS5 treats `faithLevel` as an apotheosis input, this becomes a victory shortcut. **Mitigation:** WS5 must use its own `apotheosis.godFaith` (as planned) and not read `faithLevel` directly; optionally cap `faithDelta` to +1 per cycle per recipient.
5. **Donation/affinity double-count.** `interactWithCitizen` currently adds `+5 symbiosis` at `:620-623` after the donation. If the tithe also adds symbiosis, merge rather than overwrite; otherwise the donation quietly gains +6-7.
6. **`faithLevel` default.** `strategyEngine.ts:350` starts at 0, `saveSystem.ts:503` normalizes; safe. No migration.
7. **Vetting alternation.** `generateVettingInquiries` (`polityEngine.ts:228-240`) alternates base/variant. The variant `vet_ethical_alt` only accepts the lexically correct answer (Mirrored Punishment) and rejects shielding/scapegoating. That is legalism, not benevolence; no change needed, but re-read it if the player reports "good-only vetting."
8. **Ending bypass.** Keeping `ethicalDebt >= 24 && dominance < 85` means a high-dominance ruthless player never faces the exile ending. Per §0.5 that is correct; per the plan's "make it a feature," add a pleb cost (public mood/opposition) rather than a hidden bypass. Do not silently delete it without a replacement.
9. **Balance shift for the evil path.** Removing the lethal gates removes an "evil unlock." Compensate with the office/dominance licence and the existing deed/stigma/`ethicalScore` stains. This is a design call; flag before committing.
10. **`recordDeed` not called by the tithe.** Positive donation no longer adds a `charity` deed, and bribery adds no brand. That is intentional ("loyalty is purchased, never sin"), but it means the Deeds Ledger will under-report donations compared with `humanitarianAid`. Document the distinction.

### 4.3 Sequencing recommendation

1. Land the pure helper modules first (`moralCompass.ts`, `doctrineStance.ts`, `householdMood.ts`, `titheEngine.ts`) with unit tests; no engine call-site changes yet.
2. Land WS3 engine diffs in this order: `arenaTournamentEngine`/`beastArenaEngine` (isolated), `imperatorTemperament`, `strategyEngine` (suspicion/charges/child burden), `benevolenceEngine` + `diplomacyEngine` (alliance), `infiltrationEngine`/`operativeEngine`.
3. Land WS4 call-site rewrites: `lifeSimEngine` donation, `spouseDynamics`, `familyRelationships`, `viceEngine`, `strategyEngine.bargainWithImperator`.
4. Update the affected tests in the same commits (the list in §3.3).
5. Run `npm run lint` and `npm test`. Optionally run the E2E tier that covers the Polity/Economy flows if a tithe UI change is made.

---

## 5. Open questions / tunables for the player

1. **Donation rate and cap.** Keep the exact 35 DA → +14 (preserves the UI and demo), or lower the rate and add a per-cycle cap? If `faithLevel` feeds anything in WS5, a cap is strongly recommended.
2. **Lethal licence.** Office-only (`imperator`/`torturer`/`executioner`), dominance-only, or either? The brief uses "either" for continuity.
3. **Alliance price floor/ceiling.** The proposed 60-250 DA range and weights are a first pass; tune against the initial `dinarii` economy.
4. **Bribe ceiling/decay.** Should official loyalty cap at 100 and decay each cycle? The plan lists this as an open question; the tithe currently clamps at 100 with no decay.
5. **Ethical debt at high dominance.** Keep the `dominance ≥ 85` exile bypass as an explicit feature, or let the plebs' unrest (public mood/opposition) be the only cost?
6. **Good path viability.** After inversion, a benevolent run loses the alliance discount and lethal unlocks but keeps public trust, faith, and the `_Schuld`-free reputation. Is that the intended "harder, not stopped" good path?

---

## 6. Verification gates

- `npm run lint` — clean.
- `npm test` — green, including the two new files.
- `./node_modules/.bin/tsx --test src/game/ethicsInversion.test.ts src/game/titheEngine.test.ts` — focused run.
- `./node_modules/.bin/tsx --test src/game/arenaTournamentEngine.test.ts src/game/beastArenaEngine.test.ts src/game/imperatorTemperament.test.ts src/game/benevolenceEngine.test.ts src/game/infiltrationEngine.test.ts src/game/operativeEngine.test.ts src/game/authorityLifeEngine.test.ts src/game/polityEngine.test.ts` — edited suites.
- `npm run build` — only if a UI label/type was touched.
- Doctrine fidelity check: every new mechanic comment cites a §. No real-world operational guidance; all content is in-game fiction.
