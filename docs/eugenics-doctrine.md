# Eugenics, Bloodlines & the Faith of *Divus Atlantis*

> **Codex Classification:** Volumen I (*Leges Familiae* — §1.2, §1.3) · Volumen X (§10.1 *Lex Ultima*) · Office of *Magister Generis* (Rank 5)  
> **Principium:** *"Stirps corrupta tota cadenda."* — §1.2 · *"Sine prole, sine periculo."* — §1.3 *(A corrupt line must fall; without issue, without peril.)*  
> **Archival Seal:** *Inscribed by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Bureau of Heredity*

![Magister Generis — The Phrenology Table & Cranial Calipers](../src/assets/images/lore_eugenicist.jpg)

> *Markus Vellus:* "Where the *Manciparius* counts bodies and the *Zersetzer* dissolves reputations, the *Magister Generis* turns the imperial calipers upon blood itself. Yet even perfected blood cannot kneel forever to mere statute. At eighty-five percent global dominance, politics grows repetitive: law asks citizens to obey; the Faith of Atlantis commands them to kneel before the visible *Divus* altar while this Chancery holds the master ledger behind the sanctuary veil."

---

## I. The Atlantean Eugenics Program & Office of *Magister Generis*

The Imperium holds that a civilization endures only as long as the bloodline sustaining it. The **Eugenicist** (*Magister Generis*) operates across three interlocking disciplines:

1. **Selection:** The trait standard agreed with Markus Vellus, marking heirs `fit` or `unfit`. A rejected trait always disqualifies; when approved traits are listed, the heir must carry at least one of them; when no approved traits are listed, any heir without a rejected trait fits (`isHeirFit`).
2. **Phrenology:** Deterministic cranial grading of a subject’s biological worth.
3. **Genetic Experimentation:** Laboratory refinement of foreign stock inside the gene-vats.

**Birth rule (Wave 88).** The Trait Standard reaches the birth, not only the scaffold: while `eugenicsPolicy.active` and `approvedTraits` is non-empty, `welcomeHeir` derives `inheritedTraitIds` through the standard. A rejected parent trait is never inherited, and if neither surviving parent trait is approved, the first approved trait in policy order replaces the second parent trait. With the policy inactive, or the approved list empty, the child inherits the parent-trait pair unchanged. The Domus heir card prints a FIT or UNFIT verdict from `isHeirFit` beside the inherited traits; designating an UNFIT heir as *Heres Designatus* — or passing the mantle to one — requires an explicit confirmation.

> *"We are not cruel. We are gardeners. The Imperium is the garden; the unfit are the weeds; and no gardener is blamed for the pruning."* — **Magister Generis**

| Field | Value (`polityEngine.ts`) |
| :--- | :--- |
| **Office** | **Eugenicist** (*Magister Generis*) · **Rank 5** |
| **Prerequisites** | `legifer` · Dominance `≥ 42` · `2` Laws · `2` Operations |
| **Doctrine & Council** | Vol. I *Leges Familiae* · §1.8 *Disciplina* · Bureau of Heredity |
| **Privileges** | Assess phrenology · Experiment on genetics · Prefer foreign stock |

Holding `eugenicist` (or `imperator`) unlocks the genetic laboratory; without it, the trait standard can still be petitioned while vat-refinement remains sealed.

---

## II. Doctrinal Mandate of the Bureau of Heredity

1. **The Lineage Is the Law (Vol. I *Leges Familiae*):** **§1.8 (*Disciplina*)** binds every heir to imperial fitness; **§1.3 (*Order of Sterilization*)** empowers the state to seal any defective bloodline.
2. **The Garden and the Weed (§4.7, §1.15):** Preventive governance over heredity eliminates waste stock through termination, eternal enslavement, or rendering into organic power plants.
3. **The Borrowed Blood (§7.4 *Ius Barbarorum* Nullified):** Captives seized from barbarian states possess no foreign legal shield — their blood is raw clay ready for Atlantean refinement.
4. **Phrenology as Diagnosis (§16.1 *Speculum Mentis*):** As the *Speculum* reads the soul, the Bureau’s calipers measure the cranium as an objective ledger of potential.

