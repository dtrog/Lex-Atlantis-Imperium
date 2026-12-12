# Stage 6: Comprehension Report — Finance Engine

**Target:** `docs/finance-engine.md`, lines 1–255 (FeatureRange 1..End)
**Reviewer:** `egm-comprehension`. It read the target alone, as an as-built player and developer reference, with no Goldfish context.
**Note:** The reviewer runs read-only. The coordinator saved its output here verbatim.

## What this proposes

This is an as-built reference for the game's finance and strategic-civilization systems, not a proposal for new behavior. It defines the Denarius Atlantis, separate personal and imperial finances, an AMS treasury, energy infrastructure, research, super-weapons, covert diplomacy, and imperial missions. The canonical and covert AMS allocation percentages are described as display-only doctrine rather than settlement rules.

## How the existing system works, per this document

Personal and imperial loans carry different per-cycle interest rates, transfers between the two treasuries have political effects, and imperial settlement combines AMS/dominance revenue, tribute, and upkeep while monetary and ethical debt remain separate. Power plants generate a capped energy stockpile, which combines with DA to fund permanent research and single-deployment Wunderwaffen; Five-Year Plans and infrastructure defense provide additional energy-system interactions. Allied exchange, trade routes, covert operations, and weapon deployments alter national and imperial statistics. Threat scoring triggers timed mandates, while separate news missions score free-text plans and produce independent moral and operational verdicts.

## Blocker findings

None. Every section can be paraphrased at a high level, although several mechanics cannot be applied unambiguously from the document alone.

## Major findings

### 1. Major — The DA debit account is unspecified for most strategic purchases
**Affected scope:** §I.1 lines 27–38; §II lines 84–96; §III lines 104 and 113–125; §IV lines 135–148; §V lines 161–166.

The document establishes a strict legal wall between `dinarii` and `imperialTreasury`, but plant, plan, trade-route, research, weapon, sabotage, corruption, and overthrow costs are stated only in generic `DA`. A reader cannot tell which balance is checked and reduced, whether different operations use different purses, or whether transfers are required first. This is a central workflow omission given the document's explicit dual-fiscus model.

### 2. Major — `amsTreasury` is neither placed within the dual-fiscus model nor given a complete settlement lifecycle
**Affected scope:** §I introduction lines 25–26; §I.2 lines 42–58; §II line 95; §VIII line 251.

The text calls `amsTreasury` one ledger and says `stepImperialFinance` "settles" it, but settlement only shows revenue derived from it and a new `imperialTreasury` value. It does not explain whether AMS is a third treasury, how semantic tax and trade tax enter it, whether the 10% revenue calculation debits it, or how its balance otherwise changes. The `+150 AMS Treasury` plan reward adds a source without resolving the ledger's relationship to personal and imperial funds.

### 3. Major — The Aether decay rule conflicts with the two stated storage caps
**Affected scope:** §I.3 line 72; §II lines 93–94; §III line 121.

Line 72 describes decay as a guard for "imported or otherwise over-cap stock" and says normal accrual caps at `300`/`500`, but the actual rule given decays only stock above `500`. Thus an imported stock of `400` is over-cap without Void Capacitor yet does not decay under the stated formula. The reference needs separate, explicit rules for the base cap and expanded cap rather than describing both with the same justification.

### 4. Major — Five-Year Plan inputs and completion cannot be determined
**Affected scope:** §II lines 83 and 95.

"Promethium/Aether units" are explicitly said not to be a third ledger alongside Energy and Aether Cores, but the document never maps them to an existing resource, explains which of the slash-separated resources is consumed, or says how they are acquired. It also omits the progress required for completion, whether plans expire or last five cycles/years, whether completion is automatic, and whether plans can repeat or run concurrently. The fee, progress increments, and rewards therefore do not form a usable lifecycle.

### 5. Major — Allied energy exchange and trade-corridor economics lack operands and ownership
**Affected scope:** §III line 104; related §I.2 lines 53–66.

`exchangeEnergy` requires at least 40 energy and pays `round(tradeValue × 0.9)` DA, but the energy quantity sold, definition/source of `tradeValue`, payer/payee, recipient treasury, and beneficiary of `+3 stability` are unstated. Corridors' "50% upkeep rate" and "10% revenue saturation per route" have no base revenue or stacking rule, and their relationship to the separate `1 DA` per-active-route imperial upkeep is unexplained. A reader cannot calculate route profitability or execute an exchange from the reference.

### 6. Major — Strategic-effect ownership is ambiguous, especially in the Wunderwaffen table
**Affected scope:** §III line 104; §IV lines 135–151; §V lines 161–166.

The weapon table labels every figure an "Exact Strategic Impact on Target," yet earlier sections treat Dominance as imperial/global and Doctrine is also used as a player-driven resource or progress measure. The document does not distinguish target stability/grip changes from the actor's Dominance, Doctrine, or Arena Fervor gains. Similar ambiguity attaches to `exchangeTech`'s `+3 doctrine`, `exchangeEnergy`'s `+3 stability`, and several covert-operation effects.

### 7. Major — Infrastructure defense introduces undefined triggers, targets, and duration
**Affected scope:** §II line 96.

