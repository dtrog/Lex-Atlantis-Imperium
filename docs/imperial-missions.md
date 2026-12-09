# Imperial Missions & the Sovereign Mission Planner

> **Codex Classification:** Volumen 0 (§0.1 *Voluntas Imperatoris*, §0.2 *Solo Voluntate Imperatoris*) · Volumen II (§2.10 *Concilium Umbrae*)  
> **Principium:** *"Mandatum sine probatione valet."* — §0.2 *Solo Voluntate Imperatoris* *(The Imperator’s directive requires no external justification; it carries immediate force.)*  
> **Archival Seal:** *Issued jointly by the Throne and Markus Vellus, Magister Umbrae (§2.10)*

![Imperial Dictate & Threat Briefing — The Sovereign Mandate](../src/assets/images/lore_imperial_dictate.jpg)

> *The Imperator:* "Do not mistake this for a pardon. It is a leash. You are a weapon I am now aiming back at the heart of my enemy. You thought your location made you safe. Instead, it has made you useful."  
> *Markus Vellus:* "When the Imperium’s threat score crosses twenty-eight, the Throne stops waiting for your initiative. You receive a post, numbered objectives, a strict deadline, and a verdict. And when live geopolitical news hits the War Table, you will write your own operational plan — where the Imperator judges your morality, and I judge whether your plan would actually survive contact with reality."

---

## I. Threat Assessment Engine (`assessImperialThreat`)

Every global cycle, `assessImperialThreat(campaign)` computes a live `0–100` Imperial Danger Score from seven deterministic indicators:

| Threat Source | Contribution to Threat Score |
| :--- | :--- |
| **Imperial Dominance** below `70%` | `+0.7` per point below `70` |
| **Opposition Power** above `35%` | `+0.9` per point above `35` |
| **Hostile Nations** | `+7` per hostile power |
| **Ethical Debt** above `10` | `+1.2` per point above `10` |
| **Zero Allied or Subjugated Nations** | `+8` |
| **Vetting (§9999.9999) Incomplete** | `+10` |
| **Treasury below `200 DA`** | `+6` |

- **Threat Bands:** **Stable** (`< 28`) · **Watch** (`28–49`) · **Strained** (`50–74`) · **Critical** (`≥ 75`).
- **Auto-Issuance (`stepImperialMissions`):** Once you hold full citizenship and Threat reaches **Watch** or worse, a deterministic mission brief auto-opens via `ImperialBriefingModal.tsx` with a deadline of **`cycle + 3`** (tightened to **`cycle + 2`** under **Critical** threat).

![Shadow Chancellor Markus Vellus — Analytical Verdict on Competence and Deniability](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

---

## II. The Six Standing Mission Templates

Each brief carries an **Issuer Seal** (`IMP` for the Imperator or `MV` for Markus Vellus), a **Designation** (*Agens in Umbris*, *Praetor Mandatus*, *Explorator Primus*, *Doctor Doctrinae*, *Quaestor Aerarii*), a **Post**, numbered auto-checked objectives, governing Lex clauses (§2.10, §7.4, Vol. VII), a DA + Dominance reward, and an Opposition penalty on refusal or failure:

| Template | Issuer | Numbered Objectives |
| :--- | :--- | :--- |
| **The Leash of Threat** | Imperator (`IMP`) | Spread doctrine to `2` nations · plant a sleeper cell |
| **The Iron Writ** | Imperator (`IMP`) | Raise Dominance by `+8%` · subjugate a nation |
| **The Quiet Ledger** | Markus Vellus (`MV`) | Reduce Opposition by `-12%` · hold Ethical Debt `≤ 12` |
| **The Seeded Word** | Markus Vellus (`MV`) | Spread the Lex to `3` nations · keep treasury `> 600 DA` |
| **The Fanged Legio** | Imperator (`IMP`) | Muster a legion-ready beast · field an Operative |
| **The Replenished Fisc** | Markus Vellus (`MV`) | Hold `1,200 DA` · keep hostile nations `≤ 2` |

### Mission Lifecycle
1. **Accept:** Activates live objective tracking on the Polity banner every cycle.
2. **Refuse:** Opposition rises immediately; the Chancery logs a closed door.
3. **Complete:** Every objective satisfied before deadline → pays DA + Dominance and archives the mandate.
4. **Fail:** Deadline expires → Opposition rises by the penalty.
5. **Acknowledge:** Clears the resolved mandate so the next cycle can issue fresh orders.

---

## III. Free-Text News Missions — Plan It Yourself (`missionPlannerEngine.ts`)

When a live geopolitical news dispatch arrives on the **War Table**, you do not click a generic button — you **draft the operational plan yourself** in free text. `assessMissionPlan` evaluates both your campaign’s real capabilities and the concrete tactics named in your prose:

| Scoring Axis | Live Drivers & Plan Keywords |
| :--- | :--- |
| **Strength** | Might, Brawling, arena wins, tamed beasts, agents, and concrete kinetic assets (`legion`, `swarm`, `drone`, `strike`) |
| **Insight** | Intellect, Jurisprudence, scandals uncovered, operatives, sleeper cells, and intelligence craft (`recon`, `source`, `records`) |
| **Strategy** | Cunning, Persuasion, enacted schemes/laws, multi-step plan clarity, and operational levers (`cover`, `timing`, `fallback`, `sanction`) |
| **Blowback** | Target garrison, Opposition, Ethical Debt, high-heat words (`massacre`, `terror`, `purge`), reduced by explicit cover and deniability |

$$\text{Success Chance} = \text{clamp}\Big(25 + 0.25 \cdot \text{Strength} + 0.22 \cdot \text{Insight} + 0.28 \cdot \text{Strategy} - 0.25 \cdot \text{Blowback} + 0.25 \cdot (\text{PlanQuality} - 50),\; 5\%,\; 95\%\Big)$$

![The Operative Cadre — Executing Written Plans Across Hostile Posts](../src/assets/images/lore_operatives.jpg)

### Dual Verdicts — Throne vs. Shadow Chancellor
Every executed plan persists an after-action dossier (`campaign.missionReports`) containing **two independent verdicts**:
- **The Imperator’s Verdict (Temperament-Driven):** Judges moral method against the Throne’s current temperament — a **Sadistic** Imperator applauds brutal deterrence; a **Benevolent** Imperator condemns cruelty even when it succeeds.
- **Markus Vellus’s Verdict (Alignment-Neutral Competence):** Completely indifferent to moral righteousness; judges **Machiavellian competence** — deniability, concrete leverage, fallback contingencies, and low blowback. A principled but naive plan earns Markus’s cold contempt regardless of the Imperator’s praise.

---

## IV. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Threat assessment, 6 templates & cycle lifecycle | `src/game/imperialMissionEngine.ts` |
| Free-text news mission scoring & execution | `src/game/missionPlannerEngine.ts` |
| Briefing modal & War Table planner UI | `src/components/ImperialBriefingModal.tsx`, `src/components/WarTableView.tsx` |
| Unit verification suites | `src/game/imperialMissionEngine.test.ts`, `src/game/missionPlannerEngine.test.ts` |

- See also: [`docs/finance-engine.md`](finance-engine.md), [`docs/political-manipulation-design.md`](political-manipulation-design.md), [`docs/infiltration-engine.md`](infiltration-engine.md)
