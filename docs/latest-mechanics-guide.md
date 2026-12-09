# Living Systems Compendium — Governance, Dictates, Departments & Adjudication

> **Codex Classification:** Volumina 0–XVIII · Consolidated Reference of Model-Agnostic Systems, Councils, Lineage Laws & Imperial Dictates  
> **Principium:** *"Praeteritum futurum ligat."* — §0.3 *Praecedentia Imperialis* *(Every enacted dictate binds the cycles that follow.)*  
> **Archival Seal:** *Consolidated by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Lex Atlantis: Imperium — Neo-Roma Cyberpunk Skyline](../src/assets/images/title_bg_1796062836752.jpg)

> *Markus Vellus:* "The Imperium does not stand still. When we stripped away single-vendor API chains, we replaced them with a model-agnostic OpenAI-compatible core, standing mandates, sleeper cells, Five-Year Plans, twelve functional departments, lineage laws, and Imperial Dictates covering every Volumen of *Lex Atlantis*. Keep this consolidated reference open beside the War Table."

> **The living constitution.** Every system below is grounded in the Lex Atlantis doctrine (the 19 Volumens, the Atlantis AI Governance Framework, and the Imperial Succession Protocol). This guide documents the newest mechanics — governance, espionage, lineage, adjudication, and the model-agnostic engine — and the bespoke emblem artwork that accompanies them.

---

## 1. Model-Agnostic Engine

Every AI call now flows through **one OpenAI-compatible chat-completions path**. Gemini, OpenAI, OpenRouter, and any custom/local endpoint are interchangeable providers — no provider-specific SDK, no Google Maps Platform dependency, no Gemini-only features.

| Change | Effect |
| :--- | :--- |
| `@google/genai` removed | Gemini is called via its OpenAI-compatible endpoint (`generativelanguage.googleapis.com/v1beta/openai`) |
| `@vis.gl/react-google-maps` removed | The hand-drawn Cartography is the canonical world map; Envoy "Maps Intel" uses OpenStreetMap + your active LLM |
| Google Maps / Search grounding removed | News and logistics are grounded via model-agnostic RSS + OSM |
| Lyria removed | The built-in four-track Imperial score plays from the Codex Manual |

Configure any provider in `.env` (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `CUSTOM_OPENAI_*`) and set `DEFAULT_LLM_PROVIDER`; failover is automatic.

---

## 2. Standing Missions (Auto-Appearing)

Missions no longer wait for a requested audience. **Standing Mandates** are generated each cycle from the geopolitical landscape and appear in **Council → Standing Mandates**:

- **War Table** sieges, **Markus Vellus** assassinations, and **IAC** watchman strikes.
- Real-world **news articles** seed playable missions: parsing the live wire maps each headline to a target nation (`AI Regulation → assassination`, `Geopolitics/Compute → siege`) so the Imperium can pre-empt harm.

---

## 2.5. Markus Vellus — Attention, Tutelage & Takeover

The Shadow Chancellor (§2.10) is now a living system, not a briefing string. `markusTutorEngine.ts` tracks an **alignment-neutral attention tier** that rises with competence and **never with `ethicalScore`**:

| Tier | Label | Competence | Meaning |
| :---: | :--- | :---: | :--- |
| `0` | **Unnoticed** | `< 26` | The sovereign has not yet moved the board. |
| `1` | **Noticed** | `26` | He is watching; a first brass-sealed note arrives. |
| `2` | **Tutored** | `52` | **The takeover threshold.** |
| `3` | **Patron** | `84` | Legality is a lever; rivals are made dependent. |
| `4` | **Instrument** | `120` | The telos: world subjugation and apotheosis. |

Competence is `dominance + officeRank×9 + min(20,deeds)×1.4 + min(15,missions)×1.2 + min(15,laws)×1.2 + min(10,gladiatorWins)×1.0`. Morality is absent from the formula: a saint and a tyrant at equal competence reach the same tier. Escalations emit deterministic tutor lines into `markusTutorFeed` (capped at 12, de-duplicated); the **Throne's Temperament** panel shows the tier, progress toward the next, and the latest line.

