# AgentTeams Wave Two — doctrine and arena answer back

**Date:** 2026-12-24
**Status:** all seven wave-two slices shipped and live-verified; the combined playtest exits 0; final unit gate 2,544/2,544
**Receipt:** [wave-two-doctrine-feedback-proof.json](art/wave-two-doctrine-feedback-proof.json)

The approved eight-member AgentTeams roster was resumed for bounded follow-ups from its own reviews. Four tasks started: the ward, strain and veil landed from teammates, and the verdict-camera owner stopped on a provider 402 spending-limit error; after the user resumed, the captain finished its live verification. The scheduler then dispatched the held-pose task and the motion worker also stopped on 402. The captain took over that task, the vetting trial, the crowd-body follow-up and the final combined playtest. This guide claims only what shipped and points to the live evidence for each slice.

## 1. The Asylum ward reads back psychiatric treatment

Before this slice, the Asylum Isle 3D dossier said only `Inmates held: N` and the Medicus line was a constant. Now `psychWardTally(campaign)` in `src/game/officePractices.ts` reads every ward member through the same `stateOf()` used by the 2D cards — including freed twins — and tallies only non-zero altered mental states.

- `asylumStatsLine`: e.g. `Inmates held: 3 · feral 1 · serene 1 · steady 1 · Panopticon ward · Medicus Animi on duty`.
- `medicusStatsLine`: `Medicus Animi · 3 held · the sand reads: feral 1 · serene 1 · steady 1`.
- An empty ward keeps the old wording; advancing care from session to session changes the actual text, not a cached count. `src/components/ImperiumWorld3DView.tsx` uses both helpers at the asylum and Medicus world entities.
- New `src/game/wardReadback.test.ts`: seven tests covering empty and mixed wards, twins, real treatment changes and view wiring. No rules, cost, save field or balance was changed.

**Live proof:** the combined playtest selected the Asylum landmark and read the exact dossier line above from the live DOM; the screenshot shows the same counts beside the 3D island: [wave-two-ward-live.png](screenshots/wave-two-ward-live.png).

**Deferred in the review, not claimed:** ward-mesh colour changes and the PSYCH-07 latch/no-decay design remain out of scope.

## 2. Strain Phenotype on the Sand

A splice wrote a strain name but the arena slave unit ignored it for two of the three strains. `src/game/strainPhenotype.ts` is now the one read-only translation from the stored splice text to the body the sand sees:

| Stored strain | Armour | Move range | Extra attack side |
| --- | ---: | ---: | --- |
| Unspliced / unreadable legacy text (`Unrefined`) | 2 | 3 | none |
| Legion | 3 | 3 | none |
| Venator | 2 | 4 | none |
| Oracle | 2 | 3 | its existing Lucid bonus remains +10% attack and +4 shield |

`combatEngine.ts` uses `splicedArenaPhenotype` only for the enslaved-fighter branch. `officePractices.ts` and the Eugenics preview now name the current strain and print real before → after arena numbers, plus warnings when a capped slave gains nothing and when an Oracle promotion clears Lucid. Unknown free text normalizes to Unrefined rather than granting a phantom trait. Costs, tier gates, caps, once-per-cycle limits and the Ludi Monstrorum gate do not change.

Tests: new `src/game/wave40StrainPhenotype.test.ts` plus existing eugenics suites verify preview parity against the created unit, all three strains, legacy text and modifiers. **Live proof:** the combined playtest opened Polity → Arena & Beasts → Eugenics and read the actual preview for Legion, Venator and Oracle; see [wave-two-strain-live.png](screenshots/wave-two-strain-live.png). **Deferred:** the 3D strain palette (`CombatArena3D.tsx` was reserved for the camera owner) was not implemented; the arena's physical armour/move values are live.

## 3. The Unwritten Name (Nomen Indictum)

`src/game/chanceryVeil.ts` adds a deterministic Shadow Council intervention on the day an enrolled, graduated Mädchen draws her first blood.

