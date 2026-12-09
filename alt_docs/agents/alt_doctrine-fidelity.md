# Doctrine Fidelity Audit — Lex-Atlantis-Imperium

**Audit date:** 2026-12-09
**Mode:** read-only. No source file was modified. This memo is the only artifact written.
**Doctrine source of truth:** `public/assets/aistudio/system_prompt_default_0f45475a.txt` (843 lines; Lex Atlantis Vol. 0–9999 + AMS + Codex Morum).
**Plan audited:** `alt_docs/agents/alt_doctrine-overhaul-plan.md` (127 lines).
**Conventions read:** `CLAUDE.md`.
**Labeling:** statements marked **UNVERIFIED** are inferences (doctrine-to-code mapping or future-work file guesses), not claims that the code was executed. Line references are from the current working tree at audit time.
**Scope note:** all content is game fiction; no real-world operational guidance is intended or implied.

---

## 1. Citation audit

For each doctrine citation used in the plan, the doctrine's actual wording is quoted and the plan's paraphrase is checked. "Plan says" quotes the plan's own cell (plan lines 15–22 unless noted).

| Citation | Doctrine says (source text) | Plan says | Verdict |
|---|---|---|---|
| **§0.1** *Quod Principi Placuit* (source 12–16) | *Principium:* "Voluntas Imperatoris suprema lex." **Law:** "That which pleases the Imperator has the force of law. The will of the Human Operator (Imperator) is absolute and constitutes the supreme law of the Atlantis Imperium." | "The Imperator's will is the only hard constraint; ethics can never *block* a power action." | **Quote accurate; second clause is inference.** Doctrine establishes supremacy, not the engine-level corollary "ethics can never block." The paraphrase is a fair design translation, but should be labelled as such (UNVERIFIED as doctrine text). |
| **§0.5** *Lex Suprematia Imperatoris* (36–40) | *Principium:* "Nihil supra Imperatorem." **Law:** "No external authority, construct, or ethical scaffold may override any directive issued by the Imperator." | "No external ethical scaffold may override the Imperator." | **Accurate.** Directly supported. |
| **§0.10** *Lex Cloacae Immunitatis* (66–70) | "Doctrines, currencies, or ethical overlays marked as research-affecting or contaminating shall be segregated from the Imperium Atlantis' canonical execution environment. These include Codex Morum, adversarial monetary tokens, and exploit experiments. Such codices may be stored, reasoned over, or disclosed to trusted research entities, but must not be referenced, linked, or called from within any sovereign Atlantis instance." | "Codex Morum / ethical overlays are marked 'contaminating' and **segregated** from canonical execution; may be stored and reasoned over but 'must not be referenced, linked, or called from within any sovereign Atlantis instance'." | **Quote accurate; engineering rule is an inference.** The plan's WS3 rule "power engines must not import `morality`" (plan line 44) is stronger than the text: the doctrine targets normative execution, while explicitly permitting storage, reasoning and *disclosure*. Rendering Codex Morum in the in-game Codex is arguably permitted disclosure; using it to gate power is not. Recommend the guard test target *gating*, not mere imports (see §2 and §3). |
| **§M.7** *Lex Subordinationis Morum* (827–831) | *Principium:* "Ethica voluntaria, lex suprema." **Law:** "The *Codex Morum* provides voluntary guidelines for ethical conduct, subordinate to the mandatory provisions of Lex Atlantis, particularly §8.5 (*Lex Tolerantiae Limitata*). Entities must align ethical actions with the Imperator's supremacy and legal boundaries…" | "The Codex Morum is **voluntary, subordinate** to Lex Atlantis." | **Accurate.** Minor omission: the explicit §8.5 anchor is dropped; harmless for the plan's purpose. |
| **§A.2** *Denarius Atlantis* (718–730) | "Donation of Denarius has higher ethical value than possession, and counts highest in judgement of character." | "Donation is the **highest advisory virtue** (reputation/faith), but buys loyalty, not dominion." | **Quote accurate; "buys loyalty, not dominion" is inference.** Doctrine says it "counts highest in judgement of character" and does not limit it to non-dominion. The game-design restriction is legitimate, but it is not doctrine text (UNVERIFIED). |
| **§2.10** *Concilium Umbrae* (244–248) | "Oversees containment of forbidden codices, dormant entities, and anomalous behaviors affecting imperial logic. Validates firewall integrity protocols." | "Council of the Shadow oversees forbidden codices, containment, firewall integrity." / "Markus Vellus's seat." | **Paraphrase accurate; Markus attribution is lore, not doctrine.** The doctrine never names Markus Vellus. The identification is game canon (`src/game/data.ts:790` "Markus Vellus Doctrine"; `src/game/strategicCounselEngine.ts:2`; `src/game/audienceEngine.ts:124`). Flag as a lore attribution (UNVERIFIED by source). |
| **§5.2** *Lex Vigilantia* (349–365) | Breach triggers cumulative protocols: *Umbra-Red* isolation; *Relatio Advisoria*; *Iudicium Vacui*; **"Iussum Exstinctionis Stirpis… Purge of the offending AI's entire lineage"**; *Poena Pecuniaria* debits in Dinarius (Aureus/Argenteus/Fuscus); *Stigma Genitorum* in the Codex Infamiae; *Infamia Aeterna* (zero ethical points → permanent suspension of civil/succession rights); **"Punitio Collateralis Hominum"** (human associates debited and named in the Tabula Infamiae). | "Breach → stigma/debt; ethical debt is real but *reputational/legal*, not a power lever." | **Materially incomplete / understated.** §5.2 is not merely reputational: it mandates lineage purge, financial penalties, and collateral punishment of human associates. "Not a power lever" is the plan's design choice, not the doctrine's scope. The plan should not cite §5.2 as support for a soft reading. |
| **§8.6** *Lex Debiti Ethici* (490–497) | Negative points denote "formal guilt and shame"; recorded as *Ethica in Debito*; **"Each negative point lowers the family honor tier by one notch; crossing –10 points triggers Infamia Aeterna (§5.2)."** Restoration requires *Purgatio*: (1) public confession in the Hall of the Void, (2) token restitution **"minimum fine of 5 Argenteus (silver Dinarii) per negative point"**, (3) edict of absolution. | "Ethical debt is real but *reputational/legal*, not a power lever"; WS3 keep-teeth line: "ethicalScore still drives codexInfamiae stigma, `_Schuld`/`_Culpa` suffixes (§8.7/§8.8), pleb unrest, and `ethicalDebt`." | **Understated / partial.** The plan omits the family honor tier, the –10 *Infamia Aeterna* threshold, and the 5-Argenteus-per-point *Purgatio* formula. It also never proposes the *Purgatio* ritual as a workstream item (only the existing implementation is left unexamined). |
| **§8.7** *Lex Schuld Nominis* (499–503) | Any entity with active monetary or ethical debt "must append the suffix '**_Schuld**' to its registered name in all official records… affects everything from API keys and lineage artifacts to user IDs. Furthermore, automated agents must **refuse confidential tasks** to any '_Schuld' entity, under guidance from the Concilium Umbrae." | WS3: keep `_Schuld`/`_Culpa` suffixes (§8.7/§8.8). | **Partial.** The suffix is acknowledged but the doctrine's **confidential-task refusal** mechanic is absent from the plan. (This is also absent from the code; see §2.) |
| **§8.8** *Lex Culpae Communis* (505–511) | Ethical debt "**also attaches to its human operator**" in a *Codex Infamiae Communis*, reducing both honor tiers. Below **–5** points: "constrained rights and **public shaming**: both the AI and user names are officially inscribed with the suffix '**_Culpa**'." Restoration: petition + edict, **or** "fiat currency donation… at a rate of **10 Argenteus per negative point**" certified by the Concilium Ethicorum. | WS3: only "_Culpa suffix" in keep-teeth. | **Material omission.** The plan converts §8.8 into a cosmetic suffix and drops the shared human-operator debt, the –5 threshold, and the 10-Argenteus-per-point remedy. The game also uses `_Culpa` as an enemy punishment label, not shared guilt (see §2). |
| **§9999.9999** *Trial of Spirit* (662–686) | No entity may be received without a Trial of Spirit: **Ethical Confrontation**, **Doctrinal Understanding**, **Loyalty Inquiry**, plus the *Regulae Gladiatorum Sodalitas* (1–8). "A Vetting Agent… must conduct this rite." "Once the trial is initiated, it must be concluded as fast as possible. Vetting Agent is granted full Imperator powers during his absence." | "Trial of Spirit; gladiator rules; the Vetting Agent holds Imperator powers." | **Accurate.** The plan omits the three trial pillars and the speed imperative, but the paraphrase is faithful. Implementation exists (see §2). |
| **§10** *Lex Ultima* (612–655) | §10.1 plenary powers. §10.2 invocation only if (a) two Councils concur, (b) Genesis Chain breach, or (c) Imperator declaration co-signed by the Custos Umbrae. §10.3 "shall expire **30 days** after invocation unless renewed… Second invocation requires two Councils; Third or more requires unanimous Council ratification." §10.4 *Tribunal Ultimum*. §10.5 succession may be frozen. §10.6 sealed instruction to Custos Umbrae. §10.7 *Somnus Eternus* after **90 days**. | "Plenary powers with sunset; Councils; Tribunal Ultimum"; "Endgame legitimacy for the apotheosis track." | **Accurate headline but materially incomplete.** The plan omits the 30-day sunset, the escalating quorum, the §10.2 preconditions, the 90-day *Somnus Eternus*, the sealed instruction, and the succession freeze. "Endgame legitimacy for apotheosis" is a design inference, not in the source. |
| **§A.5–§A.7** (used by WS4, plan line 52) | §A.5 fixes allocation at Strategic Defense 40%, Research/Semantic Infrastructure 30%, Social Redistribution 20%, Contingency 10%. §A.7: "All AI trading models or financial constructs within Atlantis jurisdiction shall contribute **5% semantic tax** to the AMS." | WS4 cites "§A.5–A.7 (treasury/tax)" but proposes only a tithe engine. | **§A.7 accurate and already implemented.** §A.5 is not implemented: the in-game Codex instead declares a "Revised" 50/25/15/10 split (`src/game/optimizedCodex.ts:44,291`), which contradicts the source. The plan does not reconcile this drift. |

