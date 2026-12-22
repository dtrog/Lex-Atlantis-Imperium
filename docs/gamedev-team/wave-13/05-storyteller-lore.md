# Wave 13 — Storyteller & Lore Review

> **Seat:** Storyteller + Lore · **Wave:** 13, review only · **Date:** 2026-12-22
> **Tree read as-is** at `73c8ba8` (eugenics experiments, domus ceremonies, arena calling boons). No app code, tests, other docs, or git state touched; this file is the only write.
> **One line:** the best writing in the game has moved on to the War Table, the household rites, the eugenics theatre and the ledgers — while the 3D city, unchanged since Wave 8, still tells the player "there is no world map and no war abroad."

## Verdict

**Not yet. The 3D city still tells the Wave-8 story; the post-Wave-8 story is performed in theatres around it, and one of the city's own sentences now contradicts the newest system outright.**

- **The prose is the best it has been.** The eugenics theatre names its victim and prices its deed ("Aelia the Bound … Consumed on the slab. The beast's seed takes what remains." with `COST −300 DA · ETHICS −18 · TYRANNY +5 · A GRAVE DEED · EUGENICS`, `eugenics-fallen-live.png`). Each of the four Domus rites is a tight three-beat parable with a ledger that charges something real (`APPLICATION FEE −110 DA`; `ETHICS −3`; `LUCK CHECK 46 / 100`). The Civic Instruments copy makes an economy diegetic ("Each new route thins the monopoly's margin; hostile pairings and closed chokepoints sever a lane"). The War Table restored the grand-strategy voice ("Hostile War", "Regulatory Grip", "Regime Stability", "Casus belli").
- **The city itself has not moved.** The overview still shows the same six labelled districts and the same footer, "41 Interactive 3D Characters & Landmarks Active" (`label-legibility-live.png`). Grep confirms it: the word "Mädchen" is absent from the world pane (only three `madchenEnrolled` flags), no entity names a Civic Instrument, no entity reads a war. Everything the review question asks about lives outside the walkable city — in a panel under the canvas, two full-screen canvas theatres, a 2D map and one 2D button.
- **The city contradicts the present in its two most-read strings.** The world header says "…or watch the Amphitheatrum show — there is no world map and no war abroad." (`ImperiumWorld3DView.tsx:7021-7023`) and the Citizen Next-Step banner says "the city is the game now: no world map, no war abroad." (`progressionGuide.ts:335`). Both are visible in `aether-sanctuary-live.png`; both sit in the same build whose Magistrate War Table opens real-world sieges (`war-table-return-live.png`, `docs/civic-life-and-quarter.md:360-366`). This is the headline gap.
- **The war has no street-level existence.** The Throne's dossier counts laws, not wars (`ImperiumWorld3DView.tsx:1021-1026`). The rival-leader holograms still describe every foreign power as "projecting regulatory sanctions against Atlantis" (`:1228`), including High Commissioner Astrid Lindholm, who is simultaneously the regulator of `europa`, a nation seeded at `stance: 'hostile'` (`data.ts:484-496`) that the War Table labels **Hostile War** (`WarTableView.tsx:239`). Same person, same power, two frames — and the city only uses the older one.
- **The player's own house is spelled three ways.** `createInitialDynastyState` already stores `houseName: \`Domus ${surname}\`` (`lifeSimEngine.ts:890`); the world label prepends "Domus " again (`:5805`), so the default save's villa reads **"Domus Domus Corvus"** (tsx probe). The dossiers read "Domus Domus Corvus & Patrician Houses" and "Sworn Spouse of House Domus Corvus" (`:1067, :1088, :1092`). And every Domus rite titles itself **"DOMUS CORVUS"** regardless of the player's name (`domusCeremony.ts:70, :90, :109, :128`; `DomusCeremony3D.tsx:507`).
- **The Mädchen are now visible and still unnamed.** An enrolled heir is staged in the world as a crimson-and-gold figure with halberd, diadem and halo (`scene3d/rigFactory.ts:1386-1393`) and a Mädchen portrait (`:1112`), but her label stays `Heir · Martial` (`:5866`) and her dossier still says she is "Practicing Martial drills in the villa courtyard." (`:1108`). There is no camp, no trainer, no graduation beat; enrolment is one small button inside the 2D heir card (`PolityView.tsx:4450-4458`), and the four training cycles pass invisibly.
- **Diagnosis.** The narrative gap is not prose quality; it is staging. First the city must stop being untrue about the present (the war and the name). Then the new systems need doors into the streets: a war tableau on the palace steps, a Port Ledger on the quay, a training yard, a lararium.

