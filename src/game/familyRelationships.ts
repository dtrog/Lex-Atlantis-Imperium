/**
 * Family relationships — the soft counterweight to the spouse's grievances.
 *
 * Kindness (gifts, compliments, career help, Zersetzung-for-them, bribing their
 * supervisors) soothes the household and can even yield unexpected offspring.
 * A spouse who breaks down can be committed to the asylum, where a Psychiatrist
 * may later clear the sovereign's name. Pets are a happiness source — and the
 * sovereign can exile, arena or terminate them in front of the family.
 *
 * Deterministic (seeded by cycle + spouse/pet ids), like the rest of the engine.
 */
import type { AsylumInmate, CampaignState, DynastyHeir, HeirDoctrineFocus, SpouseState } from './types';
import { mulberry32 } from './lifeSimEngine';
import { heirGenderForOrdinal, nextHeirBirthOrdinal, welcomeHeir } from './lifeSimEngine';
import { computeNotorietyFromDeeds, recordDeed, snapshotClearedDeedIds } from './deedsEngine';
import { consortTarget, initialSpouseState, moodForGrievance } from './spouseDynamics';
import { attemptAdultery, bribeSpouse as bribeSpouseCore } from './spouseDynamics';
import { applyTitheReputation } from './titheEngine';
import { suggestHeirNames } from './characterGeneration';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Default tunables.
const GIFT_COST = 80;
const GIFT_SOOTHE = 15;
const COMPLIMENT_SOOTHE = 5;
const CAREER_COST = 120;
const CAREER_SOOTHE = 20;
const RIVAL_ZERSETZ_COST = 100;
const RIVAL_ZERSETZ_SOOTHE = 18;
const SUPERVISOR_BRIBE_COST = 100;
const SUPERVISOR_BRIBE_SOOTHE = 18;
const OFFSPRING_CHANCE = 0.15;
const OFFSPRING_MAX_GRIEVANCE = 20;
const ASYLUM_TREATMENT_COST = 120;

function spouse(campaign: CampaignState) {
  const name = campaign.dynasty.spouseName;
  const agent = campaign.autonomousAgents.find((a) => a.id === campaign.dynasty.spouseAgentId);
  // A save written before the spouse engine existed (or one repaired through a
  // partial migration) can hold a marriage with no SpouseState. Repair it in
  // memory so kindness is never locked out by legacy data; the first action
  // that writes the household persists the repaired state.
  const state = campaign.spouseState ?? (name ? initialSpouseState() : null);
  return { name, agent, state };
}

/* -------------------------------------------------------------------------- */
/* Wave 103 (Lane C, E3) — who in the house may be made a target              */
/* -------------------------------------------------------------------------- */

export type FamilyExecutionTargetKind = 'bastard' | 'spouse';

export interface FamilyExecutionTarget {
  /** The handle the Mädchen's domestic op takes (heir id, or the consort's id/name). */
  id: string;
  kind: FamilyExecutionTargetKind;
  name: string;
}

/** Reserved handles for the sovereign — never a target of her own Mädchen. */
export const FAMILY_EXECUTION_IMPERATOR_IDS: readonly string[] = ['imperator', 'imperium', 'sovereign', 'player', 'self'];

export const FAMILY_EXECUTION_REFUSE_IMPERATOR = 'The Imperator is not a target of her own Mädchen.';
export const FAMILY_EXECUTION_REFUSE_LEGITIMATE =
  'Only a bastard child or the spouse may be chosen — a legitimate heir is not a target.';
export const FAMILY_EXECUTION_REFUSE_NONE = 'No such family target in the house.';

/**
 * A bastard is born of the sovereign's adultery. New births carry
 * `isBastard: true`; a save written before the flag existed is read through
 * the `heir_bastard_*` id prefix (the only ids the adultery roll ever minted).
 */
export function isBastardHeir(heir: Pick<DynastyHeir, 'id' | 'isBastard'> | undefined | null): boolean {
  if (!heir) return false;
  return heir.isBastard === true || (typeof heir.id === 'string' && heir.id.startsWith('heir_bastard_'));
}

