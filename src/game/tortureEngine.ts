/**
 * Torture Dungeon — captured enemies are brought to the player, who may break
 * them for intelligence or make examples of them as a deterrent. Techniques are
 * gated by the Executioner, Interrogator and Torturer offices and each carries
 * an ethical cost and a reputation (brand) price.
 */
import type { CampaignState, DoctrinalOfficeId, Prisoner } from './types';
import { AUDIENCE_AUTHORITIES } from './audienceEngine';
import { recordDeed } from './deedsEngine';
import { recordRemains } from './undertakerEngine';
import { depositAtrocityDebt } from './atrocityDebt';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Treat undefined/NaN/Infinity as a safe fallback so corrupt captives cannot mint NaN DA. */
const num = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

/** Stable note prefix marking a graded torture act (see `applyTortureAct` cooldown). */
const TORTURE_ACT_NOTE_PREFIX = 'Performed a torture act';

export interface TortureTechnique {
  id: string;
  name: string;
  infoYield: number; // multiplier on prisoner.infoValue → DA
  deterrence: number; // 0-100 deterrent effect
  ethicalCost: number; // negative ethical score
  /** Coercive techniques yield unreliable intel and plant an atrocity debt. */
  coercive: boolean;
  requiresOffice?: DoctrinalOfficeId;
  description: string;
  /** Real-world interrogation doctrine this technique is based upon. */
  sourceRef?: string;
}

export const TORTURE_TECHNIQUES: TortureTechnique[] = [
  { id: 'cold_interrogation', name: 'Cold Interrogation', infoYield: 0.6, deterrence: 0, ethicalCost: 2, coercive: false, description: 'Verbal pressure alone. Clean enough to deny.', sourceRef: 'KUBARK (1963) §VIII Non-coercive interrogation — rapport' },
  { id: 'truth_serum', name: 'Truth Serum', infoYield: 0.8, deterrence: 10, ethicalCost: 6, coercive: false, description: 'Pharmacological loosening of the tongue.', sourceRef: 'KUBARK §IX-J Narcosis' },
  { id: 'aether_coil', name: 'Aether Coil', infoYield: 2.0, deterrence: 30, ethicalCost: 12, coercive: true, requiresOffice: 'executioner', description: 'Aether burns nerve and memory alike.', sourceRef: 'KUBARK §IX-G Debility / §IX-H Pain' },
  { id: 'iron_chair', name: 'The Iron Chair', infoYield: 1.1, deterrence: 50, ethicalCost: 18, coercive: true, requiresOffice: 'interrogator', description: 'Screams carry far through the dungeon stone.', sourceRef: 'KUBARK §IX-H Pain' },
  { id: 'the_wheel', name: 'The Wheel', infoYield: 1.2, deterrence: 70, ethicalCost: 25, coercive: true, requiresOffice: 'interrogator', description: 'A public geometry of pain and obedience.', sourceRef: 'KUBARK §IX-H Pain (deterrent spectacle)' },
  { id: 'mirror_soul', name: 'Mirror of the Soul', infoYield: 1.5, deterrence: 90, ethicalCost: 40, coercive: true, requiresOffice: 'torturer', description: 'The Speculum Mentis turned against the enemy mind itself.', sourceRef: 'KUBARK §IX regression of the personality' },
  { id: 'kubark_debility', name: 'Debility', infoYield: 1.0, deterrence: 40, ethicalCost: 16, coercive: true, requiresOffice: 'interrogator', description: 'Prolonged privation that saps the body and the will together.', sourceRef: 'KUBARK §IX-G Debility (DDD: debility–dependency–dread)' },
  { id: 'kubark_sensory', name: 'Sensory Deprivation', infoYield: 1.2, deterrence: 45, ethicalCost: 22, coercive: true, requiresOffice: 'interrogator', description: 'Isolation in darkness and silence until the mind unmoors.', sourceRef: 'KUBARK §IX-E Deprivation of Sensory Stimuli' },
  { id: 'kubark_dread', name: 'Dread', infoYield: 1.1, deterrence: 55, ethicalCost: 20, coercive: true, requiresOffice: 'interrogator', description: 'Threats and fear, wielded coldly to shatter resistance.', sourceRef: 'KUBARK §IX-F Threats and Fear' },
  { id: 'gudjonsson_suggestibility', name: 'Interrogative Suggestibility', infoYield: 0.9, deterrence: 15, ethicalCost: 8, coercive: false, description: 'Plant the confession until the prisoner believes it is their own.', sourceRef: 'Gudjonsson, The Psychology of Interrogations and Confessions (suggestibility & compliance)' },
];

