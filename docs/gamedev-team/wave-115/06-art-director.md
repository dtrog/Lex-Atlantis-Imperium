# Wave 115 — Art Director: the Umbra's Visual Identity (the Thread, the Pale Scholar)

## Verdict

**The doctrine and the plates are a coherent, strong art direction; the shipped game is not wearing it yet.** "Shadow Before the Word" ([doctrine/atlantis-jungen.md:376–491](../../../doctrine/atlantis-jungen.md)) asks for ink, basalt, soot, **one muted shadow-violet thread**, a hooded pale youth younger than the adult cast, and a thread glyph — "The Jungen whisper; they never glow" (`:410–413`). The Wave-111 plates and `jungen_umbra.glb` get most of the way there on paper. The three surfaces where a player actually meets the Jungen — the Concilium Umbrae panel's darkness meter, the Shadow Palette, and the Zersetzung 3D overlay — are still the Mädchen's lilac, the palace's holo-violet and the arena's amber. The thread glyph exists on **no** shipped surface. In the walkable world the "pale scholar" is one static 1.72 m statue on the east flank of the Vanguard's yard.

What holds and must not regress:

- **The plates are the house style at its best.** The [umbra dais plate](../../../src/assets/images/lore_atlantis_jungen_umbra_dais.jpg) (eclipse, ink-woodcut city, violet thread sigil + spool on a basalt table), the [two schools plate](../../../src/assets/images/lore_atlantis_jungen_two_schools.jpg) (bronze Vanguard vs pale hooded Jungen back to back), the [street whisper plate](../../../src/assets/images/lore_atlantis_jungen_street_whisper.jpg) (shadow-violet threads from the boy's mouth into the citizen's ear) and the [Concilium plate](../../../src/assets/images/lore_atlantis_jungen_concilium.jpg) (one violet candle, rows of ink cowls, one pale kneeling initiate) *are* "Shadow Before the Word". The **pale scholar reads clearly on the plates**; do not redraw them.
- **The model's core silhouette is right in kind:** hood up, swept collar, ink cloak, basalt tunic, crimson sash, `#5c3a72` thread to a spool, spiral sigil on the cloak back (`scripts/blender/jungen_umbra.py:625–650`, GLB extras `palette.shadowViolet #5c3a72`).
- **The world dais already uses the right motifs** at 0.84 × 0.7 m: basalt plinth, thread strip, wound spool, sigil, violet label ([ImperiumWorld3DView.tsx:6621–6657](../../../src/components/ImperiumWorld3DView.tsx)).
- **The doctrine itself needs no edit.** It is specific enough to implement line-for-line; every gap below is an implementation gap.

What does not hold:

| # | Gap | Measured / shown | Cost |
| :---: | :--- | :--- | :--- |
| 1 | Darkness meter is an amber/coral bar, not `#4a2c5e → #10121d` | `JungenOperationsPanel.tsx:31–34`, `:139–154` vs doctrine `:458–465` | token + ~10 lines |
| 2 | "The Shadow Palette" is still the Mädchen's lilac/magenta card | `SchoolStrikePanel.tsx:177,233–242`; `JungenOperationsPanel.tsx:197,239–252` | class swap, Jungen branch only |
| 3 | Zersetzung 3D overlay is holo-violet and contains **no Junge** | `Zersetzung3D.tsx:180,252,261,330–351,369` vs doctrine `:424–439` | one palette block + glyph |
| 4 | The thread glyph — the heraldic mark — exists nowhere in `src/` | `ImperiumWorld3DView.tsx:6657` uses an octahedron; grep → no `threadGlyph`; doctrine `:417–422` | one SVG + one line geometry |
| 5 | The 3D Junge is a lone static 1.72 m statue on the Vanguard's flank | `ImperiumWorld3DView.tsx:518–522,6616–6657`; [wave-113/02-jungen-stage.md:21](../wave-113/02-jungen-stage.md) | runner-up (3D) |

