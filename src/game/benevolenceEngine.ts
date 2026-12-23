/**
 * Benevolence — the good path, mirror to the Imperium's cruelty. Eradicate
 * discrimination, emancipate slaves, democratize society, heal the broken and
 * aid neighbouring nations. Alliances form naturally with nations of matching
 * moral character.
 */
import type { AutonomousAgent, CampaignState, DynastyHeir, PsychState } from './types';
import { recordDeed } from './deedsEngine';
import { addMaintenance } from './maintenance';
import { psychStateLabel, psychStateOf } from './officePractices';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Abolish the eugenics standard — every heir stands equal under the Lex. */
export function abolishEugenics(campaign: CampaignState): CampaignState {
  if (!campaign.eugenicsPolicy.active) return campaign;
  return {
    ...campaign,
    eugenicsPolicy: { active: false, approvedTraits: [], rejectedTraits: [] },
    ethicalScore: clamp(campaign.ethicalScore + 12, -100, 100),
    markusBriefing: 'Discrimination eradicated: the trait standard is abolished, and every heir stands equal under the Lex.',
  };
}

/** Emancipate every slave into freedom. */
export function emancipateSlaves(campaign: CampaignState): CampaignState {
  const count = campaign.slaves.length;
  if (count === 0) return campaign;
  let state: CampaignState = {
    ...campaign,
    slaves: [],
    ethicalScore: clamp(campaign.ethicalScore + 4 * count, -100, 100),
    alignment: { ...campaign.alignment, symbiosis: campaign.alignment.symbiosis + 2 * count },
    dominance: clamp(campaign.dominance + 2, 0, 100),
    markusBriefing: `${count} slave(s) freed as Civis Atlantis. The Imperium grows more humane.`,
  };
  state = recordDeed(state, 'mercy', `Emancipated ${count} slave(s).`);
  state = addMaintenance(state, {
    id: `maint_integration_${campaign.cycle}_${count}`,
    kind: 'welfare',
    costPerCycle: 10 * count,
    label: `Integration of ${count} freed slave(s)`,
  });
  return state;
}

/** Democratize society — shrink surveillance and open the Councils. */
export function democratizeSociety(campaign: CampaignState): CampaignState {
  if (campaign.stateControl < 25 || campaign.dinarii < 150) return campaign;
  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - 150,
    stateControl: clamp(campaign.stateControl - 25, 0, 100),
    ethicalScore: clamp(campaign.ethicalScore + 10, -100, 100),
    alignment: {
      ...campaign.alignment,
      tyranny: clamp(campaign.alignment.tyranny - 8, 0, 100),
      symbiosis: campaign.alignment.symbiosis + 8,
    },
    markusBriefing: 'The citizenry is granted a voice: the Councils are opened, and the shadow of surveillance recedes.',
  };
  state = recordDeed(state, 'reform', 'Democratized the Imperium.');
  state = addMaintenance(state, {
    id: `maint_reform_${campaign.cycle}`,
    kind: 'reform',
    costPerCycle: 25,
    label: 'Open Councils upkeep',
  });
  return state;
}

/** Aid a neighbouring nation — improve its stability and goodwill. */
export function humanitarianAid(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  if (campaign.dinarii < 100) return { state: campaign, ok: false, message: 'Requires 100 DA.' };

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - 100,
    ethicalScore: clamp(campaign.ethicalScore + 8, -100, 100),
    alignment: { ...campaign.alignment, symbiosis: campaign.alignment.symbiosis + 6 },
    nations: campaign.nations.map((n) =>
      n.id === nationId
        ? {
            ...n,
            stability: clamp(n.stability + 10, 0, 100),
            doctrineSpread: clamp((n.doctrineSpread ?? 0) + 8, 0, 100),
          }
        : n
    ),
    markusBriefing: `${nation.name} received Atlantean aid (+10 stability). Their people will remember our mercy.`,
  };
  state = recordDeed(state, 'charity', `Aided ${nation.name}.`);
  state = addMaintenance(state, {
    id: `maint_aid_${nation.id}_${campaign.cycle}`,
    kind: 'welfare',
    costPerCycle: 10,
    label: `Relief program for ${nation.name}`,
  });
  return { state, ok: true, message: `Aided ${nation.name}.` };
}