- **Offer:** Council → Shadow Politics, only while Markus Vellus holds power, the girl is enrolled and Elite, `firstBloodCycle === campaign.cycle`, no earlier veil exists for her and the purse holds at least **50 DA**.
- **Seal:** `chancery-veil-seal`, −50 DA, +3 shadow, −2 ethical score, Markus displeasure −6. The deterministic witness id is `veil:<cycle>:<heirId>` (no RNG, clock or cryptography). A pending veil is recorded in the typed `campaign.chanceryVeils[]` and survives save normalization. No Censor's Ledger deed and no Chronicle entry names her while it holds.
- **While it holds:** her covert operations gain **+0.05** success chance and heat gain is **×0.5, rounded up**. Decline is free and lapses the offer.
- **Exposure:** at `cycle + 4`, unless State Control was at least 70 when sealed (then it is shielded and never surfaces in play), the record burns: a public `zersetzung` deed and Chronicle entry name her, plus **+12 suspicion, −4 dominance, +8 displeasure, +10 heat**. One deterministic record per girl; no stacking.
- **UI:** the Council card shows the offer, cost, pending record or exposure receipt. **Deferred:** an arena HUD marker beside the bloodlust meter and an extra Lacuna-wall plaque were not built; the Council card is the only surface.

**Live proof:** the combined playtest at cycle 5 sealed Sexta Vex's veil: its receipt showed the purse 1000 → 950, shadow 0 → 3, ethics 0 → −2, Markus displeasure 20 → 14, deeds 0 → 0 and chronicle 3 → 3. The saved record was `{id: 'veil_5_heir_e2e_wave2', exposesOnCycle: 9, witnessHash: 'veil:5:heir_e2e_wave2', shielded: false, exposed: false}`. See [wave-two-doctrine-combined-live.png](screenshots/wave-two-doctrine-combined-live.png) and the standalone [chancery-veil-live.png](screenshots/chancery-veil-live.png).

## 4. The verdict camera puts the watching city in the frame

The old verdict shots looked down at the pair from a narrow lens: establish top-frustum clearance was **+2.05°** and the strike was **−0.80°**, so the tiers and crowd vanished above the frame. `src/game/arenaVerdictCamera.ts` now plans both shots from the real pair midpoint and heading. The lens stays within **8.6 m of the arena centre** (SAND_RADIUS 9.6 − 1.0), the top of the establish frame clears the horizon by at least **14°** and the strike by at least **4°**, all actors stay within **92% of the frame half-width**, and a pair near the wall swings the lens toward the sand rather than into the cavea. `CombatArena3D.tsx` cuts to the wide wind-up plan at verdict start and pushes into the tighter strike plan on the contact beat for **both Humiliation and fatality**. Timings, scores, HUD layout, props and the existing laugh/cheer crowd reactions are unchanged; reduced-motion mode leaves the camera where it was.

- **Geometry:** 9/9 focused tests pass, including an exhaustive **9,072-plan** sweep over 16:9, 4:3 and 1:1, spreads 0–6, midpoints up to 8.5 m and 12 headings. Worst lens radius **8.600 m**, worst wind-up clearance **16.90°**, worst strike **13.60°**, worst frame fraction **0.920**.
- **Latest live Humiliation, 1440×900:** wind-up fov **44°**, radius **7.21 m**, clearance **17.91°**; settled strike fov **36.1°**, radius **5.70 m**, clearance **14.73°**. Grade 56→68; stage 1416×890, root scroll 900=900. Screenshots: [wind-up](screenshots/arena-humiliation-windup-live.png), [settled strike](screenshots/arena-humiliation-strike-settled-live.png).
- **Latest live fatality (Imperial Judgment), 1440×900:** wind-up fov **44°**, radius **5.52 m**, clearance **16.90°**; settled strike fov **36.1°**, radius **4.09 m**, clearance **13.62°**, contact at 777 ms, 989×174 title. Stage 1416×890 before restore and 1416×756 after; no scroll. Screenshots: [wind-up](screenshots/arena-fatality-windup-live.png), [strike](screenshots/arena-fatality-strike-settled-live.png), [restored](screenshots/arena-fatality-restored-live.png).
- The live checks read `data-arena-verdict-camera` at wind-up and after the push-in settles; the proof screenshots show the tiers and watching crowd behind the pair. The diagnostic is removed at restore. Two earlier fatality attempts ended in a Chrome renderer/CDP timeout before a complete run exited 0.

