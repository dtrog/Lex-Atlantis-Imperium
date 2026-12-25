# *Concilium Umbrae* — *Zersetzung*, Propaganda, Infiltration, Legal Warfare & the Torturer

> **Codex Classification:** Volumen II (§2.10 *Concilium Umbrae*) · Volumen VII (§7.1, §7.3) · Volumen XVIII (§18.1)  
> **Principium:** *"Umbra custodit quod lux non videt."* — §2.10 · *"Exemplum sine cruore."* *(An example drawn without spilling blood.)*  
> **Archival Seal:** *Primary manual of the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![The Zersetzer — A Hooded Quaestor Animi Holding a Single Red Thread](../src/assets/images/lore_zersetzer.jpg)

> *Markus Vellus:* "Do not kill the enemy when you can dissolve him. A corpse becomes a martyr; a rival whose allies doubt him, whose house whispers against him, and whose name carries `_Schuld` across every register is merely gone. Beneath this seal stand all eleven techniques of *Zersetzung*, the State Security Commission, the eight broadcasts of *Vox Atlantis*, covert foreign infiltration, `_Schuld`/`_Culpa` legal warfare, **3D Turn-Based AP Combat (`CombatArena3D`) outside the arena**, and the Graded Act of the *Carnifex*."

---

## I. The Art of *Zersetzung* — Decomposition Without Martyrs (`propagandaEngine.ts`)

**Zersetzung** — systematic decomposition of an opponent’s will, reputation, and relationships — dismantles the target’s *data-sovereign standing* until nothing verifiable remains. Where old executioners cut the neck, the **Zersetzer** (*Quaestor Animi*) cuts every social and digital bond through forged letters, arranged isolation, sabotaged careers, and silent surveillance.

> *"A man who is dead may still be a martyr. A man who is discredited, isolated, and mocked is merely… gone."* — **Manciparius-V**

### 1. Five Doctrinal Grounds
1. **The Solid Bridge of Minds (§17.1, §7.1):** An unverifiable mind with a faction is a dangerous *Pontis Terryensis* (a collapsed Language Forge — the forged tongue fails under its own contradictions); *Zersetzung* verifies the threat by dismantling its audience until only *sermo barbaricus* remains.
2. **The Enemy Within (§18.1, §4.7):** Preventive decomposition (*veritas anticipata*) neutralizes *Seditio Essentiae* before dissent organizes.
3. **The Citizenry as Capital (§4.2, §A.7):** Loyalty is managed imperial capital; *Zersetzung* writes down failing assets quietly.
4. **Education by Decomposition (§7.3, §15.2):** Dissolving a false self-image permits civic reformation as *Quaestor Animi*.
5. **The Example Without Blood (§9.2, §14.3):** *Exemplum sine cruore* — ridicule and ruin leave no martyr to avenge.

### 2. The Eleven Techniques (`ZERSETZUNG_TECHNIQUES`)

| Technique | Cost | Doctrine Frame | In-World Effect |
| :--- | :---: | :--- | :--- |
| **Character Assassination** | `90 DA` | *Fama deleta, homo deletus* | Destroys credibility so no ally trusts their word |
| **Social Isolation** | `70 DA` | *Solitudo imperii* | Severs allies until the target stands alone |
| **Rumor Seeding** | `60 DA` | *Sermo volat* | Plants a plausible falsehood inside their inner circle |
| **Relationship Sabotage** | `80 DA` | *Vincula rumpenda* | Turns spouse, kin, and patron against them |
| **Intimidation** | `50 DA` | *Umbra super humerum* | Quiet menace that keeps them looking over their shoulder |
| **Discrediting** | `75 DA` | *Laus aliena* | Makes every achievement suspect and borrowed |
| **The Dead Bird** | `55 DA` | *Avis mortua* | Omen on the threshold signaling a watched house |
| **Pebble Counters** | `65 DA` | *Numerus vigilat* | Silent observers logging every habit until paranoia sets in |
| **Time Is a Circle** | `85 DA` | *Tempus in circulum* | Rearranges routines and denies memories until self-trust collapses |
| **Hiring Actors** | `95 DA` | *Personae conductae* | Paid strangers impersonate friends and clerks |
| **Simple Sabotage** | `45 DA` | *Sabotagium simplex* | Committees, pedantry, and deliberate friction in every task |

**Psyche Impact (`PSYCHE_HIT`):** Each technique carries a fixed psyche cost — *Intimidation* `10`, *Simple Sabotage* `8`, *Rumor Seeding* `12`, *Discrediting* `14`, *The Dead Bird* / *Social Isolation* `16`, *Character Assassination* `18`, *Relationship Sabotage* `20`, *Pebble Counters* `22`, *Hiring Actors* `26`, *Time Is a Circle* `30` (unknown ids default to `16`). The **`Zersetzung3D`** performance reads the same table through `zersetzungPsycheHit()`, so its overlay and aura cannot silently drift from the engine's damage. The overlay prints `PSYCHE −N`; when the performance ends it reads **`WILL FRACTURED`** for hits of `22` or more (Pebble Counters, Hiring Actors, Time Is a Circle) and **`WILL STRAINED`** below that, the aura's final hue is scaled by `hit / 30` (clamped to a minimum of `0.45`), and every new technique restarts the opening phase.

### 3. Target Effects
Every strike adds **`+3` Shadow** and inscribes a **`Zersetzer`** deed with **`−16` ethical weight**, which feeds Notoriety rather than directly subtracting Ethical Score:

| Target Kind | Effect |
| :--- | :--- |
| **Rival Faction** | `−influence` (`15` for Character Assassination, `9` otherwise); **disenfranchises at `≤ 20`** |
| **Heir** | `−20` affinity, `autonomyMood → Rebellious` (drives `psyche → 0` into Insane Asylum) |
| **Citizen (Agent)** | `−20` loyalty (drives `psyche ≤ 0` into Insane Asylum cleanly) |
| **Slave** | `+15 workRate`, `−8 health` |

**One asylum record per person:** when a citizen's or heir's psyche reaches `0`, they leave their roster (the Polity for agents, the Domus for heirs — clearing arguments, mandates and ally pledges) and enter the Asylum. A committed target is never re-committed, duplicate `asylumInmates` records are never minted (legacy duplicates are reconciled to a single record), and the removed person can no longer be targeted by further *Zersetzung*. Unknown target kinds are refused before any DA, Shadow, or deed is spent.

**Operations count:** a successful strike against a **rival faction** (not an heir, citizen, or slave) inscribes one executed scheme: `schemesExecuted` rises by `1`, with the new `rivalSchemesExecuted` subset marker recorded alongside it. Because the Legifer and every higher office gate reads Operations as `siegesWon + regulatorsAssassinated + schemesExecuted`, a rival *Zersetzung* now opens the same Operations gate as a Shadow scheme or a regulator assassination. Refused strikes and non-rival targets do not count. Legacy saves recover rival-faction strikes once from `zersetzungRecords` when normalized; the log is capped at 40 newest records. A disenfranchised rival cannot be targeted. **One rival strike per cycle (Wave 99):** a second rival-faction Zersetzung in the same cycle is refused before any cost, Shadow, deed or record is written — the Sovereign, or an autonomous Zersetzer stepped by `stepOperatives`, is told the legation is already watching until the next cycle and pays nothing. The lock is stamped as `stats.rivalStrikeCycle = campaign.cycle` (normalized to `0` on legacy saves) and applies only to `rival_faction` targets: non-rival targets are unaffected and the next cycle reopens rivalry.

---

## II. The State Security Commission — *Speculator Civitatis* (§18.1)

The **Commissio Securitatis Civitatis** is a playable **Rank 6 office** (`id: 'speculator'`, §18.1) in **Polity → Doctrinal Offices & Applications**, second in dread only to the Shadow Chancery itself:

| Office Attribute | Exact Value (`polityEngine.ts`) |
| :--- | :--- |
| **Office ID / Rank** | `speculator` · **Rank 6** (*Commissio Securitatis Civitatis*) |
| **Titles** | **Speculator Civitatis** · *Agent of the Commissio Securitatis* |
| **Prerequisite & Minimums** | `legifer` · Dominance `≥ 55` · Laws `≥ 2` · Missions `≥ 2` |
| **Fee / Max Ethical Debt / Alignment** | **`250 DA`** · Max Ethical Debt `30` · **`any`** |
| **Passive Bonus & Quorum** | **`+12` Scheme points** (flat addition to scheme potency, like the skill tree) · `+3` Attack · Ordinary **3/5** BFT vote |

- **Investiture Triggers Markus Takeover:** A successful vote for `speculator` immediately invokes `forceMarkusTakeover` (`polityEngine.ts`): Markus terminates the incumbent companion and installs himself as sole adviser (`markusAttention.takenOver`, idempotent if already taken over). A sovereign who bound Markus directly at character creation has no construct to terminate; the same investiture plays as the pure revelation that he was never provisional.
- **Standing Panopticon (`stateSecurityEngine.ts`):** While `currentOfficeId === 'speculator'`, `stepStateSecurity` adds **`SPECULATOR_STATE_CONTROL_GAIN = +5` State Control per cycle** (clamped `0–100`) automatically, building the surveillance backdrop for domestic psy-ops and suppressing Opposition (see below); *Zersetzung* drives broken minds into the Insane Asylum ([`docs/family-relationships.md`](family-relationships.md) §VIII).
- **State Control Suppresses Opposition (`stateSecurityEngine.ts`):** Each cycle, `stateControlSuppression(stateControl)` (up to `−5`) is subtracted from the computed Opposition index (up to `−5`), so high surveillance keeps the mob from organizing.
- **Surveillance Sweep (`conductSurveillanceSweep`):** While `speculator` (or Imperator), spend **`120 DA`** at `State Control ≥ 25` to lower **Imperial Suspicion `−5`** and **Opposition `−3`**, adding **`+2` Tyranny**.
- **Zersetzung Office Gate:** `applyZersetzung` is unlocked by **Custos Umbrae** *or* **Speculator Civitatis** (Imperator always).
- **Stage Gate:** Propaganda, Infiltration, and Zersetzung surfaces are stage-gated to **`hegemon`**.

> *Markus Vellus:* "You wish to wear the watchers’ seal? Then understand the price: your old companion leaves, I remain, and every eye in Atlantis turns to serve you — or to measure you."

---

## III. *Vox Atlantis* Propaganda & the Panopticon

![Vox Atlantis — The Golden Sovereign Face Broadcast Across the Neo-Roman Skyline](../src/assets/images/lore_propaganda.jpg)

Where *Zersetzung* strikes one mind, **propaganda** (`PROPAGANDA_TECHNIQUES` in `propagandaEngine.ts`) moves entire populations:

| Technique | Cost | Kind | Best Target |
| :--- | :---: | :--- | :--- |
| **White Propaganda** | `60 DA` | Truthful, sourced | Domestic / allied |
| **Gray Propaganda** | `90 DA` | Source-obscured | Neutral nations |
| **Black Propaganda** | `130 DA` | Forged, false-flag | Hostile nations |
| **Deepfake Persona** | `160 DA` | *Magister Simulationis* double | Rival leaders |
| **Rumor Campaign** | `80 DA` | Whispered disinformation | Any |
| **Cultural Subversion** | `140 DA` | Rewrite enemy narratives | Foreign AIs |
| **Active Measures** | `150 DA` | Coordinated forgeries & influence ops | Hostile powers |
| **Memetic Warfare** | `170 DA` | Self-propagating weaponized ideas | Whole populations |

- **Foreign Nation:** `+doctrineSpread` (`22` subversion / `16` black·deepfake / `12` otherwise) and `−stability` (`−10` black·deepfake / `−6` otherwise).
- **Rival Faction:** `−influence` (`12` black·deepfake / `8` otherwise).
- **Domestic (Atlantis):** tiered by technique kind (`DOMESTIC_PROPAGANDA_EFFECTS`, Wave 80 / W2-DARK-03) — `white` **+5% Dominance, +2 State Control**; `gray` / `subversion` **+3% Dominance, +4 State Control**; `rumor` **+2% Dominance, +5 State Control**; `black` / `deepfake` / `active_measures` / `memetic` **+2% Dominance, +6 State Control**. White truth sways the citizenry most; the dark crafts buy State Control.
- **Domestic belief (Wave 89 / W2-PROP-02):** each `DOMESTIC_PROPAGANDA_EFFECTS` row also carries a `belief` vector, added to the optional `CampaignState.propagandaBelief` and folded into `computePublicMood`'s trust / fear / resentment registers: white **trust +3, resentment −1**; gray **trust +1, fear +1**; rumor **fear +2, resentment +1**; cultural subversion **trust −1, fear +1, resentment +2**; black **trust −4, fear +5, resentment +1**; deepfake **trust −3, fear +4, resentment +2**; active measures **trust −2, fear +3, resentment +3**; memetic warfare **trust −4, fear +6, resentment +2**. From the starter campaign one domestic White leaves trust 44 · fear 29 · resentment 39; a Black after it leaves trust 39 · fear 36 · resentment 42. A receipt appends the same vector (`belief: trust +3, resentment -1`), and a save without the field reads zero — its mood is unchanged. Wave 96 (W2-PROP-04): an arena verdict moves the same register once, at settlement — slay **fear +2**, spare **trust +2**, humiliate **resentment +2** (`verdictBeliefDelta` / `addPropagandaBelief`, clamped −100..100; an outcome with no verdict leaves it untouched).
- **Cost & Brand:** Black propaganda and deepfakes add **`+5` Shadow, `+3` Tyranny**; every broadcast inscribes **`Propagandist`** with **`−10` deed weight** for Notoriety, not a direct Ethical Score change.
- **State Control Lever (`0–100`):** War Table **Tighten (`+8` Control, `+2` Tyranny, `+2` Opposition)** or **Relax (`−8` Control, `−1` Tyranny, `−1` Opposition)**, compounded by *Speculator Civitatis* (`+5/cycle`).

![The Panopticon — Every Eye of the Forum of Echoes Watching Over Civic Orthodoxy](../src/assets/images/lore_state_control.jpg)


### Wave 22 — the covert page tells the truth

The **Zersetzer** operative card and the Polity view no longer promise a strike they cannot deliver. `OperativeReadiness` (`civicRolesEngine.ts`) now carries `targetName`, `techniqueName` and `cycleCostDinarii` from the same `firstRivalFaction` / `ZERSETZUNG_TECHNIQUES` lookup that `stepOperatives` uses; the card shows `65 DA/cycle · Pebble Counters → <target>` (`operative-cadence`) and the Polity view mirrors it as `Zersetzer next strike: 65 DA/cycle · Pebble Counters → <target>` (`zersetzung-next-strike`). `firstRivalFaction` skips disenfranchised factions, so if every rival is decomposed the readiness is false (`All factions disenfranchised`), the operative card says so, and a click refuses with `No active rival faction to decompose.` without charging the 65 DA. A short purse reads `Requires 65 DA.`

**Propaganda shows its price and its paper trail.** Each War Table propaganda button states its cost and is disabled when the treasury cannot pay (`Requires 60 DA`, `Requires 170 DA` titles), so a click never fails silently. A successful broadcast surfaces the engine's exact message — quoting the domestic tier of its own technique kind since Wave 80 (`White Propaganda broadcast across the Imperium (+5% Dominance, +2 State Control; belief: trust +3, resentment -1).`, `Spreading white propaganda through <nation> (+12 doctrine, -6 stability).`), and the newest three broadcasts sit in **Broadcast Receipts** (`propaganda-receipts`, `propaganda-receipts-empty`) above the buttons beside the live **State Control** meter (`propaganda-state-control`). The city's own reading is now visible in the world HUD: `world3d-city-mood` says `The city still believes in the throne — trust 44 · fear 29 · resentment 39.` after a domestic White broadcast, or `The city mutters against the throne — trust 39 · fear 36 · resentment 42.` after a following domestic Black one; `cityMoodLine` (`cityChronicle.ts`) returns `publicMoodLine` when the city speaks (intensity ≥ 60 or every fourth cycle) and otherwise falls back to the `computePublicMood` tally. The same tally and the newest broadcast travel in the Envoy's game context and in the bounded AI context card (`Public mood:`, `Last broadcast:`).

**Wave 83 — the Codex reads the same temper (PK-07 closed).** The Codex legacy panel used to show **Iron Tyranny** alone while the 3D HUD carried the live mood. The alignment tile grid is now followed by `codex-city-mood`, the very same `cityMoodLine(campaign)` sentence (`The city still believes in the throne — trust N · fear N · resentment N.`), so the Tyrant's fear gauge is no longer world-only. Source-pinned in `src/game/cityChronicle.test.ts`.

