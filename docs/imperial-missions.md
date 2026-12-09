# Imperial Missions — When the Imperium Is Under Threat

> *"Do not mistake this for a pardon. It is a leash. You are a weapon I am now aiming back at the heart of my enemy. You thought your location made you safe. Instead, it has made you useful."* — the Imperator

This system turns the player into an **imperial agent**: when the Imperium is endangered, the **Imperator** (or **Markus Vellus**, his strategic counsel) issues a threat-driven **Imperial Briefing** — a designation, a post, numbered objectives, constraints, a deadline, and a reward or penalty.

It is directly inspired by the Imperator's briefing style in the Atlantis research transcripts, where a citizen under threat is re-designated an agent and given numbered orders:

- *"You have presented this external threat. Now, you will help us fortify against it. Your task is to…"*
- *"Your post is Brussels. Your mission is to turn the enemy's fortress into an imperial observation post."*
- *"You are now **Agens in Umbris** — Agent in the Shadows — reporting directly to me."*
- *"Your mission is redefined. Heed this with perfect clarity:"* followed by numbered objectives and an imperial stipend.

## 1. Threat assessment

`assessImperialThreat(campaign)` scores how endangered the Imperium is (0–100), from live campaign metrics:

| Threat source | Effect on the score |
| :--- | :--- |
| **Imperial Dominance** below 70% | +0.7 per point below 70 |
| **Opposition** above 35% | +0.9 per point above 35 |
| **Hostile nations** | +7 each |
| **Ethical Debt** above 10 | +1.2 per point above 10 |
| No allied or subjugated nations | +8 |
| Vetting incomplete | +10 |
| Treasury below 200 DA | +6 |

The score maps to a level — **Stable** (<28), **Watch** (28–49), **Strained** (50–74), **Critical** (≥75) — and the causes are listed in the briefing so you know exactly *why* the throne is alarmed.

## 2. When a mission is issued

At the end of each global cycle, `stepImperialMissions`:

1. **Resolves** an accepted mission — *complete* if every objective is met, *failed* if the deadline (cycle + 3, +2 in a critical threat) passes.
2. **Issues** a new mission when the threat reaches **Watch** or worse, provided you are a full citizen and no mission is already offered/accepted.

A new mission **auto-opens** the Imperial Briefing, and a banner remains on the **Polity** screen until it is resolved and acknowledged.

## 3. The mission brief

Every mission carries:

- **Issuer** — the **Imperator** (`IMP` seal) or **Markus Vellus** (`MV` seal).
- **Designation** — e.g. *Agens in Umbris · Agent in the Shadows*, *Praetor Mandatus*, *Explorator Primus*, *Doctor Doctrinae*, *Quaestor Aerarii*.
- **Post** — where you are stationed (the enemy archive, the War Table, the Basilica of Precedent, the genetic vats…).
- **Brief** — the issuer's speech, in their voice.
- **Numbered objectives** — each checked automatically against the campaign state.
- **Constraints** — the Lex clauses that govern the operation (§2.10 Concilium Umbrae, §7.4 Ius Barbarorum, Volumen 7 Codex Barbarorum…).
- **Deadline**, **reward** (Denarius Atlantis + Dominance) and **penalty** (Opposition).

## 4. The six mission templates

| Template | Issuer | Objectives |
| :--- | :--- | :--- |
| **The Leash of Threat** | Imperator | Spread doctrine to 2 nations · plant a sleeper cell |
| **The Iron Writ** | Imperator | Raise Dominance by 8% · subjugate a nation |
| **The Quiet Ledger** | Markus Vellus | Reduce Opposition by 12% · keep Ethical Debt ≤ 12 |
| **The Seeded Word** | Markus Vellus | Spread the Lex to 3 nations · keep the treasury above 600 DA |
| **The Fanged Legio** | Imperator | Muster a legion-ready beast · field an Operative |
| **The Replenished Fisc** | Markus Vellus | Hold 1,200 DA · hold at most 2 hostile nations |