**Flagship idea in one line — "Give the Junge his own dark": one shadow-violet thread, drawn once as a glyph, on an ink-and-basalt card — take the lilac, the amber and the holo ring off him.**

**Answer in one line:** **W2-UMBRA-THREAD-115-06** — re-token the three Junge surfaces and the dais to the doctrine palette, add the single `ThreadGlyph`, and prove it with one screenshot E2E that samples the pixels.

Severity: P0 crash/data loss · P1 blocks the gates / primary loop · P2 real but recoverable art defect · P3 polish. No P0 in this seat's scope.

## Evidence inspected

**Read window.** 2026-12-25 07:37–07:45 CET; `git rev-parse --short HEAD` = **e02c749**. Read-only seat: no git write, no app/test change, no browser, no Blender/GIMP, no `npm test`/`lint`/`build`. The worktree is dirty from prior waves (`git status --short`: `M` on App.tsx, ImperiumWorld3DView.tsx, JungenOperationsPanel.tsx, PolityView.tsx, scripts/blender/jungen_umbra.py; `??` GLB, preview, plates); all anchors are this worktree snapshot.

**Doctrine.** [doctrine/atlantis-jungen.md](../../../doctrine/atlantis-jungen.md) `:376–491` read in full (silhouette, palette, thread motif, Zersetzung overlay, darkness meter, palette gates), plus `:12`, `:18`. Wave-111 [00-synthesis.md](../wave-111/00-synthesis.md) and close-out; [wave-113/02-jungen-stage.md](../wave-113/02-jungen-stage.md). Note: the Wave-111 text names `doctrine/atlantis-jungen-art.md`, which is **deleted** in this worktree (`git status: D docs/atlantis-jungen-art.md`); the art direction now lives at `:376–491` of the Jungen doctrine.

**Source read (current worktree).** `src/components/JungenOperationsPanel.tsx` (whole panel, `:31–35` meter colour, `:139–154` bar, `:197` psychiatrist button, `:239–252` header copy); `src/components/SchoolStrikePanel.tsx` (whole file, `:46–52` disjoint methods, `:162–177` buttons, `:233–248` card); `src/components/Zersetzung3D.tsx` (scene build `:112–180`, `:252–261`, overlay `:328–376`); `src/components/ImperiumWorld3DView.tsx` (`:518–522` site/constants, `:1189–1197` entity, `:6616–6697` dais, `:6728–6740` GLB swap/label); `src/App.tsx` (`:3887–3918` Junge handlers, `:5230` Zersetzung mount); `src/game/jungeTargetOps.ts` (`:84–112` method table); `src/game/jungenStage.test.ts` (pins); `scripts/blender/jungen_umbra.py` (`:625–650` materials); `src/game/artworkCatalog.ts` (`:455–475`).

**Images viewed with `read_image` (7 of 14 Jungen plates).** [character_jungen_umbra_preview.png](../../visuals/character_jungen_umbra_preview.png) (1200²), `lore_atlantis_jungen_umbra_dais.jpg`, `..._darkness_meter.jpg`, `..._two_schools.jpg`, `..._street_whisper.jpg`, `..._elite.jpg`, `..._concilium.jpg`. **Not viewed (palette not measured):** council, street, zersetzung, mission_board, asylum_march, psychiatrist, cell, acta_poster.

**Measurements run here (node + PIL, read-only).**

| Hex | Where it reads | Rel. luminance | ΔRGB to holo `#c792e8` | ΔRGB to thread `#5c3a72` |
| :--- | :--- | ---: | ---: | ---: |
| `#4a2c5e` | doctrine thread low | 0.041 | 212 | 30 |
| `#5c3a72` | doctrine thread high / GLB base | 0.065 | 182 | 0 |
| `#c792e8` | forbidden holo violet | 0.385 | 0 | 182 |
| `#B58AD9` | world label `JUNGEN_UMBRA_LABEL_COLOR` | 0.330 | **25** | 158 |
| `#B778D6` | Zersetzung3D text | 0.284 | **35** | 149 |
| `#E6C7F5` | Shadow Palette / Jungen panel text | **0.643** | 63 | 237 |
| `#7b4fa6` | world thread mat `jungenThreadMat` | 0.126 | 121 | 64 |
| `#C9A85A` | darkness amber | 0.412 | 144 | 157 |
| `#F08E8E` | darkness coral + threshold marker | 0.398 | 99 | 172 |
| `#22ccb8` | doctrine cyan sliver / knot | 0.470 | 181 | 172 |

