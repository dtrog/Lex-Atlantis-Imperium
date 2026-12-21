# Civic Life & the Quarter — The City Is the Game

> **Codex Classification:** Volumen XV (*Vita Civica*) · The Civic Quarter, the Seven Roles & the Walkable City
> **Principium:** *"Urbs non triumphus est; civitas est."* — The city is not a triumph; it is a citizenship.
> **Archival Seal:** *Recorded by the Chancery of Markus Vellus, Magister Umbrae (§2.10), from the three Civic Posts of the Quarter*

![The Civic Quarter from the bridge approach: the forum hall and its aquila, four lit towers, the gate, obelisk and lanterns](visuals/civic_quarter_hero.png)

> *Markus Vellus:* "Fold the war maps. The Imperium is no longer a table of distant frontiers; it is the bridge you cross, the queue at the post, the lamp you pay for. First the Examinator weighs your soul at the Gate of Initiation; then seven roles wait in the Quarter, three duties each, two ways to answer. The ledger will remember which way you chose — and so will the neighbours."

## The pivot — the city is the stage

The current centre of play is the **walkable 3D city**, and its civic heart is the **Civic Quarter**. The old campaign-economy layer remains in the archive; what you *play* now is local and civic.

- **No world map, no foreign attack.** The new gameplay does not send you to a War Table, a province picker, or a foreign campaign. Your Doctrinal Office decides a **civic role**; the role gives you **three duties**; each duty has **two authored choices** that move role XP and civic trust, plus at most a light, bounded campaign effect.
- **The 3D theater opens at Stage 1 (`vetting`).** `getAllowedTheatersForStage('vetting', false)` is `['polity', 'world3d', 'codex']` (citizen adds `skills` and `armory`), so the **3D Imperium** tab is in the campaign nav from the very first stage. Before vetting completes it is headed **The Trial of Spirit · Examinator-III in the Living City**; afterwards it is **3D Atlantis · Civic Quarter & Living City**. The **War Table** entry (`wartable`) is filtered out of that nav (see §V, *What was retired from play*).
- **The Trial comes first — in the world.** The stage-1 guide (`getGuidedNextStep`) reads **Face Examinator-III** and targets `world3d`; the `vetting` objective (**Go to the Trial**) also has `theater: 'world3d'`. Walk up to Examinator-III in the plaza, answer his four authored inquiries from the speech bubble, and launch the Regula Octava duel from the final bubble. The walk-up protocol and the FF7-style battle transition are in §III; the art and audio direction is in [`docs/civic-art-direction.md`](civic-art-direction.md).
- **The city is the hero of the page.** The 3D viewport is full-width and `80vh` tall (`min 600px`, `max 980px`); the dossier and the roster sit below it in a two-column grid, and the **Civic Role** panel comes after them. The camera opens on the `vetting` landmark (`Trial of Spirit · Examinator`) during the Trial and on a farther `overview` (`[0, 22, 30]` → `[0, 1.3, -4.6]`) afterwards.
- **Everything hangs off your office.** Switch office in Polity → Offices and your role, the duty at each of the three posts and its duty docket switch with it. Progress you earned in earlier roles stays on the books.
- **The rest of this guide** is the contract: the in-world Trial of Spirit, the seven roles and 21 duties, the rank/trust/save rules, the screen flow, the Blender-built Quarter and its audit, the retired surfaces, and the workspace tools added with the pass.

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

