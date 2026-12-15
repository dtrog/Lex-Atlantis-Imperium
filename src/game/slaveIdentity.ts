import type { CampaignState } from './types';

/**
 * Legacy campaigns (saved before `nextSlaveSlot` existed) may have used and
 * freed any low slave slot; those old ids can still be referenced by arena
 * loadouts and other id-keyed state. Start their allocator above every normal
 * slot so a freed identity is never reissued after the first load.
 * Fresh campaigns are initialized with cursor 0 instead.
 */
export const LEGACY_SLAVE_SLOT_BASE = 1_000_000;

/** Next free slave slot: persisted cursor, or the safe legacy-save base. */
export function slaveSlotCursor(campaign: CampaignState): number {
  const raw = campaign.nextSlaveSlot;
  return typeof raw === 'number' && Number.isFinite(raw)
    ? Math.max(0, Math.floor(raw))
    : LEGACY_SLAVE_SLOT_BASE;
}