## 5. The fallen fighter stays fallen through the verdict

The verdict cut used to reset every actor to idle before the wind-up, so a defeated fighter briefly stood back up before collapsing again. `CombatArena3D.tsx` now resets only the attacker to idle. A victim already in `defeat` keeps that state through wind-up, strike and settlement. Mockery never applies an upright hit clip to an already fallen opponent; a still-standing fatality target is the only case that may take the guarded hit, and the fallback returns to `defeat`. The actor returned state union also gained `returnTo: 'defeat'` for guarded transitions.

The humiliation props follow the bodies now instead of using a standing height: cap and bells and the mock sceptre/chicken hang from the head or right arm, the diaper rests on the torso, and the pram sits on the sand beside the target. This removed the floating chicken and diaper in the first held-pose pass. A diagnostic `data-arena-verdict-fallen` reports the real controller states and is removed at restore.

**Live proof:** Humiliation reports `defeat,defeat,defeat` for all three victims at wind-up, strike and settled; fatality reports `defeat` at all three phases. Screenshots: [held wind-up](screenshots/arena-humiliation-windup-live.png), [body-anchored mockery](screenshots/arena-humiliation-strike-settled-live.png), [fatality wind-up](screenshots/arena-fatality-windup-live.png), [fatality settled](screenshots/arena-fatality-strike-settled-live.png). New `src/game/arenaVerdictFallen.test.ts` source contracts and the runtime fall/hold assertion in `src/game/scene3dAnimation.test.ts` cover this slice.

## 6. Trial of the Thumb at vetting

`arena_trial` is a new `MissionType` exposed only while a campaign is in vetting and has not used the trial. `arenaTrialPending()` gates it once per campaign, and the gate check permits it without opening the normal gladiator gate. It is surfaced by both the existed Amphitheatrum prompt and the guided next-step CTA (`arenaTrial: true`). The transition uses the existing full-screen real-time theatre and the real combat engine, but the trial is nonlethal: the slay thumb is disabled and refused by the verdict layer, only spare or humiliate are accepted, and no remains are created. `recordArenaTrialVerdict()` stores `{completed, verdict: 'spared' | 'humiliated' | 'skipped', cycle}` under `vetting.arenaTrial`; it never sets `vetting.completed` and grants no gladiator win, XP or conquest. A trial is skippable at no cost.

The trial adds one round-0 coach prompt, `Back the House — 25 DA`, which calls the existing live-bet path and disappears after being used. At terminal phase the verdict overlay opens automatically for a trial. Returning lands back on the vetting guide, with the next step `Answer Examinator-III (0/4 Inquiries)`.

**Live proof:** `tests/e2e/arena-trial.mjs` exits 0 from a fresh campaign: stage 1416×723 at scroll 900=900, house bet placed, terminal verdict auto-opened, slay disabled, Humiliation receipt showed no blood, persisted ledger `{completed:true, verdict:'humiliated', cycle:1}`, vetting false, level 1, XP 0, gladiatorWins 0, remains 0, and the guide returned to the Examinator inquiries. Screenshots: [prompt](screenshots/arena-trial-prompt-live.png), [coach](screenshots/arena-trial-coach-live.png), [verdict](screenshots/arena-trial-verdict-live.png), [humiliation](screenshots/arena-trial-humiliation-live.png). Unit coverage: `src/game/arenaTrial.test.ts`.

