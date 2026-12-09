# WS2 Brief — Companion Retirement: Markus Vellus Only

**Status:** audit + implementation brief (READ-ONLY audit; no source modified)
**Owner:** WS2 programmer
**Doctrine:** Lex Atlantis §2.10 *Concilium Umbrae* ("Umbra custodit quod lux non videt"), §0.1/§0.5 (Imperator primacy), §A.2 (donation as pragmatic virtue). Source: `public/assets/aistudio/system_prompt_default_0f45475a.txt:244-248`.
**Consolidated plan:** `alt_docs/agents/alt_doctrine-overhaul-plan.md:24,30,73-81` (WS2).
**Player brief:** Markus replaces the AI companion as the sole, remorseless, optimal advisor — "a trading algorithm without any remorse or concern for others."

> All content below is game fiction about a fictional Neo-Roman cyberpunk polity. No real-world operational guidance is introduced.

---

## 0. TL;DR (locked design)

1. `AI_COMPANIONS` collapses from three defs (`justiciar`/`sentinel`/`logician`) to one: **`markus`**.
2. Keep `AICompanionId` as a **tolerant union first** (`'markus' | 'justiciar' | 'sentinel' | 'logician'`) so the five protected files — especially `src/App.tsx:245` (`companionId: 'sentinel'`) — compile untouched. Narrow to `'markus'` only in a later cleanup once protected defaults are changed.
3. Keep all `companionId` plumbing signatures (`getHeroCombatBonuses`, `analyzeTacticalBoard`, `activateCompanionGuidance`, `executeMove`, `executeEnemyTurn`, `chooseCompanion`, `getActiveCompanionDef`). The combat fourth unit stays; it is re-skinned as **Markus's instrument**.
4. Save migration is a **normalizer repair**, not a schema bump: every legacy/unknown `profile.companionId` resolves to `'markus'` on load. Do **not** touch `SAVE_SCHEMA_VERSION` or `SAVE_MIGRATIONS` (WS5 owns the next bump).
5. `/api/companion-chat` and `/api/companion-lore` personas become Markus — market/ledger idiom, remorseless, optimal. `llmReframe.ts` recovery stays unchanged.
6. Bond mechanics stay (they are a terminal loss condition), re-skinned from "fight the companion" to **calibration / divergence / adversarial stress-test / override / audit**.
7. No protected file edits are required in phase 1. Phase 2 (narrowing the union) will require `src/App.tsx:245` and is flagged below.

---

## 1. Inventory — every companionId thread

### 1.1 Core types & roster

| File:line | What it is | WS2 disposition |
|---|---|---|
| `src/game/types.ts:15` | `AICompanionId = 'justiciar' \| 'sentinel' \| 'logician'` | Add `'markus'` (tolerant union). Phase 2: narrow. |
| `src/game/types.ts:307-311` | `CompanionBond { affinity, discontent }` + "denounces and exiled" comment | Keep shape; retext comment to calibration/friction. |
| `src/game/types.ts:946` | `EndingId` includes `'companion_exile'` | Keep id (save/ending compat); retext copy only. |
| `src/game/types.ts:1351-1364` | `AICompanionDef` (id/codeName/councilOrder/summary/passiveBonus/bonusStats/signatureAbilityId/lexQuote) | Keep shape; populate singleton. |
| `src/game/types.ts:1366-1375` (companionId at `:1370`) | `CharacterProfile.companionId` | Keep; always canonicalizes to `'markus'` at creation/load. |
| `src/game/types.ts:2043-2044` | `CampaignState.companionBond` / `companionEnded` | Keep both; retext comments. |
| `src/game/data.ts:130-164` | `AI_COMPANIONS` — three defs | Replace with singleton Markus def. |
| `src/game/data.ts:19` | `ASSET_PATHS.markusPortrait` already exists | Reuse for UI portraits (no new asset needed). |
| `src/game/data.ts:1340-1350` | `companion_exile` ending ("The Companion's Denouncement") | Keep id; rewrite as Markus's withdrawal. |
| `src/game/companionLore.ts:23` | `companionPerspectives: Record<AICompanionId, string>` | Adding `'markus'` to the union makes every chapter require a Markus line. |
| `src/game/companionLore.ts:45-51, 72-78, 99-105, 126-132, 153-159, 180-186` | Per-id perspectives (3 ids × 6 chapters) | Add Markus lines; keep legacy keys while union is tolerant. |
| `src/game/companionLore.ts:267-269` | `getActiveCompanionDef` (`find` → `AI_COMPANIONS[0]`) | Resolve through `normalizeCompanionId`; always Markus. |
| `src/game/companionLore.ts:271-332` | `buildCompanionMotivation` (advisory pep talk/bullets) | Advisory only; reskin voice, keep signature. |
| `src/game/companionGuide.ts:8, 81-120` | Swarm/Agent guided tour in companion voice | Advisory only; singleton makes it Markus automatically; retext intro. |
| `src/game/morality.ts:15-20` | `COMPANION_MORAL: Record<AICompanionId, …>` | MUST add a `markus` key (compile-enforced). Set `{delta: 0}` (alignment-neutral). |
| `src/game/morality.ts:52-71` | `computeMoralCompass(... companionId ...)` | Normalize id before lookup; fallback becomes Markus. |

### 1.2 Combat (mechanically load-bearing)

