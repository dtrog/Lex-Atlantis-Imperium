# Geopoliticist — World Order & Strategic Geography Audit

**Scope:** `Lex Atlantis: Imperium`, read-only. Every claim below is traceable to a `file:line`
unless explicitly marked **UNVERIFIED**. No source or existing doc was modified.
**Note on line drift:** `src/game/strategyEngine.ts` grew by four lines between my first read and
final verification (3,096 → 3,100). Every reference below was re-verified against the 3,100-line
version. `types.ts`, `data.ts`, `combatEngine.ts`, `diplomacyEngine.ts`,
`imperialMissionEngine.ts` and `benevolenceEngine.ts` were stable throughout. `WarTableView.tsx`
and `server.ts` are being edited by parallel agents; their references were re-checked at hand-off
and were still correct, but are the most likely to drift.

---

## Verdict

**The map is a backdrop, not a board.** Ten powers exist as ten records
(`src/game/data.ts:411-628`) and are rendered as absolutely-positioned labels on a painted
world map (`src/components/WarTableView.tsx:272-301`). **No game rule reads a coordinate, a
distance, an adjacency, a border, or a terrain.** `mapX/mapY` appear in exactly two places —
the data records and the JSX `left/top` style (`WarTableView.tsx:282`, plus the route `<line>`
endpoints at `:257-260`). Confirmed by exhaustive grep. `lat/lng` has exactly one consumer in
the entire codebase: it is forwarded as a *chat prompt hint* to an LLM cartographer
(`src/components/EnvoyDrawer.tsx:226-227` → `server.ts:703`). Geography is prose, never state.

The fiction is aggressively Mahanian — "Every historical hegemon survived by controlling choke
points—straits, bullion, and intelligence" (`src/game/companionLore.ts:103`), an embargo crisis
against "our AMS shipping lanes" (`data.ts:1224`), a "Seal Mediterranean-Pacific AMS Corridor"
mission (`src/game/polityEngine.ts:908`), a "Promethium Chokehold" act (`data.ts:1219`). **None
of it has teeth.** The words are in the lore; the rules are a flat list of ten idempotent
stat-blocks. That gap is the whole audit in one sentence.

Three hard consequences:

1. **War is free.** A trade route is cut only when *both* endpoints are hostile —
   `const isBlocked = fromN?.stance === 'hostile' && toN?.stance === 'hostile'`
   (`src/game/strategyEngine.ts:3019`). Declaring war on your biggest trading partner therefore
   *costs you nothing economically*, which removes the classic trader-vs-conqueror dilemma at
   a single boolean.
2. **Rivalry is one-directional and static.** No nation grows, mobilises, or reacts on its own
   (`advanceGlobalCycle`, `strategyEngine.ts:3010-3100`: only routes, prices, faction influence,
   missions and news move). The only adversarial actor with autonomous growth is an abstract
   lobby — `rivalFactions` +3 influence/cycle (`:3040-3043`) — i.e. the Opposition is a
   think-tank, not a state.
3. **The Thucydides Trap is absent.** China is written as the strongest, hardest, richest target
   (`data.ts:544-553`) but is a *stationary* one. Nothing about the Mandate ever moves toward
   Atlantis. There is no rising challenger, only a rising scoreboard.

The one genuinely geopolitical structure already in the code — **threat score → the Imperator
issues a leash mission with a deadline and a refusal penalty**
(`src/game/imperialMissionEngine.ts:38`, `:302-309`, `:322-335`) — is the correct carrier for a
pressure clock and is currently fed almost entirely by domestic variables. That is the wedge.

---

## Current political map

### The ten powers (`INITIAL_NATIONS`, `data.ts:411-628`)

