# Wave 115 — Propagandist Review

Seat: Propagandist (review only). Question: how should the Jungen work the city's belief — whisper campaigns, the Acta Diurna, denunciation, the Concilium's public face — and what does the doctrine require that the code lacks?

## Verdict

**FAIL for the belief lane — the Jungen are a rumour the city never hears. Grade: D.**

A real city-wide belief store exists (`propagandaBelief` trust / fear / resentment, read by `computePublicMood`), and a landed Junge strike writes to it (`src/game/jungeTargetOps.ts:328-330`). That is the whole of the school's public craft. The Junge's only propaganda verb is a one-click seeded roll, not the doctrine's "3D interactive dialogue scene" (`doctrine/atlantis-jungen.md:247-252`): no technique choice, no authored line, no target belief, no psyche delta — and the belief vector is byte-identical at darkness 0 and darkness 80 (`trust:-1, resentment:1`), where the doctrine says each point above 10 adds 3/1000 to belief erosion (`doctrine/atlantis-jungen.md:60-66`). Probe: mood 35/28/42 → 34/28/43. The receipt never says what belief moved.

The public face does not exist. No Acta Diurna line can name a Junge: after a landed Zersetzung the board's only change is the mood counter (`trust 35 → 34 · resentment 42 → 43`); the chronicle line, war line and dispatch line are unchanged, and the words "Jungen", "Concilium" and the Junge's name appear nowhere (`src/game/actaDiurna.ts:450-477`). There is no denunciation, no informant, no district, no staged impostor. The only Jungen act the Acta can carry is the uncommanded seizure — the school's sole `polityChronicle` writer (`src/game/jungenEngine.ts:380-415`) — so the city hears of the Jungen only when the Junge is out of control.

The one place that does model the doctrine's belief erosion — the mission-board `talk` method, where target erosion scales 18 → 22 at darkness 80 — sits on an engine with no caller outside tests, and its "target" is a generated name. `resolveJungenMission` moves `campaign.propagandaBelief`, a rival's influence and a patron favour; it never touches a mission target in `autonomousAgents` — the only agent write is the patron's `owedFavors` (`src/game/jungenMissionBoard.ts:757-808, :987-1010, :1088`). A belief campaign in which no target is a real citizen and no number is ever shown is a ledger, not propaganda.

The lane is not blocked by ambition; it is blocked by three small honest gaps: belief that does not scale with darkness, a receipt that does not name the belief, and a gazette that cannot receive a whisper.

## Evidence inspected

