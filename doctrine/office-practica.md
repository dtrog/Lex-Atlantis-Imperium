# Doctrinal Office Practica — The Five Offices at Work (Waves 16–38)

> **Codex Classification:** Volumen XIV (*Anima Imperii*) · The Five Doctrinal Offices of the Sand, the Alembic, the Mind and the Grave
> **Principium:** *"Officium tenet; opera facit."* — The office is held; the work is done.
> **Archival Seal:** *Recorded by the Chancery of Markus Vellus, Magister Umbrae (§2.10), at the request of the five offices*

![The Libitinarius — Undertaker of the Marble](../src/assets/images/lore_libitinarius_mortuary.jpg)

> *Markus Vellus:* "A seal on a door is only paint. In the sixteenth wave the five offices of the sand were given hands: the **Eugenicist** cuts a new strain from living flesh, the **Chemist** bends a mind with a draught, the **Psychiatrist** reshapes an inmate's psyche, the **Executioner** pronounces a sentence the city remembers, and the **Libitinarius** chooses what the dead pay forward. Hold the office — or hold the Imperium — choose one subject, choose one protocol, and the ledger changes. **One practice per office each cycle.** The callings remain the callings; these are the offices' own powers. In the eighteenth wave I read every protocol before it is performed — SEALED, NOTED, FLAGGED — and the officeholder's ledger remembers."

> *Markus Vellus (Wave 22):* "In the twenty-second wave the Chancery opens its **Purse**: on each cycle one protocol per office is marked on my docket, and when it succeeds while I hold the seat my clerk counts out **10 DA** — after the audit has taken its due. The offices also got wordless **crests**, the pavilion sigils learned to turn and breathe, the Chemist's third draught at last stops changing the flesh, the Executioner's farce pays what the crowd actually brings, and a single point of aether headroom is now enough for the Libitinarius's study. The 97 archival plates are untouched."

> *Markus Vellus (Wave 24):* "In the twenty-fourth wave the Chancery counted the price of mercy and found it had been overpaid. **Care** is now one act per patient per cycle — **`+2` Ethical Score**, not `+6` — and the ledger remembers the cycle. The **Chemist** distils for **`15 energy`**. The **Eugenicist**'s Legion and Venator strains leave the arena condition **Steady**, only the Oracle keeps **Lucid**, and every splice overwrites whatever came before. The **Aether Coil** doubles what a broken captive yields while its price in blood and debt stays the same. And the **Libitinarius**'s card now shows the aether grid as pips — `{stock}/{cap} aether · {headroom} free · Study up to +20`."

> *Markus Vellus (Wave 26):* "In the twenty-sixth wave I turned to the fine print. The Imperator's arena favour now weighs on every *Ludi Cursus* purse in 25-point tiers — the **`+2`** the Libitinarius's Grave lays on that favour at last has a price on the track. The **Executioner**'s card shows the farce's purse before the axe falls (`office-executioner-preview`), the **Chemist**'s roster prints the dose it will clamp (`Dose N/2`), and the **Psychiatrist**'s spectacle selector lets you read the mind you are about to hand to the mob. No new fields and no new save — only the numbers where the player can see them."

> *Markus Vellus (Wave 29):* "In the twenty-ninth wave the mob is handed its arithmetic before the gate opens. The Psychiatrist's card prints the base statline the inmate will carry onto the sand before any calling boon — the same helper the bout applies, the same base the bout fields — and the asylum ledger names the condition the arena will meet, even when enslavement moved it to the slave twin."

**Wave 22 at a glance.** (1) **Balance:** Chemist third+ doses add no stat bumps and no health delta (valid in-range stats and `1–100` health stay put, while corrupt/missing stats are normalized through `safeStats` and health clamps `1–100`); Rooster Farce pays `50 + round(intel × 1.1)` (intel clamped `0–100`); Anatomical Study is available whenever `headroom > 0` and fills `min(20, max(0, aetherCapacity(campaign) − max(0, finite(energyStockpile))))`; Devout also adds `+4` shield (label `Devout — +15% max HP (min +2), +4 shield, −5% attack`); the legacy `experimentGenetics` refuses a living Tier 3 slave and shares the office's once-per-cycle lock. (2) **The Chancery's Purse:** `CHANCERY_PURSE_DA = 10`, `chanceryChoiceProtocolId(officeId, cycle)` rotates the docket, and a marked success in power pays `+10 DA` after the audit suffix. (3) **Graphics:** six original **512×512 crests** in `src/assets/images/crests/` via the standalone `src/game/officeCrests.ts` registry (not in `ASSET_PATHS`), an animated glyph pivot and holo ring per 3D office pavilion. The full rules, tables and edge cases are below; the 97-plate artwork catalogue is unchanged.

**Wave 24 at a glance.** (1) **Care:** `rehabilitateInmate` is once per inmate per cycle (`AsylumInmate.lastCareCycle?: number`), refuses a repeat with **`Already received care this cycle.`** and returns the campaign unchanged, and pays **`+2` Ethical Score** (was `+6`); `psyche +30`, `criminalRecord −15`, `psychState = 'steady'`, the `mercy` deed and the briefing are unchanged; the next cycle reopens care and legacy saves without the field stay eligible. (2) **Chemist:** `costEnergy` `20` → **`15`**. (3) **Eugenicist:** every splice writes its own condition — **Oracle** `lucid`; **Legion/Venator** `steady`, clearing a prior Lucid. (4) **Aether Coil:** `infoYield` `1.0` → **`2.0`** (payouts `40`/`200` DA at intel `20`/`100`; Truth Serum stays `32`/`160`). (5) **Libitinarius:** the office card body shows `data-testid="office-aether-pips"` — 15 or 25 pips for `300`/`500` capacity, filled by `floor(stock / 20)`, with `{stock}/{cap} aether · {headroom} free · Study up to +20`. No new save field beyond the optional `lastCareCycle`; §XIII has the exact rules.

**Wave 26 at a glance.** (1) **Favour pays:** `arenaFavorPrizeMultiplier(favor)` (`raceEngine.ts`) is `1 + 0.05 × tier` with `tier = clamp(floor(clamp(finite(favor), −100, 200) / 25), −4, 8)` — `0–24` is ×1, `25` is +5%, `200` is +40%, `−100` is −20%, `NaN` is ×1. It multiplies **only the winning *Ludi Cursus* purse, before `Math.round`**; the losing prize and the post-race `round(imperatorScore / 10)` gain are untouched. A non-neutral win appends **`The Imperator’s favour lifts the purse by ${|tier| × 5}%.`** or **`The Imperator’s favour dims the purse by ${|tier| × 5}%.`** to `message` and `markusBriefing`; neutral winners keep `Race won.`. The Libitinarius's Grave (`imperatorArenaFavor +2`) finally pays off through the track. (2) **Rooster Farce:** `roosterFarcePurse(intel)` = `50 + Math.round(clamp(round(finite(intel, 20)), 0, 100) * 1.1)`, shared by the protocol branch and the new `intel?: number` on Executioner subject options; the card renders the live **`office-executioner-preview`** sentence. (3) **Chemist:** slave subject detail appends **` · Dose N/2`** (dose floored and clamped `0–2`); prisoners keep `War captive · <psych label>`. (4) **Psychiatrist calling:** Ludi Asyli spectacle subjects print **`psyche P · <psych-state label>`** via `psychStateLabel(stateOf(campaign, p.id))` — the **effective** arena state, so an enslaved inmate shows its `slave_asylum_<id>` twin's condition; Libitinarius keeps bare `psyche P`. No save shape changes; §XIV has the exact contract.

> *Markus Vellus (Wave 34):* "In the thirty-fourth wave I hung the docket outside the door. No need to open the office to read what the Chancery will mark next cycle — and when the Chemist or the Eugenicist brings a slave before the bench, the ledger lays the true numbers on the table instead of one line of prose. The purse has not moved a denarius; only now you can see it coming."

> *Markus Vellus (Wave 38):* "In the thirty-eighth wave the Chemist and the Eugenicist were made to show the flesh before the knife. No more guessing what a draught takes or what a splice gives: the card prints the exact before and after, the clamped numbers and the cap. The rite is unchanged — only now you read the dose before you pay for it."

**Wave 29 at a glance.** (1) **One arithmetic for preview and sand:** `previewPsychArenaStats(state, base)` (exported from `officePractices.ts`) and `applySubjectPsychologyToEncounter` both run through the private `applyPsychStateToStatline(state, stats)`; the live helper's behaviour is preserved. (2) **The base is shared:** `combatEngine.ts` exports `LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const`, and `boutStats.ludi_asyli` takes its `hp`/`attack` from it (the generated unit's shield stays `0`). (3) **The Psychiatrist's card prints it:** only the Psychiatrist renders `data-testid="office-psych-arena-preview"`, inside the collapsible office body after the subject box and before the protocol grid, from the **effective** state `stateOf(campaign, selectedSubject.id)`. (4) **The asylum card names the condition:** the Polity asylum line is `psyche {inmate.psyche} · {psychStateLabel(psychState)}` with `data-testid="inmate-psych-state-<id>"` and `data-psych-state={psychState}`, where `psychState = stateOf(campaign, inmate.id)` follows an enslaved inmate's `slave_asylum_<id>` twin. No new save field, no new gate, no engine rule change.

**Wave 34 at a glance.** (1) **The next docket is readable while the card is shut:** every office card prints, after its toggle button and outside the `hidden={!open}` body, a line with the test id `office-next-docket-<office>` (template literal `office-next-docket-${view.id}`) and `data-next-protocol={nextProtocolId}` — title `Next cycle's marked rite (Chancery's Purse).`, text **`Next docket · {nextProtocolName}`** (e.g. `Next docket · Serenity Draught`). It is computed as `chanceryChoiceProtocolId(view.id, nextDocketCycle(campaign.cycle))` and resolved from `view.protocols`; `nextDocketCycle(cycle)` (new export) is `max(0, floor(finite(cycle))) + 1`, so `0 → 1`, `2.9 → 3` and corrupt/negative/missing cycles advance from `0` to `1`. It is deterministic, never gated by Markus's power or the ending, and display-only: the current `markedForPurse` flag and the `+10 DA` purse still read the **current** cycle. (2) **The Chemist and Eugenicist slaves get a ledger:** `OfficePracticeSubjectOption` gains optional `stats`, `health`, `geneticTier`, `chemistDoses` and `psychState` (six optional metadata fields in all once Wave 38 adds `rawHealth`), populated only for Chemist and Eugenicist slave subjects. Inside the body, after the subject box and before the previews/protocol grid, the selected slave prints `office-subject-ledger-<office>` (template literal `office-subject-ledger-${view.id}`): `MGT n · AGI n · INT n · CHA n · CUN n · RES n`, `health n`, plus `Dose n/2` and the full psych-state label (Chemist) or `Splice tier n/3` (Eugenicist). Detail strings, eligibility, prisoners, the other three offices' options and every gameplay rule are unchanged; missing/corrupt values are sanitised and a missing stat block skips only the stat line. (3) **No gameplay or save change:** no field is added to the campaign or save, and no cost, protocol outcome, audit, purse, lock or `detail` string moves. §XVI has the exact contract; §XVII the Wave 38 previews; §XVIII the provenance.

**Wave 38 at a glance.** (1) **One arithmetic for preview and practice:** `officePractices.ts` now keeps the Chemist and Eugenicist protocol constants in shared `CHEMIST_EFFECTS` / `EUGENICIST_EFFECTS` tables, and `spliceOrDose` runs through the new exported `previewChemistOutcome(subject, protocolId)` and `previewEugenicistOutcome(subject, protocolId)` instead of its own copies. The helpers return a `ChemistOutcomePreview` or `EugenicistOutcomePreview` with `strain`, `nextState`, before/after stats, health and stat changes (Chemist also `dosesBefore`/`dosesAfter`/`capped`/`healthDelta`; Eugenicist `tierBefore`/`tierAfter`), clamp stats `1–12`, health `1–100`, doses `0–2` and tier `0–3`, and return `null` for an unknown protocol, a missing subject, missing/non-finite health metadata or a Chemist war captive. Health previews read `rawHealth ?? health` — the Chemist/Eugenicist slave subject options now carry `rawHealth: finite(s.health)` (unrounded) beside the floored Wave 34 `health` — and the real Chemist branch writes `stats: outcome.statsAfter` in both quickened and capped doses, so the outcome and preview agree even on corrupt stats. (2) **The card reads the dose before the rite:** only the Chemist and Eugenicist cards render, inside their `hidden={!open}` body after the subject ledger and before the Psychiatrist/Executioner previews and the protocol grid, one `office-chemist-outcome-preview` / `office-eugenicist-outcome-preview` block. The Chemist header is `Chemist outcome preview · Dose N/2` (plus ` · capped` at two prior doses); each protocol line is the short protocol name, an arrow, the next condition, the stat changes and health, or `stats fixed · only the condition shifts` when capped. The Eugenicist header is `Eugenicist outcome preview`; each line gives the bump changes, health, tier and next condition. (3) **No gameplay or save change:** no new field, cost, eligibility, lock, audit, purse or protocol outcome moves; the same numbers are now produced from one shared source. §XVII has the exact contract and copy; §XVIII the provenance.

**Wave 39 at a glance.** **The ward lets go.** `dischargeInmate(campaign, inmateId)` (`benevolenceEngine.ts`) is the asylum's exit: a **non-enslaved** inmate whose `psyche >= DISCHARGE_PSYCHE_MIN` (`100`) and whose effective condition is `steady` is removed from `asylumInmates` and returned to their origin roster — heir → `dynasty.heirs`, spouse → `spouseState` + agent, everyone else → `autonomousAgents` — each carrying `psychState: 'steady'`, with a `mercy` deed and a briefing. An enslaved body, a patient below the band or a non-steady condition is refused with the campaign unchanged (`===`) and a named reason. The asylum card shows the gold **Discharge** button (`inmate-discharge-<id>`) only when all three hold; no save field is added, because the destination roster is the record. §XIX has the exact contract.

**Wave 40 at a glance.** **Care reaches the twin.** `rehabilitateInmate` on an enslaved inmate now also writes `psychState: 'steady'` and the same `lastCareCycle: campaign.cycle` stamp onto the `slave_asylum_<id>` twin (`Slave.lastCareCycle?: number`), so `stateOf` — the resolver the arena and the card both use — agrees with the care toast. Everything else about care is unchanged (once per cycle, `+2` ethics, `psyche +30`, `criminalRecord −15`, `mercy` deed). §XX has the exact contract.

---

## I. The Offices at Work — One Practice per Office Each Cycle

At **Polity → Arena** (the same arena tab that carries the Eight Callings), the panel **`data-testid="office-practices"`** is mounted in its own full-width **`lg:col-span-12`** block **after `ArenaCallingsPanel`**. Its kicker is **The Offices at Work**, its title is **Doctrinal Office Practica**, and its subtitle is **Hold the office (or the Imperium) · one practice per office each cycle**. Five article cards are drawn in the stable order **`OFFICE_PRACTICE_IDS = ['eugenicist', 'chemist', 'psychiatrist', 'executioner', 'libitinarius']`** — the same five arena-relevant offices that appear as Doctrinal Office callings, now with their own powers. Wave 18 adds an accordion, per-office banner art, per-protocol prices and the Chancery Audit (§VIII–§IX).

**Callings vs. practica.** A *calling* is office-flavoured and **not** office-gated (only the `polity_arena` stage gate applies; see [`docs/arena-callings.md`](arena-callings.md)). A *practice* is the office's own power and **is** office-gated. The gate is exactly `campaign.currentOfficeId === officeId || campaign.currentOfficeId === 'imperator'` (checked by `officePracticeView`):

```
campaign.currentOfficeId === officeId || campaign.currentOfficeId === 'imperator'
```

So an **Imperator** may exercise all five practices, while any other sovereign exercises only the one office they currently hold. The gate is checked in `officePracticeView`; the engine never consults `unlockedOfficeIds` for a practice. A practice then locks its office for the cycle: a new attempt is refused once **`lastCycle[officeId] === cycle`** (the engine writes the floored, non-negative current cycle). One practice per office per cycle — not one across all five offices; the Imperium can still act once in each office's name per cycle. A failed attempt never stamps the lock.

| Office (`id`) | Latin | Cost | Target (`targetLabel`) |
| :--- | :--- | :--- | :--- |
| **Eugenicist** (`eugenicist`) | *Magister Generis* | `60 DA` + `15 energy` | `Living slave below Splice Tier 3` |
| **Chemist** (`chemist`) | *Magister Chemiae* | `15 energy` | `Living slave or war captive` |
| **Psychiatrist** (`psychiatrist`) | *Medicus Mentis* | `15 DA` / `5 DA` / `10 DA` per protocol | `Non-enslaved asylum inmate` |
| **Executioner** (`executioner`) | *Carnifex Imperii* | `0 DA` · `0` energy | `War captive` |
| **Libitinarius** (`libitinarius`) | *Undertaker of the Marble* | `0 DA` · `0` energy | `Remains awaiting the rites` |

Executioner and Libitinarius cost `0 DA` and `0` energy. Every cost is paid from the treasury (`dinarii`) and the energy stockpile (`energyStockpile`) before the protocol resolves; a practice that cannot pay is refused, and the deduction floors at zero rather than going negative. **Wave 18 — per-protocol prices.** A protocol may carry its own `costDinarii` / `costEnergy`; otherwise it falls back to the office's base cost. The Psychiatrist's three protocols differ: **Catharsis costs `15 DA`**, **Aversion Therapy `5 DA`**, **Conditioning `10 DA`** (all `0` energy). The Eugenicist charges **`60 DA` + `15 energy`** for every strain; the Chemist charges **`15 energy`** (Wave 24; was 20 energy).

### The common contract

- **`officePracticeView(campaign, id)`** is pure and preview-only. It returns `{ id, name, latin, blurb, targetLabel, usedThisCycle, officeHeld, subjects, protocols }`: `subjects` is `{ id, name, detail }[]` (eligible targets in roster order), and `protocols` is `{ id, name, description, effect, costDinarii, costEnergy, ethicalDelta?, available, reason, auditVerdict, auditRemark, markedForPurse }[]`. `officeHeld` exposes the office gate (`true` when held or Imperator) so the UI never sniffs reason strings. `auditVerdict` is one of `sealed | noted | flagged`; `ethicalDelta` is present only on the Psychiatrist protocols. **Wave 22:** `markedForPurse` is `true` only for this cycle's docket protocol while Markus is in power and the ending has not been reached (`inPower = isMarkusInPower(campaign) && !campaign.endingReached`); out of power it is `false` on every protocol (the UI still shows a muted "Marked in the margin" marker per §VIII). Costs are per-protocol (office base unless the protocol overrides it).
- **`performOfficePractice(campaign, officeId, protocolId, subjectId)`** returns **`{ state, ok, message }`**. It is pure: the input campaign is never mutated; on success it returns a new campaign with the cost paid, the protocol applied, `officePractices.lastCycle[officeId]` stamped with the current cycle, `markusBriefing` set to the outcome message, and the **Chancery Audit suffix** appended to that message (§VIII). On failure (`ok: false`) `state` is the unchanged input campaign and `message` says why; the lock is not consumed and no audit is applied.
- **Availability order.** The engine settles the office-level verdict in one fixed order: **office gate → already practised → no subjects**. Only the first failing check supplies the shared `reason`. If the office is usable, each protocol is then checked for its own costs (`Requires N DA` / `Requires N energy`), and `study` additionally checks aether headroom. An unheld office reports `Requires the office of <Office> (or the Imperium).`; a spent cycle reports `Already practised this cycle.`; an empty subject list reports the office's empty reason (below); lacking funds report e.g. `Requires 60 DA and 15 energy.`, `Requires 15 energy.`, `Requires 15 DA.`, `Requires 5 DA.` or `Requires 10 DA.` (a single lacking cost is named alone; both are joined with ` and `). An unavailable protocol carries its own reason while its sibling protocols may remain available (for example a Psychiatrist who can afford Aversion but not Catharsis, or a Libitinarius whose grid is full so only `study` is blocked). **Wave 22:** `study` is blocked **only** when `headroom <= 0` (`headroom = max(0, aetherCapacity(campaign) − max(0, finite(energyStockpile)))`); any positive headroom makes it available, with the same reason `The aether grid has no room for another charge.` at zero.
- **Subject and protocol validation.** An unknown office, unknown protocol, unavailable office/cost/cycle, or a `subjectId` outside the eligible list returns `ok: false` with `state` unchanged (an ineligible subject reads `Choose an eligible <targetLabel>.`). The UI also disables every protocol button when there is no subject: `const usable = protocol.available && hasSubject;`.

---

## II. Eugenicist — *Magister Generis*: The Splice Protocols

**Target:** living slaves with `geneticTier < 3` (`health > 0`; tier is floored and clamped to `0–3` for eligibility, so tier `0`, `1` and `2` are eligible and tier `3` is not). The subject detail is **`Splice tier N · health H`**. **Cost:** `60 DA` + `15 energy`. An empty list reports `No living slave below Splice Tier 3 is available.`

