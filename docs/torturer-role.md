# The Imperial Torturer — Graded Wickedness & the Forged Identity

The **Torturer** and **Executioner** are the darkest offices of the doctrinal ladder. Where the torture dungeon offers fixed techniques, the **Imperial Torturer** role is different: the player *writes* the torture or execution, and the act is **graded for its wickedness** — the crueler the act, the higher the pay and the wider the dread. And when the role grows too heavy, **Markus Vellus** can forge a new identity to leave the past behind.

![Interrogation](../src/assets/images/lore_interrogation.jpg)

---

## 1. Historical Grounding (and its satire)

- **The *carnifex*** — in Rome, the public executioner (*carnifex*) was a figure of legal infamy, so despised he often lived outside the *pomerium*. In-game, the office is instead **highly paid and doctrinal**, satirizing the modern bureaucratization of state violence.
- **The *quaestio* and torture** — Roman law tortured slaves for testimony (*quaestio per tormenta*); the game extends the logic to a general "science" of graded cruelty, riffing on the Cold War interrogation manuals (KUBARK's *debility–dependency–dread*, and Gudjonsson's suggestibility) that the game's own doctrine cites.
- **Deterrence as spectacle** — the game treats a public execution as *policy*: it lowers enemy stability and raises Atlantean doctrine-spread abroad, a direct parody of *deterrence* theory.

> **Sources the game riffs on:** KUBARK Counterintelligence Interrogation (1963); Gísli Guðjónsson, *The Psychology of Interrogations and Confessions*; the Roman *carnifex* and *quaestio per tormenta*. All of it is re-framed by the Lex Atlantis as *necessary discipline*.

![The Sentient Arena](../src/assets/images/lore_sentient_arena.svg)

---

## 2. The Graded Act (`/api/torture-act` → `applyTortureAct`)

From the **Imperial Torturer — Graded Act** panel (visible while holding Torturer, Executioner, or Imperator):

1. **Describe** the torture or execution in free text.
2. **Choose** a target nation.
3. **Perform & Grade** — the act is sent to the multi-LLM router, which returns a structured verdict (with a deterministic fallback when no provider is configured):

| Field | Meaning |
| :--- | :--- |
| `wickedness` | 0–100 — how cruel the act is |
| `deterrence` | 0–100 — the fear it spreads |
| `dinariiReward` | 150–500 DA, scaled by wickedness |
| `ethicalDelta` | negative ethical-score shift |
| `spreadAbroad` | doctrine-spread into the target nation |

**Consequences** (`applyTortureAct`): pays the reward; raises tyranny/shadow and lowers ethical score; raises Dominance from deterrence; lowers the target nation's **stability** and **regulatory grip** while raising its **doctrine spread**; and records a **Torture** deed.

> **Effectiveness vs tradeoff:** the graded act is the **highest-paid** cruelty in the game, and the *only* one that spreads doctrine abroad as a weapon. But a high-wickedness act drags the ethical score and brands you — and the brand is exactly what the **new identity** exists to shed.

---

## 3. The Forged New Identity (`requestNewIdentity`)

For **300 DA**, **Markus Vellus** forges a new identity:

- A **new name** (from the same Roman-Cyber pool as the heirs) and a fresh **persona + history**.
- The **Torturer** and **Executioner** brands are **struck from the ledger** (via `clearedStigmaDeeds`) — the sovereign is "no one's past."

This is the escape hatch: you can be the Imperium's most feared torturer for a dozen cycles, then buy a clean name and walk back into the Forum as someone else.

---

## 4. The full cruel-career arc

1. **Rise** to Torturer/Executioner through the doctrinal ladder.
2. **Grade acts** — write crueler ones for higher pay and wider dread.
3. **Buy a new identity** when the brands (and the ethical score) grow too heavy.
4. **Repeat**, or turn to the **good path** (benevolence) to offset the ledger.

See also: `docs/interrogation` in `docs/latest-mechanics-guide.md` (the fixed torture-dungeon techniques), `docs/feature-overview-good-and-evil.md` (the KUBARK/Mitrokhin/Stasi bibliography), and `docs/ai-architecture-multi-llm-and-testing.md` (how the multi-LLM grading failover works).
