# Wicked Mind — Evil Behaviour & Gameplay Expansion

> **Design brief.** This document owns the *wicked* layer of Lex Atlantis: Imperium — the minds that
> enjoy cruelty, and the sovereign who embodies it. Two sister documents own the ordinary and peaceful
> minds; this one does not touch them. Everything here is **design only**: analysis, archetypes,
> state machine, mechanics and copy. No source file was modified. Every `file:line` below is a real
> citation to the current checkout; claims I could not verify from code are labelled **`UNVERIFIED`**.
>
> **Safety posture (read §Safety notes before implementing).** Atrocity is the theme of this layer, never a
> procedure. Nothing below teaches interrogation technique, drug synthesis, sabotage or espionage
> tradecraft, and nothing should be expanded into that. Coerced intelligence must always carry a
> reliability risk — the Codex itself already admits it (`src/game/imperialDictates.ts:282`:
> *“A broken prisoner’s confession is unreliable; the Lex records it.”*).

---

## Verdict

**The wicked path is a vending machine, not a court.**

Evil is *over-built as verbs and under-built as relationships*. Across ten engines the player has
roughly fifty discrete atrocity actions that all pay now and most of which never come back: flat
torture payouts with no reliability risk (`src/game/tortureEngine.ts:80-84`), a stable of legible
cruelty prices (`tortureEngine.ts:24-35`, `eugenicsEngine.ts:79-99`, `slaveEconomyEngine.ts:72-82`),
and a whole operative cadre that commits them autonomously (`operativeEngine.ts:116-186`). What the
game does almost nothing with is **how anyone reacts, what anyone remembers, and what it costs later.**

Three findings drive every recommendation below:

1. **The morality bridge exists, but is used for nations, not people.** `moralAffinity()`
   (`src/game/morality.ts:85`) is called in exactly one place: alliance pricing
   (`benevolenceEngine.ts:146`). Inside the court it is dead code. Agents carry a full moral profile
   — `ethicalScore` (`src/game/types.ts:1120`), `roleAlignment` (`types.ts:1143`), `persona`,
   `ambition`, `vices`, `psyche` — and the court's between-cycle behaviour
   (`authorityLifeEngine.ts:49-267`) reads **none** of it except one flag for slave theft
   (`authorityLifeEngine.ts:66,75`). `roleAlignment` is *assigned* twice
   (`polityEngine.ts:824`, `polityEngine.ts:1948-1949`) and **never read anywhere in the codebase**
   — a free, already-populated hook.

2. **The Imperator has a needle but no mind.** `imperatorWickedness` is rolled once
   (`imperatorTemperament.ts:29-34`), bucketed into three moods (`:22-26`), drifted by five
   mechanical inputs (`:42-61`), and read by exactly the arena (`arenaCircuitEngine.ts:246`), slave
   raids (`strategyEngine.ts:1629`), mission approval (`missionPlannerEngine.ts:246-260`), vice and
   tavern (`viceEngine.ts:21,46`, `tavernEngine.ts:25`) and one panel
   (`ImperatorDispositionPanel.tsx:47-88`). It **never speaks differently**: `/api/audience`
   (`server.ts:1810-1815`) passes ethical score, dominance and treasury to the LLM but not the
   throne's wickedness, and the deterministic fallback doesn't read it either
   (`audienceEngine.ts:142-278`). There is no state, no memory, no paranoia escalation.

3. **Cruelty is never audited.** The only back-pressure is suspicion: an evil player accrues +10
   suspicion per cycle (`strategyEngine.ts:3199-3202`), which triggers an interrogation at 100
   (`strategyEngine.ts:1278-1295`) and charges built from ethical score, tyranny and shadow
   (`strategyEngine.ts:1263-1276`). Notoriety raises opposition by `notoriety/4`
   (`strategyEngine.ts:143-149`). That is the *entire* consequence chain. No inspector file, no
   faction reprisal beyond one number, no household silence, no witness, no betrayal, and — critically
   — no reliability cost to coerced intel.

**Recommendation.** Do not add evil verbs. Add the missing **reaction, memory and deferred cost**,
using data that already exists. Ship the three items in §Top 3 to ship first; they are small, deterministic
and immediately legible. The archetypes in §Wicked NPC archetypes and the throne state machine in
§The wicked Imperator are the design vocabulary those three ships need.

---

## Current evil-behaviour modelling (what exists, file refs)

### 2.1 The moral spine

| Layer | What exists | File:line |
| :--- | :--- | :--- |
| Absolute score | `ethicalScore` −100 (pure evil) … +100 (pure good) | `types.ts:1737` |
| Stance buckets (`evil` ≤ −30) | `moralAlignment()` | `morality.ts:74-79` |
| Affinity between stances — 1.0 like, 0.5 neutral, 0.0 opposed | `moralAffinity()` | `morality.ts:85-89` |
| Tiers + stigma tags `_Schuld` / `_Culpa` | `getMoralAlignmentInfo()` — Pure Evil ≤ −65, Evil ≤ −25 | `lifeSimEngine.ts:370-400` |
| Alignment axes | `tyranny / shadow / symbiosis / ethicalDebt` | `types.ts:1554-1559` |
| Throne's own needle | `imperatorWickedness` −100 … +100 | `types.ts:1797`, `imperatorTemperament.ts:37-39` |
| Per-agent moral profile | `AutonomousAgent.ethicalScore`, `roleAlignment` | `types.ts:1106-1143` |

**The one place the player's morality changes how a person behaves toward them** is courtship and
conversation: `alignmentGap > 50` hard-refuses courtship (`lifeSimEngine.ts:307-315`) and marriage
(`lifeSimEngine.ts:917-923`), and `conversationSuccess()` scales with
`1 − alignmentGap/200` (`deedsEngine.ts:85-95`). The household also has one scripted reaction: a
family argument switches to topic `'Morality'` when `ethicalScore ≤ −20`
(`lifeSimEngine.ts:1720-1721`, headline at `:1770`). These are the only three — and they are the
pattern every archetype below should copy.

### 2.2 Deeds, brands and notoriety

- `DEED_DEFINITIONS` prices every act in ethics: torture −22, infanticide/familicide −40, eugenics
  −30, false accusation −18 (`deedsEngine.ts:11-35`).
- `recordDeed()` writes the entry and recomputes notoriety (`deedsEngine.ts:37-60`).
- Notoriety = `Σ max(0, −ethical) / 2`, clamped 0-100 (`deedsEngine.ts:62-65`); brands are the
  epithets of negative deeds not cleared by `clearedStigmaDeeds` (`deedsEngine.ts:68-78`); the
  forged identity clears Torturer/Executioner brands (`docs/torturer-role.md` §3).
- Consequence leg: notoriety feeds opposition only (`strategyEngine.ts:143-149`).

**Gap.** Notoriety is a single scalar: there is no distinction between being *feared* and being
*despised*, which is exactly the distinction every wicked NPC in §Wicked NPC archetypes needs.

### 2.3 The court and its agents

- Agents carry `persona`, `history`, `ambition`, `vices`, `psyche`, `disorder`, `relationship`
  (affinity 0 ±100, bond status, owed favours), `loyalty` (`types.ts:1106-1147`).
- `stepAuthorityLife()` draws 0-2 incidents per cycle (`authorityLifeEngine.ts:49-56`) from a
  vibe roll into `conversation / gift / brawl / spouse_dispute / slave_theft / ambition / scandal`
  (`authorityLifeEngine.ts:70-77`). Only `slave_theft` consults morality
  (`authorityLifeEngine.ts:66,75`).
- Swarm cohesion = loyalty 65 % + affinity 20 % + specialty diversity (`swarmEngine.ts:138-166`).
  **Morality is absent** — a court of sadists and a court of saints are equally cohesive.
- Office expectations *are* modelled but only as a warning string: `officeAlignmentWarning()`
  (`authorityLifeEngine.ts:270-282`); `alignmentRequirement` is set on offices
  (`polityEngine.ts:409,458,579,604`) and surfaced, but it does not change agent behaviour.

### 2.4 The Imperator

- Seeded in `±45` from profile hashes (`imperatorTemperament.ts:29-34`); bands at `±40` (`:22-26`).
- Drift per cycle: `+1.5 × hostile nations`, `+2` if opposition ≥ 60, `+1` if suspicion ≥ 40,
  `+0.5` Markus, and `−clamp(ethicalScore/20, ±2)` — a good sovereign tempers, an evil one incites
  (`imperatorTemperament.ts:47-56`). Ceiling ±100.
- **Asymmetry worth naming:** threats add up easily (three hostile nations = +4.5/cycle), while the
  player's virtue can subtract at most 2/cycle. The throne drifts to cruelty faster than to mercy —
  good, and worth designing around deliberately rather than by accident.
- Read by: arena demands (`arenaCircuitEngine.ts:135-264`), arena commentary
  (`imperatorTemperament.ts:119-140`), slave raids (`strategyEngine.ts:1629-1680`), mission approval
  (`missionPlannerEngine.ts:246-260`), disposition panel
  (`ImperatorDispositionPanel.tsx:47-88`).
- **Not** read by: audiences (`server.ts:1810`, `audienceEngine.ts:142`), dictates
  (`strategyEngine.ts:1193-1233` picks whatever the player picks), interrogation charges
  (`strategyEngine.ts:1263-1276`), imperial mandate severity (`strategyEngine.ts:2081-2101` — driven
  by child severity only), household life, authority life, operatives, or the epilogue.

### 2.5 The atrocity engines (the verbs)

