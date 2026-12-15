/**
 * Wave 16 — Doctrinal Office Practica.
 *
 * The five arena-relevant offices become playable: hold the office (or the
 * Imperium), choose an eligible subject and a protocol, and leave a lasting
 * mark. Eugenicist and Chemist create experimental creatures for the sand,
 * Psychiatrist reshapes an inmate's psyche, Executioner sentences a captive
 * and Libitinarius reads the rites over the dead. One practice per office each
 * cycle. All functions here are pure; they never mutate the input campaign or
 * combat.
 */
import type {
  AsylumInmate,
  CampaignState,
  CharacterStats,
  CombatState,
  OfficePracticeId,
  OfficePracticesState,
  PsychState,
  Slave,
} from './types';

export const OFFICE_PRACTICE_IDS: readonly OfficePracticeId[] = [
  'eugenicist',
  'chemist',
  'psychiatrist',
  'executioner',
  'libitinarius',
];

export interface OfficePracticeSubjectOption {
  id: string;
  name: string;
  detail: string;
}

export interface OfficePracticeProtocolOption {
  id: string;
  name: string;
  description: string;
  effect: string;
  costDinarii: number;
  costEnergy: number;
  available: boolean;
  reason: string;
}

export interface OfficePracticeView {
  id: OfficePracticeId;
  name: string;
  latin: string;
  blurb: string;
  targetLabel: string;
  usedThisCycle: boolean;
  subjects: OfficePracticeSubjectOption[];
  protocols: OfficePracticeProtocolOption[];
}

export const PSYCH_STATE_LABELS: Record<PsychState, string> = {
  steady: 'Steady — no arena effect',
  feral: 'Feral — +15% attack',
  serene: 'Serene — +8 shield',
  devout: 'Devout — +10% max HP',
  lucid: 'Lucid — +5% attack, +3 shield',
};

const PSYCH_STATES: readonly PsychState[] = ['steady', 'feral', 'serene', 'devout', 'lucid'];

interface PracticeMeta {
  name: string;
  latin: string;
  blurb: string;
  targetLabel: string;
  emptyReason: string;
  costDinarii: number;
  costEnergy: number;
}

const PRACTICES: Record<OfficePracticeId, PracticeMeta> = {
  eugenicist: {
    name: 'Eugenicist',
    latin: 'Magister Generis',
    blurb: 'Cut a new strain from living flesh; the result is a creature made for the sand.',
    targetLabel: 'Living slave below Splice Tier 3',
    emptyReason: 'No living slave below Splice Tier 3 is available.',
    costDinarii: 40,
    costEnergy: 10,
  },
  chemist: {
    name: 'Chemist',
    latin: 'Magister Chemiae',
    blurb: 'Compound a draught and watch the mind bend to the mirror of the arena.',
    targetLabel: 'Living slave',
    emptyReason: 'No living slave is available.',
    costDinarii: 0,
    costEnergy: 20,
  },
  psychiatrist: {
    name: 'Psychiatrist',
    latin: 'Medicus Mentis',
    blurb: 'Reshape the mind of an inmate and choose what walks back onto the sand.',
    targetLabel: 'Non-enslaved asylum inmate',
    emptyReason: 'No non-enslaved asylum inmate is available.',
    costDinarii: 10,
    costEnergy: 0,
  },
  executioner: {
    name: 'Executioner',
    latin: 'Carnifex Imperii',
    blurb: 'Pronounce sentence; the city and the sand will remember the method.',
    targetLabel: 'War captive',
    emptyReason: 'No prisoner awaits sentence.',
    costDinarii: 0,
    costEnergy: 0,
  },
  libitinarius: {
    name: 'Libitinarius',
    latin: 'Undertaker of the Marble',
    blurb: 'The grave keeps its books; choose what the dead pay forward.',
    targetLabel: 'Remains awaiting the rites',
    emptyReason: 'No remains await the rites.',
    costDinarii: 0,
    costEnergy: 0,
  },
};

interface ProtocolDef {
  id: string;
  name: string;
  description: string;
  effect: string;
}

