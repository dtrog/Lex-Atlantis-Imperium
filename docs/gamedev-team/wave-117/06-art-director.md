# Wave 117 — 06 Art Director: the rite must happen where the player is standing

## Verdict

**Not yet — the look of the deed exists, but it is not in the world.**

The two schools each have an authored art language and both 3D set-pieces exist. What does not exist is the thing the brief asks for (`docs/gamedev-team/wave-117/00-brief.md:12`): the mission staged inside the viewport the player already walks. Both "3D" stages are full-screen overlays that build their own scene and lock a fixed camera while the citadel is a third scene with its own lighting, exposure and fog. No code path moves the citadel camera to a victim, and no strike target has a world actor to move to.

The arena grammar is the real asset and is pure enough to lift: the verdict-camera plan, the 1.2 s finisher hold with 0.4× slow motion, the azimuth-preserving push-in, the Mädchen finisher style and the five humiliation props. But that camera plan is built around the arena's 9.6 m sand disc (`src/game/arenaVerdictCamera.ts:151`), there is no Jungen finisher style in the style table (`src/game/arenaFinisher.ts:14`), and the one Mädchen stage trigger is the legacy execution button — the Strike Palette that carries the assassinate and humiliate orders never opens it.

Ship order for the look in Wave 2: (1) one in-world stage director in the citadel viewport that pushes in, holds and eases back, skippable; (2) a target-to-world-actor resolver shared by both schools; (3) a held-beat lighting dip plus one unified Mädchen stage palette. Everything else is detail, and detail belongs to seat 07.

## Evidence inspected

- `docs/gamedev-team/wave-117/00-brief.md` — read in full; seat angle :68, staging question :36–37, user quotes :11–12.
- `doctrine/atlantis-maedchen.md` — §V The Strike :61–67 (night, colonnade, severity ladder); `doctrine/madchen-manual.md` — drills :31–40, quiet ladder :61–69.
- `doctrine/atlantis-jungen.md` — staging :249–254, art direction :378–493, palette :401–410, glyph :417–424, overlay :426–441, splicing :443–458, gates :485–493; `doctrine/jungen-manual.md` :82–90.
- `src/components/ImperiumWorld3DView.tsx` — renderer and lights :1612–1706, landmark table :464, world entities :908, `jumpToLandmark` :9225, follow loop :8849, Junge post :6623–6722, dais glyph :6659–6684.
- `src/components/CombatArena3D.tsx` — scene, fog, exposure, lights :2407–2507, finisher camera :2324–2357, lerp :2852–2865, slow motion :2830, director resume :3603–3606, verdict camera call :4514, finisher use :4362–4375, humiliation prop :4554.
- `src/game/arenaFinisher.ts` :14–369; `src/game/arenaHumiliation.ts` :23–93; `src/game/arenaVerdictCamera.ts` :150–176 (contract :115–120) — all read at the cited lines.
- `src/components/MadchenStrikeCinematic3D.tsx` :24–378 and `src/components/Zersetzung3D.tsx` :1–401 — read in full for look, camera, palette and beats.
- `src/components/TortureDungeon3D.tsx` :95–99, :327; `src/App.tsx` :571, :3463–3491, :3836–3903, :4924–4934 (via PolityView), :5294–5330; `src/components/PolityView.tsx` :2726, :2763, :3291, :4924–4934.
- `src/game/madchenStrikeCine.ts` :19–134; `src/components/SchoolStrikePanel.tsx` :20–313; `src/game/jungenPalette.ts` :14–178; `src/components/ThreadGlyph.tsx` :16–128; `src/game/jungenPalette.test.ts` :255; `src/game/jungenStage.test.ts` :9, :18, :110–158.
- `scripts/gamedev-wave.mjs` :238–309 — the report contract and title rule.

## Findings


**F1 — Both "3D" stages are separate rooms, not the citadel.**

