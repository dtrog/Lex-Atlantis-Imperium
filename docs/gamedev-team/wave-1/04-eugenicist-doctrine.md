# Wave 1 — Eugenicist & Breeding-Doctrine Review

> **Seat:** Eugenicist / breeding doctrine · **Wave:** 1, review only · **Date:** 2026-12-21
> **Question:** does the breeding doctrine — heredity, phrenology, gene-vats, splicing, pedigree and arena-breeding — survive contact with the walkable 3D city, or only with its spreadsheets?

## Verdict

**Doctrine strong, world almost absent.** The eugenics simulation is the most complete body of lore in the game: a trait standard with legal force, deterministic cranial grading, a costed and capped gene-vat, three splice strains with lasting state, Pedigree Assay, and the Ludi Monstrorum to spend it all on. The guides and the engines agree (36/36 targeted tests pass). What is missing is the thing the project now calls the game: a place, a person and a consequence you can walk up to.

In the 3D city the whole office of the *Magister Generis* is a 1.8 m dais and a 0.3 m teal octahedron, built by the same loop as its four neighbours (`ImperiumWorld3DView.tsx:238-247,1618-1682`). Its dossier is the arena-splices blurb and never says *heredity*, *heir*, *trait standard* or *Bureau*. The **Bloodline Ledger** plate is filed under Courtship. Spliced stock has no visual phenotype: the Ludi Monstrorum's "chimeric horror" is literally `visualArchetype: 'citizen'` (`combatEngine.ts:1735`). And the civic role the Eugenecist office resolves to is **Archivist** (`civicRoleEngine.ts:900`). The Asylum Isle and the Amphitheatrum prove the pipeline can put an institution in the world; eugenics has simply not had its turn.

**Strongest realised beats**
- **Trait standard with real legal force.** `chooseEugenicsTraits` → `isHeirFit` → `terminateUnfitHeir` / `enslaveUnfitHeir` / `terminateUnfitLineage` / `sentenceUnfitToOrphanage`; heirs leave the dynasty, DA and energy are booked, deeds recorded, and two of the acts queue Atrocity Debt and a Libitinarius body (`eugenicsEngine.ts:41-213`).
- **A legible pipeline.** Five phrenology bands from the six classic stats (`eugenicsGeneticsEngine.ts:16-26`), the foreign-stock bonus (`:28-33,80-92`), the 80 DA + 20 energy vat (`:46-128`) and the 60 DA + 15 energy splice into Legion / Venator / Oracle with stat, health, `experimentalStrain` and `psychState` results (`officePractices.ts:203-231,617-621,763-789`).
- **The arena loop closes.** Pedigree Assay prices the best tier/work-rate slave (`arenaCallings.ts:820-833`); tier-2+ spliced stock becomes `monstrum_match` (`:203-213,620-624`; `CombatArena3D.tsx:3282-3284`); the *Selective Perfection* and *Bloodline Pride* boons grow from the same vocabulary.
- **The beast side is the working precedent.** `BeastBreeding3D` already stages a vat-lit laboratory, a summoning sigil and a born progeny (`BeastBreeding3D.tsx:55-162`); the five Wave-43 strains push real phenotype flags into every beast view (`pets-and-beasts.md:107-118`). Humans have nothing comparable.

**Bottom line:** keep every rule; spend the next wave on *place*. Build the **Officina Generis** and a live **Bloodline Ledger** first, then the splice phenotype and the Magister himself. Do not add a dashboard or a new mechanic.

## Evidence inspected

