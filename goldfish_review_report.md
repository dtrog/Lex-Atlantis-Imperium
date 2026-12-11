# Goldfish Annotated Review Report

**Target:** 13-document Codex corpus (`DOCUMENTATION.md` + `docs/*.md`, excluding `docs/agents/`) — full file each.
**Round:** 1 · **Reviewers:** 9/9 Goldfish completed (comprehension, structural, zoom-out, design, inventive-catalyst, style, implementation-readiness, codebase-details A & B).
**Status: resolved** — auto-accept applied: 4 Blockers fixed, 24 Majors fixed, ~30 grouped nits fixed; 1 nit contested (stale — wave 2 had already landed the Aether Coil engine gate); structural-renumbering suggestions declined by user choice (recorded, no edits). All PROPOSE FIX edits are applied in the corpus; a numeric-parity guard was added to `docs.test.ts`. Verification: 819/819 unit tests (incl. docs contract), `tsc` clean, `git diff --check` clean.

Raw findings with stable IDs are recorded per reviewer (`<reviewer>-1-<n>`); duplicates are merged here. Every Blocker/Major was re-verified against the current tree (post wave-2 commits 3ac741f/4ef6b42/d0ddc22) by the Elephant before being listed. One reviewer nit was found stale and is contested below.

## Prioritized Findings & AI Suggestions

### 🔴 Blockers

#### Issue 1 [`design-critic`] — Severity: Blocker
- **Affected Scope:** `docs/gameplay-complete-guide.md` §VII (240–264), `docs/zersetzung-and-propaganda.md` §VI (185–214) — the two combat-owning docs.
- **Discrepancy:** The core AP combat economy is undocumented: damage formula `raw = ability.baseDamage + round(attacker.attack × 0.45)` with mitigation `max(4, raw − armor)` (`combatEngine.ts:294–307`), per-unit AP budgets (hero 4 / companion 2 / enemy 2; per-ability `apCost` at `combatEngine.ts:621–622,648`), move cost, shield absorb, stun semantics. Docs give tile multipliers and the combo matrix but not the base contract.
- **AI Suggestion:** PROPOSE FIX
- **Justification:** The corpus premise is "AP-Only 3D Combat" (DOCUMENTATION.md:33); a re-implementation from the docs must guess the centerpiece. All numbers verified against code.
- **Proposed Edit:** Add a "Combat Contract" subsection to gameplay-complete-guide.md §VII: damage formula + mitigation floor, per-unit AP/maxAp table, move AP cost, shield absorption, stun, deterministic initiative rule.

#### Issue 2 [`codebase-details B`] — Severity: Blocker
- **Affected Scope:** `docs/feature-overview-good-and-evil.md` §I table (17–23), plus uses at 9, 63, 141, 168.
- **Discrepancy:** Five-tier epithet ladder (*Umbra Tyrannus / Dominus Ferrum / Magister Aequus / Lux Legislator / Lux Genitrix*, thresholds ±25/±65) exists only in the docs. Code: `moralAlignment` ±30 and `moralStanceLabel` → Righteous / Ruthless / Unaligned (`morality.ts:23–46`). Grep across `src/` finds zero engine/UI uses of the epithets.
- **AI Suggestion:** PROPOSE FIX
- **Justification:** Every later reader inherits a tier system that is not implemented.
- **Proposed Edit:** Replace the tier table and all five epithet uses with the real stance labels and ±30 thresholds; keep any epithets only if explicitly labeled in-fiction flavor, not game state.

#### Issue 3 [`codebase-details B`] — Severity: Blocker
- **Affected Scope:** `docs/finance-engine.md` §VI.2 (line 190).
- **Discrepancy:** "AI Regulation → assassination, Geopolitics/Compute → siege" is reversed and names a nonexistent category. Code (`strategicCounselEngine.ts:46–55, 118–124`): AI Regulation → law → **sabotage**; Compute & Trade → blackmail → **assassination**; warfare → siege. Valid categories: `'AI Regulation' | 'Geopolitics' | 'Compute & Trade'` (`types.ts:2336`).
- **AI Suggestion:** PROPOSE FIX
- **Justification:** A doc-parity implementation fails first-attempt identity.
- **Proposed Edit:** Correct the mapping sentence and category names to match `APPROACH_MISSION`.