- `MadchenStrikeCinematic3D` is a fixed `inset-0 z-[70]` overlay (`src/components/MadchenStrikeCinematic3D.tsx:314`) around its own `THREE.Scene` (`:95`), its own fog 12–30 (`:97`), its own fixed `PerspectiveCamera(42)` at (0.4, 3.1, 8.6) (`:98–100`), a radius-15 floor disc (`:138`), a back wall at z −3.8 (`:145`), four pillars at x ±2.9 and ±6.2 (`:146`) and a killer standing at x −2.5 (`:151`).
- `Zersetzung3D` is another overlay (`src/components/Zersetzung3D.tsx:344`), another scene (`:49–51`), a static camera at (0, 3.2, 8.4) with fov 48 (`:53–55`) and its own new `WebGLRenderer` (`:57`) inside a 22×22 room (`:72`).
- The world viewport is a third scene with a third renderer (`src/components/ImperiumWorld3DView.tsx:1612`).
- So the player leaves the citadel to watch, and the only trace left in the world is the changed state afterwards.
- Mounting a stage in-world should reuse the world renderer already at `:1612`; only the Mädchen overlay does that today, through the shared-renderer helpers (`src/components/MadchenStrikeCinematic3D.tsx:24–31`).

- `Zersetzung3D` even contradicts its own doctrine's setting: the Junge manual stages Zersetzung in street, alley, forum or tavern (`doctrine/atlantis-jungen.md:249–254`), while the component's header describes a cold dim apartment room and its exit button reads "Leave the Apartment" (`src/components/Zersetzung3D.tsx:29–33`, `:390–397`).
- The legacy torture stage is the same pattern: an `inset-0 z-[70]` overlay (`src/components/TortureDungeon3D.tsx:327`) with its own scene (`:95`), background 0x060508 (`:96`) and fog 10–30 (`:97`).
- It is a general prisoner viewer reached from Polity (`src/components/PolityView.tsx:2726`, `:2763`), not part of the Junge strike flow, so the world has no Junge rite art at all beyond the dais (F6).

**F2 — Three lighting universes, and the held beat needs a fourth look.**

- The citadel is bright golden-hour: ACESFilmic with exposure 1.18 (`src/components/ImperiumWorld3DView.tsx:1627–1628`), background and `FogExp2` 0x0b1220 at 0.012 (`:1639–1641`), hemisphere 0x7fb5d9 / 0x241912 at 1.15 (`:1670`), sun 0xffdfb0 at 2.35 placed (14, 22, 14) (`:1672–1673`), cyan holo point 0x3ee8d2 at 2.8 (`:1689`), fov 44 (`:1655`).
- The arena is an eclipse: background 0x0b0a0c (`src/components/CombatArena3D.tsx:2408`), `FogExp2` 0x120e1c 0.0095 (`:2412`), exposure 1.44 (`:2449`), hemisphere 0xa9c4e2 / 0x2e2224 at 1.38 (`:2487`), key 0xffd9a0 at 3.15 (`:2489–2490`), rim 0x49e6d8 at 1.25 (`:2500–2501`), sand fill 0xffb27a at 0.28 (`:2505–2506`).
- The two stages are night rooms: 0x06050a with fog 12–30 (`src/components/MadchenStrikeCinematic3D.tsx:96–97`) and 0x05050a with fog 9–24 (`src/components/Zersetzung3D.tsx:50–51`).

- The doctrine sets the Mädchen strike at night with the colonnade behind the victim (`doctrine/atlantis-maedchen.md:61–62`).
- Neither the world's exposure nor the arena's eclipse will simply "be" that night, and jumping from 1.18 to 1.44 plus a different sun and fog across a camera cut is a visible pop.
- The cheap, honest bridge is a held-beat rig that the stage director applies to the world's own lights and fog for the duration, then restores: lower the sun, raise the exposure toward the arena's 1.44, cool the ambient.
- I did not read a single lighting-preset helper in the world view, so that rig is new code; the exact dim factor is a visual judgement that must be checked on screen, not guessed here.

**F3 — There is no camera route from the citadel to a person.**