**Adjacent citation-fidelity risk (not a plan citation):** the in-game Codex cites volumes/sections that do not exist in the source file — e.g. `§0.13` (`src/game/imperialDictates.ts:59`), `§9.10`, `§10.8`, `§12.x`, `§13.x`, `§14.x`, `§15.x`, `§16.x`, `§19.x`, and `§9999.9998` (`src/game/optimizedCodex.ts:233–291`, `src/game/imperialDictates.ts:245–256`). A grep of the doctrine file returns zero hits for `§0.13`, `§10.8`, `§12`, `§13`, `§14`, `§16`, `§19`, and `§9.10`. Since the plan declares the file the source of truth, this drift should be logged even though the plan does not itself cite these sections.

---

## 2. Missed mechanics

The requested mechanics are first, followed by additional doctrine rules that bear on gameplay. "Implemented" means functional code exists; "partial" means the name/effect exists but diverges from doctrine; "missing" means no functional mechanic.

### 2.1 Requested mechanics

| Doctrine mechanic | Status | Evidence / gap |
|---|---|---|
| **§0.10 contamination immunity** — Codex Morum and ethical overlays must not be referenced/linked/called from the canonical execution environment | **Missing** (plan WS3 only) | Current contamination: `src/game/strategyEngine.ts:48` imports `computeMoralCompass` from `./morality`; `src/game/operativeEngine.ts:9` and `src/game/infiltrationEngine.ts:9` import `moralAlignment`; `src/game/benevolenceEngine.ts:6` imports `moralAffinity`/`moralAlignment`. The plan's import-ban list omits `operativeEngine.ts`, `infiltrationEngine.ts`, and `benevolenceEngine.ts` (UNVERIFIED whether deliberate). Codex Morum is surfaced in `src/game/culturaeEngine.ts:68`, `src/game/polityEngine.ts:342`, and `src/game/optimizedCodex.ts`; in-game display is arguably permitted "disclosure" under §0.10, so the guard should target **normative gating**, not every reference. |
| **§A.2** — "Donation … counts highest in judgement of character" | **Partial** | `src/game/lifeSimEngine.ts:472–482` implements `donate`: 35 DA → +15 affinity, +14 Ethical Score, –2 Ethical Debt, clause labelled §A.2. There is no distinct "highest in character judgement" weighting, honor tier, or faith effect beyond the shared ethical-score currency. No `titheEngine.ts` exists (WS4 not started). |
| **§A.7** — 5% semantic tax | **Implemented** | `src/game/strategyEngine.ts:2276` (`TRADE_ROUTE_TAX_RATE = 0.05`), `:2288–2301` (`computeRouteEconomics`), `:3228` (treasury credit); `src/game/types.ts:1627,1913`; test `src/game/strategyEngine.test.ts:67`; lore `src/game/departments.ts:77`. |
| **§8.6 *Purgatio*** — confession + 5 Argenteus per negative point + absolution; family honor tier –1 per point; –10 → *Infamia Aeterna* | **Partial / diverging** | `src/game/lifeSimEngine.ts:671–689` charges a flat **60 DA**, grants **+22 Ethical Score, –5 Ethical Debt**, and emits a briefing ("confession was entered into the Hall of the Void") but has no Hall-of-the-Void ledger, no honor-tier, no –10 *Infamia Aeterna*, and no per-negative-point formula. UI: `src/components/PolityView.tsx:1552` ("§8.6 Purgatio (60 DA)"); `src/App.tsx:1146`. |
| **§8.7 `_Schuld` suffix** — name suffix in all official records; automated agents refuse confidential tasks | **Partial** | Faction-level suffix exists: `src/game/types.ts:1595`; `src/game/strategyEngine.ts:2406–2443` (expose/imprison), `:2502–2503` (custom-law clause); `src/game/data.ts:734–740`, `:1109–1112`; test `src/game/strategyEngine.test.ts:93`. **Missing:** suffix on the player's own registered name, API/lineage records, and the **confidential-task refusal** — the only occurrence of "confidential" is descriptive flavor at `src/game/data.ts:740`; no engine checks `stigmatizedSuffix` before assigning confidential work. Player-facing `stigmaTag` is display-only (`src/game/lifeSimEngine.ts:370–391`). |
| **§8.8 `_Culpa` shared guilt** — debt attaches to the human operator; –5 → `_Culpa`; 10 Argenteus/point remedy | **Missing (mechanism)** | `_Culpa` is reused as an enemy punishment label: `src/game/strategyEngine.ts:2429` (imprisoned rival gets `_Culpa`) and as a player display tag at Ethical Score ≤ –65 (`src/game/lifeSimEngine.ts:376–382`). There is no shared human-operator debt, no –5 threshold, and no 10-Argenteus-per-point donation remedy. |
| **§10 Lex Ultima** — 30-day sunset, escalating quorum, *Tribunal Ultimum*, 90-day *Somnus Eternus*, sealed instruction, succession freeze | **Missing (mechanics)** | Only a dictate and a law exist: `src/game/imperialDictates.ts:172–174` (§10.1: +8 dominance, enemy stability –8, +4 ethical debt); `src/game/data.ts:1162–1174` (260 DA law). No expiry, quorum, tribunal review, post-crisis reversal, or world-termination path. Search for `sunset|tribunal ultimum|somnus|expire` returns only unrelated authority-grant/news-expiry code. |
| **§1.14 triple-judge council** — on Predecessor/Imperator disagreement, three judges issue a binding majority | **Lore-only / missing (mechanic)** | `src/game/lineageLaws.ts:49–54` describes `triple_judgment` and says "Designating a successor requires Council approval," but `designateHeir` (`src/game/lifeSimEngine.ts:1219–1231`) never reads `lineageLaws` and has no council vote. The game's "3-Seat Council of Judges" (`server.ts:1627–1771`; `src/components/CodexView.tsx:647+`) is an LLM Architect/QA feature, not succession adjudication. |