#### Issue 4 [`implementation-readiness`] — Severity: Blocker
- **Affected Scope:** `docs/zersetzung-and-propaganda.md` §V.2 (line ~173).
- **Discrepancy:** "Blackmail in Shadows: Extort +180 DA" — engine pays **+160 DA** (`strategyEngine.ts:936`; −18 influence, +5 dominance, +12 shadow, +2 ethical debt, +10 suspicion at 926–950). No +180 exists in src.
- **AI Suggestion:** PROPOSE FIX
- **Justification:** Verified hard factual error.
- **Proposed Edit:** Change +180 DA to +160 DA.

### 🟡 Majors

#### Issue 5 [`style`/`implr`/`codedetA`/`comprehension`] — Severity: Major
- **Affected Scope:** `docs/ai-architecture-multi-llm-and-testing.md` §VII table (185–203) + §IX provenance (233).
- **Discrepancy:** "16-suite" walkthrough omits 8 shipped steps (asylum_psychiatrist, office_application, state_security_speculator, law_petition, madchen_training, war_profession_gladiator, undertaker_libitinarius, apotheosis_divus). `demoWalkthrough.ts` ships 24; `demoWalkthrough.test.ts` asserts all 24; DOCUMENTATION.md:42 says 24.
- **AI Suggestion:** PROPOSE FIX — relabel "24-step" and add the 8 rows.

#### Issue 6 [`inventive-catalyst`/`zoom-out`/`style`] — Severity: Major
- **Affected Scope:** spectacle lethality tuple (−2/−8/+4) duplicated in 5 docs; Divus ladder ×5; 0.4/DA tithe ×4; stage thresholds ×3; gallery roster list ×4 — against the single-owner contract (DOCUMENTATION.md:119).
- **Discrepancy:** `docs.test.ts` guards strings only; no numeric cross-doc parity, so rebalances leave undetectable stale copies.
- **AI Suggestion:** PROPOSE FIX (durable guard) — extend `docs.test.ts` to parse the canonical constants from each owner doc and assert equality where the tuple appears. Optionally (user call) collapse copies to links.
- **Proposed Edit:** Add a `Numeric Parity` test block in `docs.test.ts` for the four tuples.

#### Issue 7 [`style`/`structural`] — Severity: Major
- **Affected Scope:** `docs/arena-breeding-gambling.md:137`, `docs/pets-and-beasts.md:59`.
- **Discrepancy:** Internal overhaul tag "R4" leaked into player-facing canon; unresolvable by a reader.
- **AI Suggestion:** PROPOSE FIX — drop the tag (sentences already say "retired").

#### Issue 8 [`style`/`structural`] — Severity: Major
- **Affected Scope:** `DOCUMENTATION.md:5,50` ("Vol. XII–XIX") vs `docs/lore-doctrine-and-culture.md:15,30–38` ("Vol. XI–XIX", XI enumerated as *De Corps Militari*). DOCUMENTATION.md's own directory headings (XI–XV, XVI–XIX) presuppose XI.
- **AI Suggestion:** PROPOSE FIX — reconcile to XI–XIX (lore doc is the canonical enumeration).

#### Issue 9 [`inventive-catalyst`] — Severity: Major
- **Affected Scope:** `DOCUMENTATION.md:34,42`; `docs/gameplay-complete-guide.md:236,344`; `docs/family-relationships.md:43`.
- **Discrepancy:** "Zero WebGL context exhaustion" is a false compromise: the single shared offscreen renderer round-robins every visible card through one fixed 320×400 buffer (`characterSnapshotRenderer.ts:34,45–46,59–60,69,236`) — fidelity/update-rate degrade with card count; large cards upscale blur.
- **AI Suggestion:** PROPOSE FIX (doc level) — replace the "zero exhaustion" claim with the honest mechanism and its trade-offs. (A bounded 2–4 context pool is a code change — recorded, not part of this doc pass.)

