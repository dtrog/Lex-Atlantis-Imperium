# Wave 118 — Seat 15, Propagandist: one printed receipt per landed deed

## Verdict

Landed, unwired. The pure receipt is on disk and tested: one landed school deed prints one Acta line that always ends in the belief delta, a failed roll prints nothing, and the city names the hand only when a public witness saw it. Call sites in the strike, operation, seizure and mission-board engines are other seats' files, so they are written below as wiring notes and not edited.

## What landed

- New `src/game/schoolReceipts.ts` (405 lines). `schoolReceiptForDeed` at `src/game/schoolReceipts.ts:301` takes a deed descriptor — school, deed, landed, cycle, actorName, targetName, witness, gang, belief — and returns one `SchoolReceipt` or null. It does not read a campaign.
- The table at `src/game/schoolReceipts.ts:98-140` covers all 18 keys: nine Mädchen deeds, eight Junge deeds, and `petition` (the mission board's summed record, tabled belief `{0,0,0}` so the caller passes the sum). Every real deed moves at least one register. Mädchen humiliate is resentment +2 and assassinate is trust −1, fear +2 — the Wave 117 zeros are closed in the table the writers should copy.
- `applySchoolReceipt` at `src/game/schoolReceipts.ts:376` prepends one `civic_life` chronicle entry (cap 28, same shape as the arena settlement) and adds the printed delta through the existing `addPropagandaBelief`. A null receipt returns the same campaign reference. `recentSchoolReceiptEntries` at `src/game/schoolReceipts.ts:395` returns the newest receipts, default three.
- Headline budget is 140 (`src/game/schoolReceipts.ts:64`) and the face form is 44 (`src/game/schoolReceipts.ts:65`). Long names are cut at a word boundary; the `(trust -1, fear +2)` suffix is reserved first, so the charge cannot be clipped off the line.
- Gang witness: a Junge whisper with 1–2 brothers gains +1 fear, 3–4 gains +2, capped at 4 (`gangWitnessFear`, `src/game/schoolReceipts.ts:208`). The Junge is never named, even if the caller asks for a public witness (`src/game/schoolReceipts.ts:257-268`). A Mädchen deed never becomes a gang whisper.
- New `src/game/schoolReceipts.test.ts` (489 lines), consolidated shape, one runner `schoolReceipts.test.ts — 11 cases` at `src/game/schoolReceipts.test.ts:471`. Coverage: table completeness and the canonical deltas; failed roll and cross-school refusal; headline suffix and the 140 budget; public vs silent naming; gang bonuses and the cap; a four-target petition printing the summed delta; clipping; junk input never printing undefined/null/NaN; chronicle shape; immutability, the −100..100 clamp, the 28 cap, and the newest-three read.
- `./node_modules/.bin/tsx --test src/game/schoolReceipts.test.ts` — 1 pass, 0 fail. `./node_modules/.bin/tsc --noEmit` — exit 0.

## Evidence

- Wave 117 left Mädchen belief at zero and the Junge whisper unprinted for `kind: 'mission'`. The receipt is the one record both schools can print. Arena precedent copied, not reimplemented: chronicle prepend + cap 28 + `addPropagandaBelief` (`src/game/strategyEngine.ts` settlement; `src/game/propagandaEngine.ts:72-87`).
- Junge strike still moves belief with no receipt: `src/game/jungeTargetOps.ts:494-495` calls `addPropagandaBelief(next.propagandaBelief, spec.belief)` inside the landed path of `jungeStrike` (`src/game/jungeTargetOps.ts:507`).
- Mädchen strike still gates the belief write on a non-zero table: `src/game/madchenExecutions.ts:438-440`. If that table is still `{0,0,0}`, the write never fires — the receipt table is the charge to copy.
- Mädchen covert ops book a deed and no belief: `performMadchenOperation` success branch `src/game/madchenOperations.ts:478-491` calls `recordDeed` and sets the briefing, then returns at `:497`. No chronicle line, no belief.
- Shadow seizure writes its own chronicle headline that names the Junge (`src/game/jungenEngine.ts:988-999`) and does not touch `propagandaBelief`.
- Mission board sums belief and applies it once: `src/game/jungenMissionBoard.ts:1001-1003`. `isLandedStrike` at `src/game/jungenStory.ts:309-312` still requires `kind` to include `strike`, so a `kind: 'mission'` op still earns no whisper. The petition receipt is the printed form of that sum.
- Acta face is still 56 chars (`src/game/actaDiurna.ts:516`, clip at `:540`). The receipt's `shortHeadline` (≤44, `src/game/schoolReceipts.ts:65`) is the face form; `headline` (≤140) is the chronicle form. `actaDiurnaBoard` at `src/game/actaDiurna.ts:482-512` does not yet read school receipts.
- Gang count is `heir.jungen.gang` (`src/game/types.ts:625`, `string[]` of heir ids). `addJungenGangBrother` lives at `src/game/jungenEngine.ts:1020`. Pass `gang: heir.jungen.gang?.length ?? 0`.

## Wiring notes (lead)

Do not double-apply belief. Each site below already calls `addPropagandaBelief` (or should start). Replace that call with `applySchoolReceipt`, which adds the delta itself. A failed roll passes nothing — `schoolReceiptForDeed` returns null and `applySchoolReceipt` is a no-op.

1. Seat-01, `jungeStrike` landed path, `src/game/jungeTargetOps.ts:494-495`. After the existing effect booking, replace the belief write:

   `const receipt = schoolReceiptForDeed({ school: 'jungen', deed: spec.id, landed: true, cycle: next.cycle, actorName: heir.name, targetName: target.name, gang: heir.jungen?.gang?.length ?? 0, belief: spec.belief });`

   `next = applySchoolReceipt(next, receipt);`

   `spec.id` must be one of `zersetzung` or `torture` (the only strike methods). If Lane A renamed the method ids, map them before the call. Import both symbols from `./schoolReceipts`.

2. Seat-01, `checkJungenShadowSeizure`, `src/game/jungenEngine.ts:988`. Keep the existing seizure chronicle entry (it names the boy, which the receipt must not). Add, once per seized Junge, after `commitSeizureVictim`:

   `next = applySchoolReceipt(next, schoolReceiptForDeed({ school: 'jungen', deed: 'seizure', landed: true, cycle, actorName: junge.name, targetName: victim.name, witness: 'none' }));`

   Seizure is not a whisper (`src/game/schoolReceipts.ts:136-137`), so the line is `The shadow took <victim>; no one asks who did it (fear +1)` and the boy is not named. Fear +1 is the canonical charge; do not also call `addPropagandaBelief`.

3. Seat-12, Mädchen strike, `src/game/madchenExecutions.ts:438-440`. Replace the guarded `addPropagandaBelief` with:

   `next = applySchoolReceipt(next, schoolReceiptForDeed({ school: 'madchen', deed: def.method, landed: success, cycle: next.cycle, actorName: heir.name, targetName: target.name, belief: def.belief }));`

   `def.method` is `humiliate` or `assassinate`. Copy the table charge into `MADCHEN_STRIKE_METHOD_TABLE` so `def.belief` matches: humiliate `{ trust: 0, fear: 0, resentment: 2 }`, assassinate `{ trust: -1, fear: 2, resentment: 0 }` (`src/game/schoolReceipts.ts:99-102`). If `def.belief` stays `{0,0,0}`, pass no `belief` and let the receipt table supply the charge — do not pass the zero override, because an explicit override replaces the table.

4. Seat-12, `performMadchenOperation` success branch, `src/game/madchenOperations.ts:478-491`, before the return at `:497`:

   `if (success) next = applySchoolReceipt(next, schoolReceiptForDeed({ school: 'madchen', deed: kind, landed: true, cycle: next.cycle, actorName: heir.name, targetName: nation.name }));`

   `kind` is already a receipt deed (`sabotage`, `bombing`, `assassination`, `kidnapping`, `arson`, `garrison_turn`, `spectacle_execution`). Public deeds name the daughter; sabotage, kidnapping and garrison_turn do not.

5. Seat-16 (board) and seat-05 (whisper), `resolveJungenMission` at `src/game/jungenMissionBoard.ts:1001-1003`. Replace the belief write with one petition receipt carrying the sum already computed as `beliefTotal`:

   `const receipt = schoolReceiptForDeed({ school: 'jungen', deed: 'petition', landed: broken > 0, cycle: next.cycle, actorName: junge.name, targetName: broken + ' names broken', gang: junge.jungen?.gang?.length ?? 0, belief: beliefTotal });`

   `next = applySchoolReceipt(next, receipt);`

   A board that breaks nobody (`broken === 0`) prints nothing. The gang bonus adds on top of `beliefTotal`, so do not pre-add it.

6. Seat-05, Acta read, `actaDiurnaBoard` at `src/game/actaDiurna.ts:482-512`. The chronicle line already surfaces the newest act, and a receipt is a chronicle act, so once a writer calls `applySchoolReceipt` the existing `chronicleLine` names it. For the bronze face, read `recentSchoolReceiptEntries(campaign, 3)` and render each entry's receipt via a new face helper, or clip `entry.headline` with the existing 56-char face (`src/game/actaDiurna.ts:540`) — the delta sits at the end of `headline`, so a 56-char clip from the front will drop it. Prefer `shortHeadline` (≤44) plus the belief suffix, which together fit 56. Suggested face line: `receipt.shortHeadline + ' (' + receipt.beliefLine + ')'`. I did not add that helper to `actaDiurna.ts`; it is seat-05's file. `jungenActaWhisper` (`src/game/jungenStory.ts:361`) can stay for the strike whisper; do not also print the receipt on that line or the city will say the deed twice.

## Wave-2 task

### The Acta face prints the receipt, not a clipped whisper

Once the six call sites above land, teach `actaDiurnaBoard` (`src/game/actaDiurna.ts:482`) to render up to three `recentSchoolReceiptEntries` on the bronze face using `shortHeadline` plus the belief suffix so the charge survives `ACTA_FACE_LINE_MAX` (56 at `src/game/actaDiurna.ts:516`), and stop the Junge whisper (`src/game/jungenStory.ts:361`) from repeating a deed the receipt already printed. Add one assertion in `actaDiurna.test.ts` that a landed humiliate receipt is line-visible with `resentment +2` still on the face, and that a failed roll adds no line.

## What did not land

Honest gaps, all of them outside this seat's files:

- No writer calls `schoolReceiptForDeed` yet. A played humiliate, strike, seizure or petition still moves belief (or fails to) exactly as Wave 117 left it. The receipt is a library until the six wiring notes above are applied.
- `actaDiurna.ts` and `jungenStory.ts` are seat-05's. The 56-char bronze face (`src/game/actaDiurna.ts:516`) still clips a charge from the front, and `isLandedStrike` (`src/game/jungenStory.ts:309-312`) still ignores `kind: 'mission'`. Both are named in wiring note 6 and in the Wave-2 task.
- The canonical Mädchen and Junge charges live in `SCHOOL_RECEIPT_TABLE` (`src/game/schoolReceipts.ts:98-140`). They are a proposal for the lead to bind. I did not edit `madchenOperations.ts`, `madchenExecutions.ts`, `jungeTargetOps.ts` or `jungenMissionBoard.ts` to copy them. An explicit `belief` override replaces the table, so a writer that passes a leftover `{0,0,0}` will print `no belief moved`. Wiring notes 1 and 3 say so.
- No 3D stage, no camera, no audio, no cost change. Out of scope for this seat and for the receipt.
- Unverified against a live campaign: I did not drive the browser, and I did not run the full `npm test` fleet (the brief forbids it; the lead runs it at the gate). Verified only by `tsx --test src/game/schoolReceipts.test.ts` (pass) and `tsc --noEmit` (exit 0).
## Confidence

High on the module and the test: both files are mine, the test is green, and `tsc --noEmit` exits 0. Medium on the wiring notes: the call-site line numbers were read this session and may drift as seats 01, 05, 12 and 16 edit those files — locate the symbol (`jungeStrike`, `checkJungenShadowSeizure`, the Mädchen strike belief write, `performMadchenOperation`, `resolveJungenMission`, `actaDiurnaBoard`), not the number. Not landed, by ownership: no engine calls `schoolReceiptForDeed` yet, so a played deed still prints nothing. That is the lead's integration, not a gap in this seat's file.

Only files written are src/game/schoolReceipts.ts, src/game/schoolReceipts.test.ts and this report. No other seat's files, no doctrine, no git commit.
