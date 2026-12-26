# Wave 118 — Seat 05, Storyteller & lore: the city answers in a short face, a school whisper and a Vellus line

## Verdict

Landed in the pure layer, tested, and waiting on the lead's view wiring. The Acta Diurna's bronze face no longer cuts the Junge charge off after the 32-char whisper prefix: it now has a whole-sentence face form, a guard so an older arena verdict cannot speak over a newer whisper, a whisper from `kind: 'mission'` board ops, and a Mädchen line in the board's own voice. Vellus and the heir dossier have authored, school-aware props — the walked world's entity cards at `src/components/ImperiumWorld3DView.tsx:1223` and `:1295` are Lane B's file and do not call them yet. A `schoolDeedReceipt` wrapper lets both schools ask seat-15's receipt table for one printed receipt; the bronze does not read receipts yet, which is the Wave-2 task.

## What landed

Owned files only: `src/game/jungenStory.ts`, `src/game/actaDiurna.ts`, `src/game/jungenStory.test.ts`, `src/game/actaDiurna.test.ts`. `src/game/jungenPalette.ts` needed no edit (its palette still reads `jungenShadowTier`, `src/game/jungenStory.ts:88`).

### 1. A short Acta face that keeps the charge

- `jungenActaFaceFor(targetName, method, maxAct = JUNGEN_ACTA_FACE_MAX)` at `src/game/jungenStory.ts:335`; `JUNGEN_ACTA_FACE_MAX = 43` at `src/game/jungenStory.ts:282`. That 43 is the room a 56-char face line leaves after `CYCLE 12 — “` and the closing quote (`ACTA_FACE_LINE_MAX = 56`, `src/game/actaDiurna.ts:539`).
- Authored whole sentences, never clipped: zersetzung `${name} turned on their friends` (`src/game/jungenStory.ts:349`), torture `${name} fell silent` (`:347`), unknown `${name} is spoken of in the dark` (`:350`). If the name does not fit, a shorter zersetzung form `turned on friends` (`:353`), then authored fallbacks (`:297-313`) chosen so they borrow no word of the victim's name (`whisperNameWords` / `avoidsWhisperTargetName`, `:315-326`); `null` when nothing fits so the caller falls back.
- `whisperFaceHeadline` at `src/game/actaDiurna.ts:382-388` reads it only while the whisper is the newest act (`whisperIsNewerThanSource`, `:415-425`); `actaDiurnaInscription` at `:574-576` now prefers `whisperAct ?? verdictAct ?? clipActaHeadline(...)`. Result for the probe campaign: `CYCLE 12 — “Marcus the baker turned on their friends”` — 52 chars, no ellipsis (`src/game/actaDiurna.test.ts:1032`).
- Bug fixed in the same pass: `verdictFaceHeadline` (`src/game/actaDiurna.ts:370`) used to return an old arena verdict face even when a newer whisper had displaced the chronicle. The guard is `src/game/actaDiurna.ts:373-374`; regression at `src/game/actaDiurna.test.ts:1045-1061` (a cycle-7 `arena_verdict_7_3_slay` no longer beats the cycle-12 whisper).

### 2. Every loud Jungen deed earns the whisper

- `isLandedStrike` (`src/game/jungenStory.ts:391-396`) now accepts `kind: 'mission'` as well as `strike`, still only on `success === true` and a non-empty `targetName`. `strikeMethodOf` (`:398-408`) keeps the field-first rule, reads torture from the detail, and maps `destroy character` / `hire actors` to zersetzung explicitly (`:404`); extort and intimidate stay method-less so they end in `is spoken of in the dark.`
- `newestJungenStrike` (`:415-440`) and `jungenActaWhisper` (`:446`) are unchanged in shape, so the full whisper is still the 140-char line on `board.lines` and the crier line while the bronze now carries the short face.
- Tests: `src/game/jungenStory.test.ts:559` (mission ops: destroy_character, talk (Zersetzung), hire_actors → zersetzung; extort → generic; failed roll adds nothing) and `src/game/actaDiurna.test.ts:1063-1093` (board line, 5 lines, failed mission no whisper).

### 3. A landed Mädchen deed leaves an Acta line

- `newestMadchenDeed` (`src/game/jungenStory.ts:522-552`) scans `campaign.deeds` newest-first by cycle (ties go to the later array entry) for a deed whose kind is one of six (`MADCHEN_DEED_KINDS`, `:464-471`) and whose note begins with an enrolled Mädchen daughter's name, followed by a Mädchen verb prefix (`MADCHEN_VERB_PREFIXES`, `:473-484`: assassinated / humiliated / struck / executed / had / led a Mädchen / killed / fell on / near-berserk / keeper failing).
- The line is `The city does not look away: ${note}`, clipped to `JUNGEN_WHISPER_MAX` (140) by `clipWhisper` (`:539`); `madchenActaLine` at `:555-557`. No new record type: the source is the existing `recordDeed` note (e.g. `src/game/madchenExecutions.ts:487-496`).
- `actaDiurnaBoard` gained `madchenLine: string | null` (`src/game/actaDiurna.ts:111`), computed at `:508` and appended after the Junge whisper at `:519-521`: 5 lines for one school or 6 for a mixed house, the old 4-line quiet board untouched. Test: `src/game/jungenStory.test.ts:605`, `src/game/actaDiurna.test.ts:1094-1126` (line, position, crier line, no-deed board still null).

