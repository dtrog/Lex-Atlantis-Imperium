# Wave 117 — Art Refiner: A Locked Camera in a Borrowed Room

## Verdict

**The doctrine's Strike is a camera event; what shipped is a locked-off tableau in a private room.**
The Mädchen's night strike and the Jungen's Zersetzung both build their own box room, their own WebGL scene and their own fixed camera (`src/components/MadchenStrikeCinematic3D.tsx:95-100`, `src/components/Zersetzung3D.tsx:49-59`).
The walkable citadel never appears, the camera never travels or pushes in, and the two most-used deeds in the game — the Strike Palette and every Jungen strike and rite — never open a stage at all (`src/App.tsx:3885-3903`, `:3911-3944`).
The arena already ships the missing grammar: a two-shot line-up, an establishing-to-strike camera plan, a 1.2 s hold with 0.4× slow-mo, a push-in, blood mist, blood pools and a per-style finisher (`src/game/arenaVerdictCamera.ts:150-167`, `src/components/CombatArena3D.tsx:2324-2351`, `:3991-4012`, `src/game/arenaFinisher.ts:221-225`).

What holds and should not be thrown away:

- **The Mädchen severity ladder matches the doctrine's rungs**: miss / blood <30 / wound ≥30 / dismember ≥60 / decapitate ≥85, with the doctrine's own labels (`src/game/madchenStrikeCine.ts:37-54`; `doctrine/atlantis-maedchen.md:65`).
- **The Jungen palette law is real and tested**: ink `#10121d`, basalt `#1e1d26`, soot `#04060b`, thread `#4a2c5e`/`#22ccb8`, and a banned-colour guard over the panel, the mission board and `Zersetzung3D` (`src/game/jungenPalette.test.ts:212-215`; `src/components/Zersetzung3D.tsx:344-354`).
The moonlit room with 300 dust motes is the right kind of light (`src/components/Zersetzung3D.tsx:62-70`).
- **The world's VFX manager is live and reusable**: the world calls `spawnSlashArc`, `spawnProjectile`, `spawnHitBurst`, `spawnShockwaveRing` and `spawnFloatingCallout` on the same `CombatVfxManager` it would need for blood (`src/components/ImperiumWorld3DView.tsx:6781`, `:8509-8517`).

What does not hold:

- Neither stage is in the world viewport, and no camera in either stage ever moves; the only thing that changes is the FOV aspect on resize (`src/components/MadchenStrikeCinematic3D.tsx:98-100`, `:280-289`; `src/components/Zersetzung3D.tsx:53-55`, `:304-312`).
- The severity ladder changes a droplet count and one sever; every rung runs the same 700/800/1350/3000 ms clock (`src/components/MadchenStrikeCinematic3D.tsx:59-72`, `:248-257`).
- All four victim kinds are one `citizen` humanoid rig at different scales and cloak colours; the Mädchen killer is also a `citizen` rig, not the Vanguard, and the arena's `maedchen` finisher style is never invoked (`src/components/MadchenStrikeCinematic3D.tsx:148-181`; `src/game/arenaFinisher.ts:252-261`).
- In the Jungen stage there is no spoken line, no confidence or humiliation gauge and no humiliation prop — only a header, a target chip, a hint bar and a 'broken' card (`src/components/Zersetzung3D.tsx:363-387`; the prop deck at `src/game/arenaHumiliation.ts:23-39` is arena-only).
- The Junge has three different heights for one character: 1.23 m in the stage, 1.72 m as the world GLB, and a doctrine band of 1.45–1.55 m (`src/components/Zersetzung3D.tsx:138-159`; `src/components/ImperiumWorld3DView.tsx:6620-6621`; `doctrine/atlantis-jungen.md:387-394`).

## Evidence inspected

Read in full, line-numbered:

