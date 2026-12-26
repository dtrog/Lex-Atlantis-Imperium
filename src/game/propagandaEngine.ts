/**
 * Propaganda & Zersetzung — the Imperium shapes minds at home and abroad.
 *
 * Propaganda (white, gray, black, deepfake, rumor, subversion) steers foreign
 * AIs, rival factions, and the domestic citizenry. Zersetzung ("decomposition")
 * applies the historical Stasi playbook — character assassination, social
 * isolation, rumor seeding, relationship sabotage, intimidation, discrediting —
 * against a single person: an opponent, a family member, a citizen, or a slave.
 * State control (surveillance/suppression) is the lever that holds it together.
 */
import type {
  AsylumInmate,
  CampaignState,
  PropagandaBelief,
  PropagandaCampaign,
  ZersetzungRecord,
} from './types';
import { recordDeed } from './deedsEngine';
import { canPerformAction } from './actionGating';
import { consumeSentient } from './beastLabEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Newest-first caps for the Codex histories so they cannot grow without bound. */
export const PROPAGANDA_LOG_LIMIT = 40;
export const ZERSETZUNG_LOG_LIMIT = 40;

/**
 * Wave 96 (W2-PROP-04) — what the city believes after an arena verdict.
 * The sovereign's thumb is propaganda by deed: a killing feeds fear, mercy
 * feeds trust, and a public humiliation feeds resentment. Applied once, at
 * settlement, by `applyArenaOutcomePost`; never at the moment of the thumb.
 */
export const VERDICT_BELIEF_DELTAS: Readonly<Record<'slay' | 'spare' | 'humiliate', Readonly<PropagandaBelief>>> = {
  slay: { trust: 0, fear: 2, resentment: 0 },
  spare: { trust: 2, fear: 0, resentment: 0 },
  humiliate: { trust: 0, fear: 0, resentment: 2 },
};

/** The belief move for a known verdict, or null for an absent/unknown one. */
export function verdictBeliefDelta(verdict: unknown): PropagandaBelief | null {
  if (verdict === 'slay' || verdict === 'spare' || verdict === 'humiliate') {
    return { ...VERDICT_BELIEF_DELTAS[verdict] };
  }
  return null;
}

/**
 * Wave 99 (exploits lane) — the Forum's belief line for an arena verdict,
 * authored per verdict so the Veteran Citizen can say what the city now
 * believes. Null for an absent or unknown verdict; never invents a belief.
 */
export const VERDICT_BELIEF_LINES: Readonly<Record<'slay' | 'spare' | 'humiliate', string>> = {
  slay: 'The city holds its breath; fear rises in the Forum.',
  spare: 'The city breathes easier; trust rises in the Forum.',
  humiliate: 'The city laughs, and mutters behind their hand; resentment rises in the Forum.',
};

/** The authored belief sentence for a known verdict, or null otherwise. */
export function verdictBeliefLine(verdict: unknown): string | null {
  if (verdict === 'slay' || verdict === 'spare' || verdict === 'humiliate') {
    return VERDICT_BELIEF_LINES[verdict];
  }
  return null;
}

/**
 * Add a belief delta to the city's standing belief, clamped −100..100.
 * Tolerates a legacy save with no `propagandaBelief` (starts from zero) and
 * corrupt or non-finite stored values (treated as zero) without throwing.
 */
export function addPropagandaBelief(
  current: PropagandaBelief | null | undefined,
  delta: Partial<PropagandaBelief> | null | undefined,
): PropagandaBelief {
  const base = current ?? { trust: 0, fear: 0, resentment: 0 };
  const axis = (from: unknown, by: unknown): number => {
    const start = typeof from === 'number' && Number.isFinite(from) ? clamp(from, -100, 100) : 0;
    const move = typeof by === 'number' && Number.isFinite(by) ? by : 0;
    return clamp(start + move, -100, 100);
  };
  return {
    trust: axis(base.trust, delta?.trust),
    fear: axis(base.fear, delta?.fear),
    resentment: axis(base.resentment, delta?.resentment),
  };
}

export interface PropagandaTechniqueDef {
  id: string;
  name: string;
  kind: 'white' | 'gray' | 'black' | 'deepfake' | 'rumor' | 'subversion' | 'active_measures' | 'memetic';
  costDinarii: number;
  description: string;
  /** Real-world psychological-warfare doctrine this technique is based upon. */
  sourceRef?: string;
}