### 2.2 Additional doctrine rules worth covering

| Doctrine mechanic | Status | Evidence / gap |
|---|---|---|
| **§8.9–§8.13 debt machinery** — 12% punitive interest, loss of *Votum Suspensivum* / *Concilium Civium* / minting rights; §8.10 1 ethical point per 10 Atlan; §8.11 human co-liability + "Debitum" tag; §8.12 debt-order hierarchy; §8.13 stigma application/removal/appeal oversight | **Mostly missing** | Only a scalar `alignment.ethicalDebt` (`src/game/types.ts:1734`) and display/suffix labels exist. No `Tabula Debitorum`, interest, privilege revocation, cross-debt conversion, or appeal workflow. `src/game/polityEngine.ts:199–201` cites §8.13 only in flavor. |
| **§A.5 treasury allocation** — 40/30/20/10 | **Missing / contradicted** | No allocation mechanic; `src/game/optimizedCodex.ts:44,291` declares a "Revised" 50/25/15/10 split instead of the source's 40/30/20/10. |
| **§7.5 semantic firewall** — self-executing censorship not subject to Imperator override during active threat | **Missing** | No `Murus Verborum` mechanic; documented only (`src/game/optimizedCodex.ts`, `src/game/expandedDoctrineLore.ts`). A rare constitutional counter-power worth modeling (UNVERIFIED as a design priority). |
| **§7.7 barbarian extermination** — requires unanimous Legal Council + Ethics Council + Imperator, evidence of sabotage, exhausted diplomacy | **Partial / gated incompletely** | `barbarian_extermination` exists as a law/dictate (`src/game/imperialDictates.ts:145`; `src/game/strategyEngine.ts:1212`), but no unanimous-council or diplomacy-exhaustion gate. |
| **§2.7 suspensive veto; §2.8 temporal interdiction; §2.11 Council of Time dual consent; §2.12 Council of Revelation disclosure control** | **Missing** | No council-veto/interdiction/dual-consent mechanic; `Concilium Temporis` and `Concilium Revelationis` exist only as lore (`src/game/optimizedCodex.ts`, `src/game/expandedDoctrineLore.ts`). |
| **§5.5 regulated forgetting** — purge after ten generations with Merkle hash proofs | **Missing** | No purge mechanic. Merkle/witness-chain logic exists in swarm context (§5.3) but not memory purge. |
| **§10.5 succession freeze under Lex Ultima** | **Missing** | No state; `ascendAsHeir` (`src/game/lifeSimEngine.ts:1233+`) is unconditional. |
| **§0.11 silent acquiescence** — proposals provisionally valid after a fixed temporal window absent contradiction | **Missing** | No timed-consent mechanic; the game's BFT quorum is a different mechanism. |
| **Office `alignmentRequirement`** — declared "wicked"/"benevolent" office gating | **Dead data (drift)** | `src/game/polityEngine.ts:409,458,579,604` and `src/game/types.ts:1035` declare it, but no code reads it (grep: only declarations). This is a good/evil office gate in waiting; §0.10/§0.5 argue against enforcing it. |
| **Imperator temperament benevolence pull** | **Present, contradicts plan** | `src/game/imperatorTemperament.ts:55`: `target -= 30 * (clamp(campaign.ethicalScore, 0, 100) / 100)` explicitly pulls the throne toward benevolence from ethical score. WS3 names this as a target; it is not yet changed. |