/** Every domestic target she may be pointed at: the bastards first, then the consort. */
export function familyExecutionTargets(campaign: CampaignState): FamilyExecutionTarget[] {
  const targets: FamilyExecutionTarget[] = [];
  const heirs = campaign?.dynasty?.heirs ?? [];
  for (const heir of heirs) {
    if (isBastardHeir(heir)) targets.push({ id: heir.id, kind: 'bastard', name: heir.name });
  }
  const consort = consortTarget(campaign);
  if (consort) targets.push({ id: consort.id, kind: 'spouse', name: consort.name });
  return targets;
}

export interface FamilyExecutionTargetResolution {
  ok: boolean;
  target?: FamilyExecutionTarget;
  reason: string;
}

/**
 * Resolve a chosen family target. Only a bastard child or the consort may be
 * named: the Imperator (reserved handles, or the sovereign's own name) and
 * every legitimate, non-bastard heir are refused with their own reason.
 * Accepts the consort under spouseAgentId, spouseName or the `spouse` handle.
 */
export function resolveFamilyExecutionTarget(
  campaign: CampaignState,
  targetId: string | null | undefined
): FamilyExecutionTargetResolution {
  const id = typeof targetId === 'string' ? targetId.trim() : '';
  if (!id) return { ok: false, reason: FAMILY_EXECUTION_REFUSE_NONE };
  const sovereignName = typeof campaign?.profile?.name === 'string' ? campaign.profile.name.trim().toLowerCase() : '';
  const lower = id.toLowerCase();
  if (FAMILY_EXECUTION_IMPERATOR_IDS.includes(lower) || (sovereignName !== '' && lower === sovereignName)) {
    return { ok: false, reason: FAMILY_EXECUTION_REFUSE_IMPERATOR };
  }
  const heir = (campaign?.dynasty?.heirs ?? []).find((h) => h.id === id);
  if (heir) {
    return isBastardHeir(heir)
      ? { ok: true, target: { id: heir.id, kind: 'bastard', name: heir.name }, reason: '' }
      : { ok: false, reason: FAMILY_EXECUTION_REFUSE_LEGITIMATE };
  }
  const consort = consortTarget(campaign);
  if (
    consort &&
    (id === consort.id || id === consort.name || id === 'spouse' || (consort.agentId !== null && id === consort.agentId))
  ) {
    return { ok: true, target: { id: consort.id, kind: 'spouse', name: consort.name }, reason: '' };
  }
  return { ok: false, reason: FAMILY_EXECUTION_REFUSE_NONE };
}

/** A deterministic, unused name for an unexpected offspring, drawn from the heir pool. */
function unexpectedOffspringName(campaign: CampaignState, gender: 'male' | 'female'): string {
  const taken = new Set(campaign.dynasty.heirs.map((h) => h.name));
  const suggestion = suggestHeirNames(campaign, gender, 12).find((name) => !taken.has(name));
  return suggestion ?? (gender === 'female' ? 'Fortunata' : 'Fortunatus');
}

/**
 * Roll the 15% unexpected-offspring chance for a kindness action. Only a
 * content household (grievance ≤ 20) conceives, and at most one unexpected
 * heir is born per cycle — a free, repeatable compliment must not be able to
 * farm an unbounded nursery out of a single lucky cycle.
 */
function maybeUnexpectedOffspring(campaign: CampaignState, nextGrievance: number, seedSalt: number): CampaignState {
  if (nextGrievance > OFFSPRING_MAX_GRIEVANCE) return campaign;
  if (campaign.dynasty.heirs.some((h) => h.bornCycle === campaign.cycle)) return campaign;
  const rng = mulberry32(
    campaign.cycle * 911 + seedSalt + campaign.dynasty.heirs.length * 131 + nextGrievance
  );
  if (rng() >= OFFSPRING_CHANCE) return campaign;
  const gender: 'male' | 'female' = heirGenderForOrdinal(nextHeirBirthOrdinal(campaign));
  const heir = welcomeHeir(campaign, unexpectedOffspringName(campaign, gender), offspringFocus(campaign));
  return heir.ok ? heir.state : campaign;
}