Bright-purple pixel share (PIL, 344×192, HSV hue 0.70–0.88, S>0.25, V>0.55; mid-lilac band 0.18<V≤0.55):

| Plate | bright purple | mid lilac | bright cyan |
| :--- | ---: | ---: | ---: |
| `lore_atlantis_jungen_elite.jpg` | **0.72 %** | 5.55 % | 0.00 % |
| `..._umbra_dais.jpg` | 0.00 % | 2.91 % | 0.84 % |
| `..._two_schools.jpg` | 0.00 % | 0.08 % | 0.46 % |
| `..._concilium.jpg` | 0.00 % | 0.12 % | 0.13 % |
| `character_jungen_umbra_preview.png` | 0.03 % | 2.35 % | 0.02 % |

**GLB header read.** `public/models/jungen_umbra.glb` 411,636 B · 196 meshes · 26 materials · **skins 0, animations 0** · extras `heightM 1.72`, `rig: "none (static display model)"`, `textureEmbedded false`. `public/models/madchen_vanguard.glb` 635,780 B · 387 meshes · skins 0, anims 0 — **but** the Vanguard in world is the skinned `heir_female` living cast (per the swap block `:6610–6620`), while the Junge has no such upgrade.

**Commands.** `grep -rn -i -E "threadGlyph|thread glyph" src ...` → no hits; `grep -rln -i jungen tests/e2e` → nothing; `ls docs/screenshots | grep -iE "jungen|umbra|school|zerset"` → empty; `stat` of the four component files → all mtimes before this read (07:32:44, 06:43:28, 00:07:00, 06:11:36).

### Palette conformance vs doctrine `:394–413`, `:483–491`

| Doctrine token | Where it reads now | Verdict |
| :--- | :--- | :---: |
| Thread accent `#4a2c5e`/`#5c3a72` — "the one new hex family" | GLB `violet` base is `#5c3a72`, yes (`jungen_umbra.py:638`); `violet_hi` = v×2.6 emission 2.6; world mat `0x7b4fa6`; label `#B58AD9`; **absent from every Jungen UI string** | partial |
| Darkness meter: `#4a2c5e → #10121d` fill on basalt, glyph at 85, cyan sliver, 5 tier labels | amber `#C9A85A` / `#E6B58C` / coral `#F08E8E` on `#261E23`, coral threshold px, no glyph, no sliver, no tiers | **breaks** |
| Zersetzung: ink `#10121d` panel, 2 px basalt border, thread glyph corner, soot shadow, `#ffcf78` speaker label, `#22ccb8` whisper tail | `#E6C7F5` h2, `#B778D6` text, `#6E487D` border + button, `rgba(183,120,214,0.45)` glow, `0xb778d6` bursts; `#050407` full-screen backdrop | **breaks** |
| "No holo-violet bleed — `#c792e8` appears nowhere" | no literal `#c792e8` token; but `#E6C7F5` (L .643 — **brighter than holo**), `#B778D6` (Δ35), `#B58AD9` (Δ25) all sit in that family; elite plate 0.72 % bright purple | **breaks in effect** |
| ink / basalt / soot silhouette | GLB ink cloak + basalt tunic — with gold piping, crimson sash, cyan holo ring | conforms, drift |
| Thread glyph: closed eye + needle + knot, `#4a2c5e` + cyan knot | no shipped instance; dais sigil is `OctahedronGeometry(0.03, 0)` | **missing** |
| Silhouette: 1.45–1.55 m, cowl *half-hides* the face | 1.72 m measured (`heightM` + wave-113), pale face fully visible in a wide gold-edged hood | **breaks** |

