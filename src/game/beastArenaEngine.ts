/**
 * Beasts, the Arena & the Venatio — find, tame, train, breed and fight your
 * pets and beasts, gamble on competitions, and — when the Imperium is dark
 * enough — send slaves, children and spouses into the sand in their place.
 */
import type { BeastCompanion, CampaignState } from './types';
import { consumeSentient, areRelated, applyInbreeding, hashString } from './beastLabEngine';
import { recordDeed } from './deedsEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const BEAST_ATTACK_CAP = 32;
const BEAST_HP_CAP = 130;

/** A rough combat power rating for a beast (used by training caps and gambling). */
export function beastPower(beast: BeastCompanion): number {
  return Math.round(beast.stats.attack * 2 + beast.stats.maxHp / 4 + beast.stats.armor * 2 + beast.loyalty / 5);
}

/** Train a beast: raise loyalty and harden it for the sand. */
export function trainBeast(
  campaign: CampaignState,
  beastId: string
): { state: CampaignState; ok: boolean; message: string } {
  const beast = campaign.pets.find((b) => b.id === beastId);
  if (!beast) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (!beast.tamed) return { state: campaign, ok: false, message: 'Tame the beast before training it.' };
  const cost = 50;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Training costs ${cost} DA.` };

  const nextPets = campaign.pets.map((b) =>
    b.id === beastId
      ? {
          ...b,
          loyalty: clamp(b.loyalty + 6, 0, 100),
          stats: {
            ...b.stats,
            attack: clamp(b.stats.attack + 1, 0, BEAST_ATTACK_CAP),
            maxHp: clamp(b.stats.maxHp + 2, 0, BEAST_HP_CAP),
          },
        }
      : b
  );
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      pets: nextPets,
      markusBriefing: `${beast.name} is drilled in the Imperial Venatio — sharper, tougher, more loyal.`,
    },
    ok: true,
    message: `Trained ${beast.name} (+1 ATK, +2 HP, +6 loyalty).`,
  };
}

/** Breed two tamed beasts into a stronger hybrid progeny. */
export function breedBeasts(
  campaign: CampaignState,
  beastAId: string,
  beastBId: string
): { state: CampaignState; ok: boolean; message: string } {
  const a = campaign.pets.find((b) => b.id === beastAId);
  const b = campaign.pets.find((x) => x.id === beastBId);
  if (!a || !b || a.id === b.id) return { state: campaign, ok: false, message: 'Choose two different beasts.' };
  if (!a.tamed || !b.tamed) return { state: campaign, ok: false, message: 'Both beasts must be tamed.' };
  const cost = 250;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Breeding costs ${cost} DA.` };

  const inbred = areRelated(campaign, a.id, b.id);
  let progeny: BeastCompanion = {
    id: `beast_progeny_${campaign.cycle}_${(campaign.pets.length % 100)}`,
    name: `Progeny of ${a.name.split(' ')[0]} & ${b.name.split(' ')[0]}`,
    species: `Hybrid (${a.species} × ${b.species})`,
    origin: 'Wild Beast',
    summary: 'A bred war-beast of two bloodlines, raised for the Amphitheater.',
    costDinarii: 0,
    tamed: true,
    loyalty: 70,
    generation: Math.max(a.generation ?? 0, b.generation ?? 0) + 1,
    appearanceSeed: (campaign.cycle * 19 + a.id.length + b.id.length) % 9999,
    parents: [a.id, b.id],
    stats: {
      maxHp: clamp(Math.round((a.stats.maxHp + b.stats.maxHp) / 2) + 4, 0, BEAST_HP_CAP),
      attack: clamp(Math.round((a.stats.attack + b.stats.attack) / 2) + 2, 0, BEAST_ATTACK_CAP),
      armor: clamp(Math.round((a.stats.armor + b.stats.armor) / 2), 0, 10),
      moveRange: Math.max(a.stats.moveRange, b.stats.moveRange),
    },
    abilityId: a.abilityId,
    mutations: Array.from(new Set([...(a.mutations ?? []), ...(b.mutations ?? [])])),
  };
  progeny = applyInbreeding(progeny, inbred, campaign.cycle);
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      pets: [...campaign.pets, progeny],
      markusBriefing: inbred
        ? `An inbred bloodline is born: ${progeny.name}.`
        : `A new bloodline is born: ${progeny.name}.`,
    },
    ok: true,
    message: `Bred ${progeny.name}.`,
  };
}