- **Full-width viewport.** The canvas wrapper is `w-full h-[80vh] min-h-[600px] max-h-[980px]` in a full-width grid row; the **3D Imperium** tab is available from Stage 1 (`vetting`). The camera opens on the `vetting` landmark (*Trial of Spirit · Examinator*) and selects `entity_examinator` until the Trial is over; afterwards it opens on the `overview` camera `[0, 22, 30]` → `[0, 1.3, -4.6]` and the selected entity is `entity_palace_holo`.
- **Below the world.** The dossier and the quick roster share a `grid-cols-1 lg:grid-cols-2` block under the viewport; the **Civic Role** panel is mounted after that block. The **Imperial Plate Archive** is collapsed to a single "open" row by default so the 3D scene stays the focus.
- **Conditional heading.** With vetting incomplete the view is headed **The Trial of Spirit · Examinator-III in the Living City**; once vetting is complete it reads **3D Atlantis · Civic Quarter & Living City**. The header also says it plainly: *there is no world map and no war abroad*.
- **Walkable bounds and camera.** `SOVEREIGN_BOUNDS` is `minX -14 … maxX 14`, `minZ -24 … maxZ 14` — the extended `minZ` reaches the whole Civic Quarter island. Walk with WASD / arrows, single-click the ground, or double-click the ground; a single click on a character/building still opens its dossier. The **Civic Quarter & Forum** landmark frames the Blender quarter.
- **Trial vs civic round.** While vetting is incomplete the speech overlay is live and the Civic Posts and the Civic Role panel are absent. Once `campaign.vetting.completed` is true the overlay is gone and the three Civic Posts and the panel are mounted.

### The Trial of Spirit in the world (Stage 1)

`getAllowedTheatersForStage('vetting', false)` is `['polity', 'world3d', 'codex']`. The guided step for Stage 1 is **Face Examinator-III** (`theater: 'world3d'`), and the `vetting` objective (CTA **Go to the Trial**) also targets `world3d`, so the Trial is now a walk-up conversation rather than a Polity form.