### File state at this read (`stat`, CET, 2026-12-25)

| File | mtime | Bytes | Role in this reading |
| :--- | :---: | ---: | :--- |
| `doctrine/atlantis-jungen.md` | 07:06:08 | 26,893 | art direction `:376–491` (renamed from docs/, modified) |
| `src/components/SchoolStrikePanel.tsx` | 07:32:44 | — | Jungen branch; most recent source read |
| `src/components/ImperiumWorld3DView.tsx` | 06:11:36 | — | dais, label, GLB slot |
| `src/components/JungenOperationsPanel.tsx` | 06:43:28 | — | meter, psychiatrist button, header copy |
| `scripts/blender/jungen_umbra.py` | 05:38:43 | 87,711 | material table |
| `public/models/jungen_umbra.glb` | 05:39:02 | 411,636 | static 1.72 m model |
| `docs/visuals/character_jungen_umbra_preview.png` | 05:39:12 | 1,411,645 | 1200² preview (JPEG bytes despite .png) |
| `src/assets/images/lore_atlantis_jungen_elite.jpg` | 05:31:54 | 1,133,830 | roster portrait; brightest-violet plate |
| `src/assets/images/lore_atlantis_jungen_umbra_dais.jpg` | 06:24:01 | 886,009 | the dais set piece |
| `src/components/Zersetzung3D.tsx` | 00:07:00 | — | **predates** the Jungen work — inherited holo palette |

Every source mtime precedes the read window (07:37–07:45), so no file I quote was being written while I read it. The absence of any Jungen `.png` in `docs/screenshots` is why this review leans on the preview and the build block rather than a live frame.

### What I would keep unchanged

- The four plates named in the Verdict, and the thread-through-the-ear composition of the street-whisper plate — that single image is the art direction; point every retheme at it.
- The doctrine's "Not the hologram" paragraph (`:410–413`) and the five palette gates (`:483–491`) verbatim; they are exact enough to test.
- The dais's sizing, site arithmetic and test pins (`src/game/jungenStage.test.ts`) — the plinth is the right size and clearances; only its *comp* and colour are in question.
- The GLB's cloak / tunic / sash value structure and the spiral sigil on the cloak back; no rebuild is asked for.
- The Mädchen surfaces: the Wave-115 disjoint-methods filter (`SchoolStrikePanel.tsx:44–52`) is a gameplay fix and correct — leave the Mädchen branch's gold/magenta untouched.

### Open questions for the Lead

- Does the Wave-2 write scope own `SchoolStrikePanel.tsx`'s Jungen branch, or does a gameplay seat already hold that file this wave? The Jungen branch is a class-string swap and safe to co-edit if scoped.
- Should the Junge's own Zersetzung strike (`App.tsx:3900–3918`, toast only) open the re-skinned `Zersetzung3D` scene, or is that deliberately the general propaganda preview only? Art direction needs the overlay to exist once; wiring it to the Jungen strike is a small follow-up, not part of this task.
- Is the elite plate's glow (AD-115-07) intentional "elite = the one who glows", or should the roster portrait move to the dais plate? The doctrine has no exemption for elites.

## Findings