| Protocol (`id`) | Outcome |
| :--- | :--- |
| **Legion Strain** (`legion`) | `might +3`, `resilience +3`, `health −10`; `geneticTier + 1` (cap `3`); `experimentalStrain = 'Legion Strain'`; `psychState = 'steady'` (clears a prior Lucid) |
| **Venator Strain** (`venator`) | `agility +4`, `might +2`, `health −8`; `geneticTier + 1` (cap `3`); `experimentalStrain = 'Venator Strain'`; `psychState = 'steady'` (clears a prior Lucid) |
| **Oracle Strain** (`oracle`) | `intellect +4`, `resilience +3`, `health −6`; `geneticTier + 1` (cap `3`); `experimentalStrain = 'Oracle Strain'`; sets `psychState = 'lucid'` |

Every splice raises `geneticTier + 1` up to the cap `3`, clamps the affected stats to `1–12`, holds health in `1–100` (the listed loss can never kill the subject — a health-5 slave lands at `1`), and writes the strain name into `experimentalStrain`. Untargeted stats keep their current values inside the same `1–12` bounds. The subject becomes an **experimental creature**: a splice to tier `2+` makes the slave eligible for the Eugenicist's **Ludi Monstrorum** calling spectacle (`monstrum_match`), and any living slave — spliced or not — can fight the **Slave Games** (`slave_ludus`). The `experimentalStrain` marker persists on the slave record through saves.

**Wave 18 balance.** Venator trades its old cunning for bulk: `agility +4`, `might +2`, `health −8`, **no cunning**. Oracle trades its old charisma for resolve: `intellect +4`, `resilience +3`, `health −6`, **no charisma**, and the splice also grants the **Lucid** arena condition (`psychState = 'lucid'`; the Oracle message adds `The Oracle strain gains the Lucid arena condition.`). Legion's stats are unchanged. The Chemist's draughts no longer write `experimentalStrain` — they record `Slave.lastDraught` instead, so a Chemist dose never overwrites a splice marker. For the separate gene-vat programme and phrenology, see [`docs/eugenics-doctrine.md`](eugenics-doctrine.md).

**Wave 24 — each strain owns its arena condition.** The splice now always writes `psychState`: **Legion** and **Venator** set **`'steady'`**, while only **Oracle** sets **`'lucid'`**. A prior Lucid (from an Oracle splice or a Clarity Tonic) therefore never survives a later Legion or Venator splice, and any prior `feral`/`serene` state is overwritten too. The Oracle message still appends ` The Oracle strain gains the Lucid arena condition.`; the other two now append ` The splice steadies the creature and clears any prior arena condition.` (followed, at tier `2+`, by ` Eligible for the Ludi Monstrorum.`). The behaviour holds across cycles: each cycle's splice stamps its own condition, and a legacy slave with no `psychState` splices to the same deterministic result (Oracle `lucid`, others `steady`). See §XIII for the exact contract.

**Wave 22 — the legacy gene-vat is contained.** The older `experimentGenetics(campaign, slaveId, options?)` in `src/game/eugenicsGeneticsEngine.ts` (the *Magister Generis* gene-vat experiment, `80 DA` + `20 energy`, unchanged first-call statistics/work-rate/mutation behaviour) now respects the Office Practica's ceiling and its cycle lock:

- a **living slave at `geneticTier >= 3`** is refused with the exact **`Splice Tier 3 is complete — the Office Practica has no further strain to give.`** — no cost is charged, the campaign is returned unchanged and no cycle stamp is written (the refusal happens before the cost check);
- if **`campaign.officePractices?.lastCycle?.eugenicist === cycle`** — whether the lock was written by an earlier `experimentGenetics` success or by `performOfficePractice` — the experiment is refused with **`Already practised this cycle.`**;
- a **successful** experiment stamps **`officePractices.lastCycle.eugenicist = cycle`** (preserving the other offices' locks) and mirrors the shared `officePractices` save shape, so the Office Practica's Eugenicist card then reads `usedThisCycle: true` and is refused for the rest of that cycle; a failed experiment never stamps the lock.

**Autonomous eugenicist operative (Wave 22).** `experimentGenetics` accepts an optional third argument **`options?: { autonomous?: boolean }`**. The Eugenicist Cadre operative calls it with **`{ autonomous: true }`** (after temporarily assuming the `eugenicist` office and restoring `currentOfficeId` afterwards). In autonomous mode:

- the operative picks the **first living slave with `geneticTier < 3`** (`firstEugenicistSubject`; health is finite and `> 0`, tier reads non-finite as `0`), instead of the old `slaves[0]`; with no such slave the note is exactly **`No living slave below Splice Tier 3 to refine.`**;
- the player's once-per-cycle lock is **neither checked nor consumed**: `autonomous: true` skips the `officePractices.lastCycle.eugenicist === cycle` refusal and does **not** write `lastCycle.eugenicist` (the campaign's existing `officePractices` object is returned unchanged, so other offices and any prior eugenicist stamp survive);
- everything else still applies — the office gate, the Tier-3 ceiling/refusal, the `80 DA` + `20 energy` cost and the first-call stat/work-rate/mutation rules. So an autonomous success cannot push a Tier-3 slave past the cap, and the **player call** (`autonomous` absent/false) still checks `tier >= 3` and `lastCycle` and stamps on success as above.

The Office Practica's own Eugenicist view already excludes tier-3 slaves from `subjects` (`geneticTier < 3`), so the legacy path is the one that needed the explicit refusal. The first-call stat bumps, work-rate changes, seeded mutation roll, costs and messages of `experimentGenetics` are otherwise unchanged.

---

## III. Chemist — *Magister Chemiae*: The Draughts

**Target:** any living slave (`health > 0`), at any splice tier, **and all prisoners** (`campaign.prisoners`, in roster order after the slaves). The target label is **`Living slave or war captive`**. **Wave 26 — the dose on the roster:** a slave's detail is **`Health H · <label> · Dose N/2`**, where `<label>` is the current psych-state label and `N` is `Slave.chemistDoses` clamped and floored by `clamp(Math.floor(finite(chemistDoses)), 0, 2)` (missing/`NaN` → `0`, negative → `0`, `2` or more → `2`, fractional floored); a prisoner's detail stays **`War captive · <psych label>`** (plus the Wave 88 ` · Addiction N` dependence detail) with no dose suffix — prisoners carry no `chemistDoses` counter. **Cost:** `15 energy` (`0 DA`; Wave 24, was 20 energy). An empty list reports `No living slave or war captive is available.`

| Protocol (`id`) | Outcome (slave — first two doses) |
| :--- | :--- |
| **Fury Tincture** (`fury`) | `psychState = 'feral'`; `might +2`, `health −6`; `lastDraught = 'Fury Tincture'` |
| **Serenity Draught** (`serenity`) | `psychState = 'serene'`; `resilience +2`, `health +8` (cap `100`); `lastDraught = 'Serenity Draught'` |
| **Clarity Tonic** (`clarity`) | `psychState = 'lucid'`; `intellect +2`, `agility +2`; `lastDraught = 'Clarity Tonic'` |

**The two-dose cap (Wave 18; tightened Wave 22; sanitisation clarified Wave 38).** The Chemist sets `Slave.psychState` and `Slave.lastDraught` (never `experimentalStrain`, which the Eugenicist owns), increments `Slave.chemistDoses`, clamps the boosted stat to `1–12`, holds health in `1–100` (Fury can reduce a slave to `1`, never to death; Serenity caps at `100`), and leaves `geneticTier` untouched. **Only the first two doses** of any draught per slave (`chemistDoses` `< 2`) apply the stat bumps (`might +2` / `resilience +2` / `intellect +2, agility +2`) **and the health change** (`−6` / `+8` / `0`). **Wave 22:** from the third dose onward the draught adds **no stat bump and no health delta** — it still sets `psychState` and `lastDraught` exactly as listed. `next.stats` is the **sanitized** current block (`safeStats(slave.stats)`): a valid stat in `1–12` is preserved, while a corrupt or out-of-range value is normalized (a missing/non-finite stat becomes `6`; values clamp to `1–12`, e.g. `might: 99` → `12`, `agility: -5` → `1`). `next.health` is `clamp(finite(slave.health), 1, 100)`: a valid health is preserved, a corrupt non-finite health becomes `1`, an over-100 value becomes `100`. So the dose is a purely condition shift **for a slave whose stats are already valid `1–12`**; on corrupt stats the only attribute change is the sanitisation, never a protocol bump. A third+ Fury no longer costs health and a third+ Serenity no longer heals; the full health cost/benefit belongs to the first two doses only. The message for a capped dose is still `The attributes are set; the draught only shifts the arena condition now.` A save-corrupt `chemistDoses` above `2` (e.g. `99`) is clamped to `2` and therefore treated as already at the cap, granting neither stat bumps nor a health delta (the stat block is still sanitized through `safeStats` and health still clamps `1–100`). `Slave.chemistDoses` is stored as a whole number in `0..2` and is clamped again by the save normalizer (`0..2`). `Slave.lastDraught` is the name of the most recent draught and persists; it is cosmetic provenance for the sand and does not gate eligibility. The psych state is the lasting arena effect described in §VII; a draught on a slave who already has a state replaces it.

**Worked example.** A slave at health `60`, valid stats and `chemistDoses: 2` dosed with Fury becomes `feral` with `lastDraught = 'Fury Tincture'`, `chemistDoses` stays `2`, and health stays `60`; the same slave with `chemistDoses: 1` does lose `6` health (`54`) and gains `might +2` before the counter reaches `2`. A slave at `health: 100` dosed with Serenity at the cap stays at `100` (no heal, no stat bump); a `chemistDoses: 0` slave at health `60` gains `resilience +2` and reaches `68`. A **capped** slave with `might: 99`, `agility: -5` and a missing intelligence is written back with `might: 12`, `agility: 1` and `intellect: 6` (the `safeStats` baseline), health still `60`; the card's capped line still reads `stats fixed · only the condition shifts` (the copy describes the absence of a protocol bump, not a promise to preserve corrupt values).

**War captives (Wave 18; dependence Wave 88; save-safe Wave 91).** On a `Prisoner` the Chemist sets **`Prisoner.psychState`** — the same `fury → feral`, `serenity → serene`, `clarity → lucid` mapping — and, since Wave 88, adds **`CHEMIST_DOSE_DEPENDENCE = 12`** to **`Prisoner.drugAddiction`** (a missing/corrupt value starts at 0; the write clamps `0–100`; the message reads `Addiction +N (a→b)`). A prisoner gets no stats, no health change, no `lastDraught`, no dose count and no strain; the captive simply carries the condition onto the sand (the message reads `The captive will carry it onto the sand.`). `Prisoner.psychState` is an optional save field read by the psych-state helper (§VII), so a prisoner dosed before the **Ludi Captivorum** (`captivi_arena`) fights under that psych state; `Prisoner.drugAddiction?: number` is a typed optional field (Wave 91) whose persisted value `normalizeCampaign` clamps to `0–100` (legacy rows without it are left untouched) and which feeds the subject card's ` · Addiction N` detail.

---

## IV. Psychiatrist — *Medicus Mentis*: The Psychiatric Protocols

**Target:** **non-enslaved** asylum inmates (`!enslaved`) in roster order — an enslaved inmate is never a subject. The subject detail is **`Psyche P · <label>`** (psyche clamped to `0–100` and floored for display, then the current psych-state label). **Cost:** per protocol — Catharsis `15 DA`, Aversion Therapy `5 DA`, Conditioning `10 DA` (`0` energy). An empty list reports `No non-enslaved asylum inmate is available.`

| Protocol (`id`) | Cost | Outcome |
| :--- | :--- | :--- |
| **Catharsis** (`catharsis`) | `15 DA` | `psyche +20` (cap `100`), `criminalRecord −10` (floor `0`), `ethicalScore +2`; `psychState = 'serene'` |
| **Aversion Therapy** (`aversion`) | `5 DA` | `psyche −15` (floor `0`), `ethicalScore −3`; `psychState = 'devout'` |
| **Conditioning** (`conditioning`) | `10 DA` | `psyche −5` (floor `0`), `ethicalScore −2`; `psychState = 'feral'` |

**Wave 18 — outcomes swapped, prices and ethics.** Conditioning is now the feral protocol and Aversion Therapy produces the devout (`maxHp`-favoring) state; Catharsis stays serene. Each protocol carries a per-protocol `ethicalDelta`: Catharsis `+2`, Aversion `−3`, Conditioning `−2`, applied to `ethicalScore` after the base outcome and clamped to `−100..100` (exposed as `OfficePracticeProtocolOption.ethicalDelta`). The protocol price is charged from the treasury before the outcome (Catharsis `15 DA`, Aversion `5 DA`, Conditioning `10 DA`), so an inmate's treatment now costs more when it is kind. Each protocol sets `AsylumInmate.psychState`; psyche stays in `0–100`, the criminal record is never driven below `0`, and the inmate is not removed, released, healed to a clean bill or otherwise changed beyond those numbers. Only Catharsis moves the criminal record. The office's Ludi Asyli calling spectacle still lists *all* asylum inmates (enslaved included) as possible fighters; the practice's non-enslaved filter applies only to treatment. For the asylum's other operations and paths into the institution, see [`docs/family-relationships.md`](family-relationships.md) §VIII.

**Wave 22 — Devout gains a shield.** Aversion Therapy's `devout` state now also grants **`+4` shield** on the sand, alongside its existing `+15%` max HP (min `+2`, hp raised) and `−5%` attack cost. The canonical label becomes **`Devout — +15% max HP (min +2), +4 shield, −5% attack`**, and `applySubjectPsychologyToEncounter` sets `nextShield = shield + 4` for devout (see §VII). The Psychiatrist's own numbers (`psyche −15`, ethics `−3`, price `5 DA`) are unchanged; this is a buff to the condition every source of Devout shares.

**Care unwinds conditioning (Wave 18).** In `benevolenceEngine.ts`, `rehabilitateInmate` now sets the treated inmate's `psychState` to **`'steady'`** alongside its `psyche +30` / `criminalRecord −15` care effect; `psyche` no longer retains the Office's conditioning through the arena condition. Its briefing now reads: `${inmate.name} was healed by care, not cruelty. Their psyche recovers toward wholeness and their arena condition returns to steady.` So **Rehabilitate** is the one path that clears a Psychiatrist's (or Chemist's/Eugenicist's) arena condition back to Steady.

**Care is once per cycle and pays `+2` ethics (Wave 24).** The same `rehabilitateInmate` now reads **`AsylumInmate.lastCareCycle?: number`**: a second attempt in the same cycle is refused with the exact **`Already received care this cycle.`** and the campaign is returned unchanged; a success stamps `lastCareCycle = campaign.cycle`, pays **`ethicalScore +2`** (was `+6`, clamped `−100..100`) and keeps `psyche +30`, `criminalRecord −15`, `psychState = 'steady'`, the `mercy` deed and the same briefing. The next cycle reopens care, and a legacy inmate without the field is eligible immediately. The PolityView button is disabled with the reason in its title for the rest of the cycle. Full contract: §XIII.

---

## V. Executioner — *Carnifex Imperii*: The Sentences

**Target:** any prisoner in `campaign.prisoners`, in roster order; the detail is **`war captive · intel N`**, and a `broken` prisoner adds **` · broken`** (e.g. `war captive · intel 20 · broken`). `intel = clamp(round(infoValue), 0, 100)`; a missing `infoValue` defaults to `20`. **Cost:** `0 DA` and `0` energy. An empty list reports `No prisoner awaits sentence.` The sentence's ledger effect depends on the protocol:

| Protocol (`id`) | Outcome |
| :--- | :--- |
| **Public Example** (`public_example`) | Prisoner **executed and removed**. `dominance +4` (cap `100`), `imperialSuspicion −3` (floor `0`), `alignment.tyranny +2`, `ethicalScore −4`, the prisoner's origin nation `stability −2` (clamped `0–100`, matched by `originNationId`). Records an **`execution` deed** and a prisoner **remains** record. |
| **Rooster Farce** (`rooster_farce`) | Prisoner **executed and removed**. `dinarii + 50 + round(intel × 1.1)` (so `intel 20 → +72`, `intel 100 → +160`), `dominance +1`, `alignment.tyranny +1`, `ethicalScore −4` (clamped `−100..100`). Records an **`execution` deed** and a prisoner **remains** record. |
| **Quiet Mercy** (`quiet_mercy`) | Prisoner **released, not executed** — still removed from `prisoners`, but **no execution deed and no remains** are recorded. `ethicalScore +4`, `imperialSuspicion +1`; records a **`mercy` deed**. |

`ethicalScore` stays within `−100..100`, `dominance` within `0–100`, `imperialSuspicion` within `0–100`, and the tyranny axis is clamped to `−100..100`. The payment/ethical deltas are applied once, on top of the execution; the prisoner is gone even when a clamped meter cannot move further. `RecordDeed` is called with kind **`execution`** for Public Example / Rooster Farce (note `Executed <name> via <protocol>.`) and **`mercy`** for Quiet Mercy (`Released <name> by quiet mercy.`). The execution paths call `recordRemains` with `{ kind: 'prisoner', name, cause: 'executed by the Carnifex (<protocol>)', location: 'the marble' }`, so a later **Libitinarius** can bury, burn or study that body; Quiet Mercy queues nothing. The origin-nation stability loss only matches a nation whose `id === prisoner.originNationId`; an unknown nation id changes no nation.

**Rooster Farce's purse (Wave 22).** The farce now pays **`50 + Math.round(intel * 1.1)`**, where `intel` is the clamped prisoner intelligence (`clamp(Math.round(infoValue), 0, 100)`, with a missing/non-finite `infoValue` defaulting to `20`). The protocol's effect text is exactly **`The prisoner is executed and removed. Dinarii +50 plus 110% of the captive’s intelligence, dominance +1, tyranny +1, ethical score −4.`** The message names the computed purse and intel: `dinarii +<purse> (intel <intel>)`.

**Wave 26 — the farce's fine print and live preview.** The purse is now a single shared helper, **`roosterFarcePurse(intel)`**, exported from `officePractices.ts`:

```ts
const safeIntel = clamp(Math.round(finite(intel, 20)), 0, 100);
return 50 + Math.round(safeIntel * 1.1);
```

So `50 + Math.round(clamp(round(finite(intel, 20)), 0, 100) * 1.1)` — intel is defaulted to `20` only when missing/non-finite, rounded once, then clamped `0–100`, and the purse formula is applied once (`20 → 72`, `100 → 160`, `0 → 50`; `24.4 → 76`, `24.6 → 78`; `NaN`, `±Infinity` and `undefined` → `72`; a negative `infoValue` clamps to `0 → 50`; `250` clamps to `100 → 160`). The Rooster Farce branch calls this helper, so the preview and the eventual payment cannot drift. **`OfficePracticeSubjectOption`** carries the matching **`intel?: number`** on Executioner subjects only — `clamp(Math.round(finite(infoValue, 20)), 0, 100)`, exactly the number the detail prints (`war captive · intel N`, plus ` · broken` when broken). When the selected Executioner subject has `intel`, `OfficePracticesPanel.tsx` renders **`data-testid="office-executioner-preview"`**:

`Sentence preview · Rooster Farce on {name}: +{roosterFarcePurse(intel)} DA (intel {intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics`

with `+{purse} DA` in a `<strong>` and the name/intel following the currently selected subject (e.g. `Sentence preview · Rooster Farce on Prisoner One: +72 DA (intel 20) · Public Example +4 dominance · Quiet Mercy +4 ethics`). The preview is display-only: it changes no protocol effect, availability, cost, gate, message or save, and it re-renders from the same `view.subjects` list that drives the selector.

| `intel` | `50 + round(intel × 1.1)` |
| :---: | :---: |
| `0` (or negative / NaN, clamped) | `50` |
| `10` | `61` |
| `20` (default) | `72` |
| `50` | `105` |
| `99` | `159` |
| `100` (or `250`, clamped to `100`) | `160` |