> *"The skull does not lie. It simply tells us who was born to kneel, and who was born to be improved."* — **Bureau of Heredity**

---

## III. Phrenology — Cranial Grading & Foreign Stock (`eugenicsGeneticsEngine.ts`)

![The Bloodline Ledger — Every Lineage Recorded, Failures Struck Through in Crimson](../src/assets/images/lore_breeding_ledger.jpg)

Every slave may be graded deterministically from the sum of their six classic stats — `MGT/AGI/INT/CHA/CUN/RES`, **excluding `LCK`** (`phrenologyGrade`):

| Grade | Score (Sum of 6 Stats) | Imperial Disposition |
| :--- | :---: | :--- |
| **Feeble** | `< 30` | Waste stock — fit only for organic power plants |
| **Common** | `30–39` | Serviceable labor |
| **Promising** | `40–49` | Worth refining |
| **Superior** | `50–59` | Strong candidate for gene-vat refinement |
| **Exemplar** | `≥ 60` | Prized breeding stock |

The Bureau flags **foreign stock** (`isForeignSlave` — captives seized abroad rather than bought at market, drawn from the asylum, or sentenced from the dynasty) as superior raw material for laboratory sculpting.

---

## IV. Genetic Experimentation & the Complete Bloodline Pipeline

![The Gene-Vats — Refining Foreign Stock Inside the Imperial Laboratory](../src/assets/images/lore_genetics_lab.jpg)

### 1. Gene-Vat Refinement (`experimentGenetics`)
- **Cost:** **`80 DA` + `20` Energy** per procedure (requires `eugenicist` or `imperator`). While the eugenics programme is active its heated gene-vats draw **`3` Aether per cycle** from the grid upkeep (`AETHER_UPKEEP_GENE_VATS`); abolishing the programme stops the draw.
- **Effect:** Raises a rotating stat and `workRate` (with potential health gain). The rotation is deterministic: `STAT_KEYS[(cycle + slave.id.length) % 6]` over the six classic stats (excluding Luck); the raised stat is clamped to `1–12`; a non-mutation adds **`+8` health** for foreign captives / **`+5`** for domestic stock.
- **Foreign Bonus:** Foreign captives gain **`+2` stat, `+15 workRate`** (vs. `+1` stat / `+10 workRate` for domestic stock).
- **Risk & Brand:** The mutation roll is deterministic: `roll = (cycle × 31 + slave.id.length × 17 + health) % 100`, and the subject mutates when `roll < 55` (health `< 45`) or `roll < 20` otherwise; a mutation costs `−15` health and can be fatal. Each procedure logs a **`Eugenicist`** deed with **`−30` ethical weight** for Notoriety; `computeGeneticPurity` is a derived display average of phrenology scores normalized by `72` (`eugenicsGeneticsEngine.ts`), so a refined subject's purity simply reflects the stat change. The deed alone does not subtract `30` Ethical Score. The `geneticTier` tracker caps at `3`; tier `≥ 2` unlocks *Ludi Monstrorum* eligibility — a tier-2+ spliced slave may be sent against the arena's chimeric horror (purse 180 DA) — and marks spliced slaves as eligible race entrants.