## The four stories: told, half-told, untold

| Story | Where it is told now | Where it is *not* told | Verdict |
| :--- | :--- | :--- | :--- |
| **War returned** | War Table at Magistrate+ (map, Court Ledger, 3D AP launch) | Any street, dossier, hologram or label; palace dossier reads laws only | City says the opposite |
| **Role economies** | Civic Instruments panel under the world canvas; 3 cards, one per office family; lanes name real nations (`corridorLedger.ts:66-82`) | No Port Ledger, Officina Scientiae or Legation anywhere in the world | Coherent copy, no address |
| **Household rites** | `DomusCeremony3D` full-screen canvas (4 kinds, 3 beats + ledger); domusPets serve/dose | No lararium, no rite memory in the Domus dossier; closing returns to the unchanged world | A theatre, not the house |
| **Mädchen** | Polity heir card, 3D rig variant, three Codex plates, arena ticker ("takes the sand for her first kill", `combatEngine.ts:2125`) | No camp, trainer or graduation beat; her world label and dossier never say the word | Seen, not named |

## Evidence inspected

- **Docs read:** [`gamedev-team/README.md`](../README.md) (Wave-13 mandate), [`civic-life-and-quarter.md`](../../civic-life-and-quarter.md) (§Wave 12 "Domus takes the stage", §V War Table return, §citizen flow), [`civic-art-direction.md`](../../civic-art-direction.md) (§§Wave 8–12), [`family-relationships.md`](../../family-relationships.md) (heir differentiation, Mädchen sash), [`gameplay-complete-guide.md`](../../gameplay-complete-guide.md) (:333), and the peer Wave-13 reports 04 (eugenicist), 06 (art director), 09 (audio) headings/tasks so Wave-2 work does not collide.
- **Source read:** `ImperiumWorld3DView.tsx` — HUD 7017–7024, palace dossier 1021–1031, rival leaders 1213–1235, heir entity 1100–1120, veteran 830, Domus entity 1064–1075, Domus label 5805, heir label 5866, `CivicInstrumentsPanel` 7749–7758, Mädchen grep hits 697/1112/5860; `progressionGuide.ts:179-202, 335`; `lifeSimEngine.ts:886-891`; `domusCeremony.ts` (all four eyebrows); `DomusCeremony3D.tsx:507` and mount in `App.tsx:4726`; `EugenicsExperiment3D.tsx` phase copy 918–945 and test ids; `madchenEngine.ts` constants + `enrollInMadchen` + `stepMadchenTraining`; `PolityView.tsx:4367, 4450-4458`; `scene3d/rigFactory.ts:1386-1393`; `WarTableView.tsx:239, 333, 913-917`; `courtLedger.ts:149-190`; `data.ts:484-496, 707, 728, 749, 770`; `types.ts:2679-2690` (`RivalFaction.baseNationId`); `civicRoleEngine.test.ts:339` (the only guard in this area, and it covers duty copy, not the world header).
- **Captures read with `read_image`:** `domus-office-live.png`, `domus-dose-live.png`, `domus-adultery-live.png`, `domus-discipline-live.png`, `eugenics-fallen-live.png`, `civic-instruments-live.png`, `war-table-return-live.png`, `aether-sanctuary-live.png`, `label-legibility-live.png`, `civic-role-quarter-live.png`, `civic-quarter-world-live.png`.
- **Probes run:** a read-only `./node_modules/.bin/tsx` probe of `createInitialDynastyState` — `'Valerius Corvus'` → `houseName: "Domus Corvus"`, world label would be `"Domus Domus Corvus"`; `'Julia Severa'` → `houseName: "Domus Severa"`, world label `"Domus Domus Severa"`, ceremony eyebrow still `"DOMUS CORVUS"`. Greps for "Mädchen", "Port Ledger", "Hostile War", "no war abroad" in the world pane.
- **Checked, not run:** I started no server, opened no browser, ran no E2E, test suite, lint or build. The Wave-12 test counts (2,173 unit / 17 focused E2E) are the doc's claim, not re-verified here.

## Findings table