## 7. The crowd answers with different bodies

Before this slice both verdicts called the same crowd wave. `src/components/scene3d/arenaEnvironment.ts` now exports `crowdWaveStrength(kind, progress, waveAngle)` and `CrowdWaveKind = 'cheer' | 'laugh'`. Cheer keeps the original uninterrupted 2.6 s ola and 0.36 m full lap. Laugh travels out and back with four beat-punctuated bounces, a lower 0.29 m lift and a per-seat shoulder shiver `sin(elapsed * 31 + seat.phase) * 0.052 * waveStrength`, added to body height, shoulder tilt and raised-arm tilt. `getCrowdWaveState()` counts the actual instanced bodies lifted or raising an arm; the canvas host carries `data-arena-crowd-wave`. Reduced motion suppresses both reactions.

CombatArena3D calls `triggerCrowdWave('laugh')` on a Humiliation strike and `triggerCrowdWave('cheer')` on fatality. **Live proof:** at the title-bright frame, Humiliation sampled `laugh:6:311:345:0.063` — 311 lifted seats, 345 arms, 0.063 m peak lift — while fatality sampled `cheer:6:438:468:0.065` — 438 lifted seats, 468 arms, 0.065 m peak lift. The format is `kind:progressPercent:liftedSeats:raisedArms:peakLiftM`; this is a sample early in the wave, not its peak. `src/game/arenaCrowdReaction.test.ts` checks both envelopes and instanced handles; [laughing strike](screenshots/arena-humiliation-strike-live.png) and [cheering strike](screenshots/arena-fatality-strike-live.png).

## 8. Combined playtest — two fresh renderers, one real campaign

`tests/e2e/wave-two-playtest.mjs` passed with `EXIT:0` and `WAVE_TWO_COMBINED_OK`. It starts on a fresh vetting campaign, plays the real Trial of the Thumb from the world prompt (coach bet, terminal auto-verdict, humiliate, return), and asserts the persisted trial ledger and the return to the `Answer Examinator-III (0/4 Inquiries)` guide. It saves that real campaign to the autosave archive, then launches a fresh Chrome on the same test profile, loads it through Save → Load Autosave, and verifies the live ward dossier, Eugenics preview and Shadow Council seal in one seeded session. Seed fields only advance the campaign after the real trial; the trial ledger itself is not mocked.

This two-process design is a proof limitation, not a gameplay requirement. The first combined attempts showed that after a complete headless-WebGL arena show, the same Chrome renderer stopped answering `Runtime.evaluate`; retries in transport and a same-tab reload did not recover it, while a fresh Chrome handled the saved campaign correctly. The proof therefore keeps two short fresh-renderer segments and records the exact handoff. The combined run's decoded evidence is in the proof JSON under `combinedPlaytest`, which also records the final gate results and bundle names. The temporary Chrome and test logs were verification aids, not shipped assets.

## Final gates

- `npm run lint`: exit 0.
- `npm test`: **2,544 tests, 2,544 pass, 0 fail, 0 cancelled**, duration **22.31 s** (22,313.91 ms). Includes the concurrent workspace additions and the final source-contract updates for the seventh arena route and the wave-specific arm tilt.
- `npm run build`: exit 0 — see the proof manifest for the final bundle names and size.
- `git diff --check`: exit 0.
- Live runs: arena-trial, final held-pose humiliation and fatality, and wave-two combined playtest all exit 0. The combined run still needs two fresh Chrome processes as explained above.

The proof manifest hashes the new modules, test files, integration points, live screenshots and documentation. No new commit was made; the shared working tree already contained earlier uncommitted waves. Known deferred items: strain 3D palette, ward colours, PSYCH-07 latch/decay, and an extra Chancery veil HUD marker/Lacuna plaque. The veil's cycle+4 exposure is covered by unit logic, not a live time-lapse screenshot.
