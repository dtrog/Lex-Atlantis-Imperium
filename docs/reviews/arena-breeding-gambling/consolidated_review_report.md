# Consolidated Review — docs/arena-breeding-gambling.md

**Pipeline:** I ran stages 5 to 8 uninterrupted. Stage 9 (Implementation Readiness) did not apply: the document has no implementation-plan section, so DetailedRange = N/A.

**Stage reports:**
- [`zoom_out_report.md`](zoom_out_report.md): Stage 5
- [`comprehension_report.md`](comprehension_report.md): Stage 6
- [`critic_report.md`](critic_report.md): Stage 7
- [`intermediate_zoom_out_report.md`](intermediate_zoom_out_report.md): Stage 8

**Reviewers:**

| Stage | Reviewers |
| :--- | :--- |
| 5 | egm-zoom-out, egm-inventive-catalyst |
| 6 | egm-comprehension |
| 7 | egm-design, egm-structural, egm-style |
| 8 | egm-zoom-out |

**Failed reviewers:** none in the final run. An earlier parallel attempt aborted on HTTP 400 and HTTP 402 errors and produced no findings. The Stage 5 report survived from that attempt; I read and accepted it.

**Goldfish context:**
- Docs: `artwork-gallery.md`, `eugenics-doctrine.md`, `family-relationships.md`, `finance-engine.md`, `pets-and-beasts.md`.
- Engines: `arenaGear.ts`, `arenaCircuitEngine.ts`, `beastArenaEngine.ts`, `raceEngine.ts`, `imperatorTemperament.ts`.
- Left out: 18 image links, which reviewers cannot read. There were no URLs or out-of-workspace links.
- Not in context: `combatEngine.ts`, `spectacleInterventions.ts`, `warProfessionEngine.ts`, `madchenEngine.ts`, `viceEngine.ts`. Any claim that depends on one of these is **unverified**.

**Calibration:** `feature-spec-standard` assumes a forward-looking proposal. This document is an in-game Codex manual, and CLAUDE.md says "Docs are gameplay … authoritative feature specs". I consolidated the reviewers' Blockers for missing Problem, Goals, Alternatives and Risks sections into one decision for the owner, D1. I did not count them as defects. Stage 8 independently recommends the same.

**Verification tags:**
- **[V]**: I checked it against the code myself; the file and line are cited.
- **[R]**: a reviewer verified it from the supplied context.
- **[U]**: unverified.

---

## 🔴 Blockers

The authoritative specification contradicts the engine. These must be fixed because the in-game Codex tells players the wrong rules.

**B1. The race payout and stake rules are documented wrong. [V]**
- Location: §VII.2 *"Wagering, Doping & Mid-Race Sabotage"*. The doc says: "stakes clamp to **`10–1000 DA`**, and the winner's purse is **`300 + 40 × prior races won`** DA".
- What the code does:
  - The win prize is `(purse + 250 + 2×spectacle + 2×wager) × boredomPenalty × (1+streakBonus)` (`raceEngine.ts:1056`).
  - The boredom penalty can reduce the prize by up to 30% (`:1050`). The streak bonus can raise it by up to 25% (`:1051`).
  - A loss pays a flat `min(2×spectacle, 59)`.
  - The opening wager clamps to 10–1000 (`:410`). Mid-race bets clamp to **10–500** (`:680`).
- Fix: state both stake ranges and relabel `300+40n` as the *purse base*. Then either give the whole prize formula or point to `resolveRace`. See D2 for how to choose.

**B2. The settlement rules for two markets are undefined or wrong. [V]**
- Location: §VII.2. The markets are listed as "**Spectacle**, **Last Place** (most humiliated)".
- What the code does:
  - The Spectacle market settles when the target's `humiliation >= 40` (`raceEngine.ts:1089`).
  - Last Place ranks by `humiliation + comedy/2` (`:1075`), not by humiliation alone.
- Fix: give each market a one-line "pays if…" rule.

---

## 🟡 Majors

**M1. The penalty tuples for lethal cards are scattered and read as contradictory.** [R]
- Location: §II.1 *"Squad Deployment & Rewards"*. The confusing sentence is: "A Mädchen who *loses* her *Ludi Unterkind* card is the exception to the general owned-fighter tuple".
- Six reviewers raised this independently (C5, D16, S7, ZO-5, Z8-3, and structural finding 7).
- Fix: replace the prose with one table.
  - Rows: ridicule loss, ridicule survivor, Mädchen kill, Mädchen loss, owned-fighter loss, owned-fighter win.
  - Columns: Dominance, Ethical, Tyranny, Shadow.
  - Make this table the single source of truth.
