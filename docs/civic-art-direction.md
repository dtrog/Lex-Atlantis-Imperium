# Ink, Ash & Aether — The Civic Art Direction

> **Codex Classification:** Volumen XVI (*Ars Civitatis*) · Ink-Woodcut, Gothic Gloom, Crowd, Hologram & the FF7-Style Field
> **Principium:** *"Lux in atramento; vox in turba."* — Light in the ink; a voice in the crowd.
> **Archival Seal:** *Recorded by the Chancery of Markus Vellus, Magister Umbrae (§2.10), under the blood-red eclipse*

> *Markus Vellus:* "The plate was always the promise; the city is the delivery. Ink for the skyline, gold for the ledgers, crimson for what the sand remembers, and a cyan ghost over all of it. And when the Examinator finally speaks, he speaks the way the old stories did — a name ribbon, a balloon, and no escape from the question."

The 2D plates of the Imperial archive have always set the look: black ink, cross-hatched shadow, gothic stone, gold and candle warmth, crimson banners and blood, and bright cyan holograms cut through the gloom. This pass makes the walkable 3D city answer them — at street level, in the faces, in the interface, and in the score.

- **The look:** *ink-woodcut neo-Roman cyberpunk* — heavy ink line, deep basalt and umber, warm gold and lantern amber, crimson blood and banners, cyan/violet holograms, a gothic skyline under a red annular eclipse.
- **The stage:** the **full-width 3D city** is the hero of the page — not a panel beside a dossier. The world viewport is `80vh` tall (`min 600px`, `max 980px`); the dossier and the roster sit below it in a two-column grid, and the **Civic Role** panel comes after them.
- **The people:** Examinator-III and a Veteran Citizen and Markus Vellus are now Blender-built display models grown from the 2D portraits. Examinator-III is the in-world Trial of Spirit; the other two stand in the city as named, inspectable characters.
- **The voice:** the Trial of Spirit now happens **in the 3D world**, in FF7-style field speech balloons with an authored reply list, live verdicts, and a call-to-arms into the Regula Octava duel. A swirl-and-iris battle transition and two new procedural audio cues sell the hand-off.
- **The sound:** the world gets its own hostile mood, **Vigil of Ash** — low, Phrygian, with a filtered crowd swell and distant iron under the music — and the combat mood gets the same hostile breath.
- **The limits:** this is original, stylised geometry and procedural material, not copied art. The character models are static displays (no rig or animation); the transcription from portrait to model keeps silhouette, palette and iconography, not a literal facial likeness.

![The full-width overview of the living city after a sealed civic duty: crisp ink-edged gothic skyline towers with lit lancets and banners, the palace, the Amphitheatrum and the civic plaza, all beneath the 3D header](screenshots/civic-role-quarter-live.png)

*Live capture (`docs/screenshots/civic-role-quarter-live.png`, 1440 × 1120 top-page clip) from `tests/e2e/civic-role-open-world.mjs`: the **Imperium Overview** after the Citizen duty was sealed. The 3D city is the full-width hero; the dossier, roster and **Civic Role** panel sit below it.*

## I. The ink-woodcut grammar

The plates do not use flat cartoon black. They use a *woodcut* black: cut, hatched, and rubbed with coloured light. The 3D city follows five rules.

1. **Ink first.** Basalt, soot and umber carry the architecture; the basalt `#1e1d26` / marble `#35313d` shell and the ink-black `#10121d` skyline keep the city in a nocturnal palette. The ink line is drawn in geometry, not over the pixels: on hardware GPUs `addInkOutline` attaches crisp black silhouette and crease edges (`EdgesGeometry` + `LineSegments`, 26° threshold) to the palace, arena, offices, skyline towers, civic posts and the Blender GLBs. Software WebGL skips those lines for its frame budget, and no screen wash, vignette or crosshatch blurs the render.
2. **Gold is civic warmth — never a flat yellow.** Brass `#d4a44a` is the metal of law, ledgers, gates and trim; the lit window `#ffcf78` / emissive `#e69c32` and the dust motes `#ffd3a0` are candle and lantern warmth. Gold is the *only* bright colour allowed to feel welcoming.
3. **Crimson is what the city spends.** Banner crimson `#641c24`, the blood pools `#65101b`, and the terracotta roof `#7c3626` are the gore and penalty side of the Roman revival. They belong to the arena and the civic rites, not as decoration on the peaceful streets.
4. **Cyan is the ghost in the machine.** Holo cyan `#3ee8d2` (emissive `#22ccb8`), holo violet `#c792e8` and the warm-white `#ffcf78` lantern are the emissive family. Holograms — the palace globe, the BFT core, the arena seal, the speech UI accents — are how the cyber side of *Cyberpunk × Rome* appears in the world.
5. **Gothic verticality gives the horizon a threat.** Pointed arches, lancets, spires, needle finials and a low blood-red annular eclipse `#ff5c3c` / `#c3372c` sit above the player. The plate *Neo-Roma Imperium* (`title_bg_1796062836752.jpg`) is the clearest statement of this: storm-ink clouds, a cathedral cliff, a black eclipse with a red rim, and brass war metal in the foreground. The open world now has that horizon.

