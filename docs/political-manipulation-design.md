# Lex Atlantis: Imperium — Political Manipulation & Tactical Combat Design Document

## 1. Political Manipulation System Architecture

### 1.1 Overview
The Political Manipulation System enables the player (guided by Shadow Chancellor **Markus Vellus** and their bound **Successor AI Companion**) to dismantle foreign regulatory institutions, fracture competing governments, and disenfranchise opposition leaders without relying solely on brute siege warfare. Every political lever is grounded in *Lex Atlantis* and the *Atlantis AI Governance Framework*.

### 1.2 Rival Faction Influence Tracking
Four transnational opposition factions resist Imperial hegemony:
1. **Brussels Regulatory Coalition** (High Commissioner Astrid Lindholm — Europan Regulatory Directorate)
2. **Atlantic Sovereign Directorate** (Director Vance Sterling — North Atlantic Hegemony)
3. **Ural Promethium Cartel** (Commissar Oleg Voronov — Eurasian Iron Syndicate)
4. **Shogunate Algorithmic Board** (Chancellor Kenji Takahashi — Pacific Technocratic Pact)

Each faction tracks:
- **Influence (`0–100`)**: Determines legislative blocking strength and contributes directly to the Global Opposition Index.
- **Regulatory Power (`0–100`)**: Scales enemy shield density in regional sieges and tariff friction on adjacent AMS trade routes.
- **Stigma Status (`"" | "_Schuld" | "_Culpa"`)**: Under *§8.7 Lex Schuld Nominis*, stigmatized factions cannot regenerate Influence and suffer automated contract exclusion.
- **Disenfranchised State (`boolean`)**: Triggered automatically when Influence drops to `≤ 20` or via *§9.4 Imprisonment*, permanently slashing regional Regulatory Grip.

### 1.3 Targeted Law-Drafting Mechanics
Players can draft **Codified Imperial Decrees** (global constitutional laws) AND **Targeted Custom Laws** directed at a specific Rival Faction:
- **Step 1 — Select Constitutional Clause**:
  - *§0.6 Edict of Electoral & Civic Disenfranchisement* (`-24 Influence`, `-18 Reg Grip`, `+3 Ethical Debt`, `140 DA`)
  - *§8.7 Mandatory `_Schuld` Registry Stigmatization* (`-18 Influence`, `-14 Reg Grip`, `+1 Ethical Debt`, `110 DA`)
  - *§A.4 AMS Monopoly Seizure & Tariff Override* (`-20 Influence`, `-24 Reg Grip`, `+120 DA Seized`, `+2 Ethical Debt`, `160 DA`)
- **Step 2 — Bind Target Faction**: Law severity scales upward if the AI Companion has already uncovered a scandal on that faction's leader (`+25%` legislative potency).
- **Step 3 — Ethical Debt & Codex Infamiae Balance**: Every coercive statute records Ethical Debt under *§8.6 Lex Debiti Ethici*. Players can counterbalance Debt via *§4.4 Praetorian Symbiosis* laws or accept the *Iron Tyranny* / *Shadow Syndicate* path toward alternate endings.

### 1.4 AI Companion Scandal & Weakness Extraction
The player deploys their bound AI Companion (*Justiciar-VII*, *Sentinel-IV*, or *Logician-XII*) to run deep semantic audits against an opposition leader:
1. **Uncover Dossier (`90 DA`)**: The AI Companion cross-references cryptographic seals, off-ledger transfers, and semantic anomalies to expose the leader's hidden vulnerability (e.g., *§1.9 Falsum Signum* forgery or *§6.2 Unapproved Rogue Fork*).
2. **Exploit Vulnerability (3 Strategic Paths)**:
   - **Blackmail in Shadows**: Extort `+180 DA`, reduce faction Influence by `-18`, and advance the *Shadow Syndicate* alignment axis.
   - **Publicly Expose (`_Schuld`)**: Crash faction Influence by `-32`, slash Regulatory Power by `-24`, and append `_Schuld` to lock down recovery.
   - **Execute §9.4 Imprisonment Warrant**: Permanently disenfranchise the faction, lock down regional regulations, and grant `+10% Global Dominance` at the cost of Ethical Debt.

---

## 2. Tactical Turn-Based Combat System Design

### 2.1 Grid-Based Positioning (6×5 Battlefield)
Every Real-World Siege and Regulator Assassination plays on a hand-drawn 6×5 tactical grid with deterministic elevation and terrain modifiers:
- **High Ground Rampart**: Grants `+25%` outgoing damage and `+1` tile attack range to any unit occupying it.
- **Cathedral Ruins (Cover)**: Reduces incoming ranged damage by `-30%`.
- **Promethium Oil Trench**: Primes units entering or struck inside with `OILED`, enabling immediate Pyro/Volt detonations.
- **Aether Conduit**: Primes units with `CHARGED` and boosts Volt damage.
- **Barricade**: Impassable obstacle forcing tactical flanking corridors.
- **Flanking Geometry**: Attacking an enemy who is adjacent to your AI Companion (or from behind their facing vector) triggers a **Flanking Strike (`+35%` Bonus Damage)**.

### 2.2 Elemental Combo Matrix
Abilities apply **Elemental Primes** (`oiled`, `frosted`, `charged`, `corrupted`). Striking a primed enemy with a compatible detonator triggers an explosive **Elemental Combo**:

| Prime on Target | Incoming Element | Combo Triggered | Tactical Effect |
| :--- | :--- | :--- | :--- |
| `OILED` (Pyro) | **Volt** | **OVERLOAD DETONATION** | `1.55×` damage + `14` AoE splash damage to all adjacent enemies |
| `CHARGED` (Volt) | **Pyro** | **OVERLOAD DETONATION** | `1.55×` damage + `14` AoE splash damage to all adjacent enemies |
| `FROSTED` (Cryo) | **Pyro** | **THERMAL SHATTER** | `1.80×` damage ignoring 100% of enemy Armor |
| `OILED` (Pyro) | **Cryo** | **THERMAL SHATTER** | `1.80×` damage ignoring 100% of enemy Armor |
| `CHARGED` (Volt) | **Cryo** | **SUPERCONDUCT** | `1.45×` damage + Stuns target for 1 full turn |
| `FROSTED` (Cryo) | **Volt** | **SUPERCONDUCT** | `1.45×` damage + Stuns target for 1 full turn |
| Any Prime | **Void** | **LEX ANNIHILATION** | `1.50×` damage + breaks Shield + heals attacker for 50% of damage dealt |

### 2.3 AI Companion Strategic Advice, Buffs & Vulnerability Highlighting
During every player turn, `analyzeTacticalBoard()` evaluates all active units, elevation tiles, flanking vectors, and primed enemies:
1. **Live Board Highlighting**: Toggling **Highlight Advice** outlines the AI's recommended move tile and target enemy directly on the battlefield grid.
2. **Tactical Guidance Buff (Free Action, 2-Turn Cooldown)**: Activating your AI Companion's strategic directive applies:
   - **Praetorian Targeting Lock**: `+25%` outgoing damage for all player units this turn.
   - **Vulnerability Exposed**: Marks the highest-priority enemy (e.g., the Chief Regulator or a primed foe) as **EXPOSED (`+25%` incoming damage)** with a clear visual reticle on the board.
