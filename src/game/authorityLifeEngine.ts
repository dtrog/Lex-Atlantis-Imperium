/**
 * Authority Life — the Imperium's officials are people, not quest-givers.
 *
 * Each cycle a small number of agents act on their own ambition, vice and moral
 * leaning: they gossip, brawl, quarrel with their spouses, poach slaves, bring
 * gifts, advance private schemes, or create scandals. The results are surfaced
 * as AgentIncidents and can be inspected in the Polity chronicle.
 */
import type { AgentIncident, AutonomousAgent, CampaignState } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
function hashInt(n: number): number {
  let x = n | 0;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = (x >> 16) ^ x;
  return x >>> 0;
}
function roll01(seed: number): number {
  return (hashInt(seed) % 10000) / 10000;
}

function incident(
  cycle: number,
  agent: AutonomousAgent,
  kind: AgentIncident['kind'],
  draw: number,
  headline: string,
  detail: string,
  ethicalDelta = 0,
  affinityDelta = 0
): AgentIncident {
  return {
    // `draw` disambiguates two incidents of the same kind on the same agent in
    // one cycle (draws=2 can pick the same agent twice), which otherwise
    // collide as React keys and duplicate rows in the chronicle.
    id: 'incident_' + cycle + '_' + agent.id + '_' + kind + '_' + draw,
    cycle,
    agentId: agent.id,
    agentName: agent.name,
    kind,
    headline,
    detail,
    ethicalDelta,
    affinityDelta,
  };
}

