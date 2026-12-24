# Wave 91 — Art Refiner Review

## Verdict

**Conditional pass (P2): the verdict staging exists and its gates are green — verdict camera, crowd wave, contact audio, restore contract all work — but the contact frame itself does not read as a blow.** A 111-px-wide pure-white torus slab covers 3.71 % of the strike frame, and the victim's pose is identical from wind-up through settle because both "hit reaction" branches are dead code for an actor that is already in `defeat`. Those two facts, not the title layout, are why the user says fatalities and humiliations "need more animation work".

**Answer in one line:** W2-VERDICT-CONTACT-01 — re-cut the slash torus and the shockwave ring, give the hit burst a real soft sprite, and add a no-root-change flinch to the fallen at the strike beat; measured pixel gates on the existing captures plus one new diagnostic attribute.

| Rank | Defect (measured on the six checked-in 1440×900 captures) | Measured | Cost |
| :---: | :--- | :--- | :--- |
| 1 | Slash arc is an opaque white band across the title and victim | pure white (min RGB ≥ 245) **3.71 %** of strike frame vs **0.05 %** wind-up; longest horizontal run **111 px** (y=350) | 3 geometry + 2 opacity numbers, 1 file |
| 2 | Victim never reacts at the blow | `data-arena-verdict-fallen` = `defeat` at wind-up **and** settle; fall branch at +0.24 s is unreachable (`:4046`) | additive flinch pulse in 2 animators + 2 calls |
| 3 | Shockwave ring is a **0.865 m**-wide donut | `RingGeometry(0.32,0.52)` × (2.25/0.52) = outer 2.25 m, inner **1.385 m** | swap to the already-defined `thinRingGeo` |
| 4 | Unmapped square particles over the whole arena | `hitBurst`, victory burst (150 pts) and brazier embers (90 pts) have **no `map`** | 3 `map:` lines |
| 5 | Humiliation props pop in oversized and detached | scepter 1.32× floats at mid-air; chicken 1.85× is a beige blob behind victim 3; diaper 1.38× is a white ball | scale + anchor pass, 1 block |
| 6 | Title block and actors share the same pixels; settled camera clips the victim | attacker's head sits behind "FATA"; victim cut by right frame edge | camera fit + safe band |
| 7 | The house wave is on screen but the cavea is a dark wall | cavea-left mean luma **25.9** wind-up → **32.3** at the cheer | material emissive ramp, no new light |

Severity: P0 crash/data loss · P1 breaks the primary loop · P2 real but recoverable. No P0/P1 defect found in this seat's scope; every row is P2 art with an existing green gate to keep.

**What the six captures show, in order (1440×900 each).**

- Fatality wind-up: attacker stands left in plain idle with no visible blade raised; the victim already lies right in the finished `defeat` pose; the wind-up line is dim over the dark gate; hard square particles (10–25 px) float over the sky, crowd and foreground; both braziers are flat white cones.
- Fatality strike: the white torus band enters top-right and leaves bottom-centre, crossing the "TY" of FATALITY and the caption; the attacker is upright with his back to camera; the victim is unchanged; whole-frame mean luma jumps 45.7 → 57.7 almost entirely from the band.
- Fatality settled: the band has become a pale slab at the right edge; the victim's torso/head is clipped by x=1440; the 0.865 m pale ring lies flat around the victim; the attacker's helmet sits behind "FATA" and the caption crosses his chest.
- Humiliation wind-up: the attacker raises the 1.32× pacifier scepter; three victims lie in a line; the 1.85× chicken sits behind the third; the wind-up quote wraps to two lines across the top third, dimmer than the tiers behind it.
- Humiliation strike: four text lines fill y≈75–380 and collide with the brazier and the attacker; the victim's scepter floats at (530–640, 390–580) with no hand on it; a 1.38× white diaper ball sits at victim 1's hip; pink/white square bursts cover the italic crowd line.
- Humiliation settled: the same floaters hold; the pale ring cuts through the first victim; "HUMILIATION" overlaps the attacker's shoulder and the left brazier; the attacker is half out of the left edge.