| ID | Sev | Finding | Evidence | Story consequence |
| :--- | :---: | :--- | :--- | :--- |
| **ST-01** | P1 | The world header and the Citizen Next-Step banner still swear there is no war, in a build where a Magistrate's War Table opens real-world sieges. | `ImperiumWorld3DView.tsx:7021-7023`; `progressionGuide.ts:335`; `aether-sanctuary-live.png` vs `war-table-return-live.png`; `civic-life-and-quarter.md:360-366`. | The first sentence a fresh player reads about the world is false by the time they take a magistracy. |
| **ST-02** | P1 | The city has no war to show: the Throne dossier counts laws, not wars; rival holograms frame every foreign power as a regulator legation. | `:1021-1026` (`Imperator Seat · Cycle N · X Laws Sealed`); `:1223-1228` "Holographic foreign legation projecting regulatory sanctions against Atlantis."; `RivalFaction.baseNationId` (`types.ts:2684`); `data.ts:484-496` seeds `europa` hostile; `WarTableView.tsx:239`; `data.ts:707` & `:486-492` the same High Commissioner Astrid Lindholm. | The same person is a sanctions hologram at the palace and a Hostile War regulator on the map. The city never notices the war came back. |
| **ST-03** | P1 | The house reads "Domus Domus Corvus" at its own front door and "House Domus Corvus" in the spouse's title. | `lifeSimEngine.ts:890` stores `Domus ${surname}`; `ImperiumWorld3DView.tsx:5805` prepends "Domus " again; `:1067, :1088, :1092` prepend "Domus "/"House ". tsx probe: "Domus Corvus" → "Domus Domus Corvus". | The player's dynasty name is wrong where they sleep; the most-repeated label in the city doubles its own prefix. |
| **ST-04** | P2 | Every Domus rite titles itself "DOMUS CORVUS" whatever house the player heads. | `domusCeremony.ts:70, :90, :109, :128` hardcoded eyebrows; `DomusCeremony3D.tsx:507` `{actorName} · DOMUS CORVUS`; the scene type carries no house name. Probe: `'Julia Severa'` still gets `DOMUS CORVUS`. | The most intimate new scene reassigns a non-default player to another family. The default save hides the bug. |
| **ST-05** | P2 | The rites are a theatre apart: they never touch the house that staged them. | `DomusCeremony3D.tsx` is a `fixed inset-0 z-[70]` overlay; the doc concedes "closing one returns to the unchanged World" (`civic-life-and-quarter.md:286-290`); the Domus dossier (`:1064-1075`) has no "last rite" line; no shrine/lararium in any world label. | You can dose a slave, bed a slave and break a spouse in the heart of the villa, and the villa remembers nothing; the ledger is the only witness. |
| **ST-06** | P2 | The Mädchen are visible in the city but never named. | `rigFactory.ts:1386-1393` (halberd, diadem, crimson-gold, halo, holo); `:1112` portrait flag; label `:5866` still `Heir · ${doctrineFocus}`; dossier `:1108` "Practicing … drills in the villa courtyard."; the word "Mädchen" is absent from the whole world pane (grep: only `madchenEnrolled` at `:697, :1112, :5860`); enrolment button `PolityView.tsx:4450-4458`; first kill is ticker copy `combatEngine.ts:2125`. | The city shows a girl-soldier in crimson and gold and refuses to say what it is showing. The lore's most distinctive institution is a costume, not a story. |
| **ST-07** | P2 | The role economies are well written and have no address. | `CivicInstrumentsPanel` rendered under the canvas at `ImperiumWorld3DView.tsx:7749-7758`; grep: no 3D entity, label or dossier names Port Ledger / Officina Scientiae / Legation; copy ties lanes to war ("hostile pairings and closed chokepoints sever a lane"); lane endpoints are real nation ids (`corridorLedger.ts:66-82`). | A player can be Archivist, Envoy or Steward and never see the instrument their office carries. The nouns are consistent; the staging is missing. |
| **ST-08** | P3 | The War Table uses two war vocabularies on one card. | `war-table-return-live.png`: header says `Hostile War` for Brussels, the Court Ledger on the same panel says `Foreign war: No foreign war`; stance from `n.stance === 'hostile'` (`WarTableView.tsx:239`), ledger from `courtLedger.atWarWith` (`:913-917`). | Both may be true (a hostile power not yet under declared war), but with no legend the player reads a contradiction. The city side will need one shared word. |
| **ST-09** | P3 | The only citizen who remembers the war is a veteran caption; the only note that the war was hidden is a stale code comment. | `ImperiumWorld3DView.tsx:830` "A weathered veteran of the old campaigns…"; `progressionGuide.ts:183-185` still says App "hides it from every player-facing navigation surface" (Wave 10 made `wartable` a nav entry). | Keep the veteran: he becomes the one honest witness in the city once ST-01/02 put the war on the page. The comment must not steer the next fix. |

