# Wave 97 — 01 historian · Roman authenticity audit: the thumb, the editor, the Acta

**Seat:** historian (`rv-historian`) · **Task:** t1 (Wave-97 doctrinal review) · **Tree:** HEAD `a53b784` + uncommitted Waves 94–96, read 2026-12-24 04:46–04:52 (Europe/Brussels) · **No commit.**

## Verdict

**Materially Roman in institution; not yet Roman in ritual.**

What the verdict economy gets right is the hard part: one editor, one thumb, one fall. The decision is taken by the
sovereign-editor alone (`src/game/spectacleInterventions.ts:959–1114` — a single `spectacleVerdict` call, refused a second
time at `:970–972`); the tiers chant but do not vote — the Wave-96 chant only prices favour, it never takes the choice
away (`src/game/verdictMemory.ts:112–125`); **slay** gives the body to the *Libitinarius* and writes exactly one
`execution` deed, **spare** writes none, **humiliate** writes one `arena_humiliation` deed
(`src/game/spectacleInterventions.ts:936–940`, `src/game/firstBloodThumb.test.ts:114–137`); the Trial of the Thumb is
nonlethal and refuses the slay thumb with a line that actually sounds like a Roman magistrate
(`src/game/spectacleInterventions.ts:973–980`). That is correct institutional logic, and it survived Wave 96 intact.
The receipt's arithmetic is honest and its wording is legible; I found no number wrong.

What is wrong is the ritual grammar wrapped around that decision.

1. **The thumb falls after the killing blow.** The last enemy is already at 0 HP, a `defeat` visual event has been
   emitted and `"<name> falls on the sand."` has been logged *before* `phase === 'victory'` admits a verdict
   (`src/game/arenaShow.ts:1147–1174`, `:1216–1229`; gate `src/game/spectacleInterventions.ts:967–968`). The arena
   guide says so in as many words: “The thumbs never change *who* died — the sand already decided that”
   (`docs/arena-breeding-gambling.md:272`). In Rome the editor's verdict *was* the decision over a beaten, living man
   who had submitted (*ad digitum*): *missio* gave him back his life, the *iugula* took it. Here “spare” is a paper
   reprieve over a corpse, and the praeco's “Spared! The sovereign stays the blow” (`src/game/arenaBarker.ts:213`) is
   spoken after the blow has landed and after “MORS!” (`:196`) has already been cried.
2. **The tiers' new chant speaks modern English** — “the tiers bay for blood”, “they want a jest”, “they would see
   mercy” (`src/game/verdictMemory.ts:33–37`) — where the Roman crowd had two attested cries, *mitte!* and *iugula!*.
   The only Latin of the thumb in the whole tree is on two spectator placards, `POLLICE VERSO`
   (`src/components/ImperiumWorld3DView.tsx:2838`, `:2844`); `missio`, `iugula`, `mitte`, `acclamatio` appear **0** times
   in `src/` and `docs/` (census below).
3. **Nobody is the editor.** The word `editor` (the *munerarius*, the man who gives the games and owns the verdict)
   appears in none of `arenaShow.ts`, `spectacleInterventions.ts`, `crowdMoodEngine.ts` (grep, no output); the UI and
   the barks say “the sovereign” / “The Thumbs:” (`src/components/CombatArena3D.tsx:7524`, `:7528–7608`).
4. **The Acta Diurna is a bronze law-tablet in a “Forum Gazette”** (`src/game/actaDiurna.ts:2`, `:26`, `:335`): wrong
   medium for a daily gazette and a 16th-century Venetian word for its category, while the one Roman daily register the
   game already owns is written in news-agency English (`src/game/spectacleInterventions.ts:904–915`).

The single highest-value authenticity improvement the dev team can implement next is **W2-HIST-97-01**: move the
thumb *before* the killing stroke, so the verdict is a real *missio*. The copy-level Latin runner-up is stated under
the W2 item.

## Evidence inspected

