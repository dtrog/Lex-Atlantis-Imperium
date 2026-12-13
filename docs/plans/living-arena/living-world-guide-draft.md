# Living World Dispatches

> **DRAFT — not yet published.** This file lives under `docs/plans/living-arena/` on purpose: the
> integrator owns the final publication to `docs/living-world-dispatches.md` together with the
> `DOCUMENTATION.md` archive row and the doc-parity registry. Every number below is the engine's
> constant (`src/game/livingWorld/model.ts` → `WORLD_LIMITS`); nothing here is a UI estimate.

The world used to be a stage. Nations were stat blocks the throne pushed around; named citizens ran
generic missions and never wanted anything. Now they **initiate**. A foreign power bills the treasury,
saboteurs with a nation's marks burn a power plant, two neighbours go to war, a clerk asks for a
stipend, two courtiers drag a feud into the audience hall, and a champion calls the sovereign — or
the heir, or the consort — onto the sand.

One drawer answers all of it, every answer has a price, and the consequences chain. This guide
covers the six dispatch kinds, the response economy, the two persistent ledgers, the caps and the
lapse rule, the inbox, and why none of it can corrupt a save.

---

## I. What the world can say

Six verbs, three from nations and three from the court. A dispatch is created by the cycle — never
by the player.

| Kind | Source | What it is | The culprit / actor |
| :--- | :--- | :--- | :--- |
| **Tribute demand** | Nation | A strong, unfriendly power wants coin, and says what silence means | The nation that sent the tablet |
| **Border raid** | Nation | Saboteurs hit a real power plant (or the data sanctuary) for energy | A **named** culprit nation, not anonymous saboteurs |
| **Foreign war** | Nation | Two other powers go to war; the throne is asked where it stands | The aggressor (the stronger garrison) |
| **Citizen petition** | Court | A named citizen asks for a stipend, patronage, mercy or a denunciation | The citizen, drawn from their disposition archetype |
| **Rivalry** | Court | Two named citizens hate each other; one brings the feud to the throne | The aggrieved citizen; the other is the target |
| **Arena challenge** | Court | A champion calls the throne (or its heir or consort) onto the sand | The most seasoned fighter in the city, or the lowest-hash citizen |

A nation never asks twice about the same thing while its demand is unanswered, and a citizen cannot
petition again for three cycles. Foreign wars keep a four-cycle silence between declarations. The
arena only calls a champion when the mob is hot: crowd fervour of at least 40, or a win streak of at
least 2.

**Stage gates.** Nations do not speak to a mere citizen: the first nation dispatch appears at
**magistrate**. Citizens may petition from **citizen** onward, but no champion calls the throne onto
the sand before **magistrate**. Nothing speaks during vetting.

---

## II. The response economy

Every dispatch carries **two to four answers**. Each answer shows its price and its headline effect
before it is pressed, and an answer you cannot afford is disabled with the reason.

- **Cost is paid once.** A response's `requiresDinarii` is deducted at the moment of resolution, in
  the same write that applies its effects. A response whose effect also moves the purse is the only
  other money in play; a refusal never costs anything.
- **Effects are applied once.** There is one resolver. It refuses a dispatch that is no longer
  `pending`, so a second click on the same card returns an error and the *unchanged* campaign. The
  dispatch's new status, its chosen answer and its consequences are written into the same object, so
  a crash cannot keep the effects and forget the status.
- **The answer is remembered.** Resolved and lapsed dispatches move to the drawer's history with a
  one-line consequence note: what the throne paid, what it lost, what the court now thinks.
- **An accepted challenge is not a free win.** "Enter the sand" only marks the challenge accepted;
  the bout is a real arena fight. If the throne accepts and never fights, the challenge lapses at its
  expiry and pays the **refuse-tier** penalty: crowd fervour −10, imperial suspicion +4, dominance
  −2.
- **Vanished targets no-op safely.** An order aimed at a citizen, route or plant that no longer
  exists finds nothing to act on; the rest of the answer still applies and the consequence says so.

---

## III. The two ledgers

**Relations** are one pair ledger that includes the throne. A pair key is the two ids, sorted, with
the player written as `imperium`. So the same array records both a foreign power's standing with
Atlantis and two foreign powers' standing with each other; a war is a pair whose `atWarWith` names
the other belligerent and whose `warSinceCycle` starts the clock.

- Relations are seeded once per nation pair: +25 when both share a moral register, −10 when they do
  not, −30 more when both are hostile, −20 when one is allied and the other hostile.
- A refused tribute can attach a **casus belli** to the pair.
- Wars bleed: each cycle both courts lose 2 stability and the pair sours by 3. After **three cycles**
  the war exhausts itself into a deterministic peace: both courts lose 3 stability, the pair warms by
  10, and the lanes reopen.