const PROTOCOLS: Record<OfficePracticeId, ProtocolDef[]> = {
  eugenicist: [
    {
      id: 'legion',
      name: 'Legion Strain',
      description: 'Bulk of a legionary; a foundation for the sand.',
      effect: 'Might +3, resilience +3, health −10; splice tier +1; becomes a Legion Strain experimental creature.',
    },
    {
      id: 'venator',
      name: 'Venator Strain',
      description: 'A hunter’s blood, quick and cunning.',
      effect: 'Agility +4, cunning +2, health −8; splice tier +1; becomes a Venator Strain experimental creature.',
    },
    {
      id: 'oracle',
      name: 'Oracle Strain',
      description: 'A mind fit for the pulpit and the betting ring.',
      effect: 'Intellect +4, charisma +2, health −6; splice tier +1; becomes an Oracle Strain experimental creature.',
    },
  ],
  chemist: [
    {
      id: 'fury',
      name: 'Fury Tincture',
      description: 'The old red draught; it makes a creature want the sand.',
      effect: 'Feral; might +2, health −6. Experimental strain: Fury Tincture.',
    },
    {
      id: 'serenity',
      name: 'Serenity Draught',
      description: 'A calm that settles the hand and closes the wounds.',
      effect: 'Serene; resilience +2, health +8. Experimental strain: Serenity Draught.',
    },
    {
      id: 'clarity',
      name: 'Clarity Tonic',
      description: 'The mirror is polished until it shows only the next blow.',
      effect: 'Lucid; intellect +2. Experimental strain: Clarity Tonic.',
    },
  ],
  psychiatrist: [
    {
      id: 'catharsis',
      name: 'Catharsis',
      description: 'Open the wound and let the old poison run clear.',
      effect: 'Psyche +20, criminal record −10; psych state becomes serene.',
    },
    {
      id: 'aversion',
      name: 'Aversion Therapy',
      description: 'Teach the body to recoil from every soft thought.',
      effect: 'Psyche −15; psych state becomes feral.',
    },
    {
      id: 'conditioning',
      name: 'Conditioning',
      description: 'A patient who does not need to be told twice.',
      effect: 'Psyche −5; psych state becomes devout.',
    },
  ],
  executioner: [
    {
      id: 'public_example',
      name: 'Public Example',
      description: 'A sentence heard across the forum; fear does the rest.',
      effect: 'The prisoner is executed and removed. Dominance +4, imperial suspicion −3, tyranny +1.',
    },
    {
      id: 'rooster_farce',
      name: 'Rooster Farce',
      description: 'Sell the spectacle to the crowd and let them laugh at death.',
      effect: 'The prisoner is executed and removed. Dinarii +25, dominance +1, tyranny +1, ethical score −2.',
    },
    {
      id: 'quiet_mercy',
      name: 'Quiet Mercy',
      description: 'The block falls where no crowd can make a holiday of it.',
      effect: 'The prisoner is executed and removed. Ethical score +4, imperial suspicion +1.',
    },
  ],
  libitinarius: [
    {
      id: 'pyre',
      name: 'Pyre',
      description: 'Give the body to flame and the old anger with it.',
      effect: 'The remains are consumed. Ethical score +3, dominance +1.',
    },
    {
      id: 'grave',
      name: 'Grave',
      description: 'The marble remembers the rites even when the city forgets.',
      effect: 'The remains are consumed. Ethical score +2, imperial arena favour +2.',
    },
    {
      id: 'study',
      name: 'Anatomical Study',
      description: 'The dead may still serve as a map.',
      effect: 'The remains are consumed. Energy +20, ethical score −2, shadow +1.',
    },
  ],
};

/** Labels used in messages and as the lasting experimental-strain marker. */
const STRAINS: Record<string, string> = {
  legion: 'Legion Strain',
  venator: 'Venator Strain',
  oracle: 'Oracle Strain',
  fury: 'Fury Tincture',
  serenity: 'Serenity Draught',
  clarity: 'Clarity Tonic',
};

function finite(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}

function clampCounter(value: unknown, lo: number, hi: number): number {
  return clamp(finite(value), lo, hi);
}

function safeCycle(campaign: CampaignState): number {
  return Math.max(0, Math.floor(finite(campaign.cycle)));
}

function isPsychState(value: unknown): value is PsychState {
  return typeof value === 'string' && (PSYCH_STATES as readonly string[]).includes(value);
}

export function psychStateOf(value: unknown): PsychState {
  return isPsychState(value) ? value : 'steady';
}

export function psychStateLabel(value: unknown): string {
  return PSYCH_STATE_LABELS[psychStateOf(value)];
}

