# 03 — Propagandist seat · Wave 112

**Seat:** w112-propagandist (Propagandist — *Vox Atlantis*)  
**Deliverable:** candidate Lex text for propaganda, offered for evaluation. **Nothing has been applied to the canonical corpus.**  
**Proposed placement:** a new volume, `Volumen XX – Vox Atlantis` (Vol. XX is unused in the lore table, `doctrine/lore-doctrine-and-culture.md:19-42`). The Legifer owns the number; every `§20.x` below is renumberable.

---

## 0. Sources checked

| Source | What it establishes |
|---|---|
| `docs/gamedev-team/wave-112/00-brief.md:26,33-35,46-53,60-61` | Propaganda scope (Vox Atlantis, the Panopticon, the domestic broadcast); house style; the names hard rule — Imperator's final spelling: "Atlantis Mädchen" (with the umlaut ä wherever available, not a-e) and "Atlantis Jungen", never translated; the rule that codified law must match existing mechanics and quote numbers exactly. |
| `public/assets/aistudio/system_prompt_default_0f45475a.txt:803-807` (§M.3), `:827` (§M.7), `:791` (§M.1) | *Lex Veritatis et Obscurationis*: truth never weaponized to cause harm; obfuscation only for the protection of the Imperium. Codex Morum subordinate to the Lex. House style copied verbatim. **No propaganda text exists in the corpus today** (grep for propaganda / Vox / Panopticon / Zersetzung / Magister in the file: 0 hits). |
| `doctrine/zersetzung-and-propaganda.md:77,87,110-124,126-128,134-136,164` | Hegemon stage gate; "where Zersetzung strikes one mind, propaganda moves entire populations"; the covert page tells the truth (cost shown, refusal charges nothing, receipts, State Control meter, HUD/Codex mood line, Envoy context); domestic tier by technique kind; conversion paths. |
| `src/game/propagandaEngine.ts` | The eight `PROPAGANDA_TECHNIQUES` (`:99-107`; names, kinds, costs 60/90/130/160/80/140/150/170 DA, descriptions); `PROPAGANDA_LOG_LIMIT = 40` (`:25`); `DOMESTIC_PROPAGANDA_EFFECTS` (`:192-204`); belief registers clamp −100..100 (legacy save → zero); foreign/rival numbers (`:320-345`); dark stain +5 Shadow / +3 Tyranny on black and deepfake only (`:366-372`); `VERDICT_BELIEF_DELTAS` (`:34-44`); deed via `recordDeed(state,'propaganda',…)`; `adjustStateControl` (`:580-612`). |
| `src/game/stateSecurityEngine.ts:20-90` | `SPECULATOR_STATE_CONTROL_GAIN = 5` per cycle while `currentOfficeId === 'speculator'`; `stateControlSuppression = round(clamp(stateControl,0,100)/20)` (0–5); Surveillance Sweep: Speculator or Imperator, State Control ≥ 25, 120 DA → Suspicion −5, Opposition −3, Tyranny +2. |
| `src/game/deedsEngine.ts:21,93-105` | `propaganda: { label: 'Spread propaganda', epithet: 'Propagandist', ethical: -10 }`; Notoriety = clamp(round(Σ max(0,−ethical) of uncleared deeds / 2), 0, 100). |
| `src/game/npcSentiment.ts:40-43`, `src/game/cityChronicle.ts:37-55`, `src/game/strategyEngine.ts:3612-3617,3786,3804-3854` | Propaganda belief folds into the public-mood registers; `cityMoodLine` (authored line when the city speaks, else tally); arena verdict belief is applied **once at settlement**, not at the thumb. |
| `src/components/WarTableView.tsx:283,1270-1395` | `const showPropaganda = isHegemon;`; Tighten/Relax pass ±8 (`propaganda-tighten-control` / `propaganda-relax-control`); buttons disabled and titled `Requires N DA` when the treasury cannot pay; Broadcast receipts, newest first, 3 shown, "N on record". |
| `src/game/actaDiurna.ts:31-40,129-207,480-504`; `doctrine/civic-life-and-quarter.md:319-324` | Acta Diurna: pure reader, no state of its own, no save field; `ACTA_DIURNA_CATEGORY = 'Forum Gazette'`; headline ≤ 140 chars, face line ≤ 56; the four lines; crier on the Veteran Citizen. |
| `src/game/operativeEngine.ts:33,113-115,228-233,393-404` | Operative Cadre `propagandist`: name "Propagandist", title "Vox Atlantis", cost 200 DA; each cycle, `spreadPropaganda(…,'gray_propaganda')` at the first nation whose stance is not `subjugated`. |
| `doctrine/lore-doctrine-and-culture.md:76`; Seven Pillars V ("The Janus Mirror", *Aliud civibus, aliud hostibus* — §M.1 · §M.7); `doctrine/feature-overview-good-and-evil.md:96` | The "archive is not a court; it is a press" proverb; the inside/outside maxim; the good/evil framing of the eight techniques. |