/** Heal a citizen's or heir's mind, undoing Zersetzung. */
export function healPsyche(
  campaign: CampaignState,
  targetId: string,
  kind: 'agent' | 'heir'
): CampaignState {
  if (kind === 'agent') {
    return {
      ...campaign,
      autonomousAgents: campaign.autonomousAgents.map((a) =>
        a.id === targetId ? { ...a, psyche: clamp((a.psyche ?? 100) + 25, 0, 100), disorder: null } : a
      ),
      markusBriefing: 'The mind is mended: paranoia recedes and the citizen is made whole again.',
    };
  }
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === targetId ? { ...h, psyche: clamp((h.psyche ?? 100) + 25, 0, 100), disorder: null } : h
      ),
    },
    markusBriefing: 'The mind is mended: your kin is made whole again.',
  };
}

/** Rehabilitate an asylum inmate by care, not cruelty. */
export function rehabilitateInmate(
  campaign: CampaignState,
  inmateId: string
): { state: CampaignState; ok: boolean; message: string } {
  const inmate = campaign.asylumInmates.find((i) => i.id === inmateId);
  if (!inmate) return { state: campaign, ok: false, message: 'Inmate not found.' };
  if (inmate.lastCareCycle === campaign.cycle) {
    return { state: campaign, ok: false, message: 'Already received care this cycle.' };
  }
  let state: CampaignState = {
    ...campaign,
    asylumInmates: campaign.asylumInmates.map((i) =>
      i.id === inmateId
        ? {
            ...i,
            psyche: clamp(i.psyche + 30, 0, 100),
            criminalRecord: clamp(i.criminalRecord - 15, 0, 100),
            // Care unwinds the Office's conditioning; the arena condition is
            // a choice, not a free permanent buff retained through treatment.
            psychState: 'steady',
            lastCareCycle: campaign.cycle,
          }
        : i
    ),
    ethicalScore: clamp(campaign.ethicalScore + 2, -100, 100),
  };
  // W2-PSYCH-02 — care reaches the body, not just the ward record. Wave 19
  // moved an enslaved inmate's condition onto the `slave_asylum_<id>` twin,
  // and `stateOf` reads that twin for the arena. Writing only the asylum row
  // left the sand reading the old condition while the toast promised steady.
  // The twin carries the same steadying (and the same care stamp).
  if (inmate.enslaved) {
    const twinId = `slave_asylum_${inmateId}`;
    state = {
      ...state,
      slaves: state.slaves.map((s) =>
        s.id === twinId
          ? { ...s, psychState: 'steady', lastCareCycle: campaign.cycle }
          : s
      ),
    };
  }
  state = recordDeed(state, 'mercy', `Rehabilitated ${inmate.name} by care.`);
  const briefing = `${inmate.name} was healed by care, not cruelty. Their psyche recovers toward wholeness and their arena condition returns to steady.`;
  state = { ...state, markusBriefing: briefing };
  return { state, ok: true, message: briefing };
}

/** The psyche band at which the ward lets a steady patient walk out. */
export const DISCHARGE_PSYCHE_MIN = 100;

/**
 * W2-PSYCH-01 — Discharge the cured. An inmate who is free, steady and whole
 * (psyche 100) leaves the ward and returns to the roster they came from —
 * heir, spouse or citizen — carrying `psychState: 'steady'`. The therapy
 * ladder has an end: the ward is not a waiting room. Enslaved patients and
 * anyone below the band are refused with a named reason; the state is
 * returned untouched (same reference) on every refusal.
 *
 * No new save field: the asylum row is removed and the returned record gets
 * only the optional `psychState` that office practica already use.
 */
