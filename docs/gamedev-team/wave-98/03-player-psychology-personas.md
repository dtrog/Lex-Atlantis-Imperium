# Wave 98 — Psychologist + Player Personas Review

*Seat 03 (Psychologist + Player Personas, with merged seats 17–18) · Wave 98 · review only · HEAD `e14e93d9` · read 2026-12-24 06:33–06:40 CET.*

One question: does the thumb's reward schedule build anticipation, a felt choice and an aftermath — for the player, for the dark-triad player, and for the diagnosed mind — not only for the accountant?

## Verdict

**Conditional pass: the mercy trap is fixed honestly and the receipt has a voice again, so the three-second loop now tells the truth. But the two pressures meant to make the thumb a choice — what the tiers are about to demand, and what a patron has been promised for it — still arrive with the thumb, or not at all.**

- **Fixed, reproduced.** With a mercy-chanted crowd `verdictPayout('spare', …)` now pays satiety `+8` plus chant `+6` = favour `+14` (`verdictMemory.ts:38, 183–188`). In that state, on a first use, the arithmetic leaves the defiant thumbs below it: humiliate 16 − 4 = 12, slay 14 − 4 = 10 (ladder at `verdictMemory.ts:52`). Probe: crowd `{fervor:62, boredom:12, bloodlust:22}`, demand null → chant `spare`, favour `+14`.
- **The premium is for obedience, not virtue.** A spare against a humiliate-chanted crowd still pays `−14` (satiety −10, chant −4; probe F). Right for this setting — but it is a lesson the player should be able to read coming.
- **Anticipation still fails.** The chant is rendered only inside `combat.phase === 'victory'` (`CombatArena3D.tsx:7559–7574`). No text names the emerging want during the fight, although `verdictChant(crowd, demand)` is pure and the thresholds are fixed 50/40/55 (`verdictMemory.ts:78–80, 120–133`). This is PSY-97-02, carried unfixed; now it is the top finding.
- **New stake, invisible at the thumb.** Wave 97's Machiavellian fix (a patron can name the thumb; a refusal costs −4 patron favour) is real in the engine, but `requiredVerdict` has zero TSX readers and the 3D arena says only "Patron Card — <rival>". A chanted crowd can make a player silently short their patron.
- **The jest's inner cost is the only one not disclosed** (PSY-98-03). Slay and spare name their Ethics/Tyranny/Dominance price in the button `title`; humiliate lists only the rivals' shock while the engine takes −2 Ethics, +2 Dominance, +1 Tyranny (`spectacleInterventions.ts:1025–1031`).
- **Mercy is flat and tops the board** (PSY-98-04): a chanted mercy streak pays nominal +14 for 14 straight bouts while applied fervour earns +38 then is capped. The chip honestly says `applied 0 (capped)`, so this is a shape problem, not a lie.
- **Carried, not re-filed:** RT-97-02 alternation resets the ladder (PSY-98-07); the unseen ledger (PSY-98-05); the numberless receipt outside the default camera (PSY-98-06).
- **Wave-2: W2-PSY-98A** — the live chant forecast on the crowd meter plus the patron's ask at the verdict. One task, UI plus one pure selector.

**The five-question read.**

| Question | Answer | Where |
| --- | --- | --- |
| Does the reward schedule build anticipation? | No — the want is named only when the thumbs open | PSY-98-01 |
| Is the thumb a real choice? | At the engine yes (crowd favour, satiety, patron, Ethics); at the screen the patron half is invisible | PSY-98-02 |
| Does the aftermath land? | Yes in the default view (prose receipt + live meter); thin in the clean camera shots | PSY-98-06 |
| Does the moral cost land? | Unevenly — slay and spare name it in hover text, the jest does not | PSY-98-03 |
| Does the loop exploit the player? | No — deterministic, no RNG, no timed or paid reward | — |
| Does the game endorse harm? | No — the dark thumbs cost Ethics/Tyranny and mercy can top the board | — |

Severity key: **P1** = the core felt loop is missing or misleading at the moment of choice; **P2** = legibility, shape or aftermath thinning.