| # | id | Capital | Stance at start | Primary export | tradeValue | Garrison | Grip | Stability | Moral |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `europa` | Brussels | **hostile** | sovereignGold | 145 | 3 | 85 | 75 | evil |
| 2 | `north_atlantic` | Washington | neutral | aetherCores | 165 | 4 | 72 | 68 | neutral |
| 3 | `mediterranean` | Athens | **allied** | voidShards | 130 | 2 | 30 | 72 | good |
| 4 | `eurasia` | Yekaterinburg | **hostile** | promethium | 155 | 4 | 60 | 62 | evil |
| 5 | `pacific` | Tokyo | neutral | aetherCores | 185 | 5 | 68 | 80 | neutral |
| 6 | `southern_dominion` | São Paulo | neutral | promethium | 120 | 2 | 45 | 58 | neutral |
| 7 | `china` | Beijing | **hostile** | aetherCores | **210** | **5** | **88** | 82 | evil |
| 8 | `india` | New Delhi | neutral | voidShards | 165 | 3 | 62 | 66 | good |
| 9 | `australia` | Canberra | neutral | sovereignGold | 140 | 2 | 48 | 78 | neutral |
| 10 | `nigeria` | Abuja | neutral | promethium | 135 | 2 | 40 | 52 | good |

Model: `NationState` (`src/game/types.ts:1372-1398`) = id, name, capital, lat/lng, mapX/mapY,
stance, regulatoryGrip, stability, garrisonPower, regulatorName/Alive, primaryResource,
tradeValue, loreSummary, optional leaderTitle/leaderProfile, doctrineSpread, moralStance,
infiltration. **Eleven numbers, zero relations.** There is no field for a border, a neighbour,
a treaty, a guarantee, a demilitarised zone, or a war aim.

### What the player is actually shown (`WarTableView.tsx`)

- **Map:** painted backdrop + one button per nation at `mapX/mapY`, coloured by stance, showing
  capital, stance label and `Reg N%` (`:272-301`). Trade routes drawn as **straight SVG
  diagonals between marker points** (`:244-269`) — a Washington–Tokyo route is a line across
  the Atlantic and Eurasia. No sea lanes, no waypoints, no terrain.
- **Dossier:** grip%, stability%, export resource, `Tier N/5` garrison, lore blurb, doctrine
  `/100`, and a Civ-style leader profile **only if `leaderProfile` exists** (`:805`) — which is
  true for `china`, `india`, `australia`, `nigeria` only (`data.ts:551-553, 575-577, 599-601,
  623-625`). The six original powers get no dossier. `tradeValue` — the stat that decides all
  income — is **never shown to the player**.
- **Verbs:** sabotage, corrupt data centres, spread doctrine, overthrow (gated at stability ≤ 32),
  exchange energy/tech (allies), slave raid, sleeper cells, espionage, propaganda, inflitrate/
  rewrite laws, Legio, humanitarian aid, propose alliance, forge alliance (150 DA), declare war,
  open trade route, launch siege / assassinate regulator, "Scout Strategic Map Intel"
  (`:849-1352`).
- **Diplomacy engine** (`src/game/diplomacyEngine.ts`) is misnamed: it contains no diplomacy.
  It is tech research (`:225-262`), power plants (`:265-310`), and covert ops
  (`:313-504`). Tech/energy exchange is available **only to `stance === 'allied'`** (`:319`,
  `:348`) and has no other gate.

### The world clock (`advanceGlobalCycle`, `strategyEngine.ts:3010-3100`)

Per cycle: recompute route yields from `(tradeValueA + tradeValueB) / 2.2 × multiplier`
(`:3022`), block routes only if *both* ends are hostile (`:3019`), drift four commodity prices
off hostile-count / route-count / opposition / law-count (`:3033-3038`), `rivalFactions`
influence +3 (`:3040-3043`), refresh 2 standing missions (`:3049-3053`), expire news
(`:3066-3068`), then run the domestic pipeline (`:3086-3099`). **No nation's stats change on
their own** — only when a live-news event is ingested (`:2889-2907`) or the player acts on them.

### Treaties, alliances, credibility

- `declareAlliance` (`strategyEngine.ts:472-499`): flat 150 DA, **no precondition beyond
  "not already allied/subjugated"** — no moral gate, no interest gate, no reciprocity. Mutates
  `stance` and lowers their grip by 20. Done. No expiry, no obligation, no guarantee.
- `proposeAlliance` (`src/game/benevolenceEngine.ts:136-167`): same thing with a **price
  discount** based on moral affinity — 90 / 120 / 150 DA (`:147`, `moralAffinity`,
  `src/game/morality.ts:85-89`). "Moral alignment" in alliances is a 60-DA coupon.