So the default captive now pays **`72 DA`** (was `40` under the Wave 18 formula), a fully interrogated 100-intel captive pays **`160 DA`** (was `100`), and the whole `50` base is still paid even at zero intel. The rest of the farce is unchanged: `dominance +1`, tyranny `+1`, `ethicalScore −4`, an `execution` deed and a prisoner `remains` record. Public Example's tyranny `+2` and `−4` ethical hit from Wave 18 still stand; the Executioner's ledger is now write-heavy as well as fearsome. (The farce's `+50` is the **_Payment_** from the protocol, not the Chancery's Purse; Markus's marked-protocol `+10 DA` in §VIII can stack on top when the farce is the marked protocol and Markus is in power.)

---

## VI. Libitinarius — *Undertaker of the Marble*: The Funeral Protocols

**Target:** any remains record in `campaign.remains`, in roster order, any kind. **Wave 19 — legible remains:** the subject detail is now **`awaiting the rites · <Kind> · <cause> · cycle <N>`** — `awaiting the rites`, then the kind label from `REMAINS_KIND_LABELS` (`heir` → `Heir`, `spouse` → `Spouse`, `slave` → `Slave`, `prisoner` → `Prisoner`, `citizen` → `Citizen`, `other` → `Other`, with any unknown kind falling back to `Other`), then the recorded `cause`, then the cycle the body was recorded (`r.cycle`). The office's `targetLabel` is unchanged: **`Remains awaiting the rites`**. **Cost:** `0 DA` and `0` energy. An empty list reports `No remains await the rites.` Every protocol **consumes** the chosen remains record (it is removed from the roster). This is an additional office practice — separate from the Undertaker's established `disposeRemains` burn/bury rites (state control or faith; see [`docs/family-relationships.md`](family-relationships.md) §VII) and separate from the Libitinarius calling trade, which keeps the bodies (and whose own trade-subject detail stays the shorter `awaiting the rites`).

| Protocol (`id`) | Outcome |
| :--- | :--- |
| **Pyre** (`pyre`) | `ethicalScore +3`, `dominance +1` |
| **Grave** (`grave`) | `ethicalScore +2`, `faithLevel +2` (clamped `0–100`), `imperatorArenaFavor +2` (clamped `−100..200`) |
| **Anatomical Study** (`study`) | `energyStockpile + min(20, max(0, aetherCapacity(campaign) − max(0, finite(energyStockpile))))` — **up to +20, filling whatever headroom the grid has** (capacity `300` / `500`), `ethicalScore −2`, `alignment.shadow +1` |

The Pyre and Grave stay inside `ethicalScore −100..100`, `dominance 0–100`, `faithLevel 0–100` and `imperatorArenaFavor −100..200`; the shadow axis is clamped to `−100..100`. **Wave 18 — Grave and the grid.** Grave now also raises **faith** (`faithLevel +2`) alongside the ethical and arena-favour gains. **Anatomical Study (Wave 22 — partial headroom fills).** The study gains `gained = Math.min(20, Math.max(0, aetherCapacity(campaign) - Math.max(0, finite(next.energyStockpile))))`, sets `energyStockpile = stock + gained`, and says **`energy +${gained} within the aether grid’s capacity`** in its message (full message starts `The Libitinarius makes an anatomical study of <name>:`). `aetherCapacity` is **`300`** normally and **`500`** with the `void_capacitor` technology (the grid is clamped `0–300` / `0–500`). **Any positive headroom makes `study` available** (with `headroom`); it is now blocked **only at `headroom <= 0`** with the same reason **`The aether grid has no room for another charge.`**, while Pyre and Grave remain available (per-protocol availability). With the old `20`-headroom floor removed, a grid at `281` headroom `19` **succeeds and gains `+19` to reach `300`**; `299` gains `+1` to reach `300`; a `480`/`500` void-capacitor grid gains `+20` to reach `500` and `481` gains `+19`; a full `300` (or `500`) is refused. A full headroom of `20` still gains `20`. The Study's `ethicalScore −2` and `alignment.shadow +1` are paid in full even when only part of the `20` fits. `headroom = max(0, aetherCapacity(campaign) − max(0, finite(campaign.energyStockpile)))`; a non-finite stockpile counts as `0`. The protocol's effect text now reads `The remains are consumed. Energy up to +20 within the aether grid’s capacity (partial headroom is filled), ethical score −2, shadow +1.` The Study's position in the docket (third protocol) is unchanged.

---

## VII. The Psychology of the Sand — Psych States & the Arena Helper

Wave 16 adds a lasting, optional mental state to slaves and asylum inmates; Wave 18 extends it to prisoners and rebalances every state:

- **`PsychState = 'steady' | 'feral' | 'serene' | 'devout' | 'lucid'`** in `src/game/types.ts`.
- **`Slave.psychState?`**, **`Slave.experimentalStrain?`**, **`Slave.chemistDoses?`**, **`Slave.lastDraught?`**; **`AsylumInmate.psychState?`**; **`Prisoner.psychState?`** — all optional, so legacy rosters without them stay valid.
- **`PSYCH_STATE_LABELS`** carries the canonical label (and effect summary) for each state; the `psychStateLabel` helper (`psychStateLabel(value)`) reads it and `psychStateOf(value)` normalizes any absent, corrupt or unknown value to **`steady`**.

| State | Label (`PSYCH_STATE_LABELS`) | Arena effect on the subject's unit (Wave 18) |
| :--- | :--- | :--- |
| `steady` | `Steady — no arena effect` | none |
| `feral` | `Feral — +15% attack (min +2), −10% max HP` | attack + `max(2, round(attack × 0.15))`; maxHp − `max(1, round(maxHp × 0.10))`; hp clamped to the new maxHp |
| `serene` | `Serene — +8 shield` | shield + `8` |
| `devout` | `Devout — +15% max HP (min +2), +4 shield, −5% attack` | maxHp + `max(2, round(maxHp × 0.15))`, hp raised by the same amount (capped at the new max); attack − `max(1, round(attack × 0.05))`, floored at `1`; **shield + `4`** |
| `lucid` | `Lucid — +10% attack, +4 shield` | attack + `round(attack × 0.10)`, shield + `4` |

### `applySubjectPsychologyToEncounter(combat, campaign, subjectId?)`

Pure helper in `src/game/officePractices.ts`:

- The subject id is the explicit `subjectId` argument, or when omitted **`combat.spectatorBout?.fighter?.id`**. The state is read from the slave with that id if one exists, otherwise from an asylum inmate with that id, otherwise from a prisoner with that id (`stateOf` checks `slaves` → `asylumInmates` → `prisoners`); a missing or invalid state is `steady` and changes nothing. The state comes from the campaign roster, not from the combat unit.
- It touches **only living `player` units** (`hp > 0`) whose id is one of **`ally_bout_<id>`**, **`slave_<id>`**, **`ally_<id>`** or **`pet_<id>`** for the subject's id. Enemies, dead units, other fighters and untargeted fields are untouched.
- Effects are applied once per matching living unit (attack rounding is `Math.round`): **feral** `attack + max(2, round(attack × 0.15))`, `maxHp − max(1, round(maxHp × 0.10))` (clamped to at least `1`) and `hp = min(hp, nextMaxHp)`; **serene** `shield + 8`; **devout** `maxHp + max(2, round(maxHp × 0.15))` with `hp` raised by the same amount (capped at the new max), `attack − max(1, round(attack × 0.05))` floored at `1`, **and `shield + 4`** (Wave 22; a unit at shield `3` becomes `7`); **lucid** `attack + round(attack × 0.10)` and `shield + 4`; `steady`/absent/invalid leaves the combat as-is.
- It **never mutates the input**: changed encounters come back as a new `CombatState` with a new `units` array, and an unchanged encounter returns the **same combat object**. Non-finite `attack`/`shield`/`hp` are read as zero; a missing/non-finite `maxHp` is floored at the unit's current `hp` (so the devout bonus can never kill a living unit, and the feral penalty cannot shrink a unit below its hp beyond clamp).
- **Application order in the App.** Both `launchSpectatorBout` and `launchOwnFighterBout` call the helper after `createCombatEncounter` and before **`applyArenaCallingBoon`**, passing `fighter.id`:

```
encounter = applySubjectPsychologyToEncounter(encounter, campaign, fighter.id);
if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling);
```

In source that is the pair `encounter = applySubjectPsychologyToEncounter(encounter, campaign, fighter.id);` followed by `if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling)`.

So the psych state applies to **normal arena cards** as well as **calling spectacles**, and stacks with the calling's rank boon (`+8%` per tier, see [`docs/arena-callings.md`](arena-callings.md) §XIII) because both are applied to the same encounter before `startArenaShow`. It is a single-show effect — nothing about the state is consumed or changed by the fight. A beast, spouse or heir has no psych state field and is unaffected; a slave, inmate or (Wave 18) prisoner with a state gets the bonus whenever their unit is fielded under one of the four ids above.

**Wave 19 — enslavement carries the condition.** When the asylum sells an inmate into the chain, `enslaveInmate` (`src/game/psychwarEngine.ts`) now copies the inmate's **`psychState`** (when present) onto the new slave record, and clears the source **`AsylumInmate.psychState` to `'steady'`** as the inmate is marked `enslaved: true`. The arena condition therefore lives on exactly one record — the slave — instead of being left behind on an enslaved asylum patient (no split-brain). An inmate with no `psychState` produces a slave with no field, which `psychStateOf` normalizes to `steady`; the `psychState` the slave carries then feeds `applySubjectPsychologyToEncounter` normally. Because Ludi Asyli and Supplicium Gallinaceum can still field an enslaved inmate under the original id, `stateOf` follows an enslaved inmate id to its `slave_asylum_<id>` twin; those paths keep reading the carried state through the slave twin. Nothing else about enslavement changes (`slave_asylum_<inmateId>`, origin `Insane Asylum`, health `60`, workRate `30`, the `enslave` gate and `−5` Ethical Score; see [`docs/family-relationships.md`](family-relationships.md) §VIII).

**Wave 40 — care reaches the twin.** The one state-change verb still offered on an enslaved patient used to lie to its own ledger: `rehabilitateInmate` wrote `psychState: 'steady'` only on the asylum row while `stateOf` read the twin, so the toast promised steady and the sand still fielded the old condition. Now, when `inmate.enslaved` is true, care also writes **`psychState: 'steady'`** and the same **`lastCareCycle: campaign.cycle`** stamp onto the **`slave_asylum_<id>`** twin (`Slave.lastCareCycle?: number`, new optional field). The non-enslaved write path, the once-per-cycle guard, the `+2` ethics, `psyche +30`, `criminalRecord −15`, the `mercy` deed and the briefing are byte-identical; the stamp and the steadied condition survive the save normalizer. Full contract: §XX.

---

## VIII. The Chancery Audit — Markus Vellus Reads Every Protocol

> *Markus Vellus:* "I do not stop the offices. I read them. A seal eases the ledger, a flag writes against you, and a note is only ink in the margin."

Wave 18 places every protocol under the Shadow Chancellor's static **Chancery Audit**. Each `ProtocolDef` carries an `auditVerdict` and an `auditRemark`; `chanceryAudit(officeId, protocolId)` returns `{ verdict, remark }` (unknown protocol → `{ verdict: 'noted', remark: '' }`). The constants are:

- **`CHANCERY_AUDIT_LABELS = { sealed: 'SEALED', noted: 'NOTED', flagged: 'FLAGGED' }`**
- **`CHANCERY_AUDIT_DELTA = { sealed: -1, noted: 0, flagged: +2 }`** — applied to `markusDispleasure` only while Markus holds the seat.
- **`CHANCERY_AUDIT_GLOSS = { sealed: 'The ledger eases.', noted: 'Nothing is written.', flagged: 'The ledger is marked against you.' }`**

Per office there is exactly one of each stamp — one `sealed`, one `noted`, one `flagged`:

| Office | Sealed (SEALED) | Noted (NOTED) | Flagged (FLAGGED) |
| :--- | :--- | :--- | :--- |
| **Eugenicist** | **Oracle** — “A mind that reads the crowd reads the board. Seal it.” | **Legion** — “Bulk is honest, and honesty is expensive. I note the purchase.” | **Venator** — “A hunter answers to blood, not to the ledger. I distrust an instrument I cannot audit.” |
| **Chemist** | **Serenity** — “A calm hand is a useful hand. Seal the draught.” | **Clarity** — “A sharper mirror, noted. See that it reflects only what you own.” | **Fury** — “A hammer with a heartbeat. Loud, costly, and yours to explain.” |
| **Psychiatrist** | **Aversion Therapy** — “A patient taught to recoil from every soft thought. That is governance. Seal it.” | **Catharsis** — “You opened a wound and called the weeping a cure. I note the charity.” | **Conditioning** — “You spend a patient to make a brute. The Chancery dislikes waste.” |
| **Executioner** | **Rooster Farce** — “The crowd laughs, the fisc fills, and no one looks at the throne. Seal it.” | **Public Example** — “A sentence heard across the forum is a sentence the crowd thinks it owns. Note it.” | **Quiet Mercy** — “Mercy is a private luxury. The ledger is public. I mark the sentiment.” |
| **Libitinarius** | **Anatomical Study** — “The dead make excellent maps. Seal it.” | **Pyre** — “Ash is tidy. The Chancery notes tidiness.” | **Grave** — “Marble keeps what the dead should have paid forward. I mark the sentiment.” |

**The mechanic.** `applyChanceryAudit(campaign, officeId, protocolId)` returns `{ state, verdict, remark, delta, inPower }`. It applies the stamp **only when** `isMarkusInPower(campaign)` (i.e. `campaign.markusAttention?.takenOver || campaign.markusTakeover`) **and not** `campaign.endingReached`. In power, a `sealed` verdict lowers the existing `markusDispleasure` by `1`, a `flagged` verdict raises it by `2`, and `noted` writes nothing; the meter is clamped to `0–100`. `delta` is the **effective** change actually applied (`-1`, `+2`, or `0` when noted, advisory, or already clamped at the bound). When not in power the returned state is the unchanged campaign and `delta` is `0`. No new save field is introduced; the audit only edits the existing `markusDispleasure`. It **never** calls the levy or purge directly — `stepMarkusLedger` remains the single collector on the next cycle.

**The suffix.** `chanceryAuditSuffix(verdict, remark, delta, inPower)` builds the exact tail appended to the success `message` (and therefore `markusBriefing`):

- In power: ` Chancery audit — <SEALED|NOTED|FLAGGED>: “<remark>”`.
- Advisory (not in power or ending reached): ` Chancery audit — <LABEL> (advisory): “<remark>”`.
- Then, **only in power**: if the effective `delta < 0` → ` The ledger eases.`; if `delta > 0` → ` The ledger is marked against you.`; for `noted` / clamped transitions, nothing more.

So a successful, in-power SEALED protocol ends with `… Chancery audit — SEALED: “<remark>” The ledger eases.`; a NOTED protocol has no closing sentence; a FLAGGED protocol at 100 displeasure has no closing sentence because its effective delta is 0. Failures (unknown office/protocol, unavailable, no subject, missing funds, cycle lock) are unchanged: no suffix and no meter change. The audit is computed on the post-outcome campaign, so it stacks on top of any other change in the same call and is applied once.

**The audit strip (UI).** Above the office cards the panel renders a **Chancery Audit strip** with `data-testid="office-practica-audit"`, `data-markus-in-power` (`"true"|"false"`, computed as `inPower = isMarkusInPower(campaign) && !campaign.endingReached` — the ending also makes the audit advisory), the Markus banner art (`ASSET_PATHS.officeMarkusAuditArt`), the heading **Chancery Audit · Markus Vellus**, and one of two copies:

- In power: `The Shadow Chancellor reads every protocol before it is performed. SEALED eases his displeasure by 1 · FLAGGED adds 2 · NOTED writes nothing.`
- Advisory: `The Shadow Chancellor keeps his verdicts in the margin — SEALED, NOTED, FLAGGED. They bind only once Markus Vellus has taken the Shadow Chancellor’s seat.`

A standing line derives from `markusStandingTier(campaign.markusDispleasure)` and `markusPurgeImminent(campaign)` and **never shows the raw number**: `quiet` → `The Chancery is quiet.`; `noted` → `The Chancery has noted you.`; `due` → `A debt to the Chancery is accruing.`; `levying` → `The Chancery will levy what it is owed.`; when `markusPurgeImminent` is true, append ` The Chancery is preparing a purge.`

**The audit chip (per protocol).** Every protocol button carries a chip with `data-testid="office-practice-audit-<office>-<protocol>"` and `data-audit-verdict="<sealed|noted|flagged>"`, showing the label via `CHANCERY_AUDIT_LABELS` (`SEALED` / `NOTED` / `FLAGGED`) and the quoted italic remark. The button's tooltip (title) is the effect (or the reason + effect when unavailable) followed by ` — Chancery <LABEL>: <gloss>` (gloss from `CHANCERY_AUDIT_GLOSS`).

### The Chancery's Purse (Wave 22)

> *Markus Vellus:* "The audit reads the rite; the purse rewards the rite I marked. I pay for the one I chose — not for the others, not in the margin, and never twice in one cycle."

Wave 22 adds a second, **separate** Chancery lever on top of the audit: **`CHANCERY_PURSE_DA = 10`** and a cycle-rotating docket. The audit still reads every protocol; the Purse only pays the one protocol **marked on this cycle's docket** for that office.

**Choosing the marked protocol.** `chanceryChoiceProtocolId(officeId, cycle)`:

- looks up the office's three protocols in their fixed `PROTOCOLS` order and returns **`PROTOCOLS[office][cycle % 3].id`**, where the cycle is **floored** and clamped to non-negative (`Math.floor(Math.max(0, finite(cycle)))`); negative and `NaN` cycles become `0` (non-finite treated as `0`), a fractional cycle floors, and cycles wrap every three turns; an unknown office returns **`''`**;
- the rotation is the same per-office protocol order used throughout this guide:

| Office | `cycle % 3 = 0` | `cycle % 3 = 1` | `cycle % 3 = 2` |
| :--- | :--- | :--- | :--- |
| Eugenicist | Legion | Venator | Oracle |
| Chemist | Fury | Serenity | Clarity |
| Psychiatrist | Catharsis | Aversion | Conditioning |
| Executioner | Public Example | Rooster Farce | Quiet Mercy |
| Libitinarius | Pyre | Grave | Anatomical Study |

**The view flag.** `officePracticeView` sets **`markedForPurse`** on each `OfficePracticeProtocolOption`. It is `true` **only** for that cycle's docket protocol while Markus is in power and the ending has not been reached (`inPower = isMarkusInPower(campaign) && !campaign.endingReached`). Out of power (advisory, including `endingReached`) every protocol's `markedForPurse` is `false` — the marked protocol is still knowable through `chanceryChoiceProtocolId` and the UI shows it in a muted "Marked in the margin" chip, but no stipend is paid.

**Paying the purse.** `performOfficePractice` computes `markedForPurse = audit.inPower && chanceryChoiceProtocolId(officeId, campaign.cycle) === protocolId` **after** the protocol succeeds and the audit suffix has been appended. A in-power marked success adds:

- the exact sentence appended **after** the audit suffix: **` The Chancery’s Purse: ${protocol.name} was marked on this cycle’s docket. His clerk counts out ${CHANCERY_PURSE_DA} DA.`** — e.g. ` The Chancery’s Purse: Serenity Draught was marked on this cycle’s docket. His clerk counts out 10 DA.` The sentence mentions the **protocol's name**, not its id;
- **`+10` dinarii**, computed NaN-safely as `Math.max(0, finite(audit.state.dinarii)) + CHANCERY_PURSE_DA` **after** the protocol's own cost and any protocol income (so a Rooster Farce marked on its cycle pays `50 + round(intel × 1.1)` **plus** `10`);
- the same `markusBriefing: message` as every success; the sentence therefore appears in the toast/briefing too.

**What does not change.** The Purse **does not** touch the audit: `applyChanceryAudit`'s `delta`, `markusDispleasure`, the `CHANCERY_AUDIT_*` constants, the ledger thresholds and `stepMarkusLedger`'s single-collector rule are untouched, and the audit suffix is still produced exactly as in §VIII before the purse sentence. It adds **no save field**, no change to the `officePractices.lastCycle` lock (which is still stamped with the current cycle), no new cost, and no change to the protocol's own effects (the `+10` is simply added to `dinarii`).

**When nothing is paid.** The purse pays **only** on an **in-power marked success**. It pays nothing for:

- an **advisory** office (Markus not in power) or an **ending-reached** campaign (`endingReached`) — the verdict is advisory and `audit.inPower` is `false`;
- an **unmarked** protocol (the other two protocols of that office in that cycle), even in power — it keeps its ordinary audit suffix and no purse sentence;
- a **failed** practice — unknown office/protocol, unheld office, already practised cycle, no eligible subject, missing funds, or a blocked `study` — the state is the unchanged input, no lock is stamped and no sentence is appended;
- a **repeat** attempt for the same office/cycle — the cycle lock refuses it (`Already practised this cycle.`) before any payment, so the purse cannot be collected twice. A **different** office may still collect its own marked purse in the same cycle.

A negative/non-finite `dinarii` is handled by the existing cost gate (the practice is refused before payment); on a success a NaN purse becomes `0` before the `+10` is added (so a marked success on `dinarii: NaN` ends at `10 DA`; unmarked advisory repairs it to `0`).

**The UI (Wave 22).** The audit strip adds `data-testid="office-practice-purse-copy"`, whose copy is:

- in power: **`The Chancery’s Purse · this cycle he pays 10 DA for the marked rite in each office. His audit still takes its due.`**
- advisory: **`The Chancery’s Purse · the rite is marked in the margin; no stipend is paid while the seal is advisory.`**

Each marked protocol button carries a purse chip `data-testid={`office-practice-purse-${view.id}-${protocol.id}`}`: when `markedForPurse` is true it reads **`His purse · +10 DA`** in gold (`border-[#C89B54] bg-[#2D2415] text-[#F5DBA0]` gold), and when the protocol is the marked one **but advisory** (or ending reached) it reads **`Marked in the margin`** in muted grey (`border-[#3B322B] text-[#8E8476]`). The chip is rendered only for the marked protocol (visibility uses `protocol.markedForPurse || (!inPower && chanceryChoiceProtocolId(view.id, campaign.cycle) === protocol.id)`). The per-protocol **audit** chips are now `rounded-full` (previously `rounded`); the audit strip's verdict pills and the new crest imagery are described in §IX and §XII.

---

## IX. The Panel, Copy & Wiring

`src/components/OfficePracticesPanel.tsx` renders the section from `OFFICE_PRACTICE_IDS.map((id) => officePracticeView(campaign, id))` — the engine owns every eligibility check, cost, lock and reason.

| Hook | Where it appears |
| :--- | :--- |
| `data-testid="office-practices"` | the section root |
| **The Offices at Work** / **Doctrinal Office Practica** / **Hold the office (or the Imperium) · one practice per office each cycle** | kicker / title / subtitle |
| `data-office-practice="<id>"` | each of the five article cards |
| `data-practice-used="true|false"` | the card (cycle lock already spent) |
| `data-practice-office-held="false|true"` | the card (office gate; `true` when held or Imperator) |
| `PERFORMED THIS CYCLE` / `OFFICE REQUIRED` / `NOT READY` / `READY` | the card badge, in that precedence |
| `data-testid="office-practice-toggle-<id>"`, `aria-expanded`, `aria-controls="office-practice-body-<id>"` | the accordion header button |
| `data-testid="office-practice-subject-<id>"`, `aria-label="<Name> practice subject"` | the subject `<select>` (only when there is more than one subject) |
| `data-testid="office-practice-<office>-<protocol>"` | each of the three protocol buttons |
| `data-testid="office-practica-audit"`, `data-markus-in-power` | the Chancery Audit strip |
| `data-testid="office-practice-audit-<office>-<protocol>"`, `data-audit-verdict` | the per-protocol audit chip |
| `data-testid="office-crest-<id>"` | each accordion header's **40×40** office crest (`OFFICE_CRESTS[view.id]`), beside the Latin/name block |
| `data-testid="office-chancery-crest"` | the audit strip's **80×80** Chancery crest (`OFFICE_CHANCERY_CREST`), next to the 16:9 Markus editorial art; `grayscale opacity-60` when advisory |
| `data-testid="office-practice-purse-copy"` | the audit strip's Wave 22 Purse copy (§VIII) |
| `data-testid="office-practice-purse-<office>-<protocol>"` | the marked protocol's Purse chip (`His purse · +10 DA` gold in power / `Marked in the margin` muted) |
| `data-testid="office-practica-psych-legend"` | the psych-state legend, derived from `PSYCH_STATE_LABELS` |
| `data-testid="office-aether-pips"` | the **Wave 24** aether strip in the **Libitinarius** office body only: 15 or 25 pips, `data-filled`, and `{stock}/{cap} aether · {headroom} free · Study up to +20` (§XIII) |
| `data-testid="inmate-rehabilitate-${inmate.id}"` | the **Wave 24** PolityView Rehabilitate button: `disabled` / `opacity-40 cursor-not-allowed` / title `Already received care this cycle.` when the inmate was cared for this cycle (§XIII) |
| `data-testid="office-executioner-preview"` | the **Wave 26** live Rooster Farce sentence preview under the Executioner subject selector (rendered only when the selected Executioner subject exposes `intel`): `Sentence preview · Rooster Farce on {name}: +{roosterFarcePurse(intel)} DA (intel {intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics` (§V, §XIV) |

**Accordion (Wave 18).** Each office card header is a button `office-practice-toggle-<id>` with `aria-expanded={open}` and `aria-controls="office-practice-body-<id>"`. The panel keeps local `openOffices` state (`Partial<Record<OfficePracticeId, boolean>>`, not saved); a card's effective `open` is its entry or a `defaultOpen` computed as `campaign.currentOfficeId === view.id`, and for the Imperator (`currentOfficeId === 'imperator'`) the **first ready office** (the first office whose view has an available protocol and subjects). The body (`data-testid="office-practice-body-<id>"`, `id="office-practice-body-<id>"`) carries **`hidden={!open}`** and contains the banner art, blurb, target selector and protocols — so every protocol button stays in the DOM while collapsed. A collapsed card still shows its one-line blocking `reason` under the header. `officeLocked` is now **`!view.officeHeld`** (no reason-string sniffing); the badge reason is the first unavailable protocol's reason.

**Art banners (Wave 18).** Each office body opens with its own banner image from `OFFICE_ART` → `ASSET_PATHS`: **eugenicist** `officeEugenicistArt`, **chemist** `officeChemistArt`, **psychiatrist** `officePsychiatristArt`, **executioner** `officeExecutionerArt`, **libitinarius** `officeLibitinariusArt`; the audit strip uses `officeMarkusAuditArt`. The six new files live in `src/assets/images/` (see §XII and [`docs/artwork-gallery.md`](artwork-gallery.md)).

**Crests (Wave 22).** Each office accordion header now begins with a small circular crest — **`<img src={OFFICE_CRESTS[view.id]} data-testid={`office-crest-${view.id}`} loading="lazy" decoding="async" className="h-10 w-10 … rounded-full object-cover ring-1 ring-[#C89B54]/70">`** (`alt=""`, `aria-hidden="true"`), followed by the Latin/name block. It sits inside the `office-practice-toggle-<id>` button, so it is shown whether the card is open or collapsed. The audit strip gains an **80×80** circular Chancery crest `data-testid="office-chancery-crest"` (`h-20 w-20`, `hidden sm:block`, `rounded-full object-cover ring-1 ring-[#C89B54]/70`, lazy/async) **beside** the existing 16:9 `officeMarkusAuditArt` editorial banner — not replacing it. The crest takes `grayscale opacity-60` when the seal is advisory (`!inPower`) and a gold glow (`shadow-[0_0_18px_rgba(200,155,84,0.35)]`) when in power. Both crests import from `src/game/officeCrests.ts` (`OFFICE_CRESTS`, `OFFICE_CHANCERY_CREST`); the registry and files are described in §XII. The crests are **not** added to `ASSET_PATHS`, `artworkCatalog.ts` or the 97-plate artwork gallery.

**The psych legend (Wave 18; label refreshed Wave 22).** The legend is derived from `PSYCH_STATE_LABELS` (not hard-coded) and renders as: `Psychological states on the sand — Feral: +15% attack (min +2), −10% max HP · Serene: +8 shield · Devout: +15% max HP (min +2), +4 shield, −5% attack · Lucid: +10% attack, +4 shield. Steady has no effect. Psyche is the asylum’s recovery and private-practice measure; it does not set the arena condition — care (Rehabilitate) returns a patient to Steady.` The last sentences matter: `psyche` is the asylum's recovery/private-practice measure and does **not** imply an arena state; the arena condition is `psychState`, and only care (`rehabilitateInmate`) resets it to Steady.

**Subject selection.** The panel keeps a local `subjectChoices` map (`Partial<Record<OfficePracticeId, string>>`, not persisted). The effective `selectedSubjectId` is the preferred id only when `view.subjects.some((subject) => subject.id === preferred)`, otherwise `view.subjects[0]?.id` — a valid preference, else the first eligible subject. The subject `<select>` (`office-practice-subject-<id>`) renders only when `view.subjects.length > 1`, with `{subject.name} — {subject.detail}` options and `aria-label` `<Name> practice subject`; exactly one subject is shown as a line of text, and zero subjects shows the engine's empty reason. Each protocol button (`office-practice-<office>-<protocol>`) displays its name, its per-protocol cost label (`N DA`, `N energy`, joined with ` · `, or `No materials`), its effect text, its audit chip, and — when unavailable — its reason. Buttons are `disabled={!usable}` with `aria-disabled={!usable}` where `usable = protocol.available && hasSubject`; clicking calls **`onPerformOfficePractice(view.id, protocol.id, selectedSubjectId)`**. **Wave 26:** the panel resolves `selectedSubject = view.subjects.find((subject) => subject.id === selectedSubjectId)` and, for the Executioner only when that subject carries `intel`, renders the live **`office-executioner-preview`** sentence below the subject control (before the protocol buttons); the Chemist's slave options now end in ` · Dose N/2` because the engine's `detail` prints it.

**Wiring.** `PolityView` mounts `<OfficePracticesPanel campaign={campaign} onPerformOfficePractice={onPerformOfficePractice} />` inside the full-width `lg:col-span-12` block after `ArenaCallingsPanel`, and types the prop **`onPerformOfficePractice: (officeId: OfficePracticeId, protocolId: string, subjectId: string) => void`**. `App.tsx` defines `performOfficePracticeAction`: it calls **`performOfficePractice(campaign, officeId, protocolId, subjectId)`**; on success it calls `setCampaign(res.state)` and `showToast(res.message)`; on failure it only shows the failure toast and leaves the campaign untouched. It switches no screen. The panel is passed as `onPerformOfficePractice={performOfficePracticeAction}`.

---

## X. Save Compatibility & Normalization

- **Types.** `CampaignState.officePractices?` is the optional **`OfficePracticesState { lastCycle?: Partial<Record<OfficePracticeId, number>> }`**; the psych fields are the optional `Slave.psychState?`, `Slave.experimentalStrain?`, `Slave.chemistDoses?`, `Slave.lastDraught?`, `AsylumInmate.psychState?`, **`Prisoner.psychState?`** and (Wave 24) **`AsylumInmate.lastCareCycle?: number`**. None is required for an older save.
- **Load normalizer.** `saveSystem.ts` registers **`officePractices: (value) => normalizeOfficePractices(value)`** in its field-normalizer table. `normalizeOfficePractices` is total and idempotent: a non-object or a missing/non-object `lastCycle` becomes `{}`; only the five known office ids survive (**unknown ids are dropped**); a stamp must be a finite number and is then **floored and clamped to non-negative** (`Math.max(0, Math.floor(n))`); non-numbers, `NaN` and infinities are dropped; an empty result is `{}`.
- **Legacy saves.** A save with no `officePractices` field loads with an empty object and every office unlocked for its next practice (the view treats a missing stamp as never practised). **`createInitialCampaign` never seeds `officePractices`** — the field first appears when a practice succeeds. No migration step is needed, and a corrupt cycle stamp cannot lock an office or grant a practice.
- **Wave 18 roster fields.** The slave normalizer maps `chemistDoses` to a whole number in **`0..2`** with `Math.max(0, Math.min(2, Math.floor(finiteNumber(slave.chemistDoses, 0))))` — a missing/invalid value becomes `0`; `lastDraught` and `psychState` pass through the same object spread as `experimentalStrain`. `normalizeCampaign` passes the **prisoners** roster through its object-array sanitizer, so a saved `Prisoner.psychState` survives a reload; the asylum roster preserves `AsylumInmate.psychState` and the slave roster preserves `psychState` / `experimentalStrain` / `lastDraught`. Missing fields remain missing and `psychStateOf` reads them as `steady`.
- **Wave 24 care cycle.** `AsylumInmate.lastCareCycle` is optional and added by `rehabilitateInmate` only on success; the asylum roster passes through the same spread/sanitizer, so the stamped cycle survives a reload and keeps the same-cycle lock. A legacy save (or an inmate written before Wave 24) with no `lastCareCycle` reads as `undefined`, which never equals a campaign cycle, so the inmate remains eligible for care. No new normalizer is needed and no save migration is required.

---

## XI. Strategic Counsel of the Shadow Chancellor

- **Splice early, then cash the tier.** A tier-1 slave becomes tier 2 with a single Eugenicist practice (`60 DA` + `15 energy`), which immediately qualifies for the Eugenicist's own **Ludi Monstrorum** calling spectacle, while every living slave (tier 3 included) qualifies for the **Slave Games**. The strain marker (`Legion Strain`, `Venator Strain`, `Oracle Strain`) persists on the record; the Chemist records only `lastDraught`. Pick the strain for the show you intend to run: **Legion** for a sturdy house (`might +3`, `resilience +3`, `health −10`), **Venator** for a fast hunter (`agility +4`, `might +2`, `health −8`), **Oracle** for the mind and the board (`intellect +4`, `resilience +3`, `health −6`, and the **Lucid** condition).
- **Chemist first, arena second — twice.** Each draught costs **`15 energy`** (Wave 24) and sets a psych state *and* (for the first two doses only) a stat and a health change: Fury gives `feral` (`+15%` attack, min `+2`, but `−10%` max HP) plus `might +2` at `−6` health; Serenity gives `serene` (`+8` shield) plus `resilience +2` and `+8` health; Clarity gives `lucid` (`+10%` attack and `+4` shield) plus `intellect +2` and `agility +2`. **Only the first two doses apply the stat bumps and the health change** — from the third dose onward the draught adds no stat bump and no health delta (valid in-range stats and health stay put; corrupt/out-of-range stats are sanitized through `safeStats`, e.g. `might 99→12`, missing/`NaN`→`6`, and health clamps `1–100`), still setting `psychState` and `lastDraught` (Wave 22; sanitisation clarified Wave 38). The Chemist can also dose any **war captive** to carry the condition into the arena (no stats). A slave can carry one state at a time; a Eugenicist splice now **always** owns the condition it leaves — Oracle sets Lucid, Legion and Venator set Steady and clear any prior state (Wave 24) — and Care clears it to Steady.
- **The mind is a weapon — and care can unwind it.** **Catharsis** (`15 DA`, ethics `+2`) makes an inmate `serene` and repairs `psyche +20` / `criminalRecord −10`; **Aversion Therapy** (`5 DA`, ethics `−3`) makes them `devout` (`+15%` max HP min `+2`, `+4` shield, `−5%` attack); **Conditioning** (`10 DA`, ethics `−2`) makes them `feral`. Use the Psychiatrist before sending that inmate to the sand, and remember the practice only treats **non-enslaved** inmates while Ludi Asyli can field any inmate. **Rehabilitate** (care) resets the treated inmate's arena condition to **`steady`**, so a cured patient no longer carries the Office's conditioning — but now **once per inmate per cycle**, for **`+2` Ethical Score** (Wave 24; §XIII). A second attempt that cycle is refused (`Already received care this cycle.`) and charges nothing.
- **Sentence for the ledger you want.** **Public Example** trades a prisoner for dominance (`+4`), calm suspicion (`−3`), tyranny (`+2`), ethics `−4` and a `−2` stability hit to the origin nation; **Rooster Farce** turns the same death into `50 + round(intel × 1.1)` DA (default intel `20` → `72 DA`, 100 intel → `160 DA`; intel clamped `0–100`, so even zero intel pays `50 DA`), `+1` dominance, `+1` tyranny and `−4` ethics; **Quiet Mercy** *releases* the prisoner for `+4` ethics and `+1` suspicion — no execution deed, no body. Both executions record an `execution` deed and queue a prisoner body for the Libitinarius; Quiet Mercy records a `mercy` deed and queues nothing. The prisoner is removed from `prisoners` under every protocol.
- **The dead are a budget — but the grid has a ceiling.** Anatomical Study turns a remains record into **up to `+20` energy, filling whatever headroom `aetherCapacity` has left** (`300`, or `500` with the void capacitor) at `ethicalScore −2` and `shadow +1`; e.g. `281 → 300` (`+19`), `299 → 300` (`+1`). It is unavailable (`The aether grid has no room for another charge.`) **only when the grid is full** (`headroom <= 0`), not below `20` headroom. Pyre and Grave trade the body for small ethical/dominance or, now, **faith +2** plus arena-favour gains. This is separate from the Undertaker's `disposeRemains` burn/bury (State Control / Faith).
- **Read the room — and the Chancery.** The audit is a free ledger lever: an in-power **SEALED** protocol eases Markus's displeasure by `1` (no protocol is both strong and sealed by accident), **FLAGGED** adds `2`, and **NOTED** leaves the meter untouched. None of it collects a levy or triggers a purge on the spot — `stepMarkusLedger` still settles at the next cycle — so the audit can soften a coming rent but never cancel it. The audit only binds while Markus holds the Shadow Chancellor's seat; before the takeover every verdict is advisory and only decorates the tooltip.
- **One per office, every cycle.** The Imperator holds every office and may use all five practices in one cycle (one per office), paying all five costs; any other officeholder uses only their own. A failed attempt (no subject, no funds, wrong protocol) costs nothing and does not spend the cycle's lock.

---

## XII. In the 3D Imperium — The Five Office Pavilions (Waves 17–22)

> *Markus Vellus:* "A seal on a door was paint; in the sixteenth wave it gained hands. Now the five offices have addresses. Walk the forum before the palace and you will find each one standing in marble, basalt and brass, its glyph lit above Latin. Click the stone and the dossier opens; click the dossier and the work begins where the works always begin — in the Arena tab."

Wave 17 raised the five playable offices as **physical pavilions** in the open plaza before the palace, in the same order as `OFFICE_PRACTICE_IDS`. `OFFICE_WORLD_META` gives each a fixed place on the forum floor; `officePracticeView(campaign, id)` gives each a live dossier.

| Office (`id`) | Pavilion `(x, z)` | Glow | Glyph | Dossier art (Wave 18) |
| :--- | :---: | :--- | :--- | :--- |
| **Eugenicist** (`eugenicist`) | `(-5.4, 2.7)` | teal `#7CE0C9` | octahedron | `office_eugenicist_magister_generis.jpg` (`officeEugenicistArt`) |
| **Chemist** (`chemist`) | `(-2.8, 4.0)` | violet `#E6C7F5` | icosahedron | `office_chemist_magister_chemiae.jpg` (`officeChemistArt`) |
| **Psychiatrist** (`psychiatrist`) | `(0, 4.4)` | blue `#8FB7FF` | sphere | `office_psychiatrist_medicus_mentis.jpg` (`officePsychiatristArt`) |
| **Executioner** (`executioner`) | `(2.8, 4.0)` | red `#F08E8E` | cone | `office_executioner_carnifex_imperii.jpg` (`officeExecutionerArt`) |
| **Libitinarius** (`libitinarius`) | `(5.4, 2.7)` | gold `#D8B06A` | cube | `office_libitinarius_undertaker_of_the_marble.jpg` (`officeLibitinariusArt`) |

Each pavilion is a `THREE.Group` placed at `(meta.x, 0, meta.z)` with a marble dais (a `CylinderGeometry(0.78, 0.92, 0.16, …)` drum), a basalt pedestal (`BoxGeometry(0.5, 0.95, 0.5)`), a brass torus band, a unique glowing `MeshBasicMaterial` glyph (the octahedron / icosahedron / sphere / cone / cube in the table) and a static label sprite carrying `meta.name` above `meta.latin`. Every mesh in the group is attached to the pickable entity id **`entity_office_<id>`**, so clicking any part of a pavilion selects that office's dossier. The top-panel intro copy now names the Doctrinal Office pavilions alongside the Frontier and the Arena.

**The landmark camera.** `WorldLandmarkId` gains `'offices'`; `LANDMARK_CAMERAS.offices` is labelled **Doctrinal Offices** with position `[0, 7.2, 13.5]` and target `[0, 0.4, 2.6]`. Its `landmarkEntityMap` entry selects the **held playable office** — the one where `OFFICE_PRACTICE_IDS` contains `campaign.currentOfficeId` — and otherwise the **eugenicist** pavilion (`entity_office_eugenicist`). The Imperator holds no single playable office id, so the map falls back to the eugenicist while every office dossier still reads as held.

**The five chips.** The top 3D panel adds a **Doctrinal Offices in the Forum** strip, `data-testid="world3d-offices"`, with five buttons `data-testid="world3d-office-chip-<id>"`. Each chip shows the office name in its glow colour, sets `aria-pressed` when its dossier is the selected entity, and carries the **`· Your office`** marker when held (`campaign.currentOfficeId === officeId || campaign.currentOfficeId === 'imperator'`). Clicking a chip calls `jumpToLandmark('offices')` and then `setSelectedEntityId('entity_office_<id>')` — the camera flies to the Doctrinal Offices landmark and that office's dossier opens in the right-hand panel. The landmark bar's **Doctrinal Offices** button also flies there and selects the held playable office (or the eugenicist).

**The dossiers.** Each office is a `WorldEntityMetadata` entry with category **`'Doctrinal Office'`**:

| Field | Value |
| :--- | :--- |
| `id` | `entity_office_<id>` |
| `name` | `Office of the <Name>` (e.g. `Office of the Eugenicist`) |
| `subtitle` | `<latin> · Your Office` when held, else `<latin> · Not currently held` |
| `category` | `'Doctrinal Office'` |
| `description` | `view.blurb` + access line + eligible-subject line (below) |
| `imagePath` | the Wave 18 office plate (`ASSET_PATHS.office*Art`, below) |
| `statsLine` | `Held by you · <practiceState> · N eligible` or `Not held · <practiceState> · N eligible` |
| `position` | `[x, 0, z]` from the pavilion table |
| `actionLabel` | **`Open Office Practica`** |
| `actionTarget` | **`{ kind: 'office_practice' }`** |

The access line is `You may enter this office’s practica from the Arena tab.` when held, otherwise `This office’s practica require holding the office of <Name> — or the Imperium.` The subject line is `No eligible <targetLabel> right now.` when the eligible list is empty, else `N eligible subject(s) — <first two names>…`. The `practiceState` precedence is `Practised this cycle` when `view.usedThisCycle`; `Office required` when not held; `Not ready` when the first protocol is unavailable; otherwise `Practice ready`. **Wave 18 changed the dossier plates:** eugenicist `ASSET_PATHS.officeEugenicistArt`, chemist `officeChemistArt`, psychiatrist `officePsychiatristArt`, executioner `officeExecutionerArt`, libitinarius `officeLibitinariusArt` (previously the lore plates `loreEugenicist`, `loreChemistViceVaults`, `loreMedicusAnimiAsylum`, `loreDamnatioAdBestias`, `loreLibitinariusMortuary`). `OFFICE_WORLD_META.imagePath` now points at these six new art paths. The world entity count naturally rises by five; the structural scene key needs no new office fields.

**The six Wave 18 art files.** New editorial plates in `src/assets/images/`, registered in `ASSET_PATHS` (`src/game/data.ts`) and catalogued in [`docs/artwork-gallery.md`](artwork-gallery.md):

| File | `ASSET_PATHS` key | Used by |
| :--- | :--- | :--- |
| `office_eugenicist_magister_generis.jpg` | `officeEugenicistArt` | Eugenicist panel banner · 3D dossier |
| `office_chemist_magister_chemiae.jpg` | `officeChemistArt` | Chemist panel banner · 3D dossier |
| `office_psychiatrist_medicus_mentis.jpg` | `officePsychiatristArt` | Psychiatrist panel banner · 3D dossier |
| `office_executioner_carnifex_imperii.jpg` | `officeExecutionerArt` | Executioner panel banner · 3D dossier |
| `office_libitinarius_undertaker_of_the_marble.jpg` | `officeLibitinariusArt` | Libitinarius panel banner · 3D dossier |
| `office_chancery_markus_vellus_audit.jpg` | `officeMarkusAuditArt` | Chancery Audit strip banner |

### The six Wave 22 crest files and the crest registry

Wave 22 adds **six original 512×512 crest images** in a new subfolder, `src/assets/images/crests/`. They are **wordless heraldic crests** — one for each playable office and one for the Chancery of Markus Vellus. They are registered in a **new standalone module `src/game/officeCrests.ts`**:

```ts
export const OFFICE_CRESTS: Record<OfficePracticeId, string> = { … };
export const OFFICE_CHANCERY_CREST = '/src/assets/images/crests/office_crest_chancery_markus.jpg';
```

| Office | File | Registry entry | URL |
| :--- | :--- | :--- | :--- |
| **Eugenicist** | `office_crest_eugenicist.jpg` | `OFFICE_CRESTS.eugenicist` | `/src/assets/images/crests/office_crest_eugenicist.jpg` |
| **Chemist** | `office_crest_chemist.jpg` | `OFFICE_CRESTS.chemist` | `/src/assets/images/crests/office_crest_chemist.jpg` |
| **Psychiatrist** | `office_crest_psychiatrist.jpg` | `OFFICE_CRESTS.psychiatrist` | `/src/assets/images/crests/office_crest_psychiatrist.jpg` |
| **Executioner** | `office_crest_executioner.jpg` | `OFFICE_CRESTS.executioner` | `/src/assets/images/crests/office_crest_executioner.jpg` |
| **Libitinarius** | `office_crest_libitinarius.jpg` | `OFFICE_CRESTS.libitinarius` | `/src/assets/images/crests/office_crest_libitinarius.jpg` |
| **Chancery** | `office_crest_chancery_markus.jpg` | `OFFICE_CHANCERY_CREST` | `/src/assets/images/crests/office_crest_chancery_markus.jpg` |

**Deliberately outside the plate catalogue.** The six crests are **NOT in `ASSET_PATHS`** and **not in `artworkCatalog.ts`**; they are a separate crest layer, not archival plates. The **97-plate artwork catalogue stays 97** — `docs/artwork-gallery.md` and `artwork.test.ts` are unchanged. The crests use the same root-relative `/src/assets/images/...` URL convention as the generated artwork (the Vite `copy-unbundled-src-assets` plugin copies `src/assets` into `dist/`, so they resolve in production builds too).

**Where they are used.** `OfficePracticesPanel.tsx` imports `OFFICE_CHANCERY_CREST, OFFICE_CRESTS`: the five `OFFICE_CRESTS` entries are the 40×40 accordion-header crests (`data-testid="office-crest-<id>"`), and `OFFICE_CHANCERY_CREST` is the 80×80 audit-strip crest (`data-testid="office-chancery-crest"`, grayscale/opacity when advisory) beside the 16:9 Markus editorial art. `ImperiumWorld3DView.tsx` imports `OFFICE_CRESTS` and renders an 80×80 crest (**`data-testid="world3d-office-dossier-crest"`**) over the **bottom-left of the dossier image plate** whenever the selected entity id starts with `entity_office_` (`officeId = selectedEntity.id.slice('entity_office_'.length)`); the dossier's existing `imagePath` (the office editorial art) is unchanged and the crest is an overlay, not a replacement. Both consumers treat the crest as decorative (`alt=""`, `aria-hidden="true"`, `loading="lazy"`).

### The animated office sigils (Wave 22)

The five 3D office pavilions in `ImperiumWorld3DView.tsx` (section **5b**) now have a cheap idle animation. The existing glyph is no longer added directly to the office group; it is parented to a pivot group and a translucent holo ring is added:

```ts
const officeAnimations: Array<{
  pivot: THREE.Group;
  ring: THREE.Mesh;
  phase: number;
  spin: number;
  direction: number;
}> = [];
```

- **Glyph pivot.** For each pavilion the glyph mesh is added to `glyphPivot = new THREE.Group()` with `glyphPivot.position.y = 1.62`; `glyphPivot` is added to `officeGroup` (the glyph's own cone/cube base rotations are unchanged). The glyph therefore orbits its own vertical axis at the pivot instead of sharing the pavilion's origin.
- **Holo ring.** A torus `new THREE.TorusGeometry(0.56, 0.022, isSoftwareGl ? 3 : 6, isSoftwareGl ? 12 : 28)` with a `MeshBasicMaterial` in the office's glow colour (`meta.colorNum`), `transparent: true`, `opacity: 0.72`, `depthWrite: false`; `sigilRing.rotation.x = Math.PI / 2` and `sigilRing.position.y = 1.22`. The low-fidelity (software GL) path uses fewer tubular/radial segments.
- **Order and phase.** `officeAnimations.push({ pivot: glyphPivot, ring: sigilRing, phase: officeIndex * 1.2566, spin: 0.55 + officeIndex * 0.05, direction: officeIndex % 2 === 0 ? 1 : -1 })` — `phase: officeIndex * 1.2566`, `spin: 0.55 + officeIndex * 0.05`, `direction: officeIndex % 2 === 0 ? 1 : -1` — where `officeIndex = officeAnimations.length` (0..4, in `OFFICE_PRACTICE_IDS` order). Neighbouring offices are offset in phase (~72°) and alternate spin direction.
- **The animation loop (1b).** After the BFT/arena holo lines, the main animation loop iterates `officeAnimations`:
  - `sigil.pivot.rotation.y = simElapsed * sigil.spin * holoRate + sigil.phase;`
  - `sigil.pivot.position.y = 1.62 + Math.sin(simElapsed * 1.6 + sigil.phase) * 0.07 * (reducedMotion ? 0.2 : 1);`
  - `sigil.ring.rotation.z = simElapsed * 0.45 * sigil.direction * holoRate;`
  - `sigil.ring.scale.setScalar(1 + Math.sin(simElapsed * 2.0 + sigil.phase) * 0.07 * (reducedMotion ? 0.2 : 1));`

**Reduced motion.** `reducedMotion` shrinks the bob and pulse amplitude to **20%** (`0.07 × 0.2`), and the existing `holoRate` convention slows the glyph spin and ring tilt (it is the same rate multiplier used by the other holo elements, reduced when reduced motion is on). The spin direction still alternates. No new preferences or save state are involved.

**Performance and lifecycle.** The only new render objects per office are one `THREE.Group` pivot and one low-poly torus mesh (5 pivots + 5 rings across the scene); the animation loop makes no allocations, does no raycasting, and reuses the precomputed `phase/spin/direction` numbers. The rings are plain `THREE` objects under `officeGroup` — **not** pickable wrappers — so the existing `attachPickableTo(staticPickables, officeGroup, 'entity_office_<id>')`, the static name/Latin labels, the landmark/chip/dossier wiring and the scene disposal path (which traverses the scene's groups and disposes geometry/material) are all unchanged. Nothing about the office dossier stats, eligibility, costs or unlocks changes.

**Opening the practica.** The dossier button handles `{ kind: 'office_practice' }` by calling the `onOpenOfficePractica?: () => void` prop when it is supplied, and falling back to `onNavigateTheater('polity')` when it is not. `App.tsx` passes a handler that plays the click, clears `setGuidePolityTab(null)`, sets `setGuidePolityTab('arena')` on the next tick (`window.setTimeout(..., 0)`), and calls `setTheater('polity')` — the same one-shot guide pattern as the other guide navigation. The dossier button therefore lands on **Polity → Arena**, where `OfficePracticesPanel` lives, with the Doctrinal Office Practica panel ready. The held state, gate, subjects, costs and cycle locks are unchanged by the 3D presentation; **no save field is added** and the tournament rules and saves are untouched. The source suite `src/game/world3dOfficesUi.test.ts` pins the five landmark ids, metadata, geometry, chips, camera, action target and App callback wiring.

---

## XIII. Wave 24 — Care, Clarity & Fairness

> *Markus Vellus:* "A ledger that overpays for mercy is as crooked as one that underpays for grain. In the twenty-fourth wave I set the scales straight: care is one mercy to a patient each cycle and pays **`+2`** Ethical Score, not `+6`; the Chemist distils for **`15 energy`**; the Eugenicist's Legion and Venator strains leave a creature **Steady** while only the Oracle keeps **Lucid**; the Executioner's **Aether Coil** wrings twice the coin from a broken captive; and the Libitinarius can read his aether grid at a glance before he spends a body on it."

Wave 24 is a **Care, Clarity & Fairness** pass over the office practica and the dungeon. It changes four balance numbers and adds one piece of office-card legibility; it does **not** rewrite the practice lock, the audit, the purse, the costs paid from the treasury or any roster other than the one optional `lastCareCycle` stamp. The exact contracts:

### 1. Care is once per cycle — and pays `+2` Ethical Score

- **Field.** **`AsylumInmate.lastCareCycle?: number`** (`src/game/types.ts`) records the cycle in which the inmate last received care. It is optional, so every legacy save and every inmate created before the field stays valid; the save normalizer passes the asylum roster through its existing object spread, so the stamp survives a reload.
- **Refusal.** `rehabilitateInmate` (`src/game/benevolenceEngine.ts`) returns `{ state: campaign, ok: false, message: 'Already received care this cycle.' }` when **`inmate.lastCareCycle === campaign.cycle`**. The refusal returns the **unchanged campaign** (the same `state`), writes **no deed**, no ethics, no psyche, no lock and no briefing. The lookup `Inmate not found.` still runs first.
- **Success.** On an eligible inmate, care stamps **`lastCareCycle: campaign.cycle`** and now pays **`ethicalScore +2`** (was `+6`; clamped `−100..100`) while keeping the rest of the care package unchanged: `psyche +30` (clamped `0..100`), `criminalRecord −15` (clamped `0..100`), `psychState = 'steady'`, a `mercy` deed (`Rehabilitated <name> by care.`) and the briefing `${inmate.name} was healed by care, not cruelty. Their psyche recovers toward wholeness and their arena condition returns to steady.` (`markusBriefing` is the same sentence).
- **Next cycle and legacy saves.** The guard compares the field with `campaign.cycle` by value: the **next cycle** reopens care (`campaign.cycle + 1`), so the same inmate can be cared for once in every cycle. An inmate with no field reads `undefined`, which never equals a cycle, so **legacy saves without `lastCareCycle` are eligible immediately** (and `normalizeCampaign` leaves the field absent). No migration and no new normalizer entry are needed.
- **UI (`PolityView.tsx`).** The button now carries `data-testid="inmate-rehabilitate-${inmate.id}"`; `caredThisCycle = inmate.lastCareCycle === campaign.cycle`; when true the button is **`disabled={caredThisCycle}`**, gets the classes **`opacity-40 cursor-not-allowed`**, and `title={caredThisCycle ? 'Already received care this cycle.' : undefined}`. The `onClick={() => onRehabilitateInmate(inmate.id)}` callback is unchanged; the engine re-checks the cap, so a stale click cannot double-pay.
- **Operative.** The Reform Psychiatrist operative still calls `rehabilitateInmate` on the first inmate; if that inmate already received care this cycle the call is refused, the campaign is unchanged and the operative's `lastResult` carries the same `Already received care this cycle.` message.

### 2. The Aether Coil doubles its yield

The **Aether Coil** (`aether_coil` in `TORTURE_TECHNIQUES`, `src/game/tortureEngine.ts`) rises from `infoYield: 1.0` to **`infoYield: 2.0`**. It remains **coercive**, **Executioner**-gated (or the Imperium) with `requiresOffice: 'executioner'`, and keeps `deterrence: 30`, `ethicalCost: 12`, the unreliable-intel rule (a coercive technique pays at half the calculated value), the Atrocity Debt deposit (`severity = prisoner.infoValue`) and the `torture` deed. Because `interrogatePrisoner` computes `intel = round(clamp(infoValue, 0, 100) × infoYield)` and `reward = round(intel × 2 × officeBonus × (coercive ? 0.5 : 1))`, the coil now pays **`40 DA` at intel `20`** and **`200 DA` at intel `100`** (was `20`/`100`), versus the non-coercive **Truth Serum**'s **`32`**/`160`. The Executioner gate, ethical cost, deterrence, debt and deed are unchanged. Full interrogation table and worked payouts: [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md) §II.5 and [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md).

### 3. Chemist draughts cost `15 energy`

The Chemist's base **`costEnergy` falls from `20` to `15`** (`0 DA`; `src/game/officePractices.ts`). Fury, Serenity and Clarity each cost `15 energy`; with a stockpile of `14` the reason is now **`Requires 15 energy.`** (it was a 20-energy requirement before Wave 24), and the deduct happens before the protocol resolves (floored at zero). The protocol button's cost label is derived from the same `costEnergy` field, so all three buttons show `15 energy` without further copy. Every effect, the two-dose cap and third+ dose behaviour, prisoner dosing, `lastDraught` / `chemistDoses` and the target list are unchanged. (The **Tincture Batch** arena calling trade is a separate economy and still consumes `20` energy — see [`docs/arena-callings.md`](arena-callings.md).)

### 4. Eugenicist strains own their arena condition

The splice no longer leaves `psychState` untouched for Legion and Venator: it now always writes the strain's own condition. **Legion → `'steady'`**, **Venator → `'steady'`**, **Oracle → `'lucid'`**. A later non-Oracle splice therefore **clears a prior Lucid** (from an earlier Oracle splice or a Clarity Tonic) and any other prior condition; an Oracle splice overrides whatever came before with Lucid. The messages follow: Oracle still appends **`The Oracle strain gains the Lucid arena condition.`**; Legion and Venator append **`The splice steadies the creature and clears any prior arena condition.`**. Stats, costs (`60 DA` + `15 energy`), tier caps, clamping, `experimentalStrain`, the ludi eligibility suffix and the once-per-cycle lock are unchanged. The rule holds **across cycles** (the next cycle's splice writes its own state again) and for legacy slaves with no `psychState` (Legion/Venator end at `steady`, Oracle at `lucid`). See §II and [`docs/eugenics-doctrine.md`](eugenics-doctrine.md).

### 5. The Libitinarius aether pips (UI)

Only the **Libitinarius** office card body renders the aether strip: **`data-testid="office-aether-pips"`** inside `OfficePracticesPanel.tsx`'s `view.id === 'libitinarius'` branch. The panel imports **`aetherCapacity`** from `../game/diplomacyEngine` (`300` normally, `500` with `void_capacitor`) and sanitises the stock before drawing:

```
const aetherStockRaw = Number.isFinite(campaign.energyStockpile) ? campaign.energyStockpile : 0;
const aetherStock = Math.min(aetherCap, Math.max(0, aetherStockRaw));
const aetherPips = Math.max(1, Math.ceil(aetherCap / 20));
const filledAetherPips = Math.min(aetherPips, Math.floor(aetherStock / 20));
const aetherHeadroom = Math.max(0, aetherCap - aetherStock);
```

The strip draws `aetherPips` spans — **`15` pips** at capacity `300`, **`25` pips** at capacity `500` — each carrying **`data-filled={index < filledAetherPips ? 'true' : 'false'}`** (a filled pip is gold, an empty pip dark); the filled count is **`floor(stock / 20)`** capped to the pip count. Beside them the text reads exactly **`{aetherStock}/{aetherCap} aether · {aetherHeadroom} free · Study up to +20`** (e.g. `281/300 aether · 19 free · Study up to +20`). The stock is sanitised: a non-finite `energyStockpile` reads as `0`, a negative stock as `0`, and a stock above capacity displays at capacity. The strip is display-only — it adds **no save field**, does not change eligibility, and is never rendered on the other four office cards.

---

## XIV. Wave 26 — Fine Print & Favour

> *Markus Vellus:* "A number the player cannot read is a number the Chancery can bend. In the twenty-sixth wave I had the clerks print the fine print: the Imperator's favour priced into the *Ludi Cursus* purse, the Executioner's farce counted to the coin before the axe falls, the Chemist's dose written beside the mind it has already changed, and the Psychiatrist's patient labelled with the condition the mob will meet."

Wave 26 is a **legibility-and-payoff** pass: one rule changes — the Imperator's arena favour now prices the *Ludi Cursus* winning purse — and three cards begin printing numbers the engine already used. There is **no new save field, no new gate, no new resource and no new protocol**; the practice lock, costs, audit, purse and psych helper are unchanged.

### 1. The Imperator's favour on the *Ludi Cursus* purse

- **Helper.** `src/game/raceEngine.ts` exports **`arenaFavorPrizeMultiplier(favor)`** = **`1 + 0.05 × tier`**, with **`tier = clamp(floor(clamp(finite(favor), −100, 200) / 25), −4, 8)`**. A non-number or non-finite favour reads as `0` (`×1`); a favour outside `−100..200` clamps before the tier is taken. Fractions less than `25` floor to tier `0`, so `24.999` is still neutral while `25` is the first bonus tier; on the negative side `−1` already floors to tier `−1`. **The Libitinarius's Grave** (`imperatorArenaFavor +2`, clamped `−100..200`; §VI) now feeds this multiplier: at favour `24` a Grave reaches `26` and turns the next *Ludi Cursus* win from `×1` to `×1.05`, while at `−27` it reaches `−25` and eases `×0.90` to `×0.95`.

| Favour band (`imperatorArenaFavor`) | Tier | Multiplier | Winning purse |
| :--- | :---: | :---: | :---: |
| non-finite (`NaN`, `±Infinity`, non-number) | `0` | `×1` | unchanged |
| `−100…−76` (below `−100` clamps to `−100`) | `−4` | `×0.80` | `−20%` |
| `−75…−51` | `−3` | `×0.85` | `−15%` |
| `−50…−26` | `−2` | `×0.90` | `−10%` |
| `−25…−1` | `−1` | `×0.95` | `−5%` |
| `0…24` | `0` | `×1` | none |
| `25…49` | `1` | `×1.05` | `+5%` |
| `50…74` | `2` | `×1.10` | `+10%` |
| `75…99` | `3` | `×1.15` | `+15%` |
| `100…124` | `4` | `×1.20` | `+20%` |
| `125…149` | `5` | `×1.25` | `+25%` |
| `150…174` | `6` | `×1.30` | `+30%` |
| `175…199` | `7` | `×1.35` | `+35%` |
| `200` (above `200` clamps to `200`) | `8` | `×1.40` | `+40%` |

- **Winning purse only, before the single `Math.round`.** The multiplier joins the existing win formula inside the same rounding:

```
prize = playerWon
  ? Math.round((race.purse + 250 + Math.round(spectacle * 2) + race.wager * 2) × boredomPenalty × (1 + streakBonus) × favorMultiplier)
  : Math.min(Math.round(spectacle * 2), 59)
```

The losing payout is **unchanged** and never scaled. The post-race favour gain is also unchanged: `imperatorArenaFavor` becomes `clamp((campaign.imperatorArenaFavor ?? 0) + Math.round(imperatorScore / 10), −100, 200)`. So a win at favour `25` pays `Math.round(basePrize × 1.05)` — the multiplication happens before the round, not after a pre-rounded purse — and the favour gained at the end still follows the old rule (a win at `200` stays at the cap, a win at `−100` with `imperatorScore 150` becomes `−85`).
- **Messages.** Only a **win** with a non-zero tier appends the favour note; `favorNote = 'The Imperator’s favour ' + (favorTier > 0 ? 'lifts' : 'dims') + ' the purse by ' + Math.abs(favorTier) * 5 + '%.'`. The exact copy is **`The Imperator’s favour lifts the purse by 5%.`** / **`The Imperator’s favour dims the purse by 20%.`** and so on (curly apostrophe, tier magnitude × `5`). `message` becomes `Race won. ${favorNote}` (e.g. `Race won. The Imperator’s favour lifts the purse by 5%.`), and the same note is inserted into **`markusBriefing`** before the Imperator reaction. A neutral winner (`0–24`, or a non-finite favour) keeps exactly **`Race won.`** and no favour phrase in the briefing; a loss keeps **`Race lost.`** and carries no favour phrase at either tier.
- **What did not change.** Entry fee, wager clamps, odds, purse base, boredom/streak modifiers, spectacle, bets, the losing payout `min(Math.round(spectacle * 2), 59)`, the post-race favour gain and every other race rule in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §VII.2. The rule is pinned by the `race-favor-wave26` parity row and `src/game/arenaDocParity.test.ts`.

### 2. Rooster Farce — the shared purse helper, exposed intel and live preview

The Executioner's Rooster Farce purse is now a single exported helper, **`roosterFarcePurse(intel)`** (`officePractices.ts`): `50 + Math.round(clamp(round(finite(intel, 20)), 0, 100) * 1.1)`. Missing/non-finite intel defaults to `20` (`72 DA`); finite intel is rounded once, clamped `0–100` and then priced (`0 → 50`, `10 → 61`, `20 → 72`, `24.4 → 76`, `24.6 → 78`, `50 → 105`, `99 → 159`, `100 → 160`, `250 → 160`). The protocol branch calls the helper, so the shown preview, the message and the payment cannot drift (§V).

**`OfficePracticeSubjectOption.intel?: number`** is populated on Executioner subjects only: `clamp(Math.round(finite(infoValue, 20)), 0, 100)` — the same clamped intel the detail prints (`war captive · intel N`, plus ` · broken` when broken). When the selected Executioner subject has `intel`, the office card renders **`data-testid="office-executioner-preview"`**:

`Sentence preview · Rooster Farce on {name}: +{roosterFarcePurse(intel)} DA (intel {intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics`

with `+{purse} DA` in a `<strong>`. The preview is display-only: it changes no availability, cost, protocol effect, audit, gate or save.

### 3. Chemist — the dose on the roster

Slave subject detail is **`Health H · <label> · Dose N/2`**, where `N = clamp(Math.floor(finite(s.chemistDoses)), 0, 2)` (`0` when missing, `NaN` or negative; `2` for any stored value at or above `2`; fractional values floored) and `<label>` is the current `psychStateLabel`. Examples: `Health 80 · Steady — no arena effect · Dose 0/2`, `Health 61 · Serene — +8 shield · Dose 1/2`, `Health 90 · Feral — +15% attack (min +2), −10% max HP · Dose 2/2` — the suffix reads `Dose 0/2`, `Dose 1/2` or `Dose 2/2` after clamping. **Prisoners are unchanged** — `War captive · <psych label>`, with no dose suffix, because a prisoner is never given a draught. The suffix is display-only; dosing rules, the two-dose cap and the detail of every other office are unchanged.

### 4. Psychiatrist — the arena calling's selector prints the condition

In `arenaCallingSpectacleSubjects`, the **Psychiatrist** Ludi Asyli detail is **`psyche P · <psychStateLabel>`** where the label is `psychStateLabel(stateOf(campaign, p.id))` — both exported from `officePractices.ts` (`stateOf` is the Wave 26 export of the psych-state resolver). `stateOf` reads the **effective** arena state: the slave with that id wins; for an **enslaved** inmate it follows the **`slave_asylum_<id>`** twin when that twin carries a `psychState` (the condition `enslaveInmate` moved there and cleared to `steady` on the inmate record), falling back to the inmate's own field; absent/invalid states read `steady`. So an enslaved inmate whose raw record says `steady` but whose twin slave is `feral` prints `psyche 12 · Feral — +15% attack (min +2), −10% max HP`, not `Steady`. Other examples: `psyche 70 · Steady — no arena effect`, `psyche 42 · Serene — +8 shield`. The **Libitinarius** list shares the asylum roster and order but keeps the bare **`psyche P`**. Eligibility, roster order, enslaved inclusion, selection, spectacle subject fallback, launches, boon, purse and saves are unchanged — see [`docs/arena-callings.md`](arena-callings.md) §II.2 and the `arena-callings-wave26-psych-state` parity row.

### 5. Cross-links and verification

The full *Ludi Cursus* rules and worked favour cases live in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §VII.2; the calling selector rules live in [`docs/arena-callings.md`](arena-callings.md) §II.2; the gameplay reference [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) carries the Wave 26 summary and links back here; the master directory [`DOCUMENTATION.md`](../DOCUMENTATION.md) lists the same tuple. Unit coverage: `src/game/wave26FinePrint.test.ts` (tier table, win-only rounding, messages, helper edges, intel/dose/selector details), plus the `race-favor-wave26`, `office-practica-wave26-fineprint`, `arena-callings-wave26-psych-state` and `wave-26-cross-links` parity rows in `src/game/docParityRegistry.test.ts` and the *Ludi Cursus* pin in `src/game/arenaDocParity.test.ts`.

---

## XV. Wave 29 — Asylum on the Sand

> *Markus Vellus:* "In the twenty-ninth wave the mob is handed its arithmetic before the gate opens. The Psychiatrist's card prints the base statline the inmate will carry onto the sand before any calling boon — the same helper the bout applies, the same base the bout fields — and the asylum ledger names the condition the arena will meet, even when enslavement moved it to the slave twin."

Wave 29 is a **legibility-only** pass: no psych-state effect, practice cost, protocol outcome, arena show rule, purse or save field changes. Two player-facing surfaces now show numbers the engine already used — a **live Ludi Asyli preview** on the Psychiatrist's practice card, and the **effective psych state** on every asylum inmate's Polity card.

### 1. `previewPsychArenaStats(state, base)` — the helper contract

`officePractices.ts` now exports the statline shape and the preview helper:

```ts
export interface PsychArenaStatline {
  maxHp: number;
  hp: number;
  attack: number;
  shield: number;
}

export function previewPsychArenaStats(
  state: PsychState,
  base: { hp: number; attack: number; shield: number }
): PsychArenaStatline
```

- **Full-health assumption.** The preview models a fighter at full health: `hp = maxHp = finite(base.hp)`. It calls the private `applyPsychStateToStatline(psychStateOf(state), { hp: baseHp, maxHp: baseHp, attack: finite(base?.attack), shield: finite(base?.shield) })` — the very same helper the live `applySubjectPsychologyToEncounter` now calls with each living unit's real `hp`/`maxHp`/`attack`/`shield`, so the shown numbers and the sand cannot drift.
- **Sanitised and total.** Non-finite `base` values read as `0` (`finite()`), exactly as corrupt live unit stats always did; an unknown, absent or non-enumerated `state` is normalised by `psychStateOf` to `steady` (it never throws); the returned `{ maxHp, hp, attack, shield }` is a fresh object and `base` is never mutated.
- **Live behaviour preserved.** `applySubjectPsychologyToEncounter` keeps its old contract: it touches only living (`hp > 0`, finite) `player` units whose id is `ally_bout_<id>`, `slave_<id>`, `ally_<id>` or `pet_<id>` for the subject; dead/corrupt-health units and other fighters are untouched; a missing/non-finite `maxHp` is floored at the unit's current `hp`; partial health still applies (`hp 20` of `maxHp 34`: feral → `maxHp 31, hp 20`; devout → `maxHp 39, hp 25, attack 8, shield 4`; a devout unit at attack `1` stays at `1`); an unchanged encounter returns the same object and the input is never mutated.

**The Ludi Asyli base.** `combatEngine.ts` exports `LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const`; `createCombatEncounter`'s `boutStats.ludi_asyli` entry reads `LUDI_ASYLI_FIGHTER_BASE.hp` and `LUDI_ASYLI_FIGHTER_BASE.attack` (the generated `ally_bout_<id>` unit's shield remains `0`). The preview is therefore quoting the fighter the bout actually fields.

| State | `hp` | `maxHp` | `attack` | `shield` | Preview fragment |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `steady` | `34` | `34` | `9` | `0` | `Steady 34 HP · 9 ATK · 0 SHD` |
| `serene` | `34` | `34` | `9` | `8` | `Serene 34 HP · 9 ATK · 8 SHD` |
| `devout` | `39` | `39` | `8` | `4` | `Devout 39 HP · 8 ATK · 4 SHD` |
| `feral` | `31` | `31` | `11` | `0` | `Feral 31 HP · 11 ATK · 0 SHD` |
| `lucid` | `34` | `34` | `10` | `4` | `Lucid 34 HP · 10 ATK · 4 SHD` |

Every row is `previewPsychArenaStats(state, LUDI_ASYLI_FIGHTER_BASE)` and equals `applySubjectPsychologyToEncounter` on a matching full-health `ally_bout_<id>` unit.

### 2. The Psychiatrist's live Ludi Asyli preview

Inside the collapsible office body (`office-practice-body-<id>`, `hidden={!open}`) in `OfficePracticesPanel.tsx`, **after the subject box and before the protocol grid**, the card renders — for `view.id === 'psychiatrist' && selectedSubject` only — a paragraph with `data-testid="office-psych-arena-preview"` whose text is `psychArenaPreviewCopy(campaign, selectedSubject.id)`:

`On the sand, before calling boons (Ludi Asyli 34 HP · 9 ATK · 0 shield): now <State> <hp> HP · <atk> ATK · <shield> SHD · Serene 34 HP · 9 ATK · 8 SHD · Devout 39 HP · 8 ATK · 4 SHD · Feral 31 HP · 11 ATK · 0 SHD`

- The header is the shared base (`Ludi Asyli 34 HP · 9 ATK · 0 shield`), then `now` + the current state's name + its `hp`/`attack`/`shield` from `previewPsychArenaStats(state, LUDI_ASYLI_FIGHTER_BASE)`, then the three fixed comparisons in **Serene → Devout → Feral** order. **Lucid** is not one of the three printed outcomes, but a Lucid patient's own `now` fragment reads `now Lucid 34 HP · 10 ATK · 4 SHD`.
- The current state is read through the **effective** resolver `stateOf(campaign, selectedSubject.id)` (never the raw record), and the printed state name is `PSYCH_STATE_LABELS[nowState].split(' — ')[0]` (e.g. `Steady`, `Feral`, `Lucid`). The statline tag is `HP`/`ATK`/`SHD`; only the header spells `shield` in full.
- **Steady, exactly:** `On the sand, before calling boons (Ludi Asyli 34 HP · 9 ATK · 0 shield): now Steady 34 HP · 9 ATK · 0 SHD · Serene 34 HP · 9 ATK · 8 SHD · Devout 39 HP · 8 ATK · 4 SHD · Feral 31 HP · 11 ATK · 0 SHD`
- **Calling boons are not included.** The preview is the fighter's base statline after the psych state but **before any calling rank boon**. Staging the Psychiatrist's Ludi Asyli through the calling's spectacle applies Nerves of Steel after the psych helper (`+8` / `+16` / `+24` shield at standing `30` / `60` / `85`), while the direct Ludi Asyli card has no calling boon; a ranked caller's patient can therefore carry more shield than this base line shows. HP and attack are unaffected by the Psychiatrist boon.
- **Only the Psychiatrist.** The preview renders only for the `psychiatrist` view; Eugenicist, Chemist, Executioner and Libitinarius cards have none (the separate Wave 26 Executioner `office-executioner-preview` is unchanged). It is inside the body, so collapsing the office hides it with the body; there is exactly one such element in the panel. It is display-only: no availability, cost, protocol effect, audit, purse, lock or save changes.
- The copy helper is `function psychArenaPreviewCopy(campaign: CampaignState, subjectId: string): string` in the panel; it imports `previewPsychArenaStats`, `stateOf` and `PSYCH_STATE_LABELS` from `officePractices.ts` and `LUDI_ASYLI_FIGHTER_BASE` from `combatEngine.ts`.

### 3. The Polity asylum line — the effective condition

In `PolityView.tsx` the asylum list (`campaign.asylumInmates.map`) computes `const psychState = stateOf(campaign, inmate.id);` and renders the inmate's psyche line as:

`psyche {inmate.psyche} · {psychStateLabel(psychState)}`

with the per-inmate test id `inmate-psych-state-<id>` (template literal `inmate-psych-state-${inmate.id}`) and `data-psych-state={psychState}` on that line. It reads the **effective** state — never the raw `inmate.psychState`: `stateOf` checks the slave with that id first, and for an **enslaved** inmate follows the `slave_asylum_<id>` twin when that twin carries a `psychState` (Wave 19 moved the condition there and cleared the inmate record to `steady`), falling back to the inmate's own field; absent/invalid states read `steady`. So an inmate whose record says `steady` but whose twin slave is `feral` prints `psyche 50 · Feral — +15% attack (min +2), −10% max HP` with `data-psych-state="feral"`; an unenslaved steady inmate prints `psyche 50 · Steady — no arena effect` with `data-psych-state="steady"`. `psychStateLabel` keeps the full canonical label with its effect summary. This is display-only: `inmate.psyche`, `psychState`, care, launch eligibility and saves are unchanged, and the line now matches the effective state the Psychiatrist calling's selector and the arena helper already use.

### 4. Cross-links and verification

The arena-side summary lives in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md); the calling selector that prints the same effective state is in [`docs/arena-callings.md`](arena-callings.md) §II.2; the asylum guide [`docs/family-relationships.md`](family-relationships.md) §VIII documents the Polity card line; the gameplay reference [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) carries the Wave 29 bullet; the master directory [`DOCUMENTATION.md`](../DOCUMENTATION.md) lists the same tuple. **Unit coverage:** `src/game/wave29AsylumPreview.test.ts` (8 tests: the five-state table, preview↔apply parity on matching units, corrupt/non-finite and unknown-state handling, partial-health preservation, the generated `ludi_asyli` base and shield `0`, the `stateOf` twin, and the panel/Polity source hooks). **Parity rows:** `office-practica-wave29-psych-preview` and `wave-29-cross-links` in `src/game/docParityRegistry.ts` / `docParityRegistry.test.ts`, plus the Wave 29 pin in `src/game/arenaDocParity.test.ts`.

