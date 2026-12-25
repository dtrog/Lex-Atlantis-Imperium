# Wave 117 — Gameplay & onboarding: the guide knows one school at a time and points at closed drawers

## Verdict

**Not fit as an onboarding loop yet.** Both schools exist and the First Blood payoff is the clearest moment in either path (`src/components/BattleSummary.tsx:89-162`), but the guide that should answer what-next does not reliably do it.
- One Stage-4 slot returns at most one school's step and always tries Mädchen before Jungen (`src/game/progressionGuide.ts:627-772`).
- Every school CTA scrolls to a collapsed `<details>` without opening it (`src/App.tsx:512-525`).
- The first Jungen rite is a free button whose deed is never described (`src/components/JungenOperationsPanel.tsx:371-384`; `src/game/jungenEngine.ts:291-369`).
- A daughter below the grit threshold is shown no button and no reason (`src/components/PolityView.tsx:4795-4803`).

Four things must be fixed before 3D citadel staging can be judged playable: the guide must show both schools, its CTA must reveal the control it names, an ineligible daughter must be told why, and a Junge must be able to read what Zersetzung is before he seals it.

## Evidence inspected

- Brief and contract: `docs/gamedev-team/wave-117/00-brief.md:5-14` (question), `:22-30` (Wave-116 floor), `:32-38` (known openings), `:40-57` (report contract).
- Doctrine: `doctrine/atlantis-maedchen.md:13-20` (Four Bloods), `:35` (+22 then +8), `:39-49` (quiet ladder and heat), `:55-59` (Dossier, Elite gate, First Blood seal).
- Doctrine: `doctrine/atlantis-jungen.md:118-129` (four mind rites), `:152-174` (mission board).
- Read in full: `src/game/progressionGuide.ts` (Stage-4 branch `:595-800`, helper `:365-398`), `src/components/MadchenOperationsPanel.tsx`, `src/components/JungenOperationsPanel.tsx`, `src/components/SchoolStrikePanel.tsx`, `src/components/JungenMissionBoardPanel.tsx`.
- Read in part: `src/App.tsx` (anchor `:508-525`, objective routing `:966-1027`, blood-rite launch `:3822-3824` and `:1342-1351`, handlers `:3885-3944`), `src/components/PolityView.tsx` (heir-card actions `:4795-4830`, panel mounts `:4924-4948`, tab label `:1376`, Domus Sections `:4162-4166`).
- Read in part: `src/game/playerRelevance.ts:200-236`, `src/game/madchenBloodRites.ts:44-61`, `:92-136`, `:160-180`, `:218-252`, `src/game/madchenOperations.ts:29-37`, `:199-243`, `:357-390`.
- Read in part: `src/game/jungenEngine.ts:34-62`, `:101-151`, `:264-369`, `src/game/jungenBoardUi.ts:70-136`, `:274-316`, `src/game/jungenMissionBoard.ts:646-695`, `:708-730`, `src/game/strategyEngine.ts:4013-4039`, `:4902-4971`, `src/components/BattleSummary.tsx:86-162`.
- Tests read: `src/game/progressionGuide.test.ts:421-504` (the Jungen guide test household contains only the son), `src/game/firstBloodThumb.test.ts`, `src/game/firstBloodAftermath.test.ts`, `src/game/combatEngine.test.ts`.
- Whole-guide shape: the app reads one `const stageGuide = getGuidedNextStep(campaign)` (`src/App.tsx:2476`) and renders one stage label and one next-step card; the anchor allow-list is `GUIDE_ANCHORS` (`src/App.tsx:496-505`).
- Confirmed by search: no component renders the Mädchen potential `reason` string from `src/game/madchenEngine.ts:42`; no Mädchen or Jungen objective exists in `getCampaignObjectives` (`src/game/progressionGuide.ts:838-987`).
- Not run by this seat: browser/E2E walkthrough, screenshot comparison, and the unit suite outside the wave gate; the conclusions are code-read.
- No app code, test, doctrine file, or other seat's report was edited. The gate command and its result are recorded under Confidence.

