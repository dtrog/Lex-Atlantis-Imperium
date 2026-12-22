# Civic Life & the Quarter — The City Is the Game

> **Codex Classification:** Volumen XV (*Vita Civica*) · The Civic Quarter, the Seven Roles & the Walkable City
> **Principium:** *"Urbs non triumphus est; civitas est."* — The city is not a triumph; it is a citizenship.
> **Archival Seal:** *Recorded by the Chancery of Markus Vellus, Magister Umbrae (§2.10), from the three Civic Posts of the Quarter*

![The Civic Quarter from the bridge approach: the forum hall and its aquila, four lit towers, the gate, obelisk and lanterns](visuals/civic_quarter_hero.png)

> *Markus Vellus:* "Fold the war maps. The Imperium is no longer a table of distant frontiers; it is the bridge you cross, the queue at the post, the lamp you pay for. First the Examinator weighs your soul at the Gate of Initiation; then seven roles wait in the Quarter, three duties each, two ways to answer. The ledger will remember which way you chose — and so will the neighbours."

## The pivot — the city is the stage

The current centre of play is the **walkable 3D city**, and its civic heart is the **Civic Quarter**. The old campaign-economy layer remains in the archive; what you *play* now is local and civic.

- **The city is the primary stage; war returns at Magistrate+.** The campaign-economy layer is no longer the primary surface, and the War Table stays hidden until you reach **Magistrate**. At Magistrate+ the **War Table** is back in the nav with foreign `siege` / `assassination` campaigns, tech licensing and trade corridors (see §V). Your Doctrinal Office still decides a **civic role**; the role gives you **three duties**; each duty has **two authored choices** that move role XP and civic trust, plus at most a light, bounded campaign effect.
- **The 3D theater opens at Stage 1 (`vetting`).** `getAllowedTheatersForStage('vetting', false)` is `['polity', 'world3d', 'codex']` (citizen adds `skills` and `armory`), so the **3D Imperium** tab is in the campaign nav from the very first stage. Before vetting completes it is headed **The Trial of Spirit · Examinator-III in the Living City**; afterwards it is **3D Atlantis · Civic Quarter & Living City**. The **War Table** entry (`wartable`) is stage-gated: hidden below Magistrate and restored at Magistrate+ (see §V, *War Table, foreign campaigns, and what remains stage-gated*).
- **The Trial comes first — in the world.** The stage-1 guide (`getGuidedNextStep`) reads **Face Examinator-III** and targets `world3d`; the `vetting` objective (**Go to the Trial**) also has `theater: 'world3d'`. Walk up to Examinator-III in the plaza, answer his four authored inquiries from the speech bubble, and launch the Regula Octava duel from the final bubble. The walk-up protocol and the FF7-style battle transition are in §III; the art and audio direction is in [`docs/civic-art-direction.md`](civic-art-direction.md).
- **The city is the hero of the page.** The 3D viewport is full-width and `80vh` tall (`min 600px`, `max 980px`); the dossier and the roster sit below it in a two-column grid, and the **Civic Role** panel comes after them. The camera opens on the `vetting` landmark (`Trial of Spirit · Examinator`) during the Trial and on a farther `overview` (`[2.5, 26, 36]` → `[2.4, 1.0, -4.2]`) afterwards.
- **Everything hangs off your office.** Switch office in Polity → Offices and your role, the duty at each of the three posts and its duty docket switch with it. Progress you earned in earlier roles stays on the books.
- **The rest of this guide** is the contract: the in-world Trial of Spirit, the seven roles and 21 duties, the role-bound Civic Instruments, the rank/trust/save rules, the screen flow, the Blender-built Quarter and its audit, the Magistrate+ War Table restoration, and the workspace tools added with the pass.

### The core loop

```mermaid
flowchart LR
  TRIAL[Trial of Spirit · Examinator-III in the city] --> DUEL[Regula Octava duel]
  DUEL --> OFFICE[Current Doctrinal Office]
  OFFICE --> ROLE[Current civic role]
  ROLE --> POSTS[Civic Posts I / II / III]
  POSTS --> DUTY[Duty scene and two authored choices]
  DUTY --> SEAL[Seal this cycle's duty]
  SEAL --> RANK[Role XP → rank I–V]
  SEAL --> TRUST[Civic trust 0–100]
  SEAL --> EFFECT[Bounded campaign effects]
  SEAL --> CHRONICLE[civic_life chronicle entry]
  SEAL --> LOCK[Locked until the next cycle]
```

1. **Face the Trial of Spirit in the city (Stage 1).** The 3D world is open from the first stage. Examinator-III waits at the Gate of Initiation in the plaza; walk within 4.4 world units (or press **Face Examinator-III** in the approach hint). Answer the four authored inquiries from his speech bubble, then take **Enter the Regula Octava Duel** in the final bubble. The duel opens in `CombatArena3D` behind the battle transition.
2. **Your office decides your role (Stage 2+).** After vetting is sealed, `civicRoleForOffice(officeId)` maps every one of the 22 Doctrinal Office ids to exactly one of seven roles. An unknown or legacy office id resolves safely to `citizen`.
3. **Take a post — or open the docket.** Each of the three procedural **Civic Posts** carries the current role's duty for its post number (the posts appear once vetting is complete). Open the post's dossier and press **Open Duty**, or use the **Civic Role** panel directly. No walking is required for the panel route.
4. **Read the scene and pick one of two authored answers.** Every choice shows its label, its trade-off and its numbers in the button detail.
5. **Seal the duty.** On success the engine writes role XP, role trust, the bounded effects, `lastResult`, a `civic_life` chronicle entry, and a once-per-cycle lock for that duty. The panel announces the outcome; the toast repeats the engine message.
6. **Advance the cycle.** Every duty reopens when `campaign.cycle` changes. Each role's third duty needs rank II (30 XP) and unlocks within the same cycle if you reach it.

### What a duty can and cannot change

The table applies to the civic duties of Stage 2+; Stage 1's Trial of Spirit is the authored inquiry-and-duel sequence of §III.

