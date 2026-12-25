# Living World Dispatches — The Aula, the Two Ledgers & the World That Answers Back

> **Codex Classification:** Volumen III (*Ancorae Pacta*) · Volumen VII (§7.4 *Ius Barbarorum*) · Volumen VIII (§8.9 *Lex Debiti Monetarii*) · The Aula Docket of the Living World
> **Principium:** *"Nemo ad thronum venit sine pretio."* — Aula docket entry *(No one comes to the throne without a price.)*
> **Archival Seal:** *Received, docketed and answered by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

> *Markus Vellus:* "The throne used to wait for petitions it had already written. Now the world writes first: a foreign court bills the treasury, a friendly court offers a pact, saboteurs burn a power plant, two neighbours go to war, a clerk asks for a stipend, a citizen sells a rival's scandal, two courtiers drag a feud into the audience hall, and a champion calls for the sand. Every answer has a price, every price is paid once, and the silence of the throne is also an answer — the most expensive one."

The world used to be a stage. Nations were stat blocks the throne pushed around; named citizens ran generic missions and never wanted anything. Now they **initiate**. One drawer answers all of it, every answer has a price, and the consequences chain. This guide covers the ten dispatch kinds — four from the nations, five from the court, and the envoy's letter that follows a graded arena card — the response economy, the two persistent ledgers, the caps and the lapse rule, the inbox, and why none of it can corrupt a save. Every number below is the engine's own constant (`src/game/livingWorld/model.ts` → `WORLD_LIMITS`, and the planners beside it); nothing here is a UI estimate.

---

## I. What the world can say

Ten kinds — four from the nations, five from the court, and one from the arena. The cycle creates the planner dispatches; a graded arena card creates the envoy's letter. The player never writes a dispatch.

| Kind | Source | What it is | The culprit / actor |
| :--- | :--- | :--- | :--- |
| **Tribute demand** | Nation | A strong, unfriendly power wants coin, and says what silence means | The nation that sent the tablet |
| **Alliance offer** | Nation | A neutral power proposes a pact; the throne may swear it, decline, or counter | The court that sends its envoy, terms on the marble |
| **Border raid** | Nation | Saboteurs hit a real power plant (or the data sanctuary) for energy | A **named** culprit nation, not anonymous saboteurs |
| **Foreign war** | Nation | Two other powers go to war; the throne is asked where it stands | The aggressor (the stronger garrison) |
| **Citizen petition** | Court | A named citizen asks for a stipend, patronage, mercy or a denunciation | The citizen, drawn from their disposition archetype |
| **Court scandal** | Court | A citizen brings a rival's documented shame to the throne and asks what it is worth | The ambitious or cruel citizen; the rival is the target |
| **Rivalry** | Court | Two named citizens hate each other; one brings the feud to the throne | The aggrieved citizen; the other is the target |
| **Arena challenge** | Court | A champion calls the throne (or its heir or consort) onto the sand | The most seasoned fighter in the city (highest combat XP), or failing that a deterministic citizen |
| **Favour called** | Court | A citizen who once did the throne a service calls it in: a stipend or a prisoner's release | The citizen who is owed a favour (`owedFavors > 0`) |
| **Envoy's letter** | Nation | A foreign envoy writes after a graded arena card — gift, courtesy, complaint, condolence or demand | The attending envoy who felt the result most (Wave 25's foreign box) |

A nation will not repeat an unanswered tribute demand or an unanswered raid, a court with an alliance offer already pending does not send a second one, and a foreign war keeps a **four-cycle** silence between declarations. A citizen cannot petition again for **three cycles** after an answer, a feud between the same pair is not raised again for **three cycles**, only one scandal is live at a time and the same pair of names is not used again for **three cycles**, and no second arena challenge follows within **four cycles** of the last. The arena only calls a champion when the mob is hot: crowd fervour of at least **`40`**, or a win streak of at least **`2`**.

A foreign war is declared only against a pair whose standing has already fallen to **`-20`** or worse, and a border raid is likelier the more hostile powers exist — up to a **`60 %`** draw. A better-garrisoned culprit carries off more energy, because the energy lost to the raid is `12 + 6 × garrison`.

**Stage gates.** Nations do not speak to a mere citizen: the first nation dispatch appears at **`magistrate`**. Citizens may petition from **`citizen`** onward, and may bring a rival's scandal from the same stage, but no champion calls the throne onto the sand before **`magistrate`**. Nothing speaks during `vetting`.

| Dispatch | Earliest stage | Why |
| :--- | :--- | :--- |
| Citizen petition, court scandal, rivalry, favour called | `citizen` | The court exists before the war table does |
| Tribute demand, alliance offer, border raid, foreign war | `magistrate` | A nation bargains with a magistrate, not an aspirant |
| Arena challenge | `magistrate` | The sand opens with the Arena theater |

