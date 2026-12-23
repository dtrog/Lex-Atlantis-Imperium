/**
 * The Operative Cadre — the player spawns specialized agents, each embodying a
 * role from the real-world doctrine (KUBARK interrogation, OSS sabotage, Stasi
 * Zersetzung, KGB active measures) and lets them execute it autonomously each
 * cycle. This is the "spawn agents to perform the roles" layer that sits on top
 * of the existing deterministic engines.
 */
import type { AsylumInmate, CampaignState, Operative, OperativeRoleId } from './types';
import { doctrineStance } from './doctrineStance';
import { sabotageFacility, spreadDoctrine } from './diplomacyEngine';
import { spreadPropaganda, applyZersetzung, ZERSETZUNG_TECHNIQUES } from './propagandaEngine';
import { interrogatePrisoner, makeExample } from './tortureEngine';
import { experimentGenetics } from './eugenicsGeneticsEngine';
import { rehabilitateInmate, dischargeInmate, healPsyche } from './benevolenceEngine';
import { stateOf } from './officePractices';
import { tortureInmate } from './psychwarEngine';
import { consumeSentient } from './beastLabEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface OperativeArchetype {
  id: OperativeRoleId;
  name: string;
  title: string;
  costDinarii: number;
  description: string;
  sourceRef: string;
}

export const OPERATIVE_ARCHETYPES: OperativeArchetype[] = [
  { id: 'interrogator', name: 'Interrogator', title: 'Magister Quaestio', costDinarii: 220, description: 'Breaks prisoners for intelligence — persuasion first, pain last.', sourceRef: 'KUBARK (1963) §VIII–§IX · Educing Information · Gudjonsson' },
  { id: 'saboteur', name: 'Saboteur', title: 'Ferro Umbra', costDinarii: 240, description: 'Slows and sabotages a rival nation\u2019s infrastructure.', sourceRef: 'OSS Simple Sabotage Field Manual (1944)' },
  { id: 'propagandist', name: 'Propagandist', title: 'Vox Atlantis', costDinarii: 200, description: 'Broadcasts the doctrine through gray channels.', sourceRef: 'US PsyOps doctrine · Mitrokhin (KGB active measures)' },
  { id: 'zersetzung', name: 'Zersetzer', title: 'Solutor Mentis', costDinarii: 260, description: 'Decomposes a rival\u2019s mind by quiet, relentless intrusion.', sourceRef: 'Stasi Zersetzung (psychological warfare: Stasi, CIA, FBI, KGB)' },
  { id: 'spy_handler', name: 'Spy Handler', title: 'Custos Umbrorum', costDinarii: 280, description: 'Runs intelligence-gathering networks against a target nation.', sourceRef: 'Mitrokhin Archive, The Sword and the Shield (KGB illegals)' },
  { id: 'diplomat', name: 'Diplomat', title: 'Legatus Doctrinae', costDinarii: 180, description: 'Spreads the Lex into foreign institutions by persuasion.', sourceRef: 'Intelligence in an Insecure World · Introduction to Intelligence' },
  { id: 'eugenicist', name: 'Eugenicist', title: 'Magister Generis', costDinarii: 260, description: 'Refines the slave stock through genetic experimentation.', sourceRef: 'Historical eugenics (condemned) · game doctrine Vol 1 Leges Familiae' },
  { id: 'executioner', name: 'Executioner', title: 'Carnifex', costDinarii: 200, description: 'Makes public examples of prisoners as deterrent.', sourceRef: 'KUBARK §IX-H (pain as spectacle)' },
  { id: 'psychiatrist', name: 'Psychiatrist', title: 'Medicus Mentis', costDinarii: 220, description: 'Heals or weaponizes the mind — follows the sovereign\u2019s alignment.', sourceRef: 'Stasi (abuse of psychiatry) · COURAGE handbook (the counter)' },
];

const OPERATIVE_NAMES = ['Silvanus', 'Octavia', 'Drusus', 'Laelia', 'Corvin', 'Fabia', 'Tiberius', 'Livia', 'Cato', 'Aurelia', 'Petronius', 'Sabina'];

/** Next numeric suffix for `operative_${cycle}_N`, derived from the loaded roster
 *  so ids never collide after a reload (a module counter would reset to 0). */
