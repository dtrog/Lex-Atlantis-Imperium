// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  AI_CONTEXT_DEFAULT_MAX_CHARS,
  AI_CONTEXT_PROMPT_HEADING,
  AI_CONTEXT_SERVER_MAX_CHARS,
  aiEthicalBand,
  buildAiContextCard,
  sanitizeCampaignContext,
  withCampaignContext,
} from './aiContext';
import { answerVettingInquiry, completeVettingDuel, VETTING_INQUIRIES } from './polityEngine';
import { createInitialCampaign } from './strategyEngine';
import { spreadPropaganda } from './propagandaEngine';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

const PROFILE = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the world card carries the stage, office, role, duty, trust, trial and moral band', () => {
  const fresh = createInitialCampaign(PROFILE);
  const freshCard = buildAiContextCard(fresh);
  assert.match(freshCard, /World: Atlantis, the living 3D city/);
  assert.match(freshCard, /Stage: vetting/);
  assert.match(freshCard, /Trial of Spirit: in progress, 0\/4 inquiries passed/);
  assert.match(freshCard, /Moral ledger: 36\/100 \(Honoured\)/);
  assert.match(freshCard, /Guided next step:/);
  // Before the Trial, no LLM voice may leak the unrevealed Citizen role or
  // claim a duty is ready: the role panel is hidden until the duel is won.
  assert.match(freshCard, /Civic role: unrevealed until the Trial of Spirit is sealed\./);
  assert.match(freshCard, /Active duty: none before the Trial of Spirit\./);
  assert.doesNotMatch(freshCard, /Civic role: Citizen/);
  assert.doesNotMatch(freshCard, /Active duty: .*ready/);
  assert.ok(!freshCard.includes('Palladium'), 'the capital is Palatium');

  let state = fresh;
  for (const inquiry of state.vetting.inquiries ?? VETTING_INQUIRIES) {
    const aligned = inquiry.options.findIndex((option) => option.isAligned);
    state = answerVettingInquiry(state, inquiry.id, aligned).state;
  }
  state = completeVettingDuel(state);
  const card = buildAiContextCard(state, { landmark: 'Asylum Isle' });
  assert.match(card, /Stage: citizen/);
  assert.match(card, /Current view: Asylum Isle/);
  assert.match(card, /Civic role: Citizen \(Civis Atlantis\)/);
  assert.match(card, /trust \d+\/100/);
  assert.match(card, /Trial of Spirit: sealed \(Civis Atlantis\)/);
  assert.match(card, /Active duty: /);
  assert.match(card, /Civic Quarter & Palatium/);
  assert.ok(card.length <= AI_CONTEXT_DEFAULT_MAX_CHARS, `card is ${card.length} chars`);
}],
  ['the world card is hard-bounded and the server clamp strips control characters', () => {
  const card = buildAiContextCard(createInitialCampaign(PROFILE), { maxChars: 300 });
  assert.ok(card.length <= 300, `bounded card is ${card.length}`);
  assert.ok(card.endsWith('…'), 'truncated card ends with an ellipsis');

  const dirty = `a\u0000b\u0007${'x'.repeat(5000)}`;
  const clean = sanitizeCampaignContext(dirty);
  assert.equal(clean, `ab${'x'.repeat(AI_CONTEXT_SERVER_MAX_CHARS - 2)}`);
  assert.equal(sanitizeCampaignContext(42 as unknown), '');
  assert.equal(sanitizeCampaignContext(undefined), '');
}],
  ['the prompt helper appends a clamped card and is a no-op without one', () => {
  const base = 'You are the throne, and you answer in character.';
  assert.equal(withCampaignContext(base, ''), base);
  assert.equal(withCampaignContext(base, '   '), base);
  assert.equal(withCampaignContext(base, undefined), base);
  assert.equal(withCampaignContext(base, 42), base);

  const card = buildAiContextCard(createInitialCampaign(PROFILE));
  const prompt = withCampaignContext(base, card);
  assert.ok(prompt.startsWith(base), 'the original instruction is preserved');
  assert.ok(prompt.includes(AI_CONTEXT_PROMPT_HEADING));
  assert.ok(prompt.includes(card), 'the card is present verbatim');
  assert.match(prompt, /World: Atlantis, the living 3D city/);

  const oversized = `\u0000${'x'.repeat(5000)}`;
  const bounded = withCampaignContext(base, oversized);
  assert.ok(!bounded.includes('\u0000'), 'control characters never reach the prompt');
  assert.ok(
    bounded.length <= base.length + 2 + AI_CONTEXT_PROMPT_HEADING.length + 1 + AI_CONTEXT_SERVER_MAX_CHARS,
    `prompt is ${bounded.length} chars`
  );
  assert.ok(bounded.includes('x'.repeat(AI_CONTEXT_SERVER_MAX_CHARS)));
  assert.ok(!bounded.includes('x'.repeat(AI_CONTEXT_SERVER_MAX_CHARS + 1)));
}],
  ['ethical standing words cover the moral ledger from -100 to +100', () => {
  assert.equal(aiEthicalBand(80), 'Sanctified');
  assert.equal(aiEthicalBand(30), 'Honoured');
  assert.equal(aiEthicalBand(10), 'Upright');
  assert.equal(aiEthicalBand(0), 'Uncertain');
  assert.equal(aiEthicalBand(-10), 'Tainted');
  assert.equal(aiEthicalBand(-40), 'Ruthless');
  assert.equal(aiEthicalBand(-90), 'Monstrous');
  assert.equal(aiEthicalBand(Number.NaN), 'Uncertain');
}],
  ['the world card carries public mood, State Control, Notoriety and the newest broadcast', () => {
  let campaign = { ...createInitialCampaign(PROFILE), dinarii: 5000 };
  // Wave 80: saturate with the State Control craft (memetic warfare) — white
  // truth now sways the citizenry instead of buying State Control.
  for (let i = 0; i < 28; i += 1) {
    const result = spreadPropaganda(campaign, 'atlantis', 'atlantis', 'memetic_warfare');
    assert.equal(result.ok, true);
    campaign = result.state;
  }
  const card = buildAiContextCard(campaign);
  assert.ok(card.length <= AI_CONTEXT_DEFAULT_MAX_CHARS, `saturated card is ${card.length} chars`);
  assert.match(card, /Public mood: fear \(trust \d+ · fear \d+ · resentment \d+\)/);
  assert.ok(card.includes('State Control 100%'));
  assert.ok(card.includes('Notoriety 100'));
  assert.ok(card.includes('Last broadcast: Memetic Warfare'));
  assert.ok(card.includes('Public mood:'));
}],
  ['companion and Envoy send the shared world card and the server falls back in-world', async () => {
  const companion = await read('components/CompanionChatDrawer.tsx');
  const envoy = await read('components/EnvoyDrawer.tsx');
  const server = await readFile(path.join(here, '..', '..', 'server.ts'), 'utf8');
  assert.ok(companion.includes('campaignContext: buildAiContextCard(campaign)'));
  assert.match(companion, /aether-link is clouded/);
  assert.equal(/data\.error/.test(companion), false, 'the companion never prints a raw server error');
  assert.ok(envoy.includes('campaignContext: buildAiContextCard(campaign'));
  assert.ok(envoy.includes('stateControl: campaign.stateControl'));
  assert.ok(envoy.includes('notoriety: campaign.notoriety'));
  assert.ok(envoy.includes('publicMood: computePublicMood(campaign).dominant'));
  assert.ok(envoy.includes('lastBroadcast: campaign.propagandaCampaigns?.[0]'));
  assert.match(envoy, /aether-link is clouded/);
  assert.ok(server.includes('sanitizeCampaignContext(campaignContext)'));
  assert.ok(server.includes("provider: 'deterministic-fallback'"));
  assert.ok(server.includes('contextCard'), 'server injects the world card into the prompt');
}],
];






test('aiContext.test.ts — 6 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'aiContext.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
