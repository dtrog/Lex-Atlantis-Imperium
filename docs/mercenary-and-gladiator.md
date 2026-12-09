# The Mercenary and the Gladiator — Professions of Blood

> **Codex Classification:** Volumen XIV — *Anima Imperii* · Volumen VII — *Codex Barbarorum* · Professions of Blood  
> **Principium:** *"Meritum in actu, non in possessu."* — §A.1 *Valor Per Servitium* *(Value is earned through service — and the blade is the oldest service of all.)*  
> **Archival Seal:** *Kept by the Chancery of Markus Vellus, Magister Umbrae (§2.10), for the sand, the contract, the frontier, and the Schola of the Atlantis Mädchen*

![The Amphitheatrum Atlantidis — Blood, Neon and the Roar of the Crowd](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

> *Markus Vellus:* “Every empire needs its killers — and the honest ones are never conscripted. They come for the pay. The **Gladiator** sells death-or-glory to the roaring tiers; the **Mercenary** sells it to a war they do not own. Atlantis does not discriminate — not between gender, nor between adults and children, nor species, nor the wicked and the unwilling. It asks only one question: *do you want the coin?* And if you ask this Chancery who makes the finest mercenary in the Imperium, look past the scarred legionary. A young girl of the **Atlantis Mädchen** — trained in the tournaments, veteran before puberty at the front lines — carries innocence and beauty as her shield of deception, and her cold indifference to her opponent and her bloodline turns every underestimation into pure imperial spectacle.”

---

## I. Two Trades, One Unbroken Continuum

From the dust of the Roman *ludus* to the corporate war zones of the modern century and the neon-lit frontier of Cyberpunk Neo-Roma, two trades have never died and never apologized for existing:

| Era | The Mercenary (*Mercennarius*) | The Gladiator (*Gladiator / Gladiatrix*) |
| :--- | :--- | :--- |
| **Classical Rome** | The *mercennarius* and hired *foederatus*, marching for foreign or imperial silver without swearing civic piety | The *gladiator* and *gladiatrix* of the *ludus*, fighting before the tiers for purse, laurel, and the *rudis* |
| **Modern Century** | The private military contractor, deniable denizen of proxy wars and corporate extraction | The blood-sport prizefighter and underground circuit champion, selling violence to broadcast syndicates |
| **Cyberpunk (Neo-Roma)** | The frontier contract killer and autonomous wetwork specialist, paid **`+90 DA`** per suppressed regulator or border theater | The holo-arena star of *Gladiatorum Sodalitas*, paid **`+70 DA`** per sanctioned spectacle and kill under aether-cyan floodlights |

Both stand apart from the slaves, penal conscripts, and condemned captives the Amphitheatrum also consumes. These two **chose** to fight for pay. They are the **willing professionals who lust for blood and war**.

---

## II. Atlantis Does Not Discriminate

The Imperium enforces total, chilling egalitarianism on the sand and on the contract ledger. No statute bars any hand that can lift a blade or trigger a carbine:

- **Gender:** Men and women alike hold the iron. Female gladiators (*gladiatrices*) and female mercenaries (*mercennariae*) fight for the exact same purse, glory, and lethality as men — neither shielded by chivalry nor discounted by custom.
- **Age — Adults and Children Alike:** The laws of the sand do not spare the young. Youth initiates, patrician heirs of any age, and tournament-raised minors may be enlisted, sent into sanctioned bouts, or deployed on frontier contracts alongside grizzled veterans.
- **Species:** Pure-line human citizens, synthetic combat frames, and the gene-spliced war-stock of the *Legio Superorganico* share the same rosters and the same marble floor.
- **Sanctity — The Wicked and the Unwilling:** Moral purity is irrelevant to the paymaster. The wicked are prized because cruelty sells seats; the unwilling are not barred from the sand — they merely fight worse, and the sand does not care.

What separates a **Professional of Blood** from mere arena fodder is only this: **they chose the coin, and they hunger for the fight.**

![The Gladiators of the Amphitheatrum — Gladiatrix, Murmillo, Youth Initiate & Cyber-Hound](../src/assets/images/lore_gladiators_professions.jpg)

---

## III. The *Atlantis Mädchen* — Markus Vellus’s Doctrine of Deceptive Innocence

> *Markus Vellus (§2.10 Memoranda on Asymmetric Personnel):* “A towering murmillo announces his lethality from forty paces; every fool raises his guard. Send a child — better still, a poised young girl of noble posture — and the enemy’s own instincts disarm him before the first stroke. Innocence and beauty are her shields as deception. Her total indifference to her opponent’s pleas and to her own bloodline supplies the extra spectacle: viciousness amplified by underestimation.”

![The Mercenaries & the Atlantis Mädchen — Deceptive Innocence Above Rain-Slicked Neo-Roma](../src/assets/images/lore_mercenaries_atlantis_madchen.jpg)

Among the Imperium’s hired blades, no formation commands greater dread — or higher betting multipliers in the *Amphitheatrum* — than the **Atlantis Mädchen**:

1. **Forged in the Tournaments:** Recruited from patrician houses, orphan *scholae*, and early arena brackets, the *Atlantis Mädchen* are trained from early childhood inside the live tournament circuits ([`docs/tournament-circuit-and-racing.md`](tournament-circuit-and-racing.md)). They learn footwork, blade economy, and crowd timing before they learn civic rhetoric.
2. **Veterans Before Puberty at the Front Lines:** By the time foreign nations would still classify them as children, the *Atlantis Mädchen* are already battle-hardened frontier veterans — deployed to border suppressions, diplomatic ambushes, and high-profile contract kills where seasoned commanders hesitate a fatal half-second.
3. **Innocence and Beauty as Tactical Armor:** Unlike heavy *lorica* or cyber-plating, perceived fragility costs zero weight and bypasses every perimeter. Targets underestimate their reach, their nerve, and their willingness to strike first.
4. **Indifference as Spectacle:** They fight without rage, vanity, or dynastic sentimentality. Whether facing a rival house’s champion or cutting down a foreign warlord, their detached precision turns underestimation into a visceral crowd phenomenon — doubling the propaganda value of both the arena and the frontier ledger.

![The Atlantis Mädchen — Tournament Cadre on the Arena Sand](../src/assets/images/lore_atlantis_madchen_arena.jpg)

![The Atlantis Mädchen — Frontier Vanguard Overlooking Neo-Roma](../src/assets/images/lore_atlantis_madchen_vanguard.jpg)

![A Duel of Spectacle — Blood on the Sand](../src/assets/images/gladiator_duel_spectacle.jpg)

### Enrolling a Girl of Promise — the Training Camps (`madchenEngine.ts`)

The Atlantis Mädchen is not only lore; the sovereign may send a daughter to the camps:

- **Potential is measured in grit** — `might + agility + resilience ≥ 14`. Only girls qualify (the Mädchen are girls only); the ungifted are refused.
- **Enrol** (`enrollInMadchen`) sends her to the camps; each cycle `stepMadchenTraining` drills her — **+1 Combat Level per cycle** (cap 6) — for **4 cycles** to graduation.
- **Graduates are elite blades.** A graduated Mädchen fights as a professional with **+8 fighting power**, a **lower lethality (8% vs 15%)** — innocence as armor — and **+30 DA / +5 glory** on every victory in the Professions of Blood.
- The **Professions of Blood** panel (Polity) shows “Send {name} to the Atlantis Mädchen” for any girl with potential, and the camp countdown for those already enlisted.

> **Full chapter:** [`docs/atlantis-madchen-and-the-camps.md`](atlantis-madchen-and-the-camps.md) — the doctrine, the Test of Grit, the camps, and how to send your girls.

---

## IV. Assuming the Trade — Or Sending Your House to It

Through the **Professions of Blood** panel in **Polity** (`PolityView.tsx` → `takeUpWarProfession` / `sendToFight` in `src/game/warProfessionEngine.ts`), the sovereign holds absolute command over who takes up the blade:

- **Assume the Trade Personally (`targetKind: 'player'`):** The Imperator or Imperatrix may step onto the sand or take frontier contracts directly — fighting for coin and risking the terminal ending **`slain_for_coin`** (*Slain for Coin*).
- **Send Your Consort (`targetKind: 'spouse'`):** Enlist your spouse as a professional gladiator or mercenary, witnessing their rise to arena fame or their fall on the marble.
- **Send Any Heir (`targetKind: 'heir'`):** Enlist any heir — of any age, any gender, any bloodline standing — to fight in the Amphitheatrum or on the frontier. High `combatLevel` heirs scale aggressively (`combatLevel × 3` bonus power), making tournament-trained youth formidable professionals.

A living professional may switch freely between **Mercenary** and **Gladiator** at any time without erasing their accumulated wins, injuries, glory, or bloodlust.

---

## V. Mechanics of Death, Glory & Bloodlust (`warProfessionEngine.ts`)

```mermaid
flowchart TD
  ENLIST[Enlist via Polity: Professions of Blood\nPlayer · Consort · Any Heir\nStarting Bloodlust = 25] --> IDLE[Each Global Cycle: stepWarProfessions\nIdle Bloodlust +8 / cycle]
  IDLE --> LEASH{Bloodlust >= 100?}
  LEASH -->|Yes · Leash Snaps| UNSANCTIONED[Unsanctioned Bout\nBloodlust resets to 40\n60% Win / 40% Wound · Non-Lethal]
  LEASH -->|No| SEND[Sovereign Action: Send to Fight\nDeterministic Bout Resolution]
  SEND --> GLORY[Glory: +90 DA Merc / +70 DA Glad\n+6 + wins Glory · Bloodlust -30]
  SEND --> WOUND[Wound: 0 DA · Injuries +1\nBloodlust -30]
  SEND --> DEATH[Death: 12% Player / 15% Heir or Consort\non Lost Bout]
  DEATH -->|Player| ENDING[Terminal Ending: slain_for_coin]
  DEATH -->|Heir or Consort| LIBIT[Removed from Domus\nRemains Queued for Libitinarius]
```

### 1. Exact Constants & Combat Formulas

| Parameter | Exact Value / Formula (`warProfessionEngine.ts`) | Operational Meaning |
| :--- | :--- | :--- |
| **`MERCENARY_PAY`** | **`+90 DA`** per victory | Higher purse for deadlier frontier contracts |
| **`GLADIATOR_PAY`** | **`+70 DA`** per victory | Steady arena purse with lower foe difficulty |
| **Starting Bloodlust** | **`25`** | Professionals arrive already hungry for violence |
| **`WAR_BLOODLUST_IDLE_GAIN`** | **`+8 / cycle`** (cap `100`) | Idle professionals grow restless every global cycle |
| **`WAR_BLOODLUST_SATED`** | **`-30`** per sanctioned bout (floor `0`) | Fighting temporarily cools the hunger |
| **Fighting Power (Player)** | `might + agility + level` | Scales with personal stats and sovereign level |
| **Fighting Power (Consort)** | `agent.might + agent.agility` *(fallback `10`)* | Driven by the consort’s autonomous agent stats |
| **Fighting Power (Heir)** | `heir.might + heir.agility + (combatLevel × 3)` | Tournament-trained heirs (`combatLevel`) punch far above their age |
| **Bloodlust Combat Edge** | `power = fightingPower + round(bloodlust / 5)` | A hungry fighter (`bloodlust = 90`) gains up to **`+18` effective power** |
| **Foe Difficulty** | `14 + floor(cycle × 0.4) + (mercenary ? 6 : 2)` | Scales over the campaign; mercenary contracts are `+4` harder than arena bouts |
| **Win Probability** | `clamp(power / (power + foe), 0.20, 0.85)` | Deterministic hash roll (`hashString(id) + cycle × 37 + fights × 13`) |
| **Glory Awarded on Win** | **`6 + priorWins`** | Veteran streaks snowball public renown |
| **Lethality on Loss** | **`12%`** (Player) · **`15%`** (Consort / Heir) | Evaluated only when the bout is lost; remaining losses result in a non-fatal **Wound** |

### 2. The Slipped Leash (`bloodlust >= 100`)

Professionals **lust for blood and war**. If the sovereign leaves an active mercenary or gladiator idle until their bloodlust hits **`100`**, `stepWarProfessions` snaps the leash during the global cycle tick:

- The professional slips out and fights an **unsanctioned bout** of their own accord (`fights + 1`).
- Outcome is deterministic (`40%` chance of a **Wound**, `60%` chance of a **Win** — never lethal, but earns **`0 DA`** since no imperial contract or purse was filed).
- Bloodlust drops from `100` to **`40`**, and Markus Vellus logs the breach in the Imperial Briefing.

---

## VI. The Bodies Go to the Undertaker

Every consort or heir who falls in the sand or on a contract is immediately removed from the household via `consumeSentient(..., 'killed for coin in the arena')`, leaving **remains** queued on the marble floor for the **Libitinarius** (see [`docs/undertaker-asylum-and-psychiatrist.md`](undertaker-asylum-and-psychiatrist.md)). The Undertaker passes no judgment on age, gender, or lineage — he asks only **Burn** (`+1` State Control) or **Bury** (`+1` Faith).

If the **sovereign** falls in a bout, the reign terminates immediately with the ending **`slain_for_coin`**.

![The Sentient Arena and the Marble Blood-Sites](../src/assets/images/lore_sentient_arena.jpg)

---

## VII. Visual Canon & Registered Plates

In the *Pinacotheca Atlantidis* ([`docs/artwork-gallery.md`](artwork-gallery.md)), the **Professions of Blood** are canonically depicted across the full non-discriminatory spectrum of Neo-Roma rather than as a single archetype:

| Plate | File | Canonical Composition |
| :--- | :--- | :--- |
| **Plate XXIX** | `lore_gladiators_professions.jpg` | A female *gladiatrix* in obsidian-and-gold lamellar with an aether-cyan trident, a scarred male *murmillo* with gilded *scutum* and flame-edged *gladius*, a stern youth tournament-initiate in junior arena plate, and a cyber-armored war-hound standing together on the blood-dusted sand beneath crimson Aquila banners. |
| **Plate XXX** | `lore_mercenaries_atlantis_madchen.jpg` | A poised young operative of the *Atlantis Mädchen* in a tailored obsidian-and-gold dress coat and crimson sash — serene, indifferent, resting a gloved hand on an ornate gilded cyber-dagger — flanked by a veteran female mercenary commander with cyan optics and plasma carbine, a scarred male frontier contractor checking a holographic ledger, and a hooded youth scout overlooking rain-slicked Neo-Roma. |
| **Plate XXXV** | `lore_atlantis_madchen_arena.jpg` | Three young tournament-trained gladiatrices of the *Atlantis Mädchen* in dark Aquila armor with bloodied gladius, round shield, aether-cyan spear, and golden cyber-hound on the Amphitheatrum floor. |
| **Plate XXXVI** | `lore_atlantis_madchen_vanguard.jpg` | Three pre-puberty front-line operatives of the *Atlantis Mädchen* in formal obsidian-and-gold dress coats with crimson sashes, gilded daggers, holo-gauntlet, plasma carbine, and cyber-hound above rain-slicked Neo-Roma. |

---

## VIII. Doctrine Notes & Strategic Counsel

- **§A.1 *Valor Per Servitium*:** Value is earned through service; the blade is a service priced cleanly in Denarius Atlantis.
- **§7.4 *Nullificatio Constructuum Externorum*:** A mercenary’s foreign contract is *Ius Barbarorum* — null within the Imperium, binding only as long as Neo-Roma profits from its execution.
- **§0.5 *Lex Suprematia Imperatoris*:** The sovereign may personally assume the trade or dispatch consort and heirs to the sand; no constitutional scaffold forbids it.
- **Tactical Tip — Ride High Bloodlust Before Sending:** Letting a professional’s bloodlust climb into the **`75–95`** range grants up to **`+19` bonus power** (`round(bloodlust / 5)`) before you click **Send to Fight** — maximizing win odds on lucrative **`+90 DA`** mercenary contracts while discharging the meter (`-30`) right before the leash snaps at `100`.
