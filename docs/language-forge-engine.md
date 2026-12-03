# The Language Forge — A Lingua Franca for the Swarms

Multi-Agent Task Forces develop their own compressed command languages (`src/game/languageForgeEngine.ts`).

## Mechanics

- **Start the Forge** (`startLanguageForge`) — a swarm begins forging a private language.
- **Forge a step** (`forgeLanguageStep`) — advance the language via `verified` (safe) or `rush` (faster, riskier) approaches.
- **Lingua Franca commands** (`LINGUA_FRANCA_COMMANDS`) — a fixed lexicon of compressed directives.
- **Adopt the Lingua Franca** (`adoptLinguaFranca`) and read its bonus (`computeLinguaFrancaBonus`) — a shared operational language that boosts swarm cohesion and token efficiency.

## Why it matters

A forged language is a strategic asset: swarms that share a lingua franca coordinate more cheaply and reliably (byzantine-fault-tolerant command), reflecting the game's AI-succession-governance thesis — human and synthetic minds bound by a single auditable code.

See also: `docs/swarms-and-agents.md`.