- **Examinator-III on the ground.** He is the Blender GLB `public/models/examinator_iii.glb` (see [`docs/civic-art-direction.md`](civic-art-direction.md) §III), standing at the Gate of Initiation at `(-2.75, 0.95)` with a cyan audience halo and a static *Vetting Agent · Trial of Spirit* label. He is the pickable entity **`entity_examinator`** and has a dossier entry: name `Examinator-III` (or the campaign's `vettingAgentName`), subtitle `Vetting Agent · Trial of Spirit N/4`, the next pending inquiry in its description, and a stats line `Trial of Spirit N/4 inquiries · duel pending | Regula Octava won`. He turns to face the sovereign and idles with a small bob. The other dynamic name sprites (Imperator, guards, citizens) are suppressed until vetting completes so this close-up and the speech bubble stay readable; full labels return afterward.
- **Proximity.** The speech overlay wakes when the sovereign is within **4.4** world units of the Examinator. The hero spawns within that radius (`[0, 0.02, 1.8]`), and the `vetting` landmark camera frames him. If you walk away, only the compact **approach hint** remains (`vetting-approach-hint`); its **Face Examinator-III** button teleports the sovereign to `(-1.75, 2.15)`, marks him near and jumps the camera to the `vetting` landmark.
- **The speech bubble.** `src/components/VettingSpeechOverlay.tsx` shows one inquiry at a time in a right-hand column of at most `42%` / `560 px` (`sm:w-[min(42%,560px)]`) over the live world, with only the balloons capturing pointer events: an FF7-style name ribbon `EXAMINATOR-III · VETTING AGENT`, a circular 2D avatar, the pillar chip, clause reference, `Inquiry N of 4`, the serif question, and **two or three reply buttons** — exactly the authored options (`vet_ethical` 3, `vet_doctrinal` 2, `vet_loyalty` 2, `vet_morality` 3; ten in all). The test-id family is `vetting-speech-overlay`, `vetting-speech-bubble`, `vetting-choice-<idx>`, `vetting-verdict-bubble` (`data-accepted`), `vetting-verdict-continue`, `vetting-duel-bubble`, `vetting-duel-cta-world`, `vetting-approach-hint`, `vetting-seal-bubble` (edge state).
- **Answer → verdict → Continue.** Answering calls `onAnswerVetting(inquiryId, optionIndex)` → `answerVettingInquiry(campaign, …)` in `App.tsx`; the overlay then holds the question and shows a `Verdict · Accepted` or `Verdict · Refused` card with the engine's feedback. **Continue** clears the verdict: an accepted reply advances to the next pending inquiry, a refused one returns to the same inquiry. `audioEngine.playVettingVerdict(accepted)` sounds on the answer, from either the in-world overlay or the Polity panel. When all four inquiries are recorded and the duel is not won, the bubble becomes the **Regula Octava** call to arms — “All four inquiries are recorded. Only the sand remains.” — with **Enter the Regula Octava Duel** (`vetting-duel-cta-world`). When the duel is already won but vetting is not sealed, the restrained `vetting-seal-bubble` shows instead.
- **Into the duel.** The CTA calls `onLaunchVettingDuel()` → `launchCombatMission(..., 'vetting_duel')`. On the theater change `App.tsx` mounts `BattleTransition` (`mode="enter"`, label `Regula Octava · Vetting Duel`, `data-testid="battle-transition"`) and calls `audioEngine.playBattleCall()`; the overlay's JS timer dismisses it after 1080 ms (240 ms under reduced motion), with CSS animations of 900–1050 ms. The duel then mounts in `CombatArena3D`. Leaving combat plays the `exit` transition (*The City Waits*). The full transition and audio direction is in [`docs/civic-art-direction.md`](civic-art-direction.md) §V–VI.
- **E2E proof.** `tests/e2e/vetting-in-world.mjs` (run with `E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1`) boots the client at the vetting stage, checks **3D Imperium** is in the nav, enters the world, sees the Examinator GLB requested, the speech overlay and at least two replies on the first inquiry, answers all four inquiries with the aligned first reply (asserting `data-accepted="true"` on every verdict), waits for the duel bubble and CTA, clicks it, sees the `enter` transition and then `combat-arena-3d` for the Regula Octava, and sees the transition clear. It writes `docs/screenshots/vetting-in-world-live.png` (1440 × 900).

![Live capture of the in-world Trial of Spirit: Examinator-III's GLB beside the plaza, the first inquiry in the right-hand speech column (Inquiry 1 of 4), an accepted verdict and Continue beneath it, and the Examinator dossier below the world](screenshots/vetting-in-world-live.png)

*Live capture from the vetting E2E (`docs/screenshots/vetting-in-world-live.png`, 1440 × 900): the Examinator-III GLB, inquiry 1/4 just answered, an **accepted** verdict with **Continue**, and the dossier/roster below the full-width world.*

### The civic round on screen (Stage 2+)

Once the Trial is sealed the 3D view is headed **3D Atlantis · Civic Quarter & Living City**, and the three procedural **Civic Posts** and the **Civic Role** panel are mounted. The old flow then applies:

1. **The posts.** The Civic Posts stand on the citizen promenade at `(-1.9, 7.1)`, `(0, 7.9)` and `(1.9, 7.1)` (labels *Civic Post I*, *II*, *III*; entities **`entity_civic_post_0`**, **`entity_civic_post_1`**, **`entity_civic_post_2`**). Each is clickable in the 3D world and listed in the roster. A post carries the current role's duty for its post number, not a fixed duty: `name` is the duty title, `subtitle` is `<Role> · <verb> · Civic Post <I|II|III>`, the description is `description + scene`, and the stats line reads `Civic trust N/100 · Rank R · Ready for duty` (or `Sealed this cycle`, or the lock reason).
2. **The dossier.** Select a post to open its dossier, now below the world. Its action button is **`Open Duty: <verb>`**; for a sealed or locked duty it is disabled and reads **Duty sealed this cycle** or **Locked — rank <N> required**. Pressing it sets the panel's focus, scrolls the **Civic Role** panel into view and expands that duty's decision region when the duty is ready. (The panel's own **Start duty** button does the same without walking to the post.)
3. **The Civic Role panel** (`data-testid="civic-role-panel"`), below the world and the dossier/roster block. Header: kicker `Civic Role · <verb>`, the role's name and Latin, its summary, a **Rank** badge (`I`–`V`) and `Duties this cycle N/3 sealed`. Two meters: **Role XP** (`xpIntoRank / band width XP`, or `N XP · highest rank`) and **Civic trust** (`N/100`). After a seal it shows the live result banner (`data-testid="civic-duty-result"`, `role="status"`, `aria-live="polite"`): `Duty sealed · <duty title>` followed by the choice label and its outcome text — only while the result belongs to the current cycle. The three duty cards (`data-testid="civic-duty-<dutyId>"`, `data-status="ready|sealed|locked"`) show the verb chip, the status pill (**Ready**, **Sealed this cycle**, **Locked**), the title, description, the Post numeral and the scene. A disabled duty prints its reason (`data-testid="civic-duty-reason-<dutyId>"`).
4. **The decision.** A ready card expands (`data-testid="civic-duty-decision-<dutyId>"`) into the description and quoted scene plus the two choice buttons (`data-testid="civic-duty-choice-<choiceId>"`). Each button prints the choice label and its `detail` (the trade-off with numbers, e.g. `+18 XP, +6 trust, +1 ethical`); inaccessible choices are disabled with `Unavailable` and their reason. `Esc` closes the open decision.
5. **The seal.** A choice calls `onPerformCivicDuty(dutyId, choiceId)` → `performCivicRoleDuty(campaign, dutyId, choiceId)` in `App.tsx` → toast with the engine message; on success a seal-stamp sound plays and the new campaign becomes state. The panel re-renders from the new campaign: the duty is **Sealed this cycle**, XP and trust have moved, the result banner appears and the `civic_life` chronicle entry is written. A refusal leaves the campaign unchanged and the message explains why.

![Live capture of the Civic Role panel below the world after sealing The Water Rota as a Citizen: 1/3 duties sealed, role XP 16/30, civic trust 46/100, sealed/ready/locked duty cards, the sealed dossier button above and the atlas below](screenshots/civic-role-panel-live.png)

*Live capture from the civic E2E (`docs/screenshots/civic-role-panel-live.png`, 1440 × 900): the **Civic Role** panel **below** the world after **The Water Rota** was sealed — Citizen, cycle 1: result banner, 1/3 sealed, XP 16/30, trust 46/100, Post I sealed, Post II ready, Post III locked at rank I (14 XP short of rank II). The dossier's disabled “Duty sealed this cycle” button is just above.*

![Live capture of the top of the 3D Imperium page after the duty: the Next Step banner, the two-row landmark bar, the full-width Imperium Overview with gothic skyline, the civic posts, arena and quarter, and the hero-sized city](screenshots/civic-role-quarter-live.png)

*Live capture from the civic E2E (`docs/screenshots/civic-role-quarter-live.png`, 1440 × 1120 top-page clip): the top of the page after the duty — the Next Step banner, the landmark bar with **Trial of Spirit · Examinator** and **Civic Quarter & Forum**, the Doctrinal Offices chips, and the full-width **Imperium Overview** of the living city. The dossier, roster and role panel sit below the fold.*

**Browser E2E.** `tests/e2e/civic-role-open-world.mjs` (run with `E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1`) boots the real client, unlocks the citizen stage through the normal Save/Load flow, and verifies: the campaign nav contains no **War Table**; **3D Imperium** is available at `citizen`; the panel shows three duties and the roster three Civic Duty posts; the Civic Quarter GLB and all three Blender character GLBs load over the network; selecting a post from the roster → dossier → **Open Duty** expands the matching duty in the panel; a choice seals it and persists `civicRole` (`lastResult`, XP, trust, `dutyCycles`); the **Civic Quarter & Forum** landmark renders a non-blank canvas; and switching office to **Vetting Agent** shows that role's three duty ids (none of them the Citizen duty). The three civic captures — `civic-role-quarter-live.png` (1440 × 1120 top page), `civic-role-panel-live.png` (1440 × 900), `civic-quarter-world-live.png` (1158 × 612 canvas) — come from that run.

The engine's deterministic contract is the single source of truth for all of this: the panel reads `civicRoleDuties`, `civicRoleProgress` and `civicDutyChoicesAvailable`; it never computes its own XP, trust, lock, affordability or effect numbers. The dedicated suites are `src/game/civicRoleEngine.test.ts` and `src/game/civicRolePanelUi.test.ts`; the in-world speech overlay has its own suite, `src/game/vettingSpeechOverlayUi.test.ts`.

## IV. The Civic Quarter in 3D — a Blender-built north bank

### What stands there

Across the north bridge, on the island at world coordinates **x = 0, z = -16.2**, stands the **Civic Quarter** — a single Blender-authored GLB (`/models/civic_quarter.glb`) loaded asynchronously with `GLTFLoader` and added to the scene at `quarter.position.set(0, 0.0, -16.2)`. **No runtime rotation is applied**: the glTF export is Y-up, Blender's authored entry on −Y maps to **+Z**, so the gate faces the bridge. The set-piece supplies the forum hall with its aquila, four lit towers/insulae, the gate, the plaza with its obelisk and brass rings, market stalls, lamp posts and cypress planting. Its thirteen `MAT-CQ-*` materials provide the basalt, warm marble, brass, crimson, terracotta, cypress, lantern-amber and cyan/violet holo accents.

- **Decorative only.** The GLB is scenery: it adds no colliders, click targets, duty logic or save data. The three procedural Civic Posts, their labels, the dossier and the **Civic Role** panel are the interaction surface; the quarter is the place you are standing in.
- **Optional with grace.** If `/models/civic_quarter.glb` fails to load, a console warning is logged (`Civic Quarter GLB could not be loaded; procedural landmarks remain.`) and the procedural city stays fully usable.
- **Landmark camera.** The `forum` landmark button is labelled **Civic Quarter & Forum** and frames the quarter at `(0, 1.5, -16.2)`.

![Live browser capture of the Civic Quarter in the walkable world: the Blender GLB's gate, forum hall with aquila and clock, four lit towers, obelisk and cypress on the north-bank island](screenshots/civic-quarter-world-live.png)

*Live capture from the civic E2E (`docs/screenshots/civic-quarter-world-live.png`, 1158 × 612 canvas): the Blender-built quarter loaded in the running client after the **Civic Quarter & Forum** landmark click.*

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

## V. What was retired from play — and what remains

- **War Table tab filtered; legacy saves redirected.** `App.tsx`'s `visibleTheaters` removes `wartable` from the campaign nav (`allowedTheaters.filter((id) => id !== 'wartable')`). The old render branch and `WarTableView` source remain, but no nav item reaches them. `onNavigateTheater` refuses `wartable`, and a legacy or saved `theater === 'wartable'` is redirected to `world3d` when accessible, otherwise to `polity`. The save loader also repairs the persisted value: `saveSystem.coerceSavePayload` coerces a saved `theater: 'wartable'` to `'world3d'` before applying the normal stage allow-list, so an old War Table save resumes in the walkable city.
- **Guides and objectives point at the city.** `getGuidedNextStep` now sends `vetting` players to Examinator-III in the 3D city (**Face Examinator-III**, `theater: 'world3d'`) and `citizen`/`magistrate` players to the Civic Quarter and their role's duty docket, not the War Table. `getCampaignObjectives` includes **`vetting`** (`Pass the Trial of Spirit`, CTA `Go to the Trial`, `theater: 'world3d'`) and **`civic_duty`** (`Take your first civic duty in the Quarter`, CTA `Enter the Civic Quarter`, `theater: 'world3d'`, done once `civicRole.lastResult` exists); objective/nav paths that still mention `wartable` are mapped to `world3d`. The 3D theater is in `getAllowedTheatersForStage('vetting', …)` and `getAllowedTheatersForStage('citizen', …)`; `canAccessStageFeature(campaign, 'world3d')` is now true from the start.
- **The frontier was removed from the view.** The old Barbarian Frontier / warlord set-piece, its `entity_barbarians` entity, its launch prop and its game map entry are gone from `ImperiumWorld3DView.tsx`; its island at x = 0, z = -16.2 is now the walkable Civic Quarter. (`BarbarianFrontierSimulator` still exists in `src/components/world3d/worldSimulators.ts` for its existing unit tests; the view no longer imports or renders it.)
- **Foreign attacks are rejected at launch.** `launchCombatMission` refuses `missionType === 'siege' || missionType === 'assassination'` before any encounter is created and toasts: `Foreign campaigns are closed in the civic age. Walk the Civic Quarter and take a role duty instead.` Every mission-launch path in `App.tsx` (Polity, news dispatch, the world view) goes through that function. Other combat is untouched: the real-time *Gladiator Games* arena show and the turn-based *Regula Octava* vetting duel and *Alley Brawl* still launch.
- **Still in the source, deliberately dormant.** `src/components/WarTableView.tsx`, the `'wartable'` value of `ActiveTheater`, the War Table render branch in `App.tsx`, the `wartable` entries in `getAllowedTheatersForStage`/`canAccessStageFeature`, `declareWar`, and the old foreign-affairs data and engines remain in the tree for save compatibility and existing tests. They are not a play surface: the nav filters `wartable`, legacy redirects send it to `world3d`, and the new mission launch path rejects foreign attack types. Older guides may still describe the War Table, foreign campaigns or the frontier; where they conflict with this guide, treat them as historical.
- **What this pass did not delete.** The legacy `WarTableView` and the foreign-affairs engines and data remain in source, as do other living-world surfaces such as the **World Dispatches** drawer. The retirement above is about the current play surface — nav filtered, routes and saves redirected, foreign attack launches rejected, the frontier no longer rendered — not a claim that the old code or systems were removed.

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
E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1 node tests/e2e/vetting-in-world.mjs
E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1 node tests/e2e/civic-role-open-world.mjs
```

- `docs.test.ts` — every `docs/*.md` guide is in the master directory, every doc reference resolves, every exposed doc has exactly one H1, embedded artwork exists and is unique per document, the 97-plate gallery is complete, and the retired-combat/doctrine scans stay clean.
- `docParityRegistry.test.ts` — duplicated mechanic tuples across owner guides vs. the engine. It is **not** a civic-role suite; both new guides are registered in `DOCUMENTATION.md` so the directory check sees them.
- `artworkCatalog.test.ts` — the 97-plate `src/assets/images/` catalogue stays exact. The two Civic Quarter previews and the three character previews (`docs/visuals/`) plus the four live captures (`docs/screenshots/`) are **not** plates; this guide embeds each of its six images exactly once and `DOCUMENTATION.md` embeds none of them.
- `civicRoleEngine.test.ts` / `civicRolePanelUi.test.ts` — the total office→role map, seven roles × three duties × two choices, rank thresholds, XP/trust/effect clamping, once-per-cycle locks, `lastResult`, chronicle cap, save normalisation, and the panel's header/meters/status/choice/result/Escape behaviour.
- `progressionGuide.test.ts` — the vetting-stage `world3d` allow-list and the War Table feature-gate assertions.
- `vettingSpeechOverlayUi.test.ts` — 8 tests for the in-world speech overlay: the frozen props contract, pending-inquiry derivation through the shared engine, near/far rendering, one reply per authored option, verdict → Continue, the duel CTA, accessibility/motion-safety, and the right-column/palette placement.
- `tests/e2e/vetting-in-world.mjs` — the live browser proof of Stage 1: 3D Imperium is in the vetting-stage nav, the Examinator GLB is requested, the first inquiry renders at least two replies, four inquiries are answered (accepted verdicts), the duel bubble + CTA appear, the `enter` battle transition gives way to `combat-arena-3d`, and the transition clears. It writes `docs/screenshots/vetting-in-world-live.png` (1440 × 900).
- `tests/e2e/civic-role-open-world.mjs` — the live browser proof of Stage 2+: nav has no War Table, citizen has 3 civic posts/duties, the Civic Quarter GLB and all three character GLBs load, a duty resolved from a Civic Post persists `civicRole`, a non-blank quarter canvas renders, the office switch to Vetting Agent changes the three duty ids, and `civic-role-quarter-live.png` (1440 × 1120 top page), `civic-role-panel-live.png` (1440 × 900) and `civic-quarter-world-live.png` (1158 × 612 canvas) are written.

## VIII. Source map

| Area | Where |
| :--- | :--- |
| Role/duty engine, rank/trust constants, `performCivicRoleDuty`, `normalizeCivicRoleState` | `src/game/civicRoleEngine.ts` |
| `CivicRoleId`, `CivicRoleState`, `CampaignState.civicRole`, `PolityChronicleEntry.kind` (`civic_life`) | `src/game/types.ts` |
| Initial state and save normalisation | `src/game/strategyEngine.ts` (`createInitialCampaign`), `src/game/saveSystem.ts` (`normalizeCivicRoleState`, `coerceSavePayload` War Table → `world3d` coercion) |
| Civic Role panel | `src/components/CivicRolePanel.tsx` |
| Civic Posts, character GLBs (Examinator, Markus, Veteran Citizen), forum landmark, dossier action, atmosphere (skyline, eclipse, blood/pennants/crowd, crisp ink-edge outlines), hero layout | `src/components/ImperiumWorld3DView.tsx` |
| In-world Trial of Spirit (speech balloon, approach hint, verdicts, duel CTA) | `src/components/VettingSpeechOverlay.tsx`, `public/models/examinator_iii.glb` |
| FF7-style battle transition; battle call / verdict cues; world and combat music moods | `src/components/BattleTransition.tsx`, `src/game/audio.ts`, `src/game/musicEngine.ts`, `src/index.css`, `src/App.tsx` |
| Walkable bounds (quarter reach) | `src/components/world3d/worldSimulators.ts` (`SOVEREIGN_BOUNDS`) |
| Duty callback, toast, stage/theater filter, War Table redirect, combat launch guard | `src/App.tsx` |
| `world3d` from vetting, guided steps, `vetting` + `civic_duty` objectives | `src/game/progressionGuide.ts` |
| Civic Quarter generator, editable scene, GLB, manifest, previews | `scripts/blender/civic_quarter.py`, `scripts/blender/civic_quarter.blend`, `public/models/civic_quarter.glb`, [`docs/blender/civic_quarter_manifest.json`](blender/civic_quarter_manifest.json), `docs/visuals/` |
| Character generator, editable scene, GLBs, manifest, previews | `scripts/blender/civic_characters.py`, `scripts/blender/civic_characters.blend`, `public/models/examinator_iii.glb`, `public/models/civic_citizen.glb`, `public/models/markus_vellus.glb`, [`docs/blender/civic_characters_manifest.json`](blender/civic_characters_manifest.json), `docs/visuals/character_*_preview.png` |
| Art, ink-woodcut, character and audio direction | [`docs/civic-art-direction.md`](civic-art-direction.md) |
| Workspace tidy | `scripts/clean-workspace.mjs` |
| Local agent skills and DSH plugin | `.agents/skills/lex-blender-world-art/SKILL.md`, `.agents/skills/lex-civic-role-design/SKILL.md`, DSH profile package `dsh-blender-plugin@3.1.0-alpha.2` |
| Verification | `src/game/civicRoleEngine.test.ts`, `src/game/civicRolePanelUi.test.ts`, `src/game/vettingSpeechOverlayUi.test.ts`, `src/game/progressionGuide.test.ts`, `src/game/docs.test.ts`, `src/game/docParityRegistry.test.ts`, `src/game/artworkCatalog.test.ts`, `tests/e2e/vetting-in-world.mjs`, `tests/e2e/civic-role-open-world.mjs` |

- See also: [docs/civic-art-direction.md](civic-art-direction.md), [docs/gameplay-complete-guide.md](gameplay-complete-guide.md), [docs/office-practica.md](office-practica.md), [docs/ai-architecture-multi-llm-and-testing.md](ai-architecture-multi-llm-and-testing.md), [docs/feature-overview-good-and-evil.md](feature-overview-good-and-evil.md), [docs/living-world-dispatches.md](living-world-dispatches.md), [docs/lore-doctrine-and-culture.md](lore-doctrine-and-culture.md), [docs/artwork-gallery.md](artwork-gallery.md)