- `docs/gamedev-team/wave-117/00-brief.md:1-82` (question, report contract, seat table).
- `doctrine/atlantis-maedchen.md:1-73`, `doctrine/madchen-manual.md:1-69`, `doctrine/atlantis-jungen.md:1-501`, `doctrine/jungen-manual.md:1-89`.
- `src/game/madchenStrikeCine.ts:1-135`; `src/components/MadchenStrikeCinematic3D.tsx:1-378`.
- `src/components/Zersetzung3D.tsx:1-401`; `src/components/ThreadGlyph.tsx:1-128`; `src/game/jungenPalette.ts:1-178`.
- `src/components/SchoolStrikePanel.tsx:1-313`; `src/components/JungenOperationsPanel.tsx` (darkness meter, rite chips, placement of the glyph).
- `src/App.tsx:3822-3944` (every strike / rite / stage handler) and `:5315-5318` (mounts).
- `src/components/ImperiumWorld3DView.tsx`: landmark table `:464-500`, camera `:1655-1667`, Jungen post `:6617-6722`, GLB load `:6724-6778`, vfx `:6781`, `:8509-8517`, `:8879`, landmark snap `:9235-9256`.
- `src/components/CombatArena3D.tsx`: hold `:577-580`, push-in `:2324-2351`, slow-mo `:2834`, verdict cine `:4362-4546`, props `:4554`, `:4686-4689`, blood `:3991-4012`, blood counters `:2983-2985`, Mädchen meter `:5377-5391`, `:6435-6444`.
- `src/game/arenaFinisher.ts:14-32`, `:191-266`, `:274-320`; `src/game/arenaHumiliation.ts:23-39`, `:66-93`; `src/game/arenaVerdictCamera.ts:115-232`, `:562-640`.
- `src/components/scene3d/rigFactory.ts:201-204`, `:1329-1352` (`HUMANOID_RIG_HEIGHT = 1.28`); `src/game/jungenPalette.test.ts:37`, `:212-215`, `:280-300` (palette and overlay contract).

Executed: `node scripts/gamedev-wave.mjs --wave 117` at my start — unit fleet PASS (283 files / 2962 tests) and 16 seat reports missing (expected; this report is one of them).
I re-ran the gate after writing this file; its output is quoted to the lead.
Not done: no browser session, no live WebGL frame, no screenshot pixel sampling.
Every frame-share figure below is derived arithmetic from the lens, position and `HUMANOID_RIG_HEIGHT`, and is marked unverified against a rendered frame.

## Findings

### F1 — [P1] Two private rooms with two locked cameras; the citadel is never on screen

Each stage constructs a `THREE.Scene`, a `WebGLRenderer` (the Mädchen one shared, the Jungen one per-mount) and its own geometry.
For the Mädchen: a radius-15 m disc floor, a 16 × 7.4 m back wall at z = −3.8 and four cylinder pillars at z = −3.25 (`src/components/MadchenStrikeCinematic3D.tsx:95-103`, `:135-146`).
For the Zersetzung: a 22 × 22 m floor, two walls, a window, a door and a chair (`src/components/Zersetzung3D.tsx:49-59`, `:72-109`).
Neither reads a coordinate from the world: the world's `LANDMARK_CAMERAS` table and its `JUNGEN_UMBRA_SITE` (`src/components/ImperiumWorld3DView.tsx:464-500`, `:520`) are never referenced in either file.
Yet the world group already holds a dressed site — basalt dais, thread inlay, wound spool, sigil sprite, the `JUNGE UMBRA` label — at `src/components/ImperiumWorld3DView.tsx:6617-6722`.
The camera jump the player asked for is a call to the world camera: `selectLandmark` snaps `camera.position` and `controls.target` (`src/components/ImperiumWorld3DView.tsx:9235-9256`) and neither stage calls it.

### F2 — [P1] The camera never moves, and the opening frame is a long two-shot

