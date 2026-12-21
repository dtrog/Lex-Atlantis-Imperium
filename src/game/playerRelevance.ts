/**
 * Contextual relevance & cycle agenda helpers.
 *
 * Pure, React-free, and save-safe selectors that keep the UI focused on what
 * matters right now for the player's office, assets, and active crises.
 */
import type { CampaignState } from './types';
import { canUseOffice } from './access';
import { canAccessStageFeature } from './progressionGuide';
import { canTendTheDead, pendingRemains } from './undertakerEngine';
import { activeWorldDispatches } from './livingWorld/model';
import { suggestNextOffice } from './polityEngine';

export interface UrgentAgendaItem {
  id: string;
  severity: 'critical' | 'high' | 'medium';
  title: string;
  detail: string;
  cta: string;
  action:
    | 'interrogation'
    | 'accusations'
    | 'debt'
    | 'misbehavior'
    | 'household_event'
    | 'dispatches'
    | 'briefing'
    | 'skills'
    | 'office'
    | 'remains';
}

export type DomusSubTabId = 'family' | 'servitude' | 'doctrine';

export type CouncilLawsTabId = 'draft' | 'mandates' | 'dictates';

export interface RelevanceTab<Id extends string> {
  id: Id;
  label: string;
  badge?: string;
}

const SEVERITY_ORDER: Record<UrgentAgendaItem['severity'], number> = {
  critical: 0,
  high: 1,
  medium: 2,
};

/**
 * Derive up to 4 live, high-stakes items demanding action this cycle,
 * ordered strictly from critical crises down to optional opportunities.
 */
export function getUrgentAgendaItems(campaign: CampaignState): UrgentAgendaItem[] {
  const items: UrgentAgendaItem[] = [];
  const vettingDone = Boolean(campaign.vetting?.completed);

  if (campaign.interrogation && !campaign.interrogation.resolved) {
    items.push({
      id: 'agenda_interrogation',
      severity: 'critical',
      title: `Imperial Interrogation — ${campaign.interrogation.interrogator}`,
      detail: `${campaign.interrogation.charges.length} active charge(s). Confess or resist now.`,
      cta: 'Answer Charges',
      action: 'interrogation',
    });
  }

  const pendingAccusations = (campaign.accusations ?? []).filter(
    (a) => a.status === 'pending' || a.status === 'appealed'
  );
  if (pendingAccusations.length > 0) {
    const appealed = pendingAccusations.filter((a) => a.status === 'appealed').length;
    items.push({
      id: 'agenda_accusations',
      severity: 'critical',
      title: `${pendingAccusations.length} Pending Accusation${pendingAccusations.length === 1 ? '' : 's'}`,
      detail: appealed > 0
        ? `${appealed} sentence(s) stayed by provocatio appeal.`
        : 'Pass sentence or lodge a provocatio appeal.',
      cta: 'Review Cases',
      action: 'accusations',
    });
  }

  if (campaign.debtCrisis) {
    items.push({
      id: 'agenda_debt_crisis',
      severity: 'critical',
      title: 'Debt Crisis — Creditors at the Gate',
      detail: `Personal debt ${campaign.personalDebt} DA. Repay, borrow, or liquidate.`,
      cta: 'Open Treasury',
      action: 'debt',
    });
  }

  if (campaign.childMisbehavior) {
    items.push({
      id: 'agenda_misbehavior',
      severity: 'high',
      title: `Child Misbehavior — ${campaign.childMisbehavior.childName}`,
      detail: 'Your household awaits a sentence or decree.',
      cta: 'Open Domus',
      action: 'misbehavior',
    });
  }

  const openEvents = (campaign.householdEvents ?? []).filter((e) => !e.resolved);
  if (openEvents.length > 0) {
    items.push({
      id: 'agenda_household_event',
      severity: 'high',
      title: openEvents[0].headline,
      detail: `${openEvents.length} unresolved household event${openEvents.length === 1 ? '' : 's'}.`,
      cta: 'Open Domus',
      action: 'household_event',
    });
  }

  if (vettingDone) {
    const dispatches = activeWorldDispatches(campaign);
    if (dispatches.length > 0) {
      items.push({
        id: 'agenda_dispatches',
        severity: 'high',
        title: `${dispatches.length} World Dispatch${dispatches.length === 1 ? '' : 'es'} Awaiting Answer`,
        detail: 'Foreign courts and factions await your reply.',
        cta: 'Open Dispatches',
        action: 'dispatches',
      });
    }
  }

  if (campaign.assignedMission && campaign.assignedMission.status !== 'completed') {
    items.push({
      id: 'agenda_briefing',
      severity: 'high',
      title: `Imperial Briefing — ${campaign.assignedMission.title}`,
      detail: `${campaign.assignedMission.issuerName} · ${campaign.assignedMission.status}`,
      cta: 'Open Briefing',
      action: 'briefing',
    });
  }

  if (vettingDone && (campaign.skillPoints ?? 0) > 0) {
    items.push({
      id: 'agenda_skills',
      severity: 'medium',
      title: `${campaign.skillPoints} Unspent Skill Point${campaign.skillPoints === 1 ? '' : 's'}`,
      detail: 'Claim a Schola node to raise combat or civic power.',
      cta: 'Open Skills',
      action: 'skills',
    });
  }

  const remains = pendingRemains(campaign);
  if (remains.length > 0 && canTendTheDead(campaign)) {
    items.push({
      id: 'agenda_remains',
      severity: 'medium',
      title: `${remains.length} Pending Remain${remains.length === 1 ? '' : 's'}`,
      detail: 'As Libitinarius, burn or bury the dead to clear stain.',
      cta: 'Tend Remains',
      action: 'remains',
    });
  }

  if (vettingDone) {
    const nextOffice = suggestNextOffice(campaign);
    if (nextOffice?.eligible) {
      items.push({
        id: 'agenda_office',
        severity: 'medium',
        title: `Eligible for Office: ${nextOffice.title}`,
        detail: 'BFT Council investiture requirements met.',
        cta: 'Apply Now',
        action: 'office',
      });
    }
  }

  return items
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
    .slice(0, 4);
}

