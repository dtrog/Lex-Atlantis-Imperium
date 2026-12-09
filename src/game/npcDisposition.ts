/**
 * NPC disposition — the behavioural layer behind the public-mood engine. Each
 * named archetype carries a six-axis disposition (fear, loyalty, ambition,
 * cruelty, piety, greed) and a rule for how it reacts to a wicked vs benevolent
 * throne. Existing agents are mapped to archetypes deterministically, so the
 * same citizen always behaves like the same person.
 */
import type { AutonomousAgent, CampaignState } from './types';

export type DispositionFlavour = 'wicked' | 'ordinary' | 'peaceful';
export type ReactionKind = 'flatter' | 'betray' | 'denounce' | 'help' | 'withdraw' | 'exploit' | 'comply';

export interface DispositionVector {
  /** 0-100 — how much this NPC fears the throne. */
  fear: number;
  /** 0-100 — base loyalty. */
  loyalty: number;
  /** 0-100 — drive for advancement. */
  ambition: number;
  /** 0-100 — appetite for cruelty. */
  cruelty: number;
  /** 0-100 — reverence for the cult and law. */
  piety: number;
  /** 0-100 — appetite for coin. */
  greed: number;
}

export interface NpcArchetype {
  id: string;
  name: string;
  flavour: DispositionFlavour;
  disposition: DispositionVector;
  /** What this NPC does when the throne is WICKED. */
  towardWicked: ReactionKind;
  /** What this NPC does when the throne is BENEVOLENT. */
  towardBenevolent: ReactionKind;
  wickedLine: string;
  benevolentLine: string;
  neutralLine: string;
}

const NUM = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export const NPC_ARCHETYPES: NpcArchetype[] = [
  {
    id: 'sycophant',
    name: 'Aulus Blandus, Sycophant',
    flavour: 'wicked',
    disposition: { fear: 60, loyalty: 40, ambition: 70, cruelty: 40, piety: 20, greed: 70 },
    towardWicked: 'flatter',
    towardBenevolent: 'withdraw',
    wickedLine: 'Aulus Blandus praises your severity in public and pockets the favour in private.',
    benevolentLine: 'Aulus Blandus finds your mercy unprofitable and drifts toward louder malcontents.',
    neutralLine: 'Aulus Blandus watches which way the wind blows.',
  },
  {
    id: 'spymaster',
    name: 'Orsus Vane, Spymaster',
    flavour: 'wicked',
    disposition: { fear: 50, loyalty: 30, ambition: 80, cruelty: 60, piety: 10, greed: 50 },
    towardWicked: 'comply',
    towardBenevolent: 'withdraw',
    wickedLine: 'Orsus Vane feeds you the names of your enemies — and keeps a list of his own.',
    benevolentLine: 'Orsus Vane finds less work under a merciful throne, and begins to sell what he knows.',
    neutralLine: 'Orsus Vane says nothing, and learns everything.',
  },
  {
    id: 'denouncer',
    name: 'Livia the Denominator, Denouncer',
    flavour: 'wicked',
    disposition: { fear: 40, loyalty: 20, ambition: 60, cruelty: 70, piety: 40, greed: 40 },
    towardWicked: 'flatter',
    towardBenevolent: 'denounce',
    wickedLine: 'Livia the Denominator denounces your rivals before you can — and then your friends.',
    benevolentLine: 'Livia the Denominator denounces your clemency as weakness, citing your own deeds.',
    neutralLine: 'Livia the Denominator waits for a name to accuse.',
  },
  {
    id: 'clerk',
    name: 'Numerius Tappo, Clerk',
    flavour: 'ordinary',
    disposition: { fear: 50, loyalty: 55, ambition: 45, cruelty: 20, piety: 50, greed: 55 },
    towardWicked: 'comply',
    towardBenevolent: 'comply',
    wickedLine: 'Numerius Tappo skims the tax roll, as he always does under any throne.',
    benevolentLine: 'Numerius Tappo keeps the ledgers straight, and thanks the gods for a quiet city.',
    neutralLine: 'Numerius Tappo files his rolls and avoids the palace.',
  },
  {
    id: 'informer',
    name: 'Marcia, Reluctant Informer',
    flavour: 'ordinary',
    disposition: { fear: 70, loyalty: 40, ambition: 40, cruelty: 30, piety: 30, greed: 60 },
    towardWicked: 'comply',
    towardBenevolent: 'withdraw',
    wickedLine: 'Marcia informs on her neighbours because the alternative is worse.',
    benevolentLine: 'Marcia stops informing, and sleeps a little better.',
    neutralLine: 'Marcia says nothing to anyone, and watches the streets.',
  },
  {
    id: 'grieving_parent',
    name: 'Aelia, Grieving Parent',
    flavour: 'ordinary',
    disposition: { fear: 40, loyalty: 30, ambition: 30, cruelty: 10, piety: 60, greed: 20 },
    towardWicked: 'denounce',
    towardBenevolent: 'help',
    wickedLine: 'Aelia curses your name at the shrine and gathers the bereaved around her.',
    benevolentLine: 'Aelia tends the poor and speaks well of a throne that spared her child.',
    neutralLine: 'Aelia tends a grave and asks nothing of the throne.',
  },
  {
    id: 'mediator',
    name: 'Aurelia Concordia, Mediator',
    flavour: 'peaceful',
    disposition: { fear: 30, loyalty: 60, ambition: 40, cruelty: 5, piety: 70, greed: 20 },
    towardWicked: 'withdraw',
    towardBenevolent: 'help',
    wickedLine: 'Aurelia Concordia withdraws from court, and her silence is louder than any petition.',
    benevolentLine: 'Aurelia Concordia mediates between the factions you have softened.',
    neutralLine: 'Aurelia Concordia keeps the peace between rival clerks.',
  },
  {
    id: 'builder',
    name: 'Tiro Aqua, Cistern-Keeper',
    flavour: 'peaceful',
    disposition: { fear: 40, loyalty: 65, ambition: 50, cruelty: 10, piety: 50, greed: 45 },
    towardWicked: 'withdraw',
    towardBenevolent: 'help',
    wickedLine: 'Tiro Aqua keeps the cisterns half-built, and cuts the maintenance lines you ignore.',
    benevolentLine: 'Tiro Aqua completes the cisterns, and names you in the dedication.',
    neutralLine: 'Tiro Aqua argues with the water office about stones.',
  },
  {
    id: 'reformist',
    name: 'Cassia Veritas, Reformist',
    flavour: 'peaceful',
    disposition: { fear: 30, loyalty: 55, ambition: 65, cruelty: 15, piety: 55, greed: 30 },
    towardWicked: 'withdraw',
    towardBenevolent: 'help',
    wickedLine: 'Cassia Veritas leaves the council and writes pamphlets you would rather burn.',
    benevolentLine: 'Cassia Veritas drafts reforms with you, and keeps the elite from the cliff edge.',
    neutralLine: 'Cassia Veritas argues procedure in an empty hall.',
  },
];