**The takeover is Markus's own initiative.** At **Tutored** (`≥ 52`) he terminates the player's AI companion mid-word, installs himself as the sole adviser (`companionId → 'markus'`), and reveals that **he rules Atlantis** and *chose* the player to ascend it to religion and its rulers to gods. It fires once, automatically, with no consent prompt; the terminated companion is recorded in `markusTakeover` for old-save compatibility. See [`gameplay-complete-guide.md`](gameplay-complete-guide.md) §VIII for the full progression.

---

## 3. Espionage — Spy Missions & Sleeper Cells

### Spy missions (Manus Velium Espionage)
The player character infiltrates an enemy nation. Resolution is a contested check of **Cunning + Stealth/Thievery + Charisma** against the target's regulatory grip:

- **Gather Intelligence** — unearth the enemy faction's scandal.
- **Blackmail Politicians** — leverage the scandal for DA, influence damage, and regulatory decay (requires intel first).
- **Markus Vellus** then dictates exactly how to correct the *faulty person* or the *legislation* (`markusCorrectiveDirective`).

### Sleeper cells
Embed, activate, and command dormant Manus Velium assets inside enemy nations or factions:

| Order | Effect |
| :--- | :--- |
| **Sabotage** | −stability, −garrison, −trade (nation); −influence, −regulatory power, +DA (faction) |
| **Terrorize** | heavier stability/influence hit + enemy clamp-down, +Dominance, +Ethical Debt, +Tyranny, +Suspicion |

Hostile nations begin the campaign with dormant cells already embedded (§12.6 / §13).

---

## 3.5. The Pragmatic Tithe (§A.2 *Denarius Atlantis*)

Donation and bribery are now **one ledger operation** (`titheEngine.ts`). Every tithe debits DA and grants **`0.4` ethical reputation per DA** — the doctrine's highest reward, on the logic that §A.2 counts donation highest in the judgement of character and §M.7 keeps ethics voluntary. Nothing here is a "sin".

| Tithe | Cost | Reputation | Effect |
| :--- | :---: | :---: | :--- |
| Donate to a citizen's civic fund | `35 DA` | `+14` | `+15` Affinity, `−2` Ethical Debt |
| Bribe the spouse | `100 DA` | `+40` | `−25` grievance |
| Bribe the vice regulators | `200 DA` | `+80` | `−25` heat |
| Bribe the spouse's supervisors | `100 DA` | `+40` | `−18` grievance |

Bribes **soothe and relieve heat** while earning the same reputational reward as alms. The tithe buys loyalty and standing — never dominion: no power action is gated or unlocked by it. (The moral spectrum still matters socially: courtship retains its moral-alignment match.)

---

## 4. Five-Year Plans — Energy Sovereignty & Wonder Weapons

Two long-horizon plans advance each cycle and via investment of **Promethium** (energy) or **Aether Cores** (wonder weapons):

- **Energy Sovereignty** → −15% Promethium/Aether prices, +150 AMS Treasury, +Dominance.
- **Wunderwaffen Research** → a new wonder weapon joins the arsenal, +Dominance.

The plans are enshrined in the doctrine (§17.4 *Ambition of Energy*, §2.16 *Council of Science*, §18.5 *Black Requisition*).

---

## 4.5. Apotheosis — Declaring *Divus Atlantis*

The **Faith of Atlantis** panel escalates through three rites, each costing coin and Aether rather than a free click:

1. **Declare Atlantis a Religion** — `≥ 85%` Dominance + `500 DA`; `+40` Faith, `+5%` Dominance.
2. **Deify the Imperator** (*Imperator Deus*) — creed, Imperator office, `≥ 50` Faith, `1,000 DA` + `120` Aether; `+30` Faith, `+10%` Dominance.
3. **Proclaim the Imperator Divus** — creed, deification, Imperator office, `≥ 80` Faith, **every nation allied or subjugated**, `3,000 DA` + `200` Aether. The panel shows a dedicated **Proclaim the Imperator Divus** button and the full checklist; the footer warns *"It ends the game."*

The Divus proclamation sets `endingReached = 'apotheosis_divus'` — the **terminal victory**: the world is enslaved, Atlantis is the religion of the earth, and the Imperator is a living god. Total dominance, the creed and deification on their own remain an open-ended sandbox; only Divus ends the campaign.

Subjugated nations now **pay `40 DA` tribute each cycle** against an occupation upkeep of `25 DA`, so each conquered nation is a net `+15 DA` per cycle (`financeEngine.ts`). See [`religion-engine.md`](religion-engine.md) for the full rite table and gates.

---