## Evidence inspected

- `git rev-parse --short HEAD` = **3817920** (`git log -1` → 3817920 2026-12-24 00:54:01 +0100); read window **2026-12-23T23:56Z – 2026-12-24T00:02Z**. `git status --porcelain` showed only ` M docs/gamedev-team/README.md` and `?? docs/gamedev-team/wave-91/`; the six arena captures are tracked and unmodified against HEAD (mtime 2026-12-24 00:25–00:26 +0100).
- Source read: `src/components/CombatArena3D.tsx` (fatality/humiliation effect `:3586-4127`, renderer/light rig `:2024-2083`, skinned/animation loop `:2440-2470`, `:2900-2940`); `src/game/arenaFinisher.ts` (all 110 lines); `src/game/arenaVerdictCamera.ts` (all 372 lines); `src/components/scene3d/combatVfx3d.ts` (`:640-1199`, `:1435-1525`, `:1186-1335`, `:530-580`); `src/components/scene3d/arenaEnvironment.ts` (`:128-175`, `:1028-1050`, `:1930-2080`, `:2262-2330`, `:2415-2460`, `:2570-2700`, `:2730-2770`); `src/components/scene3d/actorAnimator.ts` (`:1708-1730`, `:1786-1860`, `:1420-1460`); `src/components/world3d/skinnedCastAnimation.ts` (`:17-56`, `:153-225`, `:290-325`, `:537-629`).
- Tests read: `tests/e2e/arena-fatality.mjs` (all 166 lines), `tests/e2e/arena-humiliation.mjs` (all 166 lines), `src/game/scene3dAnimation.test.ts` (`:375-420`, `:595-650`), `src/game/arenaFinisher.test.ts` (`:70-120`, :86 regex pins the `spawnSlashArc` argument order).
- Viewed with `read_image`: [arena-fatality-windup-live.png](../../screenshots/arena-fatality-windup-live.png), [arena-fatality-strike-live.png](../../screenshots/arena-fatality-strike-live.png), [arena-fatality-strike-settled-live.png](../../screenshots/arena-fatality-strike-settled-live.png), [arena-humiliation-windup-live.png](../../screenshots/arena-humiliation-windup-live.png), [arena-humiliation-strike-live.png](../../screenshots/arena-humiliation-strike-live.png), [arena-humiliation-strike-settled-live.png](../../screenshots/arena-humiliation-strike-settled-live.png). Five crops in `/tmp` for close reads (`crop-fatal-settled-title.png`, `crop-fatal-slash.png`, `crop-hum-strike-title.png`, `crop-attacker-strike.png`, `crop-victim-strike.png`).
- Read for format only: `docs/gamedev-team/wave-87/07-art-refiner.md`, `docs/gamedev-team/wave-91/00-wave-plan.md`.
- Commands actually run: `git rev-parse/status/log`, `grep`, `sed`, PIL pixel measurements below. **Not run:** `npm test`, `npm run lint`, `npm run build`, any E2E, any image generation, Blender or GIMP.

**Pixel ledger** (PIL, 1440×900 PNGs, no resampling).

| Quantity | Wind-up | Strike | Settled |
| :--- | :---: | :---: | :---: |
| whole-frame mean luma — fatality | 45.7 | 57.7 | 59.3 |
| whole-frame mean luma — humiliation | 45.7 | 47.2 | 49.2 |
| pure white (min RGB ≥ 245, every 2nd px, 324 000 samples) — fatality | 0.05 % | **3.71 %** | 0.00 % |
| longest horizontal pure-white run (min RGB ≥ 235) — fatality | — | **111 px** at y=350, x 819–929 (108 px y=450, 104 px y=550) | — |
| cavea-left box (10,30)–(330,400) mean luma — fatality | 25.9 | 32.3 | 25.8 |
| cavea-left box mean luma — humiliation | 22.9 | 26.9 | — |

