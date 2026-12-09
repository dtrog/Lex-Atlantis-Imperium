# The Undertaker (*Libitinarius*), the Insane Asylum & the Psychiatrist (*Medicus Animi*)

> **Codex Classification:** Volumen 0 (§0.10 *Lex Cloacae Immunitatis*) · Volumen IX (*De Poenis et Carcere*) · Volumen XVI (§16.1 *Speculum Mentis*)  
> **Principium:** *"Non omnia quae scimus, legamus."* — §0.10 · *"Cloaca mundat marmor."* *(Not everything we know belongs in the open ledger; the Undertaker cleans the marble and asks only one question.)*  
> **Archival Seal:** *Inscribed by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Keeper of Quiet Remedies*

![The Libitinarius — Undertaker of the Marble Scanning Shrouded Biers Beside Brazier and Burial Niches](../src/assets/images/lore_libitinarius_mortuary.jpg)

> *Markus Vellus:* "Every empire produces corpses — from the games, from domestic poisonings, from familicides, from the Eugenicist’s calipers, and from the executioner’s block. The plebs pretend the marble cleans itself before dawn. It does not. It is cleaned by the **Libitinarius** — richly paid, socially shunned, legally untouchable under §0.10, and trained never to ask *why* a body arrived at his cart, only whether to burn it or bury it. And when the smell of ash and lime finally breaks your own spouse or poisons your heirs’ sleep with *Corpse dread*, you will discover why the **Insane Asylum** and the **Psychiatrist** are the quietest foundations of domestic order and dissident containment."

---

## I. The Office of the Undertaker (*Libitinarius Imperii*)

In classical Rome, the *libitinarii* (funeral contractors operating out of the Grove of Libitina outside the Esquiline Gate) were indispensable to the city yet branded with social *infamia* — barred from respectable society because their hands touched the dead. In Neo-Roma Atlantis, the Chancery elevates that taboo into an official Rank 2 post (`id: 'libitinarius'`, *Undertaker of the Marble*, Office of Burial):

| Office Attribute | Exact Value (`polityEngine.ts`) |
| :--- | :--- |
| **Office ID / Rank** | `libitinarius` · **Rank 2** (*Office of Burial*) |
| **Prerequisite Office** | `civis` (Vetting §9999.9999 complete) |
| **Minimum Dominance / Laws / Missions** | Dominance `≥ 10` · Laws `0` · Missions `0` |
| **Application Fee / Max Ethical Debt** | **`60 DA`** · Max Ethical Debt `30` |
| **Alignment Requirement** | **`any`** (open to principled, pragmatic, or ruthless sovereigns) |
| **Recurring Wage (`UNDERTAKER_WAGE`)** | **`+120 DA / cycle`** — far above honest early offices; *the stain is the fee* |

### What Arrives Upon the Marble (`recordRemains`)
Every violent death across the Imperium — **arena fatalities at the games**, **spouse-murders**, **familicides**, **eugenics heir purges** (`eugenicsEngine.ts`), **prisoner executions** (`tortureEngine.ts`), and **beast-laboratory sentient deaths** (`beastLabEngine.ts`) — appends a `RemainsRecord` (`{ id, name, kind, cause, cycle, location }`) to `campaign.remains`. The marble floor holds up to **`40` bodies** (`REMAINS_CAP = 40`) before overflow is scrubbed.

---

## II. The Silent Rite — Burn or Bury (`undertakerEngine.ts`)

Under **§0.10 (*Lex Cloacae Immunitatis*)**, the *Codex Morum* is strictly quarantined from the Office of Burial. The Undertaker hears the explanation attached to the body (`record.cause` — *"slain at the games"*, *"murdered in the domus"*, *"purged for failing the trait standard"*, *"made an example before the Imperium"*), **passes zero judgment, asks zero follow-up questions**, and poses a single procedural question: **Burn or Bury?**