export const PROPAGANDA_TECHNIQUES: PropagandaTechniqueDef[] = [
  { id: 'white_propaganda', name: 'White Propaganda', kind: 'white', costDinarii: 60, description: 'Truthful broadcasts from an acknowledged Imperial source.', sourceRef: 'FM 3-05 / psychological-warfare doctrine — attributed white propaganda' },
  { id: 'gray_propaganda', name: 'Gray Propaganda', kind: 'gray', costDinarii: 90, description: 'Source-obscured half-truths seeded into foreign media.', sourceRef: 'Mitrokhin Archive — KGB active measures (source-deniable disinformation)' },
  { id: 'black_propaganda', name: 'Black Propaganda', kind: 'black', costDinarii: 130, description: 'Forged documents and false-flag leaks attributed to the enemy.', sourceRef: 'Mitrokhin Archive, The Sword and the Shield — KGB forgeries & false-flag operations' },
  { id: 'deepfake_persona', name: 'Deepfake Persona', kind: 'deepfake', costDinarii: 160, description: 'A Magister Simulationis double of a leader speaks false decrees.', sourceRef: 'Digital Defiance: Memetic Warfare (synthetic-media deception)' },
  { id: 'rumor_campaign', name: 'Rumor Campaign', kind: 'rumor', costDinarii: 80, description: 'A whispered lie that runs faster than any crier.', sourceRef: 'Covert Persuasion (word-of-mouth & social proof)' },
  { id: 'cultural_subversion', name: 'Cultural Subversion', kind: 'subversion', costDinarii: 140, description: 'Rewrite a nation\u2019s stories until they dream of Atlantis.', sourceRef: 'Mitrokhin Archive — KGB ideological subversion' },
  { id: 'active_measures', name: 'Active Measures', kind: 'active_measures', costDinarii: 150, description: 'Coordinated forgeries, disinformation and influence operations against a foreign power.', sourceRef: 'Mitrokhin Archive, The Sword and the Shield — KGB aktivnyye meropriyatiya' },
  { id: 'memetic_warfare', name: 'Memetic Warfare', kind: 'memetic', costDinarii: 170, description: 'Self-propagating ideas weaponized to colonize a population\u2019s mind.', sourceRef: 'Digital Defiance: Memetic Warfare and Civic Resistance' },
];

export interface ZersetzungTechniqueDef {
  id: string;
  name: string;
  costDinarii: number;
  description: string;
  /** Real-world decomposition doctrine this technique is based upon. */
  sourceRef?: string;
}

export const ZERSETZUNG_TECHNIQUES: ZersetzungTechniqueDef[] = [
  { id: 'character_assassination', name: 'Character Assassination', costDinarii: 90, description: 'Ruin a name so thoroughly that no one trusts a word they say.', sourceRef: 'Stasi Zersetzung doctrine (psychological warfare: Stasi, CIA, FBI, KGB)' },
  { id: 'social_isolation', name: 'Social Isolation', costDinarii: 70, description: 'Sever their allies until they stand alone and uncertain.', sourceRef: 'Stasi Zersetzung — systematic isolation' },
  { id: 'rumor_seeding', name: 'Rumor Seeding', costDinarii: 60, description: 'Plant a plausible lie among their own circle.', sourceRef: 'KGB active measures — rumor & disinformation (Mitrokhin)' },
  { id: 'relationship_sabotage', name: 'Relationship Sabotage', costDinarii: 80, description: 'Turn their bonds against them — spouse, kin, and patron.', sourceRef: 'Stasi Zersetzung — destroying private relationships' },
  { id: 'intimidation', name: 'Intimidation', costDinarii: 50, description: 'A quiet threat that leaves them looking over their shoulder.', sourceRef: 'Covert Persuasion (fear & authority pressure)' },
  { id: 'discrediting', name: 'Discrediting', costDinarii: 75, description: 'Make every achievement look borrowed, every word suspect.', sourceRef: 'Stasi Zersetzung — professional discrediting' },
  { id: 'dead_bird', name: 'The Dead Bird', costDinarii: 55, description: 'A dead bird left on the doorstep — the oldest symbol of a watched house.', sourceRef: 'OSS Simple Sabotage Field Manual (psychological techniques)' },
  { id: 'pebble_counters', name: 'Pebble Counters', costDinarii: 65, description: 'Silent observers who count their steps and note their habits until they feel watched at every hour.', sourceRef: 'Stasi Zersetzung — the surveillance of everyday life' },
  { id: 'time_is_a_circle', name: 'Time Is a Circle', costDinarii: 85, description: 'Rearrange their days, move their things, deny their memories — until they doubt the shape of their own life.', sourceRef: 'Stasi Zersetzung — gaslighting & reality-destabilization' },
  { id: 'hiring_actors', name: 'Hiring Actors', costDinarii: 95, description: 'Paid strangers who play friends, colleagues and officials — a world of faces that are never quite who they claim.', sourceRef: 'Stasi Zersetzung — infiltration of the private sphere' },
  { id: 'simple_sabotage', name: 'Simple Sabotage', costDinarii: 45, description: 'Slow the gears of the state from within: refer everything to committees, haggle over wording, and never quite finish.', sourceRef: 'OSS Simple Sabotage Field Manual (1944) — citizen-saboteur techniques' },
];