function stateOf(campaign: CampaignState, id: string): PsychState {
  const slave = (campaign.slaves ?? []).find((s) => s && s.id === id);
  if (slave) return psychStateOf(slave.psychState);
  const inmate = (campaign.asylumInmates ?? []).find((i) => i && i.id === id);
  return inmate ? psychStateOf(inmate.psychState) : 'steady';
}

function subjectOptions(campaign: CampaignState, id: OfficePracticeId): OfficePracticeSubjectOption[] {
  if (id === 'eugenicist') {
    return (campaign.slaves ?? [])
      .filter(
        (s): s is Slave =>
          !!s &&
          finite(s.health) > 0 &&
          Math.max(0, Math.min(3, Math.floor(finite(s.geneticTier)))) < 3
      )
      .map((s) => ({
        id: s.id,
        name: s.name || 'Unnamed slave',
        detail: `Splice tier ${clamp(Math.floor(finite(s.geneticTier)), 0, 3)} · health ${Math.floor(finite(s.health))}`,
      }));
  }
  if (id === 'chemist') {
    return (campaign.slaves ?? [])
      .filter((s): s is Slave => !!s && finite(s.health) > 0)
      .map((s) => ({
        id: s.id,
        name: s.name || 'Unnamed slave',
        detail: `Health ${Math.floor(finite(s.health))} · ${psychStateLabel(s.psychState)}`,
      }));
  }
  if (id === 'psychiatrist') {
    return (campaign.asylumInmates ?? [])
      .filter((p): p is AsylumInmate => !!p && !p.enslaved)
      .map((p) => ({
        id: p.id,
        name: p.name || 'Unnamed inmate',
        detail: `Psyche ${Math.floor(clampCounter(p.psyche, 0, 100))} · ${psychStateLabel(p.psychState)}`,
      }));
  }
  if (id === 'executioner') {
    return (campaign.prisoners ?? []).map((p) => ({
      id: p.id,
      name: p.name || 'Unnamed prisoner',
      detail: 'war captive',
    }));
  }
  return (campaign.remains ?? []).map((r) => ({
    id: r.id,
    name: r.name || 'Unnamed remains',
    detail: 'awaiting the rites',
  }));
}

function officeHeld(campaign: CampaignState, id: OfficePracticeId): boolean {
  return campaign.currentOfficeId === id || campaign.currentOfficeId === 'imperator';
}

export function officePracticeView(campaign: CampaignState, id: OfficePracticeId): OfficePracticeView {
  const meta = PRACTICES[id];
  const cycle = safeCycle(campaign);
  const lastCycle = campaign.officePractices?.lastCycle?.[id];
  const usedThisCycle = lastCycle === cycle;
  const subjects = subjectOptions(campaign, id);

  let reason = '';
  if (!officeHeld(campaign, id)) {
    reason = `Requires the office of ${meta.name} (or the Imperium).`;
  } else if (usedThisCycle) {
    reason = 'Already practised this cycle.';
  } else if (subjects.length === 0) {
    reason = meta.emptyReason;
  } else {
    const lacking: string[] = [];
    if (finite(campaign.dinarii) < meta.costDinarii) lacking.push(`${meta.costDinarii} DA`);
    if (finite(campaign.energyStockpile) < meta.costEnergy) lacking.push(`${meta.costEnergy} energy`);
    if (lacking.length > 0) reason = `Requires ${lacking.join(' and ')}.`;
  }

  const protocols: OfficePracticeProtocolOption[] = PROTOCOLS[id].map((p) => ({
    ...p,
    costDinarii: meta.costDinarii,
    costEnergy: meta.costEnergy,
    available: reason === '',
    reason,
  }));

  return {
    id,
    name: meta.name,
    latin: meta.latin,
    blurb: meta.blurb,
    targetLabel: meta.targetLabel,
    usedThisCycle,
    subjects,
    protocols,
  };
}

function safeStats(stats: Partial<CharacterStats> | undefined): CharacterStats {
  const base: CharacterStats = {
    might: clamp(finite(stats?.might, 6), 1, 12),
    agility: clamp(finite(stats?.agility, 6), 1, 12),
    intellect: clamp(finite(stats?.intellect, 6), 1, 12),
    charisma: clamp(finite(stats?.charisma, 6), 1, 12),
    cunning: clamp(finite(stats?.cunning, 6), 1, 12),
    resilience: clamp(finite(stats?.resilience, 6), 1, 12),
  };
  if (stats && Number.isFinite(stats.luck)) base.luck = stats.luck;
  return base;
}

