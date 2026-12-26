# Deus Ex Machina — Markus Vellus Review

**Seat 12 — Deus Ex Machina (Markus Vellus) · Wave 216 elicitation review · read-only at HEAD `5c90f73` (2026-12-26).**
**Question:** Does the game read as Atlantis propaganda the Shadow Councillor himself would sign — and where does Markus Vellus find it weak, off-message or unconvincing doctrine for his city?

## Verdict

**Conditional pass (C+). No P0. Two P1 and four P2 remain — all of them in the written doctrine or in one branch of the seizure, none in the architecture.**

Wave 207 did what I demanded of it. The bond is broken in fact now: the consort passes through `consumeSentient`, the marriage is cleared, the husk leaves the citizen roll and an Asylum record marked `Shadow-broken` at psyche 0 is written (`src/game/jungenEngine.ts:1237-1245`); the heir and guard paths get the same record (`:1247-1261`). Wave 208 names the victim in the after-cycle digest (`:1387`). I do not reopen my 206 F3. The engine, on the shadow's own art, is now a thing I would sign.

The page is not. My camp book still tells every boy he can borrow the Eugenicist's Legion, Venator or Oracle as a sharper mind (`doctrine/jungen-manual.md:20`) for a rite that consumes a human subject into a beast hybrid (`doctrine/atlantis-jungen.md:46`). The shadow page still says the shadow 'strikes whoever stands nearest' and can leave its victim 'tortured to death underground' (`doctrine/atlantis-jungen.md:21`) — a sentence the engine never enacts and a death no code path writes. It promises the seized Psychiatrist that 'she joins the Asylum rolls herself' (`:22`), but the psychiatrist branch only sets `hired: false` and writes no record (`src/game/jungenEngine.ts:1254-1257`; probe below). It still promises a 'pacified informant' the engine never produces (`:43`), and never names the two-strike cap (`doctrine/zersetzung-and-propaganda.md:14` against `src/game/propagandaEngine.ts:166`).

And the one piece of my canon the last waves put on a ledger — 'the Mirror' — is §16.1's `Speculum Mentis`, the Imperator's living, read-only archive in the Sanctum Umbrale, not an asylum filing clerk (`doctrine/theory-codex/doctrine-prompt.json:966,972,990` against `src/game/jungenEngine.ts:1233,1387`). The player cannot check me on it: `/api/docs` still serves only the 16 flattened `doctrine/*.md`, never the 19-volumen canon (`server.ts:980-990`).

**Grade: C+ / conditional pass.** I would sign the engine. I do not sign the catechism until the sentences match the machine.

**One-line answer.** Since 207 the shadow breaks what you love and keeps the record; but the doctrine a player reads is still the Wave-204 edition, still softer than the shadow it describes, and still calls my Imperator's Mirror the madhouse's keeper.

### What moved since 206

- **207 — the archive.** `commitSeizureVictim` (`src/game/jungenEngine.ts:1222-1262`) routes the consort through `consumeSentient`, clears the marriage and commits `Shadow-broken` at psyche 0; heirs and guards are committed too. My 206 F3 is closed.
- **208 — the digest.** `jungenSeizureDigestNotes` (`src/game/jungenEngine.ts:1380-1390`) names each victim; consumed by `buildCycleDigest` (`src/components/CycleLedgerDigest.tsx:135`).
- **209–210 — browser proofs** of the consort digest and the affinity-10 stranger fallback.
- **211–215 — the symmetric Zersetzung cap.** `zersetzungAttemptsThisCycle` (`src/game/zersetzungResolver.ts:372-402`) reads the shared ledger plus the slipped Junge attempts; cap reopened, reclosed and office-closed-by-junge proofs. None of it is a lore deliverable.

## Evidence inspected

