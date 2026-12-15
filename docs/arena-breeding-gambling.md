# The Amphitheatre Economy — Real-Time 3D Gladiator Spectacle, Professions of Blood, *Atlantis Mädchen* & *Ludi Cursus*

> **Codex Classification:** Volumen 9999 (*Volumen Ultima Initii*) · Volumen XIV (*Anima Imperii*) · Spectacle, Genetics & Chariot Racing
> **Principium:** *"Atlantidem intrando, pugnare debes."* — §9999.9999 *(Coin, genetics, and blood on the 3D Arena sand.)*
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Patron of the Imperial Box*

![Venatio — Coin and Blood Upon the Marble](../src/assets/images/lore_venatio.jpg)

> *Markus Vellus:* "Auto-resolved brackets belong to idle clerks; in Neo-Roma the Amphitheatrum has **ONE** way of showing steel — a **real-time, auto-resolved 3D spectacle (`CombatArena3D`)**. The sand does the fighting. You watch your own house, your retinue, or whoever was sent; you touch no Action Point, command no turn, and click no tile. Pause the show, pick a camera, bend the odds with an intervention, and wager on who takes the next fall — the crowd is watching you as much as the fighters. When the blood dries, open the non-combat **Ludi Cursus** lanes at `domus`."

---

## I. Precedent of the Sand — Real-Time Spectacle & Non-Combat Racing

Under **Lex Atlantis**, every Amphitheatrum bout — the sovereign's *Munera*, **Spectator Sands**, the ridicule cards, the household spectacle cards, Champion's Court challenges, patron cards and the Grand Munus — uses **ONE 3D battle style: a real-time, auto-resolved show** inside `CombatArena3D`. The fighters pick their targets, close, strike, prime and detonate combos on their own fixed simulation clock. **You do not command them:** there is no Action Point bar, no *End Turn*, no tile click, no `1–4` ability and no tactical turn in the arena. You watch your own house or retinue, or whoever was sent to the sand — and you may pause, change speed or camera, intervene, and bet the live book. Old non-AP auto-resolved tournament brackets and instant-roll bout buttons remain retired; the show is a real 3D bout, not a dice roll.

**3D Turn-Based AP Combat is not the arena.** The turn-based AP engine — 30 elevated tiles, per-unit Action Points, reachable-tile movement, `1–4` abilities, Companion Guidance, Swarm Overwatch and `Space` to end a turn — remains only for **non-arena missions**: the `vetting_duel` (*Regula Octava*), `brawl` (Alley Brawl), `siege` (Imperial Siege) and `assassination`. No arena card enters that loop, and no arena hotkey ends a turn.

- **The *Munera* (House card, auto-fought in real time):** Enter `gladiator_games` in **Polity → Arena** (`magistrate`+) — the CTA reads **"Send the House to the Sand — Watch the Real-Time Show."** Your core 4-unit squad (Hero · Companion · Beast · Ally) — reinforced by an armed active slave, contracted professionals, and up to two swarm envoys — takes the sand and fights automatically. Victory still pays the ordinary Sovereign *Gladiator Games* rewards (purse, XP, **`gladiatorWins`** for `first_arena` progression, Dominance, Brawling, the Skill Point cadence) and the show is still graded, demanded and settled as before.
- **The *Venatio* (Beast Allies on the Sand):** Tamed war-stock and spliced hybrids deploy as auto-fighting squad allies inside the real-time arena show, and as AP-controlled squad allies only in the non-arena missions ([`docs/pets-and-beasts.md`](pets-and-beasts.md)).
- ***Supplicium* & *Damnatio ad Bestias*:** Doctrinal spectacle cards (*Supplicium Gallinaceum*, *Ludi Asyli*, *Ludi Monstrorum*, *Ludi Unterkind*) feed the Amphitheatrum economy, *Crowd Fervor*, and *Libitinarius* remains ledgers under **§0.5**. They run through the same real-time show.
- **The *Ludi Cursus* (Non-Combat Chariot Racing):** Five-lane 3D racing (`RaceTrack3D.tsx` + `raceEngine.ts`) gated in **Polity → Arena** to **`domus` / `hegemon`** stages (the gate lives in the Arena view; `raceEngine.ts` itself does not check the stage) — track wagering, doping, sabotage, and hazards, with no squad combat.