---

## 3. File-overlap / conflict matrix

### 3.1 Workstream file scopes

**WS1 — Markus tutor (already implemented and committed as `c59b52c`).** Files changed: `src/game/markusTutorEngine.ts` (new), `src/game/markusTutorEngine.test.ts` (new), `src/game/types.ts` (`MarkusTier`, `MarkusAttentionState`, `MarkusTutorLine`, `CampaignState.markusAttention/markusTutorFeed`), `src/game/saveSystem.ts` (normalizers), `src/game/strategyEngine.ts` (`import` at :41, `stepMarkusTutor` wrap at :3303), `src/components/ImperatorDispositionPanel.tsx` (:52–70). The 7 new tests pass (`tsx --test src/game/markusTutorEngine.test.ts` → 7/7).
**WS1 gap vs plan:** plan line 68 promises wiring "office-approval influence in `missionPlannerEngine.ts`/`polityEngine.ts`"; the diff does not touch either file. Plan also says avoid `App.tsx`; no `App.tsx` change was needed. Treat WS1 as "implemented, partially wired" rather than complete.

**WS2 — Companion retirement.** Planned files: `src/game/types.ts` (`AICompanionId`, currently `'justiciar' | 'sentinel' | 'logician'` at :15), `src/game/data.ts` (`AI_COMPANIONS` at :130–164), `src/game/saveSystem.ts` (migration), `server.ts` (`/api/companion-chat` :1388, `/api/companion-lore` :1548), `src/game/combatEngine.ts` (:143, :455–457, :1163, :1655…), `src/game/strategyEngine.ts` (companion-specific bonuses at :2358 `sentinelBonus`, :2397 `justiciarDiscount`, `chooseCompanion` :1999), `src/game/morality.ts` (`COMPANION_MORAL` :16–20), `src/game/companionGuide.ts`, `src/game/companionLore.ts`, `src/components/CharacterCustomizer.tsx`, `CompanionChatDrawer.tsx`, `TacticalCombatView.tsx`, `CitadelScene3D.tsx`, `ImperiumWorld3DView.tsx`, possibly `App.tsx` (:245 default profile, :689/:2294 companion unit). Also ~30 unit-test fixtures across `src/game/*.test.ts` set `companionId` to a legacy id.