- `jumpToLandmark(id)` is a hard cut: it sets the camera position and the orbit target directly from the landmark table and calls `renderOnce()` (`src/components/ImperiumWorld3DView.tsx:9251–9256`), after switching follow off (`:9241`).
- The landmark table (`:464–504`) lists fixed views only and has no Junge entry even though the post exists (`:521–526`).
- The follow loop chases the sovereign and nothing else (`:8849–8856`), and the camera toggle offers exactly "Following Sovereign" or "Free Orbit" (`:9463–9474`).

- What to lift from the arena instead: on a defeat, if `combat.arenaShow && directorFollowRef.current`, the director reads the fallen root's x/z and a target height (0.95, or 0.55 for a beast) (`src/components/CombatArena3D.tsx:2330–2338`), keeps the current azimuth (`:2339–2343`), places the desired camera at target + direction × 4.4 with y = target.y + 1.45 (`:2345–2346`), sets fov 38 (`:2347`) and holds `FINISHER_HOLD_MS` = 1200 ms (`:2349`, `:578`).
- During the hold the animation clock is scaled by `FINISHER_SLOWMO` 0.4 (`:2830`, `:580`), the camera lerps position, target and fov with `Math.min(1, dt * 3.4)` (`:2846–2865`), and the centroid follow resumes only after the hold (`:3603–3606`).
- That is the complete push-in / hold / return grammar, in one file, driven by pure numbers.

- The pure planner `planVerdictCamera` is only half portable: its constants are explicitly sized to the arena bowl — horizontal radius 8.6 m from a 9.6 m sand disc (`src/game/arenaVerdictCamera.ts:15`, `:151`), 14° establish and 4° strike clearances (`:150–167`).
- Pointed down a street those clearances mean nothing.
- The poster contract is portable and worth lifting first: top text band at most 0.34 of the viewport, 0.266 for a fatality and 0.328 for a humiliation (`src/game/arenaVerdictCamera.ts:115–120`), so type never lands on the figures.
- A world planner can reuse the 2D walkability oracle `isWalkableWorldPoint`, already imported and used to place the Junge dais (`src/game/jungenStage.test.ts:9`, `:143`).

**F4 — There is no world actor to point the camera at.**