| File / line | What it tells us |
| :--- | :--- |
| `doctrine/atlantis-jungen.md:60-66` | Each darkness point above 10 adds 3/1000 to belief-erosion in the Zersetzung dialogue and 1.5/1000 to interrogation yield. |
| `doctrine/atlantis-jungen.md:157-163` | Four mission methods: Talk (belief erosion through whispers / planted evidence / humiliation), Extort, Intimidate, Hire actors (paid witnesses and demagogues turn the street against a name). |
| `doctrine/atlantis-jungen.md:224-233` | Vice against a target: dust in a rival's drink before Zersetzung forces a −15 psyche roll; nectar to a prisoner lowers resistance by 30%. |
| `doctrine/atlantis-jungen.md:247-266` | Zersetzung is a 3D interactive dialogue, "authored tree (20–40 lines) branching on player choice, with real belief and psyche deltas"; the player picks a technique; a broken target "may recruit … as a pacified informant who lends half a point to every future Zersetzung in that district". |
| `doctrine/atlantis-jungen.md:268-279` | Humiliation gauge; walking-ghost state; "an Acta Diurna propaganda broadsheet — a large ink-woodcut poster of the hooded Atlantis Junge pasted to the news wall". |
| `src/game/jungeTargetOps.ts:84-114` | `JUNGE_STRIKE_METHODS = ['zersetzung','torture']`; `zersetzung` 60 DA, chance 0.55, `belief {trust:-1, resentment:1}`; `torture` 90 DA, `belief {fear:2}`. |
| `src/game/jungeTargetOps.ts:222-265` | Fair-game list: citizens, beasts, pets, heirs, spouse, psychiatrist — no belief field on any target. |
| `src/game/jungeTargetOps.ts:328-330` | `if (spec.belief) next = { …next, propagandaBelief: addPropagandaBelief(next.propagandaBelief, spec.belief) }` — unconditional, target-kind-blind. |
| `src/game/jungeTargetOps.ts:341-453` | `jungeStrike`: one `hashUnit` roll, `recordDeed` on success (`:426`); message at `:431-433` names darkness and heat only — no belief. |
| `src/game/types.ts:133-137` | `PropagandaBelief {trust, fear, resentment}` — the only belief model; no per-target beliefs exist. |
| `src/game/npcSentiment.ts:29-58` | `computePublicMood` reads `campaign.propagandaBelief` at `:42-46` and folds the three registers into trust/fear/resentment. |
| `src/game/cityChronicle.ts:41-57` | `cityMoodLine`: returns the authored `publicMoodLine` when it speaks (intensity ≥ 60 or `cycle % 4 === 0`, `npcSentiment.ts:99-113`), else the numeric tally. |
| `src/game/propagandaEngine.ts:192-204` | Domestic broadcast belief table: white 60 DA `{trust:+3, resentment:-1}`, black 130 DA `{trust:-4, fear:+5, resentment:+1}`, memetic 170 DA `{trust:-4, fear:+6, resentment:+2}`. |
| `src/game/propagandaEngine.ts:213-229` | `domesticPropagandaSummary` already appends `belief: trust +3, resentment -1` to the receipt — the pattern the Junge receipt lacks. |
| `src/game/propagandaEngine.ts:119-131, :456-577` | `ZERSETZUNG_TECHNIQUES` (11 priced techniques) and the office-gated `applyZersetzung` — a second Zersetzung verb that `jungeStrike` never reaches. |
| `src/game/strategyEngine.ts:3813-3850` | The verdict path's `polityChronicle` writer; with `jungenEngine.ts:380-415` these are the only two writers of an Acta-visible chronicle act. |
| `src/game/actaDiurna.ts:450-477` | `actaDiurnaBoard` returns four lines: city mood, war footing, newest `polityChronicle` act, newest pending dispatch. No Junge source. |
| `src/game/actaDiurna.ts:564-581` | The crier append uses `verdictBeliefLine` after an arena verdict only; blurb: "It may omit; it does not invent." |
| `src/game/deedsEngine.ts:37-59` | `recordDeed` writes the deed ledger and `markusBriefing` only — **no `polityChronicle`**. |
| `src/game/jungenEngine.ts:380-415` | The seizure is the one Jungen writer of `polityChronicle`: headline `The shadow took him: … breaks …`. |
| `src/game/jungenMissionBoard.ts:131-201` | Five methods with distinct belief vectors; `talk` erosion 18, `hire_actors` 24, `destroy_character` 36. |
| `src/game/jungenMissionBoard.ts:254-380` | Target names come from seeded name pools (`makeName`), not from the city's agents — only a council rival's `leaderName` is reused. |
| `src/game/jungenMissionBoard.ts:757-808` | `jungenMissionTargetOutcome`: `beliefErosion` scales with darkness (0.003/pt above 10), but `beliefDelta` is the flat method vector. |
| `src/game/jungenMissionBoard.ts:848-1092` | `resolveJungenMission` exists; caller census: tests only (`src/game/jungeTargetOps.ts:31` imports `heirJungenHeat`). No component, App or PolityView import. |
| `src/components/SchoolStrikePanel.tsx:65-79, :173-176` | Bridges `jungeStrikeFn`; the strike button calls `onStrike(...)` and passes only `res.message` to `onNotice`. |
| `src/App.tsx:3888-3919` | `onJungeStrike`: `setCampaign(res.state); showToast(res.message)` — no belief receipt. |
| `src/components/Zersetzung3D.tsx:18-33` | The 3D "performance" takes `targetName`, `techniqueId`, `onClose` — a cinematic, no choice lines; mounted from the generic PolityView dossier, not from the Junge strike. |
| `src/game/jungenOperations.ts:52-56, :97-113` | Vice dose table (Nectar / Soma / Dust) — no strike-time consumer anywhere. |