- **You may declare war on an ally.** `declareWar` blocks only `'hostile'` and `'subjugated'`
  (`strategyEngine.ts:505`); an allied nation is a legal target, costing +8 tyranny and −12 of
  *their* stability. **You may slave-raid an ally.** `conductSlaveRaid` blocks only
  `'subjugated'` (`:1644`). Meanwhile covert sabotage *does* respect the pact
  (`diplomacyEngine.ts:376`, `:404`, `:438`). So the game's most violent verbs are the only ones
  with no alliance check — the exact inverse of real alliance politics.
- The only mechanical value of an ally: trade/tech exchange (`diplomacyEngine.ts:319/348`) and a
  legitimacy line item, "+8 threat if no allied or subjugated nations"
  (`imperialMissionEngine.ts:68-73`). **No ally ever fights, funds, or defends you**, and no
  third party ever reacts to a betrayal. Abandonment risk and entrapment risk are both zero.

### War

War is an expeditionary minigame with a strategic on-ramp, not a continuation of policy.

- Declaring war sets stance hostile and −12 their stability (`strategyEngine.ts:509-511`).
- Battle is fought on a **5×6 grid with two hardcoded terrain layouts selected only by mission
  type** — `buildTerrainMap(missionType)` (`src/game/combatEngine.ts:350-375`). Sieging a
  land-locked Ural refinery and a Mediterranean port produces the identical tiles.
- Difficulty scales on `garrisonPower` and `regulatoryGrip` (`combatEngine.ts:570-571`), so
  covert destabilisation genuinely softens a siege — the best policy→war chain in the game.
- Victory subjugates (`strategyEngine.ts:2811-2816`) or decapitates (`:2803-2810`); +18/+12
  dominance. Defeat costs −8 dominance and +6 ethical debt (`:2679-2688`).
- **No one ever attacks you.** The only external offensive in the entire codebase is
  `stepInfrastructureThreats` (`src/game/infrastructureThreats.ts:20-55`): a 40%-per-threatened-
  cycle chance to halve a random power plant or leak 20 energy — blind, nation-agnostic, and
  fully suppressed for 6 cycles by 120 DA of fortification (`:58-77`).
- `evaluateEnding` (`strategyEngine.ts:157-168`) has **no geopolitical loss condition**: you
  cannot lose a war, a province, or the sea. The Imperium is uninvadable.

### Energy, resources, dependency

Four resources with prices (`data.ts:70-75`) and a live market strip (`WarTableView.tsx:305-318`).
Sinks are real but asymmetric: promethium + aetherCores gate the strategic layer (five-year plans
`WarTableView.tsx:666`, wonder-weapons `diplomacyEngine.ts:225`), while sovereignGold and
voidShards are consumed only as black-market barter (`lifeSimEngine.ts:97-182`). **Energy has
no supply chain**: plants accrue `output/5` per cycle ex nihilo (`diplomacyEngine.ts:507-519`);
no fuel is burned, no import can be cut. There is no dependence to weaponise.

---

## Are rivals differentiated?

Partly in data, almost not at all in effect. Four axes genuinely differ
(`primaryResource`, `tradeValue`, `garrisonPower`, `regulatoryGrip`/`stability`), and the lore is
better still — each power has a distinct strategic identity. But they behave identically: every
nation is a passive target that accepts any bribe, never acts, never allies with anyone else,
and cannot be defeated by anything except the player.