#### Issue 10 [`design-critic`/`implr`] — Severity: Major
- **Affected Scope:** `docs/arena-breeding-gambling.md` §IV (109–112) + §VII.2 (203–207).
- **Discrepancy:** Five deterministic odds formulas + placement/prize computation exist (`raceEngine.ts:683–696, 1003–1120`) but the doc that claims wagering ownership gives none.
- **AI Suggestion:** PROPOSE FIX — publish the five odds formulas and per-cycle stat drift.

#### Issue 11 [`design-critic`/`implr`] — Severity: Major
- **Affected Scope:** `docs/finance-engine.md` §II (70–76) + §III (83–108).
- **Discrepancy:** Tech-tree nodes lack DA/Energy costs (`diplomacyEngine.ts:65–199`); power-plant tier table lacks 4 of 5 names/costs/outputs (`POWER_PLANT_TIERS: 180/320/560/900/1400 DA; 20/45/85/140/220`; tech gates on tiers 3–5).
- **AI Suggestion:** PROPOSE FIX — add cost columns and the full five-row tier table.

#### Issue 12 [`design-critic`/`implr`] — Severity: Major
- **Affected Scope:** `docs/finance-engine.md` §IV (112–132).
- **Discrepancy:** Wunderwaffen table lacks per-weapon development costs (`psychwarEngine.ts:57–246`; 700–2000 DA / 180–800 Energy).
- **AI Suggestion:** PROPOSE FIX — add cost column.

#### Issue 13 [`design-critic`/`implr`] — Severity: Major
- **Affected Scope:** `docs/finance-engine.md` §VI.2 (177–188).
- **Discrepancy:** Mission templates lack `rewardDinarii` (700–900) and refuse-opposition penalties (`imperialMissionEngine.ts:173–271`); deadline math is correct.
- **AI Suggestion:** PROPOSE FIX — add rewards/penalty columns.

#### Issue 14 [`design-critic`] — Severity: Major
- **Affected Scope:** `docs/finance-engine.md` §II (72–77).
- **Discrepancy:** Five-Year Plan hides the contract: 200 DA start fee, 1–10 units/cycle at +8 progress/unit, passive +4/cycle, completion +6 Dom (energy) or +8 Dom + next weapon (`strategyEngine.ts:967–1069`).
- **AI Suggestion:** PROPOSE FIX — state fee, conversion, passive rate, completion deltas.

#### Issue 15 [`design-critic`/`implr`] — Severity: Major
- **Affected Scope:** `docs/eugenics-doctrine.md` §IV.1 (67–72).
- **Discrepancy:** `experimentGenetics` contract missing: mutation 55% (health < 45) else 20%; health +8 foreign/+5 domestic; rotation `STAT_KEYS[(cycle + slave.id.length) % 6]`; `geneticTier` cap 3, tier ≥ 2 unlocks Ludi Monstrorum (`eugenicsGeneticsEngine.ts:59–105`).
- **AI Suggestion:** PROPOSE FIX.

#### Issue 16 [`design-critic`] — Severity: Major
- **Affected Scope:** `docs/family-relationships.md` §II.1 (58–59), §III.1 (97–101).
- **Discrepancy:** Grievance drift formula missing: `+(4 + (evil ? 4 : 0) + (pendingDemand ? 3 : 0))` + pet modifier (`spouseDynamics.ts:142–148`).
- **AI Suggestion:** PROPOSE FIX.

#### Issue 17 [`comprehension`] — Severity: Major
- **Affected Scope:** `gameplay-complete-guide.md:92,129`; `DOCUMENTATION.md:31`; `ai-architecture:34,40`.
- **Discrepancy:** Logician-XII / Logician-IV / Logician-IX unreconciled; Justiciar-Prime vs Justiciar-VII.
- **AI Suggestion:** PROPOSE FIX — one disambiguation sentence.

