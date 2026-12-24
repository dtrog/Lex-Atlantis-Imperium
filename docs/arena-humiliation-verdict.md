# Humiliation: the Non-Lethal Verdict

Victory now offers a third thumb beside **Spare** and **Slay**: **humiliate · mock them**. Choosing it does not execute the fallen opponent, does not write a remains record and does not spill more blood. Instead the whole gallery is dressed as the jest of the age while the crowd roars with laughter and Spectacle rises.

![Humiliation strike: the three opponents wear a diaper, cap and bells, and pacifier sceptre under the pink-gold title, with the attacker’s hand-held rubber chicken visible](/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/screenshots/arena-humiliation-strike-live.png)

## Rules: mockery instead of a body

- `src/game/arenaHumiliation.ts` owns the five-prop deck: `pacifier_scepter`, `rubber_chicken`, `pram_of_the_fallen`, `cap_and_bells` and `diaper_of_shame`. Each has a label, a move name, a wind-up line and a crowd line. `shuffleHumiliationProps` is a Fisher–Yates shuffle; `assignHumiliationProps` deals **without replacement** per fallen opponent, cycling only after the deck is exhausted.
- `spectacleVerdict(campaign, combat, 'humiliate')` in `src/game/spectacleInterventions.ts` dresses every enemy at or below zero HP. It keeps their HP unchanged and records no `recordRemains` entry. Its campaign effect is Ethics −2, Dominance +2, Tyranny +1. The outcome text lists the props, states “No blood is spilled”, and appends the chosen prop’s mocking crowd line. A second verdict is refused because the verdict flag is now set.
- `src/game/spectacleGrade.ts` adds **+10 Spectacle** for Humiliation (Slay is +6). `src/game/crowdMoodEngine.ts` shifts the crowd by **+16 fervour, −6 boredom and −2 bloodlust**, which produces the excited, laughing, less-bloodthirsty response. `src/game/arenaBarker.ts` has a `humiliation` beat with three crowd and three praeco lines.
- The verdict sheet shows a receipt naming every opponent and prop, and disables the thumbs once a choice is made. No death record is created by this path.

## The thumb remembers: pre-thumb chant and satiety (Wave 96)

The three thumbs now price what the mob remembers (`src/game/verdictMemory.ts`). Each victory verdict is appended to `campaign.arenaVerdictHistory` (`{ cycle, choice, victimName }`, the last three kept; legacy saves start empty). Repeating a thumb sates the mob: **humiliate** pays favour `+16 → +10 → +6 → +4`, **slay** `+14 → +10 → +6 → +4`, while **spare** stays `−10`; another thumb in between resets the run.

Before the thumb falls, the tiers chant for the thumb the moment wants — `the tiers bay for blood` (slay), `they want a jest` (humiliate) or `they would see mercy` (spare) — shown in `spectacle-verdict-chant` above the Thumbs. Obeying the chant adds **`+6`** favour; ignoring it costs **`−4`**. Every button shows its live price before the click (`favour ±N · satiety ±M · chant ±6` / `chant −4 ignored`, testids `spectacle-verdict-<spare|slay|humiliate>-favour`), so the arithmetic is visible, not title-only. `verdictPayout` in the same module computes the numbers `spectacleVerdict` stamps and `deriveCrowd` applies; the applied fervour is the capped delta from the `0–100` crowd bounds.

Once a thumb falls, the buttons disable and the chant line is spent; the receipt (`spectacle-verdict-receipt`) remains for **all three** choices and repeats the arithmetic and the meter move, e.g. `favour +22 = satiety +16 (streak 0) + 6 chant obeyed (“they want a jest”)` and `Crowd favour 40 → 62 · boredom 89 → 83 · bloodlust 15 → 13`. Every verdict also writes one `polityChronicle` act whose headline names the victim and the chosen thumb (plus the prop on a humiliate), which the Acta Diurna board prints as its newest act; a humiliate records one `arena_humiliation` deed, a slay its `execution` deed, and a spare none. The exact ladder, chant thresholds and clamp semantics in the crowd's pre-verdict reading are in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) ("Verdict memory — the thumb remembers").

## The 3D verdict show