---

## XVI. Wave 34 — The Docket & the Ledger

> *Markus Vellus:* "In the thirty-fourth wave I hung the docket outside the door. No need to open the office to read what the Chancery will mark next cycle — and when the Chemist or the Eugenicist brings a slave before the bench, the ledger lays the true numbers on the table instead of one line of prose. The purse has not moved a denarius; only now you can see it coming."

Wave 34 is a **legibility-only** pass: no protocol, cost, subject eligibility, protocol outcome, audit, purse, lock or save field changes. Two surfaces are extended — a **next-cycle docket line** on every office card that stays readable while the accordion is collapsed, and a **subject ledger** for the Chemist's and Eugenicist's selected slave.

### 1. `nextDocketCycle(cycle)` — the coming rite's cycle

`officePractices.ts` now exports:

```ts
export function nextDocketCycle(cycle: unknown): number {
  return Math.max(0, Math.floor(finite(cycle))) + 1;
}
```

- **Current cycle first, then advance.** The current cycle goes through the same `finite` fallback as the rest of the office engine: a finite number is floored and clamped at `0`; a missing, non-finite (`NaN`, `±Infinity`) or negative current cycle first reads as cycle `0`. **Then** one is added. So `0 → 1`, `1 → 2`, `2 → 3`, `3 → 4`, `2.9 → 3`, and every corrupt/negative/missing current cycle (`-0.5`, `-1`, `-7`, `NaN`, `±Infinity`, `undefined`) advances from the clamped `0` to **`1`** — it never collapses back onto the current cycle's rite.
- **Rotation.** `chanceryChoiceProtocolId(officeId, cycle)` (Wave 22, unchanged) maps `Math.floor(Math.max(0, finite(cycle))) % 3` onto the office's three protocols. The coming docket is simply `chanceryChoiceProtocolId(officeId, nextDocketCycle(cycle))`, so it is always the next of the three and never equals the current cycle's mark:

| Office | Cycle `0` → next | Cycle `1` → next | Cycle `2` → next | Cycle `3` → next |
| :--- | :--- | :--- | :--- | :--- |
| Eugenicist | `legion` → `venator` | `venator` → `oracle` | `oracle` → `legion` | `legion` → `venator` |
| Chemist | `fury` → `serenity` | `serenity` → `clarity` | `clarity` → `fury` | `fury` → `serenity` |
| Psychiatrist | `catharsis` → `aversion` | `aversion` → `conditioning` | `conditioning` → `catharsis` | `catharsis` → `aversion` |
| Executioner | `public_example` → `rooster_farce` | `rooster_farce` → `quiet_mercy` | `quiet_mercy` → `public_example` | `public_example` → `rooster_farce` |
| Libitinarius | `pyre` → `grave` | `grave` → `study` | `study` → `pyre` | `pyre` → `grave` |

- **Unknown office.** `chanceryChoiceProtocolId` keeps returning `''` for an unknown office; the panel then finds no protocol name and renders no docket line (`{nextProtocolName ? … : null}`).
- **Helper contract.** The panel imports `nextDocketCycle` from `officePractices.ts` and computes `const nextProtocolId = chanceryChoiceProtocolId(view.id, nextDocketCycle(campaign.cycle));` then `const nextProtocolName = view.protocols.find((p) => p.id === nextProtocolId)?.name;`. Both are pure reads of the engine view and the raw campaign cycle; nothing is persisted.