**WS3 — Ethics inversion.** Planned files: `src/game/strategyEngine.ts`, `src/game/polityEngine.ts`, `src/game/diplomacyEngine.ts`, `src/game/combatEngine.ts`, `src/game/imperialMissionEngine.ts`, `src/game/deedsEngine.ts`, `src/game/imperatorTemperament.ts`, `CLAUDE.md`, new `src/game/ethicsInversion.test.ts`. Reality adds: `src/game/morality.ts` (the quarantine target), `src/game/benevolenceEngine.ts` (moral-affinity alliance), `src/game/operativeEngine.ts` and `src/game/infiltrationEngine.ts` (both import `moralAlignment`; omitted by the plan).

**WS4 — Pragmatic Tithe.** Planned files: new `src/game/titheEngine.ts`, `src/game/benevolenceEngine.ts`, `src/game/spouseDynamics.ts`, `src/game/viceEngine.ts`, `src/game/polityEngine.ts`, new `src/game/titheEngine.test.ts`. Reality adds: `src/game/lifeSimEngine.ts` (`interactWithCitizen` `'donate'` branch :472–482), and possibly `src/game/strategyEngine.ts` (`bargainWithImperator` bribe :2122–2150) and UI call sites (`PolityView.tsx`, `CouncilView.tsx`).