**Code-read walkthrough of the Stage-4 guide for a mixed household.**
1. `getGuidedNextStep` enters the `domus` stage and tests the spouse, heirs, then the Mädchen branches (`src/game/progressionGuide.ts:595-627`).
2. With a daughter enrolled and not graduated, the function returns 'The Mädchen are drilling' or 'Open the Blood Rite Missions' and never reaches the Jungen branches (`src/game/progressionGuide.ts:627-672`).
3. With no drilling daughter, `nextEliteMadchenGuide` looks for any graduate (`src/game/progressionGuide.ts:366-368`), then checks operations against the first living non-imperium regulator (`:370-379`).
4. A graduate with one operation still unsealed gets the Elite Mädchen step (`src/game/progressionGuide.ts:673-694`), again before any Jungen branch.
5. With none of those, a daughter who passes `hasMadchenPotential` gets 'Send her to the Atlantis Mädchen' (`src/game/progressionGuide.ts:695-711`); the reason a failing daughter is given is discarded.
6. Only then does the guide test graduate Junge, drilling Junge, eligible Junge, Domus Hub, and Hegemon, in that order (`src/game/progressionGuide.ts:713-799`).
7. The chosen step carries a theater, a sub-tab and an anchor (`src/game/progressionGuide.ts:652-655`); clicking calls `handleSelectObjective` (`src/App.tsx:966-1024`), which sets the theater and sub-tab, then calls `scrollGuideAnchor`.
8. `scrollGuideAnchor` finds the anchor element, checks `offsetParent`, then scrolls only (`src/App.tsx:512-525`); a closed `<details>` element still has an `offsetParent`, so its hidden content stays hidden.
9. For Jungen the anchor `jungen-panel` is the whole section (`src/components/JungenOperationsPanel.tsx:484`), inside which the first rite button sits in the closed `jungen-shadow-work` drawer (`:519-538`, `:371-384`).
10. For a graduate Junge the anchor `jungen-mission-board` (`src/components/JungenMissionBoardPanel.tsx:324`) shows either the 'Draw the board' button (`:250-260`) or, after the draw, the offer cards; the guide text describes only the second state (`src/game/progressionGuide.ts:722-724`).
11. For a Mädchen whose bloodlust is below the rung's cost, the guide title says 'hunger still rising' and the detail says 'the arena only eases it' (`src/game/progressionGuide.ts:681-692`); the Dossier note repeats it without any button (`src/components/MadchenOperationsPanel.tsx:282-292`).
12. No path in this walkthrough reads a player-chosen Dossier target; that select exists only in the panel (`src/components/MadchenOperationsPanel.tsx:189-199`).

## Findings

**F1 — Blocker — one guide slot makes the Jungen path invisible whenever a Mädchen is enrolled.**
- Evidence: `getGuidedNextStep` returns one step, and the Mädchen branches are tested first: drilling Mädchen (`src/game/progressionGuide.ts:627-672`), elite Mädchen with an operation left (`:673-694`), eligible daughter (`:695-711`), then the three Jungen branches (`:713-730`, `:731-755`, `:756-772`).
- Evidence: the helper `nextEliteMadchenGuide` (`:365-398`) returns for any graduate while the first living foreign regulator has an unsealed rung (`:370-379`).
- Why it matters: a household with a drilling daughter and an enrolled son is never told about the son; a graduate daughter with sabotage still open silences the whole shadow school. The existing Jungen guide test (`src/game/progressionGuide.test.ts:421-504`) uses a household with only the son.
- Fix: two independent school slots (Mädchen step plus Jungen step, or an explicit alternating queue) and a mixed-household test.

**F2 — Blocker — every school guide CTA lands on a closed `<details>` and never opens it.**
- Evidence: `scrollGuideAnchor` waits for the anchor element, checks `offsetParent`, then only calls `scrollIntoView` (`src/App.tsx:512-525`).
- Evidence: the three school anchors are `<details>` elements without an `open` attribute: `madchen-blood-rites` (`src/components/MadchenOperationsPanel.tsx:102`), `madchen-op-ladder` (`:175`), `jungen-shadow-work` (`src/components/JungenOperationsPanel.tsx:519`).
- Evidence: after the first son enrols, `jungen-candidates` also closes because its `open` is `enrolled.length === 0` (`src/components/JungenOperationsPanel.tsx:541-545`).
- Why it matters: a CTA such as 'Open the Blood Rite Missions' (`src/game/progressionGuide.ts:652-655`) or 'Open the Jungen Panel' (`:750-753`) delivers the player to a summary row, one click short of the promised control (rite button `src/components/JungenOperationsPanel.tsx:371-384`; entry button `src/components/MadchenOperationsPanel.tsx:155-163`).
- Fix: expand the target's `<details>` and its ancestors inside `scrollGuideAnchor` before scrolling, or make these blocks controlled and open them from guide state.