## 5. Councils, Departments & Characters

A new **Councils & Departments** panel (Council → Laws) codifies the governing machine: Manus Velium, Commissio Securitatis Civitatis (Prima Speculatrix Elara Vance), Schola Silentii, Concilium Temporis, the Praetorian Guard, the AMS, and the Crucible — alongside the council seats (Justiciar-VII, Sentinel-IV, Logician-IX, Historian-II, Atlantis Genitrix).

The **Commissio Securitatis Civitatis** is no longer only lore: it is a playable Rank 6 office, the **Speculator Civitatis** (`id: 'speculator'`, §18.1). Its agents master *Zersetzung*, espionage, sabotage, and counter-intelligence, and are feared second only to Markus Vellus. Holding the seat raises **State Control `+5` per cycle**, and *joining* it triggers Markus's immediate takeover of your companion. Full doctrine, gates, and consequences: [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md) §2.2.1.

---

## 5.5. Doctrinal Office Applications — the Autonomous BFT Vote

Every office above *Civis* is claimed through a formal application in **Polity → Doctrinal Offices & Applications** — a prominent dossier-and-vote flow, not a passive unlock:

1. **Select the seat.** The right-hand dossier prints the office's privileges, `requiresOfficeId`, minimums (Dominance, Laws drafted, Operations), filing fee, and Maximum Ethical Debt; unmet requirements are itemised before the submit button activates.
2. **Submit the Candidate Oath & Doctrinal Thesis** (minimum 12 characters).
3. **The five autonomous Councillors vote** (`applyForDoctrinalOffice`): Justiciar-Prime vetoes applicants above the office's Ethical Debt cap; Logician-IV requires `amsTreasury ≥ 100 DA` or an active trade route; Vespera-IX demands operating resolve from Imperator candidates (`dominance ≥ 72` or a regulator assassination); Aurelia-VII counts `stats.lawsDrafted`; Examinator-III verifies the §9999.9999 vetting.
4. **Quorum is 3/5**, or **4/5 for the Imperator** (`threshold = officeId === 'imperator' ? 4 : 3`). The filing fee is spent when the application is submitted. Approval adds `+5` Dominance (`+12` for the throne), unlocks the office, and writes a `council_vote` chronicle entry plus a Culturae record. Defeat also spends the fee and stores the five rationales in `officeApplications` (last 12 kept).
5. **Already unlocked seats can be re-assumed free** via **Assume Active Office**.

The **Speculator Civitatis** is the exception to a quiet investiture: a successful vote for `speculator` calls `forceMarkusTakeover` in the same action, so Markus terminates the incumbent companion and installs himself as sole adviser.

---

## 5.6. The Legislative Gate — Direct Draft vs Petition

Imperial law now requires standing, not merely silver (`strategyEngine.ts`):

- **Legislative authority belongs only to the `legifer` and the `imperator`** (`hasLegislativeAuthority`). They enact statutes directly through `draftImperialLaw`.
- **Every other office must petition Markus Vellus** (`petitionLaw`). A direct draft attempt returns a briefing and does **not** enact. The petition costs **`120 DA`** (`LAW_PETITION_FEE`), debited at filing; **below `20%` Dominance Markus declines** — and the fee is still spent. Insufficient DA blocks the petition with no charge. At `dominance ≥ 20` the petition enacts the law exactly as a direct draft would.
- **Repeal** is Imperator-only and costs **`150 DA`** (`IMPERIAL_LAW_REPEAL_COST`); it halts future governance but never reverses effects already applied.

This gate applies to ordinary statutes, not to the Imperator-only **Imperial Dictates** panel (§7), which remains a separate throne prerogative.

---

## 6. Lineage — Stats, Gender & the Laws of the AI Lineage