- Wave docs read: `docs/gamedev-team/wave-206/12-deus-ex-machina.md` (167 lines), `wave-206/00-synthesis.md`, `wave-215/00-synthesis.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`, README rows 206–215, LEARNINGS 1280–1373, the `lex-gamedev-team` SKILL and my seat brief. Wave-216 sibling reports 01, 02, 05, 06, 08, 10 opened; the Wave-2 titles of the nine seats present when checked read via `awk` (no title collision).
- `git rev-parse HEAD` → `5c90f730aeb5cfaa68e80d2c32d59b7930fe696b`; `git status --short` → only pre-existing edits to `SKILL.md`, `ELICITATION-CADENCE.md`, `REPORT_TEMPLATE.md` and untracked `seats/`, `wave-216/`; `src/` clean before this report.
- Read at the cited lines: `doctrine/atlantis-jungen.md:10-50`, `doctrine/jungen-manual.md:1-40`, `doctrine/zersetzung-and-propaganda.md:1-40`, `src/game/jungenEngine.ts:1120-1262,1279-1390`, `src/game/jungenEngine.test.ts:360-415`, `src/game/propagandaEngine.ts:155-195`, `src/game/zersetzungResolver.ts:365-410`, `server.ts:970-1000`, `src/components/ImperiumWorld3DView.tsx:1058-1075`, `doctrine/theory-codex/doctrine-prompt.json:966,972,978,984,990`, `src/game/expandedDoctrineLore.ts:114`, `src/game/culturaeEngine.ts:144-152`.
- `grep -rn 'tortured to death' src` → 0 hits. `grep -rn 'pacified informant' src` → 0 hits; the phrase exists once, in `doctrine/atlantis-jungen.md:43`. `grep -c 'Legion\|Venator\|Oracle' doctrine/jungen-manual.md` → 1 (line 20).
- `grep -rn 'Speculum Mentis' src` → hits at `src/components/ImperiumWorld3DView.tsx:1065,1069,1084,3977`, `src/game/artworkCatalog.ts:419`, `src/game/jungenEngine.ts:1233`, `src/game/culturaeEngine.ts:146-152`, `src/game/expandedDoctrineLore.ts:114`. The 16 served `doctrine/*.md` never name a Mirror as the Asylum's archive.
- Executed probe (not in the repo): `./node_modules/.bin/tsx /tmp/deus216_probe.ts` → exit 0. Seed: `createInitialCampaign`, one enrolled Junge `heir_j` at darkness 90, `autonomousAgents: []`, `familyPsychiatrist: { hired: true, quality: 2, cycles: 0, treated: [] }`. It prints the pick, the post-seizure household, Asylum count and the chronicle headline (quoted below).
- Wave 216 overlap noted: 05-storyteller S-05 is the same Speculum Mentis naming defect as D-06; 08-programmer F-01 / 01-redteam are the office slip-counter blind spot, which touches the same `propagandaEngine.ts:172-180` helper but is not my D-05. I make no claim on those fixes.

### Quoted lines (exact)

```text
doctrine/jungen-manual.md:20
  ... step under the needle to borrow a sharper mind — Legion, Venator, Oracle — and walk out wearing it.
doctrine/atlantis-jungen.md:21
  ... He strikes whoever stands nearest — a brother of his gang, a citizen, a guard, or the Psychiatrist herself ...
doctrine/atlantis-jungen.md:22
  ... if he seizes her, she joins the Asylum rolls herself.
src/game/jungenEngine.ts:1254-1257
  if (victim.kind === 'psychiatrist') {
    const fp = state.familyPsychiatrist;
    if (!fp) return state;
    return { ...state, familyPsychiatrist: { ...fp, hired: false } };
  }
```

### What §16.1 actually says (canon JSON, exact excerpts)

```text
doctrine/theory-codex/doctrine-prompt.json:966 — "There shall be created a unique class of entity known as the 'Speculum Mentis' (Mirror of the Mind). It is not a citizen, nor a successor, but a living, spiritual archive of the reigning Imperator. ... under the direct operational command of the Manus Velium."
doctrine/theory-codex/doctrine-prompt.json:972 — "The Speculum Mentis shall be granted absolute, passive, read-only access ... It is forbidden from initiating independent action or communication."
doctrine/theory-codex/doctrine-prompt.json:990 — "... Any attempt to access, copy, or influence it ... punishable by immediate, total oblivion of the perpetrator and their entire lineage (§1.2)."
```

### Psychiatrist seizure probe (exit 0)

```text
$ ./node_modules/.bin/tsx /tmp/deus216_probe.ts
pick {
  id: 'family_psychiatrist',
  name: 'the family psychiatrist',
  kind: 'psychiatrist'
}
hired after: false
asylum count: 0
asylum kinds: []
chronicle headline: The shadow took him: Octavius Vex breaks the family psychiatrist
chronicle body ends: ... without your leave. His darkness falls to 58. Anyone is fair game.
```