| Power | Geographic / economic identity | What it wants (from its own text) | Legible to the player? |
|---|---|---|---|
| **Europa** | Regulatory metropole; "Alpine Bullion Clearinghouse", anti-monopoly charters (`data.ts:429-430`); highest grip among the old six (85) | Enforce "cross-border AI caps and freezes Atlantis Denarius clearing" (`data.ts:641`) — legal containment | Export+garrison+lore yes; **no leader dossier**; its lawfare is a number (grip), not a behaviour |
| **North Atlantic** | Maritime-commercial hegemon: "transatlantic compute vaults and capital markets" (`:449-450`) | Keep the sea lanes and the clearing system — its faction "blocks maritime AMS routes" (`:663`) | Same; and the **maritime identity has no mechanical expression at all** |
| **Mediterranean** | Your only ally from turn 1; "ancient maritime gateway… primary trade anchor" (`:469-470`); grip 30, garrison 2 | Nothing — it is a vassal, and can even be invaded/raided for free | Yes, clearly — but it never acts, so it reads as a shop |
| **Eurasia** | Land-power energy fortress: "fortress refineries pumping continental Promethium pipelines" (`:489-490`); garrison 4 | An energy monopoly / rents; "hoards Promethium to starve Imperial siege fleets" (`:679`) | Yes; the **land-power vs sea-power contrast is asserted in prose only** |
| **Pacific** | Industrial-technocratic: "cybernetic foundries… high-grade Aether Cores"; garrison **5** (`:509-510`) | Technological autonomy — "competing AI lineages outside Lex jurisdiction" (`:701`) | Yes; garrison Tier 5 is the only genuine deterrent signal in the game |
| **Southern Dominion** | Classic **resource curse**: "rare-earth basins… easily swayed", stability 58, garrison 2, grip 45 (`:529-530`) | To be left alone to sell | Yes — the lowest-stability neutral is legible as the soft target. But it never *becomes* anything |
| **China** | The challenger: "deep neural foundries and a disciplined social-credit lattice", grip **88**, garrison 5, tradeValue **210** (`:549-550`), full leader dossier (`:551-553`) | To quarantine the Atlantis doctrine — "a rival operating system, and one he means to quarantine" | Most legible nation in the game; **nothing about it is dynamic**, so the trap never springs |
| **India** | Democratic legitimacy power: "AI Councillors argue publicly and vote honestly", "never the first to break a promise" (`:573-577`) | Open contest of arguments; refuses to be priced | Legible via dossier; mechanically identical to any neutral |
| **Australia** | Insular containment state: "island fortress of quarantine protocols", "measures every offer by one question: what does it cost to get out again?" (`:597-601`) | Non-entanglement | Legible via dossier; **the island has no moat** — you invade it across the same tiles |
| **Nigeria** | Rising demographic/commodity bloc: "youngest, fastest-growing power bloc… rich in Promethium and in the patience of an unbroken people" (`:621-622`); stability 52 | A fair automaton for the commons; refuses flattery | Legible via dossier; "fastest-growing" is flavour text — it grows at 0%/cycle |

**Verdict on differentiation: a good cast, frozen in amber.** The identities are strong enough to
build a real board on; the simulation collapses them all onto one axis (`tradeValue` +
`garrisonPower`). A maritime trader, a land hegemon and a resource-curse state differ in
paragraphs, not in rule.

---

## Missing levers

**1. Chokepoints and corridors — zero.** No strait, canal, sea lane, waypoint, or corridor object
exists anywhere in `src/game` or `src/components` (exhaustive grep for
chokepoint/strait/canal/corridor/sea-lane returns only *prose*: `data.ts:490, 1224, 1314`,
`companionLore.ts:103, 182`, `polityEngine.ts:908`). Trade routes are straight lines between
hand-placed percentages; any pair of nations can trade at 110 DA flat with **no distance, no
capacity, no exclusivity and no limit** (`strategyEngine.ts:2193-2238`). The optimal graph is
"every pair of high-`tradeValue` nations", which is what an accountant would build, not an admiral.

**2. The map's own coordinates are mutually inconsistent.** Each record carries both `lat/lng`
and `mapX/mapY`; they do not agree under any single projection. Brussels (50.85°N) → y=31 and
Athens (37.98°N) → y=42 imply ≈1.17 map-% per degree of latitude; at that rate Abuja (9.08°N,
`data.ts:610-611`) should sit near y≈75 but is placed at y=55, and Canberra (−35.3°N) would fall
off the image. The markers are hand-tuned relative to one painting
(`src/assets/images/map_backdrop_1796062838102.jpg`, 1376×768, verified visually). Harmless
today because nothing reads them — fatal if a chokepoint layer is built on them without fixing
the frame. **Treat `lat/lng` as the source of truth and derive map positions.**