```
python3 - <<'PY'
from PIL import Image
im = Image.open('docs/screenshots/arena-fatality-strike-live.png').convert('RGB'); px = im.load()
white = n = 0
for y in range(0, 900, 2):
    for x in range(0, 1440, 2):
        n += 1; white += min(px[x, y]) >= 245
run_max = run = 0
for y in range(250, 700):
    for x in range(1440):
        run = run + 1 if min(px[x, y]) >= 235 else 0
        run_max = max(run_max, run)
print(round(100 * white / n, 2), run_max)   # 3.71 111 at HEAD 3817920
PY
```

**Geometry ledger** (source arithmetic; px scale at the strike framing: fov 36° at 3.9 m → frame height 2×3.9×tan18° = 2.535 m → **355 px/m**; establish fov 44° at 5.6 m → 4.526 m → 199 px/m).

- Slash: `TorusGeometry(0.82, 0.055, 6, 20, Math.PI*0.85)` (`combatVfx3d.ts:573`) × `slashScale 2.1` (`arenaFinisher.ts:34`) → major radius **1.722 m**, tube **Ø 0.231 m** (≈ 82 px), arc spine 4.60 m, chord 3.35 m — **2.15× the 1.6 m attacker–victim gap**. Measured band 111 px because additive opacity .95 over-brightens. Radial segments = 6 → the flat hexagon end-cap visible in the lower-left of the circle crop.
- Shockwave: `RingGeometry(0.32, 0.52, 24)` (`:575`), scale `maxRadius/0.52` (`:929`); fatality `maxRadius 2.25` (`CombatArena3D.tsx:4080`) → ring **1.385–2.25 m**, band **0.865 m**; humiliation `1.7 + 0.5×2 = 2.7` (`:4070`) → band **1.04 m**.
- Hit burst: size 0.14 m (`:869`) → 50 px at strike scale; victory burst 150 pts × 0.14 m for 2.4 s (`arenaEnvironment.ts:2272-2294`); brazier embers 90 pts × 0.085 m (`:1952-1961`); contrast `emitSparkBurst` sets `map: this.softPuffTexture` (`combatVfx3d.ts:1298-1305`) and renders as round puffs in the same capture.
- Verdict camera: establish `fov 44, rise 0.5, base 5.6`, strike `fov 36, rise 0.3, targetRise −0.04, base 3.9`; fit check only `bodyMargin 0.45` lateral around each actor root, `frameShare 0.92`, sand limit 8.6 m (`arenaVerdictCamera.ts:86-103`, `:225-249`).
- Humiliation prop scales: rubber_chicken 1.85, pacifier_scepter 1.32, pram 1.45, cap 1.28 (beast 1.5), diaper 1.38; scepter/chicken parented to `rig.parts.rightArm` at `(0, −0.36·s, 0.06·s)` (`CombatArena3D.tsx:3884-3910`).

**Timing ledger** (ms after the verdict button, skinned attacker, imperial style).