### 4. Vellus speaks; the heir dossier tells the schools apart

- `jungenVellusLine` (`src/game/jungenStory.ts:582-602`): null with no enrolled Junge; otherwise a state-driven authored quote — seizure, latest landed strike (only when the lead Junge is the striker), Elite, else rites sealed + Darkness. It speaks in the doctrine's register (`A rumour backed by our boys becomes the city’s truth.` at `:595`).
- `madchenVellusLine` (`:609-628`): null with no enrolled daughter; lead is the first graduated daughter else the first enrolled. Latest deed of that lead → quotes the deed note; Elite → `Mädchen · Elite — n/4 bloods sealed, n/4 drills done`; a quiet-op success or bloods > 0 → `has tasted iron`; else the fresh-yard line.
- `vellusSchoolLine` (`:635-640`) joins both authors (Mädchen then Junge) and returns null when neither school has an enrolled heir, so `campaign.markusBriefing` stays the fallback.
- `heirSchoolDossierBadge` (`:647-664`): `Mädchen · Elite (4/4 Bloods · 4/4 Drills)` / `Mädchen (0/4 Bloods · 2/4 Drills)` vs `Junge · Elite (n/4 Rites · Darkness n/100 · tier)`; a dually enrolled heir gets both joined with ` · `; null for an unenrolled child. `heirSchoolDossierLine` (`:671-695`) is the matching description sentence(s).
- Both read only live state: `madchenBloodRiteRecord` (`src/game/madchenBloodRites.ts:201`), `MADCHEN_TRAINING_CYCLES` (`src/game/madchenEngine.ts:22`), `sealedJungenRites` / `JUNGEN_RITE_ORDER` (`src/game/jungenEngine.ts:142`, `:70`), `jungenRankLabel` (`:136`). Tests: `src/game/jungenStory.test.ts:656` (Vellus), `:697` (badge and line for Mädchen, Junge, Elite, mixed).

### 5. One receipt call for both schools

- `schoolDeedReceipt` (`src/game/jungenStory.ts:702-714`) delegates to seat-15's `schoolReceiptForDeed` (`src/game/schoolReceipts.ts:301`). The test at `src/game/jungenStory.test.ts:726` pins both schools: a Junge destroy_character with gang 3 gets `{trust:-2, fear:3, resentment:3}`, its headline ends ` (trust -2, fear +3, resentment +3)` and stays ≤140; a Mädchen humiliate gets `resentment +2`; a failed roll and a wrong school/deed pair return null.
- The jungenStory test fixture was repaired for Lane A's proof-bearing `performJungenRite` (`src/game/jungenEngine.ts:660`): `eliteFixture` at `src/game/jungenStory.test.ts:150-179` now supplies a real target, victim, prisoner with infoYield and wolf+slave+mutagen_mild proof for the four rites instead of calling the bare signature that failed at `:143`.

### What did not land

- No view wiring: `ImperiumWorld3DView.tsx` is Lane B's (notes below). No component reads `vellusSchoolLine`, `heirSchoolDossierBadge`, `heirSchoolDossierLine` or `madchenActaLine` yet.
- No receipt face on the bronze: `actaDiurnaBoard` does not read `recentSchoolReceiptEntries`, and no writer calls `applySchoolReceipt` yet (seat-15 wiring notes 1–5). Filed as the Wave-2 task.
- No browser or E2E run from this seat; Lane F owns that proof.

## Evidence

- Commands: `./node_modules/.bin/tsx --test src/game/actaDiurna.test.ts src/game/jungenStory.test.ts src/game/jungenPalette.test.ts src/game/schoolReceipts.test.ts` → 4 files pass, 0 fail (25 + 16 + 13 + 11 cases). `./node_modules/.bin/tsc --noEmit` → exit 0 after these edits (last clean run before 11:20). Later reruns hit syntax errors only in other seats' in-flight test files (at 11:20 `src/game/madchenEngine.test.ts:196`, at 11:21 `src/game/madchenRampage.test.ts:215` — a missing closing `];` before the runner); neither is my file and neither was touched by me.
- Before/after on the probe campaign (the Wave 117 finding): the act line was `CYCLE 12 — “A whisper in the Civic Quarter: Marcus…”` because the 32-char prefix (`JUNGEN_ACTA_WHISPER_PREFIX`, `src/game/jungenStory.ts`) ate the 43-char budget. Now `src/game/actaDiurna.ts:576` prints `CYCLE 12 — “Marcus the baker turned on their friends”`, 52 chars, no ellipsis (`src/game/actaDiurna.test.ts:1028-1062`).
- Long-name proof: `Quintus Fabius Maximus Verrucosus Cunctator` yields a nameless authored fallback ≤43 with no `…` and no `Quintus` (`src/game/jungenStory.test.ts:538-558`, `src/game/actaDiurna.test.ts:1041-1044`).
- Mission-whisper strings on the board: `A whisper in the Civic Quarter: Marcus the baker is said to have turned on their friends.` (`src/game/actaDiurna.test.ts:1076-1079`); Mädchen: `The city does not look away: Flavia Vex humiliated Cassius — a citizen of the forum.` (`:1123`).
- Read-only checks: all new helpers take a campaign or heir and return strings/null; none writes state. Existing 23 actaDiurna cases (including the 4-line quiet board, undated whisper, failed-roll cases) still pass unchanged; the newly added 2 make 25.
- Seat reports read: `docs/gamedev-team/wave-118/15-propagandist.md` in full (receipt table, face budget, its note 6 on `actaDiurnaBoard`), and the peer reports present at 11:19 (`03, 04, 06, 07, 09, 11, 13, 14, 15`).
- Gate: `node scripts/gamedev-wave.mjs --wave 118 --implementation --no-unit --no-parity` lists `ok 05-storyteller-lore.md (77 lines)`; the plain review-mode gate flags every implementation report for missing review headings, and the full unit fleet still shows six failing files from other seats' work in flight.