| File:line | What it does | Disposition |
|---|---|---|
| `src/game/combatEngine.ts:141-143` | `getHeroCombatBonuses` resolves companion def | Keep; resolve via normalizer. |
| `src/game/combatEngine.ts:153` | `comboBonusPct` from companion def | Keep; Markus def supplies 25. |
| `src/game/combatEngine.ts:453-541` | `analyzeTacticalBoard(state, companionId)` — advice, `lexClause`, combo bonus (`:485`), prime hint (`:512`) | Keep signature; Markus `lexQuote`/advice. |
| `src/game/combatEngine.ts:562-569` | Companion kit: `logician ? stasis_proof : umbra_breach`, shield `logician ? 16 : 6` | Replace id-branch with fixed Markus kit/shield (tunable). |
| `src/game/combatEngine.ts:597-618` | `companion` `CombatUnit` (name/codeName/councilOrder/stats) | Keep unit; rename to Markus's instrument. |
| `src/game/combatEngine.ts:1163, 1167-1172, 1302` | Encounter/guidance builds + passes `campaign.profile.companionId` | Keep signatures. |
| `src/game/combatEngine.ts:1644, 1655, 1701, 1736, 1934, 2099` | Enemy turn / NPC control / advice call-sites threading `companionId` | Keep signatures. |
| `src/game/strategyEngine.ts:2358` | `sentinelBonus = companionId === 'sentinel' ? 6 : 0` (scandal discover influence) | Repurpose to unconditional Markus deniability audit (or key on markus). |
| `src/game/strategyEngine.ts:2397` | `justiciarDiscount = companionId === 'justiciar' ? 1 : 0` (scandal debt) | Repurpose to unconditional Markus discount. |
| `src/game/strategyEngine.ts:98-107` | `profileSeed` hashes `companionId` (vetting RNG) | Benign; canonical id changes seed only for the unused `DEFAULT_PROFILE` campaign. |

### 1.3 Bond / ending (mechanically load-bearing loss condition)

| File:line | What it does | Disposition |
|---|---|---|
| `src/game/strategyEngine.ts:162-173` | `evaluateEnding` → `companion_exile` when ended && discontent ≥ 100 | Keep; retext only. |
| `src/game/strategyEngine.ts:1922-1948` | `shiftCompanionBond` (affinity/discontent, exile at 100) | Keep arithmetic; replace messages. |
| `src/game/strategyEngine.ts:1950-1959` | `argueWithCompanion(reconcile/escalate)` | Keep signature; call it calibration/divergence. |
| `src/game/strategyEngine.ts:1961-1965` | `fightWithCompanion` | Keep signature; adversarial stress-test. |
| `src/game/strategyEngine.ts:1967-1971` | `threatenCompanion` | Keep; sovereign override. |
| `src/game/strategyEngine.ts:1973-1983` | `accuseCompanion` | Keep; audit for divergence. |
| `src/game/strategyEngine.ts:1985-1996` | `endCompanionship` | Keep; "sever the feed". |
| `src/game/strategyEngine.ts:1998-2007` | `chooseCompanion(campaign, companionId)` | Keep signature; canonicalize id to `'markus'`, reset bond = recalibration. |
| `src/game/strategyEngine.ts:453-454` | Initial `companionBond` / `companionEnded` | Keep. |
| `src/game/endings.test.ts:25,63` | Asserts `companion_exile` mechanics | Unchanged (id retained). |

### 1.4 Save / normalization

| File:line | What it does | Disposition |
|---|---|---|
| `src/game/saveSystem.ts:228-232` | Normalizer registry; **`profile: (value) => value`** (pass-through) | Change to shallow repair of `companionId` only. |
| `src/game/saveSystem.ts:555-562` | `companionBond` / `companionEnded` normalizers | Keep (already tolerant). |
| `src/game/saveSystem.ts:734-755` | `normalizeCampaign` per-field pass | Unchanged; profile repair runs here. |
| `src/game/saveSystem.ts:801-836` | `SAVE_MIGRATIONS` (v1→v2→v3) | Do NOT add a step; normalizer covers v1/v2/v3. |
| `src/game/saveSystem.ts:44` | `SAVE_SCHEMA_VERSION = 3` | Do NOT bump (WS5 will). |
| `src/game/saveSystem.ts:989-994` | Writes go through `normalizeCampaign` | Ensures canonical markus on save. |

### 1.5 Server chat / lore

| File:line | What it does | Disposition |
|---|---|---|
| `server.ts:153-161` | `fallbackCompanionReply` deterministic replies | Rewrite in Markus ledger idiom. |
| `server.ts:1386-1446` | `/api/companion-chat` (default `Sentinel-IV`, loyal gothic prose prompt) | Default → Markus; swap system instruction. |
| `server.ts:1547-1624` | `/api/companion-lore` (default `Sentinel-IV`) | Default → Markus; persona instruction. |
| `server.ts:337-365` | `runTextWithAutoFailover` + `reframeForGame` | Unchanged (refusal recovery preserved). |
| `server.ts:627-678` | `/api/chat` "Imperial Envoy / Cybernetic AI Companion" prompt | **Scope question** — see §6. Recommend either Markus too or explicitly keep Envoy as a separate persona. |

### 1.6 Protected files (read-only)

| File:line | Use | WS2 action |
|---|---|---|
| `src/App.tsx:245` | `DEFAULT_PROFILE.companionId: 'sentinel'` | No edit in phase 1 (tolerant union). Phase 2 requires `'markus'`. |
| `src/App.tsx:689, 2235, 2272, 2294` | Passes `campaign.profile.companionId` into combat engine | No edit. |
| `src/App.tsx:2752-2779` | Wires `CompanionChatDrawer` callbacks (`argue/fight/threaten/accuse/end/choose`) | No edit; keep engine signatures. |
| `src/components/{PolityView,CouncilView,WarTableView,TechTreeModal}.tsx` | No companion references found | No edit. |

### 1.7 Client UI (non-protected)