**F3 — Blocker — the first Jungen rite is an undescribed checkbox, so the player cannot know what he is about to do.**
- Evidence: the panel names the four rites and their order (`src/components/JungenOperationsPanel.tsx:500-508`) but never says what Zersetzung, torture, interrogation or splicing are; each chip shows only order, label and darkness rise (`:354-367`), and the button reads 'Seal the {label} rite · darkness +{rise}' (`:371-384`).
- Evidence: the App handler calls `performJungenRite(campaign, heirId, kind)` with no proof (`src/App.tsx:3929-3944`), and the engine accepts the empty proof, falling back to the boy as his own mirror (`src/game/jungenEngine.ts:291-296`, `:325`, `:344-345`). No target is chosen and nothing is staged.
- Evidence: the doctrine's first rite is a street word-battle with planted evidence and humiliation (`doctrine/atlantis-jungen.md:122`); the screen offers none of that, no briefing, no cost, no consequence except +18 darkness (`src/game/jungenEngine.ts:50-55`).
- Fix: before the first seal show a rite brief — what the deed is, who the target is, what it costs — and ask for confirmation; this is the natural place to teach the citadel act.

**F4 — High — a daughter below the grit threshold gets no button, no number and no sentence explaining why.**
- Evidence: the heir card renders the 'Atlantis Mädchen' button only when `hasMadchenPotential(heir).potential` (`src/components/PolityView.tsx:4795-4803`) and prints nothing otherwise.
- Evidence: the engine already writes the reason — 'Her grit (N) is beneath the Mädchen standard of 14.' (`src/game/madchenEngine.ts:42`) — but a search of the component tree finds no renderer for it; the guide also filters on `.potential` without showing a reason (`src/game/progressionGuide.ts:695`, `:756`).
- Evidence: `MadchenOperationsPanel` returns `null` when no girl is enrolled (`src/components/MadchenOperationsPanel.tsx:47`), so there is no candidate list to explain the threshold either. Every non-enrolled boy, by contrast, gets his reason rendered (`src/components/JungenOperationsPanel.tsx:214-228`).
- Fix: always show the school line on the heir card with the threshold check (grit or mind sum vs 14 or 16) and the engine's reason, even when the button is absent.

**F5 — High — the First Blood requirement row says 'Slay the male Unterkind', but the game seals on any victory.**
- Evidence: the label comes from `madchenBloodRites` (`src/game/madchenBloodRites.ts:230-231`); the settlement grants First Blood for any bout against the male Unterkind regardless of verdict (`src/game/strategyEngine.ts:4016-4021`, `:4026`), and a test confirms a spare also seals (`src/game/firstBloodThumb.test.ts:163`). Doctrine says any victory counts (`doctrine/atlantis-maedchen.md:13`).
- Evidence: the Dossier intro compounds it — 'each demanding higher bloodlust with one more slay and one more humiliation' (`src/components/MadchenOperationsPanel.tsx:110-113`) describes only Second Blood; Third Blood is a beast plus three Unterkind and Fourth Blood is bloodlust at least 90 (`src/game/madchenBloodRites.ts:57-60`).
- Fix: derive the requirement row and the intro from `MADCHEN_BLOOD_RITES` charges and say 'Win the Ludi Unterkind bout — any verdict counts'.

**F6 — High — the bloodlust-blocked step tells the player to wait, the Dossier says the arena eases it, and neither offers a route.**
- Evidence: when an Elite's next rung costs more bloodlust than she has, the guide says 'Her hunger rises with each cycle — the arena only eases it.' (`src/game/progressionGuide.ts:685-688`), and its only CTA is 'Open the Mädchen Dossier' (`:689-693`).
- Evidence: the Dossier's note is the same sentence with no control (`src/components/MadchenOperationsPanel.tsx:282-292`), and `madchenOperationReadiness` says to 'let her hunger rise' (`src/game/madchenOperations.ts:370`).
- Evidence: that is the opposite of the doctrine's remedy — 'further victories on the sand, each one worth eight' (`doctrine/atlantis-maedchen.md:55`) — and of the shipped engine, which now subtracts eight for a later win (`src/game/madchenOperations.ts:30-33`, `:216-218`).
- Fix: whatever number Wave 2 settles (the economics seat owns the arithmetic), onboarding needs a next action: a 'To the Ludi' CTA beside note and guide, and one copy stating the same rule on all three surfaces.

