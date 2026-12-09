# Swarms, BFT Consensus & the Operative Cadre

> **Codex Classification:** Volumen IV (§4.4 *Lex Cooperationis Interentium*) · Volumen V (§5.3 *Lex Catenae Testium*) · Multi-Agent Orchestration  
> **Principium:** *"Concordia potentia est."* — §4.4 · *"Catena probat veritatem."* — §5.3 *(Cooperation is power; the witness chain proves truth.)*  
> **Archival Seal:** *Command manual issued by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Collegium Integritatis*

![The BFT Collegium & Multi-Agent Swarm Command War Room](../src/assets/images/lore_swarm_consensus.jpg)

> *Markus Vellus:* "A petty tyrant tries to pull every lever with his own two hands and dies exhausted by Cycle Ten. An Imperator commands **Swarms** — specialized cells bound by Byzantine Fault-Tolerant quorums so a single bribed or corrupted agent cannot poison the verdict — backed by a permanent **Operative Cadre** that bleeds foreign capitals every cycle while you sleep."

---

## I. Purpose — Why Swarms Exist

A **Swarm** is a **coordinated Multi-Agent Task Force** chartered under **§4.4** and audited under **§5.3**. Rather than acting alone, the sovereign pools `2–5` autonomous agents by **specialty** into a strike cell capable of executing multi-stage operations across Geopolitics, the Council, the Civic Polity, and the 6×5 Arena:

1. **Specialization Beats Generalism:** Each specialty contributes theater potency (geopolitics, BFT Council weight, polity yield, arena combat) that compounds when combined inside one task force.
2. **Operations Cross Theaters:** A single Swarm chain links a shadow dossier → a Council prosecution → a battlefield strike.
3. **Autonomy Scales Sovereignty:** Once trusted and switched to `Autonomous`, a Swarm advances operations and emits reports automatically each cycle.
4. **Cohesion Multiplies Velocity:** Stable task forces build Cohesion (`1.0×`–`1.65×` synergy multiplier), accelerating every operation and unlocking the Language Forge ([`docs/language-forge-engine.md`](language-forge-engine.md)).

---

## II. Autonomous Agents & the Nine Specialties

Every autonomous citizen, councilor, or AI construct (`AutonomousAgent`) carries one of nine doctrinal specialties, granting both strategic weight and a two-ability combat kit + preferred elemental prime on the 6×5 tactical grid:

| Specialty | Archival Role | Primary Theater Strength |
| :--- | :--- | :--- |
| **Strategos** | Field commander | Geopolitics & tactical warfare |
| **Lex Jurist** | Constitutional statute lawyer | Council BFT voting weight & writs |
| **Umbra Operative** | *Manus Velium* shadow agent | Espionage, scandals & destabilization |
| **Aether Engineer** | Sanctuary technician | Polity yield & Aether output |
| **AMS Logistician** | Treasury & trade factor | AMS trade corridors (§A.7) |
| **Morum Mediator** | Symbiosis diplomat | Provenance, mediation & peace (§M.9) |
| **Praetorian Blade** | Guard captain | Arena combat & flanking strikes |
| **Vetting Arbiter** | Trial magistrate | Citizenship vetting (§9999.9999) & BFT integrity |
| **Slave Harvester** | *Manciparius* factor | Servitude raids & forced-labor economy |

> **Free-Will Note:** Agents are persistent individuals with live Affinity and Loyalty. Train, court, and reward them; low loyalty invites defection or Byzantine equivocation.

---

## III. The Three Seeded Task Forces & Autonomy Leashes

Every campaign initializes three canonical Task Forces — and allows you to **charter custom Swarms** (`2–5` agents, any domain, any station):

| Badge | Canonical Name | Domain | Doctrinal Mandate |
| :--- | :--- | :--- | :--- |
| **`TF-UMBRA`** | *Manus Velium Umbra Cell* | Geopolitics | Destabilization, espionage, doctrine spread |
| **`TF-LEX`** | *Collegium Iuris & Aerarii* | Council | Statutory writs, scandals, Council BFT votes |
| **`TF-MORUM`** | *Custodes Morum & Sodalitas* | Polity | Provenance, symbiosis, Aether sanctuaries |

### Autonomy Modes (Set Per Task Force, Per Cycle)

| Mode | Operational Behavior |
| :--- | :--- |
| **Autonomous** | Advances multi-stage operations and reports on its own each cycle |
| **Player-Directed** | Holds at every gate until you issue explicit orders |
| **Defensive Watch** | Garrisons the Imperium and autonomously neutralizes live geopolitical regulatory crises |

---

