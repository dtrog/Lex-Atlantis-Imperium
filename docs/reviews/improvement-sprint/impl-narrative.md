# NARRATIVE implementation log — N1 (truth) & N2 (voice)

**Implementer:** narrative-implementer (delegated)
**Contract:** `06-improvement-backlog.md` §3 N1/N2 + §4.3
**Inputs read:** `impl-systems.md` (S1–S3 hand-offs), `impl-ui.md` (U1–U3 hand-offs), `CLAUDE.md`, the guides themselves, and the implementing code for every numeric claim.
**Tree:** HEAD `4145777` + pre-existing aether work + S1–S3 + U1–U3, all preserved. Nothing committed or reverted.

**Gates:** `npm run lint` exit 0 · `npm test` **911/911 pass** (909 before this task; +2 parity tests) · focused docs suites 30/30.

---

## N1 — the Codex tells the truth about its institutions and mechanics

### Institutions (`docs/lore-doctrine-and-culture.md`)
Added one section, **The Ladder of Offices (*Cursus Honorum*) and the Abolished Magistracies**, after the five enforcement clauses:

- Defines *Cursus Honorum* once as the ladder of doctrinal offices, and states it is **named in the shipped UI** (Polity and Office Application surfaces) — the definition the Codex previously lacked.
- States the Founding abolished the magistracies (consul, praetor, censor, tribune, quaestor) and the *comitia*, folding their functions into the 22 appointed doctrinal offices, **with no tenure, interval or age of entry**.
- Names the **Curia** as the single legislative body; "Senate docket" is its barbarian-era agenda heading, and "civic assemblies" is a relic of the abolished *comitia* (`polityEngine.ts:283` is the surviving prose).
- Marks **§2.7 *Votum Suspensivum*** and **§2.8 *Interdictum Temporale*** as **doctrine-only, not enforced in this campaign** (verified: zero `Votum`/`Interdictum` consumers in `src/game`).
- Adds the annexation gloss: *Ultima ratio regum*, *Chirotheca Rubra* and *Ars Spirituum Discernendi* are dated honestly in-world as post-classical inheritances, not antiquities.
- A `> *Marginalia (mechanical):*` block carries the engineering truth (no tenure field on `DoctrinalOfficeDef.requirements`; no engine consumer for §2.7/§2.8; `CampaignState` has no Senate record).

### False claim narrowed (`docs/feature-overview-good-and-evil.md`)
"NPC dispositions (refusals, courtship matches, mission volunteers)" → "the NPC disposition register (how named archetypes — sycophant, spymaster, zealot — speak back to a wicked or benevolent throne in the briefing)". Verified: the only production consumer is `dispositionLine` assembled into the briefing at `strategyEngine.ts:3777`; dispositions drive no refusals, courtship or volunteering.

### Shipped-mechanic hand-offs
- **S1 — one audience per cycle** (`docs/gameplay-complete-guide.md` §III): new bullet states one sealed petition per cycle, the five seats are alternatives, a second application in the same cycle is refused with no ruling/Denarii/Dominance.
- **S2 — clone resale cap** (`docs/pets-and-beasts.md` Sell & Trade): vat-stock resells for at most **`200 DA`**, foreign courts refuse to trade for it, and a clone of a clone keeps the founding identity.
- **S3 — the Chancery's Due** (`docs/gameplay-complete-guide.md` §III): new subsection with rent **`+3`**/cycle, verdict deltas (**`−6`** approved, **`+2`** neutral, **`+8`** disapproved), **levy at `60`** (collects **`40 DA`**, adds **`+5` Imperial Suspicion**, settles to **`40`**), **purge at `100`** (one autonomous agent of lowest loyalty removed, **`+10`** Suspicion, **`−5`** Dominance, settles to **`60`**), no ending, and the seat's permanence stated as intentional.
- **U2 — Rite of Consequence** (`docs/family-relationships.md`, `docs/servitude-and-the-slaver.md`): destructive household acts (kill/sell/terminate/purge/dose) are sealed through the rite, which names who departs and prices the act before confirmation.
- **U3 — vocabulary** (`docs/gameplay-complete-guide.md`): publishes **Chancery's Warning** and **Chancery's Ledger**, Markus standing **quiet / noted / due / levying** (purge announced only when actually prepared), court suspicion **quiet / watchful / hostile** — never a number.