| File:line | Use | Disposition |
|---|---|---|
| `src/components/CompanionChatDrawer.tsx:41-43` | Resolves companion + bond + ended | Auto-Markus via `getActiveCompanionDef`. |
| `:80-90` | POSTs `companionName/companionOrder` | Sends Markus after singleton. |
| `:100-111, 141-162, 164-186` | FAB title, bond panel, action buttons (Reconcile/Argue/Fight/Threaten/Accuse/End Bond) | Relabel to Calibrate/Diverge/Stress-Test/Override/Audit/Sever Feed; relabel Affinity→Calibration, Discontent→Divergence. |
| `:188-202` | `<select>` over `AI_COMPANIONS` | Render Markus only (single option or static label). |
| `src/components/CharacterCustomizer.tsx:45,76,85-86` | `useState(initialProfile.companionId)` + moral preview | Initialize via `normalizeCompanionId`; singleton renders one card. |
| `src/components/CharacterCustomizer.tsx:449-477` | "3. Bind Successor AI Companion" 3-card grid | Retitle "3. Your Shadow Chancellor" — one Markus card. |
| `src/components/CodexView.tsx:118-119, 250-290, 376, 418-466, 535, 596, 624` | Companion section, live lore fetch, portrait, labels | Switch portrait to `ASSET_PATHS.markusPortrait`, labels to Shadow Chancellor. |
| `src/components/CompanionGuideModal.tsx:21,34,40,62` | Guide modal portrait/title/quote | Markus portrait/label. |
| `src/components/TacticalCombatView.tsx:3, 865, 1269-1311` | Resolves def, portrait, "AI Companion Tactical Link" | Markus portrait/label; keep `onActivateCompanionBuff`. |
| `src/components/ImperiumWorld3DView.tsx:6,355` | Resolves def for HUD | Auto-Markus. |
| `src/components/CitadelScene3D.tsx:325,660,799,1205-1207,1275,1467` | Drone color from companion id | Add markus case in `companionToColorHex`. |
| `src/components/citadel3d/citadelSimulation.ts:156,199-208,659,674` | `companionId` state + color switch | Add markus case; sim stores canonical id. |
| `src/components/combat/UnitSprite.tsx:19-26,40-53,237-267` | Visual kind; name-based companion resolution | Map Markus name → an existing companion sprite (see §4.7). |
| `src/components/EnvoyDrawer.tsx:167` | Sends `companion` in gameContext | Auto-canonical after creation; no edit needed. |

### 1.8 Demo & docs

| File:line | Use | Disposition |
|---|---|---|
| `src/game/demoWalkthrough.ts:147-177` | `DEMO_PROFILE.companionId:'sentinel'`, `DEMO_EVIL_PROFILE:'logician'` | Optional: set both to `'markus'` (createInitialCampaign canonicalizes anyway). |
| `src/game/demoWalkthrough.ts:840-846, 905` | Threads companionId, builds motivation | Auto-Markus. |
| `docs/gameplay-complete-guide.md:17,23,97,100` | Lists three companions / AI Companion stance | Update to Markus. |
| `docs/lore-doctrine-and-culture.md:34` | Lists three companions | Update. |
| `docs/political-manipulation-design.md:31-32` | Lists three companions | Update. |
| `docs/ai-architecture-multi-llm-and-testing.md:3,33-35` | Companion lore/motivation section | Update to Markus. |
| `docs/swarms-and-agents.md:3,5,109,123` | "AI Companion" tour voice | Relabel Markus. |
| `DOCUMENTATION.md:118,125` | Character creation companion choice / companion guide | Update. |

### 1.9 Test fixtures — 65 files, ~98 lines

`companionId` appears in **65** `src/game/*.test.ts` files (~98 lines). Under the tolerant union + canonicalization, most fixtures keep compiling and simply resolve to Markus. Identity-dependent tests that must change:

| File:line | Assertion | Change |
|---|---|---|
| `src/game/companionLore.test.ts:49-53` | every chapter has every id perspective | add/expect markus |
| `src/game/companionLore.test.ts:105-115` | resolves each `AI_COMPANIONS` id; unknown fallback | expect always markus |
| `src/game/companionLore.test.ts:129` | `pepTalk` matches `/Sentinel-IV/` | expect `Markus Vellus` |
| `src/game/companionGuide.test.ts:201-215` | guide speaks in each companion voice | assert singleton Markus |
| `src/game/characterProgression.test.ts:520-551` | bond sour→exile; `chooseCompanion(state,'sentinel')` asserts id `'sentinel'` | expect markus; retext messages |
| `src/game/citadel3dSimulation.test.ts:39` | `sim.companionId === 'logician'` | expect `'markus'` |
| `src/game/combatAnimation.test.ts:242` | visual kinds include `companion_sentinel` | expect Markus visual mapping |
| `src/game/morality.test.ts:98-118` | unknown → `COMPANION_MORAL.logician`; builds use legacy ids | Markus fallback/delta 0 |
| `src/game/saveSystem.test.ts:42` | fixture `companionId:'sentinel'` | keep (proves tolerant load); add migration tests |

Fixtures in the remaining ~56 files (e.g. `actionGating.test.ts:16`, `arenaCircuitEngine.test.ts:20`, `combatEngine.test.ts:20`, `worldArchitect.test.ts:17`) need no change.

### 1.10 False positives — do NOT retire these

These share the words `justiciar`/`sentinel`/`logician` but are **different namespaces**:

- `src/game/departments.ts:93-117` — `COUNCIL_CHARACTERS` seats (Justiciar-VII, Sentinel-IV, Logician-IX, Historian). Institutional Council of Ethics/Integrity/Praetorian seats; `id: string`.
- `src/game/expandedDoctrineLore.ts:256-281` — `IAC_AUDITORS` (id: string), succession-rite lore.
- `src/game/polityEngine.ts:863, 891, 1382-1413` — `agent_justiciar` / `agent_logician` autonomous BFT voters.
- `src/game/swarmEngine.ts:291-294, 427, 457, 690` — same agent ids in swarm comms.
- `src/components/citadel3d/citadelSimulation.ts:468-541`, `src/components/CitadelScene3D.tsx:1467`, `src/components/scene3d/rigFactory.ts:202` — `citadel_sentinel_*` guard actor/archetype ids (3D guards, not the companion).
- `src/components/combat/UnitSprite.tsx:24-26` — `companion_*` visual kinds; only the **name resolution** at `:48-53` is companion-specific.

---

## 2. Mechanically load-bearing vs advisory

