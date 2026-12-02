/**
 * Access helpers — answer "can the player use this yet?" so the UI can hide
 * options that the player lacks the role (office) or progression for, instead
 * of showing disabled buttons everywhere.
 */
import type { CampaignState, DoctrinalOfficeId, SkillNode } from './types';
import { checkOfficeEligibility } from './polityEngine';

/** True when the player currently sits on the Imperator's throne. */
export function isImperator(campaign: CampaignState): boolean {
  return campaign.currentOfficeId === 'imperator';
}

/** True when the player holds the given office (or is the Imperator). */
export function canUseOffice(campaign: CampaignState, officeId: DoctrinalOfficeId): boolean {
  return campaign.currentOfficeId === officeId || isImperator(campaign);
}

/** True when a technology has been researched. */
export function hasTech(campaign: CampaignState, techId: string): boolean {
  return (campaign.researchedTechs ?? []).includes(techId);
}

/** True once the Trial of Spirit (vetting) is complete — i.e. a full citizen. */
export function isCitizen(campaign: CampaignState): boolean {
  return Boolean(campaign.vetting?.completed);
}

/** True when the player may apply for the office right now. */
export function officeEligible(campaign: CampaignState, officeId: DoctrinalOfficeId): boolean {
  if (isImperator(campaign)) return false;
  return checkOfficeEligibility(campaign, officeId).eligible;
}

/** True when the player has already unlocked the office seat. */
export function officeUnlocked(campaign: CampaignState, officeId: DoctrinalOfficeId): boolean {
  return (campaign.unlockedOfficeIds ?? []).includes(officeId);
}

/** True when a skill node may be purchased (prereq met + enough SP). */
export function canBuySkill(campaign: CampaignState, node: SkillNode): boolean {
  if ((campaign.unlockedSkillIds ?? []).includes(node.id)) return false;
  if (node.requires && !(campaign.unlockedSkillIds ?? []).includes(node.requires)) return false;
  return (campaign.skillPoints ?? 0) >= node.costSp;
}

/** True when a skill node's prerequisite has been met (regardless of SP). */
export function skillPrereqMet(campaign: CampaignState, node: SkillNode): boolean {
  return !node.requires || (campaign.unlockedSkillIds ?? []).includes(node.requires);
}
