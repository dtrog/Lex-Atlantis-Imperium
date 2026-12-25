# Wave 115 — Storyteller + Lore: The Atlantis Jungen

## Verdict
**Not yet told — the city has one good sentence, one figure, and no arc after it.** The doctrine (`doctrine/atlantis-jungen.md`, 497 lines) is a complete myth — a shadow council of sons, four rites, gangs of the mind, a ledge at darkness 85, a burnt-out husk marched to Asylum Isle — and the gallery holds 14 plates that draw it. The *world* holds one 1.72 m hooded watcher on a basalt dais at the edge of the Mädchen yard with a single paragraph of prose that never changes. The Concilium has no seat, the post does not react to the campaign, the gang is an empty array, no victim ever reaches the Asylum, and the order's actual stories (the petition board) are written, tested and unreachable. This is stagecraft without narrative consequence: a prologue, not a story.

Grade by layer:
- **Stagecraft — pass.** The figure is measured (1.72 m, grounded, 196 GLB nodes), placed inside the walk mask, outlined, pickable, with a procedural fallback; the dais carries the asset's own motifs (thread inlay, wound spool, octahedron sigil) in shadow-violet, not the banned holo-violet. Pinned by `src/game/jungenStage.test.ts`.
- **Voice — pass, small.** The one paragraph and the one seizure chronicle line are good prose ("notes what the daylight misses"; "The shadow took him: X breaks Y"). Preserve them.
- **Continuity with the world — weak.** The order borrows a yard with no in-world reason, and its name collides with the Magister Umbrae's §2.10 Chancery without a bridging line (`ST-01`, `ST-08`).
- **Told consequence — fail.** Nothing the Jungen do can be read back from the city: no live post text, no husk in the Asylum, no whisper on the Acta (`ST-02`, `ST-04`, `ST-06`).
- **Reachability of the order's stories — fail.** The 1,092-line mission board has no importer outside tests (`ST-05`); the gang has no writer or UI (`ST-03`).

## Evidence inspected
- `doctrine/atlantis-jungen.md:1-497` — full read: §order (8–16), darkness/seizure (22–29, 74–87), gang CTA (129–148), mission board (150–197), founder's view (210–215), Zersetzung scene (247–275), splicing (339–358), tier labels (461–465), "borrows the city's own darkness rather than raising new stone" (476–481), palette gates (483–491).
- `doctrine/lore-doctrine-and-culture.md` (271 lines) — :21 and :53: §2.10 *Concilium Umbrae* is Markus Vellus's Shadow Chancery.
- `src/components/ImperiumWorld3DView.tsx` (10,572 lines) — `LANDMARK_CAMERAS` 462–498 (16 entries, none `jungen`); Jungen site constants 509–522; entity `entity_jungen_umbra` 1184–1198; live Mädchen entities 1144–1182 for contrast; Jungen stage build 6615–6756; dossier render 9750–9768; landmark buttons 9344; roster testids ~10281.
- `src/game/jungenEngine.ts:1-416`, `src/game/jungeTargetOps.ts:1-453`, `src/game/jungenMissionBoard.ts:1-1092` (import inventory only), `src/game/deedsEngine.ts:10-60`, `src/game/actaDiurna.ts:28-40, 370-402, 450-475, 580`, `src/game/asylumWard.ts:39-71`, `src/game/types.ts:158-180, 566, 622-623, 3906`.
- UI: `src/components/JungenOperationsPanel.tsx:15-35, 86, 131-157, 243-255`, `src/components/SchoolStrikePanel.tsx:45-53, 162`, `src/components/PolityView.tsx:4785-4802, 4910-4916`.
- Gallery/lore text: `src/game/artworkCatalog.ts:455-608` (14 `loreAtlantisJungen*` plates), `:725, :1101, :1176`; `src/game/data.ts:95-109, 164, 236-242, 1341`.
- Story-module pattern: `src/game/madchenYardStory.ts:22-177`; inventory `src/game/*Story*.ts` = aetherSanctuaryStory, chanceryStory, madchenYardStory, marbleStory, nocturneStory (+ 5 tests) — no `jungenStory.ts`.
- Prior-wave context: `docs/gamedev-team/wave-111/00-synthesis.md:55-60` (deferred wiring), `docs/gamedev-team/wave-113/01-jungen-board.md:62-85`, `docs/gamedev-team/wave-113/02-jungen-stage.md:9, 36-38`, `docs/gamedev-team/wave-114/*` (names only).
- Plates viewed directly (4 of 14): `src/assets/images/lore_atlantis_jungen_concilium.jpg` (≈30 ink-cowled figures ringing a sunken floor, one kneeling initiate, a single candle), `lore_atlantis_jungen_umbra_dais.jpg` (the dais, the sigil, and two rows of hooded gang brothers), `lore_atlantis_jungen_asylum_march.jpg` (guards leading a bent husk across the bridge), `lore_atlantis_jungen_mission_board.jpg` (four wax-sealed petitions).
- Commands run (all read-only): `grep -n "gang"` over `src/game` and `src/components`; `grep -rn "jungenMissionBoard"` over `src` and `tests`; `grep -i "gang\|zersetzung"` in the world view; `ls src/game/*Story*.ts`; `ls tests/e2e | grep -i junge` (no Jungen E2E); `wc -l` on the Jungen modules.

