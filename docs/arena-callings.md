# The Four Callings of the Ludus — Breeder, Slaver, Beastmaster & Psychiatrist

> **Codex Classification:** Volumen 9999 (*Volumen Ultima Initii*) · Volumen XIV (*Anima Imperii*) · The Collegia of the Sand
> **Principium:** *"Quattuor viae, una harena."* — Four roads, one sand.
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Patron of the Imperial Box*

![The Amphitheatrum Atlantidis — the sand where the four callings trade](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

![The Four Callings panel — Breeder, Slaver, Beastmaster and Psychiatrist cards with standing, trade offers, lethal spectacle warnings and purse badges](screenshots/arena-callings.png)

> *Markus Vellus:* "The crowd thinks the Ludus runs on blood. It runs on four ledgers. The **Breeder** sells tomorrow's bloodline and keeps the beast. The **Slaver** sells the body and writes the name in the guild book. The **Beastmaster** sells the menagerie's surplus and looses what remains. The **Psychiatrist** sells a quieter mind — and then hands that mind back to the sand. Each keeps **one trade and one spectacle per calling per cycle**. The rest is arithmetic, rank, and the roar."

---

## I. The Collegia of the Sand — Four Callings, One Trade and One Spectacle Each Cycle

At **Polity → Arena** (`magistrate`+, after the **Trial of Spirit**), the panel titled **The Four Callings of the Ludus** (`arena-callings`, under the **Collegia of the Sand** heading) mounts directly below the **Ludus Magni — The Patron Season** board and above the arena cards. Its subtitle reads **One trade and one spectacle per calling each cycle**. Four cards are drawn, one per calling, each previewing exactly one trade deal and one signature spectacle for the current cycle.

| Calling | Latin | Trade deal | Signature spectacle |
| :--- | :--- | :--- | :--- |
| **Breeder** | *Vivarius* | **Stud Contract** | **Ludi Monstrorum** |
| **Slaver** | *Manciparius* | **Auction Lot** | **The Slave Games** |
| **Beastmaster** | *Bestiarius* | **Menagerie Sale** | **The Beast Hunt** |
| **Psychiatrist** | *Medicus Mentis* | **Private Practice** | **Ludi Asyli** |

The four ids are stable and ordered: `ARENA_CALLING_IDS = ['breeder', 'slaver', 'beastmaster', 'psychiatrist']`, and `ARENA_CALLINGS` lists them in that order.

Every calling shares the same two-action rhythm:

- **Trade** — a side-effect-free preview (`arenaCallingOffer(campaign, id)`) picks the eligible stock by the calling's own rule, names it, and quotes its payout in advance. The deal is executed by `performArenaCallingTrade(campaign, id)`; it **pays once**, **grants `+8` standing**, and **writes `lastTradeCycle`**. Only the Slaver and Beastmaster deals consume the offered asset; the Breeder's beast and the Psychiatrist's patient stay on the roster.
- **Spectacle** — the signature show is staged through the **existing arena launch paths** (never an instant roll). Only after the launch is accepted is `recordArenaCallingSpectacle(campaign, id)` called: **`+12` standing**, **`lastSpectacleCycle`**, and the spectacle counter, with **no extra calling purse** — the existing arena card's own purse, grade, crowd and death rules apply as before.

The panel is wired in `src/components/ArenaCallingsPanel.tsx`; `PolityView` mounts it as `<ArenaCallingsPanel campaign={campaign} onTradeArenaCalling={onTradeArenaCalling} onStageArenaCalling={onStageArenaCalling} />`, and `App.tsx` supplies `tradeArenaCalling` and `stageArenaCalling`. The calling state is the optional save field `arenaCallings` (see §IX).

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

The ladder is `ARENA_CALLING_RANKS` — **Apprentice** at `0`, **Journeyman** at `30`, **Master** at `60`, **Grandmaster** at `85`; at `100` there is no `nextRankAt` (the card shows "· highest rank"). At any lower standing the card shows the next threshold ("· next rank at 30"). A rank is a title only; the mechanical benefit of standing is the trade-payout bonus above.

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

- **Eligibility:** the **first living tier-2+ spliced slave** found in roster order (`health > 0` and `geneticTier >= 2`). This is the same slave `launchSpectatorBout('monstrum_match')` selects.
- **Launch:** the existing **Ludi Monstrorum** card, category **`monstrum_match`**, through `launchSpectatorBout`. It is the lethal ridicule card from the arena guide: the spliced slave is loosed against the chimeric arena horror.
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
- **Launch:** the existing **The Slave Games** card, category **`slave_ludus`**, through `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId)` — the chosen slave faces the Murmillo Champion. It is a lethal own-fighter card.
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
- **Launch:** the existing **The Beast Hunt** card, category **`beast_venatio`**, through `launchOwnFighterBout('beast_venatio')`; the engine re-reads the active tamed pet. It is a lethal own-fighter card: your active beast faces the wild beasts of the sand.
- **Missing stock copy:** `An active tamed beast is needed.`

---

## VI. Psychiatrist — *Medicus Mentis*

> "Keeps the asylum, sells sound minds and stages the broken for the mob."

### Private Practice — the trade

- **Eligibility:** a **non-enslaved asylum inmate** (`!enslaved`).
- **Selection:** the inmate with the **lowest `psyche`**; ties break by ascending `id`.
- **Payout:** base **`25 + floor(max(0, psyche) / 4)`** (`ARENA_CALLING_PSYCH_BASE = 25`), then the standing formula of §II. The payout is computed from the patient's psyche **before** the treatment's healing.
- **Effect:** the patient is **not removed** — the consultation **heals `+12` psyche** (`ARENA_CALLING_PSYCH_HEAL = 12`), clamped to **`0–100`**; the coin is added; `+8` standing; the trade locks for the cycle. The healed inmate's higher psyche also raises the fee base if they are treated again later (the lowest-psyche rule moves on to the next most distressed eligible inmate first). The detail reads `Treat <name>: psyche +12, consulting fee paid by the asylum.`
- **Missing stock copy:** `An asylum inmate is needed for a consultation.`

### Ludi Asyli — the spectacle

- **Eligibility and selection:** the **first asylum inmate** in roster order (`asylumInmates[0]`), regardless of the `enslaved` flag — exactly the inmate `launchSpectatorBout('ludi_asyli')` picks.
- **Launch:** the existing **Ludi Asyli** card, category **`ludi_asyli`**, through `launchSpectatorBout('ludi_asyli')`; the first inmate faces the starved wolves and the retiarius. It is lethal.
- **Missing stock copy:** `An asylum inmate is needed for the Asylum Games.`

---

## VII. Where the Shows Land — the Existing Arena Categories

A calling's spectacle does not invent a new combat engine or a new purse. It maps onto a card the Amphitheatrum already knows, with that card's existing purse and settlement:

| Calling | Spectacle | Category | Launch path | Asset it takes | Existing card purse |
| :--- | :--- | :--- | :--- | :--- | ---: |
| Breeder | Ludi Monstrorum | `monstrum_match` | `launchSpectatorBout('monstrum_match')` | first living tier-2+ spliced slave | `180 DA` |
| Slaver | The Slave Games | `slave_ludus` | `launchOwnFighterBout('slave_ludus', assetId)` | strongest living slave | `80 DA` |
| Beastmaster | The Beast Hunt | `beast_venatio` | `launchOwnFighterBout('beast_venatio')` | active tamed beast | `140 DA` |
| Psychiatrist | Ludi Asyli | `ludi_asyli` | `launchSpectatorBout('ludi_asyli')` | first asylum inmate | `110 DA` |

These are the same lethal shows (and the same ordinary card rewards, crowd, grade and death tolls) documented in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.1. The calling layer only gates the launch and records **standing**: `recordArenaCallingSpectacle` adds `+12` standing and nothing to the treasury, and the App calls it **only after the launch callback returns `true`** (`if (!launched) return;`, then `if (recorded.ok) setCampaign(recorded.state);`). If the launch is rejected (no fighter, stage gate, etc.) no standing is recorded and the spectacle stays available for that cycle. The calling does not remove the asset — the existing arena settlement handles any death and roster removal.

---

## VIII. The Panel, Copy & Disabled Reasons

`ArenaCallingsPanel.tsx` renders the section **`data-testid="arena-callings"`** with the kicker `Collegia of the Sand`, the title **The Four Callings of the Ludus**, and the subtitle **One trade and one spectacle per calling each cycle**. Each calling is an `<article>` carrying **`data-calling`** (`breeder`, `slaver`, `beastmaster`, `psychiatrist`) and **`data-standing`** (the clamped standing), and shows its Latin name, name, blurb, rank badge, `Standing <n>/100`, the next-rank threshold (or "· highest rank"), and the lifetime trade/spectacle counts.

Per card:

- The trade box is headed **`Trade · {trade.title}`**, shows `+<payout> DA` when a payout is quoted, the offer's detail line, and a button **`data-testid="arena-calling-trade-${id}"`** labelled **`Trade · +<payout> DA`** when available or **`Trade unavailable`** when not; the button is **`disabled={!tradeAvailable}`** and its click handler starts with **`if (!tradeAvailable) return;`** before calling `onTradeArenaCalling(offer.id)`.
- The spectacle box is headed **`Spectacle · {spectacle.title}`**, with a right-aligned **`Purse {spectaclePurse} DA · Lethal`** warning (the purse comes from `ARENA_CALLING_SPECTACLE_PURSE`, which mirrors the existing card purses), the detail line, and a button **`data-testid="arena-calling-spectacle-${id}"`** labelled **`Stage Spectacle`** or **`Spectacle unavailable`**; it is **`disabled={!spectacleAvailable}`** and its handler starts with **`if (!spectacleAvailable) return;`** before calling `onStageArenaCalling(offer.id)`.
- The spectacle button's `title` is the detail plus **`Purse {n} DA. Lethal card.`** when available, otherwise the disabled **reason**; the trade button keeps the detail when available. Reasons include the gate text (Trial of Spirit / feature not unlocked), the missing-asset copy quoted in §III–§VI, **`Already traded this cycle.`**, **`Already staged this cycle.`**, and the engine's runtime rejections (`That beast is no longer available.`, `That slave is no longer available.`, `That patient is no longer in the asylum.`).
- Standing is drawn as a **`role="progressbar"`** with `aria-label="<Calling> standing"`, `aria-valuemin={0}`, **`aria-valuemax={100}`**, and `aria-valuenow={progress.standing}`, above the `Standing <n>/100` line. The card only previews: it never mutates the campaign; every click is routed through the App callback to the pure engine (`performArenaCallingTrade` / `recordArenaCallingSpectacle`), with the toast showing the returned message.

---

## IX. Save Compatibility — the optional `arenaCallings` field

`CampaignState.arenaCallings` is optional (`ArenaCallingsState = Partial<Record<ArenaCallingId, ArenaCallingProgress>>`). Each record is `{ standing, trades, spectacles, lastTradeCycle?, lastSpectacleCycle? }`.

- **Normalization on load:** `saveSystem.ts` registers `arenaCallings: (value) => normalizeArenaCallings(value)`. `normalizeArenaCallings` is total: non-objects become `{}`; only the four known ids survive (**unknown calling ids are dropped**); each record's **standing is clamped to `0–100`**, counters to non-negative integers, and the optional cycle stamps to non-negative integers only when finite; garbage fields are ignored. It is idempotent.
- **Legacy and absent field:** **legacy saves load with an empty map `{}`** — no migration step, no seeded records; `arenaCallingProgressOf(campaign, id)` reads a missing record as standing `0`, trades `0`, spectacles `0`, so every calling starts at **Apprentice** and its lock is open.
- **Offer-time tolerance:** `arenaCallingProgressOf` re-clamps the raw record (standing `0–100`, non-negative integer counters, finite non-negative cycle stamps), so even an unsanitised in-memory record cannot produce a negative payout or a lock from a corrupt cycle. `createInitialCampaign` does not seed `arenaCallings`; a calling record first appears when that calling trades or stages a spectacle.

---

## X. Strategic Counsel — Guild Privilege vs. the Existing Market

The four callings are **standing engines** first and coin engines second. The old market still exists, and which you use is a genuine choice:

- **Stud Contract vs. doing nothing:** it consumes no beast, so it is free income once you own any tamed `generation >= 1` beast — take it every cycle the gate is open. Its size is why the Breeder rewards breeding: the payout follows the **highest** `beastPower` in the menagerie, so one champion progenitor pays more than a pen of weak stock. The only cost is the cycle lock; there is no stock trade-off.
- **Auction Lot vs. `sellSlave` / `tradeSlave`:** the open market (`sellSlave`) pays the plain `slaveValue` appraisal at any time, for any chosen slave, with no per-cycle limit and no standing. The guild lot pays the **same appraisal plus the standing bonus** (rising to `+50%` at standing `100`) and builds `+8` standing — but it picks the **lowest-valued healthy non-active slave** for you, excludes the active slave, consumes the slave, and locks for the cycle. The **`59` DA Market Auction cap** means the guild never turns auction-bought stock into a profit; that stock still pays at most the same `59` as the open market. Reach for the lot to build standing or to clear a low-value captive, and use the open market (or foreign trade for its premium and `+2` Stability) for the rest of the pen.
- **Menagerie Sale vs. `sellBeast` / `tradeBeast`:** the Bazaar (`sellBeast`) pays the base `beastSalePrice` with no standing, requires the active beast to be stood down first, and lets you choose the beast. The guild sale pays **`guildBeastSalePrice`** — the base plus the standing bonus — but only for the **cheapest non-active tamed beast**, never the active one, and locks the calling for the cycle. Vat-grown **clones** never fetch more than **`200` DA** through either path (foreign `tradeBeast` refuses vat-stock outright), so use the guild for the bonus on ordinary surplus and sell clones wherever the cap allows. A beast is also worth more alive than sold if it is your `activePetId`, a breeding parent, or a `beast_venatio` contender.
- **Private Practice vs. leaving the asylum alone:** the consultation is the only calling trade that **improves** its asset — `+12` psyche, no removal, plus the fee — and the fee base rises with the patient's psyche. Treating the lowest-psyche non-enslaved inmate first spreads the healing, and a treated patient's next consultation fee base rises with their improved psyche. It does not protect anyone from the Ludi Asyli, which always takes the **first** inmate; if you intend to stage that show, know which name is first on the roster before you spend the cycle's trade.
- **Spectacles for standing, not for a second purse:** every calling's show is a real, **lethal** arena card, so the risk and the existing settlement belong to the arena, not to the calling. You get `+12` standing only after a successful launch. If the card's existing purse and grade are what you want, the arena's own launch buttons already offer the show; the calling's spectacle is the way to turn a show you would run anyway into standing that raises every future trade's payout.

---

## XI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Calling definitions, constants, offer model, trade & spectacle recording | `src/game/arenaCallings.ts` |
| Calling ids, progress and save types | `src/game/types.ts` (`ArenaCallingId`, `ArenaCallingProgress`, `ArenaCallingsState`, `CampaignState.arenaCallings`) |
| Calling panel, card copy, testids & disabled reasons | `src/components/ArenaCallingsPanel.tsx` |
| Arena wiring, launch paths, mounting beside the season board | `src/App.tsx`, `src/components/PolityView.tsx` |
| Arena card purses, categories & lethal settlement | `src/game/combatEngine.ts`, `docs/arena-breeding-gambling.md` §II.1 |
| Save normalization | `src/game/saveSystem.ts` (`normalizeArenaCallings` mapping) |
| Beast power, sale price & clone cap | `src/game/beastArenaEngine.ts` (`beastPower`), `src/game/beastLabEngine.ts` (`beastSalePrice`, `guildBeastSalePrice`) |
| Slave appraisal & Market Auction resale cap | `src/game/slaveEconomyEngine.ts` (`slaveValue`, `SLAVE_MARKET_RESALE_CAP`) |
| Stage gate (`polity_arena`) | `src/game/actionGating.ts`, `src/game/progressionGuide.ts` |
| Unit verification suites | `src/game/arenaCallings.test.ts`, `src/game/arenaCallingsUi.test.ts`, `src/game/arenaDocParity.test.ts`, `src/game/docParityRegistry.test.ts` |

- See also: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md)