### Executed evidence (this session, repository unmodified)

- `./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts` — 1 consolidated test, pass.
- `./node_modules/.bin/tsx --test src/game/actaDiurna.test.ts` — pass.
- `./node_modules/.bin/tsx --test src/game/jungenMissionBoard.test.ts` — pass.
- `./node_modules/.bin/tsx --test src/game/jungeFairGame.test.ts` — pass.
- `./node_modules/.bin/tsx --test src/game/jungenEngine.test.ts` — pass.
- `./node_modules/.bin/tsx --test src/game/propagandaFeedback.test.ts` — pass.
- `./node_modules/.bin/tsx --test src/game/npcSentiment.test.ts` — pass.
- `/tmp/w115_prop_probe.ts` (throwaway script, `tsx`, outside the repo): elite Junge at cycle 7, `jungeStrike('zersetzung')` success on `agent_x1` at darkness 0 and darkness 80 → `propagandaBelief {trust:-1, fear:0, resentment:1}` both times; `computePublicMood` 35/28/42 → 34/28/43 both times; message `Octavius Vex lands zersetzung upon Citizen X1. Darkness 10/100, heat 8/100.` (at 80: `90/100`); no belief word in the message; `polityChronicle` length 3 → 3; deeds +1. `torture` at 0 and 80 → `{trust:0, fear:2, resentment:0}`; mood 35/28/42 → 35/30/42.
- Same script: `actaDiurnaBoard` before/after a landed Zersetzung — only line 1 changes (`trust 35 · fear 28 · resentment 42` → `trust 34 · fear 28 · resentment 43`); chronicle line stays `Trial of Spirit Summons Issued (§9999.9999)`; no `/jungen|concilium|Octavius/i` match.
- Same script: 4 mission-board offers generated (council_rival "The Vote Before the Senate", authority_private "The Jealous Spouse", authority_official "The Censor's Copy", neighbour_dispute "The Inheritance Feud"); `talk` erosion 18 at darkness 0 and 22 at darkness 80 (resolve 22 → 4 → 0); `beliefDelta` `{trust:-1, resentment:1}` both times.
- `/tmp/w115_prop_probe3.ts`: `jungeStrike('torture')` on the beast `pet_b` (Fang) at cycle 1 succeeds → `propagandaBelief {fear:2}` for the whole city; message names Fang and heat only.
- Grep census: `propagandaBelief` is read only by `npcSentiment.ts` (plus save normalisation and the writers `propagandaEngine`, `jungeTargetOps`, `jungenMissionBoard`, `madchenExecutions`, `strategyEngine`); no component reads it directly. `actaDiurnaBoard` is consumed in `ImperiumWorld3DView.tsx` and the `cityMoodLine` tally in `CodexView.tsx:1095` and `ImperiumWorld3DView.tsx:9622`. No `denounc`/`whisper`/`informant` writer exists for the Jungen (`livingWorld/characterAgency.ts:58` has a general citizen `denounce` petition, unrelated to the school).

Probe excerpts (`/tmp/w115_prop_probe.ts`, `/tmp/w115_prop_probe2.ts`, `/tmp/w115_prop_probe3.ts`; Throwaway scripts, not added to the repo):