### 2. The collapsed next-docket line

In `OfficePracticesPanel.tsx`, each office `<article>` renders — **after the `office-practice-toggle-${view.id}` button and before the collapsible `office-practice-body-${view.id}` (`hidden={!open}`)** — a single paragraph:

- test id `office-next-docket-<office>` (template literal `office-next-docket-${view.id}`) and `data-next-protocol={nextProtocolId}`;
- `title="Next cycle's marked rite (Chancery's Purse)."`;
- text **`Next docket · {nextProtocolName}`** (e.g. `Next docket · Serenity Draught`).

Because the line sits outside the `hidden={!open}` body, the next docket is readable on a **collapsed** card; it is one line per office card, and the collapsed reason line still follows it. It is not gated on Markus: it renders identically in power and in advisory, with or without the ending. It never changes the current `markedForPurse` flag (still `chanceryChoiceProtocolId(id, safeCycle)` only while `inPower`), the `office-practice-purse-*` chip, or the `+10 DA` payment; performing the next cycle's rite **now** pays nothing. It adds no state, no callback and no save field.

### 3. The Chemist/Eugenicist subject ledger

**Engine API.** `OfficePracticeSubjectOption` carries six optional metadata fields — five added in Wave 34, plus the Wave 38 `rawHealth`:

```ts
stats?: CharacterStats;   // the slave's actual stat block (Chemist and Eugenicist slaves)
health?: number;          // floored current health (ledger/detail)
rawHealth?: number;       // Wave 38: unrounded finite health for the outcome previews (Chemist and Eugenicist slaves)
geneticTier?: number;     // floored/clamped 0–3 (Eugenicist)
chemistDoses?: number;    // floored/clamped 0–2 (Chemist)
psychState?: PsychState;  // normalized state (Chemist)
```

They are populated **only** by `subjectOptions` for a Chemist slave (`stats`, `health`, `rawHealth`, `chemistDoses`, `psychState`) or a Eugenicist slave (`stats`, `health`, `rawHealth`, `geneticTier`). Chemist prisoners and every Psychiatrist/Executioner/Libitinarius subject carry none of the six; the Executioner's `intel` metadata is untouched. The existing `detail` strings do not change: Chemist slaves keep `Health H · <psych-state label> · Dose N/2`, Chemist prisoners keep `War captive · <psych-state label>`, and Eugenicist slaves keep `Splice tier N · health H`. Eligibility and roster order are untouched (a tier `3` slave remains ineligible for the Eugenicist). The `stats` field passes the slave's `stats` object through; it may be absent or corrupt, and the panel tolerates that.

**Panel copy and placement.** For `view.id === 'chemist' || view.id === 'eugenicist'` and a selected subject with at least one ledger field (`hasSubjectLedger`), the collapsible body renders — **after the subject box and before the Psychiatrist/Executioner previews and the protocol grid** — one block with test id `office-subject-ledger-<office>` (template literal `office-subject-ledger-${view.id}`):

- stat line: **`MGT n · AGI n · INT n · CHA n · CUN n · RES n`** (omitted only when `stats` is missing/corrupt — only this line is skipped);
- health line: **`health n`** (omitted when the metadata health is not finite);
- Chemist: **`Dose n/2`** and the full **`psychStateLabel(selectedSubject?.psychState)`** (e.g. `Steady — no arena effect`);
- Eugenicist: **`Splice tier n/3`**.