function offspringFocus(campaign: CampaignState): HeirDoctrineFocus {
  const agent = spouse(campaign).agent;
  const byRole: Record<string, HeirDoctrineFocus> = {
    commander: 'Martial',
    jurist: 'Jurisprudence',
    shadow: 'Intrigue',
    merchant: 'Commerce',
  };
  return byRole[agent?.role ?? ''] ?? 'Martial';
}

/**
 * Soothe the spouse by `delta` grievance, and roll for an unexpected offspring
 * when the household is content enough.
 */
function applyKindness(
  campaign: CampaignState,
  cost: number,
  delta: number,
  briefing: string
): { state: CampaignState; ok: boolean; message: string } {
  const { name, state } = spouse(campaign);
  if (!name || !state || state.runaway || state.committedToAsylum) {
    return { state: campaign, ok: false, message: 'Your spouse is not of the household to be soothed.' };
  }
  if (campaign.dinarii < cost) {
    return { state: campaign, ok: false, message: `This kindness requires ${cost} DA.` };
  }

  const nextGrievance = clamp(state.grievance - delta, 0, 100);
  const next: SpouseState = {
    ...state,
    grievance: nextGrievance,
    mood: moodForGrievance(nextGrievance),
  };

  let after: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    spouseState: next,
    markusBriefing: briefing,
  };

  // A content household can yield unexpected offspring.
  after = maybeUnexpectedOffspring(after, nextGrievance, name.length * 13);

  return { state: after, ok: true, message: briefing };
}

/** Bestow a costly gift upon the spouse. */
export function giveSpouseGift(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const { name } = spouse(campaign);
  if (!name) return { state: campaign, ok: false, message: 'You have no spouse to gift.' };
  return applyKindness(campaign, GIFT_COST, GIFT_SOOTHE, `You gifted ${name} a finery of the court (${-GIFT_SOOTHE} grievance).`);
}

/** A sincere compliment costs nothing but can soften a restless spouse. */
export function complimentSpouse(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const { name } = spouse(campaign);
  if (!name) return { state: campaign, ok: false, message: 'You have no spouse to flatter.' };
  return applyKindness(campaign, 0, COMPLIMENT_SOOTHE, `You praised ${name} before the court (${-COMPLIMENT_SOOTHE} grievance).`);
}

/** Advance the spouse's own career, easing their grievance and raising their loyalty. */
export function helpSpouseCareer(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const { name, agent, state } = spouse(campaign);
  if (!name || !agent || !state || state.runaway || state.committedToAsylum) {
    return { state: campaign, ok: false, message: 'Your spouse is not of the household to be advanced.' };
  }
  if (campaign.dinarii < CAREER_COST) return { state: campaign, ok: false, message: `Advancing their career requires ${CAREER_COST} DA.` };

  const nextGrievance = clamp(state.grievance - CAREER_SOOTHE, 0, 100);
  const next: SpouseState = { ...state, grievance: nextGrievance, mood: moodForGrievance(nextGrievance) };
  let after: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - CAREER_COST,
    spouseState: next,
    autonomousAgents: campaign.autonomousAgents.map((a) =>
      a.id === agent.id
        ? { ...a, completedMissions: a.completedMissions + 1, loyalty: clamp(a.loyalty + 6, 0, 100), energy: clamp(a.energy + 10, 0, 100) }
        : a
    ),
    markusBriefing: `You opened doors for ${name}'s career — their grievance eases, and their loyalty deepens.`,
  };

  after = maybeUnexpectedOffspring(after, nextGrievance, 137 + name.length * 17);
  return { state: after, ok: true, message: `Advanced ${name}'s career (${-CAREER_SOOTHE} grievance).` };
}