function bumpStats(
  stats: Partial<CharacterStats> | undefined,
  bumps: Partial<Record<keyof CharacterStats, number>>
): CharacterStats {
  const next = safeStats(stats);
  for (const key of Object.keys(bumps) as Array<keyof CharacterStats>) {
    const delta = bumps[key] ?? 0;
    const current = next[key];
    if (typeof current === 'number') next[key] = clamp(current + delta, 1, 12);
  }
  return next;
}

/**
 * Alter a living slave through one Eugenicist or Chemist protocol. Keeps the
 * roster otherwise intact, clamps stats to 1–12 and health to 1–100, and sets
 * the lasting experimental strain marker.
 */
function spliceOrDose(
  campaign: CampaignState,
  slaveId: string,
  protocolId: string
): { campaign: CampaignState; message: string } | null {
  const slave = (campaign.slaves ?? []).find((s) => s && s.id === slaveId);
  if (!slave || finite(slave.health) <= 0) return null;
  let next: Slave = slave;
  let message = '';
  if (protocolId === 'legion' || protocolId === 'venator' || protocolId === 'oracle') {
    const bumps: Partial<Record<keyof CharacterStats, number>> =
      protocolId === 'legion'
        ? { might: 3, resilience: 3 }
        : protocolId === 'venator'
          ? { agility: 4, cunning: 2 }
          : { intellect: 4, charisma: 2 };
    const healthLoss = protocolId === 'legion' ? 10 : protocolId === 'venator' ? 8 : 6;
    const tier = Math.max(0, Math.min(3, Math.floor(finite(slave.geneticTier))));
    next = {
      ...slave,
      stats: bumpStats(slave.stats, bumps),
      health: clamp(finite(slave.health) - healthLoss, 1, 100),
      geneticTier: Math.min(3, tier + 1),
      experimentalStrain: STRAINS[protocolId],
    };
    message = `The Eugenicist splices ${slave.name} into the ${STRAINS[protocolId]}: splice tier ${next.geneticTier}/3, experimental creature ready for the arena.${
      (next.geneticTier ?? 0) >= 2 ? ' Eligible for the Ludi Monstrorum.' : ''
    }`;
  } else if (protocolId === 'fury' || protocolId === 'serenity' || protocolId === 'clarity') {
    const psychState: PsychState = protocolId === 'fury' ? 'feral' : protocolId === 'serenity' ? 'serene' : 'lucid';
    const bumps: Partial<Record<keyof CharacterStats, number>> =
      protocolId === 'fury'
        ? { might: 2 }
        : protocolId === 'serenity'
          ? { resilience: 2 }
          : { intellect: 2 };
    const health = protocolId === 'fury' ? finite(slave.health) - 6 : protocolId === 'serenity' ? finite(slave.health) + 8 : finite(slave.health);
    next = {
      ...slave,
      stats: bumpStats(slave.stats, bumps),
      health: clamp(health, 1, 100),
      psychState,
      experimentalStrain: STRAINS[protocolId],
    };
    message = `The Chemist doses ${slave.name} with the ${STRAINS[protocolId]}: ${psychStateLabel(psychState)}. Experimental strain recorded for the arena.`;
  } else {
    return null;
  }
  return {
    campaign: { ...campaign, slaves: (campaign.slaves ?? []).map((s) => (s.id === slaveId ? next : s)) },
    message,
  };
}

/**
 * Play one office protocol on one subject. Pure: returns an error result
 * (state unchanged) for an unheld office, a cycle already used, a missing
 * cost, an unknown protocol or a subject outside the calling's eligible list.
 */
