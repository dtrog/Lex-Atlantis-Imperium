# Living World Dispatches — The Aula, the Two Ledgers & the World That Answers Back

> **Codex Classification:** Volumen III (*Ancorae Pacta*) · Volumen VII (§7.4 *Ius Barbarorum*) · Volumen VIII (§8.9 *Lex Debiti Monetarii*) · The Aula Docket of the Living World
> **Principium:** *"Nemo ad thronum venit sine pretio."* — Aula docket entry *(No one comes to the throne without a price.)*
> **Archival Seal:** *Received, docketed and answered by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

> *Markus Vellus:* "The throne used to wait for petitions it had already written. Now the world writes first: a foreign court bills the treasury, saboteurs burn a power plant, two neighbours go to war, a clerk asks for a stipend, two courtiers drag a feud into the audience hall, and a champion calls for the sand. Every answer has a price, every price is paid once, and the silence of the throne is also an answer — the most expensive one."

The world used to be a stage. Nations were stat blocks the throne pushed around; named citizens ran generic missions and never wanted anything. Now they **initiate**. One drawer answers all of it, every answer has a price, and the consequences chain. This guide covers the six dispatch kinds, the response economy, the two persistent ledgers, the caps and the lapse rule, the inbox, and why none of it can corrupt a save. Every number below is the engine's own constant (`src/game/livingWorld/model.ts` → `WORLD_LIMITS`, and the planners beside it); nothing here is a UI estimate.

---

## I. What the world can say

Six verbs, three from nations and three from the court. A dispatch is created by the cycle — never by the player.

| Kind | Source | What it is | The culprit / actor |
| :--- | :--- | :--- | :--- |
| **Tribute demand** | Nation | A strong, unfriendly power wants coin, and says what silence means | The nation that sent the tablet |
| **Border raid** | Nation | Saboteurs hit a real power plant (or the data sanctuary) for energy | A **named** culprit nation, not anonymous saboteurs |
| **Foreign war** | Nation | Two other powers go to war; the throne is asked where it stands | The aggressor (the stronger garrison) |
| **Citizen petition** | Court | A named citizen asks for a stipend, patronage, mercy or a denunciation | The citizen, drawn from their disposition archetype |
| **Rivalry** | Court | Two named citizens hate each other; one brings the feud to the throne | The aggrieved citizen; the other is the target |
| **Arena challenge** | Court | A champion calls the throne (or its heir or consort) onto the sand | The most seasoned fighter in the city (highest combat XP), or failing that a deterministic citizen |

A nation will not repeat an unanswered tribute demand or an unanswered raid, and a foreign war keeps a **four-cycle** silence between declarations. A citizen cannot petition again for **three cycles** after an answer, a feud between the same pair is not raised again for **three cycles**, and no second arena challenge follows within **four cycles** of the last. The arena only calls a champion when the mob is hot: crowd fervour of at least **`40`**, or a win streak of at least **`2`**.

A foreign war is declared only against a pair whose standing has already fallen to **`-20`** or worse, and a border raid is likelier the more hostile powers exist — up to a **`60 %`** draw. A better-garrisoned culprit carries off more energy, because the energy lost to the raid is `12 + 6 × garrison`.

**Stage gates.** Nations do not speak to a mere citizen: the first nation dispatch appears at **`magistrate`**. Citizens may petition from **`citizen`** onward, but no champion calls the throne onto the sand before **`magistrate`**. Nothing speaks during `vetting`.

| Dispatch | Earliest stage | Why |
| :--- | :--- | :--- |
| Citizen petition, rivalry | `citizen` | The court exists before the war table does |
| Tribute demand, border raid, foreign war | `magistrate` | A nation bargains with a magistrate, not an aspirant |
| Arena challenge | `magistrate` | The sand opens with the Arena theater |

The stage is passed into the engine by the campaign step, never read from a persisted field, so a repaired or legacy save cannot smuggle an early dispatch into a late campaign.

---

## II. The response economy

Every dispatch carries **two to four answers**. Each answer shows its price and its headline effect before it is pressed, and an answer you cannot afford is disabled with the reason. The engine validates affordability again at resolution; the interface is a courtesy, not the check.