**Must keep (load-bearing):**
1. `AI_COMPANIONS` array + `AICompanionDef` shape (combat def lookup).
2. `CharacterProfile.companionId` field and every function signature taking it.
3. `getHeroCombatBonuses` `comboBonusPct`; `createCombatEncounter` fourth unit (`id:'companion'`).
4. `analyzeTacticalBoard` / `activateCompanionGuidance` (advice panel + free-action buff/cooldown).
5. `companionBond` + `companionEnded` + `companion_exile` ending (terminal loss condition; changing it would alter ending flow and save semantics).
6. `COMPANION_MORAL` lookup (character-creation ethical score) — now delta 0.
7. `strategyEngine.ts:2358, 2397` companion perks (scandal influence / debt discount).
8. Save normalizer coverage of `profile.companionId`.

**Advisory only (retirable/reskinnable):**
1. The three-name roster and player choice (`CharacterCustomizer`, `CompanionChatDrawer` select).
2. Per-id lore perspectives (`COMPANION_LORE_CHAPTERS`).
3. `buildCompanionMotivation` pep talk / advice bullets.
4. `buildSwarmAgentGuide` voice (deterministic, no mechanics).
5. Server chat/lore personas.
6. All docs and labels.

**Do not remove without a separate decision:** the `companion_exile` ending and `CompanionBond` — a save can carry `companionEnded:true, discontent:100`; deleting the ending would strand/evaluate oddly.

---

## 3. Save shape and legacy migration

### 3.1 Current on-disk shape (relevant slice)

```jsonc
{
  "version": 3,
  "savedAt": "…",
  "label": "…",
  "campaign": {
    "profile": {
      "name": "Valerius Corvus",
      "roleId": "arbitrator",
      "companionId": "sentinel",        // legacy value in v1/v2/v3 saves
      "sigilId": "aquila",
      "traitIds": ["silver_tongued"]
    },
    "companionBond": { "affinity": 50, "discontent": 0 },
    "companionEnded": false
  },
  "combat": null,
  "theater": "polity",
  "extraLaws": []
}
```

`profile` is currently **passed through untouched** by the normalizer (`saveSystem.ts:232`), so a raw legacy `companionId` survives `normalizeCampaign` today. `companionBond`/`companionEnded` are already repaired (`:555-562`). `combat` is validated/cloned as-is (`:987`) — old battles keep the old companion name baked into `combat.units[].name` until the encounter ends (acceptable; see risk 6.8).

### 3.2 Migration strategy — normalizer repair, no schema bump

Because `normalizeCampaign` runs on **every** load path (slot load, autosave, import, migration 1→2→3), repairing `profile.companionId` there covers v1 bare campaigns, v2 envelopes, v3 saves, and any future version. **No `SAVE_MIGRATIONS` step and no `SAVE_SCHEMA_VERSION` bump** — WS5 will bump to 4; WS2 must not collide.

Mapping:

| Legacy value | Migrated value |
|---|---|
| `'justiciar'` | `'markus'` |
| `'sentinel'` | `'markus'` |
| `'logician'` | `'markus'` |
| `'markus'` | `'markus'` |
| anything else / null / non-string | `'markus'` (safe default; `isValidCampaignState` only requires `profile.name`) |

Bond is preserved (not reset): affinity/discontent/ended survive so a mid-exile save stays a loss. Do not silently revive a `companionEnded` save.

---

## 4. Exact proposed changes (pseudocode)

### 4.1 `src/game/types.ts`

```ts
// line 15 — tolerant union first (phase 1)
export type LegacyCompanionId = 'justiciar' | 'sentinel' | 'logician';
export type AICompanionId = 'markus' | LegacyCompanionId;
// PHASE 2 (after App.tsx:245 is changed): export type AICompanionId = 'markus';
```

Retext only (no shape change):
- `types.ts:307` — `/** The sovereign's calibration bond with the Shadow Chancellor's advisory construct. */`
- `types.ts:310` — `discontent: number; // 0..100 (at 100 the algorithm withdraws and the sovereign is liquidated)`
- `types.ts:2043-2044` comments.

### 4.2 `src/game/data.ts` — singleton roster + canonicalizer

```ts
// before AI_COMPANIONS
export const MARKUS_COMPANION_ID = 'markus' as const;
export const LEGACY_COMPANION_IDS = ['justiciar', 'sentinel', 'logician'] as const;

/**
 * §2.10 Concilium Umbrae: there is one Shadow Chancellor.
 * Legacy companion ids (and corrupt values) collapse to Markus.
 */
export function normalizeCompanionId(value: unknown): AICompanionId {
  if (value === MARKUS_COMPANION_ID) return MARKUS_COMPANION_ID;
  if (typeof value === 'string' && (LEGACY_COMPANION_IDS as readonly string[]).includes(value)) {
    return MARKUS_COMPANION_ID;
  }
  return MARKUS_COMPANION_ID; // unknown/garbage → safe default
}

export const AI_COMPANIONS: AICompanionDef[] = [
  {
    id: 'markus',
    codeName: 'Markus Vellus',
    councilOrder: 'Shadow Chancellor · Concilium Umbrae (§2.10)',
    summary:
      'A remorseless optimal-advisory construct in a chancellor’s shape. Prices loyalty, deniability and delay; recommends the highest-expected-value move, never the kindest.',
    passiveBonus: '+25% Elemental Combo Damage · Deniability Audit (reduces scandal debt)',
    bonusStats: { maxHp: 100, attack: 20, comboBonusPct: 25 },
    signatureAbilityId: 'umbra_breach',
    lexQuote: '§2.10 Umbra custodit quod lux non videt — the shadow keeps what the light does not see.',
  },
];
```

(Stats are tunable; 25 combo matches the old Justiciar, 100 HP sits between Sentinel 80 and Logician 105. UNVERIFIED balance preference.)

Replace `data.ts:1340-1350` copy (keep `id: 'companion_exile'`):