- *Contested sub-claim:* the reviewers said `artwork-gallery.md` contradicts this document. It does not. Its `−2/−8/+4` tuple applies only to owned fighters (`artwork-gallery.md:154`), and that matches line 53. [V]

**M2. Demands are described as tests of the player's build, but only the bracket is checked. [V]**
- Location: §II.2 *"Imperator Demands, Temperament & Humiliation Lore"*.
  - The doc says "plus a spectacle floor reachable by a cinematic victory". The demand floor is `Math.min(30, …)` (`arenaCircuitEngine.ts:267`), so a cinematic victory always clears it. `requiredTags` is empty.
  - The doc also says "A sadistic throne issues arena demands". [R] Benevolent and pragmatic thrones issue demands too.
- Fix: state that a demand is satisfied by the bracket alone. Drop the word "sadistic" from that sentence, or qualify it.

**M3. "Safe Wagers" overclaims. Odds lock when the bet is placed, but the player can still steer the outcome afterwards.** [R]
- Location: the §IV heading *"Gambling & Economics — Ludi Cursus & Safe Wagers"*, and §VII.3, where the player can Aid, Humiliate, release hazards, or Enter Track after betting.
- The edit to the document is small: retire "Safe" and keep the "No Betting-Created Debt" rule, which is true.
- The exploit itself is game design and goes to the backlog (D3).

**M4. The title and headings promise breeding content that this document does not contain.** [R]
- Location: the H1 *"The Amphitheatre Economy…"*, the filename `arena-breeding-gambling.md`, and the heading §VII.1 *"Entrant Phenotypes, Breeding & Stats"*.
- Four reviewers raised this (C8, structural finding 5, S3, ZO-8). Breeding lives in `pets-and-beasts.md`.
- Fix:
  - Retitle, and relabel §VII.1.
  - Drop the orphaned `lore_breeding_ledger.jpg`.
  - Rename the file only after checking every reference to it in `DOCUMENTATION.md` and `docs.test.ts`.

**M5. The "Inbred Stock: unlucky rolls" cell contradicts the engine.** [R]
- Location: §VII.1 table row *"Inbred Stock | Smaller rig, unlucky rolls, elevated Comedy score"*.
- What the code does: race noise is deterministic. At generation 3 and above, inbreeding gives a net race **bonus** of `−4+6` speed, `+4` stamina and `+10`/`+20` comedy.
- Fix: describe the generation modifiers accurately. Whether the bonus is good design is a separate question for the D3 backlog.

**M6. The "AP-only" headline is contradicted by the spectator and cinematic modes.** [R]
- Location: the §I heading *"AP-Only 3D Combat"* versus §II.1 Spectator Sands, where fighters "resolve every turn themselves".
- Spectator wins still count toward `gladiatorWins`.
- Fix:
  - Soften the headline to "all *tactical* combat is AP".
  - State which counters spectator and cinematic wins advance, including whether `tournamentsWon`/circuit rank moves. [U]

**M7. The removal and remains claim is inaccurate.** [R]
- Location: §VII.3. The doc says "**Decapitate** and **Familicide** remove the victim from the realm and queue every body for the **Libitinarius**".
- What the code does: `removeRacerEntity` drops rival entrants (`rival:*`) without writing a remains record.
- Fix: say "every household victim".

**M8. "Circuit Ledger" is easily confused with the arena's circuit rank.** [R]
- Location: §VII.3 *"persisting in the **Circuit Ledger** alongside **Arena Favor**"*.
- `raceRecord` is separate from `arenaRecord.tournamentsWon`, and races never advance the circuit rank.
- Fix: rename the race ledger, or state the split explicitly.

**M9. The document copies code-level constants, which has already caused drift (the root cause of B1, B2 and M5).** [R]
- Location: §VII.2 odds and overdose formulas, and the §III gear table.
- See D2 for the choice.

**M10. Undefined terms and mechanics make the document hard to follow for a reader who comes to it cold.** [R]
- Location: Stage 6 findings 1–4 and 6–7. These cover:
  - Stage tokens: `magistrate`, `domus`, `hegemon`.
  - Currencies and stats: DA, Dominance, Glory, Arena Favor, Crowd Fervor.
  - Squad roles.
  - Combos and primes.
  - Project terms: Unterkind, Libitinarius.
  - The demand lifecycle, which lasts about one cycle.
- Stage 8 recommends **linking** to one shared glossary and stage ladder rather than growing this file.

**M11. Engine-only stage gate. [V]**
- Location: §VII intro, which says the race is gated to *"`domus` / `hegemon`"*.
- `raceEngine.ts` has no stage check. `startRace` only refuses when a race is already running (`:406`).
- Fix: either state that the gate is enforced only in the UI, or add the check to the engine. That is a code decision.