| Field | Range across the 42 authored choices | Applied as |
| :--- | :--- | :--- |
| Role XP (performing role) | `+10` … `+26` | added to `civicRole.xpByRole[role]`, clamped `0–999999` |
| Civic trust (performing role) | `−8` … `+8` | added to `civicRole.trustByRole[role]`, clamped `0–100` (default `40`) |
| `dinarii` | `−4` … `+10` | a negative cost must be covered before the choice is allowed; the result is floored at `0` |
| `ethicalScore` | `−3` … `+2` | clamped `−100..100` |
| `dominance` | `+2` only (the Warden's harder options) | clamped `0..100` |

Every choice carries an `xp` and a `trust` effect; the other three are optional and move only where listed. **No other campaign field changes.** `xpGained` and `trustGained` on the result are the choice's declared deltas. A duty is all-or-nothing: a refusal returns the *same* campaign reference, zero gains, and a readable message; the lock is not consumed and the chronicle is untouched.

**Civic trust** is a per-role standing meter the quarter remembers (default `40`, clamped `0–100`). It is displayed in the post dossier and the role panel and moves with your choices; in this pass it is **not** a gate on any duty. The only rank gate is Post III at rank II; ranks III–V are standing and display, not extra duty cards.

## I. Seven roles, one office

Your current office is the only thing that chooses your civic role. The mapping is total over the 22 Doctrinal Offices and is owned by `civicRoleForOffice` in `src/game/civicRoleEngine.ts`.

| Role | Latin | Offices that carry it | Signature verb | Post verbs (I → II → III) |
| :--- | :--- | :--- | :---: | :--- |
| **Citizen** (`citizen`) | *Civis Atlantis* | Civis Aspirans (`aspirans`), Civis Atlantis (`civis`) | **help** | help → attend → greet |
| **Vetting Agent** (`vetting_agent`) | *Examinator Civium* | Vetting Agent (`vetting_agent`) | **inspect** | inspect → question → corroborate |
| **Legifer** (`legifer`) | *Scriptor Legis* | Legifer (`legifer`), Consiliarius Ethicorum (`consiliarius_ethicorum`) | **draft** | draft → amend → proclaim |
| **Archivist** (`archivist`) | *Custos Tabularii* | Archivist (`archivist`), Scientist (`scientist`), Psychiatrist (`psychiatrist`), Chemist (`chemist`), Eugenicist (`eugenicist`), Libitinarius (`libitinarius`) | **certify** | restore → record → certify |
| **Envoy** (`envoy`) | *Vox Extera* | Diplomat (`diplomat`), Speculator Civitatis (`speculator`), Custos Umbrae (`custos_umbrae`), Secret Agent (`secret_agent`) | **negotiate** | negotiate → convene → correspond |
| **Warden** (`warden`) | *Custos Quietis* | Executioner (`executioner`), Interrogator (`interrogator`), Torturer (`torturer`), Bartender (`bartender`) | **mediate** | mediate → escort → drill |
| **Steward** (`steward`) | *Dispensator Horrei* | Debt Collector (`debt_collector`), Consiliarius Integritatis (`consiliarius_integritatis`), Imperator Atlantis (`imperator`) | **apportion** | apportion → schedule → procure |

- **Unique voices.** The seven signature verbs and all 21 duty verbs are distinct; the engine tests enforce that the 21 duty ids, titles, scenes, descriptions and choice labels are unique and that each role uses its own verb set in post order. The Envoy's foreign correspondence is scholarly and cultural only — the engine's clean-text test keeps world-map, invasion, conquest, attack, raid and siege language (and other military vocabulary) out of the role and duty text.
- **One role at a time.** Only the current role's duties can be performed. A duty that belongs to another role is refused with `This duty belongs to the <role> role; your current role is <role>.` — switching office does not erase the old role's XP, trust or duty-cycle records.
- **Per-role books.** XP and trust live in `civicRole.xpByRole` and `civicRole.trustByRole`, keyed by role id; the duty-cycle locks live in `civicRole.dutyCycles`, keyed by duty id (each duty id is globally unique, so a lock follows the duty, not the role slot).

## II. The civic round — duties, ranks and the ledger

### What every duty has

Each of the seven roles owns exactly **three duties**, in a fixed posting order (`postIndex` 0, 1, 2 → Civic Post I, II, III). Every duty has a stable kebab-case `id`, a title, its own `verb`, a one-line `description`, a 1–2 sentence `scene`, a `minRank`, and exactly **two authored choices** (`id`, `label`, `detail`, `outcome`, `effects`).

- **Rank gates.** Posts I and II have `minRank: 1`; Post III has `minRank: 2` for every role. A rank-locked duty refuses with e.g. `Locked: requires Citizen rank II (30 XP); you are rank I with 0 XP — 30 more XP needed.`
- **Once per cycle.** A successful duty stamps `civicRole.dutyCycles[dutyId] = campaign.cycle`. Repeating it in the same cycle refuses with `Already performed this cycle; it reopens next cycle.` and leaves the campaign untouched. The next cycle reopens all three duties. The other two duties are unaffected by a seal.
- **Affordability.** A choice whose negative `dinarii` would overdraw the purse is disabled and refused (`Costs N DA — you have M DA (K DA short).`); a choice with a positive `dinarii` effect is applied normally. The result can never take `dinarii` negative.
- **Cycle safety.** A campaign cycle that is not a non-negative integer cannot stamp a duty (`The campaign cycle is invalid, so no civic duty can be recorded.`); this is a guard for corrupt saves, not a normal play state.
- **Pure engine.** `src/game/civicRoleEngine.ts` is deterministic, has no React/DOM/Three imports, no randomness and no wall-clock reads. The input campaign is never mutated; a successful call returns a new campaign (everything not listed above is preserved). `performCivicRoleDuty(campaign, dutyId, choiceId)` returns `{ ok, state, message, xpGained, trustGained }`.

### Rank thresholds

`CIVIC_ROLE_RANK_XP = [0, 30, 70, 120, 180]` → ranks **I–V**; `civicRoleRank(xp)` is derived only from XP against those floors.

| Rank | XP floor | XP band width | Duty gate |
| :---: | :---: | :---: | :--- |
| **I** | `0` | `30` | Posts I and II |
| **II** | `30` | `40` | **Post III unlocks** (`minRank: 2`), the only rank-gated duty |
| **III** | `70` | `50` | standing / display |
| **IV** | `120` | `60` | standing / display |
| **V** | `180` | — (highest) | standing / display |

`civicRoleProgress(campaign)` returns `{ role, xp, rank, xpIntoRank, xpForNextRank, trust }`: `xpIntoRank` is XP since the current rank's floor and `xpForNextRank` is the current band's width (`null` at rank V), which is what the panel's progressbar uses. Missing or non-finite XP reads `0`; missing trust reads `40`; rank is always clamped to I–V.

### `lastResult`, the chronicle and the save

- **`civicRole.lastResult`** is the most recent sealed result: `{ dutyId, choiceId, label, text, cycle }` (`label` is the choice label, `text` is the authored `outcome`). The panel shows the "Duty sealed" banner only while `lastResult.cycle === campaign.cycle`; the record itself stays in the save until a later duty overwrites it. `getCampaignObjectives` marks the `civic_duty` objective done once any `lastResult` exists.
- **PolityChronicle.** Every success prepends one entry of kind **`civic_life`** (newest-first, the list capped at **24**): `id` (`civic_<cycle>_<dutyId>_<choiceId>_<length>`), `cycle`, `tick` (`campaign.polityTick`), `speakers: [role.name]`, `headline: "Civic duty: <duty title>"`, `body: <choice outcome>`. The chronicle order matches the sibling engines' newest-first convention.
- **Save compatibility.** `CampaignState.civicRole?: CivicRoleState` is optional. `createInitialCampaign` initialises it from `createInitialCivicRoleState()` (`xpByRole: {}`, `trustByRole: {}`, `dutyCycles: {}`, `lastResult: null`), and `saveSystem` passes the persisted value through `normalizeCivicRoleState`. The normalizer never throws and always returns all four keys: it keeps only known role ids and known duty ids, clamps XP to `0–999999` and trust to `0–100`, keeps only non-negative integer duty cycles, and keeps `lastResult` only when its `dutyId` and `choiceId` are a real pair and its `label`, `text` and `cycle` are valid (truncating `label` to 240 and `text` to 4000 characters). Unknown ids, junk, arrays, `NaN`/`Infinity`, negatives and mismatched results are dropped. A legacy save with no `civicRole` reads as the empty state and starts safely at first trust `40`, XP `0`.

### The 21 duties and their two choices

Each table gives the post, the duty (with its stable id), its minimum rank, and the exact deltas of both choices. `DA` is `dinarii`; "ethical" is `ethicalScore`; "dominance" is `dominance`. Unlisted fields are unchanged. The outcome prose and scene appear in the post dossier and the decision panel, and the outcome is what lands in `lastResult.text` and the chronicle.

### Citizen — *Civis Atlantis* · signature verb **help**

| Post | Duty | Rank | Choice A | Choice B |
| :--- | :--- | :---: | :--- | :--- |
| 1 | **The Water Rota** (`citizen-water-rota`) | 1 | **Carry the third bucket** — +16 XP · +6 trust · +1 ethical | **Sell your turn to a water broker** — +10 XP · -5 trust · +6 DA |
| 2 | **The Leaking Landing** (`citizen-tenement-repairs`) | 1 | **Patch the landing with pitch and scrap board** — +18 XP · +7 trust · -3 DA · +1 ethical | **Lend your tools — for a name on the ledger** — +10 XP · -3 trust · +5 DA |
| 3 | **Lamps Over the Night Market** (`citizen-night-market-lamps`) | 2 | **Relight the lanterns with your own oil** — +24 XP · +8 trust · -4 DA · +1 ethical | **Sell lamp oil to the highest stall** — +16 XP · -4 trust · +9 DA |

### Vetting Agent — *Examinator Civium* · signature verb **inspect**

| Post | Duty | Rank | Choice A | Choice B |
| :--- | :--- | :---: | :--- | :--- |
| 1 | **The Residency Claim** (`vetting-agent-residency-claim`) | 1 | **Verify every address with the block wardens** — +18 XP · +6 trust · +1 ethical | **Stamp it through before the queue grows** — +10 XP · -5 trust · +8 DA |
| 2 | **The Household Claim** (`vetting-agent-household-claim`) | 1 | **Question the neighbor and the weaver apart** — +20 XP · +6 trust · +1 ethical | **Take the weaver’s word and approve five shares** — +10 XP · -6 trust · +7 DA · -2 ethical |
| 3 | **The Witness Claim** (`vetting-agent-witness-claim`) | 2 | **Corroborate the timeline with the night-watch log** — +26 XP · +8 trust · +2 ethical | **Accept the purse and mark the witness ‘unreliable’** — +14 XP · -8 trust · +10 DA · -3 ethical |

### Legifer — *Scriptor Legis* · signature verb **draft**

| Post | Duty | Rank | Choice A | Choice B |
| :--- | :--- | :---: | :--- | :--- |
| 1 | **The Cistern Clause** (`legifer-cistern-clause`) | 1 | **Draft a shared levy — landlord and tenant split the cost** — +18 XP · +6 trust · -2 DA · +1 ethical | **Draft an exemption for the guild halls** — +10 XP · -3 trust · +7 DA |
| 2 | **The Boundary Petition** (`legifer-boundary-petition`) | 1 | **Amend it to make the wall a shared commons** — +20 XP · +7 trust · +1 ethical | **Amend it in favor of the higher bid** — +12 XP · -5 trust · +8 DA · -2 ethical |
| 3 | **The Nightwater Ordinance** (`legifer-nightwater-ordinance`) | 2 | **Proclaim the household-first rule** — +26 XP · +8 trust · -2 DA · +2 ethical | **Proclaim a night exemption for the dye-works** — +16 XP · -6 trust · +10 DA · -3 ethical |

### Archivist — *Custos Tabularii* · signature verb **certify**

| Post | Duty | Rank | Choice A | Choice B |
| :--- | :--- | :---: | :--- | :--- |
| 1 | **The Water-Stained Roll** (`archivist-damaged-roll`) | 1 | **Restore it from the vault duplicate** — +18 XP · +6 trust · -2 DA · +1 ethical | **Let the clerk fill the gaps for a fee** — +10 XP · -6 trust · +8 DA · -2 ethical |
| 2 | **Testimony Under the Lamp** (`archivist-faithful-testimony`) | 1 | **Record his words exactly, rough edges and all** — +20 XP · +6 trust · +1 ethical | **Let the secretary tidy the transcript** — +10 XP · -4 trust · +5 DA |
| 3 | **The Citizens’ Letters** (`archivist-citizens-letters`) | 2 | **Certify them all and hang fair copies in the colonnade** — +26 XP · +8 trust · -3 DA · +2 ethical | **Certify only the letters that flatter the office** — +16 XP · -7 trust · +9 DA · -3 ethical |

### Envoy — *Vox Extera* · signature verb **negotiate**

| Post | Duty | Rank | Choice A | Choice B |
| :--- | :--- | :---: | :--- | :--- |
| 1 | **The Market Truce** (`envoy-market-truce`) | 1 | **Negotiate a fair-sign pact both stalls sign** — +18 XP · +6 trust · +1 ethical | **Let the bigger stall write the truce** — +10 XP · -4 trust · +6 DA |
| 2 | **The Hearth Accord** (`envoy-hearth-accord`) | 1 | **Convene them around one shared calendar** — +20 XP · +7 trust · +1 ethical | **Settle it with the loudest district first** — +11 XP · -5 trust · +6 DA |
| 3 | **A Letter from the Academy** (`envoy-scholarly-letter`) | 2 | **Answer with a fair exchange of tables and treatises** — +26 XP · +8 trust · -3 DA · +2 ethical | **Answer — with a steep bill for the copies** — +16 XP · -5 trust · +9 DA |

### Warden — *Custos Quietis* · signature verb **mediate**

| Post | Duty | Rank | Choice A | Choice B |
| :--- | :--- | :---: | :--- | :--- |
| 1 | **The Night-Watch Rota** (`warden-night-watch-rota`) | 1 | **Mediate a fair swap and take a beat yourself** — +18 XP · +6 trust · +1 ethical | **Assign both and keep your own evening** — +10 XP · -4 trust · +2 dominance |
| 2 | **The Holding Room** (`warden-holding-room`) | 1 | **Bring water, loosen the cuffs, and wait with him** — +20 XP · +7 trust · +1 ethical | **Give him a firm word and an extra hour in the cell** — +11 XP · -5 trust · -2 ethical · +2 dominance |
| 3 | **The Cistern Evacuation Drill** (`warden-cistern-evacuation-drill`) | 2 | **Walk every landing and drill the route with the residents** — +26 XP · +8 trust · -2 DA · +1 ethical | **Drill the wardens only and post a notice** — +15 XP · -5 trust · +2 dominance |

### Steward — *Dispensator Horrei* · signature verb **apportion**

| Post | Duty | Rank | Choice A | Choice B |
| :--- | :--- | :---: | :--- | :--- |
| 1 | **The Granary Release** (`steward-granary-release`) | 1 | **Apportion by household size and open the reserve sack** — +18 XP · +6 trust · -2 DA · +1 ethical | **Release first-come-first-served and pocket the shortfall** — +10 XP · -5 trust · +8 DA |
| 2 | **The Clinic Rota** (`steward-clinic-rota`) | 1 | **Schedule the fever ward first, then open the everyday queue** — +20 XP · +7 trust · +1 ethical | **Schedule the paying patients first** — +11 XP · -5 trust · +7 DA · -2 ethical |
| 3 | **The Lamp-Oil Ledger** (`steward-lamp-oil-procurement`) | 2 | **Procure the clean oil and publish the ledger** — +26 XP · +8 trust · -4 DA · +1 ethical | **Take the cut-rate oil and split the difference** — +16 XP · -6 trust · +10 DA · -2 ethical |

## III. On screen — the hero city, the Trial, and the sealed duty

The whole flow lives inside `src/components/ImperiumWorld3DView.tsx`: the **3D Imperium** view is the full-width hero; the dossier and the roster sit below it; the **Civic Role** panel comes after them. The overlay `VettingSpeechOverlay` and the panel `CivicRolePanel` are driven by `campaign` and hand changes back to `App`. The art direction behind all of this is in [`docs/civic-art-direction.md`](civic-art-direction.md).

### Layout — the city is the hero

- **Full-width viewport.** The canvas wrapper is `w-full h-[80vh] min-h-[600px] max-h-[980px]` in a full-width grid row; the **3D Imperium** tab is available from Stage 1 (`vetting`). The camera opens on the `vetting` landmark (*Trial of Spirit · Examinator*) and selects `entity_examinator` until the Trial is over; afterwards it opens on the `overview` camera `[2.5, 26, 36]` → `[2.4, 1.0, -4.2]` and the selected entity is `entity_palace_holo`.
- **Below the world.** The dossier and the quick roster share a `grid-cols-1 lg:grid-cols-2` block under the viewport; the **Civic Role** panel is mounted after that block. The **Imperial Plate Archive** is collapsed to a single "open" row by default so the 3D scene stays the focus.
- **Conditional heading.** With vetting incomplete the view is headed **The Trial of Spirit · Examinator-III in the Living City**; once vetting is complete it reads **3D Atlantis · Civic Quarter & Living City**. The header's second sentence names the war where it is now fought: *The city keeps the peace the War Table spends — its campaigns are argued from the magistrate's chair.* Below Magistrate the War Table stays out of the nav; the copy promises no war to a Citizen.
- **Walkable bounds and camera.** `SOVEREIGN_BOUNDS` is `minX -14 … maxX 27.5`, `minZ -24 … maxZ 14` — the extended `minZ` reaches the whole Civic Quarter island and `maxX` crosses the east bridge to Asylum Isle. The real walkable mask is the union of the three island discs and both bridge decks (`isWalkableWorldPoint`); held keys slide along the shore instead of stepping onto open water, and a click across the bay is routed through the bridge gates (`routeWalkTarget`). Walk with WASD / arrows, single-click the ground, or double-click the ground; a single click on a character/building still opens its dossier. **WASD stays live while Examinator-III's non-modal speech bubble is open**, and a double-click on a character/building never walks under it. The **Civic Quarter & Forum** landmark frames the Blender quarter.
- **Trial vs civic round.** While vetting is incomplete the speech overlay is live and the Civic Posts and the Civic Role panel are absent. Once `campaign.vetting.completed` is true the overlay is gone and the three Civic Posts and the panel are mounted.

### The Trial of Spirit in the world (Stage 1)

`getAllowedTheatersForStage('vetting', false)` is `['polity', 'world3d', 'codex']`. The guided step for Stage 1 is **Face Examinator-III** (`theater: 'world3d'`), and the `vetting` objective (CTA **Go to the Trial**) also targets `world3d`, so the Trial is now a walk-up conversation rather than a Polity form. A clean `Enter Imperium` (and the `?autostart=1` dev boot) lands in the 3D city — `startNewCampaign` sets `theater = 'world3d'`, and the initial theater state is world-first for autostart. The Polity stage-1 page is a **read-only docket**: it keeps the 4 inquiry record cards, the Examinator/aspirant CharacterStage3D portraits, the progress counters and one gold CTA **Enter the Trial in the City →** (`data-testid="enter-trial-in-city"`), but it has no reply buttons and no 2D duel launcher.

- **Examinator-III on the ground.** He is the Blender GLB `public/models/examinator_iii.glb` (see [`docs/civic-art-direction.md`](civic-art-direction.md) §III), standing at the Gate of Initiation at `(-2.75, 0.95)` with a cyan audience halo and a static *Vetting Agent · Trial of Spirit* label. He is the pickable entity **`entity_examinator`** and has a dossier entry: name `Examinator-III` (or the campaign's `vettingAgentName`), subtitle `Vetting Agent · Trial of Spirit N/4`, the next pending inquiry in its description, and a stats line `Trial of Spirit N/4 inquiries · duel pending | Regula Octava won`. He turns to face the sovereign and idles with a small bob. The other dynamic name sprites (Imperator, guards, citizens) are suppressed until vetting completes so this close-up and the speech bubble stay readable; full labels return afterward.
- **Proximity.** The speech overlay wakes when the sovereign is within **4.4** world units of the Examinator. The hero spawns within that radius (`[0, 0.02, 1.8]`), and the `vetting` landmark camera frames him. If you walk away, only the compact **approach hint** remains (`vetting-approach-hint`); its **Face Examinator-III** button teleports the sovereign to `(-1.75, 2.15)`, marks him near and jumps the camera to the `vetting` landmark.
- **The speech bubble.** `src/components/VettingSpeechOverlay.tsx` shows one inquiry at a time in a right-hand column of at most `42%` / `560 px` (`sm:w-[min(42%,560px)]`) over the live world, with only the balloons capturing pointer events: an FF7-style name ribbon `EXAMINATOR-III · VETTING AGENT`, a circular 2D avatar, the pillar chip, clause reference, `Inquiry N of 4`, the serif question, and **two or three reply buttons** — exactly the authored options (`vet_ethical` 3, `vet_doctrinal` 2, `vet_loyalty` 2, `vet_morality` 3; ten in all). The test-id family is `vetting-speech-overlay`, `vetting-speech-bubble`, `vetting-choice-<idx>`, `vetting-verdict-bubble` (`data-accepted`), `vetting-verdict-continue`, `vetting-duel-bubble`, `vetting-duel-cta-world`, `vetting-approach-hint`, `vetting-seal-bubble` (edge state).
- **Answer → verdict → Continue.** Answering calls `onAnswerVetting(inquiryId, optionIndex)` → `answerVettingInquiry(campaign, …)` in `App.tsx`; the overlay then holds the question and shows a `Verdict · Accepted` or `Verdict · Refused` card with the engine's feedback. **Continue** clears the verdict: an accepted reply advances to the next pending inquiry, a refused one returns to the same inquiry. `audioEngine.playVettingVerdict(accepted)` sounds on the answer. When all four inquiries are recorded and the duel is not won, the bubble becomes the **Regula Octava** call to arms — “All four inquiries are recorded. Only the sand remains.” — with **Enter the Regula Octava Duel** (`vetting-duel-cta-world`). When the duel is already won but vetting is not sealed, the restrained `vetting-seal-bubble` shows instead.
- **Into the duel.** The CTA calls `onLaunchVettingDuel()` → `launchCombatMission(..., 'vetting_duel')`. On the theater change `App.tsx` mounts `BattleTransition` (`mode="enter"`, label `Regula Octava · Vetting Duel`, `data-testid="battle-transition"`) and calls `audioEngine.playBattleCall()`; the overlay's JS timer dismisses it after 1080 ms (240 ms under reduced motion), with CSS animations of 900–1050 ms. The duel then mounts in `CombatArena3D`. Leaving combat plays the `exit` transition (*The City Waits*). The full transition and audio direction is in [`docs/civic-art-direction.md`](civic-art-direction.md) §V–VI.
- **Victory reveals the civic role.** A won Regula Octava returns to **3D Imperium** (not Polity). The `BattleSummary` modal gains an optional `roleReveal` block (`data-testid="civic-role-reveal"`): `Citizen · Civis Atlantis · help`, the role summary, the three Citizen duties (`Post I–III — <title>`), and **Walk the Civic Quarter**. Continue dismisses the summary straight into the 3D city, where the Civic Role panel is already mounted. A lost duel returns to the street with the Trial still open; no reveal is shown.
- **E2E proof.** `tests/e2e/vetting-in-world.mjs` (run with `E2E_CHROME_NO_SANDBOX=1`; add `SWIFTSHADER=1` only without a GPU) boots the client at the vetting stage, asserts the active tab is **3D Imperium** with no 2D trial panel or 2D duel CTA after a clean start, checks **W** moves while the speech bubble is open, sees the Examinator GLB requested, the speech overlay and at least two replies on the first inquiry, asserts the dossier starts on `entity_examinator`, answers all four inquiries with the aligned first reply (asserting `data-accepted="true"` on every verdict), waits for the duel bubble and CTA, clicks it, sees the `enter` transition and then `combat-arena-3d` for the Regula Octava, and sees the transition clear. It writes `docs/screenshots/vetting-in-world-live.png` (1440 × 900). A full duel-finish assertion lives in the unit suite (`worldFirstOnboarding.test.ts` renders the role reveal and checks the guide), because driving the whole SwiftShader duel inside this E2E timed out the CDP evaluate; the full fight is still covered by the legacy tier-4 scenario.

![Live capture of the in-world Trial of Spirit: Examinator-III's GLB beside the plaza, the first inquiry in the right-hand speech column (Inquiry 1 of 4), an accepted verdict and Continue beneath it, and the Examinator dossier below the world](screenshots/vetting-in-world-live.png)

*Live capture from the vetting E2E (`docs/screenshots/vetting-in-world-live.png`, 1440 × 900): the Examinator-III GLB, inquiry 1/4 just answered, an **accepted** verdict with **Continue**, and the dossier/roster below the full-width world.*

### The civic round on screen (Stage 2+)

Once the Trial is sealed the 3D view is headed **3D Atlantis · Civic Quarter & Living City**, and the three procedural **Civic Posts** and the **Civic Role** panel are mounted. The old flow then applies:

1. **The posts.** The Civic Posts stand on the citizen promenade at `(-1.9, 7.1)`, `(0, 7.9)` and `(1.9, 7.1)` (labels *Civic Post I*, *II*, *III*; entities **`entity_civic_post_0`**, **`entity_civic_post_1`**, **`entity_civic_post_2`**). Each is clickable in the 3D world and listed in the roster. A post carries the current role's duty for its post number, not a fixed duty: `name` is the duty title, `subtitle` is `<Role> · <verb> · Civic Post <I|II|III>`, the description is `description + scene`, and the stats line reads `Civic trust N/100 · Rank R · Ready for duty` (or `Sealed this cycle`, or the lock reason).
2. **The dossier.** Select a post to open its dossier, now below the world. Its action button is **`Open Duty: <verb>`**; for a sealed or locked duty it is disabled and reads **Duty sealed this cycle** or **Locked — rank <N> required**. Pressing it sets the panel's focus, scrolls the **Civic Role** panel into view and expands that duty's decision region when the duty is ready. (The panel's own **Start duty** button does the same without walking to the post.)
3. **The Civic Role panel** (`data-testid="civic-role-panel"`), below the world and the dossier/roster block. Header: kicker `Civic Role · <verb>`, the role's name and Latin, its summary, a **Rank** badge (`I`–`V`) and `Duties this cycle N/3 sealed`. Two meters: **Role XP** (`xpIntoRank / band width XP`, or `N XP · highest rank`) and **Civic trust** (`N/100`). After a seal it shows the live result banner (`data-testid="civic-duty-result"`, `role="status"`, `aria-live="polite"`): `Duty sealed · <duty title>` followed by the choice label and its outcome text — only while the result belongs to the current cycle. The three duty cards (`data-testid="civic-duty-<dutyId>"`, `data-status="ready|sealed|locked"`) show the verb chip, the status pill (**Ready**, **Sealed this cycle**, **Locked**), the title, description, the Post numeral and the scene. A disabled duty prints its reason (`data-testid="civic-duty-reason-<dutyId>"`).
   After a seal a **Next in the Quarter** row (`data-testid="civic-next-step"`) appears: it offers **Take Post II — <next ready duty>** (`data-testid="civic-next-duty"`, which expands and scrolls to that duty), and an **Advance Cycle (reopens all three)** button (`data-testid="civic-advance-cycle"`, wired to App's `advanceCycle`). When all three are sealed the row says they reopen on Advance Cycle. The guided Next-step now points at the still-ready post (`Take Post II — …`, `theater: 'world3d'`) instead of jumping to the 2D Skills screen; only when no duty is ready does the older Skill Point / first-office guidance return.
4. **The decision.** A ready card expands (`data-testid="civic-duty-decision-<dutyId>"`) into the description and quoted scene plus the two choice buttons (`data-testid="civic-duty-choice-<choiceId>"`). Each button prints the choice label and its `detail` (the trade-off with numbers, e.g. `+18 XP, +6 trust, +1 ethical`); inaccessible choices are disabled with `Unavailable` and their reason. `Esc` closes the open decision.
5. **The seal.** A choice calls `onPerformCivicDuty(dutyId, choiceId)` → `performCivicRoleDuty(campaign, dutyId, choiceId)` in `App.tsx` → toast with the engine message; on success a seal-stamp sound plays and the new campaign becomes state. The panel re-renders from the new campaign: the duty is **Sealed this cycle**, XP and trust have moved, the result banner appears and the `civic_life` chronicle entry is written. A refusal leaves the campaign unchanged and the message explains why.

![Live capture of the Civic Role panel below the world after sealing The Water Rota as a Citizen: 1/3 duties sealed, role XP 16/30, civic trust 46/100, sealed/ready/locked duty cards, the sealed dossier button above and the atlas below](screenshots/civic-role-panel-live.png)

*Live capture from the civic E2E (`docs/screenshots/civic-role-panel-live.png`, 1440 × 900): the **Civic Role** panel **below** the world after **The Water Rota** was sealed — Citizen, cycle 1: result banner, 1/3 sealed, XP 16/30, trust 46/100, Post I sealed, Post II ready, Post III locked at rank I (14 XP short of rank II). The dossier's disabled “Duty sealed this cycle” button is just above.*

![Live capture of the top of the 3D Imperium page after the duty: the Next Step banner, the two-row landmark bar, the full-width Imperium Overview with gothic skyline, the civic posts, arena and quarter, and the hero-sized city](screenshots/civic-role-quarter-live.png)

*Live capture from the civic E2E (`docs/screenshots/civic-role-quarter-live.png`, 1440 × 1120 top-page clip): the top of the page after the duty — the Next Step banner, the landmark bar with **Trial of Spirit · Examinator** and **Civic Quarter & Forum**, the Doctrinal Offices chips, and the full-width **Imperium Overview** of the living city. The dossier, roster and role panel sit below the fold.*

**Browser E2E.** `tests/e2e/civic-role-open-world.mjs` (run with `E2E_CHROME_NO_SANDBOX=1`; add `SWIFTSHADER=1` only without a GPU) boots the real client, unlocks the citizen stage through the normal Save/Load flow, and verifies: at `citizen` the campaign nav contains no **War Table**; **3D Imperium** is available at `citizen`; the panel shows three duties and the roster three Civic Duty posts; the Civic Quarter GLB and all three Blender character GLBs load over the network; selecting a post from the roster → dossier → **Open Duty** expands the matching duty in the panel; a choice seals it and persists `civicRole` (`lastResult`, XP, trust, `dutyCycles`); the **Civic Quarter & Forum** landmark renders a non-blank canvas; switching office to **Vetting Agent** shows that role's three duty ids (none of them the Citizen duty); and **Asylum Isle** opens `entity_asylum`, selects `entity_medicus_animi` by id and confirms the Medicus dossier. Its captures are `civic-role-quarter-live.png` (1440 × 1120 top page), `civic-role-panel-live.png` (1440 × 900), `civic-quarter-world-live.png` (1158 × 720 canvas) and `asylum-isle-live.png`. The long run was **split in Wave 5**: `marble-remains.mjs` now owns the zero-remains → seeded-remains Marble flow, because macOS 27 Background Task Management kills a non-foreground headless Chrome about 30 s after launch; the two shortened runs finish in ~16–20 s. Wave 7 adds two more short runs (`world-label-legibility.mjs`, `world-perf-budget.mjs`), Wave 8 adds `aether-sanctuary.mjs` and `office-cast.mjs`, Wave 9 adds `civic-instruments.mjs` (role-bound research, licensing and trade) and Wave 10 adds `war-table-return.mjs` (Magistrate+ War Table and a 3D AP Siege) — **16 focused runs in all**. Do not run more than two of these Chrome instances concurrently.

**Role-bound Civic Instruments (Wave 9).** When the War Table left the civic nav, research (`researchTech` via `TechTreeModal`), allied tech licensing (`exchangeTech`) and trade corridors (`establishTradeRoute` / `maximizeTradeRoutes`) lost their entry point. `CivicInstrumentsPanel` now renders under `CivicRolePanel` for every vetted campaign: three cards are always visible, the current role's card is active and the other two are locked with the offices that unlock them. **Archivist** (Archivist, Scientist, Chemist, Psychiatrist, Eugenicist, Libitinarius) gets **Officina Scientiae — Research Window** (`civic-research-count` `N/11`, opens the existing research window). **Envoy** (Diplomat, Secret Agent, Custos Umbrae, Speculator Civitatis) gets **Legation Licences — Tech Exchange** (allied, unowned, prerequisite-ready tech at the existing 70% licence price; `exchangeTech` also adds the usual +3 Doctrine Spread to the ally). **Steward** (Debt Collector, Consiliarius Integritatis, Imperator) gets **Port Ledger — AMS Trade Corridors** (active routes, net yield, best new lane from `listOpenableTradePairs`, opens it for 200 DA or maximises affordable corridors). All other roles see every card locked. New pure module `src/game/civicInstruments.ts` (5 tests) computes the options and previews; the App callbacks use the existing engines and persist through the autosave. `tests/e2e/civic-instruments.mjs` proves Scientist→research, Diplomat→licence and Debt Collector→trade with the other cards locked; captures `civic-instruments-live.png` (1440 × 900).

**The War Table returns at Magistrate+ (Wave 10).** `visibleTheaters` no longer filters `wartable`, `onNavigateTheater` accepts it, and `launchCombatMission` no longer rejects `siege` / `assassination`; the existing `canLaunchCombatMission` stage gate still applies (a Citizen is not offered a foreign campaign). At Magistrate+ the nav shows the **War Table** again — Global Strategic War Table, Court Ledger, the three 3D AP launch buttons — and concluding a foreign `siege` / `assassination` returns to the War Table (`brawl` / `gladiator_games` still return to Polity; `vetting_duel` to `world3d`). `saveSystem.coerceSavePayload` resolves `theater` after the stage allow-list: a Magistrate+ save parked at the War Table round-trips as `wartable`, while a below-Magistrate or tampered `wartable` save still repairs to `world3d`. `tests/e2e/war-table-return.mjs` boots a Magistrate+ campaign, proves the nav entry and both launch buttons, starts a 3D AP Siege and finds `CombatArena3D` with its `Bastion Enforcer` / `Regulatory Siege Turret`; captures `war-table-return-live.png` and `war-table-siege-live.png`.

The engine's deterministic contract is the single source of truth for all of this: the panel reads `civicRoleDuties`, `civicRoleProgress` and `civicDutyChoicesAvailable`; it never computes its own XP, trust, lock, affordability or effect numbers. The dedicated suites are `src/game/civicRoleEngine.test.ts` and `src/game/civicRolePanelUi.test.ts`; the in-world speech overlay has its own suite, `src/game/vettingSpeechOverlayUi.test.ts`.

### The Marble — the south-lane mortuary (W2-F)

The first district after the repair pass is **The Marble** (`Domus Libitinae`), at `(4.0, 11.8)` south of the arena ring: an open-vaulted columbarium court with a 3 × 7 niche wall, three marble biers, a brass weighing table, a cyan reading lattice, a brazier and a red-sealed gate arch. The **Libitinarius** (`entity_libitinarius`) and one ash-lictor are animated, pickable characters; the district landmark is **The Marble · Libitinarius** (camera `[1.5, 4.7, 18.2] → [4.0, 1.7, 11.7]`).

- **The dead on the marble.** `bierCountFor(campaign.remains.length)` shrouds 0–3 biers; `computeStructuralSceneKey` includes the remains count so a new death or a burn/bury immediately re-shrouds the slabs. The Libitinarius's dossier shows the live **Remains board** (`marble-remains-board`): newest three records in the exact office-practica wording `awaiting the rites · <Kind> · <cause> · cycle <N>`, `N/3 biers shrouded`, and **No remains await the rites.** when clean. Action: **Open the Office of Burial** → Polity.
- **Voice.** `libitinariusLine(remainsCount, lastRite?)` gives the empty / one-or-two / many lines; a compact bubble (`data-testid="marble-bubble"`) appears within 4.4 units of him, and the dossier **♪ Speak** button casts the `libitinarius` TTS profile. Pure tests live in `marbleStory.test.ts`.
- **Label LOD (three tiers).** District plates — Basilica, Asylum, The Marble, PANEM, Nocturne and Chancery of the Veil — persist at any distance. The far tier (>26 m) now scales each plate from its **live fitted title size** toward a **12 px em target** (`districtFarScale()`, clamp 2.8–6.5; measured overview scales Basilica 3.949, PANEM 3.149, Asylum 3.462, Marble 2.937, Nocturne 3.883, Chancery 4.441), fixing the Wave-7 baseline of 7.57–11.44 px. All six overview titles now measure **12.00 px em**, with **0 pairwise overlaps**, and stay inside the canvas safe area. The mid tier (16–26 m, 1.8×) and near tier (≤16 m, 1×) are unchanged (Nocturne close-up 14.96 px). Office/venue plates (the four glyph offices, Officina Generis, The Broker's Scale) show within 14 m; every other label within 9.5 m. A plate whose centre leaves the safe area is hidden rather than clipped. Captures: `label-legibility-live.png` and `label-legibility-closeup.png`; before/after table: `docs/gamedev-team/wave-7/01-label-gate.md`. Residual limits: the fit-shrunk Nocturne title still dips below 11 px around 20–26 m, and the 6.5× far cap saturates below a ~490 px canvas height.
- **E2E.** `tests/e2e/marble-remains.mjs` (split out of the civic E2E in Wave 5) visits The Marble with zero remains (empty board + clean slab), seeds three remains through the real Save/Load archive, reloads, then asserts `3/3 biers shrouded`, all three board lines, the `awaiting the rites · Prisoner · …` wording and captures `docs/screenshots/marble-live.png`.

![Live capture of The Marble: three shrouded biers, the columbarium wall and reading lattice, the brazier, and the Libitinarius at the gate](screenshots/marble-live.png)

### Officina Generis, the Bloodline Ledger & the Three Dark Verbs (W2-G/H)

- **Officina Generis (W2-G).** The Eugenecist pavilion at `(-5.4, 2.7)` now holds a brass-capped glass gene-vat (horned beast silhouette only; glows only while `eugenicsPolicy.active`), a phrenology table with cranium/calipers/holo skull, a marble eagle **Bloodline Ledger** lectern with five holo pedigree nodes and a Brass/ash **Magister Generis** GLB (330 objects, 15,448 tris, 1.796 m; [character_magister_preview.png](visuals/character_magister_preview.png)) replacing the procedural Registrar. The new pickable **`entity_bloodline_ledger`** has its own dossier entry and action → Office Practica; the eugenicist dossier gets **Read the Bloodline Ledger** (`world3d-open-bloodline-ledger`). `bloodline-ledger-lines` renders at most five live lines from `buildBloodlineRegistry(campaign)` in `src/game/bloodlineRegistry.ts`: Trait Standard — ACTIVE/ABOLISHED (+12 Ethical if abolished), heirs `… · FIT` / `… · UNFIT — struck through`, stock (`Oracle Strain · Tier 2/3 · Lucid`, etc.), and `Vats heated · −3 Aether/cycle · N struck from the roll`. No new save field.
- **The Three Dark Verbs (W2-H).** New pure `src/game/worldRites.ts` (`gutterCutOffer`, `sentenceOffer`, `whisperOffer`) + `WorldRitesPanel.tsx`: at **The Broker's Scale** (`entity_brokers_scale`, brass scale at `(-3.0, 7.6)`, label *THE BROKER'S SCALE / The Gutter's Cut · Dark Rite*) the **Gutter's Cut** takes the first ready corrupt civic choice (the fresh Citizen Water Rota offer: +10 XP · −5 trust · +6 DA; `gutterCutOffer` is closed before `vetting.completed`, the same Trial gate as the role panel); at the Executioner pavilion **The Sentence** applies `public_example` to the first war captive (Dominance +4 · Tyranny +2 · Ethics −4 · Suspicion −3); at a rival leader **The Whisper** applies `rumor_seeding` through the Council's exact `canPerformStageGatedAction('zersetzung')` gate (60 DA · influence −9 · Shadow +3). Sentence/Whisper use a two-step confirm; `world3d-rite-gutter/-sentence/-whisper` containers with `data-status`, action/confirm/cancel buttons and `world3d-rite-feedback` are the test contract. App wires `performWorldSentence` (office practice) and `performWorldWhisper` (Zersetzung) via `{...worldRiteCallbacks}`; the lead adds `entity_brokers_scale` and the panel in the dossier. Audio: `playWhisper`, `playCoins`, `playSealStamp`, arena horn. Panel DeltaChips now show the **applied** engine deltas, measured by running the pure engine on a copy: a clamped field carries a `Clamped at the standing bound` note (`world3d-rite-*-clamped`) and the authored detail is explicitly labelled `Authored detail (nominal)`; Whisper influence before→after is measured, not assumed. `worldRites.test.ts` (28) + `worldRitesMachine.test.ts` (9) cover the boundaries (trust 1, dominance 100, suspicion 0, ethical −100, tyranny 100, stability 0, rival influence 5, missing nation) plus the confirm/cancel/Escape/campaign-move reducer and focus restore. `gutterCutOffer` is closed pre-Trial; `sentenceOffer` and `whisperOffer` keep their office/Council gates.
- **Proof.** `tests/e2e/officina-rites.mjs`: offices landmark → eugenicist chip → **Read the Bloodline Ledger** → asserts `entity_bloodline_ledger`, ≤5 lines, Trait Standard text, Magister GLB `data-magister-loaded`; then roster Broker's Scale → `entity_brokers_scale` → ready Gutter offer → **Take the cut** → asserts the Water Rota sealed via the corrupt broker choice and autosave dinarii 460 → 466. `tests/e2e/dark-verbs-full.mjs` drives the two irreversible rites on an Imperator autosave: the Sentence removes Titus the Captive, adds one remains, +4 Dominance/+2 Tyranny/−4 Ethics/−3 Suspicion/−2 stability; the Whisper drops the rival influence by 9, adds Shadow +3 and costs 60 DA. Captures `officina-generis-live.png`, `dark-rites-live.png`, `dark-verb-sentence-live.png`, `dark-verb-whisper-live.png`. Unit: `bloodlineRegistry.test.ts` (12), `worldRites.test.ts` (28) + `worldRitesMachine.test.ts` (9), `audioEngine.test.ts` (4), `aiRouteContracts.test.ts` (6).

### The Nocturne — Tavern & Vice Domus (Wave 3)

The next district is **The Nocturne**, the tavern + vice hall of `lore_tavern_vice_domus.jpg` and the family-relationships guide, at **`(-5.7, 12.0)`** (court `x[-7.6, -3.8] × z[10.6, 13.4]`; shifted from the suggested `(-7.8, 10.8)` because that overlapped a domus roof; ≥0.66 m inside the walk mask, 0.54 m clear of the nearest roof, 1.69 m walkable apron).

- **The hall.** Six columns with brass capitals, three rib vaults, an amber rose window, a bar with copper still + back-bar shelves and glowing **Soma / Nectar / Dust** bottles, two chandeliers, four crimson banners, tables/benches, barrels, three hooded patrons, wet cyan ley strips + puddles, and animated cyan **holo dice / lattice** over the tables (2 warm point lights hardware-only). Landmark **The Nocturne · Tavern & Vice Domus**, camera `[-8.0, 5.4, 18.4] → [-5.7, 1.85, 12.0]`, ordered after Marble and before offices.
- **The Tapster.** The Blender GLB **`public/models/nocturne_tapster.glb`** (291 objects, 15,628 tris, 16 materials, 1.80 m, 510,780 B; audit pass/pass; static; sha256 `959102a9…c55e`) swaps into a named slot at the bar; a procedural hooded fallback stays if the GLB fails. Preview [character_nocturne_tapster_preview.png](visuals/character_nocturne_tapster_preview.png); manifest `docs/blender/nocturne_tapster_manifest.json`; test `nocturneTapsterAsset.test.ts`.
- **Entities & ledger.** `entity_nocturne` (hall) and `entity_nocturne_tapster` (keeper), category **Vice & Nightlife**, action **Open Tavern & Vice** → Polity. `nocturneStory.ts` (7 tests) returns five live dossier lines under `nocturne-ledger-lines`: Soma/Nectar/Dust supply+price+quality (or dry), tap-room licence/regulars/cellar/till, household dependence counters; plus `nocturne-tapster-quip`. Corrupt/missing state fails safe. A `nocturne-bubble` proximity quip appears within 4.2 m.
- **Proof.** `tests/e2e/nocturne-district.mjs`: landmark → `entity_nocturne`, five live ledger lines (no NaN/undefined), Tapster GLB requested and `data-tapster-loaded="1"`, Tapster roster dossier; captures `nocturne-live.png`.

![Live capture of The Nocturne: vaulted tavern with columns, bar and copper still, glowing bottles, holo dice, hooded patrons and the Tapster at the bar](screenshots/nocturne-live.png)

### Chancery of the Veil — Markus's Shadow Chancery (Wave 4)

The Storyteller's P1 shadow court landed at **`(-6.0, -9.9)`** (the lore's west-stair site did not fit the acropolis/Basilica gap): a 3.4×2.4 court at the palace's rear-west corner, 0.50 m clear of the acropolis, 0.77 m clear of the Basilica floor, 2.90 m clear of the bridge, ≥0.86 m inside the walk mask. Landmark **Chancery of the Veil · Cursus Honorum**, camera `[-7.0, 4.2, -5.0] → [-6.0, 1.5, -9.7]`, sixth district plate.

- **Set.** Two low steps and a **black basalt door with no handle**; brass ledger-knocker; **22 brass Cursus Honorum plaques** (4×6; held office lit live); **12 Lacuna plaques** (chiselled count from `campaign.damnatio`) + nine-bar cyan witness strip; desk ledger, wax seal and cyan map table; lantern/candles (2 hardware-only lights). Static set ≈1.84k tris; no new textures/save.
- **Characters.** Seated **Markus Vellus** (second `markus_vellus.glb` load, scale 0.84, sunk behind the desk; `entity_chancery_markus`), **The Margin** (`chancery_scribe.glb`: 358 objects, 16,200 tris, 21 materials, 1.80 m, 603,476 B, audit pass/pass; sha `69d3653a…`; `data-scribe-loaded`; preview [character_chancery_scribe_preview.png](visuals/character_chancery_scribe_preview.png)); procedural fallbacks for both.
- **Entities & ledger.** `entity_chancery`, `entity_chancery_markus`, `entity_chancery_scribe` (category **Shadow Chancery**, action **Open the Civic Dossier** → Polity). `chanceryStory.ts` (7 tests): `chancery-lines`, `chancery-line-{cursus,legitimacy,lacuna,markus,briefing,door}`, `chancery-markus-line`, `chancery-lacuna-line` — live seat/rank/tier, chain of title, lacuna/witness hash, the two Storyteller quotes, clipped `markusBriefing` when present, door line; fresh 5–6 lines, corrupt-safe.
- **Proof.** `tests/e2e/chancery-district.mjs`: landmark → `entity_chancery`, Cursus `Civis Atlantis lit at rank 2 of 22 · tier 1`, Lacuna `12 plaques · 0 chiselled`, Markus quote, 5–6 capped lines, The Margin GLB loaded, Markus + Margin dossiers; captures `chancery-live.png`.

![Live capture of the Chancery of the Veil: the handle-less door, brass knocker, Cursus plaque wall, Lacuna wall, desk ledger/map, seated Markus and The Margin](screenshots/chancery-live.png)

### Image-mapped surfaces — the first textures (Waves 5–6)

Until Wave 5 every 3D material was a colour/emission shader; the plates were style references only. The Basilica now carries the first two image-mapped surfaces (the full provenance, crop rects, hashes and photo notes live in the *Textures* section of [civic-art-direction.md](civic-art-direction.md)):

- **Rose-window decal from the 2D plate.** `scripts/blender/textures/build_textures.py` crops the rose at `(856,95)–(990,229)` from `lore_doctrine_basilica_1796066279679.jpg`; `scripts/blender/basilica_rose_window.py` UV-maps a 256-triangle disc with embedded base + emissive 768² JPEGs and exports **`public/models/basilica_rose_window.glb`** (250,148 B, 2 embedded images, 1 material). The world loads it over `GLTFLoader` at `(-10.2, 2.75, -6.72)`, behind the procedural brass ring/spokes and in front of the apse wall, setting `data-rose-texture-loaded="1"`; a failure keeps the old procedural rose glow.
- **Generated Atlantean marble backdrop.** `public/textures/atlantean_marble.jpg` (1,024², generated with `google-sub` after the default Google key returned 402) is loaded by `THREE.TextureLoader` and mapped on a 4.46×4.16 m apse plane at `(-10.2, 2.3, -6.84)`; `data-marble-texture-loaded="1"`. It is an AI seamless *attempt* used as one backdrop, not a tiled floor.
- **Wave 6 — six more surfaces.** `src/components/world3d/worldTextures.ts` lists the six added maps and their markers; one helper (`loadWorldTexture`) sets `SRGBColorSpace`, `RepeatWrapping`, anisotropy ≤4, success/fallback markers and disposal. The Nocturne back-bar mural (`nocturne_bar_still.jpg`, a crop of the tavern plate) sits behind the Tapster inside a brass frame; the bar front uses `gilded_bronze.jpg`; the Amphitheatrum sand top cap uses `arena_sand.jpg` (repeat 2×2); the palace plaza apron at (0, 0.04, −0.05) uses `marble_opus.jpg` (repeat 2×1, tint 0xd9d2c1); six existing banners (2 Basilica + 4 Nocturne) use `oxblood_damask.jpg` (repeat 1×2.8); and the Marble columbarium wall uses `basalt_ashlar.jpg` (repeat 2×1). Five new sheets were generated with `google-sub` / `gemini-3.1-flash-image`; prompts/hashes are in `docs/blender/generated_textures_manifest.json`. Success markers: `data-nocturne-bar-texture-loaded`, `data-bar-bronze-texture-loaded`, `data-arena-sand-texture-loaded`, `data-marble-floor-texture-loaded`, `data-damask-texture-loaded`, `data-basalt-texture-loaded`; the Wave-5 marker `data-marble-texture-loaded` is now emitted for the apse plane too.
- **Proof & limits.** `tests/e2e/texture-decal.mjs` covers the two Wave-5 Basilica surfaces and captures `screenshots/basilica-rose-textured-live.png`; `tests/e2e/texture-expansion.mjs` covers all eight texture success markers at four landmark cameras, the seven fallback markers on blocked URLs, and captures `screenshots/texture-expansion-{nocturne,arena,paving,marble}-live.png`. In Wave 7 the seam audit found a visible y-wrap seam in `arena_sand`; a seam-free candidate was adopted (below) and the four captures were re-run after adoption. `textureDecalAsset.test.ts` parses the rose GLB JSON/hashes; `worldTextures.test.ts` (3 tests) checks manifest hygiene and the real JPEGs' bytes/sha against the provenance manifests. Character GLBs and the Civic Quarter, structures and most props remain procedural colour/emission materials; the generated sheets are matte image surfaces used once or with gentle repeats (one, `arena_sand`, is seam-audited and now wraps cleanly); they are not PBR sets with normal/roughness maps. The opus apron intentionally covers a 2.2 m stretch of the central ley road. `cursus_pulvinar_panel.jpg` was evaluated in Wave 7 as a single-use framed fresco and not integrated; `basilica_floor_ring.jpg` also remains an unused candidate. Seam evidence: `docs/gamedev-team/wave-7/03-texture-depth.md`, `docs/blender/texture_seams_manifest.json`, 16 `docs/screenshots/texture-seam-*.png`.

### Wave 7 — legibility, draw-call baseline and the arena-sand seam

- **Label gate.** At the overview, the six fitted district title em values were 7.57–11.44 px before Wave 7 (five of six below 11 px). The far tier now targets 12 px from the live fitted title metrics; after, all six are 12.00 px em with 0 overlaps, inside the safe area; near/mid tiers are unchanged. Captures: `label-legibility-live.png`, `label-legibility-closeup.png`. New `tests/e2e/world-label-legibility.mjs` records the before baseline (`LABEL_GATE_MODE=before`) and the after gate.
- **Draw-call baseline.** Throttled renderer telemetry (`data-world-draw-calls`, `-triangles`, `-lines`, `-points`, `-geometries`, `-textures`, `-perf-at`) is read by `tests/e2e/world-perf-budget.mjs`: overview **7,508 calls / 214,841 triangles**, offices 4,790/148,722, arena 1,357/51,772, Nocturne 6,010/179,673, Marble 3,062/100,950, Chancery 1,994/49,578. Under `SWIFTSHADER=1` the overview is 4,041 calls, so ~3,467 (46.2%) of the default-path calls are GPU-only ink outlines. This is a measured baseline, not an enforced budget; the report proposes outline distance LOD/cull, static merging/instancing and coalesced district outlines toward ≤4,500 overview calls. No FPS or memory claim; Asylum not sampled. `docs/gamedev-team/wave-7/02-perf-budget.md`, `docs/screenshots/perf-budget-overview-live.png`.
- **Arena-sand seam.** `scripts/blender/textures/seam_audit.py` checked all repeated maps: only `arena_sand` failed as used (y-wrap). The 1024² seam-free candidate (`candidates/arena_sand_seamless.jpg`, 597,801 B, sha `032a7043…`) passes both axes and is now `public/textures/arena_sand.jpg`; `texture_seams_manifest.json` records before/after and wrap guard rails (never wrap bronze/ashlar y; damask stays 1×2.8). The pulvinar crop is evaluated as a single-use fresco only. See `docs/gamedev-team/wave-7/03-texture-depth.md` and the `texture-seam-*.png` sheets.

### Wave 12 — the Domus takes the stage, and the Mädchen are seen

The twelve household verbs that used to resolve as a toast or a ledger line now carry a staged 3D ceremony. `DomusCeremony3D` reuses the eugenics theatre grammar (deep ink, a single accent light, a small cast) and renders four rites in the full-screen `domus-cinematic` overlay: **office investiture** (`onApplyOffice`), **dosing** a spouse, heir or slave (`consumeSubstance` in the Domus Hub), **adultery** (`attemptAdulteryCore`), and **discipline** — spouse rod or slave lash (`disciplineSpouse` / `disciplineSlave`), plus the brawl strike buttons. Each has three authored beats and a ledger; the luck-check rites print their roll in the ledger (`LUCK CHECK — 46 / 100`) instead of stacking the old DiceRollOverlay on top of the theatre. Luck outcomes are unchanged.

Household **pets** also live in the Domus Hub now: hounds and cats can be served from the tavern cellar or dosed from the vice stock (`src/game/domusPets.ts` resolves the effects; `BeastCompanion.dosed` tracks the last dose). Pets then carry their altered temperament into the existing beast-lab and arena code.

The **Atlantis Mädchen** training path keeps its three plates (Professions of Blood & Vice, `loreAtlantisMadchenArena`, `loreAtlantisMadchenVanguard`) — this wave adds no new explicit art; the next art pass is queued as `madchen-art` in the Wave 12 plan.

**Evidence.** `npm test` → 2,173 pass / 0 fail (2,166 + 7 domus tests). Focused E2E: 17 pass, including `domus-ceremonies.mjs` — it executes all four rites, saves, relaunches Chrome on the preserved autosave (the headless GPU process tolerates only three stacked WebGL theatre mounts, so the last two rites resume through Quick Resume), and verifies the persisted office, addiction, and work-rate. Live captures: `docs/screenshots/domus-office-live.png`, `domus-dose-live.png`, `domus-adultery-live.png`, `domus-discipline-live.png`.

Limits: ceremonies are canvas overlays, not cutscenes inside the city; closing one returns to the unchanged World; the Mädchen animated art remains to be authored. Retired: the `DiceRollOverlay` component (no longer imported); its file and docs mentions are kept for history.

### Wave 8 — Sanctuarium Aetheris, five keeper GLBs and the ink-outline budget

- **Sanctuarium Aetheris** stands at **`(-0.8, 13.1)`** on the southern rim (yaw 180°, so the open nave faces the plaza), footprint 2.8×2.4 m, every corner ≥1.7 m inside the walk mask. Six brass lamp-rib pillars, three ribbed pointed arches, the Aether core inside three gyroscope rings over a ring pool, three lecterns, two reliquary cabinets, banners, candles and steam; one cyan `PointLight` is hardware-only. Landmark **Sanctuarium Aetheris · Flamen**, camera `[-0.2, 5.9, 6.1] → [-0.8, 2.25, 13.15]`; pickables **`entity_sanctuary_aetheris`** and **`entity_flamen_aetheris`** (category **Aetheric Faith**, 41 entities in all); the Aether Flamen is the landmark's default dossier. The Aetherium board (`aether-grid-board`, five live rows: Faith, Dominance, Aether grid, Aether cores, Creed) and the Flamen line come from `src/game/aetherSanctuaryStory.ts` (6 tests); the **Flamen Aetheris** GLB (`public/models/aether_flamen.glb`, 222 objects, 17,096 tris, 1.94 m, 649,496 B, 2 embedded 512² textures, audit pass) swaps into `aether_flamen_slot` and sets `data-aether-flamen-loaded="1"`; the procedural fallback stays on failure. An `aether-bubble` shows within 4.2 m of the Flamen and is suppressed by the Examinator/Marble/Nocturne bubbles. The plate stays in the close-up tier (≤9.5 m); the six overview district plates are unchanged.
- **Five Doctrinal Office keepers now have bespoke GLBs** loaded into their pavilion slots (fallback procedural rigs remain on failure): **Chemist — Magister Chemiae** (`chemist_magister_chemiae.glb`, 251 objs, 16,414 tris, 1.90 m, 546,172 B), **Psychiatrist — Medicus Mentis** (`psychiatrist_medicus_mentis.glb`, 351, 17,844, 1.91 m, 679,236 B), **Executioner — Carnifex Imperii** (`executioner_carnifex_imperii.glb`, 237, 21,468, 2.13 m, 680,584 B), **Libitinarius — Undertaker of the Marble** (`libitinarius_undertaker.glb`, 257, 16,792, 1.98 m, 547,576 B; also loaded at The Marble, `data-libitinarius-loaded="1"`), and the rebuilt **Eugenicist — Magister Generis** (`eugenicist_magister_generis.glb`, 332, 16,802, 1.85 m, 697,484 B; the old `magister_generis.glb` is untouched). All embed 1–2 512² JPEG texture crops (from `oxblood_damask.jpg`) and pass mesh/scene audit + Khronos validation; markers: `data-chemist-loaded`, `data-psychiatrist-loaded`, `data-executioner-loaded`, `data-libitinarius-office-loaded`, `data-magister-loaded`, and `data-office-cast-loaded="5"`. Previews: `docs/visuals/character_{chemist,psychiatrist,executioner,libitinarius,eugenicist,aether_flamen}_preview.png`; reports `wave-8/05`–`09`.
- **Ink-outline budget wired.** `src/components/world3d/inkOutlineBudget.ts` (628 lines, 9 tests) merges static outlines into one bucket and hides dynamic outlines beyond 32 m (re-show below 26 m with hysteresis); the world view applies it after scene + async GLB loads. Measured after Wave 8: **overview 5,792 calls** (from 7,508; −22.9%) / 324,593 tris; **offices 4,001** (from 4,790; −16.5%) / 223,174; arena 1,255; Nocturne 5,093; The Marble 3,279; Chancery 1,034. The overview is still above the report's ≤4,500 target after six new character GLBs and a new district; this is a measured saving, not a met budget. `world-perf-budget.mjs` re-ran; report `wave-8/04-outline-lod.md`.
- **Proof.** `tests/e2e/aether-sanctuary.mjs` (landmark → `entity_flamen_aetheris`, five board rows, Flamen line, `data-aether-flamen-loaded="1"`, roster `entity_sanctuary_aetheris`, capture `aether-sanctuary-live.png`) and `tests/e2e/office-cast.mjs` (five keeper GLBs, `data-office-cast-loaded="5"`, five chips and dossiers, capture `office-cast-live.png`) join the suite: **14 focused E2Es** pass sequentially; full `npm test` **2,148 pass / 0 fail**; lint + build clean. `world-click-pick.mjs` now walks by clicking **`[1.0, 0, 9.1]`** because the new sanctuary and pickables cover the old (0, 10.5) ground point.

### Waves 14–15 — ink stages, true rites, the deed cinema and the Mädchen Yard

- **Ink Stage Kit + cast scale (W2-INK-01 / W2-CAST-01).** `addInkOutline` now lives in `src/components/scene3d/inkOutline.ts` and is shared by the World and the two rite stages (`DomusCeremony3D`, `EugenicsExperiment3D`); both stages set `data-ink-stage-lines`. The domestic stage is brighter and textured (`basalt_ashlar`, `marble_opus`, `gilded_bronze`, `oxblood_damask`), its camera is closer (`FOV 40`, `(0, 3.2, 9.5) → (0, 1.45, 0.55)`), its cast is scaled to sovereign 1.48 / councillor 1.42 / citizen 1.40, and the investiture stands on a **0.34 m dais** (no more floating or dropped actors). The eugenics theatre gets the same material and ink pass, a `FOV 42` camera at `(0, 4.0, 10.2)`, and a 1.25-scale progeny.
- **Outcome-true Domus rites (W2-DOMUS-TRUTH-01).** `DomusCeremonyScene` now carries `outcome: 'caught' | 'hidden'` for adultery, `'backfired' | 'held'` for discipline, and the office/dose outcomes; `domusCeremonyCopy` / `outcomeLedger` build different panels and phase lines. A caught adultery no longer says "No one saw"; a discipline that backfired no longer says "the lesson holds." App and the Domus Hub pass the engine's boolean, while the toasts and engine rules are unchanged. The E2E walks a cycle-2 caught adultery (`grievance 40`) and a cycle-3 discipline backfire (`grievance 18`) after a Quick Resume.
- **Shared rite sound spine (W2-AUDIO-08).** `audioEngine.playDomusCue(kind, beat)` and `audioEngine.playEugenicsBeat(beat)` add throttled, context-unlock-aware bed cues for the four Domus rites and the eugenics theatre; both stage components call audio only when unlocked and never change state.
- **Deed cinema (Wave 15).** When a household offence records a new `deed`, closing the rite now opens `DeedCinematic3D` — **A BRAND IS EARNED** — with three beats (THE DEED → THE CENSOR'S LEDGER → THE COURT REMEMBERS), a brand/primary/secondary line, the real ledger deltas (Ethics/Notoriety/Cycle), and a lock until the brand is set. `tests/e2e/deed-cinematic.mjs` forces a cycle-2 caught adultery and asserts `Adulterer`, `Adulterer` brand, `Notoriety 6`, the persisted `deeds` entry, and captures `deed-cinematic-live.png`.
- **Mädchen Yard (W2-MADCHEN-ART-01).** The south-east court now carries a small **Mädchen · Training Yard** at `(8.15, 11.9)` — basalt plinth, marble drill floor, holo ring, two pells, a weapon rack, banners and the **Vibia Ferox** drillmaster. A new Blender **Mädchen Vanguard** GLB (`public/models/madchen_vanguard.glb`, 387 objs / 23.7k tris / 1.86 m; generated by `scripts/blender/madchen_vanguard.py`) swaps into the vanguard slot (`data-madchen-vanguard-loaded="1"`, procedural fallback kept). `src/game/madchenYardStory.ts` supplies the live roll board: on the roll / in training / Elite rows, candidate line and trainer line. The landmark **Mädchen Yard · Vanguard** (`LANDMARK_CAMERAS.madchen`) selects `entity_madchen_vanguard`; the roster also exposes `entity_madchen_yard` and `entity_drillmaster_vibia`; walking within 4.2 m opens the drillmaster bubble. The capture is `docs/screenshots/madchen-yard-live.png`.

**Evidence (Waves 14–15).** `npm run lint` clean; `npm run build` clean; full `npm test` **2,197 pass / 0 fail**; focused E2Es include the four rite/theatre proofs, `deed-cinematic.mjs` and `madchen-yard.mjs` (walk-to-bubble + GLB + board + roster + canvas sample). The four Domus captures and both eugenics captures were re-shot after the ink/lighting pass. Reports: `docs/gamedev-team/wave-14/`.

### Wave 16 — the city admits the war

- **A pure city chronicle.** `src/game/cityChronicle.ts` reads the live war footing from the same `stance === 'hostile'` the War Table labels **Hostile War**: `cityWarFooting(campaign)` returns `{ count, names, line }` in campaign order (`No power stands in Hostile War; the War Table is quiet.` / `1 power stands in Hostile War: …` / `N powers stand in Hostile War: …`). `rivalLegationLine(rival, campaign)` names a hostile base nation and its Regulatory Grip, otherwise returns the existing regulatory-sanctions sentence verbatim. `houseShortName` strips one `Domus ` / `House ` prefix and falls back to `Atlantis`.
- **The world says it once.** The HUD tail is now “The city keeps the peace the War Table spends — its campaigns are argued from the magistrate's chair.” The palace hologram dossier appends `· Hostile War: N` to its stats and the footing sentence to its description; the rival legation uses `rivalLegationLine` when no scandal is exposed; the office subtitle, villa, spouse card and Domus label all use `houseShortName` — **Domus Corvus**, never *Domus Domus Corvus*. The Citizen guide no longer says “the city is the game now: no world map, no war abroad”; it points to the War Table at Magistrate+. No mesh, label, pickable, entity or theater-visibility rule was added (44 entities before and after; three of them are the Mädchen Yard from Waves 14–15).
- **Companion-save hardening (W2-SAVE-01, same freeze).** A garbage export with `dosed: "garbage"` or a truthy string `tamed` used to survive `normalizeCampaign` and make `lastPetDose` throw inside the Domus render. The pets normalizer now keeps only `tamed === true`, rebuilds `dosed` from valid `soma | nectar | dust` entries with finite cycles, clamps `stats`/`combatXp`/`combatLevel`/`loyalty`; `domusPets`, `dosePet` and `lastPetDose` also sanitize a non-array `dosed` themselves. Two new tests live in `saveSystem.test.ts` and `domusPets.test.ts` (44 focused tests pass).
- **Proof.** `src/game/cityChronicle.test.ts` (6 tests) covers 0/1/3 hostile powers, non-hostile stances, no mutation, rival war/regulatory/scandal precedence, house short names and source guards. `tests/e2e/city-story-truth.mjs` boots a Magistrate save and reads the header, palace dossier (`Hostile War: 3` plus all three hostile names), hostile and neutral rival dossiers and the villa dossier, captures `world-war-footing-live.png`, then boots a Citizen save and confirms the same clean header, 44 pickables and no War Table nav entry. `civic-role-open-world.mjs` now asserts the absence of the **War Table nav entry** at Citizen instead of banning the phrase from the page. **Verification at this freeze:** lint and build clean, full `npm test` **2,204 pass / 0 fail**, focused E2Es **21** (adds `city-story-truth.mjs`).

### Wave 17 — the guide points at real places

The campaign guide, the milestone strip and the world now share the same truth about where a click lands. `progressionGuide.ts` exports `GuideAnchor` (`household-hub-panel`, `domus-heir-card`, `civic-instruments`) and cards carry an optional `anchor`. The Domus branch is no longer a single "Ascend to Hegemon" prompt: an eligible daughter gets **Send her to the Atlantis Mädchen** (`domus-heir-card`), an enrolled heir gets the remaining-drill count (`domus-heir-card`), and a graduate is sent to the Domus Hub (`household-hub-panel`) instead of back to the camps; the no-heir step is unchanged.

Research now follows the **role** rather than a misleading CTA. `hasResearchInstrument(campaign)` asks the stored `civicInstrumentForRole(currentCivicRole(campaign).id)`; only a research role (Archivist family: Archivist, Scientist, Chemist, Psychiatrist, Eugenicist, Libitinarius) gets `first_research` with `Open the Tech Tree`. Everyone else sees **Open Civic Instruments** pointing at the instruments panel, and the War Table's **Research Tech Tree** button is hidden at the same gate. `App.tsx` keeps a `GUIDE_ANCHORS` whitelist and scrolls the target into view after switching tab; a disallowed tree request gets a toast instead of opening. `CampaignObjectivesPanel` passes `anchor`; `TechTreeModal` exposes `data-testid="tech-tree-modal"` so the proof can assert absence.

**Evidence.** `src/game/progressionGuideLayers.test.ts` (6 tests) covers the Archivist tree, the Citizen non-open, the eligible daughter, the enrolled-heir drill, the graduate hub and the unchanged no-heir step. `tests/e2e/onboarding-codex-handoff.mjs` loads a seeded Domus save, reads **Send her to the Atlantis Mädchen**, clicks **Open Her Heir Card**, and waits for the House & Lineage tab and the heir's **Atlantis Mädchen** button inside the viewport; then loads a Citizen save with the top milestones cleared and checks that the only milestone buttons are **Enter the Civic Quarter** and **Open Civic Instruments** and that clicking either never opens `tech-tree-modal`. The two captures are `docs/screenshots/onboarding-domus-guide-live.png` and `onboarding-domus-cta-landing-live.png`. **Verification at this freeze:** lint and build clean, full `npm test` **2,210 pass / 0 fail**, focused E2Es **22** (adds `onboarding-codex-handoff.mjs`).

### Wave 18 — four more image-mapped surfaces

Wave 18 extends the image pass to four places the player walks through; all four are generated 1024² sheets, not plate crops, and none touches the frozen Wave-6 manifest.

- **Asylum Isle court** carries `asylum_mindweb_mosaic.jpg` — teal/black-violet opus sectile laid out as watchful-eye mandalas with cyan neural filaments (`data-asylum-mindweb-texture-loaded`).
- **Chancery of the Veil's back wall** carries `chancery_veil_velvet.jpg` — near-black violet velvet with gold-thread sigils (`data-chancery-veil-texture-loaded`).
- **The Mädchen training-yard floor** carries `madchen_drill_floor.jpg` — ivory marble and charcoal basalt with crimson chevrons (`data-madchen-floor-texture-loaded`).
- **Palatium steps and acropolis plinth** carry `palace_porphyry.jpg` — purple-red porphyry with eagle-and-laurel gold inlay (`data-palace-porphyry-texture-loaded`).

Each texture loads through the shared marker loader in `ImperiumWorld3DView.tsx` (`loadWorldTexture` accepts the Wave-6 and Wave-18 keys); failure sets a `-fallback` marker and keeps the flat material, and cleanup removes all four marker pairs from the world container. `src/game/worldTexturePass.test.ts` (3 tests) checks marker uniqueness, manifest/JPEG SHA parity and the loader/material/cleanup pins. `tests/e2e/texture-pass.mjs` waits for all four loaded markers with no fallbacks, verifies four network transfers (0.9–1.3 MB each), clicks the **Asylum Isle**, **Chancery of the Veil**, **Mädchen** and **Imperial Palace** landmarks, re-checks the markers after each jump, and writes `docs/screenshots/texture-pass-{asylum,chancery,madchen,palace}-live.png` (1440×1260; shown in `docs/civic-art-direction.md`). **Verification at this freeze:** lint + build clean, full `npm test` **2,215 pass / 0 fail**, focused E2Es **23**, docs 184.

### Wave 20 — the truth pass

Four accepted Wave 19 P1s landed together, without new screens or cards:

- **Household Hub strikes narrate the roll.** `ceremonyForStrike` stages "The Blow Is Struck" with the deed and brand the engine recorded (`Spouse-Beater`, `Executioner`); only `disciplineSpouse` can hold or backfire. `ceremonyForSlaveOrder` returns null for no-op/care orders and reads "The Order Is Carried Out" for a real work_harder/eat_less order.
- **The eugenics theatre reads the ledger.** `beastLabEngine` returns applied cost and clamped ethics/tyranny; the stage's ledger uses them. A consumed sentient now leaves one named Libitinarius remain with a cause; beat IV is an `IN MEMORIAM` in past tense.
- **Licensing obeys the research ladder.** `exchangeTech` enforces the stage gate and rejects no-prerequisite roots; `techLicenseOptions` and the War Table select filter them out. A licence needs an already-researched prerequisite.
- **The Citizen guide lands on a performable post.** `GuideAnchor` adds `civic-role-panel`; the next ready duty carries `focusDutyId`, `App` turns it into a `focusRequest` nonce, and `CivicRolePanel` opens that duty and scrolls its `.domus-duty-panel` into view. `onboarding-codex-handoff.mjs` Part C clicks **Open Civic Instruments**, waits for the next ready duty to be expanded and in view, and captures `onboarding-civic-duty-landing-live.png`.

**Evidence.** `docs/gamedev-team/wave-20/00-synthesis.md` and its four implementation reports; `gamedevWaveGate.test.ts` (8 tests); lint + build clean; full `npm test` **2,237 pass / 0 fail**; docs + parity **184 pass**; 23 focused E2Es. Re-run after the rebuild: `onboarding-codex-handoff.mjs`, `domus-ceremonies.mjs`, `eugenics-cinematic.mjs`, `texture-pass.mjs`, `civic-instruments.mjs`, `war-table-return.mjs`.

### Wave 21 — the Palatium staged, the Deed heard

`W2-PALACE-01` re-stages the Imperial Palace for its landmark camera. The `palace` camera is a front-right three-quarter view `[2.75, 3.55, 3.6] → [0.15, 2.75, −3.95]`; Imperator Aurelian and his two guards now stand on a new dais at the front of a basalt-ashlar hall, with a marble-and-brass throne and oxblood cushion behind him, a pointed portal, pilasters, two lancets and a cornice; the columns have bases and capitals, the plinth is basalt topped with a bordered 4.4×2.0 porphyry inlay, and the dome uses its own darker brass. `tests/e2e/palace-throne.mjs` measures **216 px** subject height, mean dome-crop luma **82.7** and **3.1%** bright pixels; the capture is `docs/screenshots/palace-throne-live.png` (art guide, Wave 21). `W2-AUDIO-12` gives the Deed Cinema sound (`playDeedCue(virtue, beat)` on one/two/three/done with a re-armed score duck and `releaseDuck`) and gives the Mädchen Yard landmark a world cue (`madchen_yard`).

**Evidence.** `palaceStage.test.ts` (2) and updated `worldTexturePass.test.ts`; audio/music tests; lint + build clean; full `npm test` **2,243 pass / 0 fail**; docs + parity + artwork **184 pass**; 24 focused E2Es; post-change re-runs `palace-throne`, `texture-pass`, `city-story-truth`, `world-click-pick`, `world-label-legibility`, `world-perf-budget`, `deed-cinematic`, `domus-ceremonies`, `eugenics-cinematic`, `madchen-yard`.

## IV. The Civic Quarter in 3D — a Blender-built north bank

### What stands there

Across the north bridge, on the island at world coordinates **x = 0, z = -16.2**, stands the **Civic Quarter** — a single Blender-authored GLB (`/models/civic_quarter.glb`) loaded asynchronously with `GLTFLoader` and added to the scene at `quarter.position.set(0, 0.0, -16.2)`. **No runtime rotation is applied**: the glTF export is Y-up, Blender's authored entry on −Y maps to **+Z**, so the gate faces the bridge. The set-piece supplies the forum hall with its aquila, four lit towers/insulae, the gate, the plaza with its obelisk and brass rings, market stalls, lamp posts and cypress planting. Its thirteen `MAT-CQ-*` materials provide the basalt, warm marble, brass, crimson, terracotta, cypress, lantern-amber and cyan/violet holo accents.

- **Decorative only.** The GLB is scenery: it adds no colliders, click targets, duty logic or save data. The three procedural Civic Posts, their labels, the dossier and the **Civic Role** panel are the interaction surface; the quarter is the place you are standing in.
- **Optional with grace.** If `/models/civic_quarter.glb` fails to load, a console warning is logged (`Civic Quarter GLB could not be loaded; procedural landmarks remain.`) and the procedural city stays fully usable.
- **Landmark camera.** The `forum` landmark button is labelled **Civic Quarter & Forum** and frames the quarter at `(0, 1.5, -16.2)`.

![Live browser capture of the Civic Quarter in the walkable world: the Blender GLB's gate, forum hall with aquila and clock, four lit towers, obelisk and cypress on the north-bank island](screenshots/civic-quarter-world-live.png)

*Live capture from the civic E2E (`docs/screenshots/civic-quarter-world-live.png`, 1158 × 720 canvas): the Blender-built quarter loaded in the running client after the **Civic Quarter & Forum** landmark click.*

![Aerial view of the Civic Quarter: the obelisk and plaza ringed by the forum hall, four illuminated insulae, the gate, lanterns and cypress](visuals/civic_quarter_aerial.png)

*The aerial review render (1600 × 900). The hero preview opens this guide; both are rendered by the same generator from the separate studio set-up and neither is part of the 97-plate `src/assets` gallery.*

### Asset record

| Measure | Value |
| :--- | :--- |
| Generator | `scripts/blender/civic_quarter.py` — procedural, fixed constants, no random input, no network, no manual GUI steps |
| Blender | **5.3.1** |
| Exported model | **413** mesh objects · **11,860** vertices · **22,112** triangles |
| Bounds (Blender metres, Z up) | min `[-6.275, -5.35, 0]`, max `[6.275, 5.92, 8.27]` → 12.55 × 11.27 × 8.27 m |
| Materials | 13 `MAT-CQ-*` materials — procedural PBR + emission, no texture maps |
| GLB | `public/models/civic_quarter.glb`, **1,332,264 bytes** (~1.3 MB), SHA-256 `060373179ca4eb218cec571af8e3f77b8deca2c9bb73ccdaf3d8ce0b4ac6300b` |
| Review scene | 414 objects / 22,364 tris — includes the non-exported `STUDIO-FLOOR` review floor |
| Previews | `docs/visuals/civic_quarter_hero.png`, `docs/visuals/civic_quarter_aerial.png` — 1600 × 900 PNG, EEVEE, 48 TAA samples |
| Manifest | [`docs/blender/civic_quarter_manifest.json`](blender/civic_quarter_manifest.json) — generator, coordinates, counts, bounds, materials, export size + SHA-256, audit summary |
| Editable scene | `scripts/blender/civic_quarter.blend` — the model plus the studio lights/cameras for re-renders |

The manifest is written by the same job. Its `exports.glb.sha256` matches the checked-in GLB (verified against the file). The DSH job's temporary logs under `artifacts/` are scratch output (gitignored) and were cleaned after verification; the committed manifest carries the reproducible result.

### How to rebuild — the DSH Blender headless job

The build ran through the **DSH Blender plugin's headless job path**. From the repository root, call the plugin tools (these are DSH tool calls, not shell commands):

```text
blender_run(action="submit", kind="headless", script_file="scripts/blender/civic_quarter.py", outdir="artifacts/blender-civic")
blender_run(action="wait", id="<jobId>")
blender_run(action="collect", id="<jobId>")
```

`submit` returns a job id; `wait` blocks on that id; `collect` returns the logs and artifacts. The script resets to an empty factory scene, builds the **`COL_CIVIC_QUARTER`** model collection (the only collection selected for GLB export), renders the previews from the separate `COL_STUDIO` set-up (the review floor, lights and cameras live there and are never exported), saves the editable `.blend`, and writes the manifest. It prints `MODEL_STATS`, `EXPORTED`, `MANIFEST_WRITTEN` and `DONE_SECONDS`; the latest recorded run reported `elapsedSec: 13.21` in the manifest. `outdir` is scratch output and gitignored; the tidy script does not remove it, so rerun `collect` yourself if you need the logs. The two previews and the four live captures are embedded in this guide; a rebuild overwrites the previews along with the GLB and manifest (the E2E screenshots are not part of the Blender job).

### Audit — what passed, and what it does and does not mean

The generator calls the plugin's **`workflow.audit`** API in the same headless job — `mesh` over the 413 model objects and `scene` over the 414-object review scene — both with **`self_intersect: true`**:

| Audit | Objects | Tris | Result | Zero-defect totals |
| :--- | :---: | :---: | :--- | :--- |
| **Mesh** | 413 | 22,112 | `state: pass` · `verdict: pass` · `clean: true` | 0 boundary edges · 0 non-manifold edges · 0 degenerate faces · 0 loose verts/edges · 0 self-intersections · 0 inverted normals · 0 out-of-bounds · 0 empty; 413 normals checked |
| **Scene** | 414 | 22,364 | `state: pass` · `verdict: pass` · `clean: true` | same zero totals (review floor included); 414 normals checked |

- **Scope.** This is a Blender mesh-integrity audit of the static kit — watertightness/manifoldness, degenerate faces, loose geometry, self-intersection (with `self_intersect=true`), normal orientation, bounds and empties — plus the same checks on the review scene. It is **not** an assembly gate (`gate_*` was not run or claimed), not a physics, collision or navigation pass, and not a runtime performance certificate. The GLB is a static decorative mesh: no animations, no image textures, no LODs.
- **Count the exported thing.** The asset is **413 mesh objects, 11,860 vertices, 22,112 triangles**. The 414-object / 22,364-triangle figure belongs to the full review scene and includes the `STUDIO-FLOOR` floor, which lives in `COL_STUDIO` and is never exported.
- **Audit is optional in the script.** `maybe_run_audit()` returns `available: false` when no DSH kernel is present in a plain Blender run; the recorded job had the kernel and the manifest carries its results. A rebuild outside the plugin can therefore still produce the GLB and previews, but without a fresh audit block.

## V. War Table, foreign campaigns and what remains stage-gated

- **War Table returns at Magistrate+; below it the entry is hidden.** `visibleTheaters` is now simply `allowedTheaters`, so at Magistrate+ the **War Table** is a normal nav entry again; `onNavigateTheater` accepts it whenever `canAccessStageTheater` passes. At earlier stages `wartable` is not in `allowedTheaters`, so the theater clamp in `App.tsx` and a persisted `theater: 'wartable'` both fall back to `world3d` (if accessible) or `polity`. `saveSystem.coerceSavePayload` resolves the requested theater only after the stage allow-list is known: a Magistrate+ save parked at the War Table round-trips as `wartable`, while a below-Magistrate or tampered `wartable` save still repairs to `world3d`. The old render branch and `WarTableView` are live again at Magistrate+.
- **Guides and objectives point at the city first.** `getGuidedNextStep` sends `vetting` players to Examinator-III in the 3D city (**Face Examinator-III**, `theater: 'world3d'`) and `citizen`/`magistrate` players to the Civic Quarter and their role's duty docket. After a duty is sealed the citizen step names the next still-ready post (`Take Post II — …`, `theater: 'world3d'`) instead of jumping to 2D Skills, and only falls back to Skill Points / the first office when no duty is ready. Guided world3d objectives call `spotlightWorld3D()` so clicking them scrolls to and flashes the world (`data-testid="world3d-view"`). `getCampaignObjectives` includes **`vetting`** (`Pass the Trial of Spirit`, CTA `Go to the Trial`, `theater: 'world3d'`) and **`civic_duty`** (`Take your first civic duty in the Quarter`, CTA `Enter the Civic Quarter`, `theater: 'world3d'`, done once `civicRole.lastResult` exists). Objectives keep their own `theater` (the App no longer rewrites a `wartable` objective to `world3d`); the War Table is reached from the nav at Magistrate+. The 3D theater is in `getAllowedTheatersForStage('vetting', …)` and `getAllowedTheatersForStage('citizen', …)`; `canAccessStageFeature(campaign, 'world3d')` is true from the start.
- **The frontier was removed from the view.** The old Barbarian Frontier / warlord set-piece, its `entity_barbarians` entity, its launch prop and its game map entry are gone from `ImperiumWorld3DView.tsx`; its island at x = 0, z = -16.2 is now the walkable Civic Quarter. (`BarbarianFrontierSimulator` still exists in `src/components/world3d/worldSimulators.ts` for its existing unit tests; the view no longer imports or renders it.)
- **Foreign campaigns are live again at Magistrate+.** `launchCombatMission` no longer rejects `missionType === 'siege' || missionType === 'assassination'`; launches still go through `canLaunchCombatMission`, so the stage gate (Magistrate+) and every other precondition hold. A 3D AP Siege or Assassination opens `CombatArena3D`; when it concludes, `handleConcludeCombat` returns a foreign campaign to the **War Table**, while `brawl` / `gladiator_games` still return to `polity` and `vetting_duel` to `world3d`. The real-time *Gladiator Games* arena show, the *Regula Octava* vetting duel and the *Alley Brawl* are untouched. `tests/e2e/war-table-return.mjs` proves the restored nav, both launch buttons and a live 3D AP Siege (`Bastion Enforcer`, `Regulatory Siege Turret`).
- **What remains absent.** The old Barbarian Frontier / warlord set-piece is still gone from the view (the Civic Quarter occupies that island). The legacy `WarTableView`, `declareWar`, and the foreign-affairs data and engines are not dormant any more at Magistrate+: they are the play surface for foreign campaigns. Below Magistrate the War Table stays hidden and legacy `wartable` saves/redirects repair to `world3d`. Older guides that describe a permanently retired War Table are historical; this section is the current contract.

## VI. The quiet workspace — tidy, skills and the Blender bridge

### `npm run tidy`

`npm run tidy` runs `node scripts/clean-workspace.mjs`. It removes only three kinds of local noise and prints exactly what it found:

| Target | Rule | Kept |
| :--- | :--- | :--- |
| **`.DS_Store` files** | every `.DS_Store` under the workspace, recursively, **skipping `.git/` and `node_modules/` entirely** | everything else, including hidden source files |
| **`tests/e2e/*.log`** | non-recursive, files directly in `tests/e2e` ending in `.log` | every non-log file in `tests/e2e` (the script counts them), and any subdirectory |
| **`artifacts/blender-smoke/`** | removed recursively | all other artifacts (and `artifacts/` is gitignored) |

- **Dry run first.** `npm run tidy -- --dry-run` (equivalently `node scripts/clean-workspace.mjs --dry-run`) lists every candidate and deletes nothing; without `--dry-run` it deletes only those candidates. At documentation time a dry run listed 4 `.DS_Store` files (root, `dist/`, `src/`, `tests/`), 0 e2e logs, 0 smoke directories, and reported 119 non-log files kept in `tests/e2e` — counts will vary by machine.
- **Safe by construction.** The workspace root is derived from the script's own file URL, not `process.cwd()`, and the script refuses to run if the workspace root (with `package.json`) is not found. Every deletion target is resolved and checked to be strictly inside the root before removal. Unreadable directories are reported and left alone. The script scans for `.DS_Store` only; it does not touch `.git/` or `node_modules/`.
- **Also from the pass.** The stray empty tracked file **`Bn`** at the repository root was removed from the repository in the same cleanup pass; the tidy script does not know about it. The `.gitignore`-style noise rules above are all the script itself enforces.

### Local skills and the DSH Blender plugin

- **`.agents/skills/lex-blender-world-art/SKILL.md`** — the repo-specific companion to the DSH `blender-modeling` skill: generator scripts under `scripts/blender/`, GLB output under `public/models/`, previews and manifests, headless job flow, audit scope, and Three.js loading/disposal notes.
- **`.agents/skills/lex-civic-role-design/SKILL.md`** — the hard design frame for this pass: the walkable 3D city is the main experience; **no** world map, conquest, invasion, foreign attack, siege or raid content; local stakes (trust, role XP, light effects) first; seven roles with distinct verb sets; no new mandatory subsystem.
- These are plain Markdown instruction files for agents (discovered from `.agents/skills/`); they are not runtime code, not game content and not a build dependency.
- **Installed DSH plugin.** The active DSH profile has **`dsh-blender-plugin` 3.1.0-alpha.2** installed. It contributes the six `blender_*` tools — `blender_inspect`, `blender_op`, `blender_py`, `blender_run`, `blender_see`, `blender_session` — and the `blender-modeling` skill. It is a DSH profile plugin, not an entry in this repo's `package.json` or a project dependency.

### Computer Use and the Blender bridge

Computer Use was checked separately from the asset build; it is desktop automation, not a modelling bridge. On this macOS host `cua.getCapabilities()` reported `accessibility: true`, `screenRecording: true`, `sessionLocked: false` and `systemInput: true`. Through Computer Use the running Blender window was read and an app-level **`Escape`** key was sent to it. That does not connect the GUI to the DSH Blender gateway: `blender_session(action="list")` showed **zero** visible sessions during this pass, so the build, renders, audit and manifest all came from the **headless `blender_run` job** described in §IV. A GUI Blender would have to be connected explicitly through `blender_session`; nothing in the asset path depends on one.

## VII. Verification

```bash
# 1. Quiet workspace — inspect the candidates, then delete only those three classes
npm run tidy -- --dry-run
npm run tidy

# 2. Headless Blender rebuilds (DSH plugin tool calls, NOT shell commands), from the repo root:
#    Quarter:
#    blender_run(action="submit", kind="headless", script_file="scripts/blender/civic_quarter.py", outdir="artifacts/blender-civic")
#    Characters:
#    blender_run(action="submit", kind="headless", script_file="scripts/blender/civic_characters.py", preload="workflow.audit", workdir="<repo>", outdir="artifacts/blender-characters")
#    Then for either job:
#    blender_run(action="wait", id="<jobId>")
#    blender_run(action="collect", id="<jobId>")

# 3. Docs directory, one-H1, valid links, unique artwork, satire/legacy guards
./node_modules/.bin/tsx --test src/game/docs.test.ts

# 4. Mechanic/doc parity registry and the artwork catalogue
./node_modules/.bin/tsx --test src/game/docParityRegistry.test.ts
./node_modules/.bin/tsx --test src/game/artworkCatalog.test.ts

# 5. Civic engine/panel, progression and in-world speech-overlay suites
./node_modules/.bin/tsx --test src/game/civicRoleEngine.test.ts
./node_modules/.bin/tsx --test src/game/civicRolePanelUi.test.ts
./node_modules/.bin/tsx --test src/game/progressionGuide.test.ts
./node_modules/.bin/tsx --test src/game/vettingSpeechOverlayUi.test.ts

# 6. Focused real-browser E2Es (Chrome/CDP; write the docs/screenshots/*.png captures)
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/vetting-in-world.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/civic-role-open-world.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/marble-remains.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/chancery-district.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/nocturne-district.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/dark-verbs-full.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/officina-rites.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/texture-decal.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/texture-expansion.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-click-pick.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-label-legibility.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/aether-sanctuary.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/office-cast.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/onboarding-codex-handoff.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/texture-pass.mjs
```

- `docs.test.ts` — every `docs/*.md` guide is in the master directory, every doc reference resolves, every exposed doc has exactly one H1, embedded artwork exists and is unique per document, the 97-plate gallery is complete, and the retired-combat/doctrine scans stay clean.
- `docParityRegistry.test.ts` — duplicated mechanic tuples across owner guides vs. the engine. It is **not** a civic-role suite; both new guides are registered in `DOCUMENTATION.md` so the directory check sees them.
- `artworkCatalog.test.ts` — the 97-plate `src/assets/images/` catalogue stays exact. The Civic Quarter previews, character previews (`docs/visuals/`) and live captures (`docs/screenshots/`) are **not** plates; this guide embeds each image it uses once, and `DOCUMENTATION.md` embeds none of them.
- `civicRoleEngine.test.ts` / `civicRolePanelUi.test.ts` — the total office→role map, seven roles × three duties × two choices, rank thresholds, XP/trust/effect clamping, once-per-cycle locks, `lastResult`, chronicle cap, save normalisation, and the panel's header/meters/status/choice/result/Escape behaviour.
- `progressionGuide.test.ts` — the vetting-stage `world3d` allow-list and the stage-gated War Table feature assertions.
- `civicInstruments.test.ts` — 5 tests for the role-bound Civic Instruments: Archivist/Envoy/Steward mapping, leadership-role handling, allied-only licence options and tiers, trade-offer/engine parity, corridor stats and research counts.
- `vettingSpeechOverlayUi.test.ts` — 8 tests for the in-world speech overlay: the frozen props contract, pending-inquiry derivation through the shared engine, near/far rendering, one reply per authored option, verdict → Continue, the duel CTA, accessibility/motion-safety, and the right-column/palette placement.
- `tests/e2e/vetting-in-world.mjs` — the live browser proof of Stage 1: 3D Imperium is in the vetting-stage nav, the Examinator GLB is requested, the first inquiry renders at least two replies, four inquiries are answered (accepted verdicts), the duel bubble + CTA appear, the `enter` battle transition gives way to `combat-arena-3d`, and the transition clears. It writes `docs/screenshots/vetting-in-world-live.png` (1440 × 900).
- `tests/e2e/civic-role-open-world.mjs` — the live browser proof of Stage 2+: nav has no War Table, citizen has 3 civic posts/duties, the Civic Quarter GLB and all three character GLBs load, a duty resolved from a Civic Post persists `civicRole`, a non-blank quarter canvas renders, the office switch to Vetting Agent changes the three duty ids, the Asylum landmark opens `entity_asylum` → `entity_medicus_animi`, and `civic-role-quarter-live.png` (1440 × 1120 top page), `civic-role-panel-live.png` (1440 × 900), `civic-quarter-world-live.png` (1158 × 720 canvas) and `asylum-isle-live.png` are written. **Marble coverage moved to `marble-remains.mjs` in Wave 5** (same zero-remains → seeded-3 flow, now two shorter Chrome lifetimes under the macOS BTM window).
- `tests/e2e/marble-remains.mjs` — The Marble clean → seeded-3 remains via Save/Load; `entity_libitinarius`, `0/3` → `3/3 biers shrouded`, three board lines, `marble-live.png`. `chancery-district.mjs` — Chancery Cursus/Lacuna, The Margin GLB, Markus/Margin dossiers, `chancery-live.png`. `nocturne-district.mjs` — Nocturne five live ledger lines, Tapster GLB, `nocturne-live.png`. `dark-verbs-full.mjs` — Imperator seed, Sentence and Whisper deltas, two captures. `officina-rites.mjs` — Magister GLB, Bloodline Ledger, Gutter cut, ledger lines. `texture-decal.mjs` — the two Wave-5 Basilica image-mapped surfaces and their load markers, `basilica-rose-textured-live.png`. `texture-expansion.mjs` — all eight Wave-5/6 texture success markers at four cameras, blocked-URL fallbacks, four `texture-expansion-*-live.png` captures (re-run after the Wave-7 sand adoption). `world-click-pick.mjs` — a real CDP mouse click on the overview canvas selects `entity_gladiator_arena` (`world-click-pick-live.png`); double-click on a pickable does not walk; clicking ground at `[1.0, 0, 9.1]` walks (HUD IDLE→MOVE→IDLE; Wave 8 moved the open-ground point). `world-label-legibility.mjs` (Wave 7) — six overview title em sizes ≥11 px, safe area, 0 overlaps, venue/actor hidden, before/after captures. `world-perf-budget.mjs` (Wave 7) — reads draw-call/triangle telemetry at six landmark cameras, `perf-budget-overview-live.png`; re-run after the Wave-8 outline merge. `aether-sanctuary.mjs` (Wave 8) — Sanctuarium Aetheris landmark, `entity_flamen_aetheris`, five board rows, Flamen line, Flamen GLB, roster hall dossier, `aether-sanctuary-live.png`. `office-cast.mjs` (Wave 8) — all five keeper GLBs, chips and dossiers, `office-cast-live.png`. `civic-instruments.mjs` (Wave 9) — Scientist→Archivist research (0→2), Diplomat→Envoy licence (`Doctrinal Kernel`, 182 DA), Debt Collector→Steward corridor (routes 1→2, DA 2000→1800, +71 DA/cycle) with the other cards locked; `civic-instruments-live.png`. `war-table-return.mjs` (Wave 10) — Magistrate+ nav includes the War Table; both siege and assassination buttons render; a 3D AP Siege mounts `CombatArena3D` with `Bastion Enforcer` / `Regulatory Siege Turret`; `war-table-return-live.png` and `war-table-siege-live.png`.

## VIII. Source map

| Area | Where |
| :--- | :--- |
| Role/duty engine, rank/trust constants, `performCivicRoleDuty`, `normalizeCivicRoleState` | `src/game/civicRoleEngine.ts` |
| `CivicRoleId`, `CivicRoleState`, `CampaignState.civicRole`, `PolityChronicleEntry.kind` (`civic_life`) | `src/game/types.ts` |
| Initial state and save normalisation | `src/game/strategyEngine.ts` (`createInitialCampaign`), `src/game/saveSystem.ts` (`normalizeCivicRoleState`, `coerceSavePayload` stage-gated War Table coercion) |
| Civic Instruments (research / licensing / trade), role gating and panel | `src/game/civicInstruments.ts`, `src/components/CivicInstrumentsPanel.tsx`, `src/game/strategyEngine.ts` (`listOpenableTradePairs`), `src/App.tsx` callbacks, `tests/e2e/civic-instruments.mjs` |
| War Table restored at Magistrate+, foreign launches and return theater; legacy coercions | `src/App.tsx` (`visibleTheaters`, `onNavigateTheater`, `launchCombatMission`, `handleConcludeCombat`), `src/game/saveSystem.ts` (`coerceSavePayload`), `tests/e2e/war-table-return.mjs` |
| City chronicle: live Hostile War footing, rival legation line, short house names | `src/game/cityChronicle.ts`, `src/game/cityChronicle.test.ts`, `tests/e2e/city-story-truth.mjs` |
| Wave 17 guide layers: anchors, Domus / Mädchen steps, role-gated research and Tech Tree | `src/game/progressionGuide.ts`, `src/game/progressionGuideLayers.test.ts`, `src/App.tsx`, `src/components/CampaignObjectivesPanel.tsx`, `src/components/TechTreeModal.tsx`, `src/components/WarTableView.tsx`, `tests/e2e/onboarding-codex-handoff.mjs`, `docs/screenshots/onboarding-domus-guide-live.png`, `docs/screenshots/onboarding-domus-cta-landing-live.png` |
| Civic Role panel | `src/components/CivicRolePanel.tsx` |
| Civic Posts, character GLBs (Examinator, Markus, Veteran Citizen), forum landmark, dossier action, atmosphere (skyline, eclipse, blood/pennants/crowd, crisp ink-edge outlines), hero layout | `src/components/ImperiumWorld3DView.tsx` |
| The Marble / Libitinarius: court, biers, shrouds, Weighing Table, reading lattice, brazier; `entity_marble`/`entity_libitinarius`; Remains board; proximity bubble | `src/components/ImperiumWorld3DView.tsx`, `src/game/marbleStory.ts` |
| Officina Generis / Bloodline Ledger / Magister GLB / Broker’s Scale / Three Dark Verbs | `src/components/ImperiumWorld3DView.tsx`, `src/components/WorldRitesPanel.tsx`, `src/game/bloodlineRegistry.ts`, `src/game/worldRites.ts`, `public/models/magister_generis.glb` |
| The Nocturne tavern & Vice Domus + Tapster GLB; live ledger; landmark & entities | `src/components/ImperiumWorld3DView.tsx`, `src/game/nocturneStory.ts`, `public/models/nocturne_tapster.glb` |
| Chancery of the Veil + The Margin GLB; Cursus/Lacuna live ledger; seated Markus | `src/components/ImperiumWorld3DView.tsx`, `src/game/chanceryStory.ts`, `public/models/chancery_scribe.glb` |
| Image-mapped surfaces: rose-window decal GLB + marble apse plane (Wave 5); six Wave-6 surfaces (Nocturne mural + bronze, seam-audited arena sand, opus apron, damask banners, basalt columbarium); loader/markers/disposal | `public/models/basilica_rose_window.glb`, `public/textures/`, `scripts/blender/textures/`, `scripts/blender/basilica_rose_window.py`, `src/components/world3d/worldTextures.ts`, `src/components/ImperiumWorld3DView.tsx` |
| Texture provenance, seam audit / manifests | `docs/blender/basilica_rose_window_manifest.json`, `docs/blender/texture_sources_manifest.json`, `docs/blender/generated_textures_manifest.json`, `docs/blender/texture_seams_manifest.json`, `scripts/blender/textures/seam_audit.py` |
| Wave 18 image-mapped surfaces: asylum court, chancery velvet, Mädchen drill floor, palace porphyry; loader, markers, cleanup | `src/components/world3d/worldTexturesWave18.ts`, `public/textures/{asylum_mindweb_mosaic,chancery_veil_velvet,madchen_drill_floor,palace_porphyry}.jpg`, `src/game/worldTexturePass.test.ts`, `tests/e2e/texture-pass.mjs` |
| Label LOD (far-tier 12 px target, safe area), renderer telemetry + label QA probe | `src/components/ImperiumWorld3DView.tsx` (`districtFarScale`, `publishWorldPerfTelemetry`, `__lexWorldLabelQa`) |
| Wave-7 gates and reports | `tests/e2e/world-label-legibility.mjs`, `tests/e2e/world-perf-budget.mjs`, `docs/gamedev-team/wave-7/01-label-gate.md`, `02-perf-budget.md`, `03-texture-depth.md` |
| Wave-8 Aetherium, keeper GLBs, outline budget and gates | `src/game/aetherSanctuaryStory.ts`, `public/models/aether_flamen.glb`, `public/models/{chemist_magister_chemiae,psychiatrist_medicus_mentis,executioner_carnifex_imperii,libitinarius_undertaker,eugenicist_magister_generis}.glb`, `src/components/world3d/inkOutlineBudget.ts`, `tests/e2e/aether-sanctuary.mjs`, `tests/e2e/office-cast.mjs`, `docs/gamedev-team/wave-8/` |
| In-world Trial of Spirit (speech balloon, approach hint, verdicts, duel CTA) | `src/components/VettingSpeechOverlay.tsx`, `public/models/examinator_iii.glb` |
| FF7-style battle transition; battle call / verdict cues; world and combat music moods | `src/components/BattleTransition.tsx`, `src/game/audio.ts`, `src/game/musicEngine.ts`, `src/index.css`, `src/App.tsx` |
| Walkable bounds (quarter reach) | `src/components/world3d/worldSimulators.ts` (`SOVEREIGN_BOUNDS`) |
| Duty callback, toast, stage/theater filter, War Table & foreign-campaign launch/return | `src/App.tsx` |
| `world3d` from vetting, guided steps, `vetting` + `civic_duty` objectives | `src/game/progressionGuide.ts` |
| Civic Quarter generator, editable scene, GLB, manifest, previews | `scripts/blender/civic_quarter.py`, `scripts/blender/civic_quarter.blend`, `public/models/civic_quarter.glb`, [`docs/blender/civic_quarter_manifest.json`](blender/civic_quarter_manifest.json), `docs/visuals/` |
| Character generator, editable scene, GLBs, manifest, previews | `scripts/blender/civic_characters.py`, `scripts/blender/civic_characters.blend`, `public/models/examinator_iii.glb`, `public/models/civic_citizen.glb`, `public/models/markus_vellus.glb`, [`docs/blender/civic_characters_manifest.json`](blender/civic_characters_manifest.json), `docs/visuals/character_*_preview.png` |
| Art, ink-woodcut, character and audio direction | [`docs/civic-art-direction.md`](civic-art-direction.md) |
| Workspace tidy | `scripts/clean-workspace.mjs` |
| Local agent skills and DSH plugin | `.agents/skills/lex-blender-world-art/SKILL.md`, `.agents/skills/lex-civic-role-design/SKILL.md`, DSH profile package `dsh-blender-plugin@3.1.0-alpha.2` |
| Verification | `src/game/civicRoleEngine.test.ts`, `src/game/civicRolePanelUi.test.ts`, `src/game/vettingSpeechOverlayUi.test.ts`, `src/game/progressionGuide.test.ts`, `src/game/docs.test.ts`, `src/game/docParityRegistry.test.ts`, `src/game/artworkCatalog.test.ts`, `src/game/textureDecalAsset.test.ts`, `src/game/worldTextures.test.ts`, `src/game/aetherSanctuaryStory.test.ts`, `src/game/inkOutlineBudget.test.ts`, `tests/e2e/vetting-in-world.mjs`, `tests/e2e/civic-role-open-world.mjs`, `tests/e2e/marble-remains.mjs`, `tests/e2e/chancery-district.mjs`, `tests/e2e/nocturne-district.mjs`, `tests/e2e/dark-verbs-full.mjs`, `tests/e2e/officina-rites.mjs`, `tests/e2e/texture-decal.mjs`, `tests/e2e/texture-expansion.mjs`, `tests/e2e/world-click-pick.mjs`, `tests/e2e/world-label-legibility.mjs`, `tests/e2e/world-perf-budget.mjs`, `tests/e2e/aether-sanctuary.mjs`, `tests/e2e/office-cast.mjs` |

- See also: [docs/civic-art-direction.md](civic-art-direction.md), [docs/gameplay-complete-guide.md](gameplay-complete-guide.md), [docs/office-practica.md](office-practica.md), [docs/ai-architecture-multi-llm-and-testing.md](ai-architecture-multi-llm-and-testing.md), [docs/feature-overview-good-and-evil.md](feature-overview-good-and-evil.md), [docs/living-world-dispatches.md](living-world-dispatches.md), [docs/lore-doctrine-and-culture.md](lore-doctrine-and-culture.md), [docs/artwork-gallery.md](artwork-gallery.md)