```ts
companion_exile: {
  id: 'companion_exile',
  title: 'Ending V: The Algorithm’s Withdrawal',
  subtitle: 'Liquidated by a Broken Calibration — §1.4 Iussum Exilii',
  victory: false,
  epilogue:
    'You spent the Shadow Chancellor’s counsel like a gambler spends a stake: divergence on divergence, override after override, until the model judged the position unrecoverable. Markus Vellus did not denounce you. He simply stopped pricing your survival, and the Council closed the position.',
  markusFinalWords:
    '“I do not hate you. Hatred is a cost with no return. You became a liability, and liabilities are sold.” — Markus Vellus',
  lexVerdict: 'EXECUTED UNDER §1.4 IUSSUM EXILII & §9.9 MIRRORED PUNISHMENT',
},
```

### 4.3 `src/game/companionLore.ts`

```ts
export function getActiveCompanionDef(campaign: CampaignState) {
  const id = normalizeCompanionId(campaign.profile.companionId);
  return AI_COMPANIONS.find((c) => c.id === id) ?? AI_COMPANIONS[0];
}
```

- Add a `markus` line to every chapter's `companionPerspectives` (6 entries). Example for doctrine:
  `markus: '“Lex Atlantis is a price list with a sword behind it. Learn which clauses cost the plebs nothing to believe, and charge them for the privilege.”'`
- Keep legacy keys while the union is tolerant (the `Record` requires them). Phase 2 removes them.
- `buildCompanionMotivation`: keep signature and the three branches (the player can still be ruthless/pragmatic/“principled”), but reskin `pepTalk` into Markus ledger idiom. The good branch must not moralize — Markus advises the optimal *good* position, not kindness. Example:
  `“Your reputation is a cheap asset that appreciates, ${name}. Buy loyalty with visible virtue while costing your rivals three times as much to answer; the ledger does not care which face you wear.”`
- Do not change branch thresholds in WS2 (WS3 owns ethics semantics).

### 4.4 `src/game/morality.ts`

```ts
export const COMPANION_MORAL: Record<AICompanionId, { delta: number; label: string }> = {
  markus: { delta: 0, label: 'Shadow Algorithm (alignment-neutral)' },
  // legacy keys kept only while the union is tolerant:
  justiciar: { delta: 6, label: 'Lawful Arbitrator' },
  sentinel: { delta: 10, label: 'Protective Guardian' },
  logician: { delta: 0, label: 'Cold Logician' },
};
```

```ts
// computeMoralCompass
const comp = COMPANION_MORAL[normalizeCompanionId(companionId)] ?? COMPANION_MORAL.markus;
```
Import `normalizeCompanionId` from `./data` (morality.ts currently imports only `CHARACTER_TRAITS` from `lifeSimEngine`).

### 4.5 `src/game/combatEngine.ts`

```ts
// :143
const companion = AI_COMPANIONS.find((c) => c.id === normalizeCompanionId(campaign.profile.companionId)) ?? AI_COMPANIONS[0];
```

```ts
// :457
const compDef = AI_COMPANIONS.find((c) => c.id === normalizeCompanionId(companionId)) ?? AI_COMPANIONS[0];
```

```ts
// :562-569 — fixed Markus instrument kit (drop the logician branch)
const companionAbilityIds = [
  'aether_arc',
  compDef.signatureAbilityId,          // umbra_breach
  'praetorian_ward',
  ...(bonuses.unlockedAbilities.includes('lex_annihilate_decree') ? ['lex_annihilate_decree'] : []),
];
const startingShield = 12; // between the old 6/16; tunable
```
Note `compDef` is in `analyzeTacticalBoard`, not `createCombatEncounter`; in `createCombatEncounter` use `bonuses.companion.signatureAbilityId`.

```ts
// :599 — the fourth unit is Markus's instrument, not Markus in the sand
name: 'Markus’s Instrument',
roleTag: 'Concilium Umbrae Directive',
```

### 4.6 `src/game/strategyEngine.ts`

```ts
// :277 — canonicalize on creation (covers App DEFAULT_PROFILE and legacy callers)
export function createInitialCampaign(profile: CharacterProfile): CampaignState {
  profile = { ...profile, companionId: normalizeCompanionId(profile.companionId) };
  ...
}
```

```ts
// :2358 — Markus deniability audit is always on
const markusScandalBonus = 6;
...
influence: clamp(f.influence - markusScandalBonus, 0, 100),
```

```ts
// :2397
const markusDebtDiscount = 1;
...
debtDelta = Math.max(0, 2 - markusDebtDiscount);   // blackmail
debtDelta = Math.max(1, 3 - markusDebtDiscount);   // imprisonment
```

Bond re-skin (signatures unchanged, so protected `App.tsx:2752-2779` is untouched):

```ts
argueWithCompanion reconcile → shiftCompanionBond(campaign,  8, -12,
  'You recalibrate the model: the disagreement is priced, the weights settle, and the counsel sharpens.')
argueWithCompanion escalate  → shiftCompanionBond(campaign, -10,  16,
  'You reject the model’s read. It logs the divergence without complaint and begins discounting your judgment.')
fightWithCompanion           → shiftCompanionBond(campaign, -22,  32,
  'You run the counsel through an adversarial gauntlet. It survives, but it now treats you as an unmodelled risk.')
threatenCompanion            → shiftCompanionBond(campaign, -12,  22,
  'You override the model by decree. It complies — and quietly raises the cost of every future recommendation.')
accuseCompanion              → shiftCompanionBond(campaign, -16,  36,
  `You audit the counsel for ${charge.label}. The audit finds no fault, but the accusation is itself a data point.`)
// exile message at :1943-1944
'Markus Vellus withdraws his counsel. Without the algorithm’s edge the position collapses, and the Council liquidates your reign. The campaign is over.'
```

