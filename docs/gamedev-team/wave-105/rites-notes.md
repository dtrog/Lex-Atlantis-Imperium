# Wave 105 — Rites lane report (w105-rites)

Lane: w105-rites · 2026-12-25 · working tree on top of HEAD `577e6c5`
Workspace: `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`

## Verdict

**PASS.** The owner report — "Second Blood does not work and goes to first blood with only one
unterkind" — is fixed: the blood-rite CTA now resolves the *next* rite's named victim set and every
layer (launcher, combat engine, settlement, combat card) carries it.

| Check | Result |
| --- | --- |
| `npm run lint` | exit 0 (`tsc --noEmit`, clean) |
| `src/game/madchenBloodRites.test.ts` | **18 cases, all pass** (15 pinning cases + 3 Wave-105 cases added in this lane; 2 further Wave-105 cases added by the lead) |
| `combatEngine.test.ts` 20 · `firstBloodAftermath.test.ts` 11 · `firstBloodThumb.test.ts` 6 · `madchenOperations.test.ts` 20 | all pass |
| `npm test` (full) | **268 test files, 268 pass, 0 fail** — 15.2 s, exit 0 |

## What was wrong

Wave 104 gave `recordMadchenBloodRiteBout` the `bloodRite: 2 | 3` marker, but the CTA still ran
`launchSpectatorBout('unterkind_practice', …)` → `madchenFirstBloodOpponent(campaign)` → **one**
Unterkind, `victim:` only, no marker. So Second Blood could never be sealed, and the ladder was
blocked at 1/4 forever.

## Files changed

| File | Change |
| --- | --- |
| `src/game/madchenBloodRites.ts` | new exported `MadchenRiteBoutSetup` + `madchenRiteBoutSetup(campaign, heirId)` — returns the next uncompleted rite's victim set for rites 2 (2 Unterkind) and 3 (3 Unterkind + 1 beast), `null` for rites 1/4 and for a non-enrolled heir. Unterkind come from `campaign.unterkind`; the beast is `campaign.pets[0]` when the house keeps one, else a synthetic `MADCHEN_RITE_BEAST_FALLBACK`. Synthetic orphan/beast ids are collision-checked against the roster (`arena_rite_orphan_2_2`). `recordMadchenBloodRiteBout` additionally refuses a marker whose `victims` array does not match the rite (legacy marker-only calls still pass). |
| `src/App.tsx` | launcher computes `const riteBout = madchen ? madchenRiteBoutSetup(campaign, madchen.id) : null;`; `firstBloodVictim` is only built when there is no rite bout; the `spectatorBout` becomes `{ category, fighter, bloodRite, victims }` for a rite bout and `{ category, fighter, victim }` otherwise. First Blood is unchanged. |
| `src/game/combatEngine.ts` | `bout.victims?.length` branch builds one enemy unit per victim (unique ids `enemy_bout_unterkind_1..3` / `enemy_bout_beast_1`, name + gender, `beastArchetype: 'dire_wolf'` for the beast). Second Blood: two 30 hp Unterkind at her live-attack-scaled `firstBloodHp` (≈30 hp each at attack 20 — lighter than First Blood's 52). Third Blood: three `ceil(firstBloodHp×0.27)` hp Unterkind (15 at attack 20) + one `ceil(firstBloodHp×0.54)` hp, 2-armour beast (29). Third Blood also gives the lone Mädchen a rite-fever hp pool `max(live.maxHp, 140)` — see Balance. Single-victim branch untouched. |
| `src/game/strategyEngine.ts` | settlement for a `victims` bout: on a `slay` verdict it removes every Unterkind victim by id **and** every beast victim from `campaign.pets` (clearing `activePetId`), records remains + one execution deed naming every victim, and seals the rite through `recordMadchenBloodRiteBout` only for a slay. `firstBloodEligible` is now false whenever `victims` is present. `firstBloodAftermath.victimName` lists the victims. Single-victim / familicide paths unchanged. |
| `src/components/CombatArena3D.tsx` | the Mädchen combat card: rite bouts get their own heading (`Ludi Unterkind — Second Blood` / `Third Blood`), the fighter line names every victim (`Sexta Vex vs A, B`), and the "First blood sealed" caption is only for a single male victim bout (a rite bout no longer claims First Blood). |
| `src/game/madchenBloodRites.test.ts` | 3 added cases: (a) Third Blood fields the house beast, removes all four victims (3 Unterkind + pet, clears activePetId) and seals 3; (b) synthetic orphan id never collides with a real roster id; (c) the **real arena show** (`startArenaShow`/`advanceArenaShow`) is played to `victory` for both Second Blood and Third Blood. Test header renamed `— 18 cases`. |

## Balance — measured, not guessed

Simulated through the real `startArenaShow`/`advanceArenaShow` (lead's fixture girl: 58 hp, atk 20,
shield 8; no interventions):

- Second Blood at the WIP numbers (2 × 30 hp): **victory ~15 s, 6 hp left** — a real fight, winnable.
- Third Blood at the WIP numbers (3 × 30 hp + beast 60 hp): **defeat ~7.5 s** with 3 enemies alive.
  The arena show floors every hit at 3 damage regardless of the attacker's attack
  (`ARENA_SHOW_DAMAGE_SCALE = 0.2`), so four attackers chip 12 hp a cycle against a 66-point pool.
  Even 140 hp + attack 24 lost with the heavy numbers; only tiny packs or a hp floor win.
- Chosen: Third Blood victims scale to 0.27 / 0.54 × `firstBloodHp` **and** the Mädchen fights it
  with at least 140 hp. Result: **victory ~18 s, 8 hp left**; tutoring 2, 4 and 6 also win
  (20–31 hp left). Second Blood's outcome is unchanged.
- The 140 hp floor is the one deliberate balance call outside the literal brief: without it Third
  Blood is unwinnable for the lone Mädchen. It applies only to `bloodRite === 3 && victims.length > 0`
  and it is commented in `combatEngine.ts`.

## Residuals / risks

- Copy outside this lane's write scope still calls the whole card "First Blood": `PolityView.tsx`
  (arena card title/blurb ~6339) and `BattleSummary.tsx` (the aftermath card header and
  "already holds First Blood" line) — they render "First Blood" after a Second/Third Blood bout.
  No mechanic effect; not edited (out of scope).
- `BattleSummary` does not show which rite was sealed beyond `Blood Rites n/4 sealed`.
- No E2E was run (unit lane). The leader-owned `scripts/test-parity-manifest.json` was not touched.