- `git rev-parse --short HEAD` → `a53b784`; `git status --short` / `git diff --stat` → 315 changed files, 18,732
  insertions; untracked include `docs/gamedev-team/wave-94`, `wave-95`, `wave-96`, `scripts/consolidate-tests.mjs`,
  `scripts/test-parity*.{mjs,json}`, `src/game/verdictMemory.ts`, `src/game/verdictMemory.test.ts`,
  `src/game/firstBloodAftermath.test.ts`, `src/game/suspicionEscalation.test.ts`,
  `tests/e2e/arena-animation-truth.mjs`. `src/game/actaDiurna.ts` and `src/game/arenaBarker.ts` are **not** modified.
- `ls docs/gamedev-team/wave-96` → only `02-test-parity-gate.md`; no wave-96 synthesis exists to read the accepted
  brief from. `docs/gamedev-team/wave-97` did not exist before this report. `grep -rn -i "authentic|pollice|missio|rudis|histor"`
  over `docs/gamedev-team` → no prior authenticity recommendation to avoid repeating.
- `docs/arena-humiliation-verdict.md` (46 lines, full read): `:3` “a third thumb beside Spare and Slay”; `:10`
  numeric cost; `:20` “Every verdict also writes one `polityChronicle` act … which the Acta Diurna board prints as its
  newest act”.
- `docs/arena-breeding-gambling.md`: `:224` bloodlust table (“the thumbs-down | the thumbs-up”); `:269–270` thumbs
  rows; `:272` quoted above; `:274` the full Wave-96 verdict-memory paragraph; `:348`, `:697` the *rudis*.
- `src/game/verdictMemory.ts` (225 lines, full read): `:26` `VERDICT_HISTORY_CAP = 3`; `:29–30` `VERDICT_CHANT_FAVOUR = 6`,
  `VERDICT_CHANT_IGNORED = 4`; `:33–37` `VERDICT_CHANT_LINES`; `:44–48` `VERDICT_SATIETY_LADDER`
  (`spare` −10 flat, `slay` 14→10→6→4, `humiliate` 16→10→6→4); `:51–55` `VERDICT_CROWD_DELTAS`; `:70–72` thresholds
  50 / 40 / 55; `:112–125` `verdictChant`; `:167–225` `verdictPayout`.
- `src/game/spectacleInterventions.ts` (1,114 lines): `withVerdictMemory` `:888–942` (headlines `:904–909`, bodies
  `:910–915`, chronicle entry with `speakers: ['The Praeco', 'The Tiers']` `:918–926`, history append `:930–934`, deeds
  `:936–940`); `spectacleVerdict` `:959–1114` (gate `:964–972`, trial refusal `:973–980`, pre-thumb crowd + payout
  `:987–999`, humiliate `:1001–1050`, slay `:1053–1080`, spare `:1083–1113`).
- `src/game/crowdMoodEngine.ts` diff: `deriveCrowd` now folds `combat.spectacleVerdictPayout.applied` when finite,
  else `LEGACY_VERDICT_DELTAS`, through `normalizeCrowdForVerdict`. `src/game/saveSystem.ts` diff: imports
  `normalizeVerdictHistory`, adds `arenaVerdictHistory: (value) => normalizeVerdictHistory(value)`.
- `src/game/arenaShow.ts` (1,876 lines): `resolveFall` `:1103–1125`; `handleDeath` `:1147–1174` (pushes event
  `kind: 'defeat'` `:1154–1161`, logs “falls on the sand” `:1162–1167`, `resolveFall` `:1168`); `finishShow`
  `:1190–1214`; `checkFinish` `:1216–1229` (victory only when every enemy has `hp <= 0`); lethal calls at `:1318`,
  `:1353`, `:1394`; `settleUnhandledDeaths` `:1181–1188`.
- `src/game/arenaBarker.ts` (475 lines, unmodified): `:2` “the praeco's voice over the sand”; `:105`, `:191`, `:196`,
  `:210`, `:213–214`, `:220`, `:225`, `:237–239` quoted below.