Because the block lives inside the `hidden={!open}` body, collapsing the office hides it; there is one shared ledger element (one test-id pattern) in the card markup, and the other three offices never render it. It reuses the muted `#C6BAA6` / `#0D0B10` palette and wraps on narrow cards.

**Sanitisation (corrupt/missing data).** The panel's small pure helpers are `finiteNumber(value)` (a finite number or `undefined`), `ledgerStat(value)` = `Math.max(0, Math.min(12, Math.round(finiteNumber(value) ?? 0)))` (corrupt/missing stat → `0`), `ledgerHealth(value)` = `Math.max(0, Math.min(100, Math.round(n)))` or `undefined`, and `ledgerCount(value, max)` = `Math.floor` clamped to `0..max` or `undefined`. `hasSubjectLedger` is true only when the subject is present and carries `stats`, a finite `health`/`geneticTier`/`chemistDoses`, or a `psychState`. Missing `stats` skips only the stat line; missing health skips only the health line; a missing dose/tier in the Chemist/Eugenicist branch reads `0`. No corrupt value can throw or put `NaN` in the DOM.

**Engine normalisation of the metadata.** The metadata is sanitised before it reaches the option, matching the detail strings: `health` is the floored finite health, `rawHealth` is `finite(s.health)` **unrounded** (Wave 38; read by `previewChemistOutcome`/`previewEugenicistOutcome` via `rawHealth ?? health`, not persisted), `chemistDoses` is clamped and floored `0–2` (missing/`NaN`/negative → `0`, `2+` → `2`, fraction floored), `geneticTier` is clamped and floored `0–3` (tier `3` stays ineligible), and `psychState` is `psychStateOf(...)` (unknown → `steady`). The `stats` reference is passed through unchanged.

### 4. No gameplay change — legacy and corrupt campaigns

The current-cycle marks, the `+10 DA` purse, audit, costs, per-office cycle lock, subject eligibility and order, and every `detail` string are identical to Waves 22–29. No field is added to `CampaignState`, `Slave`, `Prisoner` or `AsylumInmate`; saves from before Wave 34 load unchanged. A legacy or corrupt `campaign.cycle` only affects what these read-only helpers show: `officePracticeView` keeps its own `safeCycle` for `markedForPurse` / `usedThisCycle`, while the next-docket line uses `nextDocketCycle` on the same raw cycle. The ledger is a snapshot of existing `stats` / `health` / `geneticTier` / `chemistDoses` / `psychState`; reading it never mutates the campaign and no new number is stored. `nextDocketCycle`, both test ids and the ledger copy do not gate, price, lock or pay any practice.

### 5. Cross-links and verification

The gameplay reference [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) carries the Wave 34 bullet; the master directory [`DOCUMENTATION.md`](../DOCUMENTATION.md) lists the same tuple; the arena and callings guides continue to own the arena rules summarised here ([`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/arena-callings.md`](arena-callings.md)). **Unit coverage:** `src/game/wave34DocketLedger.test.ts` (7 tests: every-office rotation and corrupt cycles, the ledger metadata/details and missing-stat tolerance, the current-cycle purse marking/payout, the shared Psychiatrist preview, the collapsed docket source placement, the Chemist/Eugenicist ledger source, sanitisation and placement, and the protected existing marks/previews/aether pips). **Parity rows:** `office-practica-wave34-docket-ledger` and `wave-34-cross-links` in `src/game/docParityRegistry.ts` / `src/game/docParityRegistry.test.ts`.

---

## XVII. Wave 38 — Before the Dose

> *Markus Vellus (Wave 38):* "In the thirty-eighth wave the Chemist and the Eugenicist were made to show the flesh before the knife. No more guessing what a draught takes or what a splice gives: the card prints the exact before and after, the clamped numbers and the cap. The rite is unchanged — only now you read the dose before you pay for it."

Wave 38 is a **pre-commit legibility** pass for the two offices that rewrite a slave's body: the **Chemist** and the **Eugenicist**. Two exported, pure outcome previews and one shared pair of protocol-effect tables let the office card show exactly what the next draught or splice will do to the selected slave. The real `spliceOrDose` branch now runs through those same helpers, so the preview and the performed practice are one arithmetic and cannot drift. No cost, protocol effect, eligibility, cycle lock, audit, purse or save field changes.

### 1. Shared effect tables and exported helpers

`officePractices.ts` now owns the protocol constants in two private tables read by both the previews and the real practice:

```ts
const CHEMIST_EFFECTS: Record<string, ChemistEffectDef> = {
  fury: { bumps: { might: 2 }, healthDelta: -6, state: 'feral' },
  serenity: { bumps: { resilience: 2 }, healthDelta: 8, state: 'serene' },
  clarity: { bumps: { intellect: 2, agility: 2 }, healthDelta: 0, state: 'lucid' },
};
const EUGENICIST_EFFECTS: Record<string, EugenicistEffectDef> = {
  legion: { bumps: { might: 3, resilience: 3 }, healthLoss: 10, state: 'steady' },
  venator: { bumps: { agility: 4, might: 2 }, healthLoss: 8, state: 'steady' },
  oracle: { bumps: { intellect: 4, resilience: 3 }, healthLoss: 6, state: 'lucid' },
};
```

| Protocol | Strain marker (`strain`) | Stat bumps (in order) | Health | `nextState` |
| :--- | :--- | :--- | :--- | :--- |
| Chemist `fury` | `Fury Tincture` | `might +2` | `−6` (`healthDelta: -6`) | `feral` |
| Chemist `serenity` | `Serenity Draught` | `resilience +2` | `+8` (`healthDelta: 8`) | `serene` |
| Chemist `clarity` | `Clarity Tonic` | `intellect +2`, `agility +2` | `0` | `lucid` |
| Eugenicist `legion` | `Legion Strain` | `might +3`, `resilience +3` | `−10` (`healthLoss: 10`) | `steady` |
| Eugenicist `venator` | `Venator Strain` | `agility +4`, `might +2` | `−8` (`healthLoss: 8`) | `steady` |
| Eugenicist `oracle` | `Oracle Strain` | `intellect +4`, `resilience +3` | `−6` (`healthLoss: 6`) | `lucid` |

**Exports.** `PracticeStatChange` (`{ stat, from, to }`), `ChemistOutcomePreview`, `EugenicistOutcomePreview`, `previewChemistOutcome(subject, protocolId)` and `previewEugenicistOutcome(subject, protocolId)`. Both helpers accept the subject metadata (`Pick<OfficePracticeSubjectOption, 'stats' | 'health' | 'rawHealth' | 'geneticTier' | 'chemistDoses'>`) and return `null` — never throw — when:

- the protocol id is not one of the helper's own three (`fury`/`serenity`/`clarity`, `legion`/`venator`/`oracle`), e.g. a Chemist id passed to the Eugenicist helper;
- the subject is missing; or
- both `rawHealth` and `health` are missing or non-finite (`NaN`, `±Infinity`) — the helper reads `const health = subject.rawHealth ?? subject.health;`.

A **Chemist war captive** carries no `stats`/`health`/`chemistDoses` metadata on its subject option, so `previewChemistOutcome(captive, …)` returns `null` and no numeric preview is offered for captives. A subject with finite health but missing/corrupt `stats` still previews from `safeStats`' baseline (each stat `6`, clamped `1–12`).

**Unrounded health (`rawHealth`).** `OfficePracticeSubjectOption` gains the optional **`rawHealth?: number`** — *unrounded health used by outcome previews (fractional legacy saves)*. `subjectOptions` populates it on Chemist and Eugenicist slave subjects as `rawHealth: finite(s.health)`, beside the Wave 34 `health` (floored for the ledger and `detail`). The preview helpers read `rawHealth ?? health` and take **`healthBefore` from that unrounded finite value**, so a fractional legacy save previews and applies the same real arithmetic (`80.7` with Fury → `74.7`), while the ledger line still floors it to `health 80`. `rawHealth` is metadata on the view only — it is not added to `Slave`, a save, or any normalizer.

**`ChemistOutcomePreview` fields (exact names).** `protocolId`, `strain`, `nextState`, `dosesBefore`, `dosesAfter`, `capped`, `statsBefore`, `statsAfter`, `healthBefore`, `healthAfter`, `healthDelta`, `statChanges`.

- `dosesBefore = clamp(Math.floor(finite(subject.chemistDoses)), 0, 2)` — missing/`NaN`/negative → `0`, `2+` → `2`, fractions floored; `capped = dosesBefore >= 2`; `dosesAfter = Math.min(2, dosesBefore + 1)` (so a capped dose stays at `2`, a corrupt `99` reads `2 → 2`).
- `statsBefore = safeStats(subject.stats)`; `statsAfter = capped ? statsBefore : bumpStats(subject.stats, effect.bumps)`; stats clamp to `1–12` and a stat already at `12` still appears as `12→12` in `statChanges`.
- `healthBefore` is the **raw finite** subject health (`rawHealth ?? health`, unrounded; so a corrupt over-cap `150` is reported as `150`, and a fractional `80.7` stays `80.7`); `healthAfter = capped ? clamp(finite(health), 1, 100) : clamp(finite(health) + effect.healthDelta, 1, 100)`. Health clamps `1–100` in every case — even a capped dose normalizes an over-100 health to `100`.
- `healthDelta` is `effect.healthDelta` while quickening and `0` when capped; `statChanges` is `[]` when capped, otherwise one entry per bump in protocol order (`statChangesOf` walks the bump keys).
- Chemist fields are computed from the sanitized `statsBefore`, so `statChanges[i].from = statsBefore[stat]` and `.to = statsAfter[stat]`.

**`EugenicistOutcomePreview` fields (exact names).** `protocolId`, `nextState`, `strain`, `tierBefore`, `tierAfter`, `statsBefore`, `statsAfter`, `healthBefore`, `healthAfter`, `statChanges`.

- `tierBefore = clamp(Math.floor(finite(subject.geneticTier)), 0, 3)`; `tierAfter = Math.min(3, tierBefore + 1)` — a corrupt `99` reads `3 → 3`, a fractional `2.9` reads `2 → 3`. The helper still models the cap for a tier-3 subject (`3 → 3`) with the stat bumps applied; the ordinary subject list keeps tier-3 slaves ineligible, so the practiced next tier is always `≤ 3`.
- `statsAfter = bumpStats(subject.stats, effect.bumps)` (clamped `1–12`); `healthAfter = clamp(finite(health) - effect.healthLoss, 1, 100)` (floors at `1`, caps at `100`); `statChanges` lists every bump in protocol order, including clamped `12→12` entries.
- `nextState` is `steady` for `legion`/`venator` and `lucid` only for `oracle`.

Both helpers are **pure**: they allocate fresh `statsBefore`/`statsAfter`/`statChanges` objects and never mutate the subject or its `stats`.

### 2. The real branch runs through the same helpers

`spliceOrDose` (called by `performOfficePractice`) no longer keeps its own bump or health-loss tables. Its Eugenicist arm calls `const outcome = previewEugenicistOutcome(slave, protocolId); if (!outcome) return null;` and writes `stats: outcome.statsAfter`, `health: outcome.healthAfter`, `geneticTier: outcome.tierAfter`, `experimentalStrain: outcome.strain`. Its Chemist arm calls `const outcome = previewChemistOutcome(slave, protocolId); if (!outcome) return null;` and writes `stats: outcome.statsAfter`, `health: outcome.healthAfter`, `psychState: outcome.nextState`, `lastDraught: outcome.strain`, `chemistDoses: outcome.dosesAfter`. The messages read the same previewed values (`outcome.strain`, `outcome.tierAfter`, `outcome.nextState`, `outcome.dosesBefore`); the capped sentence remains `The attributes are set; the draught only shifts the arena condition now.` and the quickening sentence remains `Dose N of 2: the attributes quicken.`

The old pinned expressions are preserved: the Eugenicist still sets the condition with exactly `psychState: (protocolId === 'oracle' ? 'lucid' : 'steady') as PsychState,`; the Oracle line `The Oracle strain gains the Lucid arena condition.`, the non-Oracle `The splice steadies the creature and clears any prior arena condition.`, and `Eligible for the Ludi Monstrorum.` at tier `≥ 2` are unchanged, as are `lastDraught`, `chemistDoses`, costs, eligibility/order and the once-per-cycle lock. The Chemist's capped dose now writes `stats: outcome.statsAfter` too — which equals the sanitized `statsBefore` — so a capped dose on corrupt stats keeps the sanitized stat block rather than the raw `slave.stats` reference (the outcome and the preview agree in every case). The real branch passes the `Slave` itself (no `rawHealth`) so it reads the slave's actual unrounded health; the panel's `rawHealth` option matches it.

For every Chemist protocol × prior dose (`0`, `1`, `2+`) × health/stat clamp edge the performed slave equals the preview: `psychState === nextState`, `lastDraught === strain`, `chemistDoses === dosesAfter`, `health === healthAfter`, and `stats` deep-equal `statsAfter` (a capped dose has `statsAfter === statsBefore`); `geneticTier` is untouched. For every Eugenicist protocol × tier (`0–2`) × clamp edge: `psychState === nextState`, `experimentalStrain === strain`, `geneticTier === tierAfter`, `health === healthAfter`, `stats` deep-equal `statsAfter`, and no Chemist dose is written. Chemist war captives stay **condition-only** (`The captive will carry it onto the sand.`), gain no `chemistDoses`/`lastDraught`/`health`, and get no preview.

### 3. The panel copy and placement

In `OfficePracticesPanel.tsx` the Chemist and Eugenicist cards compute their preview lists only for the own office while `showLedger` is true:

```ts
const chemistOutcomes =
  view.id === 'chemist' && showLedger
    ? view.protocols.map((protocol) => previewChemistOutcome(selectedSubject, protocol.id))
        .filter((outcome): outcome is ChemistOutcomePreview => outcome !== null)
    : [];
```

(the Eugenicist list likewise guards `view.id === 'eugenicist' && showLedger` and maps `previewEugenicistOutcome`). `showLedger` is the Wave 34 `hasSubjectLedger(selectedSubject)` guard for the Chemist/Eugenicist only; a subject with no metadata (a Chemist war captive) yields an empty list, so **no block renders**. Protocol order follows `view.protocols`: Chemist `Fury, Serenity, Clarity`; Eugenicist `Legion, Venator, Oracle`.

Inside the **`hidden={!open}`** office body — after the subject box and the Wave 34 `office-subject-ledger-<office>` ledger, and **before** the Psychiatrist `office-psych-arena-preview`, the Executioner `office-executioner-preview` and the protocol grid — the panel renders exactly one block per own office:

| test id | office | header |
| :--- | :--- | :--- |
| `data-testid="office-chemist-outcome-preview"` | Chemist only | `Chemist outcome preview · Dose {dosesBefore}/2` (` · capped` appended when capped) |
| `data-testid="office-eugenicist-outcome-preview"` | Eugenicist only | `Eugenicist outcome preview` |

There is exactly **one** occurrence of each test id, one call of each preview helper, and no other office gets an `outcome-preview` block. The Chemist's header reads its first outcome's `dosesBefore`; because every outcome shares one subject, that is the current dose count.

**Chemist line copy.** `statChangeCopy` joins `${stat} ${from}→${to}` with ` · `. Each line begins `{Protocol} → {State}` using the short labels `Fury`/`Serenity`/`Clarity` and `Steady`/`Feral`/`Serene`/`Devout`/`Lucid`:

- **quickening (dose 1 or 2):** `{Protocol} → {State} · {statChanges} · health {healthBefore}→{healthAfter}`. The health part is **omitted** only when `healthDelta === 0` and `healthAfter === healthBefore` (so `Clarity → Lucid · intellect 5→7 · agility 5→7` has no health on a valid subject).
- **capped (dose 3+):** `{Protocol} → {State} · stats fixed · only the condition shifts`, plus ` · health {healthBefore}→{healthAfter}` only when the clamped health differs (a corrupt over-cap health can append ` · health 150→100`). `stats fixed` labels the absence of a protocol bump: the capped dose still writes the sanitized `statsBefore` (`safeStats`), so valid in-range stats are unchanged while corrupt/out-of-range stats are normalized (e.g. `might 99→12`, missing/`NaN`→`6`) without being listed in the copy.
- Baseline stats `5`, health `80`, dose `0`: `Fury → Feral · might 5→7 · health 80→74`, `Serenity → Serene · resilience 5→7 · health 80→88`, `Clarity → Lucid · intellect 5→7 · agility 5→7`.

**Eugenicist line copy.** `{Protocol} → {statChanges} · health {healthBefore}→{healthAfter} · tier {tierBefore}/3→{tierAfter}/3 · {State}`. Baseline stats `5`, health `80`, tier `0`:

- `Legion → might 5→8 · resilience 5→8 · health 80→70 · tier 0/3→1/3 · Steady`
- `Venator → agility 5→9 · might 5→7 · health 80→72 · tier 0/3→1/3 · Steady`
- `Oracle → intellect 5→9 · resilience 5→8 · health 80→74 · tier 0/3→1/3 · Lucid`

Clamped stats are explicit (`might 12→12`), health floors at `1` (`health 5→1` for Legion, `health 3→1` for Fury), health caps at `100`, doses cap at `2` (` · capped`) and tier caps at `3` (`tier 2/3→3/3`). Every number displayed comes from the exported helper fields; the panel only chooses labels and separators.

### 4. No gameplay, cost or save change

This wave adds no field to `CampaignState`, `Slave`, `Prisoner`, `AsylumInmate` or any save normalizer. No cost, eligibility, roster order, protocol effect, audit verdict, purse, lock, `detail` string, arena helper or saved value changes. The previews are read-only reads of the existing `OfficePracticeSubjectOption` metadata; the real protocol outcomes are the same numbers as before, now produced through the shared tables so the card and the outcome cannot drift. War captives, the other three offices, their protocol cards and legacy/corrupt campaigns behave exactly as in Wave 34.

### 5. Cross-links and verification

The gameplay reference [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) carries the Wave 38 bullet; the master directory [`DOCUMENTATION.md`](../DOCUMENTATION.md) lists the same tuple; the arena guide [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) links this section for the arena-facing summary. **Unit coverage:** `src/game/wave38OutcomePreview.test.ts` (10 tests: Chemist and Eugenicist preview↔`performOfficePractice` parity across protocols, doses/tiers and clamp edges; exact line copy; corrupt metadata sanitization; war-captive no-preview; helper purity; the real-branch source pins and the panel test ids/placement). **Parity rows:** `office-practica-wave38-outcome-preview` and `wave-38-cross-links` in `src/game/docParityRegistry.ts` / `src/game/docParityRegistry.test.ts`.

---

## XXI. Wave 41 — The Deterrent Belongs to Its Office

> *Markus Vellus:* "In the forty-first wave the axe remembered whose hand held it. The Torturer's mirror is his own; the Executioner's public sentence is his own. No hand may borrow the other's."

### 1. The bug and the fix

`makeExample` in `src/game/tortureEngine.ts` had **no office gate** (contrast `interrogatePrisoner`, which refuses a technique whose `requiresOffice` is not held) and always picked the maximum-deterrence technique — **`mirror_soul`** (`deterrence 90`, `requiresOffice: 'torturer'`). Under the **Executioner** the button still fired, but with the *Torturer's* deltas: `dominance +round(90/20) = +5`, `oppositionPower −5`, origin nation `stability −round(90/15) = −6`, `ethicalScore −40`, `tyranny +4`, `shadow +4`. The Executioner's own **`public_example`** protocol (§V: `dominance +4`, `imperialSuspicion −3`, `ethicalScore −4`, `tyranny +2`, origin `stability −2`) was bypassed, and any unrelated office could make the example at all.

The fix binds the deterrent to the hand that holds it, using the same office predicate as `applyTortureAct`:

| Office | Resolution |
| :--- | :--- |
| **Torturer / Imperator** | Unchanged — the maximum-deterrence technique (`mirror_soul`, deterrence 90): `dominance +5`, `oppositionPower −5`, origin `stability −6`, `ethicalScore −40`, `tyranny +4`, `shadow +4`, an `execution` deed and prisoner remains. |
| **Executioner** | Now the **`public_example`** practice: `dominance +4`, `imperialSuspicion −3`, `ethicalScore −4`, `tyranny +2`, origin `stability −2`, an `execution` deed and prisoner remains; the graded Torturer technique never fires. |
| **Any other office / none** | Refused: `Only the Torturer, Executioner or Imperator may make a public example.` — the campaign is returned unchanged and the prisoner stays. |

The **Executioner operative** (`operativeEngine.ts`, archetype `executioner`) now temporarily assumes its own office for its autonomous run and restores the sovereign seat afterwards — the same precedent as the Eugenicist and the Zersetzer. The **PolityView** dungeon button *Make an Example (Deterrent)* renders only when `canUseOffice(campaign, 'torturer') || canUseOffice(campaign, 'executioner')` (the Imperator passes both).

### 2. Coverage