The stage is passed into the engine by the campaign step, never read from a persisted field, so a repaired or legacy save cannot smuggle an early dispatch into a late campaign.

### Alliance Offer (`alliance_offer`)

A neutral power that already half-trusts the throne proposes a pact. Eligibility is strict, in this order: the court's stance must be `neutral` (never hostile, never subjugated, never already `allied`), the pair standing with the throne must be **`20`** or better, the pair must not be at war with the Imperium, and no `alliance_offer` from that power may already be pending. The draw is per nation and rises with standing — `clamp(0.3 + standing / 200, 0.3, 0.75)` — so a court at the threshold asks in two eligible cycles out of five (`0.4`) and a devoted court in three quarters of them. The planner sits after the tribute demand and before the border raid, so the offer competes for the one nation dispatch a cycle allows.

The terms are one of three — a mutual defence pact, a tariff union, or a tribute arrangement — and they are flavour on the card, not a different gate.

| Answer | Price | What moves |
| :--- | :--- | :--- |
| **Accept the pact** | `200 DA` | the power turns `allied`, pair standing `+15`, Opposition `-3` |
| **Decline** | free | pair standing `-8`, that court's stability `-2`, stance unchanged |
| **Counter** | `120 DA` | pair standing `+8`, stance stays `neutral`, and a tribute demand from the same power is chained next cycle |

The chained demand is a real dispatch: no command can create one, so the nation planner materialises it on the next step and tags it with the countered offer's id as its `chainId`. It waits up to the dispatch TTL if the pending cap kept the planners quiet for a cycle, it is skipped when a chained follow-up already exists, when the court has since become `allied` or `subjugated` (the counter's premise has changed), or when a tribute demand from it is already pending. A lapsed offer is a refusal by silence: the pair loses `-5` standing, the stance never changes and no coin moves.

### Court Scandal (`npc_scandal`)

From `citizen` onward, a citizen whose disposition leans hard toward ambition or cruelty (ambition or cruelty at **`60`** or better) brings a rival's story to the throne. Two **distinct** living agents are chosen deterministically: the target must be genuinely vulnerable — affinity below **`30`**, or loyalty below **`60`** — and the same pair is not used again within **three cycles**. Only one story runs at a time: a pending scandal stops the planner opening another, though petitions, feuds and challenges still find their way in. `severity` is **`20–60`** from the pair's own seed and is printed on the card as the court's estimate of the shame.

| Answer | Price | What moves |
| :--- | :--- | :--- |
| **Expose the scandal** | free | Opposition `+4`, Ethical Score `+2`, the target's loyalty `-12`, the bond between the two `-10` |
| **Blackmail the subject** | free | `+80 DA`, `+4` Shadow, `+3` Imperial Suspicion, the target's loyalty `-8` |
| **Suppress the story** | free | the target's loyalty `+10`, the bond `+8`, Ethical Score `-2`, Opposition `+2` |

Silence stains both names. A lapsed scandal costs the accuser `2` loyalty and the target `2` more while they still stand, and it never touches the treasury.

### Favour Called (`favor_called`)

A citizen who once did the throne a service may call it in. Only an agent with **`owedFavors > 0`** can call, and the planner runs for characters from **`citizen`** onward: the ask is deterministic and is either a **stipend** from the treasury (`amountDinarii` = `clamp(40 + loyalty, 60, 140)` DA) or the **release of a prisoner** already in `campaign.prisoners` (the payload carries the named `targetId`). The agent's id is in the payload as `agentId`; every favour is a `character` dispatch and enters the Court inbox like a petition. A citizen with a favour already pending cannot call another, and after an answer the same citizen cannot call again for **three cycles**.

| Answer | Price | What moves |
| :--- | :--- | :--- |
| **Honour the favour** | the stipend amount (a release costs no coin) | `owedFavors −1`, affinity `+15`, loyalty `+8`; a release also removes the named prisoner from `campaign.prisoners` and adds Ethical Score `+3` |
| **Buy out the favour** | `amountDinarii` DA | `owedFavors −1`, affinity `+4`, Shadow `+2` |
| **Refuse the favour** | free | `owedFavors` stays, affinity `−10`, loyalty `−5` |

A release answer only succeeds while its prisoner still stands in `campaign.prisoners`: if the prisoner has vanished by the time the answer is given, the order finds nothing to act on and the consequence note says so. A lapsed favour costs affinity `−8` and loyalty `−4`, leaves the favour standing, and never touches the treasury.

### Envoy's Letter (`envoy_letter`)