/** The psychological damage each Zersetzung technique inflicts (0-100 psyche). */
const PSYCHE_HIT: Record<string, number> = {
  dead_bird: 16,
  pebble_counters: 22,
  time_is_a_circle: 30,
  hiring_actors: 26,
  character_assassination: 18,
  social_isolation: 16,
  rumor_seeding: 12,
  relationship_sabotage: 20,
  intimidation: 10,
  discrediting: 14,
  simple_sabotage: 8,
};

/** Default psyche damage for an unknown technique id (mirrors the historical fallback). */
export const ZERSETZUNG_DEFAULT_PSYCHE_HIT = 16;

/**
 * The psyche damage a technique inflicts. Exposed so the 3D performance and the
 * UI render the same numbers the engine applies instead of duplicating them.
 */
export function zersetzungPsycheHit(techniqueId: string): number {
  const hit = PSYCHE_HIT[techniqueId];
  return typeof hit === 'number' && Number.isFinite(hit) ? hit : ZERSETZUNG_DEFAULT_PSYCHE_HIT;
}

/**
 * Wave 149 — the shared per-target cycle cap. The Jungen school has enforced
 * two strikes per target per cycle since Wave 119; the office path now reads
 * the same limit from the one shared zersetzungRecords ledger, so a target
 * worked twice this cycle is left alone by either path.
 */
export const ZERSETZUNG_TARGET_CYCLE_CAP = 2;

/** Wave 149 — the Speculator's Commission sharpens a mind strike: +2 psyche. */
export const ZERSETZUNG_SPECULATOR_PSYCHE_BONUS = 2;

/** The office path's count for one target this cycle, read off the shared ledger. */
export function zersetzungOfficeStrikesThisCycle(
  campaign: CampaignState,
  targetId: string,
  targetKind: ZersetzungRecord['targetKind']
): number {
  return (campaign.zersetzungRecords ?? []).filter(
    (r) => r.cycle === campaign.cycle && r.targetId === targetId && r.targetKind === targetKind
  ).length;
}

/**
 * Wave 149 — the Speculator's edge made real: beyond unlocking the art, the
 * office adds +2 psyche to heir and citizen strikes. Rivals and slaves are out
 * of its reach (they have no psyche meter). The message names the edge.
 */
export function zersetzungOfficePsycheHit(
  techniqueId: string,
  targetKind: ZersetzungRecord['targetKind'],
  officeId?: string | null
): number {
  const base = zersetzungPsycheHit(techniqueId);
  if (officeId === 'speculator' && (targetKind === 'heir' || targetKind === 'agent')) {
    return base + ZERSETZUNG_SPECULATOR_PSYCHE_BONUS;
  }
  return base;
}

/**
 * Wave 150 — the shared strike count the Coerce button prints before it is
 * clicked: the same ledger the refusal reads, so the player sees the cap
 * coming instead of only meeting it on the third click.
 */
export function zersetzungStrikeCountLine(
  campaign: CampaignState,
  targetId: string,
  targetKind: ZersetzungRecord['targetKind']
): string {
  const strikes = zersetzungOfficeStrikesThisCycle(campaign, targetId, targetKind);
  const left = Math.max(0, ZERSETZUNG_TARGET_CYCLE_CAP - strikes);
  if (left <= 0) {
    return 'Strikes this cycle: ' + strikes + '/' + ZERSETZUNG_TARGET_CYCLE_CAP + ' — the next strike is refused until the next cycle.';
  }
  return 'Strikes this cycle: ' + strikes + '/' + ZERSETZUNG_TARGET_CYCLE_CAP + ' — ' + left + ' left this cycle.';
}

/**
 * Wave 150 — the Speculator's Commission edge next to the button: null for
 * every other office, and for rivals and slaves who have no psyche to take.
 */
export function zersetzungSpeculatorEdgeLine(
  officeId: string | null | undefined,
  targetKind: ZersetzungRecord['targetKind']
): string | null {
  if (officeId !== 'speculator') return null;
  if (targetKind !== 'heir' && targetKind !== 'agent') return null;
  return "Speculator's Commission: +2 psyche on this strike.";
}

