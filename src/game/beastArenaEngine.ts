/**
 * Beast ownership, training and breeding. All tactical fighting resolves in
 * CombatArena3D; this module no longer provides instant arena outcomes.
 */
import type { BeastCompanion, CampaignState } from './types';
import { areRelated, applyInbreeding } from './beastLabEngine';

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

  const nextPets = campaign.pets.map((b) => {
    if (b.id !== beastId) return b;
    // Training caps the *gain*, never an existing stat: spliced or exposed stock
    // may already sit above the selective-breeding caps of 32 ATK / 130 HP.
    const attackCap = Math.max(BEAST_ATTACK_CAP, b.stats.attack);
    const hpCap = Math.max(BEAST_HP_CAP, b.stats.maxHp);
    return {
      ...b,
      loyalty: clamp(b.loyalty + 6, 0, 100),
      stats: {
        ...b.stats,
        attack: clamp(b.stats.attack + 1, b.stats.attack, attackCap),
        maxHp: clamp(b.stats.maxHp + 2, b.stats.maxHp, hpCap),
      },
    };
  });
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

/** A progeny id that is deterministic yet never collides with an existing pet. */
function nextProgenyId(campaign: CampaignState): string {
  const ids = new Set(campaign.pets.map((p) => p.id));
  let offset = 0;
  let id: string;
  do {
    id = `beast_progeny_${campaign.cycle}_${(campaign.pets.length + offset) % 1000}`;
    offset += 1;
  } while (ids.has(id));
  return id;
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
    id: nextProgenyId(campaign),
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
      // Armour is the straight parental average (spec §II): no ceiling is
      // applied at breeding — a spliced champion simply passes its armour on.
      armor: Math.max(0, Math.round((a.stats.armor + b.stats.armor) / 2)),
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