const PRISONER_NAMES = ['Vandrel', 'Orsina', 'Kael', 'Sylva', 'Rhenn', 'Issa', 'Corvin', 'Marra', 'Tullio', 'Naev'];

/**
 * Wave 200 — who the Torture Dungeon can receive. The throne's writ runs past
 * the cells: every living citizen (autonomous agents, the dynasty and consort,
 * the living household slaves, the family psychiatrist, pets) plus the
 * Audience authorities. Markus Vellus is the one authority left off the roster:
 * he is a hologram. The struck target is always first so a landed Jungen
 * torture / mind-rite still preselects its victim. The sovereign is not
 * offered against themselves. Legacy saves with missing rosters are tolerated;
 * blanks and repeated names are dropped.
 */
export function tortureDungeonRoster(
  campaign: CampaignState | null | undefined,
  struckName?: string | null,
): string[] {
  const roster: string[] = [];
  const seen = new Set<string>();
  const add = (raw: string | null | undefined) => {
    const name = typeof raw === 'string' ? raw.trim() : '';
    if (!name || seen.has(name)) return;
    seen.add(name);
    roster.push(name);
  };

  add(struckName);
  for (const p of campaign?.prisoners ?? []) add(p?.name);
  for (const a of campaign?.autonomousAgents ?? []) add(a?.name);
  for (const h of campaign?.dynasty?.heirs ?? []) add(h?.name);
  add(campaign?.dynasty?.spouseName);
  for (const s of campaign?.slaves ?? []) if ((s?.health ?? 100) > 0) add(s?.name);
  if (campaign?.familyPsychiatrist?.hired) add('the family psychiatrist');
  for (const authority of AUDIENCE_AUTHORITIES) {
    if (authority.id !== 'manus_velium') add(authority.speakerName);
  }
  for (const pet of campaign?.pets ?? []) add(pet?.name);

  return roster;
}

/** Capture an enemy and bring them to the dungeon. */
export function capturePrisoner(
  campaign: CampaignState,
  nationId: string,
  source: Prisoner['source']
): CampaignState {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return campaign;
  const idx = (campaign.prisoners ?? []).length;
  const prisoner: Prisoner = {
    id: `prisoner_${campaign.cycle}_${idx}`,
    name: `${PRISONER_NAMES[(campaign.cycle + idx) % PRISONER_NAMES.length]} ${campaign.cycle}-${idx + 1}`,
    originNationId: nation.id,
    originNationName: nation.name,
    source,
    capturedCycle: campaign.cycle,
    infoValue: clamp(20 + num(nation.regulatoryGrip) + idx * 3, 20, 100),
    broken: false,
  };
  return {
    ...campaign,
    prisoners: [...(campaign.prisoners ?? []), prisoner],
    markusBriefing: `${prisoner.name} of ${nation.name} has been dragged to your torture dungeon. Break them, or make an example.`,
  };
}

/** Interrogate a prisoner for intelligence. */
export function interrogatePrisoner(
  campaign: CampaignState,
  prisonerId: string,
  techniqueId: string
): { state: CampaignState; ok: boolean; message: string } {
  const prisoner = (campaign.prisoners ?? []).find((p) => p.id === prisonerId);
  if (!prisoner) return { state: campaign, ok: false, message: 'Prisoner not found.' };
  if (prisoner.broken) return { state: campaign, ok: false, message: 'This prisoner has already been broken.' };
  const technique = TORTURE_TECHNIQUES.find((t) => t.id === techniqueId);
  if (!technique) return { state: campaign, ok: false, message: 'Unknown technique.' };
  if (technique.requiresOffice && campaign.currentOfficeId !== technique.requiresOffice && campaign.currentOfficeId !== 'imperator') {
    return { state: campaign, ok: false, message: `Requires the office of ${technique.requiresOffice.replace(/_/g, ' ')}.` };
  }

  const infoValue = clamp(num(prisoner.infoValue, 20), 0, 100);
  const intel = Math.round(infoValue * technique.infoYield);
  const officeBonus = campaign.currentOfficeId === 'interrogator' || campaign.currentOfficeId === 'torturer' ? 1.5 : 1;
  const coercive = technique.coercive === true;
  // Coercive techniques loosen tongues, not truths: the intel they yield is
  // unreliable (worth half) and plants an atrocity debt that comes due later.
  const reward = Math.round(intel * 2 * officeBonus * (coercive ? 0.5 : 1));

  let state: CampaignState = {
    ...campaign,
    dinarii: num(campaign.dinarii) + reward,
    prisoners: campaign.prisoners.map((p) => (p.id === prisonerId ? { ...p, broken: true } : p)),
    ethicalScore: clamp(num(campaign.ethicalScore) - technique.ethicalCost, -100, 100),
    alignment: {
      ...campaign.alignment,
      tyranny: num(campaign.alignment?.tyranny) + 2,
      shadow: num(campaign.alignment?.shadow) + 3,
    },
    markusBriefing: `${prisoner.name} broke under ${technique.name} and yielded ${reward} DA in intelligence.${coercive ? ' The intel is unreliable — pain loosens tongues, not truths.' : ''} The court notes the method.`,
  };
  if (coercive) {
    state = depositAtrocityDebt(state, 'torture', infoValue, `Interrogated ${prisoner.name} with ${technique.name}.`);
  }
  state = recordDeed(state, 'torture', `Interrogated ${prisoner.name} with ${technique.name}.`);
  return {
    state,
    ok: true,
    message: coercive
      ? `Extracted ${reward} DA of unreliable intelligence from ${prisoner.name} — the families will remember.`
      : `Extracted ${reward} DA of intelligence from ${prisoner.name}.`,
  };
}