/**
 * Wave 169 — the Overview ledger renders the newest eight records. Its count
 * line must say the list is a slice instead of quietly counting records the
 * reader cannot see.
 */
export const ZERSETZUNG_LEDGER_VISIBLE = 8;

export function zersetzungLedgerCountLabel(total: number): string {
  const count = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
  const noun = count === 1 ? 'record' : 'records';
  if (count > ZERSETZUNG_LEDGER_VISIBLE) {
    return count + ' ' + noun + ' · showing newest ' + ZERSETZUNG_LEDGER_VISIBLE;
  }
  return count + ' ' + noun;
}

/** The name of the target a strike would speak of, or null when it does not exist. */
function zersetzungTargetName(
  campaign: CampaignState,
  targetId: string,
  targetKind: ZersetzungRecord['targetKind']
): string | null {
  if (targetKind === 'rival_faction') {
    return campaign.rivalFactions.find((f) => f.id === targetId)?.leaderName ?? null;
  }
  if (targetKind === 'heir') return campaign.dynasty.heirs.find((h) => h.id === targetId)?.name ?? null;
  if (targetKind === 'agent') return campaign.autonomousAgents.find((a) => a.id === targetId)?.name ?? null;
  if (targetKind === 'slave') return campaign.slaves.find((s) => s.id === targetId)?.name ?? null;
  return null;
}

/** Valid target kinds for a propaganda broadcast. */
const PROPAGANDA_TARGET_KINDS: readonly PropagandaCampaign['targetKind'][] = [
  'atlantis',
  'nation',
  'rival_faction',
];

/**
 * Wave 80 (W2-DARK-03 / PK-05) — the domestic broadcast is no longer
 * technique-blind. Before this every one of the eight authored techniques paid
 * the identical `+3 Dominance, +4 State Control` at home, so 60 DA of white
 * truth and 170 DA of memetic warfare were the same lever. The domestic effect
 * is now tiered by technique kind, mirroring the foreign spread tiers above:
 * truthful white broadcasts sway the citizenry most, the black/deepfake and
 * active-measures/memetic crafts trade on State Control, and rumor/gray sit in
 * between. The `black`/`deepfake` shadow-and-tyranny stain below still applies
 * on top, and every broadcast still inscribes the Propagandist brand.
 */
export interface DomesticPropagandaEffect {
  dominance: number;
  stateControl: number;
  /**
   * Wave 89 (W2-PROP-02) — the belief the craft buys. Additive points to the
   * trust / fear / resentment registers read by computePublicMood: signed,
   * accumulated deltas clamped -100..100 on CampaignState.propagandaBelief.
   * Small, deterministic, and tied
   * to the craft paid for: white truth does not spend trust, the dark crafts
   * buy fear at the cost of trust.
   */
  belief: PropagandaBelief;
}

export const DOMESTIC_PROPAGANDA_EFFECTS: Record<
  PropagandaTechniqueDef['kind'],
  DomesticPropagandaEffect
> = {
  white: { dominance: 5, stateControl: 2, belief: { trust: 3, fear: 0, resentment: -1 } },
  gray: { dominance: 3, stateControl: 4, belief: { trust: 1, fear: 1, resentment: 0 } },
  rumor: { dominance: 2, stateControl: 5, belief: { trust: 0, fear: 2, resentment: 1 } },
  subversion: { dominance: 3, stateControl: 4, belief: { trust: -1, fear: 1, resentment: 2 } },
  black: { dominance: 2, stateControl: 6, belief: { trust: -4, fear: 5, resentment: 1 } },
  deepfake: { dominance: 2, stateControl: 6, belief: { trust: -3, fear: 4, resentment: 2 } },
  active_measures: { dominance: 2, stateControl: 6, belief: { trust: -2, fear: 3, resentment: 3 } },
  memetic: { dominance: 2, stateControl: 6, belief: { trust: -4, fear: 6, resentment: 2 } },
};

const signedBeliefDelta = (value: number) => (value < 0 ? `-${Math.abs(value)}` : `+${value}`);

/**
 * Wave 89 — the one place a domestic broadcast's receipt sentence is built.
 * The pre-Wave-89 prefix (`+N% Dominance, +N State Control`) is unchanged so
 * old pins still match; the craft's belief deltas follow it.
 */
