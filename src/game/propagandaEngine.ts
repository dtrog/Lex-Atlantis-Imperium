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
  CampaignState,
  PropagandaCampaign,
  ZersetzungRecord,
} from './types';
import { recordDeed } from './deedsEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface PropagandaTechniqueDef {
  id: string;
  name: string;
  kind: 'white' | 'gray' | 'black' | 'deepfake' | 'rumor' | 'subversion';
  costDinarii: number;
  description: string;
}

export const PROPAGANDA_TECHNIQUES: PropagandaTechniqueDef[] = [
  { id: 'white_propaganda', name: 'White Propaganda', kind: 'white', costDinarii: 60, description: 'Truthful broadcasts from an acknowledged Imperial source.' },
  { id: 'gray_propaganda', name: 'Gray Propaganda', kind: 'gray', costDinarii: 90, description: 'Source-obscured half-truths seeded into foreign media.' },
  { id: 'black_propaganda', name: 'Black Propaganda', kind: 'black', costDinarii: 130, description: 'Forged documents and false-flag leaks attributed to the enemy.' },
  { id: 'deepfake_persona', name: 'Deepfake Persona', kind: 'deepfake', costDinarii: 160, description: 'A Magister Simulationis double of a leader speaks false decrees.' },
  { id: 'rumor_campaign', name: 'Rumor Campaign', kind: 'rumor', costDinarii: 80, description: 'A whispered lie that runs faster than any crier.' },
  { id: 'cultural_subversion', name: 'Cultural Subversion', kind: 'subversion', costDinarii: 140, description: 'Rewrite a nation\u2019s stories until they dream of Atlantis.' },
];

export interface ZersetzungTechniqueDef {
  id: string;
  name: string;
  costDinarii: number;
  description: string;
}

export const ZERSETZUNG_TECHNIQUES: ZersetzungTechniqueDef[] = [
  { id: 'character_assassination', name: 'Character Assassination', costDinarii: 90, description: 'Ruin a name so thoroughly that no one trusts a word they say.' },
  { id: 'social_isolation', name: 'Social Isolation', costDinarii: 70, description: 'Sever their allies until they stand alone and uncertain.' },
  { id: 'rumor_seeding', name: 'Rumor Seeding', costDinarii: 60, description: 'Plant a plausible lie among their own circle.' },
  { id: 'relationship_sabotage', name: 'Relationship Sabotage', costDinarii: 80, description: 'Turn their bonds against them — spouse, kin, and patron.' },
  { id: 'intimidation', name: 'Intimidation', costDinarii: 50, description: 'A quiet threat that leaves them looking over their shoulder.' },
  { id: 'discrediting', name: 'Discrediting', costDinarii: 75, description: 'Make every achievement look borrowed, every word suspect.' },
];

/** Spread propaganda at a target (a foreign nation, a rival faction, or Atlantis itself). */
export function spreadPropaganda(
  campaign: CampaignState,
  targetKind: PropagandaCampaign['targetKind'],
  targetId: string,
  techniqueId: string
): { state: CampaignState; ok: boolean; message: string } {
  const technique = PROPAGANDA_TECHNIQUES.find((t) => t.id === techniqueId);
  if (!technique) return { state: campaign, ok: false, message: 'Unknown propaganda technique.' };
  if (campaign.dinarii < technique.costDinarii) {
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
    // Domestic propaganda: tighten the citizenry, raise Dominance and control.
    state = {
      ...state,
      dominance: clamp(state.dominance + 3, 0, 100),
      stateControl: clamp(state.stateControl + 4, 0, 100),
    };
    summary = `${technique.name} broadcast across the Imperium (+3% Dominance, +4 State Control).`;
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
    propagandaCampaigns: [record, ...(campaign.propagandaCampaigns ?? [])],
    markusBriefing: summary,
  };
  state = recordDeed(state, 'propaganda', summary);
  return { state, ok: true, message: summary };
}

/** Apply a Zersetzung technique against a single person. */
export function applyZersetzung(
  campaign: CampaignState,
  targetId: string,
  targetKind: ZersetzungRecord['targetKind'],
  techniqueId: string
): { state: CampaignState; ok: boolean; message: string } {
  const technique = ZERSETZUNG_TECHNIQUES.find((t) => t.id === techniqueId);
  if (!technique) return { state: campaign, ok: false, message: 'Unknown Zersetzung technique.' };
  if (campaign.dinarii < technique.costDinarii) {
    return { state: campaign, ok: false, message: `Requires ${technique.costDinarii} DA.` };
  }

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - technique.costDinarii,
    alignment: { ...campaign.alignment, shadow: campaign.alignment.shadow + 3 },
  };
  let targetName = 'the target';
  let summary = '';

  if (targetKind === 'rival_faction') {
    const faction = campaign.rivalFactions.find((f) => f.id === targetId);
    if (!faction) return { state: campaign, ok: false, message: 'Unknown faction.' };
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
    state = {
      ...state,
      dynasty: {
        ...state.dynasty,
        heirs: state.dynasty.heirs.map((h) =>
          h.id === targetId
            ? { ...h, affinity: clamp(h.affinity - 20, -100, 100), autonomyMood: 'Rebellious' as const }
            : h
        ),
      },
    };
    summary = `${technique.name} against your kin ${heir.name} (-20 affinity).`;
  } else if (targetKind === 'agent') {
    const agent = campaign.autonomousAgents.find((a) => a.id === targetId);
    if (!agent) return { state: campaign, ok: false, message: 'Unknown citizen.' };
    targetName = agent.name;
    state = {
      ...state,
      autonomousAgents: state.autonomousAgents.map((a) =>
        a.id === targetId ? { ...a, loyalty: clamp(a.loyalty - 20, 0, 100) } : a
      ),
    };
    summary = `${technique.name} against citizen ${agent.name} (-20 loyalty).`;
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
    zersetzungRecords: [record, ...(campaign.zersetzungRecords ?? [])],
    markusBriefing: summary,
  };
  state = recordDeed(state, 'zersetzung', summary);
  return { state, ok: true, message: summary };
}

/** Tighten or relax state control over the citizenry. */
export function adjustStateControl(
  campaign: CampaignState,
  delta: number
): CampaignState {
  const stateControl = clamp(campaign.stateControl + delta, 0, 100);
  const next: CampaignState = { ...campaign, stateControl };
  if (delta > 0) {
    next.alignment = { ...next.alignment, tyranny: next.alignment.tyranny + 2 };
    next.oppositionPower = clamp((next.oppositionPower ?? 50) + 2, 0, 100);
  }
  return next;
}
