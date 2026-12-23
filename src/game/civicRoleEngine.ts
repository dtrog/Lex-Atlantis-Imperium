/**
 * Civic Role duty engine — role-based open-world gameplay for the walkable
 * civic quarter.
 *
 * Seven civic roles (Citizen, Vetting Agent, Legifer, Archivist, Envoy, Warden,
 * Steward) each own three short authored duty scenes. The player's current
 * doctrinal office resolves to exactly one role; only that role's duties can be
 * performed. Each duty is once per campaign cycle, gated by role rank
 * (XP thresholds are role-only, never a separate progression tree), and each
 * of its two choices moves local trust and role XP plus at most a light,
 * bounded campaign effect.
 *
 * This module is pure, deterministic TypeScript: no React, DOM, randomness or
 * wall-clock reads. Player actions never mutate the input campaign; failures
 * return the unchanged state reference with a readable reason.
 *
 * Design guardrails (see .agents/skills/lex-civic-role-design): the city
 * quarter is the stage for civic duties. Duties stay local and non-conquest:
 * no world map, foreign attack, invasion, raids or sieges as a duty. Foreign
 * campaigns belong to the separate War Table at Magistrate+; the Envoy's
 * foreign correspondence inside a duty is scholarly and cultural exchange.
 */
import type {
  CampaignState,
  CivicRoleId,
  CivicRoleState,
  DoctrinalOfficeId,
  PolityChronicleEntry,
} from './types';

// ---------------------------------------------------------------------------
// Public types (frozen contract — also depended on by CivicRolePanel / Lead)
// ---------------------------------------------------------------------------

export interface CivicRoleEffect {
  xp?: number;
  trust?: number;
  dinarii?: number;
  ethicalScore?: number;
  dominance?: number;
}

export interface CivicDutyChoice {
  id: string;
  label: string;
  /** Authored one-liner that states the trade-off and the numeric consequence. */
  detail: string;
  /** The narrative consequence; also used for `lastResult.text`, the chronicle body and the result message. */
  outcome: string;
  effects: CivicRoleEffect;
}

export interface CivicDutyDef {
  /** Stable kebab-case id. */
  id: string;
  roleId: CivicRoleId;
  title: string;
  /** Verb from this role's own, non-overlapping verb set. */
  verb: string;
  /** One-line statement of what the duty asks. */
  description: string;
  /** 1–2 sentence mini-scenario shown at the duty post. */
  scene: string;
  postIndex: 0 | 1 | 2;
  /** Minimum role rank required (1..5). The third duty of each role is rank 2. */
  minRank: number;
  choices: CivicDutyChoice[];
}

export interface CivicRoleDef {
  id: CivicRoleId;
  name: string;
  /** Latin flourish for the role's posting. */
  latin: string;
  /** The role's signature verb (distinct across all seven roles). */
  verb: string;
  summary: string;
  /** Unique accent hex colour for the role's panel. */
  accent: string;
  duties: CivicDutyDef[];
}

/** Return shape of `civicRoleProgress`. */
export interface CivicRoleProgress {
  role: CivicRoleDef;
  xp: number;
  rank: number;
  /** XP earned since the current rank's floor (`xp − CIVIC_ROLE_RANK_XP[rank − 1]`). */
  xpIntoRank: number;
  /** Width of the current rank band (threshold[rank] − threshold[rank−1]); null at rank V. */
  xpForNextRank: number | null;
  trust: number;
}

/** Return shape of `civicDutyAvailability`. */
export interface CivicDutyAvailabilityResult {
  available: boolean;
  /** Empty string iff available; otherwise the readable refusal reason. */
  reason: string;
  duty?: CivicDutyDef;
}

/** One row of `civicDutyChoicesAvailable`. */
export interface CivicDutyChoiceAvailability {
  choice: CivicDutyChoice;
  /** False when the duty itself is unavailable OR a negative dinarii cost would overdraw the purse. */
  affordable: boolean;
  /** Empty string iff affordable; otherwise the readable refusal reason (same wording as `performCivicRoleDuty`). */
  reason: string;
}

/** One row of `civicRoleDuties`. */
export interface CivicRoleDutyView {
  duty: CivicDutyDef;
  /** Position in the current role's posting order (0, 1, 2 — equals duty.postIndex). */
  index: number;
  completedThisCycle: boolean;
  /** True when the role's rank is below the duty's minRank (rank lock only — not the cycle lock). */
  locked: boolean;
  /** Empty string iff the duty can be performed now; otherwise the readable refusal reason. */
  reason: string;
}