function nextOperativeCounter(campaign: CampaignState): number {
  const prefix = `operative_${campaign.cycle}_`;
  let max = 0;
  for (const op of campaign.operatives) {
    if (typeof op.id !== 'string' || !op.id.startsWith(prefix)) continue;
    const suffix = Number(op.id.slice(prefix.length));
    if (Number.isInteger(suffix) && suffix > max) max = suffix;
  }
  return max + 1;
}

/** Spawn a new operative of the chosen role. */
export function spawnOperative(
  campaign: CampaignState,
  roleId: OperativeRoleId
): { state: CampaignState; ok: boolean; message: string } {
  const archetype = OPERATIVE_ARCHETYPES.find((a) => a.id === roleId);
  if (!archetype) return { state: campaign, ok: false, message: 'Unknown operative role.' };
  if (campaign.dinarii < archetype.costDinarii) {
    return { state: campaign, ok: false, message: `Requires ${archetype.costDinarii} DA.` };
  }
  const counter = nextOperativeCounter(campaign);
  const name = OPERATIVE_NAMES[(campaign.cycle + counter) % OPERATIVE_NAMES.length];
  const operative: Operative = {
    id: `operative_${campaign.cycle}_${counter}`,
    name: `${name} (${archetype.title})`,
    roleId,
    sourceRef: archetype.sourceRef,
    loyalty: 60,
    effectiveness: clamp(4 + (campaign.cycle % 7), 4, 10),
    missionsRun: 0,
    lastResult: 'Freshly sworn to the Imperium.',
  };
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - archetype.costDinarii,
      operatives: [...campaign.operatives, operative],
      markusBriefing: `${operative.name} has joined the Operative Cadre — a ${archetype.name} sworn to the Lex.`,
    },
    ok: true,
    message: `Spawned ${operative.name}.`,
  };
}

/** Dismiss an operative from the Cadre. */
export function dismissOperative(
  campaign: CampaignState,
  operativeId: string
): { state: CampaignState; ok: boolean; message: string } {
  const op = campaign.operatives.find((o) => o.id === operativeId);
  if (!op) return { state: campaign, ok: false, message: 'Operative not found.' };
  return {
    state: { ...campaign, operatives: campaign.operatives.filter((o) => o.id !== operativeId) },
    ok: true,
    message: `${op.name} dismissed from the Cadre.`,
  };
}

// ---- target pickers ---------------------------------------------------------

function firstUnbrokenPrisoner(campaign: CampaignState) {
  return (campaign.prisoners ?? []).find((p) => !p.broken);
}
function firstNonAlliedNation(campaign: CampaignState) {
  return campaign.nations.find((n) => n.stance !== 'allied' && n.stance !== 'subjugated');
}
function firstNonSubjugatedNation(campaign: CampaignState) {
  return campaign.nations.find((n) => n.stance !== 'subjugated');
}
function firstRivalFaction(campaign: CampaignState) {
  return campaign.rivalFactions.find((f) => !f.disenfranchised);
}
function firstEugenicistSubject(campaign: CampaignState) {
  return (campaign.slaves ?? []).find((s) => {
    const tier = typeof s.geneticTier === 'number' && Number.isFinite(s.geneticTier) ? s.geneticTier : 0;
    const health = typeof s.health === 'number' && Number.isFinite(s.health) ? s.health : 0;
    return health > 0 && tier < 3;
  });
}
function firstAsylumInmate(campaign: CampaignState) {
  return campaign.asylumInmates[0];
}

// ---- standing orders (Wave 81 / W2-KINDS-04) --------------------------------

/** The default technique an undirected Zersetzer uses (Pebble Counters, 65 DA). */
export const ZERSETZER_DEFAULT_TECHNIQUE = 'pebble_counters';

/** The technique a Zersetzer will actually use: the ordered one when valid. */
export function zersetzerTechniqueId(op: Pick<Operative, 'techniqueId'> | undefined): string {
  const id = op?.techniqueId;
  return id && ZERSETZUNG_TECHNIQUES.some((t) => t.id === id) ? id : ZERSETZER_DEFAULT_TECHNIQUE;
}

/** The faction a Zersetzer will strike, honouring its standing target order. */
export function zersetzerTarget(campaign: CampaignState, op: Pick<Operative, 'targetId'> | undefined) {
  if (op?.targetId) {
    const named = campaign.rivalFactions.find((f) => f.id === op.targetId);
    return named && !named.disenfranchised ? named : undefined;
  }
  return firstRivalFaction(campaign);
}