| Beat | Time | Source |
| :--- | :--- | :--- |
| wind-up frame + title; attacker idle; **every victim already `defeat`** | 0 | `CombatArena3D.tsx:3695-3701` |
| attacker `attack` clip starts (`overhead` lead 1.2×0.56 = 0.672 s) | 50 | `:3925-3941` |
| strike: camera push, slash (0.58 s), hit burst, blood, shake 2.6/0.32 s, crowd cheer/laugh | **722** | `:3945-4041` |
| diagnostic camera `stage:'strike'` (the settled screenshot) | 1572 | `:4045-4052` |
| "body drops" — only if victim not already `defeat` (**never true here**) | 962 | `:4056-4062` |
| shockwave ring (0.62 s fatality / 0.72 s humiliation) + dust | 1182 | `:4063-4085` |
| restore | 2672 | `:4088-4126` |
| slow-mo window (`FINISHER_SLOWMO 0.4`, `FATALITY_SLOWMO_MS 1700`) | 722 → 2422 | `:306`, `:3957`, `:2324` |

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| AR91-01 | P2 (headline) | `combatVfx3d.ts:573` torus (0.82, 0.055, 6, 20, 0.85π) × 2.1; `:718-734` material `opacity: 0.95`, additive, `depthWrite:false`, fixed `rotation.set(PI*0.42, baseYaw−0.9, 0.25)`; `:1448-1452` spin 1.8 rad, opacity `0.95×(1−p)`; measured pure-white 3.71 % vs 0.05 %, 111 px run; crop shows the band crossing "TY" of FATALITY and the victim | Strike screenshot reads as a white slab, not a blade: it out-shines the title, the victim and the crowd, hard hexagon end-caps visible, shade flat (no taper). It also is not tied to the actual blade plane (`hitPoint` + fixed rotation) | `TorusGeometry(0.62, 0.022, 10, 48, 0.72π)`; baseOpacity **0.42**, fade `baseOpacity×(1−p)^1.6`, spin 1.8→1.25, `mesh.scale.setScalar(0.85+0.22p)`; keep call args (arenaFinisher.test.ts:86 pins them); optionally a 64×8 alpha ramp along U so both ends taper (no new asset) |
| AR91-02 | P2 (headline) | wind-up `:3696-3701`; strike `:4009-4011` (`if getState()!=='defeat'` → hit) and `:4044-4052` (same guard → defeat); `actorAnimator.ts:1832-1836` clamps `stateTime` to `stateDuration`, so `progress` = 1 forever; `data-arena-verdict-fallen` asserted `defeat` at wind-up (`arena-fatality.mjs:88`, `arena-humiliation.mjs:77`) and at settle (`:140`, `:138`); wind-up, strike and settled victim pixels are the same pose | At the one instant that should sell the kill the victim is a still photograph: blow, ring, blood, sparks all land on a corpse that has been lying since before the verdict. The deliberate comments (`:3692-3695`, `:4040-4043`) are right that `setState('hit')`/defeat-restart would stand the body up — the reaction must be additive | Add `ActorAnimController.triggerFlinch()` (a 0→1 pulse decaying over 0.32 s) applied inside the `defeat` branch (`actorAnimator.ts:1718-1738`): `torsoRx −0.16p, headRx −0.22p, leftArmRz −0.30p, rightArmRz +0.24p`; same additive on spine/chest/head/upper-arm quaternions after `mixer.update(dt)` in `SkinnedCastAnimator.update` (`skinnedCastAnimation.ts:605-619`). Call for every `cineVictim` at the strike beat (`:3962-3967` and before `:4006`). Never change `ctrl` state. |
| AR91-03 | P2 | `combatVfx3d.ts:575`, `:904-921`, `:1507-1510`; ring outer 2.25 m / inner 1.385 m = band 0.865 m; settled fatality shows a flat pale-yellow donut around the victim's head on the sand | Reads as a decal/shock-absorber, not a shockwave: 38 % of its own radius is filled and it brightens the sand to near-white | Use the existing `thinRingGeo = RingGeometry(0.86, 1, 40)` (`:576`) scaled by `maxRadius`, or change `shockwaveGeo` to `(0.46, 0.52, 40)`; opacity `0.6×(1−p)^1.8`; ring band ≤ 0.30 m for the 2.25 m case |
| AR91-04 | P2 | `combatVfx3d.ts:866-873` PointsMaterial has no `map`; `arenaEnvironment.ts:2282-2294` victory burst no map; `:1952-1961` embers no map; `:1298-1305` shows the correct `softPuffTexture` usage; measured bright squares 10–30 px across sky, crowd and title in every capture | Square additive points read as missing-texture placeholders and they sit in front of the humiliation crowd line, making it illegible | `spawnHitBurst`: add `map: this.softPuffTexture`, `size: 0.10`; `burstMaterial`/`emberMaterial`: add `map: flashTexture` (already built at `:288-297`) and ember size 0.085→0.07; keeps additive, counts and lifetimes |
| AR91-05 | P2 | `CombatArena3D.tsx:3884-3910` scales 1.32 / 1.85 / 1.45 / 1.28–1.5 / 1.38; scepter parented to `rig.parts.rightArm` at (0, −0.36s, 0.06s) while the arm is frozen mid-fall → in `arena-humiliation-strike-live.png` the scepter floats near (530–640, 390–580) not touching any hand; diaper 1.38 is a white sphere at the hip; chicken 1.85 is a beige blob behind the last victim; props are created at the strike beat only (pop-in, no ease) | Mockery props are the punch line and they read as random floating toys — a viewer cannot tell which prop belongs to which victim or that a hand is holding one | Scale down to body units (scepter 0.60, chicken 0.95, pram 1.0, cap 0.85, diaper 0.85); parent the scepter/chicken to the skinned hand bone (`hires_cast_override` → `handR`) or the arm-end world position rather than the arm pivot with a fixed offset; use `scale` 0→full over 0.18 s backOut from strike; seat the diaper/cap on the actual `torso`/`head` bone world position minus mesh extents |
| AR91-06 | P2 | `arenaVerdictCamera.ts:91-94` (`bodyMargin 0.45`, `frameShare 0.92`) and `:225-249` fit actor **roots** ±0.45 m **lateral only**; measured crop: attacker's head is behind "FATA" and caption crosses his torso in `arena-fatality-strike-settled-live.png`; title/caption/prop/duel/crowd lines occupy y≈75–380 (34 % of frame, up to 4 lines) in humiliation strike | The 900 px word and the caption cover the very two performers the shot exists for; the humiliation block overlaps the brazier flame and its last italic line at y≈357 is broken up by pink burst squares | Reserve the top 30 % as a text band by aiming the strike target lower (`targetRise −0.04 → −0.20`) and/or dropping the `rise 0.3 → 0.12`; fold a `textBandFraction 0.30` term into `worstActorFrameFraction` (`:225-249`); drop the humiliation crowd line below the duel line only if its `getBoundingClientRect()` clears y 380 → 420; cap the title block at 3 lines |
| AR91-07 | P2 | `arenaVerdictCamera.ts:225-249` only checks lateral ±0.45 m; a fallen body extends ~1.15 m **along** the line-up axis (root → feet/head); `arena-fatality-strike-settled-live.png` right edge cuts the victim's torso/head at x=1440 | The settled shot — the frame held while the title is up — chops the person being avenged; `worstActorFrameFraction ≤ 0.92` passes because the extents are not modelled | Add `along` points at root ±1.15 m (1.4 beast) in `dir`, and count fallen actors into `worstActorFrameFraction`; keep the 0.92 contract and the 8.6 m sand limit; `verdictCameraPlanWithinLimits` must stay true for a spread of 0–2 at aspect 1.6 |
| AR91-08 | P2 | `arenaEnvironment.ts:1030-1043` `emissive 0x0d1418 @0.55` body, `0x120e0c @0.45` head; `:2427-2456` wave lift 0.29 m laugh / 0.36 m cheer; `arena-fatality.mjs:119` asserts liftedSeats/raisedArms > 0; measured cavea-left luma 25.9 → 32.3 (cheer) / 22.9 → 26.9 (laugh) | The "house answers" beat is data-true and screen-invisible: the crowd wave happens in a near-black band and the screenshot sells only the white slab | While `waveActive`, ramp `crowdBodyMat.emissiveIntensity 0.55 → 1.30` and `crowdHeadMat 0.45 → 0.95` with `sin(π·waveProgress)` and restore after; alternatively use the existing per-seat `waveStrength` to tint via instance colour (needs `setColorAt`). No new light — the 6-light budget comment is at `CombatArena3D.tsx:2064-2067`; exposure stays 1.36 (`:2034-2038`) |