- `src/game/actaDiurna.ts` (336 lines, full read): `:2`, `:24–26` (`NAME 'Acta Diurna'`, `SUBTITLE 'Forum · Posted
  Acts of the City'`, `CATEGORY 'Forum Gazette'`), `:29` `HEADLINE_MAX = 140`, `:32–35` fallback lines, `:46–51` site
  `(2.9, 8.95)` 2.2 × 0.5 m, `:148–166` `newestActaChronicle`, `:211–238` board lines, `:241` `ACTA_FACE_LINE_MAX = 56`,
  `:263–316` inscription (`CYCLE n — "headline"` / `HOSTILE WAR · n POWER(S)` or `PAX` / `UNANSWERED — "title" — actor`),
  `:323–331` crier lines, `:335` blurb.
- `src/components/ImperiumWorld3DView.tsx`: `:1385` “Acta Diurna — the Forum's bronze notice board”; `:2838–2846`
  spectator placards (`'THUMBS DOWN', 'POLLICE VERSO'` at `:2838`, `:2844`; `'MORS VEL GLORIA'`, `'SIC SEMPER LUSOR'`);
  `:3966` “The Libitinarius, a grey lictor, and the live remains count on the slab”; `:3988–3999` the lictor rig.
  `docs/living-cast-arena.md:45` reproduces the placard list.
- `src/components/CombatArena3D.tsx` verdict block (grep, `:7400–7656`): `:7406–7431` trial branch (`data-testid=
  "spectacle-verdict"`, `data-trial="true"`, “Trial of the Thumb”, “A nonlethal vetting rite · no purse · no XP · no
  career marked”, “The slay thumb is refused here.”); `:7508–7521` chant line (“The tiers chant “…” — obey the
  pre-thumb chant for +6 favour; ignore it and pay −4.”); `:7524` “The Thumbs:”; `:7528–7608` the three buttons; receipt
  `:7612–7649` (`:7628` “The verdict receipt · {choice} · the mob remembers”; `:7631–7641` the favour equation; `:7643–7648`
  “Crowd favour A → B · boredom A → B · bloodlust A → B · repeat {choice} sates from here.”).
- `src/game/arenaGear.ts:182–190` “Wooden Rudis of Mockery” (lore: “The rudis frees a veteran; this one only frees the
  crowd to laugh at him.”); `src/game/arenaTrial.ts:5`, `:9`; `src/game/firstBloodThumb.test.ts:1–182` (the Mädchen
  first-blood matrix: only `slay` removes the male Unterkind, queues remains, writes the execution deed).
- Term census: `for w in pollice verso missio rudis iugula mitte acclamatio album libellus tessera; do grep -rniw "$w" src docs …`
  → pollice 3, verso 3, missio 0, rudis 8, iugula 0, mitte 0, acclamatio 0, album 0, libellus 0, tessera 0. All
  `pollice`/`verso` hits are the two placards + `docs/living-cast-arena.md:45`; the `rudis` hits are the armory item
  (`arenaGear.ts:182–190`), its guide rows (`docs/arena-breeding-gambling.md:348`, `:697`, `:864`).
- `git diff -U3 -- 'src/game/*.ts' ':!*.test.ts' | grep '^+.*[Bb]elief'` → **no output**; `grep -i belief` in
  `src/game/actaDiurna.ts`, `src/game/actaDiurna.test.ts`, `src/components/ImperiumWorld3DView.tsx` → **0 hits**. The
  brief's “Acta Diurna belief” is **not in the tree**: the only belief vector is the Wave-89 `propagandaBelief`
  (`src/game/saveSystem.ts:918–927`, `src/game/propagandaEngine.ts:291–299`, `src/game/npcSentiment.ts:40–43`).
- Not run: `npm test`, `npm run lint`, `npm run build`, any browser/E2E. This is a read-only doctrinal seat; every
  claim above is source-read or a grep census.

## Findings

### What is right (do not lose in the fix)

- **The thumb is singular and irreversible.** One call, second refused (`spectacleInterventions.ts:970–972`); no vote,
  no council, no reroll. The tiers advise (chant), the editor decides.