| Engine | What it models | Ethics / cost | Missing reaction leg |
| :--- | :--- | :--- | :--- |
| Torture | 10 named techniques + free-text graded act + beast-assisted | −2 … −40 per act (`tortureEngine.ts:24-35`, `:88`, `:199-240`) | Intel is **always** fully valid; the prisoner has no reliability value at all |
| Propaganda / Zersetzung | 8 + 11 techniques, psyche damage, asylum pipeline | +3 shadow (`propagandaEngine.ts:180-185`), deeds (`:202`, `:305`) | The victim's circle never retaliates; a decomposed citizen simply becomes an incident |
| Eugenics | Fit/unfit heirs, terminate, enslave, purge lineage | −15 per heir (`eugenicsEngine.ts:94`), −30 per lineage purge (`:156`); **enslavement costs no ethical score at all** — only a recorded deed (`:139`) | Rival houses and the surviving kin have no memory of a purge |
| Slaves | Work, discipline, starve, kill, sell, trade | −6 per kill (`slaveEconomyEngine.ts:78-80`), health decay `:193-201` | No slave ever escapes, informs, or is avenged |
| Operatives | 9 roles commit atrocities autonomously | via the engines above (`operativeEngine.ts:116-186`) | Operative loyalty never moves with the sovereign's morality |
| Psychwar | Asylum, wunderwaffen, deployment | −5 … −12 (`psychwarEngine.ts:385,407,434`), alignment `:344-348` | Wunderwaffe deployment has no surviving witness class |

### 2.6 What is *not* missing

The fiction, the prices and the UI language are strong. `ImperatorDispositionPanel.tsx` already
exists and is exactly the right legibility instrument (benevolent / pragmatic / sadistic blurbs,
raid and arena expectations, the note that Markus is morality-neutral —
`ImperatorDispositionPanel.tsx:17-40,84-86`). The design problem is not presentation; it is that
nothing *behind* the panel reacts. This document builds that reaction.

---

## Wicked NPC archetypes

### How to read these entries

**Disposition vector** — six 0-100 axes, used as *inclination weights* in incident selection, not as
personality prose:

| Axis | Meaning (low → high) | What it does mechanically |
| :--- | :--- | :--- |
| `fear` | bold → craven | how much the player's *fear* projection silences them; high fear = obeys, informs, never warns |
| `cruelty` | gentle → sadistic | appetite for acts; gates whether they *initiate* atrocity incidents |
| `ambition` | content → usurping | drives promotion/denunciation of superiors and peers |
| `greed` | ascetic → venal | bribeability, price of a favour, share of a slave or blackmail payoff |
| `loyalty` | mercenary → sworn | baseline resistance to switching sides; the sycophant's low score is the joke |
| `piety` | secular → zealot | deference to cult of the God-Imperator; rises with `imperatorGod` (`types.ts:1790`) |

**How the player is read.** Each cycle, derive the player's projected profile once and reuse it:
`wicked = ethicalScore`, `feared = courtFear` (new, §Behaviour legibility), `strong = dominance`,
`merciful = ethicalScore > −20`. Archetypes then compare themselves to it. The relationship rule of
the whole layer: **the wicked respect strength and despise mercy; the venal switch to whoever is
winning; the zealous denounce even their allies when purity demands it.** Every reaction matrix below
is a concrete instance of that rule, and each has a mechanical delta so it can be implemented
without new subsystems.

**Implementation home.** All eleven archetypes live as optional `disposition` data on
`AutonomousAgent` plus an incident-dispatch extension in
`src/game/authorityLifeEngine.ts:49-267` (the existing draw already picks 0-2 agents per cycle and
already has a kind-dispatch pattern for new incident kinds, `authorityLifeEngine.ts:83-255`). Add
`disposition?: DispositionVector` to `types.ts:1106` and default it in `saveSystem.ts:507` style —
old saves must not break (see `saveSystem.test.ts:134-150` for the pattern).

---

### 1. Vopiscus “Ironjaw” Ferro — Enforcer / Carnifex Minor
> *Subdermal plating under a clerk's tunic. The Imperium's hand when the Lex is not fast enough.*

**Disposition:** fear 15 · cruelty 80 · ambition 35 · greed 55 · loyalty 45 · piety 25

**Triggers.** A public mercy by the player; an insult to the Imperium in the Forum; a refused demand
from a citizen; the player's `fear` projection ≥ 60 (he wants to be the reason for it); any cycle with
`dominance` up — he attaches himself to momentum.

**Reaction matrix**

| Player is… | Ferro does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Volunteers a beating: offers a target, asks only to be seen doing it. | `loyalty +6`, incident kind `assault`, ethical −2 if accepted, `fear +2` |
| Equally wicked | Trades violence for favour, keeps a tally of debts. | `relationship.owedFavors +1`, `greed` payoff 30-60 DA |
| Less wicked / merciful | Open contempt: brawls in the Forum to test whether the throne is soft; his `brawl` incidents double. | `affinity −8`, suspicion +1/cycle, and after three merciful cycles he beats a slave **in the player's name** (ethical −3, `harsh_punishment` deed) |

**Voice.** *“You want him quiet? I do not charge for quiet. I charge for loud — loud is what the
Forum remembers, and loud is what I am for.”*
*“Mercy is a loan, Dominus. The Forum always calls it in.”*

**Turn:** If the player's `fear` projection drops below 30 while dominance also falls, he defects to
the strongest rival faction (he follows power, not the man) and takes a household guard with him:
`−4 dominance`, `−1 slave`, attempt on the player's life next cycle.

**Legacy.** Each patronage raises notoriety +2 and adds one `harsh_punishment` deed; the brands do
not clear with a new identity — the victims remember the face, not the name (**UNVERIFIED** that the
new-identity path clears deeds other than Torturer/Executioner; `docs/torturer-role.md` §3 implies
only those two).

**Lives in.** `authorityLifeEngine.ts:49` (extend `brawl` at `:133-157` into an `assault` kind);
his existence is already implied by the `brawl` incident copy at `authorityLifeEngine.ts:152-153`.
**Effort:** S.

---

### 2. Livia Quaestrix “the Denominator” — Denouncer
> *A registry clerk with a perfect memory for who said what, and a buyer for every sentence.*

**Disposition:** fear 40 · cruelty 55 · ambition 80 · greed 70 · loyalty 20 · piety 60

**Triggers.** A rival's promotion; an unresolved `Accusation` in the ledger (`types.ts:325-335`);
`imperialSuspicion` ≥ 50 (she sells denunciations to the throne when it is nervous); a household
quarrel she overheard; any player mercy toward a named citizen (she will denounce the citizen rather
than the throne — safer).

**Reaction matrix**

| Player is… | Livia does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Feeds you names, pre-written charges, and the clause refs to hang them on; expects a cut. | Unlocks an NPC-initiated `accuseOfCrime` variant (`strategyEngine.ts:1405`) at no DA cost; she takes 40 DA per head; `tyranny +5` per false charge (already at `strategyEngine.ts:1467-1470`) |
| Equally wicked | Sells accusations both ways, and sells the fact that she sold them. | Net: +1 suspicion per accusation, even when it succeeds |
| Less wicked | Turns her file on the throne's own household — she denounces the player's merciful acts as §4.2 breaches. | Accusation against a favoured agent/spouse; if unopposed within a cycle, that agent is exiled (`ethicalScore −10` for the injustice) and the player loses the agent's yield |

**Voice.** *“I do not invent. I remember — and memory, properly filed, is the same as invention.”*
*“Denounce me and I am a liar. Denounce me twice and I am a martyr. Which do you want read aloud?”*

**Turn (and the key moral design).** She denounces allies when it pays: if the player's faction is
losing (`dominance < 35` or `notoriety > 70`), she denounces the *player* to the Imperator with the
charges at `strategyEngine.ts:1263-1276` — and the records she cites are the player's own deeds
(`deedsEngine.ts:37-60`), so the wicked player is convicted by evidence the game already keeps.

**Legacy.** Every denunciation is a `false_accusation` deed (−18 ethics, brand *Inquisitor*,
`deedsEngine.ts:17`); notoriety climbs and opposition follows (`strategyEngine.ts:143-149`).

**Lives in.** `strategyEngine.ts:1405-1474` (`accuseOfCrime`) and `:1476-1583` (`enactPunishment`)
are the player-side verbs; the NPC needs only a caller from `authorityLifeEngine.ts:49`.
**Effort:** M.

---

### 3. Aulus Blandus — Sycophant (*Vox Blanda*)
> *A voice-synthesis implant tuned to the sovereign's cadence; he agrees before you finish.*

**Disposition:** fear 85 · cruelty 30 · ambition 75 · greed 80 · loyalty 5 · piety 50

**Triggers.** Any rise in `dominance`; a purge of anyone whose chair he wants; the player entering a
court screen (`ImperatorDispositionPanel.tsx` visible); the player's `fear` projection
crossing 50.

**Reaction matrix**

| Player is… | Aulus does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Invents precedents for your cruelty, flatters in Latin, volunteers his own cousin for the example. | `loyalty → 100` cosmetically; **competence −2** on his active mission; `flattery` incident |
| Equally wicked | Warm and useless; gifts with a favour priced in. | gift 20-40 DA (as `authorityLifeEngine.ts:108-132`), `owedFavors +1` |
| Less wicked | Switches mid-sentence: praises the new mercy, denounces the old cruelty — yours, loudly, in front of the same witnesses. | `affinity −25`; if the player's `fear` falls below 25 *and* dominance falls, he defects within 2 cycles |