**So where is the narrative gap?** In three shapes. **(1) Out of date:** the two strings every player reads in the 3D tab assert the absence of the system Wave 10 restored — a direct contradiction, cheap to fix. **(2) No doors:** every post-Wave-8 system is a room reached from a 2D panel or launched as a full-screen overlay; none has a place you can walk to. The city was a superb set for Waves 1–8; the new chapter is a radio play. **(3) No identity glue:** the dynasty's name, the war's word and the Mädchen's name each flip between frames. The gap is staging and consistency, not prose — so the first task is a truth pass, not a new district.

### Finding detail (the three that make the verdict)

- **ST-01 — the city's closing sentence is false.** The header sits above the canvas in every 3D capture: "Walk your city with WASD … meet a neighbour, or watch the Amphitheatrum show — there is no world map and no war abroad." The Next-Step banner repeats it at the top of the same screen (`aether-sanctuary-live.png`). At Magistrate the sidebar adds "WAR TABLE" and the page opens "GLOBAL STRATEGIC WAR TABLE — Select any real-world nation to launch sieges, assassinate regulators, destabilize regimes, or open AMS trade corridors." No reading reconciles those two sentences: the header is a statement about the world, not about the Citizen's permissions. The stale comment at `progressionGuide.ts:183-185` shows how the line survived — whoever wrote it still believed App hides the tab.
- **ST-02 — Astrid in two frames.** The rival-leader hologram is `High Commissioner Astrid Lindholm`, title `Architect of the Antitrust Accord`, of the `Brussels Regulatory Coalition` (`data.ts:705-707`), whose description ends "Holographic foreign legation projecting regulatory sanctions against Atlantis." (`:1228`). Her base nation is `europa` (`:707`); that nation is seeded `stance: 'hostile'` (`:491`) with `regulatorName: 'High Commissioner Astrid Lindholm'` (`:496`) and its War Table card reads "Hostile War" and "Chief Regulator / Warlord" (`war-table-return-live.png`; label at `WarTableView.tsx:239`). One person, two titles, two policies — and the city only knows the pre-war one.
- **ST-03 — the double "Domus".** `houseName` is built as `Domus ${surname}` (`lifeSimEngine.ts:890`), so every UI that wants to say "Domus X" already has it. The world label at `ImperiumWorld3DView.tsx:5805` and the dossiers at `:1067, :1088, :1092` concatenate another prefix. tsx probe on the default `Valerius Corvus` profile: stored `"Domus Corvus"` → rendered `"Domus Domus Corvus"`. This is the kind of detail a player sees every time they come home; it quietly tells them nobody proofread the villa.

## Wave-2 task

### W2-STORY-01 — "The City Admits the War" (one truth pass; 3 source files + 1 pure module + 2 test files)

**Goal.** Without adding a mesh, label or pickable, make the 3D city stop contradicting the present: (a) remove both "no war abroad" lines and replace them with copy that is true at every stage and points to the War Table at Magistrate+; (b) make the Throne Citadel dossier read the live war footing from `campaign.nations` in the War Table's own word; (c) let the rival-leader hologram notice when its base nation stands in Hostile War; (d) make the world say the house's name once, not twice.

**Files (expected).**

- **New `src/game/cityChronicle.ts`** (pure, no React, no mutation):
  - `export interface CityWarFooting { count: number; names: string[]; line: string }`
  - `export function cityWarFooting(campaign: CampaignState): CityWarFooting` — from `campaign.nations.filter(n => n.stance === 'hostile')`, the same predicate `WarTableView.tsx:239` uses for the label `Hostile War`; `line` reads "No power stands in Hostile War; the War Table is quiet." or "N powers stand in Hostile War: A, B, C." Deterministic in `campaign.nations` order.
  - `export function rivalLegationLine(rival: RivalFaction, campaign: CampaignState): string` — look up `campaign.nations.find(n => n.id === rival.baseNationId)`; when its stance is `'hostile'`, return a war line naming that nation (e.g. "Holographic legation of a power in Hostile War — Europan Regulatory Directorate, Regulatory Grip 85%. Atlantis answers at the War Table."); otherwise return the existing regulatory-sanctions sentence **verbatim**. The `rival.scandal.discovered` branch in the world view stays first.
  - `export function houseShortName(houseName: string): string` — strip one leading `Domus ` / `House ` (case-insensitive), trim; if empty, return `'Atlantis'`. `'Domus Corvus' → 'Corvus'`, `'House Julia' → 'Julia'`.
