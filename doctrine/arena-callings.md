# The Eight Callings of the Ludus — Breeder, Slaver, Beastmaster, Psychiatrist, Executioner, Eugenicist, Chemist & Libitinarius

> **Codex Classification:** Volumen 9999 (*Volumen Ultima Initii*) · Volumen XIV (*Anima Imperii*) · The Collegia of the Sand
> **Principium:** *"Octo viae, una harena."* — Eight roads, one sand.
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Patron of the Imperial Box*

![The Amphitheatrum Atlantidis — the sand where the eight callings trade](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

> *Markus Vellus:* "The crowd thinks the Ludus runs on blood. It runs on eight ledgers. The **Breeder** sells tomorrow's bloodline and keeps the beast. The **Slaver** sells the body and writes the name in the guild book. The **Beastmaster** sells the menagerie's surplus and looses what remains. The **Psychiatrist** sells a quieter mind — and then hands that mind back to the sand. The **Executioner** sells the warning of the condemned without spending a head. The **Eugenicist** reads the bloodline and keeps the stock alive. The **Chemist** distils the fire that steadied hands will drink. The **Libitinarius** reads the last rites and lets the marble keep its dead. Each keeps **one trade and one spectacle per calling per cycle**. The rest is arithmetic, rank, and the roar."

---

## I. The Collegia of the Sand — Eight Callings, One Trade and One Spectacle Each Cycle

At **Polity → Arena** (`magistrate`+, after the **Trial of Spirit**), the panel titled **The Eight Callings of the Ludus** (`arena-callings`, under the **Collegia of the Sand** kicker) mounts **full-width below both Arena columns** — a **`lg:col-span-12`** block placed after the 5-column Gladiator Games column and the 7-column Ludus/season column, not inside either column. (The `ArenaSeasonBoard` stays inside the left Arena column; the callings panel is no longer mounted directly under it.) Its subtitle reads **Five Doctrinal Office callings, three guild trades — one trade and one spectacle per calling each cycle**. Eight cards are drawn, one per calling, each previewing exactly one trade deal and one signature spectacle for the current cycle; the cards lay out in one column, or two columns at `xl`.

**Wave 19 — Arena quick nav.** The top of the Arena tab now carries a single jump bar, **`data-testid="arena-quick-nav"`**, labelled **Arena quick nav**, with four buttons — **`arena-quick-nav-tournament`** (**Tournament** → the season board), **`arena-quick-nav-callings`** (**Callings** → this panel), **`arena-quick-nav-offices`** (**Office Practica** → the practice panel) and **`arena-quick-nav-menagerie`** (**Menagerie** → the right-hand Menagerie section, which now carries **`data-testid="arena-menagerie"`**). Each button runs `document.querySelector(`[data-testid="${target}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })`; the bar is display-only — no new state, gate or save field — and the season board, gallery and existing structure are unchanged.

| Calling | Latin | Kind | Trade deal | Signature spectacle | Category | Spectacle subject (Wave 15; first = default) | Purse |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | ---: |
| **Breeder** | *Vivarius* | Guild trade | **Stud Contract** | **Ludi Monstrorum** | `monstrum_match` | living tier-2+ slave | `180 DA` |
| **Slaver** | *Manciparius* | Guild trade | **Auction Lot** | **The Slave Games** | `slave_ludus` | strongest living slave | `80 DA` |
| **Beastmaster** | *Bestiarius* | Guild trade | **Menagerie Sale** | **The Beast Hunt** | `beast_venatio` | active tamed beast (only) | `140 DA` |
| **Psychiatrist** | *Medicus Mentis* | Doctrinal Office — Asylum | **Private Practice** | **Ludi Asyli** | `ludi_asyli` | first asylum inmate | `110 DA` |
| **Executioner** | *Carnifex Imperii* | Doctrinal Office — Amphitheatrum Atlantidis | **Deterrence Fee** | **Supplicium Gallinaceum** | `poultry_spectacle` | inmate > prisoner > Unterkind | `120 DA` |
| **Eugenicist** | *Magister Generis* | Doctrinal Office — Bureau of Heredity | **Pedigree Assay** | **Ludi Monstrorum** | `monstrum_match` | living tier-2+ slave | `180 DA` |
| **Chemist** | *Magister Chemiae* | Doctrinal Office — Collegium Chemicum | **Tincture Batch** | **Ludi Captivorum** | `captivi_arena` | first prisoner | `200 DA` |
| **Libitinarius** | *Undertaker of the Marble* | Doctrinal Office — Office of Burial | **Funeral Rites** | **Ludi Asyli** | `ludi_asyli` | first asylum inmate | `110 DA` |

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

**Wave 16 — Office Practica (the offices' own powers); rebalanced Waves 18, 22 & 24.** The same five offices also carry playable **practica**, and these are **not** the same thing as their callings: callings stay office-flavoured and ungated, while a practice requires **holding the office** (`campaign.currentOfficeId === officeId`, or `'imperator'`) and is limited to **one practice per office per cycle** (`officePractices.lastCycle[officeId] === cycle`). The full-width `office-practices` panel — **Doctrinal Office Practica**, subtitle **Hold the office (or the Imperium) · one practice per office each cycle** — mounts after this callings panel in the Arena tab. Wave 18 makes the panel an accordion with per-office art banners, per-protocol prices, and a **Chancery Audit** strip (SEALED / NOTED / FLAGGED; see [`docs/office-practica.md`](office-practica.md)). The five offices' practices: the **Eugenicist** splices living tier `0–2` slaves into an experimental strain (`60 DA` + `15 energy`; Venator `agility +4`/`might +2`/`health −8`, Oracle `intellect +4`/`resilience +3`/`health −6` + Lucid; Wave 24 makes every splice write its own condition — Legion and Venator **Steady**, Oracle **Lucid** — so a later non-Oracle splice clears a prior Lucid), the **Chemist** doses living slaves or war captives into a psych state (`15 energy`; the first two doses per slave also apply the stat bumps, later doses only shift condition/health; prisoners get `psychState` only), the **Psychiatrist** treats a non-enslaved inmate's psyche for a per-protocol `15 DA`/`5 DA`/`10 DA` (Catharsis serene + ethics `+2`, Aversion devout − ethics `−3`, Conditioning feral − ethics `−2`), the **Executioner** executes — or for Quiet Mercy releases — a prisoner for a ledger outcome (`0`), and the **Libitinarius** consumes a remains record for a funeral outcome (`0`; Grave adds `faith +2`, Study is capped by `aetherCapacity`). The Chemist's and Psychiatrist's `psychState` values feed **`applySubjectPsychologyToEncounter`**, which applies the chosen fighter's lasting state (feral `+15%` attack min `+2` and `−10%` max HP, serene `+8` shield, devout `+15%` max HP min `+2` and `−5%` attack, lucid `+10%` attack and `+4` shield) to living player units in both arena launch paths, **before** `applyArenaCallingBoon` — so the state and a calling rank boon stack on the same show; care (Rehabilitate) returns a patient to steady — Wave 24 makes care once per inmate per cycle (`AsylumInmate.lastCareCycle`) for `+2` Ethical Score and refuses a repeat with `Already received care this cycle.`; the same wave raises the Aether Coil's `infoYield` to `2.0`, cuts the Chemist to `15 energy`, steadies non-Oracle splices and adds the Libitinarius `office-aether-pips` strip. Exact protocols, subject lists, costs, the once-per-cycle gate, the panel and the save field `officePractices`: [`docs/office-practica.md`](office-practica.md) §XIII. **Wave 17:** the same five offices now stand as pickable pavilions in the 3D Imperium (Wave 18 switches their dossiers to new office art); each office dossier's **Open Office Practica** action lands on this Arena tab's panel — see [`docs/office-practica.md`](office-practica.md) §XII.

Every calling shares the same two-action rhythm:

- **Trade** — a side-effect-free preview (`arenaCallingOffer(campaign, id, preferredTradeAssetId?)`) picks the eligible subject by the calling's own rule, names it, and quotes its payout in advance. From Wave 14 the player may choose **any eligible subject** for the trade through the card's subject selector (see §II.1); the calling's old automatic pick is the **default** (first option) when no preference is given, and an invalid/stale preference falls back to it. The deal is executed by `performArenaCallingTrade(campaign, id, preferredTradeAssetId?)`; it **pays once**, **grants `+8` standing**, and **writes `lastTradeCycle`**. Only the Slaver (slave) and Beastmaster (beast) deals consume the offered asset; the Breeder's beast, the Psychiatrist's patient, the Executioner's prisoners, the Eugenicist's slave and the Libitinarius's remains stay on the roster, while the Chemist consumes `20` energy and no asset. Payout and detail reflect the chosen subject and the preference is never saved. Trade and spectacle preferences are **independent** (Wave 15): a trade preference never selects the spectacle fighter; the spectacle has its own `preferredSpectacleAssetId` and selector (§II.2).
- **Spectacle** — the signature show is staged through the **existing arena launch paths** (never an instant roll). From Wave 15 the player may choose **any eligible spectacle subject** through the card's spectacle selector (§II.2); the calling's old automatic pick is the **default** (first option) when no preference is given. The chosen subject is sent strictly to the launch (see §XI): the preview falls back to the first option on an invalid/stale id, but a stale id at launch is rejected and never substituted. Only after the launch is accepted is `recordArenaCallingSpectacle(campaign, id, chosenAssetId)` called: **`+12` standing**, **`lastSpectacleCycle`**, and the spectacle counter, with **no extra calling purse** — the existing arena card's own purse, grade, crowd and death rules apply as before. The panel's `Purse {spectaclePurse} DA · Lethal` badge quotes that existing card purse from `ARENA_CALLING_SPECTACLE_PURSE`.

The panel is wired in `src/components/ArenaCallingsPanel.tsx`; `PolityView` mounts it as `<ArenaCallingsPanel campaign={campaign} onTradeArenaCalling={onTradeArenaCalling} onStageArenaCalling={onStageArenaCalling} />` inside `lg:col-span-12` after both Arena columns, and `App.tsx` supplies `tradeArenaCalling` and `stageArenaCalling`. From Wave 14 the trade callback is `onTradeArenaCalling(id, preferredTradeAssetId?)` — `tradeArenaCalling(id: ArenaCallingId, preferredTradeAssetId?: string)` forwards the selected subject id to `performArenaCallingTrade(campaign, id, preferredTradeAssetId)`. From Wave 15 the spectacle callback is `onStageArenaCalling(id, preferredSpectacleAssetId?)` — `stageArenaCalling(id: ArenaCallingId, preferredSpectacleAssetId?: string)` computes `arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId)` and sends the selected subject through the launch (§II.2, §XI). The calling state is the optional save field `arenaCallings` (see §XIV). Subject choices add **no save change** — they live only in the panel's local `tradeChoices` and `spectacleChoices` maps.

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

## II.1 Choosing the Trade Subject — Wave 14

From Wave 14 the player chooses **which eligible subject** a calling trade uses. The automatic pick of Waves 12–13 remains the **default** (the first option), so a call without a preference behaves exactly as before. **There is no save change**: the choice is transient per-card UI state (`tradeChoices`), the persisted `arenaCallings` record is untouched, and the trade still locks once per cycle.

**Engine helper — `arenaCallingTradeSubjects(campaign, id)`.** Returns the calling's eligible subjects as `ArenaCallingSubjectOption[]`, each `{ id, name, detail }` (`ArenaCallingSubjectOption { id: string; name: string; detail: string }`). The list is ordered exactly as the calling's default pick — the **first option is the default** — and ties break by ascending `id`. `arenaCallingOffer(campaign, id, preferredTradeAssetId?)` and `performArenaCallingTrade(campaign, id, preferredTradeAssetId?)` take an optional trailing **preferred subject id**. The offer uses that subject when its id is in that calling's eligible list; an unknown, foreign-category, consumed or stale id **falls back to the first/default** option. The preference affects the **trade only** — `assetId`, `assetName`, `payout` and `detail` reflect the chosen subject — and never the spectacle offer (the spectacle has its own independent `preferredSpectacleAssetId`, §II.2; the preference never touches `recordArenaCallingSpectacle`). `performArenaCallingTrade` forwards the preference to the offer and consumes/affects **exactly the chosen asset**: Slaver and Beastmaster remove only that one, Psychiatrist heals that one by `+12`, and Executioner/Libitinarius still count the whole roster for their payout but name the chosen record.

| Calling | Eligible trade subjects | Option order (first = default) | `detail` shown in the option |
| :--- | :--- | :--- | :--- |
| **Breeder** | tamed beasts with `generation >= 1` | **highest `beastPower`** first, ties ascending `id` | `generation N · power P` |
| **Beastmaster** | non-active tamed beasts (`id !== activePetId`) | **lowest `beastSalePrice`** first, ties ascending `id` | `N DA` |
| **Slaver** | healthy non-active slaves (`health > 0`, `id !== activeSlaveId`) | **lowest `slaveValue`** first, ties ascending `id` | `appraisal N DA` |
| **Psychiatrist** | non-enslaved asylum inmates (`!enslaved`) | **lowest `psyche`** first, ties ascending `id` | `psyche N` |
| **Executioner** | all prisoners | **roster order** (`prisoners` order) | `war captive` |
| **Eugenicist** | living slaves (`health > 0`) | **highest `geneticTier`**, then **highest `workRate`**, then ascending `id` | `genetic tier N · workRate W` |
| **Libitinarius** | all remains records | **roster order** (`remains` order) | `awaiting the rites` |
| **Chemist** | none — the trade spends `20` energy, not an asset | `[]` (empty list) | — |

The Executioner fee still counts `min(prisoner count, 10)` and the Libitinarius fee still counts `min(remains count, 6)` regardless of which name is chosen; the subject only changes the named asset and the detail copy. The Chemist's trade is unaffected: `arenaCallingTradeSubjects(campaign, 'chemist')` returns `[]` and any preferred id is ignored.

**Selector — `ArenaCallingsPanel.tsx`.** Each card holds a local choice map `tradeChoices` (`Partial<Record<ArenaCallingId, string>>`). It computes `subjects = arenaCallingTradeSubjects(campaign, calling.id)`, then the effective `selectedSubjectId`: the stored preference **only when it is still present in `subjects`** (`subjects.some((subject) => subject.id === preferred)`), otherwise `subjects[0]?.id`. The card previews `arenaCallingOffer(campaign, calling.id, selectedSubjectId)` so payout and detail always match the chosen subject. Only when `subjects.length > 1` does the card render a compact `<select>` above the trade button — with **`data-testid="arena-calling-trade-subject-${offer.id}"`**, **`aria-label="${definition.name} trade subject"`**, `value={selectedSubjectId ?? ''}`, options showing **`{subject.name} — {subject.detail}`** (`<option value={subject.id}>`), and **`disabled={!tradeAvailable}`**; a change writes that card's preferred id (`setTradeChoices`). When there are 0 or 1 subjects — including **Chemist**, which has no subject — **no select renders** and the compact card layout is unchanged. The trade button calls **`onTradeArenaCalling(offer.id, selectedSubjectId)`** (Chemist has no subject, so `selectedSubjectId` is `undefined`), and after a trade consumes the selected asset the offer recalculates; a stale preference left in the map is ignored and the next default takes its place.

**Callback signature.** `onTradeArenaCalling: (id: ArenaCallingId, preferredTradeAssetId?: string) => void` — `PolityView` and `ArenaCallingsPanel` take the optional second argument, and `App.tsx` defines `tradeArenaCalling(id: ArenaCallingId, preferredTradeAssetId?: string)` forwarding it as `performArenaCallingTrade(campaign, id, preferredTradeAssetId)`. Calls with no preference (or `undefined`) keep the old default behaviour. The spectacle side has its own parallel callback and selector, `onStageArenaCalling(id, preferredSpectacleAssetId?)`, in §II.2.

---

## II.2 Choosing the Spectacle Subject — Wave 15

From Wave 15 the player chooses **which eligible subject** stages a calling's spectacle. The automatic pick of Waves 12–14 remains the **default** (the first option), so a call without a preference behaves exactly as before. **There is no new save field and no save change**: the choice is transient per-card UI state (`spectacleChoices`), the persisted `arenaCallings` record is untouched, and the spectacle still locks once per cycle. Trade and spectacle choices are **independent**: `arenaCallingOffer(campaign, id, preferredTradeAssetId?, preferredSpectacleAssetId?)` has separate trailing preferences; an id from the other side is ignored, and a spectacle preference never changes the trade offer (`assetId`, `payout`, `detail` of the trade always follow the trade preference or its default).

**Engine helper — `arenaCallingSpectacleSubjects(campaign, id)`.** Returns the calling's eligible spectacle subjects as `ArenaCallingSubjectOption[]`, each `{ id, name, detail }` (`ArenaCallingSubjectOption { id: string; name: string; detail: string }`), in the launcher's own default order — **the first option is the default** and the order matches the launcher's automatic fallback. `arenaCallingOffer`'s fourth argument `preferredSpectacleAssetId?: string` is applied inside each spectacle branch: an eligible preferred id wins, otherwise the existing default is used. The offer's spectacle `available`, `reason`, `assetId`, `assetName` and `detail` reflect the chosen subject. An unknown, foreign-category, consumed or stale id **falls back to the first/default** option **at preview time only** — see the strict launch rule below. The calling's rank boon depends only on standing, so it is identical whichever subject is chosen. `recordArenaCallingSpectacle(campaign, id, preferredSpectacleAssetId?)` accepts the same chosen-asset preference so the recorded briefing names the staged subject; App passes `offer.spectacle.assetId` (the exact launched subject) and still records only after a successful launch.

| Calling | Eligible spectacle subjects | Option order (first = default) | `detail` shown in the option |
| :--- | :--- | :--- | :--- |
| **Breeder** | living tier-2+ spliced slaves (`health > 0`, `geneticTier >= 2`) | **roster order** (`slaves` order) | `genetic tier N · health H` |
| **Eugenicist** | living tier-2+ spliced slaves (`health > 0`, `geneticTier >= 2`) | **roster order** (`slaves` order) | `genetic tier N · health H` |
| **Slaver** | living slaves (`health > 0`; the active slave is allowed) | **highest `combatLevel`** (missing reads `1`), then **highest `health`**, then ascending `id` | `combat level N · health H` |
| **Psychiatrist** | **all** asylum inmates (the `enslaved` flag does not exclude) | **roster order** (`asylumInmates` order) | `psyche P · <psych-state label>` (Wave 26) |
| **Libitinarius** | **all** asylum inmates | **roster order** (`asylumInmates` order) | `psyche P` |
| **Executioner** | all condemned in the launcher's precedence: asylum inmates, then prisoners, then Unterkind | **asylum inmates in roster order → prisoners in roster order → Unterkind in roster order** | `asylum inmate` / `war captive` / `Unterkind` |
| **Chemist** | all prisoners | **roster order** (`prisoners` order) | `war captive` |
| **Beastmaster** | the **active tamed beast** only | **0 or 1 option** (`[]` when there is none) | `active beast` |

`health` is the non-negative finite value the engine displays (`finiteNonNegative`); the genetic tier is floored to a non-negative integer and a missing `combatLevel` reads `1`, exactly as the option details print. The helper's order differs deliberately from the trade helper for Psychiatrist/Libitinarius (spectacles use **all inmates in roster order**, the trade lists non-enslaved inmates lowest-psyche first) and for Executioner/Chemist (spectacles use the condemned precedence / prisoners, and the Chemist's trade has no subject at all).

**Wave 26 — the Psychiatrist selector prints the arena condition.** The Psychiatrist's Ludi Asyli option detail is **`psyche P · <label>`**, where the label comes from **`psychStateLabel(stateOf(campaign, p.id))`** — `stateOf` and `psychStateLabel` are imported from `officePractices.ts`, and `stateOf` resolves the **effective arena state** by subject id: a slave with that id wins; for an **enslaved** asylum inmate it follows the **`slave_asylum_<id>`** twin when that twin carries a `psychState` (the condition enslavement moved there), falling back to the inmate's own field; absent or invalid states read `Steady — no arena effect`. So an enslaved inmate whose own record was cleared to `steady` but whose `slave_asylum_<id>` twin is `feral` prints `psyche P · Feral — +15% attack (min +2), −10% max HP`, never the stale `Steady`. The other four labels are `Feral — +15% attack (min +2), −10% max HP`, `Serene — +8 shield`, `Devout — +15% max HP (min +2), +4 shield, −5% attack` and `Lucid — +10% attack, +4 shield`. Examples: `psyche 70 · Steady — no arena effect`, `psyche 42 · Serene — +8 shield`, `psyche 12 · Feral — +15% attack (min +2), −10% max HP`. The **Libitinarius** shares the asylum roster and order but keeps the bare **`psyche P`**. (The **Psychiatrist's own office practice** roster is a separate, non-enslaved list that prints `Psyche P · <label>` in `docs/office-practica.md` §IV; it is not this calling selector.) Eligibility, **roster order** (`asylumInmates` order; the `enslaved` flag still does not exclude), selection, the fourth-argument fallback, launches, boons, purses and saves are unchanged — the label is display-only. **Wave 29 — the office card previews the same condition's statline.** Before staging Ludi Asyli, the Psychiatrist's own practice card in Polity → Arena prints the live `office-psych-arena-preview` for the selected inmate from `stateOf(campaign, selectedSubject.id)` and the shared Ludi Asyli base (`LUDI_ASYLI_FIGHTER_BASE`) via `previewPsychArenaStats` — the same effective state this selector prints. It is display-only: the calling's eligibility, selection, launch, boons, purse and saves are unchanged; exact contract in [`docs/office-practica.md`](office-practica.md) §XV.

**Selector — `ArenaCallingsPanel.tsx`.** Next to the Wave 14 `tradeChoices` map the panel holds a parallel local `spectacleChoices` (`Partial<Record<ArenaCallingId, string>>`). For each calling it computes `spectacleSubjects = arenaCallingSpectacleSubjects(campaign, calling.id)` and the effective `selectedSpectacleId`: the stored preference **only while it is still present in `spectacleSubjects`** (`spectacleSubjects.some((subject) => subject.id === preferredSpectacle)`), otherwise `spectacleSubjects[0]?.id`. The card previews `arenaCallingOffer(campaign, calling.id, selectedSubjectId, selectedSpectacleId)` so the spectacle detail, asset and availability reflect both chosen subjects. Only when `spectacleSubjects.length > 1` does the spectacle box render, above its button, a compact `<select>` with **`data-testid="arena-calling-spectacle-subject-${offer.id}"`**, **`aria-label="${definition.name} spectacle subject"`**, the label text **`Choose spectacle subject`**, `value={selectedSpectacleId ?? ''}`, options showing **`{subject.name} — {subject.detail}`** (`<option value={subject.id}>`), and **`disabled={!spectacleAvailable}`**; a change writes that card's preferred id (`setSpectacleChoices`). With 0 or 1 subjects — **Beastmaster** (usually none, at most the one active beast), a single eligible prisoner/inmate/slave, etc. — **no select renders** and the compact card layout is unchanged. The spectacle button calls **`onStageArenaCalling(offer.id, selectedSpectacleId)`**; the preview detail, purse and boon reflect the chosen fighter (the boon amount still depends only on standing). A stale preference left behind after a launch consumes or changes the roster is ignored at preview and the next default takes its place.

**Callback signature.** `onStageArenaCalling: (id: ArenaCallingId, preferredSpectacleAssetId?: string) => void` — `PolityView` and `ArenaCallingsPanel` take the optional second argument, and `App.tsx` defines `stageArenaCalling(id: ArenaCallingId, preferredSpectacleAssetId?: string)`, which computes `arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId)` and passes `offer.spectacle.assetId` to the launches (§XI). Calls with no preference (or `undefined`) keep the old default behaviour.

**Preview fallback vs strict launch.** The fallback to the first option happens only when building the **offer/preview**. The launch itself is strict: `launchSpectatorBout(category, calling?, subjectId?)` accepts a third optional `subjectId`, and if an id is supplied but is not eligible for that category, App shows the no-fighter toast, returns `false` and **never substitutes another fighter** — the spectacle remains available and no standing is recorded. `stageArenaCalling` feeds it `offer.spectacle.assetId`, so a still-eligible chosen subject is passed exactly. See §XI for the per-category lookup and the own-fighter branches.

---

## III. Breeder — *Vivarius*

> "Sells tomorrow's bloodlines and sends the spliced progeny to the sand."

### Stud Contract — the trade

- **Eligibility:** a `tamed` beast with `generation >= 1` (a bred beast; a wild `generation 0` beast is never eligible, however strong). The active pet is **not** excluded — the stud contract does not call the beast to the sand.
- **Selection:** the eligible beast with the **highest `beastPower(beast)`**; ties break by ascending `id`. `beastPower` is the standard arena rating `round(attack × 2 + maxHp / 4 + armor × 2 + loyalty / 5)`. From Wave 14 this is the **default** (first option in `arenaCallingTradeSubjects`); any eligible bred beast may be chosen via the subject selector (§II.1), and a preferred id overrides the default only if that beast is eligible.
- **Payout:** base **`20 + beastPower(beast)`** (`ARENA_CALLING_BREEDER_STUD_BASE = 20`), then the standing formula of §II. The offer's `payout` is the final amount.
- **Effect:** the coin is added and the beast **stays** — the Stud Contract never removes a pet, changes its stats, or touches `activePetId`. The card's detail reads `Stud rights for <name>; the beast stays with you.` The trade locks for the cycle and adds `+8` standing, as for every calling.
- **Missing stock copy:** `A tamed beast of generation 1+ is needed.`

### Ludi Monstrorum — the spectacle

- **Eligibility:** every **living tier-2+ spliced slave** (`health > 0` and `geneticTier >= 2`), listed by `arenaCallingSpectacleSubjects` in **roster order**. The **first option is the default** — the first such slave was what Waves 12–14 auto-selected. From Wave 15 the subject selector (§II.2) lists them all with detail `genetic tier N · health H`; a preferred id in that list wins, otherwise the first is used. `launchSpectatorBout('monstrum_match', id)` (no third argument) keeps that same default look-up.
- **Launch:** the existing **Ludi Monstrorum** card, category **`monstrum_match`**, through `launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId)` — the chosen slave is passed as the strict third `subjectId` and is the one loosed against the chimeric arena horror. It is the lethal ridicule card from the arena guide. Existing card purse `180 DA`.
- **Missing stock copy:** `A living tier-2+ spliced slave is needed.`

---

## IV. Slaver — *Manciparius*

> "Auctioneer of the chain and purveyor of bodies for the games."

### Auction Lot — the trade

- **Eligibility:** a **healthy, non-active** slave — `health > 0` and `id !== activeSlaveId`. The person on duty (`activeSlaveId`) is never put under the hammer.
- **Selection:** the **lowest-valued** eligible slave by **`slaveValue(slave)`** (appraisal `60 + round(workRate / 5) + round(health / 5)` in term-wise rounding); ties break by ascending `id`. This is the **default**; from Wave 14 any healthy non-active slave may be chosen via the subject selector (§II.1), the option detail reading `appraisal N DA`.
- **Payout:** the offer's base is `slaveValue(slave)`. The guild pays `base + round(base × standing / 200)` — equivalently the standing formula of §II with that base. For **`origin === 'Market Auction'`** stock the final amount is then capped at **`SLAVE_MARKET_RESALE_CAP` = `59` DA**, so the Slaver's standing bonus can never lift auction-bought stock above the auction house's resale cap. Raid/transfer captives have no such cap.
- **Effect:** the slave **leaves the roster**; the coin is added; `+8` standing; the trade locks for the cycle. The detail is `Auction <name>; the slave leaves your roster.`
- **Missing stock copy:** `A healthy non-active slave is needed.`

### The Slave Games — the spectacle

- **Eligibility and selection:** every **living slave** (`health > 0`), sorted by **highest `combatLevel`** (missing value treated as `1`), then **highest `health`**, then ascending `id` (ties); the first — the **strongest living slave** — is the default. Unlike the trade, the spectacle may take the active slave; only `health > 0` matters. From Wave 15 the subject selector (§II.2) lists all of them with detail `combat level N · health H`; a preferred id in that list wins, otherwise the strongest is the default.
- **Launch:** the existing **The Slave Games** card, category **`slave_ludus`**, through `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)` — the chosen slave (`offer.spectacle.assetId`, reflecting the selected spectacle subject) faces the Murmillo Champion. It is a lethal own-fighter card. Existing card purse `80 DA`.
- **Missing stock copy:** `A living slave is needed.`

---

## V. Beastmaster — *Bestiarius*

> "Tames, trains and brokers the menagerie — then looses it on the sand."

### Menagerie Sale — the trade

- **Eligibility:** a **non-active tamed beast** — `tamed === true` and `id !== activePetId`. The beast currently sent to the sand (`activePetId`) is protected from sale.
- **Selection:** the **cheapest** eligible beast by **`beastSalePrice(beast)`**; ties break by ascending `id`. `beastSalePrice` is `round(costDinarii × 0.8 + beastPowerOf(beast) × 2 + (mutations?.length ?? 0) × 40)`, capped at the vat-stock resale cap of **`200` DA** for `cloneOf` beasts. This is the **default**; from Wave 14 any non-active tamed beast may be chosen via the subject selector (§II.1), the option detail reading `N DA`.
- **Payout:** `guildBeastSalePrice(beast, standing)` — `beastSalePrice` plus the standing bonus `round(base × standing / 200)` (standing clamped `0–100`); for a **clone** (`cloneOf`) the final amount is capped at the **clone resale cap of `200` DA**. Equivalently: `base + round(base × standing / 200)`, then `min(200, …)` for a clone. This is the formula of §II applied to the beast's sale price, with the provenance cap intact.
- **Effect:** the beast **leaves the roster**; the coin is added; `+8` standing; the trade locks for the cycle. The detail is `Sell <name> to a foreign menagerie; the beast leaves your roster.`
- **Missing stock copy:** `A non-active tamed beast is needed.`

### The Beast Hunt — the spectacle

- **Eligibility:** the **active tamed beast** — `id === activePetId` and `tamed === true` — is the only subject. `arenaCallingSpectacleSubjects(campaign, 'beastmaster')` returns **0 or 1** option (the active beast, detail `active beast`); any preferred spectacle id is ignored, because the launcher re-reads the active tamed pet. With 0/1 options **no spectacle selector renders** (§II.2).
- **Launch:** the existing **The Beast Hunt** card, category **`beast_venatio`**, through `launchOwnFighterBout('beast_venatio', undefined, id)`; the engine re-reads the active tamed pet. It is a lethal own-fighter card: your active beast faces the wild beasts of the sand. Existing card purse `140 DA`.
- **Missing stock copy:** `An active tamed beast is needed.`

---

## VI. Psychiatrist — *Medicus Mentis*

> "Keeps the asylum, sells sound minds and stages the broken for the mob."

*Doctrinal Office calling: Psychiatrist (Medicus Mentis, Asylum).*

### Private Practice — the trade

- **Eligibility:** a **non-enslaved asylum inmate** (`!enslaved`).
- **Selection:** the inmate with the **lowest `psyche`**; ties break by ascending `id`. This is the **default**; from Wave 14 any non-enslaved inmate may be chosen via the subject selector (§II.1), the option detail reading `psyche N`, and the chosen patient is the one healed.
- **Payout:** base **`25`** (`ARENA_CALLING_PSYCH_BASE = 25`), then the standing formula of §II. **Wave 79 (W2-PSYCH-03):** the fee is now **neutral in psyche** — before this it was `25 + floor(max(0, psyche) / 4)`, so a *healthier* patient billed more and every healing raised the next invoice. Recovery no longer changes the consulting fee.
- **Effect:** the patient is **not removed** — the consultation **heals `+12` psyche** (`ARENA_CALLING_PSYCH_HEAL = 12`), clamped to **`0–100`**; the coin is added; `+8` standing; the trade locks for the cycle. The healed inmate's higher psyche **no longer changes the fee** (Wave 79); the lowest-psyche rule still moves on to the next most distressed eligible inmate first. The detail reads `Treat <name>: psyche +12, consulting fee paid by the asylum.`
- **Missing stock copy:** `An asylum inmate is needed for a consultation.`

### Ludi Asyli — the spectacle

- **Eligibility and selection:** **all asylum inmates**, regardless of the `enslaved` flag, listed in **roster order** by `arenaCallingSpectacleSubjects` with detail **`psyche P · <psych-state label>`** since Wave 26 — the effective arena state from `psychStateLabel(stateOf(campaign, p.id))`, so an enslaved inmate shows its `slave_asylum_<id>` twin's state and absent/invalid states read steady; the **first inmate** (`asylumInmates[0]`) is the default. From Wave 15 the subject selector (§II.2) lists every inmate; a preferred id in that list wins, otherwise the first is used.
- **Launch:** the existing **Ludi Asyli** card, category **`ludi_asyli`**, through `launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId)`; the chosen inmate faces the starved wolves and the retiarius. It is lethal. Existing card purse `110 DA`.
- **Missing stock copy:** `An asylum inmate is needed for the Asylum Games.`

---

## VII. Executioner — *Carnifex Imperii*

> "Turns the condemned into public examples and the amphitheatre into a warning."

*Doctrinal Office calling: Executioner (Carnifex Imperii, Amphitheatrum Atlantidis).*

### Deterrence Fee — the trade

- **Eligibility:** **at least one war captive under your seal** — `prisoners.length > 0`. The **first prisoner** (`prisoners[0]`) is the default named asset. From Wave 14 the subject selector (§II.1) lists **all prisoners in roster order** (`detail: 'war captive'`); choosing another only changes the named asset and detail — the payout still counts the whole roster (`min(prisoner count, 10)`).
- **Payout:** base **`25 + 5 × min(prisoner count, 10)`** — `ARENA_CALLING_EXECUTIONER_BASE = 25`, `ARENA_CALLING_EXECUTIONER_PER_PRISONER = 5`, `ARENA_CALLING_EXECUTIONER_MAX_PRISONERS = 10` — then the standing formula of §II (standing-scaled). The whole prisoner count is counted, not just the named first prisoner.
- **Effect:** **no prisoner is consumed** — every prisoner stays under your seal. The coin is added; `+8` standing; the trade locks for the cycle. The detail reads `Sell the deterrence of <name> and the condemned under your seal (<n> counted); no prisoner is consumed.`
- **Missing stock copy:** `A war captive under your seal is needed.`

### Supplicium Gallinaceum — the spectacle

- **Eligibility and precedence:** every condemned asset is eligible in the launcher's precedence order: **asylum inmates** (`detail: 'asylum inmate'`), then **prisoners** (`war captive`), then **Unterkind** (`Unterkind`), each in roster order. `arenaCallingSpectacleSubjects` returns that full list; its first — `asylumInmates[0]` → else `prisoners[0]` → else `unterkind[0]` — is the default, exactly matching `launchSpectatorBout('poultry_spectacle')` with no subject. From Wave 15 the subject selector (§II.2) lets any of them be chosen (for example a prisoner even when inmates exist), and the launch uses that subject's own `fighter.kind` (asylum/prisoner/Unterkind) strictly.
- **Launch:** the existing poultry spectacle card, category **`poultry_spectacle`**, through `launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId)`; the chosen condemned is handed to the roosters. It is lethal. Existing card purse **`120 DA`**.
- **Missing stock copy:** `Someone condemned — an asylum inmate, captive or Unterkind — is needed.`

---

## VIII. Eugenicist — *Magister Generis*

> "Reads the bloodline, grades the stock and refines the chosen for the sand."

*Doctrinal Office calling: Eugenicist (Magister Generis, Bureau of Heredity).*

### Pedigree Assay — the trade

- **Eligibility:** a **living slave** — `health > 0`.
- **Selection:** the slave with the **highest `geneticTier`**, then the **highest `workRate`**, then ascending `id`. This is the **default**; from Wave 14 any living slave may be chosen via the subject selector (§II.1), the option detail reading `genetic tier N · workRate W`.
- **Payout:** base **`20 + 10 × geneticTier + floor(workRate / 10)`** — `ARENA_CALLING_EUGENICIST_BASE = 20`, `ARENA_CALLING_EUGENICIST_PER_TIER = 10` — then the standing formula of §II.
- **Effect:** the slave **stays** — the assay never removes, alters or sells the slave. The coin is added; `+8` standing; the trade locks for the cycle. The detail reads `Assay <name>'s pedigree (genetic tier <tier>); the slave stays on your roster.`
- **Missing stock copy:** `A living slave is needed for the pedigree assay.`

### Ludi Monstrorum — the spectacle

- **Eligibility:** every **living tier-2+ spliced slave** (`health > 0` and `geneticTier >= 2`) in **roster order**; the first is the default. From Wave 15 the subject selector (§II.2) lists all of them with detail `genetic tier N · health H`; a preferred id in that list wins, otherwise the first is used.
- **Launch:** the existing **Ludi Monstrorum** card, category **`monstrum_match`**, through `launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId)`; the chosen perfected specimen is presented against the chimeric horror. It is lethal. Existing card purse **`180 DA`**. The category is the same one the Breeder's Ludi Monstrorum uses.
- **Missing stock copy:** `A living tier-2+ spliced slave is needed.`

---

## IX. Chemist — *Magister Chemiae*

> "Sells the tincture that steadies a hand or lights a fire under the condemned."

*Doctrinal Office calling: Chemist (Magister Chemiae, Collegium Chemicum).*

### Tincture Batch — the trade

- **Eligibility:** **`energyStockpile >= 20`** (a finite, non-negative stockpile — fractional hoard-decay energy is kept, never floored; `ARENA_CALLING_CHEMIST_ENERGY = 20`). The deduction subtracts exactly `20` from the real value. **No subject:** `arenaCallingTradeSubjects(campaign, 'chemist')` returns `[]`, any preferred id is ignored, and the card renders no selector (§II.1).
- **Payout:** base **`35`** (`ARENA_CALLING_CHEMIST_BASE = 35`), then the standing formula of §II.
- **Effect:** **consumes exactly `20` energy** and **no asset**; the coin is added; `+8` standing; the trade locks for the cycle. The detail reads `Distil a tincture batch from 20 energy; the energy is consumed.`
- **Missing stock copy:** `20 energy is needed for the alembic.`

### Ludi Captivorum — the spectacle

- **Eligibility and selection:** **all prisoners** in **roster order**, detail `war captive`; the **first prisoner** (`prisoners[0]`) is the default. From Wave 15 the subject selector (§II.2) lists every prisoner; a preferred id in that list wins, otherwise the first is used.
- **Launch:** the existing **Ludi Captivorum** card, category **`captivi_arena`**, through `launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId)`; the chosen dosed prisoner is sent into the games. It is lethal. Existing card purse **`200 DA`**.
- **Missing stock copy:** `A war captive is needed for the dosed games.`

---

## X. Libitinarius — *Undertaker of the Marble*

> "Reads the last rites for the fallen and takes the grave's due before the sand drinks."

*Doctrinal Office calling: Libitinarius (Undertaker of the Marble, Office of Burial).*

### Funeral Rites — the trade

- **Eligibility:** **at least one remains record** — `remains.length > 0`. The **first** record (`remains[0]`) is the default named asset. From Wave 14 the subject selector (§II.1) lists **all remains in roster order** (`detail: 'awaiting the rites'`); choosing another only changes the named asset and detail — the payout still counts the whole roster (`min(remains count, 6)`).
- **Payout:** base **`30 + 5 × min(remains count, 6)`** — `ARENA_CALLING_LIBITINARIUS_BASE = 30`, `ARENA_CALLING_LIBITINARIUS_PER_REMAIN = 5`, `ARENA_CALLING_LIBITINARIUS_MAX_REMAINS = 6` — then the standing formula of §II.
- **Effect:** **no body is consumed** — the remains stay. The coin is added; `+8` standing; the trade locks for the cycle. The detail reads `Read the last rites over <name> and the unquiet dead (<n> counted); the bodies remain yours to bury.`
- **Missing stock copy:** `A body awaiting the rites is needed.`

### Ludi Asyli — the spectacle

- **Eligibility and selection:** **all asylum inmates** in **roster order**, detail **`psyche P`** (Libitinarius is unchanged by Wave 26 and does not print the psych-state suffix); the first (`asylumInmates[0]`) is the default — the same subject list, default asset and show category the Psychiatrist's Ludi Asyli uses (the Psychiatrist's own list adds ` · <psych-state label>` since Wave 26). From Wave 15 the subject selector (§II.2) lists every inmate; a preferred id in that list wins, otherwise the first is used.
- **Launch:** the existing **Ludi Asyli** card, category **`ludi_asyli`**, through `launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId)`; the chosen inmate is led out with the Libitinarius at the graveside. It is lethal. Existing card purse **`110 DA`**.
- **Missing stock copy:** `An asylum inmate is needed for the Asylum Games.`

---

## XI. Where the Shows Land — the Existing Arena Categories

A calling's spectacle does not invent a new combat engine or a new purse. It maps onto a card the Amphitheatrum already knows, with that card's existing purse and settlement. **`ARENA_CALLING_SPECTACLE_PURSE` includes all eight** and mirrors the arena's `BOUT_PURSES`:

| Calling | Spectacle | Category | Launch path (Wave 15) | Default subject (first selector option) | Existing card purse |
| :--- | :--- | :--- | :--- | :--- | ---: |
| Breeder | Ludi Monstrorum | `monstrum_match` | `launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId)` | first living tier-2+ spliced slave (roster order) | `180 DA` |
| Slaver | The Slave Games | `slave_ludus` | `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)` | strongest living slave | `80 DA` |
| Beastmaster | The Beast Hunt | `beast_venatio` | `launchOwnFighterBout('beast_venatio', undefined, id)` | active tamed beast (only option) | `140 DA` |
| Psychiatrist | Ludi Asyli | `ludi_asyli` | `launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId)` | first asylum inmate | `110 DA` |
| Executioner | Supplicium Gallinaceum | `poultry_spectacle` | `launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId)` | asylumInmates[0] > prisoners[0] > unterkind[0] | `120 DA` |
| Eugenicist | Ludi Monstrorum | `monstrum_match` | `launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId)` | first living tier-2+ spliced slave (roster order) | `180 DA` |
| Chemist | Ludi Captivorum | `captivi_arena` | `launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId)` | first prisoner | `200 DA` |
| Libitinarius | Ludi Asyli | `ludi_asyli` | `launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId)` | first asylum inmate | `110 DA` |

The spectator shows enter through `launchSpectatorBout` and the own-fighter shows through `launchOwnFighterBout`. These are the same lethal shows (and the same ordinary card rewards, crowd, grade and death tolls) documented in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.1. From Wave 13 `stageArenaCalling` also passes the calling `id` as the trailing launch argument, so the rank boon of §XIII applies to its targets before the show starts. The calling layer otherwise only gates the launch and records **standing**: `recordArenaCallingSpectacle` adds `+12` standing and nothing to the treasury, and the App calls it **only after the launch callback returns `true`** (`if (!launched) return;`, then `if (recorded.ok) setCampaign(recorded.state);`). If the launch is rejected (no fighter, stage gate, etc.) no standing is recorded and the spectacle stays available for that cycle. The calling does not remove the asset — the existing arena settlement handles any death and roster removal.

**Wave 15 launch wiring.** `stageArenaCalling(id, preferredSpectacleAssetId?)` computes `arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId)` and passes `offer.spectacle.assetId` as the third argument to the six spectator branches (`breeder`, `psychiatrist`, `executioner`, `eugenicist`, `chemist`, `libitinarius`); Slaver keeps passing its chosen asset as `fighterId` to `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)`; Beastmaster keeps the active-beast branch. `launchSpectatorBout(category, calling?, subjectId?)` now has a third optional **strict** `subjectId`: for `poultry_spectacle` App finds the selected id across asylum inmates, then prisoners, then Unterkind and builds the matching `fighter.kind`; for `captivi_arena` it takes the selected prisoner; for `monstrum_match` the selected living tier-2+ spliced slave; for `ludi_asyli` the selected asylum inmate. If a `subjectId` is provided but not eligible for that category, App shows its no-fighter toast and returns `false` — **no fighter is substituted** — and no calling standing is recorded. Other category branches (and non-calling callers, which pass no subject) ignore the optional subject. The preview's fallback to the first option never carries into the launch: the panel always sends its effective, currently eligible id.

---

## XII. The Panel, Copy & Disabled Reasons

`ArenaCallingsPanel.tsx` renders the section **`data-testid="arena-callings"`** with the kicker `Collegia of the Sand`, the title **The Eight Callings of the Ludus**, and the subtitle **Five Doctrinal Office callings, three guild trades — one trade and one spectacle per calling each cycle**. The card grid is **`grid-cols-1 gap-2 xl:grid-cols-2`** (one column on narrow screens, two at `xl`); the panel is mounted in **`lg:col-span-12`** after both Arena columns, full width below them. Each of the **eight calling cards** is an `<article>` carrying **`data-calling`** (`breeder`, `slaver`, `beastmaster`, `psychiatrist`, `executioner`, `eugenicist`, `chemist`, `libitinarius`), **`data-standing`** (the clamped standing), and **`data-office={definition.officeId ?? 'free'}`** (the office id for the five Doctrinal Office callings, `free` for the three guild trades). The **always-visible** card header shows the Latin name, name, an optional **Doctrinal Office** label and the rank badge; below the header the blurb, `Standing <n>/100` progress meter, the next-rank threshold (or "· highest rank"), the lifetime trade/spectacle counts and the two status chips stay visible even when the card is collapsed.

**Wave 19 — the card accordion.** The long introduction is now a **default-closed** `<details data-testid="arena-callings-about">` whose `<summary>` reads **How the Eight Callings work**; its explanatory paragraph is not visible until the player opens it. Each card's header is a `<button type="button" data-testid={`arena-calling-toggle-${id}`}>` with **`aria-expanded={isExpanded}`** and **`aria-controls={`arena-calling-body-${id}`}`**. Local state is **`const [chosenCalling, setChosenCalling] = useState<ArenaCallingId | null | undefined>(undefined);`**; the initial **`defaultExpandedId`** is the first calling (in `ARENA_CALLINGS` order) with any available trade **or** spectacle, falling back to **`offers[0].offer.id`** (the Breeder) when all are locked, and **`const expandedId = chosenCalling === undefined ? defaultExpandedId : chosenCalling;`**. Only one card is open at a time: the first click on any header sets that card as `chosenCalling`; clicking the already-open header sets **`null`**, closing every card. The action grid (trade/spectacle boxes, subject selectors, buttons, boon line and reasons) is wrapped in **`id={`arena-calling-body-${id}`} hidden={!isExpanded}`** — it stays **mounted** in the DOM with all its previous testids, merely hidden while collapsed. The two status chips on the always-visible card are **`Trade ready · +<payout> DA`** or **`Trade locked`**, and **`Spectacle ready`** or **`Spectacle locked`**; they summarize availability without opening the card. The accordion is local UI state only: no save field, engine rule or standing value changes.

Per card (inside the accordion body):

- The trade box is headed **`Trade · {trade.title}`**, shows `+<payout> DA` when a payout is quoted, the offer's detail line, and a button **`data-testid="arena-calling-trade-${id}"`** labelled **`Trade · +<payout> DA`** when available or **`Trade unavailable`** when not; the button is **`disabled={!tradeAvailable}`** and its click handler starts with **`if (!tradeAvailable) return;`** before calling **`onTradeArenaCalling(offer.id, selectedSubjectId)`** (the selected subject id; `undefined` for Chemist, which has no subject).
- **Trade subject selector (Wave 14).** Only when `subjects.length > 1` the trade box renders, above the button, a compact `<select>` with **`data-testid="arena-calling-trade-subject-${offer.id}"`**, **`aria-label="${definition.name} trade subject"`**, `value={selectedSubjectId ?? ''}`, `disabled={!tradeAvailable}`, and `<option value={subject.id}>{subject.name} — {subject.detail}</option>` for every subject in `arenaCallingTradeSubjects(campaign, calling.id)` order (first = default). A change stores that card's preferred id in the local `tradeChoices` map. Zero or one subject (including **Chemist**) renders **no select**. The effective `selectedSubjectId` is the stored preference only when still in `subjects`, otherwise `subjects[0]?.id`; the offer is computed with both choices (`arenaCallingOffer(campaign, calling.id, selectedSubjectId, selectedSpectacleId)`), and a stale preference after the chosen asset is consumed falls back to the next default. The subject rules and order table are in §II.1.
- The spectacle box is headed **`Spectacle · {spectacle.title}`**, with a right-aligned **`Purse {spectaclePurse} DA · Lethal`** warning (the purse comes from `ARENA_CALLING_SPECTACLE_PURSE`, which mirrors the existing card purses for all eight callings), the detail line, the **rank boon line** of §XIII, and a button **`data-testid="arena-calling-spectacle-${id}"`** labelled **`Stage Spectacle`** or **`Spectacle unavailable`**; it is **`disabled={!spectacleAvailable}`** and its handler starts with **`if (!spectacleAvailable) return;`** before calling **`onStageArenaCalling(offer.id, selectedSpectacleId)`**.
- **Spectacle subject selector (Wave 15).** Only when `spectacleSubjects.length > 1` the spectacle box renders, above the button, a compact `<select>` with **`data-testid="arena-calling-spectacle-subject-${offer.id}"`**, **`aria-label="${definition.name} spectacle subject"`**, the label text **`Choose spectacle subject`**, `value={selectedSpectacleId ?? ''}`, `disabled={!spectacleAvailable}`, and `<option value={subject.id}>{subject.name} — {subject.detail}</option>` for every subject in `arenaCallingSpectacleSubjects(campaign, calling.id)` order (first = default). A change stores that card's preferred id in the local `spectacleChoices` map. Zero or one subject (e.g. **Beastmaster** with its one active beast or none, a single prisoner/inmate) renders **no select**. The effective `selectedSpectacleId` is the stored preference only while still in `spectacleSubjects` (`spectacleSubjects.some((subject) => subject.id === preferredSpectacle)`), otherwise `spectacleSubjects[0]?.id`; the offer is computed with it, and a stale preference after the chosen fighter is gone falls back to the next default at preview. The subject rules and order table are in §II.2.
- Under the spectacle detail, the boon line is **`data-testid="arena-calling-boon-${offer.id}"`** with **`data-boon-tier={boon.tier}`** and the text `<strong>{boon.label}</strong> — {boon.detail}`. It is **shown while the card is expanded**, including tier `0`, where it is the unlock hint; at tier `> 0` it is tinted gold. The exact boon rules are in §XIII.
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

`App.tsx` extends both launch callbacks with an optional trailing calling argument; from Wave 15 `launchSpectatorBout` also takes an optional trailing strict subject id: `launchSpectatorBout(category, calling?, subjectId?)` and `launchOwnFighterBout(category, fighterId?, calling?)`. In each, immediately after `createCombatEncounter(...)` produces the encounter, a provided calling is applied (`if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling);`) before `startArenaShow` receives the combat. `stageArenaCalling(id, preferredSpectacleAssetId?)` computes `arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId)` and passes the offer's chosen subject and the calling id for all eight:

- breeder → `launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId)`
- psychiatrist → `launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId)`
- executioner → `launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId)`
- eugenicist → `launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId)`
- chemist → `launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId)`
- libitinarius → `launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId)`
- beastmaster → `launchOwnFighterBout('beast_venatio', undefined, id)`
- slaver → `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)`

The subject id is **strict** only for the spectator categories listed in §XI (poultry finds the id in asylum inmates → prisoners → Unterkind; captivi the prisoner; monstrum the living tier-2+ slave; ludi the asylum inmate). A supplied id that is no longer eligible makes `launchSpectatorBout` show the no-fighter toast and return `false` without substituting another fighter, so standing is not recorded. A provided calling still applies the same rank boon regardless of which eligible subject was chosen — the boon amount depends on standing only.

Normal arena buttons pass no calling, so their encounters keep the unchanged stats.

### Panel copy

Under the spectacle detail line, `ArenaCallingsPanel.tsx` renders the boon as **`data-testid="arena-calling-boon-${offer.id}"`** with **`data-boon-tier={boon.tier}`** and the text `<strong>{boon.label}</strong> — {boon.detail}`. It is **shown while the card is expanded** (the accordion body is mounted but `hidden` when collapsed), including tier `0`, where it is the **unlock hint**. The spectacle button's `title` includes the boon as well — the detail plus `Purse {spectaclePurse} DA. Lethal card. {boon.label}: {boon.detail}` when available; the existing `Purse {n} DA · Lethal` badge, buttons and disabled reasons are unchanged.

---

## XIV. Save Compatibility — the optional `arenaCallings` field

`CampaignState.arenaCallings` is optional (`ArenaCallingsState = Partial<Record<ArenaCallingId, ArenaCallingProgress>>`). Each record is `{ standing, trades, spectacles, lastTradeCycle?, lastSpectacleCycle? }`.

- **Normalization on load:** `saveSystem.ts` registers `arenaCallings: (value) => normalizeArenaCallings(value)`. `normalizeArenaCallings` is total: non-objects become `{}`; only the eight known ids survive (**unknown calling ids are dropped**); each record's **standing is clamped to `0–100`**, counters to non-negative integers, and the optional cycle stamps to non-negative integers only when finite; garbage fields are ignored. It is idempotent.
- **Legacy and absent field:** **legacy saves load with an empty map `{}`** — no migration step, no seeded records; `arenaCallingProgressOf(campaign, id)` reads a missing record as standing `0`, trades `0`, spectacles `0`, so every calling starts at **Apprentice** and its lock is open.
- **Offer-time tolerance:** `arenaCallingProgressOf` re-clamps the raw record (standing `0–100`, non-negative integer counters, finite non-negative cycle stamps), so even an unsanitised in-memory record cannot produce a negative payout or a lock from a corrupt cycle. `createInitialCampaign` does not seed `arenaCallings`; a calling record first appears when that calling trades or stages a spectacle.
- **No new save fields for office callings or boons:** the same optional `arenaCallings` record carries all eight callings' standing; the five office callings add no separate office field, and the boons add no per-show persisted field.
- **No save change for trade subject choice (Wave 14):** the preferred trade subject is transient `ArenaCallingsPanel` state (`tradeChoices`) only. Nothing about the chosen subject is written to `CampaignState`; a reload returns every card to its calling's default first option, and the trade lock/standing arithmetic is unchanged.
- **No save change for spectacle subject choice (Wave 15):** the preferred spectacle subject is likewise transient `ArenaCallingsPanel` state (`spectacleChoices`) only — there is no new save field. Nothing about the chosen fighter is written to `CampaignState`; a reload returns every card to its calling's default first option, and the spectacle lock/standing arithmetic is unchanged. The chosen subject survives only in local panel state until the roster changes (then preview falls back), and the launch's strict id check means a stale choice can never substitute another fighter.

---

## XV. Strategic Counsel — Guild Privilege vs. the Existing Market

The eight callings are **standing engines** first and coin engines second. The old market still exists, and which you use is a genuine choice:

- **Stud Contract vs. doing nothing:** it consumes no beast, so it is free income once you own any tamed `generation >= 1` beast — take it every cycle the gate is open. Its size is why the Breeder rewards breeding: the payout follows the **highest** `beastPower` in the menagerie, so one champion progenitor pays more than a pen of weak stock. From Wave 14 the card defaults to that highest-power beast but lets you pick any other eligible bred beast (for a smaller stud fee); the only cost is the cycle lock, with no stock trade-off.
- **Auction Lot vs. `sellSlave` / `tradeSlave`:** the open market (`sellSlave`) pays the plain `slaveValue` appraisal at any time, for any chosen slave, with no per-cycle limit and no standing. The guild lot pays the **same appraisal plus the standing bonus** (rising to `+50%` at standing `100`) and builds `+8` standing — it defaults to the **lowest-valued healthy non-active slave** (now merely the first selector option; any healthy non-active slave may be chosen), excludes the active slave, consumes the chosen slave, and locks for the cycle. The **`59` DA Market Auction cap** means the guild never turns auction-bought stock into a profit; that stock still pays at most the same `59` as the open market. Reach for the lot to build standing or to clear a low-value captive, and use the open market (or foreign trade for its premium and `+2` Stability) for the rest of the pen. The Slave Games spectacle defaults to the **strongest living slave** and from Wave 15 offers every living slave (active included) in its own selector, with detail `combat level N · health H` — the chosen slave is passed to the launch exactly, never the trade subject.
- **Menagerie Sale vs. `sellBeast` / `tradeBeast`:** the Bazaar (`sellBeast`) pays the base `beastSalePrice` with no standing, requires the active beast to be stood down first, and lets you choose the beast. The guild sale pays **`guildBeastSalePrice`** — the base plus the standing bonus — and from Wave 14 lets you choose any **non-active tamed beast** (the default option is the **cheapest**), never the active one, and locks the calling for the cycle. Vat-grown **clones** never fetch more than **`200` DA** through either path (foreign `tradeBeast` refuses vat-stock outright), so use the guild for the bonus on ordinary surplus and sell clones wherever the cap allows. A beast is also worth more alive than sold if it is your `activePetId`, a breeding parent, or a `beast_venatio` contender.
- **Private Practice vs. leaving the asylum alone:** the consultation is the only calling trade that **improves** its asset — `+12` psyche, no removal, plus the fee — and the fee base rises with the patient's psyche. The selector defaults to the lowest-psyche non-enslaved inmate, but any non-enslaved inmate can be chosen to spread the healing or target a specific patient, and a treated patient's next consultation fee base rises with their improved psyche. It does not protect anyone from the Ludi Asyli: that spectacle's **default** is still the **first** inmate, but from Wave 15 its own selector lists all asylum inmates (enslaved included) in roster order with detail `psyche P · <psych-state label>` (the effective state via `stateOf`; an enslaved inmate shows its twin's state), so you can choose who faces the wolves instead of relying on the roster order.
- **Deterrence Fee — the condemned are not consumed:** no prisoner is removed, so the fee is pure standing-building income while the prisoner count lasts; its base is largest at `10` or more prisoners (`25 + 5 × 10 = 75`) and it scales with standing and counts the whole roster whichever prisoner is named (the selector lists all prisoners, default first in roster order). The rooster spectacle's default precedence is still first asylum inmate → first prisoner → first Unterkind, but from Wave 15 its selector lists every condemned in that precedence (details `asylum inmate` / `war captive` / `Unterkind`) and passes the chosen one strictly — pick a prisoner or Unterkind even when inmates exist if that is whom you mean to spend.
- **Pedigree Assay — the slave stays:** the best genetic tier and work rate are the highest-paying stock and the default option, but the assay never grades the slave down or removes them, and the selector allows assaying any living slave. Run it to build standing without losing a breeder or worker; it pairs naturally with the Eugenicist's Ludi Monstrorum, which uses the same tier-2+ spliced stock.
- **Tincture Batch — 20 energy for a fixed 35 base:** the only calling trade that spends a stockpiled resource rather than an asset. It pays `35` at standing `0` (up to `52` at `100`) and adds `+8` standing; weigh the `20` energy against labs and other energy sinks before taking it purely for coin, and note the Ludi Captivorum spectacle defaults to the first prisoner (from Wave 15 any prisoner is selectable, detail `war captive`), not energy.
- **Funeral Rites — the dead stay on the ledger:** no remains record is consumed, so the rites are safe standing-building income when the marble holds bodies; the base is highest with `6` or more records (`30 + 5 × 6 = 60`). The Libitinarius's Ludi Asyli and the Psychiatrist's both default to `asylumInmates[0]` and share the same selector list of all asylum inmates (Wave 15), so either can stage whichever inmate you choose.
- **Spectacles for standing, not for a second purse:** every calling's show is a real, **lethal** arena card, so the risk and the existing settlement belong to the arena, not to the calling. You get `+12` standing only after a successful launch. If the card's existing purse and grade are what you want, the arena's own launch buttons already offer the show; the calling's spectacle is the way to turn a show you would run anyway into standing that raises every future trade's payout. From Wave 15 you can pick the fighter for that show from every eligible subject (Beastmaster has only its one active beast), and the rank boon you bring is the same whichever subject you choose.

---

## XVI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Calling definitions, constants, offer model, trade & spectacle recording | `src/game/arenaCallings.ts` |
| Trade subject options (`arenaCallingTradeSubjects`, `ArenaCallingSubjectOption`), preferred-subject selection | `src/game/arenaCallings.ts` |
| Spectacle subject options (`arenaCallingSpectacleSubjects`, `ArenaCallingSubjectOption`), preferred-spectacle selection and strict launch `subjectId` | `src/game/arenaCallings.ts`, `src/App.tsx` |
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
| Wave 16 Office Practica — office-gated protocols, psych states & arena helper | `src/game/officePractices.ts`, `src/components/OfficePracticesPanel.tsx`, [`docs/office-practica.md`](office-practica.md) |

- See also: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/office-practica.md`](office-practica.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md)