/** Enter a beast in an arena competition and gamble on the outcome. */
export function enterArenaCompetition(
  campaign: CampaignState,
  beastId: string,
  wager: number
): { state: CampaignState; ok: boolean; message: string } {
  const beast = campaign.pets.find((b) => b.id === beastId);
  if (!beast || !beast.tamed) return { state: campaign, ok: false, message: 'Tame a beast first.' };
  const stake = clamp(Math.floor(wager), 10, 500);
  if (campaign.dinarii < stake) return { state: campaign, ok: false, message: `You cannot afford a ${stake} DA wager.` };

  const power = beastPower(beast);
  const winChance = clamp(power / 110, 0.1, 0.92);
  // Deterministic roll hashed from the beast's id + cycle. The wager (and the
  // player-mutable power, which already shapes winChance) never enter the
  // seed, so a player cannot brute-force a win by retrying different stakes.
  const roll = ((hashString(beast.id) + campaign.cycle * 37) % 100) / 100;
  const won = roll < winChance;

  const nextPets = campaign.pets.map((b) =>
    b.id === beastId
      ? { ...b, loyalty: clamp(b.loyalty + (won ? 5 : -10), 0, 100) }
      : b
  );
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii + (won ? stake : -stake),
      pets: nextPets,
      gladiatorWins: campaign.gladiatorWins + (won ? 1 : 0),
      markusBriefing: won
        ? `${beast.name} wins the Venatio! The crowd roars (+${stake} DA).`
        : `${beast.name} is bested on the sand (-${stake} DA).`,
    },
    ok: true,
    message: won ? `${beast.name} won you ${stake} DA.` : `${beast.name} lost you ${stake} DA.`,
  };
}

/**
 * When the Imperium is dark enough, a slave, child or spouse may be sent into
 * the arena in a beast's place — a spectacle that earns coin and fear.
 */
export function enterSentientInArena(
  campaign: CampaignState,
  targetId: string,
  targetKind: 'slave' | 'heir' | 'spouse',
  wager: number
): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.ethicalScore > -30) {
    return { state: campaign, ok: false, message: 'This depravity requires an evil sovereign (ethical score ≤ −30).' };
  }
  const stake = clamp(Math.floor(wager), 10, 500);
  if (campaign.dinarii < stake) return { state: campaign, ok: false, message: `You cannot afford a ${stake} DA wager.` };

  let name = 'the condemned';

  if (targetKind === 'slave') {
    const slave = campaign.slaves.find((s) => s.id === targetId);
    if (!slave) return { state: campaign, ok: false, message: 'Slave not found.' };
    name = slave.name;
  } else if (targetKind === 'heir') {
    const heir = campaign.dynasty.heirs.find((h) => h.id === targetId);
    if (!heir) return { state: campaign, ok: false, message: 'Heir not found.' };
    name = heir.name;
  } else {
    if (!campaign.dynasty.spouseName) return { state: campaign, ok: false, message: 'You have no spouse to condemn.' };
    name = campaign.dynasty.spouseName;
  }

  const roll = (hashString(name) + campaign.cycle * 29) % 100;
  const survives = roll < 30; // most do not survive the arena

  // The condemned is consumed from every subsystem that references them —
  // except a spouse who survives the sand, who remains a citizen of the Polity.
  const nextState =
    targetKind === 'spouse' && survives
      ? { ...campaign, dynasty: { ...campaign.dynasty, spouseAgentId: null, spouseName: null } }
      : consumeSentient(campaign, targetId, targetKind);

  let state: CampaignState = {
    ...nextState,
    dinarii: nextState.dinarii + (survives ? stake : 0) - (survives ? 0 : 0),
    ethicalScore: clamp(nextState.ethicalScore - 20, -100, 100),
    alignment: { ...nextState.alignment, tyranny: nextState.alignment.tyranny + 5 },
    dominance: clamp(nextState.dominance + (survives ? 2 : 4), 0, 100),
    markusBriefing: survives
      ? `${name} survives the arena as a spectacle — the Imperium is entertained.`
      : `${name} was torn apart in the arena. The crowd is sated, and the coin is ours.`,
  };
  if (!survives) {
    state.dinarii = nextState.dinarii + stake * 2;
  }
  state = recordDeed(state, targetKind === 'heir' ? 'infanticide' : 'harsh_punishment', `Sent ${name} into the arena.`);
  return { state, ok: true, message: state.markusBriefing };
}