- **The body has a destination.** `slay` → remains + `execution` deed; `spare` → no deed, victim stays on the roll
  (`spectacleInterventions.ts:936–940`, `:1053–1080`; `firstBloodThumb.test.ts:114–137`). *Libitinarius* is the right
  word for the undertaker and is used as a name, not a decoration (`arenaBarker.ts:191`, `:238`; combat text “given to
  the Libitinarius”, `spectacleInterventions.ts:1059`-ish outcome text).
- **`praeco` is the right voice for the herald** (`arenaBarker.ts:2`, `:78–80`), and the chronicle's speakers
  `['The Praeco', 'The Tiers']` (`spectacleInterventions.ts:923`) are a correct pair: herald and crowd, no narrator.
- **Trial of the Thumb is a nonlethal rite** and the slay thumb is refused in-world (`spectacleInterventions.ts:973–980`;
  `CombatArena3D.tsx:7406–7431`): a *probatio* without the *iugula* is an institutionally coherent exception.
- **The armory already knows what a *rudis* is** (`arenaGear.ts:190`), and the arena guide already names it as the
  gladiator's prize (`docs/arena-breeding-gambling.md:697`).
- **The Wave-96 arithmetic is honest**: `verdictPayout` is the single source for the button chip, the receipt and the
  applied crowd delta (`verdictMemory.ts:167–225`; `crowdMoodEngine.ts` diff; `CombatArena3D.tsx:7631–7648`).

### Findings table