## Evidence inspected

- **Repo state.** HEAD `e14e93d985c545f7b36413e2498ce67b5a6373d0` (2026-12-24 05:38:57 +0100, `chore(gamedev): wave 97 thirteen-seat consolidated review`), 58 paths dirty in the worktree at first read (06:33:42 +0100). HEAD does not yet contain the Wave-97 report commit. `docs/gamedev-team/wave-98/` held no seat reports when I started.
- **Engine sources read** (not modified): `src/game/verdictMemory.ts`; `src/game/crowdMoodEngine.ts`; `src/game/arenaPatronage.ts`; `src/game/arenaSeason.ts` (patron staging, settlement :1336–1373, cycle lapse :603–608); `src/game/spectacleInterventions.ts` (verdict branch :950–1118).
- **Component sources read**: `src/components/CombatArena3D.tsx` — crowd meter :7105–7142, card bill :7082–7099, verdict block :7559–7720, titles :7590 / :7621 / :7647–7652, show labels :4968 / :6241; `src/components/ArenaSeasonBoard.tsx` (:377, :398, :415); `src/components/BattleSummary.tsx` (grep only).
- **Tests read**: `src/game/voiceProse.test.ts` (T7 :88–91: receipt prose carries no `satiety|streak|→` arithmetic, all data attributes kept); `src/game/verdictMemory.test.ts`; `src/game/arenaPatronage.test.ts`; `tests/e2e/arena-humiliation.mjs` (:114–154 `assertFavourFaces` — chant banner, per-button `data-favour == satiety + chantFavour`, visible chip arithmetic, receipt `applied == after − before`).
- **Docs read**: `docs/arena-humiliation-verdict.md:16–20`; `docs/arena-breeding-gambling.md:274`; `docs/feature-overview-good-and-evil.md`; `wave-97/08-lead-closeout.md` (its deferred list :59 still names PSY-97-02/03 and RT-97-02, matching my carried rows).
- **History read**: `wave-97/03-psychologist.md` (PSY-97-01…06, deferred list :146), `wave-91/03-player-psychology-personas.md`, `wave-97/01-historian.md`, `wave-97/02-red-team.md` (RT-97-01/02/04/05), `wave-87/17-wicked-sadistic-machiavellian-gamers.md`, `wave-87/18-psychiatrist.md`.
- **Numbers used**: `INITIAL_CROWD` 35/0/0 (`crowdMoodEngine.ts:32–37`), card bloodlust seeds 2–16 (:41–60); `VERDICT_SATIETY_LADDER` (`verdictMemory.ts:52`) — spare flat, slay 14→10→6→4, humiliate 16→10→6→4; `VERDICT_CROWD_DELTAS` (:59) — spare boredom +2 / bloodlust −8; `VERDICT_MERCY_CHANT_SATIETY` 8 (:38); thresholds 50/40/55 (:78–80); `VERDICT_CONDITION_RATE = 4` (`arenaPatronage.ts:39`).
- **Probe**: `./node_modules/.bin/tsx /tmp/w98-psych-probe.ts` — pure `verdictPayout`/`verdictChant` in a verdict-only fold (no in-bout drift, no RNG). It is the only execution evidence; every number quoted as probe comes from it.
- **Greps** (zero-hit or listed): `requiredVerdict` in `src/**/*.tsx` → none; `patron` in `CombatArena3D.tsx` → only the two `Patron Card` labels; `arenaVerdictHistory` in `src/components` → :1765 and :1772 only; `Ethics` in `CombatArena3D.tsx` → intervention tooltips and the spare/slay titles only; `ethic|tyrann|dominance` in `BattleSummary.tsx` → none.
- **Not run**: `npm test`, `npm run lint`, `npm run --silent test:parity`, any E2E or browser. No concurrent browser used.