## Wiring notes (lead)

1. **Vellus at the Palace Steps** — `src/components/ImperiumWorld3DView.tsx:108` imports only `{ jungenUmbraBlurb, jungenUmbraStatsLine }` from `../game/jungenStory`; add `vellusSchoolLine`. At `:1223` set `description: vellusSchoolLine(campaign) ?? campaign.markusBriefing`; keep the `statsLine` at `:1225`. Null for a house with neither school enrolled, so the old briefing stays.
2. **Heir world dossier** — at `:1295` set `description: heirSchoolDossierLine(heir) ?? <existing sentence>`, and at `:1301` prepend the badge: `statsLine: heirSchoolDossierBadge(heir) ? [badge] + ' · Tutoring Lv.' + heir.tutoringLevel + '/3 · Affinity ' + heir.affinity : <existing>` (the badge helper is `heirSchoolDossierBadge(heir)`). Import `heirSchoolDossierLine, heirSchoolDossierBadge` from `../game/jungenStory`. No new save field.
3. **Acta dossier copy** — the comment at `:9799-9803` says four posted lines and the footer at `:9844-9847` names only temper / war / newest act / dispatch. `actaDiurnaBoard` can now return 5 or 6 lines (`src/game/actaDiurna.ts:519-521`): add the whisper and the Mädchen line to that copy. The colour conditional at `:9829-9838` already gives index ≥ 3 the same teal, so no colour change is needed.
4. **Receipts and the face** — do not print a second whisper line for a deed a receipt already covers (seat-15 wiring note 6). Once `applySchoolReceipt` is called, a receipt entry is the newest `civic_life` chronicle entry, so `newestActaChronicle` carries its 140-char headline and `whisperIsNewerThanSource` (`src/game/actaDiurna.ts:415-425`) treats a same-cycle entry naming the victim as already carrying the strike — the whisper face yields and `:576` falls back to `clipActaHeadline`, which cuts the belief delta off the end. Either land the receipt-face read (Wave-2) before wiring `applySchoolReceipt`, or accept that clipped fallback for one cycle.
5. **Do not wire `jungenVellusLine` alone** over `campaign.markusBriefing`: a mixed house needs `vellusSchoolLine`; a Mädchen-only house then hears of her only through `madchenVellusLine`.

## Wave-2 task

### W2-LORE-118-01 — Let the bronze Acta read school receipts (short headline + belief delta)

Once `applySchoolReceipt` writes the chronicle (`src/game/schoolReceipts.ts:376`), teach `actaDiurnaBoard` / `actaDiurnaInscription` (`src/game/actaDiurna.ts:501`, `:561`) to read `recentSchoolReceiptEntries(campaign, 3)` and set the bronze face from `shortHeadline + ' (' + beliefLine + ')'` inside `ACTA_FACE_LINE_MAX` (56, `:539`) — for both schools — instead of front-clipping the 140-char headline. Add a case in `src/game/actaDiurna.test.ts` that a landed receipt is visible with its belief delta still on the face, that a failed roll adds no line, and that the whisper line and the receipt never say one deed twice.

## Confidence

High on the pure layer: `jungenActaFaceFor`, the mission-whisper widening, `newestMadchenDeed`, the Vellus lines, both dossier helpers and the receipt wrapper are mine, covered by 8 new cases, and their four test files pass. High on the 43→56 arithmetic and the arena-verdict guard, both pinned by tests. Medium on the wiring note line numbers: `ImperiumWorld3DView.tsx` is Lane B's and may drift; locate `entity_markus`, `entity_heir_`, and the Acta dossier block by symbol. Not verified: the browser view, the receipt face (not built), and `tsc` at the moment of writing — it was exit 0 after my edits, then other seats' in-flight test files (a missing `];` before a runner, e.g. `src/game/madchenRampage.test.ts:215` at 11:21) broke the whole-project check; my four files still pass.

Only files written are src/game/jungenStory.ts, src/game/actaDiurna.ts, src/game/jungenStory.test.ts, src/game/actaDiurna.test.ts and this report. No other seat's files, no doctrine, no git commit.
