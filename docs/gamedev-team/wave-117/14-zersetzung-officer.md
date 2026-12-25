# Wave 117 — Seat 14: Four buttons named Zersetzung and a silent diorama where the word-battle should be
Seat: Zersetzung officer. Angle: the Zersetzung pipeline(s), the 3D word-battle, techniques, targets, records, the doctrine's street war.
Read-only review; every anchor is a line read in this checkout this session, and the greps named in Z5–Z11 were run in the same tree.

## Verdict

**Not ready.** The doctrine's Zersetzung — a 3D interactive street word-battle, seeded by the eleven techniques, with a humiliation gauge, gang call-ins and belief erosion — is not in the game. Four disconnected writers share the word, the only 3D Zersetzung is a 6.4-second watch-only room, and the Junge's real Zersetzung path has no 3D at all.

- **Watch-only, not played.** `Zersetzung3D` accepts a name, a technique id and an `onClose` — no outcome, no choices — and runs a fixed 6.4-second timer before unlocking its close button (`src/components/Zersetzung3D.tsx:19-24`, `:294-299`, `:392-396`).
- **Apply and show are two clicks.** The PolityView apply button calls `onApplyZersetzung` immediately (`src/components/PolityView.tsx:3288`); the neighbouring 3D button only opens the viewer (`:3291`, `src/App.tsx:3484-3486`). Nothing forces the two to meet.
- **One 3D door, office-gated and citizens-only.** Visibility is `Boolean(selectedAgent && canApplyZersetzung)` (`PolityView.tsx:990`) with the `custos_umbrae` / `speculator` gate (`:989`, `src/game/actionGating.ts:66`, `:88-92`). A Junge · Elite without the office can never open it; heirs (`:4871-4879`) and slaves (`:5298-5306`) have no 3D button at all.
- **The Junge path has no 3D.** `jungeStrike` (`src/game/jungeTargetOps.ts:455-589`) mutates state from `SchoolStrikePanel` with a toast and a seal-stamp sound (`src/App.tsx:3911-3928`); no cinematic state is set. A failed strike only raises heat (`jungeTargetOps.ts:519-520`).
- **Four writers, four models.** Office `applyZersetzung` (`src/game/propagandaEngine.ts:396-577`), Junge `jungeStrike` (`jungeTargetOps.ts:455-589`), the mission board (`src/game/jungenMissionBoard.ts:131-201`) and the rite stamp (`src/game/jungenEngine.ts:291-369`) all use the name and agree on none of the numbers.
- **The rite is a free click.** `App.tsx:3932` calls `performJungenRite(campaign, heirId, kind)` with no proof; the engine defaults to `{}` and stamps the heir's own id as the victim (`jungenEngine.ts:295`, `:324-325`). Four clicks reach `Junge · Elite` with no Zersetzung played.
- **What holds.** The eleven-technique table and `PSYCHE_HIT` are coherent and the viewer reads the act's own numbers (`propagandaEngine.ts:119-158`; `Zersetzung3D.tsx:222`, `:340`, `:357`); `jungeStrike` is fairly gated and records a real outcome (`jungeTargetOps.ts:466-502`, `:576-588`).

## Evidence inspected

Doctrine, brief, engines, UI, world view, gate:

- `docs/gamedev-team/wave-117/00-brief.md` in full (question, contract, seat table); the Wave-116 state was read from the current tree, not the old report.
- `doctrine/atlantis-maedchen.md:61-67` (the Strike as a played stage in the citadel's night) and `doctrine/atlantis-jungen.md:112-129`, `:131-150`, `:152-210`, `:243-268`, `:270-277`, `:283-299`, `:301-365`.
- `src/game/propagandaEngine.ts:119-158` (techniques, `PSYCHE_HIT`), `:232-237` (targets), `:396-577` (`applyZersetzung`).
- `src/game/jungeTargetOps.ts:50-56`, `:89-134`, `:247-290`, `:351-446`, `:455-589`.
- `src/game/jungenMissionBoard.ts:58-64`, `:131-201`, `:708`, `:815-881`; `src/game/jungenEngine.ts:46-55`, `:146-151`, `:291-369`, `:645-681`.
- `src/game/actionGating.ts:66`, `:88-104`; `src/game/madchenStrikeCine.ts:37-113`; `src/game/worldRites.ts:735-745`.
- `src/components/SchoolStrikePanel.tsx:48-53`, `:166`, `:184-224`, `:249-250`, `:268-283`.
- `src/components/JungenOperationsPanel.tsx:60-130`, `:371-384`, `:502-517`; `src/components/JungenMissionBoardPanel.tsx:107-118`, `:181-190`.
- `src/components/Zersetzung3D.tsx:19-24`, `:49-59`, `:113-117`, `:138-159`, `:165-249`, `:294-299`, `:338-357`, `:344`, `:388-396`.
- `src/components/PolityView.tsx:989-990`, `:3280-3294`, `:4871-4879`, `:5298-5306`; `src/components/WorldRitesPanel.tsx:22-31`, `:352`, `:589-607`.
- `src/components/ImperiumWorld3DView.tsx:132`, `:464-500`, `:1232-1237`, `:9225-9296`, `:10221-10228`; `src/components/CombatArena3D.tsx:2305-2362`, `:2830-2834`.
- `src/components/MadchenStrikeCinematic3D.tsx:17-23`, `:42-47`, `:323`; `src/components/JungenMissionBoardPanel.tsx` and `SchoolStrikePanel.tsx` for every `onStrike` / `onResolve` prop.
- `src/App.tsx:571`, `:1246`, `:3484-3486`, `:3540-3547`, `:3874-3944`, `:3992-4006`, `:4830-4832`, `:5019-5021`, `:5314-5318`.
- `src/game/*.test.ts` for `propagandaEngine`, `jungeFairGame`, `jungenEngine`, `jungenMissionBoard`, `jungenOperations`, `jungenStage`, `jungenUi`, `jungenBoardUi`.
- `scripts/gamedev-wave.mjs:112-115`, `:238-308`, and the Wave-115 seat-14 report for the house style.
- `grep -rn "zersetzungRecords" src/components src/App.tsx` → 0 hits; `grep -n "gang" src/game/jungeTargetOps.ts src/game/jungenMissionBoard.ts` → 0 hits; `grep -rn "word battle\|dialogue battle\|conversation battle" src` → 0 hits.

## Findings

Severity uses BLOCKER for a doctrine verb that cannot be played at all, MAJOR for a rule or record the doctrine names that no engine applies.

| ID | Severity | Finding |
| --- | --- | --- |
| Z1 | BLOCKER | the 3D Zersetzung is a fixed 6.4 s watch-only timer (`src/components/Zersetzung3D.tsx:294-299`) |
| Z2 | BLOCKER | one office-gated, citizens-only 3D button; apply and show are separate (`src/components/PolityView.tsx:989-990`, `:3288-3291`) |
| Z3 | BLOCKER | four writers, four incompatible models (`src/game/propagandaEngine.ts:396-577`; `src/game/jungeTargetOps.ts:455-589`) |
| Z4 | BLOCKER | the rite is sealed for free with the heir as its own victim (`src/App.tsx:3932`; `src/game/jungenEngine.ts:324-325`) |
| Z5 | MAJOR | the eleven techniques are display-only for a Junge (`src/game/jungeTargetOps.ts:89-94`, `:134`) |
| Z6 | MAJOR | no humiliation gauge, walking ghost, per-target belief or informant (`doctrine/atlantis-jungen.md:270-277`) |
| Z7 | MAJOR | the gang is never read by a Zersetzung (`src/game/jungenEngine.ts:473-474`) |
| Z8 | MAJOR | the pool includes pets and beasts, excludes faction figures (`src/game/jungeTargetOps.ts:50-56`) |
| Z9 | MAJOR | no street war or ambush after a refusal (`src/game/jungeTargetOps.ts:519-520`) |
| Z10 | MAJOR | three ledgers, none combined; `zersetzungRecords` has no in-app reader (`src/game/propagandaEngine.ts:538-551`) |
| Z11 | MAJOR | the citadel has no Zersetzung stage; only a rival/`rumor_seeding` dossier Whisper (`src/components/ImperiumWorld3DView.tsx:10221-10228`) |
| Z12 | VERIFIED | the technique table, the Junge strike guards and its outcome record hold (`src/game/jungeTargetOps.ts:466-502`, `:576-588`) |


**Z1 — BLOCKER — the 3D Zersetzung is a fixed 6.4-second watch-only room.**
- The component accepts only `targetName`, `techniqueId`, `techniqueName`, `onClose` (`src/components/Zersetzung3D.tsx:19-24`); it has no outcome, confidence or duel input.
- Its whole performance is a timer ending at `elapsed > 6.4` (`:294-299`) inside a `fixed inset-0 z-[70]` overlay (`:344`), with the close button disabled until `broken` (`:388-396`); it builds a private room and fixed camera (`:49-59`).
- No authored lines, no choices and no branch: `grep -rn "choice\|branch\|line"` on the component finds none. Doctrine asks for a 3D full-viewport alley, forum or tavern with a 20–40-line authored tree branching on choices with real belief and psyche deltas (`doctrine/atlantis-jungen.md:249-254`), seeded by the chosen technique (`:260-265`) and a humiliation gauge (`:270-277`).
- What it does have is real craft: an articulated target in a chair (`Zersetzung3D.tsx:113-117`), four shadow observers including a Junge councillor (`:138-159`), technique props for five techniques (`:165-215`) and an aura that moves teal → amber → crimson (`:217-249`).
- All of that runs with no player input. The only choice on screen is 'Leave the Apartment' after the timer (`:388-396`).
- It is an honest diorama of an act it does not perform; the numbers it displays match the table it reads (`:222`, `:338-341`, `:357`).

**Z2 — BLOCKER — one 3D button for citizens only, behind an office gate, and the apply next to it writes the state silently.**
- `canSeeZersetzung = Boolean(selectedAgent && canApplyZersetzung)` (`src/components/PolityView.tsx:990`), where the flag is `canPerformStageGatedAction(campaign, 'zersetzung', 'zersetzung')` (`:989`); the office requirement is `custos_umbrae`, alternate `speculator` (`src/game/actionGating.ts:66`, `:88-92`).
- Apply → `onApplyZersetzung(selectedAgent.id, 'agent', tech.id)` (`PolityView.tsx:3288`), which calls `applyZersetzung` inside a `setCampaign` updater (`src/App.tsx:3540-3547`). Show → `onViewZersetzung3D(selectedAgent.name, tech.id, tech.name)` (`PolityView.tsx:3291`) → `setZersetzung3D` (`src/App.tsx:3484-3486`) → the overlay (`:5318`).
- `onViewZersetzung3D` has exactly one call site (`PolityView.tsx:3291`); heirs (`:4871-4879`) and slaves (`:5298-5306`) have an apply button and no 3D button.
- The gate is checked again inside the writer (`propagandaEngine.ts:402`), so the office is the only door into the office engine.
- There is no Junge-gated Zersetzung surface anywhere: SchoolStrikePanel's only callbacks are strike and roll-die (`src/components/SchoolStrikePanel.tsx:232-236`), and `App.tsx:3911-3928` sets neither `zersetzung3D` nor `strikeCine`.
- So the office engine's Zersetzung is an instant mutation plus an optional silent clip, and the player who earned `Junge · Elite` cannot see the viewer at all without a separate office.

**Z3 — BLOCKER — four writers use the word with four incompatible rules.**
- Office: `applyZersetzung(campaign, targetId, targetKind, techniqueId)` (`src/game/propagandaEngine.ts:396-577`) — eleven techniques with per-technique cost and psyche hit (`:119-158`), targets `rival_faction` / `heir` / `agent` / `slave` (`:232-237`), rival influence −15 else −9 with disenfranchise at ≤20 (`:447-454`), heir −20 affinity + `Rebellious` mood (`:456-467`), agent −20 loyalty (`:500-509`), broken → Asylum (`:516-521`), slave +15 workRate / −8 health (`:529-535`), `zersetzungRecords` (`:538-551`), Shadow +3 (`:433`).
- Junge: `jungeStrike(campaign, heirId, targetId, method)` (`src/game/jungeTargetOps.ts:455-589`) — only `zersetzung` or `torture` (`:89-119`), 60 DA at 0.55 (darkness 10, heat 8), a flat −40 psyche whatever the technique (`:134`, `:392-398`), one strike per target per cycle (`:481-489`), and torture is an instant kill on every kind (`:364-387`).
- Board: `resolveJungenMission`, five methods from `talk` to `destroy_character` (`src/game/jungenMissionBoard.ts:131-201`), belief erosion 12–36, no psyche, no scene; `talk` is labelled `Talk (Zersetzung)` (`:135-137`).
- Rite: `performJungenRite` (`src/game/jungenEngine.ts:291-369`) seals the zersetzung rite with no proof required (`:295`, `:324-325`).
- The price models disagree: the office charges the chosen technique's dinarii, 45–95 (`propagandaEngine.ts:119-131`) and applies that technique's 8–30 psyche hit (`:134-146`), while a Junge charge is a flat 60 DA and a flat 40 psyche for either target kind (`jungeTargetOps.ts:94-119`, `:134`).

**Z4 — BLOCKER — the Zersetzung rite is a click, not a deed.**
- `App.tsx:3932` calls `performJungenRite(campaign, heirId, kind)` with no proof; the next-rite button calls `onPerformJungenRite(heir.id, nextStep.kind)` with no target (`src/components/JungenOperationsPanel.tsx:371-384`).
- The engine defaults `proof` to `{}` (`src/game/jungenEngine.ts:295`) and stamps `targetId: proof.targetId || heirId` and `beliefErosion: proof.beliefErosion ?? 0` (`:324-325`) without checking that any strike or duel happened.
- The real auto-seal path — `performJungenRite(next, heirId, spec.id, { targetId, targetName, beliefErosion })` — exists (`jungeTargetOps.ts:555-562`) but the button bypasses it.
- `jungenGraduationReady` needs only `drills >= 4` and four sealed rites (`jungenEngine.ts:146-151`, `:234-260`), so the whole graduation can be clicked through with zero Zersetzung performed.

**Z5 — MAJOR — the eleven techniques are display-only in the Junge path.**
- `jungeStrike` takes `method: string` with no technique id (`jungeTargetOps.ts:455-460`) and recognises only two strings (`:89-94`).
- `applyZersetzung` does take a `techniqueId` (`propagandaEngine.ts:396-400`) but is never reached from SchoolStrikePanel; `Zersetzung3D` takes one only to choose props (`Zersetzung3D.tsx:165-215`, `:338-341`).
- Doctrine: the player picks a technique before the scene and the dialogue branches reflect it (`doctrine/atlantis-jungen.md:260-265`). In play `dead_bird` and `character_assassination` each take the same flat 40 psyche from a Junge (`jungeTargetOps.ts:134`).

**Z6 — MAJOR — no humiliation gauge, no walking ghost, no per-target belief erosion, no informant.**
- Doctrine: a humiliation gauge 0–100 lowers psyche and influence; at humiliation 100 and psyche 0 the target is a walking ghost that remains in the city but does not act (`doctrine/atlantis-jungen.md:270-277`).
- The only `humiliation` in Jungen code is a description string (`src/game/jungenMissionBoard.ts:136`); the rest are arena props (`src/game/arenaHumiliation.ts`).
- Junge zersetzung's belief is a flat city-wide `{ trust: −1, resentment: +1 }` per success via `addPropagandaBelief` (`jungeTargetOps.ts:105`, `:442-444`), not erosion of a target's standing; `applyZersetzung` calls no `addPropagandaBelief` at all (the only uses in the engine are the verdict path, `propagandaEngine.ts:352-360`).
- At psyche ≤ 0 the target is removed to the Asylum (`jungeTargetOps.ts:394-398`; `propagandaEngine.ts:516-521`), never left in the city as a ghost; and no recruit-as-informant district payoff exists (`doctrine/atlantis-jungen.md:265-268`).

**Z7 — MAJOR — the gang exists, but no Zersetzung reads it.**
- `addJungenGangBrother` (`src/game/jungenEngine.ts:645-681`) caps the gang at 4 (`:46-47`), and the gang is read only by the seizure victim picker (`:473-474`).
- `grep -n "gang" src/game/jungeTargetOps.ts src/game/jungenMissionBoard.ts` → 0 hits.
- Doctrine's call-in — +2 dialogue turns and +25% belief-erosion for one round, the ally's own lines, a share of darkness (`doctrine/atlantis-jungen.md:139-150`) — has no code path in a strike or a board mission.

**Z8 — MAJOR — the target pool is the fair-game list, not a Zersetzung target.**
- `jungeTargetList` (`jungeTargetOps.ts:247-290`) covers citizen, beast, pet, heir, spouse and psychiatrist (`:50-56`).
- Zersetzung on a pet or beast only moves loyalty by −6 (`jungeTargetOps.ts:426-435`) and can never reach a psyche hit; there is no rival faction or faction figure in the Junge pool, against the doctrine's target (`doctrine/atlantis-jungen.md:122`).
- The office engine cannot target citizens at all: its target kinds are `rival_faction` / `heir` / `agent` / `slave` (`propagandaEngine.ts:232-237`), although PolityView uses its autonomous-agent list as `agent` (`PolityView.tsx:3288`).

**Z9 — MAJOR — the street war is not implemented.**
- Doctrine: a refusal → ambush → turn-based street fight with gang allies, mid-fight dosing, and a return to dialogue at reduced confidence (`doctrine/atlantis-jungen.md:283-299`).
- On a failed `jungeStrike` the only effects are heat (`jungeTargetOps.ts:519-520`), an operations record with `success: false` (`:524-535`) and the `lastStrikeCycle` stamp (`:545`); no ambush, no combat, no return to a duel.
- `grep -n "street" src/game/combatEngine.ts` finds only the 'Street Fighter' role tag (`:762`) and flavour (`:2441`); the only humiliation engine is the arena's (`src/game/arenaHumiliation.ts:23`).
- Neither `jungeStrike` nor `resolveJungenMission` reads intellect or cunning (`grep -n "intellect\|cunning" src/game/jungeTargetOps.ts src/game/jungenMissionBoard.ts` → 0 hits), although the doctrine scales the street Junge's stats from both (`doctrine/atlantis-jungen.md:283-299`).

**Z10 — MAJOR — two ledgers, and no in-app reader for the Zersetzung record.**
- `applyZersetzung` writes `zersetzungRecords` (`propagandaEngine.ts:538-551`); `jungeStrike` writes a Jungen operation of `kind: 'strike'` into the heir's operations (`jungeTargetOps.ts:524-535`); the board writes its own history (`jungenMissionBoard.ts`).
- `grep -rn "zersetzungRecords" src/components src/App.tsx` → 0 hits: the office ledger is never shown to the player. The only reader outside tests and engines is the demo walkthrough (`src/game/demoWalkthrough.ts:1372`).

**Z11 — MAJOR — the citadel viewport has no Zersetzung stage; its one Zersetzung touchpoint is a dossier Whisper.**
- The world view renders `WorldRitesPanel` in its dossier when an entity is selected (`src/components/ImperiumWorld3DView.tsx:10221-10228`); the Whisper there is a two-step arm/confirm offer (`src/components/WorldRitesPanel.tsx:22-31`, `:352`, `:589-607`) whose confirm calls `applyZersetzung(campaign, rivalId, 'rival_faction', 'rumor_seeding')` (`src/App.tsx:1651-1662`).
- It is rival-legation only and Rumor Seeding only (`src/game/worldRites.ts:735-745`), so the only Zersetzung in the walkable world is the one technique the office gate already forces.
- The world camera offers sixteen landmark presets (`ImperiumWorld3DView.tsx:464-500`) and an instant `jumpToLandmark` (`:9225-9296`); only the first seven `autonomousAgents` become actors (`:1232-1237`). There is no target-actor lookup, push-in or dialogue stage — the arena's finisher hold and slow-motion are the reference to lift (`src/components/CombatArena3D.tsx:2305-2362`, `:2830-2834`).
- The Mädchen side is the same shape: `onMadchenStrike` from SchoolStrikePanel sets no cinematic (`src/App.tsx:3885-3903`), while the only `strikeCine` comes from `onExecuteMadchenOperation` (`:3874-3884`, mounted `:5314-5316`); that cinematic is another separate overlay (`src/components/MadchenStrikeCinematic3D.tsx:17-23`, `:323`).

**Z12 — VERIFIED — what the wave should keep.**
- The technique table and `PSYCHE_HIT` are one coherent source and the viewer reads the act's own numbers (`src/game/propagandaEngine.ts:119-158`; `Zersetzung3D.tsx:222`, `:340`, `:357`).
- `jungeStrike` is well-guarded: Elite gate (`jungeTargetOps.ts:466-472`), per-target-cycle gate (`:481-489`), upfront cost (`:490-506`), seeded roll (`:501-502`), a full `outcome` (`:576-588`), automatic rite seal on the real target (`:555-562`) and a `Zersetzung` deed (`:554`).
- The world dossier Whisper is correctly council-gated and previews a measured cost and effect (`src/game/worldRites.ts:735-745`; `src/App.tsx:1651-1662`).
- The Mädchen severity ladder is pure and tested (`src/game/madchenStrikeCine.ts:37-113`), so the Junge duel can reuse its severity pattern rather than invent a new one.

## Wave-2 task

### W2-ZERSETZUNG-117-01 — One Zersetzung duel resolver: eleven techniques, humiliation, gang, belief, staged on the citadel's own camera

Build the missing middle: a pure word-duel engine plus one settlement path that replaces the separate writers, and stage the duel inside the walkable citadel viewport rather than in a fresh overlay room.

- **Engine.** New pure `src/game/zersetzungDuel.ts`: a seeded, deterministic state machine over 3–4 rounds, opened by choosing one of the eleven `ZERSETZUNG_TECHNIQUES`; each round offers 2–3 authored word moves seeded from the technique's `PSYCHE_HIT` (plant a vice-laced gift, show the planted evidence, call a gang brother, press the humiliation), with per-move psyche and belief deltas. Carry `targetId`, `targetKind`, `template`, `confidence` 0–100 and the gauge's inputs in the state so UI and ledger share one shape.
- **Humiliation and belief.** Add the per-target 0–100 humiliation gauge (`doctrine/atlantis-jungen.md:270-277`): it raises with each landed move, and psyche ≤ 0 with humiliation 100 leaves the target as a walking ghost in place (not the Asylum), while lesser outcomes route through the existing asylum path. Belief moves through `addPropagandaBelief` per target, not city-wide.
- **Gang.** Read the existing `heir.jungen.gang` (`jungenEngine.ts:645-681`): each brother may be called in once per duel for +2 moves and a +25% belief-erosion multiplier for that round, earns a share of darkness, and then goes on cooldown. One gang action is enough to satisfy the doctrine (`doctrine/atlantis-jungen.md:139-150`).
- **Settlement.** One resolver that calls the existing `jungeStrike` / `applyZersetzung` effects (same cost, per-target-cycle gate, deed, darkness and heat) instead of adding a fifth ledger: write `zersetzungRecords` plus the Jungen operation from the same `DuelOutcome`, and make `performJungenRite` refuse the zersetzung rite unless handed a resolved duel id and matching `targetId` (closing `App.tsx:3932` / `jungenEngine.ts:295`, `:324-325`). Remove the no-proof path from the rite button.
- **Targets.** Restrict the duel's pool to `jungeTargetList`'s people and the rival legation; exclude pets and beasts from Zersetzung; include one faction figure per district so the doctrine's target exists.
- **Stage.** Inside `ImperiumWorld3DView` (not a new overlay), reuse the world renderer, lights and OrbitControls: on opening the duel, push the existing camera to the target actor's position with the arena's hold/slow-motion timing, play the round's word moves as dialogue choices in the viewport, and return the camera on close. The art seat's stage camera (`slot 06`) and the strike-on-world-camera work (`slot 07`) are the visual owners; this task owns the data, the resolver and the in-viewport dialogue surface.
- **Honest failure.** A refused target opens the street-combat switch (ambush, gang allies as units, return to the duel at reduced confidence) or, where that is not yet built, records a `refused` outcome that sets up the next engagement; a failed strike must not be a silent heat tick.

- **Reuse.** `LANDMARK_CAMERAS` and `jumpToLandmark` already give a tested instant camera snap (`ImperiumWorld3DView.tsx:464-500`, `:9225-9296`); the arena's finisher hold and slow-motion are the timing model (`CombatArena3D.tsx:2305-2362`, `:2830-2834`); `MadchenStrikeCine`'s severity ladder is the presentation contract (`madchenStrikeCine.ts:37-113`); `WorldRitesPanel`'s arm/confirm flow is the in-world interaction pattern (`WorldRitesPanel.tsx:22-31`); and `jungeStrike`'s seeded roll and outcome record are the settlement to keep.
- **Sequencing.** 1) pure engine and its tests; 2) route `jungeStrike`, the board's Talk and the rite through the resolver and delete the no-proof path; 3) wire the duel into `ImperiumWorld3DView` on the world camera; 4) point SchoolStrikePanel and PolityView at the same duel. Each step leaves the suite green and the old viewer unreachable.
- **Risks.** A Junge must not need the `custos_umbrae` office for the duel; the world view turns only seven agents into actors (`ImperiumWorld3DView.tsx:1232-1237`), so the stage must look the target up and add it when absent; and existing `jungeFairGame` tests pin the 0.55 chance and flat 40 trauma, so those expectations must be amended deliberately and visibly.