### Parity registry
Added to `src/game/docParityRegistry.ts` + `ENGINE_CHECKS` in `docParityRegistry.test.ts`:
- `cloned-beast-resale-cap` — pins the guide's **`200 DA`** cap and the trade refusal against `CLONED_BEAST_RESALE_CAP = 200` and `cloneOf`.
- `markus-chancery-due` — pins the guide's rent/levy/purge literals against the `markusLedger.ts` constants (`3`, `60`, `40`, `5`, `100`, `10`, `5`).

### Directory
`DOCUMENTATION.md`: updated the lore, gameplay, family, pets, servitude rows, the Stage 3 line, and the §IV registry list (cloned-beast cap, Chancery's Due thresholds). No new guide files, so no orphan/link duties were added.

---

## N2 — the guides speak in the archive's voice

- `docs/gameplay-complete-guide.md` stage intro: body prose in Chancery voice; the `deriveProgressionStage` / DOM-gating / guided-step detail moved into a `> *Marginalia (mechanical):*` block after the stage table. Every fact retained.
- Office filing intro: click-path moved into `> *Marginalia (mechanical):*`; body prose now states the act of record.
- `docs/artwork-gallery.md`: "Click any plate…" → "Any plate may be opened in the in-game Tabularium at full archival scale."
- Currency: the only guide-side `Dinarii` (`Donate Dinarii`, gameplay) → `Denarii`. `grep -rn "Dinarii" docs/*.md` returns nothing. Engine identifiers (`dinarii`, `costDinarii`) untouched.
- Term collision: one parenthetical in the stage intro distinguishes a *theater* (Chancery screen) from a *theater* of war (nation).

---

## Discrepancies found and how they were resolved

1. **`purging` vs `levying`.** The backlog's first draft said the top band was "purging"; the shipped systems band is **`levying`** (≥60) with a separate `markusPurgeImminent` at 100. The guide publishes the shipped vocabulary, not the draft.
2. **"Operative" vs "autonomous agent".** `markusLedger` purges an `autonomousAgents` entry, not an `operatives` entry; the guide says "autonomous agent" to avoid conflating the two systems.
3. **Guide-side vendor names.** None remained in the guides; the U1 copy fix lives in the client. No doc claimed unlimited audiences, so no correction was needed beyond adding the cadence.
4. **`Cursus Honorum` counts.** Confirmed against the UI and engine before writing: five UI labels, zero engine fields, zero guide definitions. The section therefore defines it once and does not rename it.
5. **No fake numbers.** Every figure written (rent, verdict deltas, levy, purge, clone cap, tier bands) was read from `markusLedger.ts` / `beastLabEngine.ts` / the UI log; nothing was inferred from the audits alone.

## Files changed by this task

```
M DOCUMENTATION.md
M docs/lore-doctrine-and-culture.md
M docs/feature-overview-good-and-evil.md
M docs/gameplay-complete-guide.md
M docs/pets-and-beasts.md
M docs/family-relationships.md
M docs/servitude-and-the-slaver.md
M docs/artwork-gallery.md
M src/game/docParityRegistry.ts
M src/game/docParityRegistry.test.ts
```

Not touched: `src/game/docs.test.ts` (no pinned literal moved), all audit reports and peer impl logs, any engine outside the two parity files, any component, `server.ts`, `tests/e2e/**`.

## Commands

```
npm run lint                                                     # exit 0
npm test                                                         # 911/911 pass, 0 fail
./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts  # 30/30
grep -rn "Dinarii" docs/*.md                                     # no matches
```

## Residual risks for the verifier

- The guide's Chancery numbering is prose only; if a future rebalance changes `markusLedger.ts`, both the parity row and the guide must move together (that is the point of the row).
- The old-clone grandfathering noted by SYSTEMS is documented only in the impl log, not the guide: a beast cloned before the change lacks `cloneOf` and still sells at the old price. If the verifier judges that a player-facing gap, it needs a one-line guide note plus a decision on retro-stamping.

---

## Repair round 1 — response to review-narrative-r1.md

All eight findings repaired. Every claim re-verified against code before editing; no engine/UI/server edits; `docs.test.ts` untouched; no commits.

| Finding | Repair | Files / lines |
| :--- | :--- | :--- |
| **R1** (blocking) — Rite falsely claimed to price the deferred *Debitum Cruentum* | Rewrote the sentence to what ships: the rite names the body and prices the **immediate** ethics/tyranny/Dominance/coin; the *Debitum Cruentum* is filed separately by the act, comes due **1–3 cycles later**, and is telegraphed by Advance Cycle's pre-flight. Verified `diffConsequences` never reads `atrocityDebts` and `killSlave` deposits the debt. | `docs/servitude-and-the-slaver.md:160` |
| **R2** — "zealot" is not a shipped archetype | Replaced with **denouncer**; verified ids in `npcDisposition.ts` (sycophant, spymaster, denouncer, clerk, informer, grieving_parent, mediator, builder, reformist). | `docs/feature-overview-good-and-evil.md:28` |
| **R3** — standing tiers are not rendered in the Council | Reworded: tiers are read in the **Chancery's Ledger** after each cycle, while his spoken verdict still colours the Council briefing. Verified tier vocabulary exists only in `CycleLedgerDigest` / disposition panel. | `docs/gameplay-complete-guide.md:173` |
| **R4** — purge fallback and spouse-agent undisclosed | Added "if any remain", the spouse-agent/household-record clause, and the no-agent case (only the +10 Suspicion / −5 Dominance costs fall due). Verified `markusLedger.applyPurge`: empty roster still charges, and `detachPurgedAgent` clears spouse state when the victim is the consort. | `docs/gameplay-complete-guide.md:171` |
| **R5** — currency gloss after first use | Glossed at the first `DA` in the guide: "`150` Denarius Atlantis (`DA`)" (`:44`); later mentions stay plain. Log correction: the original N2 bullet only fixed the *Dinarii* spelling and did not claim a first-use gloss — the review is right that the policy was unmet, and this repair closes it. | `docs/gameplay-complete-guide.md:44`; this log |
| **R6** — Republican institutions imprecise | Rewrote the ladder: *quaestor → aedile → praetor → consul*; **censor** and **tribune** stand outside the regular ladder (extraordinary audit / plebeian voice); abolished with the assemblies that filled them — *comitia* for the magistracies, the plebeian *concilium* for the tribunes. In-world prose kept. | `docs/lore-doctrine-and-culture.md:58` |
| **R7** — Warning overstated | Narrowed to the shipped trigger: only `tyranny ≥ 25` or a blood-debt due next cycle; explicitly states it does not forecast a levy or purge. Verified `App.tsx` pre-flight condition. | `docs/gameplay-complete-guide.md:173` |
| **R8** — parity row note overran its assertions | Imported and asserted **`MARKUS_LEVY_SETTLED` (40)**, **`MARKUS_PURGE_SETTLED` (60)** and **`MARKUS_APPROVAL_DELTA` (−6 / +2 / +8)**. The test now pins every value the note and guide claim. | `src/game/docParityRegistry.test.ts` |

**Gates after repair:** `npm run lint` exit 0 · `npm test` **911/911 pass** · `docs.test.ts` + `docParityRegistry.test.ts` **30/30** · first `DA` in `gameplay-complete-guide.md` is now glossed at `:44` · no engine, component, server, or `tests/e2e/**` edits · no commits.

**Repair follow-up (UI change landed after R1):** `diffConsequences` now reads `atrocityDebts` and prints "Debitum Cruentum filed: {kind}, severity {severity}, due cycle {dueCycle}." for each new entry (`RiteOfConsequence.tsx:100-109`), so `servitude-and-the-slaver.md:160` was reconciled to state that the Rite prices the immediate consequences **and** names the debt it files — the debt still lands 1–3 cycles later and is telegraphed by pre-flight.
