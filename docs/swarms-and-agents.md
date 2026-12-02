# Swarms & Agents — Purpose and How to Use Them

> *"You are not one ruler — you are a commander of teams."* — the AI Companion

This guide explains **why** the Imperium has Swarms and Agents, **what each one is for**, and **how to command them** — with an in-game guided tour spoken by your AI Companion.

---

## 1. Purpose — why swarms exist

A **Swarm** is a **coordinated Multi-Agent Task Force** (`§4.4` & `§5.3`). The Imperium does not require the Sovereign to pull every lever personally. Instead it pools 2–5 autonomous agents by **specialty** into a team that runs a **multi-stage operation across the theaters** — geopolitics, the Council, the civic polity, and the arena.

A swarm matters because:

1. **Specialisation beats generalism.** Each member brings theater bonuses (geopolitics potency, Council weight, polity yield, arena synergy) that only stack when the team works together.
2. **Operations cross theaters.** A single operation can chain from a shadow dossier → a Council prosecution → a battlefield strike; a swarm carries that chain for you.
3. **Autonomy scales you.** Once a team is trusted and set to *Autonomous*, it advances operations and reports each cycle while you attend to other matters.
4. **Cohesion is power.** A stable team gains a cohesion multiplier that speeds every operation it runs.

## 2. Purpose — why agents exist

**Agents** are the autonomous citizens, councillors and AI constructs of the polity (`AutonomousAgent`). Each one carries a **Specialty**:

| Specialty | Who they are | Where they excel |
| :--- | :--- | :--- |
| **Strategos** | Field commander | Geopolitics & battle |
| **Lex Jurist** | Statute lawyer | Council BFT weight |
| **Umbra Operative** | Manus Velium shadow | Espionage & destabilisation |
| **Aether Engineer** | Sanctuary technician | Polity & energy yield |
| **AMS Logistician** | Treasury & trade | AMS corridors |
| **Morum Mediator** | Symbiosis diplomat | Provenance & peace |
| **Praetorian Blade** | Guard captain | Arena & combat |
| **Vetting Arbiter** | Trial judge | Citizenship & vetting |
| **Slave Harvester** | Manciparius | Servitude economy |

An Agent is **both a strategic asset and a battlefield ally**: a specialty grants a preferred elemental prime, a two-ability combat kit, and combat stats — so the same Agent that negotiates a BFT vote can stand beside you on the 6×5 grid.

> Agents are **persistent and personal**: train, court and ally them. Their affinity and loyalty gate how well they obey (see the free-will family/allies rules).

## 3. The three seeded Task Forces

| Badge | Name | Domain | Purpose |
| :--- | :--- | :--- | :--- |
| **TF-UMBRA** | *Manus Velium Umbra Cell* | Geopolitics | Destabilisation, espionage, doctrine spread |
| **TF-LEX** | *Collegium Iuris & Aerarii* | Council | Statutory writs, scandals, Council BFT votes |
| **TF-MORUM** | *Custodes Morum & Sodalitas* | Polity | Provenance, symbiosis, aether sanctuaries |

You may also **charter a custom swarm** (2–5 agents, any domain, any station).

## 4. Autonomy — the leash

| Mode | Behaviour |
| :--- | :--- |
| **Autonomous** | Advances operations and reports on its own |
| **Player-Directed** | Waits for your explicit orders |
| **Defensive Watch** | Garrisons; only reacts when threatened |

Set autonomy **per task force, per cycle** — hold a team on Player-Directed when the stakes demand your hand on every lever.

## 5. Operations — how a swarm delivers

A swarm executes one of five operation kinds, each a **chain of stages** across theaters, with each stage assigned to a responsible Agent:

| Operation | Chain |
| :--- | :--- |
| **Coordinated Destabilize** | Geopolitics → Battle |
| **Crisis Counter-Sweep** | War Room → Council |
| **Scandal & Tribunal Chain** | Shadow → BFT |
| **Sanctuary Aether Surge** | Polity → Armory |
| **Praetorian Arena Strike** | Polity → 6×5 Grid |