export function stepAuthorityLife(campaign: CampaignState): CampaignState {
  const agents = campaign.autonomousAgents;
  if (agents.length === 0) return campaign;

  const draws = Math.min(2, Math.max(0, Math.round(agents.length / 8)));
  if (draws === 0) return campaign;

  let next = campaign;
  const incidents: AgentIncident[] = [];

  for (let d = 0; d < draws; d += 1) {
    const roll = roll01(campaign.cycle * 977 + d * 431 + agents.length * 17);
    const index = Math.floor(roll * agents.length) % agents.length;
    const agent = next.autonomousAgents[index] ?? agents[index];
    if (!agent) continue;

    const vibe = roll01(campaign.cycle * 613 + index * 97 + agent.name.length * 13);
    const wicked = agent.ethicalScore < -10;
    const ambitious = (agent.ambition ?? '').length > 0;
    const hasVice = (agent.vices ?? []).length > 0;

    let kind: AgentIncident['kind'] = 'conversation';
    if (vibe < 0.18) kind = 'conversation';
    else if (vibe < 0.34) kind = 'gift';
    else if (vibe < 0.5) kind = 'brawl';
    else if (vibe < 0.64) kind = 'spouse_dispute';
    else if (vibe < 0.76 && wicked) kind = 'slave_theft';
    else if (vibe < 0.88 && ambitious) kind = 'ambition';
    else kind = 'scandal';

    let updatedAgent: AutonomousAgent = agent;
    let ethicalDelta = 0;
    let affinityDelta = 0;

    if (kind === 'conversation') {
      affinityDelta = 4;
      updatedAgent = {
        ...agent,
        relationship: {
          ...agent.relationship,
          // CitizenRelationship.affinity is -100..100 (see types.ts); clamping
          // at 0 would snap a hostile agent to neutral after one chat.
          affinity: clamp(agent.relationship.affinity + 4, -100, 100),
          lastInteraction: 'Shared a candid conversation about the Imperium.',
        },
        loyalty: clamp(agent.loyalty + 2, 0, 100),
      };
      incidents.push(
        incident(
          campaign.cycle,
          agent,
          kind,
          d,
          agent.name + ' seeks your counsel',
          'The ' + agent.officeTitle + ' found you in the Forum and spoke plainly about the cost of the Lex.',
          ethicalDelta,
          affinityDelta
        )
      );
    } else if (kind === 'gift') {
      const gift = 30 + ((campaign.cycle * 13 + index * 7) % 51);
      next = { ...next, dinarii: next.dinarii + gift, amsTreasury: next.amsTreasury + 5 };
      affinityDelta = 6;
      updatedAgent = {
        ...agent,
        relationship: {
          ...agent.relationship,
          affinity: clamp(agent.relationship.affinity + 6, -100, 100),
          lastInteraction: 'Presented a gift to the throne.',
        },
        loyalty: clamp(agent.loyalty + 1, 0, 100),
      };
      incidents.push(
        incident(
          campaign.cycle,
          agent,
          kind,
          d,
          agent.name + ' brings a gift',
          'A ' + gift + ' DA token of loyalty arrived from ' + agent.name + ' — with a favour in mind.',
          ethicalDelta,
          affinityDelta
        )
      );
    } else if (kind === 'brawl') {
      ethicalDelta = -2;
      updatedAgent = {
        ...agent,
        energy: clamp(agent.energy - 12, 0, 100),
        loyalty: clamp(agent.loyalty - 2, 0, 100),
        ethicalScore: clamp(agent.ethicalScore - 2, -100, 100),
        currentActivity: 'Recovering from a public brawl in the Forum.',
      };
      next = {
        ...next,
        imperialSuspicion: clamp((next.imperialSuspicion ?? 0) + 1, 0, 100),
      };
      incidents.push(
        incident(
          campaign.cycle,
          agent,
          kind,
          d,
          agent.name + ' brawls in the Forum',
          'A dispute over precedence ended with a split lip and a broken chair. The Watch looked the other way.',
          ethicalDelta,
          affinityDelta
        )
      );
    } else if (kind === 'spouse_dispute') {
      ethicalDelta = -1;
      updatedAgent = {
        ...agent,
        energy: clamp(agent.energy - 6, 0, 100),
        currentActivity: 'Managing a private household quarrel.',
      };
      next = {
        ...next,
        imperialSuspicion: clamp((next.imperialSuspicion ?? 0) + 1, 0, 100),
      };
      incidents.push(
        incident(
          campaign.cycle,
          agent,
          kind,
          d,
          agent.name + ' quarrels with ' + (agent.spouseName ?? 'their household'),
          'The argument spilled into the atrium. The neighbours heard every word about money, duty and humiliation — and then a blow.',
          ethicalDelta,
          affinityDelta
        )
      );
    } else if (kind === 'slave_theft') {
      if (next.slaves.length > 0) {
        const stolen = next.slaves[0];
        next = {
          ...next,
          slaves: next.slaves.filter((s) => s.id !== stolen.id),
          ethicalScore: clamp(next.ethicalScore - 2, -100, 100),
        };
        updatedAgent = {
          ...agent,
          dinarii: agent.dinarii + 55,
          ethicalScore: clamp(agent.ethicalScore - 4, -100, 100),
          currentActivity: 'Quietly acquired a slave outside the official rolls.',
        };
        ethicalDelta = -4;
        incidents.push(
          incident(
            campaign.cycle,
            agent,
            kind,
            d,
            agent.name + ' steals a slave',
            stolen.name + ' vanished from your household rolls and reappeared in ' + agent.name + '’s service.',
            ethicalDelta,
            affinityDelta
          )
        );
      } else {
        kind = 'scandal';
      }
    } else if (kind === 'ambition') {
      // A truncated save can omit `activeMission`; the ambition would then only
      // write NaN into the mission track. Guard before mutating.
      const mission = agent.activeMission;
      const missionProgress = Number.isFinite(mission?.progress) ? mission!.progress : 0;
      updatedAgent = {
        ...agent,
        activeMission: mission
          ? { ...mission, progress: clamp(missionProgress + 9, 0, 100) }
          : mission,
        currentActivity: 'Advancing a private ambition: ' + (agent.ambition ?? 'a seat at the table') + '.',
      };
      incidents.push(
        incident(
          campaign.cycle,
          agent,
          kind,
          d,
          agent.name + ' advances a private ambition',
          (agent.ambition ?? 'A private goal') + ' moved forward without waiting for the throne.',
          ethicalDelta,
          affinityDelta
        )
      );
    } else {
      ethicalDelta = -1;
      updatedAgent = {
        ...agent,
        loyalty: clamp(agent.loyalty - 3, 0, 100),
        currentActivity: 'Managing a quiet scandal.',
      };
      next = {
        ...next,
        imperialSuspicion: clamp((next.imperialSuspicion ?? 0) + 2, 0, 100),
      };
      incidents.push(
        incident(
          campaign.cycle,
          agent,
          kind,
          d,
          agent.name + ' is caught in a scandal',
          'A ledger, a lover, or a vice surfaced at the wrong moment. The court is whispering.',
          ethicalDelta,
          affinityDelta
        )
      );
    }

    next = {
      ...next,
      autonomousAgents: next.autonomousAgents.map((a) => (a.id === agent.id ? updatedAgent : a)),
    };
  }

  return {
    ...next,
    agentIncidents: [...incidents, ...(next.agentIncidents ?? [])].slice(0, 30),
  };
}

/** The visible warning when the player's office demands a moral leaning. */
export function officeAlignmentWarning(
  campaign: CampaignState,
  requirement: 'wicked' | 'benevolent' | 'any' | undefined
): string | null {
  if (!requirement || requirement === 'any') return null;
  if (requirement === 'wicked' && campaign.ethicalScore > -15) {
    return 'This wicked office (Executioner, Torturer) requires an ethical score of ≤ −15; yours is too merciful for investiture.';
  }
  if (requirement === 'benevolent' && campaign.ethicalScore < 15) {
    return 'This benevolent office (Diplomat, Psychiatrist) requires an ethical score of ≥ 15; yours is too cruel for investiture.';
  }
  return null;
}