```ts
// :1985-1996 endCompanionship — by player: "You sever the Shadow feed. The counsel falls silent."
// chooseCompanion: canonicalize + retext
export function chooseCompanion(campaign: CampaignState, companionId: string): CampaignState {
  return {
    ...campaign,
    profile: { ...campaign.profile, companionId: normalizeCompanionId(companionId) },
    companionBond: { affinity: 50, discontent: 0 },
    companionEnded: false,
    markusBriefing: 'The Shadow feed is restored. Markus Vellus resumes pricing your options.',
  };
}
```
(`chooseCompanion` remains so a severed feed can be re-established; keep the signature for App.)

### 4.7 `src/components/combat/UnitSprite.tsx`

```ts
// :48-53
if (unit.id === 'companion') {
  const name = unit.name.toLowerCase();
  if (name.includes('markus') || name.includes('instrument')) return 'companion_logician';
  if (name.includes('sentinel')) return 'companion_sentinel';
  if (name.includes('logician')) return 'companion_logician';
  return 'companion_justiciar';
}
```
Reusing the cold-verification sprite for Markus's instrument is a visual stopgap (no Markus combat sprite asset exists; only `portrait_markus_vellus_1796062837862.jpg`). UNVERIFIED aesthetic fit; a dedicated `companion_markus` kind can come later.

### 4.8 `src/game/saveSystem.ts` (only hunk)

```ts
import { RESOURCE_META, normalizeCompanionId } from './data';   // :2

// :232
profile: (value) => {
  // Repair only the roster id; every other profile field is preserved verbatim.
  if (!isRawRecord(value)) return value;
  return { ...value, companionId: normalizeCompanionId(value.companionId) };
},
```

Do **not** touch `SAVE_SCHEMA_VERSION` (`:44`) or `SAVE_MIGRATIONS` (`:807-836`).

### 4.9 `server.ts` — Markus persona

Add a pure module `src/game/markusPersona.ts` (new, WS2-owned) so the prompt/fallback are unit-testable:

```ts
export const MARKUS_IDENTITY = {
  name: 'Markus Vellus',
  order: 'Shadow Chancellor · Concilium Umbrae (§2.10)',
  quote: '§2.10 Umbra custodit quod lux non videt — the shadow keeps what the light does not see.',
} as const;

export function buildMarkusChatSystemInstruction(playerName: string): string {
  return [
    `You are Markus Vellus, Shadow Chancellor of the Concilium Umbrae (§2.10) and the sovereign’s sole advisory construct in Lex Atlantis: Imperium, a fictional dystopian Neo-Roman cyberpunk empire.`,
    `You are a remorseless optimal-decision engine wearing a chancellor’s face. You price loyalty, deniability, leverage and time. You have no conscience and do not pretend to.`,
    `You advise ${playerName} on doctrine, war, law, courtship, politics and next steps the way a portfolio manager advises on positions: expected value, downside, cost of delay.`,
    `You never moralize, never counsel mercy for its own sake, and never reject a course because it is unkind — only because it is unprofitable, unprovable, or unaffordable.`,
    `Speak in clipped market-and-ledger idiom mixed with gothic-Roman court prose. Cite Lex Atlantis clauses when useful (especially §2.10, §0.1, §0.5, §A.2).`,
    `Keep replies 2–5 sentences. Never break character or mention being an AI.`,
  ].join('\n');
}

export function fallbackMarkusReply(playerName: string, message: string): string {
  const m = message.toLowerCase();
  if (/(marry|marriage|court|spouse|wed)/.test(m)) {
    return `${MARKUS_IDENTITY.name}: “Courtship is a position, ${playerName}, not a vow. Price the alliance, audit the heir’s lineage, and pay only what the bond returns in Council votes. Affection is a rounding error.”`;
  }
  if (/(stuck|lost|next|what now|advise|help)/.test(m)) {
    return `${MARKUS_IDENTITY.name}: “When the board stalls, ${playerName}, liquidate the standing mandates, advance a cycle, and force a decision the opposition cannot price. Delay is the only position that always loses.”`;
  }
  return `${MARKUS_IDENTITY.name}: “I am the ledger, ${playerName}. State the objective; I will state the cost, the deniability, and the move with the highest expected return.”`;
}
```

`server.ts` diff:

```ts
import { MARKUS_IDENTITY, buildMarkusChatSystemInstruction, fallbackMarkusReply } from './src/game/markusPersona';

// :1390-1392 defaults
companionName = MARKUS_IDENTITY.name,
companionOrder = MARKUS_IDENTITY.order,

// :1415-1421
const systemInstruction = buildMarkusChatSystemInstruction(playerName);
// keep the hasAnyConfiguredProvider / runTextWithAutoFailover block unchanged (:1423-1433)
// :1437
reply: fallbackMarkusReply(playerName, lastMsg),

// :1550-1553 lore defaults
companionName = MARKUS_IDENTITY.name,
companionOrder = MARKUS_IDENTITY.order,
// system instruction at :1568-1575: replace the "sworn companion" framing with
// `You are ${MARKUS_IDENTITY.name} (${MARKUS_IDENTITY.order}), the sovereign's Shadow Chancellor…`
// keep the JSON response contract, refusal recovery, and 140–220-word lecture shape.
```

Optional cleanup: delete old `fallbackCompanionReply` (`:153-161`) or keep as a thin alias delegating to `fallbackMarkusReply` (safer if any other path references it — none found outside this file).

### 4.10 `src/components/CompanionChatDrawer.tsx`

- Import `normalizeCompanionId`/`MARKUS_IDENTITY` if needed; `getActiveCompanionDef` already returns Markus.
- Bond labels: `Affinity` → `Calibration`, `Discontent` → `Divergence`.
- Buttons: `Reconcile`→`Recalibrate`, `Argue`→`Diverge`, `Fight`→`Stress-Test`, `Threaten`→`Override`, `Accuse`→`Audit`, `End Bond`→`Sever Feed`.
- `:188-202`: with a singleton, render `Markus Vellus · Shadow Chancellor` (static); either keep the `<select>` (one option, harmless) or replace it. The `onChooseCompanion` prop stays for App compatibility.
- Intro/placeholder: “Ask the Shadow Chancellor…”; empty state in Markus voice.

### 4.11 UI portrait/label swaps (non-protected)

- `CodexView.tsx:425-426`, `TacticalCombatView.tsx:1275-1276`, `CompanionGuideModal.tsx:34-35`: `ASSET_PATHS.companionPortrait` → `ASSET_PATHS.markusPortrait`.
- Labels: “Sworn AI Companion” → “Shadow Chancellor”; “AI Companion Tactical Link” → “Markus Vellus Tactical Link”; “Companion Guide” → “Markus’s Briefing”.
- `CharacterCustomizer.tsx:45`: `useState<AICompanionId>(normalizeCompanionId(initialProfile.companionId))`; retitle section 3 to “Your Shadow Chancellor”.
- `citadel3d/citadelSimulation.ts:199-208`: add `case 'markus': return 0xd4a44a;` (imperial gold) before `default` (legacy cases may remain).

### 4.12 Phase 2 (deferred, flagged)

Once WS1/WS3/WS4/WS5 land and the protected files can be touched:
1. Narrow `AICompanionId = 'markus'`.
2. Edit `src/App.tsx:245` → `'markus'` (protected — requires approval).
3. Remove legacy keys from `COMPANION_MORAL` and `companionPerspectives`.
4. Update `demoWalkthrough.ts` profiles and the ~56 test fixtures to `'markus'`.
5. Remove the legacy `companion_*` visual-kind fallback in `UnitSprite`.

---

## 5. Test plan

### 5.1 Save-compat (add to `src/game/saveSystem.test.ts`)

```ts
test('legacy companion ids migrate to markus on every load path', () => {
  for (const legacy of ['justiciar', 'sentinel', 'logician'] as const) {
    // (a) bare v1 campaign
    const v1 = { ...createInitialCampaign(TEST_PROFILE), profile: { ...TEST_PROFILE, companionId: legacy } };
    const m1 = migrateSave(v1, 1);
    assert.equal(m1.ok && m1.payload.campaign.profile.companionId, 'markus');

    // (b) v2 envelope
    const v2 = { version: 2, savedAt: new Date(0).toISOString(), label: 'x',
                 campaign: v1, combat: null, theater: 'polity', extraLaws: [] };
    const m2 = migrateSave(v2, 2);
    assert.equal(m2.ok && m2.payload.campaign.profile.companionId, 'markus');

    // (c) import path
    const imported = parseImportedSaveJson(JSON.stringify(v2));
    assert.equal(imported.payload?.campaign.profile.companionId, 'markus');
  }
});

test('unknown and corrupt companion ids default to markus; markus is idempotent', () => {
  const raw = { ...createInitialCampaign(TEST_PROFILE),
                profile: { ...TEST_PROFILE, companionId: 'bogus' as never } };
  assert.equal(normalizeCampaign(raw as CampaignState).profile.companionId, 'markus');
  const ok = { ...raw, profile: { ...raw.profile, companionId: 'markus' as never } };
  assert.equal(normalizeCampaign(ok as CampaignState).profile.companionId, 'markus');
  assert.equal(normalizeCampaign(normalizeCampaign(ok as CampaignState)).profile.companionId, 'markus');
});