- **Doctrine:** `docs/eugenics-doctrine.md` (all 167 lines: disciplines 15-19, office 23-30, bands 49-59, vat/splice 67-81, cross-refs 156-167); `docs/arena-breeding-gambling.md` 302-306, 348-360, 660-674, 861; `docs/office-practica.md`; `docs/pets-and-beasts.md` 59-67, 103-120, 131; `docs/family-relationships.md` 22, 76, 100, 224; `docs/civic-life-and-quarter.md` 15-40, 225-231; `docs/gameplay-complete-guide.md` 104, 408-415, 419, 442-444; `docs/lore-doctrine-and-culture.md` 90-94, 114-115.
- **Engines/types read:** `eugenicsEngine.ts`, `eugenicsGeneticsEngine.ts`, `officePractices.ts` (PROTOCOLS 203-231, `previewEugenicistOutcome` 734, `spliceOrDose` 763-789, `performOfficePractice` 880+), `arenaCallings.ts` (203-213, 620-624, 820-833), `beastLabEngine.ts` / `beastArenaEngine.ts`, `financeEngine.ts:121-150`, `benevolenceEngine.ts:14-24`, `civicRoleEngine.ts:136-144,486-570,890-900`, `playerRelevance.ts:203-229`, `lifeSimEngine.ts:1081-1200`, `deedsEngine.ts:12-24`, `polityEngine.ts:691-718`, `combatEngine.ts:1735-1741`, `types.ts` (`DynastyHeir.inheritedTraitIds`, `Slave.geneticTier` / `experimentalStrain` / `psychState`).
- **World/UI read:** `ImperiumWorld3DView.tsx` (offices 225-287, 675-709, 1611-1682, 2803-2807, 3033-3040, 3278-3330; Basilica 1288-1408; Asylum 509-535, 1733-1991; arena 1461-1608); `CivicRolePanel.tsx:67-69`; `OfficePracticesPanel.tsx:224-228,329-375,482-492`; `PolityView.tsx:785,4036,4794,4833-4836,4926-5010,5989-6136`; `BeastBreeding3D.tsx:55-162`, `BeastZoo3D.tsx`; `App.tsx:3710-3715,4461,4479`.
- **Art looked at with `read_image`:** `lore_eugenicist.jpg` (caliper table, holo skull), `office_eugenicist_magister_generis.jpg` (the Magister, a coil-bound seated subject, three vats), `lore_genetics_lab.jpg` (ceiling-hung vats, DNA holo, two operators), `lore_breeding_ledger.jpg` (eagle lectern, red X's, pedigree holo), `lore_organic_plants.jpg`; captures `docs/screenshots/civic-role-quarter-live.png` and `asylum-isle-live.png`.
- **Checked directly:** grep `experimentalStrain` in `src/components` → **0 hits**; `phrenologyGrade` → one app call site, `PolityView.tsx:4794` (plus tests/demo); `computeGeneticPurity` → no UI caller (only `demoWalkthrough.ts:1304`); grep `faith|divus|temple|altar|sanctuary|religio` in `ImperiumWorld3DView.tsx` → **0 hits**.
- **Ran:** `./node_modules/.bin/tsx --test src/game/eugenicsEngine.test.ts src/game/eugenicsGeneticsEngine.test.ts src/game/inbreeding.test.ts src/game/lineageLaws.test.ts src/game/wave43StrainsAndHumiliations.test.ts` → **36 pass, 0 fail**. Not done: no browser E2E, no rendered-frame or draw-call measurement.

## Doctrine-to-world map

| Doctrine beat | Engine / doc anchor | In the 3D world today | Verdict |
| :--- | :--- | :--- | :--- |
| Civic role of the office | `civicRoleEngine.ts:900` → `archivist`; `CivicRolePanel.tsx:67-69` | The three Archivist duties — *The Water-Stained Roll*, *Testimony Under the Lamp*, *The Citizens' Letters* — at Civic Posts I–III | **Missing** |
| Trait standard & unfit heirs | `eugenicsEngine.ts:41-213`; doctrine 15-30 | 2D only: Polity → Domus & Lineage → *Eugenics & Doctrine* (`PolityView.tsx:4927-5010`); nothing in world | **Missing** |
| Phrenology / "genetic purity" | `eugenicsGeneticsEngine.ts:16-41` | One text label on a slave card (`PolityView.tsx:4794`); purity never displayed | **Label only** |
| Gene-vat (`experimentGenetics`) | `eugenicsGeneticsEngine.ts:46-129`; doctrine 67-73 | A `Genetic Experiment` button inside a slave card (`PolityView.tsx:4833-4836`); "vats" are 3 Aether/cycle in finance (`financeEngine.ts:121-147`) | **Button, not a place** |
| Splice strains (Legion/Venator/Oracle) | `officePractices.ts:203-231,763-789` | 2D *Doctrinal Office Practica* card; `experimentalStrain` is read by **no** 3D component; arena shows the generic fighter | **Invisible outcome** |
| Pedigree Assay / Ludi Monstrorum | `arenaCallings.ts:203-213,820-833`; `CombatArena3D.tsx:3282-3284`; `combatEngine.ts:1735` | A real 3D arena (1461-1608); the "monster" is a `citizen` rig with a spear; no pen, archive or eugenicist presence | **Half** |
| Breeder / beast breeding | `pets-and-beasts.md:59-67,107-120`; `BeastBreeding3D.tsx:55-162` | A separate full-screen vat lab opened from a menu (`App.tsx:4461`), not in the city; phenotype flags exist | **Precedent** |
| Bloodline Ledger / Lineage Registry | `lifeSimEngine.ts:1189`; `PolityView.tsx:4036` | Plate hangs in *House & Heirs*; "Imperial Lineage Registry" is one chronicle sentence; no ledger object | **Buried** |
| Organic plants, UNTERKIND | `eugenicsEngine.ts:112-157,189-213` | State only (organic plant; branded children in `unterkind`); no world anchor | **Ledger only** |
| Faith of Atlantis / *Divus* veil | `eugenics-doctrine.md:93-123` | 0 matches for faith/altar/Divus in the world; *Basilica of Precedent* is the Concilium / BFT (`:1288-1405`) | **Absent** |
| "Genitrix" | `lore-doctrine-and-culture.md:90-94,114-115`; `departments.ts:127-133` | Already the Sealed AI Oracle, with her own council rig (`CouncilView.tsx:146-151`) | **Name taken** |

## Findings

**F1 — High — the walkable city gives the Eugenecist the Archivist's duties.**

`OFFICE_ROLE_MAP` maps `eugenicist: 'archivist'` — as it does scientist, psychiatrist, chemist and libitinarius (`civicRoleEngine.ts:890-900`). `CivicRolePanel.tsx:67-69` therefore shows the three Archivist duties at the Civic Posts — *The Water-Stained Roll*, *Testimony Under the Lamp*, *The Citizens' Letters*; no duty in `CIVIC_DUTIES` mentions heredity, eugenics or the body. Six offices share that clerk's loop.

**Why it matters.** The player who takes the office that turns calipers on blood is sent to certify letters. This is the largest fidelity break in the review: the main play surface actively contradicts the office.

**Fix (after Wave 2).** Author a three-duty "Bureau of Heredity" loop at the Civic Posts — the 21-duty contract and its tests are load-bearing, so schedule it, don't smuggle it in.

**F2 — High — the "laboratory" is a 1.8 m dais and a gem.**

`OFFICE_WORLD_META.eugenicist` is only `x:-5.4, z:2.7, color:#7CE0C9, glyph:'octahedron'` (`ImperiumWorld3DView.tsx:238-247`), built by the shared loop: dais r 0.78–0.92, 0.5 m pedestal, torus band, 0.3 m octahedron at y 1.62, ring r 0.56 (`:1618-1682`). The other four offices share that construction; only the glyph and colour differ. The one bespoke thing is the 2D dossier plate, with the `officePracticeView` blurb — *"Cut a new strain from living flesh; the result is a creature made for the sand."* (`officePractices.ts:145`) — and an *Open Office Practica* action (`:675-709`). It never mentions heredity, the trait standard, phrenology, heirs, the Bureau or the vats. Because the `offices` landmark selects `entity_office_eugenicist` when no playable office is held (`:3039-3040`), this thin reading is often the first impression of the whole office.

**Fix (Wave 2).** The Officina Generis below: same site, same pickable, a real silhouette and a ledger.

**F3 — High — spliced stock has no body, and the arena's monster is a citizen.**

`experimentalStrain` has zero hits in `src/components`; `geneticTier` appears only in Polity/office text (`PolityView.tsx:5989-6136`; `OfficePracticesPanel.tsx:305,464`). The Ludi Monstrorum card promises "spliced flesh meets chimeric horror on the sand" (`CombatArena3D.tsx:3282-3284`), yet the opponent is `{ hp: 50, attack: 13, visualArchetype: 'citizen' }` (`combatEngine.ts:1735`) and the spliced slave fighter is a `barbarian_raider` (`:1714-1715`). The arena already knows how to put doctrine on a body — humiliation gear gets named prop meshes, spectacle tags and a crowd pivot (`arena-breeding-gambling.md:348-360`) — while a permanent splice gets nothing. The office art already shows the missing image: a horned beast silhouette in the vat.

**Fix.** Thread `experimentalStrain` into the slave fighter's rig via the existing Wave-43 strain flags; put `Oracle Strain · Tier 2 · Lucid` in the rail; make the monstrum opponent something built for the sand, not a citizen.

**F4 — Medium — phrenology is a caption, not a procedure.**

`phrenologyGrade` is rendered in the UI exactly once, as a text label on each slave card (`PolityView.tsx:4794`), and gates nothing: the vat bonus keys off `isForeignSlave`, not the grade (`eugenicsGeneticsEngine.ts:80-92`). `computeGeneticPurity` has no UI caller (only `demoWalkthrough.ts:1304`), despite the doctrine calling it a "derived display average". Heirs — the people the standard actually judges — are never phrenologised. The calipers, the skull, the six-stat sum, the score out of 72 are all off-screen.

**Fix.** Make the calipers the atelier's signature (the holo skull and table below) and let the ledger print the grade and the score that produced it. No mechanic has to change; a reading is enough.

**F5 — Medium — the moral ledger is uneven for the same doctrine.**

Terminating one heir: −15 Ethical Score, Atrocity Debt 60, a `recordRemains` body (`eugenicsEngine.ts:89-108`). Enslaving: no immediate ethics, debt 70, +60 DA, +20 energy and a 25-energy/cycle plant (`:112-157`). Purging the lineage: a flat −30 ethics for any number, **no** debt (`:160-182`). Branding children UNTERKIND: no ethics, no debt (`:189-213`). The vat: a deed only, no debt (`eugenicsGeneticsEngine.ts:127`). The splice: no deed, no ethics, no debt — only the Chancery audit (`officePractices.ts:763-789`). `depositAtrocityDebt` is called in exactly two places, `eugenicsEngine.ts:100` and `:150`.

**Why it matters.** The most profitable, most repeated acts are the least accounted; the fiction ("the bloodline will remember") is not matched by state.

**Fix.** Consolidate the eugenics consequences (ethics, debt, deed, remains) in one helper and apply it consistently — before any new eugenics content, not in Wave 2.

**F6 — Medium — "heated gene-vats" exist only as a policy flag.**

`aetherUpkeep` charges `AETHER_UPKEEP_GENE_VATS = 3` whenever `eugenicsPolicy.active` (`financeEngine.ts:121-147`) — that is, for petitioning the trait standard, which needs no office — while the vat experiment and the splice need the office but add no upkeep. There is no built lab, and nothing visibly cools when the programme is abolished (`benevolenceEngine.ts:14-24`, +12 Ethical).

**Fix.** Let the Wave-2 vat's emissive read `eugenicsPolicy.active` and print the 3-Aether line on the ledger; no finance change is needed for that to be true.

**F7 — Medium — the Bloodline Ledger is misfiled and has no place.**

`loreBreedingLedger` (the open book with red X's and a holo pedigree; "Every lineage recorded; every failure struck through in crimson", `artworkCatalog.ts:290-299`) is displayed in the *House & Heirs* tab beside Courtship (`PolityView.tsx:4036`), while the *Eugenics & Doctrine* panel shows the calipers, lab and organic-plant plates instead (`:4936-4937`). The only "Imperial Lineage Registry" is a sentence in a birth chronicle (`lifeSimEngine.ts:1189`). Nowhere can a player look at a record, a certificate or a struck-through name.

**Fix.** The Bloodline Ledger lectern and dossier below; alongside it, add `loreBreedingLedger` to the Eugenics panel's plate strip (`PolityView.tsx:4936-4937`, a one-line optional).

**F8 — Medium / guardrail — "Genitrix" is already taken, by something better.**

*Atlantis Genitrix* is the sealed AI Silent Oracle, root of the **Lineage Root Key** and of every **Lineage Certificate** (`lore-doctrine-and-culture.md:90-94,114-115`; `departments.ts:127-133`; a council rig at `CouncilView.tsx:146-151`). A human brood-mother called Genitrix would collide with the canon's sharpest idea and slide the satire toward titillation.

**Direction.** Reuse the vocabulary instead: the Bureau can literalise the *Lineage Certificate* into paper **Bloodline Registry** entries and pretend the cryptographic root authorises them — a much better Atlantis joke. Keep *Genitrix* for the Oracle; name the human office *Magister Generis*, the room *Officina Generis*, the clerk *Registrar of the Bloodline*.

**F9 — Low — the doctrine tab's visibility contradicts its own content, and no door leads to it.**

`getDomusTabsForPlayer` shows *Eugenics & Doctrine* only at `hegemon`, with the eugenicist/imperator office, or at `ethicalScore >= 20` (`playerRelevance.ts:221-229`); inside, `canSeeEugenics` is true at `hegemon`, at `domus` with heirs, or with the eugenicist office (`PolityView.tsx:785`). A `domus` player with heirs and ethics under 20 who is not the Eugenecist has a section that can never be reached. The eugenicist pavilion's *Open Office Practica* lands on the Arena tab and never on the trait standard.

**Fix.** Reconcile `getDomusTabsForPlayer` with `canSeeEugenics`, and let the ledger's action reach the rite it shows (a new `eugenics` action target, or the safe `office_practice` landing in Wave 2).

**What has no 3D expression at all:** the trait standard, phrenology, the vat and its mutations, the three splice strains, Pedigree Assay's reading, the Bloodline Ledger, the Magister and the Bureau as people and places, the organic power plant, and the Faith / *Divus* veil. That is the build list below.

## 3D environment/character proposals

**What already works and should be kept**
- The row of five Doctrinal Office pavilions, the `world3d-offices` chips and the `offices` landmark camera are the right skeleton: one coherent place for the office callings, no new navigation (`ImperiumWorld3DView.tsx:225-287,3123-3145`).
- The eugenics plates are excellent concept art, and `office_eugenicist_magister_generis.jpg` is the single best blueprint in the game: vat, calipers, the Magister, a coil-bound subject.
- **Asylum Isle is the proof of concept for an institution in-world** — named procedural NPCs, pickables, readable labels, a distinctive silhouette (`:1733-1991`). Copy its structure, not its content.
- `BeastBreeding3D`'s vats, sigil and progeny are the reusable visual grammar (`:126-162`); the Wave-43 strain flags are the phenotype API.
- The Wave-38 pre-commit outcome preview is the right *voice* — exact numbers, no euphemism (`officePractices.ts:734`; `OfficePracticesPanel.tsx:482-492`).

**Concept — the Officina Generis: a chapel-quiet body shop.** Not a dungeon, not a monster lair. A marble-and-basalt annex where a bored clerk performs a sacrament of paperwork: a vat humming in the corner, a skull under a holo, a ledger that decides who is real. Everything below is presentational — no new mechanic, no new save field. Reference images: `office_eugenicist_magister_generis.jpg` (vat, seated coil subject, calipers), `lore_eugenicist.jpg` (holo skull, caliper table), `lore_breeding_ledger.jpg` (eagle lectern, struck names, pedigree holo).

### 1. Officina Generis — upgrade the eugenicist pavilion in place (Wave 2)
- **Site and size.** Keep `(-5.4, 0, 2.7)` and the `entity_office_eugenicist` id. Neighbours sit 2.9–3.0 m away, so keep the footprint within r ≈ 1.35 m and go **up**: a brass-capped vat on a low plinth finishing at 2.4–2.8 m, and a holo skull around 2.2 m, give a silhouette at the `offices` landmark (`(0,7.2,13.5)→(0,0.4,2.6)`, `:193`) with **no new landmark-bar entry**.
- **Kit (≈10 primitives, 3 materials, 0 new textures).** (i) One **glass gene-vat** — r 0.36, h 1.87, on a 0.55 m basalt plinth, cyan emissive glass (transparent ≈0.35, `depthWrite:false`), a dark horned **beast** silhouette inside (never a human body), brass cap torus and two pipe boxes; a second vat only on full-fidelity GL. (ii) A **phrenology table** at the front edge: marble lectern, low-poly cranium (sphere + jaw box), two thin brass caliper arms, a small cyan holo skull or octahedron above. (iii) The **Bloodline Ledger** lectern: brass eagle stand (boxes + wing cones), open book (two angled page boxes), a 5-node holo pedigree; the only new pickable (`entity_bloodline_ledger`). (iv) Label `Officina Generis · Magister Generis` at y ≈ 2.4.
- **Alive, cheaply.** Reuse `officeAnimations` (`:1611-1616`, driven `:2803-2807`) for the holo skull and pedigree; the vat's `emissiveIntensity` breathes 0.65–0.95 on a 2.4 s sine, the same idiom as `BeastBreeding3D.tsx:238-240`. `holoRate` covers reduced motion; freeze under `prefersReducedMotion`. **The vat glows only while `eugenicsPolicy.active`** — abolish the standard and it is a dark cylinder, state legible at a glance. No per-frame allocation; disposal already walks the scene (`:2975-2997`).
- **Bloodline Ledger interaction.** Selecting it opens the normal world dossier (DOM text, keyboard reachable through the existing roster) with 4–6 live lines from a pure selector: `Trait Standard — ACTIVE · approved: Iron-Blooded, Silver-Tongued · rejected: Benevolent Steward`; `Aulus Vellus · Gen 2 · Iron-Blooded · FIT`; `Livia Vellus · Gen 2 · Benevolent Steward · UNFIT — struck through`; `Stock — Dama · Oracle Strain · Tier 2/3 · Lucid`; `Vats heated · −3 Aether/cycle · 2 struck from the roll`. Abolished: `Trait Standard — ABOLISHED (+12 Ethical)` and a cold vat. Its one action reuses `office_practice` → the Arena's eugenicist Practica. Deep data stays in the 2D tab: this is a window, not a dashboard.
- **Ritual — the Reading.** When the ledger is selected, the holo skull swivels toward the sovereign and the ledger lines reveal top-to-bottom, the red strike-through drawn last over the `UNFIT` name. Keep it local UI state (once per cycle, no save field); under `prefersReducedMotion` it is an instant cut. Nothing is gated by watching it: a bureaucratic reading that makes the player wait for a verdict they already wrote.
- **One character, optionally, in the same file.** `buildArticulatedHumanoid` already builds the Medicus Animi and orderlies in a dozen lines (`:1938-1952`): add a **Registrar of the Bloodline** (a `councillor`-archetype robed figure with `addStaticLabel` + `createActorAnimController`) at the lectern, one dry line on approach — the canon line "We are not cruel. We are gardeners." or a clerk's "Name, generation, verdict."

### 2. Ordered build list (value ÷ cost)
1. **Officina Generis + Bloodline Ledger** — Wave 2, `ImperiumWorld3DView.tsx` + new `bloodlineRegistry.ts` + test. Makes the office legible and gives the doctrine an in-world surface; zero mechanics.
2. **Splice phenotype** — thread `experimentalStrain` into arena slave fighters (`CombatArena3D` + `rigFactory`), reusing the Wave-43 beast-strain flags: horn pair, alien eye, pale-gold skin, one shoulder plate; one rail line, `Oracle Strain · Tier 2 · Lucid`. Turns the Ludi Monstrorum promise into a visible creature. Fix the opponent from `citizen` to something built for the sand at the same time.
3. **Magister Generis proper** — a Blender GLB from `office_eugenicist_magister_generis.jpg` via the `scripts/blender/civic_characters.py` pipeline (thin, stooped, red-brown cassock, monocle and calipers), standing at the table and replacing the procedural stand-in. The proximity line is the only place his "gardeners" creed should be heard; the ledger is the evidence against it.
4. **A Bureau of Heredity civic trio** — retire `eugenicist → archivist`; author three Bureau duties at Civic Posts I–III, two choices each (e.g. *The Bloodline Roll*, *The Caliper's Finding*, *The Vat Requisition*). Touches the 21-duty contract and tests — do after Wave 2. It is the only way the main loop ever carries the doctrine.
5. **Breeding pens / beast archive** — a *Vivarium* kiosk near the Amphitheatrum that opens the existing `BeastBreeding3D` / `BeastZoo3D` instead of hiding them in Menagerie menus; reuse `buildArticulatedBeast`; plaque the five named strains (Crimson Colossus, Void Oracle, Gilded Behemoth, Carrion Maw, Chitin Warden). A later **Bureau of Heredity annex** on the east bank beside the Asylum (`x≈21.5, z≈2.0`) is the ambitious version.
6. **The Veil** — a small sanctuary/apse for the Faith and *Divus* endgame, where the "master ledger behind the sanctuary veil" can finally sit. Storyteller/art lead should own it; only after the above.

## Guardrails

- **It is satire, not an argument.** Keep the "science" visibly arbitrary: a trait standard the player picks by fiat, a skull read off the sum of six game stats, purity = mean / 72. No real-world claims about heredity, intelligence, race, ethnicity, disability, sex or class; no real phenotypes; no invented data presented as fact. Let the record convict the Bureau — "objective ledger" is its claim, not the game's.
- **Punch at the institution, not at the "unfit".** The object of the joke is the Bureau, the standard and the player who signs it. Give the classified people names, not only numbers. The existing "Their kin will remember" / "The bloodline will remember" lines (`eugenicsEngine.ts:97,147,154`) are the right register: consequence, not titillation.
- **Children are text-only.** `sentenceUnfitToOrphanage` sends children to UNTERKIND and the arena (`eugenicsEngine.ts:189-213`); child bouts already exist (`unterkind_practice`, `child_ludus` at `combatEngine.ts:1738,1741`). Do not model, animate, brand or stage children anywhere in 3D. A struck name and a count on the ledger is the limit.
- **No bodies in vats.** `lore_organic_plants.jpg` shows nude vat bodies; do not port that. Frosted cyan glass plus a horned **beast** silhouette (as in `office_eugenicist_magister_generis.jpg`) reads on-model and avoids nudity and body horror. The skull is a prop; the remains are a count.
- **No sexualised breeding, no brood-mother.** No pregnancy, fertility, stud/"brood" framing or costume. Do not use *Genitrix* for a human breeder — that name is the AI Silent Oracle's (F8). Add no new reproductive "improve the line" mechanic; the existing trait standard is the limit.
- **Avoid real-world pseudoscience coding.** No measuring real ethnic groups, no IQ figures, no "blood purity" percentages tied to real ancestry, no disability-as-monstrosity. The splice phenotype should read as *engineered* — horns, a luminous eye, metal sutures, asymmetry — not a racial or disability caricature.
- **Keep it non-glossy.** No golden triumph lighting for the eugenicist: sickly fluorescent cyan in a candle-warm marble room, grime on the brass, paper rather than screens. The horror is the impeccable ledger and the clerk's neat hand; the red strike-through should be quiet and exact.
- **Show the counterweight.** The abolition path (`benevolenceEngine.ts:14-24`), the Libitinarius bodies, the dead and `remains` count belong where the player can see them. If the vats go dark when the standard is abolished, the world records the choice — and the uneven accounting in F5 should be fixed so the ledger does not lie.
- **Every interaction must land.** The ledger is read-only state (no new save fields): its one action goes to a real eugenics surface, never a dead toast.
- **Accessibility and budget.** All ledger text in the dossier DOM (announced), never canvas-only; "unfit" spelled out beside the strike-through (not colour-only); `prefersReducedMotion` freezes holo/vat motion; software WebGL gets one vat and few primitives; no new lights or textures; no per-frame allocation; disposal stays with scene traversal (`:2975-2997`).
- **Keep the framing.** Keep the satirical framing in the Codex page; do not excerpt real eugenic texts or imagery in the docs or art. Keep the atelier copy reviewable before it ships.

## Wave-2 task

### Wave 2 — Officina Generis & the Bloodline Ledger (presentational; 3 files + 1 test)

**Goal.** Replace the eugenicist's generic dais with a recognisable atelier and add one read-only in-world interaction, the **Bloodline Ledger**, which renders the live doctrine from existing state. No new save field, no rule change, no new 2D panel.

**Files.**
- **New `src/game/bloodlineRegistry.ts`** — pure, defensive selector `buildBloodlineRegistry(campaign)` over existing state only: `{ house, generation, standard: { active, approved, rejected }, heirs: [{ name, traits, fit, generation }], stock: [{ name, strain, tier, psychState, grade, foreign }], struckCount, heated, upkeep }`. Rows capped (3 heirs + 2 stock); empty or malformed state → neutral copy, never throws; never writes. Verdict via `isHeirFit`, grade via `phrenologyGrade`, tier clamped 0–3, `heated = eugenicsPolicy.active`, `upkeep = 3`, `struckCount` from eugenics-cause `remains`. No new state.
- **New `src/game/bloodlineRegistry.test.ts`** — node:test: empty campaign; approved-empty vs approved-listed; rejected beats approved; line cap; corrupt arrays/stats; no mutation (deep equality); heated vs cold; spliced tier/strain.
- **Edit `src/components/ImperiumWorld3DView.tsx`** — (a) a bespoke eugenicist branch inside the `OFFICE_PRACTICE_IDS.forEach` pavilion loop (or a local `buildOfficinaGeneris`) with the kit above, animated in the existing `officeAnimations` / `holoRate` loop; (b) add `entity_bloodline_ledger` to the entity list with its dossier generated from `buildBloodlineRegistry`, `category: 'Doctrinal Office'`, action `{ kind: 'office_practice' }`; (c) rewrite the eugenicist office dossier blurb to name the trait standard, phrenology and the gene-vats; (d) optional: one procedural `buildArticulatedHumanoid` Registrar at the lectern. Keep the `entity_office_eugenicist` mapping, the `offices` landmark, the five chips and the default selection unchanged.

**Acceptance.**
- `entity_office_eugenicist` still opens the Office Practica; no landmark-bar count, chip id or existing pickable changes.
- The ledger is **stateful**: a rejected-trait heir shows struck and `UNFIT`; a tier-2 Oracle slave shows `Oracle Strain · Tier 2/3 · Lucid`; an abolished standard shows `ABOLISHED` and the vat goes dark; an empty campaign shows neutral copy.
- `buildBloodlineRegistry` is pure; the campaign JSON is unchanged; ≤5 dossier lines; text in the DOM; strike-through paired with the word `UNFIT`.
- At the `offices` landmark the eugenicist pavilion is distinguishable without reading its label (tall vat + holo skull); ≤10 added primitives; 1 vat on software GL; no new textures or lights.
- No changes to `eugenicsEngine`, `officePractices`, `arenaCallings`, the save schema or the 21 civic duties.

**Verify.** `./node_modules/.bin/tsx --test src/game/bloodlineRegistry.test.ts`; `npm run lint`; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --filter="civic-role-open-world"` (existing non-blank/GLB checks) plus one manual path: *3D Imperium → Doctrinal Offices chip **EUGENICIST** → ledger*.

**Size.** One focused implementation session: ≈120 LOC pure selector, ≈80 LOC tests, ≈130–170 LOC in the world view (the pavilion branch, one entity row, the dossier branch) plus a one-line `PolityView` plate addition. No asset generation, no engine edits.

**Decisions for the lead**
- **Action target.** Reuse `{ kind: 'office_practice' }` (cheap, lands on the Arena's eugenicist card) or wire a new `eugenics` target to Polity → Domus & Lineage → *Eugenics & Doctrine* (needs `guidePolityTab('lineage')` plus a `domusTab` nudge — two extra files). Recommended: cheap for Wave 2, deep-link with F9.
- **Registrar.** A procedural `buildArticulatedHumanoid` stand-in is ≈30 lines in the same file; take it in Wave 2 if the build feels empty without a person, else wait for the GLB.
- **Ledger plate.** Add `loreBreedingLedger` to the eugenics `ArtPlateStrip` at `PolityView.tsx:4936-4937` (one line) so the 2D and 3D ledgers point at each other.
- **E2E depth.** The existing civic E2E only proves the canvas is non-blank and the GLBs load; a three-line assertion that `entity_bloodline_ledger` appears in the roster and its dossier contains `Trait Standard` is enough.

**Not this task (follow-ons):** splice phenotype in the arena; Magister GLB; Bureau of Heredity duty trio; Vivarium / beast archive; the Veil.

## Confidence

- **High — simulation fidelity.** Read the complete eugenics guides and the engines; ran 36 targeted tests, all pass; traced effects to their call sites. Every number above is from current source.
- **High — world representation.** Read the pavilion/entity/animation/disposal code in `ImperiumWorld3DView.tsx`; negative claims come from grep over `src/components` (`experimentalStrain`: 0 hits) and the world file (faith/altar: 0 hits).
- **Medium — visual reading.** Judged the plates by `read_image` and the captures in `docs/screenshots/`; the screenshots may predate the current build and I did not boot the app. Proposed sizes/positions are estimates, to be checked in the `offices` landmark framing.
- **Medium — feasibility/budget.** The kit uses primitives, the proven `BeastBreeding3D` vat idiom (`:126-162`) and the `buildArticulatedHumanoid` NPC pattern; actual draw-call/software-GL cost is unmeasured. E2E was not run in this review window.
- **Unknown — content sign-off.** The guardrails are pre-implementation advice, not a sensitivity review; the lead should keep the atelier's copy reviewable before it ships.