### The palette in one table

| Role | Colour(s) | Where it lives |
| :--- | :--- | :--- |
| Ink / basalt / soot | `#1e1d26`, `#10121d`, `#04060b` | civic stone, skyline tower shells, screen wash, battle-transition veil |
| Ash marble | `#35313d` | main island shell, civic trim, statue bodies |
| Brass / gold | `#d4a44a`, `#ffcf78`, `#e69c32` | gates, law, window glow, civic halos, the role panel |
| Candle / dust | `#ffd3a0` | drifting motes, bridge warmth, lantern pools |
| Crimson / blood | `#641c24`, `#65101b`, `#7c3626` | arena banners and blood pools, roof tiles, danger copy |
| Cyan / violet holo | `#3ee8d2`, `#22ccb8`, `#c792e8` | palace hologram, BFT core, arena seal, speech accents, role accents |
| Blood-red eclipse | `#ff5c3c`, `#c3372c` | the annular eclipse over the bay |

### The reference plates

The plates were read as a style bible — palette, silhouette, motif and composition. No plate pixels are copied into the new 3D geometry: the skyline, eclipse, arena rites and ink edges are procedural meshes/materials/lines, and the character GLBs carry no UVs or image textures.

| Plate | What the 3D city takes from it |
| :--- | :--- |
| `title_bg_1796062836752.jpg` — *Neo-Roma Imperium* | Storm-ink sky, the blood-red annular eclipse, the gothic cathedral cliff, brass and riveted metal |
| `palace_throne_holograms.jpg` — *The Chair & Imperial Seal* | Vaulted gothic halls, the cyan holographic globe and its tilted rings, crimson drapes, candle gold |
| `gladiator_duel_spectacle.jpg` — *Duel of Spectacle* | Packed arena tiers, crowd silhouette, braziers, crimson banners, eclipse overhead, a cyan holo ring |
| `lore_culture_amphitheatre_1796066281896.jpg` — *Amphitheatrum Atlantidis* | The full arena statement: cathedral, eclipse, cyan ritual rings, banners, braziers and the mob |
| `lore_doctrine_basilica_1796066279679.jpg` — *Basilica of Precedent* | Vaulted ribs, gold eagles, rose window, the cyan hologram at the centre of the law |
| `lore_forum_dynasty_1796066305251.jpg` — *Forum & Lineage* | Gothic colonnade, city spires beyond, a cyan holographic scroll at the heart of civic life |
| `citizens_houses_promenade.jpg` — *Civitas Promenade* | Gothic tenements, arch bridge, market awnings, cypress, cyan holo shards above the street |
| `rival_leaders_cabal.jpg` — *The Rival Cabal* | Vaulted gloom, red candle-points, the cyan map table — pressure, not a new theatre of war |
| `lore_swarm_consensus.jpg` — *The BFT Collegium* | Vaulted hall, crimson banners, torch-warm columns and the cyan world-hologram |
| `lore_sanctuary_aether_1796066304415.jpg` — *Sanctuarium Aetheris* | Gothic lamp-ribs, steam, cyan core-light and the gold/ink machine-religion |
| `lore_sentient_arena.jpg` — *The Sentient Arena* | The gate's iron teeth, packed cavea, banners, braziers and the cyan scale hologram |

The plate index is in [`docs/artwork-gallery.md`](artwork-gallery.md); the art-direction rules on the game side are the `lex-blender-world-art` and `lex-civic-role-design` skills in `.agents/skills/`.

## II. The living city — what this pass added

All of the following live in `src/components/ImperiumWorld3DView.tsx` (built procedurally in its scene setup) and `src/index.css` (the battle-transition CSS only; the ink edges are scene-graph line segments, not a screen layer). They sit on top of the existing world (palace, councils, domus, offices, arena, civic posts and the Blender Civic Quarter GLB); the quarter itself is unchanged at `(0, 0, -16.2)`.

### The stage gets bigger