/** Return shape of `performCivicRoleDuty`. */
export interface CivicDutyPerformResult {
  ok: boolean;
  state: CampaignState;
  message: string;
  xpGained: number;
  trustGained: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const CIVIC_ROLE_IDS: readonly CivicRoleId[] = [
  'citizen',
  'vetting_agent',
  'legifer',
  'archivist',
  'envoy',
  'warden',
  'steward',
];

/** Role rank XP thresholds for ranks I..V. */
export const CIVIC_ROLE_RANK_XP: readonly number[] = [0, 30, 70, 120, 180];

export const CIVIC_ROLE_RANK_LABELS: readonly string[] = ['I', 'II', 'III', 'IV', 'V'];

export const CIVIC_ROLE_MIN_XP = 0;
export const CIVIC_ROLE_MAX_XP = 999999;
export const CIVIC_ROLE_MIN_TRUST = 0;
export const CIVIC_ROLE_MAX_TRUST = 100;
export const CIVIC_ROLE_DEFAULT_TRUST = 40;
export const CIVIC_ROLE_MIN_ETHICAL = -100;
export const CIVIC_ROLE_MAX_ETHICAL = 100;
export const CIVIC_ROLE_MIN_DOMINANCE = 0;
export const CIVIC_ROLE_MAX_DOMINANCE = 100;

// ---------------------------------------------------------------------------
// Role & duty content
// ---------------------------------------------------------------------------

export const CIVIC_ROLES: CivicRoleDef[] = [
  // -------------------------------------------------------------------------
  // 1. CITIZEN — the everyday civic round (help / attend / greet)
  // -------------------------------------------------------------------------
  {
    id: 'citizen',
    name: 'Citizen',
    latin: 'Civis Atlantis',
    verb: 'help',
    summary:
      'The everyday civic round: a bucket, a borrowed ladder, a lit lamp. The quarter remembers who showed up.',
    accent: '#5eead4',
    duties: [
      {
        id: 'citizen-water-rota',
        roleId: 'citizen',
        title: 'The Water Rota',
        verb: 'help',
        description: 'Carry your share of the morning water up the tenement stairs.',
        scene:
          'The upper tenement’s cistern tap coughs at dawn. The rota sheet names you for the third bucket, and the stairwell is already filling with empty jugs.',
        postIndex: 0,
        minRank: 1,
        choices: [
          {
            id: 'carry-the-third-bucket',
            label: 'Carry the third bucket',
            detail:
              'Climb the stairs yourself and fill the old widow’s jug last. (+16 XP, +6 trust, +1 ethical)',
            outcome:
              'You haul the third bucket up seven flights and leave it outside the widow’s door. By noon the whole stairwell knows your name.',
            effects: { xp: 16, trust: 6, ethicalScore: 1 },
          },
          {
            id: 'sell-your-turn',
            label: 'Sell your turn to a water broker',
            detail: 'Let a broker’s boy haul the buckets and pocket the fee. (+10 XP, -5 trust, +6 DA)',
            outcome:
              'The broker’s boy does the climbing; your purse is six DA heavier and your neighbors’ looks are colder.',
            effects: { xp: 10, trust: -5, dinarii: 6 },
          },
        ],
      },
      {
        id: 'citizen-tenement-repairs',
        roleId: 'citizen',
        title: 'The Leaking Landing',
        verb: 'attend',
        description: 'Attend the tenement repair and help make the third-floor landing weathertight again.',
        scene:
          'The third-floor landing has rained indoors since the last storm. A tarp, a pot of pitch, and a stack of rotted boards wait beside the communal tools.',
        postIndex: 1,
        minRank: 1,
        choices: [
          {
            id: 'patch-and-pitch',
            label: 'Patch the landing with pitch and scrap board',
            detail: 'Give your evening to the repair and chip in for pitch. (+18 XP, +7 trust, -3 DA, +1 ethical)',
            outcome:
              'You spread pitch until your knuckles shine, and the landing holds through the next cloudburst.',
            effects: { xp: 18, trust: 7, dinarii: -3, ethicalScore: 1 },
          },
          {
            id: 'lend-tools-for-credit',
            label: 'Lend your tools — for a name on the ledger',
            detail: 'Your ladder earns you a cut of the repair fund. (+10 XP, -3 trust, +5 DA)',
            outcome:
              'The ladder goes up and the coins come down; the tenants notice whose name sits on the repair fund.',
            effects: { xp: 10, trust: -3, dinarii: 5 },
          },
        ],
      },
      {
        id: 'citizen-night-market-lamps',
        roleId: 'citizen',
        title: 'Lamps Over the Night Market',
        verb: 'greet',
        description: 'Help relight the night market so the late stalls and their customers are not left in the dark.',
        scene:
          'The night market opens at dusk, but half its lantern posts are dark. The stallholders are counting coins; the alley is counting shadows.',
        postIndex: 2,
        minRank: 2,
        choices: [
          {
            id: 'relight-the-lanterns',
            label: 'Relight the lanterns with your own oil',
            detail: 'Spend the evening at the wick-trimmer’s side and pay for the oil. (+24 XP, +8 trust, -4 DA, +1 ethical)',
            outcome:
              'Eight lanterns bloom along the alley. The vendors wave you through the market all night, and no one has to haggle in the dark.',
            effects: { xp: 24, trust: 8, dinarii: -4, ethicalScore: 1 },
          },
          {
            id: 'sell-lantern-oil',
            label: 'Sell lamp oil to the highest stall',
            detail: 'Let the stalls bid for your oil and keep the profit. (+16 XP, -4 trust, +9 DA)',
            outcome:
              'The oil goes to the richest stall; the far end of the market stays a shadow, and the vendors remember who profited.',
            effects: { xp: 16, trust: -4, dinarii: 9 },
          },
        ],
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 2. VETTING AGENT — weighing claims and standing (inspect / question / corroborate)
  // -------------------------------------------------------------------------
  {
    id: 'vetting_agent',
    name: 'Vetting Agent',
    latin: 'Examinator Civium',
    verb: 'inspect',
    summary:
      'Every residency claim is a door; your seal opens it or holds it shut. Read twice, stamp once.',
    accent: '#fbbf24',
    duties: [
      {
        id: 'vetting-agent-residency-claim',
        roleId: 'vetting_agent',
        title: 'The Residency Claim',
        verb: 'inspect',
        description: 'Examine a dockhand’s residency claim and decide how thoroughly to verify it.',
        scene:
          'A dockhand swears he has slept in the Ninth Quarter for a year, but the ledger shows six addresses in six months. His family waits at the counter with one worn travel chest.',
        postIndex: 0,
        minRank: 1,
        choices: [
          {
            id: 'verify-the-addresses',
            label: 'Verify every address with the block wardens',
            detail: 'Walk the ledger before you seal it; the claim takes three days. (+18 XP, +6 trust, +1 ethical)',
            outcome:
              'Three wardens confirm the dockhand’s attic room. The claim is true, and the quarter trusts your seal a little more.',
            effects: { xp: 18, trust: 6, ethicalScore: 1 },
          },
          {
            id: 'stamp-it-through',
            label: 'Stamp it through before the queue grows',
            detail: 'Clear the counter and take the expeditor’s gratuity. (+10 XP, -5 trust, +8 DA)',
            outcome:
              'The stamp lands before the ink dries; the queue moves on, and someone in the back whispers that your seal can be bought.',
            effects: { xp: 10, trust: -5, dinarii: 8 },
          },
        ],
      },
      {
        id: 'vetting-agent-household-claim',
        roleId: 'vetting_agent',
        title: 'The Household Claim',
        verb: 'question',
        description: 'Question a household claim and separate the needle from the thread.',
        scene:
          'A weaver claims five dependents to draw five grain shares. Two names appear on no census roll, and a neighbor has already sent a note to the counter.',
        postIndex: 1,
        minRank: 1,
        choices: [
          {
            id: 'summon-the-neighbor',
            label: 'Question the neighbor and the weaver apart',
            detail: 'Hear both accounts before ruling. (+20 XP, +6 trust, +1 ethical)',
            outcome:
              'Questioned apart, the accounts agree: two cousins, two addresses, one missing notice. You approve four shares and note the fifth for the next census.',
            effects: { xp: 20, trust: 6, ethicalScore: 1 },
          },
          {
            id: 'approve-five-shares',
            label: 'Take the weaver’s word and approve five shares',
            detail: 'Close the file quickly and accept a bolt of cloth as thanks. (+10 XP, -6 trust, +7 DA, -2 ethical)',
            outcome:
              'Five shares go out on one weaver’s word. The neighbor’s note goes unanswered, and the grain ledger grows a quiet error.',
            effects: { xp: 10, trust: -6, dinarii: 7, ethicalScore: -2 },
          },
        ],
      },
      {
        id: 'vetting-agent-witness-claim',
        roleId: 'vetting_agent',
        title: 'The Witness Claim',
        verb: 'corroborate',
        description: 'Weigh a lamplighter’s witness account and corroborate it against the street.',
        scene:
          'A lamplighter says she saw who cut the market awning. Her story is clean — too clean, and the accused’s brother has offered to ‘refresh’ your memory with a purse of DA.',
        postIndex: 2,
        minRank: 2,
        choices: [
          {
            id: 'corroborate-the-timeline',
            label: 'Corroborate the timeline with the night-watch log',
            detail: 'Check the hour, the lamp route and the awning irons. (+26 XP, +8 trust, +2 ethical)',
            outcome:
              'The log puts the lamplighter two streets away at the hour of the cut. Her second account, given under oath, lines up with the awning irons.',
            effects: { xp: 26, trust: 8, ethicalScore: 2 },
          },
          {
            id: 'accept-the-purse',
            label: 'Accept the purse and mark the witness ‘unreliable’',
            detail: 'A closed file and a heavy purse. (+14 XP, -8 trust, +10 DA, -3 ethical)',
            outcome:
              'The witness is marked unreliable; the purse rides heavy in your coat, and the lamplighter does not return to the counter.',
            effects: { xp: 14, trust: -8, dinarii: 10, ethicalScore: -3 },
          },
        ],
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 3. LEGIFER — drafting and proclaiming local law (draft / amend / proclaim)
  // -------------------------------------------------------------------------
  {
    id: 'legifer',
    name: 'Legifer',
    latin: 'Scriptor Legis',
    verb: 'draft',
    summary:
      'Words become walls. Draft the clause, hear the street, and let the ordinance carry.',
    accent: '#60a5fa',
    duties: [
      {
        id: 'legifer-cistern-clause',
        roleId: 'legifer',
        title: 'The Cistern Clause',
        verb: 'draft',
        description: 'Draft a cistern-maintenance clause that can pass the curia and the tap-rooms alike.',
        scene:
          'The lower cisterns leak faster than the city repairs them. The guilds want a maintenance levy on every tap; the tenements want the landlord to pay first.',
        postIndex: 0,
        minRank: 1,
        choices: [
          {
            id: 'draft-the-shared-levy',
            label: 'Draft a shared levy — landlord and tenant split the cost',
            detail: 'A slower compromise with more hands on the pipe; pay the scribes. (+18 XP, +6 trust, -2 DA, +1 ethical)',
            outcome:
              'The clause binds landlord and tenant to the same pipe. The curia grumbles, then passes it; the tap-rooms read it aloud at supper.',
            effects: { xp: 18, trust: 6, dinarii: -2, ethicalScore: 1 },
          },
          {
            id: 'draft-the-guild-exemption',
            label: 'Draft an exemption for the guild halls',
            detail: 'The guilds’ clerks will owe you a favor. (+10 XP, -3 trust, +7 DA)',
            outcome:
              'The guild halls slip the levy. The pipes still leak, and the tenement wardens pin your name to the cistern gate.',
            effects: { xp: 10, trust: -3, dinarii: 7 },
          },
        ],
      },
      {
        id: 'legifer-boundary-petition',
        roleId: 'legifer',
        title: 'The Boundary Petition',
        verb: 'amend',
        description: 'Amend the boundary petition so the wall has one owner and the street has peace.',
        scene:
          'Two families on the Vintners’ Row both hold deeds to the same meter of wall. The petition lies on your desk with a smudged survey line and a fresh cup ring.',
        postIndex: 1,
        minRank: 1,
        choices: [
          {
            id: 'amend-with-a-shared-wall',
            label: 'Amend it to make the wall a shared commons',
            detail: 'Both households keep a key to the gate. (+20 XP, +7 trust, +1 ethical)',
            outcome:
              'The wall becomes a commons with two keys and a shared gate. The Vintners’ Row drinks to the ruling, each family from its own side.',
            effects: { xp: 20, trust: 7, ethicalScore: 1 },
          },
          {
            id: 'amend-for-the-higher-bid',
            label: 'Amend it in favor of the higher bid',
            detail: 'The richer household settles the survey fees and remembers you. (+12 XP, -5 trust, +8 DA, -2 ethical)',
            outcome:
              'The richer deed wins. The other family’s gate is bricked up, and the alley learns what your amendments weigh.',
            effects: { xp: 12, trust: -5, dinarii: 8, ethicalScore: -2 },
          },
        ],
      },
      {
        id: 'legifer-nightwater-ordinance',
        roleId: 'legifer',
        title: 'The Nightwater Ordinance',
        verb: 'proclaim',
        description: 'Proclaim a nightwater ordinance balancing the dye-works, the cistern households and the night shift.',
        scene:
          'After the second bell, the cistern district runs dry while the dye-works run full. The night shift has drafted a protest; the guilds have drafted a counter-petition.',
        postIndex: 2,
        minRank: 2,
        choices: [
          {
            id: 'proclaim-the-household-first-rule',
            label: 'Proclaim the household-first rule',
            detail: 'Household taps draw before dye-vats between the second and fourth bells; pay the heralds. (+26 XP, +8 trust, -2 DA, +2 ethical)',
            outcome:
              'Between the second and fourth bells, the cistern district’s household taps run first. The dye-works shifts its vats to dawn, and the night shift goes home to wash.',
            effects: { xp: 26, trust: 8, dinarii: -2, ethicalScore: 2 },
          },
          {
            id: 'proclaim-the-dye-works-exemption',
            label: 'Proclaim a night exemption for the dye-works',
            detail: 'The guilds pay well for the ink. (+16 XP, -6 trust, +10 DA, -3 ethical)',
            outcome:
              'The dye-works runs through the night; the cistern district’s taps run dry until first light, and the night shift’s petition is nailed to your door.',
            effects: { xp: 16, trust: -6, dinarii: 10, ethicalScore: -3 },
          },
        ],
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 4. ARCHIVIST — keeping the record straight (restore / record / certify)
  // -------------------------------------------------------------------------
  {
    id: 'archivist',
    name: 'Archivist',
    latin: 'Custos Tabularii',
    verb: 'certify',
    summary:
      'The record is the city’s memory. Restore what is torn, record what is true, and certify only what you have checked.',
    accent: '#c084fc',
    duties: [
      {
        id: 'archivist-damaged-roll',
        roleId: 'archivist',
        title: 'The Water-Stained Roll',
        verb: 'restore',
        description: 'Recover a damaged roll without inventing the citizens it should protect.',
        scene:
          'A burst pipe has soaked the Ninth Quarter’s tax roll. Names bleed into names; an under-clerk offers to ‘reconstruct’ the missing pages from memory — for a fee.',
        postIndex: 0,
        minRank: 1,
        choices: [
          {
            id: 'restore-from-the-duplicate',
            label: 'Restore it from the vault duplicate',
            detail: 'Compare the surviving ink with the counter-roll, line by line; buy new vellum. (+18 XP, +6 trust, -2 DA, +1 ethical)',
            outcome:
              'Line by line, the counter-roll gives back every drowned name. The new vellum smells of oak gall and nothing is missing.',
            effects: { xp: 18, trust: 6, dinarii: -2, ethicalScore: 1 },
          },
          {
            id: 'let-the-clerk-invent',
            label: 'Let the clerk fill the gaps for a fee',
            detail: 'A finished roll by morning, and a cut of the fee. (+10 XP, -6 trust, +8 DA, -2 ethical)',
            outcome:
              'The roll is whole by dawn, though three families find they now owe tax for the first time. The clerk’s fee sits heavy in your sleeve.',
            effects: { xp: 10, trust: -6, dinarii: 8, ethicalScore: -2 },
          },
        ],
      },
      {
        id: 'archivist-faithful-testimony',
        roleId: 'archivist',
        title: 'Testimony Under the Lamp',
        verb: 'record',
        description: 'Record the dockhand’s testimony faithfully, in his own words.',
        scene:
          'A dockhand testifies about the night the census lamp went dark. He speaks plainly, but the court secretary keeps smoothing his words into a tidier story.',
        postIndex: 1,
        minRank: 1,
        choices: [
          {
            id: 'record-the-rough-words',
            label: 'Record his words exactly, rough edges and all',
            detail: 'The transcript will read as he spoke it. (+20 XP, +6 trust, +1 ethical)',
            outcome:
              'His sentence rambles and repeats and rings true. You seal the transcript as spoken; the dockhand signs it with a steady hand.',
            effects: { xp: 20, trust: 6, ethicalScore: 1 },
          },
          {
            id: 'tidy-the-transcript',
            label: 'Let the secretary tidy the transcript',
            detail: 'A smoother sentence, and the secretary owes you a quiet favor. (+10 XP, -4 trust, +5 DA)',
            outcome:
              'The tidied version reads well at court and leaves out the pause where the dockhand’s voice shook. The record is cleaner than the truth.',
            effects: { xp: 10, trust: -4, dinarii: 5 },
          },
        ],
      },
      {
        id: 'archivist-citizens-letters',
        roleId: 'archivist',
        title: 'The Citizens’ Letters',
        verb: 'certify',
        description: 'Certify the citizens’ letters for the public wall so the city can read its own voice.',
        scene:
          'A satchel of citizens’ letters arrives for the public wall: a complaint against a grain clerk, a poem to a missing brother, a receipt for a paid fine. Some are addressed to the Imperator; some simply to whoever will read.',
        postIndex: 2,
        minRank: 2,
        choices: [
          {
            id: 'certify-them-all-in-fair-copy',
            label: 'Certify them all and hang fair copies in the colonnade',
            detail: 'No letter is silent, no signature forged; pay for frames and ink. (+26 XP, +8 trust, -3 DA, +2 ethical)',
            outcome:
              'Fair copies go up under the colonnade: the complaint, the poem, the receipt, each with its seal. Citizens stop to read, and some find their own names in another’s hand.',
            effects: { xp: 26, trust: 8, dinarii: -3, ethicalScore: 2 },
          },
          {
            id: 'certify-the-flattering-ones',
            label: 'Certify only the letters that flatter the office',
            detail: 'A tidy colonnade, and the clerk’s gratitude in coin. (+16 XP, -7 trust, +9 DA, -3 ethical)',
            outcome:
              'Only the flattering letters make the wall. The grain complaint is filed away, and the colonnade looks very quiet.',
            effects: { xp: 16, trust: -7, dinarii: 9, ethicalScore: -3 },
          },
        ],
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 5. ENVOY — talk, trade and etiquette (negotiate / convene / correspond)
  //    Foreign contact is strictly scholarly and cultural exchange.
  // -------------------------------------------------------------------------
  {
    id: 'envoy',
    name: 'Envoy',
    latin: 'Vox Extera',
    verb: 'negotiate',
    summary:
      'You speak softly and carry a very good notebook. Truces, hearth-accords and letters are won by listening first.',
    accent: '#fb7185',
    duties: [
      {
        id: 'envoy-market-truce',
        roleId: 'envoy',
        title: 'The Market Truce',
        verb: 'negotiate',
        description: 'Negotiate a market truce between the rival grain stalls.',
        scene:
          'Two grain stalls have been undercutting each other until the aisle broke into shoving. Both sides will talk to you — separately — if the wording lets them keep their pride.',
        postIndex: 0,
        minRank: 1,
        choices: [
          {
            id: 'negotiate-the-fair-sign',
            label: 'Negotiate a fair-sign pact both stalls sign',
            detail: 'Same price for broken grain, one shared scale. (+18 XP, +6 trust, +1 ethical)',
            outcome:
              'Both stalls sign the same fair-sign and share a single scale. By noon the aisle smells of bread again and nobody is shoving.',
            effects: { xp: 18, trust: 6, ethicalScore: 1 },
          },
          {
            id: 'negotiate-for-the-bigger-stall',
            label: 'Let the bigger stall write the truce',
            detail: 'A fast deal, and the bigger stall’s patron pays for your time. (+10 XP, -4 trust, +6 DA)',
            outcome:
              'The bigger stall writes the terms, and the smaller one signs with its jaw set. The aisle is quiet, though not at peace.',
            effects: { xp: 10, trust: -4, dinarii: 6 },
          },
        ],
      },
      {
        id: 'envoy-hearth-accord',
        roleId: 'envoy',
        title: 'The Hearth Accord',
        verb: 'convene',
        description: 'Convene the districts and settle a hearth-fuel accord for the cold months.',
        scene:
          'Three districts share one winter hearth-fuel allotment and three different calendars. The district envoys arrive at your table already arguing about who goes first.',
        postIndex: 1,
        minRank: 1,
        choices: [
          {
            id: 'convene-the-shared-calendar',
            label: 'Convene them around one shared calendar',
            detail: 'Each district takes a turn at the head of the fuel queue. (+20 XP, +7 trust, +1 ethical)',
            outcome:
              'The three envoys leave with one calendar and a shared queue. The first cold snap comes and every district’s hearth is lit in turn.',
            effects: { xp: 20, trust: 7, ethicalScore: 1 },
          },
          {
            id: 'convene-only-the-loudest',
            label: 'Settle it with the loudest district first',
            detail: 'A quick signature, and a gift of cordial from the loudest envoy. (+11 XP, -5 trust, +6 DA)',
            outcome:
              'The loudest district takes the first two turns. The other envoys sign, bow stiffly, and make sure their districts hear who cut the deal.',
            effects: { xp: 11, trust: -5, dinarii: 6 },
          },
        ],
      },
      {
        id: 'envoy-scholarly-letter',
        roleId: 'envoy',
        title: 'A Letter from the Academy',
        verb: 'correspond',
        description: 'Answer a foreign academy’s scholarly letter with an exchange of knowledge.',
        scene:
          'A sealed letter arrives from the scholars of a distant city across the water. They ask about your cistern engineering, offer a copy of their astronomical tables, and request a reading list for their library. No banners, no demands — only ink and curiosity.',
        postIndex: 2,
        minRank: 2,
        choices: [
          {
            id: 'answer-with-a-fair-exchange',
            label: 'Answer with a fair exchange of tables and treatises',
            detail: 'Send the cistern drawings and the reading list; trade for their star tables and pay for copying and courier. (+26 XP, +8 trust, -3 DA, +2 ethical)',
            outcome:
              'Your cistern drawings and their star tables cross the water in the same courier’s satchel. The reply, when it comes, is addressed to ‘the generous colleague of Atlantis’.',
            effects: { xp: 26, trust: 8, dinarii: -3, ethicalScore: 2 },
          },
          {
            id: 'answer-with-a-bill-for-copies',
            label: 'Answer — with a steep bill for the copies',
            detail: 'The academy pays for the privilege of your scribes’ ink. (+16 XP, -5 trust, +9 DA)',
            outcome:
              'Your scribes copy the treatises; the academy pays the bill and sends a shorter, cooler letter next season. The coin spends well enough.',
            effects: { xp: 16, trust: -5, dinarii: 9 },
          },
        ],
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 6. WARDEN — keeping the quarter's peace (mediate / escort / drill)
  // -------------------------------------------------------------------------
  {
    id: 'warden',
    name: 'Warden',
    latin: 'Custos Quietis',
    verb: 'mediate',
    summary:
      'The quarter sleeps because someone walks its rounds. Keep the watch, keep your temper, keep the peace.',
    accent: '#fb923c',
    duties: [
      {
        id: 'warden-night-watch-rota',
        roleId: 'warden',
        title: 'The Night-Watch Rota',
        verb: 'mediate',
        description: 'Mediate the night-watch rota so every beat is covered without a grudge.',
        scene:
          'Two watchmen want the same feast-night off, and neither will walk the cistern beat alone. The rota is pinned to the guardroom door with a dagger.',
        postIndex: 0,
        minRank: 1,
        choices: [
          {
            id: 'mediate-a-fair-swap',
            label: 'Mediate a fair swap and take a beat yourself',
            detail: 'You walk the cistern beat on feast night. (+18 XP, +6 trust, +1 ethical)',
            outcome:
              'The two watchmen split the feast night and you take the cistern beat yourself. The lanterns on the water are steady, and so is the rota.',
            effects: { xp: 18, trust: 6, ethicalScore: 1 },
          },
          {
            id: 'assign-both-to-the-rota',
            label: 'Assign both and keep your own evening',
            detail: 'The rota stays full; the grumbling is theirs. (+10 XP, -4 trust, +2 dominance)',
            outcome:
              'Both watchmen walk their beat and mutter about it. The quarter is covered; the guardroom door slams a little harder than it needs to.',
            effects: { xp: 10, trust: -4, dominance: 2 },
          },
        ],
      },
      {
        id: 'warden-holding-room',
        roleId: 'warden',
        title: 'The Holding Room',
        verb: 'escort',
        description: 'Escort the holding-room detainee and treat him as the law intends — humanely.',
        scene:
          'A baker’s apprentice is held for a brawl he swears he did not start. He is frightened, thirsty, and the holding room’s bench is bolted down. A guard suggests a ‘firm word’ before the magistrate arrives.',
        postIndex: 1,
        minRank: 1,
        choices: [
          {
            id: 'bring-water-and-wait',
            label: 'Bring water, loosen the cuffs, and wait with him',
            detail: 'Keep him calm until the magistrate comes. (+20 XP, +7 trust, +1 ethical)',
            outcome:
              'You bring water, slack the cuffs and sit with the apprentice until the magistrate comes. The boy’s story holds, and the baker’s wife leaves the guardroom a loaf.',
            effects: { xp: 20, trust: 7, ethicalScore: 1 },
          },
          {
            id: 'firm-word-then-extra-hour',
            label: 'Give him a firm word and an extra hour in the cell',
            detail: 'The guard approves of a hard hand. (+11 XP, -5 trust, +2 dominance, -2 ethical)',
            outcome:
              'The extra hour makes the guard nod and the apprentice go quiet. The magistrate notes the bruise on his wrist, and the guardroom’s reputation sinks another notch.',
            effects: { xp: 11, trust: -5, dominance: 2, ethicalScore: -2 },
          },
        ],
      },
      {
        id: 'warden-cistern-evacuation-drill',
        roleId: 'warden',
        title: 'The Cistern Evacuation Drill',
        verb: 'drill',
        description: 'Drill the Tenement Row in a calm, orderly cistern evacuation.',
        scene:
          'The lower cistern’s sluice gates are overdue for a test. If they stick, the Tenement Row will need to empty in minutes — and nobody has practised the route since the last flood.',
        postIndex: 2,
        minRank: 2,
        choices: [
          {
            id: 'drill-the-whole-row',
            label: 'Walk every landing and drill the route with the residents',
            detail: 'Slow, thorough, and door by door; pay for lantern oil. (+26 XP, +8 trust, -2 DA, +1 ethical)',
            outcome:
              'Every landing knows the route by the second bell. When the sluice lifts on the test, the Row empties in four calm minutes and the last door is checked twice.',
            effects: { xp: 26, trust: 8, dinarii: -2, ethicalScore: 1 },
          },
          {
            id: 'drill-only-the-wardens',
            label: 'Drill the wardens only and post a notice',
            detail: 'Faster, cheaper, and the residents read about it afterward. (+15 XP, -5 trust, +2 dominance)',
            outcome:
              'The wardens run the drill alone and nail a notice to the cistern gate. The residents read it, shrug, and go back to their supper, none the wiser about where to go.',
            effects: { xp: 15, trust: -5, dominance: 2 },
          },
        ],
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 7. STEWARD — provisions, schedules and upkeep (apportion / schedule / procure)
  // -------------------------------------------------------------------------
  {
    id: 'steward',
    name: 'Steward',
    latin: 'Dispensator Horrei',
    verb: 'apportion',
    summary:
      'Granaries, clinics and lamp-oil: the city runs on schedules and honest ledgers. Weigh fair, release on time, account for every measure.',
    accent: '#a3e635',
    duties: [
      {
        id: 'steward-granary-release',
        roleId: 'steward',
        title: 'The Granary Release',
        verb: 'apportion',
        description: 'Apportion the granary’s weekly release fairly when the measure runs short.',
        scene:
          'The granary doors open at first light. A long line of tenement stewards waits with grain tokens; the ledger says this week’s measure is short by one sack.',
        postIndex: 0,
        minRank: 1,
        choices: [
          {
            id: 'apportion-by-household',
            label: 'Apportion by household size and open the reserve sack',
            detail: 'Weigh each household’s share by size and break the reserve seal to cover the gap; pay for scales and seals. (+18 XP, +6 trust, -2 DA, +1 ethical)',
            outcome:
              'You weigh each household’s share by size and break the reserve seal to cover the gap. The last steward in line still goes home with a full measure.',
            effects: { xp: 18, trust: 6, dinarii: -2, ethicalScore: 1 },
          },
          {
            id: 'apportion-first-come',
            label: 'Release first-come-first-served and pocket the shortfall',
            detail: 'The early birds buy the grain, and a factor thanks you. (+10 XP, -5 trust, +8 DA)',
            outcome:
              'The first-comers take the grain and the latecomers get an apology. A factor’s eight DA sits in your ledger, and the back of the queue remembers your name.',
            effects: { xp: 10, trust: -5, dinarii: 8 },
          },
        ],
      },
      {
        id: 'steward-clinic-rota',
        roleId: 'steward',
        title: 'The Clinic Rota',
        verb: 'schedule',
        description: 'Schedule the clinic rota so the fever ward and the everyday cases both get seen.',
        scene:
          'The quarter’s free clinic has one physician, one apothecary and a waiting room already full. The rota for the week is blank and a fever is moving through the tenements.',
        postIndex: 1,
        minRank: 1,
        choices: [
          {
            id: 'schedule-fever-ward-first',
            label: 'Schedule the fever ward first, then open the everyday queue',
            detail: 'The apothecary covers triage while the physician takes the fevers. (+20 XP, +7 trust, +1 ethical)',
            outcome:
              'The fever ward gets the physician’s mornings; the apothecary triages the everyday queue. By week’s end the fever is fading and the waiting room is down to a thoughtful murmur.',
            effects: { xp: 20, trust: 7, ethicalScore: 1 },
          },
          {
            id: 'schedule-paying-patients-first',
            label: 'Schedule the paying patients first',
            detail: 'The clinic’s strongbox fills, and the physician’s cousin thanks you. (+11 XP, -5 trust, +7 DA, -2 ethical)',
            outcome:
              'Paying patients fill the morning slots. The fever ward waits until evening, and the clinic’s strongbox is heavier than its conscience.',
            effects: { xp: 11, trust: -5, dinarii: 7, ethicalScore: -2 },
          },
        ],
      },
      {
        id: 'steward-lamp-oil-procurement',
        roleId: 'steward',
        title: 'The Lamp-Oil Ledger',
        verb: 'procure',
        description: 'Procure the quarter’s lamp oil and account for every measure.',
        scene:
          'The quarter’s lamp-oil contract is up for renewal. One merchant offers cut-rate oil that smokes and sputters; another offers clean oil at full price. The difference comes out of the same civic purse.',
        postIndex: 2,
        minRank: 2,
        choices: [
          {
            id: 'procure-the-clean-oil',
            label: 'Procure the clean oil and publish the ledger',
            detail: 'Higher cost, steady flames, and every measure posted. (+26 XP, +8 trust, -4 DA, +1 ethical)',
            outcome:
              'Clean oil fills the quarter’s lamps and the ledger goes up on the cistern gate for anyone to read. The alleys stay bright and the wicks last the month.',
            effects: { xp: 26, trust: 8, dinarii: -4, ethicalScore: 1 },
          },
          {
            id: 'procure-the-cut-rate-oil',
            label: 'Take the cut-rate oil and split the difference',
            detail: 'The lamps sputter, and the difference lands in your purse. (+16 XP, -6 trust, +10 DA, -2 ethical)',
            outcome:
              'The cut-rate oil smokes in the lanterns and the ledger stays in your drawer. The lanes flicker, and the difference jingles in your coat.',
            effects: { xp: 16, trust: -6, dinarii: 10, ethicalScore: -2 },
          },
        ],
      },
    ],
  },
];

/** Every authored civic duty, in role order (21 duties). */
export const CIVIC_DUTIES: readonly CivicDutyDef[] = CIVIC_ROLES.flatMap((role) => role.duties);

// ---------------------------------------------------------------------------
// Lookup tables
// ---------------------------------------------------------------------------

const OFFICE_ROLE_MAP: Record<DoctrinalOfficeId, CivicRoleId> = {
  aspirans: 'citizen',
  civis: 'citizen',
  vetting_agent: 'vetting_agent',
  legifer: 'legifer',
  consiliarius_ethicorum: 'legifer',
  archivist: 'archivist',
  scientist: 'archivist',
  psychiatrist: 'archivist',
  chemist: 'archivist',
  eugenicist: 'archivist',
  libitinarius: 'archivist',
  diplomat: 'envoy',
  speculator: 'envoy',
  custos_umbrae: 'envoy',
  secret_agent: 'envoy',
  executioner: 'warden',
  interrogator: 'warden',
  torturer: 'warden',
  bartender: 'warden',
  debt_collector: 'steward',
  consiliarius_integritatis: 'steward',
  imperator: 'steward',
};

const ROLE_ID_SET: ReadonlySet<string> = new Set(CIVIC_ROLE_IDS);
const ROLE_BY_ID: Record<CivicRoleId, CivicRoleDef> = (() => {
  const map = {} as Record<CivicRoleId, CivicRoleDef>;
  for (const role of CIVIC_ROLES) map[role.id] = role;
  return map;
})();
const DUTY_BY_ID: ReadonlyMap<string, CivicDutyDef> = new Map(
  CIVIC_DUTIES.map((duty) => [duty.id, duty] as const)
);
const CHOICE_IDS_BY_DUTY: ReadonlyMap<string, ReadonlySet<string>> = new Map(
  CIVIC_DUTIES.map(
    (duty) => [duty.id, new Set(duty.choices.map((choice) => choice.id))] as const
  )
);

function hasOwn(value: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function currentRoleIdOf(campaign: CampaignState): CivicRoleId {
  return civicRoleForOffice(campaign?.currentOfficeId as DoctrinalOfficeId);
}

/** A campaign cycle is usable only when it is a non-negative integer. */
function usableCycle(cycle: unknown): number | null {
  return typeof cycle === 'number' && Number.isFinite(cycle) && Number.isInteger(cycle) && cycle >= 0
    ? cycle
    : null;
}

const UNKNOWN_DUTY_REASON = 'Unknown civic duty.';
const INVALID_CYCLE_REASON = 'The campaign cycle is invalid, so no civic duty can be recorded.';
const COMPLETED_REASON = 'Already performed this cycle; it reopens next cycle.';

function roleLockReason(role: CivicRoleDef, duty: CivicDutyDef, xp: number, rank: number): string {
  const threshold = CIVIC_ROLE_RANK_XP[duty.minRank - 1] ?? 0;
  const needed = Math.max(0, Math.ceil(threshold - xp));
  return `Locked: requires ${role.name} rank ${civicRoleRankLabel(duty.minRank)} (${threshold} XP); you are rank ${civicRoleRankLabel(rank)} with ${xp} XP — ${needed} more XP needed.`;
}

function emptyCivicRoleState(): CivicRoleState {
  return { xpByRole: {}, trustByRole: {}, dutyCycles: {}, lastResult: null };
}

// ---------------------------------------------------------------------------
// Role resolution & metadata
// ---------------------------------------------------------------------------

/**
 * The one engine-owned office → role lookup. Total over every
 * `DoctrinalOfficeId`; an unknown/legacy value at runtime resolves safely to
 * `citizen` (it never throws).
 */
export function civicRoleForOffice(officeId: DoctrinalOfficeId): CivicRoleId {
  return typeof officeId === 'string' && hasOwn(OFFICE_ROLE_MAP, officeId)
    ? OFFICE_ROLE_MAP[officeId as DoctrinalOfficeId]
    : 'citizen';
}

export function getCivicRole(roleId: CivicRoleId): CivicRoleDef {
  return typeof roleId === 'string' && hasOwn(ROLE_BY_ID, roleId)
    ? ROLE_BY_ID[roleId as CivicRoleId]
    : ROLE_BY_ID.citizen;
}

/** Unknown ids return undefined. */
export function getCivicDuty(dutyId: string): CivicDutyDef | undefined {
  return typeof dutyId === 'string' ? DUTY_BY_ID.get(dutyId) : undefined;
}

/** Roman numeral label for a rank (1..5, finite-safe clamp). */
export function civicRoleRankLabel(rank: number): string {
  const safe =
    typeof rank === 'number' && !Number.isNaN(rank)
      ? clamp(Math.trunc(rank), 1, CIVIC_ROLE_RANK_LABELS.length)
      : 1;
  return CIVIC_ROLE_RANK_LABELS[safe - 1];
}

// ---------------------------------------------------------------------------
// State factory, normalizer, and read helpers
// ---------------------------------------------------------------------------

export function createInitialCivicRoleState(): CivicRoleState {
  return emptyCivicRoleState();
}

/**
 * Repair a persisted civic-role record. Tolerates undefined, arrays, garbage,
 * unknown role/duty ids, prototype-ish keys, NaN/Infinity, negatives and
 * mismatched lastResult payloads. Never throws. Always returns all four keys
 * (sparse maps), so a normalized campaign's `civicRole` is safe to read.
 */
export function normalizeCivicRoleState(value: unknown): CivicRoleState {
  const state = emptyCivicRoleState();
  try {
    if (!isRecord(value)) return state;
    const xpByRole = state.xpByRole as Partial<Record<CivicRoleId, number>>;
    const trustByRole = state.trustByRole as Partial<Record<CivicRoleId, number>>;
    const dutyCycles = state.dutyCycles as Record<string, number>;

    const rawXp = hasOwn(value, 'xpByRole') ? value.xpByRole : undefined;
    if (isRecord(rawXp)) {
      for (const roleId of CIVIC_ROLE_IDS) {
        if (!hasOwn(rawXp, roleId)) continue;
        const raw = rawXp[roleId];
        if (typeof raw !== 'number' || !Number.isFinite(raw)) continue;
        xpByRole[roleId] = clamp(raw, CIVIC_ROLE_MIN_XP, CIVIC_ROLE_MAX_XP);
      }
    }

    const rawTrust = hasOwn(value, 'trustByRole') ? value.trustByRole : undefined;
    if (isRecord(rawTrust)) {
      for (const roleId of CIVIC_ROLE_IDS) {
        if (!hasOwn(rawTrust, roleId)) continue;
        const raw = rawTrust[roleId];
        if (typeof raw !== 'number' || !Number.isFinite(raw)) continue;
        trustByRole[roleId] = clamp(raw, CIVIC_ROLE_MIN_TRUST, CIVIC_ROLE_MAX_TRUST);
      }
    }

    const rawCycles = hasOwn(value, 'dutyCycles') ? value.dutyCycles : undefined;
    if (isRecord(rawCycles)) {
      for (const [dutyId, raw] of Object.entries(rawCycles)) {
        if (!DUTY_BY_ID.has(dutyId)) continue;
        if (typeof raw !== 'number' || !Number.isFinite(raw) || !Number.isInteger(raw) || raw < 0) {
          continue;
        }
        dutyCycles[dutyId] = raw;
      }
    }

    const rawLast = hasOwn(value, 'lastResult') ? value.lastResult : undefined;
    if (isRecord(rawLast)) {
      const { dutyId, choiceId, label, text, cycle } = rawLast;
      if (
        typeof dutyId === 'string' &&
        typeof choiceId === 'string' &&
        typeof label === 'string' &&
        label.length > 0 &&
        typeof text === 'string' &&
        text.length > 0 &&
        typeof cycle === 'number' &&
        Number.isFinite(cycle) &&
        Number.isInteger(cycle) &&
        cycle >= 0
      ) {
        const duty = DUTY_BY_ID.get(dutyId);
        const choiceKnown = Boolean(duty && CHOICE_IDS_BY_DUTY.get(duty.id)?.has(choiceId));
        if (duty && choiceKnown) {
          state.lastResult = {
            dutyId,
            choiceId,
            label: label.slice(0, 240),
            text: text.slice(0, 4000),
            cycle,
          };
        }
      }
    }
  } catch {
    return emptyCivicRoleState();
  }
  return state;
}

/** Role XP for `roleId` (default: the current role). Missing/corrupt reads as 0. */
export function civicRoleXp(campaign: CampaignState, roleId?: CivicRoleId): number {
  const id = roleId !== undefined && ROLE_ID_SET.has(roleId) ? roleId : currentRoleIdOf(campaign);
  const raw = campaign?.civicRole?.xpByRole?.[id];
  return clamp(finiteOr(raw, 0), CIVIC_ROLE_MIN_XP, CIVIC_ROLE_MAX_XP);
}

/**
 * Rank 1..5 derived ONLY from XP against [0, 30, 70, 120, 180].
 * NaN/negative/undefined → 1; +Infinity → 5.
 */
export function civicRoleRank(xp: number): number {
  if (typeof xp !== 'number' || Number.isNaN(xp) || xp <= 0) return 1;
  if (xp === Infinity) return CIVIC_ROLE_RANK_XP.length;
  let rank = 1;
  for (let index = 0; index < CIVIC_ROLE_RANK_XP.length; index += 1) {
    if (xp >= CIVIC_ROLE_RANK_XP[index]) rank = index + 1;
  }
  return rank;
}

/** Local civic-quarter trust for `roleId` (default: current role), 0..100; missing = 40. */
export function civicRoleTrust(campaign: CampaignState, roleId?: CivicRoleId): number {
  const id = roleId !== undefined && ROLE_ID_SET.has(roleId) ? roleId : currentRoleIdOf(campaign);
  const raw = campaign?.civicRole?.trustByRole?.[id];
  return clamp(finiteOr(raw, CIVIC_ROLE_DEFAULT_TRUST), CIVIC_ROLE_MIN_TRUST, CIVIC_ROLE_MAX_TRUST);
}

/**
 * Neighbourly Dividend (W2-PK-03): the quarter's trust finally buys something.
 * At this much local trust, a duty choice that itself earns trust also pays
 * CIVIC_TRUST_DIVIDEND_DINARII on top of its authored dinarii effect.
 */
export const CIVIC_TRUST_DIVIDEND_THRESHOLD = 60;
export const CIVIC_TRUST_DIVIDEND_DINARII = 2;

/**
 * +2 DA when the role's PRE-duty trust is at least CIVIC_TRUST_DIVIDEND_THRESHOLD
 * and the sealed choice's authored trust delta is positive. Choices that spend
 * or freeze trust never pay; the default 40 trust never pays; crossing the
 * threshold pays only on the NEXT eligible duty. Affordability is still judged
 * on the authored (nominal) dinarii effect.
 */
export function civicTrustDividend(campaign: CampaignState, roleId: CivicRoleId, trustDelta: number): number {
  return civicRoleTrust(campaign, roleId) >= CIVIC_TRUST_DIVIDEND_THRESHOLD && trustDelta > 0
    ? CIVIC_TRUST_DIVIDEND_DINARII
    : 0;
}

export function currentCivicRole(campaign: CampaignState): CivicRoleDef {
  return getCivicRole(currentRoleIdOf(campaign));
}

export function civicRoleProgress(campaign: CampaignState): CivicRoleProgress {
  const role = currentCivicRole(campaign);
  const xp = civicRoleXp(campaign, role.id);
  const rank = civicRoleRank(xp);
  const bandStart = CIVIC_ROLE_RANK_XP[rank - 1];
  const nextThreshold = rank < CIVIC_ROLE_RANK_XP.length ? CIVIC_ROLE_RANK_XP[rank] : null;
  return {
    role,
    xp,
    rank,
    xpIntoRank: Math.max(0, xp - bandStart),
    xpForNextRank: nextThreshold === null ? null : nextThreshold - bandStart,
    trust: civicRoleTrust(campaign, role.id),
  };
}

// ---------------------------------------------------------------------------
// Duty availability & choice affordability
// ---------------------------------------------------------------------------

export function civicDutyAvailability(
  campaign: CampaignState,
  dutyId: string
): CivicDutyAvailabilityResult {
  const duty = typeof dutyId === 'string' ? DUTY_BY_ID.get(dutyId) : undefined;
  if (!duty) return { available: false, reason: UNKNOWN_DUTY_REASON };

  const currentRoleId = currentRoleIdOf(campaign);
  if (duty.roleId !== currentRoleId) {
    const dutyRole = getCivicRole(duty.roleId);
    const currentRole = getCivicRole(currentRoleId);
    return {
      available: false,
      reason: `This duty belongs to the ${dutyRole.name} role; your current role is ${currentRole.name}.`,
      duty,
    };
  }

  const role = getCivicRole(currentRoleId);
  const xp = civicRoleXp(campaign, currentRoleId);
  const rank = civicRoleRank(xp);
  if (rank < duty.minRank) {
    return { available: false, reason: roleLockReason(role, duty, xp, rank), duty };
  }

  const cycle = usableCycle(campaign?.cycle);
  if (cycle === null) return { available: false, reason: INVALID_CYCLE_REASON, duty };

  const rawCycles = campaign?.civicRole?.dutyCycles;
  if (isRecord(rawCycles) && hasOwn(rawCycles, duty.id) && rawCycles[duty.id] === cycle) {
    return { available: false, reason: COMPLETED_REASON, duty };
  }

  return { available: true, reason: '', duty };
}

/**
 * The two choices of `dutyId` with affordability. Returns `[]` for an unknown
 * duty. A choice is unaffordable when the duty itself is currently unavailable
 * (wrong role / rank lock / already performed this cycle / invalid cycle) or
 * when its negative dinarii effect would take the purse below zero.
 */
export function civicDutyChoicesAvailable(
  campaign: CampaignState,
  dutyId: string
): CivicDutyChoiceAvailability[] {
  const duty = typeof dutyId === 'string' ? DUTY_BY_ID.get(dutyId) : undefined;
  if (!duty) return [];
  const availability = civicDutyAvailability(campaign, dutyId);
  const dinarii = finiteOr(campaign?.dinarii, 0);
  return duty.choices.map((choice) => {
    if (!availability.available) {
      return { choice, affordable: false, reason: availability.reason };
    }
    const delta = finiteOr(choice.effects.dinarii, 0);
    if (delta < 0 && dinarii + delta < 0) {
      const cost = -delta;
      const shortfall = Math.max(0, cost - dinarii);
      return {
        choice,
        affordable: false,
        reason: `Costs ${cost} DA — you have ${dinarii} DA (${shortfall} DA short).`,
      };
    }
    return { choice, affordable: true, reason: '' };
  });
}

/** The current role's three duties in posting order, with rank/cycle lock state. */
export function civicRoleDuties(campaign: CampaignState): CivicRoleDutyView[] {
  const role = currentCivicRole(campaign);
  const xp = civicRoleXp(campaign, role.id);
  const rank = civicRoleRank(xp);
  const cycle = usableCycle(campaign?.cycle);
  const rawCycles = campaign?.civicRole?.dutyCycles;
  return role.duties.map((duty, index) => {
    const locked = rank < duty.minRank;
    const completedThisCycle =
      cycle !== null &&
      isRecord(rawCycles) &&
      hasOwn(rawCycles, duty.id) &&
      rawCycles[duty.id] === cycle;
    let reason = '';
    if (locked) reason = roleLockReason(role, duty, xp, rank);
    else if (cycle === null) reason = INVALID_CYCLE_REASON;
    else if (completedThisCycle) reason = COMPLETED_REASON;
    return { duty, index, completedThisCycle, locked, reason };
  });
}

// ---------------------------------------------------------------------------
// Perform a duty
// ---------------------------------------------------------------------------

/**
 * Perform the current role's duty `dutyId` with `choiceId`.
 *
 * Validation is all-or-nothing: any refusal (`ok: false`) returns the SAME
 * campaign reference, zero gains and the readable reason (identical wording to
 * `civicDutyAvailability` / `civicDutyChoicesAvailable`). On success a new
 * campaign is returned (the input is never mutated): role XP & trust, dinarii,
 * ethicalScore, dominance, dutyCycles, lastResult and a 'civic_life' chronicle
 * entry are updated; everything else is preserved by reference. The chronicle
 * entry is PREPENDED (newest-first) and the list capped at 24, matching the
 * sibling engines' convention.
 */
export function performCivicRoleDuty(
  campaign: CampaignState,
  dutyId: string,
  choiceId: string
): CivicDutyPerformResult {
  const failure = (message: string): CivicDutyPerformResult => ({
    ok: false,
    state: campaign,
    message,
    xpGained: 0,
    trustGained: 0,
  });

  try {
    const availability = civicDutyAvailability(campaign, dutyId);
    const duty = availability.duty;
    if (!availability.available || !duty) return failure(availability.reason);

    const choiceRows = civicDutyChoicesAvailable(campaign, dutyId);
    const choiceRow = choiceRows.find((row) => row.choice.id === choiceId);
    if (!choiceRow) {
      return failure(
        typeof choiceId === 'string' && choiceId.length > 0
          ? `Unknown choice for this civic duty: "${choiceId.slice(0, 80)}".`
          : 'Unknown choice for this civic duty.'
      );
    }
    if (!choiceRow.affordable) return failure(choiceRow.reason);

    const cycle = usableCycle(campaign.cycle);
    if (cycle === null) return failure(INVALID_CYCLE_REASON);

    const choice = choiceRow.choice;
    const roleId = duty.roleId;
    const role = getCivicRole(roleId);
    const effects = choice.effects ?? {};

    const xpDelta = finiteOr(effects.xp, 0);
    const trustDelta = finiteOr(effects.trust, 0);
    const dinariiDelta = finiteOr(effects.dinarii, 0) + civicTrustDividend(campaign, roleId, trustDelta);
    const ethicalDelta = finiteOr(effects.ethicalScore, 0);
    const dominanceDelta = finiteOr(effects.dominance, 0);

    const nextXp = clamp(
      civicRoleXp(campaign, roleId) + xpDelta,
      CIVIC_ROLE_MIN_XP,
      CIVIC_ROLE_MAX_XP
    );
    const nextTrust = clamp(
      civicRoleTrust(campaign, roleId) + trustDelta,
      CIVIC_ROLE_MIN_TRUST,
      CIVIC_ROLE_MAX_TRUST
    );
    const nextDinarii = Math.max(0, finiteOr(campaign.dinarii, 0) + dinariiDelta);
    const nextEthical = clamp(
      finiteOr(campaign.ethicalScore, 0) + ethicalDelta,
      CIVIC_ROLE_MIN_ETHICAL,
      CIVIC_ROLE_MAX_ETHICAL
    );
    const nextDominance = clamp(
      finiteOr(campaign.dominance, 0) + dominanceDelta,
      CIVIC_ROLE_MIN_DOMINANCE,
      CIVIC_ROLE_MAX_DOMINANCE
    );

    const previousRole = campaign.civicRole;
    const previousXpByRole: Partial<Record<CivicRoleId, number>> =
      previousRole && isRecord(previousRole.xpByRole) ? previousRole.xpByRole : {};
    const previousTrustByRole: Partial<Record<CivicRoleId, number>> =
      previousRole && isRecord(previousRole.trustByRole) ? previousRole.trustByRole : {};
    const previousDutyCycles: Record<string, number> =
      previousRole && isRecord(previousRole.dutyCycles) ? previousRole.dutyCycles : {};

    const nextCivicRole: CivicRoleState = {
      ...(previousRole && isRecord(previousRole) ? previousRole : {}),
      xpByRole: { ...previousXpByRole, [roleId]: nextXp },
      trustByRole: { ...previousTrustByRole, [roleId]: nextTrust },
      dutyCycles: { ...previousDutyCycles, [duty.id]: cycle },
      lastResult: {
        dutyId: duty.id,
        choiceId: choice.id,
        label: choice.label,
        text: choice.outcome,
        cycle,
      },
    };

    const previousChronicle: PolityChronicleEntry[] = Array.isArray(campaign.polityChronicle)
      ? campaign.polityChronicle
      : [];
    const entry: PolityChronicleEntry = {
      id: `civic_${cycle}_${duty.id}_${choice.id}_${previousChronicle.length}`,
      cycle,
      tick: finiteOr(campaign.polityTick, 0),
      speakers: [role.name],
      kind: 'civic_life',
      headline: `Civic duty: ${duty.title}`,
      body: choice.outcome,
    };

    const signed = (value: number): string => `${value >= 0 ? '+' : ''}${value}`;
    const gains = [`${signed(xpDelta)} XP`, `${signed(trustDelta)} trust`];
    if (dinariiDelta !== 0) gains.push(`${signed(dinariiDelta)} DA`);
    if (ethicalDelta !== 0) gains.push(`${signed(ethicalDelta)} ethical standing`);
    if (dominanceDelta !== 0) gains.push(`${signed(dominanceDelta)} dominance`);
    const message = `You performed “${duty.title}” as ${role.name}. ${choice.outcome} (${gains.join(', ')})`;

    const nextCampaign: CampaignState = {
      ...campaign,
      civicRole: nextCivicRole,
      dinarii: nextDinarii,
      ethicalScore: nextEthical,
      dominance: nextDominance,
      // Newest-first, capped like the sibling engines' civic-life entries.
      polityChronicle: [entry, ...previousChronicle].slice(0, 24),
    };

    return {
      ok: true,
      state: nextCampaign,
      message,
      xpGained: xpDelta,
      trustGained: trustDelta,
    };
  } catch {
    return failure('The civic duty could not be performed.');
  }
}