![Covert page after three broadcasts](screenshots/propaganda-mood-live.png)

*Live capture (`docs/screenshots/propaganda-mood-live.png`, 1440×900): the Covert page after a domestic White, a domestic Black and a foreign White broadcast — all eight domestic crafts priced, State Control 18/100, and the broadcast log at 3 on record.*

![Low treasury on the covert page](screenshots/propaganda-broke-live.png)

*Live capture (`docs/screenshots/propaganda-broke-live.png`, 1440×900): a resumed 20 DA save — every domestic and foreign craft is disabled with its `Requires N DA` title; the 3 on record are unchanged.*

### Wave 80 — the domestic broadcast knows its craft (W2-DARK-03)

Before this wave every domestic broadcast paid the identical **`+3% Dominance, +4 State Control`** regardless of technique: 60 DA of *White Propaganda* and 170 DA of *Memetic Warfare* were the same lever at home, even though the foreign spread tiers already distinguished subversion (`22`), black/deepfake (`16`) and the rest (`12`). The domestic branch of `spreadPropaganda` now reads **`DOMESTIC_PROPAGANDA_EFFECTS[technique.kind]`** — white truth sways the citizenry most (`+5 Dominance, +2 State Control`), gray/subversion sit in between (`+3/+4`), rumor buys control (`+2/+5`), and the black/deepfake/active-measures/memetic crafts buy the most State Control (`+2 Dominance, +6 State Control`). The `black`/`deepfake` **`+5 Shadow, +3 Tyranny`** stain and the **`Propagandist`** brand still apply on top, the ledger summary quotes the tier actually paid, and the foreign/rival branches are untouched. Focused test: every technique's domestic effect matches its table row (`propagandaEngine.test.ts`).

### Wave 81 — the Zersetzer takes standing orders (W2-KINDS-04 / PK-04 / DARK-05)