Only the **`libitinarius`** or the sitting **`imperator`** (`canTendTheDead`) may execute the rite from the **Remains of the Imperium** panel (`PolityView.tsx`):

| Disposal Method | Engine Call | Per-Body Effect | Batch Purge (`disposeAllRemains`) | Doctrinal Meaning |
| :--- | :--- | :--- | :--- | :--- |
| **Burn** (`'burn'`) | `disposeRemains(c, id, 'burn')` | **`+1` State Control** (clamped `0–100`) | **`+N` State Control** for all `N` bodies | Ash and lime — total erasure from the marble and the public eye |
| **Bury** (`'bury'`) | `disposeRemains(c, id, 'bury')` | **`+1` Faith Level** (clamped `0–100`) | **`+N` Faith Level** for all `N` bodies | Interred with the solemn rites of the Atlantean Creed |

No names are read aloud. No witness chain prosecution is triggered. The choice between ash and soil is the entire rite.

---

## III. Assuming the Role as Player — Stigma, Marriage & Heir Trauma (`undertakerLifeEngine.ts`)

```mermaid
flowchart TD
  ROLE[Assume Libitinarius Office\n+120 DA/cycle · +5 Stigma/cycle] --> SPOUSE{Spouse Resilience + Cunning >= 12?}
  SPOUSE -->|Yes · Hardened Consort| BEAR[Bears the Work\n+2 Grievance/cycle]
  SPOUSE -->|No · Tender Consort| BUCKLE[Household Buckles\n+12 Grievance/cycle -> Asylum Risk]
  ROLE --> HEIRS[Heirs Witness the Trade\n-5 Psyche/cycle]
  HEIRS --> DREAD{Heir Psyche < 35?}
  DREAD -->|Yes| CORPSE[Disorder: 'Corpse dread'\nRequires Psychiatrist Intervention]
  BUCKLE --> ASYLUM[Commit to Insane Asylum\nMedicus Animi Clears Stigma or Exploits]
  CORPSE --> ASYLUM
```

Holding the `libitinarius` office personally turns your own **Domus** into a clearinghouse for the city’s dead. Every global cycle, `stepUndertakerLife` executes inside `advanceGlobalCycle`:

| Constant / Rule | Exact Value | Operational Consequence |
| :--- | :---: | :--- |
| **`UNDERTAKER_WAGE`** | **`+120 DA / cycle`** | Enormous early-to-mid-game cash income paid straight into your personal purse |
| **`UNDERTAKER_STIGMA_GAIN`** | **`+5 / cycle`** (cap `100`) | Public revulsion mounts each cycle as `undertakerStigma` climbs |
| **Ethical Score Drag** | **`-round(stigma / 20)` / cycle** | At `stigma = 100`, the trade drags Ethical Score by `-5` every cycle |
| **`UNDERTAKER_STIGMA_DECAY`** | **`-3 / cycle`** *(after leaving office)* | Even after resigning or ascending, the odor of the mortuary fades slowly |
| **Hardened Spouse Check** | **`resilience + cunning ≥ 12`** | `spouseToleratesUndertaking(campaign)` — a hardened consort absorbs the extra home labor at only **`+2` Grievance / cycle** |
| **Tender Spouse Penalty** | **`resilience + cunning < 12`** | A soft consort buckles under shrouded biers and night wagons: **`+12` Grievance / cycle**, racing toward abuse, substance dependence, or breakdown (`grievance ≥ 95`) |
| **`HEIR_PSYCHE_DECAY`** | **`-5` Psyche / cycle** | Every heir in the household sees too much and loses mental stability each cycle |
| **`HEIR_DISORDER_THRESHOLD`** | **`Psyche < 35`** | Triggers the permanent disorder **`Corpse dread`** (`HEIR_DISORDER`) until cured by a Psychiatrist |

![The Bloodline Ledger — When the Trade Marks Both Spouse and Heirs](../src/assets/images/lore_breeding_ledger.jpg)