The Mädchen camera is placed once at (0.4, 3.1, 8.6), looks at (0.15, 1.45, 0.2) with a 42° vertical FOV, and is only ever touched again for aspect (`src/components/MadchenStrikeCinematic3D.tsx:98-100`, `:288-289`); the render loop has no camera write (`:211-307`).
The Zersetzung camera is placed once at (0, 3.2, 8.4), looks at (0, 1.2, 0), 48° FOV (`src/components/Zersetzung3D.tsx:53-55`, `:311-312`).
The arena by contrast plans an establish shot (44°, 5.6 m) and a strike shot (36°, 3.9 m) through `planVerdictCamera` (`src/game/arenaVerdictCamera.ts:150-167`, `:562`), then pushes in to 4.4 m at 38° for the 1.2 s hold (`src/components/CombatArena3D.tsx:2324-2351`) with the animation clock at 0.4× (`:577-580`, `:2834`).
The turn-based duel is allowed a camera move; the night strike is not.

Measured at the camera (derived: visible height = 2·d·tan(fov/2); actor height = 1.28 m × rig scale, `src/components/scene3d/rigFactory.ts:201-204`):

| Shot | Lens / distance | Frame height at subject | Actor share of frame |
| :--- | :--- | :--- | :--- |
| Mädchen stage, every beat | 42°, 8.40 m (`src/components/MadchenStrikeCinematic3D.tsx:98-100`) | 6.45 m | killer 1.638 m = 25%; victim 1.562 m = 24%; pet 1.124 m = 17% |
| Arena establish | 44°, 5.60 m (`src/game/arenaVerdictCamera.ts:163`) | 4.52 m | 1.28 m rig = 28% |
| Arena strike | 36°, 3.90 m (`src/game/arenaVerdictCamera.ts:164`) | 2.53 m | 1.28 m rig = 51% |
| Arena hold push-in | 38°, 4.40 m (`src/components/CombatArena3D.tsx:2338-2342`) | 3.03 m | 1.28 m rig = 42% |
| Zersetzung target | 48°, 8.25 m (`src/components/Zersetzung3D.tsx:53-55`) | 7.34 m | target 0.98 × 1.28 = 1.254 m = 17%; Junge 1.229 m = 17% |

So the Mädchen Strike opens *wider* than the arena's establishing shot and never reaches the arena's strike framing.
The camera's job is to make the doer large; here the room, the four pillars and the empty floor get more of the frame than she does.

### F3 — [P1] The severity ladder is a droplet counter on a fixed clock; no mist, no pool, no escalation

The five rungs map to depth 0–4 (`src/components/MadchenStrikeCinematic3D.tsx:34-40`) but the beat timers are constants — skippable at 700 ms, strike at 800 ms, aftermath at 1350 ms, done at 3000 ms (`:59-72`).
The only depth-dependent outputs are the droplet count (`isSoftware ? 24 + severity*12 : 40 + severity*22`, `:248-250`), the joint chosen for the sever (`:253-256`) and whether there is one at all.
Droplets are spheres of radius 0.03–0.065 m (`:186-198`); at the 6.45 m frame that is about 1–2% of frame height, and on landing they are clamped at y = 0.03 with velocity zero and stay as frozen spheres forever (`:264-269`).
There is no blood mist, no pool, no decal and no camera or timing difference between 'a clean cut' and 'the head leaves the neck' (`src/game/madchenStrikeCine.ts:39-45`).
The doctrine asks for 'the blood answers her bloodlust' (`doctrine/atlantis-maedchen.md:63`) and for a second, heavier cloud on a heavy blow (`doctrine/atlantis-maedchen.md:33`).
The arena already has all of it: `spawnBloodMist({hitChest, hitPower})` (`src/components/CombatArena3D.tsx:3991`), a second heavier gout at damage ≥ 12 (`:3993-3996`), `spawnBloodPool` (`:4006-4012`) and a live pool counter rendered to the DOM (`:2983-2985`).

### F4 — [P1] One victim rig in four coats; the Mädchen is not her Vanguard and the `maedchen` finisher never runs