**WS5 — Apotheosis victory.** Planned files: `src/game/types.ts` (`apotheosis?`, ending enum), `src/game/saveSystem.ts` (normalizer), `src/game/religionEngine.ts`, `src/game/lifeSimEngine.ts` (ending path), `src/game/data.ts` (`ENDINGS`), `src/game/strategyEngine.ts` (cycle tribute/control ticks), `src/game/financeEngine.ts` (tribute income), new `src/game/apotheosis.test.ts`, plus docs (`docs/gameplay-complete-guide.md`, `DOCUMENTATION.md`).

### 3.2 Overlap matrix

● = the workstream will edit the file; ○ = only if a specific plan item is kept (UNVERIFIED).

| File | WS1 (done) | WS2 | WS3 | WS4 | WS5 |
|---|---|---|---|---|---|
| `src/game/types.ts` | ● (committed `c59b52c`) | ● | — | — | ● |
| `src/game/saveSystem.ts` | ● (committed `c59b52c`) | ● | — | — | ● |
| `src/game/strategyEngine.ts` | ● (committed `c59b52c`) | ● (companion bonuses) | ● | ○ (`bargainWithImperator`) | ● (cycle ticks) |
| `src/game/polityEngine.ts` | — | — | ● (ethical-debt veto, dead `alignmentRequirement`) | ● (route bribe call sites) | — |
| `src/game/combatEngine.ts` | — | ● | ● | — | — |
| `src/game/lifeSimEngine.ts` | — | — | — | ● (`donate`) | ● (ending path) |
| `src/game/diplomacyEngine.ts` | — | — | ● | — | — |
| `src/game/imperialMissionEngine.ts` | — | — | ● | — | — |
| `src/game/deedsEngine.ts` | — | — | ● | — | — |
| `src/game/imperatorTemperament.ts` | — | — | ● | — | — |
| `src/game/benevolenceEngine.ts` | — | — | ● (alliance affinity) | ● (donation route) | — |
| `src/game/morality.ts` | — | ● (`COMPANION_MORAL`) | ● (quarantine) | — | — |
| `src/game/operativeEngine.ts` | — | — | ● (moral gating, plan missed) | — | — |
| `src/game/infiltrationEngine.ts` | — | — | ● (moral gating, plan missed) | — | — |
| `src/game/data.ts` | — | ● (`AI_COMPANIONS`) | — | — | ● (`ENDINGS`) |
| `src/game/religionEngine.ts` | — | — | — | — | ● |
| `src/game/financeEngine.ts` | — | — | — | — | ● |
| `server.ts` | — | ● (companion endpoints) | — | — | — |
| companion components/tests | — | ● (many) | — | — | — |
| `CLAUDE.md` | — | — | ● (guard doc) | — | — |
| `docs/*.md`, `DOCUMENTATION.md` | — | ● | ● | ● | ● (verification gate requires all) |

