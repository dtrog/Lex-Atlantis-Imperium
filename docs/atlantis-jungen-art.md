# The Jungen — Shadow Before the Word

**Date:** 2026-12-25 · **Wave 109 art direction, forged Wave 111**
**Design doc:** [`docs/atlantis-jungen.md`](atlantis-jungen.md)
**Source:** [`docs/gamedev-team/wave-109/06-art-director.md`](gamedev-team/wave-109/06-art-director.md) (seat 06 · Art Director, merged seat 19 · Asset Forge)
**Master art grammar:** [`docs/civic-art-direction.md`](civic-art-direction.md) (ink-woodcut rules, palette table, character GLB roster)

## Short answer

**"Shadow before the word."** The Jungen are the darker, hooded
counterpoint to the Mädchen's arena blood. Where she kills on the sand,
the Junge breaks minds on the street — so he is drawn in shadow, ink,
basalt and soot, with a single muted shadow-violet thread as his accent,
and his street dialogue reads as an ink-smudge whisper, never the gold
tribunal of the Trial of Spirit.

## The silhouette — distinct from the Mädchen

The Mädchen fights alone in blood and blade; the Junge is a **hooded,
cloaked youth** whose cowl half-hides his face. He is not a recoloured
heir sculpt: he is younger (1.45–1.55 m, to read below the adult cast),
darker, and his identity is the *Concilium Umbrae* — the shadow council
of sons. The hood and cloak are his heraldic mark, distinct from the
Mädchen's Vanguard GLB (1.86 m, 23.7k tris in the training yard).

## The palette — ink, basalt, soot, one new thread

The Jungen need **no new colour family**. They draw on the project's
ink-first rule:

| Element | Colour | Note |
| :--- | :--- | :--- |
| Cowl / cloak / street silhouette | ink `#1e1d26`, basalt `#10121d`, soot `#04060b` | existing architectural darkest tones |
| **Thread accent** | shadow-violet `#4a2c5e` / `#5c3a72` | **the one new hex family** — cowl lining and mind-rite glyphs |
| Zersetzung overlay | ink `#10121d` panel, basalt `#1e1d26` border, soot drop-shadow | the opposite of the Trial's gold-on-dark |
| Psychiatrist's neural lattice | cyan `#3ee8d2` / `#22ccb8` | from `psychiatrist_medicus_mentis.glb` |
| Splicing ring | cyan `#3ee8d2` emissive `#22ccb8` | holo cyan, already in the Officina Generis |
| Darkness meter | shadow-violet `#4a2c5e → #10121d` fill on a basalt bar | the ink gradient inverted |
| Gang ally highlight | brass `#d4a44a` | civic warmth marking an ally |
| Humiliation gauge | crimson `#641c24 → #65101b` | the arena's gore carried to the street |

> **Not the hologram.** The thread accent is the muted shadow-violet
> `#4a2c5e` / `#5c3a72` — explicitly **NOT** the bright holo violet
> `#c792e8` that lights the palace globe, the BFT core and the arena
> seal. The Jungen whisper; they never glow.

## The thread motif

The Jungen's heraldic mark is the **thread glyph**: a single continuous
line that forms a closed eye on the left, passes through a needle on the
right, and knots at the centre — drawn in shadow-violet `#4a2c5e` with a
cyan `#22ccb8` knot. It appears embroidered on the Junge's chest, as the
watermark of the Zersetzung dialogue, and as the seal of the splicing
rite.

## Zersetzung — ink-smudge whisper, not gold tribunal

The Trial of Spirit uses an FF7-style gold/cyan speech balloon; the
Jungen's street dialogue erodes belief through whispers, planted
evidence and humiliation — a different ceremony. The Zersetzung overlay
is:

- an ink `#10121d` panel with a 2 px basalt `#1e1d26` border
- a shadow-violet `#4a2c5e` thread-glyph in the corner
- a 1 px soot drop-shadow
- a warm-white `#ffcf78` speaker label — the one gold concession
- a cyan `#22ccb8` whisper-tail for rumour/doubt lines

The target's **confidence** and **humiliation** gauges ride below. Gold
is reserved for the speaker label, cyan for the whisper-tail and gauge
slivers — the panel body never glows.