Not every dispatch is planned in the cycle. After a **graded** `gladiator_games` card, one of the attending envoys (Wave 25, `arenaDiplomacy.ts`) writes to the throne: the letter is created by `applyArenaDiplomacy` in `src/game/arenaDiplomacy.ts`, sits in the Nations tab as a pending dispatch, and expires after **two cycles**. At most **one** envoy letter is pending at a time, and it counts against the same pending and live caps as every other dispatch: if the inbox is full, no letter is written.

The writer is the attending envoy who feels the result most — the **highest-standing** envoy after a triumph, win or brave loss, the **lowest-standing** envoy after a dull win or a disgrace. Its tone is the card's impression:

| Tone | Writer | The letter | Answers (three each) |
| :--- | :--- | :--- | :--- |
| **Triumph** | highest-standing envoy | a purple-lined gift | accept the homage (`+60 DA`, standing `+4`); demand more (`+100 DA`, standing `−5`); decline (`+1` standing) |
| **Win** | highest-standing envoy | a courteous note | accept courtesy (`+30 DA`, standing `+2`); press for more (`+50 DA`, standing `−4`); decline politely (`+1` standing) |
| **Dull win** | lowest-standing envoy | a complaint | promise a better card (`+2` standing); send a gift (`40 DA`, `+5` standing); dismiss the complaint (`−4` standing) |
| **Brave loss** | highest-standing envoy | condolences | accept courtesy (`+2` standing); ask for a loan (`+50 DA`, `−3` standing); decline with dignity (`+1` standing) |
| **Disgrace** | lowest-standing envoy | a demand for an accounting | appease (`80 DA`, `+4` standing); defy (`−3` standing, `+1` Dominance); shift blame (`−1` standing, `+1` Shadow) |

A costly answer is validated against the purse at resolution like any other reply; a refused answer leaves the campaign untouched. An unanswered letter lapses like any other dispatch and costs the pair **`−3` standing** beyond the ordinary drift — it never touches the treasury. The letter's effects are declared like every other reply and applied exactly once by the single resolver; the record moves to history when answered or lapsed.

---

## II. The response economy

Every dispatch carries **two to four answers**. Each answer shows its price and its headline effect before it is pressed, and an answer you cannot afford is disabled with the reason. The engine validates affordability again at resolution; the interface is a courtesy, not the check.

- **Cost is paid once.** A response's `requiresDinarii` is deducted at the moment of resolution, in the same write that applies its effects. A response whose effect also moves the purse (the arms sale, the appointed champion's purse) is the only other money in play; a refusal never costs coin.
- **Effects are applied once.** There is one resolver. It refuses a dispatch that is no longer `pending`, so a second click on the same card returns an error and the *unchanged* campaign. The dispatch's new status, its chosen answer and its consequences are written into the same object, so a crash cannot keep the effects and forget the status.
- **The answer is remembered.** Resolved and lapsed dispatches move to the drawer's history with a one-line consequence note: what the throne paid, what it lost, what the court now thinks.
- **An accepted challenge is not a free win.** "Enter the sand" only marks the challenge `accepted`; the bout is a real 3D *Gladiator Games* card launched by the interface as a **real-time, auto-fought arena show** (you watch; no AP and no turns — the card named on the docket labels the challenge, not a cinematic spectator bill). **The named challenger is on the sand:** the strongest living enemy is branded as the champion — `+20%` health, `+2` attack, `+1` armour, the `champion` tag — and the arena shows a Champion's Court banner naming the challenger, the target and the stake. If the throne accepts and never fights, the challenge lapses at its expiry and pays the **refuse tier** — crowd fervour `-10`, Imperial Suspicion `+4`, Dominance `-2`. A challenge that is actually fought settles on the body count: victory pays **`+2` Dominance** and **`+6` crowd fervour** (the champion gains **`+6` loyalty**), defeat costs **`-2` Dominance** and **`-4` crowd fervour** (the champion loses **`-4` loyalty**). The declared stake adds its own swing — **Purse** `+150 / -50 DA`, **Crowd's favour** `+8 / -6` fervour, **Honour** `+4 / -3` Dominance (win / loss) — tabulated in [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md); this guide owns only the dispatch.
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

**The arena writes back.** The **Ludus Magni — The Patron Season** does not keep a ledger of its own. A patron's favor moves the named citizen's **loyalty** or the **Imperium–nation pair standing**, and the Grand Munus moves the rival's home-nation standing and the linked citizen's loyalty — all through the same `applyWorldEffects` resolver and the same pair and bond ledgers this guide describes. The season seeds the ledgers first when they are empty, so the first arena write cannot suppress normal living-world seeding; no new dispatch kind is created. The season's own rules (stipulations, laurels, purses and favor) live in [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md) §IV.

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
- an alliance offer left to cool costs the pair `-5` standing — silence is a refusal, and no coin moves;
- a raid ignored costs the pair `-5` standing and a point of Dominance;
- a foreign war ignored costs the pair `-5` standing, `+2` Imperial Suspicion and a point of Dominance;
- a forgotten petition costs its petitioner `3` loyalty;
- a scandal left to rot costs the accuser `2` loyalty and the target `2` more while they stand;
- a feud left to fester costs the aggrieved citizen `3` loyalty and sours the bond by `8` more;
- a favour left unanswered costs its caller `4` loyalty and `8` affinity, leaves the favour standing and never touches the treasury;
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