**Wave 22 — the vat is capped and the lock is shared.** The player's `experimentGenetics(campaign, slaveId)` now honours the Office Practica's ceiling and cycle lock. A living slave at **`geneticTier >= 3`** is refused with the exact **`Splice Tier 3 is complete — the Office Practica has no further strain to give.`** — no DA or energy is charged, the campaign is returned unchanged and no cycle stamp is written (the refusal happens before the cost check). If **`campaign.officePractices?.lastCycle?.eugenicist === cycle`** — whether the lock was written by an earlier gene-vat success or by a `performOfficePractice` Eugenicist splice — the call is refused with **`Already practised this cycle.`**. A **successful player call** stamps **`officePractices.lastCycle.eugenicist = cycle`** (preserving the other offices' locks), and the Office Practica's Eugenicist card then reads `usedThisCycle: true` for the rest of that cycle; a failed experiment never stamps the lock. The gene-vat's `80 DA` + `20` Energy cost, first-call stat/work-rate/mutation rules and messages are otherwise unchanged. (The Office Practica's own Eugenicist protocols, including Wave 22's legacy-lock parity and the Chemist changes, are owned by [`docs/office-practica.md`](office-practica.md) §II–§III.)

**Wave 22 — the autonomous Eugenicist operative.** `experimentGenetics` accepts an optional third argument **`options?: { autonomous?: boolean }`**, and the Eugenicist Cadre operative calls it with **`{ autonomous: true }`**. The operative now picks the **first living slave with `geneticTier < 3`** (`firstEugenicistSubject`: finite health `> 0`, non-finite tier read as `0`) instead of blindly taking `slaves[0]`; when no such slave exists its note is exactly **`No living slave below Splice Tier 3 to refine.`** In autonomous mode the player's once-per-cycle lock is **neither checked nor consumed**: the `officePractices.lastCycle.eugenicist === cycle` refusal is skipped and **no stamp is written** (the campaign's existing `officePractices` object is returned unchanged, so other offices' locks and any prior eugenicist stamp survive). A successful operative still pays the `80 DA` + `20` Energy cost and applies the usual stat/work-rate/mutation effects, and the **Tier-3 ceiling still applies** (a tier-3 slave is refused with the same `Splice Tier 3 is complete…` message). The operative temporarily assumes the `eugenicist` office for the call and restores `currentOfficeId` afterwards. The player call (`autonomous` absent/false) still checks `tier >= 3` and `lastCycle` and stamps on success, as above. No new save field is introduced.

- **Wave 43 — birth dice for heirs and experimental beast strains (re-derived Wave 102).** Every `welcomeHeir` birth adds a deterministic per-stat variance of `−2..+2` to the six inherited main attributes (`heirStatVariance(seed, stat)`, clamped `3–12`). **The dice key is name-independent:** `profile.name|houseName|spouseAgentId|spouseName|spouse.role|cycle|birthOrdinal|doctrineFocus|stat` — renaming the child never rerolls it, and two births from the same parent state are distinguished by the `birthOrdinal` alone. The ordinal is `nextHeirBirthOrdinal(campaign)` = `1 + max(dynasty.heirsBorn, max heir.birthOrdinal, heirs.length)`, stamped on the child (`birthOrdinal`) and on the dynasty (`heirsBorn`) at birth; legacy heirs without a stamp fall back to the roster length, so reloads keep the next ordinal stable. **Both parents shape the child:** each main stat is `clampStat(Math.round(4 + focusStats[doctrineFocus][stat] + ((playerStats[stat] ?? 6) + (spouse?.stats?.[stat] ?? playerStats[stat] ?? 6)) / 6) + heirStatVariance(heirDiceSeed, stat))` — a spouse at `1` versus `20` now moves every main stat — while Fortune (`luck`) stays the parental average `clampStat(Math.round(((playerStats.luck ?? 6) + (spouse?.stats?.luck ?? 6)) / 2))`. **Sex is stable and roster-independent:** `heirGenderForOrdinal(birthOrdinal)` — odd `birthOrdinal` → female, even → male — so removing or renaming a daughter never forces the next child's sex, and the unexpected-offspring path (`maybeUnexpectedOffspring`) reads the same ordinal-based sex. Spouse identity is recorded in the seed (`spouseAgentId`/`spouseName`/`spouse.role`), so swapping a spouse with the same stats still produces new dice and that spouse's role trait. In the beast lab, five named **Experimental Strains** (Crimson Colossus, Void Oracle, Gilded Behemoth, Carrion Maw, Chitin Warden; `220–340 DA`, `45/14/170` ceilings) are grafted through `runBeastExperiment` and inherit through breeding and cloning — full table in [`docs/pets-and-beasts.md`](pets-and-beasts.md) §IV.3b.

**Wave 16 — the Eugenicist's playable splice practice (rebalanced Wave 18).** Alongside the gene-vats, the office now has a once-per-cycle **office practice** in Polity → Arena's **Doctrinal Office Practica** panel (requires the `eugenicist` office or the Imperium; costs **`60 DA` + `15 energy`**). It targets a living slave with `geneticTier < 3` (detail `Splice tier N · health H`) and writes a lasting **`experimentalStrain`**: **Legion Strain** (`legion`: `might +3`, `resilience +3`, `health −10`), **Venator Strain** (`venator`: `agility +4`, `might +2`, `health −8` — no cunning) or **Oracle Strain** (`oracle`: `intellect +4`, `resilience +3`, `health −6` — no charisma — and it sets `psychState = 'lucid'`). Every splice raises `geneticTier + 1` to the cap `3`, clamps stats to `1–12` and health to `1–100`, and makes the slave an experimental creature — tier `2+` is ready for the Eugenicist's **Ludi Monstrorum** (`monstrum_match`) calling spectacle, and any living slave can fight the **Slave Games**. The Chemist's draughts are a different office's practice: they write only `Slave.lastDraught` (never `experimentalStrain`), apply the stat bumps and the health change only in the first two doses (`Slave.chemistDoses` 0–2) — **Wave 22 (clarified Wave 38):** from the third dose onward the draught adds no stat bump and no health delta (valid in-range stats stay put; corrupt/out-of-range stats are sanitized through `safeStats`, e.g. `might 99→12`, missing/`NaN`→`6`; health passes through `clamp(finite(slave.health), 1, 100)`) — and can also dose a war captive's `Prisoner.psychState`; the Psychiatrist's protocols are their own office's practice. Full rules, other offices and the arena psych-state helper: [`docs/office-practica.md`](office-practica.md).

**Wave 24 — each strain owns its arena condition.** The splice now always writes `psychState`: **Legion** and **Venator** set **`'steady'`** (clearing any prior Lucid or other condition), and only **Oracle** sets **`'lucid'`**. The Oracle message still adds `The Oracle strain gains the Lucid arena condition.`; Legion and Venator now say `The splice steadies the creature and clears any prior arena condition.` The behaviour holds across cycles (the next cycle's splice stamps its own condition again) and for legacy slaves with no `psychState`. Costs, stats, tier caps, clamps and `experimentalStrain` are unchanged; the exact contract is in [`docs/office-practica.md`](office-practica.md) §XIII.

### 2. Independent Bloodline Operations
- **Set or repeal the Trait Standard:** Petition Markus Vellus in `Polity → Eugenics` (`chooseEugenicsTraits`), or abolish the policy through the clemency path.
- **Acquire and grade stock:** Foreign captives, asylum inmates, market slaves, and household heirs enter through their own systems; phrenology grading is available independently of breeding.
- **Refine or dispose:** Use gene-vat refinement where permitted; heir disposition options are governed by the active standard and current fitness, not by a mandatory sequence. A single termination queues the body for the Libitinarius (`recordRemains`), and a lineage purge records every body, so the Undertaker’s ledger matches the cull.
- **Use other systems optionally:** `UNTERKIND`, the real-time, auto-resolved 3D *Gladiator Games* and *Supplicium* shows (`CombatArena3D`), the non-arena 3D AP missions, labor, and organic-power interactions are consequences available through their own interfaces, not mandatory steps in a campaign pipeline.

![Organic Power Plants — Rendering Unfit Stock Into Thermal Light](../src/assets/images/lore_organic_plants.jpg)

---

## V. The Faith of Atlantis & Apotheosis of *Divus Atlantis* (`religionEngine.ts`)

![Imperator Deus — The Deification of the Sovereign Beneath the Basilica Dome](../src/assets/images/lore_faith.jpg)

Under **§0.1**, **§0.5**, and **§2.10**, no external ethic or foreign deity stands above the Imperator, yet the Throne itself operates inside Markus Vellus’s Shadow Chancery. In `src/game/religionEngine.ts`, constitutional absolutism ascends through **three gated proclamation rites** — *Declare State Religion* → *Deify the Imperator* → *Proclaim Divus* (with *Spread the Faith* as a supporting doctrine action, not a gate) — culminating in **`proclaimDivus`** — the terminal world-apotheosis victory (`endingReached: 'apotheosis_divus'`), where the sovereign sits upon the golden *Divus* altar while **Markus Vellus turns a fresh page in the master ledger and keeps the iron keys behind the veil**. Declaring the creed and *Imperator Deus* keep play open-ended; **only *Divus Atlantis* ends the campaign**.

---

## VI. The Five Tiers of Faith & Liturgical Gates

### 1. Liturgical Standing (`faithTier`)

| `faithLevel` Range | Liturgical Tier | Imperial Standing |
| :---: | :--- | :--- |
| `0` | **No Faith** | Secular constitutional rule under *Lex Atlantis* |
| `1–19` | **Whispered Creed** | Early liturgical cells murmuring in the Basilica |
| `20–49` | **Spreading Sect** | Recognized cultic liturgy across Neo-Roma |
| `50–79` | **Established Cult** | Satisfies `DEIFICATION_FAITH_FLOOR (50)` for *Imperator Deus* |
| `80–100` | **Universal Faith** | Satisfies `DIVUS_FAITH_FLOOR (80)` for terminal *Divus Atlantis* |

### 2. Gated Rites — Costs, Prerequisites & Effects

| Rite | Function | Prerequisites | Cost | Immediate Effects |
| :--- | :--- | :--- | :--- | :--- |
| **Declare State Religion** (*Imperium ut Religio*) | `declareAtlantisReligion` | **`≥ 85%` Global Dominance**, undeclared | **`500 DA`** | `religionDeclared = true`; **`+40` Faith**; **`+5%` Dominance**; **`+5` Symbiosis, `+3` Tyranny**; inscribes *Culturae* |
| **Spread the Faith** | `spreadFaith(c, nationId)` | `religionDeclared === true` | **`90 DA`** | **`+4` Faith**; target **`+9` Spread** (**`+14`** if `imperatorGod`), **`+2` Stability** (**`+4`** if `imperatorGod`); **at `100` → flips `allied`**; `propaganda` deed |
| **Deify the Imperator** (*Imperator Deus*) | `declareImperatorGod` | `religionDeclared`, **`imperator`** office, **`≥ 50` Faith** | **`1,000 DA` + `120 Aether Cores`** | `imperatorGod = true`; **`+30` Faith**; **`+10%` Dominance**; **`+8` Tyranny**; inscribes *Culturae* |
| **Proclaim *Divus Atlantis*** | `proclaimDivus` | Creed, deified, **`imperator`**, **`≥ 80` Faith**, **all 10 nations `allied` or `subjugated`** | **`3,000 DA` + `200 Aether Cores`** | **`faithLevel = 100`**, **`dominance = 100`**, `apotheosis.stage = 4`, **`endingReached = 'apotheosis_divus'`** |

- **Faith Panel Control:** Once the creed and deification are active on the Throne, the **Faith of Atlantis** panel displays **Proclaim the Imperator Divus** with the live gate checklist (Imperator office, Faith, every nation held, DA, Aether Cores). *Divus Atlantis* is the one liturgical act that ends the campaign.
- **Conquest Tribute (`financeEngine.ts`):** Each subjugated nation pays **`40 DA` tribute** against **`25 DA` garrison upkeep** (**`+15 DA/cycle` net**), financing the climb to apotheosis.

---

## VII. The Escalation Path to *Divus*

```mermaid
flowchart LR
  DOM[Reach 85% Dominance\n+ 500 DA] --> CREED[Declare State Religion\n+40 Faith · Imperium ut Religio]
  CREED --> SPREAD[Spread Faith Abroad\n90 DA · +4 Faith · +9/+14 Spread]
  SPREAD --> DEIFY[Deify the Imperator\n50 Faith · 1000 DA · 120 Aether Cores]
  DEIFY --> WORLD[Hold Every Nation\nAllied or Subjugated]
  WORLD --> DIVUS[Proclaim Divus Atlantis\n80 Faith · 3000 DA · 200 Aether Cores]
```

![The Imperial Throne & Holographic Dominion Over All Ten Nations](../src/assets/images/palace_throne_holograms.jpg)

---

## VIII. Governing Clauses & Strategic Counsel of the Shadow Chancellor

| Concept | Clause | Concept | Clause |
| :--- | :---: | :--- | :---: |
| Lineage Laws & Sterilization | Vol. I **§1.2, §1.3, §1.8** | Mirrored Soul (*Speculum*) | **§16.1** |
| Nullification of Foreign Law | **§7.4** *Ius Barbarorum* | Ethical Debt & Mirrored Punishment | **§8.6**, **§9.10** |
| Singular Essence | **§4.7** | Plenary Emergency Powers (*Divus*) | **§10.1**, **§0.5** |

- **Hoard Aether Cores, Not Excess Energy:** The energy stockpile (`energyStockpile`) above **`500`** — reachable only via imported or otherwise over-cap stock, since accrual clamps at `300`/`500` — bleeds **5% of the excess** per cycle (`AETHER_HOARDING_DECAY_RATE`); `resources.aetherCores` (`120` for Deification + `200` for *Divus* = **`320` total**) **never decay**. [`docs/finance-engine.md`](finance-engine.md) owns both energy formulas.
- **Weaponize *Imperator Deus* Spread:** Once deified, `spreadFaith` leaps from `+9` to **`+14` Doctrine Spread** per `90 DA` — faster and cheaper than `infiltrateGovernment` (`120 DA`, which builds infiltration depth rather than converting a nation by itself) for turning final holdouts into allies once spread reaches `100`.
- **Two Faces of Faith:** Under **§0.5 / §M.7**, `doctrineStance` selects **Terror** at `tyranny ≥ 25` and **Reform** otherwise; `ethicalScore` never blocks the creed, deification, or *Divus*. When all ten nations kneel before your golden image, Markus Vellus keeps the master ledger and the iron keys behind the sanctuary veil (§2.10).

---

## IX. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Eugenics trait standard & heir disposition | `src/game/eugenicsEngine.ts` |
| Phrenology grading, foreign stock & genetic experiments | `src/game/eugenicsGeneticsEngine.ts` |
| Creed, deification, faith spread & *Divus* apotheosis | `src/game/religionEngine.ts` |
| Eugenicist office & Faith/Eugenics UI | `src/game/polityEngine.ts`, `src/components/PolityView.tsx` |
| Wave 16 office practice — splice protocols, `experimentalStrain` & arena psych states | `src/game/officePractices.ts`, `src/components/OfficePracticesPanel.tsx`, [`docs/office-practica.md`](office-practica.md) |
| Unit verification suites | `src/game/eugenicsEngine.test.ts`, `src/game/eugenicsGeneticsEngine.test.ts`, `src/game/religionEngine.test.ts`, `src/game/officePractices.test.ts` |

- See also: [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/office-practica.md`](office-practica.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md)