| Probe | Input | Result |
| --- | --- | --- |
| A mercy streak | crowd `{62,12,22}`, demand null, spare ×18 | chants spare bouts 1–14; favour +14 nominal each; applied +14, +14, +10, then 0 for bouts 4–14 (fervour 100); boredom 12→40; bout 15 flips to humiliate, spare pays −14 (applied −14; after 86, 72, 58, 44) |
| B alternation | crowd `{40,10,30}`, humiliate/slay ×4 | favour 22, 10, 22, 10…; neither ladder sates |
| C jest ladder | crowd `{40,45,10}`, humiliate ×5 | favour 22, 16, 12, 10, 10 |
| D slay ladder | crowd `{40,10,70}`, slay ×5 | favour 20, 16, 12, 10, 10 |
| E chant | five crowd states | `{35,0,0}`→humiliate; `{62,12,22}`→spare; `{35,45,10}`→humiliate; `{90,10,20}`→spare; `{54,39,49}`→humiliate |
| F spare vs jest crowd | crowd `{40,45,10}`, spare | favour −14 = satiety −10 + chant −4; after `{fervor:26, boredom:47, bloodlust:2}` |

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| PSY-98-01 | **P1** | `CombatArena3D.tsx:7559–7574` (banner inside `combat.phase === 'victory' && onSpectacleVerdict`); crowd meter :7105–7142 shows counters only; `verdictMemory.ts:120–133` pure; probe E | The "pre-thumb" chant is still a reveal at the same beat as the thumbs. During the fight nothing names the rising want, so the player cannot shape it (keep boredom below 40, bloodlust below 50, fervour at 55+) and cannot dread it. No anticipation; the chant reads as luck, not crowd-craft. PSY-97-02, carried unfixed. | Render a live forecast on the crowd meter from `verdictChant(crowd, combat.crowdDemand)` and `VERDICT_CHANT_LINES` ("the tiers are leaning: they would see mercy"), updating as counters move; keep the victory banner. (W2-PSY-98A, part 1.) |
| PSY-98-02 | **P1** | `requiredVerdict` TSX grep → 0; `patronRequestConditionLine` rendered only `ArenaSeasonBoard.tsx:377`, "refused −4" only :398; `CombatArena3D.tsx:4968, 6241` ("Patron Card — <rival>"); `arenaPatronage.ts:250–255` seed-only 1-in-4, :329–341 fail-closed; `arenaSeason.ts:1336–1373` settles after the bout | A `verdict` patron card puts −4 patron favour on refusing the named thumb — an invisible second stake in the room. A player obeying the crowd's chant can be fined with no warning, and learns the patron is "moody" rather than "I defied them". The new Machiavellian pressure does not land. | Show the staged request's `patronRequestConditionLine` + patron name in the card bill and the victory sheet; when `requiredVerdict !== chant`, put `patron −4 if refused` on the named-thumb button. (W2-PSY-98A, part 2.) |
| PSY-98-03 | **P2** | `CombatArena3D.tsx:7590` spare title (+4 Ethics, −2 Dominance, −4 Suspicion), :7621 slay title (−6 Ethics, +3 Tyranny); :7647–7652 humiliate title omits it; engine `spectacleInterventions.ts:1025–1031` takes `ethicalScore −2`, `dominance +2`, `tyranny +1`. `BattleSummary.tsx` shows no inner-cost delta. Probe C: obedient humiliate pays 22 → 16 → 12 → 10 → 10 — the best opening line on the board | The tempting "cruel but not lethal" thumb is the only one whose inner price is not on its face or its tooltip. A player who avoids killing "because it costs −6 Ethics" learns by omission that the jest is free; the game takes a price silently. On touch there is no `title` at all. | Add the inner cost to humiliate's title, and state the ethics/tyranny/dominance/suspicion deltas once in the settlement prose or summary ("the joke costs you something"). |
| PSY-98-04 | **P2** | `verdictMemory.ts:38, 52, 185` (mercy +8 flat, no ladder); probe A (row above): 14 consecutive chanted spares pay nominal +14 but applied +38 total, then 0; boredom reaches 40 at bout 15 and spare flips to −14. Chip shows `applied 0 (capped)` via `verdictFavourLine` (`CombatArena3D.tsx:634–648`); receipt says "The sand could hold no more of their fever." | Mercy tops the board with no sating step: 14 straight "best" verdicts move the meter by +38 and then nothing, and the eventual −14 arrives on a threshold the player was never told about. Repeated obedient humiliate sates properly (22→16→12→10→10), so only the moral thumb is exempt from the lesson. Not a lie — the chip is honest — but the shape is flat and opaque. | Give mercy a gentle ladder (e.g. 14, 11, 8, 8) or let the live forecast warn "the tiers are tiring of mercy" as boredom nears 40; show the applied number first in the chip when capped. |
| PSY-98-05 | **P2** | `arenaVerdictHistory` read only at `CombatArena3D.tsx:1765–1772` (prices); receipt heading "The mob remembers · MORS" (:7667–7683); `verdictSated` :5078; `verdictSatietyStreak` `verdictMemory.ts:136–147` | "The mob remembers" names no memory. The player sees a lower price or "They have tasted this before" but cannot see which thumbs, how many, or what a fresh one would pay — so sating feels like prices changing. A first humiliate shows `streak 0`. PSY-97-03, carried. | On the victory sheet, list the last three choices from `normalizeVerdictHistory(campaign.arenaVerdictHistory)` and the next step ("jest ×2 — a third pays +6; a fresh slay pays +14"). No new state. |
| PSY-98-06 | **P2** | Receipt :7667–7720 has no visible arithmetic (`voiceProse.test.ts:88–91` pins that); price chips vanish once `verdictGiven` (:7604, :7632, :7658); crowd meter wrapper :7082 carries `stageHudHidden` (`:5123`: camera preset `crowd` or `imperator`) while the verdict block does not | The prose receipt is the right call and should stay. But in the clean crowd/imperator shots the player reads a verdict with no meter and no numbers anywhere; even in the default view the applied delta must be recalled from the previous meter reading. The consequence is felt as "did that do anything?" | Keep the receipt prose. Show the applied delta once as a brief diegetic tick at the crowd meter (its mono reading going `62 → 76`), and let clean shots keep no HUD. Do not re-add arithmetic to the receipt. |
| PSY-98-07 | **P2** | `verdictMemory.ts:136–147` (trailing-run only); probe B: humiliate 16→22 favour, slay 14→10, repeating; ladder never sates either thumb | Alternating the two cruel thumbs resets the ladder forever; the satiety lesson holds only for monogamous players. The dark-triad player is taught variety as profit. RT-97-02, carried; not counted in the Wave-2 task. | Count per-thumb use in a small window (or a decaying memory) instead of the trailing run, or document the exception. |