/** Undermine the spouse's rival in the court — a quiet kindness to the household. */
export function zersetzSpouseRival(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const { name } = spouse(campaign);
  if (!name) return { state: campaign, ok: false, message: 'You have no spouse whose rival to undermine.' };
  const rival = campaign.rivalFactions[0];
  if (!rival) return { state: campaign, ok: false, message: 'There is no rival faction to undermine.' };
  if (campaign.dinarii < RIVAL_ZERSETZ_COST) return { state: campaign, ok: false, message: `Requires ${RIVAL_ZERSETZ_COST} DA.` };

  const base = applyKindness(campaign, RIVAL_ZERSETZ_COST, RIVAL_ZERSETZ_SOOTHE, `You undermined ${rival.leaderName} for ${name}'s sake.`);
  if (!base.ok) return base;
  const state = recordDeed(base.state, 'zersetzung', `Undermined ${rival.leaderName} to please ${name}.`);
  return {
    state: {
      ...state,
      rivalFactions: state.rivalFactions.map((f) =>
        f.id === rival.id ? { ...f, influence: clamp(f.influence - 9, 0, 100), disenfranchised: f.disenfranchised || f.influence - 9 <= 20 } : f
      ),
    },
    ok: true,
    message: `Undermined ${rival.leaderName} (${-RIVAL_ZERSETZ_SOOTHE} grievance).`,
  };
}

/** Bribe the spouse's supervisors to ease their lot. */
export function bribeSpouseSupervisor(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const { name } = spouse(campaign);
  if (!name) return { state: campaign, ok: false, message: 'You have no spouse whose supervisor to bribe.' };
  const res = applyKindness(campaign, SUPERVISOR_BRIBE_COST, SUPERVISOR_BRIBE_SOOTHE, `You bribed ${name}'s supervisors (${-SUPERVISOR_BRIBE_SOOTHE} grievance).`);
  if (!res.ok) return res;
  // A bribe is the doctrine's highest pragmatic virtue (§A.2 / §M.7): it earns
  // the same reputational reward as a donation.
  return { ...res, state: applyTitheReputation(res.state, SUPERVISOR_BRIBE_COST) };
}

/** Commit a broken spouse to the asylum for treatment. */
export function commitSpouseToAsylum(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const { name, agent, state } = spouse(campaign);
  if (!name || !agent || !state) return { state: campaign, ok: false, message: 'You have no spouse to commit.' };
  if (state.committedToAsylum) return { state: campaign, ok: false, message: `${name} is already committed to the asylum.` };
  if (!state.substanceAbuse && state.grievance < 95) {
    return { state: campaign, ok: false, message: `${name} is not yet broken enough for the asylum.` };
  }

  const inmate = {
    id: `asylum_spouse_${agent.id}`,
    name,
    originKind: 'spouse',
    originId: agent.id,
    psyche: 20,
    disorder: 'Domestic derangement',
    criminalRecord: 30,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: campaign.cycle,
  } as unknown as AsylumInmate;

  const next: SpouseState = {
    ...state,
    committedToAsylum: true,
    abuseHousehold: false,
    substanceAbuse: false,
    // An inmate makes no household demands; drop any outstanding one.
    demand: null,
  };

  return {
    state: {
      ...campaign,
      spouseState: next,
      asylumInmates: [...campaign.asylumInmates, inmate],
      markusBriefing: `${name} was committed to the Insane Asylum for treatment. The household is quiet — for now.`,
    },
    ok: true,
    message: `Committed ${name} to the asylum.`,
  };
}