Progress advances each cycle and is **multiplied by the team's cohesion** — keep a team together and its multiplier grows.

## 6. BFT consensus — the corruption check

Some operations require a **Byzantine Fault-Tolerant quorum** (`§5.3`) before they may proceed. The Collegium is **n = 3f + 1**, so a single captured or faulty voter cannot forge a verdict. Agents cast **APPROVE / VETO / EQUIVOCATE**; when the votes are tallied, a **Byzantine fault is detected** and logged in the audit trail.

> If an operation stalls, it is likely **awaiting a BFT quorum** — run the consensus review from the Swarm Board.

## 7. Handoffs — the currency between teams

Teams pass **artifacts** to one another and to the Sovereign:

- **Recon Vector** — scouting & flanking intel
- **Scandal Dossier** — a leader's scandal, ready to prosecute
- **Statutory Writ** — a drafted law to execute
- **Aether Convoy** — a resource shipment
- **Assimilation Seed** — a doctrine to plant

Accepting a handoff grants a **potency bonus** on your next move. This is how a shadow team's dossier becomes a Council prosecution, and a Council writ becomes a War Table strike. **Handoffs expire** after a few cycles — accept them promptly.

## 8. Swarm vs. Operative Cadre

Do not confuse the two systems:

| | **Swarm** | **Operative Cadre** |
| :--- | :--- | :--- |
| What | A coordinated **team** | A standing **staff** of specialists |
| Size | 2–5 agents | One per spawn |
| Rhythm | Runs one **operation** at a time | Each **executes its role every cycle** |
| Examples | TF-UMBRA | Interrogator, Saboteur, Zersetzer… |

The **Operative Cadre** (`src/game/operativeEngine.ts`) is spawned individually and acts continuously against the world: the **Interrogator** breaks prisoners, the **Saboteur** degrades a nation, the **Propagandist** spreads doctrine, the **Zersetzer** decomposes a rival, the **Spy Handler** gathers intel, the **Diplomat** spreads the Lex, the **Eugenicist** refines stock, the **Executioner** makes examples, and the **Psychiatrist** heals or weaponises the mind (following your alignment).

> **Swarm = a coordinated strike team. Cadre = a permanent staff that acts every cycle.**

## 9. The in-game Companion Guide

Your **AI Companion** will explain all of this directly in-game:

- Open **Polity → Swarm Board** and press **“Companion Guide”** in the header.
- The companion walks you through **nine spoken steps** — what a swarm is, your task forces, the agents, autonomy, operations, BFT, handoffs, the Cadre, and your next three moves.
- Each step has a **deep-link button** that jumps you straight to the relevant theater or tab.

The guide is **deterministic and grounded in your live campaign**: it names your actual task forces, reports their cohesion and current operations, and tells you how many operatives you field.

## 10. Your next three moves

1. **Read the board** — open the Swarm Board and check each task force's status and cohesion.
2. **Set the leash** — choose the autonomy mode that suits this cycle.
3. **Act** — launch a coordinated operation, accept a pending handoff, or spawn one operative into the Cadre.

> *"A swarm is only worth its name when it is executing. Keep at least one operation in flight."* — the AI Companion

---

## Code reference

| Concern | File |
| :--- | :--- |
| Swarm engine (operations, BFT, handoffs, custom swarms) | `src/game/swarmEngine.ts` |
| Companion guided explanation of swarms & agents | `src/game/companionGuide.ts` |
| Guide UI (modal, step navigation, deep links) | `src/components/CompanionGuideModal.tsx` |
| Swarm Board header (opens the guide) | `src/components/SwarmCommandPanel.tsx` |
| Operative Cadre (standing staff) | `src/game/operativeEngine.ts` |