### PSY-98-01 — detail (the forecast is already computable)

- `verdictPreviews` (`CombatArena3D.tsx:1764–1774`) is a memo over `campaign.arenaVerdictHistory`, the current crowd and `combat.crowdDemand`; it already computes all three `verdictPayout` previews for the victory banner, so `chant` is available during the bout at no extra engine cost.
- The rule is short and readable (`verdictMemory.ts:120–133`): `bloodlust ≥ 50 → slay`, else `boredom ≥ 40 → humiliate`, else `fervor ≥ 55 → spare`, else `humiliate`.
- `crowdDemand` overrides the crowd want (showman / first-blood / butcher paths), and the memo already receives the same demand the victory banner uses, so a forecast rendered from it cannot drift from the banner.
- Shape of the line: one mono sentence under the meter's numbers, e.g. "The tiers are leaning: they would see mercy." It must change only when the chant changes, not flash every frame; the meter's existing `stageHudHidden` wrapper hides it in the clean shots for free.
- Verification: existing unit tests already pin `verdictChant`; one E2E read of `data-chant` before `victory` proves the wiring.

### PSY-98-02 — detail (the patron's ask already has a player-facing sentence)

- `patronRequestConditionLine(request)` returns the full condition in the player's words, including the named-thumb form ("… and give the thumb they ask: slay") — the exact sentence the 3D arena lacks (`arenaPatronage.ts:402–409`).
- The staged request needs no new state: `campaign.arenaSeason.patronRequests.find(r => r.status === 'staged')` is reachable from the `campaign` prop the component already takes; the card bill and the verdict sheet can both read it.
- The refusal price is `PATRON_DEFIANCE_FAVOR = 4` (`arenaPatronage.ts:32`) and applies only to `condition === 'verdict'`; the arena note must not print a refusal price for other conditions.
- This is a presentation failure, not an arithmetic one: the engine is fail-closed and unit-tested for the −4 (`arenaPatronage.ts:329–341`). The fix should stay UI-only.