**No number, cost, threshold or count in this draft is new.** Two things are *derived* and are flagged for the Lead in §2: the "single voice" law (§20.1) and the "one press" law (§20.9).

---

## 1. Candidate text — for review, not applied

---

## Volumen XX – Vox Atlantis
*Volume XX – The Voice of Atlantis*

### §20.1 – De Voce Unica
**The Single Voice**

*Principium:* "Una vox, una voluntas."  
**Law:** The Imperium has one propaganda and it is called *Vox Atlantis*. There is no rival broadcast: the eight crafts of §20.2 are one voice under different masks, and the mask is chosen for the audience — *Aliud civibus, aliud hostibus* (§M.1 · §M.7): truth is its sword among citizens and obfuscation its lawful shield against enemies (§M.3). All eight crafts may be spoken to every audience; the maxim orients the choice, it does not forbid a craft. The covert page, the domestic broadcast and the Panopticon are opened only at the stage of Hegemon. Where Zersetzung strikes one mind, propaganda moves entire populations; the one instrument does not perform the work of the other. The Operative Cadre's Propagandist bears the title *Vox Atlantis* (200 DA) and each cycle aims Gray Propaganda at the first nation whose stance is not subjugated.

### §20.2 – De Octo Artibus
**The Eight Crafts**

*Principium:* "Veritas civibus, umbra hostibus."  
**Law:** *Vox Atlantis* speaks in eight crafts, and none is free. The price is paid from the treasury in DA when the word is spoken; a treasury that cannot pay hears no broadcast and loses nothing. The eight crafts are:

| Craft | Cost | What it is |
|---|---|---|
| White Propaganda | 60 DA | Truthful broadcasts from an acknowledged Imperial source. |
| Gray Propaganda | 90 DA | Source-obscured half-truths seeded into foreign media. |
| Black Propaganda | 130 DA | Forged documents and false-flag leaks attributed to the enemy. |
| Deepfake Persona | 160 DA | A Magister Simulationis double of a leader speaks false decrees. |
| Rumor Campaign | 80 DA | A whispered lie that runs faster than any crier. |
| Cultural Subversion | 140 DA | Rewrite a nation's stories until they dream of Atlantis. |
| Active Measures | 150 DA | Coordinated forgeries, disinformation and influence operations against a foreign power. |
| Memetic Warfare | 170 DA | Self-propagating ideas weaponized to colonize a population's mind. |

**Law:** Every craft may be aimed at the Imperium itself (§20.4), at a foreign nation (§20.3) or at a rival faction (§20.3). Each completed broadcast is entered in the Broadcast receipts, newest first; the ledger keeps the newest forty entries and no more (§20.8).

### §20.3 – De Nuntio Externo
**The Foreign Broadcast**