- **Full-width, tall viewport.** The canvas wrapper is `w-full h-[80vh] min-h-[600px] max-h-[980px]`, and the world sits alone in a full-width grid row (`grid-cols-1`). The dossier and the quick roster are now a two-column block **below** the world (`grid-cols-1 lg:grid-cols-2`), and `CivicRolePanel` is mounted **below** that. The **Imperial Plate Archive** is collapsed to a single slim "open" row by default so the 3D scene, not the 2D gallery, dominates the page. The city is the hero; the panels are the margin.
- **Click to walk.** A single left-click on open ground sets the sovereign's walk target (`heroPosRef.targetX/targetZ`); a single click on a pickable character/building still opens its dossier. Double-click walking is retained as a faster gesture.
- **The overview pulls back.** The `overview` landmark camera moved to `pos: [0, 22, 30]`, looking at `[0, 1.3, -4.6]`, so the first frame shows the skyline, the eclipse-side horizon, the palace, the arena and the quarter together.
- **The whole quarter is walkable.** `SOVEREIGN_BOUNDS` in `src/components/world3d/worldSimulators.ts` is `minX: -14, maxX: 14, minZ: -24, maxZ: 14` — the extended `minZ` reaches across the north bridge to the Civic Quarter island.
- **Conditional heading.** With vetting incomplete the page reads **The Trial of Spirit · Examinator-III in the Living City**; once vetting is complete it reads **3D Atlantis · Civic Quarter & Living City**. `tests/e2e/vetting-in-world.mjs` asserts the world is at least `500 px` tall and the page has no horizontal overflow.

### The gothic horizon

- **A spire cluster behind the throne hall.** Four basalt-and-roof spires flank the palace (two tall at `±2.92, -2.85`, two lower at `±1.72, -3.18`), each with a lantern-lancet slit (`holoCyanMat` / `windowGlowMat` alternating), a four-sided pinnacle and a brass finial. They rise from the palace acropolis so the first view behind the Imperator reads as a cathedral silhouette rather than a box.
- **Eight distant skyline towers.** Beyond the walkable bounds (from `x = -25 … 25`, `z = -32 … 9`), ink-black shells `#10121d` carry a four-sided spire, brass needle, six lit lancets (2 columns × 3 rows, with a cyan exception on the middle-right window of every third tower) and one crimson banner each. They are scenery, not colliders or entities; they give the bay its depth.
- **The blood-red annular eclipse.** At `(0, 8, -44)` a dark disc (radius `3.1`) is ringed by a `#ff5c3c` rim (`3.1–3.42`, opacity `0.88`) and a `#c3372c` halo (`3.42–4.9`, opacity `0.2`). It is unlit (`MeshBasicMaterial`) and ignores fog (`fog: false`) so the wound stays vivid over the bay.
- **A small arcade of light.** Two cyan octahedral holo pillars flank the palace approach at `(±3.4, 2.2, 2.6)` like a two-post arcade; the new full-quality point lights add a cyan glow over the civic forum `(0, 5, -16.2)` and a warm bridge pool `(0, 2.6, -12.4)`. The palace holo globe, the BFT core and the arena cycle keep their cyan signatures. (Software-WebGL runs skip the added point lights, as they skip the existing holo and arena fire lights.)

### The amphitheatre's ink rites

The existing arena — the sand, the ring, the fighters and the real-time show — gets a layer of ink-woodcut gore and crowd at its rim (`src/components/ImperiumWorld3DView.tsx`):

- **Four dark blood pools** on the sand (`#65101b`, opacity `0.74`, radii `0.62–1.05`), with fewer circle segments on software WebGL.
- **Eight crimson pennants** on the arena ring at radius `4.87` (`#641c24`; shorter on software WebGL).
- **A bobbing mob of spectator silhouettes** — **22** on full fidelity, **12** on the software-WebGL path — built from cone torsos and small sphere heads (every fourth torso in marble, every fifth head lit warm), bobbing in phase around the ring.
- **Three gothic spires** rise from the arena wall (`±3.55, -2.65` and `0, -3.75`), basalt shafts with four-sided roof-caps.
- **A hologram headline** over the sand: **`PANEM ET CIRCENSES`** with the sub-label **`MORS VEL GLORIA · THE MOB IS WATCHING`** at label height `5.25`.

### Dust, ink and the software tier

- **Dust motes:** `addDustMotes` adds **300** warm motes on full fidelity and **90** on software WebGL (`color 0xffd3a0`, spread `44`, height `14`, size `0.055`, opacity `0.34` / `0.24`). They drift slowly through the city and catch the lantern gold.
- **Ink edges:** `addInkOutline` walks each mesh and adds `EdgesGeometry` → `LineSegments` in a near-black `LineBasicMaterial`. On desktop the effect is a sharp woodcut contour (silhouettes and creases) with full underlying detail; on SwiftShader/software WebGL the lines are skipped so the render stays responsive and pixel-sharp.
- **Reduced detail, not a different city:** the same scene code branches on `isSoftwareGl` for motes, spectator count, circle/torus segments, holo materials and point lights. The full-fidelity tier is the reference; the software tier keeps the silhouettes and the palette.

### The high-water mark is the arena

The player-facing mechanics of the city remain in [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md); this guide and the arena guide own the look, feel and sound. The rebuilt *Amphitheatrum Atlantidis* inside `CombatArena3D` remains the maximal expression of the art direction, and is documented in full in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md):

