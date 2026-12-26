# Wave 132 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; the lead owns every file changed in this wave.*

## Verdict

**PASS — the darkness you can hear is wired.** Wave 125's contract-only darkness drone and three mission-board cues now have callers: the Jungen panel keeps a drone on the darkest enrolled son, and the mission board raises select, open, whisper, seal and backfire through one App cue player.

## What landed

- `src/game/audio.ts:172` `setJungenDarknessDrone`, `:178` `stopJungenAudio`, `:184` `syncJungenDarknessDrone`, `:194` `buildJungenDarknessDrone`, `:247` `stopJungenDarknessDrone`; `:56` / `:62` mute re-sync; `:158` `getContext` sync. Same tier = no rebuild; 250 ms ramp; LFO counted with the oscillators.
- `src/game/jungenAudio.ts:168` `jungenAmbientDarkness(campaign)` — highest darkness among enrolled sons, or null. `src/components/PolityView.tsx:773–780` effect (`subTab === 'lineage' && domusTab === 'family'`), `:781` unmount stop.
- `src/App.tsx:534` `playJungenMissionCue`; calls at `:4129` open, `:4146` whisper, `:4161` seal/backfire; `:4166` prop. Chain: `PolityView.tsx:479/696/5226` → `JungenOperationsPanel.tsx:752/848` → `JungenMissionBoardPanel.tsx:46/385/240/311/73`; select calls at `:131` and escalate at `:160`.
- **New `src/game/jungenAudio132.test.ts` — 10 cases**: ambient max/null, tier table, lazy context, Dark tier graph, tier rebuild/no-rebuild, Shadowless vs Seized, mute/unmute, App mapping, board picker/prop threading, PolityView gating.
- Two stale import pins in `src/game/jungenAudio.test.ts` re-derived (audio import names `JungenDarknessDrone`; App import names `jungenMissionCueFor` + `JungenMissionEvent`).

## Evidence inspected

- `src/game/audio.ts:172`, `:184`, `:194`, `:247`, `:158`; `src/game/jungenAudio.ts:168`; `src/components/PolityView.tsx:773–781`; `src/components/JungenMissionBoardPanel.tsx:131`, `:160`; `src/App.tsx:534`, `:4129`, `:4146`, `:4161`.
- `npx tsc --noEmit` → 0; parity → `PARITY OK` (303 files, 3254 cases, 31631 raw=lexical); `npm test` → 303 files / 303 pass / 0 fail (71.7 s); gate exit 0.

## Unverified

- No browser run and no ear test: the graph is proven on the fake AudioContext, the wiring by source-level assertions (CDP 1006 wall, W2-HARNESS-123-01). `jungen_murmur` stays contract-only.

## Wave-2 task

**W2-JUNGEN-AUDIO-132-01 — Start the jungen_murmur loop while a Junge sits on the mission board, and prove the darkness drone, the board cues and the loop in a rendered browser page.**

## Confidence

**High** on the wiring and graph arithmetic. **Medium** on the audible character (fake context only).