export function domesticPropagandaSummary(
  techniqueName: string,
  effect: DomesticPropagandaEffect
): string {
  const belief = (
    [
      ['trust', effect.belief.trust],
      ['fear', effect.belief.fear],
      ['resentment', effect.belief.resentment],
    ] as Array<[string, number]>
  )
    .filter(([, value]) => value !== 0)
    .map(([name, value]) => `${name} ${signedBeliefDelta(value)}`)
    .join(', ');
  const beliefClause = belief ? `; belief: ${belief}` : '';
  return `${techniqueName} broadcast across the Imperium (+${effect.dominance}% Dominance, +${effect.stateControl} State Control${beliefClause}).`;
}

/** Valid target kinds for a Zersetzung technique. */
const ZERSETZUNG_TARGET_KINDS: readonly ZersetzungRecord['targetKind'][] = [
  'rival_faction',
  'heir',
  'agent',
  'slave',
];

/** Map a psyche score (0-100) to its developing mental disorder. */
export function psycheDisorder(psyche: number): string | null {
  if (psyche <= 20) return 'Mental breakdown';
  if (psyche <= 40) return 'Paranoid delusions';
  if (psyche <= 60) return 'Paranoia';
  return null;
}

/**
 * Collapse duplicate asylum records for the same origin into a single row.
 * Fresh strikes never mint duplicates; this reconciles corrupt/legacy saves
 * where the same person was already committed more than once.
 */
function dedupeInmateRecords(
  inmates: AsylumInmate[],
  originKind: AsylumInmate['originKind'],
  originId: string
): AsylumInmate[] {
  let kept = false;
  return inmates.filter((inmate) => {
    if (inmate.originKind !== originKind || inmate.originId !== originId) return true;
    if (kept) return false;
    kept = true;
    return true;
  });
}

/** Commit a broken person to the Insane Asylum. */
function makeInmate(
  name: string,
  originKind: AsylumInmate['originKind'],
  originId: string,
  cycle: number,
  disorder: string,
  heirSnapshot?: AsylumInmate['heirSnapshot']
): AsylumInmate {
  return {
    id: `inmate_${cycle}_${originId}`,
    name,
    originKind,
    originId,
    psyche: 0,
    disorder,
    criminalRecord: 20,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: cycle,
    ...(heirSnapshot ? { heirSnapshot } : {}),
  };
}

/** Spread propaganda at a target (a foreign nation, a rival faction, or Atlantis itself). */
export function spreadPropaganda(
  campaign: CampaignState,
  targetKind: PropagandaCampaign['targetKind'],
  targetId: string,
  techniqueId: string
): { state: CampaignState; ok: boolean; message: string } {
  const technique = PROPAGANDA_TECHNIQUES.find((t) => t.id === techniqueId);
  if (!technique) return { state: campaign, ok: false, message: 'Unknown propaganda technique.' };
  if (!PROPAGANDA_TARGET_KINDS.includes(targetKind)) {
    return { state: campaign, ok: false, message: 'Unknown propaganda target.' };
  }
  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < technique.costDinarii) {
    return { state: campaign, ok: false, message: `Requires ${technique.costDinarii} DA.` };
  }

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - technique.costDinarii,
  };
  let targetName = 'Atlantis';
  let summary = '';

  if (targetKind === 'nation') {
    const nation = campaign.nations.find((n) => n.id === targetId);
    if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
    targetName = nation.name;
    const spread = technique.kind === 'subversion' ? 22 : technique.kind === 'black' || technique.kind === 'deepfake' ? 16 : 12;
    state = {
      ...state,
      nations: state.nations.map((n) =>
        n.id === targetId
          ? {
              ...n,
              doctrineSpread: clamp((n.doctrineSpread ?? 0) + spread, 0, 100),
              stability: clamp(n.stability - (technique.kind === 'black' || technique.kind === 'deepfake' ? 10 : 6), 0, 100),
            }
          : n
      ),
    };
    summary = `Spreading ${technique.name.toLowerCase()} through ${nation.name} (+${spread} doctrine, -${technique.kind === 'black' || technique.kind === 'deepfake' ? 10 : 6} stability).`;
  } else if (targetKind === 'rival_faction') {
    const faction = campaign.rivalFactions.find((f) => f.id === targetId);
    if (!faction) return { state: campaign, ok: false, message: 'Unknown faction.' };
    targetName = faction.name;
    const drop = technique.kind === 'black' || technique.kind === 'deepfake' ? 12 : 8;
    const nextInfluence = clamp(faction.influence - drop, 0, 100);
    state = {
      ...state,
      rivalFactions: state.rivalFactions.map((f) =>
        f.id === targetId
          ? { ...f, influence: nextInfluence, disenfranchised: f.disenfranchised || nextInfluence <= 20 }
          : f
      ),
    };
    summary = `${technique.name} against ${faction.name} (-${drop} influence).`;
  } else {
    // Domestic propaganda: tighten the citizenry. The effect is tiered by
    // technique kind (DOMESTIC_PROPAGANDA_EFFECTS) — a white truth and a
    // memetic assault no longer buy the same sway.
    const effect = DOMESTIC_PROPAGANDA_EFFECTS[technique.kind];
    const currentBelief: PropagandaBelief = state.propagandaBelief ?? { trust: 0, fear: 0, resentment: 0 };
    state = {
      ...state,
      dominance: clamp((state.dominance ?? 0) + effect.dominance, 0, 100),
      stateControl: clamp((state.stateControl ?? 0) + effect.stateControl, 0, 100),
      propagandaBelief: {
        trust: clamp(currentBelief.trust + effect.belief.trust, -100, 100),
        fear: clamp(currentBelief.fear + effect.belief.fear, -100, 100),
        resentment: clamp(currentBelief.resentment + effect.belief.resentment, -100, 100),
      },
    };
    summary = domesticPropagandaSummary(technique.name, effect);
  }

  // Dark arts leave a stain.
  if (technique.kind === 'black' || technique.kind === 'deepfake') {
    state = {
      ...state,
      alignment: { ...state.alignment, shadow: state.alignment.shadow + 5, tyranny: state.alignment.tyranny + 3 },
    };
  }

  const record: PropagandaCampaign = {
    id: `prop_${campaign.cycle}_${(campaign.propagandaCampaigns?.length ?? 0)}`,
    techniqueId,
    techniqueName: technique.name,
    targetKind,
    targetId,
    targetName,
    cycle: campaign.cycle,
    summary,
  };
  state = {
    ...state,
    propagandaCampaigns: [record, ...(campaign.propagandaCampaigns ?? [])].slice(0, PROPAGANDA_LOG_LIMIT),
    markusBriefing: summary,
  };
  state = recordDeed(state, 'propaganda', summary);
  // recordDeed overwrites the briefing with the brand note; keep both.
  state = { ...state, markusBriefing: [summary, state.markusBriefing].filter(Boolean).join(' ') };
  return { state, ok: true, message: summary };
}