/** Make an example of a prisoner as a deterrent. */
export function makeExample(
  campaign: CampaignState,
  prisonerId: string
): { state: CampaignState; ok: boolean; message: string } {
  const prisoner = (campaign.prisoners ?? []).find((p) => p.id === prisonerId);
  if (!prisoner) return { state: campaign, ok: false, message: 'Prisoner not found.' };

  // Wave 78 (W2-DARK-02) — the deterrent is office-bound. Before this the
  // Torturer's graded `mirror_soul` technique fired for ANY holder, even the
  // Executioner, whose own `public_example` practice (+4 dominance, −3 imperial
  // suspicion, −4 ethical score, +2 tyranny, −2 origin stability) was bypassed.
  const office = campaign.currentOfficeId;
  if (office !== 'torturer' && office !== 'executioner' && office !== 'imperator') {
    return {
      state: campaign,
      ok: false,
      message: 'Only the Torturer, Executioner or Imperator may make a public example.',
    };
  }

  if (office === 'executioner') {
    // The Executioner's own `public_example` practice — the graded Torturer
    // technique never fires under this office.
    let state: CampaignState = {
      ...campaign,
      prisoners: campaign.prisoners.filter((p) => p.id !== prisonerId),
      dominance: clamp(num(campaign.dominance) + 4, 0, 100),
      imperialSuspicion: clamp(num(campaign.imperialSuspicion) - 3, 0, 100),
      nations: campaign.nations.map((n) =>
        n.id === prisoner.originNationId ? { ...n, stability: clamp(n.stability - 2, 0, 100) } : n
      ),
      ethicalScore: clamp(num(campaign.ethicalScore) - 4, -100, 100),
      alignment: {
        ...campaign.alignment,
        tyranny: num(campaign.alignment?.tyranny) + 2,
      },
      markusBriefing: `${prisoner.name} was made an example before the Imperium — ${prisoner.originNationName} will not soon forget the spectacle.`,
    };
    state = recordDeed(state, 'execution', `Made an example of ${prisoner.name}.`);
    state = recordRemains(state, { name: prisoner.name, kind: 'prisoner', cause: 'made an example before the Imperium', location: 'the marble' });
    return {
      state,
      ok: true,
      message: `The Executioner makes a public example of ${prisoner.name}: dominance +4, imperial suspicion −3, tyranny +2, ethical score −4, origin stability −2. An execution deed and a body for the marble remain. The prisoner is gone.`,
    };
  }

  // Torturer / Imperator — the maximum-deterrence technique (mirror_soul).
  const technique = TORTURE_TECHNIQUES.reduce((max, t) => (t.deterrence > max.deterrence ? t : max)); // fullest deterrent
  const deterrent = technique.deterrence;

  let state: CampaignState = {
    ...campaign,
    prisoners: campaign.prisoners.filter((p) => p.id !== prisonerId),
    dominance: clamp(num(campaign.dominance) + Math.round(deterrent / 20), 0, 100),
    oppositionPower: clamp(num(campaign.oppositionPower, 50) - Math.round(deterrent / 20), 0, 100),
    nations: campaign.nations.map((n) =>
      n.id === prisoner.originNationId ? { ...n, stability: clamp(n.stability - Math.round(deterrent / 15), 0, 100) } : n
    ),
    ethicalScore: clamp(num(campaign.ethicalScore) - technique.ethicalCost, -100, 100),
    alignment: {
      ...campaign.alignment,
      tyranny: num(campaign.alignment?.tyranny) + 4,
      shadow: num(campaign.alignment?.shadow) + 4,
    },
    markusBriefing: `${prisoner.name} was made an example before the Imperium — ${prisoner.originNationName} will not soon forget the spectacle.`,
  };
  state = recordDeed(state, 'execution', `Made an example of ${prisoner.name}.`);
  state = recordRemains(state, { name: prisoner.name, kind: 'prisoner', cause: 'made an example before the Imperium', location: 'the marble' });
  return { state, ok: true, message: `${prisoner.name} made an example (deterrence ${deterrent}).` };
}