**F7 — High — the Junge · Elite guide omits the one button that starts the mission board.**
- Evidence: the guide says 'Four petitions wait each cycle' and 'answer the leading petition … Resolve the board before the cycle turns' (`src/game/progressionGuide.ts:722-724`), with CTA 'Open the Jungen Mission Board' (`:725-729`).
- Evidence: until the player presses 'Draw the board · cycle N' (`src/components/JungenMissionBoardPanel.tsx:250-260`) there are no offers: `jungenBoardView` populates them only once drawn (`src/game/jungenBoardUi.ts:274-316`, `boardDrawn` at `:310`).
- Why it matters: a player who follows the guide faithfully reaches an empty board with a button the guide never mentioned.
- Fix: the graduate guide should say 'Draw the board for this cycle, then answer the leading petition', and should read board state so the line changes after the draw.

**F8 — High — five guide strings send the player to a tab name that does not exist.**
- Evidence: the guide says 'Polity → House & Lineage' at `src/game/progressionGuide.ts:688`, `:704-705`, `:722`, `:765` and `:781`.
- Evidence: the Polity sub-tab is labelled 'Domus & Lineage (Gen N)' (`src/components/PolityView.tsx:1376`), and inside it a second tablist 'Domus Sections' (`:4165`) offers 'House & Heirs' (`src/game/playerRelevance.ts:209`).
- Evidence: the clicks still work because the CTA passes `politySubTab: 'lineage'` (`src/game/progressionGuide.ts:654`, `:727`, `:752`), which PolityView maps to the family tab (`src/components/PolityView.tsx:706-708`); the bug costs the player the sentence meant to teach where the schools live.
- Fix: all five strings should read 'Polity → Domus & Lineage → House & Heirs'.

**F9 — Medium — the eligible-daughter guide promises 'four drills make a Mädchen', which is false.**
- Evidence: `src/game/progressionGuide.ts:704-705` says so; graduation needs four drills and all four bloods (`doctrine/atlantis-maedchen.md:57`; `src/game/madchenEngine.ts:98-103`).
- Evidence: the Dossier says 'Four drills give her the blade. Four bloods make her Mädchen · Elite' (`src/components/MadchenOperationsPanel.tsx:110-113`), and the guide's own completed-drill branch says 'drills alone do not make a Mädchen Elite' (`src/game/progressionGuide.ts:647`).
- Fix: say 'four drills and the Four Bloods'.

**F10 — Medium — the guide targets a different country than the Dossier lets the player choose.**
- Evidence: `nextEliteMadchenGuide` always takes the first non-imperium nation with a living regulator (`src/game/progressionGuide.ts:370`), while the Dossier's target `<select>` lets the player pick any regulator (`src/components/MadchenOperationsPanel.tsx:189-199`).
- Why it matters: a player who switched target in the Dossier is still sent to the first country's rung by the guide; no shared 'chosen target' state exists.
- Fix: read the Dossier's chosen target for the guide, or label the guide's target as nominated and show the switcher beside it.

**F11 — Positive — the First Blood settlement is the best onboarding beat either school has; keep it and copy its pattern.**
- Evidence: `BattleSummary` renders a dedicated `firstblood-aftermath` block (`src/components/BattleSummary.tsx:89-162`) with the verdict line (`:100-106`), 'First Blood sealed · cycle N' (`:114`), the stat row including bloodlust before → after (`:130-143`), the n/4 ladder (`:145-153`) and the next-rite requirement (`:155-160`).
- Evidence: it is built by `firstBloodAftermath` (`src/game/strategyEngine.ts:4902-4971`) — the one place a player learns the ladder, the price and the next step in one breath.
- Gap: it is a dead end one click later; after First Blood the guide falls back to 'The Mädchen are drilling' and never mentions the sealed blood until four drills are done (`src/game/progressionGuide.ts:658-671`).
- Fix: carry the same 'First Blood sealed → next is Second Blood' line into the guide.

**F12 — Medium — the schools are structurally hard to stumble upon.**
- Evidence: both panels render after the full heir roster inside House & Heirs (`src/components/PolityView.tsx:4922-4948`); the Mädchen block appears only after a daughter is enrolled (`src/components/MadchenOperationsPanel.tsx:47`), and the Jungen block only when a boy exists (`src/components/JungenOperationsPanel.tsx:478-481`).
- Evidence: neither school is an objective in `getCampaignObjectives` — there is no Mädchen or Jungen mention after `src/game/progressionGuide.ts:800`.
- Why it matters: a new player has no labelled 'schools' entrance; the only pointer is the one-slot guide, with the defects above. This is why the onboarding task below should come before new staging.