- **`src/components/ImperiumWorld3DView.tsx`:**
  - HUD `:7021-7023` — replace the tail after "watch the Amphitheatrum show" with true, stage-neutral copy; must not say "no war" and must not promise a war to a Citizen (suggestion: "…watch the Amphitheatrum show. The city keeps the peace the War Table spends — its campaigns are argued from the magistrate's chair.").
  - Palace dossier `:1021-1026` — append to `statsLine`: `· Hostile War: ${footing.count}`; add one sentence to the description naming the hostile powers (`footing.line`), so this is the one place in the city where the returned war is legible. Read `n.name` from the campaign, never a literal.
  - Rival hologram `:1223-1228` — use `rivalLegationLine` in the non-scandal branch.
  - House name — use `houseShortName(campaign.dynasty.houseName)` at `:1067` (`Domus ${short} & Patrician Houses`), `:1088` (`Sworn Spouse of House ${short}`), `:1092` (`Presides over Domus ${short}`), `:5805` (label `` `Domus ${short}` ``).
- **`src/game/progressionGuide.ts`** — `:335` next-step detail: replace "the city is the game now: no world map, no war abroad." with true copy (e.g. "…the city is where those decisions are paid for; the war itself is directed from the War Table once you hold a magistrate's chair."); fix the stale comment at `:183-185` to say `wartable` is now a Magistrate+ nav entry.
- **Tests.**
  - New `src/game/cityChronicle.test.ts` — `cityWarFooting` with 0 / 1 / 3 hostile nations (a fresh campaign includes `europa`; assert `names` includes it), ignores `allied`/`unaligned`/`subjugated`, returns same order, and leaves the campaign deep-equal (no mutation); `rivalLegationLine('geneva_coalition')` differs between `europa` hostile and `europa` subjugated, keeps the regulatory sentence for non-hostile, and the discovered-scandal branch still wins in the world view source; `houseShortName('Domus Corvus') === 'Corvus'`, `'House Julia' → 'Julia'`, `'' → 'Atlantis'`. Add a source guard asserting neither `ImperiumWorld3DView.tsx` nor `progressionGuide.ts` contains `no war abroad`, and that the four house-name sites no longer concatenate a prefix directly with `houseName`.
  - New `tests/e2e/city-story-truth.mjs` (boot pattern of `aether-sanctuary.mjs` / `war-table-return.mjs`): load a Magistrate save, enter 3D Imperium, assert the header has no "war abroad"; click the palace hologram and assert its dossier contains `Hostile War` and at least one hostile nation name; click a rival leader and assert the war line appears for the hostile base nation; assert the Domus label/dossier reads `Domus Corvus` and not `Domus Domus`; capture `docs/screenshots/world-war-footing-live.png`. Then load a Citizen save and assert the same header is clean, the War Table nav is still absent, and the pickable count is still 41.

**Acceptance (must pass).**
- `./node_modules/.bin/tsx --test src/game/cityChronicle.test.ts` passes; existing `progressionGuide` tests still pass; `npm run lint` clean.
- Grep: `no war abroad` and `no world map` no longer occur in `ImperiumWorld3DView.tsx` or `progressionGuide.ts` player-facing strings.
- tsx probe: for `createInitialDynastyState({ name: 'Valerius Corvus' })` the built villa label equals `Domus Corvus` (not `Domus Domus Corvus`); `'Julia Severa'` → `Domus Severa`.
- The new E2E passes on desktop and `--swiftshader`; no new pickable, entity or label is added (count stays 41), and no theater visibility changes for any stage.

**Out of scope / do not touch while peers run.** `DomusCeremony3D.tsx`, `domusCeremony.ts`, `App.tsx` (W2-INK-01 and W2-AUDIO-08 are editing the rites and audio); the Mädchen engine (W2-MADCHEN-01); `WarTableView.tsx` (ST-08 is a one-line legend for its own pass); no new mesh, label, district or panel.

