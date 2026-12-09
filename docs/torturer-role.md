# The Imperial Torturer — Graded Wickedness & the Forged Identity

> **Codex Classification:** Volumen IX — *De Poenis et Carcere* (§9.4 *Protocolum Carceris*, §9.6 *Confessio et Absolutio*) · Office of the *Carnifex*  
> **Principium:** *"Gravibus minis, gravia remedia."* — §9.2 *Crimina Maiora* *(Against grave threats, grave remedies — and when the ledger grows too stained, a new name.)*  
> **Archival Seal:** *Authorized under seal of Markus Vellus, Magister Umbrae (§2.10), Keeper of Forged Identities*

![The Interrogation Chamber — Graded Cruelty & Deterrence Policy](../src/assets/images/lore_interrogation.jpg)

> *Markus Vellus:* "The basement dungeon runs on fixed procedures. The **Imperial Torturer** (Rank 6) and **Executioner** (Rank 4) operate on a higher plane: you compose the act yourself, the Multi-LLM Tribunal grades its wickedness on a hundred-point scale, and the dread radiates straight into enemy capitals. When the brands grow inconvenient for polite Forum society, bring three hundred Denarii to my office and walk out with a spotless name."

---

## I. Historical Grounding & Imperial Satire

- **The *Carnifex* Inverted:** In classical Rome, the public executioner (*carnifex*) bore legal *infamia* and was barred from residing inside the sacred *pomerium*. In Neo-Roma Atlantis, the office is instead salaried, prestigious, and doctrinally codified — satirizing the cold bureaucratization of state violence.
- **The *Quaestio per Tormenta*:** Roman courts extracted slave testimony under torture; the Imperium generalizes that logic into a quantified "discipline" riffing directly on Cold War interrogation literature (*KUBARK’s* debility–dependency–dread triad and Guðjónsson’s interrogation suggestibility) cited in [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md).
- **Deterrence as Exportable Spectacle:** Public cruelty is treated as foreign-policy signaling — lowering rival Stability and spreading Atlantean doctrine abroad.

![The Sentient Arena — Deterrence Made Spectacle](../src/assets/images/lore_sentient_arena.jpg)

---

## II. The Graded Act (`/api/torture-act` → `applyTortureAct`)

Accessible from the **Imperial Torturer — Graded Act** panel whenever you hold **Torturer**, **Executioner**, or **Imperator**:

1. **Author the Act:** Describe the interrogation, torture, or execution in free text.
2. **Select a Foreign Target Nation:** Choose which rival power receives the broadcast dread.
3. **Perform & Grade:** Dispatched through the Multi-LLM failover router (with full deterministic fallback offline and *Oblivious Oracle* continuity if a safety-tuned model balks), returning a five-field verdict:

| Verdict Field | Range / Meaning |
| :--- | :--- |
| **`wickedness`** | `0–100` — severity and ingenuity of the cruelty |
| **`deterrence`** | `0–100` — psychological shock broadcast abroad |
| **`dinariiReward`** | **`150 – 500 DA`**, scaled directly by `wickedness` |
| **`ethicalDelta`** | Negative Ethical Score shift applied to the sovereign |
| **`spreadAbroad`** | Atlantean Doctrine Spread projected into the target nation |

### Material Consequences (`applyTortureAct`)
- Pays `dinariiReward` directly into your personal purse.
- Elevates `tyranny` and `shadow` alignment while dragging `ethicalScore` downward.
- Raises Global Dominance proportionally to `deterrence`.
- Slashes the target nation’s **Stability** and **Regulatory Grip** while raising its **Doctrine Spread**.
- Inscribes a permanent **`torture`** deed into the Ledger — branding your public reputation until laundered.

---

## III. The Forged New Identity (`requestNewIdentity` — `300 DA`)

![Shadow Chancellor Markus Vellus — Keeper of the Clean Ledger](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

For **`300 DA`**, Markus Vellus executes an archival erasure under **§2.10 (*Concilium Umbrae*)**:

- **Fresh Sovereign Identity:** Draws a new cyber-Roman name (from `HEIR_NAMES`) alongside a freshly synthesized persona and official biography.
- **Stigma Laundering:** Strips **Torturer** and **Executioner** reputation brands from the active ledger via `clearedStigmaDeeds` — letting you harvest maximum payouts for a dozen cycles and step back into the Basilica as a seemingly unblemished patrician.

---

## IV. Strategic Counsel of the Shadow Chancellor

- **Highest Cash-Yield Cruelty in the Game:** No other single action simultaneously pays up to `500 DA`, degrades a hostile nation’s Regulatory Grip, and spreads doctrine abroad.
- **Budget the 300 DA Launder Fee Up Front:** Treat two high-wickedness acts as financing both your war chest and your inevitable identity reset before petitioning a Benevolent Council or pursuing high-affinity marriages.

---

## V. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Graded torture verdict & identity forgery | `src/game/tortureEngine.ts`, `server.ts` (`/api/torture-act`) |
| 3D Torture Dungeon & sequence timeline | `src/components/TortureDungeon3D.tsx`, `src/components/TortureStage3D.tsx`, `src/components/TortureSequenceTimeline.ts` |
| Unit verification suites | `src/game/tortureEngine.test.ts`, `src/game/torturer.test.ts`, `src/game/torture3dScene.test.ts` |

- See also: [`docs/undertaker-asylum-and-psychiatrist.md`](undertaker-asylum-and-psychiatrist.md), [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/ai-architecture-multi-llm-and-testing.md`](ai-architecture-multi-llm-and-testing.md)