**What would make the loop engaging (design read for the implementation wave).**
- The deed, not the label, should be the unit of progress. The player currently reads a ladder of nouns and then presses a stamp (`src/components/JungenOperationsPanel.tsx:371-384`); the first rite should show the act in the citadel before its seal is counted, as `BattleSummary` does for First Blood (`src/components/BattleSummary.tsx:89-162`).
- Each school needs its own visible next step and a brief that says what the deed is, who it is for and what it costs; the doctrine already writes those briefs (`doctrine/atlantis-jungen.md:122-125`; `doctrine/atlantis-maedchen.md:55-59`).
- After any deed the player should see where it took the ladder on the same screen that offered it; the First Blood block is the template (`src/components/BattleSummary.tsx:114-160`), and the guide should repeat the line (`src/game/progressionGuide.ts:658-671`).

## Wave-2 task

### W2-ONBOARDING-117-02 — Give both schools a visible next step: parallel guide slots, an opened ladder and a rite brief the player can read

Make the guide honest for a mixed household and lead the player to the control it names. Scope:
- (a) replace the single Mädchen-first Stage-4 chain (`src/game/progressionGuide.ts:627-772`) with independent Mädchen and Jungen next-step slots so neither school masks the other.
- b) teach `scrollGuideAnchor` (`src/App.tsx:512-525`) to expand the target `<details>` and its ancestors before scrolling, so the CTAs reach `madchen-blood-rites` (`src/components/MadchenOperationsPanel.tsx:102`), `madchen-op-ladder` (`:175`) and `jungen-shadow-work` (`src/components/JungenOperationsPanel.tsx:519`).
- c) before the first seal show a rite brief — one sentence on each of Zersetzung, torture, interrogation and splicing from `doctrine/atlantis-jungen.md:122-125`, its darkness rise, and a confirm label such as 'Seal the … rite · darkness +N' — next to `onPerformJungenRite` (`src/App.tsx:3929-3944`).
- d) render the grit threshold and `hasMadchenPotential(...).reason` (`src/game/madchenEngine.ts:42`) on every daughter's heir card and in the Mädchen candidate area even when the button is absent.
- e) add a bloodlust-blocked 'To the Ludi' CTA to the guide and the Dossier note (`src/game/progressionGuide.ts:685-692`, `src/components/MadchenOperationsPanel.tsx:282-292`) once the economics seat's number is settled.
- f) add the missing 'Draw the board' step to the graduate guide (`src/game/progressionGuide.ts:722-724`; `src/components/JungenMissionBoardPanel.tsx:250-260`).
- g) fix the five 'House & Lineage' strings to 'Polity → Domus & Lineage → House & Heirs', the 'four drills make a Mädchen' sentence (`:705`), and the First Blood requirement label so it says any winning verdict seals it (`src/game/madchenBloodRites.ts:231`; `doctrine/atlantis-maedchen.md:13`).

Acceptance:
- (1) Unit tests for a mixed household with a drilling daughter and an enrolled son, and with a graduate daughter with a rung open and a drilling son — both schools' next steps are returned (F1).
- (2) A DOM-free helper test that the anchor opener expands a closed `<details>` (F2).
- (3) A test that the rite brief appears for an unsealed rite before any seal (F3).
- (4) Copy tests for the tab name (F8), the four-drill sentence (F9), the First Blood requirement (F5) and the Draw-board step (F7).
- (5) `npm test` green.
Out of scope: bloodlust arithmetic, heat and cost numbers (seat 12), the splicing proof (`src/game/jungenEngine.ts:331-337`, seat 04), and the 3D staging itself (art seats 06 and 07).

## Confidence

**High for what the code says.** Every finding is anchored to code read in this session; the Stage-4 branch, both school panels, the anchor helper and the rite handler were read verbatim.
**Unverified:** I did not run the app or a browser walkthrough, so I have not observed the guide render or the `<details>` behaviour in a live DOM — that conclusion rests on `src/App.tsx:512-525` and the missing `open` attributes.
I did not run the unit suite myself; the wave gate below is the only executable check I ran. Line numbers are as of this working tree. Confidence that these fixes improve engagement is medium until a playtest.

**What would change this verdict:** a recorded browser walkthrough showing that the guide CTA opens the closed drawer, or that the Jungen step still appears beside an enrolled Mädchen, would overturn F2 or F1; no such recording exists in this seat's session.
**What I would verify first in Wave 2:** the mixed-household guide test (F1), the anchor opener (F2) and the rite brief (F3), because they are the three gates between a player and the first deed.

Gate: `node scripts/gamedev-wave.mjs --wave 117` reported `ok  02-gameplay-and-onboarding.md (151 lines)`, unit PASS (files=283 tests=283), parity PASS; that run exited FAIL only on `16-economist.md: missing seat report`, a seat that had not yet written its file.

Only file written is this report. No app/tests/git changes.