| ID | Sev | Evidence (file:line / command) | Impact | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| H-01 | **High** | `src/game/arenaShow.ts:1147–1174` (defeat event, “falls on the sand”, `resolveFall` on the lethal blow) → `:1216–1229` `checkFinish` (victory only at all enemy `hp <= 0`) → `src/game/spectacleInterventions.ts:967–968` (verdict refused unless `phase === 'victory'`); `docs/arena-breeding-gambling.md:272` “The thumbs never change *who* died — the sand already decided that”; contradicting the deed/remains code at `spectacleInterventions.ts:1002–1004` and `:936–940` | The defining Roman ritual — the editor's *missio* over a beaten, living man — is inverted into a vote on a corpse; “spare” is a paper reprieve; the praeco says “the sovereign stays the blow” (`arenaBarker.ts:213`) after “MORS!” (`:196`) and after the fall was logged; the guide states a rule the code no longer follows (slay/spare do change who is given to the Libitinarius) | **W2-HIST-97-01** below: hold the last enemy as *yielded*, not dead, until the thumb falls; `slay` commits the `defeat` event/fall, `spare`/`humiliate` release him alive. Correct `docs/arena-breeding-gambling.md:272` in the same change |
| H-02 | **Medium** | `src/game/verdictMemory.ts:33–37` (`'the tiers bay for blood'`, `'they want a jest'`, `'they would see mercy'`); displayed at `CombatArena3D.tsx:7508–7521` (`The tiers chant “…”`) and inside the receipt `:7631–7641`; census: `iugula 0, mitte 0, missio 0, acclamatio 0`; only thumb Latin is the placards `POLLICE VERSO` (`ImperiumWorld3DView.tsx:2838`, `:2844`) | The most audible line of the new verdict moment has no Roman voice; the one thing the cavea historically shouted at a beaten gladiator (*mitte!* / *iugula!*) is missing from the game and from its guide | Put the attested cries first with a plain-English gloss beside them (`IUGULA! — cut him down` / `MITTE! — let him go`; a glossed coined cry for the third thumb), in chant line, button, receipt and chronicle body; keep the current English as the gloss, not the headline |
| H-03 | **Medium** | grep `-iw editor` in `arenaShow.ts`, `spectacleInterventions.ts`, `crowdMoodEngine.ts` → no output; UI “The Thumbs:” `CombatArena3D.tsx:7524`; barks “the sovereign stays the blow” `arenaBarker.ts:213`, “by the sovereign's grace” `:239`; humiliate button “rivals −2 atk / −1 arm” `:7599` | The institution is right (one man decides) but is never named: Rome called him the *editor* (the *munerarius* who paid for the games); “sovereign” is the game's modern word and hides the role the player is actually playing at the sand | Name the role once per surface: verdict heading line “The thumb of the editor — *pollice verso*”; chronicle act opens “Edictum editoris — …”; add one sentence in `docs/arena-humiliation-verdict.md` on who may spare or condemn (the editor alone; the tiers only acclaim) |
| H-04 | **Medium** | `src/game/actaDiurna.ts:2` and `:335` (“bronze notice board … re-inked each dawn by the state criers”); `:26` `CATEGORY 'Forum Gazette'`; `docs/civic-life-and-quarter.md:322` (“a bronze notice board”); `ImperiumWorld3DView.tsx:1385` | Wrong medium: the Roman *acta diurna* were written notices (whitened boards / papyrus) read aloud and copied — bronze was for permanent law; “Gazette” is a 16th-century Venetian coinage, not a Roman word | Copy-level now: category → `Acta` (or `Acta Diurna`), board label/subtitle to the *album* register (`ALBUM · Acta Diurna`); keep the bronze slab as the deliberate neo-Roman hybrid only if the blurb says so (“neo-Roman bronze”); a texture/rename pass is the runner-up's step 2 |
| H-05 | **Medium** | `src/game/spectacleInterventions.ts:904–915` (`Arena verdict — humiliate: X as Rubber Chicken`; `… slay: X is given to the Libitinarius`; `… spare: X lives on the sand`; bodies in modern journalism prose); `actaDiurna.ts:32–35` fallback lines; `:263–316` face template; `:323–331` crier lines | The Acta Diurna is the city's Roman register, but its newest act reads like a police blotter; the formulaic, impersonal *actum* register of the Roman notice is absent; the fine Latin-adjacent “given to the Libitinarius” is buried mid-headline | Keep ids and data shapes; write the headline as an actum (`ACTUM — in harena: …`), move the plain sentence to the body, keep the crier's spoken voice as is; one paragraph in `docs/arena-breeding-gambling.md:274` showing the new headline and the Latin gloss |
| H-06 | **Low** | `docs/arena-humiliation-verdict.md:3` “a third thumb beside Spare and Slay”; three co-equal buttons `CombatArena3D.tsx:7528–7608`; Roman *missio* had two outcomes (release or death); `grep -iw "ludibrium\\|ludibrio"` → 0 | The game's own third verdict is presented as if it were a Roman thumb; a reader learns a false Rome | Gloss it as the Neo-Roman third thumb in the tooltip and the guide (“the third thumb is Neo-Roma's — Rome knew only *mitte* or *iugula*”); in-world voice: `LUDIBRIUM` (coined, flagged) |
| H-07 | **Low** | `CombatArena3D.tsx:7628` “The verdict receipt · {choice} · the mob remembers”; `docs/arena-breeding-gambling.md:274` “a receipt … stays for all three choices”; ledger metaphor already in-world (`arenaBarker.ts:214` “the praeco notes it in the ledger”, placard `THE LEDGER REMEMBERS` `ImperiumWorld3DView.tsx:2841`) | “Receipt” is modern commercial English for a Roman ritual record; but the game's bureaucratic-ledger register is deliberate and consistent | Not a rename: keep the receipt, add the Roman record name beside it (“the acta of the verdict”) or in the chronicle act only; no code needed |
| H-08 | **Low** | `arenaGear.ts:182–190` (“The rudis frees a veteran …”), `docs/arena-breeding-gambling.md:697`; `missio 0`, `rudis` never in the verdict block `CombatArena3D.tsx:7400–7656` | Missed opportunity: the *rudis* — the wooden sword given to a freed gladiator — is already in the game as a mock prop and as the guide's gladiator prize, but a spared gladiator is never granted one; the one positive Roman meaning of “spare” is unused | Optional follow-up: a spared house gladiator/slave is recorded as *rudis* granted (a line in the receipt and the chronicle body); no new item or stat |
| H-09 | **Low** | `ImperiumWorld3DView.tsx:2838`, `:2844` `'THUMBS DOWN', 'POLLICE VERSO'`; `docs/living-cast-arena.md:45`; the verdict logic nowhere says which direction spares (`spectacleVerdict` reads only `'spare'|'slay'|'humiliate'`) | The placard equates thumbs-down with *pollice verso*; the direction (down = death) is a 19th-century painting convention, not Roman evidence — as a mob placard it is harmless, as a rule it would be a myth | Do not encode a direction in the verdict UI; if the placard is ever rewritten, use `MITTE!` / `IUGULA!` |