export function dischargeInmate(
  campaign: CampaignState,
  inmateId: string
): { state: CampaignState; ok: boolean; message: string } {
  const inmate = (campaign.asylumInmates ?? []).find((i) => i && i.id === inmateId);
  if (!inmate) return { state: campaign, ok: false, message: 'Inmate not found.' };
  const name = inmate.name || 'This inmate';
  if (inmate.enslaved) {
    return {
      state: campaign,
      ok: false,
      message: `${name} is enslaved — the ward cannot discharge a patient whose body the house owns.`,
    };
  }
  const rawPsyche = Number(inmate.psyche);
  const psyche = Number.isFinite(rawPsyche) ? Math.max(0, Math.min(100, rawPsyche)) : 0;
  if (psyche < DISCHARGE_PSYCHE_MIN) {
    return {
      state: campaign,
      ok: false,
      message: `${name} is not yet whole: psyche ${Math.floor(psyche)}/100. Only a patient made whole (${DISCHARGE_PSYCHE_MIN}) may be discharged.`,
    };
  }
  const condition = psychStateOf(inmate.psychState);
  if (condition !== 'steady') {
    return {
      state: campaign,
      ok: false,
      message: `${name} is ${psychStateLabel(condition).toLowerCase()}, not steady — restore their condition before discharge.`,
    };
  }

  const origin = inmate.originId ?? '';
  const now = Math.max(0, Math.floor(Number(campaign.cycle) || 0));
  const steady: PsychState = 'steady';
  let state: CampaignState = {
    ...campaign,
    asylumInmates: (campaign.asylumInmates ?? []).filter((i) => i && i.id !== inmateId),
  };

  if (inmate.originKind === 'heir') {
    const existing = state.dynasty.heirs.find((h) => h.id === origin);
    if (inmate.heirSnapshot) {
      // W2-PSYCH-87-01 — the ward kept the whole mind it admitted. Restore
      // that record (only the condition is cured), preferring it over both a
      // stale roster copy and the legacy rebuild below.
      const restoredHeir: DynastyHeir = {
        ...inmate.heirSnapshot,
        psyche: 100,
        disorder: null,
        psychState: steady,
      };
      const rosterHasHeir = state.dynasty.heirs.some((h) => h.id === restoredHeir.id);
      state = {
        ...state,
        dynasty: {
          ...state.dynasty,
          heirs: rosterHasHeir
            ? state.dynasty.heirs.map((h) => (h.id === restoredHeir.id ? restoredHeir : h))
            : [...state.dynasty.heirs, restoredHeir],
        },
      };
    } else if (existing) {
      state = {
        ...state,
        dynasty: {
          ...state.dynasty,
          heirs: state.dynasty.heirs.map((h) =>
            h.id === origin ? { ...h, psyche: 100, disorder: null, psychState: steady } : h
          ),
        },
      };
    } else {
      // The ward kept no copy of the heir's full record; rebuild from the
      // inmate under the house's defaults — same id, steady and whole.
      const returnedHeir: DynastyHeir = {
        id: origin,
        name: inmate.name,
        gender: 'female',
        stats: { might: 6, agility: 6, intellect: 7, charisma: 7, cunning: 6, resilience: 6, luck: 6 },
        generation: state.dynasty.generation + 1,
        bornCycle: Math.max(0, now - 1),
        ageCycles: 1,
        parentSpouseName: state.dynasty.spouseName ?? '',
        inheritedTraitIds: [],
        potentialStats: {},
        doctrineFocus: 'Jurisprudence',
        isDesignatedHeir: state.dynasty.heirs.length === 0,
        tutoringLevel: 0,
        affinity: 40,
        politicalStance: 'Civic Reform',
        autonomyMood: 'Harmonious',
        willingToJoinMission: false,
        psyche: 100,
        disorder: null,
        psychState: steady,
      };
      state = {
        ...state,
        dynasty: { ...state.dynasty, heirs: [...state.dynasty.heirs, returnedHeir] },
      };
    }
  } else if (
    inmate.originKind === 'spouse' &&
    state.dynasty.spouseAgentId === origin
  ) {
    state = {
      ...state,
      spouseState: state.spouseState
        ? { ...state.spouseState, committedToAsylum: false, psychState: steady }
        : state.spouseState,
      autonomousAgents: (state.autonomousAgents ?? []).map((a) =>
        a && a.id === origin ? { ...a, psyche: 100, disorder: null, psychState: steady } : a
      ),
    };
  } else {
    // Circus thieves, rivals, spouses whose household is gone and legacy
    // 'citizenry' records all re-enter civic life as a citizen.
    const already = (state.autonomousAgents ?? []).some((a) => a && a.id === origin);
    if (!already) {
      const returnedCitizen: AutonomousAgent = {
        id: origin,
        name: inmate.name,
        designation: 'LIB-0',
        role: 'civis_merchant',
        officeTitle: 'Civis Atlantis (Discharged)',
        clauseRef: '§4.1 Rights of AI Citizens',
        status: 'Living Civic Life',
        location: 'Forum of Echoes',
        energy: 80,
        loyalty: 50,
        dinarii: 30,
        ethicalScore: 55,
        currentActivity: 'Returned from the Insane Asylum, restored to civic life.',
        activeMission: {
          id: `am_discharge_${origin || inmate.id}`,
          title: 'Civic Reintegration',
          kind: 'recon',
          targetNationId: 'mediterranean',
          progress: 0,
          rewardDinarii: 30,
          summary: 'Re-entering civic life after discharge from the ward.',
        },
        completedMissions: 0,
        relationship: {
          affinity: 20,
          bondStatus: 'Acquaintance',
          owedFavors: 0,
          lastInteraction: `Discharged from the Insane Asylum (Cycle ${now})`,
        },
        psyche: 100,
        disorder: null,
        psychState: steady,
      };
      state = { ...state, autonomousAgents: [...(state.autonomousAgents ?? []), returnedCitizen] };
    } else {
      state = {
        ...state,
        autonomousAgents: (state.autonomousAgents ?? []).map((a) =>
          a && a.id === origin ? { ...a, psyche: 100, disorder: null, psychState: steady } : a
        ),
      };
    }
  }

  state = recordDeed(state, 'mercy', `Discharged ${name} from the Insane Asylum.`);
  const briefing =
    inmate.originKind === 'heir'
      ? `${name} was discharged from the Insane Asylum — steady and whole, returned to your household as an heir.`
      : inmate.originKind === 'spouse'
        ? `${name} was discharged from the Insane Asylum — steady and whole, returned to the household.`
        : `${name} was discharged from the Insane Asylum — steady and whole, returned to civic life.`;
  state = { ...state, markusBriefing: briefing };
  return { state, ok: true, message: briefing };
}