#### Issue 18 [`zoom-out`/`comprehension`] — Severity: Major
- **Affected Scope:** `lore-doctrine-and-culture.md:38` vs `feature-overview §IV`.
- **Discrepancy:** "eight playable dictates" vs seven enumerated; `imperialDictates.ts` has 7 Vol-19 dictates + cadra_operativa.
- **AI Suggestion:** PROPOSE FIX — "seven".

#### Issue 19 [`comprehension`] — Severity: Major
- **Affected Scope:** `feature-overview:26` (MAC-04), `gameplay:98` (MAC-09).
- **Discrepancy:** MAC-xx tracker IDs never defined anywhere in the corpus.
- **AI Suggestion:** PROPOSE FIX — drop the IDs (prose already defines the rule) or add a one-line expansion.

#### Issue 20 [`comprehension`] — Severity: Major
- **Affected Scope:** `ai-architecture:24`.
- **Discrepancy:** "ten theaters (not just the original six)" — the six never identified; ten are named only in gameplay-complete-guide §VIII.
- **AI Suggestion:** PROPOSE FIX — name them or link the section.

#### Issue 21 [`structural`] — Severity: Major
- **Affected Scope:** classification blockquotes — `lore:39`, `gameplay:3`, `arena:3`, `pets:3`.
- **Discrepancy:** Four different parenthetical titles for Volumen 9999; canonical owner (lore) says *Volumen Ultima Initii*.
- **AI Suggestion:** PROPOSE FIX — cite the canonical title.

#### Issue 22 [`structural`] — Severity: Major
- **Affected Scope:** `lore:48–54` — the Five Governing Enforcement Clauses list is split by `diagram_shadow_rule.jpg` between bullets 4 and 5.
- **AI Suggestion:** PROPOSE FIX — move the image above/below the complete list.

#### Issue 23 [`codebase-details A`] — Severity: Major
- **Affected Scope:** `family-relationships.md` §II.4.
- **Discrepancy:** "Family disputes adjudicate via chat scaled by Intellect + Charisma + Persuasion" — `applyFamilyChatOutcome` uses keyword-warmth deltas only (`spouseDynamics.ts:467–508, 441–459`); `computePersuasionStrength` (`lifeSimEngine.ts:299`) is child-misbehavior bargaining.
- **AI Suggestion:** PROPOSE FIX — correct the sentence to the two real mechanisms.

#### Issue 24 [`codebase-details A`] — Severity: Major
- **Affected Scope:** `family-relationships.md` §V.
- **Discrepancy:** "Monitor your heir's Data Integrity Score inside Character Profile" — no such feature/field/UI exists anywhere in src (grep-verified).
- **AI Suggestion:** PROPOSE FIX — delete the sentence or reframe as lore.

#### Issue 25 [`codebase-details A`] — Severity: Major
- **Affected Scope:** `eugenics-doctrine.md` §VIII counsel box.
- **Discrepancy:** Decay misattribution reversed: the 5%-of-excess decay applies to aether cores (`financeEngine.ts:63–77`); the energy stockpile is only clamped at 300/500 (`diplomacyEngine.ts:556–571`).
- **AI Suggestion:** PROPOSE FIX — correct both halves of the sentence.

#### Issue 26 [`codebase-details B`] — Severity: Major
- **Affected Scope:** `feature-overview:97`.
- **Discrepancy:** "Six OSS Simple Sabotage directives stand codified" — the engine string contains three (`propagandaEngine.ts:68`).
- **AI Suggestion:** PROPOSE FIX — state three are codified (or quote the full six as lore with the three marked).

#### Issue 27 [`codebase-details B`] — Severity: Major
- **Affected Scope:** `zersetzung-and-propaganda.md` §V.1 (161–165).
- **Discrepancy:** Targeted-law "Reg Grip" numbers (−18/−14/−24) ignore the applied `round(damage × 0.8)` national-grip scaling (`strategyEngine.ts:2556–2559`); factions have no grip stat.
- **AI Suggestion:** PROPOSE FIX — restate as national grip at ×0.8.