/**
 * Keep the full Personal vs Imperial finance ledger collapsed when the realm
 * is solvent and comfortable; expand automatically under debt or low DA.
 */
export function shouldShowFinancePanel(campaign: CampaignState): boolean {
  return (
    Boolean(campaign.debtCrisis) ||
    (campaign.personalDebt ?? 0) > 0 ||
    (campaign.imperialDebt ?? 0) > 0 ||
    (campaign.dinarii ?? 0) < 150
  );
}

/**
 * Tabs inside Polity -> Domus & Lineage. Always shows Family; adds Servitude
 * and Doctrine only when relevant to the player's holdings, office, or stage.
 */
export function getDomusTabsForPlayer(campaign: CampaignState): Array<RelevanceTab<DomusSubTabId>> {
  const familyAlert =
    Boolean(campaign.childMisbehavior) || Boolean(campaign.dynasty?.activeArgument);
  const tabs: Array<RelevanceTab<DomusSubTabId>> = [
    {
      id: 'family',
      label: 'House & Heirs',
      ...(familyAlert ? { badge: '!' } : {}),
    },
  ];

  const allSlaves = campaign.slaves ?? [];
  const livingSlaves = allSlaves.filter((s) => Number.isFinite(s.health) && s.health > 0).length;
  if (allSlaves.length > 0 || canAccessStageFeature(campaign, 'slave_economy')) {
    tabs.push({
      id: 'servitude',
      label: 'Servitude',
      ...(livingSlaves > 0 ? { badge: `${livingSlaves}` } : {}),
    });
  }

  const showDoctrine =
    canAccessStageFeature(campaign, 'eugenics') ||
    canUseOffice(campaign, 'eugenicist') ||
    campaign.currentOfficeId === 'imperator' ||
    (campaign.ethicalScore ?? 0) >= 20;
  if (showDoctrine) {
    tabs.push({
      id: 'doctrine',
      label: 'Eugenics & Doctrine',
    });
  }

  return tabs;
}

/**
 * Sub-tabs inside Council -> Law Drafting & AI Doctrine. Always shows Enact &
 * Petition; adds Standing Mandates only when active and Dictates only for the
 * Imperator.
 */
export function getCouncilLawsTabs(
  campaign: CampaignState,
  standingCount: number
): Array<RelevanceTab<CouncilLawsTabId>> {
  const tabs: Array<RelevanceTab<CouncilLawsTabId>> = [
    {
      id: 'draft',
      label: 'Enact & Petition',
    },
  ];

  if (standingCount > 0) {
    tabs.push({
      id: 'mandates',
      label: 'Standing Mandates',
      badge: `${standingCount}`,
    });
  }

  if (campaign.currentOfficeId === 'imperator') {
    tabs.push({
      id: 'dictates',
      label: 'Imperial Dictates',
    });
  }

  return tabs;
}