**Acceptance.** New `src/game/zersetzungDuel.test.ts` proves: seeded determinism; all eleven techniques are selectable and yield distinct `PSYCHE_HIT`-scaled pressure; humiliation reaches 100 and converts a psyche-0 target into a walking ghost; a gang call-in changes the multiplier and darkness split; a duel produces one `DuelOutcome` that lands in both `zersetzungRecords` and the operations record; `performJungenRite` rejects `kind: 'zersetzung'` without a resolved duel id; a board `Talk (Zersetzung)` can be resolved by the same engine; and the existing `jungeFairGame`, `jungenMissionBoard` and `jungenEngine` suites stay green. UI acceptance: `SchoolStrikePanel`'s Zersetzung button and `PolityView`'s 3D button both open the same duel; the duel renders within `ImperiumWorld3DView` with the world camera, not `fixed inset-0 z-[70]`; `Zersetzung3D` is deleted or reduced to a legacy wrapper that cannot be reached without a duel.

**Files.** `src/game/zersetzungDuel.ts` (new), `src/game/zersetzungDuel.test.ts` (new), `src/game/jungeTargetOps.ts`, `src/game/jungenEngine.ts`, `src/game/propagandaEngine.ts`, `src/game/jungenMissionBoard.ts`, `src/components/Zersetzung3D.tsx`, `src/components/SchoolStrikePanel.tsx`, `src/components/PolityView.tsx`, `src/components/ImperiumWorld3DView.tsx`, `src/App.tsx` and paired tests.

**Out of scope.** Torture, interrogation and splicing rites (other seats); rewriting the board's four patron offers; new GLB assets; the arena's own finishers; changing the office gate in `actionGating.ts`.

**Depends on.** The world-viewport stage camera from slot 06 and the world strike presentation from slot 07; the duel engine and resolver can land before them with the existing props.

## Confidence

- **High** on the structural verdict: all five exact code paths (viewer props and timer, PolityView gate and two buttons, `jungeStrike` method list and flat trauma, the no-proof rite call, and the world-view Whisper) were read directly this session.
- **High** on the absence claims (no word-battle, no humiliation gauge, no gang use, no `zersetzungRecords` reader): each is a zero-hit grep over the same checkout plus the named engine reads.
- **Medium** on the exact wording of the doctrine's street-combat turn economy and informant payoff; quoted only at the anchors listed above.
- **Unverified** at runtime: no browser playthrough, no unit tests executed, and no audio check. This is a source review; the wave gate validates only that the report exists and the anchors parse.

Only file written is this report. No app/tests/git changes.