"Threatened cycles" has no trigger or frequency definition, and a "data sanctuary" is neither introduced elsewhere nor linked to documentation. Sabotage halves output, but the text does not say whether that condition persists until the `120 DA` fortification, expires independently, or can be repaired by other means. This leaves both the attack lifecycle and the value of fortification unclear.

### 8. Major — Vetting is an unresolved prerequisite and an apparent placeholder citation
**Affected scope:** §VI.1 line 186.

"Vetting (§9999.9999) Incomplete" contributes `+10` Threat, but vetting is not defined, its completion workflow is not identified, and `§9999.9999` reads as an unresolved placeholder rather than an as-built reference. A player cannot determine why this threat contribution applies or how to remove it.

### 9. Major — Mandate outcomes and temporary-office revocation are incomplete and internally inconsistent
**Affected scope:** §VI.2 lines 196–207.

The lifecycle promises "DA + Dominance payout" and a "deadline penalty," but the table gives only DA and refusal Opposition; Dominance rewards and failure penalties have no values. Line 207 first says authority lasts "until completion/failure/deadline," then says acknowledging revokes it, leaving contradictory revocation times. It is also unclear whether objectives are checked continuously, manually submitted, or only at deadline.

### 10. Major — The relationship between standing mandates and free-text news missions is not explained
**Affected scope:** §VI.2 line 209; §VI.3 lines 211–223.

Line 209 says live headlines automatically map to approaches and named standing missions; the next subsection says arriving live news instead prompts the player to draft a free-text plan. The document does not say whether one event creates both systems, whether the player chooses between them, or whether automatic mapping merely configures the free-text mission. "When the local garrison is strong enough" also lacks a threshold and does not identify whose garrison is tested.

### 11. Major — The free-text success formula uses undefined scales and an undefined `PlanQuality`
**Affected scope:** §VI.3 lines 211–223.

The formula is presented numerically, but there are no ranges, normalization rules, caps, or keyword-counting rules for Strength, Insight, Strategy, Blowback, or PlanQuality. `PlanQuality` is not otherwise defined or distinguished from Strategy and its "multi-step clarity." Consequently, the document does not enable a developer to reproduce the assessment or a player to understand how prose changes the displayed chance.

### 12. Major — The strategic advice asserts outcomes that the stated rules do not support
**Affected scope:** §VII lines 238–239; prerequisites at §II line 84; weapon effects at §IV lines 142 and 145.

"Erect the civilian Aether Coil on Cycle 1" does not explain how the Trial of Spirit and magistrate-stage exposure prerequisite can already be satisfied on Cycle 1. "Traumchor + Schattenlegion" is said to "convert stubborn rivals peacefully," but their listed effects are Pacifies and Destabilizes, not Subjugates, and no doctrine-threshold conversion mechanic is defined. These read as mechanical promises rather than merely flavorful counsel.

### 13. Major — Bio-Arena coupling is named but not specified
**Affected scope:** §IV lines 137–151.

The coupling note says Peststurm, Fleischgarten, and Koloss surge Arena Crowd Fervor and amplify Amphitheatrum purses, while acknowledging that Peststurm has no flat Fervor figure. It supplies neither Peststurm's alternative Fervor rule nor any purse-amplification formula, timing, duration, or linked reference. The "Exact Strategic Impact" table therefore omits part of the stated effect.

## Nit findings

### 1. Nit — Plant multiplier stacking and rounding are not explicit
**Affected scope:** §II lines 86–94.

When both Promethium Bloom and Quantum Gate are present, "+50%" and "+30%" could mean `1.8 × base` or `1.5 × 1.3 × base`. The stored-output rounding rule is also absent, so exact Tier 4–5 outputs cannot be derived even though later Wunderwaffe potency is explicitly described as additive.

### 2. Nit — Per-cycle loan interest lacks a settlement formula and ordering
**Affected scope:** §I.1 lines 32–35; §I.2 lines 42–58.

"+5% interest / cycle" and "+3% interest / cycle" imply recurring debt growth, but the settlement section does not state whether interest compounds, when it is applied relative to repayments and debt-crisis checks, or how it is rounded.

### 3. Nit — "Deployed once … permanently" has an unclear scope
**Affected scope:** §IV line 135.

This can mean once per weapon per campaign, once per target, or one permanent deployment after which no further use is possible. "Permanently" could also describe the statistical effects rather than deployment availability; the sentence does not distinguish those interpretations.

### 4. Nit — Two Threat Score inputs have unstated populations/resolution states
**Affected scope:** §VI.1 lines 188–189.

"Unresolved threat News Events" does not define which news categories count or how they become resolved. "Average national Regulatory Grip" does not identify whether the average covers all known nations, only foreign powers, or a filtered set such as hostile nations, which matters when no nations qualify.

**Overall:** The document is well organized and its broad system narrative is understandable, but its as-built numerical reference often stops before specifying resource ownership, lifecycle transitions, or formula inputs. The highest-priority clarifications are the DA debit account, AMS ledger lifecycle, Five-Year Plan resource/completion rules, and mandate/news-planner flow.