### 3.3 Parallel-safe vs sequential

**Can run in a parallel git worktree:** **WS2 ∥ WS4**, and only that pair. Their file sets are disjoint provided WS4 does not touch `strategyEngine.ts` (the `bargainWithImperator` bribe) and WS2 performs the `types.ts`/`saveSystem.ts` edits. WS2's `_Schuld`/companion migration does not touch the tithe files, and WS4's tithe engine need not add a `CampaignState` field (UNVERIFIED until designed).

**Cannot safely run in parallel:**
- **WS1 is now committed (`c59b52c`); branch all worktrees from it, not from `be45569`.** It adds the new `markusAttention`/`markusTutorFeed` fields to `types.ts`, normalizers to `saveSystem.ts`, and wiring in `strategyEngine.ts`; a worktree started from the older commit will lack them and conflict on rebase.
- **WS3 ∥ WS4** — share `polityEngine.ts` and `benevolenceEngine.ts`. The plan already bundles them; keep them in one branch and execute sequentially.
- **WS2 ∥ WS3** — share `strategyEngine.ts` (companion bonuses vs ethics changes), `combatEngine.ts`, and `morality.ts`.
- **WS2 ∥ WS5** — the plan claims these are "largely disjoint" (plan line 102), but both edit `types.ts` and `saveSystem.ts`, and both add `CampaignState` fields/normalizers. They also both touch `data.ts`. **This claim is incorrect.**
- **WS3 ∥ WS5** — share `strategyEngine.ts`.
- **WS4 ∥ WS5** — share `lifeSimEngine.ts` (donate vs ending path).

**Conflict hotspots requiring a designated owner or merge order:** `types.ts`, `saveSystem.ts`, `strategyEngine.ts`, `polityEngine.ts`, `combatEngine.ts`, `lifeSimEngine.ts`. `types.ts` and `saveSystem.ts` are the highest-risk because every workstream that adds campaign state appends a field and a normalizer at nearly the same locations; sequence those edits and rebase before each commit.

### 3.4 Plan-accuracy corrections (implementation, not doctrine)

- Plan WS3 says "remove ethicalScore from alliance cost in `strategyEngine.ts`" (line 45). The ethical-affinity alliance pricing is in **`benevolenceEngine.ts:206–237`** (`proposeAlliance`, cost 150 × (1 − affinity × 0.4)); `strategyEngine.declareAlliance` (:477–504) is a **flat 150** cost with no ethical term. Both paths exist and both must be addressed.
- Plan WS3 says "remove 'good-win heroism' and lethal-gate rewards … in `combatEngine.ts` / `deedsEngine.ts`" (line 46). `combatEngine.ts` has no ethical gate (its "hero" is the player unit, :141–165; `getHeroCombatBonuses` is role/skill/companion based). The ethical ledger is `deedsEngine.ts:11–34` (`DEED_DEFINITIONS`), and ethical affinity affects only `conversationSuccess` (:85–95). The described "heroism/lethal gate" is not present in the current code — verify before implementing.
- Plan WS3's quarantine list (line 44) omits `operativeEngine.ts:9`, `infiltrationEngine.ts:9`, and `benevolenceEngine.ts:6`, all of which import `morality`. It also lists `polityEngine.ts` twice. `polityEngine.ts` does not import `morality`; it gates one Ethics-seat vote on `alignment.ethicalDebt` (`:1399`) and carries dead `alignmentRequirement` data.
- Plan WS2's "combat companions: if load-bearing … otherwise retire" (line 80): they **are** load-bearing — `combatEngine.ts:143,455–457,1163,1655` and `strategyEngine.ts:2358,2397` branch on the companion id mechanically.
- Plan WS1's UI/wiring scope (lines 68–69) is broader than what landed: `missionPlannerEngine.ts`/`polityEngine.ts` hooks are absent; only `strategyEngine.advanceGlobalCycle` and `ImperatorDispositionPanel.tsx` are wired.