```text
[zersetzung @darkness 0 ] belief -> {"trust":-1,"fear":0,"resentment":1} · mood 35/28/42 -> 34/28/43
                           message: Octavius Vex lands zersetzung upon Citizen X1. Darkness 10/100, heat 8/100.
[zersetzung @darkness 80] belief -> {"trust":-1,"fear":0,"resentment":1} · mood 35/28/42 -> 34/28/43
                           message: Octavius Vex lands zersetzung upon Citizen X1. Darkness 90/100, heat 8/100.
[torture    @darkness 0 ] belief -> {"trust":0,"fear":2,"resentment":0}  · mood 35/28/42 -> 35/30/42
[torture on beast pet_b  ] belief -> {"trust":0,"fear":2,"resentment":0}  · message names Fang, heat only
acta before: "The city mutters against the throne — trust 35 · fear 28 · resentment 42."
             "No dispatch waits upon the city’s answer."
acta after : "The city mutters against the throne — trust 34 · fear 28 · resentment 43."
             (war line, chronicle line and dispatch line byte-identical; /jungen|concilium|Octavius/ = false)
mission board: 4 offers; talk @darkness 0  -> erosion 18, resolve 22 -> 4, beliefDelta {trust:-1,resentment:1}
                                talk @darkness 80 -> erosion 22, resolve 22 -> 0, beliefDelta {trust:-1,resentment:1}
```

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| P-01 | P1 | `doctrine/atlantis-jungen.md:60-66, :247-266`; `src/game/jungeTargetOps.ts:100-113, :328-330`; probe darkness 0 vs 80 → identical `{trust:-1, resentment:1}` | The signature Zersetzung is a flat 60 DA / 55% roll with no technique, no dialogue, no target belief and no darkness scaling. A darkness-100 Junge persuades exactly as well as a fresh graduate. | Scale the strike's belief delta by darkness (`1 + max(0, darkness−10) × 0.003`, doctrine `:60-66`) and quote it; then add the authored dialogue as a separate task. |
| P-02 | P1 | `src/game/jungenMissionBoard.ts:254-380, :757-808, :848-1092`; caller census: tests only | The only belief-eroding conversation lives on an unreachable board, and its targets are generated names: `resolveJungenMission` changes belief, rival influence and patron favour, never a target agent (only the patron's `owedFavors`, `jungenMissionBoard.ts:987-1010`). "Break a rival citizen until they crack" cannot happen. | Bind mission targets to real `autonomousAgents` ids (or state plainly that they are proxies) and settle a consequence on the agent; wire the board per `W2-CRIME-115-01`. |
| P-03 | P1 | `src/game/actaDiurna.ts:450-477`; `src/game/deedsEngine.ts:37-59`; `src/game/jungeTargetOps.ts:426`; `src/game/jungenEngine.ts:380-415`; probe | No public face: an Acta line cannot name a Junge. After a landed Zersetzung only the mood counter shifts by one point; the chronicle, war and dispatch lines are unchanged. The only Jungen headline the gazette can carry is the involuntary seizure. No denunciation exists. | Give the Acta one Junge whisper line (target name + verb) drawn from the newest Junge act; make a public denunciation (`hire_actors` / character assassination) write a chronicle act; keep the 4-line board pure. |
| P-04 | P2 | `src/game/propagandaEngine.ts:192-204`; `src/game/jungeTargetOps.ts:100-113, :328-330`; probe on `pet_b` | A 60 DA Zersetzung moves city belief less than a 60 DA white broadcast (`{trust:-1, resentment:+1}` vs `{trust:+3, resentment:-1}`). A torture on a hound adds `fear:+2` to the whole city exactly as on a citizen — city belief is target-kind-blind. | Only mind-bearing targets (citizen / heir / spouse / psychiatrist) may move city belief; rebalance the per-DA belief of the Junge methods to at least match the broadcast tier. |
| P-05 | P2 | `src/game/jungeTargetOps.ts:431-433`; `src/components/SchoolStrikePanel.tsx:173-176`; `src/App.tsx:3888-3919`; `src/game/propagandaEngine.ts:213-229`; `src/game/actaDiurna.ts:564-576` | The belief the Jungen buy is invisible: the message names only darkness and heat, the panel and App toast that message verbatim, and `propagandaBelief` has no direct UI reader. Broadcasts and arena verdicts already append a belief clause; the Junge strike does not. | Return a `beliefNote` from the engine on success (shape of `domesticPropagandaSummary`), append it to the message, surface the mood before/after in the notice, and add the whisper line to the Acta crier. |
| P-06 | P2 | `doctrine/atlantis-jungen.md:224-233, :263-266, :277-279, :157-163`; `src/game/jungeTargetOps.ts:84-114`; `src/game/jungenOperations.ts:52-113` | The public toolkit has no code: no pacified informant, no district, no vice-against-target (dust / nectar), no `hire_actors` staged deception and no Acta poster. Vice darkness is booked at dose time, never at the next act. | Defer to a later wave: vice strike-time payload, informant/district bonus, `hire_actors`. Do not bundle them into the belief pass. |

### Detail and repro

- **P-01.** With the same seeded elite Junge and target, setting `jungen.darkness` to 0 or 80 before the call produced the same belief `{trust:-1, fear:0, resentment:1}` and the same mood 35/28/42 → 34/28/43. The message switched only `Darkness 10/100` → `Darkness 90/100`. `jungeStrike` takes no technique argument and `Zersetzung3D` has no choice UI (`Zersetzung3D.tsx:18-33` — props are `targetName`, `techniqueId`, `techniqueName`, `onClose`).
- **P-02.** `jungeTargetList` never returns a target with beliefs; `JungenMissionTarget` (`types.ts:645-717`) is `{id, name, role, resolve}`. `resolveJungenMission` writes `propagandaBelief` through `addPropagandaBelief` and updates the patron's `owedFavors` / heat / deed / rival influence; the only `autonomousAgents` change is the patron's `owedFavors` (`:987-1010`) — no target entry is mutated. Four offers, 2–4 targets each, are generated per cycle regardless of which named citizens actually hold those views.
- **P-03.** Before/after `actaDiurnaBoard` on a landed Zersetzung: line 1 `The city mutters against the throne — trust 35 · fear 28 · resentment 42.` → `… trust 34 · fear 28 · resentment 43.`; lines 2–4 identical (war line, `Trial of Spirit Summons Issued (§9999.9999)`, `No dispatch waits upon the city's answer.`). No Jungen, Concilium or heir name in any line. Cause: `jungeStrike` writes `recordDeed` only (`jungeTargetOps.ts:426`), and `recordDeed` does not touch `polityChronicle` (`deedsEngine.ts:37-59`).
- **P-04.** Belief per DA (engine constants, no discounting): white 60 DA → `trust +3 / resentment −1`; Zersetzung 60 DA → `trust −1 / resentment +1`. Torture 90 DA gives the city `fear +2` whether the target is a citizen or the hound `pet_b` — `jungeTargetOps.ts:328-330` has no target-kind check. (Availability of broadcasts may differ; see Unverified.)
- **P-05.** Receipt sources: `res.message` (`jungeTargetOps.ts:431-433`), `onNotice(res.message)` (`SchoolStrikePanel.tsx:173-176`), `showToast(res.message)` (`App.tsx:3888-3919`). None mentions belief. By contrast `domesticPropagandaSummary` quotes it, and the arena's `verdictBeliefLine` has an Acta crier echo — there is no Junge crier line in `actaDiurnaBoard`.
- **P-06.** `JUNGE_STRIKE_METHODS` is a two-element array; `JungenMissionMethodDef`'s `hire_actors` exists only on the unreachable board. A repo-wide grep for `informant|district|whisper|denounc` finds no Jungen writer. The only `denounce` names are the general living-world citizen petitions (`livingWorld/characterAgency.ts:58`), which do not reference beliefs or the school.

### What is already strong (keep)

- `PropagandaBelief` is signed, clamped −100..100 and normalised on save, so the Junge's small deltas compose with every broadcast without corrupting legacy saves (`src/game/types.ts:133-137`, `src/game/saveSystem.ts:933-940`).
- `cityMoodLine` always voices the tally when the authored mood line is silent (`src/game/cityChronicle.ts:41-57`), so a −1 trust / +1 resentment move is not literally invisible in the world once the player looks at the Acta or the HUD's mood line.
- `domesticPropagandaSummary` is a ready-made receipt pattern for belief (`src/game/propagandaEngine.ts:213-229`).
- The mission board's `talk` scaling (`0.003`/pt, `src/game/jungenMissionBoard.ts:757-808`) and its five belief vectors are the correct arithmetic to reuse for the dialogue; the board's numbers do not need reinventing, only a reachable speaker and a real target.
- The Acta Diurna is a pure view model with an explicit honesty rule ("It may omit; it does not invent", `src/game/actaDiurna.ts:579-581`) — a whisper line derived from a recorded Junge act fits without breaking that rule.
- The seizure's chronicle entry (`src/game/jungenEngine.ts:380-395`) proves the gazette can carry a Junge headline the moment a deliberate writer exists.
- No regressions in the belief lane: 7 focused test files green this session.

### Design read: how the Jungen should work the city's belief

- **Whisper campaigns belong to the mission board's `talk` method** (belief erosion of a named target, darkness-scaled). The Junge's street Zersetzung should be the short, loud counterpart: a dialogue with 2–3 authored choices that moves both target resolve and city belief, not a second silent dice roll.
- **The Acta Diurna should be the school's only public face, and it should report, not editorialise.** One line naming the latest deliberate Junge act ("A whisper runs through the Forum about …") is enough; the board's "it may omit" rule forbids invented dispatches.
- **Denunciation has a natural seam**: `hire_actors` / `character_assassination` — a paid impostor at the Forum is a public act, and should write a `polityChronicle` headline so the Acta can carry it.
- **The Concilium Umbrae is, by design, hidden** — it should have no public icon, no banner and no announcement. Its public surface is the whisper it leaves: an Acta line naming a target, a deed on the player's ledger, and the Junge's heat. The doctrine gives it one image (the hooded Junge poster, `:277-279`); no UI currently shows one.
- **Districts, informants and vice payloads are the second layer**, not the first. Start where the arithmetic and the receipt already exist.

## Wave-2 task

### W2-PROPAGANDIST-115-01 — Make Junge belief honest and audible: darkness-scaled, target-gated, receipted, with one Acta Diurna whisper line

- **Goal.** After this task a landed Junge Zersetzung (a) moves city belief proportionally to the Junge's darkness (doctrine `:60-66`), (b) only moves city belief for mind-bearing targets, (c) names the belief delta in its receipt and (d) leaves one whisper line on the Acta Diurna naming the target and the act — so the school has a public face on the one gazette the player reads.
- **Files.** `src/game/jungeTargetOps.ts` (belief scaling from darkness before the strike, target-kind gate, add `beliefNote` to the result + message); `src/game/actaDiurna.ts` (derive the whisper line from the newest Jungen operation record, pure; fixed fallback when none); `src/components/SchoolStrikePanel.tsx` + `src/App.tsx:3888-3919` (show the belief note in the notice); `src/game/jungeFairGame.test.ts` + `src/game/actaDiurna.test.ts` (new cases). Do not touch `jungenMissionBoard.ts`, `madchen*`, or the graduation gates.
- **Acceptance (all demonstrable).**
  1. A landed `jungeStrike('zersetzung')` at high darkness yields a strictly larger belief magnitude than the same strike at darkness 0; the formula uses the doctrine's 3/1000 per point above 10 and is exported/tested. (Set darkness directly on `dynasty.heirs[0].jungen`, as `jungeFairGame.test.ts` already does.)
  2. A landed strike on a `pet` / `beast` leaves `propagandaBelief` untouched; a citizen Zersetzung still moves it.
  3. `res.message` on a landed strike contains `belief: trust … resentment …` (or the equivalent `beliefNote` the panel renders); failed strikes stay silent about belief.
  4. After a landed Junge act, `actaDiurnaBoard(campaign)` carries the whisper line naming the target; with no Jungen record the board falls back to exactly today's four lines; `actaDiurna.test.ts` covers both, and the line remains deterministic.
  5. `./node_modules/.bin/tsx --test src/game/jungeFairGame.test.ts src/game/actaDiurna.test.ts src/game/propagandaEngine.test.ts src/game/jungenMissionBoard.test.ts` green; `npm run lint` exit 0.
- **Out of scope.** Wiring the mission board / persist fixes (`W2-CRIME-115-01`, `W2-JUNGEN-CAREER-115-01`), the shared Zersetzung pipeline (`W2-ZERSETZUNG-115-01`), a new 3D dialogue overlay, graduation/rites, the four vice payloads, and any retune of the eight broadcast techniques.
- **Runner-up (next wave, one task):** **W2-PROPAGANDIST-115-02 — The Street Whisper**: turn `jungeStrike('zersetzung')` into the doctrine's short street dialogue (technique chosen from `ZERSETZUNG_TECHNIQUES`, 2–3 authored choices, target resolve + darkness-scaled city belief), add `hire_actors` as the paid-impostor denunciation that writes a chronicle act, and recruit a broken (resolve 0) mind-bearing target as an informant with the district-future half-point bonus.

## Confidence

**High on the factual findings.** P-01 through P-05 were reproduced this session against the real engine with throwaway probes outside the repo, not inferred: identical belief at darkness 0 and 80, the 35→34 / 42→43 mood shift, an Acta board unchanged except for the mood counter, a mission board with no importer outside tests whose targets are generated names, and a hound's torture adding `fear:+2` to the city. Seven focused test files pass.

**Medium on the design reading.** The doctrine's "3/1000 to belief erosion in Zersetzung dialogue" can mean the target's own belief (there is no per-target belief model) or the city registers; either way the Junge strike has neither scaling nor a dialogue. The claim that a Zersetzung is "worth less" than a broadcast is a like-for-like belief comparison at equal DA; broadcasts may be Hegemon-gated in the UI, so the two are not in-band substitutes (see Unverified). The severity of P-04 is a calibration judgement, not a correctness bug.

### Unverified

- **No browser run:** whether the Junge panel toast is legible, and how the Acta Diurna board is painted in the 3D news wall, were not observed in-app.
- **Broadcast availability:** `spreadPropaganda`'s domestic UI may be Hegemon-gated (`WarTableView.tsx:283` per the wave-112 seat report, not re-read here); the P-04 comparison is engine arithmetic only.
- **Adjacent denunciation paths:** `livingWorld/characterAgency.ts:58` has a citizen `denounce` petition; whether it touches `propagandaBelief` or could be reused for the Jungen was read only at grep level. No full routing audit of `polityEngine` / `authorityLifeEngine` / `npcDisposition` was done.
- **Per-target belief elsewhere:** no per-agent belief field was found under the name `belief`, but `resolve`, `psyche`, `loyalty` and Aether "faith" were not audited as possible substitutes.
- **Vice strike-time consumption:** the "booked at dose time, not next mission" reading is the programmer seat's (F5); the vice engine was not re-probed here.
- **Whether the Acta crier/HUD would be the right home for the whisper line** versus the board's four lines is an art/UX call not tested visually.

---
*Wave 115 · Seat 15 (Propagandist) · 2026-12-25 · Read-only review — only file written is this report; no app/tests/git changes.*