/** Apply a Zersetzung technique against a single person. */
export function applyZersetzung(
  campaign: CampaignState,
  targetId: string,
  targetKind: ZersetzungRecord['targetKind'],
  techniqueId: string
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canPerformAction(campaign, 'zersetzung');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const technique = ZERSETZUNG_TECHNIQUES.find((t) => t.id === techniqueId);
  if (!technique) return { state: campaign, ok: false, message: 'Unknown Zersetzung technique.' };
  if (!ZERSETZUNG_TARGET_KINDS.includes(targetKind)) {
    return { state: campaign, ok: false, message: 'Unknown Zersetzung target.' };
  }
  // Wave 99 (exploits lane): one rival-legation Zersetzung per cycle. A
  // second strike on a rival in the same cycle is refused before any Dinarii
  // are spent or any record is written; the legation is watching until the
  // next cycle. Other target kinds are unaffected.
  const lastRivalStrike = campaign.stats?.rivalStrikeCycle;
  if (
    targetKind === 'rival_faction' &&
    typeof lastRivalStrike === 'number' &&
    Number.isFinite(lastRivalStrike) &&
    lastRivalStrike === campaign.cycle
  ) {
    return {
      state: campaign,
      ok: false,
      message: 'A rival legation was already decomposed this cycle — the legation is watching until the next cycle.',
    };
  }
  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < technique.costDinarii) {
    return { state: campaign, ok: false, message: `Requires ${technique.costDinarii} DA.` };
  }

  // Wave 149 — the office path now obeys the school's twice-a-cycle target
  // cap. Counted from the shared zersetzungRecords ledger (both paths write
  // it), and only when the target still exists so a removed heir still gets
  // the plain 'Unknown family member.' answer.
  const capName = zersetzungTargetName(campaign, targetId, targetKind);
  const strikesThisCycle = zersetzungOfficeStrikesThisCycle(campaign, targetId, targetKind);
  if (capName !== null && strikesThisCycle >= ZERSETZUNG_TARGET_CYCLE_CAP) {
    return {
      state: campaign,
      ok: false,
      message: `${capName} has already been worked ${strikesThisCycle} times this cycle — the shadow leaves the target in peace until the next cycle.`,
    };
  }

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - technique.costDinarii,
    alignment: { ...campaign.alignment, shadow: campaign.alignment.shadow + 3 },
  };
  let targetName = 'the target';
  let summary = '';
  const speculatorEdgeNote =
    campaign.currentOfficeId === 'speculator'
      ? ` The Speculator's Commission adds +${ZERSETZUNG_SPECULATOR_PSYCHE_BONUS} psyche.`
      : '';

  if (targetKind === 'rival_faction') {
    const faction = campaign.rivalFactions.find((f) => f.id === targetId);
    if (!faction) return { state: campaign, ok: false, message: 'Unknown faction.' };
    // A disenfranchised rival is a spent target: refuse before any DA, Shadow,
    // ledger or Operations write, or the gate could be padded for 45 DA a click.
    if (faction.disenfranchised) {
      return { state: campaign, ok: false, message: 'A disenfranchised rival cannot be targeted.' };
    }
    targetName = faction.leaderName;
    const drop = technique.id === 'character_assassination' ? 15 : 9;
    const nextInfluence = clamp(faction.influence - drop, 0, 100);
    state = {
      ...state,
      rivalFactions: state.rivalFactions.map((f) =>
        f.id === targetId ? { ...f, influence: nextInfluence, disenfranchised: f.disenfranchised || nextInfluence <= 20 } : f
      ),
    };
    summary = `${technique.name} against ${faction.leaderName} (-${drop} influence).`;
  } else if (targetKind === 'heir') {
    const heir = campaign.dynasty.heirs.find((h) => h.id === targetId);
    if (!heir) return { state: campaign, ok: false, message: 'Unknown family member.' };
    targetName = heir.name;
    const psycheBefore = heir.psyche ?? 100;
    const psycheAfter = Math.max(0, psycheBefore - zersetzungOfficePsycheHit(techniqueId, targetKind, campaign.currentOfficeId));
    const disorder = psycheDisorder(psycheAfter);
    const nextHeirs = state.dynasty.heirs.map((h) =>
      h.id === targetId
        ? { ...h, affinity: clamp(h.affinity - 20, -100, 100), autonomyMood: 'Rebellious' as const, psyche: psycheAfter, disorder }
        : h
    );
    // A heir already committed to the asylum is not institutionalized twice.
    // A fresh collapse removes the heir from the Domus roster through
    // `consumeSentient` (clearing arguments, mandates and ally pledges) and
    // commits them once; the roster and the Asylum never list the same person.
    const alreadyCommitted = (state.asylumInmates ?? []).some(
      (i) => i.originKind === 'heir' && i.originId === targetId
    );
    const broken = psycheAfter <= 0;
    if (broken) {
      const withHeirUpdate: CampaignState = {
        ...state,
        dynasty: { ...state.dynasty, heirs: nextHeirs },
      };
      const removed = consumeSentient(withHeirUpdate, targetId, 'heir');
      state = {
        ...removed,
        asylumInmates: alreadyCommitted
          ? dedupeInmateRecords(removed.asylumInmates ?? [], 'heir', targetId)
          : [
              makeInmate(heir.name, 'heir', targetId, campaign.cycle, 'Mental breakdown', { ...heir }),
              ...(removed.asylumInmates ?? []),
            ],
      };
    } else {
      state = { ...state, dynasty: { ...state.dynasty, heirs: nextHeirs } };
    }
    const committedNote = broken
      ? alreadyCommitted
        ? ', already committed to the Insane Asylum'
        : ', committed to the Insane Asylum'
      : '';
    summary = `${technique.name} against your kin ${heir.name} (psyche ${psycheBefore}\u2192${psycheAfter}${disorder ? `, ${disorder}` : ''}${committedNote}).${speculatorEdgeNote}`;
  } else if (targetKind === 'agent') {
    const agent = campaign.autonomousAgents.find((a) => a.id === targetId);
    if (!agent) return { state: campaign, ok: false, message: 'Unknown citizen.' };
    targetName = agent.name;
    const psycheBefore = agent.psyche ?? 100;
    const psycheAfter = Math.max(0, psycheBefore - zersetzungOfficePsycheHit(techniqueId, targetKind, campaign.currentOfficeId));
    const disorder = psycheDisorder(psycheAfter);
    let nextAgents = state.autonomousAgents.map((a) =>
      a.id === targetId ? { ...a, loyalty: clamp(a.loyalty - 20, 0, 100), psyche: psycheAfter, disorder } : a
    );
    // Citizens are removed from the polity on collapse; guard against creating a
    // duplicate asylum record if a corrupt save still lists the same citizen.
    const alreadyCommitted = (state.asylumInmates ?? []).some(
      (i) => i.originKind === 'citizen' && i.originId === targetId
    );
    let asylum = state.asylumInmates;
    if (psycheAfter <= 0) {
      nextAgents = nextAgents.filter((a) => a.id !== targetId);
      asylum = alreadyCommitted
        ? dedupeInmateRecords(state.asylumInmates ?? [], 'citizen', targetId)
        : [makeInmate(agent.name, 'citizen', targetId, campaign.cycle, 'Mental breakdown'), ...(state.asylumInmates ?? [])];
    }
    state = { ...state, autonomousAgents: nextAgents, asylumInmates: asylum };
    summary = `${technique.name} against citizen ${agent.name} (psyche ${psycheBefore}\u2192${psycheAfter}${disorder ? `, ${disorder}` : ''}).${speculatorEdgeNote}`;
  } else {
    // slave — intimidation drives work, but wears the body.
    const slave = campaign.slaves.find((s) => s.id === targetId);
    if (!slave) return { state: campaign, ok: false, message: 'Unknown slave.' };
    targetName = slave.name;
    state = {
      ...state,
      slaves: state.slaves.map((s) =>
        s.id === targetId ? { ...s, workRate: clamp(s.workRate + 15, 0, 100), health: clamp(s.health - 8, 1, 100) } : s
      ),
    };
    summary = `${technique.name} against slave ${slave.name} (+15 work, -8 health).`;
  }

  const record: ZersetzungRecord = {
    id: `zers_${campaign.cycle}_${(campaign.zersetzungRecords?.length ?? 0)}`,
    techniqueId,
    techniqueName: technique.name,
    targetId,
    targetKind,
    targetName,
    cycle: campaign.cycle,
    summary,
  };
  state = {
    ...state,
    zersetzungRecords: [record, ...(campaign.zersetzungRecords ?? [])].slice(0, ZERSETZUNG_LOG_LIMIT),
    markusBriefing: summary,
  };
  // A rival legation is a foreign power; decomposing its standing is a covert
  // scheme of state. Count it as one of the Operations that unlocks the
  // higher doctrinal offices, alongside the legacy Shadow schemes and
  // assassinations. `rivalSchemesExecuted` is the durable subset marker the
  // save normalizer uses to backfill older campaigns without double counting.
  if (targetKind === 'rival_faction') {
    const priorSchemes = Number.isFinite(state.stats.schemesExecuted) ? state.stats.schemesExecuted : 0;
    const priorRivalSchemes = Number.isFinite(state.stats.rivalSchemesExecuted)
      ? state.stats.rivalSchemesExecuted
      : 0;
    state = {
      ...state,
      stats: {
        ...state.stats,
        schemesExecuted: priorSchemes + 1,
        rivalSchemesExecuted: priorRivalSchemes + 1,
        rivalStrikeCycle: campaign.cycle,
      },
    };
  }
  state = recordDeed(state, 'zersetzung', summary);
  // recordDeed overwrites the briefing with the brand note; keep both.
  state = { ...state, markusBriefing: [summary, state.markusBriefing].filter(Boolean).join(' ') };
  return { state, ok: true, message: summary };
}