**3. Alliance credibility, abandonment and entrapment — zero.** No reputation variable, no
treaty obligations, no third-party reaction to betrayal; allies can be invaded and raided at no
cost (`strategyEngine.ts:505, 1644`). No ally ever defends you. Deterrence is a stat
(`garrisonPower`), not a relationship.

**4. Sanctions and blockade economics — zero.** A trade route dies only if *both* ends are
hostile (`:3019`); there is no embargo, no tariff diplomacy, no blockade, no smuggling premium,
no substitution effect (each `ResourceId` is fungible and untracked by origin). The `data.ts:1224`
embargo crisis is a one-shot narrative card with bonus effects, not a mechanism.

**5. Energy dependence — zero.** See above: power plants breed energy, fuel is decorative.

**6. Fronts and defence — zero.** No province, no frontier, no defensive war, no loss condition
(`evaluateEnding`, `:157-168`). Nothing forces the player to choose *where*.

**7. Enemy agency — near-zero.** Hostility is a flag you set. Only `stepInfrastructureThreats`
(`infrastructureThreats.ts:20-55`) pushes back, randomly and anonymously.

**8. A live bug in the news→map pipeline.** The LLM news parser (which the war table auto-ingests
every 3 cycles, `WarTableView.tsx:113-134`) hard-codes a **six-nation** target list —
`['europa','north_atlantic','mediterranean','eurasia','pacific','southern_dominion']`
(`server.ts:1003`, mirrored at `:769` and `:980`) — while the map has **ten** nations
(`data.ts:411-628`) and the docs promise ten (`docs/gameplay-complete-guide.md:108`,
`docs/ai-architecture-multi-llm-and-testing.md:98`). China, India, Australia and Nigeria can
never be the subject of a live world event. Also `server.ts:1016` collapses every headline to a
binary mission type (`AI Regulation → assassination`, else `siege`), so real geopolitics arrives
as one of two buttons.

**9. Diplomacy is a purchase, not a game.** Every foreign action is a flat-DA transaction against
an inert object; there is no second player, no countermove, no coalition, no balancing.

---

## The pressure clock proposal

### "The Corridor Ledger" — the map starts charging rent

**One new file, one new step, no new screen, no new verb.**

The insight: trade income is the player's main budget (`strategyEngine.ts:3058`), the map already
draws every route as a line (`WarTableView.tsx:244-269`), and a route whose `active` is false
already renders **dark red** (`:261`). So if a *closed corridor* switches off the routes that run
through it, the player literally watches geography kill lines on the map — with **zero new UI**.

**1. Data (`src/game/chokepoints.ts`, ~90 lines).** Six nodes, anchored on real coordinates, in
Roman dress:

| id | name | lat/lng | Nations transiting |
|---|---|---|---|
| `gibraltar` | Fretum Gaditanum | 35.9, −5.6 | north_atlantic, europa, nigeria, southern_dominion |
| `bosphorus` | Bosporus | 41.1, 29.1 | europa, eurasia, mediterranean |
| `suez` | Rubrum Mare | 30.0, 32.5 | europa, mediterranean, india, china, nigeria |
| `hormuz` | Sinus Persicus | 26.6, 56.3 | eurasia, india, china |
| `malacca` | Fretum Malaccae | 1.4, 103.4 | china, pacific, india, australia |
| `panama` | Isthmus Panamensis | 9.1, −79.7 | north_atlantic, pacific, southern_dominion |

Twenty-two corridor memberships across ten nations — this is the whole "geography" payload, and it is *data*, so it
survives tuning. A route's corridors = the intersection of its endpoints' transit lists; a pair
with no intersection (Eurasia↔São Paulo, Eurasia↔Canberra) is **overland**: allowed, but with a
flat −35% yield and immune to naval closure. That single rule is what makes the map a map: it
sorts the board into sea powers, land powers and the states that sit astride both.

**2. Step (`stepCorridors`, ~45 lines, called from `advanceGlobalCycle` before the route loop at
`strategyEngine.ts:3016`).** Seeded RNG exactly like `stepInfrastructureThreats.ts:32`
(`mulberry32(cycle * 7919 + …)`) so it stays deterministic and testable. Each cycle, one hostile
nation with `garrisonPower ≥ 3` (the naval-capable set: north_atlantic, pacific, china, europa,
eurasia) closes **one corridor it transits** for 3 cycles. Roughly one closure every second or
third cycle, stacking to 2–3 live fronts. Routes through a closed corridor get
`active: false` — income stops, the line goes red, the player sees *which* of his customers
depend on the same water.