## The splicing overlay — the Officina Generis

The final rite reuses the existing Officina Generis stage — the
gene-vat, the phrenology table, the Magister Generis GLB and the
Bloodline Ledger — and adds an overlay of three additive `THREE`
primitives, **zero new GLBs**:

1. **The beast silhouette** in the gene-vat — already cyan when
   `eugenicsPolicy.active`; the donor (wolf / lion / chimera / bear /
   hyena) is shown as its shadowed form behind the glass.
2. **A cyan surgical ring** (`#3ee8d2`, emissive `#22ccb8`, ~1.2 m
   diameter) above the phrenology table.
3. **A mutagen-drip line** — a cyan particle stream of 8–12 droplets
   from the gene-vat nozzle to the surgical ring.

When the rite seals, the thread-glyph bleeds from shadow-violet to
ink-black over the stage.

## The darkness meter

Darkness (0–100) is the mind's shadow, not the blood's thirst — it must
**not** reuse the Mädchen's crimson bloodlust bar. It is a shadow-violet
`#4a2c5e → #10121d` horizontal bar with a thread-glyph marker at **85**
(the auto-satiate ceiling) and a single cyan `#22ccb8` sliver at the
leading edge. Tier labels: **Shadowless** (0), **Cunning** (25),
**Dark** (50), **Umbrae** (75), **Seized** (85+).

## Character budget — the Junge acolyte

| Asset | Budget |
| :--- | :--- |
| **Junge acolyte GLB** (`jungen_acolyte.glb`) | ~16,000–18,000 tris · ≤ 700 KB unrigged · 1–2 embedded 512² textures |
| Scale | 1.45–1.55 m (youth, below the adult cast) |
| Rigged variant (later) | ≤ 1.1 MB · 21 nodes · 0 animations |
| Verdict clip GLB (later) | armature-only · ≤ 40 KB · 19+ bones |

## The Psychiatrist — already built, do not rebuild

The Psychiatrist is a recurring NPC — she treats the Junge, and can be
seized by her own patient. Her GLB **already exists**:

- `public/models/psychiatrist_medicus_mentis.glb` — **351 objects ·
  17,844 tris · 1.91 m · 679,236 B** (chrome head-mirror, cyan
  neural-lattice brass roundel, brass clockwork console)

**Do NOT rebuild it.** The open question is placement only: she stands at
the Asylum Isle court today, far from the Civic Quarter streets where the
Jungen's scenes happen. Wave 111 may load a second instance at a Civic
Quarter consultation desk (`entity_psychiatrist_consult`) — a loader
change, not a new asset (the `libitinarius_undertaker.glb` already loads
twice: office + the Marble).

## What already exists (do not rebuild)

- `public/models/psychiatrist_medicus_mentis.glb` — the Psychiatrist GLB
- `public/models/madchen_vanguard.glb` — the Mädchen's Vanguard (1.86 m,
  23.7k tris); the Junge silhouette must read distinct from it
- the Officina Generis stage — gene-vat, phrenology table, Magister
  Generis GLB, Bloodline Ledger
- the Civic Quarter backdrop — reused for street dialogue and combat
- the ink-woodcut grammar in [`docs/civic-art-direction.md`](civic-art-direction.md)

## Budget and palette gates

1. **Junge GLB** ≤ 18,000 tris, ≤ 700 KB unrigged, sha256 pinned in
   `docs/blender/jungen_acolyte_manifest.json`.
2. **Palette gate** — a recaptured street-dialogue frame has zero pixels
   in the magenta `#FF9BD1 → #B44BD6` humiliation range (the Jungen must
   never inherit it); the dominant family is ink / basalt / shadow-violet
   with brass and cyan accents only.
3. **No holo-violet bleed** — `#c792e8` appears nowhere on the Junge
   himself or the dialogue overlay.

See also: [`docs/atlantis-jungen.md`](atlantis-jungen.md),
[`docs/madchen-first-blood-to-knife.md`](madchen-first-blood-to-knife.md),
[`docs/civic-art-direction.md`](civic-art-direction.md),
[`docs/gamedev-team/wave-109/06-art-director.md`](gamedev-team/wave-109/06-art-director.md).