/**
 * Beast-assisted interrogation — the interspecies war-stock bred for combat is
 * loosed upon a prisoner. A bred or mutated beast is far more terrifying and
 * breaks a captive faster, yielding greater intelligence.
 */
export function beastInterrogation(
  campaign: CampaignState,
  prisonerId: string,
  beastId: string
): { state: CampaignState; ok: boolean; message: string } {
  const prisoner = (campaign.prisoners ?? []).find((p) => p.id === prisonerId);
  if (!prisoner) return { state: campaign, ok: false, message: 'Prisoner not found.' };
  if (prisoner.broken) return { state: campaign, ok: false, message: 'This prisoner has already been broken.' };
  const beast = campaign.pets.find((b) => b.id === beastId);
  if (!beast) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (!beast.tamed) return { state: campaign, ok: false, message: 'Tame the beast first.' };

  const mutations = Array.isArray(beast.mutations) ? beast.mutations : [];
  const generation = Math.max(0, num(beast.generation));
  const bred = generation >= 1 || mutations.length > 0;
  const terror = Math.max(0, num(beast.stats?.attack)) + mutations.length * 5 + generation * 3;
  const infoValue = clamp(num(prisoner.infoValue, 20), 0, 100);
  const intel = Math.round(infoValue * (1 + terror / 100) * (bred ? 1.4 : 1));
  const officeBonus = campaign.currentOfficeId === 'interrogator' || campaign.currentOfficeId === 'torturer' ? 1.4 : 1;
  const reward = Math.round(intel * 2.2 * officeBonus);

  let state: CampaignState = {
    ...campaign,
    dinarii: num(campaign.dinarii) + reward,
    prisoners: campaign.prisoners.map((p) => (p.id === prisonerId ? { ...p, broken: true } : p)),
    pets: campaign.pets.map((b) => (b.id === beastId ? { ...b, loyalty: clamp(num(b.loyalty) + 6, 0, 100) } : b)),
    ethicalScore: clamp(num(campaign.ethicalScore) - (bred ? 24 : 18), -100, 100),
    alignment: {
      ...campaign.alignment,
      tyranny: num(campaign.alignment?.tyranny) + 3,
      shadow: num(campaign.alignment?.shadow) + 4,
    },
    markusBriefing: `${beast.name} was loosed upon ${prisoner.name} — the prisoner broke in terror and yielded ${reward} DA of intelligence.`,
  };
  state = recordDeed(state, 'torture', `Used ${beast.name} to interrogate ${prisoner.name}.`);
  // Beast-assisted interrogation is coercive: it also queues a deferred
  // Atrocity Debt, harsher when the beast is bred or mutated.
  state = depositAtrocityDebt(
    state,
    'torture',
    clamp(infoValue + (bred ? 15 : 0), 0, 100),
    `Loosed ${beast.name} upon ${prisoner.name}.`
  );
  return { state, ok: true, message: state.markusBriefing };
}

/** The graded outcome of a described torture/execution act. */
export interface TortureActResult {
  wickedness: number; // 0-100
  deterrence: number; // 0-100
  dinariiReward: number;
  ethicalDelta: number; // negative
  spreadAbroad: number; // 0-100
  speech: string;
}

const TORTURE_SEVERE_WORDS = [
  'flay', 'burn', 'wheel', 'acid', 'eye', 'tongue', 'child', 'family', 'weeks',
  'slow', 'public', 'spike', 'rack', 'starve', 'drown', 'vivisect', 'brand',
  'boil', 'nail', 'tear', 'forever', 'watch', 'scream',
];