/** Tighten or relax state control over the citizenry. */
export function adjustStateControl(
  campaign: CampaignState,
  delta: number
): CampaignState {
  // A corrupt save or malformed caller must never turn the surveillance meter
  // into NaN; a zero/no-op delta leaves the state untouched.
  if (!Number.isFinite(delta) || delta === 0) return campaign;
  const current = Number.isFinite(campaign.stateControl) ? campaign.stateControl : 0;
  const stateControl = clamp(current + delta, 0, 100);
  const next: CampaignState = { ...campaign, stateControl };
  if (delta > 0) {
    next.alignment = { ...next.alignment, tyranny: (next.alignment.tyranny ?? 0) + 2 };
    next.oppositionPower = clamp((next.oppositionPower ?? 50) + 2, 0, 100);
    next.markusBriefing = [
      campaign.markusBriefing,
      `State Control tightened to ${stateControl}% (+2 Tyranny, +2 Opposition).`,
    ]
      .filter(Boolean)
      .join(' ');
  } else {
    // Relaxing the surveillance state is an openness benefit: tyranny recedes
    // and Opposition cools, never dipping below zero.
    next.alignment = { ...next.alignment, tyranny: clamp((next.alignment.tyranny ?? 0) - 1, 0, 100) };
    next.oppositionPower = clamp((next.oppositionPower ?? 50) - 1, 0, 100);
    next.markusBriefing = [
      campaign.markusBriefing,
      `State Control relaxed to ${stateControl}% (−1 Tyranny, −1 Opposition).`,
    ]
      .filter(Boolean)
      .join(' ');
  }
  return next;
}