### PSY-98-04 — detail (probe A in words)

- Starting from a hand-written warmed crowd `{62,12,22}` and a null demand, the tiers chant mercy for 14 straight bouts while every thumb is `spare`.
- The chips advertise `favour +14 · satiety +8 · chant +6` each time; the applied fervour is `+14, +14, +10`, then `0` from bout 4 to bout 14, so the meter earns `+38` from the whole streak.
- Boredom rises by 2 each spare (12 → 40); bloodlust falls by 8 to 0; at bout 15 the chant flips to `humiliate` and the obedient spare now pays `−14`.
- This is a verdict-only fold: real bouts add fervour and demand shifts. Read the streak as an illustration of the schedule's shape, not as a guaranteed 14-bout run.

**Already strong — do not regress.**

- **The mercy trap is fixed, honestly.** Probe: spare under a spare chant → satiety `+8`, chant `+6`, favour `+14`; spare under a humiliate chant → `−14` with applied `{fervor:−14, boredom:2, bloodlust:−8}`. The receipt's "the thumb obeyed / refused them" sentence is true even when the total is negative (`verdictFavourLine` shows `chant −4 ignored`).
- **The voice/prose receipt works.** Three sentences of crowd, not a ledger; eleven `data-*` attributes keep every number queryable; the E2E asserts `applied == after − before`; T7 pins the absence of arithmetic. This is the correct answer to "does the number receipt break immersion?".
- **MORS is consistent and unexplained in a good way.** Death word in the praeco line, banner and poster; receipt heading uses MORS next to "The mob remembers"; no gloss needed in Latin's own setting.
- **No compulsion vector in the verdict.** Favour is deterministic with no RNG, no timed or monetised reward, no loot; the only clock is the staged patron card lapsing at cycle turn (`arenaSeason.ts:603–608`).
- **No endorsement of harm.** Killing pays in crowd favour and costs Ethics/Tyranny; in a mercy-chanted crowd mercy is the top payer; the narrator never moralises; no fourth-wall scolding. Caution: the hidden humiliate Ethics price (PSY-98-03) lets the face of the UI under-charge "funny" cruelty.

### Lens A — Psychologist + Player Personas (seat 03)

- **Anticipation is the missing beat, not the reward.** The reward schedule is now legible at the thumb: the chips show `favour … · satiety … · chant …`, with `applied … (capped)` when the roof matters. What is absent is any cue while the fight is still being fought. `verdictChant` is pure and cheap and the data sits at the meter's elbow; the player cannot play toward the thumb they want because nothing tells them the levers. The chant reads as a verdict on their luck, not their crowd-craft.
- **Agency is real and double-inked.** With the patron's named thumb the player can obey the mob, pay the patron, or split the difference. The engine supports all three; the screen supports honestly only the crowd half, because the patron half is hidden (PSY-98-02). Fix that and this becomes one of the better moral micro-choices in the build.
- **Aftermath is immediate, then gone.** The receipt holds for the moment; then the verdict survives only as chronicle, deed, remains and the unseen pricing history. "The mob remembers" promises a memory the player cannot read (PSY-98-05).
- **The schedule pays obedience, not virtue** — and says so only in numbers. The premium for the chanted spare, the −4 for defying, the flat +14 while the meter is capped: the loop consistently teaches "follow the crowd". That is thematically right; it should be legible as a lesson, not an accident.

### Merged seat 17 — Wicked / Sadistic / Machiavellian Gamers