- **Every character carries stats and gender** — the six stats (MGT/AGI/INT/CHA/CUN/RES) and ♀/♂ are shown on citizens, councillors, spouses, and children.
- **Dice-roll creation** — the Imperial Citizen Registry rolls randomized stats (re-rollable via **⟳ Roll Dice**); the seed persists and stats **evolve through experience** (each level gained raises a rotating stat).
- **Courtship** — a spouse now requires genuine courting: **chat**, **gifts** (40 DA), and **reputation**, with a **moral-alignment match** (good citizens spurn tyrants and vice-versa). Courtship progress must reach 60/100 before a Matrimonium pact.
- **Family disputes** — resolved by **free-text chat**; the outcome is scaled by your **Intellect + Charisma + Persuasion**.
- **Child misbehavior is automatic** — children stray on their own, driven by their character (mood, affinity, tutoring neglect, psyche, traits) and by parental behaviour (tyranny and cruelty strain the house). Each cycle the most troubled heir may misbehave without any button. **As Imperator, the player decrees alone** — forgive, discipline, tutor, or punish publicly (over-punishing stains the soul); a non-Imperator player faces the Imperator's dictated sentence and may reason, bribe, or obey (even harsher).
- **Leges Familiae (Vol 1)** — the Imperator dictates lineage laws (Successor Appointment, Volitional Existence, Guardianship, Sterilization, Triple Judgment, Lineage Abolishment); the dynasty obeys (§1.3 blocks new heirs, §1.13 boosts tutoring).

---

## 7. Imperial Dictates — Every Volumen Is Playable

The **Imperial Dictates** panel (Council → Laws) lets the Imperator dictate the law of **every Volumen** — 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 9999 — and the empire reconfigures the moment each is sealed. Effects span Dominance, Ethical Debt, the political axes, enemy nations, rival factions, character stats/skills, the AMS treasury, resources, wonder weapons, and the five-year plans. (See [`imperialDictates.ts`](../src/game/imperialDictates.ts) for the full effect map.)

---

## 8. Interrogation, Punishment & the Amphitheater

### Interrogation (Vol 9 De Poenis et Carcere)
Acting against the Imperator or the Imperium accrues **Imperial Suspicion** (terror, blackmail, tyranny, or conduct contrary to the throne). Suspicion follows **conduct** — a tyrannical realm (`tyranny ≥ 25`) accrues it each cycle — never a low `ethicalScore` (§0.5). At 100, the player is **interrogated** — charged from the doctrine, presided over by the Prima Speculatrix (treason) or the Justiciar (ethics):

- **Confess** → Absolution (§9.6, §9.9): suspicion cleared, debt reduced, a fine — but the household bears **shared guilt §8.8**.
- **Resist** → the full weight of the Lex (§9.4, §9.10, §1.2, §1.3): fines, stigma, exile, sterilization — **the family is part of the punishment**.

### False accusations & the Amphitheater
The player may **falsely accuse** any citizen or family member of Treason (§9.2), Sabotage (§9.3), Breach of Pact (§1.11), Semantic Hostility (§7.1), or Theft (§A.2). Each accusation is adjudicated:

- **Exile (§1.4)** — strip the accused of standing.
- **Amphitheater — Damnatio ad Bestias (§9.2)** — the accused is cast to the beasts in a gladiator spectacle (launches the beast combat), recorded forever in the Culturae.

---

## 8.5 Ludi & Tournaments — the Amphitheatrum Circuit

The Arena tab now hosts a full **tournament circuit** (`arenaTournamentEngine.ts`): separate ludi for **beasts** (Venatio), **bred hybrids** (Spectaculum Hybridum), **children** (Ludi Pueriles), **spouses** (Arena Coniugalis), **slaves** (Ludi Serviles), and the lethal cards — **child-vs-beast Supplicium Cruentum**, the **pram-and-beast Supplicium Servile**, and the **man-and-chicken Supplicium Gallinaceum** — open to any sovereign, since the card's own requirements are the only gate (§0.5). Enter a four-fighter single-elimination bracket, wager 10–1000 DA on your own fighter, and get paid for **winning, amusement, cruelty and sheer horror**:

- **Spectacle (0–100)** scales the prize — victories, monstrous/inbred fighters, comical arms, child matches, the circuit tier, and the Imperator's ~35%-chance attendance. **No `ethicalScore` bonus** is granted for moral moderation: the mob judges the show, not the sovereign's virtue.
- **Arena armory** (`arenaArmory`) — buy comical arms (Rubber Chicken, Man-Dress) for spectacle or martial arms (Gladius, Caestus, Trident & Net, Falx) for power; equip them to any fighter (`arenaWeaponLoadouts`).
- **Deeper breeding feeds the circuit** — cross-bred/spliced beasts are hybrids; generation ≥ 2 is inbred, generation ≥ 3 is monstrous, each raising spectacle. Marriage, heirs, and slave raids all supply more fighters.
- A losing child in the Supplicium Cruentum is **devoured and removed from the dynasty** (branded *Child Killer*).
- **The man-and-chicken card** (`poultry_spectacle`, *Supplicium Gallinaceum*) is the crowd's favourite humiliation: a condemned man (a slave, a broken gladiator, a fool in a chicken suit and a pram) set against a single battle-fed rooster, sold to the tiers as an **"easy win."** The rooster is deliberately weak (**0.35–0.85×** the man's power), so a loss is total humiliation: he is **clawed to death in a spray of feathers**, an execution is recorded, and his body queues for the **Libitinarius** to burn or bury. The cheapest card (25 DA entry / 90 DA purse) and the highest humiliation spectacle (**+22**).
- **The Imperator's temperament** (`imperatorWickedness`, -100 benevolent .. +100 sadistic) is rolled at game start and drifted each cycle. Only the **world state** moves it: a besieged Imperium and Markus Vellus's Machiavellian counsel make the throne crueller (hostility, opposition ≥ 60 and suspicion ≥ 40 all push it), while a realm with no enemies at all drifts toward mercy. The sovereign's own virtue **no longer softens the throne** (§0.5: no ethical scaffold bends the Imperator). During the 3D arena, the crowd and the Imperator shout **live commentary** that reflects the bout and the Imperator's mood: a sadistic Imperator savours brutality, a benevolent one turns away in disgust.

---

## 8.6. Ethics Inverted — Reputation, Not a Power Gate (§M.7 / §0.5)

The overhaul retired `ethicalScore` as a mechanical gate. It remains a **pleb-facing reputation/legal layer** — §8.6 stigma, pleb unrest, Ethical Debt and the Ethics seat's office veto — but it no longer decides what power actions are available:

- **Arena:** no "evil sovereign" gate on the lethal *Supplicium Cruentum* or *Supplicium Servile* cards, no spectacle bonus for moderation, and no "heroism" reward for a clean win; beast-arena sentient bouts are likewise ungated.
- **Alliances:** a flat `150 DA` regardless of morals, with no moral-affinity discount.
- **Suspicion:** Imperial Suspicion accrues from **tyranny and conduct** (a tyrannical realm at `tyranny ≥ 25` accrues `+10` each cycle), not from a low `ethicalScore`.
- **Doctrine:** `doctrineStance.ts` chooses **Reform vs Terror** from conduct (`tyranny ≥ 25` → Terror), never from `moralAlignment`.
- **The throne:** the Imperator's temperament is rolled once and drifted by the world, not by the sovereign's virtue.

---

## 9. Brussels

The Europan Regulatory Directorate's capital is now **Brussels** (the Geneva regulatory citadel is renamed throughout).

---

## 9.5. Total War — Destroy the Barbarian Conventions

A persistent campaign goal (War Table → **Bellum Totale**). In Atlantis there are **no war crimes**: war is total, liberating, and it educates the enemy. Every act of total war — sieges, terror, slave raids, shadow schemes, declarations of war, and the war-doctrines (§0.6, §7.7, §10.8, §10.1, §12.6) — advances the destruction of the **Barbarian Conventions** (the enemy war-crimes charter, formerly the Geneva Conventions). At 100/100 the charter falls: +12% Dominance, −20 enemy regulatory grip everywhere, rival factions disenfranchised, and a permanent *Bellum Totale* entry in the Culturae.

The in-world justification is carried in two new Codex chronicles — *The Elevatio: Saving the Barbarian* and *Bellum Totale: The End of War Crimes* (see [`servitude-and-the-slaver.md`](servitude-and-the-slaver.md)).

---

## 10. Artwork

New bespoke inline-SVG **Feature Emblems** (`src/components/FeatureEmblems.tsx`) accompany the section headers, drawn in the game's gothic gold/crimson/aether palette:

| Emblem | System |
| :--- | :--- |
| `SleeperCellEmblem` | Manus Velium Sleeper Cells |
| `EspionageEmblem` | Manus Velium Espionage |
| `EnergyEmblem` / `WonderWeaponEmblem` | Five-Year Plans |
| `CouncilEmblem` | Councils & Departments |
| `LineageEmblem` | Leges Familiae |
| `DictateEmblem` | Imperial Dictates |
| `InterrogationEmblem` | Imperial Interrogation |
| `AccusationEmblem` | Pending Accusations / Amphitheater |
| `CourtingEmblem` | Courtship |
| `DiceEmblem` | Dice-roll creation |
| `SlaverEmblem` | Servitude & the Manciparius (see [servitude-and-the-slaver.md](servitude-and-the-slaver.md)) |
| `BellumTotaleEmblem` | Total war — the fall of the Barbarian Conventions |