- a six-tier *cavea* wrapped by a pointed-arch arcade and red velarium, two rows of crimson banners and pennants, four arched gates, the Imperator's canopied box, and a gothic cathedral cluster (nave, twin towers, three spires, cross finials, lit lancets, flying buttresses, rose window) behind the arcade;
- a clouded sky dome with the blood-red annular eclipse in an additive corona, a cyan holographic seal with four tilted rune rings, bronze tripod braziers with rising embers, and an instanced crowd of **over a thousand** seated silhouettes (thinned to a few hundred on the software path), bobbing in per-seat phase with **Crowd Fervor**;
- its own procedural arena audio — a crowd-murmur bed driven by the live crowd meter, a war horn, and the `ARENA_SFX_CUES` catalogue (see the same guide's *Sound cues & ambience*).

This pass does not replace or rewrite that stagecraft or its audio. The open world now **echoes** it at street scale: 22 (or 12) silhouettes instead of a thousand, four blood pools and eight banners instead of the velarium, eight skyline towers and one eclipse where the bowl has its full cathedral cluster. The arena remains the high-water mark; the city borrows its weather. The arena's own docs stay authoritative for the bowl.

## III. Characters from the plates

Three static Blender display models were authored from three 2D portraits by `scripts/blender/civic_characters.py`. The generator is deterministic (fixed constants; no random seeds, network or wall-clock values in geometry, materials or exports), runs through the DSH Blender plugin as a headless job, and writes the GLBs, `scripts/blender/civic_characters.blend`, three 1200 × 1200 previews and `docs/blender/civic_characters_manifest.json`.

| Model | Title | Source plate | Objects · verts · tris | GLB bytes | Preview |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **`examinator_iii.glb`** | EXAMINATOR-III | `portrait_examinator.jpg` | 218 · 7,867 · 15,042 | 470,988 | `docs/visuals/character_examinator_preview.png` |
| **`civic_citizen.glb`** | Veteran Citizen | `portrait_citizen_hero_1796062837927.jpg` | 227 · 8,282 · 15,708 | 569,720 | `docs/visuals/character_citizen_preview.png` |
| **`markus_vellus.glb`** | Markus Vellus, Shadow Chancellor | `portrait_markus_vellus_1796062837862.jpg` | 255 · 8,795 · 16,746 | 521,860 | `docs/visuals/character_markus_preview.png` |

The three GLBs total **700 mesh objects, 24,944 vertices, 47,496 triangles**; the full review scene (characters plus studio) audits at **701 objects / 47,692 triangles**. Each character is authored in metres, faces −Y in Blender (so it faces **+Z** after the glTF Y-up conversion), and has its origin at the feet centre on the ground (`lowest vertex z = 0.0`). The manifest records the exact bounds, material lists, hashes, per-character source-art SHA-256 and the generator SHA-256 (verified to match the checked-in script).

![EXAMINATOR-III character preview: black and gold armour, cyan-lit stern visor, crimson cape and a gold-bladed polearm, on a studio floor](visuals/character_examinator_preview.png)

*EXAMINATOR-III — 2.15 m to the helmet ring, 2.91 m to the spear tip; 218 closed mesh objects, 10 `MAT-CH-EXA-*` materials (crimson, gold, leather, steel, ruby, cyan emission).*

![Veteran Citizen character preview: a grey-haired, moustached veteran in a dark greatcoat with gold pauldrons, a crimson sash, a gold eagle plate and a skull badge](visuals/character_citizen_preview.png)

*Veteran Citizen — 1.86 m; 227 objects, 14 `MAT-CH-CTZ-*` materials (charcoal, crimson, gold, skin, hair, steel); a stylised reading of the citizen-hero portrait, not a facial copy.*

![Markus Vellus character preview: a white-bearded chancellor in black and gold robes with a high collar, chains, a monocle-like red ember, a skull chalice and a skull-topped staff](visuals/character_markus_preview.png)

*Markus Vellus, Shadow Chancellor — head/hair ~1.85 m, collar tips 1.894 m, staff finial 2.12 m; 255 objects, 12 `MAT-CH-MKV-*` materials (robe, gold, bone, iron, leather, red lens, grey hair, skin).*

### Where they stand

- **Examinator-III** is the in-world Trial of Spirit. The GLB loads at `(-2.75, 0.02, 0.95)` (the Gate of Initiation in the main plaza); a cyan audience halo (torus, radius `0.62`) sits at his feet, his static label carries the name with the sub-line *Vetting Agent · Trial of Spirit*, and the whole group is the pickable entity **`entity_examinator`**. When the player is within **4.4** world units, the speech-bubble overlay wakes. He turns to face the sovereign every frame and idles with a small vertical bob (`0.022 m` at `1.4 rad/s`, damped to 20% under reduced motion). If the GLB fails to load, a console warning is logged and the trial bubble still works.
- **Markus Vellus** is the world entity **`entity_markus`** at `(2.2, -2.0)`: the GLB is loaded at `(2.2, 0.02, -2.0)` with a label and pickable binding, and replaces the articulated placeholder at that spot once it loads. Until then (or if the GLB is absent/blocked) the procedural Markus rig holds the spot.
- **Veteran Citizen** is the world entity **`entity_veteran_citizen`** at `(4.05, 5.72)`, category *Houses & Citizens*, with his own dossier entry and label. He is a static display, not a quest-giver; the Trial of Spirit is Examinator-III's.
- The other two GLBs are **static world characters**, not extra systems: no speech bubble, no duty, no save field. Only Examinator-III is wired into the trial and its verdicts. (The civic E2E asserts that all three character GLB payloads load over the network.)

### Audit and honest limits

`workflow.audit` ran in the same headless job with `self_intersect: true`:

| Audit | Objects | Tris | Result | Defects |
| :--- | :---: | :---: | :--- | :--- |
| Per-character mesh audit (three runs) | 218 / 227 / 255 | 15,042 / 15,708 / 16,746 | **pass / pass / pass**, `clean: true` | 0 boundary, 0 non-manifold, 0 degenerate, 0 loose verts/edges, 0 self-intersections, 0 inverted normals, 0 out-of-bounds, 0 empty; all normals checked |
| Scene audit (characters + studio) | 701 | 47,692 | **pass**, `clean: true` | same zero totals; 701 normals checked; `self_intersections_analyzed: true` |

- **Scope.** The mesh audit is per closed shell. The characters are built as **rigid parts that overlap at joints by design** (shoulder, neck, hip) — the same convention as the Civic Quarter kit — so the audit checks each mesh object's topology, not inter-object interference. It is **not** an assembly gate (`gate_*` was not run or claimed), not a rigging test, not a physics/collision pass and not a runtime performance certificate.
- **Static display models.** No skeleton, armature, skinning or animation is authored or exported (`animations: 0`, `skins: 0`). Poses are baked rigid-part poses; any "idle" in the world is applied to the whole group by the scene code (the Examinator's bob), not by an animation clip.
- **Stylised, not photographic.** Silhouettes, palette, costume iconography and props are matched to the portraits; facial likeness is not. No UVs or textures: materials are Principled BSDF colour/metallic/roughness with sparing emission. Preview renders include a studio floor/backdrop/lights that are **not** part of the exported GLBs. In the editable `.blend` the three character collections are spread `2.6 m` apart for review; the exported GLBs keep their origin at the feet.
- **Determinism and provenance.** The manifest stores `generatorSha256`, per-GLB SHA-256, per-preview SHA-256 and the audit totals. The manifest's `honestLimits` list repeats the points above in machine-readable form.

### Rebuilding the characters

```text
# DSH Blender plugin tool calls (not shell commands), from the repository root.
blender_run(action="submit", kind="headless", script_file="scripts/blender/civic_characters.py", preload="workflow.audit", workdir="<repo>", outdir="artifacts/blender-characters")
blender_run(action="wait", id="<jobId>")
blender_run(action="collect", id="<jobId>")
```

The job writes `public/models/examinator_iii.glb`, `public/models/civic_citizen.glb`, `public/models/markus_vellus.glb`, `scripts/blender/civic_characters.blend`, the three `docs/visuals/character_*_preview.png` renders and `docs/blender/civic_characters_manifest.json`. Set `CIVIC_CHAR_ONLY=examinator|civilian|markus` in the job environment to build one character while iterating; the delivery run builds all three. The previews use 1200 × 1200 EEVEE at 64 samples. The generated character previews are not part of the 97-plate `src/assets` gallery.

## IV. FF7-style field speech

The Trial of Spirit now plays out in the 3D world. `src/components/VettingSpeechOverlay.tsx` overlays the world while vetting is incomplete: the walking, the quarter and the Examinator stay visible behind a dark-glass speech UI. The overlay is the only place the authored inquiries are answered in the 3D view; the same deterministic inquiry engine still backs the Polity panel (`onAnswerVetting` is the single mutation entry point), and the Regula Octava bubble notes that the Trial can still be reviewed there.

**Props.** `campaign`; `nearAgent` (true inside the 4.4-unit radius); `onAnswerVetting(inquiryId, optionIndex)` returning `{ accepted, feedback }` (the same engine call the Polity panel uses); `onLaunchVettingDuel()`; and optional `onFocusAgent()` for the **Face Examinator-III** button.

![Live capture of the in-world Trial of Spirit: Examinator-III's black-and-gold GLB beside the plaza, the first inquiry in a right-hand speech balloon (Inquiry 1 of 4), an accepted verdict and Continue button beneath it, and the Examinator dossier below the world](screenshots/vetting-in-world-live.png)

*Live capture (`docs/screenshots/vetting-in-world-live.png`, 1440 × 900, from `tests/e2e/vetting-in-world.mjs`): the Examinator-III GLB, the first inquiry just answered, an **accepted** verdict with **Continue**, and the dossier/roster below the world.*

### Visual grammar

- **One inquiry balloon at a time**, in a right-aligned column over the world: the wrapper is `absolute right-0 top-0 z-30 w-full sm:w-[min(42%,560px)]`. On small screens it spans the width; on desktop it takes at most 42% (max 560 px), so the Examinator stays in view to the left. Only the balloons capture pointer events; the rest of the 3D city stays live.
- **FF7-style field name ribbon** pinned to the top edge (`EXAMINATOR-III · VETTING AGENT`), a CSS border-triangle speech tail pointing down at the speaker, a circular 2D portrait avatar with a live cyan dot, dark translucent glass (`bg-[#0B0C14]/93`, brass border, soft shadow), serif question text, a pillar chip, clause reference and `Inquiry N of 4` counter.
- **The authored reply list.** One button per authored option — **two or three**, never a fixed three. Across the four inquiries the authored counts are **3, 2, 2, 3** (ten replies in all). Each option is a serif row with a Roman-numeral badge (`I`, `II`, `III`) and a `▸` prompt; the row hover swaps brass for holo cyan.
- **The verdict.** On answer, the question stays visible and a second glass card appears below it: turquoise **Verdict · Accepted** (`data-accepted="true"`) or red **Verdict · Refused** (`data-accepted="false"`), with the engine's feedback. **Continue** resets the verdict; an accepted answer advances to the next pending inquiry (or the duel bubble), a refused one returns to the same inquiry. Focus moves to Continue when a verdict appears, then to the next balloon / duel prompt once Continue is pressed; there is no initial autofocus.
- **The call to arms.** When all inquiries are recorded and the duel has not been won, the balloon becomes the **Regula Octava** card (`vetting-duel-bubble`): “All four inquiries are recorded. Only the sand remains.” and a gold **Enter the Regula Octava Duel** button (`vetting-duel-cta-world`) that calls `onLaunchVettingDuel`. If the duel is already won but the trial is not sealed, a restrained seal-pending card (`vetting-seal-bubble`) appears instead.
- **When you are far away.** If the sovereign is outside the 4.4-unit radius, only a compact approach hint (`vetting-approach-hint`) renders — never the replies or the duel CTA. It says where Examinator-III waits and, when the parent passes `onFocusAgent`, offers **Face Examinator-III**: the world teleports the sovereign to `(-1.75, 2.15)`, marks him near and jumps to the `vetting` landmark.
- **World-side details.** The initial camera and selection at the vetting stage are the `vetting` landmark (*Trial of Spirit · Examinator*) and `entity_examinator`. The dynamic name sprites (Imperator, guards, citizens, NPC labels) are suppressed while vetting is incomplete so the close-up and balloon stay legible; full labels return when citizenship is sealed. The Examinator's own static label, cyan halo and GLB remain.
- **Accessible and quiet.** The question is a non-modal `role="dialog"` with a live status line for inquiry/pillar changes; a verdict is `role="status" aria-live="polite"`; motion is reduced under `prefers-reduced-motion`; the overlay runs no timers and no keyboard listeners (the Civic Post panel's `Escape` belongs to the role panel, not this overlay).

The complete protocol — every inquiry, its options and the engine's acceptance rules — is in [`docs/civic-life-and-quarter.md`](civic-life-and-quarter.md) §III; the visual contract and its tests are in `src/game/vettingSpeechOverlayUi.test.ts` (8 tests).

### Test ids

`vetting-speech-overlay` (root) · `vetting-approach-hint` · `vetting-speech-bubble` · `vetting-choice-<idx>` (0..n−1) · `vetting-verdict-bubble` with `data-accepted` · `vetting-verdict-continue` · `vetting-duel-bubble` · `vetting-duel-cta-world` · `vetting-seal-bubble` (edge state).

## V. The battle swirl

`src/components/BattleTransition.tsx` is a purely visual overlay (`aria-hidden="true"`, `pointer-events-none`, fixed at `z-[95]`) that covers the hand-off into and out of the combat theater. App owns its state; the component never touches combat state.

- **Modes:** `enter` and `exit`, passed with a `label`. Enter reads **Battle Start** with the kicker *Tactical field opening*; exit reads **The City Waits** with *Returning to the city*.
- **Labels:** on enter, `Regula Octava · Vetting Duel`, `Alley Brawl`, `The Amphitheatrum` or `Tactical Field` (chosen from the active `combat.missionType`); on exit, `The City of Atlantis`.
- **Motion:** a dark veil with a bright cyan-to-white iris flash, a large rotating conic aether swirl (cyan / gold / violet), top and bottom letterbox bars, and a cut-in title that scales down and sheds letter-spacing. All of it is CSS animation: `.battle-transition` fades over **1050 ms**; the swirl runs **980 ms**, the iris **900 ms**, the bars **1000 ms** and the title **1020 ms**.
- **Lifetime:** the component calls `onDone` after **1080 ms** (not 1050 ms — that is the fade's duration); under `prefers-reduced-motion: reduce` the CSS animations are disabled and the overlay dismisses after **240 ms**.
- **Trigger:** an App effect watches `theater` transitions. When the theater becomes `combat` from a non-combat theater it sets `enter` and calls `audioEngine.playBattleCall()`; when it leaves combat it sets `exit` (no extra audio call). The overlay is mounted while state is non-null and unmounts on `onDone`.
- **What the E2E proves:** `tests/e2e/vetting-in-world.mjs` waits for `[data-testid="battle-transition"][data-mode="enter"]` after the duel CTA, then for `combat-arena-3d` and for the transition to be gone. **No screenshot of the transient overlay is committed** — it lasts about a second and is covered by the E2E assertions, not by a still.

## VI. The hostile score

All audio stays procedural Web Audio; no asset files and no network. The changes this pass are in `src/game/musicEngine.ts`, `src/game/audio.ts` and their wiring in `src/App.tsx`.

### The world mood — “Vigil of Ash”

`MUSIC_MOODS.world3d` is now **Vigil of Ash**: `rootMidi: 37`, the **PHRYGIAN** scale (`[0, 1, 3, 5, 7, 8, 10]`), **62 BPM**, layers `{ pad: 0.58, choir: 0.55, harp: 0.12, drums: 0.42, bell: 0.35 }`, percussion pattern `[1, 0, 1, 1, 0, 1, 1, 0]` and **`ambience: 0.34`**. App calls `musicEngine.setMood(theater)`, so the city carries this low, chromatic, choir-heavy watch whenever `world3d` is on screen.

The combat mood **Cruor** (`rootMidi: 40`, PHRYGIAN, 92 BPM, drums `0.9`) gains the matching hostile bed at **`ambience: 0.28`**. All other moods are unchanged.

### The hostile bed

The ambience is a new optional `MoodConfig.ambience` (0–1) consumed in the composer's per-step schedule. When a mood sets it above `0.02`:

- **Crowd swell** — on step 0 every bar: a two-second seeded noise buffer (`mulberry32(0xc0ffee)`) looped through a bandpass (`Q 0.72`) whose frequency sweeps `210 → 470 → 290 Hz`, swelling over 0.85 s and fading out around 3.5 s. Gain is scaled by the mood's ambience (`0.085 × amount` peak). It is the sound of a thousand throats behind the walls, never a sampled crowd.
- **Iron clank** — on step 5 with a 62% chance, and a second, quieter pass on step 2 with a 30% chance (offset `+0.11 s`): three short tones (`1320 Hz` square, `1890 Hz` triangle, `690 Hz` sawtooth) — distant chains and gates, scaled by ambience.
- The seeded random keeps the sequencing reproducible; the noise buffer is created once per engine.

### Field cues

- **`audioEngine.playBattleCall()`** — the FF7-style battle call: a sawtooth brass plunge (`92 → 44 Hz`), a triangle sub (`138.5 → 69 Hz`), a rising sawtooth sweep (`277 → 554 Hz`) and a sine shimmer (`1108 → 277 Hz`). App fires it exactly on the non-combat → combat transition, alongside the `enter` transition.
- **`audioEngine.playVettingVerdict(accepted)`** — the Gate's verdict. Accepted: a bright two-note seal (`554.37 → 622.25 Hz` sine, then `739.99 → 880 Hz` triangle). Refused: a low dissonant pair (`146.83 → 110 Hz` sawtooth and `155.56 → 103.83 Hz` square). Wired to both `onAnswerVetting` entry points — the in-world overlay and the Polity panel — so a verdict sounds the same wherever it is given.
- **Relation to the arena audio.** The arena's own `arenaAudio.ts` cue system — the crowd-murmur bed driven by the live crowd meter, the war horn, the `ARENA_SFX_CUES` catalogue — is documented in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) and is unchanged by this pass. The new `musicEngine` ambience and the two `audioEngine` cues are the global score and field layer that sit beneath/alongside it; they do not replace the arena's live cues or its crowd-driven sound.

## VII. Verification and provenance

```bash
# Documentation integrity (one H1, directory, links, unique art, legacy guards)
./node_modules/.bin/tsx --test src/game/docs.test.ts
./node_modules/.bin/tsx --test src/game/docParityRegistry.test.ts
./node_modules/.bin/tsx --test src/game/artworkCatalog.test.ts

# The new in-world speech overlay contract (8 tests)
./node_modules/.bin/tsx --test src/game/vettingSpeechOverlayUi.test.ts

# Focused real-browser proofs (headless Chrome via CDP; SWIFTSHADER for software WebGL)
E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1 node tests/e2e/vetting-in-world.mjs
E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1 node tests/e2e/civic-role-open-world.mjs
```

- **`vetting-in-world.mjs`** — the vetting stage opens 3D Imperium; the Examinator GLB is requested; the overlay/question renders with at least two replies; four inquiries are answered (choosing the aligned first reply each time, expecting `data-accepted="true"`); the duel bubble and CTA appear; the `enter` battle transition leads to `combat-arena-3d` (the Regula Octava duel) and the transition clears. It writes `docs/screenshots/vetting-in-world-live.png`.
- **`civic-role-open-world.mjs`** — the citizen-stage civic proof (three posts, one duty resolved and persisted, office switch to Vetting Agent changes the duty ids, no War Table in the nav, Civic Quarter GLB load, and all three character GLBs load). It also captures the current `civic-role-quarter-live.png` (1440 × 1120 top-page), `civic-role-panel-live.png` (1440 × 900) and `civic-quarter-world-live.png` (1158 × 612 canvas).
- **Audio coverage.** The new cues and ambience are procedural Web Audio guarded for non-browser runs; no unit test asserts their synthesis (the music/audio tests were not changed in this pass), so the audio is documented from the source and not claimed as test-proven.
- **Character art:** the source of truth is `docs/blender/civic_characters_manifest.json`; its `generatorSha256` matches `scripts/blender/civic_characters.py`, and its GLB/preview SHA-256 fields are checked into the manifest. The previews are in `docs/visuals/character_*_preview.png`; the GLBs in `public/models/`.
- **No screenshot of the battle transition is committed.** The only new screenshots this pass are the four in `docs/screenshots/` (the three from the civic E2E and `vetting-in-world-live.png` from the vetting E2E).

## VIII. Source map

| Area | Where |
| :--- | :--- |
| World atmosphere (spires, skyline, eclipse, blood/pennants/spectators/arena spires/hologram, dust), layout, camera, Examinator/Markus/citizen GLB loading | `src/components/ImperiumWorld3DView.tsx` |
| Battle-transition CSS (`battleTransition*`) | `src/index.css` |
| Ink-edge outlines (`addInkOutline`, `EdgesGeometry`, `LineSegments`) | `src/components/ImperiumWorld3DView.tsx` |
| Movement bounds / extended quarter walk | `src/components/world3d/worldSimulators.ts` (`SOVEREIGN_BOUNDS`) |
| In-world Trial of Spirit overlay | `src/components/VettingSpeechOverlay.tsx` |
| FF7-style battle transition | `src/components/BattleTransition.tsx`, mounted in `src/App.tsx` |
| Battle call / verdict cues | `src/game/audio.ts` (`playBattleCall`, `playVettingVerdict`) |
| World/combat mood, ambience (`Vigil of Ash`, `Cruor`) | `src/game/musicEngine.ts` (`MUSIC_MOODS`, `crowdSwell`, `ironClank`) |
| Character generator, editable scene, manifest | `scripts/blender/civic_characters.py`, `scripts/blender/civic_characters.blend`, [`docs/blender/civic_characters_manifest.json`](blender/civic_characters_manifest.json) |
| Character GLBs / previews | `public/models/examinator_iii.glb`, `public/models/civic_citizen.glb`, `public/models/markus_vellus.glb`, `docs/visuals/character_*_preview.png` |
| Reference plates | `src/assets/images/title_bg_1796062836752.jpg`, `palace_throne_holograms.jpg`, `gladiator_duel_spectacle.jpg`, `lore_culture_amphitheatre_1796066281896.jpg`, `lore_doctrine_basilica_1796066279679.jpg`, `lore_forum_dynasty_1796066305251.jpg`, `citizens_houses_promenade.jpg`, `rival_leaders_cabal.jpg`, `lore_swarm_consensus.jpg`, `lore_sanctuary_aether_1796066304415.jpg`, `lore_sentient_arena.jpg` |
| Overlay unit suite | `src/game/vettingSpeechOverlayUi.test.ts` |
| Arena stagecraft & audio (the high-water mark, authoritative) | `src/components/scene3d/arenaEnvironment.ts`, `src/game/arenaAudio.ts`, [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) |
| Civic roles, the Trial protocol, layout flow, save | [`docs/civic-life-and-quarter.md`](civic-life-and-quarter.md) |

- See also: [docs/civic-life-and-quarter.md](civic-life-and-quarter.md), [docs/arena-breeding-gambling.md](arena-breeding-gambling.md), [docs/gameplay-complete-guide.md](gameplay-complete-guide.md), [docs/artwork-gallery.md](artwork-gallery.md), [docs/office-practica.md](office-practica.md), [docs/ai-architecture-multi-llm-and-testing.md](ai-architecture-multi-llm-and-testing.md)