> **Choosing the Right Spouse:** Before taking the *Libitinarius* seal, inspect your spouse’s stat block in the **Domus** tab. A consort with `RES + CUN ≥ 12` (e.g., a battle-hardened *Legifer*, *Manus Velium* operative, or cunning *AMS Factor*) treats the mortuary income as practical business. Marrying a sheltered romantic and taking the Undertaker’s cart is the fastest way to fill your own Insane Asylum.

---

## IV. The Insane Asylum & the Psychiatrist (*Medicus Animi*)

![Medicus Animi — The Imperial Psychiatrist Calibrating the Neural Mirror of Speculum Mentis](../src/assets/images/lore_medicus_animi_asylum.jpg)

Where the *Libitinarius* disposes of the body, the **Insane Asylum** and the **Psychiatrist** (*Medicus Animi*, Rank 5, anchored in **§16.1 *Speculum Mentis*** and **Vol. IX**) dispose of broken minds — solving both **domestic crises** and **political dissidents** without leaving a corpse on the marble.

### 1. Office of the Psychiatrist (`polityEngine.ts`)

| Office Attribute | Exact Value |
| :--- | :--- |
| **Office ID / Rank** | `psychiatrist` (*Medicus Animi*) · **Rank 5** (*Insane Asylum*) |
| **Prerequisite Office** | `legifer` · Dominance `≥ 40` · Laws `≥ 2` · Missions `≥ 2` |
| **Application Fee / Max Ethical Debt** | **`155 DA`** · Max Ethical Debt `20` |
| **Alignment Requirement** | **`benevolent`** (though ruthless rulers still exploit its darkest privileges) |
| **Passive Bonuses** | `-10%` Law Cost · `+8%` Scheme Bonus · `+4` Attack |

### 2. How Family Members & Dissidents Enter the Asylum
1. **Broken Spouses (`commitSpouseToAsylum` in `familyRelationships.ts`):** When a spouse develops `substanceAbuse` or reaches **`grievance ≥ 95`** (frequently triggered by neglect or a tender spouse buckling under Undertaker duties), commit them to the Insane Asylum (`psyche: 20`, disorder: `'Domestic derangement'`, `criminalRecord: 30`). Domestic abuse ceases immediately (`abuseHousehold = false`).
2. **Broken Heirs (`propagandaEngine.ts`):** Driving an heir’s psyche to `0` through *Zersetzung* institutionalizes them with `'Mental breakdown'`. (Heirs suffering from Undertaker **`Corpse dread`** remain in the Domus and can be healed directly before they collapse completely.)
3. **Political Dissidents (`propagandaEngine.ts`):** Applying *Zersetzung* techniques against a troublesome citizen (`autonomousAgents`) until **`psyche ≤ 0`** removes the dissident cleanly from active politics and locks them inside `asylumInmates` with `'Mental breakdown'` — neutralizing a rival without generating a martyr or a corpse.
4. **Arena fodder (`arenaTournamentEngine.ts`):** the asylums are a bottomless supply of fighters of ridicule and mayhem. The **Ludi Asyli** (`ludi_asyli`) wheel the mad into the sand — a wheelchair race before starved wolves, a paranoid housewife before a retiarius's trident and net — for the tiers' amusement. A losing inmate is butchered on the sand, recorded as an execution, and their body queued for the Libitinarius (see [`arena-breeding-gambling.md`](arena-breeding-gambling.md)).

### 3. Complete Psychiatric & Asylum Actions (Healing vs. Exploitation)