/** Target options for the Cadre's Zersetzer directive select. */
export function zersetzerTargetOptions(campaign: CampaignState): { id: string; name: string }[] {
  return (campaign.rivalFactions ?? [])
    .filter((f) => !f.disenfranchised)
    .map((f) => ({ id: f.id, name: `${f.leaderTitle} ${f.leaderName}`.trim() || f.name }));
}

/**
 * Give a spawned operative a standing order. `targetId` / `techniqueId` set the
 * Zersetzer's next strikes; `null` clears a field back to the autonomous
 * default. Only the Zersetzer takes orders in this wave.
 */
export function directOperative(
  campaign: CampaignState,
  operativeId: string,
  directive: { targetId?: string | null; techniqueId?: string | null }
): { state: CampaignState; ok: boolean; message: string } {
  const op = campaign.operatives.find((o) => o.id === operativeId);
  if (!op) return { state: campaign, ok: false, message: 'Operative not found.' };
  if (op.roleId !== 'zersetzung') {
    return { state: campaign, ok: false, message: `${op.name} follows its own doctrine — no standing orders.` };
  }
  if (directive.targetId) {
    const faction = campaign.rivalFactions.find((f) => f.id === directive.targetId && !f.disenfranchised);
    if (!faction) return { state: campaign, ok: false, message: 'That faction is no longer an active rival.' };
  }
  if (directive.techniqueId && !ZERSETZUNG_TECHNIQUES.some((t) => t.id === directive.techniqueId)) {
    return { state: campaign, ok: false, message: 'Unknown Zersetzung technique.' };
  }
  const next: Operative = { ...op };
  if (directive.targetId !== undefined) {
    if (directive.targetId === null) delete next.targetId;
    else next.targetId = directive.targetId;
  }
  if (directive.techniqueId !== undefined) {
    if (directive.techniqueId === null) delete next.techniqueId;
    else next.techniqueId = directive.techniqueId;
  }
  const targetName = directive.targetId
    ? zersetzerTargetOptions(campaign).find((t) => t.id === directive.targetId)?.name
    : undefined;
  const techniqueName = ZERSETZUNG_TECHNIQUES.find((t) => t.id === next.techniqueId)?.name;
  const parts = [
    targetName ? `target ${targetName}` : directive.targetId === null ? 'target back to first active faction' : '',
    techniqueName ? `technique ${techniqueName}` : directive.techniqueId === null ? 'technique back to Pebble Counters' : '',
  ].filter(Boolean);
  return {
    state: {
      ...campaign,
      operatives: campaign.operatives.map((o) => (o.id === operativeId ? next : o)),
    },
    ok: true,
    message: `${op.name} standing order updated${parts.length ? ` — ${parts.join(' · ')}` : ''}.`,
  };
}

// ---- per-role execution -----------------------------------------------------