- **Cost is paid once.** A response's `requiresDinarii` is deducted at the moment of resolution, in the same write that applies its effects. A response whose effect also moves the purse (the arms sale, the appointed champion's purse) is the only other money in play; a refusal never costs coin.
- **Effects are applied once.** There is one resolver. It refuses a dispatch that is no longer `pending`, so a second click on the same card returns an error and the *unchanged* campaign. The dispatch's new status, its chosen answer and its consequences are written into the same object, so a crash cannot keep the effects and forget the status.
- **The answer is remembered.** Resolved and lapsed dispatches move to the drawer's history with a one-line consequence note: what the throne paid, what it lost, what the court now thinks.
- **An accepted challenge is not a free win.** "Enter the sand" only marks the challenge `accepted`; the bout is a real 3D *Gladiator Games* fight launched by the interface (the card named on the docket labels the challenge, not a cinematic spectator bill). If the throne accepts and never fights, the challenge lapses at its expiry and pays the **refuse tier** — crowd fervour `-10`, Imperial Suspicion `+4`, Dominance `-2`. A challenge that is actually fought settles on the body count: victory pays **`+2` Dominance** and **`+6` crowd fervour** (the champion gains **`+6` loyalty**), defeat costs **`-2` Dominance** and **`-4` crowd fervour** (the champion loses **`-4` loyalty**). Card staging, grades and purses belong to [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md); this guide owns only the dispatch.
- **Vanished targets no-op safely.** An order aimed at a citizen, route or plant that no longer exists finds nothing to act on; the rest of the answer still applies and the consequence note says so.
- **An accepted dispatch still occupies the drawer.** `accepted` is a live status: it counts against the live cap and stays visible (with *Enter the sand*) until it is fought or lapses.

---

## III. The two ledgers

**Relations** are one pair ledger that includes the throne. A pair key is the two ids, sorted, with the player written as `imperium`. So the same array records both a foreign power's standing with Atlantis and two foreign powers' standing with each other; a war is a pair whose `atWarWith` names the other belligerent and whose `warSinceCycle` starts the clock.

- Relations are seeded once per nation pair: `+25` when both share a moral register, `-10` when they do not, `-30` more when both are hostile, `-20` when one is allied and the other hostile.
- A refused tribute can attach a **casus belli** to the pair; so can the reported war.
- Wars bleed: each cycle both courts lose `2` stability and the pair sours by `3`. After **three cycles** the war exhausts itself into a deterministic peace: both courts lose `3` stability, the pair warms by `10`, and the lanes reopen.
- Entrenched opinions soften over time: every third cycle a relation at `±40` or beyond drifts one point toward the middle, and a bond at `±40` or beyond does the same.

**Bonds** are the citizen-to-citizen ledger. Seeding gives three of the city's most obscure names a hostile bond (`-25` to `-54`), and a feud only asks for attention when a bond is at `-20` or worse and at least one of the two is unhappy — affinity under `30` or loyalty under `60`. Backing a side in a feud moves *both* citizens and poisons the bond by `15`; ordering peace costs `50 DA`, warms the bond by `10`, lifts both citizens' loyalty by `4` and the throne's Ethical Score by `3`; exposing the feud to the court buys `4` Shadow and costs both citizens `3` loyalty.

One effect bag may name several records at once — both belligerents' standing, both citizens' loyalty — and the resolver applies every one of them. Nothing is computed in the interface.

---

## IV. Caps, expiry and the lapse rule

The container is deliberately bounded so a long reign cannot grow a save without limit.

| Limit | Value |
| :--- | :--- |
| Unanswered dispatches that stop the planners | `3` |
| Live dispatches (`pending` + `accepted`) | `8` |
| Consequence records kept, newest first | `20` |
| Cycles before an unanswered dispatch lapses | `2` |
| Dispatches created per cycle (one nation, one character) | `2` |
| Relation pairs | `64` |
| Character bonds | `32` |

When three dispatches already wait unanswered, the planners fall silent: the cycle creates nothing new until the throne answers or the count lapses. If the live list somehow exceeds its cap, the oldest dispatch lapses into history with its own consequence.

**Lapse is never free and never a seizure.** An unanswered dispatch leaves the live list, pays a kind-specific cost, and lands in history as `lapsed`:

- a tribute ignored costs the pair `-5` standing and adds `+2` Imperial Suspicion;
- a raid ignored costs the pair `-5` standing and a point of Dominance;
- a foreign war ignored costs the pair `-5` standing, `+2` Imperial Suspicion and a point of Dominance;
- a forgotten petition costs its petitioner `3` loyalty;
- a feud left to fester costs the aggrieved citizen `3` loyalty and sours the bond by `8` more;
- an unanswered arena challenge is the refuse tier described above.

The throne's treasury is never touched by a lapse — only standing, stability, loyalty, suspicion, dominance and the crowd move. No dispatch can move an ending: the living world steps after the ending has already been judged, so a lapse or a resolution lands on the next cycle at the earliest.

---

## V. The inbox

The drawer opens from the **Dispatches** button in the HUD, whose badge counts the unanswered dispatches. It is a drawer, not a modal: nothing in the campaign pauses behind it, and a click outside closes it so the cycle can be advanced at once. The button is not mounted during `vetting` or the guided demo.