![Amphitheatrum Atlantidis — Blood, Neon and the Roar of the Crowd](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

---

## II. *Gladiator Games* (`CombatArena3D`) & Imperator Demands

![Arena Gladiator Opponent — Murmillo and Retiarius Challengers](../src/assets/images/portrait_enemy_gladiator.jpg)

```mermaid
flowchart LR
  ARENA[Polity · Arena\nSend the House to the Sand] --> LAUNCH[CombatArena3D\nReal-Time Auto-Show]
  LAUNCH --> WATCH[Watch the House / Retinue / Sent Fighter\nNo AP · No Turn Commands · No Tile Clicks]
  WATCH --> MEDDLE[Pause · 1×/2× · Camera\nDose · Sabotage · Beast · Mob Buffs · Live Book]
  MEDDLE --> OUTCOME[Auto-Fought to Victory or Defeat\nHouse Purse + XP + gladiatorWins / Fixed Spectacle Purse]
```

### 0. One Show on the Sand — the Real-Time Engine (`arenaShow.ts`)

Every amphitheatre launch — `launchCombatMission` for `gladiator_games`, **Spectator Sands**, the ridicule cards, **Send Your Own to the Sand**, an accepted Champion's Court challenge, a staged patron card and the Grand Munus — is shaped as before (stipulation → rival/champion branding → metadata) and then handed to `startArenaShow(combat, campaign)` instead of the old NPC-ally turn loop. The show is **deterministic and read-only against your inputs**: same state + same elapsed time produces the same result, with no `Math.random`, `Date`, timers or network in the engine.

| Real-time rule | Value |
| :--- | :--- |
| Simulation step | **`50 ms`** fixed substeps |
| One `advanceArenaShow` call | caps at **`2000 ms`** (a final partial step is allowed) |
| Render cadence | one batched `advanceArenaShow` call per frame at the chosen **`1×` / `2×`** speed (accumulated time capped at **`2000 ms`**); the engine substeps **`50 ms`** internally |
| Show turn used by grade, demands & `swift_doom` | **`8 s`** of show time — `turn = max(turn, 1 + floor(elapsedMs / 8000))` |
| Burning-oil tick | **`900 ms`**, **`5`** damage (shield first) |
| Burning-oil disc | radius **`0.72`** grid units; first tick at **`900 + i × 137 ms`**; lasts until the show ends |
| Team buff from the mob | **`12 s`** |
| Attack wind-up | **`220 ms`** melee, **`360 ms`** ranged, **`+70 ms`** for a power strike |
| Power strike | every **`4`** attacks for humanoids, every **`3`** for beasts and casters; **`×1.5`** damage and **`×1.35`** cooldown |
| Elemental follow-through | Superconduct stuns **`1200 ms`**; Overload splashes **`8`** damage within **`0.9`** grid units |
| Damage tempo | after armour mitigation, a strike deals `max(3, round(mitigated × ARENA_SHOW_DAMAGE_SCALE))` with **`ARENA_SHOW_DAMAGE_SCALE = 0.2`** — a default starter house card settles in about **`16 s`** (15.7 s in the deterministic fixture), long enough to intervene and bet |
| Client event history | the newest **`300`** show events in `App` (render mirror, hydration and saves), so a whole real-time show — not only its last few seconds — feeds the crowd story, barker and grade; the visual alert ledger stays capped at **`60`** |

**Start of the show.** `startArenaShow` is idempotent and refuses (returns the state unchanged) unless the combat has not started a show, is in the `'player'` phase and has living units on both sides. It marks the card `spectacle: true`, resets the bout counters, keeps the pre-fight wager, crowd demand, opponent, stipulation, season card, challenge id and verdict untouched, and places the living units in deterministic, floating-point side formations (the house on the left, the enemy on the right; the dead stay dead). It builds a runtime (`ArenaShowRuntime`, `version: 1`) for every living unit with a human-readable weapon label and attack style — reach, interval, movement speed, periodic special — so each fighter is recognizable on the sand and in the rail. It adds one **burning-oil** hazard per existing `oil_trench` tile only when the card carries **The Burning Sand** stipulation. A new runtime is `elapsedMs: 0`, `finished: false`, `liveMarket.round: 0`, no bets, no buff and no fall yet.

**Who fights.** Every living unit, on both sides, is driven by the same heuristic: pick the nearest living enemy (distance tie → lower HP → id), face it, close to attack range, and strike when the cooldown is ready. Basic strikes are physical; every few attacks a fighter unleashes an elemental power strike that can prime the target and trigger the arena's elemental combos (the shared combo table sets the multiplier; **Superconduct** stuns for `1200 ms` and **Overload** splashes `8` damage within `0.9` grid units). Attack wind-ups are `220 ms` in melee and `360 ms` by ranged/cast (plus `70 ms` on a power strike), so the visible choreography matches the damage. A haste effect (`+15%`), the house team buffs and the chosen speed are applied without ever reading player input. The engine schedules telegraphed `ArenaShowPendingStrike`s, moves units with soft separation so no two settle on the same coordinates, and clamps them to the sand. A beast released mid-show by an intervention is picked up lazily as a new runtime fighter.

**No manual control.** While `combat.arenaShow` exists, `CombatArena3D` hides the AP/ability/move HUD and the *End Turn* bar and gates all tile/actor click commands; `App` ignores the arena turn hotkeys, so `Space` never ends a turn here. The pre-show intro title card (`1.2 s`, skipped under reduced motion) and a finisher hold also hold the simulation. Pause/Resume holds the real-time clock; `1×`/`2×` scales the elapsed time; the camera presets are **Action**, **Close**, **Imperator**, **Crowd**, **Top** and **Cinematic** — an arena show opens on the closer **Action** framing so weapons, shields, armor and nameplates read clearly, and the choice is remembered in `localStorage` only (never in the campaign save; the v1 board-camera preference is ignored). The tick loop (`advanceArenaShow`) runs only while `combat.arenaShow` exists, the phase is `'player'` and the show is not paused, intro-covered or finished. Even untouched, the show resolves itself to a conclusion.

**The end of the show.** When the last living enemy falls the phase becomes `'victory'`; when the last house unit falls it becomes `'defeat'` (a mutual wipe counts as a defeat for the house). The show sets `arenaShow.finished = true`, clears pending strikes and any team buff, refunds any unsettled live-book tickets if no fall ever happened, writes a result log line and stops. A unit left at 0 HP by an intervention (sabotage, an overdose or any future effect) is detected on the next 50 ms step and runs the same death-and-fall path exactly once via `handledDeaths`, so intervention kills also settle the live book; no `defeat` is emitted twice. The show clock advances `combat.turn` every 8 seconds (`max(turn, 1 + floor(elapsedMs / 8000))`), which is the turn the grade, crowd demands and `swift_doom` read. The existing settlement path (`buildCombatOutcome` → `applyCombatOutcome`, plus the grade, crowd-demand, season, stipend, crown and pre-fight wager rules) then runs exactly once. Show logs are newest-first and capped at **14** lines; emitted visual events carry one shared `lastActionSeq`, deterministic ids and a `stepIndex`, and attack/hit/defeat events carry `isRanged`/`attackStyle`/`attackerId`/`strikeId` so the renderer always uses the right weapon choreography even for floating-point positions and delayed hits.

**House rewards vs fixed spectacle purses.** A **house card** keeps `spectator` falsy and pays the ordinary Sovereign *Gladiator Games* rewards — the standard victory purse, `120 + 30 × combosTriggered` XP, **`+5` Dominance**, **`+2` Brawling**, **`+1` `gladiatorWins`** and the Skill Point on a victory whose pre-win `gladiatorWins` is even (see §II.1). Rival-branded patron and Grand Munus cards are ordinary house cards carrying season metadata. A **Spectator Sands** retinue engagement keeps its existing spectator branch: the standard battle purse, **`+2` Dominance**, **`+1` `gladiatorWins`**, one circuit win, and no personal XP, loot or materials (§II.1). A **single-fighter spectacle card** (a ridicule card or a *Send Your Own* card — *Venatio*, *Ludi Pueriles*, *Consort's Duel*, *Ludi Servorum*) keeps `spectator: true` + its `spectatorBout`, pays its **fixed `BOUT_PURSES`** through the graded purse and the **Card Outcomes** table below, and remains lethal. Running the show never rewrites any reward table and never settles twice: the single conclusion path reads the finished `CombatState`.

**Save compatibility.** `CombatState.arenaShow` is an optional Wave 7 field and `CombatState` remains the durable carrier for units, wagers, crowd demands, grades, season cards and settlement. Legacy saves and legacy turn-based states without `arenaShow` load unchanged and keep their old fallback presentation; non-arena missions never carry a runtime. A saved mid-show bout resumes from its serialized runtime (`elapsedMs`, `fighters`, `pendingStrikes`, `hazards`, `liveBets`, `liveMarket`, `teamBuff`, `lastFall`, `liveWinnings`, `handledDeaths`), with settled tickets marked so a reload cannot pay twice, and a finished show is never advanced again. The pre-fight wager dock stays open until the first fall (`liveMarket.round === 0`) instead of closing on a turn that no longer exists.

### The Show on Screen — Fighter Rail, Nameplates, Hazards & Sound

- **Fighter rail (`arena-fighter-rail`):** a row of compact cards — one per unit, living or dead (`arena-fighter-card` with `data-unit-id`, `data-side`, `data-hp` and `data-max-hp`) — sits over the 3D stage. Each card carries the fighter's portrait/icon, name, **weapon label** (`Gladius & Scutum`, `Energy Trident`, `Barbed Axe`, `Poleaxe`, `Gilded Staff`, `Claws & Barding`, …), HP bar, visually distinct house/enemy accent and `FALLEN` once down. The rail is the "recognizable characters and weapons" HUD; the house leader's name, current HP and weapon also appear beside the **Dose** intervention and the lead card.
- **Nameplates & hazards:** both sides' 3D actors — heroes, rivals, allies and beasts — carry nameplates above them, so a sent fighter is recognizable in the bowl. `arenaShow.hazards` render as glowing, slowly pulsing **burning-oil** discs/rings at their grid positions; hazard ticks and elemental combos drive the existing screen shake and fervor spike (screen shake is skipped under reduced motion). All meshes are disposed with the scene.
- **Sound cues & ambience (`arenaAudio.ts`):** all arena sound is procedural Web Audio — no asset files or network. A looping, filtered crowd-murmur bed is driven by the live crowd meter (the same `stadiumFervor(crowd)` intensity, `0..1`); a war horn opens the show and marks victory or defeat; real-time visual events map through `cueForArenaVisualEvent` to distinct, bounded cues catalogued in `ARENA_SFX_CUES`: weapon whoosh, heavy swing, blade clash, shield block, armour/flesh impact, trident thrust, poleaxe cleave, beast claw/bite and roar, projectile/cast, elemental combo boom, knockout drum, crowd cheer/gasp/boo/murmur, coin stake/win/lose, intervention dose/sabotage/unleash/rally, victory fanfare, defeat drone and a brazier fire swell. The global mute is respected, overlapping effects are capped, and every call is safe with no `AudioContext` (headless browsers never throw). Ambience starts with the live show and stops on finish or unmount.

**The Stagecraft of the Bowl.** Every bout opens inside the rebuilt *Amphitheatrum Atlantidis*: a six-tier *cavea* of lathed stone seats over a segmented podium wall, wrapped by a pointed-arch arcade and a red velarium canopy, with two rows of crimson banners and pennants swaying above the mob. Four arched gates bore into the seating bank — an iron portcullis and gilded framing mark the main gate, flanked by two fluted gold columns, architrave, crown and dentils. The Imperator's canopied box with its gilded throne overlooks the sand from the far wall, and a gothic cathedral cluster — nave, twin towers, three spires, cross finials, lit lancets, flying buttresses and rose window — rises behind the arcade. Overhead a clouded sky dome carries a blood-red annular eclipse inside an additive corona; on the sand a cyan holographic seal and four tilted rune rings turn in alternating directions while bronze tripod braziers throw flames, rising embers and warm point light. The instanced crowd (over a thousand seated silhouettes, thinned to a few hundred with shadows and detail reduced on the software-WebGL path) bobs in per-seat phase, faster and higher as **Crowd Fervor** rises.

**Battle Presentation.** Every combatant carries the mesh its HUD badge names — gladius and scutum, energy trident, poleaxe, barbed axe, law scroll, gilded staff — while beasts fight with claws, fangs and barding. Strikes choose choreography from the ability and the equipped weapon: sword slash or high chop, trident thrust, axe/poleaxe cleave, staff/scroll cast, beast claw or bite, a two-strike combo for chained visual events, and a two-handed slam for AoE. The deferred clash beat samples the weapon tip mid-swing: blade on blade throws two-tone sparks and a shockwave ring, a lunge kicks sand dust, blood mists in spectacle or on a lethal hit, a shield absorb braces into a `block` pose with a cyan ward-glyph pulse, and the fallen drop into a death fall with dust and blood at the body. Crowd fervor tracks the fight, impacts give the camera a micro-shake (unless reduced motion is requested), and a victory fires the stadium pulse — holo rings and seal flare, banners whip, and an ember burst rises from the sand. On a victory the stadium also scatters a **laurel shower** — an instanced fall of rose and gold petals drifting and spinning down over the sand (`triggerLaurelShower`; `LAUREL_SHOWER_DURATION = 7` seconds, `LAUREL_PETAL_COUNT = 140` petals, `LAUREL_PETAL_COUNT_LOW_FIDELITY = 48` under software WebGL / low fidelity, the `InstancedMesh` named `arena_laurel_petals`). The petals recycle to the top while the shower lasts and shrink away over the final `0.8 s`; the shower is preallocated so idle frames draw nothing, is skipped under reduced motion, and is inert after `dispose()`.

### The Wave 8 Spectacle Pass — Fight Plans, a Director Camera & Living Sand

**Fight Plan — how shall the house fight?** (`arenaShow.ts`; panel `arena-fight-plan`). A real-time show still fights itself; the Fight Plan is a pre-first-fall stance for the whole house, not a command to any unit. It is **not a paid intervention** — no dinarii change, no ledger entry, no campaign input — and no plan button attacks, moves or ends a turn. `startArenaShow` writes `plan: 'balanced'`; an old runtime without a `plan` reads as Balanced through `arenaShowPlanOf(combat)` and never throws. The panel sits at the top of the show, above the wager and the Live Book; its four buttons (`arena-plan-balanced`, `arena-plan-ferocity`, `arena-plan-discipline`, `arena-plan-spectacle`, each carrying `data-plan-id`, with `aria-pressed` on the current plan) show the label and the effect line. **The first fall seals the plan:** once `liveMarket.round > 0`, the phase leaves `'player'` or the show has finished, the selected plan stays highlighted and all four buttons are disabled with the title reason **"The first fall has sealed the plan."**

| Fight Plan | Effect |
| :--- | :--- |
| **Balanced** (`balanced`) | No modifiers. The house fights as drilled. |
| **Ferocity** (`ferocity`) | +22% house damage; the house takes +12% damage. |
| **Discipline** (`discipline`) | The house takes −20% damage; −8% attack speed. |
| **Spectacle** (`spectacle`) | +12% house attack speed; power strikes come one attack sooner (minimum every 2). |

| Fight Plan rule | Value |
| :--- | :--- |
| House outgoing strike damage — Ferocity | `×1.22` |
| Incoming damage to a house unit — Ferocity / Discipline | `×1.12` / `×0.80` |
| House attack interval and cooldown — Discipline / Spectacle | `÷ 0.92` / `÷ 1.12` |
| House power-strike cadence — Spectacle | `specialEvery − 1`, floor `2` (humanoids `4 → 3`, beasts and casters `3 → 2`) |
| Change window | live, not finished, phase `'player'`, `liveMarket.round === 0` — sealed by the first fall |

Only the house is changed: enemy damage, enemy attack cadence and enemy power strikes are untouched, and the plan stacks multiplicatively with `hasteMs` and the bought-mob team buffs. Base damage and price formulas, hazard damage, combo multipliers, the minimum `3` damage, stipends, purses, grades and live odds are unchanged. `setArenaShowPlan(combat, plan)` validates the plan literal and the window; on a real change it writes only `arenaShow.plan` and appends one short log line. Same plan → unchanged combat, `ok: true`; invalid plan, sealed window or a non-arena combat → `ok: false`, unchanged combat, readable message. The plan persists in a saved show; a legacy runtime without it reads Balanced.

**The Action Director Camera.** In a live arena show the **Action** preset is no longer static. While the director follow is active it frames the living fighters: the centroid of the living units (grid → world through `gridToWorld`) becomes `desiredTarget` at chest height (about `1.0`), and `desiredCamPos` is that centroid plus a side-on offset that grows mildly with the fighters' horizontal spread (roughly `8–12` world units away and `4–6` high, with a modest FOV). The existing render loop lerps position, target and FOV, so the camera breathes instead of snapping. **Action follows the fight; drag takes over; Action re-enables.** Dragging the orbit controls starts the existing `start` listener and turns director follow off, so the camera never fights the player's drag; selecting **Action** again re-enables follow (and restarts the camera move), while Close, Imperator, Crowd, Top and Cinematic leave it off. Follow initializes true when an arena show mounts on Action. Under reduced motion tracking remains stable with smaller, slower moves. When the show ends the camera keeps its framing or settles on the arena and never chases dead units. Real-time shows open on Action; a saved v2 Imperator, Crowd, Overhead or Cinematic preference still wins, while a saved Tactical or Close preference reopens on Action, and old v1 preferences are ignored.

**Blood on the sand — persistent pools (cap `16`).** `CombatVfxManager.spawnBloodPool({ position, scale })` lays a flat, dark-red procedural blood decal on the sand, just above the surface with depth-write/polygon offset so it never z-fights, with a deterministic shape variation by pool index and a safe guard against NaN input or a missing/throwing canvas context. Pools are **persistent for the whole show** — the timed-VFX expiry never removes them — and the manager keeps **at most 16**, recycling the oldest pool when a seventeenth is spawned; all are disposed by `dispose()`. `CombatArena3D` spawns a pool at every `defeat` (the fallen actor's world position, scale `0.8–1.25` by the last blow's damage or beast size) and a smaller stain on real heavy strikes (strike-carried `isAoE` or damage `≥ 14`; splash and burning-oil ticks never spawn pools, so hazard ticks cannot churn the pool ring); the ordinary blood mist still plays.

**Living crowd — camera flashes and atmosphere.** The stands now sparkle: bright, brief white/gold **camera-flash sprites** sit among the crowd — **24 on full fidelity, 12 on low fidelity** — seeded deterministically from the existing seat list, each on an independent cycle that flashes longer and more often as `crowdFervor` rises. They use additive/basic materials, allocate nothing per frame, add no lights, and are disposed with the arena handle. One restrained layer of drifting sand/dust **motes** hangs above the sand as a small `THREE.Points` cloud — **64 points on full fidelity, 32 (half) on low fidelity** (inside the spec's `40–80` budget) — slower under `reducedMotion`, with no per-frame garbage; the objects remain bounded and dispose cleanly with the arena handle. The `ArenaStadiumHandle.update(dt, elapsed)` and `dispose()` signatures are unchanged.

### The Wave 9 Imperial Pass — a Living Box, Two New Cameras & the Imperial Inset

**The Imperator is in the box.** *Amphitheatrum Atlantidis* no longer shows an empty throne: the **Imperator** stands at the front centre of the canopied box (`archetype: 'imperator'`, `visualTheme: 'imperial_gold'`, `weaponKind: 'none'`, `hasShield: false`, `scale 1.26`, box-local `(0, 6.24, 1.45)` — the box itself is centred at world `z = -14`), facing the sand in front of the throne and lit by the existing box spotlight. **Two Praetorian guards** flank him at box-local `(±2.6, 6.24, 1.32)` (`archetype: 'praetorian'`, `visualTheme: 'imperial_gold'`, halberds and shields, `scale 1.05`, at attention). All three are built with `buildArticulatedHumanoid`, named `arena_imperator`, `arena_praetorian_left` and `arena_praetorian_right`, and run a slow idle animator. They stand on a new dark stone dais named `arena_imperial_dais` (top exactly at `y = 6.24`) in front of the throne; the existing box spotlight (`arena_box_spot`) widens its cone from `0.5` to `0.68` rad so both guards are lit, with no new lights (three in total). Every arena show treats the Imperator as **present** (`IMPERATOR PRESENT`, bright box spotlight and holo ring) so the body in the box and the show bill agree; the older demand/wickedness presence rule still applies outside arena shows. The throne, canopy, banners, holo ring, crowd layout and the rest of the stagecraft are unchanged. Low fidelity keeps the same rigs with shadows off and reduced weapon glow, and every rig disposes through the arena's existing `dispose()` path with no leaked geometries, materials or textures.

**Imperator reactions.** `ArenaStadiumHandle` adds `triggerImperatorReaction(kind: 'approve' | 'rage' | 'awe'): void`. The beat lasts **`1.6 s`** (`IMPERATOR_REACTION_DURATION`) — `approve` raises an arm in a cheer with a small hop, `rage` is a sharp stomp/shake, `awe` rocks back with arms high — then eases back to idle, with a small holo/spot pulse. The latest call wins, the beat is bounded (safe to call repeatedly), invalid kinds are ignored, and after `dispose()` it is a no-op. `CombatArena3D` fires it from the arena visual-event handler only: an enemy **`defeat`** event → `approve`, a house `defeat` → `rage`, and a `combo` event when its action batch contains no fall → `awe`. A new **Crowd Surge** (Wave 10) also fires `awe` from the surge beat effect, so there are four guarded `triggerImperatorReaction?.` call sites in `CombatArena3D`. Calls are optional-guarded (`?.`) so older handles and tests remain safe; non-arena missions never trigger it.

**Imperator and Crowd cameras.** An arena show's camera bar now reads **Action · Close · Imperator · Crowd · Top · Cinematic** (`camera-preset-action`, `camera-preset-close`, `camera-preset-imperator`, `camera-preset-crowd`, `camera-preset-overhead`, `camera-preset-cinematic`; flex-wrapped, and non-arena missions keep Tactical · Close · Top). **Imperator** is a static shot of the box and its figures with the cavea behind; **Crowd** is an elevated sweep above the seating tiers looking toward the box. In either dedicated framing the in-stage crowd meter, card bill, Barker's Box and corner mode pill are hidden (`invisible`, still mounted for tests/screen readers) so the cut reads cleanly; Action/Close/Top/Cinematic restore them, and the PiP frame stays. Selecting either preset smoothly moves to the anchor tuple and FOV below and turns `directorFollowRef` off (Action re-arms the director). A saved v2 `imperator` or `crowd` preference reopens on that view; saved `tactical`/`close` values normalize to **Action** for arena shows, and a non-arena battle always resets its camera to its own tactical/cinematic default. The anchors live in `ARENA_CAMERA_ANCHORS` (`arenaEnvironment.ts`), imported by `CombatArena3D`; the inset uses the same `imperator` transform at aspect `284 / 152`.

| Camera anchor | Position | Target | FOV |
| :--- | :--- | :--- | :--- |
| **Imperator** (`imperator`) | `[0, 8.6, -3.6]` | `[0, 7.25, -14.0]` | `36°` |
| **Crowd** (`crowd`) | `[-11.5, 10.2, 7.0]` | `[0.5, 4.8, -6.0]` | `58°` |
| Inset frame (`inset`) | `284 × 152` CSS px | `12 px` margin | aspect `284 / 152` |

**The Imperial Box picture-in-picture inset.** While any `arenaShow` exists, a second `THREE.PerspectiveCamera` (`insetCamera`, named `imperial_inset_camera`, with the `imperator` FOV/transform and aspect `284 / 152`) renders the box into the bottom-right of the same 3D canvas **after** the main render — `284 × 152` CSS px, `12` px margin (clamped to the canvas), `setViewport`/`setScissor`, `clearDepth()`, then scissor test off and the full-canvas viewport restored from `renderer.getSize()`. The key light's shadow map is refreshed once in the main pass (`shadowMap.autoUpdate = false; needsUpdate = true`) and reused by the inset. On software WebGL the inset refreshes every third rendered frame so the doubled scene pass cannot starve the simulation; hardware GPUs draw it every frame. It renders only when the arena show is present in a **`≥ 768 px` viewport**, the stage container is at least **`600` CSS px wide and `240` CSS px high**, and the shared `insetEligible` state/`insetEligibleRef` gates both pixels and overlay (the eligibility resets when the show ends); below those thresholds the inset is not drawn and the frame is not mounted. The matching HTML overlay carries `data-testid="imperial-inset"` and `data-inset="imperial-box"`, sits absolute bottom-right, is `w-[284px] h-[152px]`, `pointer-events-none` with a gold border, and presents the top label **IMPERIAL BOX · LIVE**, the current `spectacleImperatorLine` and the crowd verdict in its bottom strip. The ≥768 viewport gate keeps it clear of the narrow Barker's Box, which only occupies the top-right at `md`. It is above the canvas (z-20) but below the barker/controls, appears on every kind of arena show (house, sent-fighter, ridicule, patron, finale), adds no `requestAnimationFrame` loop of its own, never interferes with OrbitControls or screenshot capture, and disposes only its camera. The Imperator anchor uses an OrbitControls `maxPolarAngle` of **`0.49π`**, so the smooth camera move can actually reach it (the old `0.46π` clamp left it chasing an unreachable point).

### The Wave 10 Crowd Surge — Mob Momentum & the Closer Imperial Court

**Mob Momentum.** Every fall feeds the mob. `ARENA_SHOW_MOMENTUM_GAIN` in `arenaShow.ts` is `{ houseFall: 55, houseCombo: 15, enemyFallLoss: 25 }`: every fallen **enemy** adds `55` — by strike, splash, hazard, sabotage or overdose, from the shared `handleDeath` path, including the final killing blow — every **house** fighter's fall subtracts `25`, clamped at `0`, and every **house** attacker's detonated elemental **combo** adds `15` (enemy combos add nothing, splash-only hits do not add again, one combo event = one gain). `ARENA_SHOW_SURGE` is `{ threshold: 100, durationMs: 8000, damageMultiplier: 1.15, attackRateMultiplier: 1.15, moveSpeedMultiplier: 1.10 }`.

After each gain or loss, while the meter is at or above **`100`** it banks a surge: subtract `100`, keep the carry-over remainder (clamped to a finite integer `≥ 0`), set `surgeUntilMs = Math.max(current surgeUntilMs || 0, now) + 8000`, increment `surgeCount`, push the message **`The mob is on its feet — CROWD SURGE! The house fights on the roar.`** (`ARENA_SHOW_SURGE_MESSAGE`) and a `combo`-tone log line naming Crowd Surge. A batch that crosses more than one threshold resolves every threshold. An already active surge is extended by another `8 s` from its current end (or from now, if it had expired).

While `now < surgeUntilMs` the **house only** fights harder: outgoing strike damage `× 1.15` (applied with the other outgoing multipliers at strike scheduling), attack rate `× 1.15` (interval/cooldown `÷ 1.15`, multiplicative with Fight Plan, haste and team buffs), and move speed `× 1.10` (multiplicative with `hasteMs`, laurels, chant and the rest). Enemy damage, cadence and speed are unchanged, as are fixed hazard ticks, Overload's splash of `8`, base armour and minimum-`3` damage. The buffs expire exactly at `elapsedMs >= surgeUntilMs` and stack multiplicatively with Ferocity, Discipline, Spectacle, `hasteMs`, laurels and chant.

`arenaShowMomentumOf(combat: CombatState)` is the total read model: `{ momentum, surgeActive, surgeRemainingMs, surgeCount }`. Missing runtimes and non-finite fields read as zeros; finished shows keep their stored `momentum` and `surgeCount` but `surgeActive` is false and `surgeRemainingMs` is 0, and the helper never throws. Out-of-range or corrupt momentum normalizes to **`0..99`** (the engine also clamps it on save-load/advance, so a value like `1e20` can never spin the threshold loop); absent fields on old saves read as `0`. `surgeCount` is a finite non-negative integer, `surgeActive` is `live && elapsedMs < surgeUntilMs`, and `surgeRemainingMs` is `max(0, surgeUntilMs − elapsedMs)` (0 when inactive). `startArenaShow` initializes `momentum`, `surgeUntilMs` and `surgeCount` to `0`; all three fields survive a save/JSON round-trip.

| Mob Momentum rule | Value |
| :--- | :--- |
| Enemy falls | **`+55`** |
| House attacker's detonated combo | **`+15`** (enemy combos add nothing) |
| House fighter falls | **`−25`**, clamped at **`0`** |
| Surge threshold | **`100`** (carry-over kept; a batch resolves every threshold) |
| Surge duration | **`8 s`** (`8000 ms`); a new threshold while active extends it by another `8 s` |
| House outgoing strike damage during a surge | `× 1.15` |
| House attack rate during a surge | `× 1.15` (interval/cooldown `÷ 1.15`) |
| House move speed during a surge | `× 1.10` |
| Surge expiry | `elapsedMs >= surgeUntilMs` |

**Mob Momentum & surge UI.** The strip `data-testid="arena-momentum"` sits outside the 3D stage between the fighter rail and the show controls, so it is visible whenever `combat.arenaShow` exists — including finished shows and the dedicated Imperator/Crowd shots — and never covers the stage. It carries `data-momentum`, `data-surge`, `data-surge-count` and `data-finished`, the label **THE MOB'S MOMENTUM**, a `0–100` bar (`width = momentum%`) and the numeric value. Its copy is: while calm, **`Enemy falls +55 · house combos +15 · house falls cost 25`** (formatted from the constants); while surging and live, **`CROWD SURGE ACTIVE — {ceil(surgeRemainingMs / 1000)}s`** plus **`House +15% damage · +15% attack speed · +10% move`**; once finished, **`The sand has settled`** with no countdown. While `surgeActive && !stageHudHidden` (Action, Close, Top and Cinematic stage views; not the clean Imperator/Crowd shots) a static gold pill `data-testid="arena-crowd-surge"` sits in the top stage HUD stack reading **`CROWD SURGE — {n}s`** with `pointer-events-none`, no animation, and a `z-10` below the controls and modals; it stays clear of the card bill, crowd meter and Barker's Box.

**The surge beat.** A ref remembers the last seen `surgeCount`, initialized from the current count so a mount or save reload never replays the cue. App also passes a `loadEpoch` that increments whenever a saved payload replaces the mounted combat; the effect (`surgeLoadSeenRef`) rebases the seen count on that change, so loading an in-app save of a past surge is silent too. On a change where the new count is greater than the previous and the show is still live it fires once: `arenaAudio.playArenaCrowd('cheer')`, `arenaAudio.playArenaCue('war_horn')`, and `sceneRef.current?.stadium.triggerImperatorReaction?.('awe')`. Lower counts, save-loads and non-live shows do nothing.

**The closer Imperial Court.** Wave 10 pulls the **Imperator** camera anchor in to `[0, 8.6, -3.6]` → `[0, 7.25, -14.0]` at FOV `36` — the same anchor the Imperial Box inset uses. The Imperator now fills about **`31.9%`** of the frame height (both guards sit around `±0.47` NDC, each filling about `27.6%` of the frame height) while the box canopy and far crowd stay in frame, with the camera inside the bowl, above the sand and clear of all geometry. The existing box spotlight `arena_box_spot` keeps its widened `0.68` rad cone and **three lights** in total, but brightens its present baseline from `120` to **`165`** (`BOX_SPOT_PRESENT_INTENSITY`), dims to **`42`** when absent (`BOX_SPOT_ABSENT_INTENSITY`), and adds up to **`85`** on a reaction (`BOX_SPOT_REACTION_PULSE`). The palette, PiP size and gates, and all Wave 9 court rigs are unchanged.

### The Wave 11 Focus Pass — Focus on the Sand & Surge Atmosphere

**Focus on the Sand.** The sticky show header gains one button, rendered only when an `arenaShow` exists (tactical non-arena missions never see it): `data-testid="arena-focus-toggle"`, `type="button"`, `aria-pressed={focusMode}`, labelled **`Focus on the Sand`** when off and **`Show Briefing`** when on, with the matching title/aria-label (`Hide Fight Plan, wagers and briefings to watch the arena` when off, `Show the Fight Plan, wagers and briefings` when on). It toggles local `focusMode` state — local to the mounted bout, with **no localStorage/campaign persistence** and never written to a save. When `focusMode` is on and an `arenaShow` exists, the root `data-testid="combat-arena-3d"` receives the class **`arena-focus-mode`**; the class is gated on `arenaShow && focusMode`, so a non-arena AP mission never receives it. A scoped `<style>` inside the root then hides only the pre-stage briefing testids, with `display: none !important`: `arena-stipulation-banner`, `arena-rival-banner`, `arena-verdict`, `arena-fight-plan`, `arena-wager`, `arena-live-book`, `champion-court-banner`, `crowd-demand`, `arena-career` and `combat-combo-banner`. Wave 23 widens the same list with the in-stage broadcast chrome: `arena-stage-bill`, `crowd-meter` and `barker-box` fold with the briefings (mounted, `display: none !important`) while the Crowd Surge pill (`arena-crowd-surge`), the fighter rail and the momentum strip stay visible. The eight arena-show panels among them stay **mounted** (tests and state still find them; only display changes), while `arena-verdict` and `combat-combo-banner` are tactical-only selectors that do not render during a spectacle; wrappers with only hidden children collapse with no extra gap. Still visible: the fighter rail (`arena-fighter-rail`), the momentum strip (`arena-momentum`), the 3D stage/canvas, the sticky show header (the toggle stays reachable and working while focus mode is on), the camera bar and Pause/`1×`/`2×` controls, the interventions/controls below the stage and the conclusion flow. Turning focus mode on scrolls the root to the top after layout: a `requestAnimationFrame` calls `arenaRootRef.current?.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })` and is cancelled in cleanup — reduced motion gets an instant `auto` jump, everyone else a smooth scroll. The effect depends on `focusMode` and the boolean `hasArenaShow` (not the per-tick `arenaShow` object), so a focused bout is not scrolled again on every engine tick. Existing pointer focus handling (`pointerFocusRef`), modal z-index, keyboard shortcuts and save behavior are unchanged, and the briefing simply returns if the show disappears.
A focused Action-camera view of the one-screen layout is captured in [`screenshots/arena-focus-action.png`](screenshots/arena-focus-action.png).

**Surge atmosphere.** `const SURGE_FERVOR_BOOST = 0.22;` is added to the stadium display's computed crowd fervor in the existing crowd-fervor sync effect only while `momentumView?.surgeActive` is true: `const surgeBoost = momentumView?.surgeActive ? SURGE_FERVOR_BOOST : 0;` then `ctx.baseFervor = Math.min(1, Math.max(0, fervor + surgeBoost));` (final fervor clamped at `1`). The effect lists `momentumView?.surgeActive` among its dependencies, so the stadium reacts when a surge starts or ends even without a new event. It is **display-only** — the crowd meter and ledger values, the engine's combat stats and every save field are untouched. The boost drops to `0` when the surge ends, and non-arena/tactical combat (no show, surge false) is unchanged. It feeds the existing `setCrowdFervor` into the `arenaEnvironment` crowd bob, camera flashes and banner sway — no new render loop, light, material or asset is added, and no new `ArenaStadiumHandle` method is needed.

### The Wave 23 Broadcast Clarity Pass — Screen-Sized Nameplates, a Clean Focus Stage, the Crowd Ola & Footstep Dust

**Nameplates are a fixed size on screen.** `buildNameplate` (both the enemy and the house plates) now builds its sprite with `sizeAttenuation: false`, names it `nameplate`, stores the canvas aspect as `sprite.userData.plateAspect` and keeps the full auto-sized name. Because a clip-space sprite would otherwise stretch with the camera, the render loop sizes every plate from the live `camera.fov` each frame: `scale.y = NAMEPLATE_SCREEN_FRACTION * 2 * tan(fov / 2)` and `scale.x = scale.y * plateAspect`. `const NAMEPLATE_SCREEN_FRACTION = 0.034` — a plate is **3.4% of the stage height** in every framing: the Action follow camera no longer swells the plates into banners over the fighters, and the Cinematic / Top shots no longer shrink them to specks. The anchor (`y = 3.05`), colours, prefix and text are unchanged.

**The Focus stage is clean.** `Focus on the Sand` keeps hiding the ten briefing testids and now also folds the in-stage broadcast chrome with the same `display: none !important`: `arena-stage-bill` (a new test id on the spectacle card-bill wrapper), `crowd-meter` and `barker-box`. The panels stay mounted; the toggle restores them with the briefing. The Crowd Surge pill (`arena-crowd-surge`), the fighter rail, the momentum strip, the stage/canvas, the sticky header, the camera bar and the pause/speed controls stay visible.

**The crowd ola.** `ArenaStadiumHandle` adds the optional `triggerCrowdWave?(): void` and `arenaEnvironment.ts` exports `export const CROWD_WAVE_DURATION = 2.6`. A lap lasts 2.6 s: the band nearest the travelling head (16% of the ring at once, `CROWD_WAVE_BAND = 0.16`) lifts by `CROWD_WAVE_LIFT = 0.36` world units × its smooth band falloff × a sine envelope over the lap; each seat stores its normalised ring position as `waveAngle`. The head makes one full lap and the lift returns to zero. A newer call restarts the lap, calling it under `reducedMotion` does nothing, and it is inert after `dispose()`. `CombatArena3D` fires `triggerCrowdWave?.()` once per new Crowd Surge right after `triggerImperatorReaction?.('awe')` in the existing surge effect, so mounts and save loads never replay it.

**Footstep sand.** `const FOOTSTEP_DUST_INTERVAL = 0.55` — in the render loop a living fighter whose target is more than `sqrt(0.06)` world units away puffs `vfx.spawnGroundDust({ position, radius: 0.38 })` at its feet every 0.55 s of render-clock time. It uses the preallocated `footstepDustScratch` vector, never runs for the fallen or under reduced motion, and changes no engine value.

Captures: [`screenshots/arena-broadcast-action.png`](screenshots/arena-broadcast-action.png) (Action, broadcast HUD), [`screenshots/arena-broadcast-focus.png`](screenshots/arena-broadcast-focus.png) (Focus on the Sand) and [`screenshots/arena-broadcast-cinematic.png`](screenshots/arena-broadcast-cinematic.png) (Cinematic), produced by `tests/e2e/capture-arena-broadcast.mjs`.

**Crowd arms — the roar made visible.** `arenaEnvironment.ts` adds a third instanced crowd layer, `arena_crowd_arms` (one tapered, cloth-tinted arm cylinder per seat (`0.03`/`0.048` radius, `0.46` tall), reusing the crowd body material, translated so it pivots at the shoulder and zero-scaled at rest). Every frame the seat loop derives `waveStrength` (the same band² × envelope value that drives the ola lift) and `roar = pulse > 0.2 ? min(1, (pulse - 0.2) / 0.6) : 0` (fully up from pulse 0.8, fading out by 0.2), then `armStrength = max(waveStrength, roar)`. When it is above `0.01` the arm is raised at the seat's shoulder, offset `0.17 * scale` to the side so it clears the head, tilted outward in the seat's frame (`rotation.z = -0.32`) and reaching `0.7 + 0.4 * armStrength` of its full height; otherwise it is zero-scaled. The `triggerVictoryPulse()` pulse (`pulse = 1`, decaying at `0.42/s`) therefore throws up the arms of the whole cavea for roughly 1.9 s on every victory-pulse beat, while the ola raises arms only in its travelling band. Skipped entirely under `reducedMotion`; `dispose()` covers the new InstancedMesh through the existing root traversal.

**Compact stage broadcast.** The in-stage HUD stack over the sand is now two slim rows instead of four boxed blocks: `arena-stage-bill` is one flex-wrapped line (`showHeading · showFighterLine · crowd line · spectacleImperatorLine`, separated by `·`), and `crowd-meter` is one flex-wrapped line holding the verdict label (`The Mob · <label>`), the three inline counters (`FERVOR`, `BOREDOM`, `BLOODLUST` with their bars at `w-12` and numeric values) and the quote (`crowdView.line`). The test ids, `data-fervor` / `data-boredom` / `data-bloodlust` / `data-verdict`, all copy and the DOM order (crowd meter, then the surge pill, then the intro overlay) are unchanged; the surge pill still follows the meter and Focus mode still hides both rows. Nothing outside those two rows' markup is restyled. The refreshed [`screenshots/arena-broadcast-action.png`](screenshots/arena-broadcast-action.png) shows the slimmer strip over the Action view.

### The Finisher Camera — a death-blow push-in

**What.** On the same `FINISHER_HOLD_MS` (1.2 s) finisher hold that raises the *MORS* banner, an arena show in the **Action** camera now pushes in on the fallen fighter. `finisherCamRef` (`useRef<number>`, a render-clock deadline, `0` = inactive) is armed in the finisher-hold effect for a processed `defeat` visual event only while `combat.arenaShow` exists and `directorFollowRef.current` is true (the Action director follow is armed — not after a player drag, and not for the explicit Close / Imperator / Crowd / Top / Cinematic presets). The shot keeps the current camera azimuth so it reads as a dolly, not a cut: `desiredTarget = (fallen.x, fallen.isBeast ? 0.55 : 0.95, fallen.z)`, `desiredCamPos = target + dir * 4.4` at `target.y + 1.45`, `desiredFov = 38`, with `cameraAnimating = true`.

**Guards.** The same effect returns early for `prefersReducedMotion()` and software WebGL before any camera work (the *MORS* banner is skipped there too). While `performance.now() < finisherCamRef.current` the Action director block (the centroid follow) does not overwrite `desiredCamPos` / `desiredTarget` / `desiredFov`. The hold timeout clears `finisherCamRef.current = 0` together with the banner; the resumed simulation's next sync tick re-arms the normal Action framing and the existing camera lerp eases back. A drag or any preset click behaves exactly as before (drag takes over, presets set their own anchor). No engine value, save field, tick timing or gameplay rule is touched — this is purely a camera framing.

**Capture.** `tests/e2e/capture-arena-finisher.mjs` waits for `finisher-banner` at 2×, captures `docs/screenshots/arena-finisher-cam.png` mid-hold, then waits for the banner to clear and captures `docs/screenshots/arena-finisher-after.png`; it prints the changed-pixel count between the two (the camera demonstrably moved).

**Finisher Beat II — slow motion and a letterbox frame.** The same `finisherCamRef` deadline now also drives two display-only beats while the hold is on. In the render loop `const finisherSlow = !reduced && performance.now() < finisherCamRef.current;` and `const animDt = finisherSlow ? dt * FINISHER_SLOWMO : dt;` with `const FINISHER_SLOWMO = 0.4;` — the actors' animator and `vfx.update` receive `animDt` instead of `dt`, so the fall unfurls at 40 % speed and the blood mist hangs for the held breath, then everything is back at full speed on the next frame after the hold. Alongside the *MORS* banner, `finisherBanner` renders `data-testid="finisher-letterbox"` (`aria-hidden`, `pointer-events-none`, `z-20`, no animation): soft top and bottom bars (`h-14`, black gradients) plus an inset vignette (`shadow-[inset_0_0_90px_rgba(0,0,0,0.55)]`). Both disappear with the banner. The engine, tick timing and save data are untouched; reduced motion and software WebGL never enter the hold, so they never see the slow motion or the bars.

**The Victory Tableau.** On the victory transition (`combat.phase === 'victory'`, after `'player'`) the same effect also fires `triggerCrowdWave?.()` for one full ola lap and — only while the Action follow is armed (`directorFollowRef.current`) — pulls the camera back from the last finisher close-up to a wide victory shot. The survivors are the live player-side actors (`!actor.defeatedAt`, `rig.root.userData.faction === 'player'`); their centroid `(cx, cz)` becomes the target `(cx, 1.35, cz)` with the camera at `(cx, 6.4, cz + 11.2)`, FOV `52`, `cameraAnimating = true` and `finisherCamRef.current = 0`. An explicit Close / Imperator / Crowd / Top / Cinematic shot, a dragged camera or a defeat never moves the camera. The director-follow guard is untouched (`arenaShowLive` is false once the show is decided), so nothing fights the tableau; the existing camera lerp eases into it (an instant snap under reduced motion) and the verdict card is unaffected. On a **defeat** the mirror applies: the effect enters on `combat.phase === 'defeat'` (previous phase not defeat), fires no victory pulse, no laurel shower and no ola, and centres the same tableau on the surviving **enemy** actors (`faction === 'enemy'`) so the side that won the sand is in frame while the verdict card explains the loss. If one side has no living actor (a mutual wipe counts as a defeat), the camera is left where it was.

### 1. Squad Deployment & Rewards (`combatEngine.ts`)

- **Launch Gate:** Unlocked at Stage 3 (`magistrate`+) via **Polity → Arena → "Send the House to the Sand — Watch the Real-Time Show"** (`missionType: 'gladiator_games'`). The house card is a **real-time, auto-fought show** — read the show from the stands, not from a command bar.
- **Spectator Sands (Watch Without Fighting):** **Polity → Arena → "Watch the Sands — Retinue Fights Without You"** launches a spectator `gladiator_games` engagement — the sovereign stays in the stands while the beast, slave fighter, battle ally, and enlisted professionals **auto-fight in real time** in `CombatArena3D`, exactly like watching a *Ludi Cursus* race. The throne earns no personal XP, loot, or materials; the fighters keep their XP, contracts settle, and a victory still pays the purse with **`+2` Dominance**, **`+1` `gladiatorWins`**, and one circuit win (§II.2). The button stays visible but `disabled` until at least one fighter is ready (tamed beast, battle ally, enlisted consort/heir, or slave).
- **Ridicule Bouts (Send Someone Else to the Sand):** Eight lethal spectator cards throw an involuntary fighter onto the sand — each runs as a **real-time arena show** in `CombatArena3D` (`combat.arenaShow`: no tactical grid, no AP HUD, no ability dock, no *End Turn* — the fighters clash and fall on their own, like a *Ludi Cursus* race replay):
  - ***Ludi Asyli* (purse 110 DA):** the first institutionalized asylum inmate faces two starved wolves and a retiarius.
  - ***Ludi Captivorum* (purse 200 DA):** the first war captive is handed a blade against a Barbarian Champion, a Rival Captive, and the Executioner.
  - ***Ludi Unterkind* (purse 60 DA):** if a daughter is enrolled in the **Atlantis Mädchen**, *your* Mädchen takes the sand for her **first kill** against the first branded UNTERKIND orphan — if no Unterkind is currently branded, the arena supplies one for her first blood. She earns combat XP and the purse, and the child dies. Without a Mädchen, the Unterkind is the one thrown to the sand against a Mädchen cadet and a retiarius trident-master.
  - ***Supplicium Gallinaceum* (purse 120 DA):** the first available condemned body (asylum inmate, then war captive, then Unterkind) is dressed in feathers and staked out among two starved cockerels and a battle-fed rooster. The oldest humiliation on the sand — and still lethal.
  - ***Ludi Monstrorum* (purse 180 DA):** a tier-2+ spliced slave from your own stock is loosed against a chimeric arena horror. The crowd pays for monstrosity; a loss removes the slave and queues the body for the *Libitinarius*.
  - ***The Gilded Pram* (purse 130 DA):** the first living slave is wheeled out in a gilded pram before a starved arena wolf and a wild Caspian lion. The Imperator does not want a duel — he wants the sound the crowd makes.
  - ***The Red Sand Mandate* (purse 200 DA):** the first war captive is handed a blade against the Executor and a wild Caspian lion — a card that must end in blood.
  - ***The Colossus Trial* (purse 180 DA):** the first tamed hybrid beast is loosed against a Murmillo champion and a Retiarius trident-master, to prove the laboratory can be trusted with the Imperium's violence.
  - These cards are **lethal**: if the fighter falls, they are removed from the realm's roster and their body queues for the **Libitinarius** (`recordRemains`). A ridicule death or a Mädchen's kill records an `execution` deed; a survivor records a `harsh_punishment` deed. The throne's toll for every outcome is in the **Card Outcomes** table below.
- **Spectacle Fights (Send Your Own to the Sand):** **Polity → Arena → "Spectacle Fights — Send Your Own to the Sand"** launches a **lethal** real-time arena show where a fighter from your own household — a tamed beast, your spouse, an heir, or a slave — takes the sand in `CombatArena3D` (no tactical grid, no AP HUD, no manual control), auto-fought to the fall like the races:
  - ***The Beast Hunt · Venatio* (purse 140 DA):** your active tamed beast faces two wild beasts (a starved arena wolf and a wild Caspian lion).
  - ***The Child's Trial · Ludi Pueriles* (purse 90 DA):** your heir faces a wild Caspian lion.
  - ***The Consort's Duel* (purse 160 DA):** your spouse faces a Retiarius gladiator.
  - ***The Slave Games · Ludi Servorum* (purse 80 DA):** a slave faces a Murmillo champion.
  - These are **lethal**: a loss kills the fighter — they are removed from the realm's roster (a spouse's grievance dies with her) and their body queues for the **Libitinarius** (`recordRemains`); a winner keeps their combat XP. The toll is in the **Card Outcomes** table below.
  - **The Amphitheatrum Bowl & the Sovereign's Hand:** the duel plays out under the full stagecraft above — the arcaded cavea, banners, braziers, eclipse sky, holographic sand ritual and the Imperator's box all in frame. Arena shows open on the closer **Action** camera, and the show header carries the camera presets (`Action`, `Close`, `Imperator`, `Crowd`, `Top`, `Cinematic`), **Pause / Resume** and **`1×` / `2×`** speed — saved to `localStorage` only, never to the campaign. The `1.2 s` intro title card holds the opening beat (and is skipped under reduced motion); the card still resolves unattended if the sovereign never touches a control. The crowd reacts to every clash — the crowd meter drives the stadium and the ambience — and the fallen body stays on the sand at the end. While the fight resolves, the sovereign may still intervene as at the track — **dose** the fighter with alcohol or a vice substance (Soma / Nectar / Dust, consuming supply and building addiction, with an overdose risk), **sabotage** the opponent with chemicals, drink, or a comfort-district distraction (DA cost, `−Ethical Score`, `+Imperial Suspicion`), or **shape the show** with the showman verbs below. Every arena show has the fighter rail, nameplates, hazard visuals and live book described above.

### The Mob Has a Mood — Fervor, Boredom & Bloodlust

The tiers are a live meter, not a backdrop. Three counters ride the sand, each `0–100`:

| Counter | Rises on | Falls on |
| :--- | :--- | :--- |
| **Fervor** | damage, flanks, AoE, combos, kills, a loosed beast, a bought mob | healing, movement, damage-free turns |
| **Boredom** | movement, healing, damage-free exchanges | combos, kills, interventions |
| **Bloodlust** | combos, kills, a loosed beast, the thumbs-down | the thumbs-up |

The meter opens from the arena record (`25 + crowdFervor / 4` fervor, the durable `crowdBoredom`), and the card itself seeds a little bloodlust: a *Monstrorum* opens at `+14`, a *Venatio* at `+12`, a slave card at `+8`, a Mädchen card at `+6`, while the rooster farce opens `+2` and already `+6` bored. A damage-free exchange is a lull (`−4` fervor, `+6` boredom, `−1` bloodlust); a lone move is milder (`−1` / `+2`). The verdict bands, in order: **Baying** (fervor `≥ 75` and bloodlust `≥ 50`), **Roaring** (fervor `≥ 55`), **Bored** (boredom `≥ 60`), **Restless** (boredom `≥ 40`), otherwise **Watchful**. The stadium's energy is `0.25 + 0.75 × (0.6 × fervor/100 + 0.4 × bloodlust/100)`, so the picture and the meter always agree.

### The Crowd Has Demands — One Live Objective per Bout

Every ***Gladiator Games*** card — the sovereign's own *Munera* and **Spectator Sands** alike — opens with exactly one demand from the mob (`src/game/crowdDemand.ts`). The arena's demand banner shows the demand, its line, its live progress and its reward; the verdict/ceremony card judges it when the sand settles. Non-arena missions never carry one, and a legacy `CombatState` without a demand behaves exactly as before.

| Demand | The mob wants | Met when |
| :--- | :--- | :--- |
| **First Blood** (`first_blood`) | an early kill | `enemiesDefeated ≥ 1` and `turn ≤ 3` |
| **The Butcher's Toll** (`butcher`) | a body count | `enemiesDefeated ≥ 2` |
| **Give Them a Show** (`showman`) | elemental spectacle | `combosTriggered ≥ 1` |
| **Loose the Beast** (`beast`) | teeth, not steel | any unit id starts with `beast_unleashed_` (only a spectacle card can draw this demand; a tamed `pet_` does not count) |
| **Swift Doom** (`swift_doom`) | a fast finish | `phase === 'victory'` and `turn ≤ 5` |

The demand is deterministic — `createCrowdDemand` hashes the cycle, the arena record (`tournamentsHeld`, `tournamentsWon`, `arenaFame`, `crowdFervor`, `streak`), the nation, the card's own category, whether a beast is already on the sand and the spectator flag; it never calls `Math.random` or `Date.now`. The kind is biased toward what the card can deliver: *Loose the Beast* is drawn only on a spectacle card (the one place a beast can actually be loosed), a beast already on the sand makes it likelier, a spectator card tilts to *Give Them a Show*, an untested house is asked for *First Blood*, and a proven favourite for *Swift Doom*. Identical inputs always draw the identical demand, id `crowd_demand_<cycle>_<kind>`.

Rewards are bounded and deterministic from the same seed: **`30–80 DA`**, **`6–12` crowd fervor**, **`2–4` arena fame**, and a failed demand adds **`4–8` boredom** instead of paying anything. A met demand pays its dinarii/fervor/fame once at settlement on top of the base purse — the reported `crowdDemandBonus` is never folded into `dinariiEarned` — while a failed demand pays no coin and only the boredom.

### Arena Memory — Titles & the Bout Ledger

The mob remembers the last six settled arena cards. `arenaRecord.lastBouts` is a newest-first ledger (`src/game/arenaCareer.ts`): each row carries the `cycle`, the `label` (`gladiator_games` or the spectator category id), `victory`, `spectacle` `0–100`, the `grade`, the `purse` paid before circuit/demand bonuses, and `crowdDemandMet`. The ledger is capped at **six** rows, sanitized on load (unusable rows are dropped, numbers clamped), and backfilled to `[]` on a legacy save — old saves load unchanged.

The title above the fighter's name is **derived**, never stored, from durable arena fame, wins and the current streak. The highest matching rung wins; an absent or legacy record reads as **Sand-Rookie**.

| Title | Earned at |
| :--- | :--- |
| **Sand-Rookie** | the start — everything below the next rung |
| **Crowd's Darling** | `20` arena fame **or** `3` wins |
| **Champion of the Sands** | `40` arena fame **or** a `3`-bout win streak |
| **Pride of the Amphitheatre** | `65` arena fame |
| **Legend of Atlantis** | `85` arena fame **and** `10` wins |

`nextArenaMilestone` names the next rung in the same numbers (`Next: Crowd's Darling — 20 arena fame or 3 wins.`); the HUD career strip (`arena-career`) shows the current title, fame, streak and the **last three** bouts — each mapped through the card's `BOUT_TITLES` title when it is a spectator category, otherwise **Gladiator Games** — with win/loss, grade and spectacle.

### The Sovereign's Showman Verbs

Interventions are available on **every live arena show**, including house cards that never sent a single fighter — a live `combat.arenaShow` is a valid spectacle even with no `spectatorBout`. **Dose** (`spectacleDose`) and **Sabotage** (`spectacleSabotage`) work as before: dose adds alcohol or a vice (Soma / Nectar / Dust) to the live fighter, consuming supply and building addiction with an overdose risk; sabotage spends DA and costs `−Ethical Score` / `+Imperial Suspicion`. When no single fighter was sent, both target the **first living house fighter** — the `hero` unit first, then the first living player unit — and the live engine reads the changed unit stats on its next step. Their once-per-bout guards and prices remain.

| Verb | Cost | Effect | Limit |
| :--- | ---: | :--- | :--- |
| **Unleash Beast** — wolf / lion / chimera | `180 / 220 / 300 DA` | one hostile beast on an open spot not adjacent to your fighter (`64/15/2`, `88/19/3`, `120/23/5` HP/attack/armor), `+12` fervor, `+4` bloodlust, `+3` Imperial Suspicion, `−4` Ethical Score | once per bout |
| **Buy the Mob** — laurels | `150 DA` | `+18` fervor, `+4` Ethical Score; a live arena show also gets the **`12 s` laurels team buff** on the house side: `+15%` outgoing damage and `+15%` move speed | once per bout |
| **Buy the Mob** — chant | `250 DA` | `+1` AP for your first living fighter (clamped at `maxAp`), `+2` Imperial Suspicion, and the live crowd meter rises (`+18` fervour); a live arena show also gets the **`12 s` chant team buff** on the house side: `+20%` attack speed (shorter interval/cooldown) and `+15%` move speed | once per bout |
| **The Thumbs** — spare | free | `+4` Ethics, `−2` Dominance, `−4` Imperial Suspicion — **no suspicion relief under a sadistic Imperator**; the crowd cools (`−10` fervor, `−8` bloodlust) | once per bout, at victory only |
| **The Thumbs** — slay | free | `−6` Ethics, `+3` Tyranny, the fallen body is queued for the *Libitinarius*, and the crowd heats (`+14` fervor, `+6` bloodlust) | once per bout, at victory only |

The thumbs never change *who* died — the sand already decided that — and they never change the combat phase. Every cost is printed on its button, and a disabled button explains itself in its tooltip.

**The live team buffs.** In a live real-time show, buying the mob with **laurels** or a **chant** additionally sets `arenaShow.teamBuff = { kind, expiresAtMs: elapsedMs + ARENA_SHOW_TEAM_BUFF_MS }` with `ARENA_SHOW_TEAM_BUFF_MS = 12000`. The buff applies to **house units only**: laurels gives `+15%` outgoing damage and `+15%` move speed; chant gives `+20%` attack speed (shorter attack interval and cooldown) and `+15%` move speed. It expires when the show clock passes `expiresAtMs` (or when the show finishes), and haste's `+15%` stacks multiplicatively with it. The chant's old `+1` AP clause belongs to the legacy turn-based fight and hands the player no arena command — on the sand the chant is the 12-second team buff. A beast unleashed by **Unleash Beast** is added to the live runtime lazily and fights as a normal hostile unit for the rest of the show, so its fall also settles the live book.

**Card Outcomes (`applyCombatOutcome`, `strategyEngine.ts`):** no spectacle card grants the sovereign XP, loot, or materials. A won card pays its fixed purse **multiplied by its spectacle grade** (×1.00–×1.35, a cap of **`+35 %`**) and counts as one circuit win (§II.2) but adds no `gladiatorWins`. The graded bonus is paid only when the outcome carries a `spectacleGrade`; a legacy outcome without one pays exactly the fixed purse below (and credits the legacy `2 × combos + 4` fervor).

| Card outcome | Purse | Dominance | Ethical Score | Tyranny | Shadow |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Ridicule card — fighter dies | — | `+1` | `−16` | `+6` | `+3` |
| Ridicule card — fighter survives | paid | `+2` | `−8` | `+4` | — |
| *Ludi Unterkind* — your Mädchen kills | paid | `+2` | `−6` | `+3` | — |
| *Ludi Unterkind* — your Mädchen falls | — | — | `−16` | `+6` | `+3` |
| Own fighter (beast, heir, spouse, slave) dies | — | `−2` | `−8` | `+4` | — |
| Own fighter wins | paid | `+2` | `−4` | — | — |

### Spectacle Grades

The verdict card is read out **before** the card is banked: grade seal, spectacle bar, the purse multiplication and the fame/fervor deltas. The numbers on the card are the numbers settlement pays — the grade is computed once from the bout's event stream, its crowd peak and the sovereign's interventions.

| Spectacle Grades | Spectacle | Purse multiplier | Fame | Fervor |
| :--- | :---: | :---: | :---: | :---: |
| **Damnatio** | `0–39` | `×1.00` | `+2` | `−6` |
| **Mediocre** | `40–59` | `×1.10` | `+4` | `−2` |
| **Good** | `60–79` | `×1.20` | `+6` | `+4` |
| **Magnificent** | `80–91` | `×1.28` | `+8` | `+8` |
| **Legendary** | `92–100` | `×1.35` | `+10` | `+12` |

`spectacle = max(30 + 8 × combos, graded)` on a victory, so the legacy floor and the Imperator demand floor can never regress; a defeat takes the *worse* of the two and pays no bonus, and its card reads **zero** fame, fervor and boredom because settlement credits none of them on a loss (the grade and verdict line still judge the losing show). `bonusDinarii = round(purse × (multiplier − 1))`, never above `35 %` of the purse. `arenaFame` (`0–100`) is the durable fame of your games — distinct from the fickle `crowdFervor` — while `arenaRecord.crowdBoredom` is how tired the mob is of safe cards; the verdict settles both on a victory.

- **True 3D Rigs & Portraits:** Every combatant renders both a 2D portrait (`getCharacterPortrait`) and a distinct 3D rig (`sovereign`, `markus`/`sentinel`/`justiciar`/`logician`, `murmillo`, `retiarius`, `arena_lion` / `household_hound` / `panther` / `dire_wolf` with `beastAppearance` mutations, `spouse`, `heir`).
- **Automatic Resolution:** the real-time engine picks targets, closes, attacks and chains elemental primes (`oiled`, `frosted`, `charged`, `corrupted`) on its own, with the same shared combo table (Superconduct's `1200 ms` stun, Overload's splash and the rest of the multipliers). **Companion Guidance** and **Swarm Overwatch** remain turn-based, non-arena battle tools — the player invokes neither in the Amphitheatrum.
- **Standard *Gladiator Games* Rewards:** Victory pays a purse of `dinariiEarned + 85` with the circuit bonus applied, where `dinariiEarned = 230 + 35 × combosTriggered + commissionedBonus`; XP is `120 + 30 × combosTriggered`. A win also grants **`+5` Dominance**, **`+2` Brawling**, **`+1` `gladiatorWins`**, and a Skill Point on every victory whose pre-win `gladiatorWins` counter is even (wins 1, 3, 5, …). (Spectacle cards pay their fixed `BOUT_PURSES` instead — see the card lists and **Card Outcomes** above.)

### 2. Imperator Demands, Temperament & Humiliation Lore (`imperatorTemperament.ts`)

- **Imperator Demands:** `imperatorWickedness` (`-100` benevolent … `+100` sadistic) drifts from world pressure, not private virtue. Every temperament issues arena demands — a benevolent throne only occasionally and never a monstrous one, a sadistic throne monstrous or humiliating ones (`arenaCircuitEngine.ts`). Fulfilling a demand pays the listed DA purse and cools Imperial Suspicion.
- **Demand Brackets & Circuit Ranks:** Once the Arena opens at Stage 3, every demand names a bracket the cinematic arena can actually field — **Ludi Monstrorum** (`monstrum_match`), **The Gilded Pram** (`pram_spectacle`), **The Red Sand Mandate** (`cruelty_match`), **The Colossus Trial** (`hybrid_spectacle`), the **Beast Hunt**, the **Slave Games**, the **Captive Games**, or **any** card — plus a spectacle floor of at most **`30`**. Every arena victory credits `max(30 + 8 × combos, graded spectacle)` spectacle (the `30` floor still holds), so **any victory in the named bracket fulfils the demand**; a standard 3D *Gladiator Games* victory is judged as a **Beast Hunt**. The demand's named card is the bracket checked at settlement — the Gilded Pram asks for `pram_spectacle`, the Red Sand Mandate for `cruelty_match`, the Colossus Trial for `hybrid_spectacle`, the Monstrum Edict for `monstrum_match` and A Useful Monster for `hybrid_spectacle` — while the flavour text remains the throne's desire, not a check against the fighter. Win that card and the **Imperator's Purse** is paid, crowd fervour rises, and suspicion cools. A demand stands through the cycle it is issued and the next; still unanswered after that, it expires and suspicion grows. Every arena victory — 3D, Spectator Sands, or cinematic card — also advances the circuit (`Ludi Infima → Ludi Media → Ludi Summa → Ludi Imperiales`): ranks arrive at **3 / 8 / 15** wins and grant **10% / 20% / 35%** purse bonuses (`arenaCircuitEngine.ts`); higher ranks unlock premium armory stock (see §III). *Ludi Cursus* races never advance the circuit. In the Arena tab the **Arena Circuit & Imperator's Demand** block is a default-collapsed `<details data-testid="arena-circuit-details">` whose summary is **Arena Circuit & Imperator's Demand**; its demand and circuit-rank content remains in the DOM, while **Arena Opponents & Rewards** stays mounted outside the details.
- **Humiliation & *Supplicium* Lore:** Items such as `rubber_chicken` (*Ceremonial Rubber Chicken*), `man_dress`, `pacifier_scepter`, `diaper_of_shame`, and `pram_of_the_fallen` remain part of the Amphitheatrum spectacle canon alongside *Supplicium Gallinaceum* (the condemned man dressed in feathers against a battle-fed rooster), *Ludi Asyli*, and *Ludi Unterkind* — inscribing spectacle records and feeding fallen remains to the *Libitinarius*.

![The Gladiator and the Chicken — The Easy Win Sold to the Tiers](../src/assets/images/lore_poultry_humiliation_gladiator.jpg)

![The Man and the Chicken — Supplicium Gallinaceum](../src/assets/images/lore_poultry_humiliation_rooster.jpg)

![The Pram and the Rooster — Total Humiliation on the Sand](../src/assets/images/lore_poultry_humiliation_pram.jpg)

---

## III. Fighter Preparation, War Beasts & Arena Spectacle

![Imperial Arena Lion — Cyber-Barded War-Stock of the Sand](../src/assets/images/portrait_beast_lion.jpg)

Beast acquisition, training, breeding, cross-breeding, splicing, cloning, exposure, costs, stat caps, and 3D squad deployment are owned by [`docs/pets-and-beasts.md`](pets-and-beasts.md). Training and splicing your active tamed beast directly strengthens your squad in `CombatArena3D` — as an auto-fighting ally in the real-time arena show and as an AP-controlled ally in the non-arena missions.

### Arena Armory & Fighter Loadouts (`arenaGear.ts`)

Money buys an edge on the sand as well as a joke at its expense. **Polity → Arena → Arena Armory** sells permanent arena weapons and humiliation rigs; purchases are recorded in `arenaArmory` and fitted per fighter through `equipArenaWeapon` (loadout keys `${kind}:${id}`, e.g. `beast:beast_molossian_hound`).

| Gear | Cost | Effect |
| :--- | ---: | :--- |
| **Arena Gladius** | `80 DA` | `+8` attack, `+2` spectacle |
| **Weighted Caestus** | `90 DA` | `+7` attack, `+4` spectacle |
| **Retiarius Trident & Net** | `110 DA` | `+6` attack, `+6` spectacle |
| **Dacian Falx** | `130 DA` | `+12` attack, `+5` spectacle |
| **Venatio Goad** | `90 DA` | `+5` attack, `+8` spectacle |
| **Laurel of the Dominator** | `180 DA` | `+10` attack, `+10` spectacle · requires circuit tier 2 |
| **Ceremonial Rubber Chicken** | `40 DA` | `+18` spectacle, comical |
| **The Man-Dress** | `50 DA` | `+16` spectacle, comical |
| **Pacifier Scepter** | `60 DA` | `−2` attack, `+22` spectacle, comical, humiliation |
| **Diaper of Imperial Shame** | `70 DA` | `−3` attack, `+26` spectacle, comical, humiliation |
| **Gilded Pram of the Fallen** | `140 DA` | `−4` attack, `+30` spectacle, comical, humiliation · requires circuit tier 1 |
| **Obedience Collar** | `100 DA` | `+3` attack, `+12` spectacle, humiliation |
| **Crown of Thorns** | `120 DA` | `+2` attack, `+14` spectacle, humiliation |
| **Gilded Manacles** | `110 DA` | `+1` attack, `+16` spectacle, humiliation |

- **Combat & spectacle:** a fighter's fitted `attackBonus` (positive or negative) is applied to their unit in `CombatArena3D` — including own-roster spectacle cards, the active beast, an armed slave, a battle ally, and contracted professionals — while `spectacleBonus` is a market/comedy value, not bonus damage. The humiliation rigs (pacifier, diaper, pram) trade killing power for the crowd's contempt; the collar, crown, and manacles add a little steel along with the shame. A beast fitting applies whether the same animal enters as `beast:<id>` or `hybrid:<id>`.
- **Ludi Cursus:** `attackBonus` becomes raw pace and `spectacleBonus` becomes comedy, while any `humiliation` gear adds `20` humiliation (and comical tags feed the **Comedy** market). The negative-attack humiliation rigs (pacifier, diaper, pram) slow a racer; the positive-attack rigs (collar `+3`, crown `+2`, manacles `+1`) speed it up while adding humiliation.

### Worn, Seen, Felt — how arena gear actually works (Wave 28)

The fitted gear is read from the fielded **house units** of the bout (`arenaWeaponForUnit`: `pet_<beastId>` → `beast:<id>`, `slave_<id>` → slave, `ally_<id>` → consort or heir), so it matters on every arena card and tactical gladiator fight — not only on a single-fighter cinematic card.

| Where the gear lands | Rule |
| :--- | :--- |
| **Attack** | `attackBonus` is already folded into the unit's attack stat when the encounter is built (beast, slave, consort/heir, battle ally, contracted professional; a beast fitting covers its `hybrid:<id>` entry too) |
| **Spectacle grade** | `gearSpectacle = clamp(round(Σ spectacleBonus / 2) + min(10, Σ infamyBonus) + (any comical ? 2 : 0) + (any humiliation ? 2 : 0), 0, 20)` is added to the weighted grade — every fielded house unit counts |
| **Crowd seed** | before the first blow: `fervor + min(10, comical × 4 + min(6, infamy))`, `boredom − min(4, comical × 2)`, `bloodlust + min(8, humiliation × 4)` |
| **Humiliation ledger** | a settled arena card that fielded any humiliation gear adds `+1` to `arenaRecord.humiliations` (legacy outcomes with no gear summary are untouched) |
| **Show text** | the fighter rail's weapon line carries the gear's name and `data-gear="<id>"`; the live show's combat log and the tactical squad cards read the same gear name (e.g. *Ceremonial Rubber Chicken* instead of *Claws & Barding*) |

**On the gladiator.** Weapon-shaped gear replaces the weapon mesh: *Arena Gladius* → sword, *Retiarius Trident & Net* → trident (+ a net coil), *Dacian Falx* → axe, *Venatio Goad* → goad staff, *Caestus* → iron gauntlets on both fists, *Rubber Chicken* → a yellow rubber chicken in the right hand, *Pacifier Scepter* → a gold scepter with a glowing teal guard and pink bulb. The rest add their own prop meshes parented to animated rig parts: *Man-Dress* (lavender stola skirt with frilled hem), *Diaper of Imperial Shame* (padded white diaper with gold waistband), *Gilded Pram of the Fallen* (a wheeled gilded pram beside the fighter), *Obedience Collar* (dark collar with cyan studs), *Crown of Thorns* (barbed rust circlet), *Gilded Manacles* (gold shackles on both wrists) and *Laurel of the Dominator* (golden laurel with a gem). Props are named `arena_gear_<id>` (so they are attached once), follow the rig animation, and are shown on beasts as well as humanoids.

**Visible in the armory.** The equip dropdown shows each fighter's current fitting (`Beast: Brutus — Ceremonial Rubber Chicken`), and the **Currently fitted** panel (`arena-armory-fitted`, chips `arena-fitted-<kind:id>`) lists every loadout at a glance; an empty armory says *No arena gear fitted yet.*

### The Sand Remembers — arena wounds (Wave 30)

Victory is not absolution. Every arena card reports the house roster that fought it (`arenaFighters` on the outcome, built from the player-side units the card fielded — active beast, armed slave, consort, heir, battle ally or professional); `applyArenaOutcomePost` turns that report into persistent wounds via `applyArenaWounds` in `src/game/arenaWounds.ts`.

- **The roll.** Each surviving fighter rolls once, seeded by `cycle|fighterKey|unitId`: under `35 %` on a victory, `55 %` on a survival after a defeat. A victory always leaves at least one mark — the lowest-rolling survivor takes it. Fallen fighters never get a wound; a fighter carries at most `2` active wounds and takes at most one new wound per cycle. `planArenaWounds` is pure and deterministic; re-settling the same card at the same cycle cannot add a second wound.
- **What a wound does.** While active (`campaign.cycle < healOnCycle`), it is subtracted from the fighter's attack and max HP in `getFighterCombatStats` (floored at `1`), so it bites in the next arena show and tactical fight. The `hybrid:<id>` key shares `beast:<id>`. A wound heals when the campaign reaches `gainedCycle + healCycles`; `tickArenaWounds` prunes it on `advanceGlobalCycle`, and an expired wound stops applying even before pruning.
- **The Medicus.** The Arena Armory's **Wounds & the Medicus** panel (`arena-wound-list`; chips `arena-wound-<fighterKey>-<woundId>`) shows the active wounds with their effect and remaining cycles. **Medicus · N DA** calls `treatArenaWounds`: `30 DA` per active wound on that fighter, all of that fighter's wounds removed at once; a short purse or an unwounded fighter is refused with the campaign untouched.
- **Seen on the fighter.** The arena rail carries `data-wound="<id>"` and a wound line (`arena-fighter-wound`) beside the weapon. In 3D the wound is worn on the animated rig: a split brow, black eye, bandaged eye patch, wrapped sword arm, cracked-rib wrap, gored shoulder pad, splinted leg or wrapped knuckles; each prop is named `arena_wound_<id>` and is attached once (beasts receive it too).

| Wound | Effect | Heals in | On the gladiator |
| :--- | :--- | ---: | :--- |
| **Split Brow** | `−1` attack | `3` cycles | a dark cut and linen strip on the brow |
| **Black Eye** | `−1` attack | `2` cycles | a swollen purple socket |
| **Bandaged Arm** | `−2` attack | `4` cycles | three linen wraps on the sword arm |
| **Cracked Ribs** | `−1` attack, `−6` max HP | `5` cycles | four bandage rings around the torso |
| **Gored Shoulder** | `−3` attack, `−4` max HP | `5` cycles | a bloodied pad on the shoulder |
| **Splinted Leg** | `−2` attack | `4` cycles | two wooden slats and bindings on the leg |
| **Broken Knuckles** | `−2` attack | `3` cycles | a mummified, wrapped fist |
| **Bandaged Eye** | `−2` attack | `3` cycles | a black eye patch with a strap |

Save compatibility: `campaign.arenaWounds?: ArenaWound[]` is a new optional field; `saveSystem` normalizes it with `normalizeArenaWounds` (unknown wound ids drop out, a bad `healOnCycle` is repaired to at least `gainedCycle + 1`), and saves without it read as no wounds.

### The Roll of Honour — arena careers & epithets (Wave 33)

Wounds fade; careers remain. Every settled arena card reports its `arenaFighters` (`buildCombatOutcome`, Wave 30) and `applyArenaOutcomePost` feeds them to `recordArenaCareers` in `src/game/arenaHonour.ts`. Each report adds one bout; a fighter who wins (`victory && survived !== false`) adds a win and extends the streak, a fallen fighter or a defeat adds only the bout and resets the current streak, and the best streak keeps its high-water mark. A fighter counts once per outcome, `lastBoutCycle` is the settling cycle, and an outcome without an `arenaFighters` report (legacy) leaves careers untouched.

Careers live in `campaign.arenaCareers?: Record<string, ArenaCareer>` keyed by loadout key (`beast:<id>`, `slave:<id>`, `child:<id>`, `spouse:<id>`, `ally:<id>`). `normalizeArenaCareers` drops corrupt entries, caps the map at `64` fighters, clamps `wins` to `bouts` and both streaks to `wins` (with `bestStreak >= currentStreak`), and repairs missing names.

**Bynames.** Epithets are pure reads (`arenaEpithetsForFighter`, `arenaTitleForFighter`, `arenaTitleForUnit`) of the career, the fighter's current gear and any active wound; the first matching row wins:

| Byname | Id | Earned by |
| :--- | :--- | :--- |
| **the Crowd's Own** | `crowd_own` | `5` arena victories |
| **the Unbroken** | `unbroken` | a best win streak of `3` |
| **the Veteran of the Sand** | `veteran` | `8` arena bouts |
| **the Shamed** | `shamed` | currently wearing humiliation gear |
| **the Laughing-Stock** | `jester` | currently wearing comical gear |
| **the Scarred** | `scarred` | currently carrying an active arena wound |
| **the Blooded** | `blooded` | at least `1` arena victory |

The first match in that order is the byname; a fighter with no career, no comedic gear and no wound has none (the Roll of Honour still lists its bouts). This is separate from the record-wide title ladder in `arenaCareer.ts`.

**On screen.** The arena fighter rail carries `data-epithet="<id>"` and an italic byname line (`arena-fighter-epithet`, e.g. *the Crowd's Own*) beneath the fighter's name. The Arena Armory's **Roll of Honour — Arena Careers** panel (`arena-roll-of-honour`) lists the top `5` careers by wins, then best streak, then bouts (`arena-career-<fighterKey>`: name, byname, `W/B`, best streak); with no careers it says *No bouts recorded. The sand is waiting.* `arenaLegendBoard` is the same pure ranking.

**Bynames with teeth (Wave 35).** A fighter's current byname grants one small arena boon (`ARENA_EPITHET_BOONS` in `arenaHonour.ts`); only the highest-priority byname applies, and a fighter with no byname gets nothing.

| Byname | Attack | Max HP | Spectacle | Opening fervor | Opening bloodlust |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **the Crowd's Own** | — | — | `+3` | `+6` | — |
| **the Unbroken** | `+2` | — | — | — | — |
| **the Veteran of the Sand** | — | `+4` | — | `+2` | — |
| **the Shamed** | — | — | `+4` | — | `+3` |
| **the Laughing-Stock** | — | — | `+2` | `+4` | — |
| **the Scarred** | `+1` | — | `+2` | `+2` | — |
| **the Blooded** | `+1` | — | `+1` | — | — |

- **Stats:** `getFighterCombatStats` adds the boon's `attack` and `maxHp` alongside the wound penalties, so it applies to every arena/tactical unit built from the roster (and to the arena power and odds that read it).
- **Grade:** `gradeBout` adds `clamp(min(12, Σ boons.spectacle), 0, 12)` from the player-side units' current bynames (legacy card fighter fallback) to the weighted grade.
- **Crowd:** `createCrowd(campaign, card?, combat?)` adds `min(10, Σ boons.fervor)` fervor and `min(8, Σ boons.bloodlust)` bloodlust before the first blow, on top of the gear seed.
- **Armory:** each Roll of Honour chip prints its boon (`arena-boon-<fighterKey>`, e.g. *the Crowd's Own · +3 spectacle, +6 fervor*); `arenaEpithetBoonLabel` formats the line.

### The Rivals' Dossier — named champions of the sand (Wave 36)

The house is not the only thing the sand remembers. Every settled arena card reports its enemy fighters (`outcome.arenaFoes`, built in `buildCombatOutcome` from the enemy units on the field); `recordArenaRivals` in `src/game/arenaFoes.ts` keeps a record per named champion, keyed `foe:<slug>` from the unit name (`Murmillo Arena Champion` → `foe:murmillo-arena-champion`, `Retiarius Trident-Master`, `Caspian Arena Lion`). This is separate from the Ludus Magni patron-season rivals in `arenaRivals.ts`.

- **The record.** One entry per named champion per card: `bouts + 1`; `wins + 1` when the house lost and the champion survived; `losses + 1` when the champion fell; a champion that survived a house victory is a no-decision (bout only). `currentStreak` extends on a win, resets on a loss and is kept on a no-decision; `bestStreak` is the high-water mark; `lastBoutCycle` is the settling cycle. Outcomes without `arenaFoes` (legacy) leave the rivals untouched. The optional `campaign.arenaRivals` save map is normalized by `normalizeArenaRivals` (drops corrupt entries, caps at `64`, clamps wins and losses within bouts and both streaks to wins).
- **Bynames (`ARENA_RIVAL_TITLES`, first match wins):**

| Byname | Id | Earned by |
| :--- | :--- | :--- |
| **the Scourge of the House** | `scourge` | `5` wins against the house |
| **the House-Breaker** | `house_breaker` | `3` wins against the house |
| **the Unfallen** | `unfallen` | at least one bout and `0` losses |
| **the Blooded** | `blooded` | at least `1` win against the house |
| **the Fallen** | `fallen` | at least `1` loss to the house |

- **Teeth.** A rival's byname adds its boon to that champion's unit in the next arena encounter: the Scourge `+3` attack, the House-Breaker `+2` attack, the Unfallen `+4` max HP (and current HP), the Blooded `+1` attack, the Fallen none. `createCombatEncounter` applies `arenaRivalBoonForName` to enemy units on arena encounters only; the enemy catalog is rebuilt fresh, so the boon never leaks between cards.
- **On screen.** The Armory's **Rivals' Dossier** panel (`arena-rivals`) lists the top `5` rivals by wins against the house, then best streak, then bouts (`arena-rival-<foeKey>`: name, byname, `W/L vs the house`, best streak); an empty dossier says *No rival champions recorded. The sand has not yet named an enemy.* On the arena fighter rail, enemy cards carry the rival's byname in `data-epithet` and an `arena-rival-epithet` line (e.g. *the House-Breaker*); house cards keep their own `arena-fighter-epithet` byname.

### The Training Yard — invest coin in the Ludus (Wave 37)

Fighters earn combat XP on the sand (`ARENA_XP_PARTICIPATION` `20`, `ARENA_XP_WIN` `40`), and the Armory's **Training Yard** now lets the throne buy XP between cards. `arenaTraining.ts` lists every trainable roster fighter — the active beast, the consort, heirs and living slaves — with its level, XP fraction and a **Train** button.

- **Cost and gain.** A session costs `30 DA` at Level 1, `+10 DA` per level above it (`arenaTrainingCost(level) = 30 + 10 × (level − 1)`), and grants **`+40 XP`** through `grantFighterXp`. Crossing `100 × level` XP raises the combat level; each level is `+3` attack and `+3` max HP via `fighterPowerBonus`. The button shows `Train · <cost> DA (+40 XP)`.
- **One session per fighter per cycle.** `campaign.arenaTraining` maps a fighter key (`beast:<id>`, `spouse:<id>`, `child:<id>`, `slave:<id>`) to the last cycle trained; `trainArenaFighter` refuses a second session for that fighter until the campaign cycle advances (`trainedThisCycle`, the button becomes `Trained this cycle`). Different fighters may all train in the same cycle. Refusals (already trained, short purse, unknown fighter) return the campaign untouched; dead slaves and a missing consort are not offered.
- **UI.** Armory panel `arena-training` (`arena-trainer-<fighterKey>`, button `arena-train-<fighterKey>`) with `Lv N · XP/next XP`, a disabled button with a reason when already trained or the purse is short, and an empty-state line when the roster is empty. A session is toasted: `<name> trains with the Ludus: +40 XP, now Level N — level up!`.
- **Save:** `campaign.arenaTraining?: Record<string, number>` is optional and normalized by `normalizeArenaTraining` (non-negative integers, `64`-entry cap); old saves read as never trained.

### The Wall of Names — the fallen of the Ludus (Wave 38)

The arena is lethal and the roster is finite: when a house fighter falls, it leaves the roster. `arenaFallen.ts` keeps a **Wall of Names** in the optional `campaign.arenaFallen`: `recordArenaFallen` (called in `applyArenaOutcomePost` after the careers are recorded) snapshots every `arenaFighters` report with `survived === false` — name, the byname it carried at the time (`arenaTitleForFighter`, or null), its career wins/bouts/best streak including the last bout, and `fellCycle`. A fighter already on the wall is never carved twice (a repeat settlement is a no-op); the wall holds the newest `24` names (`ARENA_FALLEN_LIMIT`) and older names drop off. The byname is a snapshot: later career or gear changes never rewrite it.

**The wall has teeth.** Every name on the wall lends the house its opening fervor in `createCrowd`: **+1 fervor per name, capped at `5`** (`ARENA_FALLEN_FERVOR_CAP`), stacked with the record seed, gear, byname boons and card reputation.

**On screen.** The Armory's **The Wall of Names — the fallen of the Ludus** panel (`arena-fallen`) lists the fallen newest first (`arena-fallen-<fighterKey>`: name, byname, `W/B`, `fell cycle`), with the line `· the wall lends +N opening fervor`; an empty wall says *No names on the wall. May it stay bare.* The optional save field is normalized by `normalizeArenaFallen` (repairs the stat snapshot, collapses duplicate fighter keys, caps at `24`); old saves read as an empty wall.

![The Imperial Menagerie — War-Stock Behind Iron](../src/assets/images/lore_menagerie.jpg)

---

## IV. Gambling & Economics — *Ludi Cursus* & Cash-Only Wagers

- **Track Betting:** Track money rides on the five-lane ***Ludi Cursus*** (`raceEngine.ts`), with an opening wager and five live track markets — stakes, odds, payouts, and settlement rules are in §VII.2. The arena's other wager is the sovereign's own pre-fight purse on a ***Gladiator Games*** card, below.
- **Odds Lock at Placement:** a bet's odds are fixed the moment it is placed. Interventions, doses, sabotage, and hazards that follow are not re-priced — the sovereign who bets and then reaches onto the track is betting on their own hand.
- **No Betting-Created Debt:** Wagers require available cash and cannot themselves create debt. Explicit borrowing is separate ([`docs/finance-engine.md`](finance-engine.md)); repayment ends a debt crisis but never erases an existing `Gambling Addict` deed.

### The Purse and the Odds — *the sovereign's own pre-fight wager*

On the player's **first turn** of a ***Gladiator Games*** card (`gladiator_games`), the throne may back its own fighters once (`src/game/arenaWager.ts`). The opening ally exchange auto-resolves before the player can click, so the live dock keys on the player phase of turn 1 (not on a literal zero action counter); once a purse is staked the same panel stays as a read-only placed card for the rest of the bout. The wager is stored on the combat state, so a mid-bout save can neither place nor settle it twice.

- **Two markets:** **Win** pays when the bout ends in victory. **Spectacle** pays when the final grade's `spectacle >= 65` — a loss can still pay the spectacle market, and a dull victory can still lose it.
- **Stakes:** whole DA only, from **`25`** to **`500`**, and never more than **`25%`** of the current purse — the cap is `floor(campaign.dinarii × 0.25)`. The stake is deducted immediately; a losing market keeps it.
- **Win odds:** `clamp(0.80 + 0.70 × ratio, 1.40, 3.50)`, where `ratio = enemyPower / max(1, playerPower)` and each side's power is the sum of `hp + attack + armor` over living units (`hp > 0`); dead units, missing stats and `NaN` count as `0`.
- **Spectacle odds:** `clamp(1.60 + 0.15 × (livingEnemies − 1) + 0.45 × elite, 1.60, 2.40)`, where `elite` is `1` when any living enemy's role tag names an elite presence (`elite`, `chief`, `arbiter`, `executioner`, or `warlord`), otherwise `0`.
- **Payout:** `round(stake × locked odds)` into the treasury on the winning market and nowhere else; the wager is marked settled once, so a reload cannot pay it twice.

Odds are rounded to two decimals at computation, and the numbers shown in the dock are exactly the numbers settlement pays.

### The Live Book — who takes the next fall? (`arenaShow.ts`)

The pre-fight purse is not the only wager. While a show lives — and only then — `CombatArena3D` opens **The Live Book — who takes the next fall?** beneath the stage: the current market round, the two live odds, the ticket buttons, a stake → total-return quote, and the open tickets (hooks `arena-live-book`, `arena-live-bet`, `arena-live-side-house`, `arena-live-side-enemy`, `arena-live-amount-25|50|100|250`, `arena-live-book-place`). It is hidden or disabled once the show finishes.

| Live-book rule | Value |
| :--- | :--- |
| Ticket buttons | **`25`**, **`50`**, **`100`**, **`250 DA`** |
| Accepted stake | whole DA **`25`**–**`500`**; never more than **`25%`** of the current treasury (`floor(dinarii × 0.25)`) |
| Open tickets | at most **`4`** unsettled tickets at once |
| Ticket history kept | newest **`24`** settled tickets |
| Payout | `round(amount × locked odds)` — on the winning side only; the stake was already deducted at placement |
| Refund | every unsettled ticket is refunded once if the show ends with no fall |

**The odds.** `liveBookOdds(combat)` counts **living units only**; each side's power is `Σ (hp + 3 × attack + 2 × armour)` (finite, clamped at least `0`). The **house** price is `round2(clamp(0.75 + enemyPower / max(1, housePower), 1.15, 4.50))`; the **enemy** price is the mirror `round2(clamp(0.75 + housePower / max(1, enemyPower), 1.15, 4.50))`. A **house** ticket pays when the next fighter to fall is an **enemy**; an **enemy** ticket pays when the next fall is a **house** fighter.

**The gates and the settlement.** A ticket can be placed only while `combat.arenaShow` is live, the phase is `'player'` and the show is not finished; the side must be `house` or `enemy`, the amount a whole number in `25–500`, no more than `floor(campaign.dinarii × 0.25)`, and fewer than **4** unsettled live tickets must be open. Every gate failure leaves both campaign and combat untouched and returns a readable message. The stake leaves `campaign.dinarii` once at placement, the odds lock there, and the ticket is stored with that round's market (`round`, `side`, `amount`, `odds`, `settled: false`); settled history is pruned to the newest `24`.

**Every fall settles the book.** When any fighter falls — by steel, a power strike, a combo, an Overload splash, a hazard tick, an intervention kill (sabotage or overdose), or the final blow that ends the show — all unsettled tickets for the current market resolve together: a winner adds `round(amount × odds)` to `campaign.dinarii` and is marked `settled` with `won: true` and its `payout` (total winnings accrue in `arenaShow.liveWinnings`), a loser is marked `settled` with `won: false` and no pay. The market then opens the next round (`liveMarket.round + 1`), `lastFall` records the fallen side, victim and the show cycle, and a toast reports the result ("The fall pays your live ticket: +42 DA." / "Your live ticket is lost."). Payouts happen once and even when the final fall ends the show; if a show ever ends with no fall, `refundArenaShowBets` returns each unsettled stake once and marks it `settled` with `payout: amount`. A reload cannot pay a settled ticket again, and the live book never touches the pre-fight **Purse and the Odds** wager.

### Champion's Court — living-world challenges (`championCourt.ts`)

An accepted `arena_challenge` dispatch opens a real *Gladiator Games* card. The living world names the challenger: **the strongest living enemy on the card is branded as the named champion** — `+20%` health, `+2` attack, `+1` armour and the `champion` role tag — preserving the unit's id, and the arena shows a Champion's Court banner naming the challenger, the called-out target (*the sovereign*, *your heir*, or *your consort*) and the stake. Branding is idempotent and a card with no living enemy is left untouched.

The declared stake adds its own win/loss swing on top of the ordinary challenge settlement (which is `+2` Dominance and `+6` fervor for a win, `−2` Dominance and `−4` fervor for a loss):

| Stake | Win | Loss |
| :--- | :--- | :--- |
| **Purse** | `+150 DA` | `−50 DA` (dinarii never below `0`) |
| **Crowd's favour** | `+8` fervor | `−6` fervor |
| **Honour** | `+4` Dominance | `−3` Dominance |

The stake swing is applied exactly once by `settleArenaChallenge`; a second settlement is a no-op.

### The World in the Stands — arena diplomacy (`arenaDiplomacy.ts`)

Every graded *Gladiator Games* card is watched from the foreign box. Up to **3** non-subjugated courts send an envoy — the most-engaged first, by absolute pair standing with the Imperium (largest `|standing|`, ties broken by a cycle-seeded hash). The arena HUD strip **`arena-envoys`** lists each envoy (`arena-envoy-<nationId>`) with the nation, the envoy's name and their mood: **Admiring** (`>= 35`), **Warm** (`>= 10`), **Neutral** (`>= -10`), **Wary** (`>= -35`), **Scornful** (below `-35`).

After the sand settles, the graded card leaves one of five impressions and moves each attending court's pair standing through the living-world resolver (`applyWorldEffects`, clamped `−100..100`):

| Impression | When | Relation delta |
| :--- | :--- | :--- |
| **Triumph** | victory and spectacle `>= 65` | `+6` |
| **Win** | victory and spectacle `40–64` | `+3` |
| **Dull win** | victory and spectacle `< 40` | `−1` |
| **Brave loss** | defeat and spectacle `>= 40` | `−2` |
| **Disgrace** | defeat and spectacle `< 40` | `−5` |

Only graded cards (`spectacleGrade` present) move the ledger: legacy ungraded outcomes and non-attending courts are untouched. The new standing is visible at the War Table and in the living-world inbox like any other pair relation.

**The envoy answers.** One attending envoy follows a graded card with an `envoy_letter` dispatch in the Nations tab — a gift after a triumph or win, a complaint after a dull win, condolences after a brave loss, or a demand for an accounting after a disgrace. It carries three priced answers and expires after two cycles; silence costs the pair `−3` standing. The full tone table is in [`docs/living-world-dispatches.md`](living-world-dispatches.md).

### Ludus Magni — The Patron Season (`arenaSeason.ts`, `arenaRivals.ts`, `arenaPatronage.ts`, `arenaStipulations.ts`)

A single afternoon's card is a wager; a **season** is a story. At **Polity → Arena** the **Ludus Magni — The Patron Season** board sits above the launch buttons (magistrate+). Press **Proclaim the Ludus Magni** — or let the next global cycle proclaim it — and the arena posts a programme of named rivals, named patrons, vows of the sand and a single crown. The board is the read-out for all of it — the season and round (`Round N of 3`, `Grand Munus`, `Season closed`), the player's laurels and rank, the full rival lines, the open patron cards, the detailed finale offer, the season recap and the honours ledger — behind a details toggle (hooks `arena-season-board`, `arena-open-season`, `arena-patron-stage`, `arena-finale-btn`, `arena-season-honours`).

**Compact board (Wave 17).** The active board opens in a compact next-action view. Visible initially are the header `arena-season-header` (phase, round, laurels, rank and next line) and the `arena-season-next-action` strip with a short hint. Everything else — the rivals list, the full patron cards, the detailed Grand Munus card, the recap and the honours ledger — lives inside `data-testid="arena-season-details"` (`id="arena-season-details"`) with `hidden={!detailsOpen}`, while the pending finale note stays outside. The toggle `data-testid="arena-season-details-toggle"` carries `aria-expanded={detailsOpen}` and `aria-controls="arena-season-details"` and reads **Show tournament details** / **Hide tournament details**; it flips a local `detailsOpen` state that starts `false` and is never saved. In `programme`, when a patron request is open and stageable — `status === 'open'`, the programme phase, and `campaign.cycle <= request.expiresCycle` — the strip shows `data-testid="arena-quick-stage"`, **Stage {patronName}'s card**, calling `onStagePatron(quickRequest.id)`. When the finale is offered (`phase === 'finale' && finaleOffered && finale`) it shows `data-testid="arena-quick-finale"`, **Enter the Grand Munus**, calling `onEnterFinale`; otherwise no action button is shown and the concise hint tells the player to advance the cycle in programme. All existing detailed test ids and nodes stay in the DOM inside the details wrapper; the none-phase board is unchanged. The compact layout changes no season rule, engine value or save field.

**Full-width season board (Wave 18).** The **Ludus Magni** season board has moved out of the left 5-column Gladiator Games column: in the Arena tab, `ArenaSeasonBoard` is now rendered inside its own full-width `lg:col-span-12` cell carrying **`data-testid="arena-season-mount"`**, placed after the *Ludi Cursus* block and above the left 5-column Gladiator Games and the right 7-column Ludus column row. The player now sees the tournament's next action across the whole tab before the games. The compact board itself is unchanged (the Wave 17 `arena-season-header` / `arena-season-next-action` strip and `arena-season-details` toggle above); no season rule, engine value or save field changes, and the detailed board stays inside the same `ArenaSeasonBoard` component.

**Arena quick nav & the calling accordion (Wave 19).** The top of the Arena tab now opens with **`data-testid="arena-quick-nav"`** (label **Arena quick nav**): four buttons smooth-scroll to the season board (`arena-quick-nav-tournament`), the callings panel (`arena-quick-nav-callings`), the office-practices panel (`arena-quick-nav-offices`) and the right-hand Menagerie section (`arena-quick-nav-menagerie`; that section now carries **`data-testid="arena-menagerie"`**). The Eight Callings panel moves its full introduction into a default-closed `<details data-testid="arena-callings-about">` with summary **How the Eight Callings work**, and shows one card's action grid at a time: each card header is the toggle button `arena-calling-toggle-<id>` (`aria-expanded`, `aria-controls="arena-calling-body-<id>"`), the default open card is the first calling with any available trade or spectacle (else the Breeder), and the body `arena-calling-body-<id>` stays mounted but `hidden` while collapsed. The header, Latin/office/name/rank, blurb, standing meter and the two status chips (`Trade ready · +<payout> DA` / `Trade locked`; `Spectacle ready` / `Spectacle locked`) remain visible; all prior testids and action controls remain in the hidden body. No arena rule, payout, season value, engine value or save field changes. Exact copy and state: [`docs/arena-callings.md`](arena-callings.md) §XII. The same wave also makes the Libitinarius practice's remains detail legible (`awaiting the rites · <Kind> · <cause> · cycle <N>`, target label unchanged) and carries an asylum inmate's `psychState` onto the slave at enslavement while resetting the source inmate to `steady` — see [`docs/office-practica.md`](office-practica.md) and [`docs/family-relationships.md`](family-relationships.md).

**Gallery of the sands (Wave 18).** The Gladiator Games hero image (`ASSET_PATHS.gladiatorDuel`) and the Amphitheatrum `ArtPlateStrip` (the Beastmaster, Menagerie and Venatio plates) are now wrapped in a default-closed **`<details data-testid="arena-gallery-details">`** whose summary is **Gallery of the sands**. The art stays in the DOM and opens on demand; the tournament compact board, the circuit details and all arena rules are untouched.

| Season rule | Value |
| :--- | :--- |
| Programme length | **`3` cycles** |
| Rival champions | **`4`** named rivals |
| Patron requests posted per cycle | up to **`2`** — one named agent, one named nation |
| Request ledger kept per season | **`8`** (at most **`4`** live) |
| Grand Munus qualifiers | the **top two** laurel-holders after round 3 |
| Honour records kept | **`6`**, newest first |
| Titles per rival | **`8`** |

**The four rivals.** The roster is built once from up to four named `autonomousAgents` (best combat XP, then combat level, then id) and filled out with deterministic house champions; styles and nations are dealt round-robin across `murmillo`, `retiarius`, `praetorian`, `barbarian_warlord` and your `nations` (`The Free Sands` when none exists). A rival keeps career `bouts`, `wins`, `bestSpectacle` and `titles` across seasons; a new season resets only the season counters. Every cycle each rival fights one deterministic off-screen **showcase** whose line appears in the board's tournament details. Rival showcase laurels:

| Showcase result | Laurels |
| :--- | :---: |
| Win | `3` |
| Win with spectacle `80+` | `3 + 1` |
| Loss with spectacle `60+` | `1` |
| Loss below `60` | `0` |

A rival who headlines a player's card only has that bout written into the W–L/best-spectacle career — rivals never take laurels from the sovereign's cards.

**Patron cards.** Each programme cycle posts up to two requests: one from a named citizen (agent) and one from a named nation, chosen deterministically and kept distinct, each headlined by a different rival (rotating so all four appear over the season). A request names its rival, a stipulation and a victory-gated condition — win outright, win with spectacle `60`/`65`/`70`+, or win and satisfy the mob's demand — and offers:

| Patron request | Value |
| :--- | :--- |
| Pay on success | **`40–90 DA`** |
| Favor on success | **`+4`** |
| Favor on failure or lapse | **`−2`** |
| Spectacle condition floor | one of **`60`**, **`65`**, **`70`** |

Favor is not a new meter: an agent patron moves that citizen's **loyalty**, a nation patron moves the **Imperium–nation pair standing** — the same living-world ledgers every dispatch writes ([`docs/living-world-dispatches.md`](living-world-dispatches.md)). A request is live only for the cycle that posted it (`expiresCycle` is its posting cycle). **Stage the patron's card** flips it to `staged` and opens a real *Gladiator Games* card with that rival branded on the strongest enemy, under the named stipulation. Settling it writes `met` (pays the `40–90 DA` and the `+4` favor) or `failed` (no coin, `−2` favor); a staged or open card left when the cycle turns is marked `lapsed` (no coin, `−2` favor) exactly once. A resolved or lapsed request never pays again.

**Stipulations of the sand.** Each patron card and the Grand Munus carry one vow. The card is shaped once, before the opening turn; a card already carrying a stipulation is returned untouched, and a victory pays the stipend once (no stipend on defeat):

| Stipulation | Effect on the sand | Stipend (victory only) |
| :--- | :--- | ---: |
| **The Burning Sand** (`burning_sand`) | Three dry lanes become oil trenches. | **`25 DA`** |
| **The Beast Gate** (`beast_gate`) | A wild arena wolf joins the other side. | **`35 DA`** |
| **No Quarter** (`no_quarter`) | Every enemy enters the sand with +2 attack. | **`30 DA`** |

The Beast Gate wolf is a real enemy (`52` HP, `15` attack, `2` armour, `2` AP, move `3`).

**The stipulations in the real-time show.** The vows shape the card *before* the show starts, and the real-time engine reads them live. **The Burning Sand** converts three dry lanes to `oil_trench`; at `startArenaShow` each `oil_trench` tile becomes one `burning_oil` hazard (sorted y, then x), radius **`0.72`** grid units, damage **`5`** to every living unit in range (shield first), first tick at **`900 + i × 137 ms`**, then every **`900 ms`**, lasting until the show ends. **The Beast Gate** wolf joins as an auto-fighting hostile unit; **No Quarter**'s `+2` attack is applied before the fight and read by the engine like any other stat. A hazard tick can kill and therefore **counts as a fall** for the live book; a show-ending tick resolves its tickets, the defeat, and the settlement exactly like a sword blow. All patron cards and the Grand Munus enter the same real-time show; the Wave 6 stipends, laurels, favours, lapses and ledger write-backs are unchanged.

**Laurels.** The player earns laurels only while the season is in its `programme` phase — from a staged patron card and from any sovereign, non-spectator *Gladiator Games* card in the programme (the free-card path); spectator, cinematic and non-arena cards never earn them. A settled card reads as:

| Player laurel | Laurels |
| :--- | :---: |
| Win | **`3`** |
| Good-or-better grade (`good`/`magnificent`/`legendary`; legacy spectacle `≥ 60`) | **`+1`** |
| Crowd demand met | **`+1`** |
| Patron request met (requires the win) | **`+1`** |
| Magnificent-or-better defeat (grade `magnificent`/`legendary`, or spectacle `≥ 80`) | **`+1`** |

A good grade and a met demand pay their point on a win **or** a loss; the Magnificent-or-better point is the losing show's consolation; patron laurels follow only a met request, and every patron condition requires a victory. `playerSeasonWins` counts the wins. Once the season has closed, cards earn no laurels until the next season opens. Standings rank laurels, then wins, then the player ahead of equals, then roster order.

**The Grand Munus.** At the cycle three turns after `startCycle` the programme ends: live requests lapse, no further showcase runs, the field is ranked, and the **top two** qualify. The best rival headlines a finale card under a deterministic stipulation, offered for that cycle only. If the player is not top two the season closes at once — no purse, no fervor, and the top rival takes the season title. An offered card left to expire is a **forfeit**: no purse, no title, **arena fervor `−5`**, the top rival crowned, and the next season opens in the same step. A settled finale closes the season; the next cycle opens the next season.

| Grand Munus result | Purse | Arena fervor | Rival's nation standing | Rival's linked citizen loyalty |
| :--- | ---: | ---: | ---: | ---: |
| **Champion** | **`150 DA`** | **`+10`** | **`+3`** | **`−2`** |
| **Runner-up** (loss) | **`60 DA`** | **`+2`** | **`−3`** | **`+2`** |
| **Forfeit** | — | **`−5`** | — | — |

The champion earns the title `Ludus Magnus, Season {n}`; the runner-up earns `Runner-up, Ludus Magnus Season {n}`. The rival's home nation pair standing and, when that rival is a linked citizen, that citizen's loyalty swing through the same ledger resolver as everything else — seeded first, so the arena does not suppress normal living-world seeding — and every campaign change goes through `applyWorldEffects`. The write happens once; a repeated settlement is a no-op. Honours are capped at **`6`** newest-first and rival titles at **`8`** each; a rival's season counters reset while career totals and honours persist.

**Save safety.** `CampaignState.arenaSeason` is optional: legacy saves load unchanged and the next cycle opens Season 1 at `magistrate`. `normalizeArenaSeason` is total and idempotent — garbage or missing input becomes `undefined`; invalid rivals, requests, finale, recaps and honours are dropped or repaired, unknown fields stripped, arrays capped, and no effect is ever applied while loading. The season's numbers are finite-safe; a reloaded save cannot re-pay a stipend or a finale.

### The Eight Callings of the Ludus (Wave 12) — Breeder, Slaver, Beastmaster, Psychiatrist, Executioner, Eugenicist, Chemist & Libitinarius

The Arena's **The Eight Callings of the Ludus** panel (`arena-callings`) mounts **full-width below both Arena columns** (`lg:col-span-12`, after the 5-column Gladiator Games column and the 7-column Ludus/season column; it is no longer mounted under the Ludus Magni board inside the left column), with the subtitle **Five Doctrinal Office callings, three guild trades — one trade and one spectacle per calling each cycle**. Eight calling cards are drawn: **Breeder** (*Vivarius*, guild trade, **Stud Contract** / **Ludi Monstrorum**), **Slaver** (*Manciparius*, guild trade, **Auction Lot** / **The Slave Games**), **Beastmaster** (*Bestiarius*, guild trade, **Menagerie Sale** / **The Beast Hunt**), **Psychiatrist** (*Medicus Mentis*, Doctrinal Office — Asylum, **Private Practice** / **Ludi Asyli**), **Executioner** (*Carnifex Imperii*, Doctrinal Office — Amphitheatrum Atlantidis, **Deterrence Fee** / **Supplicium Gallinaceum**), **Eugenicist** (*Magister Generis*, Doctrinal Office — Bureau of Heredity, **Pedigree Assay** / **Ludi Monstrorum**), **Chemist** (*Magister Chemiae*, Doctrinal Office — Collegium Chemicum, **Tincture Batch** / **Ludi Captivorum**) and **Libitinarius** (*Undertaker of the Marble*, Doctrinal Office — Office of Burial, **Funeral Rites** / **Ludi Asyli**). The five Doctrinal Office callings are **office-flavoured, not office-gated**: they are available without holding the office (the only gate is the `polity_arena` stage gate, Trial of Spirit, `magistrate`+), and offices outside the arena (legal, financial, security, science, diplomacy, archives, tavern, …) are not callings; Breeder, Slaver and Beastmaster remain guild trades. Each calling keeps one trade and one spectacle per cycle: a trade pays a standing-scaled fee and adds `+8` standing, and a spectacle launches the existing card — `poultry_spectacle`, `monstrum_match`, `captivi_arena`, `ludi_asyli`, `slave_ludus` or `beast_venatio` — adding `+12` standing only after the launch is accepted, with no extra calling purse. Standing is capped at `100` and the trade payout is `round(base × (1 + standing / 200))`; both actions need the `polity_arena` gate (Trial of Spirit, `magistrate`+). The new office trades: **Executioner** Deterrence Fee requires a prisoner, base `25 + 5 × min(prisoner count, 10)`, and consumes none; **Eugenicist** Pedigree Assay picks the highest-`geneticTier`, then `workRate`, living slave, base `20 + 10 × geneticTier + floor(workRate / 10)`, and keeps the slave; **Chemist** Tincture Batch needs `energyStockpile >= 20`, consumes `20` energy, base `35`, no asset; **Libitinarius** Funeral Rites requires a remains record, base `30 + 5 × min(remains count, 6)`, and keeps the bodies. Eligibility, selection, payout, save and guild-versus-market rules live in the owner guide [`docs/arena-callings.md`](arena-callings.md); the Ludus Magni board's own rules remain in this chapter. **Rank boons (Wave 13).** Staging a calling's own spectacle passes its calling id into the launch and applies that calling's rank boon before `startArenaShow`. The house buffs touch only living `player` units; the office debuffs touch only living `enemy` units — Executioner *Deterrence* reduces enemy attack by `round(attack × 0.08 × tier)` and Libitinarius *Grave Tithe* reduces enemy max HP by `round(maxHp × 0.08 × tier)` (clamping current HP to the new max), while the untargeted side and dead units are untouched. **Breeder** *Bloodline Pride* (`+max HP`), **Slaver** *Desperation of the Chain* (`+attack`), **Beastmaster** *Pack Fury* (`+max HP` and `+attack`), **Psychiatrist** *Nerves of Steel* (`+starting shield`), **Eugenicist** *Selective Perfection* (`+max HP` and `+starting shield`) and **Chemist** *Adrenal Fire* (`+attack` and `+starting shield`) scale `+8%` / `+16%` / `+24%` (shield `8` / `16` / `24`) at Journeyman / Master / Grandmaster standing (`30` / `60` / `85`); Executioner and Libitinarius instead scale enemy debuffs of `8%` / `16%` / `24%` at those tiers. Only the staged calling's show gets the boon, and the boon is derived from the pre-record standing with no new save field — the exact tier table, copy and application rules are in [`docs/arena-callings.md`](arena-callings.md) §XIII. **Trade subjects (Wave 14).** For the seven callings that trade in an asset, the player now chooses the trade subject: `arenaCallingTradeSubjects(campaign, id)` lists the eligible subjects (`{ id, name, detail }`) in the calling's default pick order, `arenaCallingOffer(campaign, id, preferredTradeAssetId?)` and `performArenaCallingTrade(campaign, id, preferredTradeAssetId?)` take an optional preferred id, and payout/detail follow the chosen subject while an invalid, foreign or stale id falls back to the first/default option. The default picks are unchanged (Breeder highest-`beastPower` tamed `generation >= 1` beast, Beastmaster cheapest non-active tamed beast, Slaver lowest-valued healthy non-active slave, Psychiatrist lowest-psyche non-enslaved inmate, Executioner all prisoners in roster order, Eugenicist highest-`geneticTier`/`workRate` living slave, Libitinarius all remains in roster order); the Chemist has no subject and returns `[]`. The panel renders a `<select data-testid="arena-calling-trade-subject-<id>" aria-label="<Calling> trade subject">` above the trade button only when there is more than one subject (`{name} — {detail}` options, disabled when trade is unavailable) and the trade button calls `onTradeArenaCalling(offer.id, selectedSubjectId)`; the subject choice is local UI state with **no save change**, and the Wave 15 spectacle selector below completes the pair. Exact order/details and fallback rules: [`docs/arena-callings.md`](arena-callings.md) §II.1.

**Spectacle subjects (Wave 15).** Every calling spectacle that can field more than one fighter now lets the player choose the subject: `arenaCallingSpectacleSubjects(campaign, id)` lists the eligible subjects (`{ id, name, detail }`) in the launcher's default order (the first option is the default), the fourth argument `preferredSpectacleAssetId?` of `arenaCallingOffer(campaign, id, preferredTradeAssetId?, preferredSpectacleAssetId?)` selects an eligible spectacle subject (an invalid, foreign or stale id falls back to the first/default at preview only), and trade and spectacle preferences are independent. The option orders and details: **Breeder** and **Eugenicist** — living tier-2+ spliced slaves in roster order (`genetic tier N · health H`); **Slaver** — living slaves sorted by highest `combatLevel`, then highest `health`, then id (`combat level N · health H`); **Psychiatrist** — all asylum inmates in roster order (`psyche P · <psych-state label>` since Wave 26, e.g. `psyche 70 · Steady — no arena effect`; the effective state via `stateOf`, so an enslaved inmate shows its `slave_asylum_<id>` twin's state; enslaved flag irrelevant), and **Libitinarius** — all asylum inmates in roster order (`psyche P`, enslaved flag irrelevant); **Executioner** — asylum inmates (`asylum inmate`), then prisoners (`war captive`), then Unterkind (`Unterkind`) in the launcher's precedence; **Chemist** — all prisoners in roster order (`war captive`); **Beastmaster** — the active tamed beast only (0 or 1 option, `active beast`). `launchSpectatorBout(category, calling?, subjectId?)` applies the third argument strictly for the four spectator branches — `poultry_spectacle` finds the selected id across asylum inmates, then prisoners, then Unterkind and builds the matching `fighter.kind`; `captivi_arena` the prisoner; `monstrum_match` the living tier-2+ slave; `ludi_asyli` the inmate — and a supplied but ineligible id makes the launch show the no-fighter toast and return `false`, never substituting another fighter. `stageArenaCalling(id, preferredSpectacleAssetId?)` computes `arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId)` and passes `offer.spectacle.assetId` as the third argument: `launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId)`, `launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId)`, `launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId)` and `launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId)` for the six spectator branches; Slaver keeps `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)`; Beastmaster uses its active beast. The panel keeps the Wave 14 `tradeChoices` map and adds a parallel local `spectacleChoices` map, computes `spectacleSubjects = arenaCallingSpectacleSubjects(campaign, calling.id)` and the effective `selectedSpectacleId` (valid preference else first), previews the offer with both ids, and only when `spectacleSubjects.length > 1` renders a `<select data-testid="arena-calling-spectacle-subject-<id>" aria-label="<Calling> spectacle subject">` labelled **Choose spectacle subject** with `{name} — {detail}` options, disabled when the spectacle is unavailable; 0/1-subject cards (Beastmaster) render no select. The spectacle button calls `onStageArenaCalling(offer.id, selectedSpectacleId)`; the callback type is `(id: ArenaCallingId, preferredSpectacleAssetId?: string) => void` and App's `stageArenaCalling(id, preferredSpectacleAssetId?)` forwards the choice. Boons, purses, standing, locks and saves are unchanged: no new save field is added, and the choice is local UI state only. Exact rules: [`docs/arena-callings.md`](arena-callings.md) §II.2.

**Office practica and the psychology of the sand (Wave 16; rebalanced Waves 18 & 22).** The five arena-relevant Doctrinal Offices also gain playable **office-gated** practices — one practice per office per cycle, requiring `currentOfficeId === officeId` or `'imperator'` — in the full-width **Doctrinal Office Practica** panel (`office-practices`, `The Offices at Work`, mounted after the callings panel): the **Eugenicist** splices a living tier-0–2 slave (`60 DA` + `15 energy`; `geneticTier + 1`, cap `3`, `experimentalStrain`, stat boosts clamped `1–12`) — Legion `might +3`/`resilience +3`/`health −10`, Venator `agility +4`/`might +2`/`health −8`, Oracle `intellect +4`/`resilience +3`/`health −6` and **Lucid**, while Legion and Venator leave **Steady** (Wave 24: every splice now writes its own condition and clears a prior one) — making tier-2+ stock ready for Ludi Monstrorum and any living slave eligible for Slave Games; the **Chemist** doses a living slave or war captive (`15 energy` since Wave 24; it was `20 energy`) — slaves get `feral`/`serene`/`lucid`, the first two doses applying the stat bumps and the health change, while from the third dose onward **no stat bump or health delta is applied** (valid in-range stats stay put; corrupt/out-of-range stats are sanitized through `safeStats`, e.g. `might 99→12`, missing/`NaN`→`6`; health is clamped to `1–100`), only the condition shifting, writing `lastDraught` (never `experimentalStrain`) and `chemistDoses`; prisoners only gain `Prisoner.psychState`; the **Psychiatrist** treats a non-enslaved inmate for per-protocol `15 DA`/`5 DA`/`10 DA` — Catharsis `serene` + ethics `+2`, Aversion `devout` − ethics `−3`, Conditioning `feral` − ethics `−2`; the **Executioner** executes or, for **Quiet Mercy**, releases a prisoner (Public Example queues an execution deed + remains, Rooster Farce pays `50 + round(intel × 1.1)` (intel clamped `0–100`; default `20 → 72`, `100 → 160`), Quiet Mercy records a mercy deed and no body) and the **Libitinarius** consumes a remains record (`0` cost each) for their ledger outcomes (Grave `faith +2`; Study gains `min(20, max(0, aetherCapacity(campaign) − max(0, finite(energyStockpile))))` — partial headroom fills, `281 → 300` = `+19` — and is unavailable with `The aether grid has no room for another charge.` only at `headroom <= 0` (any positive headroom is usable)). The **`psychState`** values reach the sand through **`applySubjectPsychologyToEncounter`**: `feral` `+15%` attack (min `+2`) and `−10%` max HP, `serene` `+8` shield, `devout` `+15%` max HP (min `+2`), `+4` shield and `−5%` attack, `lucid` `+10%` attack and `+4` shield, `steady` none — applied to that fighter's living `player` units in both `launchSpectatorBout` and `launchOwnFighterBout`, after `createCombatEncounter` and **before** `applyArenaCallingBoon`, so the psych state stacks with the calling rank boons on the same show. It is a single-show, non-mutating helper over the `ally_bout_<id>`, `slave_<id>`, `ally_<id>` and `pet_<id>` unit ids; the state is read from a slave, then an inmate, then a prisoner. **Care** (`rehabilitateInmate`) resets an inmate's arena condition to `steady` — Wave 24 makes it once per inmate per cycle (`lastCareCycle`) for **`+2` Ethical Score**, refusing a repeat with `Already received care this cycle.`. **The Chancery Audit (Wave 18):** each protocol carries a SEALED / NOTED / FLAGGED stamp; while Markus holds the seat SEALED eases `markusDispleasure` by `1`, FLAGGED adds `2`, NOTED writes nothing (never a levy or purge on the spot — `stepMarkusLedger` still collects next cycle). **The Chancery's Purse (Wave 22):** `CHANCERY_PURSE_DA = 10`; `chanceryChoiceProtocolId(officeId, cycle)` rotates the marked protocol per office (cycle floored/clamped, `PROTOCOLS[office][cycle % 3].id`, unknown office `''`), and only a marked **in-power** success appends, after the audit suffix, ` The Chancery’s Purse: ${protocol.name} was marked on this cycle’s docket. His clerk counts out 10 DA.` and pays `+10 dinarii`; advisory, ending-reached, unmarked, failed and repeated practices pay nothing, and the audit delta, save shape and `lastCycle` lock are unchanged. **Legacy gene-vat (Wave 22):** `experimentGenetics` refuses a living Tier 3 slave (`Splice Tier 3 is complete — the Office Practica has no further strain to give.`) and a repeated player eugenicist cycle (`Already practised this cycle.`), and stamps `officePractices.lastCycle.eugenicist` on a player success; the autonomous Eugenicist operative's `{ autonomous: true }` call picks the first living tier-0–2 slave, neither checks nor stamps that lock, and notes `No living slave below Splice Tier 3 to refine.` when none exists. **Wave 22 graphics:** each office header carries a 40×40 crest (`office-crest-<id>`), the audit strip an 80×80 `office-chancery-crest`, the 3D dossier an 80×80 `world3d-office-dossier-crest` — six 512×512 `OFFICE_CRESTS` / `OFFICE_CHANCERY_CREST` crests outside `ASSET_PATHS`, so the 97-plate gallery stays 97 — and the five pavilion sigils animate with `officeAnimations` (pivot at `1.62`, holo torus at `1.22`, `holoRate`, `reducedMotion` at 20% amplitude). Exact protocols, eligible subject lists, costs, the gate, the panel, the audit and the optional `officePractices` save field: [`docs/office-practica.md`](office-practica.md).

**Wave 24 — Care, Clarity & Fairness.** Care (`rehabilitateInmate`) is now once per inmate per cycle (`AsylumInmate.lastCareCycle`), refuses a repeat with `Already received care this cycle.` and returns the campaign unchanged, and pays **`+2` Ethical Score** (was `+6`) while keeping `+30` psyche, `−15` criminal record, `psychState: 'steady'`, the mercy deed and the briefing; the PolityView button is disabled with that title for the rest of the cycle. The Chemist's draughts cost **`15 energy`**. Every Eugenicist splice writes its own condition — Legion and Venator **`steady`**, Oracle **`lucid`** — so a later non-Oracle splice clears a prior Lucid. The **Aether Coil** interrogation technique (`tortureEngine.ts`) doubles its `infoYield` to **`2.0`**, paying `40`/`200 DA` at intel `20`/`100` while remaining coercive, Executioner-gated, ethics `12`, deterrence `30` and debt-bearing. The Libitinarius office card shows `data-testid="office-aether-pips"` — 15 or 25 pips for capacity 300/500, filled by `floor(stock / 20)`, text `{stock}/{cap} aether · {headroom} free · Study up to +20` — derived from `aetherCapacity` and a sanitised stock, with no save change. Exact contract: [`docs/office-practica.md`](office-practica.md) §XIII.

**Wave 26 — Fine Print & Favour on the sand.** The *Ludi Cursus* winning purse now reads the Imperator's arena favour through `arenaFavorPrizeMultiplier` (§VII.2): 25-point tiers from `−4` to `+8`, `1 + 0.05 × tier`, with `0–24` neutral (`×1`), `25` → `+5%`, `200` → `+40%`, `−100` → `−20%` and `NaN` → `×1`, applied **only to the winning purse, before `Math.round`**; a non-neutral win appends `The Imperator’s favour lifts the purse by ${|tier| × 5}%.` or `The Imperator’s favour dims the purse by ${|tier| × 5}%.` to `message` and `markusBriefing`, while neutral winners keep `Race won.` and losses pay unchanged. The **Libitinarius**'s Grave (`imperatorArenaFavor +2`, [`docs/office-practica.md`](office-practica.md) §VI) therefore finally pays off at the track. The **Executioner** card's **`office-executioner-preview`** shows `Sentence preview · Rooster Farce on {name}: +{roosterFarcePurse(intel)} DA (intel {intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics` from the shared `roosterFarcePurse(intel)` = `50 + Math.round(clamp(round(finite(intel, 20)), 0, 100) * 1.1)`; Executioner subject options expose the same clamped `intel?: number` they print. The **Chemist** slave subject detail now reads `Health H · <psych label> · Dose N/2` (dose floored and clamped `0–2`; prisoners keep `War captive · <psych label>` with no suffix), and the **Psychiatrist** calling's Ludi Asyli spectacle selector prints `psyche P · <psych-state label>` via `psychStateLabel(stateOf(campaign, p.id))` (e.g. `psyche 70 · Steady — no arena effect`) — the effective state, so an enslaved inmate shows its `slave_asylum_<id>` twin's condition rather than the cleared `steady` record — while **Libitinarius** keeps bare `psyche P`. No save shape changes; exact rules in [`docs/office-practica.md`](office-practica.md) §XIV and the Psychiatrist selector table in [`docs/arena-callings.md`](arena-callings.md) §II.2.

**Wave 29 — Asylum on the Sand.** The Psychiatrist's practice card now prints a live **Ludi Asyli** preview (`data-testid="office-psych-arena-preview"`) for the selected inmate — the base statline the sand will field before calling rank boons, computed by `previewPsychArenaStats(state, base)` from the shared base `LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 }` in `combatEngine.ts` (the same `hp`/`attack` the `ludi_asyli` bout entry reads; the generated unit's shield stays `0`). Preview and live `applySubjectPsychologyToEncounter` run the same arithmetic, so on base 34/9/0 the five full statlines are `Steady 34 HP · 9 ATK · 0 SHD`, `Serene 34 HP · 9 ATK · 8 SHD`, `Devout 39 HP · 8 ATK · 4 SHD`, `Feral 31 HP · 11 ATK · 0 SHD` and `Lucid 34 HP · 10 ATK · 4 SHD` — exactly what a matching full-health `ally_bout_<id>` unit becomes before calling boons. The Psychiatrist's Nerves of Steel boon is applied after the psych helper and is not included in this base preview (`+8` / `+16` / `+24` shield at standing `30` / `60` / `85`); the direct Ludi Asyli card has no calling boon. The preview sits only on the Psychiatrist's card (inside its collapsible body, after the subject box), names the **effective** state `stateOf(campaign, selectedSubject.id)`, and is display-only — no arena, purse, calling, practice or save rule changes. The Polity asylum card now prints the same effective condition (`psyche {inmate.psyche} · {psychStateLabel(psychState)}`, `data-testid="inmate-psych-state-<id>"`, `data-psych-state={psychState}`, following an enslaved inmate's `slave_asylum_<id>` twin). Full contract in [`docs/office-practica.md`](office-practica.md) §XV and [`docs/family-relationships.md`](family-relationships.md) §VIII.

**Before the Dose — Chemist & Eugenicist outcome previews (Wave 38).** The two office cards that rewrite a slave's body now print the exact result before the rite is committed. `previewChemistOutcome(subject, protocolId)` and `previewEugenicistOutcome(subject, protocolId)` (both exported from `officePractices.ts`, running over shared `CHEMIST_EFFECTS` / `EUGENICIST_EFFECTS` tables that the real `spliceOrDose` branch also uses) report the strain, next arena condition, sanitized before/after stats and health, the stat changes, and — for the Chemist — dose count and `capped`, and — for the Eugenicist — `tierBefore`/`tierAfter`. Stats clamp `1–12`, health `1–100`, Chemist doses `0–2` (dose 3+ only shifts the condition: `stats fixed · only the condition shifts`) and the splice tier `0–3`; war captives carry no numeric metadata and get no preview. Inside its `hidden={!open}` body the Chemist card renders one `office-chemist-outcome-preview` (`Chemist outcome preview · Dose N/2`, ` · capped`) and the Eugenicist card one `office-eugenicist-outcome-preview` (`Eugenicist outcome preview`), after the `office-subject-ledger-<office>` ledger and before the other previews and protocol grid. The displayed next condition is the same `feral`/`serene`/`lucid` or `steady`/`lucid` the arena psychology helper reads on the sand. Display-only: no arena, cost, eligibility, lock, purse or save change; exact copy and clamps in [`docs/office-practica.md`](office-practica.md) §XVII.

**The five offices in the 3D Imperium (Wave 17).** The same five offices now stand as pickable pavilions in the forum before the palace — a marble dais, basalt pedestal, brass band and glowing glyph each, `entity_office_<id>`, under a new **Doctrinal Offices** landmark camera. The top-panel `world3d-offices` strip adds five `world3d-office-chip-<id>` chips; each office's **Doctrinal Office** dossier carries **Open Office Practica** (`{ kind: 'office_practice' }`), which calls `onOpenOfficePractica` and App's one-shot guide wiring lands on the Arena tab where the `office-practices` panel lives. No save field or practice rule changes. Exact positions, colours, glyphs, metadata and wiring: [`docs/office-practica.md`](office-practica.md) §XII.

![The Manciparius — Supplying the Arena & Pens](../src/assets/images/lore_manciparius.jpg)

---

## V. The Mercenary & the Gladiator — *Professions of Blood* (`warProfessionEngine.ts`)

> *Markus Vellus:* "Every empire needs killers — and the honest ones are never conscripted. They come for the pay. The **Gladiator** sells death-or-glory to the roaring tiers; the **Mercenary** sells it to a war they do not own. Atlantis does not discriminate — not between gender, nor age, nor species, nor sanctity. It asks only one question: *do you want the coin?*"

### 1. Two Trades, One Unbroken Continuum

| Era | The Mercenary (*Mercennarius*) | The Gladiator (*Gladiator / Gladiatrix*) |
| :--- | :--- | :--- |
| **Classical Rome** | Hired *mercennarius* and *foederatus*, marching for silver without swearing civic piety | The *gladiator* and *gladiatrix* of the *ludus*, fighting for purse, laurel, and the *rudis* |
| **Modern Century** | Private military contractor of proxy wars and deniable extraction | Broadcast blood-sport prizefighter and underground circuit champion |
| **Cyberpunk (Neo-Roma)** | Frontier contract killer and autonomous wetwork specialist | Holo-arena star of *Gladiatorum Sodalitas* inside `CombatArena3D` |

![The Gladiators of the Amphitheatrum — Gladiatrix, Murmillo, Youth Initiate & Cyber-Hound](../src/assets/images/lore_gladiators_professions.jpg)

### 2. Assuming the Trade — Enlistment & Real-Time Arena Resolution

From **Polity → Arena / Professions of Blood** (`takeUpWarProfession` in `src/game/warProfessionEngine.ts`, unlocked at Stage 3 (`magistrate`+)):

- **Sovereign (`targetKind: 'player'`), Consort (`'spouse'`), or Any Heir (`'heir'`):** Enlist into **Mercenary** or **Gladiator** standing (`starting bloodlust = 25`, idle gain **`+8 / cycle`** up to `100`). Per-fight contract pay is **`90 DA`** (Mercenary) or **`70 DA`** (Gladiator), stored as `payPerFight`.
- **Combat Execution:** Instant auto-resolved fight buttons are retired; enlisted fighters deploy directly into **`CombatArena3D`**. On the arena sand (`gladiator_games`) the bout is the real-time auto-fought show — no AP, no turns, the professional fights on their own. The turn-based AP loop remains only for the non-arena `siege` and `assassination` missions (and the vetting duel / brawl).
- **The Slipped Leash (`bloodlust >= 100`):** Leaving an enlisted professional idle until `bloodlust = 100` logs Markus Vellus's readiness briefing (`stepWarProfessions`) and points the fighter at a contract — the contract itself is launched from **Polity → Arena** (the enlisted-fighter card) and resolves in `CombatArena3D` as the real-time show (or as an AP mission outside the arena). Bloodlust stays at `100` until the fighter deploys; no bout, reward, injury, or death is auto-resolved.

![A Duel of Spectacle — Blood on the Sand](../src/assets/images/gladiator_duel_spectacle.jpg)

![The Sentient Arena and the Marble Blood-Sites](../src/assets/images/lore_sentient_arena.jpg)

---

## VI. The *Atlantis Mädchen* & the Training Camps (`madchenEngine.ts`)

![The Mercenaries & the Atlantis Mädchen — Deceptive Innocence Above Rain-Slicked Neo-Roma](../src/assets/images/lore_mercenaries_atlantis_madchen.jpg)

> *Markus Vellus (§2.10 Memoranda on Asymmetric Personnel):* "A towering murmillo announces his lethality from forty paces; every fool raises his guard. Send a child — better still, a poised young girl of noble posture — and the enemy’s own instincts disarm him before the first stroke. Innocence and beauty are her shield of deception; her total indifference to her opponent’s pleas and to her own bloodline turns underestimation into imperial spectacle. Send your daughter the moment she shows grit. The sand does not wait for a girl to grow up."

### 1. Potential — The Test of Grit

The camps admit **girls only**, and only those who pass the **Test of Grit** (`might + agility + resilience ≥ 14`). Enrolled daughters receive the **crimson-gold *Atlantis Mädchen* sash & crest** on their 3D `<CharacterStage3D />` rig (`madchenEnrolled`) and dedicated daughter/Mädchen portrait.

### 2. The Four-Cycle Camps & Elite Graduation

![The Atlantis Mädchen — Tournament Cadre on the Arena Sand](../src/assets/images/lore_atlantis_madchen_arena.jpg)

Enrolling a daughter (`enrollInMadchen`) sends her into the camps (`stepMadchenTraining` runs each global cycle, capping `combatLevel` at **`6`**):

| Cycle | Camp Drill & Outcome |
| :---: | :--- |
| **1–3** | **`+1 Combat Level` per cycle** — footwork, blade economy, crowd timing (`Atlantis Mädchen camp N/4`) |
| **4** | **`+1 Combat Level` and Graduation** (`Atlantis Mädchen · elite`) |

**Graduate Modifiers:**

- **Graduation Purse:** each graduate pays **`+30 DA`** and **`+5` Glory** when she finishes the camps — *per graduate*, so several daughters finishing in the same cycle each pay their own reward (`stepMadchenTraining`; Glory is credited as arena crowd favour).
- **Professional Circuit Bonus:** a graduated Mädchen deployed on a professional contract additionally earns **`+30 DA`** and **`+5` Glory** when the contract settles — on victory and defeat alike (`settleWarProfessionContracts`).
- **`+8` Fighting Power** to her arena and 3D combat stats.
- **`8%` Lethality Rating** (versus `15%` for ordinary consorts/heirs) — a descriptive figure from `fighterProgression.fighterLethality`; lower is better, and the rating has no runtime consumer (lethal outcomes follow the card rules, not this stat).

![The Atlantis Mädchen — Frontier Vanguard Overlooking Neo-Roma](../src/assets/images/lore_atlantis_madchen_vanguard.jpg)

- **Governing Clauses:** **§2.10** (Chancery oversight), **§0.5** (unrestricted sovereign command), **§A.1** (service priced in coin and glory).

---

## VII. The *Ludi Cursus* — Non-Combat Five-Lane Beast & Household Race (`raceEngine.ts`)

![The Ludi Cursus — Five Cyber-Lit Lanes of the Imperial Circus Maximus](../src/assets/images/lore_ludi_cursus_racing.jpg)

**`Ludi Cursus` is strictly non-combat chariot/track racing**, gated to **Stage 4 (`domus`) and Stage 5 (`hegemon`)** in **Polity → Arena**. Five racers, five cyan-etched lanes, one finish line (`RaceTrack3D.tsx`): any tamed beast, spliced hybrid, heir, spouse, or slave may enter the track.

### 1. Entrant Phenotypes & Stats

Breeding itself is owned by [`docs/pets-and-beasts.md`](pets-and-beasts.md); this table shows only how bred stock runs. Every racer tracks **Speed**, **Stamina**, **Comedy**, **Humiliation**, **Hunger**, and **Fatness**:

| Stock / Entrant Type | Mechanical & 3D Visual Behavior |
| :--- | :--- |
| **Radioactive Stock** | Luminescent glow; burst speed bonus, faster stamina burn |
| **Genetic Stock** | Scaled-up 3D rig; superior raw power and stride |
| **Cross-Bred / Sentient Hybrids** | Manifest horns and lion mane; high spectacle value |
| **Inbred Stock** (`generation ≥ 2`) | Smaller rig; `−4` Speed (partly offset by the `+2` Speed and `+2` Stamina every generation adds) and `+10` **Comedy** |
| **Blighted Stock** | Desaturated coat and speed penalty |
| **Monstrous Generation** (`generation ≥ 3`) | Enlarged silhouette and crimson eyes; `+6` Speed (cancelling the inbred `−4`), `+4` Stamina, and a further `+10` **Comedy** |
| **Heirs** | Driven by Agility, tutoring, and fear (crying heirs sprint early, then fade) |
| **Spouses** | Driven by Agility and grievance (fearful consorts sprint faster with lower stamina) |
| **Slaves** | Driven by Agility, health, and rations (starving slaves lose pace late; overfed slaves crawl to laughter) |
| **Armored Beasts** | Barding trades raw speed for extended late-lap stamina |

![The Bloodline Ledger — Phenotype & Inbreeding Registry](../src/assets/images/lore_breeding_ledger.jpg)

### 2. Wagering, Doping & Mid-Race Sabotage

- **Opening Wager & Five Live Markets:** Back your entrant before the horn, plus mid-race bets on **Win**, **Place**, **Spectacle**, **Last Place** (most humiliated), and **First Blood** (engine id `first_casualty`; first entrant dragged from the track). Odds are deterministic (`raceEngine.ts`), with `base = 2.2 − (speed − avgSpeed) / 60` and `hazards = race.hazards.length`:

| Market | Odds | Pays if |
| :--- | :--- | :--- |
| Win | `max(1.3, base)` | the entrant finishes first |
| Place | `max(1.1, base × 0.62)` | the entrant finishes in the top three surviving racers |
| Last Place | `max(1.5, 3.4 − humiliation / 50 + comedy / 400)` | the entrant is the most humiliated at the finish, ranked by `humiliation + comedy / 2` |
| First Blood | `max(1.6, 4.6 − hazards × 0.7)` | the entrant is the race's first casualty |
| Spectacle | `max(1.2, 1.6 + comedy / 200)` | the entrant ends the race with `humiliation ≥ 40` |

The race overlay shows a live odds strip for all five entrants (Win odds from the same formula) with the placed bets; the crowd also takes up any earned reputation epithet as a chant at the start of the race (`crowdChant`), and racers removed by hazard, cruelty or overdose leave a one-line eulogy (`eulogies`) in the official finish overlay. The result also names three crowd awards (`awards`): **Most Humiliated**, **First Blood** and **Loudest Laugh**, and the finish line fires a gold shockwave and confetti burst for the winner. Non-rival entrants build persistent **racing careers** (`raceCareers`, the **Hall of the Course**): races, wins, current and best streak, and earned bynames — *the Course Regular* (6 races), *the Laurel Chaser* (3 wins), *the Unbroken* (4-win streak), *the Course Tyrant* (8 wins) — shown in the arena racing panel and on the winner's result line. Those bynames also grant small racing boons: **Course Regular** `+2` Stamina, **Laurel Chaser** `+2` Speed, **Unbroken** `+3` Stamina, and **Course Tyrant** `+4` Speed / `+2` Comedy (boons stack; they apply through `listRaceEntrants` after the normal entrant build). Each race also rolls a deterministic **track condition** from `cycle + races held` in the order **Clear Skies → Churned Mud → Imperial Heat → Eclipse Night** (`raceConditionFor` / `race.condition`), shown in the racing panel before launch and in the race HUD: **mud** penalises fatness and beasts, **heat** adds late-race fatigue after segment 5, and **night** gives beasts `+2` and fearful racers `+4` pace; the 3D scene re-tints its sky, fog and lighting for mud, heat and night. `payout = round(stake × raw odds)` at placement (stored odds are rounded to two decimals; settlement recomputes from the stored odds). The race entry fee is **`60 DA`**. The opening wager clamps to **`10–1000 DA`** and is paid up front with the fee; each mid-race bet clamps to **`10–500 DA`**. The purse base is **`300 + 40 × prior races won`** DA. A win pays **`round((purse + 250 + 2 × spectacle + 2 × wager) × boredomPenalty × (1 + streakBonus) × arenaFavorPrizeMultiplier(imperatorArenaFavor))`**, where `boredomPenalty = 1 − min(0.3, 0.05 × crowd boredom)` and `streakBonus = min(0.25, 0.05 × win streak)`; a loss pays only **`min(2 × spectacle, 59)`** DA, always below the entry fee. Crowd boredom rises by `1` after every race with spectacle under `40` and resets to `0` after spectacle of `70` or more. **Fortune (`LCK`) does not enter these odds** — Luck shapes household discipline-backfire and adultery-discovery rolls only.

**The Imperator's favour on the *Ludi Cursus* purse (Wave 26).** `arenaFavorPrizeMultiplier(favor)` = **`1 + 0.05 × tier`**, with **`tier = clamp(floor(clamp(finite(favor), −100, 200) / 25), −4, 8)`** (`src/game/raceEngine.ts`; a non-number/non-finite favour reads `0`). Favour `0–24` is neutral (`×1`), `25` is `+5%`, `200` is `+40%`, `−100` is `−20%`, and `NaN` is `×1`; on the negative side `−1` already floors to `×0.95`. The multiplier applies **only to the winning purse, before `Math.round`** — the loss payout `min(2 × spectacle, 59)` and the post-race gain `clamp((favor ?? 0) + round(imperatorScore / 10), −100, 200)` are unchanged. A non-neutral win appends **`The Imperator’s favour lifts the purse by ${|tier| × 5}%.`** or **`The Imperator’s favour dims the purse by ${|tier| × 5}%.`** to both `message` and `markusBriefing`; a neutral win keeps `Race won.` and a loss keeps `Race lost.` (no favour phrase). Because the Libitinarius's Grave pays `imperatorArenaFavor +2` (see [`docs/office-practica.md`](office-practica.md) §VI), a Grave at favour `24` reaches `26` and raises the next winning purse from `×1` to `×1.05`, while at `−27` it reaches `−25` and eases `×0.90` to `×0.95`. The full tier table and worked cases are in [`docs/office-practica.md`](office-practica.md) §XIV.

- **Doping, Alcohol & Race Endurance:** Tavern alcohol boosts Speed, Comedy, and Humiliation while draining Stamina (`alcoholism`); **Soma / Nectar / Dust** (`viceEngine.ts`) spike Speed or Comedy while building `addiction`. Overdose risk is deterministic: `base (Dust 30 / Soma 18 / Nectar 12 / Alcohol 6) + (doses − 1) × 15 + withdrawal × 0.1`. An overdose collapses the racer — dragging them out of the race — when it is their second or later dose, their Stamina is `≤ 20`, or their withdrawal is `≥ 50`; otherwise they run on, rattled. A spectacle dose that fells the fighter (HP reaches `0`) ends the card immediately in defeat.
- **Rival Sabotage (Target Any Rival Lane):** **Chemicals** (`120 DA`; `−14` Speed, `−18` Stamina, `+6` Comedy, `+5` Humiliation, `−5` Ethical Score, `+3` Imperial Suspicion), **Alcohol** (`120 DA`; `−8` Speed, `−10` Stamina, `+14` Comedy, `+12` Humiliation, `−2` Ethical Score, `+1` Imperial Suspicion), or **Comfort District Distraction** (`150 DA`; `−10` Speed, `−12` Stamina, `+10` Comedy, `+18` Humiliation, `−3` Ethical Score, `+2` Imperial Suspicion; public shame and a lane stall, available while dealers `> 0` or the district is open).

### 3. Six 3D Track Hazards & Direct Interventions

![The Ludi Cursus Track Hazards — Chimeric War-Beasts, Cyber-Hounds and Circling Ravens Under an Eclipsed Sky](../src/assets/images/lore_ludi_cursus_hazards.jpg)

| Hazard | 3D Actor | Track Behavior |
| :--- | :--- | :--- |
| **Starving Hellhound** | Gaunt war-hound | Harries and chews the slowest racer |
| **Mauling Beast** | Maned arena lion | Needs fewer bites to drag an entrant off the sand |
| **Breeding Beast** | Horned cross-breed | Catches the back-marker for massive Comedy & Humiliation |
| **Angry Spouse** | Furious consort | Storms the track and targets your consort directly |
| **Ravens** | Circling flock | Pecks the race leader (disruption over lethality) |
| **Cannibal Pack** | Pack of raiders | Pursues the trailing entrant; the slowest does not finish |

Loosing a hazard costs DA: base **Hellhound 90 / Mauling Beast 140 / Breeding Beast 160 / Angry Spouse 20 / Ravens 40 / Cannibals 180**, plus **40 DA per hazard already loose on the track**. The overlay buttons show the live cost, the action is refused if the purse cannot cover it, and the fee is deducted from `dinarii` before the pair is added.

From the race overlay, the sovereign may intervene personally: **Aid / Nourish / Motivate**, **Beat / Humiliate**, **Enter Track**, or **Decapitate / Familicide** — persisting in the **race ledger** (`raceRecord`) alongside **Arena Favor**. The race ledger is separate from the arena circuit rank (§II.2). Hazard maulings and overdose collapses remove a racer from that race only; **Decapitate** and **Familicide** remove the victim from the realm and queue every household victim for the **Libitinarius** (rival entrants simply leave the track, with no remains record).

---

## VIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Real-time arena show (`arenaShow.ts`), live book, hazards & team buffs | `src/game/arenaShow.ts`, `src/game/spectacleInterventions.ts` |
| 3D Turn-Based AP Combat (non-arena missions) & house settlement | `src/game/combatEngine.ts`, `src/components/CombatArena3D.tsx` |
| Procedural arena sound cues & crowd ambience | `src/game/arenaAudio.ts`, `src/game/audio.ts` |
| Imperator temperament, demands & circuit ranks | `src/game/imperatorTemperament.ts`, `src/game/arenaCircuitEngine.ts` |
| Arena weapons, loadouts & circuit-tier gear | `src/game/arenaGear.ts` |
| Spectacle dosing, sabotage & overdose | `src/game/spectacleInterventions.ts` |
| Barker's Box (praeco beats & curated lines) | `src/game/arenaBarker.ts` |
| Crowd mood fold, verdict bands & stadium fervor | `src/game/crowdMoodEngine.ts` |
| Spectacle grade, graded purse & fame | `src/game/spectacleGrade.ts` |
| Live crowd demands (Wave 3), payout & progress | `src/game/crowdDemand.ts` |
| Ludus Magni — Patron Season rivals, patron cards, stipulations, laurels & Grand Munus | `src/game/arenaSeason.ts`, `src/game/arenaRivals.ts`, `src/game/arenaPatronage.ts`, `src/game/arenaStipulations.ts`, `src/components/ArenaSeasonBoard.tsx` |
| Arena titles, next milestone & the bout ledger | `src/game/arenaCareer.ts`, `src/game/arenaCircuitEngine.ts` |
| Non-combat five-lane *Ludi Cursus* racing, doping & hazards | `src/game/raceEngine.ts`, `src/components/RaceTrack3D.tsx`, `src/components/raceStage.ts` |
| Professions of Blood, bloodlust & *Atlantis Mädchen* camps | `src/game/warProfessionEngine.ts`, `src/game/madchenEngine.ts` |
| Beast genetics, breeding & splicing | `src/game/beastLabEngine.ts`, `src/game/beastArenaEngine.ts` |
| Office practica (Wave 16) — office-gated protocols, psych states & arena helper | `src/game/officePractices.ts`, `src/components/OfficePracticesPanel.tsx`, [`docs/office-practica.md`](office-practica.md) |
| Unit verification suites | `src/game/combatEngine.test.ts`, `src/game/raceEngine.test.ts`, `src/game/warProfessionEngine.test.ts`, `src/game/madchenEngine.test.ts`, `src/game/arenaBarker.test.ts`, `src/game/crowdMoodEngine.test.ts`, `src/game/spectacleGrade.test.ts`, `src/game/spectacleInterventions.test.ts`, `src/game/crowdDemand.test.ts`, `src/game/arenaCareer.test.ts`, `src/game/arenaWave3.test.ts`, `src/game/arenaSeason.test.ts`, `src/game/arenaRivals.test.ts`, `src/game/arenaPatronage.test.ts`, `src/game/arenaStipulations.test.ts`, `src/game/arenaSeasonIntegration.test.ts`, `src/game/arenaShow.test.ts`, `src/game/arenaAudio.test.ts`, `src/game/arenaDocParity.test.ts` |

- See also: [`docs/office-practica.md`](office-practica.md), [`docs/arena-callings.md`](arena-callings.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/artwork-gallery.md`](artwork-gallery.md)
