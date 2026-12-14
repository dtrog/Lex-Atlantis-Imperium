/**
 * Machine-readable doc ↔ engine parity registry.
 *
 * `docParityRegistry.test.ts` walks this list: every entry names one volatile
 * tuple, the doc that repeats it, and the engine owner the test verifies. Add a
 * row here whenever a mechanic's numbers are duplicated into a guide.
 */
export interface DocParityEntry {
  /** Stable test id. */
  id: string;
  /** Repo-relative guide path. */
  doc: string;
  /** Patterns the guide must contain. */
  patterns?: RegExp[];
  /** Literal strings the guide must contain (for prose with punctuation). */
  includes?: string[];
  /** Engine file that owns the numbers. */
  owner: string;
  /** Why the tuple is pinned. */
  note: string;
}

export const DOC_PARITY_REGISTRY: DocParityEntry[] = [
  {
    id: 'office-dossier-matrix',
    doc: 'docs/gameplay-complete-guide.md',
    patterns: [/### The 22-Office Dossier Matrix/],
    includes: ['Civis Aspirans'],
    owner: 'src/game/polityEngine.ts',
    note: 'Every doctrinal office appears in the dossier matrix, including Rank 0 Aspirans.',
  },
  {
    id: 'office-operations-definition',
    doc: 'docs/gameplay-complete-guide.md',
    includes: ['**Operations** means `siegesWon + regulatorsAssassinated + schemesExecuted`'],
    owner: 'src/game/polityEngine.ts',
    note: 'The office "Operations" requirement is defined once and matches the eligibility inputs.',
  },
  {
    id: 'combat-cover-flanking',
    doc: 'docs/zersetzung-and-propaganda.md',
    patterns: [
      /incoming damage when struck from distance > 1 \(not ranged-only\)/,
      /any living same-faction ally adjacent to the target/,
    ],
    owner: 'src/game/combatEngine.ts',
    note: 'Cover is distance-based, not ranged-only; flanking is any living same-faction ally.',
  },
  {
    id: 'arena-skill-point-cadence',
    doc: 'docs/arena-breeding-gambling.md',
    patterns: [/pre-win `gladiatorWins` counter is even/],
    owner: 'src/game/strategyEngine.ts',
    note: 'The Skill Point lands on wins 1, 3, 5 (pre-win counter even), not every even-numbered win.',
  },
  {
    id: 'arena-monstrum-card',
    doc: 'docs/arena-breeding-gambling.md',
    includes: ['***Ludi Monstrorum* (purse 180 DA):**', 'chimeric arena horror'],
    owner: 'src/game/combatEngine.ts',
    note: 'The Ludi Monstrorum card exists, pays 180 DA, and fields the chimeric horror.',
  },
  {
    id: 'arena-wager-limits-and-spectacle-floor',
    doc: 'docs/arena-breeding-gambling.md',
    patterns: [
      /clamp\(0\.80 \+ 0\.70 × ratio, 1\.40, 3\.50\)/,
      /clamp\(1\.60 \+ 0\.15 × \(livingEnemies − 1\) \+ 0\.45 × elite, 1\.60, 2\.40\)/,
    ],
    includes: [
      'from **`25`** to **`500`**',
      '**`25%`**',
      '`spectacle >= 65`',
      '`round(stake × locked odds)`',
    ],
    owner: 'src/game/arenaWager.ts',
    note: 'The purse takes 25-500 DA, never more than a quarter of the treasury; win odds clamp to 1.40-3.50, spectacle odds to 1.60-2.40, the spectacle market pays only on a graded 65+, and the payout is round(stake × locked odds).',
  },
  {
    id: 'slave-appraisal-rounding',
    doc: 'docs/servitude-and-the-slaver.md',
    patterns: [/60 \+ round\(workRate \/ 5\) \+ round\(health \/ 5\)/],
    owner: 'src/game/slaveEconomyEngine.ts',
    note: 'Appraisal rounds each term before summing: 43 workRate / 88 health = 87 DA.',
  },
  {
    id: 'pragmatic-tithe-rate',
    doc: 'docs/feature-overview-good-and-evil.md',
    patterns: [/round\(0\.4 × DA\)/],
    owner: 'src/game/titheEngine.ts',
    note: 'The Pragmatic Tithe rate is 0.4 Ethical Score per DA.',
  },
  {
    id: 'divus-cost-ladder',
    doc: 'docs/eugenics-doctrine.md',
    patterns: [
      /`500 DA`/,
      /`1,000 DA` \+ `120 Aether Cores`/,
      /`3,000 DA` \+ `200 Aether Cores`/,
    ],
    owner: 'src/game/religionEngine.ts',
    note: 'Creed, Deification and Divus costs match religionEngine.',
  },
  {
    id: 'tribute-and-garrison-upkeep',
    doc: 'docs/finance-engine.md',
    patterns: [/`40 DA`/, /`25 DA`/],
    owner: 'src/game/financeEngine.ts',
    note: 'Tribute per subjugation is 40 DA; garrison upkeep per occupation is 25 DA.',
  },
  {
    id: 'chronicle-taxonomy',
    doc: 'docs/lore-doctrine-and-culture.md',
    includes: [
      'five seeded doctrine chronicles drawn from `NEW_CODEX_STORIES`',
      'eleven canonical chronicles',
    ],
    owner: 'src/game/culturaeEngine.ts',
    note: 'Eleven canonical profiles plus five seeded doctrine chronicles; five vignettes are folded, not duplicated.',
  },
  {
    id: 'beast-interrogation-debt',
    doc: 'docs/feature-overview-good-and-evil.md',
    includes: ['Four wired acts', '`beastInterrogation`'],
    owner: 'src/game/tortureEngine.ts',
    note: 'Beast-assisted interrogation deposits a deferred Atrocity Debt.',
  },
  {
    id: 'swarm-agenda-alias-and-cap',
    doc: 'docs/ai-architecture-multi-llm-and-testing.md',
    includes: ['`{ agenda, agents }`', 'capped at `5`'],
    owner: 'server.ts',
    note: 'The swarm endpoint accepts agenda (directive alias) and serves all five members.',
  },
  {
    id: 'peststurm-arena-fervor',
    doc: 'docs/finance-engine.md',
    includes: ['`+6` Arena Fervor'],
    owner: 'src/game/psychwarEngine.ts',
    note: "Peststurm's row carries its +6 Arena Fervor.",
  },
  {
    id: 'cloned-beast-resale-cap',
    doc: 'docs/pets-and-beasts.md',
    includes: ['resells for at most **`200 DA`**', 'no foreign court will trade for it'],
    owner: 'src/game/beastLabEngine.ts',
    note: 'Cloned war-stock resells for at most 200 DA and cannot be traded; a clone of a clone keeps the founding id.',
  },
  {
    id: 'markus-chancery-due',
    doc: 'docs/gameplay-complete-guide.md',
    includes: [
      'Each cycle the ledger rises by **`+3`**',
      'collects **`40 DA`**',
      'adds **`+5` Imperial Suspicion**',
      'At **`100`** he purges',
    ],
    owner: 'src/game/markusLedger.ts',
    note: "The Chancery's Due: rent +3/cycle, levy at 60 (40 DA, +5 suspicion, settles 40), purge at 100 (agent, +10 suspicion, -5 dominance, settles 60).",
  },
  {
    id: 'census-tributum-and-classes',
    doc: 'docs/finance-engine.md',
    includes: [
      '`5%` of the declared valuation',
      '`15 DA` *capitis* poll',
      '`400 / 1,000 / 2,000 / 4,000 / 8,000 DA`',
    ],
    owner: 'src/game/financeEngine.ts',
    note: 'The census tributum is 5% of the declared sum, uncapped; class 0 pays the 15 DA capitis poll; the ladder is the Chancery threshold array.',
  },
  {
    id: 'census-office-class-gates',
    doc: 'docs/gameplay-complete-guide.md',
    includes: [
      '**5 cycles**',
      'fourth-class valuation',
      'third-class valuation',
      'second-class valuation',
      'one cycle later',
      '`200 DA`',
      '+8 suspicion',
    ],
    owner: 'src/game/censusEngine.ts',
    note: 'Ranks 4-5 need class 2, rank 6 class 3, rank 7 class 4; the audit lands one cycle later with a fine capped at 200 DA and +8 suspicion.',
  },
  {
    id: 'damnatio-cost-and-exposure',
    doc: 'docs/gameplay-complete-guide.md',
    includes: ['`150 DA`', '`25`', '`4` cycles', '`70` State Control'],
    owner: 'src/game/damnatioEngine.ts',
    note: 'Damnatio costs 150 DA, removes 25 influence and surfaces 4 cycles later unless State Control was at least 70 at the strike.',
  },
  {
    id: 'http-admission-limits',
    doc: 'docs/ai-architecture-multi-llm-and-testing.md',
    includes: [
      '`60` requests per minute',
      '`12` requests per minute',
      'RateLimit-Remaining',
      'LLM_CONFIG_LOOPBACK_ONLY',
    ],
    owner: 'src/game/httpRateLimit.ts',
    note: 'The general tier admits 60/min, the LLM tier 12/min; every /api response carries RateLimit-* headers and POST /api/llm-config is loopback-only.',
  },
  {
    id: 'living-world-container-limits',
    doc: 'docs/living-world-dispatches.md',
    includes: [
      '| Unanswered dispatches that stop the planners | `3` |',
      '| Live dispatches (`pending` + `accepted`) | `8` |',
      '| Consequence records kept, newest first | `20` |',
      '| Cycles before an unanswered dispatch lapses | `2` |',
      '| Dispatches created per cycle (one nation, one character) | `2` |',
      '| Relation pairs | `64` |',
      '| Character bonds | `32` |',
    ],
    owner: 'src/game/livingWorld/model.ts',
    note: '`WORLD_LIMITS` bounds the container: 3 unanswered stops the planners, 8 live, 20 history, a 2-cycle expiry, one nation + one character dispatch a cycle, 64 relations, 32 bonds. `DOCUMENTATION.md` §IV restates the same size from the owner guide.',
  },
  {
    id: 'living-world-stage-gates',
    doc: 'docs/living-world-dispatches.md',
    includes: [
      'the first nation dispatch appears at **`magistrate`**',
      'Citizens may petition from **`citizen`** onward',
      'Nothing speaks during `vetting`',
    ],
    owner: 'src/game/livingWorld/model.ts',
    note: 'The stage ladder is `WORLD_STAGE_RANK` in the model; the planners enforce it: nations and arena challenges from magistrate, petitions and feuds from citizen, nothing at vetting.',
  },
  {
    id: 'alliance-offer-costs',
    doc: 'docs/living-world-dispatches.md',
    patterns: [/clamp\(0\.3 \+ standing \/ 200, 0\.3, 0\.75\)/],
    includes: [
      '`200 DA`',
      'pair standing `+15`',
      'Opposition `-3`',
      '`120 DA`',
      'pair standing `-8`',
      '`-5` standing',
    ],
    owner: 'src/game/livingWorld/nationAgency.ts',
    note: 'Swearing the pact costs 200 DA (allied, +15 standing, -3 Opposition); countering costs 120 DA (+8 standing, stance neutral, a tribute demand chained next cycle); declining costs -8 standing and -2 court stability; a lapsed offer costs -5 standing. The ladder draws the offer at 30-75% by standing.',
  },
  {
    id: 'arena-crowd-demand',
    doc: 'docs/arena-breeding-gambling.md',
    includes: [
      '| **First Blood** (`first_blood`) | an early kill | `enemiesDefeated ≥ 1` and `turn ≤ 3` |',
      "| **The Butcher's Toll** (`butcher`) | a body count | `enemiesDefeated ≥ 2` |",
      '| **Give Them a Show** (`showman`) | elemental spectacle | `combosTriggered ≥ 1` |',
      '| **Loose the Beast** (`beast`) | teeth, not steel | any unit id starts with `beast_unleashed_`',
      "| **Swift Doom** (`swift_doom`) | a fast finish | `phase === 'victory'` and `turn ≤ 5` |",
      '**`30–80 DA`**',
      '**`6–12` crowd fervor**',
      '**`2–4` arena fame**',
      '**`4–8` boredom**',
      'pays its dinarii/fervor/fame once at settlement',
    ],
    owner: 'src/game/crowdDemand.ts',
    note: 'The five demands, their terminal-state conditions, the 30-80 DA / 6-12 fervor / 2-4 fame reward bands and the 4-8 failure boredom; a met demand pays once at settlement, a failed one adds boredom and no coin.',
  },
  {
    id: 'arena-title-ladder',
    doc: 'docs/arena-breeding-gambling.md',
    includes: [
      '| **Sand-Rookie** | the start — everything below the next rung |',
      "| **Crowd's Darling** | `20` arena fame **or** `3` wins |",
      '| **Champion of the Sands** | `40` arena fame **or** a `3`-bout win streak |',
      '| **Pride of the Amphitheatre** | `65` arena fame |',
      '| **Legend of Atlantis** | `85` arena fame **and** `10` wins |',
      'capped at **six**',
      "Next: Crowd's Darling — 20 arena fame or 3 wins.",
    ],
    owner: 'src/game/arenaCareer.ts',
    note: "The five-rung title ladder (20/40/65/85 arena fame, 3 wins, a 3-bout streak and 10 wins), the six-bout newest-first ledger cap and the sample next-milestone line match arenaCareer; the ledger row is appended once per settled arena card.",
  },
  {
    id: 'champion-court-stakes',
    doc: 'docs/arena-breeding-gambling.md',
    includes: [
      '`+20%` health, `+2` attack, `+1` armour',
      '| **Purse** | `+150 DA` | `−50 DA` (dinarii never below `0`) |',
      "| **Crowd's favour** | `+8` fervor | `−6` fervor |",
      '| **Honour** | `+4` Dominance | `−3` Dominance |',
      "Champion's Court banner",
    ],
    owner: 'src/game/championCourt.ts',
    note: "Champion's Court: the strongest enemy is branded as the named challenger (+20% health, +2 attack, +1 armour, champion tag) and the declared stake adds purse +150/-50 DA, crowd favour +8/-6 fervor, or honour +4/-3 Dominance on top of the base challenge settlement.",
  },
];