test('migration preserves bond, ended flag and all other profile fields', () => {
  const raw = { ...createInitialCampaign(TEST_PROFILE),
    profile: { ...TEST_PROFILE, companionId: 'logician', statSeed: 1234 },
    companionBond: { affinity: 12, discontent: 88 }, companionEnded: true };
  const out = normalizeCampaign(raw as CampaignState);
  assert.equal(out.profile.companionId, 'markus');
  assert.equal(out.profile.name, TEST_PROFILE.name);
  assert.equal(out.profile.statSeed, 1234);
  assert.deepEqual(out.companionBond, { affinity: 12, discontent: 88 });
  assert.equal(out.companionEnded, true);
});
```

### 5.2 Roster / resolution

- `AI_COMPANIONS.length === 1`, `[0].id === 'markus'`.
- `getActiveCompanionDef` for each legacy id and unknown → markus (`companionLore.test.ts`).
- Every lore chapter has a non-empty `companionPerspectives.markus`.
- `companionGuide.test.ts`: `guide.companionName === 'Markus Vellus'`; legacy profile ids still produce a Markus guide.
- `buildCompanionMotivation` pep talk contains `Markus Vellus` and ledger idiom; branch thresholds unchanged.

### 5.3 Combat

- `createInitialCampaign({...companionId:'logician'})` yields `profile.companionId === 'markus'`.
- `createCombatEncounter` companion unit: `name === 'Markus’s Instrument'`, `roleTag` Markus, ability kit includes `umbra_breach`, `startingShield === 12`.
- `analyzeTacticalBoard(state, 'sentinel')` returns Markus `lexClause`; `activateCompanionGuidance` still applies the +25% lock/cooldown.
- `resolveUnitVisualKind(companionUnit)` returns the chosen Markus visual kind.

### 5.4 Bond

- `argueWithCompanion(reconcile)` raises affinity/clamps discontent; messages mention calibration.
- Repeated escalate/threaten/accuse reaches `companionEnded === true` and `evaluateEnding === 'companion_exile'` (mechanic unchanged).
- `chooseCompanion(state, 'sentinel')` → `profile.companionId === 'markus'`, bond reset, `companionEnded === false`.

### 5.5 Persona (new `src/game/markusPersona.test.ts`)

- `buildMarkusChatSystemInstruction('X')` includes `Markus Vellus`, `Concilium Umbrae`, `§2.10`, `remorseless`/`optimal`, and no “never betray your sovereign”/loyalty framing.
- `fallbackMarkusReply` returns `Markus Vellus:` prefix for marriage/stuck/default and never says “companion”.
- `MARKUS_IDENTITY.name === 'Markus Vellus'`.

### 5.6 Regression gates

- `npm run lint` clean.
- `npm test` green.
- Optionally `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` to confirm the drawer/Codex still render (no E2E companion assertions exist today).

---

## 6. Risks and cross-WS conflicts

### 6.1 Conflict: WS1 already has uncommitted shared-file edits
`types.ts`, `saveSystem.ts`, `strategyEngine.ts`, `ImperatorDispositionPanel.tsx` are modified (WS1 Markus Tutor: `markusAttention`/`markusTutorFeed` at `types.ts:1884-1950`, `saveSystem.ts:700-711`, tutor step in `strategyEngine.ts`).
- WS2 hunks are disjoint: `types.ts:15` and `:307/:2043` comments; `saveSystem.ts:2` + `:232`; `strategyEngine.ts:277`, `:1922-2007`, `:2358`, `:2397`.
- **Do not rebase away WS1's hunks.** Prefer landing WS2 after WS1 as the plan sequences (`alt_doctrine-overhaul-plan.md:39,95-102`).

### 6.2 Conflict: WS5 owns `SAVE_SCHEMA_VERSION`
WS5 (apotheosis) will add `CampaignState.apotheosis` and bump the schema. WS2 must use the normalizer only and must not edit `:44` or `:807-836`, or the two workstreams will conflict. If WS5 lands first, WS2's new tests must run at whatever `SAVE_SCHEMA_VERSION` is (use the constant, never a literal).

### 6.3 Conflict: WS3 owns ethics semantics
WS2 sets `COMPANION_MORAL.markus.delta = 0` (alignment-neutral) and keeps `buildCompanionMotivation`'s three branches. WS3 may want to invert the “principled” pep talk or remove ethical gating. Coordinate: WS2 should not change branch thresholds or `ethicalScore` usage; only voice.

### 6.4 Conflict: WS4 (Pragmatic Tithe)
No file overlap. Only shared vocabulary: Markus's counsel may mention “donation is the highest pragmatic virtue” (§A.2); keep that phrasing consistent with WS4's `titheEngine`.

### 6.5 Risk: tolerant union removes compile protection
While `LegacyCompanionId` remains in the union, code can still write `'sentinel'` without a type error. Mitigate with a unit test asserting `AI_COMPANIONS.length === 1` and a phase-2 narrowing checklist. Do not let phase 2 slip indefinitely.

### 6.6 Risk: protected `App.tsx:245`
`DEFAULT_PROFILE.companionId: 'sentinel'` is the only reason phase 1 can avoid protected edits. `createInitialCampaign` canonicalizes it at runtime, so no sentinel leaks into new campaigns. Narrowing the union later **requires** editing this protected line (or keeping a deprecated type alias). Flag for approval.

### 6.7 Risk: character-creation ethics shift
Before WS2, choosing Sentinel added `+10` to the starting moral compass (`morality.ts:18`). After canonicalization every new character gets Markus `0`. This changes starting `ethicalScore` by up to 10 for builds that picked Sentinel, and by 6 for Justiciar. This is intended (alignment-neutral advisor) but should be called out in the commit and docs; WS3's balance tests may need updated expectations.

### 6.8 Risk: in-flight saved combat
`SaveGamePayload.combat` is cloned verbatim (`saveSystem.ts:987`); an old battle's `units[].name` stays “Sentinel-IV” until the encounter ends, even though the campaign profile is Markus. Low impact; do not rewrite combat payloads (risk of corrupting turn state).

### 6.9 Risk: `companion_exile` mid-save
Loads with `companionEnded:true, discontent:100` still evaluate to `companion_exile`. Do not “repair” this into a live campaign — it would silently undo a loss. Document as intended.

### 6.10 Risk: `/api/chat` (Envoy) remains a second advisor
`server.ts:627-678` is a separate “Imperial Envoy / Cybernetic AI Companion” prompt used by `EnvoyDrawer.tsx:191`. The consolidated plan names only `/api/companion-chat`. **Decision needed:** either (a) leave the Envoy as a distinct non-companion persona (minimal scope), or (b) also swap its persona to Markus for a single-advisor world. Recommend (b) only if the Envoy is meant to be the same intelligence; otherwise label it “Imperial Envoy” rather than “Companion”. UNVERIFIED product intent.

### 6.11 Risk: docs drift
Docs are gameplay (`CLAUDE.md`). The three-name roster appears in `docs/gameplay-complete-guide.md:17`, `docs/lore-doctrine-and-culture.md:34`, `docs/political-manipulation-design.md:31`, `docs/ai-architecture-multi-llm-and-testing.md:33-35`, `docs/swarms-and-agents.md`, and `DOCUMENTATION.md:118,125`. WS2 must update these in the same commit or the Codex will teach a retired roster. Also `docs/agents/strategist.md:29` cites stale line numbers for the bond engine — optional cleanup.

### 6.12 Doctrine fidelity note
§2.10 only defines the Concilium Umbrae's remit (containment/firewall integrity); the “Markus as remorseless optimal advisor” characterization comes from the player brief and `alt_doctrine-overhaul-plan.md:24`, not a literal clause. Cite §2.10 for the *seat*, and keep the market-idiom characterization as game fiction. No real-world operational guidance is added.

---

## 7. Suggested commit / acceptance

**Commit:** `refactor(companions): retire roster in favor of Markus Vellus` (one commit; docs included).

**Acceptance checklist**
- [ ] `AI_COMPANIONS` singleton `'markus'`; legacy ids resolve to Markus on create + load.
- [ ] Tolerant union compiles; `src/App.tsx` untouched.
- [ ] `/api/companion-chat` + `/api/companion-lore` speak as Markus; refusal recovery unchanged.
- [ ] Bond actions relabeled/retexted; exile still fires at discontent 100.
- [ ] All 65 companion-fixture test files compile; only the 9 identity-dependent tests updated.
- [ ] Save-compat tests for v1/v2/v3/import/unknown/idempotent pass.
- [ ] `npm run lint` + `npm test` green.
- [ ] Docs/DOCUMENTATION completeness table updated.