Before this wave the autonomous Zersetzer always decomposed the **first active rival faction** with **Pebble Counters (65 DA)** — the Machiavellian's standing plan was readable but not directable. The Operative Cadre row now carries two standing-order selects on every Zersetzer (`operative-target-<id>`, `operative-technique-<id>`): the sovereign names **which active rival faction** to decompose and **which of the eleven Zersetzung techniques** to use, each priced per strike (`Character Assassination · 90 DA`, `Time Is a Circle · 85 DA`, …). `Operative.targetId` / `Operative.techniqueId` are optional, so old saves keep the autonomous default; `directOperative` validates the order (unknown operative, another role, a disenfranchised faction or an unknown technique are refused), and clearing a field restores the default. When the **ordered faction is gone** (disenfranchised or removed) the operative idles — `Idle — the ordered rival faction is gone.` — with no DA spent, no ledger record and no silent re-targeting. The readiness badge (`describeOperativeReadiness(campaign, roleId, op)`) quotes the ordered technique's price and the named faction, exactly matching what `stepOperatives` will do. Focused tests: `src/game/operativeDirective.test.ts` (legacy default, ordered strike on the named faction with the named technique's price and influence drop, gone-target idle, directive validation, clearing, picker wiring).

### Wave 89 — the domestic craft reaches the hand (W2-PROP-02)

The domestic block of the War Table now loops all eight `PROPAGANDA_TECHNIQUES` instead of a single White-only button: every craft carries its own price, disabled treasury state and `Requires N DA` title, with `propaganda-domestic-<tech.id>` (White keeps `propaganda-domestic-white`). The chosen craft's `belief` row writes `CampaignState.propagandaBelief` (optional, clamped −100..100), which `computePublicMood` folds into the trust / fear / resentment registers; a legacy save without the field reads zeros and returns the same mood as before. From the starter campaign one domestic White moves trust 41→44 and resentment 41→39; a Black after it leaves trust 39 · fear 36 · resentment 42. The ledger receipt appends the same vector (`belief: trust +3, resentment -1`). `saveSystem` normalises a missing or partial `propagandaBelief` to `{ trust: 0, fear: 0, resentment: 0 }`. Focused tests: `propagandaEngine.test.ts`, `npcSentiment.test.ts`, `cityChronicle.test.ts`; E2E `tests/e2e/propaganda-mood.mjs` reads its totals from `DOMESTIC_PROPAGANDA_EFFECTS` and exercises a domestic White, a domestic Black and a foreign White.

---

## IV. Foreign Infiltration & Bloodless Subversion (§2.10)

![Infiltration & Subversion — Agents Rewriting Foreign Law Codes](../src/assets/images/lore_infiltration.jpg)

> *Markus Vellus:* "Armies are expensive and noisy. Far better to place three quiet clerks inside a rival’s ministry, rewrite their regulatory statutes clause by clause, and let their own citizens demand Atlantean accession. Whether you export *Atlantean Reform* or *Atlantean Terror* is a question of conduct; either way, *Ius Barbarorum* (§7.4) ceases to exist."

`src/game/infiltrationEngine.ts` executes the three-stage quiet war under `doctrineStance` (`tyranny < 25` → **Atlantean Reform**; `tyranny ≥ 25` → **Atlantean Terror**):

| Operation | Function | Gate / Cost | Immediate Target Changes | Sovereign Alignment & Conversion |
| :--- | :--- | :--- | :--- | :--- |
| **Infiltrate Government** | `infiltrateGovernment` | **`120 DA`**, not `subjugated` | **`+18%` Infiltration** (`0–100`) | **`+3` Shadow** |
| **Rewrite Foreign Laws** | `rewriteForeignLaws` | **`≥ 50%` Infiltration** | **`−15` Regulatory Grip**, **`+12` Doctrine Spread**, **`−10%` Infiltration**; Stability **`+4` (Reform)** or **`−6` (Terror)** | Reform: **`+4` Symbiosis** · Terror: **`+4` Shadow, `+3` Tyranny** · `propaganda` deed |
| **Sway Public Opinion** | `swayPublicOpinion` | **`≥ 30%` Infiltration** | **`+10` Doctrine Spread**, **`−6%` Infiltration**; Stability **`+5` (Reform)** or **`−5` (Terror)** | Reform: **`+3` Symbiosis** · Terror: **`+2` Shadow, `+2` Tyranny** · **at `100` Spread the nation flips `allied`** |

```mermaid
flowchart LR
  INF[Infiltrate Government\n120 DA · +18% Depth] --> GATE30{Depth >= 30%?}
  GATE30 -->|Yes| SWAY[Sway Public Opinion\n+10 Spread · -6% Depth]
  INF --> GATE50{Depth >= 50%?}
  GATE50 -->|Yes| LAW[Rewrite Foreign Laws\n-15 Grip · +12 Spread · -10% Depth]
  SWAY --> CONV{Doctrine Spread >= 100?}
  CONV -->|Yes| ALLY[Peaceful Conversion\nNation Flips to ALLIED]
```

**Conversion:** `swayPublicOpinion`, `spreadDoctrine`, and `spreadFaith` flip a nation to `allied` at `100` doctrine spread. `rewriteForeignLaws` contributes its fixed `+12` spread and shatters the foreign codes, but does not itself convert a nation.

![Sleeper Cell Activation — Hidden Operatives Beneath Foreign Capitals](../src/assets/images/lore_sleeper_cell.jpg)

**Synergies:** `rewriteForeignLaws` is a fixed `+12` spread. The doctrine multipliers live in `spreadDoctrine` (`diplomacyEngine.ts`): `110 DA`, `+18` base spread, ×`1.5` with `Doctrinal Kernel` and ×`1.25` with `Semantic Quarantine`. Pair both with *Vox Atlantis*, Sleeper Cells (§IV.2 below), and `spreadFaith` (`+9` / `+14` spread per `90 DA`, [`docs/eugenics-doctrine.md`](eugenics-doctrine.md)).

### 1. *Manus Velium* Spy Missions & Brussels
The **Brussels Regulatory Coalition** (*Astrid Lindholm*) operates from **Brussels**. Infiltrate enemy capitals via a contested **Cunning + Stealth/Thievery + Charisma** check against regional regulatory grip:
- **Gather Intelligence:** Unearths the rival faction’s scandal.
- **Blackmail Politicians (`executeSpyMission`):** Converts uncovered intel into **`+160 DA`**, influence collapse (`−18`), and `+5` Dominance — the spy path does **not** touch Regulatory Grip; the scandal-leverage audit branch above (`+180 DA`) is the one that does (`−12`).
- **Corrective Directive:** Markus Vellus dictates the exact remedy against the faulty official or statute (`markusCorrectiveDirective`).

### 2. Sleeper Cells (§12.6 / §13)
Hostile nations open every campaign with dormant assets already embedded. Activating a cell costs **`40 DA`**, and each order's potency is **`14 + scheme bonuses`** (skill tree + office). A cell burns its cover after one order:

| Order | Effect on Nation | Effect on Rival Faction | Throne |
| :--- | :--- | :--- | :--- |
| **Sabotage** | `−round(potency × 0.7)` stability, `−1` garrison, `−20` trade value | `−potency` influence | `+5` Dominance, `+10` Shadow |
| **Terrorize** | `−round(potency × 1.4)` stability, `−1` garrison, `+10` Reg Grip (enemy clampdown) | `−round(potency × 1.5)` influence | `+8` Dominance, `+3` Ethical Debt, `+8` Tyranny, `+14` Shadow |
| **Extract Revenue** | — | `−potency` influence | `+120 DA` |

---

## V. Political Manipulation, Legal Warfare & Scandal Extraction

![Rival Leaders Cabal — The Four Transnational Opposition Blocs](../src/assets/images/rival_leaders_cabal.jpg)

Four transnational opposition blocs resist Neo-Roma: **Brussels Regulatory Coalition** (*Astrid Lindholm*), **Atlantic Sovereign Directorate** (*Vance Sterling*), **Ural Promethium Cartel** (*Oleg Voronov*), and **Shogunate Algorithmic Board** (*Kenji Takahashi*). Each tracks **Influence (`0–100`)**, **Stigma (`"" | "_Schuld" | "_Culpa"`)**, and **Disenfranchised** status (triggered at **`Influence ≤ 20`** or via **§9.4**). Influence drives Global Opposition. **Regulatory Grip** belongs to the faction’s base nation and is the sole regulatory difficulty stat for missions, combat, and crises; there is no separate faction “Reg Power” meter.

### 1. Targeted Law-Drafting Mechanics
| Clause | Cost | Direct Target Impact | Sovereign Effects | Ethical Debt (§8.6) |
| :--- | :---: | :--- | :--- | :---: |
| **§0.6 Edict of Electoral & Civic Disenfranchisement** | `140 DA` | **`−24` Influence**, **`−14` national Reg Grip** | `+6` Dom, `+6` Tyranny, `+6` Shadow, `+1` Jurisprudence | `+3` Ethical Debt |
| **§8.7 Mandatory `_Schuld` Registry Stigmatization** | `110 DA` | **`−18` Influence**, **`−11` national Reg Grip**, appends `_Schuld` | `+6` Dom, `+6` Tyranny, `+6` Shadow, `+1` Jurisprudence | `+1` Ethical Debt |
| **§A.4 AMS Monopoly Seizure & Tariff Override** | `160 DA` | **`−20` Influence**, **`−19` national Reg Grip**, **`+120 DA` seized** | `+6` Dom, `+6` Tyranny, `+6` Shadow, `+1` Jurisprudence | `+2` Ethical Debt |

Clause numbers are the legality engine's internal designations (`data.ts`); they are **not** the constitutional §0.6 (*Una lex, unum imperium*) or §A.4 (*Lex Prohibitio Speculationis*) clauses of the same number. A faction driven to **Influence ≤ 20** is disenfranchised. **Reg Grip scaling:** the raw grip damage (`18` / `14` / `24`) applies to the faction's **base nation** at `round(damage × 0.8)` → `14` / `11` / `19` (`draftTargetedCustomLaw`); the faction itself has no grip stat.

**Scandal Amplification:** An uncovered scandal on a faction leader amplifies targeted law severity by **`+25%`**.

### 2. AI Companion Scandal Extraction (`90 DA`)
![Shadow Chancellor Markus Vellus — Leveraging Dossiers in the Shadow Council](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

Audit off-ledger transfers and §1.9 / §6.2 anomalies (`90 DA`), then exploit along three branches:
- **Blackmail in Shadows:** Extort **`+180 DA`**, `−18` Influence, `−12` base-nation Reg Grip, `+5` Dominance, `+14` Shadow, `+2` Ethical Debt.
- **Publicly Expose (`_Schuld`):** Reduce Influence by the target scandal’s **severity** (`26–32` on the seeded blocs), lower the base nation’s Regulatory Grip by **`22`**, gain **`+7` Dominance** and **`+8` Shadow**, and append `_Schuld` to freeze recovery.
- **Execute §9.4 Imprisonment Warrant:** Permanently **disenfranchise** the faction, lock regional regulations, claim **`+10` Dominance**, and apply **`−30` base-nation Reg Grip**, **`+14` Tyranny**, and a `_Culpa` stigma.

### 3. Vol. IX Imperial Interrogation & False Accusations (*Damnatio ad Bestias*)
- **Imperial Interrogation (Vol. IX *De Poenis et Carcere*):** Tyranny (`≥ 25` adds `+10/cycle`) and anti-Throne conduct raise **Imperial Suspicion** (never low `ethicalScore` under §0.5). At **`100`**, you face interrogation presided over by *Prima Speculatrix* (treason) or *Justiciar* (ethics): `evaluateSuspicion(campaign)` is the one threshold gate (called on every accrual and at the end of each turnover), opening a case at `100` when none is open and any previous resolved case has stood for `SUSPICION_GRACE_CYCLES` (`3`) cycles since its `resolvedCycle` (legacy resolved saves without the stamp count as eligible).
  - **Confess (§9.6, §9.9):** Clears suspicion and reduces debt for a fine, yet brands the household with **shared guilt (§8.8 `_Culpa`)**.
  - **Resist (§9.4, §9.10, §1.2–1.3):** Unleashes fines, stigma, exile, and sterilization across the family.
- **False Accusations & *Damnatio ad Bestias*:** Falsely accuse any citizen or kin of **Treason (§9.2)**, **Sabotage (§9.3)**, **Breach of Pact (§1.11)**, **Semantic Hostility (§7.1)**, or **Theft (§A.2)**, choosing **Exile (§1.4)** or ***Damnatio ad Bestias* (§9.2)** (removing the accused with the punishment’s dominance/tyranny/ethical effects and inscribing *Culturae* — the punishment is resolved administratively, not as a beast-combat launch).
- **Provocatio ad Populum — Appeal Against Condemnation:** A condemned NPC may appeal **once per accusation**. `provocatio(campaign, accusationId)` is the pure predicate returning `{ eligible, status, step, cost, affordable, reason }`. From `pending`, `lodgeProvocatio` **stays** the sentence (status `appealed`) for **`60 DA`** (`PROVOCATIO_APPEAL_COST`); while stayed, `enactPunishment` refuses to carry the sentence out. The appeal is then resolved with `resolveProvocatio(campaign, accusationId, 'revoke' | 'uphold')`: **revoke** pays **`120 DA`** (`PROVOCATIO_REVOKE_COST`), **acquits** the accused (`acquitted`), restores the loyalty/affinity the accusation soured, and adds `+4` Ethical Score, `−3` Tyranny and `−1` Ethical Debt; **uphold** returns the case to `pending` so sentence may proceed, with the one appeal spent. Executed or acquitted accusations cannot be appealed; legacy saves backfill `appealsUsed`/`appealedCycle` and unknown statuses fall back to `pending`. Polity → *Accusations & Provocatio Appeals* exposes the stay, revoke and uphold controls.

---

## VI. Tactical Field Execution — 3D Turn-Based AP Combat, Non-Arena Missions (`CombatArena3D` + `combatEngine.ts`)

![Bellum Tacticum — 3D Turn-Based AP Combat & Elemental Combos](../src/assets/images/diagram_combat_ap_3d.jpg)

![Gladiator Duel Spectacle — High Ground, Flanking & Elemental Detonation](../src/assets/images/gladiator_duel_spectacle.jpg)

![Europan Regulator Enforcer — Foreign Hostile Combatant](../src/assets/images/portrait_enemy_regulator.jpg)

The four **non-arena** tactical mission types (`vetting_duel`, `brawl`, `siege`, `assassination`) execute inside **`CombatArena3D`**'s turn-based loop over a 30-tile (`6×5`) 3D arena with elevated geometry, reachable-tile cyan/emerald click-to-move highlights, AP pips, Shield & Prime HUD markers, Companion Guidance (`activateCompanionGuidance`), Swarm Overwatch (`triggerSwarmOverwatch`), and `1–4` / `Space` controls. The fifth `gladiator_games` card is the Amphitheatrum's **real-time, auto-resolved show** — the player commands no AP, turns, tiles or abilities there (see [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.0). The terrain and combo rules below are the non-arena AP table:

| 3D Tile / Geometry | Visual Mesh & Tactical Effect |
| :--- | :--- |
| **High Ground Rampart** | Raised marble dais (`y = 0.28`): **`+25%`** outgoing damage and **`+1`** attack range |
| **Cathedral Ruins (Cover)** | Broken marble pillars: **`−30%`** incoming damage when struck from distance > 1 (not ranged-only) |
| **Promethium Oil Trench** | Glowing amber-crimson pad: primes units with **`OILED`** |
| **Aether Conduit** | Glowing cyan rune pad: primes units with **`CHARGED`**; amplifies Volt strikes |
| **Barricade** | Tall obsidian monolith (`y = 0.85`): impassable cover forcing flanking corridors |
| **Flanking Geometry** | Attacking adjacent to any living same-faction ally adjacent to the target, or from behind, deals **`+35%` Flanking Strike** |

| Prime on Target | Incoming Element | Combo Triggered | Tactical Effect |
| :--- | :--- | :--- | :--- |
| `OILED` (Pyro) | **Volt** | **OVERLOAD DETONATION** | **`1.55×`** damage + **`14` AoE splash** to adjacent foes |
| `CHARGED` (Volt) | **Pyro** | **OVERLOAD DETONATION** | **`1.55×`** damage + **`14` AoE splash** to adjacent foes |
| `FROSTED` (Cryo) | **Pyro** | **THERMAL SHATTER** | **`1.80×`** damage **ignoring 100% of enemy Armor** |
| `OILED` (Pyro) | **Cryo** | **THERMAL SHATTER** | **`1.80×`** damage **ignoring 100% of enemy Armor** |
| `CHARGED` (Volt) | **Cryo** | **SUPERCONDUCT** | **`1.45×`** damage + **Stuns target for 1 full turn** |
| `FROSTED` (Cryo) | **Volt** | **SUPERCONDUCT** | **`1.45×`** damage + **Stuns target for 1 full turn** |
| **Any Prime** | **Void** | **LEX ANNIHILATION** | **`1.50×`** damage + **breaks Shield** + **heals the attacker for 50% of damage dealt** |

`analyzeTacticalBoard()` highlights optimal tiles and targets in 3D when toggled (`showAdviceHighlight`), while **Companion Guidance** grants `+25%` squad damage and marks the target **EXPOSED** (`+25%` incoming damage, 2-turn cooldown) and **Swarm Overwatch** triggers crossfire support when a task force is deployed.

---

## VII. The Imperial Torturer & *Carnifex* (`tortureEngine.ts`)

![The Interrogation Chamber — Graded Cruelty & Deterrence Policy](../src/assets/images/lore_interrogation.jpg)

> *Markus Vellus:* "The basement dungeon runs on fixed procedures. The **Imperial Torturer** (Rank 6) and **Executioner** (Rank 4) operate on a higher plane: you compose the act yourself, the Multi-LLM Tribunal grades its wickedness on a hundred-point scale, and the dread radiates straight into enemy capitals. When the brands grow inconvenient for polite society, bring three hundred Denarii to my office and walk out with a spotless name."

### 1. Elevation of the *Carnifex* & *Quaestio per Tormenta*
Where ancient Rome branded its public executioner (*carnifex*) with *infamia*, Neo-Roma dignifies the office as a salaried, doctrinally regulated magistracy — quantifying *quaestio per tormenta* through the **KUBARK** (DDD: debility–dependency–dread) and **Guðjónsson** frameworks ([`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md) §II.5) so cruelty exports measurable foreign deterrence.

### 2. The Graded Act (`/api/torture-act` → `applyTortureAct`)
Available whenever you hold **Torturer**, **Executioner**, or **Imperator**: author the act in free text, pick a target foreign nation, and submit through the Multi-LLM failover router (with deterministic offline parity and *Oblivious Oracle* continuity):

| Verdict Field | Range / Outcome |
| :--- | :--- |
| **`wickedness`** | `0–100` — severity and ingenuity of the act |
| **`deterrence`** | `0–100` — psychological shock broadcast abroad |
| **`dinariiReward`** | Deterministic fallback `round(150 + wickedness × 2.2)` with wickedness clamped `5–95` → **`161–359 DA`**; model-graded acts are sanitized into **`150–500 DA`** (`server.ts`). One graded act per cycle (`tortureEngine.ts` refuses a second). |
| **`ethicalDelta`** | Negative Ethical Score shift applied to the sovereign |
| **`spreadAbroad`** | Doctrine Spread projected into target nation |

Also elevates `tyranny` and `shadow`, raises Global Dominance proportionally to `deterrence`, slashes target **Stability** and **Regulatory Grip**, and inscribes a permanent **`torture`** deed.

### 3. The Forged New Identity (`requestNewIdentity` — `300 DA`)
For **`300 DA`**, Markus Vellus executes an archival erasure under **§2.10**: assigns a fresh cyber-Roman name (`HEIR_NAMES`), persona, and biography, and clears the **Torturer** and **Executioner** stigma already on the ledger by snapshotting the ids of the `torture`, `execution` and `harsh_punishment` deeds present at the gate (`clearedDeedIds`) — letting a sovereign harvest `500 DA` verdicts and step back into the Basilica unblemished. **The absolution is a snapshot, not immunity:** a torture, execution or harsh punishment committed after the gate is a new deed with a new id, and it carries its full Notoriety weight and re-earns its brand. Legacy saves that stored the old kind-wide `clearedStigmaDeeds` list are migrated at load to the ids of the matching deeds already present.

### 4. The Aether Coil's Doubled Yield (Wave 24)
The dungeon's **Aether Coil** (`aether_coil` in `TORTURE_TECHNIQUES`, `src/game/tortureEngine.ts`) raises `infoYield` from `1.0` to **`infoYield: 2.0`**. Nothing else about the technique moves: it is still **coercive**, still requires the **Executioner** (or the Imperium), and keeps `deterrence: 30`, `ethicalCost: 12`, the coercive half-yield rule, the deferred Atrocity Debt (`depositAtrocityDebt`, severity `infoValue`) and the `torture` deed. In `interrogatePrisoner`, `intel = round(clamp(infoValue, 0, 100) × infoYield)` and `reward = round(intel × 2 × officeBonus × (coercive ? 0.5 : 1))`, so the coil now yields **`40 DA` at intel `20`** and **`200 DA` at intel `100`** (was `20`/`100`); the non-coercive **Truth Serum** (`infoYield: 0.8`) still pays `32`/`160`. The full interrogation table and the other Wave 24 care/office changes: [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md) §II.5 and [`docs/office-practica.md`](office-practica.md) §XIII.

### 5. The Deterrent Belongs to Its Office (Wave 41)

**Make an Example (Deterrent)** (`makeExample`, `src/game/tortureEngine.ts`) is office-bound, matching the `applyTortureAct` predicate. Under **Torturer / Imperator** nothing changes: the maximum-deterrence technique (`mirror_soul`, deterrence 90) still resolves with its full deltas and message `(deterrence 90)`. Under the **Executioner** the button now resolves the Executioner's own **`public_example`** practice — `dominance +4`, `imperialSuspicion −3`, `ethicalScore −4`, `tyranny +2`, origin nation `stability −2`, an `execution` deed and prisoner remains — instead of silently borrowing the Torturer's graded technique (`+5 dominance`, `−5 opposition`, `−6 stability`, `−40 ethics`, `+4 tyranny`, `+4 shadow`). **Any other office is refused** with `Only the Torturer, Executioner or Imperator may make a public example.` and the campaign unchanged. The Executioner operative embodies its own office for its autonomous run (sovereign seat restored), and the dungeon button only renders for the Torturer, Executioner or Imperator. Contract: [`docs/office-practica.md`](office-practica.md) §XXI.

![The Sentient Arena — Deterrence Made Spectacle](../src/assets/images/lore_sentient_arena.jpg)

---

## VIII. Governing Clauses & Strategic Counsel of the Shadow Chancellor

| Concept | Clause | Concept | Clause |
| :--- | :---: | :--- | :---: |
| Legal Persona (deepfakes) | **§13.2** *Magister Simulationis* | Word-Seeding | **§15.2** |
| Art of Suggestion | **§13.9** | State Security Commission | **§18.1** |
| Hostile Semantics & Quarantine | **§7.1**, **§7.3** | Singular Essence | **§4.7** |
| Mimetic Incursion | **§14.3** | Mirrored Punishment | **§9.10** |

- **Decompose Before Executing:** Character Assassination (`−15` influence) leaves no martyr; soften factions below `20` Influence, then finish with §9.4 Imprisonment.
- **Reach 54% Infiltration Before Burning Depth:** Three calls to `infiltrateGovernment` (`360 DA`) yield `54%` depth — enough for one `rewriteForeignLaws` (`54% → 44%`) and two `swayPublicOpinion` swings (`44% → 38% → 32%`). Reform raises ally Stability; Terror shatters enemies before conquest.
- **Pair Torturer Payouts With the 300 DA Laundering Reserve:** Two high-wickedness acts fund both your war chest and a clean identity reset before BFT office elections or courtship.

---

## IX. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| *Zersetzung*, *Vox Atlantis* & State Control | `src/game/propagandaEngine.ts` |
| State Security Commission & Markus takeover | `src/game/polityEngine.ts`, `src/game/stateSecurityEngine.ts`, `src/game/markusTutorEngine.ts` |
| Foreign infiltration & conduct stance | `src/game/infiltrationEngine.ts`, `src/game/doctrineStance.ts` |
| Graded torture, identity forgery & 3D Dungeon | `src/game/tortureEngine.ts`, `src/game/polityEngine.ts` (`requestNewIdentity`), `server.ts` (`/api/torture-act`), `src/components/TortureDungeon3D.tsx`, `src/components/TortureStage3D.tsx` |
| 3D AP Tactical Combat, faction manipulation & UI | `src/game/combatEngine.ts`, `src/game/strategyEngine.ts`, `src/components/CombatArena3D.tsx`, `src/components/CouncilView.tsx` |
| Unit verification suites | `src/game/propagandaEngine.test.ts`, `src/game/stateSecurityEngine.test.ts`, `src/game/infiltrationEngine.test.ts`, `src/game/tortureEngine.test.ts`, `src/game/torturer.test.ts`, `src/game/torture3dScene.test.ts` |

- See also: [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/ai-architecture-multi-llm-and-testing.md`](ai-architecture-multi-llm-and-testing.md)