- **A foreign war strands the lanes.** The declaration cuts every trade route touching either belligerent, and the block lasts while the war does. A silent throne severs every lane touching either court — the war's bill for both. Backing a side immediately reopens that side's other lanes and keeps the other's severed; the pair lane between the two belligerents stays severed either way, because at least one of them is always the unbacked side. Mediating, or the three-cycle auto-peace, clears the war flag and reopens everything. The War Table's route economy is the visible bill.
- **The world watches the sand.** Every graded arena card seats up to **3** foreign envoys (`arena-envoys` in the show HUD) and moves each attending court's pair standing by the card's impression — **Triumph** `+6` (victory, spectacle `>= 65`), **Win** `+3` (victory, `40–64`), **Dull win** `−1` (victory, `< 40`), **Brave loss** `−2` (defeat, `>= 40`) or **Disgrace** `−5` (defeat, `< 40`). The deltas go through the same living-world resolver and stay within `−100..100`; ungraded legacy outcomes never move the ledger. Full rules: [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md).
- **The envoys answer.** One attending envoy follows the card with an `envoy_letter` — a gift after a triumph, a complaint after a dull win, or a demand after a disgrace — with three priced answers and a two-cycle TTL. At most one letter is pending; silence costs the pair `−3` standing. See *Envoy's Letter* above.
- **A refused tribute leaves a bill, not a raid.** Standing with the power that was refused drops by `15`, a casus belli is attached to the pair, its court rattles by `-6` stability and Opposition rises by `3`. It does not turn a power hostile: raids come from powers that are already hostile, and their frequency grows with how many hostile powers exist — but a soured standing moves that power toward the front of the raid queue, where standing breaks ties between equal garrisons.
- **The same act hardens the ledger.** Paying a tribute buys `+12` standing, `+4` stability for the foreign court and `-1` Dominance; countering at half the sum buys `+4` standing and `+2` Shadow. A bribe is a position, not a settlement.
- **A countered offer comes back as a bill.** Swearing an alliance turns the court `allied` for `200 DA`, `+15` standing and `-3` Opposition; declining costs `-8` standing and `-2` stability in that court; countering for `120 DA` buys `+8` standing and leaves the stance neutral — and the same power returns **next cycle** with a tribute demand chained to the countered offer by `chainId`. The chain is a real dispatch, so the ledger, the lapse rule and the caps all apply to it unchanged.
- **A scandal marks whoever touched it.** Exposing it lifts Opposition `+4` and Ethical Score `+2`, wrecks the target's loyalty by `12` and the bond by `10`; blackmailing the subject pays `80 DA` with `+4` Shadow and `+3` Imperial Suspicion and costs the target `8` loyalty; suppressing it buys `10` loyalty and `8` bond for `-2` Ethical Score and `+2` Opposition. Silence costs both names `2` loyalty each.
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
| Nation planners (tribute, alliance offer, raid, foreign war) and relation drift | `src/game/livingWorld/nationAgency.ts` |
| Court planners (petition, scandal, rivalry, challenge) and bond drift | `src/game/livingWorld/characterAgency.ts` |
| The dispatch drawer, its tabs, answers and history | `src/components/WorldDispatchInbox.tsx` |
| The arena bout a challenge opens | `src/components/CombatArena3D.tsx`, [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md) |
| The Ludus Magni season that writes back to the same ledgers | `src/game/arenaSeason.ts`, [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md) |
| Council, audience and the War Table that read the same ledgers | [`doctrine/gameplay-complete-guide.md`](gameplay-complete-guide.md) §III & §VIII |
| Household and court presence | [`doctrine/family-relationships.md`](family-relationships.md) |
| The moral registers these answers are written into | [`doctrine/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md) |
| Unit verification suites | `src/game/livingWorldModel.test.ts`, `src/game/livingWorldNations.test.ts`, `src/game/livingWorldCharacters.test.ts`, `src/game/livingWorldSave.test.ts`, `src/game/arenaSeason.test.ts`, `src/game/arenaSeasonIntegration.test.ts` |

- See also: [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`doctrine/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`doctrine/family-relationships.md`](family-relationships.md), [`doctrine/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`doctrine/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)