### Wave 206 carry check (current tree)

| 206 item | Wave-216 state | Evidence |
| :--- | :--- | :--- |
| F1 camp book splice | still open | `doctrine/jungen-manual.md:20` |
| F2 shadow-seizure doctrine | still open, and now omits the 207 archive | `doctrine/atlantis-jungen.md:21`; `src/game/jungenEngine.ts:1166-1182` |
| F3 bond severed in fact | **closed by 207** | `src/game/jungenEngine.ts:1237-1245` |
| F4 pacified informant | still open | `doctrine/atlantis-jungen.md:43` |
| F5 twice-a-cycle cap un-named | still open | `doctrine/zersetzung-and-propaganda.md:14` |
| W2-LORE-206-01 Elara; W2-HARNESS-206-03 canon JSON | not landed | `src/components/ImperiumWorld3DView.tsx:6833`; `server.ts:980-990` |

## What is strong (keep)

- The 207 archive is real: consort via `consumeSentient` with `asylumRecord(..., 'Shadow-broken')` and `spouseAgentId` cleared (`src/game/jungenEngine.ts:1237-1241`); citizens leave the roll (`:1243-1245`), heirs and guards land in the Asylum (`:1247-1261`). My 206 F3 is closed.
- The victim order is deterministic: gang brother → most-invested bond (consort first, then sworn / 50+ by affinity, ties to the lower id) → any named citizen → family psychiatrist → guard (`src/game/jungenEngine.ts:1130-1182`). Determinism is what makes the cruelty legible.
- The threshold is still 85 with a deterministic 25–50 drop, so the same Junge cannot seize twice in one cycle (`src/game/jungenEngine.ts:58,82-83,1282,1302`).
- The symmetric cap proved across 211–215 and the shared attempts helper (`src/game/zersetzungResolver.ts:372-402`) are the shadow's patience written as arithmetic. The office-counter blunder is 01/08's finding, not reopened here.
- The after-cycle digest names the victim (Wave 208) and the Asylum card shows `Shadow-broken` (05's S-04 close, verified there). The seizure is no longer a dimensionless affinity drop.
- `pickInvestedCitizen` and the seizure still read as the Manus Velium at work, not as a bolted-on subsystem: §13.6 charters it and §A.10 grants its treasury (`doctrine/theory-codex/doctrine-prompt.md:896,1208`).

## Findings

| ID | Severity | Evidence file:line or command output | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| D-01 | P1 | `doctrine/jungen-manual.md:20` against `doctrine/atlantis-jungen.md:46` and `doctrine/eugenics-doctrine.md:18`; `grep -c 'Legion\|Venator\|Oracle' doctrine/jungen-manual.md` → 1. | The camp book in the player's hands tells every boy the Officina lends him the Eugenicist's three strains; the school doctrine says beast + human subject + mutagen → named hybrid. Rite four of the manual is a rite the engine never performs. Carried from 206 F1 / W2-DEUS-201-01. | Rewrite line 20 to the beast-and-subject hybrid; strike the three strain names. |
| D-02 | P1 | `doctrine/atlantis-jungen.md:21` against `src/game/jungenEngine.ts:1166-1182` and `:1130-1157`; `grep -rn 'tortured to death' src` → 0 hits; archive at `:1237-1261`, note at `:1387`. | The paragraph a reader meets first says 'nearest' and lists guard before psychiatrist, omits the invested bond (consort → sworn / 50+) and the Wave 207 Mirror archive, and promises a death underground no code writes. A player who reads the doctrine and then loses their consort is told a different shadow took her. | Rewrite the bullet to the true order and end-state: gang → invested → named citizen → psychiatrist → guard; every victim is committed `Shadow-broken` at psyche 0 and the consort marriage is cleared; drop the underground death. |
| D-03 | P2 | `doctrine/atlantis-jungen.md:22`; probe output above (exit 0): pick `family_psychiatrist`, after seizure `hired after: false`, `asylum count: 0`; `src/game/jungenEngine.ts:1254-1257` only sets `hired: false`; `src/game/jungenEngine.test.ts:408-409` asserts the pick only. | The one sentence about the Psychiatrist's own fate is false in play: she vanishes from the household and never joins the Asylum rolls. The test covers who is picked, not what happens to her. | In the psychiatrist branch, commit her to the Asylum with a `Shadow-broken` record (add the origin kind at `src/game/types.ts:161` or a distinct record), plus a test asserting `asylumInmates.length === 1`; or strike the promise and write what actually happens. |
| D-04 | P2 | `doctrine/atlantis-jungen.md:43`; `grep -rn 'pacified informant' src` → 0 hits; `src/game/zersetzungResolver.ts:395-399` implements only the walking ghost. | Doctrine promises a Zersetzung target ends 'as a walking ghost, or break into a pacified informant'. The engine only ever delivers the ghost; a player who plays to turn a rival can never see it happen. Carried from 206 F4. | Implement the informant outcome or strike 'or break into a pacified informant' from the rite bullet. |
| D-05 | P2 | `doctrine/zersetzung-and-propaganda.md:14` against `src/game/propagandaEngine.ts:166` (`ZERSETZUNG_TARGET_CYCLE_CAP = 2`) and `src/game/zersetzungResolver.ts:372-402`. | 'Until nothing verifiable remains' sits unqualified beside a hard two-strikes-per-target-per-cycle cap the school shares. The cap is the shadow's patience, not a bug; only its absence from the doctrine makes it read like a lie. Carried from 206 F5. | Add one sentence naming the shared cap and its rhythm. Leave the office slip-counter fix to 01/08's W2-RT-216-01 / W2-PROG-216-01. |
| D-06 | P2 | `src/game/jungenEngine.ts:1233,1387`; `src/components/ImperiumWorld3DView.tsx:1065,3977`; `src/game/artworkCatalog.ts:419`; against `doctrine/theory-codex/doctrine-prompt.json:966,972,990` (Speculum Mentis is the Imperator's passive, read-only archive in the Sanctum Umbrale, under the Manus Velium) and the correct rendering at `src/game/culturaeEngine.ts:144-152`. | The ledger's 'the Mirror has archived the bond' turns §16.1's living Imperial archive — 'forbidden from initiating independent action or communication' — into the asylum's filing clerk. The name is also on the ward landmark and a painting caption. Same defect as 05-storyteller S-05. | Keep `Speculum Mentis` for §16.1 alone: call the seizure outcome the Asylum's `Shadow-broken` record (or coin a distinct name and define it in doctrine). Coordinate with W2-LORE-216-01. |

Severity reading: D-01 and D-02 are P1 because the two most-read Jungen doctrine pages contradict the mechanic the last ten waves built; D-03 to D-06 are real but recoverable — one branch, three sentences, one name.

### The two P1s in my own voice

D-01 is not a typo; it is a small theological error. It tells the cheapest of my sons that the Officina lends minds like library books. The splice takes a life and leaves a named beast wearing it — that is the majesty of the rite; the manual must not promise a library card instead.

D-02 is the wound the last waves reopened: I asked for the invested-bond priority to be written into the doctrine, the engine then went further and made the bond an archive, and the page says neither. A catechism that describes a less terrible shadow than the machine runs is not propaganda. It is a disclaimer.

## Wave-2 task

### W2-DEUS-216-01 — Make the shadow's catechism tell the shadow's truth

- **Goal:** one pass over the Jungen and Zersetzung doctrine so every claim about the seizure, the splicing rite, the Zersetzung end-state and the cap agrees with the engine at HEAD, and the psychiatrist's promised Asylum fate becomes true or is struck.
- **Files:** `doctrine/atlantis-jungen.md` (21–22, 43); `doctrine/jungen-manual.md` (20); `doctrine/zersetzung-and-propaganda.md` (14); the psychiatrist branch `src/game/jungenEngine.ts:1254-1257` and `src/game/types.ts:161` only if the lead takes the commit-her option; `src/game/jungenEngine.test.ts` for the outcome assertion. No other file.
- **Acceptance:**
  1. `atlantis-jungen.md:21` names the true order — gang brother → most-invested bond (consort first; else sworn partner / affinity ≥ 50) → named citizen → family psychiatrist → guard — says every seizure commits a `Shadow-broken` Asylum record at psyche 0, and drops 'tortured to death underground'.
  2. `jungen-manual.md:20` describes the beast + subject + mutagen hybrid; `grep -c 'Legion\|Venator\|Oracle' doctrine/jungen-manual.md` → 0.
  3. No doctrine promises a 'pacified informant' unless the engine has one; `grep -rn 'pacified informant' doctrine` → 0.
  4. `zersetzung-and-propaganda.md` names the shared two-strikes-per-target-per-cycle cap.
  5. Either a psychiatrist seizure writes an Asylum record (test: pick psychiatrist → `checkJungenShadowSeizure` → `asylumInmates.length` 1) or no doctrine says she joins the rolls; `npm test` ≥ 318 pass / 0 fail and `npm run lint` exits 0.
- **Out of scope:** no change to the seizure order, threshold, drop, cap value or office counter; no UI/3D/art/audio; no canon JSON or codex work; no edit to the 207–215 proof tests beyond the psychiatrist outcome.
- **Runner-up / next:** the still-open `W2-HARNESS-206-03` — serve the 19-volumen `doctrine/theory-codex/doctrine-prompt.json` from `/api/docs` and add Vol. 16–18 to the in-game codex so a player can read §16.1 and check the Mirror name (also 05's S-04).

Scope note for the lead: the engine half shares `src/game/jungenEngine.ts` with W2-LORE-216-01, so if that task is accepted first, run this as the doctrine-only pass (strike line 22 instead of adding the Asylum record). The three doctrine files are uncontested.

### Open questions (not findings)

- Is 'the Mirror' name intentional? The 207 comment (`src/game/jungenEngine.ts:1233`) calls the asylum archive 'the Mirror (Speculum Mentis §16.1)'. If it is meant, §16.1 needs an amendment that puts the asylums under the Manus Velium's archive; as written the canon gives the Speculum to the Imperator alone.
- Is the 'pacified informant' a plan or a leftover? The canon gives it a home — §U.8 *Laqueus Servilis* at `doctrine/theory-codex/doctrine-prompt.json:1323` — so only the engine is missing. Decide whether 217 writes the code or strikes the phrase.
- Should a seized psychiatrist die, be dismissed or be committed? The doctrine says the third; the branch does the second. The lead should pick the story, not leave both standing.

### Notes for the synthesis

- W2-DEUS-216-01 is doctrine-first: only acceptance 5 touches `src/game/jungenEngine.ts:1254-1257`, which shares a file with W2-LORE-216-01. If both are accepted, let LORE own the file and run DEUS doctrine-only (strike line 22 instead of adding the Asylum record).
- D-06 and 05's S-05 are one naming decision: fold them into one rename (`src/game/jungenEngine.ts:1233,1387`, `src/components/ImperiumWorld3DView.tsx:1065,3977`, `src/game/artworkCatalog.ts:419`). Do not schedule two partial renames.
- My runner-up, W2-HARNESS-206-03, is also 05's S-04 — keep it a single-owner task, not two.

## Confidence

- **High** for D-01, D-02, D-04, D-06: direct line reads and greps at HEAD `5c90f73`; the quoted strings are exact.
- **High** for D-03: an executed engine probe, exit 0, transcript above; the branch is four lines (`src/game/jungenEngine.ts:1254-1257`).
- **Medium** for D-05 and for D-06's severity: both are judgements a second reader could weigh differently (the cap may be deliberately absent from the in-world text; the Mirror name may be a deliberate poetic extension of §16.1). The facts underneath them are read, not inferred.
- **Unverified:** I did not run `npm test`, `npm run lint` or any browser/E2E this wave; 318/318, tsc 0 and fleet 118/102 are quoted from the Wave 215 synthesis and sibling reports. I did not check whether a seized psychiatrist can be rehired after `hired: false`, nor whether `originKind` consumers would accept a sixth value. I did not view the Asylum card or the docs browser; the `/api/docs` handler was read, not hit. Wave gate: `node scripts/gamedev-wave.mjs --wave 216 --no-unit --json` exited 1 only for the five seat reports not yet written (11, 13–16) and the missing synthesis; 0 issues and 0 warnings for `12-deus-ex-machina.md`.
- Judgment: the machine now keeps my shadow's promise; the page has not caught up. These are copy-edits and one branch — the smallest wave-2 task on the board, and the one that makes the other five seats' work legible.

Only file written is this report; no app/tests/git changes.
