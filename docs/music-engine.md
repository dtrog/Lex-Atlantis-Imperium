# The Imperial Music Hall — Procedural Cyber-Roman Acoustics

> **Codex Classification:** Volumen XIV — *Anima Imperii* · Imperial Acoustics & Procedural Score Engine  
> **Principium:** *"Concordia potentia est."* — §4.4 *Lex Cooperationis Interentium* *(Harmony is power; even the soundscape obeys deterministic law.)*  
> **Archival Seal:** *Commissioned by the Chancery of Markus Vellus, Magister Umbrae (§2.10), for the Basilica and Amphitheatrum*

![The Imperial Music Hall — Domed Cyber-Roman Organ & Acoustic Resonance Arches](../src/assets/images/lore_music_hall_acoustics.jpg)

> *Markus Vellus:* "A silent palace breeds whispers; a disciplined score commands the room before a single magistrate speaks. The Imperium outsources neither its jurisprudence nor its music to external streams. Every brass drone in the Basilica, every Phrygian war-drum in the Amphitheatrum, and every crystalline choir in the Sanctuary is synthesized live inside the browser from deterministic mathematics."

---

## I. Architecture — Two Integrated Web Audio Systems

**Lex Atlantis: Imperium** ships two zero-dependency Web Audio API engines — completely offline-capable, deterministic, and muted or unmuted anytime via the **`[M]`** key:

1. **The Ambient Music Director (`src/game/musicEngine.ts`):** A continuous, five-layer procedural composer (`AmbientMusicDirector`) that transitions seamlessly across **9 theater moods** (`MUSIC_MOODS`) as you move between Title, Polity, War Table, 6×5 Combat, Council, Codex, 3D World, Armory, and Skills.
2. **The Codex Music Hall Player (`src/components/DocumentationView.tsx`):** A 4-track interactive concert player inside **Codex → Manual, Video & Music** with a live frequency-bar visualizer, tempo readout, and master volume slider.

---

## II. The Nine Procedural Theater Moods (`MUSIC_MOODS`)

Every theater configures its own low MIDI tonic (`rootMidi`), classical modal scale (**Aeolian** `[0,2,3,5,7,8,10]`, **Dorian** `[0,2,3,5,7,9,10]`, or **Phrygian** `[0,1,3,5,7,8,10]`), tempo (`tempoBpm`), 8th-note percussion grid (`percussionPattern`), and five-layer mix (`pad`, `choir`, `harp`, `drums`, `bell`):

| Theater Key | Imperial Movement | Scale | Tonic MIDI | Tempo | Dominant Sonic Character |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `title` | **Exordium** | Phrygian | `33` (A1) | `44 BPM` | Solemn organ pad (`0.50`), cathedral bell (`0.30`), sparse downbeat |
| `polity` | **Civitas** | Aeolian | `36` (C2) | `54 BPM` | Balanced strings (`0.55`), warm civic choir (`0.45`), flowing harp (`0.35`) |
| `wartable` | **Bellum** | Dorian | `38` (D2) | `66 BPM` | Marching taiko pulse (`0.55`, `[1,0,1,0,1,0,1,1]`) beneath tactical pad |
| `combat` | **Cruor** | Phrygian | `40` (E2) | `92 BPM` | Relentless arena drums (`0.90`, `[1,0,1,1,1,0,1,1]`) and lethal Phrygian tension |
| `council` | **Concilium** | Aeolian | `41` (F2) | `58 BPM` | Heavy Basilica organ (`0.60`), liturgical choir (`0.55`), judicial bell (`0.35`) |
| `codex` | **Arcana** | Dorian | `43` (G2) | `50 BPM` | Contemplative archival harp (`0.55`) and soft chime accents (`0.40`) |
| `world3d` | **Orbis** | Aeolian | `36` (C2) | `52 BPM` | Wide geopolitical horizon bed with measured planetary pulse |
| `armory` | **Ferraria** | Phrygian | `38` (D2) | `62 BPM` | Forge-hammer percussion (`0.40`) over dark brass drone |
| `skills` | **Discipulus** | Dorian | `39` (D#2) | `58 BPM` | Scholarly harp arpeggios (`0.35`) and balanced choir pad |

![Amphitheatrum Atlantidis — Blood, Neon & Phrygian Percussion](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

---

## III. Deterministic Synthesis & Signal Chain

Inside `src/game/musicEngine.ts`:

- **Pitch Conversion:** `noteToFreq(midi) = 440 × 2^((midi - 69) / 12)`.
- **Deterministic PRNG (`mulberry32`):** Generates reproducible melodic contours (`buildPattern(seed, scaleLength, length)`) so tests can verify note ranges deterministically while live play mutates the seed on every theater transition (`setMood`) to prevent mechanical repetition.
- **5-Layer Scheduler:** Polls every `90 ms` with a `0.35 s` Web Audio lookahead window:
  1. **Pad (`sine`):** 4-note filtered triad fired on step `0` of every 8-step bar (`6.4 s` swell).
  2. **Choir (`triangle`):** Fifth-degree harmonic swell on the off-bar (`step === 4`, `5.0 s`).
  3. **Harp:** Probabilistic scale arpeggio across 8th-note steps.
  4. **Drums:** Filtered sub-frequency taiko hits mapped to `percussionPattern`.
  5. **Bell:** High metallic harmonic accent for liturgical weight.
- **Spatial Send:** A dedicated `0.32 s` feedback delay bus (`0.28` feedback, `0.40` wet gain) gives every Basilica chord cathedral-like stone resonance without external convolution files.

---

## IV. The Four Concert Movements of the Codex Music Hall

Inside **Codex → Manual, Video & Music** (`src/components/DocumentationView.tsx`), players can audition four standalone concert movements with a live frequency visualizer:

| Track | Title | Tonic & Tempo | Mood Color |
| :---: | :--- | :---: | :---: |
| **I** | *Basilica of Precedent* — Solemn Roman-Cyber Brass & Sub-Bass Drone | `73.42 Hz` (D2) · `72 BPM` | `#E0B04E` (Gold) |
| **II** | *Amphitheatrum: Blood & Neon* — Driving Gladiator Percussion & Phrygian Synth | `82.41 Hz` (E2) · `108 BPM` | `#E04B56` (Crimson) |
| **III** | *Sanctuarium Aetheris* — Crystalline Compute Choir & Cyber Arpeggio | `65.41 Hz` (C2) · `84 BPM` | `#3EE8D2` (Aether) |
| **IV** | *Nocturne of Manus Velium* — Shadow Intrigue Dark Pad & Pulse | `61.74 Hz` (B1) · `64 BPM` | `#C792E8` (Umbra) |

---

## V. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| 9-mood ambient director, scales & deterministic PRNG | `src/game/musicEngine.ts` |
| Sound effects & UI audio cues | `src/game/audio.ts` |
| 4-track Codex Music Hall & frequency visualizer | `src/components/DocumentationView.tsx` |
| Unit verification suite | `src/game/musicEngine.test.ts` |

- See also: [`docs/ai-architecture-multi-llm-and-testing.md`](ai-architecture-multi-llm-and-testing.md), [`docs/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md)