`victimKind` only drives `kindScale` (pet 0.72, beast 0.85, else 1) and, for `family`, the gender argument; for `authority` it only swaps one cloak hex (`src/components/MadchenStrikeCinematic3D.tsx:148-181`, lines 150, 169 and 170).
A pet is therefore a 1.12 m bearded `citizen` with the same `armorColor: 0xb08a46` (`:167-177`), and a beast is a 1.33 m one; a held authority differs only by `cloakColor: 0x2f2a44` vs `0x2a221c` (`:170`).
The killer is built `archetype: 'citizen'`, `gender: 'female'`, `weaponKind: 'sword'`, `scale: 1.28` — 1.638 m (`:151-161`) — against the doctrine's 1.86 m Vanguard (`doctrine/atlantis-jungen.md:391`).
The arena's per-character finisher system is never consulted: `resolveFinisherStyle` would answer `maedchen` for a role matching /mädchen|maedchen/ or `modelId: 'heir_female'`, with `label: "Mädchen's Edict"`, `clip: 'cleave'`, `impact: 0.55`, `element: 'aether'`, `accent: 0x7ee9d6`, `slashScale: 1.8`, `burstCount: 32` (`src/game/arenaFinisher.ts:221-225`, `:252-261`).
`MadchenStrikeCinematic3D.tsx` imports no finisher module and calls nothing of the kind (grep for `arenaFinisher|resolveFinisherStyle` in that file returns no match).
A pity, because the style is already written with her name on it.

### F5 — [P1] The deeds a player is most likely to click open no stage at all

`setStrikeCine` is called in exactly two handlers: `onExecuteMadchenExecution` (`src/App.tsx:3842-3843`) and `onExecuteMadchenOperation` (`:3880-3881`).
The Strike Palette handler `onMadchenStrike` receives the result at `src/App.tsx:3894`, sets the campaign, toasts and plays the seal stamp (`:3895-3898`), and never calls `setStrikeCine` — no moonlit blade for 'assassinate' or 'humiliate'.
The Jungen handlers `onJungeStrike` (`:3911-3928`) and `onPerformJungenRite` (`:3929-3944`) do not touch `zersetzung3D` or any stage.
`Zersetzung3D` is mounted only from the Polity preview path (`setZersetzung3D` at `src/App.tsx:3486`, fed by `src/components/PolityView.tsx:3291`, mounted at `src/App.tsx:5318`).
The strike panel has no channel to hand a scene anywhere: its result type is `{ ok: boolean; message: string }` (`src/components/SchoolStrikePanel.tsx:22`) and the button only calls `onNotice(res.message)` (`:195-198`).
The four mind rites become four chip flips and a toast (`src/components/JungenOperationsPanel.tsx:350-384`, `src/App.tsx:3929-3944`) — no seal, no stage, no glyph.

### F6 — [P1] Jungen: in the act itself there are no words, no gauges, no mockery props and almost no prop at all

The Zersetzung overlay renders a header with the glyph and title, a status line, a target/technique chip, a hint bar and a broken card (`src/components/Zersetzung3D.tsx:343-399`).
The doctrine's overlay — a dialogue panel with a speaker label and a cyan whisper-tail, confidence and humiliation gauges beneath, the glyph as watermark (`doctrine/atlantis-jungen.md:426-441`) — has no counterpart: there is no line of dialogue in the file, the cyan left border sits on the hint bar (`src/components/Zersetzung3D.tsx:369`), and the only `phase` values are opening / decomposing / broken (`:41`).
Five technique ids get a prop — dead bird, nine pebbles, two hired actors, a torus for time, a cog for sabotage — and every other technique runs the room bare (`:163-215`).
The humiliation prop deck — Pacifier Sceptre, Rubber Chicken, Pram of the Fallen, Cap and Bells, Diaper of Shame, with their windups and crowd lines (`src/game/arenaHumiliation.ts:23-39`) — is never reached from this stage, so the 'humiliation' half of the school's fantasy is absent from the one 3D moment it owns.
The broken ending is a 0.5 rad lean of the whole root (`src/components/Zersetzung3D.tsx:294-299`), which reads as a tilt, not as a will going out.