---

## 🟢 Nits

- **N1 [R]:** The doc mentions `fighterLethality` ("8% … no runtime consumer") and `infamyBonus`, but neither value is read by the engine. Remove them from the player-facing text, or wire them up.
- **N2:** The line 41 meta-note, "exception to the corpus's usual DOM-omission rule", should be cut down to "disabled but visible".
- **N3:** Some prose uses intensifiers where it should give numbers: "massive", "huge", "steep", "high".
- **N4:** Some statements are repeated:
  - "retired" appears twice, and "non-combat" appears five or more times.
  - The gambling basics appear in §I, §IV and §VII.
  - The humiliation lore appears three times.
- **N5:** The `§` sign is used both for document sections and for Codex clauses. Use anchor links for the sections.
- **N6:** Cross-doc links point to whole files only (lines 79 and 250). Add section anchors.
- **N7:** Several images sit next to the wrong section: the breeding ledger under Demands, the manciparius image under Gambling, and the menagerie image after the armory.
- **N8:** The gear table's Effect column mixes effects with requirements. The minus signs `−` and `-` are mixed, and the mermaid labels use `\n`.
- **N9:** Lore epigraphs are not marked as non-normative. The §V.1 table of eras is flavour only.
- **N10:** The Mädchen +30 DA / +5 Glory reward appears twice. Label one "on graduation" and the other "per settled contract".
- **N11:** "Non-combat" racing includes maulings and Familicide. Reword it to "no squad combat".
- **N12:** The doc uses the term inconsistently: "Mädchen" with and without the umlaut. It also uses "spectacle" as a mode, a market and a bonus.
- **N13:** §VIII claims test coverage but does not say what the tests verify.
- **N14:** The doc does not give the sabotage cost (120/150 DA), the alcohol dose cost, or the full overdose collapse condition (it also needs doses ≥2, stamina ≤20, or withdrawal ≥50).

---

## Owner decisions (not document defects)

**D1. Spec-template sections.**
- The structural and design reviewers raised four Blockers: Problem Statement, Goals/Non-Goals, Alternatives Considered, and Risks & Mitigations.
- My recommendation, which Stage 8 shares, is **reject** for a Codex manual.
- Record the project position once in `DOCUMENTATION.md`: "Docs are as-built gameplay manuals, not proposals".

**D2. Figures policy for the §VII.2 and §III numbers (the root cause of B1, B2 and M9).** Choose one:
- **(a)** Reduce these sections to player-facing rules and point to the code constants.
- **(b)** Keep the exact figures and add a docs-parity test against `ARENA_WEAPONS`, `ARENA_CIRCUIT_RANKS` and the odds functions. `arenaGear.test.ts` already does this for the gear table.

**D3. Game-design backlog.** These are not document edits. They were raised by IC-1 to IC-6 and by design findings 2–4, 7 and 11:
- The player can bet and then intervene, and First Blood bets are mispriced.
- The race prize is uncapped: there is no per-cycle race limit, and side bets are append-only, so saves grow.
- Loans can fund gambling at a profit, and the `gambling_addict` deed cannot be reached through gambling.
- Demand tags are never checked, and sadistic demands steer the player toward lethal cards.
- Lethal household cards have no confirmation step, last-heir guard or clone hedge.
- One `attackBonus` stat serves both combat and racing pace. A single purchase arms every fighter, and loadouts are not cleaned up when a fighter dies.

**D4. Content, rating and policy exposure** (design finding 9).
- The game includes lethal arena content involving minors: Ludi Unterkind, heirs on the sand, doped and decapitated child racers, and Mädchen cadets.
- Stage 8 recommends that this decision live in a project-level policy document, not on this page.

---

## Traceability Matrix

Stage key: S5 = Stage 5 (ZO = zoom out, IC = inventive catalyst). S6 = comprehension (C). S7 = design (D), structural (St) and style (Sy). S8 = Z8.