*Principium:* "Fama ante legiones volat."  
**Law:** When *Vox Atlantis* is aimed at a foreign nation, the nation's doctrine spread rises by 12 points — 16 if the craft is Black Propaganda or Deepfake Persona, 22 if it is Cultural Subversion — and its stability falls by 6 points, or 10 under Black Propaganda or Deepfake Persona. Doctrine spread and stability are held between 0 and 100. When it is aimed at a rival faction, the faction's influence falls by 8 points — 12 under Black Propaganda or Deepfake Persona — and a faction reduced to 20 influence or fewer is disenfranchised; influence is held between 0 and 100. The broadcast raises the doctrine spread on which conversion rests: at 100 doctrine spread a nation is turned `allied` by the instruments that sway public opinion, spread the doctrine and spread the faith.

### §20.4 – De Nuntio Domestico
**The Domestic Broadcast**

*Principium:* "Fides, metus, odium in libra civis."  
**Law:** When *Vox Atlantis* is aimed at the Imperium itself, it moves Dominance, State Control and the Belief of the citizens. The eight crafts differ as follows; a register not named is unchanged. Dominance and State Control are held between 0 and 100; the belief registers between −100 and +100 (§20.5).

| Craft | Dominance | State Control | Belief (trust / fear / resentment) |
|---|---|---|---|
| White Propaganda | +5 | +2 | trust +3, resentment −1 |
| Gray Propaganda | +3 | +4 | trust +1, fear +1 |
| Rumor Campaign | +2 | +5 | fear +2, resentment +1 |
| Cultural Subversion | +3 | +4 | trust −1, fear +1, resentment +2 |
| Black Propaganda | +2 | +6 | trust −4, fear +5, resentment +1 |
| Deepfake Persona | +2 | +6 | trust −3, fear +4, resentment +2 |
| Active Measures | +2 | +6 | trust −2, fear +3, resentment +3 |
| Memetic Warfare | +2 | +6 | trust −4, fear +6, resentment +2 |

**Law:** The receipt of a domestic broadcast names the craft and the numbers it moved. One domestic White leaves the starter city at trust 44 · fear 29 · resentment 39; a following domestic Black leaves it at trust 39 · fear 36 · resentment 42.

### §20.5 – De Fide Civium
**The Belief of the Citizens**

*Principium:* "Tres librae populum tenent."  
**Law:** What the city has heard is kept in three belief registers — trust, fear and resentment — each held between −100 and +100. A save that predates the registers reads them as zero, and its city is unchanged. The registers are folded into the trust, fear and resentment from which the public mood of the city is read; the city speaks that mood in the world HUD and in the Codex (§20.8).

**Law:** The Amphitheatrum also speaks to the registers, and it speaks once. At the settlement of a verdict — never at the moment of the thumb — the city takes +2 fear if the condemned was slain, +2 trust if spared, and +2 resentment if humiliated. Only these three verdicts move the registers; any other or missing verdict leaves them untouched.

### §20.6 – De Macula et Gloria
**The Stain and the Brand**

*Principium:* "Macula et laus in tabula manent."  
**Law:** Two crafts leave a stain upon the throne: every Black Propaganda broadcast and every Deepfake Persona broadcast, to whichever audience it is spoken, adds +5 Shadow and +3 Tyranny. No other craft does this. And every broadcast — every craft, every audience, every target — is branded upon the sovereign as Propaganda: entered in the ledger of deeds as "Spread propaganda" under the epithet *Propagandist*, with a weight of −10. That weight feeds Notoriety (the sum of negative deed weights, halved and held between 0 and 100); it is not a direct change of Ethical Score. No broadcast is without a name.

### §20.7 – De Panopticone
**The Panopticon**

*Principium:* "Qui omnia videt, omnia regit."  
**Law:** State Control is the Panopticon's measure, held between 0 and 100. The sovereign may tighten it by 8 or relax it by 8. Tightening adds +8 State Control, +2 Tyranny and +2 Opposition; relaxing adds −8 State Control, −1 Tyranny and −1 Opposition. Opposition is held between 0 and 100. While the sovereign holds the office of Speculator Civitatis, State Control rises by 5 points each cycle, to its ceiling of 100. Each cycle, State Control suppresses the growth of Opposition by the whole number nearest to one twentieth of its value — 0 at State Control 0, up to 5 at State Control 100. The Speculator (or the Imperator) may order a Commission-wide Surveillance Sweep for 120 DA when State Control stands at 25 or higher: Imperial Suspicion falls by 5, Opposition by 3, and Tyranny rises by 2.