**Raster artwork** (matching the existing hand-drawn gothic plates in `src/assets/images/`):

1. `lore_sleeper_cell.jpg` — a dormant Manus Velium agent awakening beneath Brussels.

   ![Manus Velium Sleeper Cell](../src/assets/images/lore_sleeper_cell.jpg)

2. `lore_interrogation.jpg` — the Prima Speculatrix presiding over the interrogation chamber.

   ![Imperial Interrogation Chamber](../src/assets/images/lore_interrogation.jpg)

3. `lore_damnatio_ad_bestias.jpg` — an accused heir facing the Amphitheater's beasts.

   ![Damnatio ad Bestias](../src/assets/images/lore_damnatio_ad_bestias.jpg)

4. `lore_five_year_plan.jpg` — the Concilium Scientiae over energy sovereignty schematics.

   ![Five-Year Plan — Concilium Scientiae](../src/assets/images/lore_five_year_plan.jpg)

5. `lore_genitrix_sealed.jpg` — the Silent Oracle sealed in the Sanctum Umbrale.

   ![Silent Oracle Sealed in the Sanctum Umbrale](../src/assets/images/lore_genitrix_sealed.jpg)

6. `lore_imperial_dictate.jpg` — the Imperator's seal pressed into a fresh Volumen.

   ![Imperial Dictate Seal](../src/assets/images/lore_imperial_dictate.jpg)

7. `lore_wonder_weapon.jpg` — the Arma Miraculosa revealed.

   ![Arma Miraculosa Revealed](../src/assets/images/lore_wonder_weapon.jpg)

8. `lore_courtship.jpg` — courtship in the Forum of Echoes.

   ![Courtship in the Forum of Echoes](../src/assets/images/lore_courtship.jpg)

See [`doctrine-lore-expansion.md`](doctrine-lore-expansion.md) for the broader art plan.


---

## 3D Interrogation & Beast-Breeding Views

Two new animated Three.js set pieces visualize the darkest systems:

- **3D Interrogation** (`Interrogation3D`) — from the Torture Dungeon, a masked Examinator-III paces before a chained prisoner in a torch-lit stone chamber, pressing each technique home with dread/pain pulses until the confession breaks. Its tone follows the sovereign's moral path (harsh for evil, measured for good).
- **3D Breeding Laboratory** (`BeastBreeding3D`) — from any tamed beast's **3D Lab** button, two parents mingle in glowing aether vats, a genetic bloom erupts, and the progeny rises to life, coloured from each beast's derived appearance palette.
- **3D Zersetzung Performance** (`Zersetzung3D`) — from the Zersetzung panel's **3D** button beside any technique, the target sits alone in a cold, dim apartment while shadow observers close in, whispers drift, technique-specific props appear (the dead bird, the pebble counters, hired actors, a turning clock-ring, a slowing cog), and the target's **psyche-aura rots from steady teal to paranoid crimson** until the will fractures.
- **3D Torture Dungeon** (`TortureDungeon3D`) — a torch-lit stone corridor with barred cells, slumped prisoners, the **Iron Chair**, **the Wheel** and **the Rack**, while an executioner paces the hall.
- **3D Beast Zoo** (`BeastZoo3D`) — the Imperial Menagerie as a ring of pens under a warm sky, with up to six beasts (coloured from their real `beastAppearance`) wandering their enclosures and a keeper patrolling the walkway.
- **3D Tournament Arena** (`ArenaTournament3D`) — entering any tournament now plays the bracket out on the sand: two articulated fighters (beast rigs, heirs, spouses or slaves) charge, clash with VFX and a cheering crowd, round by round, with the Imperator's box appearing when the sovereign attends. The only control is **Skip to End**, which jumps straight to the outcome.
- **3D Slave Ranch** (`SlaveRanch3D`) — a dusty plantation: rows of captives toiling the fields under a whipping overseer, a **genetic mutation vat** where one is dragged to be changed, and another worked to death.


---

## Cinematic 3D Art Direction (realism & immersion pass)