- **Sadist: still the best-served.** Obeying a blood chant pays slay 14 + 6 = 20, then 16 → 12 → 10 → 10 as the mob sates; humiliate remains the best opener (22). The kill is a named execution deed, the body queues for the Libitinarius, and the death-word trio reads MORS. Humiliation names the victim, assigns props and leaves the rivals shaken. The sadist's remaining annoyance is the undisclosed price on the jest (PSY-98-03) — a withheld consequence, not a blocker.
- **Machiavellian: right stake, wrong room.** A patron naming the thumb with a −4 refusal is exactly the kind of two-obligations bind this seat wants. But `requiredVerdict` has no TSX reader; the arena says only `Patron Card — <rival>`; the ask lives on the season board, left behind before the bout. A player playing from the sand can only obey the mob and then read the patron's displeasure afterwards — the scheme is impossible to play in the room where it is decided.
- **Wicked transgressor.** Transgression is still labelled and answered in the world (deeds, Notoriety, chronicle); nothing in Wave 97 touched that, and nothing in this wave regresses it. Not re-reviewed.
- **The loophole is unchanged.** Jest and slay alternating pay 22, 10, 22, 10 with the ladder reset by every switch (PSY-98-07 / RT-97-02). The satiety rule is a lesson about repetition that only monogamists receive.

### Merged seat 18 — Psychiatrist

- **The inner cost is counted, not felt — and now disclosed unevenly.** The verdict writes `ethicalScore`, `dominance`, `alignment.tyranny`, `imperialSuspicion` (`spectacleInterventions.ts:1025–1031, 1067–1073, 1101–1108`), but no receipt and no `BattleSummary` line names those deltas; the receipt narrates the mob only. The one disclosure is a button `title` on slay and spare — hover-only, absent on touch — and for humiliate it is missing altogether. The player who asks what a thumb does to the Imperator's soul cannot read it at the moment of the act.
- **The sadistic mood is the one place an inner state changes the economy.** A spare gives no Suspicion relief when the Imperator is sadistic, and the spare title says so. That is the right pattern — psyche changing what a moral act costs — and the verdict loop otherwise lacks it.
- **Mädchen / First Blood.** With the mercy premium, an obedient mercy run pays +14 but leaves `slays 0/1` for rite 2, so PSY-97-04's tension is now a genuine trade rather than a trap. What witnessing the thumb does to her bloodlust is still not answered at the verdict; unchanged, no new claim.
- **Scoped out here**: trauma, bond and asylum code were not re-read this wave; every claim above is about the verdict loop.

## Wave-2 task

### W2-PSY-98A — Read the room before the thumb: live chant forecast + the patron's ask at the verdict

**Goal.** Make the two pressures that decide the thumb visible while they can still be answered. During the bout the crowd meter predicts the chant the tiers would demand if the thumb fell now, using the same pure `verdictChant(crowd, combat.crowdDemand)` the victory banner uses. In the card bill and the victory sheet the staged patron request's ask is shown — patron, condition line, named thumb ("give the thumb they ask: sparing"), and the `−4` price of refusing it — so a patron/chant conflict is a decision instead of a surprise. UI plus one read-only selector; no change to `verdictPayout`, the ladders, the thresholds, the patron draw or the settlement.

**Files.**
- `src/components/CombatArena3D.tsx` — forecast line on the crowd meter (:7105–7142), inside the same meter wrapper so it follows the HUD in every non-clean camera; patron ask in the card bill (:7082–7099) and victory sheet (:7559–7575); when `requiredVerdict` differs from the chant, the named-thumb button gains a `patron −4 if refused` note.
- `src/game/arenaPatronage.ts` — one exported selector, e.g. `stagedPatronAsk(campaign: CampaignState): { requestId: string; patronName: string; conditionLine: string; requiredVerdict: SpectacleVerdict | null } | null`, over `campaign.arenaSeason.patronRequests` where `status === 'staged'`. Pure, no new state.
- `src/game/arenaPatronage.test.ts`, `src/game/voiceProse.test.ts` — new CASES rows only; no new test file, so the parity manifest is refreshed only for the two touched files.
- `tests/e2e/arena-humiliation.mjs` — pre-victory forecast assertion; seeded staged `verdict` patron request asserted on the verdict sheet.
- `docs/arena-humiliation-verdict.md`, `docs/arena-breeding-gambling.md` — the forecast and the patron ask in the player's words.