| Consolidated | Raw findings |
| :--- | :--- |
| B1 | ZO-1, IC-7, D3, D5, Sy1, Z8-2 |
| B2 | D5, Z8-2 |
| M1 | C5, D16, St7, ZO-5, Z8-3, IC-10 |
| M2 | D6, ZO-6, IC-2, C7, Z8-5 |
| M3 | D2, IC-1, St6, Z8-5 |
| M4 | C8, St5, Sy3, ZO-8, D10, Z8-4 |
| M5 | D10, IC-4(b), Z8-4 |
| M6 | D8, IC-3, Z8-5 |
| M7 | D7, ZO-9, Z8-5 |
| M8 | ZO-3, C7, Z8-5 |
| M9 | ZO-2, Sy4, Z8-2 |
| M10 | C1, C2, C3, C4, C6, C7, C9, C10, D12, Z8-1 |
| M11 | D13 |
| N1 | ZO-4, IC-9, C11, Sy11 |
| N2 | ZO-7, St13, Sy9 |
| N3 | Sy6 |
| N4 | Sy2, Sy8, St14, IC-10 |
| N5 | St9 |
| N6 | St10 |
| N7 | St11, ZO-8 |
| N8 | St12 |
| N9 | St15, C15, Sy7, Sy13 |
| N10 | C11, D16 |
| N11 | C12 |
| N12 | Sy14, D12 |
| N13 | Sy5 |
| N14 | D14, C13, ZO-1 |
| D1 | St1, St2, St3, St4, D1, Z8-1 |
| D2 | ZO-2, Z8-2 |
| D3 | IC-1–IC-6, D2, D3, D4, D7, D11, C12 |
| D4 | D9, Z8-1 |
| *Rejected* | Sy10 (the "four cards vs five" count; the section lists four cards plus a rules bullet). ZO-5 cross-doc tuple contradiction for `artwork-gallery.md` (the tuples match; see M1). |
| *Unverified* | C14, C16, C17; all claims sourced from `combatEngine`, `spectacleInterventions`, `warProfessionEngine`, `madchenEngine`, `viceEngine`; the pet-arena-disposition claim at `family-relationships.md:83`. |

**Totals:** 🔴 2 Blockers · 🟡 11 Majors · 🟢 14 Nits · 4 owner decisions.

---

## Resolution (2026-12-12)

**Owner decision D2: option (b).** The document keeps its exact figures. A docs-parity test now pins them to the engine: `src/game/arenaDocParity.test.ts`, 5 tests. The tests read the numbers from this document's tables and prose and run the live engines against them. I checked the tests by mutating the document four ways; each mutation made a test fail:
- a ridicule Ethical value
- the bet clamp
- the prize formula
- the Spectacle threshold

| Item | Status | Change in `docs/arena-breeding-gambling.md` |
| :--- | :--- | :--- |
| B1 | ✅ fixed + tested | §VII.2 now gives both stake clamps (`10–1000` opening, `10–500` mid-race), the purse base, the full win formula with boredom and streak, the loss payout, and the boredom rule. |
| B2 | ✅ fixed + tested | The §VII.2 market table has a new "Pays if" column, covering the Last Place ranking and the Spectacle threshold `humiliation ≥ 40`. |
| M1 | ✅ fixed + tested | The scattered prose tuples are replaced by one **Card Outcomes** table of 6 rows, checked against `applyCombatOutcome`. |
| M2 | ✅ fixed | §II.2 now says: every temperament issues demands; the floor is ≤ `30` and any victory in the bracket fulfils it; flavour text is not checked; a 3D win counts as a Beast Hunt; a demand lives 2 cycles; races never advance the circuit. |
| M3 | ✅ fixed | The §IV heading "Safe Wagers" becomes "Cash-Only Wagers". A new **Odds Lock at Placement** rule says that later interventions are not re-priced. |
| M4 | ✅ partly fixed | §VII.1 is retitled "Entrant Phenotypes & Stats" with a pointer to the breeding owner doc. The breeding-ledger image moved next to the phenotype table. The filename is unchanged because it is referenced in `DOCUMENTATION.md`, `DocsBrowserView.tsx`, and tests. |
| M5 | ✅ fixed | The Inbred and Monstrous rows now state the real generation modifiers. "Unlucky rolls" is removed. |
| M6 | ✅ fixed + tested | §I now says "all *tactical* fighting is AP" and names the two modes that resolve on their own. Spectator Sands counters are stated and tested. |
| M7 | ✅ fixed | Remains now cover "every household victim", and the text says rival entrants leave no record. |
| M8 | ✅ fixed | "Circuit Ledger" becomes **race ledger** (`raceRecord`), separate from the circuit rank. |
| M9 | ✅ addressed by D2(b) | The parity test is the drift guard. |
| M10 | ⏸ deferred | Stage 8 recommends a shared glossary and stage-ladder page, not more text in this file. |
| M11 | ✅ documented | §I states that the stage gate lives in the Arena view, not in `raceEngine.ts`. Adding an engine-side check is a code decision for D3. |
| N2 / N11 / N14 | ✅ fixed | The DOM-omission meta note is cut. Racing is "no squad combat". Sabotage costs and the overdose collapse condition are added. |
| Other Nits | ⏸ open | — |
| D1, D3, D4 | ⏸ owner | — |

Verification: `npm test` 858/858, `npm run lint` clean.