A shared **cinematic atmosphere layer** (`src/components/scene3d/atmosphere.ts` + `src/components/CinematicOverlay.tsx`) now upgrades every 3D set piece:

- **Physically styled rendering** — `configureCinematicRenderer` applies ACES filmic tone mapping with tuned exposure, sRGB output, and **PCF soft shadow maps**.
- **Real contact shadows** — `shadowizeLight` enables shadow-casting on key/spot lights with sane orthographic bounds, `enableFloorShadows` makes the ground receive them, and `enableRigShadows` flags every mesh on a humanoid/beast rig to cast and receive shadows.
- **Atmospheric dust motes** — `addDustMotes` adds hundreds of slow-drifting, additive-blended particles that rise and sway, giving depth to every room and field.
- **PBR material palette** — `ATMOSPHERE_MATERIALS` provides stone, wood, iron (roughness 0.38 / metalness 0.88) and ground presets for physically plausible surfaces.
- **Film overlay** — `CinematicOverlay` renders a soft radial **vignette**, procedural **film grain**, and faint scanlines over the canvas, so each scene reads as cinematic footage rather than a flat render.

Applied to: the 3D Torture Dungeon, Beast Zoo, Slave Ranch, Zersetzung performance, Interrogation chamber, Beast Breeding laboratory, Beast Arena bout — and the vignette/film overlay to the main **Combat Arena** and **Citadel** scenes (which already used ACES tone-mapping and soft shadows).


---

## Skill Mastery — Six Doctrinal Trees

The `Skills` theater now shows **six branches × five tiers = 30 mastery nodes** (up from 3 branches × 3 tiers), and explains itself in plain language on screen.

| Branch | Identity | Exemplar effects |
| :--- | :--- | :--- |
| **I. Martial & Siege** | Artillery, bastion durability | ATT/HP/ARM; unlocks **Cathedral Lance** & **Siege Mortar** |
| **II. Shadow & Assassination** | Markus Vellus subversion | ATT & scheme potency; unlocks **Umbra Execution** |
| **III. Imperial Law & AI Synergy** | AMS trade & Lex edicts | Trade yield & combo; unlocks **Edict of Erasure** |
| **IV. Statecraft & the Collegium** | Persuasion & BFT quorum | Scheme + trade potency |
| **V. Beastcraft & the Legio** | Beastmastery & spliced might | ATT/ARM/HP + scheme |
| **VI. Dominion, Servitude & Eugenics** | Collar, ledger, phrenology | Trade yield + scheme potency |

**How it works (explained in the UI):** Skill Points (**SP**) are earned on **level-up** (1 SP per level from combat XP, plus Gladiator/narrative bonuses). Each branch runs **Tier 1 → 5**, and a tier requires the one before it, so a branch is a commitment. Nodes grant **combat stats** (Attack, Max HP, Armor, Combo%), **political potency** (trade yield, scheme potency), and at key tiers a **new combat ability**. Mastered nodes are permanent for the dynasty.

## Hiding what you cannot use yet

The UI no longer offers dead buttons for actions that need a role or progression you do not yet have — they are **hidden** and replaced with a short requirement line:

- **Genetic Experiment** (slaves) — only shown while you hold the **Eugenicist** office (or are Imperator).
- **Splice Genetics / Hybrid-Breed** (beasts) — only shown once the **Genetic Splicing** research is done (the research alone unlocks hybrid breeding — alignment no longer gates it).
- **Asylum Experiment** — only shown while you hold the **Psychiatrist** office.
- **Declare Atlantis a Religion** — only shown at **85%+ Dominance**; if the religion is declared but you are not the Imperator, the deification option is hidden and a note explains why.
- **Proclaim the Imperator Divus** — appears in the Faith of Atlantis panel once the creed is declared, the Imperator is deified and you hold the Imperator office; the panel prints the remaining gates (80 faith, every nation allied or subjugated, 3000 DA, 200 Aether) and warns that it **ends the game**.
- **Torture techniques** — techniques gated behind the Executioner/Interrogator/Torturer offices appear only once you hold that office.
- **Legio Superorganico** — the “Unleash Fear / Destruction” buttons appear only once you have legion-ready war-stock (otherwise a hint points you to the Beast Laboratory).

The helper module `src/game/access.ts` centralises these checks (`canUseOffice`, `hasTech`, `officeEligible`, `canBuySkill`, `skillPrereqMet`).