### §20.8 – De Pagina Coverta
**The Covert Page**

*Principium:* "Verbum suum pretium habet."  
**Law:** The covert page of the War Table tells the truth about its own works. Every craft on the page shows its price in DA before it is pressed, and a craft the treasury cannot pay is not offered; a refused broadcast costs nothing. A completed broadcast prints its receipt — the cycle, the craft, the target and the numbers it moved — and the newest three receipts stand under the title *Broadcast receipts · newest first* beside the count on record, with the live State Control meter above them. The ledger keeps the newest forty broadcasts and no more. The city's mood is spoken in the world HUD and mirrored in the Codex; the public mood and the last broadcast travel in the Envoy's context. The covert page opens only at the stage of Hegemon (§20.1).

### §20.9 – De Acta Diurna
**The Forum Gazette**

*Principium:* "Quod actum est, acta referunt."  
**Law:** The Imperium keeps one press, the Acta Diurna: a bronze board in the Forum, read aloud by the Veteran Citizen as the Acta Diurna crier. The press has no voice of its own and holds no record of its own; it only repeats what the city already holds — the city's mood, the city's war footing, the newest act of the polity chronicle (its cycle and its headline), and the newest dispatch awaiting the city's answer (its title and its actor, and nothing else of it). Where no act is posted, or no dispatch waits, the board says so plainly. The press is not a court and does not judge: the Imperium does not forget — it refiles. Its headline is clipped at 140 characters and its face at 56; the crier speaks the same lines as the board. The press is written from the state; the state is never written from the press.

---

## 2. Notes for the Legifer / Lead (what is derived, what was left out, open points)