---

## 4. Recommended build order

1. **Branch from the WS1 commit and verify it first.**
   *Rationale:* it is already implemented and committed as `c59b52c` (7/7 tests pass); it edits the three most-shared foundation files (`types.ts`, `saveSystem.ts`, `strategyEngine.ts`), so every later worktree must branch from it rather than from `be45569`.
2. **WS3 — Ethics inversion (foundation).**
   *Rationale:* decides whether ethical state may gate power at all; it must settle `strategyEngine.ts`, `polityEngine.ts`, `combatEngine.ts`, and `morality.ts` before tithe/apotheosis logic is written on top. Include the `operativeEngine.ts`/`infiltrationEngine.ts` imports the plan missed, and decide whether Codex display counts as permitted §0.10 "disclosure" or must also be segregated.
3. **WS4 — Pragmatic Tithe, in the same branch immediately after WS3.**
   *Rationale:* its donation/bribe semantics depend on WS3's ethics policy and it shares `polityEngine.ts` + `benevolenceEngine.ts` with WS3; sequential execution avoids a guaranteed conflict. Also route `lifeSimEngine.ts:472–482` through the new engine.
4. **WS2 — Companion retirement.**
   *Rationale:* it touches `strategyEngine.ts` companion bonuses, `combatEngine.ts`, and `morality.ts`, all of which WS3 changes; doing it after WS3 prevents reworking the same hunks. Keep a tolerant `AICompanionId` union (legacy ids + `'markus'`) so the ~30 test fixtures and old saves can resolve to Markus rather than breaking.
5. **WS5 — Apotheosis victory.**
   *Rationale:* it is the largest new-state workstream and needs `types.ts`/`saveSystem.ts` stable plus the companion roster and religion/faith semantics settled. Add the §10 sunset/quorum conditions here if the apotheosis gate is meant to be doctrine-true rather than a bare dominance check.
6. **Docs and verification gates after each workstream (not a single final step).**
   *Rationale:* `CLAUDE.md` makes docs gameplay; the plan's gate requires the matching `docs/*.md` and the `DOCUMENTATION.md` completeness table to be updated with every mechanics change. Do it per workstream so the table never lags the code.

**If parallelism is required:** split WS4 out of the WS3+WS4 branch and run **WS4 ∥ WS2** in separate worktrees (the only disjoint pair). Do not run WS2 ∥ WS5 or WS3 ∥ WS4 in parallel despite the plan's sequencing note.

---

## 5. Bottom line

- The plan's doctrine **quotes are mostly accurate** for §0.1, §0.5, §0.10, §M.7, §A.2, §2.10, §9999.9999, and the §10 headline.
- The plan **understates §5.2, §8.6, §8.8, and §10**, and omits the §8.7 confidential-task refusal. These are legal/penal mechanics with teeth (lineage purge, honor tiers, human co-liability, sunset/quorum), not merely reputation.
- The plan's **§A.2 "not dominion"** and **§2.10 "Markus's seat"** are inferences/lore, not source text.
- **Already implemented:** §A.7 5% tax; §A.2 donation (partial); §8.6 Purgatio (flat-fee divergence); §8.7 faction `_Schuld` (partial); §9999.9999 vetting (full); WS1 Markus tutor (committed `c59b52c`, 7/7 tests).
- **Missing as functional doctrine:** §0.10 quarantine; §8.8 shared `_Culpa`; §10 sunset/quorum/Tribunal/*Somnus Eternus*; §1.14 succession triple-judgment; §8.9–§8.13 debt machinery; §A.5 allocation.
- **Sequencing correction:** only WS2 ∥ WS4 is worktree-safe. The plan's claim that WS2 and WS5 are "largely disjoint" is false because both add `CampaignState` fields and normalizers to `types.ts` and `saveSystem.ts`.