/** Stable non-cryptographic hash so an agent always maps to the same archetype. */
function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getArchetype(id: string): NpcArchetype | undefined {
  return NPC_ARCHETYPES.find((a) => a.id === id);
}

export function archetypeForAgent(agent: AutonomousAgent): NpcArchetype {
  const idx = hashString(agent.id) % NPC_ARCHETYPES.length;
  return NPC_ARCHETYPES[idx];
}

/** Classify the throne's moral register from virtue and temperament. */
export function throneMoralRegister(campaign: CampaignState): 'wicked' | 'neutral' | 'benevolent' {
  const ethical = NUM(campaign.ethicalScore);
  const wicked = NUM(campaign.imperatorWickedness);
  if (ethical <= -20 || wicked >= 30) return 'wicked';
  if (ethical >= 20 || wicked <= -30) return 'benevolent';
  return 'neutral';
}

export function computeDispositionReaction(
  archetype: NpcArchetype,
  campaign: CampaignState
): { reaction: ReactionKind; line: string } {
  const register = throneMoralRegister(campaign);
  if (register === 'wicked') return { reaction: archetype.towardWicked, line: archetype.wickedLine };
  if (register === 'benevolent') return { reaction: archetype.towardBenevolent, line: archetype.benevolentLine };
  return { reaction: 'comply', line: archetype.neutralLine };
}

/**
 * One disposition line worth putting in the briefing, or null. Only drastic
 * reactions (betrayal / denouncement / open help) on a slow cadence, so the
 * briefing is not flooded.
 */
export function dispositionLine(campaign: CampaignState): string | null {
  const agents = campaign.autonomousAgents ?? [];
  if (agents.length === 0) return null;
  if (NUM(campaign.cycle) % 5 !== 0) return null;
  const weight: Record<ReactionKind, number> = {
    betray: 3,
    denounce: 3,
    help: 2,
    flatter: 1,
    exploit: 2,
    withdraw: 1,
    comply: 0,
  };
  let best: { reaction: ReactionKind; line: string; score: number } | null = null;
  for (const agent of agents) {
    const reaction = computeDispositionReaction(archetypeForAgent(agent), campaign);
    const score = weight[reaction.reaction];
    if (best === null || score > best.score) best = { ...reaction, score };
  }
  if (best === null || best.score === 0) return null;
  return best.line;
}
