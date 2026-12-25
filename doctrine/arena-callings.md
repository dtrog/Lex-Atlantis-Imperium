# The Eight Callings of the Ludus — Breeder, Slaver, Beastmaster, Psychiatrist, Executioner, Eugenicist, Chemist & Libitinarius

> **Codex Classification:** Volumen 9999 (*Volumen Ultima Initii*) · Volumen XIV (*Anima Imperii*) · The Collegia of the Sand
> **Principium:** *"Octo viae, una harena."* — Eight roads, one sand.
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Patron of the Imperial Box*

![The Amphitheatrum Atlantidis — the sand where the eight callings trade](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

> *Markus Vellus:* "The crowd thinks the Ludus runs on blood. It runs on eight ledgers. The **Breeder** sells tomorrow's bloodline and keeps the beast. The **Slaver** sells the body and writes the name in the guild book. The **Beastmaster** sells the menagerie's surplus and looses what remains. The **Psychiatrist** sells a quieter mind — and then hands that mind back to the sand. The **Executioner** sells the warning of the condemned without spending a head. The **Eugenicist** reads the bloodline and keeps the stock alive. The **Chemist** distils the fire that steadied hands will drink. The **Libitinarius** reads the last rites and lets the marble keep its dead. Each keeps **one trade and one spectacle per calling per cycle**. The rest is arithmetic, rank, and the roar."

---

## The Collegia of the Sand

At **Polity → Arena**, after the Trial of Spirit, eight cards stand in the **Collegia of the Sand** — five Doctrinal Office callings and three guild trades, each previewing one trade deal and one signature spectacle for the cycle:

| Calling | Latin | Kind | Trade deal | Signature spectacle | Purse |
| :--- | :--- | :--- | :--- | :--- | ---: |
| **Breeder** | *Vivarius* | Guild trade | **Stud Contract** | **Ludi Monstrorum** — living tier-2+ slave | `180 DA` |
| **Slaver** | *Manciparius* | Guild trade | **Auction Lot** | **The Slave Games** — strongest living slave | `80 DA` |
| **Beastmaster** | *Bestiarius* | Guild trade | **Menagerie Sale** | **The Beast Hunt** — active tamed beast | `140 DA` |
| **Psychiatrist** | *Medicus Mentis* | Office — Asylum | **Private Practice** | **Ludi Asyli** — first asylum inmate | `110 DA` |
| **Executioner** | *Carnifex Imperii* | Office — Amphitheatrum | **Deterrence Fee** | **Supplicium Gallinaceum** — inmate, then prisoner, then Unterkind | `120 DA` |
| **Eugenicist** | *Magister Generis* | Office — Bureau of Heredity | **Pedigree Assay** | **Ludi Monstrorum** — living tier-2+ slave | `180 DA` |
| **Chemist** | *Magister Chemiae* | Office — Collegium Chemicum | **Tincture Batch** | **Ludi Captivorum** — first prisoner | `200 DA` |
| **Libitinarius** | *Undertaker of the Marble* | Office — Office of Burial | **Funeral Rites** | **Ludi Asyli** — first asylum inmate | `110 DA` |

Callings are **office-flavoured, never office-gated**: holding the office confers no discount, no extra use and no boon scaling. The only gate is the common one — the Trial of Spirit complete and **Magistrate** rank reached. The legal, financial, security, scientific and diplomatic offices are not callings and get no card; only these five sand-side offices map to the Collegia, and the Breeder, Slaver and Beastmaster remain guild trades.

### The Trade

A trade preview names its subject and quotes its payout before a denarius moves; the player may pick any eligible subject, with the calling's own pick as the default. The deal **pays once**, grants **`+8` standing** and locks that calling's trade for the cycle:

| Calling | Trade payout |
| :--- | :--- |
| **Breeder** | `20 + beastPower` — the beast stays in the menagerie |
| **Slaver** | the slave's value (`60 + round(workRate / 5) + round(health / 5)`, the Market Auction cap `59 DA`) — the slave leaves the house |
| **Beastmaster** | the beast's sale price + bonus (clone cap `200 DA`) — the beast leaves |
| **Psychiatrist** | flat `25 DA`, heals `+12` psyche |
| **Executioner** | `25 + 5 × min(prisoners, 10)` — no head spent |
| **Eugenicist** | `20 + 10 × tier + floor(workRate / 10)` — the slave stays |
| **Chemist** | `35 DA` base, `20` energy consumed |
| **Libitinarius** | `30 + 5 × min(remains, 6)` — no body consumed |

### The Spectacle

The signature show stages through the arena's own launch — never an instant roll — and pays the card's purse, grade, crowd and death rules like any bout. A settled spectacle grants **`+12` standing** and locks the calling's spectacle for the cycle. On the sand, each calling's boon grows with the house's rank in the calling:

| Calling | Boon at Apprentice / Journeyman / Master |
| :--- | :--- |
| **Breeder** | Bloodline Pride — `+8%` / `+16%` / `+24%` HP |
| **Slaver** | Desperation of the Chain — `+8%` / `+16%` / `+24%` attack |
| **Beastmaster** | Pack Fury — HP and attack both |
| **Psychiatrist** | Nerves of Steel — `+8` / `+16` / `+24` shield |
| **Executioner** | Deterrence — enemies `−8%` / `−16%` / `−24%` attack |
| **Eugenicist** | Selective Perfection — HP and shield both |
| **Chemist** | Adrenal Fire — attack and shield both |
| **Libitinarius** | Grave Tithe — enemies `−8%` / `−16%` / `−24%` max HP |

### Rank & the Ledger

Standing runs `0–100` — eight points a trade, twelve a spectacle — and the payout is `round(base × (1 + standing / 200))`. Four ranks crown the ledger: **Apprentice** (0–29), **Journeyman** (30–59), **Master** (60–84), **Grandmaster** (85–100). The record is kept whether or not the calling is ever exercised again.

> *Markus Vellus:* "Eight roads to one sand — and every road ends in a ledger. Choose your calling, keep its books, and the Ludus will make you worth the name."


---

- See also: [`doctrine/office-practica.md`](office-practica.md), [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`doctrine/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`doctrine/family-relationships.md`](family-relationships.md)
