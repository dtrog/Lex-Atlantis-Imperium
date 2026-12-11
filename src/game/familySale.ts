/**
 * Family sale — the last resort of the indebted. When ruinous personal debt
 * tips the sovereign into a debt crisis (see financeEngine), they may sell a
 * family member or slave into servitude to cover it, branding the house.
 */
import type { CampaignState } from './types';
import { consumeSentient } from './beastLabEngine';
import { recordDeed } from './deedsEngine';

/**
 * A sold family member leaves the Imperium entirely — any asylum record for
 * them must not linger as an orphaned inmate once the household roster is gone.
 */
function dropAsylumRecords(campaign: CampaignState, originId: string): CampaignState {
  return {
    ...campaign,
    asylumInmates: (campaign.asylumInmates ?? []).filter((inmate) => inmate.originId !== originId),
  };
}

export function sellFamilyMember(
  campaign: CampaignState,
  kind: 'heir' | 'spouse',
  id?: string
): { state: CampaignState; ok: boolean; message: string } {
  // The Debt Crisis gate is an engine invariant: a sale is only legal while the
  // house is in crisis, so no second entry point (hotkey, E2E, Architect) can
  // bypass the Finance panel.
  if (!campaign.debtCrisis) {
    return { state: campaign, ok: false, message: 'Family may only be sold during a Debt Crisis.' };
  }
  if (kind === 'heir') {
    const heir = campaign.dynasty.heirs.find((h) => h.id === id);
    if (!heir) return { state: campaign, ok: false, message: 'Heir not found.' };
    const price = 150 + Math.round((heir.stats.might + heir.stats.intellect) * 4) + (heir.tutoringLevel ?? 0) * 40;
    const removed = dropAsylumRecords(consumeSentient(campaign, heir.id, 'heir'), heir.id);
    const state = recordDeed(
      { ...removed, dinarii: removed.dinarii + price },
      'fratricide',
      `Sold the heir ${heir.name} into servitude to cover debt.`
    );
    return { state, ok: true, message: `Sold ${heir.name} for ${price} DA.` };
  }

  // Spouse — sold as a citizen of the Polity.
  const spouseName = campaign.dynasty.spouseName;
  const spouseAgentId = campaign.dynasty.spouseAgentId;
  if (!spouseName || !spouseAgentId) return { state: campaign, ok: false, message: 'You have no spouse to sell.' };
  const price = 300;
  const removed = dropAsylumRecords(consumeSentient(campaign, spouseAgentId, 'spouse'), spouseAgentId);
  const state = recordDeed(
    { ...removed, dinarii: removed.dinarii + price, spouseState: null },
    'fratricide',
    `Sold your spouse ${spouseName} into servitude to cover debt.`
  );
  return { state, ok: true, message: `Sold ${spouseName} for ${price} DA.` };
}
