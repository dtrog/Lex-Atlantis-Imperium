# The Four Bloods — from First Blood to Mädchen · Elite

**Date:** 2026-12-23  
**Code:** `src/game/madchenBloodRites.ts`, `src/game/madchenEngine.ts`, `src/game/strategyEngine.ts`, `src/components/MadchenOperationsPanel.tsx`  
**Live proof:** `tests/e2e/madchen-blood-rites.mjs` (exit 0, `MADCHEN_BLOOD_RITES_OK`)  
**Receipt:** [madchen-blood-rites-proof.json](art/madchen-blood-rites-proof.json)

A Mädchen does not become Elite just because four drill cycles have passed. Training puts a blade in her hand; four sealed blood rites prove that she can use it in front of the city. The Polity card shows the next rite and the exact three ledgers behind it: bloodlust, slay verdicts and humiliation verdicts.

## The ladder

| Blood | Bloodlust | Slay verdicts | Humiliation verdicts | Meaning |
| --- | ---: | ---: | ---: | --- |
| First Blood | — | — | — | Defeat the arena's **male** Unterkind in the Ludi Unterkind bout |
| Second Blood | 30 | 1 | 1 | One slay **and** one humiliation |
| Third Blood | 45 | 2 | 2 | Two of each verdict |
| Fourth Blood | 60 | 3 | 3 | Three of each — the last blood before Elite |

The thresholds are cumulative. A spare does not advance the rite: it is a victory but no fatality or humiliation tick. The record keeps only a stable `lastBoutId`, so re-settling the same outcome is a no-op. A girl who was already Elite before rites existed keeps all four sealed; a legacy first-blood cycle counts as at least the first blood.

## First Blood is male — without rewriting every Unterkind

The Eugenics orphanage can hold female and male corrupted children; branding does not change a child's sex. The ordinary Unterkind roster therefore stays mixed. Only the Mädchen's First Blood opponent is constrained: `madchenFirstBloodOpponent()` takes the first **male** Unterkind from the orphanage or the explicit male `Unterkind Orphan` fallback. A female `Corrupted Daughter` can stand first in the roster and is skipped, not rewritten.

The live opening bill confirmed the rule with the female sibling deliberately placed first:

> Ludi Unterkind — the Mädchen's First Blood · **Lyra Corvus vs Corrupted Brother**

Then the next bouts took `Second Branded Son`, `Third` through `Sixth Branded Son`. The enemy generator gives this opponent at least 52 HP (or `ceil(live Mädchen attack × 2.36)`) and attack 10, so a first blood is fought and watched for about as long as the house bouts. In the final six runs the victory clock read 14,289 / 14,287 / 14,345 / 14,306 / 14,370 / 14,516 ms.

## Where the rites are wired

1. The enrolled girl's Polity Dossier renders `MadchenOperationsPanel`: `Bloods N/4 · Drills N/4`, state chips (`sealed`, `active`, `locked`), live numeric requirements, and one CTA for the currently active rite.
2. The CTA launches the real `unterkind_practice` real-time show **with that heir's id**; it is not a scripted cutscene.
3. After a victory the player still chooses the Thumb: **slay**, **humiliate** or spare. Only after that choice and settlement does `applyCombatOutcomeBase` call `recordMadchenArenaVictory` and `recordMadchenBloodRiteBout(..., outcome.spectatorBout.boutId)`.
4. `graduateMadchenIfReady` grants the Elite mark and its graduation purse only when **four drill cycles are complete and all four bloods are sealed**. Graduated is a latch, so the reward cannot be paid twice.
5. The Arena card and the launcher share one resolver, `resolveFirstBloodLaunch(campaign, requestedHeirId?)` (`src/game/madchenBloodRites.ts`): a requested enrolled daughter is honoured; otherwise the least-advanced enrolled Mädchen goes (unfinished before Elite, fewest sealed bloods, then array order); with no enrolled Mädchen it returns `{ ok: false, reason: 'Enrol a daughter in the Atlantis Mädchen first.' }`, the **Ludi Unterkind — the Mädchen's First Blood** card is disabled, and the launcher toasts that reason and returns `false` before any fighter is built. The card prints the resolved daughter against `madchenFirstBloodOpponent(campaign)` and never fields the player's own Unterkind.
6. After the fourth blood the guide's next step is the Mädchen Dossier (`madchen-operations-panel`), not the Domus Hub. Every disabled rung shows its `madchenOperationReadiness` reason as visible text linked by `aria-describedby`, and when the next rung is only short on bloodlust the panel offers **Feed the ledger — N wins to go**, which launches the Ludi Unterkind bout for that girl; each win adds 8 bloodlust. After the assassination the card refarms against the next live regulator with the same visible reason and feed control.

The third win in the proof is intentionally instructive: a second slay raises fatalities to two but humiliations are still one, so the third blood remains **active**. It seals only after the next humiliation. The same happens for the fourth blood between wins five and six.

## Reading the settlement: the First Blood aftermath card

A Mädchen bout no longer ends on the sovereign's empty XP tile. `firstBloodAftermath(before, after, outcome)` (`src/game/strategyEngine.ts`, beside the `markusBriefing` it reuses) is a read-only derivation over the campaign pair the settlement already produced. When the settled outcome's `spectatorBout.fighter.kind` is `madchen`, `BattleSummary` (`src/components/BattleSummary.tsx`) renders the pinned `firstblood-aftermath` hero block before its tiles; every other bout keeps the generic summary unchanged.

