# The Tournament Circuit & the Ludi Cursus

This guide covers the two blood-sport mini-games of the Imperium and the economy
of vice that surrounds them.

## 1. The Fighting Circuit

The Amphitheatrum runs a 4-fighter bracket across the beast, hybrid, child,
spouse, slave, monstrosity and lethal cards. Each card has an entry fee, a purse,
a spectacle rating and an Imperator demand. The player can arm fighters with
arena weapons, equip humiliation gear, and enter the ring alone or with a retinue.

- **Tournament flow**: choose a card and fighter, pay the entry, then resolve the
  rounds or skip to the end. Every round is deterministic and produces a combat
  log, a prize and a crowd reaction.
- **Spectacle and cruelty**: gear, mutations, humiliation and lethal outcomes feed
  the spectacle score. The Imperator's mood (sadistic / benevolent / pragmatic)
  changes which cards and behaviours are rewarded.
- **Fighting bets**: the tournament screen exposes a wager on your fighter; and
  while the bracket runs you can place **win** or **spectacle** side bets on any
  fighter. Odds derive from bracket power; bets settle when the card closes.
- **Crowd boredom and streaks**: safe, low-spectacle cards raise the mob's
  boredom and cut the next purse; a win streak raises it. High spectacle resets
  the mob's patience.

## 2. The Ludi Cursus (Beast & Household Race)

Five racers, five lanes, one finish. The player can enter any tamed beast,
cross-bred hybrid, heir, spouse or slave.

### 2.1 Entrants and breeding

Each entrant has **speed**, **stamina**, **comedy**, **humiliation**, **hunger**
and **fatness**, derived from breeding, mutations, training, fear and condition.

- **Mutations change both look and performance**: radioactive stock glows and is
  faster but tires; genetic stock is larger and stronger; cross-bred and
  sentient hybrids gain horns and a mane; inbred stock is smaller, unlucky and
  funny; blights desaturate the coat and cost speed; monstrous generation grows
  the rig and adds red eyes.
- **Heirs** run on agility, tutoring and fear (a crying heir sprints early, then
  fades). **Spouses** run on agility and grievance (a fearful consort runs faster
  but has less stamina). **Slaves** run on agility and health, and their rations
  matter: the starving sprint early then collapse, the overfed are slow — and
  hilarious.
- **Beasts** also trade armour for speed: barding slows them but extends their
  stamina.

### 2.2 Gambling

- **Wager** on your own racer at the start; the purse and placement bonus pay out
  on the official finish.
- **Side bets** can be placed while the race runs: win, place, spectacle,
  last place (most humiliated) and first blood (first racer dragged out).
- **Odds** are derived from the field's speed, humiliation, comedy and active
  hazards; live odds move as the player doses, sabotages or looses hazards.
- **Purse and spectacle**: finishing place, crowd laughter, humiliation and the
  carnage of hazards all add to the prize and the Imperator's score.

### 2.3 Doping and alcohol

- **Alcohol** (+speed, −stamina, +comedy, +humiliation) is bought from the tavern;
  it raises the racer's alcoholism.
- **Soma / Nectar / Dust** are drawn from the vice supply. They boost speed or
  comedy but add addiction and a heavy stamina cost, and are gated by the vice
  economy (labs, dealers, supply).
- **Doses stack.** Repeated dosing raises overdose risk; a hot dose can make the
  racer collapse frothing on the sand. A racer carrying withdrawal into the race
  fades badly in the last segments unless dosed again.
- **Treatment** and withdrawal are handled by the tavern and vice systems.

### 2.4 Sabotage

While the race is running, a rival can be sabotaged with:

- **Chemicals** — large speed and stamina loss, high suspicion.
- **Alcohol** — smaller loss, big comedy and humiliation.
- **The comfort district** — distraction and public shame; only when the district
  is open (comfortDistrict or dealers > 0).

Sabotaging your own racer is rejected.

### 2.5 Hazards

Hazards are loosed from the race overlay. Each one chases the pack, adds fear
speed and produces a comedy beat:

- **Starving Hellhound** — chews the slowest.
- **Mauling Beast** — fewer bites to drag a racer out.
- **Breeding Beast** — catches the back-marker; huge comedy and humiliation.
- **Angry Spouse** — storms the track and targets the consort.
- **Ravens** — peck the leader; distraction more than danger.
- **Cannibals** — chase the slowest; the slowest does not finish.

Every hazard adds ethics/suspicion cost and feeds the Imperator's score.
Each hazard has its own 3D actor: a gaunt hound, a maned lion, a horned
cross-breed, a furious spouse, a raven flock and a pack of raiders. The live
commentary names the hazard and the racer it is working on.

### 2.6 The player on the track

The race overlay exposes interventions against any racer:

- **Aid, Nourish, Motivate** — speed/stamina and ethics; mercy pleases a
  benevolent Imperator and bores a sadistic one.
- **Beat, Humiliate** — fear-speed, comedy and shame at an ethics cost.
- **Enter Track** — the sovereign steps onto the sand for a burst of speed.
- **Decapitate / Familicide** — remove a racer or the whole line, with deeds,
  suspicion and massive spectacle.
- **Dose / Sabotage** — the vice-and-gambling layer above.

### 2.7 The Imperator and the crowd

The race begins with the Imperator's mood recorded. A live commentary line names
the crowd's reaction and the throne's mood. At the finish the Imperator's score
combines placement, spectacle, cruelty, mercy and hazards; the result overlay
shows the official finish, prize, bets, and the Imperator's reaction. Racers
removed by decapitation, familicide or overdose leave a one-line eulogy in the
result overlay, and every race/tournament nudges the persistent **Arena favour**
track shown in the Throne panel.

## 3. Circuit records and code map

- Race record: races held/won, spectacle high, crowd fervour, humiliations,
  familicides, win streak and crowd boredom persist on the campaign.
- **Racing engine**: `src/game/raceEngine.ts`
- **3D track**: `src/components/raceStage.ts`, `src/components/RaceTrack3D.tsx`
- **Fighting engine**: `src/game/arenaTournamentEngine.ts`,
  `src/game/arenaCircuitEngine.ts`
- **Fighting 3D**: `src/components/ArenaTournament3D.tsx`,
  `src/components/BeastArenaBout3D.tsx`, `src/components/arenaStage.ts`
- **Vice/alcohol**: `src/game/viceEngine.ts`, `src/game/tavernEngine.ts`
- **Phenotype**: `src/game/beastLabEngine.ts` (`beastAppearance`),
  `src/components/scene3d/rigFactory.ts`

## 4. Design rules

- All content is fictional satire; hazards and violence are abstract VFX, not
  gore. The comfort district is an economic/mood abstraction only.
- Races and tournaments are one-shot launches from the Polity arena tab; they do
  not run on a hidden schedule.
- Every race and tournament function is deterministic and save-safe.