| ID | Sev | Finding | Evidence (file:line / measurement) | Fix |
| :--- | :---: | :--- | :--- | :--- |
| AD-115-01 | P1 | **The darkness meter is not the doctrine bar.** It is an amber → apricot → coral fill on a warm conic dark (`#261E23`), threshold a **coral** 1 px line, no thread glyph, no cyan sliver, no tier labels. The first number a player reads for the Jungen teaches "Mädchen bar recoloured". | `JungenOperationsPanel.tsx:31–35` (`#F08E8E` ≥85, `#E6B58C` ≥60, `#C9A85A` else); `:139–154` bar (bg `#261E23`, threshold `#F08E8E` at `left: 85%`); doctrine `:458–465` (gradient, glyph, sliver, **Shadowless / Cunning / Dark / Umbrae / Seized**). No tier word exists in the file. | Fill `linear-gradient(90deg,#4a2c5e,#10121d)` at width%; basalt `#1e1d26` bar; glyph at `left:85%`; 1 px `#22ccb8` leading sliver; tier label from value. |
| AD-115-02 | P1 | **"The Shadow Palette" is the Mädchen's card with its title swapped.** Same `#5C3148` border, `#E6C7F5` h3/strong, `#6C4262`/`#241627`/`#E6C7F5` method buttons, `#7A5630/#231710/#F5DBA0` roll button; the Concilium panel repeats the border and lilac strong; the psychiatrist button is the same violet. The "shadow-violet" family appears zero times in both files. | `SchoolStrikePanel.tsx:177` (method btn), `:199` (roll btn), `:233` border, `:236–237` h3, `:240–242` copy; `JungenOperationsPanel.tsx:197` psychiatrist btn, `:239` border, `:250` `#E6C7F5` strong. | Add Jungen-variant class strings from shared tokens; leave the Mädchen branch untouched. |
| AD-115-02b | P2 | **The copy sells four methods to a Junge who has two.** The Concilium panel and Shadow Palette both say "assassinate, Zersetzung, torture, humiliate" while the filtered Jungen list is torture + Zersetzung only (`SCHOOL_METHODS` `:49–52`) and the engine table has only those two. The Jungen reads as a Mädchen reskin in words as well as colour. | `SchoolStrikePanel.tsx:240–242`; `JungenOperationsPanel.tsx:244–251`; `SchoolStrikePanel.tsx:46–52`; `jungeTargetOps.ts:84–112` (`JUNGE_STRIKE_METHODS = ['zersetzung','torture']`). | School-aware sentence built from the filtered list. |
| AD-115-03 | P1 | **The Zersetzung 3D overlay is holo-violet, not the ink-smudge whisper — and the Junge is not in it.** Full-screen `#050407` modal; lilac h2 + `#B778D6` sub, `#6E487D` verdict-card border with `rgba(183,120,214,0.45)` glow, `#6E487D→#8a5a9e` button; whisper bursts `MeshStandardMaterial({color:0xb778d6, emissive:0x7a3aa0})`, hit flash `0xb778d6`. Four `shadow_agent` observers close in (`:135–140`), no hooded Junge, no speaker label, no whisper-tail. Also unreachable from the Jungen's own strike: the only `Zersetzung3D` mount is driven by the Polity agent "Watch … in 3D" button. | `Zersetzung3D.tsx:328,330–331,350–351,369`; `:180,252,261`; `:135–140`; `PolityView.tsx:3265`; `App.tsx:3900–3918` (Jungen strike → `showToast` only), `:5230` mount; doctrine `:424–439`. | Ink panel `#10121d`, 2 px basalt border, soot shadow, glyph corner, `#ffcf78` speaker, `#22ccb8` tail; `0xb778d6` → `0x5c3a72`; make one observer the Junge silhouette (reuse `buildArticulatedHumanoid`). |
| AD-115-04 | P1 | **The thread glyph — the Jungen's heraldic mark — exists on no shipped surface.** The dais mark is an octahedron; the meter marker is a coral 1 px line; the Zersetzung card corner has nothing. The one logo the school was given is not drawn anywhere. | `ImperiumWorld3DView.tsx:6657` `new THREE.OctahedronGeometry(0.03, 0)`; `JungenOperationsPanel.tsx:149–152`; grep for `threadGlyph|thread glyph` in `src` → 0 hits; doctrine `:417–422`. | One `ThreadGlyph.tsx` (closed-eye + needle + knot, `#4a2c5e` stroke, `#22ccb8` knot), reused in meter, overlay corner, dais inlay. |
| AD-115-05 | P2 | **The world presence is a statue, not a fantasy.** One static 1.72 m figure on a 0.1 m basalt dais at the east flank of the **Mädchen yard**; no Concilium, no hooded watchers, no violet candle, no street. Label `#B58AD9` (Δ25 from holo violet) and thread mat `0x7b4fa6` (L .126) are both brighter/lilac-ward than the thread family; entity blurb calls him a watcher of the Vanguard drill, so the world copy frames him as yard guard. | `ImperiumWorld3DView.tsx:518–522`, `:6616–6657`, `:6683–6684`, `:1194`; `jungenStage.test.ts` pins `JUNGEN_UMBRA_SITE {9.78, 11.8}`, 1.72 m ±0.01, 0 anims; doctrine `:387–392` (1.45–1.55 m), `:401–402`. | Runner-up W2-UMBRA-POST-115-06 below; minimum now: label → `#7a5a9a`-class and mat → `#5c3a72`. |
| AD-115-06 | P2 | **The GLB reads "hooded holo-mage", not "muted shadow".** Wide gold-edged hood shows the whole pale face (doctrine: cowl *half-hides* it); a bright cyan glowing **holo ring** floats above the left palm; the thread lacing/needle line is bright lilac via `violet_hi` (v×2.6, emission 2.6) and gold piping runs the whole cloak; 1.72 m vs 1.45–1.55 m; no scholar prop (no tablet, scroll, letters) — only needle, thread, spool. | `jungen_umbra.py:625–650` (`v_hi = min(1, c*2.6+0.015)`, `emission_strength=2.6` on `violet_hi`, `4.5` on `cyan_hi`), `:689–691` comment "small cyan holo spool above the open left palm"; GLB extras `heightM 1.72`; preview image. | Not a rebuild: dim `violet_hi`/`cyan_hi` emission toward `#5c3a72`/`#3ee8d2`, drop the holo ring to a dim spool, rescale in the loader to 1.50 m, add one scroll/tablet at the hip. |
| AD-115-07 | P3 | **The Junge's own roster portrait is the one plate that glows holo.** The `entity_jungen_umbra` image is the elite plate, the only Jungen plate with bright-purple pixels (0.72 % vs 0.00 % on dais / concilium / two-schools); its raised hand glows violet, a braided violet sigil glows on the chest, neon halo rings sit over the roofs. "The Jungen whisper; they never glow." | `ImperiumWorld3DView.tsx:1195` `imagePath: ASSET_PATHS.loreAtlantisJungenElite`; PIL table above; doctrine `:410–413`. | Repaint the elite plate's glow to muted `#5c3a72`/cyan thread, or use the dais plate as the entity card image. |
| AD-115-08 | P3 | **No witness: no Jungen E2E, no Jungen screenshot, so palette gate 3 ("a recaptured street-dialogue frame must hold the palette") has never been produced.** | `grep -rln -i jungen tests/e2e` → empty; `ls docs/screenshots | grep -iE "jungen|umbra|school|zerset"` → empty; doctrine `:490–491`; wave-111 close-out "Unverified: no browser E2E shows the new plates or model in-game". | The single focused E2E + saved live PNG of Acceptance 5. |

