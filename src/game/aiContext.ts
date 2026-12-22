/**
 * The shared, compact world card handed to every LLM voice (Envoy, companion,
 * and later Narrator/Praeco). One pure builder so the companion never speaks
 * about a city the player is not standing in.
 *
 * No I/O, no randomness, no secrets: the client builds the card from its own
 * CampaignState and the server clamps it again before it enters a prompt.
 */
import type { CampaignState } from './types';
import {
  civicRoleDuties,
  civicRoleProgress,
  currentCivicRole,
} from './civicRoleEngine';
import {
  deriveProgressionStage,
  getGuidedNextStep,
} from './progressionGuide';
import { getOfficeDef, resolveVettingInquiries } from './polityEngine';
import { computePublicMood } from './npcSentiment';

export const AI_CONTEXT_DEFAULT_MAX_CHARS = 1200;
/** The server hard-clamps any client-supplied campaignContext to this length. */
export const AI_CONTEXT_SERVER_MAX_CHARS = 1800;

export interface AiContextOptions {
  maxChars?: number;
  /** Optional `landmark` (the friendly landmark name currently in view). */
  landmark?: string;
}

/** The moral ledger rendered as a short, player-readable standing word. */
export function aiEthicalBand(score: number): string {
  const value = Number.isFinite(score) ? score : 0;
  if (value >= 60) return 'Sanctified';
  if (value >= 25) return 'Honoured';
  if (value >= 5) return 'Upright';
  if (value > -5) return 'Uncertain';
  if (value > -25) return 'Tainted';
  if (value > -60) return 'Ruthless';
  return 'Monstrous';
}

function cleanLine(value: unknown, cap = 120): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, cap);
}

/**
 * Build a deterministic, bounded world card. It always includes the stage,
 * office/civic role, current world, active duty + trust, Trial state, ethical
 * standing, cycle/dominance, the most recent civic act and the guided next step.
 */
export function buildAiContextCard(
  campaign: CampaignState,
  opts: AiContextOptions = {},
): string {
  const requested = Number.isFinite(opts.maxChars)
    ? Math.trunc(opts.maxChars as number)
    : AI_CONTEXT_DEFAULT_MAX_CHARS;
  const maxChars = Math.max(240, Math.min(2400, requested));
  const stage = deriveProgressionStage(campaign);
  const office = getOfficeDef(campaign.currentOfficeId);
  const vetted = campaign.vetting?.completed === true;
  const role = currentCivicRole(campaign);
  const progress = civicRoleProgress(campaign);
  const duties = civicRoleDuties(campaign);
  const mood = computePublicMood(campaign);
  const lastBroadcast = (campaign.propagandaCampaigns ?? [])[0];
  const nextReady = duties.find((entry) => !entry.completedThisCycle && !entry.locked && !entry.reason);
  const inquiries = resolveVettingInquiries(campaign);
  const passed = campaign.vetting?.passedInquiryIds?.length ?? 0;
  const trialState = campaign.vetting?.completed
    ? 'sealed (Civis Atlantis)'
    : `in progress, ${passed}/${inquiries.length} inquiries passed, Regula Octava ${campaign.vetting?.duelWon ? 'won' : 'pending'}`;
  const lastResult = campaign.civicRole?.lastResult;
  const recentCivicAct = lastResult
    ? `${cleanLine(lastResult.label, 90)} (cycle ${lastResult.cycle})`
    : 'none yet';
  const guided = getGuidedNextStep(campaign);
  const roleLine = vetted
    ? `Civic role: ${cleanLine(role.name, 40)} (${cleanLine(role.latin, 50)}); sigil verb: ${cleanLine(role.verb, 30)}; rank ${progress.rank}; trust ${Math.round(progress.trust)}/100.`
    : 'Civic role: unrevealed until the Trial of Spirit is sealed.';
  const dutyLine = vetted
    ? `Active duty: ${nextReady ? `${cleanLine(nextReady.duty.title, 70)} (Post ${['I', 'II', 'III'][nextReady.index] ?? 'I'}, ready)` : duties.every((entry) => entry.completedThisCycle) ? 'all three sealed this cycle — Advance Cycle reopens them' : 'none ready (rank-locked)'}.`
    : 'Active duty: none before the Trial of Spirit.';
  const lines = [
    `World: Atlantis, the living 3D city (Civic Quarter & Palatium). Current view: ${cleanLine(opts.landmark || '3D Atlantis', 80)}.`,
    `Stage: ${stage} · Cycle ${campaign.cycle} · Dominance ${Math.round(campaign.dominance ?? 0)}%.`,
    `Sovereign: ${cleanLine(campaign.profile?.name || 'the Imperator', 60)} · Office: ${cleanLine(office.title, 70)} (${office.rank}).`,
    roleLine,
    dutyLine,
    `Trial of Spirit: ${trialState}.`,
    `Moral ledger: ${Math.round(campaign.ethicalScore ?? 0)}/100 (${aiEthicalBand(campaign.ethicalScore ?? 0)}). Recent civic act: ${recentCivicAct}.`,
    `Public mood: ${mood.dominant} (trust ${mood.trust} · fear ${mood.fear} · resentment ${mood.resentment}) · State Control ${Math.round(campaign.stateControl ?? 0)}% · Notoriety ${Math.round(campaign.notoriety ?? 0)}. ${lastBroadcast ? `Last broadcast: ${cleanLine(lastBroadcast.techniqueName, 40)} → ${cleanLine(lastBroadcast.targetName, 50)} (cycle ${lastBroadcast.cycle}).` : 'Last broadcast: none.'}`,
    `Guided next step: ${cleanLine(guided.title, 90)} → ${cleanLine(guided.cta, 40)} (${guided.theater}).`,
    'Voice rule: use this card naturally; never recite it verbatim or mention a dashboard, an overlay or a hidden system.',
  ];
  let card = lines.join('\n');
  if (card.length > maxChars) {
    card = `${card.slice(0, Math.max(0, maxChars - 1))}…`;
  }
  return card;
}

/** Server-side clamp for an untrusted campaignContext string from a request. */
export function sanitizeCampaignContext(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, AI_CONTEXT_SERVER_MAX_CHARS);
}

/** The one wording used when a world card is appended to a voice's instruction. */
export const AI_CONTEXT_PROMPT_HEADING =
  'Live Campaign Context Card (authoritative; use it naturally, never recite it verbatim or mention being given a card):';

/**
 * Append a sanitized world card to an existing system instruction. An empty or
 * invalid card returns the instruction untouched, so routes that receive no
 * `campaignContext` keep their pre-card prompt byte-for-byte; a supplied card
 * is clamped again here so no caller can bypass the server length cap.
 */
export function withCampaignContext(instruction: string, contextCard: unknown): string {
  const card = sanitizeCampaignContext(contextCard);
  if (!card) return instruction;
  return `${instruction}\n\n${AI_CONTEXT_PROMPT_HEADING}\n${card}`;
}