### Missed opportunities (not defects)

- **The victim never asks.** Rome's loser raised a finger (*ad digitum*) to beg *missio*; here he is simply at 0 HP
  (`arenaShow.ts:1216–1229`). A yield gesture/death-hold before the verdict would make the thumb an answer to a
  request, not a choice about a body — this is what W2-HIST-97-01's `yielded` state restores.
- **No lictor at the sand.** A grey lictor stands at the Libitinarius slab in the city (`ImperiumWorld3DView.tsx:3966`,
  `:3988–3999`) but no one in the arena carries out the sentence or escorts the spared; the executioner actor models
  in the cavea are placard-holders (`:2841`, `:2845`).
- **The victim's status does not change the grammar.** The same three buttons appear for a branded child in the
  Mädchen first-blood rite (`firstBloodThumb.test.ts:92–98`) as for a volunteer gladiator; Roman *missio* was not
  status-blind. At minimum the receipt could name the victim's station (slave / prisoner / volunteer / child).
- **The Acta has no calendar.** The inscription says `CYCLE ${cycle}` (`actaDiurna.ts:263–316`); the Roman act was
  dated by day and consul. A neo-Roman `CYCLE` is a defensible compression, but the guide never says so.

## Wave-2 task

### W2-HIST-97-01 — The thumb before the killing stroke (*missio ante mortem*)

- **Goal.** In a verdict-bearing arena show (`combat.spectatorBout` / `combat.arenaShow`), the last enemy's fall is a
  **surrender, not a death**. When the final hostile unit reaches 0 HP, `arenaShow.ts:1147–1174 handleDeath` must not
  emit the `kind: 'defeat'` visual event, the `"<name> falls on the sand."` log line or the death-fall beat; hold the
  unit as *yielded* (e.g. `rt.yieldedId`), reach `phase = 'victory'`, and let the thumb commit the fate.
  `spectacleVerdict(..., 'slay')` releases the deferred `defeat` event + fall beat + Libitinarius record;
  `'spare'` and `'humiliate'` release the victim alive (no `defeat` event, no “falls on the sand” log; add a
  rise/withdraw exit beat). Only then is the praeco's “the sovereign stays the blow” (`arenaBarker.ts:213`) literally
  true, and the guide's `docs/arena-breeding-gambling.md:272` must be rewritten to say the thumb decides the body.
- **Files.** `src/game/arenaShow.ts` (`handleDeath`, `checkFinish`, `finishShow`, one `releaseYielded(victim, outcome)`
  helper); `src/game/spectacleInterventions.ts` (`spectacleVerdict` slay/spare/humiliate branches call the release; keep
  the `spectacleVerdict` `phase === 'victory'` gate and the trial no-slay rule); `src/game/arenaBarker.ts` only if
  the `defeat`/`mercy` beat timing moves with it; `src/components/CombatArena3D.tsx` only the verdict-commit wiring
  (the overlay already opens at `phase === 'victory'`); new `src/game/verdictAnteMortem.test.ts`;
  `docs/arena-breeding-gambling.md:272` and `docs/arena-humiliation-verdict.md:20`. No other file.