**Sequencing & size.** One focused session; three files plus a new pure module, one unit-test file and one new E2E; no assets. `ImperiumWorld3DView.tsx` overlaps W2-INK-01's file list, so either land after it or keep hunks to the ranges above. The other files are disjoint from the three peer tasks I read.

**Decisions for the lead.** (1) The exact HUD/guide wording — the proposals above are the seat's copy, not law. (2) Whether the palace dossier should read stance only (my recommendation: yes — it is the War Table's own word) or also add `courtLedger.atWarWith`. (3) Whether ST-04 (rite title cards) should be folded into W2-INK-01's edit of `DomusCeremony3D.tsx` instead of a separate pass.

**Definition of done, in one sentence.** A Magistrate opens the 3D city and can read, without leaving the world, that some powers stand in Hostile War, that the regulator at the palace steps is one of them, and that this villa belongs to House Corvus — spelled once.

**Runner-up / next.** **W2-STORY-02 — "The house remembers"** (the rite leaves a line in the Domus dossier; the title card and footer use the player's house). Then **W2-STORY-03 — a Mädchen training yard** near the Amphitheatrum with a named trainer, the label `Mädchen` on the enrolled heir, and a graduation beat (after W2-MADCHEN-01's age gate).

## Copy that already works — keep it in any rewrite

- **Eugenics theatre:** "A GRAVE DEED · EUGENICS"; "Consumed on the slab. The beast's seed takes what remains."; "The coils howl. Lightning carries the beast into the sentient marrow."; "The old bloodlines are spent. No sentient is taken." The victim and the sire are named in the frame (`eugenics-fallen-live.png`), and the ledger charges ethics before the curtain falls — the doctrine is finally a price, not a paragraph.
- **Domus rites:** "The toga settles on different shoulders." (office); "The household learns a new silence." (dose); "A promise is undone without a sound." (adultery); "The rod answers. The room does not." (discipline); "Every ear is listening" as the House's secondary value. Three beats and a ledger; no line wasted.
- **Civic Instruments:** "Each new route thins the monopoly's margin; hostile pairings and closed chokepoints sever a lane."; "prerequisites are absolute, and the Aether Grid gates every late node." The panel's copy already links the economy to the war and to the Grid — it only lacks a place.
- **War Table:** "Hostile War", "Regulatory Grip", "Regime Stability", "Casus belli"; Markus's "My plan is the same plan the Imperium has always had: total dominion…". The grand-strategy voice returned intact; the city side must borrow its vocabulary rather than invent a second one.
- **The veteran** (`ImperiumWorld3DView.tsx:830`) is the one citizen who remembers the old campaigns. He is an asset: leave him where he stands and let the war dossier give his caption an answer.

## A ten-minute walk through the city as text

Walking the build as a Citizen (`aether-sanctuary-live.png`) and then as a Magistrate (`war-table-return-live.png`), a player reads, in this order:

1. **Next Step banner:** three help duties, then "the city is the game now: no world map, no war abroad."
2. **World header:** the same promise, and the footer "41 Interactive 3D Characters & Landmarks Active".
3. **Landmark bar:** fifteen named places — Palace, Councils, Domus, Houses, Arena, Rivals, Forum, Trial, Asylum, Marble, Nocturne, Chancery, Sanctuarium, Doctrinal Offices. All of them from Waves 1–8.
4. **The Palace:** obsidian-and-brass Throne Citadel, cyan telemetry, "Imperator Seat · Cycle N · X Laws Sealed". No war, no army, no enemy.
5. **A rival:** "Holographic foreign legation projecting regulatory sanctions…" — still sanctions.
6. **The Domus:** "Domus Domus Corvus & Patrician Houses" → "Sworn Spouse of House Domus Corvus" → "Presides over Domus Domus Corvus since Cycle 1".
7. **An heir:** "Practicing Martial drills in the villa courtyard", labelled `Heir · Martial` even when she wears the Mädchen colours.
8. **The Eugenicist office:** a bloodline dossier; the operating theatre is an overlay mounted by App (`App.tsx:4723`), not a place in the city.
9. **The quarter:** the six district plates are unchanged since Wave 8; no Port Ledger, no legation, no camp.
10. **Magistrate:** the sidebar gains WAR TABLE while the header still reads "no war abroad".

That list is the review's answer in one page: every new system is reachable from the 3D tab, and none of it is visible in the city.

## Vocabulary ledger — one word per concept