export function performOfficePractice(
  campaign: CampaignState,
  officeId: OfficePracticeId,
  protocolId: string,
  subjectId: string
): { state: CampaignState; ok: boolean; message: string } {
  if (!OFFICE_PRACTICE_IDS.includes(officeId)) {
    return { state: campaign, ok: false, message: 'Unknown Doctrinal Office practice.' };
  }
  const view = officePracticeView(campaign, officeId);
  const protocol = view.protocols.find((p) => p.id === protocolId);
  if (!protocol) {
    return { state: campaign, ok: false, message: `Unknown protocol for the ${view.name}.` };
  }
  if (!protocol.available) {
    return { state: campaign, ok: false, message: protocol.reason };
  }
  const subject = view.subjects.find((s) => s.id === subjectId);
  if (!subject) {
    return { state: campaign, ok: false, message: `Choose an eligible ${view.targetLabel}.` };
  }

  const costDA = protocol.costDinarii;
  const costEnergy = protocol.costEnergy;
  let next: CampaignState = {
    ...campaign,
    dinarii: Math.max(0, finite(campaign.dinarii) - costDA),
    energyStockpile: Math.max(0, finite(campaign.energyStockpile) - costEnergy),
  };
  let message = '';

  if (officeId === 'eugenicist' || officeId === 'chemist') {
    const result = spliceOrDose(next, subjectId, protocolId);
    if (!result) {
      return { state: campaign, ok: false, message: 'The subject can no longer take the protocol.' };
    }
    next = result.campaign;
    message = result.message;
  } else if (officeId === 'psychiatrist') {
    const inmate = (next.asylumInmates ?? []).find((i) => i && i.id === subjectId);
    if (!inmate) return { state: campaign, ok: false, message: 'Patient not found.' };
    const psychState: PsychState =
      protocolId === 'catharsis' ? 'serene' : protocolId === 'aversion' ? 'feral' : 'devout';
    const updated: AsylumInmate = {
      ...inmate,
      psyche: clamp(
        clampCounter(inmate.psyche, 0, 100) +
          (protocolId === 'catharsis' ? 20 : protocolId === 'aversion' ? -15 : -5),
        0,
        100
      ),
      criminalRecord:
        protocolId === 'catharsis'
          ? clamp(clampCounter(inmate.criminalRecord, 0, 100) - 10, 0, 100)
          : clampCounter(inmate.criminalRecord, 0, 100),
      psychState,
    };
    next = {
      ...next,
      asylumInmates: (next.asylumInmates ?? []).map((i) => (i.id === subjectId ? updated : i)),
    };
    message = `The Psychiatrist leads ${inmate.name} through ${protocol.name}: psyche ${updated.psyche}/100, ${psychStateLabel(psychState)}.`;
  } else if (officeId === 'executioner') {
    const prisoner = (next.prisoners ?? []).find((p) => p && p.id === subjectId);
    if (!prisoner) return { state: campaign, ok: false, message: 'Prisoner not found.' };
    next = {
      ...next,
      prisoners: (next.prisoners ?? []).filter((p) => p.id !== subjectId),
    };
    if (protocolId === 'public_example') {
      next = {
        ...next,
        dominance: clamp(clampCounter(next.dominance, 0, 100) + 4, 0, 100),
        imperialSuspicion: clamp(clampCounter(next.imperialSuspicion, 0, 100) - 3, 0, 100),
        alignment: {
          ...next.alignment,
          tyranny: clamp(clampCounter(next.alignment?.tyranny, -100, 100) + 1, -100, 100),
        },
      };
      message = `The Executioner makes a public example of ${prisoner.name}: dominance +4, imperial suspicion −3, tyranny +1. The prisoner is gone.`;
    } else if (protocolId === 'rooster_farce') {
      next = {
        ...next,
        dominance: clamp(clampCounter(next.dominance, 0, 100) + 1, 0, 100),
        dinarii: finite(next.dinarii) + 25,
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) - 2, -100, 100),
        alignment: {
          ...next.alignment,
          tyranny: clamp(clampCounter(next.alignment?.tyranny, -100, 100) + 1, -100, 100),
        },
      };
      message = `The Executioner sells ${prisoner.name} to the rooster farce: dinarii +25, dominance +1, tyranny +1, ethical score −2. The prisoner is gone.`;
    } else {
      next = {
        ...next,
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) + 4, -100, 100),
        imperialSuspicion: clamp(clampCounter(next.imperialSuspicion, 0, 100) + 1, 0, 100),
      };
      message = `The Executioner grants ${prisoner.name} a quiet mercy: ethical score +4, imperial suspicion +1. The prisoner is gone.`;
    }
  } else {
    const remains = (next.remains ?? []).find((r) => r && r.id === subjectId);
    if (!remains) return { state: campaign, ok: false, message: 'Remains not found.' };
    next = {
      ...next,
      remains: (next.remains ?? []).filter((r) => r.id !== subjectId),
    };
    if (protocolId === 'pyre') {
      next = {
        ...next,
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) + 3, -100, 100),
        dominance: clamp(clampCounter(next.dominance, 0, 100) + 1, 0, 100),
      };
      message = `The Libitinarius gives ${remains.name} to the pyre: ethical score +3, dominance +1.`;
    } else if (protocolId === 'grave') {
      next = {
        ...next,
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) + 2, -100, 100),
        imperatorArenaFavor: clamp(clampCounter(next.imperatorArenaFavor, -100, 200) + 2, -100, 200),
      };
      message = `The Libitinarius lays ${remains.name} in the marble grave: ethical score +2, imperial arena favour +2.`;
    } else {
      next = {
        ...next,
        energyStockpile: finite(next.energyStockpile) + 20,
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) - 2, -100, 100),
        alignment: {
          ...next.alignment,
          shadow: clamp(clampCounter(next.alignment?.shadow, -100, 100) + 1, -100, 100),
        },
      };
      message = `The Libitinarius makes an anatomical study of ${remains.name}: energy +20, ethical score −2, shadow +1.`;
    }
  }

  next = {
    ...next,
    officePractices: {
      ...next.officePractices,
      lastCycle: { ...(next.officePractices?.lastCycle ?? {}), [officeId]: safeCycle(campaign) },
    },
    markusBriefing: message,
  };
  return { state: next, ok: true, message };
}