**Acceptance.**
1. Before `combat.phase === 'victory'`, `data-testid="crowd-chant-forecast"` exists in the crowd meter with `data-chant` equal to `verdictChant(crowd, combat.crowdDemand)` for the crowd rendered that frame; its visible text is `VERDICT_CHANT_LINES[chant]` (`verdictMemory.ts:41–45`, "the tiers bay for blood" / "they want a jest" / "they would see mercy") and contains no digits.
2. With a staged `verdict` patron request, the victory sheet renders `data-testid="spectacle-verdict-patron"` containing `patronRequestConditionLine(request)` and the `−4` from `PATRON_DEFIANCE_FAVOR` (`arenaPatronage.ts:32`); when the named thumb differs from the chant, only the named-thumb button carries `patron −4 if refused`. Every existing `verdictPreviews.*.favour`, `satiety`, `chantFavour` and receipt data attribute is unchanged (the `arena-humiliation.mjs` `assertFavourFaces` assertions pass untouched).
3. Commands: `./node_modules/.bin/tsx --test src/game/arenaPatronage.test.ts src/game/voiceProse.test.ts src/game/verdictMemory.test.ts` → all pass; `npm run lint` → exit 0; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` → exit 0 with the two new assertions in its log; `npm run --silent test:parity` → exit 0, `problems=0`.

**Out of scope.** No edit to `verdictPayout`, the satiety ladder, the mercy bonus, chant thresholds, patron draw rates/seed, patron settlement or the save shape; no history ledger (PSY-98-05); no mercy ladder redesign (PSY-98-04); no inner-cost copy (PSY-98-03); no audio; no new dashboard; no new test file.

**Runner-up.** PSY-98-05 — the "what the mob remembers" line on the victory sheet, built from `normalizeVerdictHistory(campaign.arenaVerdictHistory)` ("jest ×2 — a third pays +6; a fresh slay would pay +14"). Same files, no new fixture beyond the existing history. It is cheap and legible, but it explains the past rather than changing the choice in front of the player.

## Confidence

- **High** on PSY-98-01, -02, -03: render conditions and zero-hit greps read directly from source; the engine calls are the real functions; `verdictChant` outputs at five states reproduced with them.
- **Medium-high** on PSY-98-04, -06, -07: the arithmetic is the pure function's, but the fold is verdict-only — the next bout's hits, interventions and demand shift are not in it, so probe A is an illustrative path, not a reachability claim.
- **Medium** on the felt claims — anticipation, sameness, the ledger reading as a promise — taken from copy and render order, not from a player or a browser session.
- **Carried, not new**: PSY-97-02 → PSY-98-01, PSY-97-03 → PSY-98-05, RT-97-02 → PSY-98-07; PSY-97-04's Mädchen tension is now a trade rather than a trap. None is counted as new Wave-98 work except through W2-PSY-98A.

**Unverified**
- No browser, E2E or Playwright: "chant only at victory" is from the JSX condition and grep, not an observed live bout; no screenshots taken.
- No `npm test`, `npm run lint`, nor test-parity run this wave; the pinned tests were read, not executed.
- Reachability of the mercy streak from a fresh campaign was not simulated (card bloodlust seeds 2–16, in-bout fervour gains and demand presets omitted); probe A starts from a hand-written crowd.
- The touch "no title affordance" claim was not tested on a touch device.
- Trauma, bond, asylum and Mädchen bloodlust state after a verdict were not inspected this wave.
- The 58 dirty worktree paths were not attributed to individual edits; no other seat's arithmetic was used as evidence, and no diff beyond the named files was relied on.

Only file written is this report. No app/tests/git changes.