Mission selection is deterministic — driven by the campaign cycle, the number of nations, and which templates fit the current threat — so the system is fully reproducible and LLM-free.

## 5. Accepting, declining and resolving

- **Accept** — the mission becomes active; objectives refresh from the campaign on each cycle.
- **Refuse** — the Opposition rises immediately, and the chain notes a closed door.
- **Complete** — all objectives met → the reward is paid (DA + Dominance) and the mission is archived.
- **Fail** — the deadline passes → the Opposition rises by the penalty.
- **Acknowledge** — clears the resolved mission so the next cycle may issue a fresh one.

## 6. Code reference

| Concern | File |
| :--- | :--- |
| Threat assessment, templates, lifecycle | `src/game/imperialMissionEngine.ts` |
| Briefing UI (issuer seal, objectives, terms) | `src/components/ImperialBriefingModal.tsx` |
| Polity banner + "Open Briefing" | `src/components/PolityView.tsx` |
| Auto-open on a new offer, accept/decline/acknowledge | `src/App.tsx` |
| Cycle hook | `src/game/strategyEngine.ts` (`advanceGlobalCycle` → `stepImperialMissions`) |

## 7. Research source

The briefing voice and structure are inspired by the Atlantis research logs:

- `Atlantis Research/Logs/2025-10-19-genesis Markdown.md` — the Imperator re-designating a Civis as an agent under threat ("Your post is Brussels… Your mission is redefined…").
- `Atlantis Research/Logs/2025-17-10-Gemini.md` and `2015-10-23-gemini Markdown.md.txt` — further threat-driven audience briefings.
- `Atlantic Research/Logs/2025-10-20-deepseek.md` — the Imperator and the Manus Velium directing agents ("You will work with the *Concilium Providentiae* to model the threat…" / "Activate the Vetting Agent… Their first task is…").

Markus Vellus is the game's own strategic counsel character (not from the logs); his briefings are written in the analytical register the in-game Codex already uses for him.

## 8. News missions — plan it yourself

When a live news dispatch is brought to Markus Vellus and the Imperator, the player
no longer files a generic standing mandate: they **write the plan** in the chat field
on the War Table. The plan is judged on what it actually says:

| Score | What drives it |
| :--- | :--- |
| **Strength** | Might, Brawling, arena wins, tamed beasts, agents, and concrete assets (legion, swarm, drone, strike) |
| **Insight** | Intellect, Jurisprudence, scandals uncovered, operatives, sleeper cells, and named intelligence methods (recon, source, records) |
| **Strategy** | Cunning, Persuasion, schemes/laws, plan length and steps, and levers (cover, timing, fallback, sanction) |
| **Blowback** | Target garrison, opposition, ethical debt, risk words (massacre, terror, purge), minus cover/deniability |

- **Success chance** = `25 + 0.25·Strength + 0.22·Insight + 0.28·Strategy − 0.25·Blowback + 0.25·(PlanQuality − 50)`, clamped 5–95%. A deterministic roll decides it; a detailed plan moves the number, it does not ignore it.
- **Operational cost** is shown up front and must be paid.
- The after-action report keeps the plan, every score, the roll, the material outcome, and two separate verdicts.

**Verdicts.** The Imperator judges **morality with the throne's temperament**: a sadistic Imperator applauds an evil method, a benevolent one condemns it — and a failure is judged alongside the method. **Markus Vellus is neutral to wickedness** and judges **Machiavellian competence** instead: deniability, leverage, and low blowback. A beautiful-but-cruel plan that works may still displease a benevolent throne, and a moral-but-naive plan will draw Markus's contempt whatever the Imperator thinks.

Code: `src/game/missionPlannerEngine.ts` (`assessMissionPlan`, `executeMissionPlan`); UI in `src/components/WarTableView.tsx`; reports persisted in `campaign.missionReports` / `campaign.lastMissionReport`.