**Strengths — keep:** the verdict camera contract itself (`arenaVerdictCamera.ts:86-103`, `:350-361`) and its live diagnostics (`:364-371`); the style→clip lead sync (`CombatArena3D.tsx:3925-3932`, `skinnedCastAnimation.ts:29-56`); the contact cue stack (`arenaFinisher.ts:94-110`); the crowd-wave math (`arenaEnvironment.ts:150-172`); the restore contract that gives actors, camera, overlay and ritual level back (`:4088-4126`); the e2e diagnostics already exposed (`data-arena-verdict-fallen`, `-camera`, `-reaction`, `data-arena-crowd-wave`).

**Also observed, not ranked:** the two brazier flames are large flat white triangles (`flameMat` `arenaEnvironment.ts:1044-1052`, additive .64) that read as cut paper right behind the humiliation title; the blood pools and multi-ring floor decals (16-pool cap, `combatVfx3d.ts:645-707`) are good and should not be touched; the 5-second wind-up line in humiliation (prop quote, large, centred) is legible but competes with the title block (AR91-06).

**Guardrails — what the fix must not do (each restates an existing contract).**

- Do not "fix" AR91-02 by calling `setState('hit')` or restarting `defeat` on a fallen victim: the comments at `CombatArena3D.tsx:3692-3695` and `:4040-4043` plus `actorAnimator.ts:1832-1836` show the body would pop upright; the e2e asserts `defeat` at wind-up and settle (`arena-fatality.mjs:88`, `:140`; `arena-humiliation.mjs:77`, `:138`).
- Do not move the verdict camera contract: the sand limit 8.6 m and the clearance floors 14° / 4° (`arenaVerdictCamera.ts:86-90`, `:350-361`) are pinned by `arena-fatality.mjs:99`, `:143` and the plan guards.
- Do not add a light: the rig is six lights by design (`CombatArena3D.tsx:2064-2067`); the ember and crowd fixes need none.
- Do not change exposure or tone mapping: the capture luma band was calibrated at exposure 1.36 (`CombatArena3D.tsx:2034-2038`).
- Do not change `finisher.slashScale` per style (`arenaFinisher.ts:30-61`): the beast styles rely on 0 to skip the arc (`arenaFinisher.test.ts:85`) — fix the shared torus instead.
- Do not rebuild the line-up, `reportFallenPose`, the diagnostic attribute names or the restore list: three e2e readers and the DOM contract depend on them (`arena-fatality.mjs:24-35`).