- **Focused unit tests:** `src/game/tortureEngine.test.ts` — no office refuses with the named reason and no state change; the Executioner resolves `public_example` (+4 dominance, opposition untouched, suspicion −3, tyranny +2, origin stability −2, Executioner brand, remains) and never prints the graded deterrence; the Torturer still fires the maximum-deterrence technique; corrupt-state finiteness and the prisoner-remains contract hold under the new gate.
- **Operative test:** `src/game/operativeEngine.test.ts` — the executioner operative makes its example autonomously, its own practice resolves, and the sovereign seat is restored.
- **Guides:** [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md) §VII.5, [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) (Wave 47 bullet).

---

## XXII. Wave 42 — A Flat Consulting Fee

The psychiatrist **calling** trade (`arenaCallings.ts`, Private Practice / Medicus Mentis) no longer scales its fee with the patient's psyche. Before this wave it paid `ARENA_CALLING_PSYCH_BASE + floor(max(0, psyche) / 4)`, so a *healthier* patient billed more and the calling's own `+12` psyche heal — like the Catharsis practice's `+20` — quietly raised the next invoice. The fee is now a flat **25 DA** (`ARENA_CALLING_PSYCH_BASE`), scaled only by the calling standing formula. The heal, lowest-psyche selection, standing gain and per-cycle lock are unchanged; the office practices themselves are untouched. Rule: [`docs/arena-callings.md`](arena-callings.md).

---

## XVIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Practice ids, views, protocols, per-protocol costs, ethics, audits, performs, save normalizer, psych helper & labels | `src/game/officePractices.ts` |
| Chancery Audit constants, `chanceryAudit`, `applyChanceryAudit`, `chanceryAuditSuffix` | `src/game/officePractices.ts` (Markus helpers in `src/game/markusLedger.ts`) |
| Chancery's Purse (`CHANCERY_PURSE_DA`, `chanceryChoiceProtocolId`, `markedForPurse`, the `+10 DA` payment and sentence) | `src/game/officePractices.ts` |
| Six Wave 22 crest files (512×512) & crest registry (`OFFICE_CRESTS`, `OFFICE_CHANCERY_CREST`, not in `ASSET_PATHS`) | `src/assets/images/crests/office_crest_*.jpg`, `src/game/officeCrests.ts` |
| Legacy gene-vat containment (Tier 3 refusal, shared eugenicist cycle lock) | `src/game/eugenicsGeneticsEngine.ts` (`experimentGenetics`) |
| Types (`PsychState`, `OfficePracticeId`, `OfficePracticesState`, optional slave/inmate/prisoner fields, Wave 24 `AsylumInmate.lastCareCycle`, `CampaignState.officePractices`) | `src/game/types.ts` |
| Save normalization mapping (`chemistDoses` 0–2, prisoner `psychState`) | `src/game/saveSystem.ts` (`normalizeOfficePractices`) |
| Rehabilitate → `psychState: 'steady'`, Wave 24 `lastCareCycle` once-per-cycle cap and `+2` ethics | `src/game/benevolenceEngine.ts` (`rehabilitateInmate`) |
| Wave 40 twin care (`psychState: 'steady'` + `lastCareCycle` on the `slave_asylum_<id>` twin when enslaved; `Slave.lastCareCycle?: number`) | `src/game/benevolenceEngine.ts` (`rehabilitateInmate`), `src/game/types.ts` |
| Wave 39 discharge (`dischargeInmate`, `DISCHARGE_PSYCHE_MIN = 100`, refusals, heir/spouse/citizen return, `mercy` deed) | `src/game/benevolenceEngine.ts`, `src/App.tsx` (`onDischargeInmate`) |
| Wave 39 asylum-card **Discharge** button (`inmate-discharge-<id>`, non-enslaved + steady + psyche 100) | `src/components/PolityView.tsx` |
| Deeds & remains queued by the Executioner | `src/game/deedsEngine.ts`, `src/game/undertakerEngine.ts` |
| Aether grid capacity (`aetherCapacity` 300 / 500) | `src/game/diplomacyEngine.ts` |
| Panel, accordion, art banners, crests, audit strip, purse copy/chips, audit chips, testids, psych legend & Wave 24 Libitinarius aether pips | `src/components/OfficePracticesPanel.tsx` |
| Full-width arena-tab mount & callback prop; Wave 24 care-cycle button hook | `src/components/PolityView.tsx` |
| Wave 24 Aether Coil `infoYield` (`2.0`), payouts and gate | `src/game/tortureEngine.ts` (`TORTURE_TECHNIQUES`, `interrogatePrisoner`) |
| Wave 26 *Ludi Cursus* favour multiplier (`arenaFavorPrizeMultiplier`, tiers, win-only rounding, `lifts`/`dims` messages) | `src/game/raceEngine.ts` (`arenaFavorTier`, `resolveRace`) |
| Wave 26 `roosterFarcePurse(intel)`, Executioner `intel` options and Chemist ` · Dose N/2` detail | `src/game/officePractices.ts` (`roosterFarcePurse`, `subjectOptions`, `performOfficePractice`) |
| Wave 26 `office-executioner-preview` live Rooster Farce sentence | `src/components/OfficePracticesPanel.tsx` |
| Wave 26 Psychiatrist spectacle detail (`psyche P · psychStateLabel(stateOf(campaign, p.id))`, effective state incl. the `slave_asylum_<id>` twin) vs Libitinarius bare `psyche P` | `src/game/arenaCallings.ts` (`arenaCallingSpectacleSubjects`), `src/game/officePractices.ts` (`stateOf`) |
| Practice callback, toast & arena psychology hooks (both launches, before rank boons) | `src/App.tsx` (`performOfficePracticeAction`, `launchSpectatorBout`, `launchOwnFighterBout`) |
| Five 3D office pavilions, `entity_office_<id>`, landmark `offices`, chips & dossiers, dossier crest | `src/components/ImperiumWorld3DView.tsx` (`OFFICE_WORLD_META`, `LANDMARK_CAMERAS.offices`) |
| Animated office sigils (`officeAnimations`, glyph pivot, holo torus ring, loop 1b, reduced-motion scaling) | `src/components/ImperiumWorld3DView.tsx` (§5b + animation loop 1b) |
| Dossier → Arena one-shot guide wiring | `src/App.tsx` (`onOpenOfficePractica` on `ImperiumWorld3DView`) |
| Arena callings, Doctrinal Office callings, rank boons | `src/game/arenaCallings.ts`, [`docs/arena-callings.md`](arena-callings.md) |
| Environment/arena driver & spectacle settlement | `src/game/arenaShow.ts`, `src/game/combatEngine.ts`, [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) |
| Eugenics programme, phrenology & gene-vats | `src/game/eugenicsGeneticsEngine.ts`, [`docs/eugenics-doctrine.md`](eugenics-doctrine.md) |
| Undertaker rites & asylum operations | `src/game/undertakerEngine.ts`, [`docs/family-relationships.md`](family-relationships.md) §VII–§VIII |
| New office art (6 files) & plate catalogue | `src/assets/images/office_*.jpg`, `src/game/data.ts`, `src/game/artworkCatalog.ts`, [`docs/artwork-gallery.md`](artwork-gallery.md) |
| Wave 29 Ludi Asyli preview helper (`previewPsychArenaStats`, `PsychArenaStatline`, shared private `applyPsychStateToStatline`) and exported `LUDI_ASYLI_FIGHTER_BASE` | `src/game/officePractices.ts`, `src/game/combatEngine.ts` |
| Wave 29 `office-psych-arena-preview` live Psychiatrist preview (only the psychiatrist card, inside the collapsible body) | `src/components/OfficePracticesPanel.tsx` |
| Wave 29 effective asylum line `psyche {inmate.psyche} · {psychStateLabel(psychState)}` (`inmate-psych-state-<id>`, `data-psych-state`, `stateOf`) | `src/components/PolityView.tsx`, `src/game/officePractices.ts` |
| Wave 34 `nextDocketCycle(cycle)` (`max(0, floor(finite(cycle))) + 1`), next-docket rotation via `chanceryChoiceProtocolId`, unchanged current-cycle `markedForPurse` and `+10 DA` purse | `src/game/officePractices.ts` (`nextDocketCycle`, `chanceryChoiceProtocolId`, `officePracticeView`, `performOfficePractice`) |
| Wave 34 `OfficePracticeSubjectOption` ledger metadata (`stats`, `health`, `geneticTier`, `chemistDoses`, `psychState`) on Chemist/Eugenicist slave subjects only, plus Wave 38 `rawHealth` (unrounded health for the outcome previews); unchanged `detail` strings | `src/game/officePractices.ts` (`OfficePracticeSubjectOption`, `subjectOptions`) |
| Wave 34 `office-next-docket-<office>` collapsed docket line (`data-next-protocol`, title, `Next docket · <protocol name>`) and `office-subject-ledger-<office>` ledger (sanitised `MGT`/`AGI`/`INT`/`CHA`/`CUN`/`RES`, `health`, `Dose n/2` + psych label, `Splice tier n/3`) | `src/components/OfficePracticesPanel.tsx` |
| Wave 38 shared Chemist/Eugenicist effect tables (`CHEMIST_EFFECTS`, `EUGENICIST_EFFECTS`), exported `previewChemistOutcome`/`previewEugenicistOutcome`, `ChemistOutcomePreview`/`EugenicistOutcomePreview`/`PracticeStatChange`, the `rawHealth` subject metadata feeding unrounded previews, and the `spliceOrDose` parity wiring (`stats: outcome.statsAfter` in both Chemist doses) | `src/game/officePractices.ts` |
| Wave 38 `office-chemist-outcome-preview` / `office-eugenicist-outcome-preview` blocks, copy helpers (`statChangeCopy`, `chemistOutcomeCopy`, `eugenicistOutcomeCopy`) and short protocol/state labels | `src/components/OfficePracticesPanel.tsx` |
| Unit verification suites | `src/game/officePractices.test.ts`, `src/game/wave22Balance.test.ts`, `src/game/eugenicsGeneticsEngine.test.ts`, `src/game/officePracticesUi.test.ts`, `src/game/world3dOfficesUi.test.ts`, `src/game/benevolenceEngine.test.ts`, `src/game/tortureEngine.test.ts`, `src/game/wave24CareClarityUi.test.ts`, `src/game/wave26FinePrint.test.ts`, `src/game/wave29AsylumPreview.test.ts`, `src/game/wave34DocketLedger.test.ts`, `src/game/wave38OutcomePreview.test.ts`, `src/game/docParityRegistry.test.ts`, `src/game/arenaDocParity.test.ts` |

- See also: [`docs/arena-callings.md`](arena-callings.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md), [`docs/artwork-gallery.md`](artwork-gallery.md)

## XIX. Wave 39 — The Ward Lets Go

> *Markus Vellus:* "In the thirty-ninth wave the ward grew a door. Care makes a patient whole; the seal of discharge makes them a citizen again. I read the reasons as closely as the mercy: an enslaved body stays, a half-healed mind stays, and only steady hands sign."

### 1. The contract

`dischargeInmate(campaign, inmateId): { state: CampaignState; ok: boolean; message: string }` lives in `src/game/benevolenceEngine.ts` and returns the campaign **unchanged by reference** for every refusal, so a caller can compare with `===`:

| Check (in order) | Refusal message |
| :--- | :--- |
| the id exists in `campaign.asylumInmates` | `Inmate not found.` |
| `!inmate.enslaved` | `${inmate.name} is enslaved — the ward cannot discharge a patient whose body the house owns.` |
| `psyche >= DISCHARGE_PSYCHE_MIN` (`100`) | `${inmate.name} is not yet whole: psyche ${floor(psyche)}/100. Only a patient made whole (100) may be discharged.` |
| `psychStateOf(inmate.psychState) === 'steady'` | `${inmate.name} is ${label.toLowerCase()}, not steady — restore their condition before discharge.` |

The check reads the inmate's own `psychState` (the ward record), not the `slave_asylum_<id>` twin — an enslaved body is refused before the twin can matter. On success the row leaves `asylumInmates` and the person re-enters their origin roster:

- **`originKind: 'heir'`** — an inmate carrying the optional **`heirSnapshot`** (Wave 89: the full `DynastyHeir` captured at both commitment sites) returns that record with only the condition cured: `psyche: 100`, `disorder: null`, `psychState: 'steady'` — **full record restored**, not rebuilt. The snapshot wins over a stale roster copy. Only an inmate with no snapshot takes the legacy path: an existing heir with that `originId` keeps its id and gets `psyche: 100`, `disorder: null`, `psychState: 'steady'`; when the heir no longer exists, a minimal `DynastyHeir` is rebuilt from the inmate record (generation `dynasty.generation + 1`, born last cycle, `affinity 40`, designated only when the house has no heir). The briefing reads `… returned to your household as an heir.`
- **`originKind: 'spouse'` with a matching `spouseAgentId`** — `spouseState.committedToAsylum` goes `false`, `spouseState.psychState` becomes `steady`, and the matching autonomous agent is steadied; the briefing reads `… returned to the household.`
- **everyone else** (citizen, rival, citizenry, an unmatched spouse) — the autonomous agent with that `originId` is steadied, or rebuilt as a Civic agent (`Civis Atlantis (Discharged)`, `status: 'Living Civic Life'`, energy `80`, loyalty `50`) when it is gone; the briefing reads `… returned to civic life.`

Every success records the `mercy` deed (`Discharged ${name} from the Insane Asylum.`) and sets `markusBriefing`. No new campaign or save field is introduced; `institutionalized` on the removed row is simply gone with it.

### 2. The card and the calling

`PolityView.tsx` renders one extra button inside the asylum card — after **Rehabilitate** and before **Rehabilitate by Torture** — with `data-testid="inmate-discharge-${inmate.id}"`, the label **Discharge**, and the condition `canUseOffice(campaign, 'psychiatrist') && !inmate.enslaved && psychState === 'steady' && Number(inmate.psyche) >= 100`. The row it sits in still prints the effective condition (`inmate-psych-state-<id>`), so the button, the label and the engine always agree. The Psychiatrist's Ludi Asyli spectacle subjects are derived from `asylumInmates`, so the discharged id disappears from `arena-calling-spectacle-subject-psychiatrist` in the same render; the returned heir appears in the Domus roster.

### 3. Coverage

- **Focused unit tests:** `src/game/asylumDischarge.test.ts` — the heir return (same id, steady/100, no leftover `originId` row, `mercy` deed, spectacle list shrinks), the three refusals with `state === campaign`, a legacy record with no `psychState` (reads steady at 100 and discharges), and the citizen/spouse return paths.
- **Browser proof:** `tests/e2e/asylum-discharge.mjs` — seeds the three-patient ward plus the Psychiatrist chain, asserts the button appears only for `psyche 100 · Steady`, discharges, asserts the ward count drops and the spectacle list loses the id, captures the returned heir in the Domus roster (`docs/screenshots/asylum-discharge-live.png`), then saves, relaunches and reloads to prove the discharge persisted.
- **Guides:** [`docs/family-relationships.md`](family-relationships.md) §3 (Wave 30 paragraph), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) (Wave 44 bullet).

### 4. Wave 89 — the same mind comes back

`AsylumInmate` gains the optional **`heirSnapshot?: DynastyHeir`**, captured at both heir commitment sites: `applyZersetzung`'s heir-collapse branch in `propagandaEngine.ts` and the Psychiatrist operative's collapse literal in `operativeEngine.ts`. `dischargeInmate` prefers that snapshot over a stale roster copy and over the legacy rebuild, restoring the full record with `psyche: 100`, `disorder: null`, `psychState: 'steady'`. Gender, age, stats, traits, persona, combat XP, Mädchen, designation and known habits survive admission → care → discharge — **full record restored**. Inmates with no snapshot keep the legacy minimal rebuild. The save normalizer's object spread passes the optional field through unchanged; no migration is added. **Proof:** `src/game/asylumDischarge.test.ts` (real Zersetzung collapse → care ×4 → discharge identity assertions; legacy rebuild) and `src/game/saveSystem.test.ts` (normalizeCampaign round-trip).

## XX. Wave 40 — Care Reaches the Twin

> *Markus Vellus:* "In the fortieth wave the ward's mercy followed the body it healed. A patient sold into the chain carries one mind; the seal of care now lands on that mind, not on the empty cell it left behind."

### 1. The bug and the fix

Wave 19 moved an enslaved inmate's arena condition onto the **`slave_asylum_<id>`** twin and cleared the ward row to `steady`, and `stateOf` follows that twin whenever it carries a `psychState`. The asylum card, the Psychiatrist calling selector and the arena statline all read through `stateOf` — but **`rehabilitateInmate` wrote only the ward row**. The result: the card flipped its label while the arena still fielded the old condition, and the briefing (`… their arena condition returns to steady.`) was a promise the engine did not keep.

The fix is one conditional write in `src/game/benevolenceEngine.ts`: when `inmate.enslaved` is true, care also maps the twin to **`{ ...twin, psychState: 'steady', lastCareCycle: campaign.cycle }`**. The new optional **`Slave.lastCareCycle?: number`** records the same care stamp the ward row carries. Everything else is unchanged: the non-enslaved write path is byte-identical, the once-per-cycle guard (`Already received care this cycle.`, campaign returned unchanged), `psyche +30`, `criminalRecord −15`, `ethicalScore +2`, the `mercy` deed and the briefing all behave exactly as in Wave 24. Legacy saves whose twin never carried a state are steadied on the next care; before that care `stateOf` still falls back to the inmate's own value, so no state is invented. The save normalizer passes slaves through its object spread, so the stamp and the steadied condition round-trip.

### 2. Coverage

- **Focused unit tests:** `src/game/asylumTwinCare.test.ts` — an enslaved feral inmate (created through the real `enslaveInmate`) reads `feral` before care and `steady` after; the twin is steadied and stamped, the ward row still gets `psyche +30` / `criminalRecord −15`, the once-per-cycle cap holds, the next cycle reopens care, and the stamp survives `normalizeCampaign`. A legacy twin with no carried state is steadied without inventing a state before care.
- **Browser proof:** `tests/e2e/asylum-twin-care.mjs` — seeds an enslaved feral inmate with its twin, asserts the card reads `psyche 40 · Feral` and Rehabilitate is offered, clicks it, asserts the label becomes `psyche 70 · Steady` with `data-psych-state="steady"` and the button disables, captures `docs/screenshots/asylum-twin-care-live.png`, asserts the twin in the autosave archive is `steady` with this cycle's care stamp, then save → reload → Quick Resume keeps the steadied label.
- **Guides:** [`docs/family-relationships.md`](family-relationships.md) §3 (Wave 31 paragraph), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) (Wave 45 bullet).

## XXI. Wave 88 — The Draught's Debt

The Chemist's draught now writes the same dependence ledger a Cursus dose does. `src/game/viceEngine.ts` exports `CHEMIST_DOSE_DEPENDENCE = 12`, `doseDependence(current, amount)` and `addDrugDependence(subject, amount)`; both Chemist branches in `performOfficePractice` charge it (the slave arm through `spliceOrDose`, the war-captive arm in its own prisoner update). A missing, undefined or corrupt `drugAddiction` starts at 0, the write clamps to 0–100 and leaves `withdrawal` untouched. The two-dose cap still applies only to stats and health: a capped draught still charges 12. The subject detail inserts ` · Addiction 12` before its trailing ` · Dose n/2`, and `previewChemistOutcome` carries `addictionBefore`, `addictionAfter` and `addictionDelta` so `chemistOutcomeCopy` prints `Addiction +12 (0→12)` — including beside the existing `stats fixed · only the condition shifts` cap copy.

The sovereign's own house-show dose is no longer free: for the synthetic house fighter (`kind: 'player'`) `spectacleDose` writes `viceState.playerAddiction` by `doseCombatEffect(substance).addiction` (soma 10, nectar 8, dust 14; alcohol 0) through the same `doseDependence` core, and `fighterAddiction` reads `playerAddiction` for the overdose roll (`overdoseRisk(substance) + habit × 0.1`). Spectator-bout household doses (spouse, heir, slave) are unchanged.

- **Coverage:** `src/game/officePractices.test.ts`, `src/game/viceEngine.test.ts`, `src/game/spectacleInterventions.test.ts` (Wave 88 cases).

---

## XXIII. Wave 91 — The Ledger Holds the Captive

Wave 88 charged `drugAddiction` on a war captive through a type cast: `Prisoner` in `src/game/types.ts` did not declare the field. Wave 91 makes the ledger honest. **`Prisoner.drugAddiction?: number`** is now part of the type (optional, so old saves still load), the casts in `src/game/officePractices.ts` (subject view and Chemist dose branch) are gone, and `normalizeCampaign` clamps a persisted `drugAddiction` to **`0–100`** (non-finite → 0) while leaving legacy prisoner rows without the field untouched. A hand-edited save can no longer carry an unbounded habit, and a reloaded war captive keeps the dependence the Chemist charged.

- **Coverage:** `src/game/saveSystem.test.ts` (round-trip, over-cap, negative, corrupt and legacy rows); the Wave 88 `officePractices.test.ts` / `viceEngine.test.ts` cases still pass.
- **Guides:** this section; [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) Wave 52.