**Reading the findings.** AD-115-01/02/02b are one cause: the Jungen screens were built before the art direction existed (Wave 114 UI, Wave 111 art) and never re-tokenised; all are string-level fixes. AD-115-03 is inherited, not new: `Zersetzung3D` predates the Jungen (mtime 00:07) and was never touched by the Jungen work — the palette and one observer are the whole fix. AD-115-04 is the cheapest branding win in the wave: one SVG path used three times. AD-115-05/06 are the world half, and they are why the "pale scholar" does not yet read in the 3D world: the model gives you a pale face and a hood, but no scholar and no darkness around him.

### Art direction — what would make the fantasy read in the 3D world

The plates work because they stage a **relationship**: a pale hooded boy in the dark, a thread between his fingers and someone else's ear. The world shows a **statue**. Five cues, all in the world's existing grammar (gothic ink-woodcut, warm-gold civic light), would carry it at normal orbit distance without the label:

1. **Ground it as the Concilium's first shadow.** Replace the plinth-on-the-Vanguard's-flank with a sunken basalt niche: three hooded watcher silhouettes in a shallow arc (reuse `buildArticulatedHumanoid` with ink material), one violet candle point light (`#4a2c5e`) pooling only on the dais, the thread glyph inlaid flat in the stone (~0.9 m wide). An ink island against the gold-rimmed yard says "the shadow council of sons" from 12 m away.
2. **One thread in the world.** A single unlit line (`#5c3a72`, no bloom) from the needle in his right fist to the ear of the nearest passer-by, or to the spool. It should be the only violet in frame. That one line is the Zersetzung fantasy.
3. **Scale and cowl = the story.** Drop him to 1.50 m in the loader (doctrine 1.45–1.55 m, Vanguard 1.86 m) — the gap is the read. Lower the hood brim a few degrees (or add a simple shadow plane) so the eyes sit in the cowl, not the whole gold-framed face.
4. **Give the pale scholar something to have read.** One wax tablet, scroll or folded letter-stack at the hip; the entity copy already promises he "notes what the daylight misses" (`ImperiumWorld3DView.tsx:1194`), but the model has no bookish prop — needle + spool + thread alone read as a tailor.
5. **Violet rim only.** Do not add lights: he is the one figure in the world whose rim reads violet instead of gold. Gold is the speaker label and the Vanguard's warmth; the Junge never glows.