/** Execute one operative's role for this cycle. Returns the new state + a result note. */
function runOperative(campaign: CampaignState, op: Operative): { state: CampaignState; note: string } {
  switch (op.roleId) {
    case 'interrogator': {
      const p = firstUnbrokenPrisoner(campaign);
      if (!p) return { state: campaign, note: 'No unbroken prisoner to question.' };
      const technique = op.effectiveness >= 7 ? 'kubark_debility' : 'cold_interrogation';
      // The operative *is* the Interrogator: office-gated techniques must not
      // depend on which seat the sovereign happens to hold this cycle.
      const assumed = { ...campaign, currentOfficeId: 'interrogator' as const };
      const res = interrogatePrisoner(assumed, p.id, technique);
      const state = res.ok ? { ...res.state, currentOfficeId: campaign.currentOfficeId } : campaign;
      return { state, note: res.message };
    }
    case 'saboteur': {
      const nation = firstNonAlliedNation(campaign);
      if (!nation) return { state: campaign, note: 'No non-allied nation to sabotage.' };
      const res = sabotageFacility(campaign, nation.id);
      return { state: res.ok ? res.state : campaign, note: res.message };
    }
    case 'propagandist': {
      const nation = firstNonSubjugatedNation(campaign);
      if (!nation) return { state: campaign, note: 'No nation to propagandize.' };
      const res = spreadPropaganda(campaign, 'nation', nation.id, 'gray_propaganda');
      return { state: res.ok ? res.state : campaign, note: res.message };
    }
    case 'zersetzung': {
      // Wave 81 (W2-KINDS-04 / PK-04 / DARK-05) — the sovereign may name the
      // faction and the technique. A named faction that is gone (disenfranchised
      // or removed) leaves the Zersetzer idle rather than re-targeting silently.
      const faction = zersetzerTarget(campaign, op);
      if (op.targetId && !faction) {
        return { state: campaign, note: 'Idle — the ordered rival faction is gone.' };
      }
      // A Zersetzer with nothing left to decompose must not keep paying 65 DA
      // (and adding Shadow + a ledger row) for a strike that cannot land.
      if (!faction) return { state: campaign, note: 'No active rival faction to decompose.' };
      // Zersetzung is office-gated (Custos Umbrae / Speculator); the spawned
      // Zersetzer embodies that office for its own autonomous run.
      const assumed = { ...campaign, currentOfficeId: 'custos_umbrae' as const };
      const res = applyZersetzung(assumed, faction.id, 'rival_faction', zersetzerTechniqueId(op));
      const state = res.ok ? { ...res.state, currentOfficeId: campaign.currentOfficeId } : campaign;
      return { state, note: res.message };
    }
    case 'spy_handler': {
      const nation = firstNonSubjugatedNation(campaign);
      if (!nation) return { state: campaign, note: 'No nation to run a network in.' };
      // Inline intel gathering (no strategyEngine import to avoid a cycle).
      const intel = Math.round(10 + op.effectiveness * 6 + (campaign.cycle % 7));
      const state: CampaignState = {
        ...campaign,
        dinarii: campaign.dinarii + intel,
        alignment: { ...campaign.alignment, shadow: campaign.alignment.shadow + 2 },
        oppositionPower: clamp((campaign.oppositionPower ?? 50) - 2, 0, 100),
      };
      return { state, note: `${op.name} gathered ${intel} DA of intelligence from ${nation.name}.` };
    }
    case 'diplomat': {
      const nation = firstNonSubjugatedNation(campaign);
      if (!nation) return { state: campaign, note: 'No nation to negotiate with.' };
      const res = spreadDoctrine(campaign, nation.id);
      return { state: res.ok ? res.state : campaign, note: res.message };
    }
    case 'eugenicist': {
      const slave = firstEugenicistSubject(campaign);
      if (!slave) return { state: campaign, note: 'No living slave below Splice Tier 3 to refine.' };
      // Temporarily assume the Eugenicist office so the autonomous agent may operate.
      // Autonomous refinement neither obeys nor consumes the player's once-per-cycle practice lock.
      const res = experimentGenetics({ ...campaign, currentOfficeId: 'eugenicist' as const }, slave.id, { autonomous: true });
      const state = res.ok ? { ...res.state, currentOfficeId: campaign.currentOfficeId } : campaign;
      return { state, note: res.message };
    }
    case 'executioner': {
      const p = campaign.prisoners[0];
      if (!p) return { state: campaign, note: 'No prisoner to make an example of.' };
      // Wave 78 (W2-DARK-02) — makeExample is office-bound; the spawned
      // Executioner embodies its own office for its autonomous run, exactly as
      // the Eugenicist / Zersetzer precedents above.
      const assumed = { ...campaign, currentOfficeId: 'executioner' as const };
      const res = makeExample(assumed, p.id);
      const state = res.ok ? { ...res.state, currentOfficeId: campaign.currentOfficeId } : campaign;
      return { state, note: res.message };
    }
    case 'psychiatrist': {
      // An heir broken by the household (e.g. the Undertaker's toll) is seen first.
      const troubledHeir = campaign.dynasty.heirs.find((h) => h.disorder || (h.psyche ?? 100) < 40);
      if (troubledHeir) {
        if (doctrineStance(campaign) === 'reform') {
          return {
            state: healPsyche(campaign, troubledHeir.id, 'heir'),
            note: `${troubledHeir.name} is treated by the psychiatrist.`,
          };
        }
        const psycheAfter = clamp((troubledHeir.psyche ?? 100) - 10, 0, 100);
        if (psycheAfter > 0) {
          const heirs = campaign.dynasty.heirs.map((h) =>
            h.id === troubledHeir.id ? { ...h, psyche: psycheAfter } : h
          );
          return {
            state: { ...campaign, dynasty: { ...campaign.dynasty, heirs } },
            note: `${troubledHeir.name} is broken further by the psychiatrist.`,
          };
        }
        // A mind fully broken by terror is institutionalized exactly once: the
        // heir leaves the household roster (mirroring Zersetzung collapse) and
        // enters the asylum, instead of being re-committed every cycle. A legacy
        // save can still list the same heir on the roster after an older commit;
        // keep the existing record rather than adding a duplicate inmate.
        const alreadyCommitted = (campaign.asylumInmates ?? []).some(
          (i) => i.originKind === 'heir' && i.originId === troubledHeir.id
        );
        const removed = consumeSentient(campaign, troubledHeir.id, 'heir');
        const inmate: AsylumInmate = {
          id: `inmate_${campaign.cycle}_${troubledHeir.id}`,
          name: troubledHeir.name,
          originKind: 'heir',
          originId: troubledHeir.id,
          psyche: 0,
          disorder: 'Mental breakdown',
          criminalRecord: 20,
          institutionalized: true,
          enslaved: false,
          tortured: false,
          committedCycle: campaign.cycle,
          // W2-PSYCH-87-01 — keep the whole record so discharge can restore
          // the heir who went in, not a default-shaped stranger.
          heirSnapshot: { ...troubledHeir },
        };
        return {
          state: {
            ...removed,
            asylumInmates: alreadyCommitted
              ? removed.asylumInmates
              : [inmate, ...(removed.asylumInmates ?? [])],
          },
          note: `${troubledHeir.name} is broken by the psychiatrist and committed to the asylum.`,
        };
      }
      const good = doctrineStance(campaign) === 'reform';
      if (good) {
        // W2-PSYCH-87-02 — the court psychiatrist closes the loop on care. A
        // patient already whole (psyche 100) and steady is discharged, never
        // "re-treated" for another free +2 ethics tick (PSYCH-87-03); the
        // next cycle's care goes to the first inmate still not yet whole
        // (complete rows are skipped), and a patient whom that care leaves at
        // 100/steady is discharged in the same cycle.
        let state = campaign;
        const notes: string[] = [];
        const wholeAndSteady = (i: AsylumInmate) =>
          (i.psyche ?? 0) >= 100 && stateOf(state, i.id) === 'steady';
        for (const patient of [...(state.asylumInmates ?? [])]) {
          if (!wholeAndSteady(patient)) continue;
          const out = dischargeInmate(state, patient.id);
          notes.push(out.message);
          if (out.ok) state = out.state;
        }
        const patient = (state.asylumInmates ?? []).find((i) => !wholeAndSteady(i));
        if (patient) {
          const res = rehabilitateInmate(state, patient.id);
          notes.push(res.message);
          if (res.ok) {
            state = res.state;
            const after = (state.asylumInmates ?? []).find((i) => i.id === patient.id);
            if (after && wholeAndSteady(after)) {
              const out = dischargeInmate(state, after.id);
              notes.push(out.message);
              if (out.ok) state = out.state;
            }
          }
        }
        return { state, note: notes.length > 0 ? notes.join(' ') : 'No asylum inmate to treat.' };
      }
      const inmate = firstAsylumInmate(campaign);
      if (!inmate) return { state: campaign, note: 'No asylum inmate to treat.' };
      // Torture is a Psychiatrist privilege; the autonomous operative assumes the office.
      const res = tortureInmate({ ...campaign, currentOfficeId: 'psychiatrist' as const }, inmate.id);
      const state = res.ok ? { ...res.state, currentOfficeId: campaign.currentOfficeId } : campaign;
      return { state, note: res.message };
    }
    default:
      return { state: campaign, note: 'Idle.' };
  }
}

/** Advance the whole Cadre one cycle: each operative executes its role in turn. */
export function stepOperatives(campaign: CampaignState): CampaignState {
  if (campaign.operatives.length === 0) return campaign;
  let state = campaign;
  const updated: Operative[] = [];
  for (const op of campaign.operatives) {
    const result = runOperative(state, op);
    state = result.state;
    updated.push({ ...op, missionsRun: op.missionsRun + 1, lastResult: result.note });
  }
  return { ...state, operatives: updated };
}
