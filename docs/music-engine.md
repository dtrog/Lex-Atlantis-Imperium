# The Music Hall — A Procedural Cyber-Roman Soundtrack

The four-track soundtrack is composed in code (`src/game/musicEngine.ts`, `AmbientMusicDirector`).

## Tracks & Moods

| Track | Mood |
| :--- | :--- |
| **Basilica of Precedent** | Solemn brass & sub-bass drone |
| **Amphitheatrum: Blood & Neon** | Driving gladiator percussion & Phrygian synth |
| **Sanctuarium Aetheris** | Crystalline compute choir |
| **Nocturne of Manus Velium** | Shadow-intrigue dark pad |

## Mechanics

- **Mood configs** (`MUSIC_MOODS`) drive tempo, base frequency, and scale.
- **Procedural patterns** (`buildPattern`) generate motifs deterministically from a seed.
- The **AmbientMusicDirector** plays the soundtrack live from the Codex → Manual & Music Hall.

The music is part of the atmosphere — each theater (Basilica, Amphitheatre, Sanctuary, Shadow) has its own sonic character.