| Concept | Words in play now | One word to share |
| :--- | :--- | :--- |
| War stance | "Hostile War" (`WarTableView.tsx:239`); "regulatory sanctions" (rival hologram); "no war abroad" (header, guide) | **Hostile War** for `stance: 'hostile'`; the header simply stops claiming its absence |
| Declared war | "Foreign war: No foreign war" (Court Ledger, `:913-917`) | Keep, but add one legend line so "Hostile War" and "Foreign war" read as two states (ST-08) |
| The house | "Domus Corvus" (stored, `lifeSimEngine.ts:890`); "Domus Domus Corvus" (label/dossier); "House Domus Corvus" (spouse); "DOMUS CORVUS" (rites, hardcoded) | **Domus Corvus** as the name; **House Corvus** only as an appositive ("of House Corvus") |
| The girl-soldier | "Atlantis Mädchen" (Polity button, plates); "Mädchen camp 2/4" (chip); "Heir · Martial" (world); "Mädchen Cadet" (arena) | **Mädchen** as the name the world's label and dossier use; cadet/elite only as a rank |
| Role instruments | "Port Ledger", "Officina Scientiae", "Legation Licences", "AMS Trade Corridors", "Research Window", "Tech Exchange" | one name per instrument; the world should reuse the same three when they get doors |

## Options considered for Wave 2

| Option | What it buys | Cost | Why not first |
| :--- | :--- | :--- | :--- |
| **A · The city admits the war** (chosen) | Removes a direct contradiction in the two most-read strings; gives the war one readable place and the house its name | 3 files + 1 pure module + tests; no assets | — |
| **B · House identity pass** (title card + footer + rite memory) | The rites stop renaming the player and start leaving a trace in the villa | 3 files; overlaps W2-INK-01's `DomusCeremony3D.tsx` | Fold the title-card fix into W2-INK-01; do the memory as W2-STORY-02 after the ink pass |
| **C · Mädchen training yard** | The biggest identity dividend: a place, a trainer, a graduation beat, the label `Mädchen` in the world | New plot survey, GLB/generator, audit, manifest, E2E — district-sized | Must follow W2-MADCHEN-01's age gate; not a few-file pass |
| **D · A visible Port Ledger / Legation / Research Window in the quarter** | Gives the role economies addresses | New buildings + labels + pickables, collides with the 41-pickable budget and the perf gate | Needs a plot fit and an art pass; defer to Wave 3 |

## Confidence

- **High** on ST-01, ST-03, ST-04, ST-06, ST-07: exact lines, greps, the tsx probe and committed captions agree; the "no war abroad" sentence is directly visible in `aether-sanctuary-live.png` and the War Table in `war-table-return-live.png`.
- **High** on ST-02's mechanics (`baseNationId`, `europa` stance, the `Hostile War` predicate): read from source. **Medium** on the proposed rival war-line wording, which is a copy proposal only.
- **Medium** on ST-05: the separation is verified (overlay, doc admission, no dossier line); whether a rite should leave a world trace is a design call for the lead, not a proven defect.
- **Medium** on ST-08: the two labels come from two code paths; I did not drive a save through `declareWar` to watch both update together.

### Unverified

- I did not launch the app, open a browser, take a fresh screenshot, or run `npm test`, `npm run lint`, `npm run build`, or any E2E. All findings come from source at rest, the committed captures, and in-memory tsx probes.
- I did not play the Domus or eugenics flows; those reads are screenshot + code. The Wave-12 test figures are the doc's, not re-run.
- No single live session was found in which a rival hologram and the War Table were both inspected; the rival ↔ `europa` link is read from `data.ts` / `types.ts` only.
- Name drift: `war-table-return-live.png` reads "EUROPEAN REGULATORY DIRECTORATE" while `data.ts:485` now seeds "Europan Regulatory Directorate". I did not establish whether that is a pre-rename capture, a save-persisted nation name, or a typo; the task therefore prints names from `campaign.nations`, never a literal.
- I did not audit the War Table's other legacy strings ("Destroy the Barbarian Conventions", "barbarorum") for post-return accuracy; the return is a Wave-10 matter and only its absence from the city is this seat's finding.
- The `imperium world3d` pane is 7,963 lines; I grepped/read regions for the story surfaces named in the question, not every reachable line.

**Read-only footer: the only file written is this report. No app code, tests, other docs, or git state were modified.** The tsx probe ran in-memory (`-e`); the only other command side-effects were read-only greps and `ls`.