- **Verdict and seal** — `Verdict · Thumb down / Thumb up / Thumb sideways / No thumb given`, the briefing line, and `First Blood sealed · cycle N` on any victory (the rule is unchanged: a spare, a humiliation and a missing verdict still seal it), or `First Blood still awaits the male Unterkind` for a non-sealing win such as a female victim. `firstBloodSealedNow` is true only on the settlement that actually wrote `firstBloodCycle`; a later win says she already holds it.
- **The numbers that moved** — the heir's XP (`+40`, `ARENA_XP_WIN`) and level, the bloodlust before → after and its change (`+22` on First Blood, `+8` on later wins), and `n/4` from `madchenBloodRiteRecord` with the next rite's `current/required` line. The sovereign gains no XP from these bouts, so the standalone `XP Gained` tile is replaced by an `Heir XP Gained` tile (`battle-summary-heir-xp`), never a bare `+0`.
- **Continue → the ladder** — the continuation hint reads `Continue → Domus → Lineage · open <name>'s Mädchen card`. On a victory with an aftermath, `Continue` dismisses the summary into **Polity → lineage**, where `MadchenOperationsPanel` shows the same `Bloods n/4` ladder, `First Blood` included. Defeats and non-Mädchen bouts still return to their previous theatre.
- **The meter agrees at MORS** — the arena HUD's `madchen-bloodlust-meter` keeps `First blood awaits` through the live bout and switches to `First blood sealed` in the victorious terminal phase where a male Unterkind has fallen (`CombatArena3D.tsx`). The write stays in settlement, so the ledger remains one-time.
- **Legacy seed note** — a pre-rites graduate (`madchen.graduated: true`, as the seeded Mädchen E2E campaign is) is mapped to `4/4` by the existing legacy branch of `madchenBloodRiteRecord`, and Markus's briefing already says "Four bloods are sealed." The card echoes that record verbatim; a fresh four-drill graduate reads `1/4` and `Next: Second Blood`. No ladder rule was changed.

E2E proof: `tests/e2e/madchen-arena-gameplay.mjs` asserts the live `First blood awaits` caption, the post-MORS `First blood sealed` caption, the summary's `First Blood sealed`, `+40` heir XP, `n/4` ladder, absence of the bare XP tile, the `Continue → Domus → Lineage` hint and the lineage landing with the Mädchen panel open. It writes `docs/screenshots/madchen-firstblood-aftermath-live.png` at 1440 × 900. Unit proof: `src/game/firstBloodAftermath.test.ts` (one-time write, verdicts, defeat, non-Mädchen `null`, purity, legacy seed, rendered markup).

## Six real victories, settled ledger

The proof seeds enrolled Lyra Corvus (female, four drills), one female and six male Unterkinds, and 1,200 DA. She enters every bout from the game CTA, wins, gives the displayed Thumb, and waits for the arena to close and the real campaign autosave to change.

| Bout | Opponent | Thumb | Bloodlust | Bloods sealed | Fatalities | Humiliations | Elite? |
| ---: | --- | --- | ---: | ---: | ---: | ---: | --- |
| 1 | Corrupted Brother | slay | 22 | 1 | 1 | 0 | no |
| 2 | Second Branded Son | humiliate | 30 | 2 | 1 | 1 | no |
| 3 | Third Branded Son | slay | 38 | 2 | 2 | 1 | no |
| 4 | Fourth Branded Son | humiliate | 46 | 3 | 2 | 2 | no |
| 5 | Fifth Branded Son | slay | 54 | 3 | 3 | 2 | no |
| 6 | Sixth Branded Son | humiliate | 62 | 4 | 3 | 3 | **yes** |

After bout six the card DOM read `Bloods 4/4 · Drills 4/4`, all four chips `sealed`, no enter button, and `MÄDCHEN · ELITE`. The final autosave confirms `firstBloodCycle: 1`, `graduated: true`, `bloodRites.completed: 4`, `fatalities: 3`, `humiliations: 3`, `bloodlust: 62`.

### Live captures

- [The first blood bill.](screenshots/madchen-rites-first-blood-live.png)
- [First verdict — slay.](screenshots/madchen-rites-first-verdict-live.png)
- [Second blood verdict — humiliation.](screenshots/madchen-rites-second-blood-verdict-live.png)
- [Second blood sealed in the Polity card.](screenshots/madchen-rites-second-blood-sealed-live.png)
- [Fourth blood sealed: Mädchen · Elite.](screenshots/madchen-rites-elite-live.png)

## Proof method and the browser limitation

`node tests/e2e/madchen-blood-rites.mjs` **passed with exit code 0**. This Mac's headless Chrome loses its GPU channel (`GPU state invalid after WaitForGetOffsetInRange`) when a second WebGL arena is mounted, and earlier one-browser runs also lost CDP around bout three. The official proof therefore runs each bout in a **fresh** headless Chrome. After each settlement it reads `localStorage` and hands the same real campaign autosave to the next browser through the in-game **Save → Load Autosave** dialog. It does not patch the campaign state during the run, and no output other than the temporary handoff is written inside the repo. The handoff file is removed after the run.

This is a harness workaround, not a product fix: continuous play through six shows in one interactive browser remains unverified here. The exact screenshots and numbers above are from the successful fresh-browser run. The user's real browser was not driven because Computer Use Chrome access was denied/timed out earlier.

## Gates and files

- `npm run lint` (TypeScript): exit 0.
- `npm test`: **2,431 tests, 2,431 pass, 0 fail** (includes `madchenBloodRites.test.ts` plus the existing eugenics, combat, save-normalizer and Madchen-operation suites).
- `git diff --check`: exit 0.
- Unit tests cover male selection while preserving female Unterkinds, verdict counters, bloodlust thresholds, spare, duplicate bout id, pre-rites graduates, legacy migration and graduation latch only after four drills.

The generated proof manifest records md5/sha256/bytes for the rules, tests, UI and all five screenshots.