/** A Psychiatrist (or the Imperator) clears the sovereign's name and releases the spouse. */
export function clearSpouseStigma(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.currentOfficeId !== 'psychiatrist' && campaign.currentOfficeId !== 'imperator') {
    return { state: campaign, ok: false, message: 'Only a Psychiatrist (or the Imperator) may clear the household stigma.' };
  }
  const { name, agent, state } = spouse(campaign);
  if (!name || !agent || !state || !state.committedToAsylum) {
    return { state: campaign, ok: false, message: 'There is no committed spouse to absolve.' };
  }
  if (campaign.dinarii < ASYLUM_TREATMENT_COST) return { state: campaign, ok: false, message: `Treatment requires ${ASYLUM_TREATMENT_COST} DA.` };

  // Snapshot the household deeds on the ledger right now — a later slip is not
  // shielded by this absolution.
  const clearedDeedIds = snapshotClearedDeedIds(campaign, ['weakling', 'spouse_beater']);
  const released = clamp(state.grievance - 50, 0, 100);
  const next: SpouseState = {
    ...state,
    committedToAsylum: false,
    grievance: released,
    mood: moodForGrievance(released),
    demand: null,
    abuseToleratedCycles: 0,
    disciplineBackfires: 0,
  };
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - ASYLUM_TREATMENT_COST,
      spouseState: next,
      clearedDeedIds,
      notoriety: computeNotorietyFromDeeds(campaign.deeds ?? [], clearedDeedIds),
      asylumInmates: campaign.asylumInmates.filter((i) => i.id !== `asylum_spouse_${agent.id}`),
      markusBriefing: `The Psychiatrist has cleared your name. ${name} returns to the household, and the brands of the doormat and the abuser are lifted.`,
    },
    ok: true,
    message: `Your name is cleared; ${name} returns to the household.`,
  };
}

/** A pet's presence and health shapes the household's happiness (see spouseDynamics). */

function removePet(campaign: CampaignState, petId: string): CampaignState {
  const active = campaign.activePetId === petId ? { activePetId: null as string | null } : {};
  return { ...campaign, pets: campaign.pets.filter((p) => p.id !== petId), ...active };
}

/** Exile a pet — kinder than the arena, but the children will mourn it. */
export function exilePet(campaign: CampaignState, petId: string): { state: CampaignState; ok: boolean; message: string } {
  const pet = campaign.pets.find((p) => p.id === petId);
  if (!pet) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (campaign.activePetId === petId) return { state: campaign, ok: false, message: 'Stand the beast down before exiling it.' };
  const s = campaign.spouseState;
  const next = s ? { ...s, childrenHappy: clamp((s.childrenHappy ?? 50) - 10, 0, 100) } : s;
  return {
    state: { ...removePet(campaign, petId), spouseState: next, markusBriefing: `${pet.name} was exiled beyond the walls. The children grieve.` },
    ok: true,
    message: `Exiled ${pet.name}.`,
  };
}

/** Send a pet into the arena to die — a spectacle that pays, and wounds the children. */
export function arenaPet(campaign: CampaignState, petId: string): { state: CampaignState; ok: boolean; message: string } {
  const pet = campaign.pets.find((p) => p.id === petId);
  if (!pet) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (campaign.activePetId === petId) return { state: campaign, ok: false, message: 'Stand the beast down before sending it to the sand.' };
  const price = Math.round(pet.costDinarii * 0.5 + pet.loyalty * 2);
  const s = campaign.spouseState;
  const next = s ? { ...s, childrenHappy: clamp((s.childrenHappy ?? 50) - 15, 0, 100) } : s;
  let state: CampaignState = {
    ...removePet(campaign, petId),
    dinarii: campaign.dinarii + price,
    spouseState: next,
    markusBriefing: `${pet.name} was thrown to the sand of the Amphitheatre for ${price} DA. The children watched.`,
  };
  state = recordDeed(state, 'harsh_punishment', `Sent ${pet.name} into the arena to die.`);
  return { state, ok: true, message: `${pet.name} sent to the arena (+${price} DA).` };
}

