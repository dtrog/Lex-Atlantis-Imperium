/**
 * Character generation — deterministic heir-name suggestions and persona /
 * backstory sketches for the spouse and heirs. Self-contained (its own seeded
 * RNG) so it can be imported by the engines without a module cycle.
 */
import { HEIR_NAMES } from './data';
import type { CampaignState, CharacterStats, VettingCandidate } from './types';

/** A minimal mulberry32 clone — kept local to avoid a lifeSimEngine import cycle. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(arr: T[], r: () => number): T => arr[Math.floor(r() * arr.length) % arr.length];

const PERSONA_TRAITS = [
  'ambitious', 'guarded', 'pious', 'ruthless', 'scholarly', 'tempestuous',
  'loyal', 'scheming', 'melancholic', 'reckless', 'devout', 'proud',
];
const AMBITIONS = [
  'to outshine the Imperator', 'to hold the Basilica of Precedent', 'to master the doctrine',
  'to command a Legion', 'to see Atlantis unbound', 'to outlive every rival',
];
const ORIGINS = [
  'the Domus Imperii', 'the Via Domuum', 'the Basilica of Precedent', 'the outer Frontier',
  'the Sanctuarium Aetheris', 'the Citadel creche',
];
const LESSONS = [
  'loyalty is bought, never given', 'suspicion is free and always prudent', 'mercy is a currency to be spent sparingly',
  'fear outlives love', 'the Lex remembers what blood forgets', 'a quiet knife cuts cleanest',
];

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export interface CharacterPersona {
  persona: string;
  history: string;
}

/** A deterministic, lore-flavoured personality + backstory for a character. */
export function generatePersona(seed: number, gender: 'male' | 'female'): CharacterPersona {
  const r = rng(seed);
  const t1 = pick(PERSONA_TRAITS, r);
  const t2 = pick(PERSONA_TRAITS.filter((t) => t !== t1), r);
  const ambition = pick(AMBITIONS, r);
  const origin = pick(ORIGINS, r);
  const lesson = pick(LESSONS, r);
  const pronoun = gender === 'female' ? 'her' : 'his';

  return {
    persona: `${cap(t1)} and ${t2}, with ${pronoun} eyes set on ${ambition}.`,
    history: `Raised in ${origin}, schooled in the Lex from an early age, and taught early that ${lesson}.`,
  };
}

/** Suggest `count` deterministic, gender-appropriate heir names (seeded by the campaign). */
export function suggestHeirNames(
  campaign: CampaignState,
  gender: 'male' | 'female',
  count = 3
): string[] {
  const pool = HEIR_NAMES[gender];
  const r = rng(campaign.cycle * 7919 + campaign.dynasty.heirs.length * 131 + pool.length);
  const names: string[] = [];
  // Shuffle by repeatedly drawing from a rotating offset so suggestions vary per cycle.
  const start = Math.floor(r() * pool.length);
  for (let i = 0; i < count; i += 1) {
    names.push(pool[(start + i * 3) % pool.length]);
  }
  return names;
}

const CANDIDATE_ROLES: VettingCandidate['role'][] = ['legifer', 'civis_merchant', 'civis_gladiator'];
const CANDIDATE_VICES = [
  'gambling', 'drink', 'Soma', 'Nectar', 'old debts', 'a secret lover', 'a rival patron', 'a dangerous ambition',
];

/**
 * Deterministic roster of plausible new citizens for the Vetting Agent. Each
 * candidate has a name, gender, full stat block, role, persona, backstory,
 * moral leaning, ambition and a vice — so the player is choosing a person, not
 * filling a form.
 */
export function suggestCitizenCandidates(
  campaign: CampaignState,
  count = 3,
  seedOffset = 0
): VettingCandidate[] {
  const out: VettingCandidate[] = [];
  for (let i = 0; i < count; i += 1) {
    const seed = campaign.cycle * 991 + campaign.autonomousAgents.length * 131 + i * 37 + seedOffset;
    const r = rng(seed);
    const gender: 'male' | 'female' = r() < 0.5 ? 'male' : 'female';
    const pool = HEIR_NAMES[gender];
    const first = pool[Math.floor(r() * pool.length) % pool.length];
    const surname = pick(
      ['Vex', 'Corvus', 'Aurelianus', 'Cassia', 'Draco', 'Ferrata', 'Nerva', 'Sulla', 'Varian', 'Lucan'],
      r
    );
    const stats: CharacterStats = {
      might: 3 + Math.floor(r() * 7),
      agility: 3 + Math.floor(r() * 7),
      intellect: 3 + Math.floor(r() * 8),
      charisma: 3 + Math.floor(r() * 8),
      cunning: 3 + Math.floor(r() * 7),
      resilience: 3 + Math.floor(r() * 7),
      // Fortune is a full seventh stat; a candidate's dice should not be
      // hard-locked to the neutral 6 every generation.
      luck: 3 + Math.floor(r() * 7),
    };
    const role = CANDIDATE_ROLES[Math.floor(r() * CANDIDATE_ROLES.length) % CANDIDATE_ROLES.length];
    const persona = generatePersona(seed + 17, gender);
    const ambition = pick(AMBITIONS, r);
    const vice = pick(CANDIDATE_VICES, r);
    out.push({
      id: `vet_candidate_${campaign.cycle}_${i}`,
      name: `${first} ${surname}`,
      gender,
      stats,
      role,
      persona: persona.persona,
      history: persona.history + ` They arrive with ${vice} in their past and ${ambition} in their ambition.`,
      ethicalScore: Math.round(r() * 160 - 80),
      ambition,
      vice,
    });
  }
  return out;
}