## IV. Multi-Stage Operations, BFT Consensus & Handoffs

```mermaid
flowchart LR
  OP[Swarm Operation\n5 Cross-Theater Chains] --> BFT{BFT Quorum\nn = 3f + 1 · §5.3}
  BFT -->|APPROVE Quorum| HAND[Synthesize Handoff\nWrit · Dossier · Recon · Convoy]
  BFT -->|EQUIVOCATE Detected| FAULT[Isolate Byzantine Fault\nAudit Logged in Witness Chain]
  HAND --> SOV[Sovereign Accepts Handoff\nPotency Bonus on Next Move]
```

### The Five Operation Chains

| Operation | Cross-Theater Pipeline |
| :--- | :--- |
| **Coordinated Destabilize** | Geopolitics → Battle |
| **Crisis Counter-Sweep** | War Room → Council |
| **Scandal & Tribunal Chain** | Shadow → BFT |
| **Sanctuary Aether Surge** | Polity → Armory |
| **Praetorian Arena Strike** | Polity → 6×5 Grid |

### Byzantine Fault-Tolerant Quorum (`n = 3f + 1`, §5.3)
Critical operations require a BFT supermajority before execution. Members cast cryptographic seals (`APPROVE`, `VETO`, or `EQUIVOCATE`). If a corrupted or captured voter equivocates, `runBftConsensus()` detects and isolates the fault in the Witness Chain whenever an Integrity or Vetting arbiter sits in the quorum.

### Cross-Theater Handoffs (Accept Before Expiry!)
Completed stages emit timed **Handoff Artifacts** that grant a direct potency bonus when accepted by another Swarm or the Sovereign:
- **Recon Vector** — flanking & scouting advantage
- **Scandal Dossier** — leader vulnerability ready for Council prosecution
- **Statutory Writ** — drafted constitutional law ready to enact
- **Aether Convoy** — strategic resource shipment
- **Assimilation Seed** — ready-to-plant doctrinal payload

---

## V. Swarm vs. the Standing Operative Cadre

![The Operative Cadre — Standing Specialists Executing Mandates Unseen](../src/assets/images/lore_operatives.jpg)

Do not confuse a **Swarm** with the **Operative Cadre** (`src/game/operativeEngine.ts`):

| Dimension | **Swarm** (`swarmEngine.ts`) | **Operative Cadre** (`operativeEngine.ts`) |
| :--- | :--- | :--- |
| Structure | Coordinated **strike team** (`2–5` agents) | Standing **specialist staff** (spawned individually) |
| Rhythm | Executes one multi-stage **operation** at a time | Executes its role **automatically every cycle** |
| Roster | `TF-UMBRA`, `TF-LEX`, `TF-MORUM` + custom cells | **Interrogator**, **Saboteur**, **Propagandist**, **Zersetzer**, **Spy Handler**, **Diplomat**, **Eugenicist**, **Executioner**, **Psychiatrist** |

> **In-Game Guided Tour:** Open **Polity → Swarm Board** and click **Companion Guide** for a deterministic 9-step briefing grounded in your live Task Forces, with one-click deep-link buttons into every theater.

---

## VI. Strategic Counsel of the Shadow Chancellor

- **Never Leave a Swarm Idle:** A task force sitting idle builds zero Cohesion and emits zero handoffs. Keep at least one operation in flight at all times, and park one cell on `Defensive Watch` whenever live news crises spike.
- **Accept Handoffs Immediately:** Handoff artifacts expire after a few cycles — consume `Scandal Dossiers` before calling Council votes and `Statutory Writs` before drafting targeted laws.
- **Pair Swarms with the Language Forge:** Once Cohesion climbs, initiate `startLanguageForge` ([`docs/language-forge-engine.md`](language-forge-engine.md)) to permanently compress Swarm operations under **§17.1**.

---

## VII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Swarm engine (operations, BFT, handoffs, custom swarms) | `src/game/swarmEngine.ts` |
| Companion 9-step guided Swarm tour | `src/game/companionGuide.ts` |
| Swarm Guide modal & Swarm Board UI | `src/components/CompanionGuideModal.tsx`, `src/components/SwarmCommandPanel.tsx` |
| Standing Operative Cadre engine | `src/game/operativeEngine.ts` |
| Unit verification suites | `src/game/swarmEngine.test.ts`, `src/game/companionGuide.test.ts` |

- See also: [`docs/language-forge-engine.md`](language-forge-engine.md), [`docs/ai-architecture-multi-llm-and-testing.md`](ai-architecture-multi-llm-and-testing.md), [`docs/infiltration-engine.md`](infiltration-engine.md)