## Findings

Severity: **P0** contradiction that breaks the fiction · **P1** a core story beat is written but cannot be experienced · **P2** real, local, or copy-level.

### ST-01 — P1 — The Concilium has no seat; its first son keeps watch in the Mädchen's yard
- **Severity:** P1 — the order's opening claim (a council with a seat) is contradicted by the skyline.
- **Evidence:** `src/components/ImperiumWorld3DView.tsx:509-517` — the comment itself admits "The Concilium Umbrae has no separate hall in the world yet"; site at `:518` (`JUNGEN_UMBRA_SITE = { x: 9.78, z: 11.8 }`), on the shore lane at the east flank of the Mädchen training yard. `LANDMARK_CAMERAS` (`:462-498`) has 16 entries and no `jungen`; the landmark buttons are derived from its keys (`:9344`). `docs/gamedev-team/wave-113/02-jungen-stage.md:9` repeats the admission. The doctrine's seat (the vaulted ring of `lore_atlantis_jungen_concilium.jpg`, catalogue caption `src/game/artworkCatalog.ts:488`) exists only as a 2D plate.
- **Impact / repro:** Travel to the Mädchen landmark (`world3d-landmark-madchen`) and the closest thing to a Concilium is one aspirant on a 0.84 × 0.7 m dais (`ImperiumWorld3DView.tsx:6631`). The story's opening claim — a council of sons with a chamber — is contradicted by the skyline; the "shadow council" reads as a solitary cosplayer.
- **Recommended fix:** Do not build a hall (`doctrine/atlantis-jungen.md:476-481` explicitly says the shadow borrows the city's darkness). Instead (a) add a `jungen` entry to `LANDMARK_CAMERAS` pointing at the post (one dial, buttons appear automatically), and (b) let the post's live text (ST-02) carry the lore line that turns the borrowing into canon — e.g. "The Concilium keeps no hall; it meets in the light's own rooms." The council's emptiness becomes a deliberate mystery rather than a missing asset.

### ST-02 — P1 — The shadow post says the same thing at darkness 0 and at darkness 86
- **Severity:** P1 — the one place the story should be legible has no memory of the campaign.
- **Evidence:** `src/components/ImperiumWorld3DView.tsx:1192-1198` hard-codes both `description` and `statsLine` in the entity record. Contrast the Mädchen entities twenty lines up (`:1144-1182`), whose description/stats call live functions from `src/game/madchenYardStory.ts` (`madchenYardBlurb` :177, `madchenYardStatsLine` :172, `madchenVanguardLine` :161). Five other places have a `*Story.ts` module; `ls src/game/*Story*.ts` shows no `jungenStory.ts`. The doctrine's five tier names (`doctrine/atlantis-jungen.md:461-465`: Shadowless, Cunning, Dark, Umbrae, Seized) are rendered only in a 2D progress bar (`JungenOperationsPanel.tsx:31-35, 131-157`) — in gold/peach (`#C9A85A`, `#E6B58C`, `#F08E8E`), not the shadow-violet of the doctrine.
- **Impact / repro:** Enrol a son, drill him four cycles, raise his darkness past 85: the world dossier still reads "Concilium Umbrae · Shadow-Council Aspirant · Post: Atlantis Mädchen yard, east flank". The single place the story should be legible — the post where the player meets the order — has no memory of the campaign.
- **Recommended fix:** Add pure `src/game/jungenStory.ts` (mirror `madchenYardStory.ts`): `jungenShadowTier(darkness)` → the five doctrine labels; `jungenUmbraBlurb(campaign)` → empty-house line ("The Concilium keeps no son yet"), or the enrolled Junge's name, tier and last opacity; `jungenUmbraStatsLine(campaign)` → `Darkness n/100 · tier · Brothers b/4`. Have the entity call them. Keep the existing sentence's voice ("notes what the daylight misses") as the base line.

### ST-03 — P1 — "Gangs of the mind" exist as an empty array with no writer and no UI
- **Severity:** P1 — the title's central image (the boys who come when the son calls) cannot be created.
- **Evidence:** `src/game/jungenEngine.ts:157` initialises `gang: []`; the only read is the seizure victim picker at `:324-325`. `grep -n "gang"` over `src/game` finds only the engine, `saveSystem.ts:1531, 1569`, and `types.ts:566, 622-623`; over `src/components` and `src/App.tsx` it finds nothing. No one ever adds a brother. The doctrine promises a "one-click CTA in the lineage card" (`doctrine/atlantis-jungen.md:134`), gang calls that add turns in dialogue/combat (137–148), and the plate `lore_atlantis_jungen_umbra_dais.jpg` draws two rows of hooded brothers flanking the dais.
- **Impact / repro:** After any number of cycles, `heir.jungen.gang` stays `[]`; the seizure picker's first branch (prefer a gang brother, `jungenEngine.ts:324-325`) is unreachable. The title's central image — the boys who come when the son calls — is absent from the world and cannot be created.
- **Recommended fix:** Smallest story-bearing step: one verb beside the existing heir card (`PolityView.tsx:4785-4802`) / in `JungenOperationsPanel` — "Call a brother" — capped at 4, candidates = other enrolled non-graduated Junge or named sons, written through a pure `addJungeBrother(campaign, heirId, brotherId)` in `jungenEngine.ts`; and show `Brothers b/4` in the live post statsLine (ST-02). Full gang-combat mechanics are not required to make the image real.

### ST-04 — P1 — No mind broken by the Umbra ever reaches Asylum Isle
- **Severity:** P1 — the order's most visible consequence never appears; its threat stays a rumour.
- **Evidence:** Doctrine `doctrine/atlantis-jungen.md:74-87` — the seizure victim "is sent to the Asylum a burnt-out husk", and the plate `lore_atlantis_jungen_asylum_march.jpg` (`src/game/artworkCatalog.ts:510`: "their shadow trailing behind like a husk"). `checkJungenShadowSeizure` (`src/game/jungenEngine.ts:347-410`) writes only a `JungenOperationRecord` (`kind: 'seizure'`), one `polityChronicle` entry (`:385-390`) and a `markusBriefing` notice (`:392-395`); it never touches `campaign.asylumInmates`, any citizen, or the victim. `applyStrikeSuccess` declares "a Junge strike never removes its target" (`src/game/jungeTargetOps.ts:283-286`, returns `removed: false` at `:331`). `grep` for `asylum`/`patient` in the Jungen modules returns nothing. `asylumWardBoard` (`src/game/asylumWard.ts:48-71`) reads `campaign.asylumInmates ?? []` and would show *any* entry without new UI.
- **Impact / repro:** Step a cycle with an enrolled Junge at darkness ≥85. The victim is named in the chronicle and nothing changes in the world: `campaign.asylumInmates` is untouched, the `asylum` landmark's ward is as empty as before. The order's most visible consequence — the husk on the bridge, the empty-eyed patient in the ward — never appears; the story's threat stays a rumour.
- **Recommended fix:** In `checkJungenShadowSeizure`, for a non-heir victim (`kind !== 'heir'`), append one `AsylumInmate` (`originKind: 'citizen'`, `originId: victim.id`, `name: victim.name`, low `psyche`, `disorder` such as "Umbra-broken", `committedCycle: campaign.cycle`, `institutionalized: true`, `tortured: true`), deduplicated by id. The existing ward dossier then shows it automatically. Add one sentence to the chronicle body ("He was seen walking to Asylum Isle.") so the Acta and the ward agree.

### ST-05 — P1 — The petition board — the order's actual stories — is written, tested and never told
- **Severity:** P1 — the Jungen's voice as an order exists only in tests.
- **Evidence:** `src/game/jungenMissionBoard.ts` is 1,092 lines with 15 tests. Its only importers in `src/` are `src/game/jungeTargetOps.ts:31` (`heirJungenHeat`) and `src/game/jungeFairGame.test.ts:6`; `grep -rn "jungenMissionBoard\|ensureJungenMissionBoard\|resolveJungenMission\|outbidJungenMission"` over `src/**/*.tsx` and `src/App.tsx` returns nothing. `PolityView.tsx:4910-4916` renders `JungenOperationsPanel` with only `onEnrollJungen / onTreatJungen / onRollJungeDarkness / onJungeStrike`. `docs/gamedev-team/wave-113/01-jungen-board.md:62-85` records the unwired wiring asks and the save-normalisation gap. The doctrine's petitions (`doctrine/atlantis-jungen.md:150-197`: jealous spouse, adulterating spouse, the asylum family, council rivals, neighbour disputes, patronage) and the plate `lore_atlantis_jungen_mission_board.jpg` have no player-facing surface.
- **Impact / repro:** The Jungen's voice as an *order* — who it serves, whom it ruins on a magistrate's word, how it climbs — exists only in tests. A player cannot take, bid on, or witness a single petition.
- **Recommended fix:** This is the natural runner-up (below), not part of the world-story task; sequence it after the save-normalisation fix, because `normalizeJungenRecord` drops `missionBoard` on reload (Wave-115 `01-redteam-and-testing.md` RT-01).

### ST-06 — P2 — The Acta wall never carries the shadow's ordinary work
- **Severity:** P2 — one signature beat is missing from a landmark that already exists.
- **Evidence:** The seizure is the only Jungen act that writes `polityChronicle` (`src/game/jungenEngine.ts:385-390`). `jungeStrike` writes `recordDeed(...)` (`src/game/jungeTargetOps.ts:426`) and `markusBriefing` (`:434`) — and `recordDeed` (`src/game/deedsEngine.ts:36-60`) only appends the deed, recomputes notoriety and sets `markusBriefing`; no chronicle entry. `newestActaSource` reads only `campaign.polityChronicle` (`src/game/actaDiurna.ts:385-402`), fed into `actaDiurnaBoard` (`:450-475`). The Acta's own creed (`:580`): "It may omit; it does not invent."
- **Impact / repro:** Land a Zersetzung or a torture, then open the `entity_acta_diurna` dossier: the newest Acta line is unchanged. The city's sanctioned gossip board — the perfect instrument for whispered Zersetzung — is blind to the order except at the single moment of seizure.
- **Recommended fix:** In `jungeStrike`, on success, unshift one `PolityChronicleEntry` (`kind: 'civic_life'`, `speakers: [heir.name]`, headline ≤ `ACTA_DIURNA_HEADLINE_MAX` 140) that only reports the rumour ("A whisper in the Civic Quarter: <target> is said to have <fallen silent / turned on his friends>"), keeping the deed and briefing as they are. A failed strike leaves no chronicle entry. The Acta line then tells the footprint without a new UI.

### ST-07 — P2 — The Zersetzung scene lives only in the doctrine
- **Severity:** P2 — a doctrine promise unbuilt, not a defect in this wave's wiring.
- **Evidence:** `doctrine/atlantis-jungen.md:247-266` specifies a "full-viewport 3D alley, forum or tavern" dialogue scene with a 20–40-line authored tree and a humiliation gauge (268–275). `src/game/jungeTargetOps.ts:89-113` implements Zersetzung as a belief nudge (`{ trust: -1, resentment: 1 }`) behind a cost/chance roll; `grep -i zersetzung` in the world view finds nothing; the only UI is the shared strike palette (`SchoolStrikePanel.tsx:48-53`) plus the unrelated CouncilView faction action.
- **Impact / repro:** The Jungen's signature instrument — breaking a mind with words — is told in two sentences of toast text. The doctrine's most cinematic sequence is unbuilt.
- **Recommended fix:** Do not bolt this onto a wiring task; it is a full wave of its own. Hold the line that the doctrine must not be softened (`doctrine/atlantis-jungen.md:247-266` is clear): when built, stage it in the existing Forum/alley geometry, not a new hall.

### ST-08 — P2 — Two Concilium Umbrae: the Magister's Chancery and the school of sons
- **Severity:** P2 — a naming collision whose bridge exists only in the doctrine.
- **Evidence:** `doctrine/lore-doctrine-and-culture.md:21, 53` — §2.10 *Concilium Umbrae* is the permanent Shadow Chancery ruled by Magister Umbrae Markus Vellus. `src/game/data.ts:236-242` ("Shadow Chancellor · Concilium Umbrae §2.10", the lexQuote "Umbra custodit quod lux non videt"); `src/game/artworkCatalog.ts:1176` ("Concilium Umbrae (§2.10) Architecture"). The visible school subtitle is the same name: `ImperiumWorld3DView.tsx:521` (`Concilium Umbrae · Shadow-Council Aspirant`) and the entity `:1191`. The only bridge is the doctrine's founder's-view note (`doctrine/atlantis-jungen.md:210-215`: Markus counts the Jungen his magnum opus) — never shown in the world.
- **Impact / repro:** A player who has met the Magister Umbrae's Chancery (§2.10) and then reads "Concilium Umbrae · Shadow-Council Aspirant" beside a boy in the yard must guess whether this is the same body, its junior school, or a namesake. The school's lore already exists; the link does not.
- **Recommended fix:** Either one bridging sentence in ST-02's live text ("a school of sons under the Magister Umbrae's silent patronage") or a distinct subtitle for the school (e.g. "the Magister's school of sons") — choose one and use it everywhere the subtitle renders.

### ST-09 — P2 — The panel still promises four blades the Junge no longer owns
- **Severity:** P2 — copy-level contradiction inside one card.
- **Evidence:** `src/components/JungenOperationsPanel.tsx:249-251`: "Now anyone is fair game — citizens, beasts, pets, family, the psychiatrist himself — and four methods answer: **assassinate, Zersetzung, torture, humiliate**." But Wave 115 corrects the palette: `src/components/SchoolStrikePanel.tsx:45-53` ("the schools hold disjoint blades. The Mädchen may only execute/assassinate and humiliate; the Jungen may only torture and break (Zersetzung)") and filters at `:162`. The Jungen panel passes `school="jungen"` (`JungenOperationsPanel.tsx:255`).
- **Impact / repro:** The narration tells the player that the Jungen can assassinate and humiliate; the buttons below offer only Zersetzung and torture. The order's fiction and its grammar disagree in the same card.
- **Recommended fix:** Rewrite the sentence to "two methods answer: Zersetzung and torture" (or "the two blades left to him: Zersetzung and torture"), keeping the "anyone is fair game" list intact.

### ST-10 — P2 — Fourteen plates, one in the world: the story's iconography is archive-only
- **Severity:** P2 — the gallery tells more of the story than the city.
- **Evidence:** `src/game/artworkCatalog.ts:455-608` lists 14 `loreAtlantisJungen*` plates (Council, Street, Elite, Concilium, DarknessMeter, AsylumMarch, Psychiatrist, TwoSchools, MissionBoard, Zersetzung, StreetWhisper, ActaPoster, Cell, UmbraDais). The world view uses exactly one: `imagePath: ASSET_PATHS.loreAtlantisJungenElite` at `ImperiumWorld3DView.tsx:1195`, the dossier portrait. The rest live only in the 2D Plate Archive (~`:10397`).
- **Impact / repro:** The council chamber, the husk on the bridge, the petition board, the darkness bar — images that *are* the story — never appear at the moment the story happens. The gallery does more storytelling than the city.
- **Recommended fix:** Cheap, state-triggered reuse inside the ST-04 work: let the Asylum entity's dossier show `loreAtlantisJungenAsylumMarch` while an Umbra-broken inmate is in the ward, and the post show `loreAtlantisJungenUmbraDais` once a son is enrolled and above the ledge (Umbrae/Seized). No new art required.

### The story, beat by beat — doctrine promise → what the city tells today

| Doctrine beat | Authored in | What the player meets today | Told in the city? |
| :--- | :--- | :--- | :---: |
| A son is enrolled (`doctrine/atlantis-jungen.md:91-127`) | `jungenEngine.ts:131` | 2D enrol button (`JungenOperationsPanel.tsx:86`) | panel only |
| Four rites, four cycles, Elite (`:359-363`) | `jungenEngine.ts:211-235` | 2D drill chip; rites never seal | no |
| The post keeps its watch (`:365-367`) | `ImperiumWorld3DView.tsx:509-517, 6615-6756` | 3D figure, one static paragraph | static only |
| Darkness climbs; tier names (`:461-465`) | `jungenEngine.ts:243` | 2D bar, gold/peach palette | panel only |
| The ledge at 85; the seizure (`:74-83`) | `jungenEngine.ts:347-410` | Acta line + briefing | one line |
| The gang of brothers (`:129-148`) | an empty array | nothing | no |
| The petitions (`:150-197`) | `jungenMissionBoard.ts:1-1092` | nothing | no |
| The whisper of Zersetzung (`:247-266`) | `jungeTargetOps.ts:89-113` | strike toast only | no |
| The husk on the bridge (`:85-87`) | a gallery plate | nothing | no |
| The Acta's ear (`actaDiurna.ts:580`) | `actaDiurna.ts:385-402` | chronicle line (seizure only) | partial |

### Where the world extends next (all in existing places)

1. **The shadow post, east flank of the Mädchen yard — exists today.** Make it the order's voice: live blurb/stats from `jungenStory.ts`, a `jungen` landmark camera, and the canon sentence that the Concilium keeps no hall. Cheapest, highest yield; the player already walks past him.
2. **Asylum Isle ward — exists today.** Let the first husk from a seizure arrive there (`asylumInmates`); show `loreAtlantisJungenAsylumMarch` in its dossier while he is in the ward. The ward already renders any inmate.
3. **The Acta Diurna board — exists today.** Let an ordinary strike unshift one whispered `polityChronicle` entry so the bronze board gossips the order's quiet work.
4. **The lineage card and the yard — exist today.** One "Call a brother" verb, up to four; the dais plate's two rows of hooded brothers become a number the player chose.
5. **The Forum / an alley — exists today.** Reserve for wave 3: the Zersetzung 3D scene (`doctrine/atlantis-jungen.md:247-266`) staged in the existing Forum geometry.
6. **The Officina Generis — exists today.** Reserve for wave 3: the splicing rite (`doctrine/atlantis-jungen.md:339-358`) as the Genitor office's second chair.

Do not: raise a separate Concilium hall, add a second Jungen dashboard, or leave the council's only room in the Plate Archive.

### Voice ledger — lines to keep, lines to retire

- **Keep:** "notes what the daylight misses" (`ImperiumWorld3DView.tsx:1194`) — the right first sentence; make it the base of the live blurb.
- **Keep:** "The shadow took him: X breaks Y" (`jungenEngine.ts:385`) and its body "Anyone is fair game." — the Acta voice.
- **Keep:** the tier nouns — Shadowless, Cunning, Dark, Umbrae, Seized (`doctrine/atlantis-jungen.md:461-465`); let "Seized" appear in the post text when the ledger crosses 85.
- **Retire:** "four methods answer: assassinate, Zersetzung, torture, humiliate" (`JungenOperationsPanel.tsx:249-251`) — false in Wave 115; rewrite to two.
- **Retire or gloss:** the bare "Concilium Umbrae · Shadow-Council Aspirant" (`ImperiumWorld3DView.tsx:521`) — needs the §2.10 bridge (ST-08).
- **Add:** one line that says the Concilium keeps no hall (ST-01's fix), so the borrowed yard reads as doctrine, not shortage.

### What is strong (keep)
- **The one figure is well made.** `src/game/jungenStage.test.ts` pins the site, the dais half-extents (0.42 / 0.35), the island mask (centre (0,1), r 15.2), the arena clearance (centre (10.2, 6.2), r 4.92), the GLB's magic bytes and the 1.72 m grounded height. `ImperiumWorld3DView.tsx:6668-6680` holds the post with a procedural watcher until the GLB lands; `:6699-6756` swaps and falls back gracefully. Wave-113's live check (`docs/gamedev-team/wave-113/02-jungen-stage.md:31`) recorded `jungeLoaded: "1"`, no page errors, no clipping.
- **The stage speaks the asset's own language.** Dais with thread inlay, wound spool, octahedron sigil (`ImperiumWorld3DView.tsx:6631-6657`) in shadow-violet `0x7b4fa6` / `0x3f2a52` (`:6626-6627`) — the doctrine's palette (`doctrine/atlantis-jungen.md:461-465`), inside the no-holo-violet gate.
- **Two lines of prose are already good.** The post's "notes what the daylight misses" (`ImperiumWorld3DView.tsx:1194`) and the seizure's "The shadow took him: X breaks Y" (`jungenEngine.ts:385`) are the right voice; keep them as the base strings the live module grows from.
- **The Asylum already knows how to read a broken mind.** `asylumWardBoard` (`src/game/asylumWard.ts:48-71`) is generic over `asylumInmates`, so ST-04's husk appears there with no new UI.
- **The doctrine knows what it is.** "Borrows the city's own darkness rather than raising new stone" (`doctrine/atlantis-jungen.md:476-481`) — the right constraint; extend by lighting existing places, not building.

## Wave-2 task

### W2-STORY-115-01 — "The Umbra's wake": the shadow post speaks, and its victims arrive
- **Goal:** The city tells the Jungen's story from first sighting: the post's dossier reacts to the live campaign (darkness tier, last broken mind, brothers), a seizure leaves a husk in the Asylum ward, and an ordinary strike reaches the Acta wall — all through existing ledgers and one pure text module. No new building, no new mechanic.
- **Files:** new `src/game/jungenStory.ts` + new `src/game/jungenStory.test.ts`; `src/components/ImperiumWorld3DView.tsx` (entity `:1192-1198`, optional `LANDMARK_CAMERAS` `jungen` entry `:462-498`); `src/game/jungenEngine.ts` (`checkJungenShadowSeizure`); `src/game/jungeTargetOps.ts` (`jungeStrike`); one new `tests/e2e/jungen-shadow-post.mjs` (model on `tests/e2e/madchen-yard.mjs`). Plus a small test for the two ledger echoes (new `src/game/jungenEchoes.test.ts`, or appended cases in `src/game/jungeFairGame.test.ts`).
- **Acceptance:**
  1. `src/game/jungenStory.ts` exports `jungenShadowTier(darkness)` returning the doctrine's five labels verbatim and in order (Shadowless 0, Cunning 25, Dark 50, Umbrae 75, Seized 85), and `jungenUmbraBlurb(campaign)` / `jungenUmbraStatsLine(campaign)` reading only `campaign.dynasty.heirs[].jungen` (`heirJungenDarkness`, `operations`, `gang`). Empty house → the council waits; enrolled Junge at 86 with a `kind:'seizure'` op → the blurb contains `Seized` and the broken mind's name; the statsLine shows `Darkness n/100 · tier` and `Brothers b/4`.
  2. `ImperiumWorld3DView.tsx:1192-1198` contains no literal description/statsLine string: both call the story module, pinned by a source test in `jungenStory.test.ts` (mirror the `jungenStage.test.ts` pin style); the line "notes what the daylight misses" survives in the live text.
  3. After `checkJungenShadowSeizure` fires for a non-heir victim (agent, psychiatrist, palace guard), `campaign.asylumInmates` gains exactly one entry with `originId === victim.id`, `committedCycle === campaign.cycle`, and `asylumWardBoard(next).count === before.count + 1`; calling again with the same victim does not duplicate; a second check with unchanged state is idempotent (no second seizure entry).
  4. After a landed `jungeStrike` (both `zersetzung` and `torture`), the newest `polityChronicle` entry has a headline ≤ 140 chars, the exported `newestActaChronicle(next)` (`actaDiurna.ts:370`) reports that same headline, and `actaDiurnaBoard(next)` (`:450`) carries it as its chronicle line; a failed roll adds no chronicle entry.
  5. `node tests/e2e/run-e2e.mjs --filter jungen-shadow-post` boots the app, travels the Mädchen landmark, opens the `entity_jungen_umbra` dossier and sees the live tier; with a seeded post-seizure campaign, the `entity_acta_diurna` dossier names the broken victim and the Asylum ward includes the husk. Screenshot artefact captured, page errors empty.
  6. Commands: `npm run lint`; `./node_modules/.bin/tsx --test src/game/jungenStory.test.ts src/game/jungenStage.test.ts src/game/jungenEngine.test.ts src/game/jungeFairGame.test.ts src/game/jungenEchoes.test.ts` — all pass.
- **Out of scope:** no new hall or geometry beyond the existing post; no mission-board wiring; no Zersetzung dialogue scene; no gang combat/interrogation (only `Brothers b/4` in the statsLine); no change to strike odds, costs, darkness numbers or the seizure threshold; no save-schema change (`asylumInmates` and `polityChronicle` already exist); no 2D dashboard; no rewrite of `doctrine/atlantis-jungen.md`; no other seats' files or reports.
- **Runner-up / next:** **W2-STORY-115-02 — "The first petition"** — after the `missionBoard` save-normalisation fix, wire the already-authored board (`jungenMissionBoard.ts`) into `JungenOperationsPanel`/`PolityView` with App-level handlers (Wave-113 report §wiring asks), show one petition card with its named targets and methods, and add one E2E that resolves a leader petition. That is UI + save-safety work, which is why it follows the world-story fix rather than riding with it.

## Confidence
- **High** for ST-01, ST-02, ST-03, ST-04, ST-05, ST-06, ST-09, ST-10: each rests on a direct source anchor quoted above plus exhaustive `grep` inventories (no writer for `gang`; no importer for `jungenMissionBoard`; no Jungen `*Story.ts`; one Jungen plate in the world view). The four plates viewed confirm the gap between illustration and world.
- **Medium** for ST-08 (the name overlap may be deliberate dramatic irony awaiting a canon sentence) and for ST-07's severity (the 3D Zersetzung scene is clearly a future-wave build, not a defect of this wave's wiring).
- **Unverified:** no runtime, browser, E2E or `npm test`/`npm run lint` was run from this seating (read-only review, evidence from source and `ls`/`grep`/`wc` only); the remaining 10 of 14 Jungen plates were not viewed; how the world dossier actually lays out the longer live text was not rendered; the save round-trip of `gang` was not exercised; the exact cost of adding a `jungen` landmark camera entry was not measured.
- Read-only review. Only file written is this report. No app, test, asset, or git changes.