/** Tolerate missing/corrupt old saves: keep only known ids and finite cycles. */
export function normalizeOfficePractices(value: unknown): OfficePracticesState {
  if (!value || typeof value !== 'object') return {};
  const raw = (value as { lastCycle?: unknown }).lastCycle;
  if (!raw || typeof raw !== 'object') return {};
  const lastCycle: Partial<Record<OfficePracticeId, number>> = {};
  for (const id of OFFICE_PRACTICE_IDS) {
    const n = (raw as Record<string, unknown>)[id];
    if (typeof n === 'number' && Number.isFinite(n)) lastCycle[id] = Math.max(0, Math.floor(n));
  }
  return Object.keys(lastCycle).length > 0 ? { lastCycle } : {};
}

function subjectUnitIds(subjectId: string): string[] {
  return [`ally_bout_${subjectId}`, `slave_${subjectId}`, `ally_${subjectId}`, `pet_${subjectId}`];
}

/**
 * Apply a chosen subject's lasting psychological state to their player unit(s)
 * in an arena encounter. Only living units are touched; the input is never
 * mutated. Call before rank boons so calling buffs stack on top.
 */
export function applySubjectPsychologyToEncounter(
  combat: CombatState,
  campaign: CampaignState,
  subjectId?: string
): CombatState {
  const id = subjectId ?? combat.spectatorBout?.fighter?.id;
  if (!id) return combat;
  const state = stateOf(campaign, id);
  if (state === 'steady') return combat;
  const ids = new Set(subjectUnitIds(id));
  let changed = false;
  const units = combat.units.map((unit) => {
    if (!unit || unit.faction !== 'player' || !ids.has(unit.id) || finite(unit.hp) <= 0) return unit;
    const attack = finite(unit.attack);
    const shield = finite(unit.shield);
    const hp = finite(unit.hp);
    // A living unit with a missing/corrupt maxHp must never be killed by the
    // devout bonus's hp cap; floor the cap at its current health.
    const maxHp = Math.max(finite(unit.maxHp), hp);
    let nextAttack = attack;
    let nextShield = shield;
    let nextMaxHp = maxHp;
    let nextHp = hp;
    if (state === 'feral') {
      nextAttack = attack + Math.round(attack * 0.15);
    } else if (state === 'serene') {
      nextShield = shield + 8;
    } else if (state === 'devout') {
      const bonus = Math.round(maxHp * 0.1);
      nextMaxHp = maxHp + bonus;
      nextHp = Math.min(nextMaxHp, hp + bonus);
    } else if (state === 'lucid') {
      nextAttack = attack + Math.round(attack * 0.05);
      nextShield = shield + 3;
    }
    if (
      nextAttack === attack &&
      nextShield === shield &&
      nextMaxHp === maxHp &&
      nextHp === hp
    ) {
      return unit;
    }
    changed = true;
    return { ...unit, attack: nextAttack, shield: nextShield, maxHp: nextMaxHp, hp: nextHp };
  });
  return changed ? { ...combat, units } : combat;
}