- `worldEntities` is the pickable list (`src/components/ImperiumWorld3DView.tsx:908`) and it holds named landmarks and cast: it ends at `entity_bloodline_ledger` (`:1390`) and has no generic citizen, pet, beast or target.
- The animated population is elsewhere and bounded: at most 7 autonomous citizens (`:7412–7430`, label colour #3EE8D2 at `:7424`, pickable id `entity_agent_` + id at `:7428`), up to `RENDERED_HEIRS_LIMIT = 8` heirs (`:682`, `:7247–7285`), one hound (`:7533–7546`), living slaves (`:7552–7570`), the spouse (`:1271`).
- The rig lookup `actorRigById` (`:736`) is filled only for the four arena fighters and the sovereign (`:2997`, `:3007`, `:3017`, `:7677`).

- The strike roster is a different universe from the world population.
- `localSchoolTargets` (`src/components/SchoolStrikePanel.tsx:86–115`) offers autonomous agents (`:95–97`), `campaign.pets` (`:98–104`), other heirs (`:105–107`), the spouse with the literal id `'spouse'` (`:108–110`) and `'family-psychiatrist'` (`:111–113`).
- A pet or the family psychiatrist can be ordered killed while no such figure stands in the citadel.
- Any in-world staging therefore starts with a resolver: target kind → existing world actor → an anchor position at the school site if no actor exists.
- Which targets actually resolve is a programmer seat's question, but the art direction depends on the answer: a rite played at empty air is worse than an overlay.

**F5 — The Mädchen stage is wired only to the old execution buttons, never to the Strike Palette, and humiliate never gets a stage at all.**

- Only two handlers set the cinematic state: `onExecuteMadchenExecution` (`src/App.tsx:3836–3846`) and `onExecuteMadchenOperation` (`:3874–3884`), both from the operations panels (`src/components/PolityView.tsx:4924–4930`).
- `onMadchenStrike` (`src/App.tsx:3885–3903`), the handler of the Mädchen `SchoolStrikePanel` (`src/components/PolityView.tsx:4932–4934`), runs the strike and sets the campaign, toast and seal stamp — it never calls `setStrikeCine`.
- The two school methods are `assassinate` and `humiliate` (`src/components/SchoolStrikePanel.tsx:48–53`); the first opens a stage only from the legacy button, the second opens nothing anywhere.

- Yet the stage already carries the Mädchen severity ladder: severity is derived in `madchenStrikeCine.ts` (`src/game/madchenStrikeCine.ts:37`), feeds a 0–4 depth (`src/components/MadchenStrikeCinematic3D.tsx:34–40`), blood count `24 + sev * 12` on software GL else `40 + sev * 22` (`:248–252`), and dismemberment of head at severity ≥ 4 or right arm at ≥ 3 (`:253–257`).
- The arena knows one Mädchen shot only: accent 0x7ee9d6, slash scale 1.8, burst count 32 (`src/game/arenaFinisher.ts:221–225`), with impact fixed at 0.55 (`:264–266`) and `resolveFinisherStyle` taking only a `FinisherIdentity` (`:252–261`).
- So "reuse the arena Mädchen finisher" means lifting the timing, hold, sound and push-in grammar, not that single shot; severity must stay the stage's own.
- The arena's five humiliation props (`src/game/arenaHumiliation.ts:23–39`) are used only inside the arena (`src/components/CombatArena3D.tsx:4554`, plus the crowd line in `src/game/spectacleInterventions.ts:1192`); no school stage references them.

**F6 — The Jungen have the strongest art direction and the least staging.**

- The tokens exist as one module: `src/game/jungenPalette.ts:14–33`, the banned colours at `:47` and `:54–71`, the tier dye at `:149–155`.
- The glyph is authored geometry: the thread-eye paths in `src/components/ThreadGlyph.tsx:16–23`, stroke weights at `:26`, the cyan knot #22ccb8 at `:29`, the canvas helper at `:103–128` defaulting to thread #5c3a72 (`:109`).
- The world carries exactly one in-world instance: the dais sigil sprite, drawn with thread #5c3a72 and knot #22ccb8 on a 384×160 canvas (`src/components/ImperiumWorld3DView.tsx:6663–6682`), lit by thread materials 0x5c3a72 / 0x4a2c5e (`:6628–6629`), pickable as `entity_jungen_umbra` (`:6720–6722`), labels in #22ccb8 (`:525`).

- `Zersetzung3D` is where the palette is most complete: the ThreadGlyph header in thread #4a2c5e with knot #22ccb8 (`src/components/Zersetzung3D.tsx:347–353`), title #ffcf78 (`:354`), status #22ccb8 (`:356`), the ink panel background #10121d/95 (`:344`), the four shadow observers in 0x5c3a72 (`:140–151`) closing from radius 4.6 to 2.0 (`:255–259`), and the target's aura stepping teal 0x3ee8d2 → amber 0xe0b04e → red 0xff3a24 (`:120–133`, `:217–219`, `:245–248`).
- That palette belongs around the Junge post in the world; the thread that runs from the dais's needle knot to the victim would be the Junge equivalent of the Mädchen halo.
- What is missing is any arena-side identity for it: `FatalityStyleId` has six ids and none is Jungen (`src/game/arenaFinisher.ts:14`), so the Jungen would map onto the `humiliation` kind (`:268`) or need a seventh style.

- Nor is `Zersetzung3D` reachable from a school order.
- Its state is only ever set by `onViewZersetzung3D` (`src/App.tsx:3484–3486`), which is handed down from the single "3D" watch button in Polity's Zersetzung list (`src/components/PolityView.tsx:3291`), applied at `:3288`; it is mounted once (`src/App.tsx:5318`).
- Its prop is only `{ targetName, techniqueId, techniqueName }` (`src/components/Zersetzung3D.tsx:19–24`; state type at `src/App.tsx:571`) — a name string, no actor id and no position.
- Neither the Junge operations panel nor the Junge strike path opens it.

**F7 — Mädchen have three palettes and no palette module.**

- The overlay is warm gold, bronze and red: success accent #E05B4E, failure #C6BAA6 (`src/components/MadchenStrikeCinematic3D.tsx:311`), header #F5DBA0 (`:330`), buttons #5A4632 / #16101A (`:336–353`), key light 0xffe2c0 at 1.7 with rim 0xb93b46 (`:123–133`), floor 0x0c0a11 (`:138`), killer cloak 0x2a1230 and armour 0x8e2436 (`:151–165`).
- The arena's Mädchen style is cyan, accent 0x7ee9d6 with element aether (`src/game/arenaFinisher.ts:223`).
- The strike panel is violet and gold: button text #E6C7F5 with hover #D4A44A (`src/components/SchoolStrikePanel.tsx:202`), heading #E6C7F5 (`:263`), notice #F5DBA0 on border #D4A44A (`:291`).
- A glob of `src/game/*alette*.ts` returns only the Jungen module and its test, and that test deliberately pins every Mädchen literal byte-identical (`src/game/jungenPalette.test.ts:255`).

- Before a Mädchen stage enters the world the wave has to pick one stage palette.
- My recommendation is the overlay's gold-and-red: it is the image the player already associates with the deed, its rim 0xb93b46 survives the citadel's blue ambient far better than cyan does, and the arena's 0x7ee9d6 reads as arena lighting rather than Mädchen heraldry.
- An implementation that unifies them will have to touch the literal-pinning test in the same change.

**F8 — Text and chrome when the beat is in-world.**

- In the overlay the type sits on a full-screen dim (background #050407/96, `src/components/MadchenStrikeCinematic3D.tsx:314–330`); in the arena the same need is solved numerically by the poster band (`src/game/arenaVerdictCamera.ts:115–120`).
- If the stage moves into the world viewport, the world's own controls stay painted over the picture unless explicitly hidden: the travel toggle (`src/components/ImperiumWorld3DView.tsx:9342`), the camera toggle (`:9463`), the labels toggle (`:9478`), the dossier (`:9718`) and the view root `world3d-view` (`:9334`).
- The stage director should take over the view's chrome and reserve the top band, and the verdict text should be worked out before the camera is written.
- Otherwise the first in-world frame will show the player their own toggle buttons in the corner of the ritual.

**F9 — Actor scale and the static Junge GLB (asset-forge note).**

- The world's Junge Umbra is a 1.72 m GLB with 196 nodes and 26 materials but zero skins and zero animations (`src/game/jungenStage.test.ts:110–117`); it can stand on the dais but cannot gesture.
- The doctrine's silhouette for the Junge is a hooded, cloaked youth of 1.45–1.55 m (`doctrine/atlantis-jungen.md:387–394`) — the world asset is about 0.2 m taller than the text says.
- The two stage components instead build articulated humanoids from the shared builder (`src/components/Zersetzung3D.tsx:113`, `:140`; `src/components/MadchenStrikeCinematic3D.tsx:151–181`).
- For an in-world stage, either the articulated figure owns the performance or the GLB gets an animation set; the world's own Junge fallback is already an articulated councillor at scale 1.34 (`src/components/ImperiumWorld3DView.tsx:6692–6703`).

- The cast gap is the same story: the stage builds a killer, a victim, blood and dismemberment locally (`src/components/MadchenStrikeCinematic3D.tsx:151–198`, `:248–270`), none of which exists as a world prefab.
- Blood, the severity-driven droplets and the four-pillar frame are reusable as authored geometry, but they will need to be positioned relative to a world anchor rather than a hard-coded origin at (0.15, 1.45, 0.2) (`:98–100`).

**Reuse ledger — what is safe to lift from the arena.**

- Timing: `FATALITY_ATTACK_DURATION` 1.2 (`src/game/arenaFinisher.ts:207`), impact at `finisherImpactDelay` = 0.05 + 1.2 × impact (`:264–266`), `FINISHER_HOLD_MS` 1200 (`src/components/CombatArena3D.tsx:578`), `FINISHER_SLOWMO` 0.4 (`:580`).
- Camera: the push-in block itself (`src/components/CombatArena3D.tsx:2334–2347`), the camera lerp with `dt * 3.4` (`:2846–2850`) and the lerp targets (`:2852–2865`).
- Staging: the two-party lineup constants `attackerLead: 1.6`, `victimSpacing: 1.55` (`src/game/arenaVerdictCamera.ts:148`) — the Mädchen's Second Blood needs two victims, so this is the only existing rule for spacing them.
- Text: the poster band contract (`src/game/arenaVerdictCamera.ts:115–120`).
- Sound hooks: `finisherSoundTimeline` (`src/game/arenaFinisher.ts:331–369`), contact gains 1 / 0.85 / 0.45 (`:327`), and `finisherContactCues`, where humiliation returns only `crowd_laugh` (`:287–293`).
- Humiliation objects: the five props, each with a label, move name, windup and crowd line — `pacifier_scepter`, `rubber_chicken`, `pram_of_the_fallen`, `cap_and_bells`, `diaper_of_shame` (`src/game/arenaHumiliation.ts:23–39`), assigned at `:66–75` with their sound at `:87–93`.
- Cloth and crowd: `fireClothesRip` (`src/components/CombatArena3D.tsx:1644–1663`) plays the rag-hide, the pale hit bursts 0x241c2c / 0xede6d6 and `arenaAudio.playArenaCrowd('laugh')`.
- The Mädchen finisher identity: label "Mädchen's Edict", windup "The halo answers", clip cleave, element aether (`src/game/arenaFinisher.ts:221–225`).
- The stage's own beat clock (stalk, strike, aftermath, done at 0, 800, 1350, 3000 ms; skip at 700 ms — `src/components/MadchenStrikeCinematic3D.tsx:59–72`) and its test hooks: `madchen-strike-cinematic`, `-skip`, `-close`, `-verdict`, plus `data-outcome`, `data-severity`, `data-victim-kind`, `data-beat` (`:315–319`).

**Staging anchors — where the two schools' beats can stand in the citadel today.**

- Mädchen yard: the landmark entry in `LANDMARK_CAMERAS` (`src/components/ImperiumWorld3DView.tsx:464–504`) sits at camera (7.9, 5.35, 20.2) looking at (8.15, 1.75, 11.9); the yard is `entity_madchen_yard` (`:1152`), the vanguard is `entity_madchen_vanguard` (`:1164`) and the drillmaster is `entity_drillmaster_vibia` (`:1176`).
- Junge post: `JUNGEN_UMBRA_SITE {x: 9.78, z: 11.8}` (`src/components/ImperiumWorld3DView.tsx:521`), model `/models/jungen_umbra.glb` (`:522`), label colour #22ccb8 (`:526`), the entity id `entity_jungen_umbra` (`:1206`), the dais 0.84 × 0.7 (`src/game/jungenStage.test.ts:20–21`).
- The dais is checked walkable with `isWalkableWorldPoint` (`src/game/jungenStage.test.ts:143`), so the same oracle can approve a camera stand-point or a victim spot near either site.
- The world already knows how to make a landmark respond with a sound: the jump to the Mädchen yard plays its own cue (`src/components/ImperiumWorld3DView.tsx:9233–9234`), which gives the in-world stage a precedent for a signature chord on arrival.
- There is no dedicated in-world prop for either rite beyond the dais: the Mädchen yard has its three named entities, the Junge has the thread sigil (`:6659–6684`). Everything else — blocks, blood, the spectator ring — has to be spawned for the beat.

## Wave-2 task

### Citadel Stage-Master — the mission camera, lighting and palette played inside the world viewport instead of in a separate room

Build one in-world staging mode, shared by both schools, inside the citadel viewport the player already walks. It has four jobs. (a) The state machine: open on an ordered target, hide the world chrome, frame the target, hold, close, restore camera and UI. (b) The held-beat lighting rig on the world's own lights and fog — dim the sun, lift the exposure toward the arena's 1.44, cool the ambient, then restore every value from a saved snapshot. (c) The camera: the arena finisher grammar on the world camera — keep the current azimuth, dolly to about 4.4 m from the target with target height 0.95 (beasts 0.55), fov 38, camera lerp alpha `Math.min(1, dt * 3.4)`, a 1.2 s hold with animation scaled to 0.4, skipped entirely under reduced motion and software GL, then an eased return to the previous landmark view. (d) The look: one chosen Mädchen stage palette (the recommendation is the overlay's gold/red, F7) and the existing Junge thread tokens and glyph painted around the victim in the world, keeping the Mädchen 0–4 severity ladder and the Jungen aura ramp. The camera planner is new art code, not a port of `arenaVerdictCamera`, which is sized to the 9.6 m sand disc (`src/game/arenaVerdictCamera.ts:151`); reuse its poster-band contract and the 2D `isWalkableWorldPoint` oracle already used at the Junge dais (`src/game/jungenStage.test.ts:143`).

Acceptance criteria, each anchored to what exists today:

- A Mädchen `humiliate` or `assassinate` from the Strike Palette (`src/components/SchoolStrikePanel.tsx:48–53`) and a Junge `zersetzen` order both open the in-world beat in the citadel viewport; today only the legacy execution handlers reach the cinematic (`src/App.tsx:3842`, `:3880`) while the palette handler does not (`:3885–3903`).
- The beat adds no scene and no renderer: the world's single `WebGLRenderer` (`src/components/ImperiumWorld3DView.tsx:1612`) draws the whole performance, replacing the overlay pattern of `src/components/Zersetzung3D.tsx:49` / `:57`.
- World chrome is hidden for the duration and restored after: travel toggle (`src/components/ImperiumWorld3DView.tsx:9342`), camera toggle (`:9463`), labels toggle (`:9478`), dossier (`:9718`).
- Text sits in a top band of at most 34% of the viewport, following the arena poster contract (`src/game/arenaVerdictCamera.ts:115–120`).
- Reduced motion and software GL skip the hold and the tween, as the arena does (`src/components/CombatArena3D.tsx:2830`, `:2846–2850`).
- The Junge beat paints the ThreadGlyph header in #4a2c5e with knot #22ccb8, title #ffcf78, status #22ccb8 and the teal → amber → red aura ramp (`src/components/Zersetzung3D.tsx:347–356`, `:120–133`); the world Junge is either the 1.72 m GLB (`src/game/jungenStage.test.ts:117`) with a performance supplied by the articulated fallback (`src/components/ImperiumWorld3DView.tsx:6692–6703`) or a corrected asset that meets the doctrine silhouette (`doctrine/atlantis-jungen.md:387–394`).
- The Mädchen severity ladder is preserved: the 0–4 depth and the blood-count and dismember thresholds (`src/components/MadchenStrikeCinematic3D.tsx:34–40`, `:248–257`) still vary with the strike's severity (`src/game/madchenStrikeCine.ts:37`).

Depends on: the target-to-world-actor resolver and the strike-handler wiring from the programmer seats (F4, F5), since the art mode can only frame a victim who exists in the citadel. Out of scope: any new arena finisher style beyond the palette work, any damage or AI change, and any app or test edit in Wave 117 — this wave is reports only.

## Confidence

High on everything in F1–F9 that is a literal read of a file: line references, constants, palette values, wiring and mount points were read at the cited lines in this checkout. The verdict is therefore a statement about code shape, not a claim about how the game feels.

Medium on the art judgement. The recommendation to keep the Mädchen overlay's gold/red over the arena's cyan is mine, reasoned from the two colour sets (`src/components/MadchenStrikeCinematic3D.tsx:311`, `src/game/arenaFinisher.ts:223`) against the world's blue ambient (`src/components/ImperiumWorld3DView.tsx:1670`), not from a measured contrast ratio.

**Unverified** — I did not launch the app, build a scene or capture a frame. Actual on-screen contrast, frame cost of a world-resident stage, whether the 1.72 m Junge GLB reads as the doctrine's 1.45–1.55 m silhouette in the yard, whether a colonnade is actually visible from the Mädchen landmark camera, and the exact dim factor for the held-beat lighting rig are all for the implementation's own screenshots and E2E pass to confirm.

Only file written is this report. No app/tests/git changes.
