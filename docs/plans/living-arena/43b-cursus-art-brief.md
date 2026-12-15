# 43b · Ludi Cursus Championship — 3D & HUD Art Brief (Wave 40)

**Status:** art direction brief, task t3 of *ludi-cursus-sprint*. Documentation only — no game code is edited by this pass. Downstream: t4 implements; t5 verifies and red-teams.
**Builds on:** [43-ludi-cursus-championship.md](43-ludi-cursus-championship.md) (the data contract, copy, formulas and testids in §2–§7 of that spec are authoritative wherever this brief is silent). This brief owns the look: live-Hilarity band names, ceremony copy and staging, the exact look of the Golden Cursus prop, crowd reactions per Hilarity/Momentum tier, condition-atmosphere refinements, and every extra testid.
**Target surface:** `src/components/RaceTrack3D.tsx` (race HUD + ceremony), `src/components/raceStage.ts` (the 3D set), the Cursus block of `src/components/PolityView.tsx` (visual wrapper only), and one optional new helper module. No engine, save, or arena-file edits.

---

## 0. Ground truth — what the code gives us today

### 0.1 Files read for this brief

| File | What it is | What we reuse |
| :--- | :--- | :--- |
| `src/components/RaceTrack3D.tsx` (756 lines) | The Ludi Cursus overlay + Three.js scene: header, condition chip, crowd/Imperator lines, live odds, target picker, action/hazard/dose/sabotage/bet buttons, Official Finish card. | Renderer/scene lifecycle, `rigFor()`, `CombatVfxManager`, condition tints, resolved overlay. |
| `src/components/raceStage.ts` (323 lines) | The straight five-lane track: sand, gold rails, gates, 160-seat instanced crowd (bodies + heads), stands, Imperator box, 10 torch PointLights, dust motes. Exposes `laneZs`, `startX=-28`, `finishX=28`, `imperatorAnchor`, `crowd`, `crowdHeads`, `dust`, `update`, `dispose`. | Every new 3D decoration hangs off this group; `bannerTexture()` becomes the shared banner painter. |
| `src/components/scene3d/arenaEnvironment.ts` (2647 lines) | The Amphitheatrum set piece (`buildArenaStadium`). **This is the real arena environment.** | The established visual vocabulary: instanced raised arms, the crowd *ola* (`CROWD_WAVE_DURATION = 2.6`, band `0.16`, peak lift `0.36`, skipped under reduced motion), camera-flash Points (`CROWD_FLASH_COUNT` 24 / 12 low-fidelity), laurel-petal shower (`LAUREL_PETAL_COUNT` 140 / 48 low-fidelity, 7 s, rose + gold), `setCrowdFervor`, `triggerVictoryPulse`, `lowFidelity`/`reducedMotion` option pattern. **Borrow the patterns and constants; do not import or mount `buildArenaStadium` inside the race.** |
| `src/components/scene3d/atmosphere.ts` | `detectSoftwareWebGL()` (cached renderer-string probe), `configureCinematicRenderer`, `addDustMotes`, `shadowizeLight`, `enableFloorShadows`. | The software-WebGL gate and dust helper. `prefersReducedMotion` is exported from `actorAnimator.ts` via `scene3d/index.ts`. |
| `src/components/scene3d/combatVfx3d.ts` | `CombatVfxManager`: `spawnShockwaveRing`, `spawnHitBurst`, `spawnGroundDust`, `spawnFloatingCallout`, … | Gold finish shockwave (already used), added dust puffs, pooled "HA!" callouts. |
| `src/game/arenaHonour.ts` (405 lines) | Amphitheatrum fighter careers + **arena epithets** (`ARENA_EPITHETS`: the Crowd's Own, the Unbroken, the Veteran of the Sand, the Shamed, the Laughing-Stock, the Scarred, the Blooded). | Palette/typography precedent only. **Never reuse an arena epithet as a race byname** — the two systems are unrelated (see §8). |
| `src/game/raceEngine.ts`, `src/game/types.ts`, `src/components/PolityView.tsx` racing panel, `src/App.tsx` race mount | Existing condition copy (`RACE_CONDITIONS`), byname ladder (`raceBynameFor`: the Course Regular / the Laurel Chaser / the Unbroken / the Course Tyrant), entrant `colors`, panel styling tokens. | Baseline hooks. |

**Missing file note:** `src/components/arenaStage.ts` does **not** exist — it is a retired file asserted absent by `src/game/redTeamOverhaul.test.ts` (line 317). The arena set-piece primitives the task meant live in `scene3d/arenaEnvironment.ts` + `scene3d/atmosphere.ts` (read above). Nothing from the retired arena stage is referenced in this brief.

### 0.2 Facts that shape the art direction

1. **The crowd is two draw calls.** `raceStage` seats 160 spectators as two `InstancedMesh`es (bodies, heads) in 4 rows × 20 columns per side, with a `laugh` flag on every 7th seat. Adding a third instanced mesh (raised arms, a tapered cylinder) buys the whole emotional range for +1 draw call.
2. **The lighting budget is already spent.** `buildRaceStage` adds a hemisphere, three directionals, the box SpotLight and **ten** torch `PointLight`s (15 lights). `RaceTrack3D` then adds a 16th light for `night`/`heat`/`mud`. `RaceTrack3D` always creates `WebGLRenderer({ antialias: true })` and `configureCinematicRenderer(renderer, { exposure: 1.1 })` (shadow map on, pixel ratio up to 2), with `shadowizeLight(key, { size: 1024 })` on the stage key. The Championship additions must add **zero new lights** and must introduce a software-WebGL quality gate (§10).
3. **Finish framing gap (verified by reading the code, not a runtime test).** During the race the camera eases to about `x = -2.1`, `z = 21`, looking at `x = -3.36`. On `resolved` the camera is no longer touched, while rigs snap to `x = finishX + 1.2 + rank * 1.35` = **29.2 … 34.6`, far outside that frustum. The gold shockwave and hit bursts spawned for the winner at `stage.finishX + 2 + c * 1.5` also fire off-camera. The new `FINISH_CAM` / `CEREMONY_CAM` (§7.2) fix this and are the foundation of every ceremony beat.
4. **`phase` inside the render effect is a stale closure.** The render loop is created in a `useEffect(..., [])`, so `phase` there is always `'racing'`; the resolved branch calls `setPhase('results')` every frame (React bails out on the same value). Ceremony animation state must therefore live in refs/timestamps inside the loop (or a separate effect keyed on `race.status`), never in that captured `phase`.
5. **The race clock is wall-clock** (`performance.now()`), deliberately independent of frame rate. Nothing in this brief may delay resolution or stretch the 10-second race — ceremony only starts after `race.status === 'resolved'`.
6. **The overlay re-mounts per race only if keyed.** `App.tsx` renders `<RaceTrack3D race={campaign.lastRace} … />` with no `key`. Add `key={campaign.lastRace.id}` so a new round always rebuilds the scene with the new condition and banner (§11).

---

## 1. Art direction — "the mob's laurel"

The Championship is the moment the Cursus stops being a sideshow and starts behaving like a *ludus* with a season. The look should feel like a late-Republic festival placard bolted onto the existing cyber-Roman track: **oxblood cloth, gilded bronze, bone-cream type, and a crowd that is visibly a single animal.**

**Three principles**

1. **Two fires, two colours.** *Live Hilarity* is the laugh: lilac → rose (it already matches the Humiliate button `#B778D6` and the laurel/lilac accents). *Crowd Momentum* is the roar: steel-blue → amber → ember → white-hot. Never give the two meters the same gradient or the same glyph — Hilarity carries a small theatre-mask / laugh-tick motif, Momentum carries a three-tongue flame / laurel-wave motif. They sit side by side in the HUD and must be readable at a glance on a 360 px-high canvas.
2. **The house colour runs through the ceremony.** Every Championship banner, podium rail and the champion's nameplate picks up the house champion's `entrant.colors.bardingColor` (fallback `#D4A44A`, sanitise to `0xRRGGBB` and clamp luminance with `.getHSL` if too dark). The player should see *their* racer's colours on the cloth. Rival champions bring their own colour to their own ceremony.
3. **Ceremony is typography and restraint, not more triangles.** The DOM overlay does the storytelling (headlines, laurel dividers, podium columns, purses). The 3D scene does three unforgettable things: a framed podium, a spinning gilded wheel wreathed in laurel, and a shower of petals over a roaring crowd. Everything else is a small, instanced garnish.

### 1.1 Palette tokens

| Token | Hex | Use |
| :--- | :--- | :--- |
| `--cursus-gold` | `#D4A44A` | Primary gold: borders, titles, trophy, champion accents. (Same gold as the existing CTA/purse text.) |
| `--cursus-cream` | `#F5DBA0` | Display headings, numerals at rest. |
| `--cursus-paper` | `#EAE1D0` | Body copy in ceremony cards. |
| `--cursus-ink` | `#0B0A0C` | Card fill at 94% (`bg-[#0B0A0C]/94`). |
| `--cursus-panel` | `#15121A` | Inner tiles, bar tracks. |
| `--cursus-hairline` | `#3B322B` | 1 px dividers; `#6E5327` for the outer Championship border. |
| `--cursus-oxblood` | `#8C2F36` | Banner cloth, ceremony ribbon, house rails. |
| `--cursus-oxblood-deep` | `#430A12` | Banner cloth bottom stop. |
| `--cursus-lilac` | `#E6C7F5` | **Byname italics**, Hilarity glow, Loudest Laugh. |
| `--cursus-rose` | `#F08E8E` | Hilarity peak (Hysterical), cruelty accents. |
| `--cursus-teal` | `#3EE8D2` / `#7CE0C9` | Reward/money figures, Imperator-tech line, "live" overlines. |
| `--cursus-dim` | `#8B7B63` | Meta text, DNF, inactive. |
| Hilarity ramp | `#7A5FA8 → #B778D6 → #E6C7F5 → #F08E8E` | Meter fill from 0 → 100, band words per §3. |
| Momentum — Cold | `#7FA6C9` | 0–24 |
| Momentum — Warming | `#D4A44A` | 25–49 |
| Momentum — Roaring | `#E8703A` | 50–74 |
| Momentum — Frenzied | `#FFF1C2` (body) + `#F08E8E` outer glow | 75–100 |

**Typography:** reuse the existing `font-display` (headings, numerals in ceremony, button labels) and `font-mono-num` (HUD micro-copy, stats, testid-bearing lines). Bynames are **italic `font-display`** in lilac — the same treatment already given to `race.winnerByname` in the Official Finish card (`italic text-[#E6C7F5]`). Titles are **small-caps tracking-widest gold** with a tiny inline wheel glyph. No new fonts, no emoji (headless Linux fonts render them inconsistently and they read as chat, not Rome): every glyph is an inline SVG or a CSS shape.

### 1.2 Motifs and what they mean

- **Laurel** — a victor's crown, drawn as two open arcs of leaves meeting at the bottom (not a closed ring). Used on dividers, the trophy wreath, the title chip.
- **The Golden Cursus** — per spec §2.7, *a gilded chariot wheel wreathed in laurel*. Eight spokes, thick rim, hub, two laurel arcs with leaves around its lower half. This is the trophy glyph in the panel and the 3D prop on the podium.
- **Rostra steps** — the podium (2nd | 1st | 3rd, centre highest). Gold-capped dark stone, three steps.
- **Oxblood standard** — cloth banner with gold trim. The arena already uses blood-red banners with a gilded laurel ring (see `drawBannerTexture` in `arenaEnvironment.ts`); the track's cloth banners should share that DNA at smaller canvas sizes (§5).
- **Wax seal** — for abandoned/forfeit honours and the withdrawn state: a broken wax disc in muted rose; no gold.

---

## 2. HUD architecture (`RaceTrack3D.tsx`, running race)

All new HUD is plain DOM over the canvas, inside the existing `relative flex-1 min-h-[360px]` stage container, above `<CinematicOverlay intensity={0.5} />`. Existing blocks (title/condition/crowd stack, odds strip, target picker, action rows, bets, footer) keep their order, testids and labels.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ HEADER  Ludi Cursus — the Beast & Household Race        OFFICIAL RESULT      │
│         IMPERATOR PRESENT · WAGER 50 DA · PURSE 300 DA                       │
├──────────────────────────────────────────────────────────────────────────────┤
│ ┌─ SERIES PLAQUE (top-left, only when race.cursus) ─┐   ┌─ TOP-CENTRE STACK ─┐│
│ │ CURSUS CHAMPIONSHIP · SERIES 1                    │   │ title · lane line   ││
│ │ [I ●]──[II ○]──[III ○]   Round 1 of 3 · The Trial │   │ CONDITION — effect  ││
│ │ race-cursus-round (spec text)                     │   │ [Applause ×1.25]    ││
│ │ MOMENTUM 34 · WARMING  ▮▮▮▯▯  +1 Spd +1 Com       │   │ HILARITY 8/100 ◉ TITTERING ││
│ └────────────────────────────────────────────────────┘   │ ▓▓░░░░░░░░░░░░░░  +8 ││
│                                                           │ crowdLine / Imper.  ││
│                                                           │ crowdChant          ││
│                                                           └────────────────────┘│
│                              (canvas + CinematicOverlay)                      │
│ ┌─ LIVE CONTROLS (bottom, existing) ────────────────────────────────────────┐ │
│ │ odds · target · actions (boost pips) · hazards · doses · sabotage · bets  │ │
│ └────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Sizing discipline.** The top stack currently sits at `top-3 left-1/2 -translate-x-1/2 max-w-3xl px-4`. Keep the series plaque *inside* that top-centre stack (as the first row) rather than as a free-floating corner panel — the canvas is only `min-h-[360px]` and the bottom controls can take 40% of it. One column, no overlap, no media queries required. On `sm+` the plaque lays out as three inline groups (series + stepper | round line | momentum pill); below `sm` it wraps to two lines.

### 2.1 Series plaque — `race-cursus-banner` (when `race.cursus` exists)

- Container: `data-testid="race-cursus-banner"`, `data-series={n}`, `data-round={1|2|3}`. Styling: `rounded border border-[#6E5327] bg-[linear-gradient(90deg,rgba(140,47,54,0.42),rgba(11,10,12,0.88)_46%)] px-3 py-1.5` plus a 2 px house-colour rail on the left edge (`border-l-[3px]`, colour = house colour / gold fallback).
- Overline: `CURSUS CHAMPIONSHIP · SERIES {n}` — `font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#C89B54]`.
- **Round stepper** `race-cursus-steps`: three nodes in a row joined by a 1 px gold line. Each node: a 16 px roundel labelled `I` / `II` / `III` (Roman numerals, `font-display text-[9px]`). States: completed → filled gold roundel + ink numeral + small check stroke; current → gold ring with a soft pulse (`box-shadow: 0 0 0 3px rgba(212,164,74,0.18)`; no pulse under reduced motion); future → `border-[#3B322B] text-[#6B6258]`. Under each node, the round name in `text-[8px]` (`Trial` / `Ordeal` / `Crown`) and the condition name in `text-[8px] text-[#8B7B63]`. Node testids `race-cursus-step-1/2/3` with `data-state="done|current|upcoming"`.
- Spec line: `<div data-testid="race-cursus-round" className="font-mono-num text-[10px] text-[#C6BAA6]">Cursus Championship · Round {round} of 3 — {roundName}</div>` — exact spec text (§7), roundName from `CURSUS_ROUNDS[round-1].name`.
- **Momentum pill** `race-cursus-momentum` (only in-race, from `championship.momentum` when `phase === 'active'`): `MOMENTUM {m} · {Tier}` + inline 4-segment bar (5 px tall, segments split at 25/50/75, fill width `m%`, colour from the tier palette, 220 ms width transition) + boon (`+{s} Speed, +{c} Comedy` or `no favour`). `data-momentum={m}` `data-tier={cold|warming|roaring|frenzied}`. This is extra information the spec permits via §4.4 hooks; it never replaces the panel's `cursus-momentum`.

### 2.2 The Laughter Ledger — `race-hilarity` (whenever `race.hilarity !== undefined`)

The spec requires `data-testid="race-hilarity"` to show `Hilarity {hilarity}/100` with a bar and the current band word. Layout, inside the top-centre stack directly under the condition line:

```
┌─ LAUGHTER LEDGER ──────────────────────────────────────────────┐
│ Hilarity 8/100 · Stony                          +8             │
│ ▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │
│ 0                Tittering ↑ at 25        Howling ↑ at 50        Hysterical ↑ at 75 │
└────────────────────────────────────────────────────────────────┘
```

- Root: `data-testid="race-hilarity"` `role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={hilarity}` `data-hilarity={hilarity}` `data-hilarity-band={band.id}`; classes `rounded border border-[#3B322B] bg-[#0B0A0C]/85 px-3 py-1.5`.
- **Text must contain the exact contiguous string `Hilarity {hilarity}/100`** in one span (so regex `/Hilarity\s+0\/100/` matches), followed by ` · ` and the band word in a child span `data-testid="race-hilarity-band"` coloured by band. Clamp display to integer 0–100.
- Bar `data-testid="race-hilarity-bar"`: track `h-2 rounded-full bg-[#15121A] border border-[#3B322B] overflow-hidden relative`; fill `height:100%; width:{clamp(n,0,100)}%; background: linear-gradient(90deg,#7A5FA8 0%,#B778D6 35%,#E6C7F5 68%,#F08E8E 100%); transition: width 220ms ease-out`. Put quarter tick marks as three `aria-hidden` 1 px spans at 25/50/75% on top of the track. Under Hysterical add `box-shadow: 0 0 10px rgba(240,142,142,0.45)` on the fill.
- **Delta floater** `data-testid="race-hilarity-delta"`: rendered from `race.interventions.length` changes only (not a timer loop). `prev = (race.hilarity ?? 0) - gain` is not derivable from props, so keep a `useRef` of the previous hilarity and previous intervention count in React: when `interventions.length` increases, `delta = newHilarity - prevHilarity`; key the floater by `interventions.length` so CSS restarts. Text `+{delta}` (gain) or `−{abs}` (U+2212 mercy); `aria-live="polite"` on a visually-hidden text node only, not on the animated span. Position: right end of the ledger header. Animation: `@keyframes cursus-delta { 0% {opacity:0; transform: translateY(4px)} 15% {opacity:1} 100% {opacity:0; transform: translateY(-12px)} }` 1.1 s ease-out forwards. Reduced motion: no transform, hold visible 1.1 s. If the new value is clamped at 100, still print the *actual* delta (`new − prev`), so a +18 into 100 from 90 shows `+10`.
- **Band-change pulse**: when `band.id` changes upward, add a one-shot 400 ms ring (`outline`/box-shadow) on the ledger; downward change gets no effect. Keyed by band id.
- **At the cap**: if `hilarity >= 100`, append a tiny `aria-hidden` 6-point star-burst glyph in the header and set `data-hilarity-max="true"`; no extra testid needed.
- Open races (no `race.cursus`): the ledger still renders whenever `race.hilarity !== undefined`, exactly as above, with no series plaque and no momentum pill.

### 2.3 Condition line + boost pips

- Keep the existing condition line text `{conditionDef.name} — {conditionDef.effect}` untouched in its own span, and append a chip `data-testid="race-condition-bonus"` (`rounded-full border px-1.5 py-px text-[9px] font-mono-num`) with the active hilarity multiplier from the spec's §4.1 table:

| `race.condition` | Chip text | Chip colour |
| :--- | :--- | :--- |
| `clear` | `No hilarity bonus` | `#8B7B63` / border `#3B322B` |
| `mud` | `Applause ×1.25` | `#E6C7F5` / border `#B778D6` |
| `heat` | `Cruelty ×1.25` | `#F08E8E` / border `#8C2F36` |
| `night` | `Schemes ×1.5` | `#8FD3FF` / border `#3A5F8C` |

- **Boost pips on action buttons** (pure presentation, derived from the same static table — do not touch engine code): while a condition multiplies an action, prefix a small gold `▴` inside an `aria-hidden` span (or a 1.5 px top border highlight) and set `data-hilarity-boosted="true"` plus `title="Boosted ×1.25 by {condition name}"`. Categories per spec §3.2/§4.1: **mud** → every applause-class act (Beat, Humiliate, Enter Track, Decapitate, Familicide, and every hazard button); **heat** → Decapitate, Familicide and every hazard button (cruelty acts); **night** → the four Dose and three Sabotage buttons (schemes). Mercy buttons never get a pip. Keep button labels and onClick identical; the pip is a child, not a text prefix in the button's text node.

### 2.4 Byname strip — `race-byname-strip`

Directly beneath the title/lane line: a single `font-mono-num text-[10px]` row:
- `{houseChampionName}` in cream + (`· ` + byname in italic lilac if the house champion's career has one) + title chip if `cursusTitles > 0`: `Cursus Champion ×{N}` in gold small-caps with a 10 px wheel glyph.
- If no byname exists yet: show `Unproven` in `#8B7B63` (matches the panel's existing fallback) — no fake epithets.
- When `championship.phase === 'active'`, the house champion is `championship.championKey`; otherwise use `race.playerKey`. During a rival-champion final, the strip names the winner with their standing name (rivals have no career byname).

### 2.5 Existing HUD copy kept verbatim

Do not rename or re-wrap these existing strings: header title, `IMPERATOR PRESENT/ABSENT · WAGER … · PURSE …`, `RACING · {timeLeft}s` / `PHOTO FINISH` / `OFFICIAL RESULT`, the odds/target/actions/hazards/doses/sabotage/bets labels, the title/lane line, `{conditionDef.name} — {conditionDef.effect}`, `crowdLine`, `imperatorLine`, `crowdChant`, the Official Finish card and `Return to the Arena` button. The only text edits in existing blocks are the *additions* above.

---

## 3. Live Hilarity bands (t3 owns the names)

Live Hilarity is per-race, 0–100, starts at 0. **Thresholds and ids are not ours to invent:** the t2 brief (43a, R8) fixes four bands at 25/50/75 via `CURSUS_HILARITY_BANDS` / `cursusHilarityBand` (`cursusChampionship.ts`). The art layer keeps those thresholds and band ids and only restyles the *display words* — **Stony / Tittering / Howling / Hysterical** instead of Cold/Chuckling/Roaring/Hysterical — so live Hilarity never shares a word with the Momentum tiers (Cold/Warming/Roaring/Frenzied). If R8 ships with different ids, map by band index 0..3; the labels, colours and energy adds below stay.

| Band index | Engine id (t2 default) | Range | Display word | Colour | Crowd energy add | In-race meaning |
| :---: | :--- | :---: | :--- | :--- | :---: | :--- |
| 0 | `cold` | 0–24 | **Stony** | `#A39887` | +0.00 | The mob is watching, arms folded. Baseline bob only; laughs are individual ripples. |
| 1 | `chuckling` | 25–49 | **Tittering** | `#B778D6` | +0.08 | Scattered applause; a fifth of the stands has a fist up; the crowd begins to rock together. |
| 2 | `roaring` | 50–74 | **Howling** | `#E6C7F5` | +0.14 | Long ripples, arms in waves, the first ola can break at 50; flashes fatten. |
| 3 | `hysterical` | 75–100 | **Hysterical** | `#F08E8E` | +0.18 | The stands are a single heaving animal; arms everywhere; every applause act re-triggers the ripple; the bar glows. |

Examples: `Hilarity 0/100 · Stony`; after one clear-track Humiliate, `Hilarity 8/100 · Stony` with `+8`; after Enter Track → `Hilarity 18/100 · Stony` with `+10`; a second Humiliate and a Beat push past 25 → `Tittering`. (Momentum tier naming stays exactly the spec's: Cold 0–24, Warming 25–49, Roaring 50–74, Frenzied 75–100.)

**Coordination with 43a (t2).** t2's `cursusCrowdReaction(race)` / `cursusHilarityBand(value)` own the band word's *source data* and any crowd-line copy for the existing `crowdLine` slot; this brief owns how the band looks: `race-hilarity-band` displays the restyled word for the band the helper returns, the bar uses the ramp above, and the 3D crowd uses the band index for the energy add. Where t2 adds HUD rows (boo line, throne ledger, hazard preview, overdose risk, tavern forecast), they slot into the same top-centre stack as separate `font-mono-num` lines under the Laughter Ledger in the order the 43a brief specifies — they never replace the `race-hilarity` root or its required `Hilarity {n}/100` text. If R8 is dropped from the build, inline the same four thresholds in `raceArt.ts` (finite-safe: `NaN`/negative → band 0, `>100` → band 3).

---

## 4. Crowd wave & laughter reactions (`raceStage.ts`)

The goal: the crowd in the race reads as the same mob as the Amphitheatrum crowd, with the same grammar (instanced bodies, heads, raised arms, an *ola* that rolls down the stands, a few laughs) at a fraction of the cost. Everything below is driven by one scalar **energy** (0–1) plus two short-lived pulses.

### 4.1 Energy formula (pure, exported for tests)

```ts
// raceStage.ts — pure, finite-safe, no THREE types
export function raceCrowdEnergy(hilarity: number, momentum: number, reducedMotion = false): number {
  const h = Number.isFinite(hilarity) ? Math.min(100, Math.max(0, hilarity)) : 0;
  const m = Number.isFinite(momentum) ? Math.min(100, Math.max(0, momentum)) : 0;
  const base = 0.12 + 0.50 * (m / 100) + 0.30 * (h / 100); // 0.12 … 0.92
  const e = Math.min(1, base + hilarityBandAdd(h)); // band add from §3 (0, .08, .14, .18)
  return reducedMotion ? Math.min(0.35, 0.18 + e * 0.2) : e;
}
```

`momentum` is `championship.momentum` for an active Championship, `lastResult.momentumAfter ?? 0` after a final, and `0` for open races. A fresh house (momentum 20, hilarity 0) sits at ≈ 0.22 — **Cold but not dead**: gentle sway, a few arms, the occasional flash. A Frenzied house at Hysterical reaches 1.0. `RaceTrack3D` holds the target in a ref (`moodRef.current = { energy, hilarity }`) and `stage.update` eases its internal `energy` toward the target at `1 − exp(−2.2·dt)` so a big act produces a visible swell rather than a pop.

### 4.2 Crowd upgrade in `buildRaceStage` (same builder, +1 draw call)

- **Seats.** Keep 160 seats full-fidelity. Add per-seat `u = (x − startX) / (finishX − startX)` (0 at the carceres, 1 at the finish), `side ∈ {−1, 1}` and `armRank = ((i * 2654435761) >>> 0) % 1000` at build time. On low-fidelity, seat **104** spectators (13 per row × 4 rows × 2 sides; adjust spacing to `x = −27 + col * 4.15`) to shorten the per-frame matrix loop by a third. Lanes and `laneZs` are untouched.
- **Raised arms.** New `crowdArms: THREE.InstancedMesh` — a tapered `CylinderGeometry(0.045, 0.07, 0.62, 5)` translated `+0.31` in Y so it pivots at the shoulder, sharing `crowd`'s body material and per-instance cloth colours lifted slightly (`.offsetHSL(0, 0, 0.09)`), `instanceMatrix.setUsage(DynamicDrawUsage)`, `frustumCulled = false`. Expose it on `RaceStage` next to `crowd` and `crowdHeads`. A seat's arm is raised when `armRank < Math.floor(energy * 820)` (so at 0.22 about 18% of the mob has a fist up; at 0.9, 74%) or when it sits inside a ripple/ola band (then scaled to full). Idle arms are zero-scaled exactly as in `arenaEnvironment.ts` lines 2299–2319 (skip the matrix write? No — keeping the hidden matrix stable and only rewriting on change is enough; write all three `instanceMatrix.needsUpdate = true` at the end of the crowd loop).
- **Bob.** `bobAmp = 0.035 + 0.115 * energy` (reducedMotion × 0.35), `bobSpeed = 2.0 + 4.4 * energy` (reducedMotion × 0.45). At Tittering and above, add a shared side-to-side rock: body yaw sway `sin(elapsed * 1.6 + b.phase * 0.5) * 0.22 * energy` and head roll — this reads as a crowd leaning together, distinct from the old independent laugh bob. Remove the hard-coded every-7th-seat `laugh` jump; replace it with the arm/energy system.
- **Crowd flashes** (P2, optional): a single `THREE.Points` cloud of 18 (full) / 8 (low) additive sprites at deterministic seat positions, brightness `crowdFlashIntensity(elapsed * (0.9 + 1.4*energy) + offset_i, energy, reducedMotion)` borrowing the pure helper from `arenaEnvironment.ts` (import it: `export function crowdFlashIntensity` is already exported there; importing the pure function does not mount the stadium). White-gold specks, size 0.22, depthWrite false. Under reduced motion skip entirely.

### 4.3 Straight-stand *ola* and laugh ripple

| Pulse | Trigger | Duration | Band & travel | Peak lift | Arms | Reduced motion |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| **Ola** (`triggerCrowdWave`) | Once at the start of a Championship round (after a 0.4 s beat), when Hilarity first crosses into **Howling**, and on a house-champion final celebration. Never more than one active; a new call restarts the lap. | `2.6 s` (same as the arena) | Head runs `u = 0 → 1` (carceres → finish); band half-width `0.20` in `u`; envelope `sin(π · progress)`. Far-side stand (`side = −1`) lags by `0.06 s` for parallax. | `0.34` world units at the crest (`0.36` in the arena; the straight stand rows are slightly lower). | Every seat in the band raises its arm, scaled by band² × envelope. | **Skipped** (no lift, no arm wave), exactly like `arenaEnvironment.triggerCrowdWave`. |
| **Laugh ripple** (`triggerLaughRipple(strength)`) | `RaceTrack3D` calls it when an intervention raises Hilarity: applause/scheme gain ≥ 4 → strength `clamp(gain / 18, 0.25, 1)`; a mercy act (delta < 0) triggers nothing (the crowd settles; optionally energy eases down naturally). Not called for refused actions (the HUD only sees accepted state changes). | `1.5 s` | Starts at the target's lane `u` and spreads both ways: band half-width `0.34`; strength scales lift. | `0.20 × strength` | Band arms up; heads tilt back (`rotation.x = −0.22 × band²`) and bob speed ×1.25 inside the band — the visual "laugh". | No lift/tilt; energy target still moves so the steady bob is marginally livelier. |

Implementation notes:
- Store `olaStart = -100`, `rippleStart = -100`, `rippleU = 0.5`, `rippleStrength = 0`. A second ripple within 0.25 s replaces the first if stronger. No queues, no arrays allocated in `update`.
- `update(dt, elapsed)` uses `elapsed` (already wall-clock seconds since mount) to evaluate both pulses: `k = (elapsed − start) / duration`; skip the maths when `k ≥ 1`.
- The existing `laugh` flag is no longer needed in `bases`; keep the `{x, y, z, phase}` fields and add `u, side, armRank`.
- **Banner whip:** reuse `pulse`-style decay: `whip = max(0, 1 − (elapsed − whipAt) / 0.9)`; banner planes in §5 sway with an extra `whip * 0.2` radians. Triggered by the ola and by the final.
- **Ground dust / petal sweep on ola:** none extra; the dust motes already drift.

### 4.4 Laughter callouts (P2, pooled via VFX)

On an applause/scheme gain ≥ 6, at most one per intervention and never on low-fidelity, call `vfx.spawnFloatingCallout({ position: [stage.startX + u * 56, 2.4 + rowY, side * 12.5], text, color: '#E6C7F5', duration: 0.9, riseDistance: 0.7, scale: 0.85 })` where `u` is the target rig's normalised x and `side` is the nearer stand; `text` cycles deterministically from `['HA!', 'HA HA!', 'OH!', 'HOH!']` using `interventions.length % 4` (no `Math.random` at call time). This is the only new VFX usage; `CombatVfxManager` is already in the scene and capped.

---

## 5. Series banners & in-world dressing

### 5.1 Refactor the banner painter

`bannerTexture(label, sub)` in `raceStage.ts` (512×160 canvas, ink fill, 10 px gold frame, bold 62 px serif label, 22 px cyan sub) becomes:

```ts
function bannerTexture(label: string, sub: string, opts: { trim?: string; motif?: 'laurel' | 'wheel' | 'broken' | 'none'; subColor?: string } = {}): THREE.CanvasTexture
```

- Open races keep the exact existing calls (`FINIS` / `LUDI CURSUS`, `CARCERES` / `FIVE LANES · ONE FINISH`) and therefore the exact existing look.
- `trim` paints a 10 px inner ribbon band in the house colour where the gold frame sits; `motif` draws a small line-art wheel or laurel in the top corners at 28 px; `broken` draws two separated arcs for the no-contest/withdrawn state. Text stays ≤ 7 characters for the label, ≤ 34 for the sub-line so nothing clips at 512 px.
- All banner copy is **numeric/enum only** (series, round, round name, condition name). Never paint an entrant name on a 512×160 cloth — overflow and injection both handled by simply not doing it.

### 5.2 Championship banner set (built per mount in `buildRaceStage` when `opts.cursus` is present)

| Plane | Size / position (existing posts) | Label / sub | Notes |
| :--- | :--- | :--- | :--- |
| Finish banner (existing) | `11 × 3.4` at `(finishX, 4.6, 0)` | `FINIS` / `SERIES {n} · ROUND {r} OF 3` | Gold frame replaced with house-colour trim; small wheel motif top-centre. |
| Start banner (existing) | `10 × 3.1` at `(startX, 4.5, 0)` | `CARCERES` / `ROUND {r} · {ROUND NAME}` | Sub-line in cream instead of cyan when Championship. |
| Round pips (new, full-fidelity only) | three `CircleGeometry(0.16, 12)` gold discs in a row at `(startX, 6.45, −1.2 / 0 / 1.2)` facing the camera | — | One tiny `InstancedMesh` of 3 (1 draw call); filled gold = completed, ring only = current, dim = future. Reads from the driver's seat as the "series tally". Hidden on low-fidelity. |
| Stand standards (new, P2) | 4 cloth planes `1.5 × 3.2` hung on the top rail of the stands at `x = −18, −6, 6, 18`, alternating `z = ±11.9`, top at `y = 5.6` | one shared `256 × 448` canvas: oxblood cloth, gold trim, laurel ring, big round numeral `I/II/III`, sub `S{n}` | One `InstancedMesh` (4 instances, shared material) = **1 draw call**; sway from the top edge (`rotation.x = sway`), amplitude `(0.035 + 0.05·energy) + whip·0.2`. Textures drawn once at mount. Skip on low-fidelity. |

Plane orientation: the two gate banners are currently readable from the camera side only if their front faces +z (planes are single-sided by default); keep that and verify in the SwiftShader capture. New canvas textures on the full path: **three** for banners (finish and start get their own 512×160 canvas; standards one 256×448) plus the puddle alpha (mud only) and the nameplate (DOM-sprite), i.e. at most five, four of them only in specific conditions; all SRGB, `anisotropy = 1`, disposed in `stage.dispose()` along with the existing material-map disposal loop (the loop already disposes `textured.map`).

### 5.3 DOM series ribbon (PolityView, active state)

Above the active header inside `cursus-championship`: a 100%-wide ribbon `data-testid="cursus-series-ribbon"` styled like the in-race plaque (oxblood→ink gradient, gold hairline, left house-colour rail): overline `THE GOLDEN CURSUS`, big display `Series {series}` (`font-display text-2xl text-[#F5DBA0]`), right-aligned `Round {round} of 3 — {roundName}`, and the three-node stepper from §2.1 (shared component).

---

## 6. Condition-atmosphere refinements

The spec fixes the mechanical effects; this brief upgrades how the three existing tints read and adds the Championship's **hilarity lead** to the HUD. Today the condition block in `RaceTrack3D` (lines 122–135) adds a new light on top of the stage; the refactor moves all condition art into `buildRaceStage(scene, { condition, … })` so the base lights can be re-balanced instead of stacked (critical on software WebGL, where every extra light is per-fragment cost across every pixel).

| Condition | Mood word | Scene background / fog | Light balance (full-fidelity) | New cheap set dressing (draw calls) | Particles (`addDustMotes` params) | HUD chip & tint |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Clear Skies** `clear` | Wax-bright afternoon, bone and gold | bg `#080a12`, fog `#080a12` 22→55 (unchanged) | unchanged (hemi 0xffe6c4/0x17111a 1.05, key 2.7, fill 0.85, rim 1.2) | none — the honest baseline | 360 / 180 low · `0xffd8a0` · size 0.045 · opacity 0.45 (unchanged) | `No hilarity bonus` · gold `#D4A44A` |
| **Churned Mud** `mud` | Grey-brown bog, low flat light, slick highlights | bg `#0c0a08`, fog `#0c0a08` 16→46 (unchanged) | hemi `0x6b5a3a`/`0x080604` at **0.9** (covers the sky; replaces the extra hemisphere); key 1.9 warm-neutral `0xffe2b8`; fill 0.5; rim 0.7; torches unchanged | Track material tinted `color.setHex(0x9a8a74)` (multiplies the sand map darker/greyer). **Puddle scrim:** one `PlaneGeometry(72, 26)` overlay at `y = 0.062` with a 256×128 alpha canvas (deterministic streaks + 5 puddle blobs), `MeshBasicMaterial({ transparent, opacity: 0.5, depthWrite: false })`, `renderOrder = 1` → 1 draw call. On an applause act, `vfx.spawnGroundDust({ position: [target.x, 0.05, target.z], radius: 0.9 })` (already pooled). | 150 / 70 low · `0xa8957a` · size 0.055 · opacity 0.5 · height 5 | `Applause ×1.25` · lilac border `#B778D6`; top stack border tint `#4A3B33` |
| **Imperial Heat** `heat` | Baked ochre, orange haze, white-hot sand glare | bg `#1a0d08`, fog `#1a0d08` 20→52 (unchanged) | hemi `0xffd6a0`/`0x1a0e08` at 1.1; key 2.9 `0xfff0cc`; rim 1.5 `0xff6a3a`; **no extra point light on low-fidelity** (tone-mapping exposure 1.16 carries the heat); on full-fidelity keep one `PointLight(0xffa050, 12, 40, 2)` as today | **Sun glare plane:** one `PlaneGeometry(36, 11)` of `MeshBasicMaterial({ color: 0xff6a2a, transparent, opacity: 0.12, blending: AdditiveBlending, depthWrite: false, fog: false })` at `(0, 13, −36)` → 1 draw call. **CSS heat haze** (DOM, not 3D): `race-heat-haze`, an `aria-hidden pointer-events-none absolute inset-0` layer with two `repeating-linear-gradient` bands (3px / 7px, rgba(255,170,100,0.05)) animated `translateY(0 → 7px)` over 1.5 s linear infinite; `hidden` under `motion-reduce` and on low-fidelity (1 compositor layer, no WebGL cost). | 130 / 56 low · `0xffb070` · size 0.04 · opacity 0.55 · height 5 | `Cruelty ×1.25` · rose border `#8C2F36`; HUD chip warm `#FFD0A4` |
| **Eclipse Night** `night` | Cold indigo, cyan blade-light, a hard moon | bg `#050918`, fog `#050918` 22→55 (unchanged) | hemi `0x4060a0`/`0x05060a` at **0.62**; key 1.45 cold `0xcfd8ff`; fill 0.9 cyan `0x5fe3d2`; rim 0.9; **torches recoloured** `0x7f9cff` at 3.6 instead of amber 6.5 (cool pools, cheaper than added lights) | **Moon disc:** one `CircleGeometry(6.5, 24)` `MeshBasicMaterial({ color: 0xbfd8ff, fog: false })` at `(−30, 19, −40)` facing the camera + one `TorusGeometry(7.3, 0.07, 4, 28)` cyan `0x3EE8D2` at 0.35 additive → 2 draw calls. **Stars:** one `Points` of 48 vertices (spread 56, y 16–34, z −44…−28), `PointsMaterial({ color: 0xcfe2ff, size: 0.32, sizeAttenuation: true, transparent, opacity: 0.7, depthWrite: false, blending: Additive })` → 1 draw call. Skip stars on low-fidelity. | 120 / 50 low · `0x8fb8ff` · size 0.04 · opacity 0.42 · height 6 | `Schemes ×1.5` · steel-blue border `#3A5F8C`; HUD chip `#8FD3FF` |

**Delivery:** `buildRaceStage(scene, opts)` receives `condition`, `lowFidelity`, `reducedMotion`, `cursus`. It applies the table itself; the condition block in `RaceTrack3D` (lines 122–135) is removed, and the post-build `scene.background`/`scene.fog` assignments move into the builder (the builder needs the scene anyway for `Points`/`PointsMaterial`). Conditions only change between rounds (each round is a fresh mount via `key`), so no runtime cross-fade is required.

**Art direction notes.** Clear should feel like the existing race. Mud should make the sand look *heavy* — lower saturation, lower key, visible wet streaks, the dust turning grey and clumpy. Heat is about glare and shimmer: the orange additive plane sits behind the finish gate so the sand looks blown-out toward the line, while the CSS haze overlays the whole viewport very faintly. Night is the strongest silhouette: cool key against the indigo, one hard moon, cyan rim on the rails, cold torch pools — and the Imperator's existing cyan holo ring suddenly reads as part of the sky. "Hilarity lead" chips give the player the mechanical hint (which act family pays this track) without touching any engine number.

---

## 7. Ceremony — round card, final tableau, podium & the Golden Cursus

### 7.1 When each ceremony shows

Let `last = championship?.lastResult ?? null`. The overlay becomes a **Cursus ceremony** only when all are true: `race.status === 'resolved'`, `race.cursus` exists, and `last` matches it (`last.series === race.cursus.series && last.round === race.cursus.round`). Otherwise the existing **Official Finish** card renders unchanged (open races, or a corrupt/mismatched result per spec edge case 13).

| Match | Ceremony | 3D staging |
| :--- | :--- | :--- |
| `last.kind === 'round'` | **Round card** (compact) | `FINISH_CAM` pull-back; no podium, no petals. If the house won the round, a single gold shockwave at the winner. |
| `last.kind === 'final'` + `last.houseChampion === true` | **House victory tableau** | `CEREMONY_CAM`, podium, live top-3 posed, Golden Cursus hoisted, full laurel shower + ola + victory pulse. Posthumous if the champion's entrant has `alive === false` or no rig named `championKey`: empty top step + hovering wheel + `†`. |
| `last.kind === 'final'` + champion is a rival (`houseChampion === false`, `championKey` non-null) | **Rival triumph / laurel leaves the house** | `CEREMONY_CAM`, podium, rival's rig on top (empty step + hovering wheel in steel-gold if dead), **no petals, no ola, no victory pulse**; crowd energy eases toward 0.2; banner trims dim to steel `#7F93A8`. |
| `last.kind === 'final'` + `championKey == null` | **No contest** | No podium, no petals; slow pull-back to `CEREMONY_CAM`; scene tinted ash via `renderer.toneMappingExposure = 0.82`; broken-wreath glyph in the DOM. |
| Any other time | Existing Official Finish card | `FINISH_CAM` (fixes the off-camera finish; harmless polish for open races). |

### 7.2 Cameras (fixing the framing gap)

Constants in `RaceTrack3D` (or `raceArt.ts`):

```ts
const FINISH_CAM   = { pos: [stage.finishX + 7.5, 6.4, 16.5], target: [stage.finishX + 4.5, 1.6, 0] }; // open + round card
const CEREMONY_CAM = { pos: [stage.finishX + 9.0, 4.4, 13.5], target: [stage.finishX + 3.6, 2.1, 0] }; // final
```

- Record `resolvedAt = elapsed` on the first frame `current.status === 'resolved'`. On every resolved frame compute `k = smoothstep(0, 1, min(1, (elapsed − resolvedAt) / (isFinal ? 1.3 : 0.8)))` and `camera.position.lerp(targetPos, k)` / `lookAt(target.clone().lerp(...))` using **preallocated scratch vectors** (no `new` in the loop).
- After the blend, a slow hero drift: `camera.position.x += Math.sin(elapsed * 0.25) * 0.45 * (houseFinal ? 1 : 0)` — disabled under reduced motion and on low-fidelity. `camera.lookAt` stays on the target.
- With `CEREMONY_CAM` at `z = 13.5`, distance ≈ 13.8, FOV 44, a 16:9 viewport shows a half-width of ≈ 9.8 world units around `x = finishX + 3.6`: the podium spans `px − 3.4 … px + 3.4` with `px = finishX + 4.2` (≈ 32.2), i.e. `28.8 … 35.6` — comfortably in frame with the gate posts at `z = ±11.4` at the edges. Rigs are posed with `rotation.y = 0` (facing the camera).
- Also blend `renderer.toneMappingExposure` toward the mood value on the same frame: 1.10 normal, 1.22 house final (a touch brighter), 0.82 no-contest, 0.96 rival final — restore 1.10 on unmount. This is a scalar, no new lights.
- Caution: all of the above lives in the render loop's resolved branch using timestamps, not in React state driven per frame.

### 7.3 The podium, posed rigs, and the posthumous seat

Suggested new pure-Three module `src/components/raceCeremony.ts` (mirrors `raceStage.ts`; no React): `buildCursusPodium(root, opts)` returns `{ group, show(outcome), setTop(keys), update(dt, elapsed), triggerWheel(), dispose() }`. Kept separate so `RaceTrack3D` stays under control and the builders are testable by source.

- **Podium group** at `px = stage.finishX + 4.2`, `z = 0`, `visible = false` until a final ceremony. Instanced stone steps + instanced gold caps (2 draw calls) + optional 3 tiny plaques:

| Slot | Step size (w × h × d) | Step centre | Rig stand point | Facing |
| :--- | :--- | :--- | :--- | :--- |
| 1st (centre) | 2.2 × 0.90 × 1.9 | `(px, 0.45, 0)` | `(px, 0.90, 0)` | `rotation.y = 0` |
| 2nd (left) | 2.2 × 0.58 × 1.9 | `(px − 2.35, 0.29, 0)` | `(px − 2.35, 0.58, 0)` | `rotation.y = 0` |
| 3rd (right) | 2.2 × 0.32 × 1.9 | `(px + 2.35, 0.16, 0)` | `(px + 2.35, 0.32, 0)` | `rotation.y = 0` |

  Stone: `MeshStandardMaterial({ color: 0x241c20, roughness: 0.86, metalness: 0.04 })`. Gold caps: thin boxes on the top edges, `MeshStandardMaterial({ color: 0xD4A44A, metalness: 0.8, roughness: 0.3 })`. A 0.05-thick house-colour ribbon strip across the front face of the top step (`MeshStandardMaterial` coloured from the champion's barding colour).
- **Parking non-podium rigs:** on the first resolved frame of a final, every racer rig is tweened (0.9 s smoothstep, position + yaw) to its ceremony mark: top-3 live racers to their slot; all others to a loose back row `(px + 5.6 + rank * 1.05, 0, −3.4)`; dead rigs not on the podium to `(px − 6.0 − rank * 0.9, 0, −3.4)` in `'defeat'`. Their existing `finishRank` guard must not block the move — keep `finishRank` for the official snap, add a `ceremonyStart` timestamp and interpolate from the snapped position to the mark. Rigs never collide with the podium boxes.
- **Posthumous seat:** if the rank-1 standing is dead, no rig is posed on the top step. Instead the empty step gets a glowing gold ring inlay (`TorusGeometry(0.5, 0.03, 4, 20)` flat, additive gold, 0.8 opacity) and the Golden Cursus hovers 1.25 units above the step top, spinning. The DOM card prints the champion's name with a dagger `†` and the sub-line *Crowned in absentia — the laurel does not ask for a pulse.*
- **Podium plaques in DOM, not 3D:** the ceremony card carries the rank columns (see §7.5), so no canvas name textures are needed on the podium. Fewer textures, accessible names, no overflow.

### 7.4 The Golden Cursus prop (3D)

Built once inside `raceCeremony.ts`, parented to a `THREE.Group` at the hero mark: live house champion → `(px, 2.45, 0.55)` (rising from behind the posed rig's shoulder, slightly toward the camera); posthumous → `(px, 2.25, 0)` above the empty step; rival champion → `(px, 2.45, 0.55)` in steel-gold. Hidden until a final ceremony, scale 0 → 1 elastic over 0.45 s at ceremony local time 0.9 s.

| Part | Geometry | Material | Draw calls |
| :--- | :--- | :--- | :---: |
| Rim | `TorusGeometry(0.62, 0.075, 6, 24)` | shared gold | 1 |
| Spokes | `BoxGeometry(0.055, 0.56, 0.055)` × 8 in one `InstancedMesh`, rotated at 45° steps around Z | shared gold | 1 |
| Hub | `CylinderGeometry(0.16, 0.2, 0.22, 10)` rotated 90° on X | shared gold | 1 |
| Wreath arcs | two `TorusGeometry(0.86, 0.035, 4, 14, Math.PI * 0.86)` arcs, rotated ±0.62 rad and tipped so they cup the lower half | gold-green `0xB9A24A` | 2 |
| Leaves | `PlaneGeometry(0.13, 0.26)` × 12 in one `InstancedMesh`, `side: DoubleSide`, positioned in pairs along both arcs, tilted outward | leaf `0x7A8A3A` / gold `0xD4A44A` (instance colours) | 1 |

- Shared gold material: `MeshStandardMaterial({ color: 0xD4A44A, metalness: 0.85, roughness: 0.25, emissive: 0x4A3510, emissiveIntensity: 0.4 })`. Rival/steel variant: `color: 0xB8B4AC, metalness: 0.8, roughness: 0.3, emissive: 0x1A1A1A`. No new lights — the existing key/rim make it gleam; emissive keeps it legible in the Night condition.
- Motion: `wheel.rotation.y += dt * 0.9` (reduced motion: 0.15); bob `sin(elapsed * 1.6) * 0.06` (off under reduced motion).
- Low-fidelity: 7 draw calls is noticeable on SwiftShader, so build only rim + hub + the two arcs + spoke instanced mesh and skip the leaf instances (5 draw calls); keep the spin.
- On reveal, fire the existing VFX (same primitives the open-race winner already uses at lines 300–317): one `spawnShockwaveRing({ position: [px, 0.12, 0], color: 0xD4A44A, maxRadius: 6.0, duration: 1.2 })` and two gold `spawnHitBurst({ position: [px ± 2.2, 2.6, 0.6], color: 0xF5DBA0, count: 32, speed: 4.0, duration: 1.1 })`. On low-fidelity spawn the shockwave only. Rival/no-contest: none.
- **DOM twin:** the same wheel is drawn as an inline SVG (`GoldenCursusIcon`, 20 lines: circle rim, 8 spokes, hub, two laurel arcs) in the panel's trophy cabinet and the ceremony eyebrow. Keep the SVG stroke `currentColor` so the same component renders gold, steel, or dim.

### 7.5 The laurel shower

Port the arena's petal system (do not mount the stadium): one `InstancedMesh` of `PlaneGeometry(0.12, 0.2)`, `MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false, vertexColors: false })` with instance colours from the six-tint rose/gold palette `[0xd4a44a, 0xf0c060, 0xc0392b, 0xe56b6b, 0xf5e6c8, 0xb83232]`. **140 petals full / 48 low** (`LAUREL_PETAL_COUNT` / `_LOW_FIDELITY`, imported from `arenaEnvironment.ts` — constants only), `7 s` (`LAUREL_SHOWER_DURATION`).

- Spawn volume: over the podium `x ∈ [px − 4.2, px + 4.2]`, `z ∈ [−2.6, 2.6]`, top `y = 8 + random·6`, fall speed `1.3–2.8`, drift ±0.5, sway `sin(elapsed·rate + phase)`, tumble on all axes exactly as `arenaEnvironment.ts` lines 2484–2515. Recycle fallen petals to the top while the timer runs; shrink away over the last 0.8 s; `visible = false` when idle (zero cost outside a house final).
- Only for **house finals** (including posthumous — the mob still throws petals for its champion). No petals for rival/no-contest/round cards.
- Seeded RNG at trigger time (`Math.random` is acceptable for one-shot visuals; it never touches game state) or a tiny mulberry32 seeded by `last.series` for reproducible screenshots — prefer the seeded version so E2E capture diffs stay stable.

### 7.6 Ceremony beats (house title, timings from `resolvedAt`)

| Time | 3D | DOM |
| :--- | :--- | :--- |
| 0.0 s | Freeze race; resolved snap; camera starts blending to `CEREMONY_CAM`. | Card mounts with final text already in the DOM; root fades in 250 ms. Tests read text immediately. |
| 0.3 s | Podium group becomes visible; rigs start tweening to marks (0.9 s). | Eyebrow top rule draws in (CSS scaleX 0→1, 300 ms). |
| 0.9 s | Golden Cursus pops in (scale elastic 0.45 s); gold shockwave + bursts fire. | Headline `Cursus Champion, Series {n}` reveals (opacity/translateY 320 ms). |
| 1.1 s | — | Champion name + byname line reveal. |
| 1.3 s | Laurel shower starts (7 s); camera ease completes; slow drift begins. | Podium columns stagger in (2nd, 1st, 3rd; 90 ms apart). |
| 1.8 s | Ola lap fires (`triggerCrowdWave`); arms roar via `triggerVictoryPulse`; crowd energy target 1.0. | Awards/purse rows and standings remainder appear. |
| 2.3 s | — | Continue button enabled (present from mount but `disabled` until 0.6 s to prevent double-click closing before the beat registers; E2E waits for enabled — or simply always enabled to keep the test simple. **Decision: always enabled**, text final from mount). |

With `prefers-reduced-motion: reduce`: all DOM entrances are instant (no transform/opacity animation), camera cuts instead of blending, the ola is skipped, petal fall rate is halved (still runs), rigs snap to marks instead of tweening, wheel spin slows to 0.15 rad/s.

### 7.7 Ceremony copy & DOM layout

**Final — house champion (the marquee card):**

```
                 ✦  THE GOLDEN CURSUS  ✦
            (laurel divider SVG, gold, aria-hidden)

             Cursus Champion, Series {n}            ← h2, font-display 4xl/5xl, #F5DBA0
          {championName}  ·  {byname}               ← 2xl cream + italic lilac
          † if dead · Cursus Champion ×{N}           ← gold title chip (wheel glyph)
            30 points · 3 round wins                ← mono, #C89B54
        — the Golden Cursus is yours. —             ← italic serif, teal-tinged cream

      ┌──────────┐   ┌──────────────┐   ┌──────────┐
      │  2nd     │   │     1st      │   │   3rd    │
      │  {name}  │   │   {name}     │   │  {name}  │
      │  22 pts  │   │   30 pts     │   │  16 pts  │   ← DOM podium: 2 left, 1 centre raised (mt-[-10px]), 3 right
      └──────────┘   └──────────────┘   └──────────┘
        (house rows carry a gold left rail + “(house)”; dead carry †)

   Series awards     Champion's Purse +500 DA · Runner-up's Purse +200 DA · Third Laurel +75 DA
   Hilarity          {finalHilarity}/100 → +{dividend} DA · Momentum {before} → {after} · {Tier}
   Round 3 purse     +{placementPurse} DA
   Final table       4. {name} — {pts} pts … (rows 4+)

                 [  Return to the Arena  ]           ← data-testid="race-ceremony-continue"
```

- Series awards rows come from `last.seriesAwards` (rank, name, amount; may be empty if the house placed nobody in the top three — then print `No house racer reached the final three.`). Awards are listed only for house racers, per spec §2.6.
- Round/hilarity lines only render rows whose fields are finite (the normalizer can drop fields). Momentum tier name via `cursusMomentumTier(last.momentumAfter ?? 0).name`.
- **Rival champion card:** same skeleton, steel accent replaces gold (`#B8B4AC` ring, creammuted headline), headline `Cursus Champion, Series {n}` on the rival's `championName`, sub-line italic *The laurel leaves the house.* (matches spec wording), no title chip, `No house awards. A rival wears the Golden Cursus.` button unchanged.
- **No contest:** eyebrow `THE GOLDEN CURSUS`, headline `No champion is crowned`, sub *The Cursus ends without a champion — the laurel is withheld.*, a broken-wreath SVG in muted rose, button unchanged.
- **Posthumous:** add `†` after the name and the italic line *Crowned in absentia — the laurel does not ask for a pulse.* Keep the house gold treatment and the trophy wording.

**Final — posthumous vs rival decision table:**

| Field | House live | House posthumous | Rival | No contest |
| :--- | :--- | :--- | :--- | :--- |
| data-outcome on `race-ceremony` | `house` | `house` (+ `data-posthumous="true"`) | `rival` | `none` |
| Accent | gold `#D4A44A` | gold | steel `#B8B4AC` | dim `#8B7B63` / rose |
| Wreath/wheel | spinning gold on podium | hovering above empty step | steel on podium (hovering if dead) | DOM broken wreath only |
| Petals / ola / pulse | yes | yes (ola still rolls) | no | no |
| Sub-line | — the Golden Cursus is yours. | Crowned in absentia… | — the laurel leaves the house. | The laurel is withheld. |
| Exposure | 1.22 | 1.22 | 0.96 | 0.82 |

**Round card (`last.kind === 'round'`) — compact, max-w-xl:**

```
   ROUND {round} OF 3 SETTLED  ·  SERIES {series}
   {Round name, e.g. The Trial}
   {championName} places {1st|2nd|3rd|4th|5th|DNF} — {pointsAwarded} pts
   ─────────────────────────────────────────────────────
   Round purse            +{placementPurse} DA
   Hilarity               {finalHilarity}/100 → +{dividend} DA
   Momentum               {before} → {after} · {Tier}   (with a mini 4-segment bar)
   Next                   Round {round+1} of 3 — {nextRoundName} · {nextConditionName}
   Race top three         {1. name} · {2. name} · {3. name}   (from race.finish + race.entrants)
   [ Return to the Arena ]
```

Skip the `Next` row when `round === 3` (should not happen for `kind:'round'`). `housePlace === 0` prints `DNF` and `0 pts` in rose. Use `last.standings` only when `kind === 'final'`; for the round card show the race top three instead.

**Card styling:** container `bg-[#0B0A0C]/94 border-2 border-[#D4A44A] rounded-xl px-6 py-5 max-w-2xl w-full mx-4 shadow-[0_0_80px_rgba(212,164,74,0.35)]` (house) / border `#8C8A84` shadow neutral (rival) / border `#4A443C` no glow (no contest). Keep it inside the existing `absolute inset-0 flex items-center justify-center pointer-events-none` wrapper with `pointer-events-auto` on the card, and allow `max-h-[78%] overflow-y-auto` so smaller viewports (the canvas is `min-h-[360px]` but the flex-1 area can be taller) can scroll the final table. On narrow screens, podium columns stack as three rows in order 1-2-3 instead of 2-1-3.

**t2 verdict & receipt (43a R9).** The post-race beats from the cruelty/vice brief (`cursusPostRaceBeat`, the round ledger receipt `The Price of the Sand — …`, the `morning-after` cellar line, the boo/mercy line) render as a sibling block `race-ceremony-verdict` between the awards rows and the Continue button on both the round card and the final tableau, in `font-mono-num text-[10px] text-[#C6BAA6]` with the receipt line in a `rounded border border-[#3B322B] bg-[#15121A] px-2 py-1` inset. They are additive copy: they never replace the ceremony headline, the podium, the house/rival/no-contest sentence or the button label, and if 43a's helper is absent the block is simply not rendered.

**Audio:** no new assets. `App.tsx` already calls `audioEngine.playVictory()` on a successful resolve. Optional (P2) single extra cue: a short crown sting built from the existing audio engine only if a public cue exists — otherwise skip; visuals and copy carry the ceremony.

---

## 8. Champion byname & title display system

Bynames, titles and arena epithets are three different things and must never be conflated on screen:

| Concept | Source | Data | Typography | Where |
| :--- | :--- | :--- | :--- | :--- |
| **Course byname** (crowd nickname) | `RaceCareer.byname` via `raceBynameFor`; `race.winnerByname` on the race | `the Course Regular`, `the Laurel Chaser`, `the Unbroken`, `the Course Tyrant` | italic `font-display`, lilac `#E6C7F5`, lowercase as stored | HUD byname strip, 3D champion nameplate, round/final ceremony, panel racer line, Hall of the Course chips, existing winner line |
| **Cursus title** (office) | `RaceCareer.cursusTitles` (count) + `last.series` / `last.championName` | count chip `Cursus Champion ×{N}`; full title string `Cursus Champion, Series {n}` | small-caps `tracking-[0.18em]` gold `#F5DBA0`, 10 px inline wheel glyph before the chip; full title as display heading | Ceremony, panel racer line & Hall chips (`Cursus Champion ×N`), honours list, HUD strip |
| **Arena epithet** (Amphitheatrum, unrelated) | `arenaHonour.ts` / `campaign.arenaCareers` | the Crowd's Own, the Shamed, … | — | **Never in the Cursus.** Do not import `arenaHonour` into race UI. |

**Composition rules (DOM):**
- Name + byname: `{name} · {byname}` where the byname is wrapped in an italic display span (`italic font-display text-[#E6C7F5]`). If no byname, use `Unproven` in `#8B7B63` (panel already uses "Unproven").
- Name + title chip: `{name}` then a chip `<span data-testid="...-title-chip" className="ml-1 inline-flex items-center gap-1 rounded-full border border-[#6E5327] bg-[#241B14] px-1.5 py-px font-mono-num text-[9px] uppercase tracking-[0.14em] text-[#F5DBA0]"><WheelGlyph className="h-2.5 w-2.5" />Cursus Champion ×{N}</span>`.
- Dead champion: append `†` in `#8B7B63` with `aria-label="deceased"` on a visually hidden span.
- **Panel (PolityView):** in the active block's champion line keep the spec text `Champion of the House: {championName}` exactly; append the byname as a **sibling** italic span and the title chip as a sibling element after it (decorations must not break the spec's text-prefix assertions). In Hall of the Course chips and the selected racer's career line, append `Cursus Champion ×{career.cursusTitles}` when `cursusTitles > 0` (spec §7) in gold — the byname text stays where it already is.
- **Honours list:** each honour row (newest first) — house rows show a 10 px gold wheel before the series number; abandoned/no-contest rows use a dim broken arc; rival rows a steel ring. The spec text `Series {n} · {championName || 'no champion'} · {points} pts{· abandoned}` stays intact; glyphs are `aria-hidden` siblings.

**3D nameplate sprite over the house champion:**
- One `THREE.Sprite` with a `CanvasTexture` (256×64, pixelRatio 1, redrawn only when name/byname/title changes; disposed with the scene). Material: `SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false })`; `sprite.renderOrder = 10`; world scale `2.6 × 0.65`.
- Content: line 1 `{name}` bold 24 px `Georgia, serif`, cream `#F5DBA0`, centred, ellipsized at 26 chars; line 2 `{byname}` italic 17 px lilac `#E6C7F5`, ellipsized at 24 chars (omit the line and keep the plate height if none; show `Cursus Champion ×N` in 12 px gold on the right when `cursusTitles > 0`). Plate: rounded rect 8 px, `rgba(11,10,12,0.86)` fill, 1 px `#D4A44A` stroke, house-colour 3 px left bar.
- Position each frame: house rig root position + `(0, 2.55, 0)`; visible only while `race.status === 'running'` (hidden for resolved — the podium and card take over). Skip entirely on low-fidelity; the DOM byname strip still shows the same text, so no information is lost. Only the house champion gets a 3D plate; rivals are identified by DOM odds chips and their own colours.

---

## 9. PolityView Cursus block — visual direction (spec §7 owns copy/testids)

The functional block is fully specified in §7 of the main spec. This section only styles it; **every spec string and testid stays byte-identical**, and all decoration lives in `aria-hidden` siblings or CSS pseudo-elements so `textContent` assertions keep passing.

- **Frame:** reuse `gothic-panel rounded-lg border-[#6E5327]` at full width, `data-testid="cursus-championship"`. Header row: a 38 px circular laurel medallion (inline SVG, gold ring on `#0B0A0C`) left of the title; overline `THE GOLDEN CURSUS · WAVE XL` in `font-mono-num text-[9px] tracking-[0.24em] text-[#C89B54]` (decorative sibling above the spec heading, which stays a heading element with its exact text).
- **Idle:** two-column grid on `lg` — left: `cursus-why` + proclaim button (full-width gold CTA, same label) + `cursus-bond-hint`; right: trophy cabinet card with dark inset and a faint background wheel watermark at 6% opacity. Gold hairline divider with a centre laurel glyph.
- **Active:** ribbon (§5.3), then header line + champion line + momentum bar, then card strip and standings. Suggested order inside the block: ribbon → header (`Cursus Championship Series {series} · Round …`) → `cursus-card` (three condition chips joined by `›`, each `border-[#3B322B] rounded px-2 py-0.5 font-mono-num text-[10px]`; current round chip gold-bordered and `data-current="true"`; hilarity multiplier chip under each per §2.3) → two-column row: champion + momentum (left) and successor/withdraw controls (right) → standings table.
- **Momentum visual** (`cursus-momentum` text exact): the line sits above a 6 px segmented bar `data-testid="cursus-momentum-bar"` (four zones split at 25/50/75, fill width `momentum%` in the tier colour, a 2 px cream caret at the value, the zone boundaries labelled in 8 px mono: 25 / 50 / 75). Tier badge pill coloured by tier. When a tier is reached, the badge gets a 1 px inner ring in the tier colour (no animation except a 500 ms one-shot glow on change).
- **Standings table** (`cursus-standings`): header row `# · RACER · PTS · R1 R2 R3` in 8 px mono uppercase dim; rows `data-testid="cursus-standing-{key}"` keep the spec text `{rank}. {name}… — {points} pts · {…} · {…} · {…}` in one line. Visual extras via CSS: house rows get `background: linear-gradient(90deg, rgba(212,164,74,0.10), transparent 70%)` and a 2 px gold left rail; rival rows plain; dead racers (present in `race.entrants` with `alive === false`, or simply unknown to the roster when their key starts with `rival:` and their most recent finish slot is 0 after a completed round — keep it simple: no dead marker unless derivable without new state: if a row is house:false and has an all-zero finishes array beyond the current round, dim to 70% and prefix `aria-hidden` `†`) — **do not insert characters into the spec text node**; draw the dagger via an absolutely-positioned `::before` in the left gutter. The top row gets a subtle gold rank numeral; ranks 4+ dim slightly. On small screens wrap to two lines with `whitespace-normal`.
- **Trophy cabinet:** `cursus-trophies` text exact in a cream tile; beneath it a medallion row `cursus-trophy-medallions`: up to 5 small `GoldenCursusIcon` (20 px, gold) = `min(5, houseTitles)`, then `+{houseTitles − 5}` if more (trophy teeth cap at five, but the count is all-time). Each filled medallion carries a soft radial gold glow at 20% opacity. Zero state: a single dim outline wheel at 30%. `cursus-honours`: rows in a compact scroll-less list, each with a left glyph (gold wheel house / steel ring rival / broken arc abandoned) and the spec text.
- **Buttons:** Proclaim = existing gold CTA (`bg-[#D4A44A] text-[#0D0B0E] font-display uppercase tracking-[0.18em]`), full-width, with a 1 px outer glow ring on hover/focus-visible only; disabled state keeps spec `disabled` logic, add `disabled:cursor-not-allowed disabled:opacity-40`. Withdraw = outlined rose button (`border-[#8C2F36] text-[#F08E8E] bg-[#1A0D0F]`); successor controls = teal-bordered ghost buttons. Focus-visible rings `outline outline-2 outline-offset-2 outline-[#F5DBA0]` on all new controls.
- **After a result (`cursus-last-result`):** idle block shows it as a slim ribbon card: final → gold-bordered with a trophy medallion; abandoned → muted rose with a broken-wreath glyph. Spec text exact; glyphs are `aria-hidden` siblings.

---

## 10. Software-WebGL & performance contract

### 10.1 Quality gate (called once, before the renderer is constructed)

```ts
import { detectSoftwareWebGL, prefersReducedMotion } from './scene3d';
const lowFidelity = detectSoftwareWebGL();
const reducedMotion = prefersReducedMotion();
const renderer = new THREE.WebGLRenderer({ antialias: !lowFidelity, powerPreference: 'high-performance', alpha: false });
configureCinematicRenderer(renderer, { exposure: 1.1, pixelRatioCap: lowFidelity ? 1 : 2, shadows: !lowFidelity });
renderer.setPixelRatio(lowFidelity ? 1 : Math.min(window.devicePixelRatio || 1, 2));
```

`configureCinematicRenderer` already accepts `{ pixelRatioCap, shadows }`; call `shadowizeLight(key, { size: lowFidelity ? 512 : 1024 })` and skip `castShadow` on rigs when `lowFidelity` (guard `enableRigShadows` behind `!lowFidelity`, keep `receiveShadow` on the track). This follows the pattern already proven in `CombatArena3D.tsx` (lines 1756–1813).

| Setting | Full-fidelity | Software WebGL (`lowFidelity`) | Reduced motion (`prefersReducedMotion`) |
| :--- | :--- | :--- | :--- |
| Renderer | antialias on, pixelRatio ≤ 2 | antialias off, pixelRatio 1 | unchanged |
| Shadows | PCFSoft, key map 1024 | **off** (no shadow map, no per-rig shadow flags) | unchanged |
| Torch PointLights | 10 (unchanged) | **4** (at x = −18, −2, 12, 22 alternating sides) | unchanged |
| Condition lights | as today (heat +1 point) | **no extra lights**; light balance + exposure + materials only | unchanged |
| Crowd seats | 160 | 104 (2 instanced meshes + arms) | same count, bob amplitude ×0.35, speed ×0.45 |
| Crowd matrix update | every frame | every 2nd rendered frame (30 Hz cadence; bodies/heads/arms written together) | every frame, damped |
| Ola / laugh-ripple lift | on | on (cheap: pure maths on written matrices) | **off** |
| Petals | 140 | 48 | 140, fall rate ×0.5 |
| Crowd flashes (P2) | 18 Points | 8 Points | off |
| Laugh callouts (P2) | on (≤ 2 alive) | off | off |
| Champion nameplate sprite | on | off (DOM strip carries it) | on |
| Golden Cursus leaves | 12 instances | off (rim + hub + spokes + 2 arcs) | on, spin ×0.17 |
| Camera ceremony blend | 0.8 s / 1.3 s ease | same | instant cut |
| Heat CSS haze | on | off | off |
| DOM entrances / delta floaters | CSS animations | CSS animations | instant / static hold |

### 10.2 Budgets for the Championship additions

| Resource | Full addition | Low-fidelity addition |
| :--- | :---: | :---: |
| Draw calls, running race (banners + arms + puddles/moon + wheel hidden) | ≤ +6 | ≤ +3 |
| Draw calls, house final (podium 2 + wheel 5–7 + petals 1 + banners 3) | ≤ +15 peak, +8 steady | ≤ +8 peak |
| New lights | **0** | **0** |
| New canvas textures | ≤ 5 (finish banner 512×160, start banner 512×160, standards 256×448, puddle alpha 256×128 on mud only, nameplate 256×64) | ≤ 3 (finish/start banners; puddle alpha on mud only; standards and nameplate skipped) |
| New triangles | < 6 k | < 2.5 k |
| Per-frame allocations in `update` | **0** (`new` is forbidden in the loop; preallocate scratch `Object3D`/`Vector3`/`Color` once) | **0** |
| React state updates per frame | **0** — HUD reads props; delta floaters keyed on `race.interventions.length`; 3D moods passed by refs | same |
| Material types | `MeshStandardMaterial` only where it must catch light (podium stone, gold, wheel, leaves); everything additive/emissive uses `MeshBasicMaterial` | same |

### 10.3 Disposal & lifecycle checklist

- `stage.dispose()` already walks the root and disposes geometries, materials and `map`s. New textures (standards, puddles, nameplate) must either be attached as `material.map` on objects inside the root or tracked in a `textures: THREE.CanvasTexture[]` array disposed alongside `dust`.
- `ceremony.dispose()` disposes the podium group, wheel geometries/materials, petal mesh (geometry, material, instanceColor), the nameplate sprite/texture and removes its group from the scene. Call it in the existing effect cleanup next to `stage.dispose()`.
- `RaceTrack3D` is keyed by `race.id` in `App.tsx` so scene state never leaks between rounds; on unmount cancel rAF + ResizeObserver as today.
- Guard every new handle call with optional chaining if the stage builder can return without ceremony parts (so unit/source tests with partial mocks never throw).
- The existing `useEffect(..., [])` cleanup must still run synchronously enough for E2E (`waitFor(() => !document.querySelector('[data-testid="race-track-canvas"]'))`).

---

## 11. Implementation map for t4 (suggested file layout, no engine edits)

| File | Change |
| :--- | :--- |
| **new** `src/components/raceArt.ts` (optional but recommended) | Pure, dependency-free constants/helpers shared by DOM and 3D: `HILARITY_BAND_ART[0..3]` (display word, colour, energy add, mapped onto the band id `cursusHilarityBand` returns — or a four-threshold fallback), `MOMENTUM_ART` (tier → colour/glow), `CONDITION_ART` (chip text, colours, top-stack tint), `HILARITY_BOOST_BY_CONDITION` (which UI action families get a pip), `raceCrowdEnergy(hilarity, momentum, reducedMotion)`, `FINISH_CAM`/`CEREMONY_CAM` offsets, ceremony copy helpers (`roundPlaceLabel`). Importable from `raceStage.ts`, `RaceTrack3D.tsx`, `PolityView.tsx` and from source tests. |
| `src/components/raceStage.ts` | `RaceStageOptions { imperatorPresent, condition, lowFidelity, reducedMotion, cursus }`; `crowdArms` + `petals` on `RaceStage`; `setCrowdMood(energy)`, `triggerLaughRipple(strength)`, `triggerCrowdWave()`, `triggerLaurelShower(seeded)`, `triggerCeremonyWhip()`; condition atmosphere applied inside; banner painter options + standards/pips; 4-torch low-fidelity path; reuse `crowdFlashIntensity`/petal constants; `dispose` unchanged + new textures. |
| **new** `src/components/raceCeremony.ts` | `buildCursusPodium(scene, opts)` (podium steps, gold caps, house ribbon, wheel group, petal InstancedMesh, `show({ outcome, championColour })`, `triggerWheel()`, `triggerPetals(seed)`, `poseRigTargets`, `update`, `dispose`) + `makeNameplateSprite(text)` for the champion plate. No React, no game imports beyond types. |
| **new** `src/components/CursusGlyphs.tsx` (optional; may live in RaceTrack3D / PolityView) | Inline SVG components: `GoldenCursusIcon`, `LaurelDivider`, `BrokenWreathIcon`, `WheelGlyph`, `DaggerMark` — all `aria-hidden`, `currentColor`. |
| `src/components/RaceTrack3D.tsx` | Add optional props `championship?: CursusChampionship \| null`, `raceCareers?: Record<string, RaceCareer>` (App supplies `getCursusChampionship(campaign)` and `campaign.raceCareers`). Quality gate; pass opts to `buildRaceStage`; remove the condition block (122–135); feed mood refs from props; handle laugh ripple + ola on hilarity/band changes; resolved camera blend + ceremony staging; HUD: series plaque, Laughter Ledger, condition bonus chip, boost pips, byname strip, nameplate sprite; ceremony overlay for round/final; keep Official Finish for open races; keep every existing testid/label. |
| `src/components/PolityView.tsx` | Visual styling of the spec §7 Cursus block (ribbon, stepper, momentum bar, standings rails, medallions, focus states); exact spec text and testids untouched. |
| `src/App.tsx` | Pass the two new props to `<RaceTrack3D>` and add `key={campaign.lastRace.id}`. No handler changes. |
| Tests (t5) | Source-level assertions in `src/game/cursusChampionship.test.ts` or a new `src/game/cursusArt.test.ts`: exported band table boundaries, `raceCrowdEnergy` finite/clamp, low-fidelity gate present, testids present, no new THREE light constructors in ceremony paths, ceremony copy strings, existing testids preserved. E2E recipe in §12. |

**Explicit non-goals:** no changes to `arenaShow.ts`, `arenaSeason.ts`, `CombatArena3D.tsx`, `arenaEnvironment.ts` (import pure helpers/constants only), `arenaHonour.ts`; no new engine formulas or save fields (read-only hooks from spec §4.4 only); no new dependencies, fonts, image/audio assets, or post-processing; no 3D nameplates for rivals; no changes to the 10-second wall-clock race or to `onResolve` timing.

---

## 12. Testids, data attributes & E2E hooks (master table)

**Preserved (must not change):** `race-track-canvas`, header/label text, all existing control labels, `Return to the Arena` (text, on `race-ceremony-continue` for ceremonies and on the existing button for open races), every `cursus-*` testid in spec §7 (`cursus-championship`, `cursus-why`, `cursus-proclaim-btn`, `cursus-bond-hint`, `cursus-trophies`, `cursus-honours`, `cursus-last-result`, `cursus-card`, `cursus-champion`, `cursus-momentum`, `cursus-standings`, `cursus-standing-{key}`, `cursus-successor-select`, `cursus-successor-btn`, `cursus-abandon-btn`, `cursus-round-purse`).

| New testid | Host | When | Text / attributes |
| :--- | :--- | :--- | :--- |
| `race-cursus-banner` | RaceTrack3D HUD | `race.cursus` | `data-series`, `data-round`; contains `race-cursus-steps`, `race-cursus-round`, `race-cursus-momentum` |
| `race-cursus-steps` | HUD plaque | as above | three children `race-cursus-step-1/2/3`, each `data-state="done / current / upcoming"`, `data-condition="{id}"` |
| `race-cursus-step-{1,2,3}` | HUD plaque | as above | Roman numeral + round name + condition name |
| `race-cursus-round` (spec) | HUD plaque | `race.cursus` | exact `Cursus Championship · Round {round} of 3 — {RoundName}` |
| `race-cursus-momentum` | HUD plaque | active championship | `MOMENTUM {m} · {Tier}` + boon; `data-momentum`, `data-tier` |
| `race-byname-strip` | HUD top stack | always | house champion name + byname (italic) + title chip; `data-byname` (empty when none) |
| `race-byname-title-chip` | inside byname strip / ceremony | `cursusTitles > 0` | `Cursus Champion ×{N}` |
| `race-condition-bonus` | condition line | always | `race.condition` → chip text per §2.3 |
| `race-hilarity` (spec) | Laughter Ledger root | `race.hilarity !== undefined` | contains contiguous `Hilarity {hilarity}/100`; `role="meter"`, `aria-valuenow`, `data-hilarity`, `data-hilarity-band`, `data-hilarity-max` |
| `race-hilarity-band` | Ledger header | as above | display word (`Stony / Tittering / Howling / Hysterical`); `data-band-index={0..3}`, `data-band-id` = engine id |
| `race-hilarity-bar` | Ledger | as above | fill element `data-value={n}`, inline width % |
| `race-hilarity-delta` | Ledger header | last accepted act | `+N` / `−N`; keyed by `interventions.length`; `data-delta={signed}` |
| `race-heat-haze` | canvas wrapper | heat && !lowFidelity && !reducedMotion | `aria-hidden` decorative layer |
| `race-ceremony` | results overlay root | matched Cursus result | `data-ceremony="round / final"`, `data-outcome="house / rival / none"`, `data-posthumous="true"` when applicable, `data-series`, `data-round` |
| `race-ceremony-title` | ceremony | matched | final: `Cursus Champion, Series {n}`; no-contest: `No champion is crowned`; round: round name (e.g. `The Trial`) |
| `race-ceremony-champion` | ceremony | matched (not no-contest) | champion name (`†` sibling when dead) |
| `race-ceremony-byname` | ceremony | when byname exists | byname text |
| `race-ceremony-podium` | ceremony | final with a champion | contains three `race-ceremony-podium-{1,2,3}` cells with `data-key`, name, points |
| `race-ceremony-awards` | ceremony | final | series awards rows + `data-total={seriesAwardTotal}`; round card: `race-ceremony-round-purse`, `race-ceremony-dividend`, `race-ceremony-momentum` (`{before}→{after} {Tier}`) |
| `race-ceremony-standings` | ceremony | final | rows 1..n (podium cells double as 1–3; list 4+ here or all rows here and podium cells mirror them) |
| `race-ceremony-continue` | ceremony button | matched | label `Return to the Arena`, `onClick={onClose}` |
| PolityView extras (optional, decorative) | panel | — | `cursus-series-ribbon`, `cursus-stepper`, `cursus-momentum-bar`, `cursus-trophy-medallions`, `cursus-condition-chip-{0,1,2}`, `cursus-standings-house-row` |

**E2E recipe (t5):**
1. Seed a running Championship race (clear track, hilarity 0, momentum 55, series 1 round 2 — or round 1) and open the race modal. Assert: `race-cursus-banner` visible; `race-cursus-round` text equals `Cursus Championship · Round 1 of 3 — The Trial`; `race-cursus-momentum` carries `data-tier="roaring"` for 55; `race-hilarity` text matches `/Hilarity 0\/100/` with `data-hilarity-band="cold"` and `race-hilarity-band` text `Stony`; `race-condition-bonus` reads `No hilarity bonus`. All are plain DOM — they pass even if WebGL is unavailable.
2. Click **Humiliate** on the house champion. Assert `race-hilarity` now matches `/Hilarity 8\/100/`, `data-hilarity-band="cold"`, and `race-hilarity-delta` shows `+8` with `data-delta="8"` (a mud fixture gives `/Hilarity 10\/100/`, still band `cold`/Stony). Click **Aid** → hilarity 5, delta `−3`.
3. Resolve the final round of a house-winning fixture. Assert `race-ceremony[data-ceremony="final"][data-outcome="house"]`, `race-ceremony-title` text `Cursus Champion, Series 1`, `race-ceremony-champion` contains the champion name, podium cells show points 30/…, `race-ceremony-awards` shows `+500`, and clicking `race-ceremony-continue` closes the modal (`race-track-canvas` gone). Repeat for a rival-champion fixture (`data-outcome="rival"`, no title chip) and an all-DNF fixture (`data-outcome="none"`, title `No champion is crowned`).
4. Run under `--swiftshader`: the canvas renders without console errors, the DOM assertions above are unchanged, and the ceremony beat does not delay or extend the 10-second resolution.

---

## 13. Priority & open decisions

- **P0 (must ship with t4):** quality gate (antialias/shadow/pixelRatio + 4-torch low path); removal of stacked condition lights; FINISH/CEREMONY camera fix; `race-hilarity` Laughter Ledger (bands, bar, delta, meter role); `race-cursus-banner` with spec `race-cursus-round`; `race-condition-bonus` + boost pips; byname strip; round card and final ceremony overlay from `championship.lastResult` (house / rival / no-contest / posthumous) with exact copy; podium + Golden Cursus 3D + house petals; panic-free disposal; `key` on RaceTrack3D; props for championship + raceCareers.
- **P1:** crowd arms + energy easing + ola + laugh ripple + banner whip; Championship banners + trim; champion nameplate sprite; PolityView ribbon/stepper/momentum bar/medallions; condition set dressing (puddles, sun glare, moon + stars).
- **P2:** stand standards, round pips, crowd flash Points, laugh callouts, CSS heat haze, stand-crowd count reduction on low-fidelity if measurements still miss 20 fps on SwiftShader.
- **Decisions fixed here:** live-Hilarity display words **Stony / Tittering / Howling / Hysterical** on the t2-fixed four-band thresholds 0–24 / 25–49 / 50–74 / 75–100 (ids stay the engine helper's); ceremony button keeps the label `Return to the Arena` on `race-ceremony-continue`; ceremony text is final in DOM at mount (opacity/transform animations only); no new audio assets; arena epithets never appear in the Cursus; the Golden Cursus holds the top centre spot with the champion's house colour on podium and banners; posthumous champions get an empty top step, a hovering wheel and the `†`/"Crowned in absentia" line.
- **Left to t4:** whether `raceArt.ts` / `raceCeremony.ts` / `CursusGlyphs.tsx` are separate files or folded into `raceStage.ts` / `RaceTrack3D.tsx`; exact class names; whether petal RNG is seeded by series.