| Action | Engine & Requirement | Cost / Target | Mechanical Outcome |
| :--- | :--- | :--- | :--- |
| **Clear Household Stigma & Release Spouse** | `clearSpouseStigma` (`familyRelationships.ts`) · **Psychiatrist or Imperator** | **`120 DA`** (`ASYLUM_TREATMENT_COST`) | Releases committed spouse at **`-50` Grievance**, resets abuse/backfire counters, and **lifts both `weakling` (Doormat) and `spouse_beater` (Spouse-Beater) brands** via `clearedStigmaDeeds` |
| **Heal Heir / Citizen Psyche** | `healPsyche` (`benevolenceEngine.ts`) | Target `heir` or `agent` | Restores **`+25` Psyche** (cap `100`) and **clears `disorder`** (cures `Corpse dread` and *Zersetzung* trauma) |
| **Rehabilitate Inmate by Care** | `rehabilitateInmate` (`benevolenceEngine.ts`) | Any `asylumInmate` | **`+30` Psyche**, **`-15` Criminal Record**, **`+6` Ethical Score**, records `mercy` deed |
| **Psychiatrist Operative (*Medicus Mentis*)** | `operativeEngine.ts` · Spawn for **`220 DA`** | Runs automatically every cycle | **Prioritizes troubled heirs first** (`disorder` or `psyche < 40`), then first asylum inmate. Under **Reform** stance → heals (`healPsyche` / `rehabilitateInmate`). Under **Terror** stance → breaks heir further (`-10` Psyche) or runs `tortureInmate`! |
| **"Rehabilitate" by Torture** | `tortureInmate` (`psychwarEngine.ts`) | Any `asylumInmate` | Extracts **`10 + criminalRecord` DA** (`10–100`) in intelligence, `+10` psyche, `+10` criminal record, **`-8` Ethical Score**, `+3` Tyranny, `torture` deed |
| **Experiment on Inmate** | `experimentOnInmate` (`psychwarEngine.ts`) · **Psychiatrist or Imperator** | Any `asylumInmate` | Yields **`20 + criminalRecord / 4` Energy** toward the research & Wunderwaffen forges, `-10` inmate psyche, **`-12` Ethical Score**, `torture` deed |
| **Enslave Inmate** | `enslaveInmate` (`psychwarEngine.ts`) | Any un-enslaved inmate | Converts the institutionalized dissident into a slave (`origin: 'Insane Asylum'`, `health: 60`, `workRate: 30`), **`-5` Ethical Score** |

### 4. The Operative → Disordered-Heir Path (Reform vs. Terror)

The **Psychiatrist Operative** (*Medicus Mentis*, `operativeEngine.ts`, spawned for **`220 DA`**) is the automated bridge between a broken heir and a functioning household — or between a frightened heir and a worse one. Each cycle, `runOperative` resolves exactly one target in this order:

1. **The first troubled heir** — any heir carrying a `disorder` **or** `psyche < 40`. This deliberately catches the Undertaker's legacy: `stepUndertakerLife` strips **`-5` Psyche/cycle** from every heir, and below **`35`** inflicts the permanent **`Corpse dread`** disorder. The operative sees that heir before it ever reaches the `asylumInmates` pool.
2. **Under Reform** (`doctrineStance === 'reform'`): `healPsyche(campaign, heir.id, 'heir')` restores **`+25` Psyche** (cap `100`) and **clears `disorder`** — curing `Corpse dread` and Zersetzung trauma in place, at no further fee beyond the operative's 220 DA retainer.
3. **Under Terror** (`tyranny ≥ 25`): the same operative instead strips **`-10` Psyche** from the troubled heir every cycle, accelerating the collapse it was hired to prevent. Never leave a Psychiatrist operative deployed on a Terror-stance realm while holding the `libitinarius`.
4. **No troubled heir** → fall back to the **first asylum inmate**: Reform runs `rehabilitateInmate` (**`+30` Psyche**, `-15` Criminal Record, ethical `mercy` deed); Terror runs `tortureInmate` (extracts `10 + criminalRecord` DA, `-8` Ethical Score, `torture` deed).
5. **Heir hits `psyche = 0`** → the household or *Zersetzung* route commits them to the **Insane Asylum** as `asylumInmates` with `'Mental breakdown'`; only then can the Psychiatrist's darker actions (`experimentOnInmate`, `enslaveInmate`) reach them.