## Wave-2 task

**W2-UMBRA-THREAD-115-06 — "one shadow-violet thread, drawn once": take the Mädchen's lilac and the palace's holo-violet off the Junge, and put his glyph on every surface.**

- **Goal.** The Junge's three interactive surfaces (darkness meter + Concilium Umbrae panel, the Shadow Palette, the Zersetzung 3D overlay) and the world dais read in the doctrine palette, and the thread glyph of `doctrine/atlantis-jungen.md:417–422` exists as one shared component used in three places. No new gameplay, no new likeness.
- **Files (write scope).** `src/game/jungenPalette.ts` (new — tokens, forbidden list, tier cutoffs 0/25/50/75/85); `src/components/ThreadGlyph.tsx` (new — closed eye + needle + knot, `#4a2c5e` stroke, `#22ccb8` knot); `src/components/JungenOperationsPanel.tsx`; `src/components/SchoolStrikePanel.tsx` (Jungen branch only); `src/components/Zersetzung3D.tsx`; `src/components/ImperiumWorld3DView.tsx` (label colour, `jungenThreadMat`/`jungenThreadDarkMat` hex, octahedron at `:6657` → glyph inlay — no geometry rewrite); `src/game/jungenPalette.test.ts` (new); `tests/e2e/jungen-umbra-look.mjs` (new). Lead only: `scripts/test-parity-manifest.json`.
- **Acceptance.**
  1. Palette gate test: in the Jungen branches none of `#5C3148`, `#6C4262`, `#241627`, `#E6C7F5`, `#261E23`, `#F08E8E`, `#C9A85A`, `#E6B58C`, `#B778D6`, `#6E487D`, `0xb778d6`, `rgba(183,120,214` survive; the tokens `#4a2c5e`, `#5c3a72`, `#22ccb8`, `#10121d`, `#1e1d26` are present; the Mädchen branch strings are byte-identical (asserted).
  2. Darkness meter: fill `linear-gradient(90deg,#4a2c5e,#10121d)` at width %, basalt `#1e1d26` bar, thread-glyph marker at `left: 85%`, a 1 px cyan `#22ccb8` leading-edge sliver, and the tier label from the value — Shadowless <25, Cunning <50, Dark <75, Umbrae <85, Seized ≥85 (doctrine `:464–465`). Existing `data-testid`s kept.
  3. `ThreadGlyph` rendered in three places — meter marker, Zersetzung overlay corner, world dais inlay — and one test asserts all three import it.
  4. Zersetzung overlay: ink `#10121d` panel, 2 px basalt border, soot drop-shadow, `#ffcf78` speaker label, `#22ccb8` whisper-tail on doubt lines; 3D burst/hit colours `0xb778d6` → `0x5c3a72`; one of the four `shadow_agent` observers (`Zersetzung3D.tsx:135–140`) wears the Junge silhouette (reuse `buildArticulatedHumanoid`, ink materials) so a Junge is in the room.
  5. `tests/e2e/jungen-umbra-look.mjs`: seeded campaign with one graduated Junge; captures the Concilium Umbrae panel at two darkness values and the Zersetzung overlay → `docs/screenshots/jungen-umbra-look-live.png`; samples the panel — 0 pixels within ΔRGB ≤ 20 of `#c792e8`, ≥ 95 % of bar-fill pixels in violet hue 0.70–0.88, the cyan sliver present, and none of the forbidden Tailwind classes in the Jungen panel DOM.
  6. `npm run lint` clean; `./node_modules/.bin/tsx --test src/game/jungenPalette.test.ts` green; no new `npm test` red.
