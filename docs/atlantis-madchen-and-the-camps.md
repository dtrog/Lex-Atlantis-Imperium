# The Atlantis Mädchen & the Training Camps

> **Codex Classification:** Volumen XIV — *Anima Imperii* · §2.10 *Memoranda on Asymmetric Personnel* · The Mädchen Camps
> **Principium:** *"Innocentia pro lorica."* — §2.10 *(Innocence is armor; the enemy who underestimates her is already dead.)*
> **Archival Seal:** *Kept by the Chancery of Markus Vellus, Magister Umbrae (§2.10), for the camps, the tournament circuits and the front line*

![The Mercenaries & the Atlantis Mädchen — Deceptive Innocence Above Rain-Slicked Neo-Roma](../src/assets/images/lore_mercenaries_atlantis_madchen.jpg)

> *Markus Vellus:* “A towering murmillo announces his lethality from forty paces; every fool raises his guard. Send a poised young girl of noble posture, and the enemy’s own instincts disarm him before the first stroke. This is the whole doctrine of the Atlantis Mädchen — and the camps that forge them. Send your daughter the moment she shows promise. The sand does not wait for a girl to grow up.”

---

## I. The Elite of Atlantis

The **Atlantis Mädchen** are the finest blades the Imperium produces: girls recruited from patrician houses, orphan *scholae*, and the earliest arena brackets, and drilled from childhood inside the live tournament circuits. By the time a foreign power would still call them children, they are hardened veterans of border suppressions and diplomatic ambushes — **veterans before puberty**.

Their weapon is not weight or reach. It is **deceptive innocence**: the enemy who sees a child lowers his guard for a fatal half-second, and she fights with a detachment that turns that underestimation into imperial spectacle.

## II. Potential — the Test of Grit

Not every daughter is Mädchen material. The camps admit only girls — and only those of sufficient **grit**:

- **Grit** = `might + agility + resilience`.
- A girl with **grit ≥ 14** clears the standard. Below it, the camps turn her away.
- The Mädchen are **girls only**; boys are not admitted, however gifted.

A girl of promise is flagged at once: *send her to the training camps.*

| Grit | Verdict |
| :--- | :--- |
| **≥ 14** | Clears the standard — *send her at once* |
| **< 14** | Beneath the Mädchen standard — refused |

## III. The Camps — Drilling the Blade

Enrolment (`enrollInMadchen`) sends a girl of promise to the camps. Each global cycle, `stepMadchenTraining` drills her:

| Cycle | Effect |
| :--- | :--- |
| 1 | **+1 Combat Level** — footwork, blade economy, crowd timing |
| 2 | **+1 Combat Level** |
| 3 | **+1 Combat Level** |
| 4 | **+1 Combat Level** and **graduation** |

Combat Level is capped at **6**. A girl enrolled young — before she has learned to weep — will graduate a veteran while her peers are still learning rhetoric.

![The Atlantis Mädchen — Tournament Cadre on the Arena Sand](../src/assets/images/lore_atlantis_madchen_arena.jpg)

## IV. Graduation — the Elite Blade

A graduated Mädchen is no longer a child but an instrument:

- **+8 fighting power** — the camps’ edge.
- **8% lethality** (against the ordinary professional’s **15%**) — innocence as armor; the elite survive.
- **+30 DA and +5 glory** on every victory in the arena and on the frontier.

She may then take up the gladiator’s or the mercenary’s trade, or be sent straight to the sand (see [`docs/mercenary-and-gladiator.md`](mercenary-and-gladiator.md)).

## V. Sending Your Girls

The sovereign commands the camps from the **Professions of Blood** panel (Polity):

1. A daughter with **potential** shows **“Send {name} to the Atlantis Mädchen.”**
2. Enrol her; the panel shows the **camp countdown** (`Atlantis Mädchen camp 2/4`).
3. On graduation the panel reads **“Atlantis Mädchen · elite”** — she is ready for the arena or the frontier.

Send her **immediately**, if she has potential. A girl who waits grows into a woman the sand no longer underestimates — and the Mädchen’s whole doctrine is built on being underestimated.

![The Atlantis Mädchen — Frontier Vanguard Overlooking Neo-Roma](../src/assets/images/lore_atlantis_madchen_vanguard.jpg)

## VI. Doctrine Notes

- §2.10 *Concilium Umbrae* — the camps answer to the Shadow Chancery, not the public Circus.
- §0.5 *Lex Suprematia Imperatoris* — the sovereign may command any daughter to the camps; no scaffold forbids it.
- §A.1 *Valor Per Servitium* — the Mädchen’s service is priced in coin and glory like any blade’s.