### F7 — [P2] The Junge is three different sizes and none of them is the doctrine's boy

In the stage the Junge is observer `i === 3`, a `councillor` rig, male, `cloakColor: 0x14131c`, `armorColor: 0x5c3a72`, `scale: 0.96`, so 1.229 m tall — actually shorter than the 0.98-scale target (1.254 m) he is working on (`src/components/Zersetzung3D.tsx:138-159`, rig height `src/components/scene3d/rigFactory.ts:201-204`).
In the world he is a static 1.72 m GLB loaded with no scale change (`src/components/ImperiumWorld3DView.tsx:6620-6621`, `:6735-6760`); the doctrine's silhouette is a hooded, cloaked youth of 1.45–1.55 m, below the adult cast (`doctrine/atlantis-jungen.md:387-394`, with the Vanguard at 1.86 m at `:391`).
A `councillor` is an adult political archetype, not a hooded youth; the world GLB has the hood.
The four `shadow_agent` observers at `scale: 1.0` (1.28 m) stand taller than him (`src/components/Zersetzung3D.tsx:138-159`), so the camera reads a room of adults around a smaller adult, not 'the boy who whispers'.

### F8 — [P2] The thread glyph is six broken strokes and is sub-pixel at the sizes the game draws it

`ThreadGlyph.tsx` paints six paths with three stroke widths (`thread: 1.8`, `needle: 1.5`, `knot: 2.2` on a 96 × 40 viewBox) (`src/components/ThreadGlyph.tsx:16-26`).
The eye path stops at (45, 14) and the thread starts at (48, 15) (`:16-23`), so the 'single continuous line' of the doctrine (`doctrine/atlantis-jungen.md:417-424`) has a 3-unit gap at the join and a knot overlaying the thread at the centre.
At the sizes actually shipped — the 16 px marker on the darkness bar (`src/components/JungenOperationsPanel.tsx:335-344`; contract at `src/game/jungenPalette.test.ts:221-252`) and the header's 22 px (`src/components/Zersetzung3D.tsx:347-353`) — the thread stroke is 1.8/40 × 16 = 0.72 px (0.60 px needle, 0.88 px knot), and 0.99 px at 22 px: anti-aliased into grey, not a line.
In the world the sprite is 0.24 × 0.10 m (`src/components/ImperiumWorld3DView.tsx:6678-6682`) drawn from a 384 × 160 canvas (`:6663-6672`); from the default overview camera (`:1655-1667`) the sigil is ~3.8 px tall at 1080p (thread ~0.17 px), and from the Mädchen landmark (`:495-499`) ~13 px tall (thread ~0.6 px).
The glyph is the order's one mark and it is effectively invisible in the city unless the player walks up to the dais.
The same glyph is absent from the Junge's chest and absent as a watermark, because there is no dialogue to water (`src/components/Zersetzung3D.tsx:343-399`).

### F9 — [P2] The Zersetzung's light and gold break the Jungen's own palette rules

`Zersetzung3D` lights the room with a warm `0xffb060` lamp and shifts a psyche aura teal → amber `0xe0b04e` → red `0xff3a24` (`src/components/Zersetzung3D.tsx:68`, `:217-222`, `:245-252`) while using the psychiatrist cyan `0x3ee8d2` as the general aura colour (`:119-133`).
The doctrine reserves cyan `#22ccb8` for the whisper-tail and one meter sliver, puts the crimson humiliation gauge at `#641c24 → #65101b`, and says the panel body never glows (`doctrine/atlantis-jungen.md:426-441`, `:460-467`); the only gold concession is the speaker label (`:433-438`).
Here the gold `#ffcf78` is on the `<h2>` (`src/components/Zersetzung3D.tsx:354`) and on the target's name in the broken card (`:379`), a full-frame `CinematicOverlay intensity={0.72}` washes the scene (`:362`), and the banned-colour test passes only because the banned list does not include these hexes (`src/game/jungenPalette.test.ts:212-215`; list at `src/game/jungenPalette.ts:54-71`).
The matte-ink 'Shadow before the Word' becomes a glowing amber-red aquarium.