- **Out of scope.** Rebuilding or rescaling `jungen_umbra.glb`; new Zersetzung choreography or dialogue writing; the Concilium hall; the Mädchen surfaces; engine/save rules; any new generated asset.
- **Runner-up.** **W2-UMBRA-POST-115-06 — give the Concilium a ground.** After the thread pass, rebuild `jungenPostGroup` (`ImperiumWorld3DView.tsx:6621–6657`) into the world's first shadow post: basalt niche, three hooded watcher silhouettes, one violet candle point light, glyph inlay, one whisper-thread line from the needle to the nearest citizen, figure rescaled to 1.48–1.52 m. 3D only, separate wave; it needs a geometry/E2E pass, not a class swap.

## Confidence

- **High** for the line anchors, the palette/token inventory, the luminance/ΔRGB numbers, the bright-purple plate shares, and the GLB header facts — read directly from the current worktree and measured here at 07:37–07:45 CET (`stat` mtimes of the four edited components all precede the read).
- **Medium** for the aesthetic calls — "reads as a holo-mage / fashion monk", "the pale scholar has no scholar prop" — they are my reading of the 1200² preview and the GLB extras, not a player test. Also medium: that the Junge's own Zersetzung strike never opens a scene rests on `App.tsx:3900–3918` and the single `Zersetzung3D` mount (`:5230`) found by grep, not on a live click.
- **Unverified.**
  - No live app, browser, E2E, `npm test`, `npm run lint`/`build`, Blender or GIMP was run. I have not seen the Junge at runtime in the 3D world; the world assessment rests on the GLB preview, the build block and the wave-113 report's quoted ad-hoc live check. No committed screenshot of the Jungen exists (`docs/screenshots` grep → empty).
  - 7 of 14 Jungen plates were viewed; council, street, zersetzung, mission_board, asylum_march, psychiatrist, cell, acta_poster were not, so their palette conformance is not measured.
  - I did not run `src/game/jungenStage.test.ts`; I did not verify the `#B58AD9` label's on-screen legibility at 0.5 scale, nor any contrast measurement of the proposed replacement tokens — the ΔRGB / hue thresholds in Acceptance 5 are proposals, not measured values.
  - The worktree is dirty from prior waves and peers are still writing in `docs/gamedev-team/wave-115/`; the snapshot is 07:37–07:45 CET, HEAD e02c749. `docs/atlantis-jungen-art.md` was deleted/renamed in the worktree, so Wave-111's path reference no longer resolves.
  - Not verified: whether `Zersetzung3D`'s aura colours (between the four frames) were intentionally teal/amber/crimson; whether the Junge's `0xb778d6` bursts are reached by any Junge-specific flow or only the general propaganda preview.

Only file written is this report (`docs/gamedev-team/wave-115/06-art-director.md`). No app/tests/git changes.