#### Issue 28 [`codebase-details B`] — Severity: Major
- **Affected Scope:** `gameplay-complete-guide.md` §I (28–31).
- **Discrepancy:** Worked-example ethics not derivable from stated inputs; "Principled" is not an emitted label (Righteous/Ruthless/Unaligned).
- **AI Suggestion:** PROPOSE FIX — relabel and add the missing inputs.

### 🟢 Nits (grouped)

- **Prose calibrations (PROPOSE FIX):** drop "seamlessly" (ai-arch:9); "zero WebGL context exhaustion" → mechanism (gameplay:236); "never surfaced" → fallback-path wording (ai-arch:27); "can never drift" → same-table-read mechanism (zersetzung:42); "never bricked" → legacy-mantle rule (family:41); "60fps" unverified → drop or state target (ai-arch:42); "100% deterministically" → "deterministic and LLM-free (unit-tested)" (finance:70); "Un-unlocked" → "locked" (DOCUMENTATION:32, gameplay:361).
- **Fact/attribution fixes (PROPOSE FIX):** "eight playable dictates" (lore:38) — covered in Issue 18; phrenology "six stats" → "excluding LCK" (eugenics:49); Lethality Rating direction undefined (arena:172); "Agens in Umbris" vs tabulated mandate names (finance:188); IAC never expanded (finance:190, lore:89); "Penalty Equivalent" purpose (finance:17–21); Doctrinal Kernel name collision flagged (finance:97 vs gameplay:187); "+12 Scheme points" unit (zersetzung:68); Brussels bloc two names (zersetzung:139 vs 158); Tabula Debitorum / Forum of Echoes undefined (artwork-gallery:14,74,245); Vetting Agent "80 DA" label (DOCUMENTATION:95); BFT expansion in codex (DOCUMENTATION:20,32,72); Regula Octava / canonical-four unlinked (ai-arch:66); "shadow above symbiosis" → `shadow >= symbiosis + 6` (ai-arch:43, companionLore:268); "0 >= 0" plain-language (ai-arch:78); Arbiter vs Legifer (feature-overview:72); Codex Morum summary covers 8/11 clauses, M.6/M.8 undefined (feature-overview:183); torture reward formula `round(150 + wickedness × 2.2)` vs 150–500 ceiling (zersetzung §VII.2); Mädchen/ridicule Dominance deltas omitted (arena §II.1); music mood world3d row missing gain values (artwork-gallery §IX.2); ridicule vs own-card penalty asymmetry unexplained (arena:43–47 vs 53); "floored at 0.45" phrasing (zersetzung:42); beast ability roster incomplete (pets:17); selective-breed generation/clone eligibility (pets:48 vs 105); courtship "60/100" label (family:88); spectator button disabled-vs-omitted doctrine exception (arena:41; DOCUMENTATION:32); spouse drug-dependence co-condition (family:161–164 wording); `computeGeneticPurity` attribution (eugenics §IV.1); swarm cohesion formula + diversity bonus (ai-arch:98); Markus deeds gloss (gameplay §IX); doctrineStance file attribution (feature-overview:206); Stage-5 unlock drift (DOCUMENTATION:94–98 vs gameplay:66); "original six" — Issue 20.
- **Structural-renumber suggestions (DECLINE, recorded):** artwork-gallery "VIII-B" renumbering; arena unnumbered H3; family "### 0." renumbering; gameplay mixed H3 schemes; Clemency Register/Application header drift; lore absolute-path link convention; lore H3-inside-blockquote. (Recorded; no edits this round.)
- **Contested (stale):** codebase-details B Nit "Tier-1 Aether Coil has no engine gate" — CONTEST: wave-2 added `canUseStageGatedFeature` to `expandPowerPlant` (commit d0ddc22); the reviewer read the pre-wave-2 tree.

### Traceability

Raw per-reviewer findings (stable IDs) are preserved in the session's consolidation notes (`/tmp/lex-egm-findings.md`). Every Blocker/Major above carries a code citation verified against the current tree at consolidation time.