- **Derived, not verbatim in any statute:** §20.1's "single voice" (the Imperium has one propaganda instrument, *Vox Atlantis*; repo-wide grep found no existing "one voice" statute) and §20.9's "one press" (the Acta Diurna is the only press mechanic that exists; the "press" phrase comes from `doctrine/lore-doctrine-and-culture.md:76`). Both rest directly on code and lore cited above — but they are this seat's codification, not quotations of an earlier law. Please confirm or strike.
- **All eight crafts for all three audiences** is stated explicitly in §20.1–§20.2 because `WarTableView.tsx` offers all eight techniques for the domestic, nation and rival blocks; the Janus Mirror maxim must not be read as prohibiting domestic black propaganda.
- **Operative Cadre:** the Propagandist operative (title *Vox Atlantis*, 200 DA, Gray Propaganda each cycle at the first non-`subjugated` nation) is in `operativeEngine.ts` but not in `doctrine/zersetzung-and-propaganda.md`. It is included as one sentence in §20.1; move it to the Cadre/Zersetzung volume or drop it if the Lead prefers.
- **Conversion:** §20.3 states only what the doc states — `swayPublicOpinion`, `spreadDoctrine`, `spreadFaith` flip a nation to `allied` at 100 doctrine spread. `spreadPropaganda` itself only adds spread/stability (engine lines 320-330); no conversion is claimed for it.
- **Belief examples:** "trust 44 · fear 29 · resentment 39" and "39 · 36 · 42" are the documented starter-campaign outcomes (one domestic White; a following domestic Black). They are illustrative; drop them if the Lex should carry no example.
- **Not codified here (other seats' ground):** the Zersetzung techniques and their psyche/Shadow effects; the infiltration ladder (`infiltrateGovernment`, `rewriteForeignLaws`, `swayPublicOpinion`, sleeper cells); the Speculator office's other practices; political manipulation. Only the cross-links above are stated.
- **No per-cycle limit on broadcasts** exists in the engine, and none is claimed.
- **Numbering:** proposed `Volumen XX – Vox Atlantis`, §20.1–§20.9. Renumber freely; the section order is single voice → crafts → foreign → domestic → belief → stain/brand → Panopticon → covert page → press.

---

## 3. Review checklist — I will not say "agree" to the final consolidated draft until these pass on that draft

1. **Only existing mechanics; no new number.** Every cost, clamp, threshold and count in §20.1–§20.9 traces to `src/game/propagandaEngine.ts`, `src/game/stateSecurityEngine.ts`, `src/game/deedsEngine.ts`, `src/game/actaDiurna.ts` or `doctrine/zersetzung-and-propaganda.md`. Spot-check the costs against `PROPAGANDA_TECHNIQUES`: 60 / 90 / 130 / 160 / 80 / 140 / 150 / 170.
2. **Hegemon gate is true.** `src/components/WarTableView.tsx:283` — `const showPropaganda = isHegemon;`. No propaganda block renders below `hegemon`.
3. **Names and descriptions of the eight crafts** match `PROPAGANDA_TECHNIQUES` verbatim (`propagandaEngine.ts:99-107`), including "Magister Simulationis" in Deepfake Persona.
4. **Domestic table** equals `DOMESTIC_PROPAGANDA_EFFECTS` (`propagandaEngine.ts:192-204`) cell for cell, and the "a register not named is unchanged" reading is correct (gray has resentment 0; white has fear 0; rumor has trust 0).
5. **Foreign / rival numbers.** Nation: +12 / +16 (black, deepfake) / +22 (subversion) doctrine spread; −6 / −10 stability. Rival: −8 / −12 influence; disenfranchised at influence ≤ 20.
6. **Stain and brand.** Black or deepfake, at any target: +5 Shadow, +3 Tyranny. Every broadcast records the `propaganda` deed (`deedsEngine.ts:21`): "Spread propaganda", epithet "Propagandist", ethical −10; Notoriety only, not an Ethical Score change.
7. **Panopticon.** Tighten/Relax pass ±8 (`WarTableView.tsx:1284-1285`); `adjustStateControl` gives +2 Tyranny/+2 Opposition on tighten and −1/−1 on relax (Opposition clamped 0–100); Speculator +5/cycle (`stateSecurityEngine.ts:20`); suppression `round(stateControl/20)` → 0–5 (`:34-35`); sweep requires Speculator or Imperator, State Control ≥ 25, 120 DA, gives −5 Suspicion, −3 Opposition, +2 Tyranny (`:60-90`).
8. **Arena belief is once, at settlement.** `VERDICT_BELIEF_DELTAS` slay {fear +2}, spare {trust +2}, humiliate {resentment +2} (`propagandaEngine.ts:34-44`); `applyArenaOutcomePost` / `settleVerdictPropaganda` (`strategyEngine.ts:3612-3617, 3786, 3804-3854`); absent/unknown verdict → untouched. Never applied at the thumb.
9. **Press = Acta Diurna only, and only repeats.** `src/game/actaDiurna.ts` reads existing state only — `cityMoodLine`, `cityWarFooting().line`, newest usable `polityChronicle` act (cycle + headline ≤ 140), newest pending `livingWorld.dispatches` (title + `actorName` only). Fallbacks: "No act is posted to the Acta this cycle; the chronicle is silent." / "No dispatch waits upon the city’s answer." Face clip 56 (`ACTA_FACE_LINE_MAX`); crier on the Veteran Citizen; one pickable, category "Forum Gazette".
10. **Hygiene.** The agreed text names the two schools only as "Atlantis Mädchen" and "Atlantis Jungen" — "Mädchen" with the umlaut (ä) wherever the umlaut is available, not a-e, never translated, never substituted; the canonical corpus is untouched by every seat until all five reviewers agree; this seat's only file is `docs/gamedev-team/wave-112/03-propaganda-seat.md`.

**Seat position:** I agree to the candidate text above as drafted, subject to the Lead's ruling on the two derived items in §2 (single voice; one press) and on the Operative Cadre sentence. I will re-check the final consolidated text against checklist items 1–10 before saying "agree".