The operative's priority is the whole point: it is the **cheapest cure for the Undertaker's home front**, and the **cheapest weapon against a dissident household** — the same 220 DA retainer, pointed by your doctrine stance.

> **The State Security Commission connection.** The Commission's agents (§18.1) master the *Zersetzung* that drives heirs and dissidents to `psyche = 0`; the Psychiatrist operative then treats — or breaks — what the watchers deliver. See [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md) §2.2.1 for the **Speculator Civitatis** office, its **`+5` State Control/cycle**, and its forced Markus Vellus takeover on investiture.

![The Panopticon & Asylum Watch — Silencing Dissidents Without a Single Martyr](../src/assets/images/lore_state_control.jpg)

---

## V. Strategic Counsel of the Shadow Chancellor

- **Pair the *Libitinarius* Office with a Hardened Spouse and a Reform Psychiatrist Operative:** Take `libitinarius` early at Rank 2 to pocket **`+120 DA/cycle`** — the single richest early wage in Neo-Roma — while vetting a consort with `RES + CUN ≥ 12` (`+2` Grievance/cycle instead of `+12`) and keeping a Reform-aligned **Psychiatrist Operative** on retainer to sweep `Corpse dread` off your heirs automatically every cycle.
- **Choose Burn vs. Bury to Shape Your Endgame:** Every batch purge (`disposeAllRemains`) converts dead weight into free strategic stats — **Burn** if you are tightening Panopticon **State Control**, or **Bury** if you are climbing toward the `50`/`80` **Faith** thresholds for *Imperator Deus* and *Divus Atlantis* ([`docs/religion-engine.md`](religion-engine.md)).
- **Turn Political Dissidents into Research Energy:** Drive vocal civic opponents to `psyche = 0` via *Zersetzung* ([`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)), then use the **Psychiatrist** seat’s `experimentOnInmate` to convert their confinement directly into Aether Energy for your four-lane tech tree — or launder your own household’s `Doormat` / `Spouse-Beater` brands for `120 DA` via `clearSpouseStigma`.
- **Beware Terror-Stance Psychiatrist Operatives:** Never leave a Psychiatrist Operative deployed while holding `libitinarius` on a **Terror** alignment — instead of curing your heir’s `Corpse dread`, the operative will strip another `-10` Psyche per cycle!

---

## VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Corpse ledger, Burn/Bury rites & `canTendTheDead` | `src/game/undertakerEngine.ts` |
| Undertaker wage, stigma, hardened spouse & `Corpse dread` | `src/game/undertakerLifeEngine.ts` |
| Spouse asylum commitment & `clearSpouseStigma` | `src/game/familyRelationships.ts` |
| Dark asylum operations (enslave, torture, experiment) | `src/game/psychwarEngine.ts` |
| Benign asylum rehabilitation & `healPsyche` | `src/game/benevolenceEngine.ts` |
| Automated Psychiatrist Operative (`Medicus Mentis`) | `src/game/operativeEngine.ts` |
| Dissident institutionalization via *Zersetzung* | `src/game/propagandaEngine.ts` |
| Office definitions (`libitinarius`, `psychiatrist`) & Polity UI | `src/game/polityEngine.ts`, `src/components/PolityView.tsx` |
| State Security Commission (`speculator`) & per-cycle State Control | `src/game/stateSecurityEngine.ts`, `src/game/polityEngine.ts` |
| Unit verification suites | `src/game/undertakerEngine.test.ts`, `src/game/undertakerLifeEngine.test.ts`, `src/game/familyRelationship.test.ts`, `src/game/stateSecurityEngine.test.ts` |

- See also: [`docs/family-relationships.md`](family-relationships.md), [`docs/household-tavern-and-vice.md`](household-tavern-and-vice.md), [`docs/torturer-role.md`](torturer-role.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md), [`docs/benevolence-engine.md`](benevolence-engine.md)