**3. Reopening uses verbs that already exist.** Sabotage the closer's grip (`diplomacyEngine.ts:371`,
90 DA), ally them (150 DA — an ally never closes), or subjugate them (a `subjugated` nation no
longer projects power, `strategyEngine.ts:2811-2816`). No new buttons. The war table's covert
toolkit suddenly acquires a *defensive* purpose, which is precisely the "war as continuation of
policy" property the game lacks.

**4. Teeth (`imperialMissionEngine.ts:56-60`, ~4 lines).** Add `+6` threat per closed corridor
beside the existing `+7` per hostile nation. At `threat.score ≥ 28` the Imperator issues a
mission with a 3–6 cycle deadline (`:294`, `:302-309`); refusal costs Opposition (`:322-335`).
**No new defeat condition is required** — the leash, the deadline and the penalty all already
exist and are the correct expression of a wartime emergency.

**Why it forces front choice.** The player's only real budget is DA per cycle. Two closed
corridors can be answered for ~240–300 DA; there is no version where a mid-game treasury clears
three. Each closure also subtracts the income needed to fund its own remedy, so the clock is a
squeeze, not a cliff — tunable by closure rate and duration alone. And because closures are
drawn from *transit lists*, the choice is real geography: losing Malacca is a China/Pacific
problem; losing Gibraltar is an Atlantic/Mediterranean problem.

**Where it lives:** new `src/game/chokepoints.ts`; one call in `strategyEngine.advanceGlobalCycle`
(~`:3055`); one field `corridors: CorridorState[]` on `CampaignState` (`types.ts`, beside
`TradeRoute` at `:1445`) with a save default beside the other array defaults in
`src/game/saveSystem.ts:130`; one line in `assessImperialThreat`. **Zero required changes to
`WarTableView.tsx`** — the red line is free. (Handoff: the WarTableView owner may want a
one-line caption per closed corridor; it is optional, not load-bearing.)

**Cost estimate:** ~150 lines, one new file, four touched call sites, no migration risk if
`corridors` is optional and defaults to `[]`.

---

## Top 3 changes

**1. Make war cost money — the AND→OR fix, plus a real betrayal price. (~15 lines.)**
At `strategyEngine.ts:3019`, block a route if **either** endpoint is hostile, not both. Instantly:
conquering your best customer costs you the income, so the player must choose between being a
trader and being a conqueror, and the Mediterranean anchor (tradeValue 130, your only ally) becomes
a strategic asset worth defending rather than a vending machine. Pair it with an alliance-breaking
guard in `declareWar` (`:501-505`): war on an ally flips every other `allied` nation to `neutral`
and adds +10 grip to all neutrals. Diplomacy's missing variable is not complexity — it is
*consequence*. Highest leverage per line in the codebase.

**2. Ship the Corridor Ledger** (above) as the single pressure clock. It is the cheapest mechanism
that makes the painted map load-bearing, and it converts the player's existing covert verbs into
a defensive instrument.

**3. Give the rivals agency and the battlefield an address. (~60 lines.)**
(a) *Rising challenger:* each cycle, the neutral nation with the highest `tradeValue` gains
+1 `regulatoryGrip` and +1 `stability` toward a ceiling; at grip ≥ 90 with garrison 5 it declares
hostility on its own (China is already written for this, `data.ts:549-553`). Optional stock
"compute embargo" news event when it crosses 80. Now the Thucydides Trap is legible: the strongest
power visibly arms while you are busy. (b) *Terrain identity:* make
`buildTerrainMap(missionType, nation)` (`combatEngine.ts:350`) pick one of three layouts —
`maritime` for mediterranean/pacific/australia/north_atlantic, `fortress` for eurasia/china,
`basin` for southern_dominion/nigeria/india — and pass `nation` at the call site (`:551`). Ten
minutes of work and no two sieges look alike; the island finally has a moat and the refinery
finally has walls.