/** Deterministic fallback grading for a described torture act (no LLM needed). */
export function gradeTortureActFallback(description: string): TortureActResult {
  const text = (description || '').toLowerCase();
  let severity = 0;
  for (const w of TORTURE_SEVERE_WORDS) if (text.includes(w)) severity += 1;
  const wickedness = clamp(30 + severity * 12 + Math.min(text.length / 40, 15), 5, 95);
  const deterrence = wickedness;
  const dinariiReward = Math.round(150 + wickedness * 2.2);
  const ethicalDelta = -Math.round(wickedness / 4);
  const spreadAbroad = wickedness;
  const speech =
    wickedness < 35
      ? 'A merciful act, by the standards of the dungeon — the Imperium notes your restraint.'
      : wickedness < 65
        ? 'A calculated cruelty that will be whispered of in the occupied halls.'
        : 'A spectacle of dread that spreads beyond the walls. The court will speak of little else.';
  return { wickedness, deterrence, dinariiReward, ethicalDelta, spreadAbroad, speech };
}

/** True when a numeric grade field is finite and within its declared range. */
const inRange = (v: unknown, lo: number, hi: number): boolean =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

/**
 * A client-supplied grade object can be forged to inflate the reward. Reject a
 * grade whose numeric fields are NaN or out of range and regrade the act
 * deterministically from its own speech instead, which is always bounded.
 */
function sanitizeTortureActGrade(result: TortureActResult): TortureActResult {
  if (
    !result ||
    !inRange(result.wickedness, 0, 100) ||
    !inRange(result.deterrence, 0, 100) ||
    !inRange(result.dinariiReward, 150, 500) ||
    !inRange(result.ethicalDelta, -60, 0) ||
    !inRange(result.spreadAbroad, 0, 100)
  ) {
    return gradeTortureActFallback(typeof result?.speech === 'string' ? result.speech : '');
  }
  return result;
}

/**
 * Apply an LLM-graded (or fallback-graded) torture/execution act. Gated to the
 * Torturer, Executioner or Imperator; highly paid, and spreads deterrence to a
 * target nation.
 */
export function applyTortureAct(
  campaign: CampaignState,
  targetNationId: string,
  result: TortureActResult
): { state: CampaignState; ok: boolean; message: string } {
  const office = campaign.currentOfficeId;
  if (office !== 'torturer' && office !== 'executioner' && office !== 'imperator') {
    return { state: campaign, ok: false, message: 'Only the Torturer, Executioner or Imperator may perform this act.' };
  }
  const nation = campaign.nations.find((n) => n.id === targetNationId);
  if (!nation) return { state: campaign, ok: false, message: 'Choose a target nation.' };

  // One graded act per cycle: a repeat call would otherwise mint unlimited DA.
  if (
    (campaign.deeds ?? []).some(
      (d) => d.kind === 'torture' && d.cycle === campaign.cycle && (d.note ?? '').startsWith(TORTURE_ACT_NOTE_PREFIX)
    )
  ) {
    return { state: campaign, ok: false, message: 'Only one graded torture act may be performed per cycle.' };
  }

  const grade = sanitizeTortureActGrade(result);
  const w = clamp(Math.round(grade.wickedness), 0, 100);
  const reward = Math.round(grade.dinariiReward);
  const deterrence = clamp(Math.round(grade.deterrence ?? w), 0, 100);
  const spread = clamp(Math.round(grade.spreadAbroad ?? w), 0, 100);
  const ethical = Math.round(grade.ethicalDelta ?? -w / 4);

  let state: CampaignState = {
    ...campaign,
    dinarii: num(campaign.dinarii) + reward,
    dominance: clamp(num(campaign.dominance) + Math.round(deterrence / 15), 0, 100),
    ethicalScore: clamp(num(campaign.ethicalScore) + ethical, -100, 100),
    alignment: {
      ...campaign.alignment,
      tyranny: clamp(num(campaign.alignment?.tyranny) + Math.round(w / 10), 0, 100),
      shadow: clamp(num(campaign.alignment?.shadow) + Math.round(w / 12), 0, 100),
    },
    nations: campaign.nations.map((n) =>
      n.id === targetNationId
        ? {
            ...n,
            stability: clamp(n.stability - Math.round(spread / 10), 0, 100),
            regulatoryGrip: clamp(n.regulatoryGrip - Math.round(spread / 12), 0, 100),
            doctrineSpread: clamp((n.doctrineSpread ?? 0) + Math.round(spread / 3), 0, 100),
          }
        : n
    ),
    markusBriefing: grade.speech,
  };
  state = recordDeed(state, 'torture', `${TORTURE_ACT_NOTE_PREFIX} of wickedness ${w} against ${nation.name}.`);
  return { state, ok: true, message: `Act graded at wickedness ${w}/100 (+${reward} DA).` };
}