- **Acceptance (commands).**
  1. `./node_modules/.bin/tsx --test src/game/verdictAnteMortem.test.ts` — (a) a victory-ready show holds the last
     enemy with `phase === 'victory'`, **no** `kind: 'defeat'` visual event for that unit and **no** `"falls on the
     sand"` log line; (b) after `spectacleVerdict(..., 'slay')` exactly one `defeat` event, one remains record and one
     `execution` deed exist; (c) after `'spare'` and `'humiliate'` zero `defeat` events exist for that unit and no
     remains / kill deed is written; (d) the same show driven through a non-verdict path (no spectatorBout / no
     arenaShow) still emits the `defeat` event on the lethal blow exactly as today.
  2. `./node_modules/.bin/tsx --test src/game/firstBloodThumb.test.ts src/game/verdictMemory.test.ts src/game/arenaBarker.test.ts src/game/arenaShow.test.ts` — all pass unchanged (the Mädchen matrix, the satiety ladder, the chant thresholds and the receipt strings are not edited).
  3. `npm run lint` (exit 0) and `npm test` (0 fail).
- **Out of scope.** No change to `VERDICT_SATIETY_LADDER`, chant thresholds, favour numbers, deed ids
  (`execution`, `arena_humiliation`), chronicle id, speakers or receipt strings; no fourth thumb and no rename of the
  three; no change to the slay/spare/humiliate costs; no Trial-of-the-Thumb rule change; no new art, GLB, audio or E2E
  (the existing arena GPU E2E is not re-run here); non-arena combats and the Mädchen blood-rite bookkeeping outside the
  show are untouched; no Latin copy (that is the runner-up).
- **Runner-up.** **W2-HIST-97-02 — Let the tiers speak Latin**: `VERDICT_CHANT_LINES` (`verdictMemory.ts:33–37`) and
  the chant line / receipt lead with `IUGULA! — cut him down` (slay), `MITTE! — let him go` (spare) and a glossed
  coined cry for humiliate; the editor is named once (“the thumb of the editor — *pollice verso*”);
  `CATEGORY 'Forum Gazette'` → `Acta` (`actaDiurna.ts:26`). Zero engine risk, test via
  `./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts` plus the verdict overlay's existing assertions; it is
  the right patch if W2-HIST-97-01 cannot fit one wave.

## Confidence

**High** on the source-level facts: every line above was read in this session (verdict engine, arena show, barker,
Acta, verdict overlay, armory, tests); the term census and the “no belief” diff search are reproducible commands, and
both returned what is quoted. **Medium** on the institutional reading: the *missio* / *ad digitum* / *iugula* / *mitte*
reconstruction, the written-not-bronze nature of the *acta diurna*, “Gazette” being post-Renaissance, and “thumbs down
= death” being a 19th-century convention are standard classical scholarship from the seat's own knowledge — **no
external source was consulted in this session**, and none is cited as if fetched. **Low** on anything about how the
live arena show behaves at runtime: I ran no test, no lint, no build and no browser; the `defeat`-before-verdict order is
established from `arenaShow.ts:1147–1229` and the `phase === 'victory'` gate, not from a running bout.

**Unverified list.**
- No `npm test` / `npm run lint` / `npm run build` / E2E run in this seat (read-only doctrinal review).
- The Wave-96 accepted brief and synthesis could not be read: `docs/gamedev-team/wave-96` contains only
  `02-test-parity-gate.md`.
- Whether the non-show `spectatorBout` path (without `arenaShow`) reaches `phase === 'victory'` through the same
  `handleDeath` — the W2 acceptance item 1(d) is written to force that question to be answered by its author.
- Line ranges for the verdict overlay (`CombatArena3D.tsx:7400–7656`) come from a line-numbered grep of the current
  dirty file, not from a full read; the quoted strings are verbatim from that grep.
- The “Acta Diurna belief” named in the task brief is **not in the tree** (0 hits; the only belief vector is the
  Wave-89 `propagandaBelief`); I did not treat it as evidence.
- Historical background (Juvenal's *verso pollice*, the *mitte/iugula* acclamations, the *acta diurna* medium) was not
  re-verified against an external source in this session.

---
*Only this report was written in this seat's turn: `docs/gamedev-team/wave-97/01-historian.md`. No source, test or git state was modified; no commit.*