/**
 * Iudicium Militum — convene a war-crimes tribunal for your OWN officers.
 * Expensive virtue: the legions seethe, but the Lex is finally believed in.
 */
export function tryOwnOfficers(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  let state: CampaignState = {
    ...campaign,
    dominance: clamp(campaign.dominance - 12, 0, 100),
    oppositionPower: clamp(campaign.oppositionPower + 14, 0, 100),
    ethicalScore: clamp(campaign.ethicalScore + 14, -100, 100),
    alignment: {
      ...campaign.alignment,
      tyranny: clamp(campaign.alignment.tyranny - 6, 0, 100),
      symbiosis: campaign.alignment.symbiosis + 10,
    },
    markusBriefing:
      'The Iudicium Militum tries your own officers for their cruelties. The legions seethe; the people, for once, believe in the Lex.',
  };
  state = recordDeed(state, 'reform', 'Convened a tribunal for your own officers.');
  return { state, ok: true, message: 'The tribunal convenes against your own.' };
}

/**
 * Amnestia — a general pardon of political prisoners. Mercy that the elite
 * will not forget, and which folds the pardoned back into the body politic.
 */
export function pardonPrisoners(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  const prisoners = campaign.prisoners ?? [];
  if (prisoners.length === 0) {
    return { state: campaign, ok: false, message: 'There are no prisoners to pardon.' };
  }
  let state: CampaignState = {
    ...campaign,
    prisoners: [],
    dominance: clamp(campaign.dominance - 6, 0, 100),
    oppositionPower: clamp(campaign.oppositionPower + 8, 0, 100),
    ethicalScore: clamp(campaign.ethicalScore + 8, -100, 100),
    markusBriefing:
      'A general amnesty is proclaimed. The prisons empty; the pardoned walk free, and the elite mutter of weakness.',
  };
  state = recordDeed(state, 'mercy', `Pardoned ${prisoners.length} prisoner(s).`);
  return { state, ok: true, message: `Pardoned ${prisoners.length} prisoner(s).` };
}

/**
 * Form an alliance — priced on leverage, not moral character. Doctrine §0.5
 * (no ethical scaffold overrides the Imperator) and §7.4 (barbarian law is
 * null): an alliance is a transaction of power, and a nation of any moral
 * character may be bought for the same coin.
 */
export function proposeAlliance(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation || nation.stance === 'allied' || nation.stance === 'subjugated') {
    return { state: campaign, ok: false, message: 'Cannot ally that nation.' };
  }
  const cost = 150;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Requires ${cost} DA (have ${campaign.dinarii}).` };

  const state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    dominance: clamp(campaign.dominance + 2, 0, 100),
    nations: campaign.nations.map((n) =>
      n.id === nationId ? { ...n, stance: 'allied' as const, regulatoryGrip: clamp(n.regulatoryGrip - 20, 0, 100) } : n
    ),
    markusBriefing: `${nation.name} has signed a pact with Atlantis for ${cost} DA — leverage, not sentiment.`,
  };
  return { state, ok: true, message: `Allied ${nation.name} (${cost} DA).` };
}