- Entrenched opinions soften over time: every third cycle a relation beyond ±40 drifts one point
  toward the middle, and a bond beyond ±40 does the same.

**Bonds** are the citizen-to-citizen ledger. Seeding gives three of the city's most obscure names a
hostile bond (−25 to −54), and a feud only asks for attention when a bond is at −20 or worse and at
least one of the two is unhappy — affinity under 30 or loyalty under 60. Backing a side in a feud
moves *both* citizens and poisons the bond by 15; ordering peace costs 50 DA and warms it by 10.

One effect bag may name several records at once — both belligerents' standing, both citizens'
loyalty — and the resolver applies every one of them. Nothing is computed in the interface.

---

## IV. Caps, expiry and the lapse rule

The container is deliberately bounded so a long reign cannot grow a save without limit.

| Limit | Value |
| :--- | :--- |
| Unanswered dispatches that stop the planners | 3 |
| Live dispatches (`pending` + `accepted`) | 8 |
| Consequence records kept, newest first | 20 |
| Relation pairs | 64 |
| Character bonds | 32 |
| Cycles before an unanswered dispatch lapses | 2 |

**Lapse is never free and never a seizure.** An unanswered dispatch leaves the live list, pays a
kind-specific cost, and lands in history as `lapsed`:

- a nation's silence costs standing (−5) and, for a tribute or a landed war, imperial suspicion (+2);
- an ignored raid costs standing (−5) and a point of dominance;
- a forgotten petition costs the petitioner 3 loyalty;
- an unanswered feud sours the bond by 8 more;
- an unanswered arena challenge is the refuse tier described above.

The throne's treasury is never touched by a lapse. No dispatch can move an ending: the living world
steps after the ending has already been judged, so a consequence lands on the next cycle at the
earliest.

---

## V. The inbox

The drawer opens from the **hud-world-inbox-btn** badge, whose number is the unanswered count. It is
a drawer, not a modal: the cycle can still be advanced behind it.

- **Nations** and **Court** tabs, each showing how many dispatches it holds.
- A card per dispatch: the title, the actor and their role, the body, the other participants, and a
  warning when the card expires next cycle.
- The answers, each with its cost and its requirement hint. Unaffordable answers are disabled with
  the reason; the engine validates again at resolution.
- An arena challenge adds **Enter the sand**, which re-opens the bout for an accepted challenge.
- The empty state reads: *No dispatch awaits the throne.* A legacy save with no living world shows
  the same empty state and nothing else.
- A collapsed **Yesterday's dispatches** list keeps the last five consequence notes, so a player can
  see what their silence or their generosity actually did.

---

## VI. What chains

The interesting part is that answers leave the drawing room.

- **A foreign war strands the lanes.** The declaration cuts every trade route touching either
  belligerent. Backing a side reopens that side's lanes and cuts the other's; mediating, or the
  three-cycle auto-peace, reopens both. The War Table's route economy is the visible bill.
- **A refused tribute makes the next raid likelier.** Standing with the power that was refused
  drops by 15, a casus belli is attached, opposition rises — and raids are more frequent while
  hostile powers are numerous and well garrisoned.
- **A refused challenge cools the crowd.** Fervour drops by 10, suspicion rises, dominance slips.
  The crowd remembers a sovereign who would not fight.
- **Meddling costs legitimacy.** Selling arms to both courts pays 80 DA and 5 shadow; a mediated
  peace buys 8 standing with both courts for 2 dominance.
- **A backstab pays in the short run.** Exploiting a petitioner buys 2 dominance and 4 shadow for 20
  affinity; backing the wrong side of a feud leaves its loser 12 loyalty poorer and 4 psyche worse.

---

## VII. Determinism and save safety

- **No dice, no clock, no network.** Ids are composed from the cycle, the sequence and the kind;
  each planner draws from its own hash of the kind, the cycle, the sequence and the actor, so
  identical campaigns produce byte-identical worlds. The same held world deep-equals across a
  `structuredClone` and a JSON round-trip.
- **The sequence advances only when a dispatch is created**, and it is persisted, so a reloaded save
  replays the same ids.
- **Repair is not replay.** A load normalizes the container — unknown kinds, sources and statuses are
  dropped, duplicate ids keep their first record, every number is clamped, a dispatch with fewer than
  two answers is discarded, arrays are capped — and never applies a stored effect. A repaired save
  therefore shows what it showed, without paying twice.
- **Nothing is ever NaN.** Every stored delta passes a finite check before it reaches the purse,
  dominance, a nation's stability, a relation, a bond or the crowd's fervour.
- **Old saves load.** `livingWorld` is optional; every reader goes through the same accessor, so a
  save written before this feature simply starts its world on the next cycle.