`CombatArena3D` reads the `spectacleVerdict` transition to `humiliate` and opens a staged, full-bleed verdict scene. It hides the header, fighter rail, result sheet, markers and the persistent sand seal; keeps the same frozen layout with no page scroll; composes the attacker and all fallen opponents in one camera; and then restores the verdict sheet after the title. It does not reuse the killing slash or blood effects.

1. **Wind-up** — `data-arena-humiliation="wind-up"`; `data-arena-fatality="none"`. The caption begins “THE THUMBS TURN TO MOCKERY”, followed by the first drawn prop’s line, for example “A golden babe’s sceptre for the fiercest hand on the sand.”
2. **Strike** — the word **HUMILIATION** appears in a pink-gold gradient above a line naming the props and the caption “Valerius Corvus humbles Murmillo Arena Champion”. The drawn 3D gear is mounted on each victim: for example a **Pram of the Fallen**, **Cap and Bells**, **Diaper of Shame**, **Rubber Chicken** or **Pacifier Sceptre**. Props are real `arenaGearProps.ts` meshes, not icons. A pink hit burst and soft shockwave replace the blood/slash package. The exact prop assignments are exposed as `data-arena-humiliation-props` and the mocking line as `data-arena-humiliation-crowd`; `data-arena-humiliation` is `strike`.
3. **Restore** — actors, camera, visibility, markers and verdict sheet return. `data-arena-humiliation="none"`, the receipt is present and the restored stage is still **1416×756** at 1440×900 with root scroll 900 = 900. A 3-victim run widens its camera by `lineupSpread` so the attacker and all three opponents remain in frame.

The attacker is not a title-card statue: the finisher stage starts the skinned attack clip **early enough that its contact frame lands on the impact beat** (the shared helper `skeletalAttackLeadSeconds` uses the actual humanoid/quadruped clip fraction). At strike the attacker holds a mock prop — the tests capture a yellow **Rubber Chicken** — via a cloned gear builder attached to the high-resolution hand. An armed heir’s normal wardrobe weapon is hidden for Humiliation and restored afterward. The victims’ skinned hit clips, then the idle/restored state, run under the same mixer timing.

![Restored Humiliation verdict: SPECTACLE 68/100, the non-lethal receipt, and the thumbs disabled over the full arena](/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/screenshots/arena-humiliation-restored-live.png)

## Evidence from the final run

- `node tests/e2e/arena-humiliation.mjs` exits 0 on the current build. Final run: **before 56 → after 68** Spectacle, all **9/9** high-resolution actors applied, **151** skinned meshes, **9** animators, **20** bones.
- That run drew `pacifier_scepter, cap_and_bells, rubber_chicken` for Murmillo Arena Champion, Retiarius Trident-Master and Caspian Arena Lion. Its title read **HUMILIATION**, move name **The Pacifier Decree**, duel caption **Valerius Corvus humbles Murmillo Arena Champion**, and crown line “Suck on that, champion!”. The title box was 1092×205 at opacity 0.862, stage 1416×890, no scroll, ritual level 0.
- The restored receipt read: “The tiers roar with laughter at Murmillo Arena Champion — Pacifier Sceptre · Retiarius Trident-Master — Cap and Bells · Caspian Arena Lion — Rubber Chicken. No blood is spilled. Spectacle rises.” It reopened the verdict sheet.
- Unit coverage: `src/game/arenaHumiliation.test.ts` (deck, shuffle, unique dealing), the verdict rules tests in `spectacleInterventions.test.ts`, crowd and grade tests, and the barker tests. `src/game/arenaSkeletalAction.test.ts` protects hand-held gear/timing and the heir weapon swap. At the final gate the repository had **2,323 passing unit tests**.
- The wind-up screenshot is [arena-humiliation-windup-live.png](screenshots/arena-humiliation-windup-live.png). Guide/screenshot/source hashes are in [arena-return-humiliation-ledger-proof.json](art/arena-return-humiliation-ledger-proof.json).

## Limits

- The deck is deliberately random, so each run draws different props and a different move line. The live run above and earlier live runs covered all five props across several runs; only the three drawn in the latest run are named above.
- Humiliation has live browser proof for this hero after a victory; damage from other attacker archetypes is covered by the same generic staging code and unit timing contracts, not by five separate browser captures.
- The stage still uses the existing procedural skinned clips and arena gear meshes. No new motion-capture clip or bespoke humiliation animation asset is claimed.