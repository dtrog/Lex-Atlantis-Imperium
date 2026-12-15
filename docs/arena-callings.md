# The Eight Callings of the Ludus — Breeder, Slaver, Beastmaster, Psychiatrist, Executioner, Eugenicist, Chemist & Libitinarius

> **Codex Classification:** Volumen 9999 (*Volumen Ultima Initii*) · Volumen XIV (*Anima Imperii*) · The Collegia of the Sand
> **Principium:** *"Octo viae, una harena."* — Eight roads, one sand.
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Patron of the Imperial Box*

![The Amphitheatrum Atlantidis — the sand where the eight callings trade](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

> *Markus Vellus:* "The crowd thinks the Ludus runs on blood. It runs on eight ledgers. The **Breeder** sells tomorrow's bloodline and keeps the beast. The **Slaver** sells the body and writes the name in the guild book. The **Beastmaster** sells the menagerie's surplus and looses what remains. The **Psychiatrist** sells a quieter mind — and then hands that mind back to the sand. The **Executioner** sells the warning of the condemned without spending a head. The **Eugenicist** reads the bloodline and keeps the stock alive. The **Chemist** distils the fire that steadied hands will drink. The **Libitinarius** reads the last rites and lets the marble keep its dead. Each keeps **one trade and one spectacle per calling per cycle**. The rest is arithmetic, rank, and the roar."

---

## I. The Collegia of the Sand — Eight Callings, One Trade and One Spectacle Each Cycle

At **Polity → Arena** (`magistrate`+, after the **Trial of Spirit**), the panel titled **The Eight Callings of the Ludus** (`arena-callings`, under the **Collegia of the Sand** kicker) mounts **full-width below both Arena columns** — a **`lg:col-span-12`** block placed after the 5-column Gladiator Games column and the 7-column Ludus/season column, not inside either column. (The `ArenaSeasonBoard` stays inside the left Arena column; the callings panel is no longer mounted directly under it.) Its subtitle reads **Five Doctrinal Office callings, three guild trades — one trade and one spectacle per calling each cycle**. Eight cards are drawn, one per calling, each previewing exactly one trade deal and one signature spectacle for the current cycle; the cards lay out in one column, or two columns at `xl`.

| Calling | Latin | Kind | Trade deal | Signature spectacle | Category | Purse |
| :--- | :--- | :--- | :--- | :--- | :--- | ---: |
| **Breeder** | *Vivarius* | Guild trade | **Stud Contract** | **Ludi Monstrorum** | `monstrum_match` | `180 DA` |
| **Slaver** | *Manciparius* | Guild trade | **Auction Lot** | **The Slave Games** | `slave_ludus` | `80 DA` |
| **Beastmaster** | *Bestiarius* | Guild trade | **Menagerie Sale** | **The Beast Hunt** | `beast_venatio` | `140 DA` |
| **Psychiatrist** | *Medicus Mentis* | Doctrinal Office — Asylum | **Private Practice** | **Ludi Asyli** | `ludi_asyli` | `110 DA` |
| **Executioner** | *Carnifex Imperii* | Doctrinal Office — Amphitheatrum Atlantidis | **Deterrence Fee** | **Supplicium Gallinaceum** | `poultry_spectacle` | `120 DA` |
| **Eugenicist** | *Magister Generis* | Doctrinal Office — Bureau of Heredity | **Pedigree Assay** | **Ludi Monstrorum** | `monstrum_match` | `180 DA` |
| **Chemist** | *Magister Chemiae* | Doctrinal Office — Collegium Chemicum | **Tincture Batch** | **Ludi Captivorum** | `captivi_arena` | `200 DA` |
| **Libitinarius** | *Undertaker of the Marble* | Doctrinal Office — Office of Burial | **Funeral Rites** | **Ludi Asyli** | `ludi_asyli` | `110 DA` |

The eight ids are stable and ordered: `ARENA_CALLING_IDS = ['breeder', 'slaver', 'beastmaster', 'psychiatrist', 'executioner', 'eugenicist', 'chemist', 'libitinarius']`, and `ARENA_CALLINGS` lists them in that order.

### Doctrinal Office callings

Five of the eight callings belong to the **arena-relevant Doctrinal Offices** — the offices of the sand, the blood, the alembic and the grave:

| Office calling | Office title | Latin title | Council body / institution | `officeId` |
| :--- | :--- | :--- | :--- | :--- |
| **Psychiatrist** | Psychiatrist | *Medicus Mentis* | Asylum | `psychiatrist` |
| **Executioner** | Executioner | *Carnifex Imperii* | Amphitheatrum Atlantidis | `executioner` |
| **Eugenicist** | Eugenicist | *Magister Generis* | Bureau of Heredity | `eugenicist` |
| **Chemist** | Chemist | *Magister Chemiae* | Collegium Chemicum | `chemist` |
| **Libitinarius** | Libitinarius | *Undertaker of the Marble* | Office of Burial | `libitinarius` |

Those five definitions carry an `officeId`; the panel labels their cards **Doctrinal Office** and writes the `officeId` into **`data-office`**. **Breeder, Slaver and Beastmaster remain guild trades**: they have no `officeId`, and the panel writes `data-office="free"`. They are the subtitle's three guild trades.

Callings are **office-flavoured, not office-gated**. A calling is available **without holding its office** — holding the office is not a prerequisite, and confers no discount, extra use, payout bonus or boon scaling. The only gate is the common stage gate (`polity_arena`: the **Trial of Spirit** completed and the **`magistrate`** stage reached). The office identity colours the card's title, Latin name and copy; mechanically every calling works the same for every sovereign. `arenaCallingOffer` never reads `currentOfficeId` or `unlockedOfficeIds`.

The **non-arena Doctrinal Offices are not callings** and get no card: the legal offices (Legifer and the councils), financial offices (Debt Collector, the Consiliarii), security and intelligence (Secret Agent, Custos Umbrae, Speculator Civitatis, Interrogator, Torturer), science (Scientist — the Chemist's calling is its arena-facing expression, not the Scientist office), diplomacy (Diplomat), archives (Archivist), tavern (Bartender), and the remaining civic, vetting, governorship and imperial offices. Only the five arena-relevant offices above map to callings; the rest keep their own mechanics and do not appear in `ARENA_CALLINGS` or `ARENA_CALLING_IDS`.

Every calling shares the same two-action rhythm:

- **Trade** — a side-effect-free preview (`arenaCallingOffer(campaign, id)`) picks the eligible stock by the calling's own rule, names it, and quotes its payout in advance. The deal is executed by `performArenaCallingTrade(campaign, id)`; it **pays once**, **grants `+8` standing**, and **writes `lastTradeCycle`**. Only the Slaver (slave) and Beastmaster (beast) deals consume the offered asset; the Breeder's beast, the Psychiatrist's patient, the Executioner's prisoners, the Eugenicist's slave and the Libitinarius's remains stay on the roster, while the Chemist consumes `20` energy and no asset.
- **Spectacle** — the signature show is staged through the **existing arena launch paths** (never an instant roll). Only after the launch is accepted is `recordArenaCallingSpectacle(campaign, id)` called: **`+12` standing**, **`lastSpectacleCycle`**, and the spectacle counter, with **no extra calling purse** — the existing arena card's own purse, grade, crowd and death rules apply as before. The panel's `Purse {spectaclePurse} DA · Lethal` badge quotes that existing card purse from `ARENA_CALLING_SPECTACLE_PURSE`.

The panel is wired in `src/components/ArenaCallingsPanel.tsx`; `PolityView` mounts it as `<ArenaCallingsPanel campaign={campaign} onTradeArenaCalling={onTradeArenaCalling} onStageArenaCalling={onStageArenaCalling} />` inside `lg:col-span-12` after both Arena columns, and `App.tsx` supplies `tradeArenaCalling` and `stageArenaCalling`. The calling state is the optional save field `arenaCallings` (see §XIV).

---

## II. Standing, Rank & the Trade Payout

Each calling keeps its own standing, independent of the others. Every calling shares the same arithmetic: **`+8` standing per trade and `+12` standing per spectacle**, standing capped at **`100`**, and the trade payout is **`round(base × (1 + standing / 200))`**.

| Rule | Value |
| :--- | :--- |
| Standing per trade | **`+8`** (`ARENA_CALLING_STANDING_PER_TRADE`) |
| Standing per spectacle | **`+12`** (`ARENA_CALLING_STANDING_PER_SPECTACLE`) |
| Standing cap | **`100`** (`ARENA_CALLING_STANDING_MAX`) |
| Trade payout | **`round(base × (1 + standing / 200))`** (`ARENA_CALLING_TRADE_BONUS_DIVISOR = 200`) |

At standing `100` a trade pays **`+50%`** over its listed base; at `0` it pays the base exactly. The multiplier is applied to the calling's computed base (never to a secondary standing bonus), and the result is rounded to the nearest whole denarius. `arenaCallingTradePayout(base, standing)` clamps corrupt input to a non-negative integer base and a `0–100` standing, so a bad save cannot mint coin.

**Ranks.** The rank label is derived from the calling's standing, never stored (`arenaCallingRank(standing)`):

| Rank | Standing |
| :--- | :--- |
| **Apprentice** | `0–29` |
| **Journeyman** | `30–59` |
| **Master** | `60–84` |
| **Grandmaster** | `85–100` |

The ladder is `ARENA_CALLING_RANKS` — **Apprentice** at `0`, **Journeyman** at `30`, **Master** at `60`, **Grandmaster** at `85`; at `100` there is no `nextRankAt` (the card shows "· highest rank"). At any lower standing the card shows the next threshold ("· next rank at 30"). A rank is both a title and, from Wave 13, a **rank privilege** on the sand: see §XIII for the boons, alongside the trade-payout bonus above.

**The cycle lock.** Each calling may trade **once** and stage **once** per cycle. The progress record keeps `lastTradeCycle` and `lastSpectacleCycle`; the offer compares each against the current `campaign.cycle` (normalised with `max(0, floor(cycle))`, a non-finite cycle treated as `0`). The same cycle renders the action disabled with **`Already traded this cycle.`** or **`Already staged this cycle.`**; when the cycle advances the lock clears by itself, with no reset button and no stored "uses left" counter. `trades` and `spectacles` are lifetime counters only — they do not gate anything.

**The stage gate.** Both actions require `canUseStageGatedFeature(campaign, 'polity_arena')` — i.e. the **Trial of Spirit** must be completed and the campaign must have reached the **`magistrate`** stage. Before that, every card renders both buttons disabled with the gate's own reason (the Trial-of-Spirit text, or `Feature "polity_arena" is not unlocked at stage "…".`). The gate is checked inside `arenaCallingOffer`, `performArenaCallingTrade` and `recordArenaCallingSpectacle`, so a stale UI cannot slip a trade past the gate. (`workProfessionEngine.ts` reads the same `polity_arena` gate for the Arena's profession paths.)

---

## III. Breeder — *Vivarius*

> "Sells tomorrow's bloodlines and sends the spliced progeny to the sand."

### Stud Contract — the trade

- **Eligibility:** a `tamed` beast with `generation >= 1` (a bred beast; a wild `generation 0` beast is never eligible, however strong). The active pet is **not** excluded — the stud contract does not call the beast to the sand.
- **Selection:** the eligible beast with the **highest `beastPower(beast)`**; ties break by ascending `id`. `beastPower` is the standard arena rating `round(attack × 2 + maxHp / 4 + armor × 2 + loyalty / 5)`.
- **Payout:** base **`20 + beastPower(beast)`** (`ARENA_CALLING_BREEDER_STUD_BASE = 20`), then the standing formula of §II. The offer's `payout` is the final amount.
- **Effect:** the coin is added and the beast **stays** — the Stud Contract never removes a pet, changes its stats, or touches `activePetId`. The card's detail reads `Stud rights for <name>; the beast stays with you.` The trade locks for the cycle and adds `+8` standing, as for every calling.
- **Missing stock copy:** `A tamed beast of generation 1+ is needed.`

### Ludi Monstrorum — the spectacle

- **Eligibility:** the **first living tier-2+ spliced slave** found in roster order (`health > 0` and `geneticTier >= 2`). This is the same slave `launchSpectatorBout('monstrum_match', id)` selects.
- **Launch:** the existing **Ludi Monstrorum** card, category **`monstrum_match`**, through `launchSpectatorBout('monstrum_match', id)`. It is the lethal ridicule card from the arena guide: the spliced slave is loosed against the chimeric arena horror. Existing card purse `180 DA`.
- **Missing stock copy:** `A living tier-2+ spliced slave is needed.`

---

## IV. Slaver — *Manciparius*

> "Auctioneer of the chain and purveyor of bodies for the games."

### Auction Lot — the trade

- **Eligibility:** a **healthy, non-active** slave — `health > 0` and `id !== activeSlaveId`. The person on duty (`activeSlaveId`) is never put under the hammer.
- **Selection:** the **lowest-valued** eligible slave by **`slaveValue(slave)`** (appraisal `60 + round(workRate / 5) + round(health / 5)` in term-wise rounding); ties break by ascending `id`.
- **Payout:** the offer's base is `slaveValue(slave)`. The guild pays `base + round(base × standing / 200)` — equivalently the standing formula of §II with that base. For **`origin === 'Market Auction'`** stock the final amount is then capped at **`SLAVE_MARKET_RESALE_CAP` = `59` DA**, so the Slaver's standing bonus can never lift auction-bought stock above the auction house's resale cap. Raid/transfer captives have no such cap.
- **Effect:** the slave **leaves the roster**; the coin is added; `+8` standing; the trade locks for the cycle. The detail is `Auction <name>; the slave leaves your roster.`
- **Missing stock copy:** `A healthy non-active slave is needed.`

### The Slave Games — the spectacle

- **Eligibility and selection:** the **strongest living slave** — highest `combatLevel` (missing value treated as `1`), then highest `health`, then ascending `id`. Unlike the trade, the spectacle may take the active slave; only `health > 0` matters.
- **Launch:** the existing **The Slave Games** card, category **`slave_ludus`**, through `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)` — the chosen slave faces the Murmillo Champion. It is a lethal own-fighter card. Existing card purse `80 DA`.
- **Missing stock copy:** `A living slave is needed.`

---

## V. Beastmaster — *Bestiarius*

> "Tames, trains and brokers the menagerie — then looses it on the sand."

### Menagerie Sale — the trade

- **Eligibility:** a **non-active tamed beast** — `tamed === true` and `id !== activePetId`. The beast currently sent to the sand (`activePetId`) is protected from sale.
- **Selection:** the **cheapest** eligible beast by **`beastSalePrice(beast)`**; ties break by ascending `id`. `beastSalePrice` is `round(costDinarii × 0.8 + beastPowerOf(beast) × 2 + (mutations?.length ?? 0) × 40)`, capped at the vat-stock resale cap of **`200` DA** for `cloneOf` beasts.
- **Payout:** `guildBeastSalePrice(beast, standing)` — `beastSalePrice` plus the standing bonus `round(base × standing / 200)` (standing clamped `0–100`); for a **clone** (`cloneOf`) the final amount is capped at the **clone resale cap of `200` DA**. Equivalently: `base + round(base × standing / 200)`, then `min(200, …)` for a clone. This is the formula of §II applied to the beast's sale price, with the provenance cap intact.
- **Effect:** the beast **leaves the roster**; the coin is added; `+8` standing; the trade locks for the cycle. The detail is `Sell <name> to a foreign menagerie; the beast leaves your roster.`
- **Missing stock copy:** `A non-active tamed beast is needed.`

### The Beast Hunt — the spectacle

- **Eligibility:** the **active tamed beast** — `id === activePetId` and `tamed === true`.
- **Launch:** the existing **The Beast Hunt** card, category **`beast_venatio`**, through `launchOwnFighterBout('beast_venatio', undefined, id)`; the engine re-reads the active tamed pet. It is a lethal own-fighter card: your active beast faces the wild beasts of the sand. Existing card purse `140 DA`.
- **Missing stock copy:** `An active tamed beast is needed.`

---

## VI. Psychiatrist — *Medicus Mentis*

> "Keeps the asylum, sells sound minds and stages the broken for the mob."

*Doctrinal Office calling: Psychiatrist (Medicus Mentis, Asylum).*

### Private Practice — the trade

- **Eligibility:** a **non-enslaved asylum inmate** (`!enslaved`).
- **Selection:** the inmate with the **lowest `psyche`**; ties break by ascending `id`.
- **Payout:** base **`25 + floor(max(0, psyche) / 4)`** (`ARENA_CALLING_PSYCH_BASE = 25`), then the standing formula of §II. The payout is computed from the patient's psyche **before** the treatment's healing.
- **Effect:** the patient is **not removed** — the consultation **heals `+12` psyche** (`ARENA_CALLING_PSYCH_HEAL = 12`), clamped to **`0–100`**; the coin is added; `+8` standing; the trade locks for the cycle. The healed inmate's higher psyche also raises the fee base if they are treated again later (the lowest-psyche rule moves on to the next most distressed eligible inmate first). The detail reads `Treat <name>: psyche +12, consulting fee paid by the asylum.`
- **Missing stock copy:** `An asylum inmate is needed for a consultation.`

### Ludi Asyli — the spectacle

- **Eligibility and selection:** the **first asylum inmate** in roster order (`asylumInmates[0]`), regardless of the `enslaved` flag — exactly the inmate `launchSpectatorBout('ludi_asyli')` picks.
- **Launch:** the existing **Ludi Asyli** card, category **`ludi_asyli`**, through `launchSpectatorBout('ludi_asyli', id)`; the first inmate faces the starved wolves and the retiarius. It is lethal. Existing card purse `110 DA`.
- **Missing stock copy:** `An asylum inmate is needed for the Asylum Games.`

---

## VII. Executioner — *Carnifex Imperii*

> "Turns the condemned into public examples and the amphitheatre into a warning."

*Doctrinal Office calling: Executioner (Carnifex Imperii, Amphitheatrum Atlantidis).*

### Deterrence Fee — the trade

- **Eligibility:** **at least one war captive under your seal** — `prisoners.length > 0`. The **first prisoner** (`prisoners[0]`) is the named asset.
- **Payout:** base **`25 + 5 × min(prisoner count, 10)`** — `ARENA_CALLING_EXECUTIONER_BASE = 25`, `ARENA_CALLING_EXECUTIONER_PER_PRISONER = 5`, `ARENA_CALLING_EXECUTIONER_MAX_PRISONERS = 10` — then the standing formula of §II (standing-scaled). The whole prisoner count is counted, not just the named first prisoner.
- **Effect:** **no prisoner is consumed** — every prisoner stays under your seal. The coin is added; `+8` standing; the trade locks for the cycle. The detail reads `Sell the deterrence of <name> and the condemned under your seal (<n> counted); no prisoner is consumed.`
- **Missing stock copy:** `A war captive under your seal is needed.`

### Supplicium Gallinaceum — the spectacle

- **Eligibility and precedence:** the condemned asset is chosen by **first asylum inmate** (`asylumInmates[0]`) → else **first prisoner** (`prisoners[0]`) → else **first Unterkind** (`unterkind[0]`). This is exactly the precedence `launchSpectatorBout('poultry_spectacle')` uses.
- **Launch:** the existing poultry spectacle card, category **`poultry_spectacle`**, through `launchSpectatorBout('poultry_spectacle', id)`; the condemned is handed to the roosters. It is lethal. Existing card purse **`120 DA`**.
- **Missing stock copy:** `Someone condemned — an asylum inmate, captive or Unterkind — is needed.`

---

## VIII. Eugenicist — *Magister Generis*

> "Reads the bloodline, grades the stock and refines the chosen for the sand."

*Doctrinal Office calling: Eugenicist (Magister Generis, Bureau of Heredity).*

### Pedigree Assay — the trade

- **Eligibility:** a **living slave** — `health > 0`.
- **Selection:** the slave with the **highest `geneticTier`**, then the **highest `workRate`**, then ascending `id`.
- **Payout:** base **`20 + 10 × geneticTier + floor(workRate / 10)`** — `ARENA_CALLING_EUGENICIST_BASE = 20`, `ARENA_CALLING_EUGENICIST_PER_TIER = 10` — then the standing formula of §II.
- **Effect:** the slave **stays** — the assay never removes, alters or sells the slave. The coin is added; `+8` standing; the trade locks for the cycle. The detail reads `Assay <name>'s pedigree (genetic tier <tier>); the slave stays on your roster.`
- **Missing stock copy:** `A living slave is needed for the pedigree assay.`

### Ludi Monstrorum — the spectacle

- **Eligibility:** the **first living tier-2+ spliced slave** (`health > 0` and `geneticTier >= 2`) in roster order.
- **Launch:** the existing **Ludi Monstrorum** card, category **`monstrum_match`**, through `launchSpectatorBout('monstrum_match', id)`; the perfected specimen is presented against the chimeric horror. It is lethal. Existing card purse **`180 DA`**. The category is the same one the Breeder's Ludi Monstrorum uses.
- **Missing stock copy:** `A living tier-2+ spliced slave is needed.`

---

## IX. Chemist — *Magister Chemiae*

> "Sells the tincture that steadies a hand or lights a fire under the condemned."

*Doctrinal Office calling: Chemist (Magister Chemiae, Collegium Chemicum).*

### Tincture Batch — the trade

- **Eligibility:** **`energyStockpile >= 20`** (a finite, non-negative stockpile — fractional hoard-decay energy is kept, never floored; `ARENA_CALLING_CHEMIST_ENERGY = 20`). The deduction subtracts exactly `20` from the real value.
- **Payout:** base **`35`** (`ARENA_CALLING_CHEMIST_BASE = 35`), then the standing formula of §II.
- **Effect:** **consumes exactly `20` energy** and **no asset**; the coin is added; `+8` standing; the trade locks for the cycle. The detail reads `Distil a tincture batch from 20 energy; the energy is consumed.`
- **Missing stock copy:** `20 energy is needed for the alembic.`

### Ludi Captivorum — the spectacle

- **Eligibility and selection:** the **first prisoner** (`prisoners[0]`).
- **Launch:** the existing **Ludi Captivorum** card, category **`captivi_arena`**, through `launchSpectatorBout('captivi_arena', id)`; the dosed prisoner is sent into the games. It is lethal. Existing card purse **`200 DA`**.
- **Missing stock copy:** `A war captive is needed for the dosed games.`

---

## X. Libitinarius — *Undertaker of the Marble*

> "Reads the last rites for the fallen and takes the grave's due before the sand drinks."

*Doctrinal Office calling: Libitinarius (Undertaker of the Marble, Office of Burial).*

### Funeral Rites — the trade

- **Eligibility:** **at least one remains record** — `remains.length > 0`. The **first** record (`remains[0]`) is the named asset.
- **Payout:** base **`30 + 5 × min(remains count, 6)`** — `ARENA_CALLING_LIBITINARIUS_BASE = 30`, `ARENA_CALLING_LIBITINARIUS_PER_REMAIN = 5`, `ARENA_CALLING_LIBITINARIUS_MAX_REMAINS = 6` — then the standing formula of §II.
- **Effect:** **no body is consumed** — the remains stay. The coin is added; `+8` standing; the trade locks for the cycle. The detail reads `Read the last rites over <name> and the unquiet dead (<n> counted); the bodies remain yours to bury.`
- **Missing stock copy:** `A body awaiting the rites is needed.`

### Ludi Asyli — the spectacle

- **Eligibility and selection:** the **first asylum inmate** (`asylumInmates[0]`) — the same asset and the same show category the Psychiatrist's Ludi Asyli uses.
- **Launch:** the existing **Ludi Asyli** card, category **`ludi_asyli`**, through `launchSpectatorBout('ludi_asyli', id)`; the first inmate is led out with the Libitinarius at the graveside. It is lethal. Existing card purse **`110 DA`**.
- **Missing stock copy:** `An asylum inmate is needed for the Asylum Games.`

---

## XI. Where the Shows Land — the Existing Arena Categories

A calling's spectacle does not invent a new combat engine or a new purse. It maps onto a card the Amphitheatrum already knows, with that card's existing purse and settlement. **`ARENA_CALLING_SPECTACLE_PURSE` includes all eight** and mirrors the arena's `BOUT_PURSES`:

| Calling | Spectacle | Category | Launch path | Asset it takes | Existing card purse |
| :--- | :--- | :--- | :--- | :--- | ---: |
| Breeder | Ludi Monstrorum | `monstrum_match` | `launchSpectatorBout('monstrum_match', id)` | first living tier-2+ spliced slave | `180 DA` |
| Slaver | The Slave Games | `slave_ludus` | `launchOwnFighterBout('slave_ludus', assetId, id)` | strongest living slave | `80 DA` |
| Beastmaster | The Beast Hunt | `beast_venatio` | `launchOwnFighterBout('beast_venatio', undefined, id)` | active tamed beast | `140 DA` |
| Psychiatrist | Ludi Asyli | `ludi_asyli` | `launchSpectatorBout('ludi_asyli', id)` | first asylum inmate | `110 DA` |
| Executioner | Supplicium Gallinaceum | `poultry_spectacle` | `launchSpectatorBout('poultry_spectacle', id)` | asylumInmates[0] > prisoners[0] > unterkind[0] | `120 DA` |
| Eugenicist | Ludi Monstrorum | `monstrum_match` | `launchSpectatorBout('monstrum_match', id)` | first living tier-2+ spliced slave | `180 DA` |
| Chemist | Ludi Captivorum | `captivi_arena` | `launchSpectatorBout('captivi_arena', id)` | first prisoner | `200 DA` |
| Libitinarius | Ludi Asyli | `ludi_asyli` | `launchSpectatorBout('ludi_asyli', id)` | first asylum inmate | `110 DA` |

The spectator shows enter through `launchSpectatorBout` and the own-fighter shows through `launchOwnFighterBout`. These are the same lethal shows (and the same ordinary card rewards, crowd, grade and death tolls) documented in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.1. From Wave 13 `stageArenaCalling` also passes the calling `id` as the trailing launch argument, so the rank boon of §XIII applies to its targets before the show starts. The calling layer otherwise only gates the launch and records **standing**: `recordArenaCallingSpectacle` adds `+12` standing and nothing to the treasury, and the App calls it **only after the launch callback returns `true`** (`if (!launched) return;`, then `if (recorded.ok) setCampaign(recorded.state);`). If the launch is rejected (no fighter, stage gate, etc.) no standing is recorded and the spectacle stays available for that cycle. The calling does not remove the asset — the existing arena settlement handles any death and roster removal.

---

## XII. The Panel, Copy & Disabled Reasons

`ArenaCallingsPanel.tsx` renders the section **`data-testid="arena-callings"`** with the kicker `Collegia of the Sand`, the title **The Eight Callings of the Ludus**, and the subtitle **Five Doctrinal Office callings, three guild trades — one trade and one spectacle per calling each cycle**. The card grid is **`grid-cols-1 gap-2 xl:grid-cols-2`** (one column on narrow screens, two at `xl`); the panel is mounted in **`lg:col-span-12`** after both Arena columns, full width below them. Each of the **eight calling cards** is an `<article>` carrying **`data-calling`** (`breeder`, `slaver`, `beastmaster`, `psychiatrist`, `executioner`, `eugenicist`, `chemist`, `libitinarius`), **`data-standing`** (the clamped standing), and **`data-office={definition.officeId ?? 'free'}`** (the office id for the five Doctrinal Office callings, `free` for the three guild trades). Each shows its Latin name, name, an optional **Doctrinal Office** label, blurb, rank badge, `Standing <n>/100`, the next-rank threshold (or "· highest rank"), and the lifetime trade/spectacle counts.

Per card:

- The trade box is headed **`Trade · {trade.title}`**, shows `+<payout> DA` when a payout is quoted, the offer's detail line, and a button **`data-testid="arena-calling-trade-${id}"`** labelled **`Trade · +<payout> DA`** when available or **`Trade unavailable`** when not; the button is **`disabled={!tradeAvailable}`** and its click handler starts with **`if (!tradeAvailable) return;`** before calling `onTradeArenaCalling(offer.id)`.
- The spectacle box is headed **`Spectacle · {spectacle.title}`**, with a right-aligned **`Purse {spectaclePurse} DA · Lethal`** warning (the purse comes from `ARENA_CALLING_SPECTACLE_PURSE`, which mirrors the existing card purses for all eight callings), the detail line, the **rank boon line** of §XIII, and a button **`data-testid="arena-calling-spectacle-${id}"`** labelled **`Stage Spectacle`** or **`Spectacle unavailable`**; it is **`disabled={!spectacleAvailable}`** and its handler starts with **`if (!spectacleAvailable) return;`** before calling `onStageArenaCalling(offer.id)`.
- Under the spectacle detail, the boon line is **`data-testid="arena-calling-boon-${offer.id}"`** with **`data-boon-tier={boon.tier}`** and the text `<strong>{boon.label}</strong> — {boon.detail}`. It is **always shown**, including tier `0`, where it is the unlock hint; at tier `> 0` it is tinted gold. The exact boon rules are in §XIII.
- The spectacle button's `title` is the detail plus **`Purse {n} DA. Lethal card.`** and the boon — `` `${spectacle.detail} Purse ${spectaclePurse} DA. Lethal card. ${boon.label}: ${boon.detail}` `` — when available, otherwise the disabled **reason**; the trade button keeps the detail when available. Reasons include the gate text (Trial of Spirit / feature not unlocked), the missing-asset copy quoted in §III–§X, **`Already traded this cycle.`**, **`Already staged this cycle.`**, and the engine's runtime rejections (`That beast is no longer available.`, `That slave is no longer available.`, `That patient is no longer in the asylum.`, `That prisoner is no longer under your seal.`, `That slave is no longer available for the assay.`, `The alembic needs 20 energy.`, `Those remains are no longer awaiting the rites.`).
- Standing is drawn as a **`role="progressbar"`** with `aria-label="<Calling> standing"`, `aria-valuemin={0}`, **`aria-valuemax={100}`**, and `aria-valuenow={progress.standing}`, above the `Standing <n>/100` line. The card only previews: it never mutates the campaign; every click is routed through the App callback to the pure engine (`performArenaCallingTrade` / `recordArenaCallingSpectacle`), with the toast showing the returned message.

---

## XIII. Rank Privileges — Boons on the Sand

Rank is no longer a title alone. When a calling stages **its own** spectacle, the calling's rank at staging time becomes a **Boon** applied to the show's target units before the show begins. The boon is derived from standing, lasts for one show, and adds no save field.

### The boon tier table

| Rank | Standing | Tier | Boon |
| :--- | :--- | :--- | :--- |
| **Apprentice** | below `30` | `0` | **None** — the card shows the unlock hint |
| **Journeyman** | `30–59` | `1` | **`+8%`** max HP / attack / enemy attack or max HP, or **`+8`** starting shield |
| **Master** | `60–84` | `2` | **`+16%`** max HP / attack / enemy attack or max HP, or **`+16`** starting shield |
| **Grandmaster** | `85–100` | `3` | **`+24%`** max HP / attack / enemy attack or max HP, or **`+24`** starting shield |

`arenaCallingBoonTier(standing)` mirrors the rank ladder: **0 = below 30**, **1 = 30–59**, **2 = 60–84**, **3 = 85+**; corrupt standing is clamped to `0–100` (non-finite becomes `0`). The scaling is `ARENA_CALLING_BOON_PER_TIER = 0.08` — **`+8%` per tier** — and the shield bonus is `ARENA_CALLING_PSYCH_SHIELD_PER_TIER = 8` — **`+8` shield per tier**, so **`8` / `16` / `24`**. At tier `0` there is **no boon**: the panel still prints the boon label with the unlock hint `Unlocks at Journeyman (30 standing): …`.

### Boons per calling

| Calling | Boon | Journeyman (tier 1) | Master (tier 2) | Grandmaster (tier 3) |
| :--- | :--- | :--- | :--- | :--- |
| **Breeder** | **Bloodline Pride** | House `+8%` max HP | House `+16%` max HP | House `+24%` max HP |
| **Slaver** | **Desperation of the Chain** | House `+8%` attack | House `+16%` attack | House `+24%` attack |
| **Beastmaster** | **Pack Fury** | House `+8%` max HP and attack | House `+16%` max HP and attack | House `+24%` max HP and attack |
| **Psychiatrist** | **Nerves of Steel** | House `+8` starting shield | House `+16` starting shield | House `+24` starting shield |
| **Executioner** | **Deterrence** | Enemy `−8%` attack | Enemy `−16%` attack | Enemy `−24%` attack |
| **Eugenicist** | **Selective Perfection** | House `+8%` max HP and `+8` starting shield | House `+16%` max HP and `+16` starting shield | House `+24%` max HP and `+24` starting shield |
| **Chemist** | **Adrenal Fire** | House `+8%` attack and `+8` starting shield | House `+16%` attack and `+16` starting shield | House `+24%` attack and `+24` starting shield |
| **Libitinarius** | **Grave Tithe** | Enemy `−8%` max HP | Enemy `−16%` max HP | Enemy `−24%` max HP |

`arenaCallingBoon(id, standing)` returns `{ tier, label, detail }`. A tier above `0` reads, for example, `House +16% max HP in this show.`, `House +16% max HP and +16 starting shield in this show.`, `House +16% attack and +16 starting shield in this show.`, `Enemy −16% attack in this show.`, or `Enemy −16% max HP in this show.`; tier `0` reads the calling's hint, e.g. `Unlocks at Journeyman (30 standing): house +8% max HP.`, `Unlocks at Journeyman (30 standing): enemy −8% attack.`, `Unlocks at Journeyman (30 standing): house +8% max HP and +8 starting shield.`, `Unlocks at Journeyman (30 standing): house +8% attack and +8 starting shield.`, or `Unlocks at Journeyman (30 standing): enemy −8% max HP.`

### Application rules

`applyArenaCallingBoon(combat, campaign, id)` runs **only when that calling stages its own spectacle**, because `stageArenaCalling` passes the calling id through the launch path. An ordinary arena button — or any launch with no calling id — starts the show with **unchanged stats**. It reads the calling's standing through `arenaCallingProgressOf`:

- **Targeted living units only.** The house buffs (Breeder, Slaver, Beastmaster, Psychiatrist, Eugenicist, Chemist) touch only living **`faction === 'player'`** units. The office debuffs (Executioner, Libitinarius) touch only living **`faction === 'enemy'`** units. **The untargeted side and dead units are unchanged**; every field that is not a targeted stat is preserved exactly.
- **House buffs (additive on the original stats).** HP adds `round(maxHp × 0.08 × tier)` to both `maxHp` and `hp` (capped at the new `maxHp`, using the effective max `max(maxHp, hp)`); attack adds `round(attack × 0.08 × tier)`; shield adds `8 × tier` to the existing shield. The **rounded per-unit bonus** is computed from each unit's original value, so a 100 HP unit reads `108` / `116` / `124` and a 20-attack unit `22` / `23` / `25`.
- **Executioner — Deterrence (enemy debuff).** Each living enemy's `attack` becomes `attack − round(attack × 0.08 × tier)`; a 20-attack enemy reads `18` / `17` / `15` at tiers 1 / 2 / 3. Living player units and dead units are unchanged.
- **Libitinarius — Grave Tithe (enemy debuff).** Each living enemy's `maxHp` becomes `maxHp − round(maxHp × 0.08 × tier)`, and current `hp` is clamped to the new max (with an effective max of `max(maxHp, hp)`); a 100-HP enemy reads `92` / `84` / `76` at tiers 1 / 2 / 3. Living player units and dead units are unchanged.
- **Eugenicist — Selective Perfection.** Living house units gain **both** `+8%` max HP per tier and `+8 × tier` shield.
- **Chemist — Adrenal Fire.** Living house units gain **both** `+8%` attack per tier and `+8 × tier` shield.
- **Safe and pure.** The stats the boon writes (HP/max HP, attack and/or shield) are **sanitised to finite non-negative numbers** even when the rounded bonus is zero; unrelated fields (and all non-targeted stats, including those of the untargeted side) are preserved exactly, including any corrupt value they arrived with. The input `CombatState` and its units are **never mutated** — at tier above `0` with at least one living targeted unit, a new `CombatState` with a new `units` array is returned. At tier `0` (or with no units / no living targeted units) the same `combat` reference comes back unchanged. The arena's normal show sanitisation still applies afterward.
- **Single staged show.** The boon lasts for that one show only and is **derived from standing, with no new save field**.
- **Pre-record standing.** The boon uses the rank at staging time (the **pre-record standing**): standing is recorded only **after** the launch returns true (`if (!launched) return;`, then `recordArenaCallingSpectacle`). A show that raises you to the next rank applies the new tier on your next spectacle.

### Launch wiring

`App.tsx` extends both launch callbacks with an optional trailing calling argument: `launchSpectatorBout(category, calling?)` and `launchOwnFighterBout(category, fighterId?, calling?)`. In each, immediately after `createCombatEncounter(...)` produces the encounter, a provided calling is applied (`if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling);`) before `startArenaShow` receives the combat. `stageArenaCalling(id)` passes the id for all eight:

- breeder → `launchSpectatorBout('monstrum_match', id)`
- psychiatrist → `launchSpectatorBout('ludi_asyli', id)`
- executioner → `launchSpectatorBout('poultry_spectacle', id)`
- eugenicist → `launchSpectatorBout('monstrum_match', id)`
- chemist → `launchSpectatorBout('captivi_arena', id)`
- libitinarius → `launchSpectatorBout('ludi_asyli', id)`
- beastmaster → `launchOwnFighterBout('beast_venatio', undefined, id)`
- slaver → `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)`

Normal arena buttons pass no calling, so their encounters keep the unchanged stats.

### Panel copy

Under the spectacle detail line, `ArenaCallingsPanel.tsx` renders the boon as **`data-testid="arena-calling-boon-${offer.id}"`** with **`data-boon-tier={boon.tier}`** and the text `<strong>{boon.label}</strong> — {boon.detail}`. It is **always shown**, including tier `0`, where it is the **unlock hint**. The spectacle button's `title` includes the boon as well — the detail plus `Purse {spectaclePurse} DA. Lethal card. {boon.label}: {boon.detail}` when available; the existing `Purse {n} DA · Lethal` badge, buttons and disabled reasons are unchanged.

---

## XIV. Save Compatibility — the optional `arenaCallings` field

`CampaignState.arenaCallings` is optional (`ArenaCallingsState = Partial<Record<ArenaCallingId, ArenaCallingProgress>>`). Each record is `{ standing, trades, spectacles, lastTradeCycle?, lastSpectacleCycle? }`.

- **Normalization on load:** `saveSystem.ts` registers `arenaCallings: (value) => normalizeArenaCallings(value)`. `normalizeArenaCallings` is total: non-objects become `{}`; only the eight known ids survive (**unknown calling ids are dropped**); each record's **standing is clamped to `0–100`**, counters to non-negative integers, and the optional cycle stamps to non-negative integers only when finite; garbage fields are ignored. It is idempotent.
- **Legacy and absent field:** **legacy saves load with an empty map `{}`** — no migration step, no seeded records; `arenaCallingProgressOf(campaign, id)` reads a missing record as standing `0`, trades `0`, spectacles `0`, so every calling starts at **Apprentice** and its lock is open.
- **Offer-time tolerance:** `arenaCallingProgressOf` re-clamps the raw record (standing `0–100`, non-negative integer counters, finite non-negative cycle stamps), so even an unsanitised in-memory record cannot produce a negative payout or a lock from a corrupt cycle. `createInitialCampaign` does not seed `arenaCallings`; a calling record first appears when that calling trades or stages a spectacle.
- **No new save fields for office callings or boons:** the same optional `arenaCallings` record carries all eight callings' standing; the five office callings add no separate office field, and the boons add no per-show persisted field.

---

## XV. Strategic Counsel — Guild Privilege vs. the Existing Market

The eight callings are **standing engines** first and coin engines second. The old market still exists, and which you use is a genuine choice:

- **Stud Contract vs. doing nothing:** it consumes no beast, so it is free income once you own any tamed `generation >= 1` beast — take it every cycle the gate is open. Its size is why the Breeder rewards breeding: the payout follows the **highest** `beastPower` in the menagerie, so one champion progenitor pays more than a pen of weak stock. The only cost is the cycle lock; there is no stock trade-off.
- **Auction Lot vs. `sellSlave` / `tradeSlave`:** the open market (`sellSlave`) pays the plain `slaveValue` appraisal at any time, for any chosen slave, with no per-cycle limit and no standing. The guild lot pays the **same appraisal plus the standing bonus** (rising to `+50%` at standing `100`) and builds `+8` standing — but it picks the **lowest-valued healthy non-active slave** for you, excludes the active slave, consumes the slave, and locks for the cycle. The **`59` DA Market Auction cap** means the guild never turns auction-bought stock into a profit; that stock still pays at most the same `59` as the open market. Reach for the lot to build standing or to clear a low-value captive, and use the open market (or foreign trade for its premium and `+2` Stability) for the rest of the pen.
- **Menagerie Sale vs. `sellBeast` / `tradeBeast`:** the Bazaar (`sellBeast`) pays the base `beastSalePrice` with no standing, requires the active beast to be stood down first, and lets you choose the beast. The guild sale pays **`guildBeastSalePrice`** — the base plus the standing bonus — but only for the **cheapest non-active tamed beast**, never the active one, and locks the calling for the cycle. Vat-grown **clones** never fetch more than **`200` DA** through either path (foreign `tradeBeast` refuses vat-stock outright), so use the guild for the bonus on ordinary surplus and sell clones wherever the cap allows. A beast is also worth more alive than sold if it is your `activePetId`, a breeding parent, or a `beast_venatio` contender.
- **Private Practice vs. leaving the asylum alone:** the consultation is the only calling trade that **improves** its asset — `+12` psyche, no removal, plus the fee — and the fee base rises with the patient's psyche. Treating the lowest-psyche non-enslaved inmate first spreads the healing, and a treated patient's next consultation fee base rises with their improved psyche. It does not protect anyone from the Ludi Asyli, which always takes the **first** inmate; if you intend to stage that show, know which name is first on the roster before you spend the cycle's trade.
- **Deterrence Fee — the condemned are not consumed:** no prisoner is removed, so the fee is pure standing-building income while the prisoner count lasts; its base is largest at `10` or more prisoners (`25 + 5 × 10 = 75`) and it scales with standing. The rooster spectacle may take the first inmate, then the first prisoner, so check `asylumInmates[0]` before staging if you mean to keep a particular prisoner.
- **Pedigree Assay — the slave stays:** the best genetic tier and work rate are the highest-paying stock, but the assay never grades the slave down or removes them. Run it to build standing without losing a breeder or worker; it pairs naturally with the Eugenicist's Ludi Monstrorum, which uses the same tier-2+ spliced stock.
- **Tincture Batch — 20 energy for a fixed 35 base:** the only calling trade that spends a stockpiled resource rather than an asset. It pays `35` at standing `0` (up to `52` at `100`) and adds `+8` standing; weigh the `20` energy against labs and other energy sinks before taking it purely for coin, and note the Ludi Captivorum spectacle needs the first prisoner, not energy.
- **Funeral Rites — the dead stay on the ledger:** no remains record is consumed, so the rites are safe standing-building income when the marble holds bodies; the base is highest with `6` or more records (`30 + 5 × 6 = 60`). The Libitinarius's Ludi Asyli and the Psychiatrist's both take `asylumInmates[0]`.
- **Spectacles for standing, not for a second purse:** every calling's show is a real, **lethal** arena card, so the risk and the existing settlement belong to the arena, not to the calling. You get `+12` standing only after a successful launch. If the card's existing purse and grade are what you want, the arena's own launch buttons already offer the show; the calling's spectacle is the way to turn a show you would run anyway into standing that raises every future trade's payout.

---

## XVI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Calling definitions, constants, offer model, trade & spectacle recording | `src/game/arenaCallings.ts` |
| Rank boon tier model, copy and `applyArenaCallingBoon` (`ARENA_CALLING_BOON_PER_TIER`, `ARENA_CALLING_PSYCH_SHIELD_PER_TIER`, `arenaCallingBoon`, `arenaCallingBoonTier`) | `src/game/arenaCallings.ts` |
| Calling rank-boon parity rows | `src/game/docParityRegistry.ts`, `src/game/docParityRegistry.test.ts` |
| Calling ids, progress and save types | `src/game/types.ts` (`ArenaCallingId`, `ArenaCallingProgress`, `ArenaCallingsState`, `CampaignState.arenaCallings`) |
| Office callings, `officeId` mapping and Doctrinal Office titles | `src/game/arenaCallings.ts`, `src/game/polityEngine.ts` (`DOCTRINAL_OFFICES`) |
| Calling panel, card copy, testids & disabled reasons | `src/components/ArenaCallingsPanel.tsx` |
| Arena wiring, launch paths, full-width mounting after both Arena columns | `src/App.tsx`, `src/components/PolityView.tsx` |
| Arena card purses, categories & lethal settlement | `src/game/combatEngine.ts` (`BOUT_PURSES`), `docs/arena-breeding-gambling.md` §II.1 |
| Save normalization | `src/game/saveSystem.ts` (`normalizeArenaCallings` mapping) |
| Beast power, sale price & clone cap | `src/game/beastArenaEngine.ts` (`beastPower`), `src/game/beastLabEngine.ts` (`beastSalePrice`, `guildBeastSalePrice`) |
| Slave appraisal & Market Auction resale cap | `src/game/slaveEconomyEngine.ts` (`slaveValue`, `SLAVE_MARKET_RESALE_CAP`) |
| Stage gate (`polity_arena`) | `src/game/actionGating.ts`, `src/game/progressionGuide.ts` |
| Unit verification suites | `src/game/arenaCallings.test.ts`, `src/game/arenaCallingsUi.test.ts`, `src/game/arenaDocParity.test.ts`, `src/game/docParityRegistry.test.ts` |

- See also: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md)