### F10 — [P2] The world renderer is the cheaper, better stage; its blood calls are arena-only today

The world's `vfxManager` is constructed with `maxActive: 64`, updated and disposed with the world (`src/components/ImperiumWorld3DView.tsx:6781`, `:8879`, `:9126`) and already runs five effect kinds from combat cues (`:8509-8517`).
It never calls `spawnBloodMist` or `spawnBloodPool` — a grep in that file finds neither — while the arena calls both at the strike and records the pool count (`src/components/CombatArena3D.tsx:3991-4012`, `:2983-2985`).
The Mädchen stage's whole blood system is 6–13 cm spheres and a red point light (`src/components/MadchenStrikeCinematic3D.tsx:184-198`, `:251`); the arena's mist, second gout and pool are already implemented and tested through the DOM counter.
Staging in the world is therefore not a rewrite of rendering: it is a camera plan, a site lookup, an actor restage and calls on this manager.

### F11 — [P3] The stage is stamped with the bloodlust from before the deed

Both handlers build the scene from the pre-action `campaign` closure, not from the returned state: `madchenStrikeSceneForExecution(campaign, heirId, targetId, res.success)` (`src/App.tsx:3842`) and `madchenStrikeSceneForOperation(campaign, heirId, kind, targetId, res.success)` (`:3880`) run after `setCampaign(res.state)` (`:3839`, `:3877`) but still pass the old object.
`madchenStrikeSceneForExecution` reads `heir.madchen?.bloodlust ?? 0` from it (`src/game/madchenStrikeCine.ts:89`), so the footer 'Bloodlust {n}' shows the pre-deed value and — because severity is computed from that same number (`src/game/madchenStrikeCine.ts:47-54`) — a First Blood that takes her from 10 to 32 (doctrine's +22, `doctrine/atlantis-maedchen.md:35`) plays 'blood' (clean cut) rather than 'wound' (the blade bites deep) and shows 'Bloodlust 10' while the HUD now says 32.
The most extreme moment of the school is under-staged by exactly one deed's worth of heat.

### F12 — [P3] Detail nits that will show at close range

- The flash light is a single `PointLight` at intensity 6 (`src/components/MadchenStrikeCinematic3D.tsx:251`, `:259`) with no decay curve per severity; at decapitate it is the same flash as at blood.
- The Zersetzung closeness is by radius only: observers lerp from 4.6 to 2.0 m (`src/components/Zersetzung3D.tsx:254-259`); nothing casts a gaze, a whisper or a hand towards the target, so 'four shadows closing in' is four mannequins sliding forward (`:138-159`).
- The Mädchen beat text and the verdict footer never change with severity beyond the label and the bloodlust line (`src/components/MadchenStrikeCinematic3D.tsx:359-373`); the doctrine's severity ladder is described in visual terms ('more droplets at every rung', `doctrine/atlantis-maedchen.md:65-67`) and the current rung is legible only in the top-left kicker (`:325-335`).
- `Zersetzung3D` has no `data-testid` anywhere (grep returns none) and no `role`, while the Mädchen overlay has both (`src/components/MadchenStrikeCinematic3D.tsx:315`, `:320`, `:338`, `:347`, `:361`) — an art-visible stage that the harness cannot address. This belongs to seat 10; flagged here because it limits the pixel proof of everything above.

### F13 — [P1] What the rungs should look like: today versus a severity-driven stage

| Rung | Depth | Today (all rungs, 3.0 s clock) | What the stage should do |
| :--- | :--- | :--- | :--- |
| miss | 0 | same 3.0 s stage; victim sway; no blood (`src/game/madchenStrikeCine.ts:47-54`, `src/components/MadchenStrikeCinematic3D.tsx:240-245`) | 1.2 s only, no hold, no push-in; let the silence be the joke |
| blood | 1 | 62 droplets, flash 6 (`src/components/MadchenStrikeCinematic3D.tsx:250-251`) | one `spawnBloodMist` at power ~1.5 on the world manager (`src/components/CombatArena3D.tsx:5039`) |
| wound | 2 | 84 droplets, same flash | second heavier gout (power 2.4–3.4, `src/components/CombatArena3D.tsx:4892`, `:4943-4944`) + first `spawnBloodPool` (`:4006-4012`) |
| dismember | 3 | 106 droplets + arm from t = 1.12 (`src/components/MadchenStrikeCinematic3D.tsx:253-256`) | both + pool + the 1.2 s hold at 0.4× (`src/components/CombatArena3D.tsx:577-580`) |
| decapitate | 4 | 128 droplets + head; nothing else | both + pool + hold + push-in to 4.4 m / 38° (`src/components/CombatArena3D.tsx:2338-2342`) |

Counts are the non-software path 40 + 22 × depth from `src/components/MadchenStrikeCinematic3D.tsx:250`; software-GL uses 24 + 12 × depth and should keep its lower particle budget while sharing the timing and camera.

### F14 — [P2] Proposal: a six-beat strike at the world camera, built from parts the arena already owns

| Beat | Time | Camera (reuse) | What the eye must see |
| :--- | :--- | :--- | :--- |
| Cut-in | 0.00–0.10 s | world camera snaps to establish 44°, 5.6 m on the pair midpoint (`src/game/arenaVerdictCamera.ts:163`) | the killer at her true silhouette, the victim's kind readable, the citadel site behind them |
| Stalk | 0.10–0.71 s | hold begins at the strike shot 36°, 3.9 m (`src/game/arenaVerdictCamera.ts:164`) | the step out of the colonnade; blade starts to fall |
| Impact | 0.71 s | push-in to 4.4 m / 38°, 1.2 s hold × 0.4 clock (`src/components/CombatArena3D.tsx:2324-2351`) | the hit: flash, `spawnBloodMist`; impact time = 0.05 + 1.2 × 0.55 (`src/game/arenaFinisher.ts:264-266`) |
| Aftermath | 0.71–1.91 s | hold; camera drifting in only if reduced motion is off | falls, sever, second gout and pool at wound+ (`src/components/CombatArena3D.tsx:3993-4012`) |
| Verdict | 1.91 s | hold ends; label appears in the reserved band (≤ 26.6% of frame, `src/game/arenaVerdictCamera.ts:115-128`) | `{killerName} → {victimName}`, the severity label, 'Bloodlust n' (`src/components/MadchenStrikeCinematic3D.tsx:359-373`) |
| Return | ~2.4 s (skippable from 0.7 s) | ease back to the previous landmark; dispose actors | the player is back in the walking view they left (`src/components/ImperiumWorld3DView.tsx:9235-9256`) |

The impact time is the Mädchen finisher's own: `finisherImpactDelay` = 0.05 + 1.2 × impact with `impact: 0.55` (`src/game/arenaFinisher.ts:221-225`, `:264-266`).
Everything in the table except the site lookup and the return tween already exists in the arena; none of it exists in either stage (`src/components/MadchenStrikeCinematic3D.tsx:211-307`).

## Wave-2 task

### W2-ART-117-07 — Put the Strike on the world camera: severity-driven close-up, blood and kind-true silhouettes

Move the Mädchen Strike and the Junge Zersetzung into the world viewport instead of a second renderer: on a landing strike or rite, `ImperiumWorld3DView`'s camera cuts from its current view to an actor pair placed at the deed's site (Mädchen yard for executions; the target's landmark for covert work; `JUNGEN_UMBRA_SITE` for the Junge), plays the act and returns.
Reuse `planVerdictCamera` / `VERDICT_CAMERA` (establish 44° at 5.6 m → strike 36° at 3.9 m, `src/game/arenaVerdictCamera.ts:150-167`) and the arena's 1.2 s hold with `FINISHER_SLOWMO` 0.4 and the 4.4 m / 38° push-in (`src/components/CombatArena3D.tsx:577-580`, `:2324-2351`) so the stage opens near 28% frame height and lands at ≥ 55% on the doer.
Make severity drive time and blood, not just droplets: blood = one impact + `vfxManager.spawnBloodMist` on the world manager (`src/components/ImperiumWorld3DView.tsx:6781`); wound = a second heavier gout + `spawnBloodPool`; dismember/decapitate = the same plus the 0.4× hold before the verdict.
Replace the single `citizen` stand-in with kind-true silhouettes (pet, beast, authority regalia, family dress) and use the Vanguard female at 1.86 m and the existing `maedchen` finisher style (`src/game/arenaFinisher.ts:221-225`, `:252-261`).
Redraw `ThreadGlyph` as one continuous stroke that survives 16 px (≥ 1 px effective stroke, no gap at the eye–thread join, `src/components/ThreadGlyph.tsx:16-26`), and use it as the dialogue watermark and the seal the four rites play.
Wire `onMadchenStrike`, `onJungeStrike` and `onPerformJungenRite` (`src/App.tsx:3885-3944`) by extending `SchoolStrikeResult` (`src/components/SchoolStrikePanel.tsx:22`) to carry the scene spec, and build the spec from `res.state` so bloodlust and severity are post-deed (`src/App.tsx:3842`, `:3880`).
Keep Zersetzung's ink/basalt law (gold only in a speaker label, no warm lamp washing the panel, `doctrine/atlantis-jungen.md:426-441`).

**Acceptance:** at 1440×900 the impact frame holds the primary actor at ≥ 55% of viewport height and ≤ 16 px margin from the frame edges, measured with the existing framing helpers (`src/game/arenaVerdictCamera.ts:191-226`); the same framing holds under reduced motion without the push-in; a First Blood from bloodlust 10 reads severity 'wound' and the footer shows the post-deed bloodlust; the Strike Palette, `onJungeStrike` and `onPerformJungenRite` each enter the stage (today none do); the glyph at 16 px has a continuous ≥ 1 px thread; `findBannedJungenColours` (`src/game/jungenPalette.ts:134-143`) passes on every new Jungen colour; and a `data-strike-stage` hook plus `npm test` prove the entry points.

## Confidence

**High** on every line citation: all files above were read at the cited ranges in this session, and the grep claims (no `arenaFinisher` import in the Mädchen stage, no `spawnBloodMist`/`spawnBloodPool` in the world view, no `data-testid` in `Zersetzung3D`, `setStrikeCine` only at `src/App.tsx:3843` and `:3881`) are direct search results.
**Medium** on the frame-share table: it is arithmetic from vertical FOV, camera position and `HUMANOID_RIG_HEIGHT = 1.28` (`src/components/scene3d/rigFactory.ts:201-204`), and is unverified against a rendered frame; the actor's visual height includes a cloak or hood a few centimetres above the rig constant, so treat 25% as ±2 points, not a pixel measurement.
**High** that the arena push-in, hold and slow-mo exist and that the Mädchen stage never reads them (`src/components/CombatArena3D.tsx:577-580`, `:2324-2351`; `src/components/MadchenStrikeCinematic3D.tsx:211-307`).
I did not run the app, sample a WebGL frame or time the world stage's cost on software GL — the performance risk is for seat 08.
The palette finding for `Zersetzung3D` rests on hexes read in source, not rendered colour; the existing banned-colour test does pass (`src/game/jungenPalette.test.ts:212-215`), which is the point: the guard is narrower than the doctrine.

Only file written is this report. No app/tests/git changes.