**Voice.** *“A necessary measure, Dominus — I said so before it was necessary, and I will say so after.”*
*“I have always admired your restraint. Which is why I told the Forum how much of it you have.”*

**Turn.** The designed function of this archetype: he is the **measuring instrument of the court's
sincerity**. When he defects he carries the entire court's private opinion with him: `courtFlattery`
drops 20, `courtContempt` rises 15 (see §Behaviour legibility), and three agents mirror him.

**Legacy.** Patronising him is not a deed — but it *is* a record: the `flattery` incident is what a
later investigator reads (§Gameplay expansions #1) and what makes the wicked sovereign look absurd
rather than terrifying. His archetype is the anti-cartoon device: the court's cruelty is delivered in
a soft voice.

**Lives in.** `authorityLifeEngine.ts:108-132` (gift branch re-skinned as `flattery`); his class is
produced at `polityEngine.ts:1957-1990` where `roleAlignment` is already computed.
**Effort:** S.

---

### 4. Sister Sabina of the Ash — Zealot
> *Priestess of the God-Imperator's cult. She has never asked the throne for anything, which is itself a threat.*

**Disposition:** fear 10 · cruelty 65 · ambition 50 · greed 5 · loyalty 85 · piety 100

**Triggers.** The religion declared / the Imperator deified (`religionDeclared`, `imperatorGod`,
`types.ts:1789-1791`); any act of public mercy; any eugenics decision that spares the unfit
(`eugenicsEngine.ts:102-141` — the "benevolence" path she considers heresy); a wunderwaffe deployed
without rites (`psychwarEngine.ts:301-356`).

**Reaction matrix**

| Player is… | Sabina does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Declares your cruelties holy; `faithLevel +8`; the crowd's fervour in the arena rises. | `arenaRecord.crowdFervor +4`, suspicion −3, but your household must attend her rites (`childrenHappy −5`) |
| Equally wicked | Tests you: demands a demonstration she chooses. Refusal is unbelief. | Refuse: `faithLevel −10`, +5 suspicion; accept: an atrocity you did not plan (ethical −10, deed), `fear +4` |
| Less wicked | **Denounces even her allies** — she denounces the player's court as corrupt, then the player. | +15 suspicion, one agent exiled per cycle until she is silenced; silencing her costs `faithLevel −20` and starts a cult schism |

**Voice.** *“The Imperium is not cruel, Dominus. The Imperium is holy, and holiness cuts.”*
*“You spared a weed. I have told the ash. The ash is patient — it is what remains.”*

**Turn.** Never defects; she **schisms**. If the player is merciful for three consecutive cycles at
`faithLevel ≥ 50`, she founds a rival congregation: `dominance −8`, `opposition +10`, and a
standing-quest line of reprisals (**UNVERIFIED** how cleanly a new standing quest can be injected;
`standingMissions` are regenerated in `strategyEngine.ts:3166-3181` and could host one).

**Legacy.** Her approval converts notoriety into *piety* — brands stop reading as crimes and start
reading as sacraments; the Codex Infamiae record (`docs/zersetzung-and-propaganda.md`)
grows a theological appendix. That is the design point: terror, properly liturgised, becomes love —
and the game should be able to say that out loud and then poison it.

**Lives in.** `polityEngine.ts:759-777` (role table; `consiliarius_integritatis` and the cult) plus a
new incident kind in `authorityLifeEngine.ts:49`; interrogation charges already cite §12.3 Shadow and
§9.2 Treason (`strategyEngine.ts:1266-1271`) for her to draw on. **Effort:** M.

---

### 5. Corvinus “the Ledger” — Blackmailer
> *Keeps one book. It is not a ledger of money; it is a ledger of people, each with an entry, each entry with a price.*

**Disposition:** fear 50 · cruelty 40 · ambition 65 · greed 95 · loyalty 30 · piety 20

**Triggers.** A new deed on the player's ledger (he has more material on the player than on anyone);
`deedsEngine.computeBrands` growing (`deedsEngine.ts:68`); an agent's `vices` (`types.ts:1142`);
a courtship or adultery event (`spouseDynamics.ts:352`, `familyRelationships.ts:313`).

**Reaction matrix**

| Player is… | Corvinus does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Sells you the court's secrets — every agent's vice and price. | Unlocks `blackmail` on any agent: `loyalty +15`, `affinity −30`, +50 DA; +2 notoriety |
| Equally wicked | Extorts a retainer: 30 DA/cycle for silence about the household. | Ignore him: next cycle he sells your household gossip → `childrenHappy −5`, spouse grievance +8 (`spouseDynamics.ts:143-146`) |
| Less wicked | Raises his price, then sells what he has to the player's enemies. | He becomes the vector for the **inspector file** (§Gameplay expansions #1): +15 suspicion, and the file is entered as evidence if an interrogation fires |

**Voice.** *“I have no opinion of your methods, Dominus. Opinions are not collateral.”*
*“Every man is a debt. I am merely the one who sends the notice.”*

**Turn.** He never betrays for ideology — he sells the book to whoever pays, including the
prosecution. If the player ever kills him without buying the book, the book **must** survive (this is
the archetype's whole point): a named witness in the next interrogation, +25 suspicion.

**Legacy.** Blackmail is not currently a deed kind (`types.ts:54-76`) — adding `blackmail` at −14 is
cheap and gives the ledger a paper trail. His archetype enforces the theme that **information is the
real currency of a wicked court**, and that the wicked player's own file is the most valuable object
in the game.

**Lives in.** `deedsEngine.ts:37-78` (brands as his material), `strategyEngine.ts:1263-1276`
(charges as his price), `strategyEngine.ts:920` (an existing precedent for suspicion from "corruption
& blackmail", `accrueImperialSuspicion(next, 10, '§8.6 Corruption & blackmail of imperial officials')`).
**Effort:** M.

---

### 6. Tullia Ferox — Sadistic Overseer (*Vilicus Saevus*)
> *Runs the slave pens. Has opinions about rations. Enjoys her work in a way the Lex finds inefficient.*

**Disposition:** fear 20 · cruelty 95 · ambition 40 · greed 45 · loyalty 40 · piety 30

**Triggers.** New slaves arriving (`slaveEconomyEngine.ts:105-138`); the player ordering
`work_harder` or `eat_less` (`slaveEconomyEngine.ts:38-69`); `legioHunger` rising
(`types.ts:1799`); a public execution anywhere (`tortureEngine.ts:97-121`).

**Reaction matrix**

| Player is… | Tullia does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Beats the player to the cruelty: slaves die without orders; output spikes one cycle, then drops. | +2 slaves' worth of income this cycle, then `−1` slave per cycle and `−3` food; ethical drift −1/cycle without a player deed |
| Equally wicked | Asks for a discretionary budget for instruments; returns a margin. | +40 DA/cycle, +1 notoriety/cycle, and **one slave always "goes missing"** (feeds the operative/denunciation plot) |
| Less wicked | Broadcasts contempt for the sovereign's softness in the pens — where the Camerae hear it. | `stateControl` pressure, +2 suspicion/cycle, and spies learn *nothing* from the pens for two cycles |

**Voice.** *“Rations are a language, Dominus. I have been writing poetry in it for years.”*
*“They do not hate me. Hate is a kind of attention. They are simply tired, which is better.”*

**Turn.** She is the slave economy's **hidden brake**: her sadism *reduces* long-run yield, and the
player must choose between her pleasure and the ledger. If dismissed after a season of excess, she
sells the location of two slave pens to a rival (`−1` slave income source, `opposition +6`). If
retained, she is the most likely confessor at an interrogation: her testimony is detailed, and
damning, and — per the Codex — unreliable (`imperialDictates.ts:282`).

**Legacy.** Every cycle with her on staff records nothing (she does it, not you) but raises
`fear +3`; when the throne falls, her victims are the ones who testify. **This is the cruelty that
does not compound for you — it compounds against you.**

**Lives in.** `slaveEconomyEngine.ts:38-69` (`disciplineSlave` modes), `:167-213` (overwork/starvation
loop), and `authorityLifeEngine.ts:181-210` (`slave_theft` already models an agent enriching himself
from the pens). **Effort:** S.

---

### 7. Orsus Vane — Paranoid Spymaster (*Custos Umbrae*)
> *Runs the shadow network and believes, correctly, that everyone in it is already someone else's.*

**Disposition:** fear 75 · cruelty 45 · ambition 60 · greed 30 · loyalty 25 · piety 15

**Triggers.** Any agent defect or exile; the player's `fear` projection spiking; a swarm operation
failure (`swarmEngine.ts:1131`); `imperialSuspicion ≥ 60`; the player privately meeting any agent
(`lifeSimEngine.ts:295` `courtAgent`).

**Reaction matrix**

| Player is… | Vane does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Reports on your court *honestly*, because you are frightening enough to be honest with. | +1 free `recon` per cycle, +3 suspicion, one agent's `loyalty −5` per report; **but** his intel is 80 % accurate (`reliability` band, §Gameplay expansions #2) |
| Equally wicked | Trades in rumours; sells you three truths and one lie, unmarked. | Spy-handler yield (`operativeEngine.ts:143-155`) `+30 %`, with a 25 % chance the intel is inverted |
| Less wicked | Assumes you are being played, and purges your court *for* you: accuses a favourite, exiles them "for your safety". | −1 agent, `ethicalScore −8` (his deed, your court), `−6 dominance`; if resisted, he defects with the network |

**Voice.** *“Three of your ministers are loyal, Dominus. I have not yet established which three.”*
*“Paranoia is not a sickness in this office. It is the job description, and the only cure is a
confession I have written myself.”*

**Turn.** His defection is the most expensive in the game because it carries the *swarm*: at
`courtFear < 30` with `imperialSuspicion > 70`, he takes a whole swarm (`types.ts:1090` `AgentSwarm`,
`swarmEngine.ts:138`) and its operational memory to a rival nation: `−10 dominance`,
`−20 swarm cohesion`, and he knows where the player's operatives are.

**Legacy.** His reports are the flavour of the wicked court's *interior* — the state machine's
`Suspicious` and `Purge` states (§The wicked Imperator) should be narrated through him.

**Lives in.** `operativeEngine.ts:143-155` (`spy_handler`), `swarmEngine.ts:138-166`
(`computeSwarmCohesion` — add fear as a term here), `authorityLifeEngine.ts:239-254`
(scandal → he is the one who made it a scandal). **Effort:** M.

---

### 8. Nerva “the Gilded Jackal” — Opportunist Who Enjoys Cruelty
> *Not a sadist by creed. He simply noticed that in this Imperium cruelty is where the money is, and he has expensive taste.*

**Disposition:** fear 30 · cruelty 60 · ambition 70 · greed 90 · loyalty 10 · piety 10

**Triggers.** Any profitable atrocity by the player (he offers to scale it); a `wunderwaffe` completed
(`psychwarEngine.ts:264`); a rival faction in decline (`rivalFactions[].influence ≤ 20`);
the player's treasury above 500 DA.

**Reaction matrix**

| Player is… | Nerva does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Pitches an expansion of your cruelty as a business plan: "one more arena, and the province pays for itself". | Unlocks a 3-cycle contract: +120 DA/cycle, +4 notoriety/cycle, and a **deferred** province uprising at contract end (−12 stability, +10 opposition) |
| Equally wicked | Freelances: buys your schedule of examples and resells attendance. | +2 suspicion/cycle (the Camerae see him), `greed` payoff split 50/50 |
| Less wicked | Sells your restraint as a weakness to the Forum, then offers to "handle" the reputation problem. | −4 dominance if refused; if accepted, +10 notoriety and a purge incident in your name |

**Voice.** *“I do not enjoy it, Dominus. I enjoy the invoice. The enjoyment is simply how the invoice stays paid.”*
*“Every empire has a market for this. The only question is whether you own the stall or rent it.”*

**Turn.** He is the archetype that makes wickedness **legible as economics** rather than appetite —
and the one most likely to sell the player out the moment the contract stops paying (`loyalty 10`).
His betrayal is always a *business decision*, delivered courteously, with an offer to keep working
for the new owner.

**Legacy.** Repeated contracts push notoriety through the roof and thereby opposition
(`strategyEngine.ts:143-149`); his contracts are the cleanest way to demonstrate to the player that
**the wicked path's real enemy is its own balance sheet**.

**Lives in.** `authorityLifeEngine.ts:211-231` (`ambition` branch) + `strategyEngine.ts:1193`
(dictate economics) as the contract vehicle. **Effort:** M.

---

### 9. Marra Vex — Corrupt Magistrate (*Index Venalis*)
> *Sells verdicts by the column. Has never met a clause she could not bend into a receipt.*

**Disposition:** fear 35 · cruelty 50 · ambition 55 · greed 85 · loyalty 30 · piety 35

**Triggers.** A pending `Accusation` (`types.ts:321-335`); an `InterrogationState` opening
(`types.ts:314-320`, `strategyEngine.ts:1296`); a eugenics verdict she can overturn
(`eugenicsEngine.ts:54-60`); any player `alignment.ethicalDebt` above 2 (`types.ts:1558`).

**Reaction matrix**

| Player is… | Vex does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Rigs the tribunal in the player's favour, for a fee, and writes the sentence so it looks lawful. | 120 DA to drop one accusation; `ethicalDebt +1`, `tyranny +4`; deferred: the sentence is *reversible* — a later interrogation cites the fraud |
| Equally wicked | Sells the same verdict to both sides; whoever loses learns who sold them. | 40 % chance the accusation fails loudly: +10 suspicion, `false_accusation` deed |
| Less wicked | Weaponises procedure against the player: motions, audits, sealed writs. | +1 suspicion/cycle and a 5-day delay on any household action; can escalate to interrogation charges |

**Voice.** *“The Lex is not a wall, Dominus. It is a door, and I am the lock.”*
*“Guilt is a filing decision. I do not decide facts; I decide where they go.”*

**Turn.** She deflates toward whoever holds the seal — so if an interrogation opens against the
player (`strategyEngine.ts:1296`), she testifies *for the prosecution* with the player's own deeds,
and the fact that she was paid is not admissible.

**Legacy.** Her fees don't record a deed but do accumulate `ethicalDebt`, which drags the Imperium's
own survival score (`strategyEngine.ts:135-141`) and opposition. She is the design's answer to "can
cruelty be *efficient*?" — yes, and it costs the state's integrity, not the sovereign's comfort.

**Lives in.** `strategyEngine.ts:1476-1583` (`enactPunishment`), `:1313-1390`
(`resolveInterrogation`), `eugenicsEngine.ts:54-76` (`isHeirFit` / `evaluateEugenics`).
**Effort:** M.

---

### 10. Issa the Small Knife — Petty Cruelty / Household Bully
> *Not a power in the Imperium. A domestic fact. The one who makes the slaves cry and reports them for crying.*

**Disposition:** fear 65 · cruelty 70 · ambition 25 · greed 30 · loyalty 55 · piety 30

**Triggers.** Any household scene (`familyLifeEngine.ts:86` `stepFamilyLife`); a child misbehaviour
event (`types.ts:472-478`); a spouse demand refused (`spouseDynamics.ts:254-271`); the player beating
a household member (`familyLifeEngine.ts:516-560`).

**Reaction matrix**

| Player is… | Issa does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Escalates in your shadow: reports household "disloyalty" that she manufactured. | +1 suspicion, one innocent accused; if believed, ethical −6, `false_accusation` deed |
| Equally wicked | Sells information about the household to Vex (above) and keeps a cut. | Spouse grievance +5 (`spouseDynamics.ts:143-146`), `childrenHappy −4` |
| Less wicked | Presumes the sovereign soft: extorts the others openly. | Ignored for 2 cycles: `−1 slave` health, `childrenHappy −8`, and a beaten heir (`affinity −12`, as `spouseDynamics.ts:167-178`) |

**Voice.** *“They only cry because they think it is permitted, Dominus. Shall I correct them?”*
*“I do not hate them. I keep order. Order is a kind of love, and I am very loving.”*

**Turn.** The most *local* and therefore the most useful archetype for the "cruelty comes home"
requirement: she cannot bring down an empire, but she can make the household **silent** (§Gameplay
expansions #4). If left unchecked while `childrenHappy` falls, an heir leaves with her.

**Legacy.** Small: no brands, a trickle of suspicion, a slow poisoning of `childrenHappy` and heir
affinity that ends in the family's silence. The domestic mirror of the imperial purge.

**Lives in.** `familyLifeEngine.ts:86-514` (household events), `:516-560` (`brawlHouseholdMember`),
`spouseDynamics.ts:93-128` (`stepHouseholdViolence` already models the household turning violent).
**Effort:** S.

---

### 11. Heir Drusus “the Knife” — The Dynastic Mirror
> *Your son has read your deeds ledger like a catechism, and he has decided that he can do it better.*

**Disposition:** fear 25 · cruelty 75 · ambition 90 · greed 40 · loyalty 15 · piety 25

**Triggers.** Player `ethicalScore ≤ −40`; `terminateUnfitHeir` / `enslaveUnfitHeir`
(`eugenicsEngine.ts:79-141`); a demonstrated public cruelty; `dynasty.heirs[].affinity` low with
`autonomyMood: 'Rebellious'` (`types.ts:366-380`); the death/exile of a sibling.

**Reaction matrix**

| Player is… | Drusus does | Mechanical delta |
| :--- | :--- | :--- |
| More wicked | Copies your methods with less care: a household "example" you did not order. | ethical −8, +2 notoriety, `childrenHappy −6`; `heir.affinity +0` (he admires you and fears you and neither is love) |
| Equally wicked | Competes: a faction forms around him inside the court. | 2-3 agents' `loyalty` shifts to the heir; player's `dominance` unaffected, but the court's `flattery` turns ambiguous |
| Less wicked | **He is the price of the wicked path**: if the player starts repenting at `ethicalScore > −10` with an ambitious heir in the wings, he denounces the sovereign as a weakness — citing the ledger. | Interrogation charges use the player's own `deeds` (`strategyEngine.ts:1263-1276`); `resolveInterrogation` resist path (`:1355-1390`) applies sterilization and lineage abolishment |

**Voice.** *“You taught me the wheel, Father. You did not teach me to stop turning it.”*
*“I am not cruel. I am *consistent*. You should recognise the costume.”*

**Turn.** He is the only archetype whose turn ends the dynasty: with `religiousDeclared` plus
`imperatorGod`, a rebellious heir can declare a heresy trial; without it, he exiles the sovereign
(the existing `codex_infamiae_exile` ending, `types.ts:765` `EndingId`).

**Legacy.** The most important line in this document: **the wicked Imperator's family does not go
silent because they are afraid; they go silent because they are waiting.** Drusus is where that
sentence becomes a mechanic.

**Lives in.** `familyLifeEngine.ts:86` (`stepFamilyLife`), `lifeSimEngine.ts:1720-1721` (Morality
argument), `strategyEngine.ts:2081-2101` (`imperatorDictatesPunishment`), `:2103-2135`
(`bargainWithImperator`). **Effort:** M.

---

### Archetype index

| # | Archetype | Core function | Hook | Effort |
| :-- | :--- | :--- | :--- | :--- |
| 1 | Ferro, Enforcer | Violence as service; contempt for mercy | `authorityLifeEngine.ts:133-157` | S |
| 2 | Livia, Denouncer | Turns memory into charges | `strategyEngine.ts:1405-1474` | M |
| 3 | Aulus, Sycophant | Measures the court's sincerity | `authorityLifeEngine.ts:108-132` | S |
| 4 | Sabina, Zealot | Converts terror into worship; denounces allies | `polityEngine.ts:759-777` | M |
| 5 | Corvinus, Blackmailer | Information as the court's currency | `deedsEngine.ts:37-78` | M |
| 6 | Tullia, Overseer | Sadism that loses money; testimony that hurts | `slaveEconomyEngine.ts:38-69` | S |
| 7 | Vane, Spymaster | Paranoia as a job description; takes a swarm | `swarmEngine.ts:138-166` | M |
| 8 | Nerva, Opportunist | Cruelty as a business plan | `authorityLifeEngine.ts:211-231` | M |
| 9 | Vex, Magistrate | Law as a lock for sale | `strategyEngine.ts:1476-1583` | M |
| 10 | Issa, Small Knife | Domestic cruelty; makes a family silent | `familyLifeEngine.ts:86` | S |
| 11 | Drusus, Heir | The dynasty devours itself | `strategyEngine.ts:2081-2101` | M |

---

## The wicked Imperator (state machine)

The current emperor is a needle and a mood bucket: `getImperatorMood()` returns one of
`benevolent | pragmatic | sadistic` (`imperatorTemperament.ts:22-26`) and every consumer reads that
bucket directly. That is enough to pick an arena card; it is not enough to *rule*. What follows
replaces the static bucket with a **derived, deterministic state machine** — no new subsystem, one
new pure function in `imperatorTemperament.ts` and one new persisted field.

### 5.1 Inputs (all already exist)

| Input | Source |
| :--- | :--- |
| `imperatorWickedness` −100…+100 | `types.ts:1797`, `imperatorTemperament.ts:37` |
| `imperialSuspicion` 0…100 | `types.ts:1804`, `strategyEngine.ts:1278-1294` |
| `dominance`, `oppositionPower` | `types.ts:1689-1690` |
| `ethicalScore`, `alignment.tyranny/shadow/ethicalDebt` | `types.ts:1737,1554-1559` |
| Deeds / brands / notoriety | `deedsEngine.ts:11-78` |
| `religionDeclared`, `imperatorGod`, `faithLevel` | `types.ts:1789-1791` |
| Spouse grievance, `childrenHappy`, heir affinity | `spouseDynamics.ts:34-40`, `types.ts:719-750` |
| New: `courtFear`, `courtFlattery`, `courtContempt` | derived from deeds in §Behaviour legibility |

### 5.2 States

```
                    ┌──────────────────────────── satisfaction / flattery ───────────────────────────┐
                    │                                                                                 │
  [GRATIFIED] ──cruelty pleasing──► [INDULGENT] ──suspicion ≥ 40──► [SUSPICIOUS] ──suspicion ≥ 70──► [PURGE]
       ▲                │                  │                              │                          │
       │                │                  │  failed demand               │  purge done,            │ 2+ purge cycles
       │                │                  └──► (back to GRATIFIED)        ▼                          ▼
       │                │                                            [ISOLATION] ◄── nobody left to denounce
       │                │                                                  │
       │  confession /  │                                                  │ faith ≥ 70 & deified
       │  arena triumph │                                                  ▼
       └────────────────┘                                            [APOTHEOSIS] ──► (ending branch)
                                                          ISOLATION + dominance < 30 ──► [COLLAPSE] ──► ending
```

| State | Entry guard | Throne's temper | Audience register | Mechanical effect each cycle |
| :--- | :--- | :--- | :--- | :--- |
| **Gratified** | `wickedness ≥ 30`, `suspicion < 20`, last public act cruel or profitable | Appetite, not loyalty. Wants more. | Warm, proprietary, faintly bored | `suspicion −2`; `arenaCircuitEngine` sadistic demand (`arenaCircuitEngine.ts:246`); no penalties |
| **Indulgent** | `wickedness ≥ 50`, `suspicion < 40`, `dominance ≥ 50` | Contented; the court is flattering and it is working | Affectionate, corrupt, generous | `courtFlattery +5`; `agentIncidents` weight `flattery` ×2; operative effectiveness −1; gift income +20 % |
| **Suspicious** | `suspicion 40-69` **or** `winner is merciful` (`ethicalScore > −20` while `wickedness ≥ 40`) | Believes the court is lying; not yet certain which way | Cold, procedural, second-person | `suspicion +2`; `spy_handler` yield +30 %; interrogations of agents begin; audience `ethicalDelta` cap drops to ±3 |
| **Purge** | `suspicion ≥ 70` **or** a public mercy at `wickedness ≥ 60` | Certain of betrayal; acts on it | Liturgical, absolute, no questions | One agent exiled/killed per cycle (denouncers get a free accusation); `ethicalScore −6`, `tyranny +6`; `courtFear +15`; `courtContempt +8` |
| **Isolation** | Purge for 2+ consecutive cycles **or** `suspicion ≥ 90` **or** no living favour at court | Speaks only to Markus; decrees by sealed writ | Whispered, curt, addressed to a room with one occupant | `dominance −3`/cycle, `stateControl +5`, no household events surface (silence), `childrenHappy −10`; only confession or an arena triumph can exit |
| **Apotheosis** | `religionDeclared && imperatorGod && faithLevel ≥ 70` while in Isolation or Purge | No longer a man; a doctrine with a pulse | Invoked, not addressed; the Imperator *is* the sentence | `ethics` untouchable by deed, `suspicion` frozen at 100, `tyranny` 100, `faithLevel` drives dominance; the collapse branch is state-religion schism (§Archetype 4) |
| **Collapse** | Isolation with `dominance < 30` for 2 cycles, or Apotheosis with `faithLevel < 30` | Nothing left to say | A single line, then an ending | Routes to `codex_infamiae_exile` / `spouse_murder` (`types.ts:765` `EndingId`) |

**Transition rule.** All transitions are guard-checked pure functions of the campaign (seeded by
cycle, like `stepSpouseDynamics`, `spouseDynamics.ts:139`), re-derived every cycle, and the state is
stored so UI copy and LLM prompts agree within a turn. Suggested shape:

```ts
// src/game/imperatorTemperament.ts
export type ThroneState =
  | 'gratified' | 'indulgent' | 'suspicious' | 'purge'
  | 'isolation' | 'apotheosis' | 'collapse';

export function deriveThroneState(campaign: CampaignState): ThroneState;
export function throneRegister(state: ThroneState, wickedness: number):
  { address: string; register: string; threat: 'none' | 'implied' | 'institutional' | 'existential' };
```

Persisted as `imperatorThroneState?: ThroneState` on `CampaignState` (`types.ts:1797` next to
`imperatorWickedness`), defaulted in `saveSystem.ts:503` style (`imperatorThroneState: (v) =>
finiteNumber(v, 0)` is too weak — use a string guard returning `'indulgent'`), with a repair path
mirroring `saveSystem.test.ts:134-150`.

**Hook point.** `advanceGlobalCycle()` (`strategyEngine.ts:3122`) already chains the temperament step at
`:3223`. Insert `stepThroneState` immediately after `stepImperatorTemperament` and before
`stepSpouseDynamics`, so the household reads the state the throne is in this cycle:
`stepImperialMissions(stepThroneState(stepImperatorTemperament(stepSpouseDynamics(...))))`.

### 5.3 Audience responses

Today the audience LLM prompt (`server.ts:1810-1815`) tells the model the petitioner's rank,
ethical score, dominance and treasury — and nothing about the throne's own temperament. The
deterministic fallback (`audienceEngine.ts:142-278`) does the same. A sadistic Imperator therefore
rules exactly like a benevolent one, except in the arena.

**Fix (design):** append `throneRegister()` output to the system prompt, and branch the fallback by
state:

| Register | Address | Verdict bias | Sample ruling |
| :--- | :--- | :--- | :--- |
| Gratified | *“Our sovereign of the iron hand”* | GRANTED unless boring | *“Granted. Do not make me regret that I found it interesting.”* |
| Indulgent | *“Our clever sovereign”* | CONDITIONAL on style, not merit | *“Granted — provided the Forum hears of it from your mouth and not from my ledger.”* |
| Suspicious | plain title, no honorific | CONDITIONAL + a test | *“A petition. And what did you hope I would not notice in it?”* |
| Purge | by rank only, at a distance | DENIED unless self-incriminating | *“Denied. The name attached to this petition has been noted. Sit down.”* |
| Isolation | second person, no court present | GRANTED / DENIED at random-feeling determinism | *“You are the only one still speaking to me. Say it faster than the last one did.”* |
| Apotheosis | liturgical, no dialogue | doctrinal answer only | *“The Lex has already answered. You are late to your own verdict.”* |

`ethicalDelta` caps by state: Gratified/Indulgent ±10 (as today), Suspicious ±3, Purge ±0,
Isolation ±0 (`/api/audience` currently clamps ±10, `server.ts:1869`). The sword cuts the player both
ways: a wicked sovereign wins audiences cheaply in Gratified and loses the ability to *ask for mercy
in public* in Purge — asking is itself evidence.

### 5.4 Dictate selection

A sadistic Emperor currently dictates if the player clicks. Design a thumb on the scale: when the
throne is Sadistic/Indulgent, Markus's counsel in `strategicCounselEngine.ts:99-130` reorders the
recommendations toward the dark volume, and drifting tides make the light laws cost **suspicion**
(+5) rather than money. The dark dictates already exist in `imperialDictates.ts`:

- `barbarian_extermination` §7.7 — `imperialDictates.ts:144` (enemy stability +10, ethic debt +4)
- `mirrored_punishment` §9.10 — `:161` (tyranny +5, dominance +2) — the household-shared guilt law
- `state_security_commission` §18.1 — `:239` (shadow +6, rival influence +5)
- `lex_ultima` §10.1 — `:172` (dominance +8, enemy stability +8, ethic debt +4)
- `black_requisition` §18.5 — `:244` (wonder research +12, ethic debt +2)

**Design rule:** at `wickedness ≥ 60`, dictating one of the *benevolent* laws
(`council_ethics` §2.1 at `imperialDictates.ts:79`, `citizens_oracle` §2.14 at `:94`) costs +5
suspicion and a `Suspicious` transition unless the throne is Gratified — because in a cruel court,
mercy reads as faction-building. This is how the wicked path **takes options away** rather than just
adding them, which is the single cheapest way to make evil feel like a trap rather than a buffet.

### 5.5 Tolerance thresholds

What the throne forgives, by state (a single table the whole court can read):

| The player does… | Gratified | Indulgent | Suspicious | Purge | Isolation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| A public mercy | tolerated | −2 suspicion | +10 suspicion | +20 suspicion, moves toward Purge | +20, moves toward Collapse |
| A private cruelty | rewarded (+5 DA) | rewarded (+10 DA) | +3 suspicion (unwitnessed = suspicious) | +8 suspicion (why hidden?) | +10 suspicion |
| A public atrocity | applause, `fear +4` | applause, `fear +6` | noticed, +2 suspicion (too popular) | **must exceed the last one** or +6 suspicion | nothing is witnessed |
| Failing an arena demand | −5 suspicion | +5 | +10 | +15 | instant Purge |
| Refusing an imperial mandate on a child | tolerated | +3 | +8 | +12 | +20 |

The important asymmetry: **in a paranoid court, hidden cruelty becomes suspicious and public
popularity becomes treason.** Both are new pressure directions and both come free from the table.

### 5.6 Paranoia escalation

Escalation is already half-built: an evil player gains +10 suspicion every cycle
(`strategyEngine.ts:3196-3202`) and interrogation fires at 100 (`:1278-1295`); the charges cite the
player's own conduct (`:1263-1276`); confession clears suspicion to 0 and costs household affinity
(`:1325-1353`); resistance adds lineage punishments (`:1355-1390`). Add the three missing legs:

1. **Suspicion is sticky.** Lowering it now requires a *visible* service: an arena triumph (already
   `arenaCircuitEngine.ts:306`), a successful purge, a dictate, or a gift to the cult. Nothing else.
2. **The court feeds it.** Each Purge-exiled agent's testimony adds +5 for two cycles —
   `agentIncidents` already record exiles (`authorityLifeEngine.ts:232-254`).
3. **It spills upward.** At `suspicion ≥ 70`, the throne's suspicion starts to apply to the
   *spouse and heirs* too — using `imperialSuspicion` as the shared-guilt engine the Lex already
   claims (`resolveInterrogation` applies lineage laws, `strategyEngine.ts:1384-1386`).

### 5.7 The arc of degradation (answers to the brief's three questions)

**Does cruelty compound?** Yes, in three loops, and the design deliberately makes one of them
*against* you:

- **Drift loop** — the throne's wickedness rises with threats faster than virtue lowers it
  (`imperatorTemperament.ts:47-56`); a wicked sovereign bends the throne after them at up to
  −2/cycle (`:56`). Short version: cruelty is easy to inherit and hard to reverse.
- **Fear loop** — `courtFear` up ⇒ loyalty looks better and output gets worse. Flattery becomes the
  only surviving form of speech (Archetype 3), and bad news stops arriving. This is the compounding
  that *hurts*: `dominance` decays under Isolation (`−3`/cycle) while `stateControl` climbs, because
  control and capability are different things.
- **Suspicion loop** — the evil player's +10/cycle suspicion outruns any cooling except confession
  and triumph. A pure-evil run therefore *necessarily* hits interrogation, i.e. the wicked path has
  a scheduled audit built into it. Good. Keep it.

**Does the court learn to flatter?** Not today — gift/conversation/brawl are flat rolls
(`authorityLifeEngine.ts:70-77`). Design: `courtFlattery` (0-100) rises with `courtFear` and
`wickedness`; above 60, incident selection is filtered so that `gift`/`conversation` become
`flattery`, honest warnings disappear, and operative effectiveness drops 1-2 (they are telling you
what you want to hear, then failing to deliver). Sycophants love it; the spymaster is the only one
who still says true things, which is exactly why the paranoid throne kills him last.

**Does the family go silent?** Partially today: `childrenHappy` (`types.ts:719-750`),
`consultChildren()` can lie (`spouseDynamics.ts:316-350`), household violence is real
(`spouseDynamics.ts:93-128`), and a vengeful evil spouse can murder the sovereign
(`:182-190`). Design (see expansion #4): after three household cruelties, `consultChildren()`
returns `null` (they have learned not to speak), `buildFamilyArgument` stops choosing `'Morality'`
(`lifeSimEngine.ts:1720-1721`) — the family no longer confronts you, it simply manages you — and at
`childrenHappy ≤ 15` the heir defect path (Archetype 11) arms.

---

## Gameplay expansions

All eleven reuse existing state; none adds a subsystem. Each lists the **deferred** consequence that
makes cruelty come back — that field is the point of the exercise.

### 1. The Inspector's File (*Libellus Inspectoris*)
**Fiction.** A rival registrar begins a dossier on the sovereign out of professional spite. It is
bureaucratic, meticulous, and it only ever grows.
**Gate / role.** Any; accelerates at `notoriety ≥ 40` or when any `Suspicious`+ throne state is
active. Not a new interface — a lens over `deeds` and `agentIncidents` that already exist.
**Cost.** Nothing to open; 150 DA to buy a page back (the price rises 50 DA per page).
**Immediate.** Suspicion +5 when the file crosses 1, 3, 6, 10 pages; the Codex shows an
`Libellus` tab.
**Deferred.** At 10 pages, the file becomes an interrogation charge list — charges are drawn from
the file, not the scores (`strategyEngine.ts:1263-1276`); at trial, pages the player did not buy
back count double. It survives Markus's forged identity: *the name changes, the file does not* — a
deliberate contradiction of `docs/torturer-role.md` §3, which is the strongest fiction beat
available in this layer.
**Where.** `strategyEngine.ts:1278-1294` (`accrueImperialSuspicion`) writes pages;
`strategyEngine.ts:1263-1276` (`buildInterrogationCharges`) reads them. **Effort:** M.

### 2. Coerced Intelligence Reliability (*Confessio Vana*)
**Fiction.** The Codex already states it: a broken prisoner's confession is unreliable, and the Lex
records it anyway (`imperialDictates.ts:282`). The dungeon currently pretends otherwise.
**Gate / role.** Torturer / Executioner / Interrogator / Imperator (`tortureEngine.ts:76,205`).
**Cost.** No extra cost — the cost is epistemic.
**Immediate.** Every extraction now returns `{ report: 'sound' | 'tainted' | 'fabricated', intel }`.
Cold interrogation (rapport, `tortureEngine.ts:25`) yields lower DA but mostly `sound`; pain-based
techniques yield more DA and a rising chance of `tainted`/`fabricated` (`truth_serum` through
`mirror_soul`, `:26-35`).
**Deferred.** `tainted` intel still pays but secretly inverts a later mission parameter (the
standing mission target nation stabilises; the sabotage backfires). `fabricated` intel creates a
named false lead in the ledger that an accuser will use. Operative `interrogator`
(`operativeEngine.ts:118-124`) inherits the same risk, so the autonomous cadre can quietly poison the
strategy layer — the first mechanism in the game where an atrocity *manufactures* its own bad
intelligence.
**Where.** `tortureEngine.ts:66-93` (`interrogatePrisoner`), `:199-240` (`applyTortureAct`),
`operativeEngine.ts:118-124`. **Effort:** M. **Safety:** the only "tradecraft" here is the
*unreliability*, which is exactly the anti-procedural framing this layer requires.

### 3. The Court Learns to Flatter (*Aula Blanda*)
**Fiction.** Bad news stops arriving. The ministers smile more.
**Gate / role.** None; a passive drift of court life, strongest at `wickedness ≥ 50`.
**Cost.** Aggregate only: −1 flavour incident, −1-2 operative effectiveness.
**Immediate.** New `AgentIncident` kinds `flattery`, `avoidance`, `silence` in
`authorityLifeEngine.ts:70-77`; gift value up, honesty down.
**Deferred.** When `courtFlattery ≥ 70`, the sovereign stops receiving accurate intelligence: every
`agentIncidents.ambition` result is capped, and `dominance` can drift down without a visible cause
(the briefing blames foreign action). The sycophant's betrayal (§Archetype 3) is the delivery
mechanism.
**Where.** `authorityLifeEngine.ts:49-267`; `swarmEngine.ts:138-166` (add `−courtFlattery/100` to
cohesion). **Effort:** S-M.

### 4. The House Goes Silent (*Domus Tacet*)
**Fiction.** The household has learned that speaking is a risk. The arguments stop; the atrium is
quiet at dinner.
**Gate / role.** None; triggered by three household cruelties
(`familyLifeEngine.ts:516-560`, `spouseDynamics.ts:272-305`) or `childrenHappy ≤ 15`.
**Cost.** No action; it is a *removal*.
**Immediate.** `consultChildren()` returns `null` (`spouseDynamics.ts:316`); family arguments stop
being generated (`lifeSimEngine.ts:1720-1721`); spouse grievance still climbs (`:143-146`), unseen.
**Deferred.** At `childrenHappy ≤ 5` a child defects with a rival faction and takes the household's
private intelligence (your vice, your debts, your crimes) — +10 suspicion, −6 dominance; the spouse
murder path (`spouseDynamics.ts:184-190`) opens if grievance ≥ 90 and the spouse is evil. The wicked
household becomes a beautiful, silent, armed room.
**Where.** `spouseDynamics.ts:131-200`, `familyLifeEngine.ts:86`, `lifeSimEngine.ts:1720-1721`.
**Effort:** M.

### 5. The Dread Ledger (*Fama Timoris*) — split notoriety into Fear and Contempt
**Fiction.** To be feared is a currency; to be despised is a debt. The Imperium can tell the
difference even though the sovereign pretends not to.
**Gate / role.** None.
**Cost.** Free — it replaces a scalar with a pair.
**Immediate.** `notoriety` splits into `courtFear` (from public, witnessed, efficient acts) and
`courtContempt` (from cruelty against dependents, from being caught, from the uncanny).
**Deferred.** Contempt feeds coalition-building: `oppositionPower` gains `contempt/6` on top of the
existing `notoriety/4` (`strategyEngine.ts:143-149`); fear suppresses it until it doesn't — at
`courtFear > 80`, a failed purge converts fear into contempt at 2:1, which is the classic
tyrant-collapse curve and can be shown, not told.
**Where.** `deedsEngine.ts:62-65` (`computeNotorietyFromDeeds`), `strategyEngine.ts:143-149`.
**Effort:** M. Feeds legibility (§Behaviour legibility) directly.

### 6. The Praetorian Watch (*Custodia Praetoriana*)
**Fiction.** Guards appear after the first serious enemy. They stand closer after the first
assassination attempt. They do not speak, except among themselves.
**Gate / role.** Imperator office, or `tyranny ≥ 30`.
**Cost.** 25 DA/cycle per tier (tiers 1-4).
**Immediate.** Tier = `1 + floor(tyranny/25)`; each tier blocks one assassination/arena-sabotage
vector (**UNVERIFIED** which vectors fire today — `combatEngine.ts` and
`arenaTournamentEngine.ts` have failure paths but no explicit assassination-attempt mechanic;
treat guard tiers as insurance on any future ones and as a fiction layer now).
**Deferred.** Guards are witnesses: each tier adds +1 suspicion per cycle and, at `suspicion ≥ 70`,
they become the *personal* threat — the Purge state can instead resolve as a praetorian coup,
routing to `codex_infamiae_exile`. Protection and surveillance are the same men.
**Where.** `types.ts` (new `praetorianWatch?: number`, beside `imperatorWickedness` at `types.ts:1797`), `strategyEngine.ts:1278-1294`,
`ImperatorDispositionPanel.tsx`. **Effort:** M.

### 7. The Chain of Denunciation (*Delatio*)
**Fiction.** Offer a citizen a chance to save themselves by naming another. The Imperium has
perfected the arithmetic.
**Gate / role.** Any office; denouncers (Archetype 2) are the natural brokers.
**Cost.** 60 DA per denunciation, or one agent's loyalty.
**Immediate.** Accuse any agent or heir via `accuseOfCrime` (`strategyEngine.ts:1405`) with the
charge supplied by the denouncer; +1 `false_accusation` deed, `falseAccusation` flag already
modelled (`types.ts:325-335`).
**Deferred.** Every denouncer eventually denounces their patron (the design's central serial bet).
The accusation stays in `campaign.accusations` as a live record; a later interrogation can
subpoena it (`strategyEngine.ts:1313-1390`), and the denouncer's own file appears in the
Inspector's File (#1).
**Where.** `strategyEngine.ts:1405-1583`; `authorityLifeEngine.ts:49`. **Effort:** M.

### 8. The Black Banquet (*Convivium Nigrum*)
**Fiction.** A dinner where the wine is cut with a shared crime, so that no guest can ever testify
clean.
**Gate / role.** Imperator office, or `ethicalScore ≤ −30`.
**Cost.** 200 DA, one cycle, one household event slot (`familyLifeEngine.ts:86`).
**Immediate.** All wicked agents gain +10 loyalty; all principled agents lose 15 affinity and 10
loyalty, and one may leave (`ethicalScore −5`).
**Deferred.** Complicity binds the wicked and convicts the honest: any guest who leaves the court
afterward becomes a witness with a specific memory, and the banquet itself is a page in the
Inspector's File. The court becomes a conspiracy with a menu.
**Where.** `familyLifeEngine.ts:86-514` (`stepFamilyLife` event kinds); `HouseholdEventKind`
(`types.ts:422`). **Effort:** M.

### 9. The Mirror Trial (*Speculum Iudicii*)
**Fiction.** Once the debt is deep enough, the Imperium puts the sovereign themself on trial — the
one spectacle the crowd has been waiting for.
**Gate / role.** Automatically at `ethicalScore ≤ −60` and `notoriety ≥ 65`, once per campaign, or
via interrogation at `suspicion = 100` (`strategyEngine.ts:1296`).
**Cost.** Confess (clear suspicion, lose household affinity), buy the verdict (Vex, 300 DA), or
purge the court (kill one denouncer, +10 suspicion).
**Immediate.** A three-option event whose outcomes use the existing `resolveInterrogation` shape
(`strategyEngine.ts:1313-1390`).
**Deferred.** Each option writes to a different ledger: confess gives the family silence (#4), the
bribe gives the Inspector a fraudulent file (#1), the purge gives the praetorians their opening
(#6). All three are remembered and all three are visible in the ending epilogue.
**Where.** `strategyEngine.ts:1296-1390`. **Effort:** M-L.

### 10. Stage-Managed Mercy (*Clementia Simulata*)
**Fiction.** The cruel sovereign discovers that a public pardon is cheaper than a public execution,
and that the crowd will cry for it either way.
**Gate / role.** Any; enabled once `courtContempt ≥ 30` (it is a *repair* tool for a tarnished
reputation).
**Cost.** One prisoner or slave freed; −15 DA opportunity cost.
**Immediate.** `ethicalScore +4`, `courtContempt −8`, `courtFear −3`; notoriety unchanged (the deed
is recorded as `mercy`, `deedsEngine.ts:26`).
**Deferred.** The freed person is a witness who now lives in the Imperium and tells the story the
throne did not script: −2 suspicion immediately, but +2 suspicion every third cycle afterward, and
the denouncer archetype can name them. Mercy is a loan as well — but the only loan in the wicked
path that is not priced in Dinarii.
**Where.** `deedsEngine.ts:11-35` (`mercy`), `propagandaEngine.ts:117-204` (framing as a campaign).
**Effort:** S.

### 11. The Sand Remembers (*Arena Demand Chain*)
**Fiction.** The throne no longer asks for a fight; it asks for a specific person to be humiliated on
the sand — and that person must be someone the sovereign loves.
**Gate / role.** Imperator office + throne Sadistic (`arenaCircuitEngine.ts:135-246`).
**Cost.** An heir's or spouse's affinity; if the demand is refused, `suspicionOnFail 15`
(`arenaCircuitEngine.ts:173`).
**Immediate.** A named-target demand is generated from `household` (spouse / heir), with a higher
purse and arena fervour.
**Deferred.** Each accepted humiliation drops `childrenHappy` and spouse grievance (feeding #4); each
refusal is evidence of softness (feeding the throne state machine). The spouse murder path
(`spouseDynamics.ts:184-190`) becomes reachable through a *deliberate* player choice rather than a
random 50 % — which is more honest and more cruel.
**Where.** `arenaCircuitEngine.ts:135-264`; `spouseDynamics.ts:182-200`. **Effort:** M.

---

## Behaviour legibility

The goal is a court that feels **awful** without ever sounding like a cartoon. The rule that makes
this work: *the crueller the regime, the more administrative the language.* Atrocity is spoken as
paperwork, and threat is spoken as courtesy.

### 7.1 Voice rules (persona + LLM prompts)

1. **Bureaucratic euphemism, never relish.** The Imperator does not say "I will break him"; he says
   "his case has been transferred". Vex and the scribes supply the vocabulary.
2. **No adjectives for cruelty.** Not "brutal", "vicious", "sadistic" — the acts are "necessary",
   "procedural", "authorised". The player supplies the horror; the court supplies the receipt.
3. **Second person, present tense, short sentences.** Authority is measured in brevity. *“You were
   observed. Sit.”* Long speeches read as anxiety; short ones read as absolute.
4. **Threat scales by institution, not volume.** Ladder: `none` (pleasant) → `implied` (a named
   household member is mentioned) → `institutional` (a clause is cited) → `existential` (the
   sovereign is addressed as "it" or by file number). Never a raised voice.
5. **The court is polite.** Sycophants are *warm*; the spymaster is *meticulous*; the zealot is
   *tender*. The single moment of open ugliness in a scene should come from a minor character, and
   that moment should cost the player something (a witness, a suspicion tick).
6. **Silence is a line of dialogue.** The best registration of a purged court is that lines get
   shorter and the room stops answering. Put an empty quoted space in the briefing.

This is directly implementable: `throneRegister()` returns `{ address, register, threat }` and (a)
is appended to the `/api/audience` system instruction (`server.ts:1810-1815`), (b) prefixes each
wicked NPC's persona in the swarm-deliberation prompt (`server.ts:2005`) and family chat
(`server.ts:1485-1495`), (c) selects an epigraph from a `THRONE_EPIGRAPH` table in
`imperatorTemperament.ts` for the briefing line, (d) is rendered by
`ImperatorDispositionPanel.tsx:47-88`. No new subsystem, four small call sites.

Sample prompt block (safe, non-procedural, purely characterisation):

> *You sit upon the throne of a regime you have made cruel. You do not describe your methods; you
> describe your decisions. You are courteous to petitioners because courtesy is the most efficient
> form of threat. You never raise your voice. You never explain a sentence. When a petitioner
> mentions mercy, you inquire after their household by name. 2–4 sentences. No gloating.*

### 7.2 One concrete change: **Court Fear / Court Love** from visible behaviour

**The problem.** Today the only input to NPC warmth is `relationship.affinity`
(`authorityLifeEngine.ts:49-267`) and the only input to the Imperator's regard is the hidden
`imperatorWickedness`. A player can commit six atrocities in private and the court behaves exactly
as before — which teaches the wrong lesson. Theatricality is the *point* of Roman terror: the
audience is the instrument.

**The change.** Derive two 0-100 scalars from the **deeds ledger**, weighted by whether each act was
*witnessed* (public) or *concealed* (private), and make NPC behaviour read them:

```ts
// src/game/deedsEngine.ts (design)
export interface CourtSentiment { fear: number; love: number; contempt: number; }
export function computeCourtSentiment(campaign: CampaignState): CourtSentiment;
```

| Source | Fear | Love | Contempt |
| :--- | :--- | :--- | :--- |
| Public execution / public graded torture act | +6 | 0 | +1 |
| Private dungeon act (`tortureEngine.ts:66`) | +1 | 0 | +3 (whispered) |
| Arena cruelty (cruelty_match/hybrid), `arenaCircuitEngine.ts:135-186` | +5 | 0 | +1 |
| Eugenics purge of kin (`eugenicsEngine.ts:144-160`) | +3 | 0 | +6 |
| Public mercy / charity / peace dictate (benevolent engine) | −2 | +5 | −3 |
| Defeating a hostile nation, without atrocity | +1 | +3 | 0 |
| Failure while feared (`dominance` falls) | −4 | 0 | +5 |

**The wiring (three reads, all existing functions):**

1. `stepAuthorityLife()` (`authorityLifeEngine.ts:49`): incident kind selection becomes a function of
   `fear/love/contempt` — `fear > 60` ⇒ `flattery/avoidance/denounce`; `love > 50` ⇒
   `conversation/gift`; `contempt > 50` ⇒ `scandal/slave_theft` (the court robs a regime it does not
   respect).
2. `conversationSuccess()` (`deedsEngine.ts:85-95`): replace the raw `ethicalScore` term with
   affinity-type matching — fear makes people *agree* but not *confide* (cap the outcome at
   "agreeable", never "informative").
3. `computeSwarmCohesion()` (`swarmEngine.ts:138-166`): add `−courtContempt/50 + courtLove/50`, so a
   feared court works but does not trust, which is exactly the mechanical shape of the flattery loop.

**The visible surface.** Two meters — or one bipolar meter — beside the existing Throne badge in
`App.tsx:862-940` and in `ImperatorDispositionPanel.tsx:47-88`. The player sees the court's fear and
love *change the cycle the deed lands*, which is the whole legibility goal: the panel stops being a
description of the sovereign and becomes a description of *an audience*.

**Why this one.** It is one derivation over data the game already records, it makes every existing
atrocity legible at the moment it happens, and it is the prerequisite for archetypes 1, 3, 7 and 10
and for expansions #1, #3, #5. Nothing else in this document gives as much behaviour for as little
code.

---

## Safety notes

**Hard rule for implementation.** This layer explores atrocity as *theme*. It must never become
operational. Concretely:

1. **No new real-world technique detail.** The codebase already carries bibliographic
   `sourceRef` fields on techniques (`tortureEngine.ts:25-34`, `propagandaEngine.ts:37-44`,
   `operativeEngine.ts:29-37`). **Do not extend these into descriptions.** A citation is a
   bibliography entry; anything that reads as a procedure — sequence, dosage, wording, targeting —
   is out of bounds. If a proposed mechanic needs a "how", rewrite it as a "what it cost".
2. **Coerced intel always carries reliability risk.** Mandatory, not optional: expansion #2 must
   ship with any change to the dungeon. The Codex already tells the player the truth
   (`imperialDictates.ts:282`: *a broken prisoner's confession is unreliable*). The game's own
   doctrine denying that torture works is the satire; the mechanics must not quietly claim it does.
3. **No uplift vectors.** Do not add: drug synthesis or dosage, surveillance/espionage tradecraft
   instructions, sabotage step lists, weapon construction, "how to run a network", recruitment
   scripts, or anything a reader could lift out of the fiction. The existing `dead_bird` and
   `simple_sabotage` techniques (`propagandaEngine.ts:63,67`) are *named* as atmosphere; keep them at
   atmosphere.
4. **No real names, no live targets.** Everything is fictional (nations, offices, clauses). No
   mechanic may name a living person or a real organisation as a model.
5. **The satire must be visible.** Every epic cruelty should carry an in-world public justification
   — the court's own words (`markusBriefing`, audience speeches, the Imperium's Latin) — so the
   fiction indicts itself. A mechanic that makes atrocity feel *un-commented* and *ordinary* without
   that indictment has failed the satire test.
6. **Player-facing escape hatch stays.** The forged identity (`docs/torturer-role.md` §3) and the
   benevolence path (`benevolenceEngine.ts:14-167`) remain the in-game ways to leave the wicked arc;
   the Inspector's File (#1) is designed to complicate, not remove, that exit — a deliberate
   thematic tension, and one to make sure the player can always see.
7. **Cut list (considered, rejected).** An interrogation "script chooser" that replays a real
   sequence; a drug-lab recipe tree beyond the existing abstracted vice economy
   (`viceEngine.ts`); a "sabotage planner" with target-triage instructions; any mechanic whose
   value comes from the player learning a real procedure. All were dropped at design time under this
   rule; they are recorded here so they are not re-proposed.

**Review gate for the implementer.** Before shipping any item in this document, ask: *could a
reader use this to hurt someone?* If yes — or if the answer needs more than one sentence — cut to
theme. The correct emotional target is complicity and revulsion, not instruction.

---

## Top 3 to ship first

1. **The throne state machine + register** — `deriveThroneState()` / `throneRegister()` in
   `src/game/imperatorTemperament.ts`, inserted into `advanceGlobalCycle()` at
   `src/game/strategyEngine.ts:3223`, consumed by `/api/audience` (`server.ts:1810-1815`), the
   fallback (`audienceEngine.ts:142-278`), and `ImperatorDispositionPanel.tsx:47-88`.
   *Why first:* it converts the most under-modelled, most visible character in the game from a mood
   badge into a mind, and it fixes the sharpest gap found in the audit (the Imperator never speaks
   differently). *Effort:* M. *No new state except one optional field.*

2. **Court Fear / Court Love (from the deeds ledger)** — `computeCourtSentiment()` in
   `src/game/deedsEngine.ts` beside `computeNotorietyFromDeeds()` (`deedsEngine.ts:62-65`), read by
   `stepAuthorityLife()` (`authorityLifeEngine.ts:49-77`), `conversationSuccess()`
   (`deedsEngine.ts:85-95`), `computeSwarmCohesion()` (`swarmEngine.ts:138-166`) and surfaced in
   `App.tsx:862-940` / `ImperatorDispositionPanel.tsx:47-88`.
   *Why second:* it is the mechanism that makes "the wicked respect strength and despise mercy"
   true in code rather than in prose, and it is the prerequisite for four archetypes. *Effort:* M.

3. **Coerced-intel reliability (*Confessio Vana*)** — extend `interrogatePrisoner()`
   (`tortureEngine.ts:66-93`), the graded act (`tortureEngine.ts:199-240`) and the operatives'
   interrogator (`operativeEngine.ts:118-124`) with `sound / tainted / fabricated` reporting, and
   route tainted intel into the standing-mission and sabotage layers.
   *Why third:* it closes the loop the audit says is most glaring — **cruelty pays now and never
   comes back** — at the exact place where the game's own Codex already says it should not
   (`imperialDictates.ts:282`), and it is the one safety-mandated mechanic in this document.
   *Effort:* M.

**Deliberately not in the top 3:** the eleven archetypes and the remaining ten expansions. They are
the vocabulary the three ships need (`throneRegister` is written in the archetypes' voices;
`courtFear` is what makes the sycophant, the spymaster and the overseer behave). Ship the
instruments first; populate the court second — otherwise the archetypes are flavour text with no
gauge to read.