/** Terminate a pet in front of the spouse and children — the cruelest farewell. */
export function terminatePetInFrontOfFamily(campaign: CampaignState, petId: string): { state: CampaignState; ok: boolean; message: string } {
  const pet = campaign.pets.find((p) => p.id === petId);
  if (!pet) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (campaign.activePetId === petId) return { state: campaign, ok: false, message: 'Stand the beast down first.' };
  const s = campaign.spouseState;
  const next = s
    ? {
        ...s,
        childrenHappy: clamp((s.childrenHappy ?? 50) - 25, 0, 100),
        grievance: clamp(s.grievance + 10, 0, 100),
        mood: moodForGrievance(clamp(s.grievance + 10, 0, 100)),
      }
    : s;
  let state: CampaignState = {
    ...removePet(campaign, petId),
    spouseState: next,
    markusBriefing: `${pet.name} was terminated before the household. The spouse and children are horrified.`,
  };
  state = recordDeed(state, 'harsh_punishment', `Terminated ${pet.name} in front of the family.`);
  return { state, ok: true, message: `${pet.name} terminated before the family.` };
}

/** Attempt adultery with a slave — produces bastard heir or brands adulterer. */
export function adultery(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  // Pick first available slave for simplicity (UI shows slaves when available)
  const slave = campaign.slaves.find((s) => s.health > 0);
  if (!slave) return { state: campaign, ok: false, message: 'No living slave available for adultery.' };
  return attemptAdultery(campaign, slave.id);
}

/** Bribe the spouse directly — costs 100 DA, reduces grievance by 25. */
export function bribeSpouse(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  return bribeSpouseCore(campaign);
}

// --- Wrapper functions matching PolityViewProps signatures (UI only) ---

/** Compliment the spouse — costs nothing, small grievance reduction. (UI wrapper) */
export function complimentSpouseUI(campaign: CampaignState): { ok: boolean; message: string } {
  const res = complimentSpouse(campaign);
  return { ok: res.ok, message: res.message };
}

/** Give a gift to the spouse — costs DA, reduces grievance. (UI wrapper) */
export function giveSpouseGiftUI(campaign: CampaignState): { ok: boolean; message: string } {
  const res = giveSpouseGift(campaign);
  return { ok: res.ok, message: res.message };
}

/** Help the spouse's career — costs DA, reduces grievance, advances their mission. (UI wrapper) */
export function helpSpouseCareerUI(campaign: CampaignState): { ok: boolean; message: string } {
  const res = helpSpouseCareer(campaign);
  return { ok: res.ok, message: res.message };
}

/** Bribe the spouse's supervisors — costs DA, reduces grievance. (UI wrapper) */
export function bribeSpouseSupervisorUI(campaign: CampaignState): { ok: boolean; message: string } {
  const res = bribeSpouseSupervisor(campaign);
  return { ok: res.ok, message: res.message };
}

/** Zersetzung against the spouse's rival — costs DA, reduces grievance, records deed. (UI wrapper) */
export function zersetzSpouseRivalUI(campaign: CampaignState): { ok: boolean; message: string } {
  const res = zersetzSpouseRival(campaign);
  return { ok: res.ok, message: res.message };
}

/** Commit the spouse to the asylum — requires broken spouse. (UI wrapper) */
export function commitSpouseToAsylumUI(campaign: CampaignState): { ok: boolean; message: string } {
  const res = commitSpouseToAsylum(campaign);
  return { ok: res.ok, message: res.message };
}

/** Clear spouse stigma via psychiatrist — costs DA, clears weakling/spouse_beater brands. (UI wrapper) */
export function clearSpouseStigmaUI(campaign: CampaignState): { ok: boolean; message: string } {
  const res = clearSpouseStigma(campaign);
  return { ok: res.ok, message: res.message };
}

/** Attempt adultery with a slave — produces bastard heir or brands adulterer. (UI wrapper) */
export function adulteryUI(campaign: CampaignState): { ok: boolean; message: string } {
  const res = adultery(campaign);
  return { ok: res.ok, message: res.message };
}

/** Bribe the spouse directly — costs 100 DA, reduces grievance by 25. (UI wrapper) */
export function bribeSpouseUI(campaign: CampaignState): { ok: boolean; message: string } {
  const res = bribeSpouse(campaign);
  return { ok: res.ok, message: res.message };
}