**Rejected alternatives.** A new Blender blade-ribbon or generated slash sprite would cost an asset and a loader for what three torus numbers buy; adding a seventh light or raising exposure would blow the sand and the Wave-84 six-light lockup; a full new "struck-while-down" clip is the right long-term answer but far larger than a 0.32 s additive pulse and cannot land inside the hold without new clip plumbing; shrinking the title is seat 06's direction, not a P2 fix.

## Wave-2 task

### W2-VERDICT-CONTACT-01 — the contact beat: a tapered slash, a thin ring, round sparks, and a flinch from the fallen

- **Goal:** Make the strike frame sell the blow. Change no staging logic, no camera numbers, no prop layout, no light and no asset: (a) the slash arc becomes a translucent, tapered warm slash (Ø ≤ 1.4 m, tube ≤ 0.07 m, peak opacity 0.42), (b) the shockwave ring becomes a thin ring (band ≤ 0.30 m), (c) hit bursts / victory burst / embers use a soft sprite instead of hard squares, (d) every fallen victim gets a 0.32 s additive flinch at the strike beat while `ctrl` stays in `defeat` and `data-arena-verdict-fallen` stays `defeat`. Player-visible result: the killer's arc no longer whites out the title, and the body visibly answers the blow without being resurrected for it.
- **Files:**
  - `src/components/scene3d/combatVfx3d.ts` — `:573` slash geometry → `TorusGeometry(0.62, 0.022, 10, 48, Math.PI*0.72)`; `:718-734` store `baseOpacity = 0.42` and copy into the material (currently hard-coded 0.95); `:1448-1452` fade `baseOpacity * Math.pow(1 - p, 1.6)`, yaw `baseYaw + (-0.9 + 1.8*p)` stays (or 1.25 sweep), scale `0.85 + 0.22*p`; `:866-873` add `map: this.softPuffTexture`, `size: 0.10`; `:575` `shockwaveGeo = new THREE.RingGeometry(0.46, 0.52, 40)`; `:909-921` opacity `0.6`; `:1507-1510` fade `0.6 * Math.pow(1 - p, 1.8)`.
  - `src/components/scene3d/arenaEnvironment.ts` — `burstMaterial` `:2282-2294` and `emberMaterial` `:1952-1961`: add `map: flashTexture`; ember `size: 0.07`.
  - `src/components/scene3d/actorAnimator.ts` — private `flinch = 0`, `triggerFlinch(): void { this.flinch = 1; }`, decay in `update()` (`flinch = Math.max(0, flinch − dt/0.32)`), and in the humanoid `defeat` target block (`:1718-1738`) add `tgt.torsoRx -= 0.16*flinch; tgt.headRx -= 0.22*flinch; tgt.leftArmRz -= 0.30*flinch; tgt.rightArmRz += 0.24*flinch` (beast: small `beastLeg*Rx` shake); multiply by `motionAmp`.
  - `src/components/world3d/skinnedCastAnimation.ts` — in `SkinnedCastAnimator.update` (`:605-619`) after `this.mixer.update(dt)`, read `(this.controller as { flinchPeak?: number })`, apply the same additive pitch to the spine/chest/head and z to the upper-arm bones (cache the bone refs in the constructor; ~25 lines); expose `flinchPeak` on the controller snapshot (0..1).
  - `src/components/CombatArena3D.tsx` — call `actor.ctrl.triggerFlinch()` for every `cineVictim` at the strike beat: humiliation loop `:3962-3967`; fatality before `:4009` (do **not** touch the `getState()` guards or any `setState`); in `reportFallenPose()` (`:3702-3708`) append `data-arena-verdict-flinch` = current peak in degrees (`Math.round(flinch*180/Math.PI*0.16*10)/10`), cleared in the final restore alongside the other attrs (`:4092`).
  - `src/game/scene3dAnimation.test.ts` — new assertions on the spawned objects: slash mesh geometry params (major ≤ 0.62, tube ≤ 0.022), ring inner/outer ratio (0.46/0.52 = 0.885), hit-burst `PointsMaterial.map` non-null; `src/game/arenaFinisher.test.ts` regex at `:86` must stay green (keep call argument order).
  - `tests/e2e/arena-fatality.mjs` / `arena-humiliation.mjs` — keep every existing assertion; add the pixel + flinch gates below (a small PIL step or a Node read of the PNG is fine; `docs/screenshots` name unchanged).