- **Nations** and **Court** tabs, each showing how many dispatches it holds.
- A card per dispatch: the title, the actor and whether it is a foreign power or a named citizen, the body, a participant line with roles (actor, target, third party), and a warning when the card expires next cycle.
- The answers, each with its cost and its requirement hint. Unaffordable answers are disabled with the reason; the engine validates again at resolution.
- An arena challenge adds **Enter the sand**, which re-opens the bout for an accepted challenge and never re-resolves the dispatch.
- The empty state reads: *No dispatch awaits the throne.* A legacy save with no living world shows the same empty state and nothing else.
- A collapsed **Yesterday's dispatches** list keeps the last five consequence notes, so a player can see what their silence or their generosity actually did.

---

## VI. What chains

The interesting part is that answers leave the drawing room.

- **A foreign war strands the lanes.** The declaration cuts every trade route touching either belligerent. Backing a side immediately reopens that side's lanes and cuts the other's. From the next cycle the durable severance is the lane between the two belligerents themselves; a backed side's other lanes stay open, while the other belligerent's third-party lanes may be re-established by ordinary trade. Mediating, or the three-cycle auto-peace, reopens the pair lane. The War Table's route economy is the visible bill.
- **A refused tribute leaves a bill, not a raid.** Standing with the power that was refused drops by `15`, a casus belli is attached to the pair, its court rattles by `-6` stability and Opposition rises by `3`. It does not turn a power hostile: raids come from powers that are already hostile, and their frequency grows with how many hostile powers exist — but a soured standing moves that power toward the front of the raid queue, where standing breaks ties between equal garrisons.
- **The same act hardens the ledger.** Paying a tribute buys `+12` standing, `+4` stability for the foreign court and `-1` Dominance; countering at half the sum buys `+4` standing and `+2` Shadow. A bribe is a position, not a settlement.
- **A refused challenge cools the crowd.** Fervour drops by `10`, suspicion rises by `4`, dominance slips by `2`. The crowd remembers a sovereign who would not fight — and an appointed champion's substitute purse (`80 DA`, `-5` fervour, `+1` Dominance, `+60 DA` back) buys only a little of it.
- **Meddling costs legitimacy.** Selling arms to both courts pays `80 DA` and `5` Shadow at the cost of `5` standing with each; a mediated peace buys `8` standing with both courts and reopens both coasts for `2` Dominance and `120 DA`.
- **A backstab pays in the short run.** Exploiting a petitioner buys `2` Dominance and `4` Shadow for `20` affinity; backing one side of a feud leaves its loser `12` loyalty poorer and `4` psyche worse.
- **Petitions are cheap loyalty.** Granting a petition costs between `60 DA` and `140 DA` (a stipend scaled to the petitioner's loyalty), and returns `+18` affinity, `+10` loyalty and `+4` Ethical Score. Refusing costs `12` affinity, `8` loyalty and `3` psyche.

---

## VII. Determinism and save safety

- **No dice, no clock, no network.** Ids are composed from the cycle, the sequence and the kind; each planner draws from its own hash of the kind, the cycle, the sequence and the actor, so identical campaigns produce byte-identical worlds. The same held world deep-equals across a `structuredClone` and a JSON round-trip.
- **The sequence advances only when a dispatch is created**, and it is persisted, so a reloaded save replays the same ids.
- **Repair is not replay.** A load normalizes the container — unknown kinds, sources and statuses are dropped, duplicate ids keep their first record, every number is clamped, a dispatch with fewer than two answers is discarded, a chosen answer must still exist, arrays are capped — and never applies a stored effect. A repaired save therefore shows what it showed, without paying twice.
- **Nothing is ever NaN.** Every stored delta passes a finite check before it reaches the purse, dominance, a nation's stability, a relation, a bond or the crowd's fervour.
- **Old saves load.** `livingWorld` is optional; every reader goes through the same accessor, so a save written before this feature simply starts its world on the next cycle.

---

## VIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| The container, its caps, the pair keys and the single resolver | `src/game/livingWorld/model.ts` |
| The cycle step: lapse, drift, one nation + one character dispatch | `src/game/livingWorld/step.ts` |
| Nation planners (tribute, raid, foreign war) and relation drift | `src/game/livingWorld/nationAgency.ts` |
| Court planners (petition, rivalry, challenge) and bond drift | `src/game/livingWorld/characterAgency.ts` |
| The dispatch drawer, its tabs, answers and history | `src/components/WorldDispatchInbox.tsx` |
| The arena bout a challenge opens | `src/components/CombatArena3D.tsx`, [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) |
| Council, audience and the War Table that read the same ledgers | [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) §III & §VIII |
| Household and court presence | [`docs/family-relationships.md`](family-relationships.md) |
| The moral registers these answers are written into | [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md) |
| Unit verification suites | `src/game/livingWorldModel.test.ts`, `src/game/livingWorldNations.test.ts`, `src/game/livingWorldCharacters.test.ts`, `src/game/livingWorldSave.test.ts` |

- See also: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)