- **Acceptance (implementation wave; not run here).**
  1. `npm run lint` exits 0; `./node_modules/.bin/tsx --test src/game/scene3dAnimation.test.ts src/game/arenaFinisher.test.ts` exits 0 with the new geometry/material assertions.
  2. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` and `arena-humiliation.mjs` both exit 0; the existing assertions (wind-up/defeat hold, word box ≥ 500×80, camera clearance ≥ 14° / ≥ 4°, props ids, crowd wave, restore) are unchanged.
  3. Pixel gate on the regenerated `docs/screenshots/arena-fatality-strike-live.png` (1440×900): pure white (min RGB ≥ 245, every 2nd px) **≤ 0.6 %** (baseline 3.71 %; wind-up 0.05 %); longest horizontal run with min RGB ≥ 235 in rows 250–700 **≤ 40 px** (baseline 111 px at y=350); `arena-fatality-strike-settled-live.png` pure white **≤ 0.05 %** (the arc is over by then: 0.58 s duration vs +0.85 s capture); same pure-white ceiling for both humiliation strike shots (baseline to be measured first, add it to the report).
  4. Slash still exists and expires: unit test `getActiveCount()` = 1 right after `spawnSlashArc`, 0 after 0.6 s of `update(0.05)`; `vfx_slash_arc` mesh present in the active list.
  5. Flinch gate: in both e2e runs, `data-arena-verdict-flinch` reads **0** during wind-up, **≥ 4.0** within 120 ms of the `strike` stage (poll 25 ms for 0.4 s and take the max), and **0** again once the strike camera diagnostic has settled; `data-arena-verdict-fallen` is `defeat` on every sample (no `hit`, no `idle`); the setter must be thrown away at restore (`data-arena-verdict-flinch` absent).
  6. One new capture per run at strike + 120 ms (`arena-fatality-strike-early-live.png`, `arena-humiliation-strike-early-live.png`) is checked in so a reviewer can see the flinch; do not replace the existing five shots.
  7. `data-battle-skeletal-motion` (written at `CombatArena3D.tsx:2464-2467`) stays > 0 at the strike and the restore attributes all clear (`arena-fatality.mjs:161`); no new light: the scene light count stays at the current 6.
- **Out of scope:** prop scale/parenting (AR91-05, runner-up), title layout/safe band and camera fit (AR91-06, AR91-07), crowd emissive ramp (AR91-08), any new asset or texture file, any new light, any audio change, exposure/tonemapping, the `defeat` semantics for the live bout, changing existing e2e assertions, `arenaVerdictCamera.ts` thresholds, and the `arenaFinisher.ts` style table.
- **Runner-up:** `W2-MOCK-PROPS-01` — seat the humiliation props on the body: scale 1.32/1.85/1.45/1.28/1.38 → 0.60/0.95/1.0/0.85/0.85, parent the scepter/chicken to the hand bone instead of the arm pivot, ease scale in over 0.18 s at the strike; gate: in the strike capture the scepter's handle bbox is within 24 px of the victim's hand and no prop is taller than 55 % of the standing attacker.

## Confidence

- **High** on every measured number: PIL statistics are reproducible on the checked-in PNGs; geometry is derived from the cited constants (torus scale × radius, ring ratio × maxRadius, 355 px/m at strike framing).
- **High** that AR91-02 is a dead branch in the normal bout: the wind-up sets `defeat` (`:3696-3701`), both later guards test `!== 'defeat'`, and both e2e suites assert `defeat` from wind-up to settle.
- **High** that the square particles come from missing `map`s: `spawnHitBurst`, `burstMaterial`, `emberMaterial` are the only PointsMaterials in the arena without a texture; `emitSparkBurst` with `softPuffTexture` renders round in the same frame.
- **Medium** that `TorusGeometry(0.62, 0.022, 10, 48, 0.72π)` at 0.42 opacity reads as a blade rather than a pale ring: the taper map is optional and untested; a real blade ribbon would need a separate geometry.
- **Medium** on the additive-flinch plan: it needs new per-frame bone rotation in two animators that were only read, not exercised; the legacy and skinned paths must both honor the pulse. If only the legacy path is done, the skinned heroes (the ones in the captures) will still not flinch.
- **Medium** on the ring threshold ≤ 0.30 m (arithmetic target, not rendered) and on the pure-white ≤ 0.6 % and run ≤ 40 px gates (derived from the 0.42 opacity and 0.046 m tube; not rendered).
- **Low/medium** on the AR91-06/07 fix directions: `targetRise −0.20`, `textBandFraction 0.30`, the 1.15 m fallen extent are proposed numbers, not simulated; the camera plan's clearance floors (14° / 4°) may make a top text band impossible at some spreads.
- **Unverified:**
  - no `npm test`, `npm run lint`, `npm run build` or E2E was run (read-only review); all acceptance commands were read, not executed;
  - all geometry is static arithmetic — no frame was rendered to test the proposed slash/ring/flinch look;
  - the screenshots' capture times relative to the strike beat are not logged in the images; the test waits for the stage and captures, so the "settled" shot is taken at the `+0.85 s` beat by construction (`:134`);
  - the 111 px band measure uses a min-RGB ≥ 235 threshold; the 3.71 % figure uses ≥ 245 — different thresholds, both on the same frame;
  - no Blender, GIMP, image generation or CUA was used;
  - victim/attacker identity in the captures was inferred from the title (`VALERIUS CORVUS …`) and the e2e's `data-arena-fatality-attacker/victim` attrs, not read from a DOM dump;
  - the "6 lights" budget is a code comment (`CombatArena3D.tsx:2064-2067`), not a counted scene traversal.

Only file written is this report. No app/tests/git changes.
