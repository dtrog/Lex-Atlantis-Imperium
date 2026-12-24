// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

/**
 * Source contracts for the audience + swarm AI routes (W2-AI-01 follow-through).
 * They lock the wiring that cannot be seen from a pure unit test: both clients
 * send the shared world card, both server routes clamp and inject it, and
 * neither answers a provider failure with a raw 500.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFile(path.join(root, rel), 'utf8');

/** Slice one handler by anchors so an assertion cannot be satisfied elsewhere. */
function between(source: string, startAnchor: string, endAnchor: string): string {
  const from = source.indexOf(startAnchor);
  assert.ok(from >= 0, `missing anchor: ${startAnchor}`);
  const to = source.indexOf(endAnchor, from + startAnchor.length);
  assert.ok(to > from, `missing end anchor: ${endAnchor}`);
  return source.slice(from, to);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['CouncilView sends the shared world card with its /api/audience request', async () => {
  const view = await read('src/components/CouncilView.tsx');
  assert.match(view, /import \{[^}]*\bbuildAiContextCard\b[^}]*\} from '\.\.\/game\/aiContext';/);
  const request = between(
    view,
    "fetch('/api/audience'",
    'const fallback = buildFallbackAudienceOutcome('
  );
  assert.ok(request.includes('campaignContext: buildAiContextCard(campaign)'));
  // Existing scalar grounding the audience prompt still depends on.
  assert.ok(request.includes('vettingCompleted: campaign.vetting.completed'));
  assert.ok(request.includes('nations: campaign.nations.map'));
  // The catch still adjudicates locally through the deterministic council engine.
  assert.ok(view.includes('const localOutcome = buildFallbackAudienceOutcome('));
}],
  ['SwarmCommandPanel sends the shared world card and keeps the legacy campaignSummary', async () => {
  const panel = await read('src/components/SwarmCommandPanel.tsx');
  assert.match(panel, /import \{ buildAiContextCard \} from '\.\.\/game\/aiContext';/);
  const request = between(
    panel,
    "fetch('/api/swarm-deliberate'",
    'const data = (await res.json())'
  );
  assert.ok(request.includes('campaignContext: buildAiContextCard(campaign)'));
  assert.ok(request.includes('campaignSummary: `Cycle ${campaign.cycle}'));
  assert.ok(request.includes('targetNationId: selectedTargetNation'));
  // A deterministic 200 payload from the server is applied through the normal
  // deliberation path and announced as deterministic, not as a live ensemble.
  assert.ok(panel.includes("data.provider === 'deterministic-fallback'"));
}],
  ['SwarmCommandPanel still runs the offline protocol when no provider is configured', async () => {
  const panel = await read('src/components/SwarmCommandPanel.tsx');
  const offline = between(panel, 'if (!res.ok || data.error)', '} else {');
  assert.ok(offline.includes('onStepSwarms()'));
  assert.match(offline, /deterministic offline Swarm deliberation/);
}],
  ['/api/audience accepts, clamps and injects campaignContext while keeping its deterministic fallback', async () => {
  const server = await read('server.ts');
  assert.match(
    server,
    /import \{[^}]*\bsanitizeCampaignContext\b[^}]*\bwithCampaignContext\b[^}]*\} from '\.\/src\/game\/aiContext';/
  );
  const route = between(server, "app.post('/api/audience'", "app.post('/api/torture-act'");
  assert.ok(route.includes("campaignContext = ''"), 'campaignContext is an optional request field');
  const sanitizedAt = route.indexOf('sanitizeCampaignContext(campaignContext)');
  const injectedAt = route.indexOf('withCampaignContext(baseSystemInstruction, contextCard)');
  assert.ok(sanitizedAt >= 0, 'route calls the shared server sanitizer');
  assert.ok(injectedAt > sanitizedAt, 'the sanitized card is injected into the system instruction');
  assert.ok(route.includes('const baseSystemInstruction = `You are ${speakerName}'));
  assert.equal(route.includes('res.status(500)'), false, 'audiences never answer with a raw 500');
  assert.ok(route.includes('buildFallbackAudienceOutcome('), 'deterministic council fallback is preserved');
  assert.ok(route.includes("'deterministic'"), 'no-provider path still answers deterministically');
  assert.ok(route.includes("'deterministic-fallback'"), 'failed LLM path answers deterministically');
}],
  ['/api/swarm-deliberate accepts, clamps and injects campaignContext, keeping campaignSummary', async () => {
  const server = await read('server.ts');
  const route = between(server, "app.post('/api/swarm-deliberate'", "app.use('/api', (_req, res) =>");
  assert.ok(route.includes("campaignContext = ''"), 'campaignContext is an optional request field');
  const sanitizedAt = route.indexOf('sanitizeCampaignContext(campaignContext)');
  const injectedAt = route.indexOf('withCampaignContext(baseSystemInstruction, contextCard)');
  assert.ok(sanitizedAt >= 0, 'route calls the shared server sanitizer');
  assert.ok(injectedAt > sanitizedAt, 'the sanitized card is injected into each agent instruction');
  assert.ok(
    route.includes("`Campaign Context: ${String(campaignSummary || '').slice(0, 900)}`"),
    'the legacy campaignSummary prompt line is untouched'
  );
  assert.equal(route.includes('res.status(500)'), false, 'a provider failure never answers a raw 500');
  assert.ok(route.includes('offlineSwarmTurn('));
  assert.ok(route.includes('swarmDeliberationPayload('));
  assert.ok(route.includes("provider: 'deterministic-fallback'"));
  // Unconfigured keeps the existing 503 offline protocol the panel handles.
  assert.ok(route.includes('Using deterministic offline Swarm protocol.'));
}],
  ['the swarm offline fallback votes EQUIVOCATE so a quorum holds any proposal', async () => {
  const server = await read('server.ts');
  const turn = between(server, 'function offlineSwarmTurn(', 'function swarmDeliberationPayload(');
  assert.ok(turn.includes("vote: 'EQUIVOCATE'"));
  assert.ok(turn.includes("providerUsed: 'deterministic'"));
  const shaper = between(server, 'function swarmDeliberationPayload(', 'function getProviderMeta(');
  assert.ok(shaper.includes('approvals >= Math.ceil((2 * turns.length) / 3)'));
  assert.ok(shaper.includes('totalVoters: turns.length'));
}],
];






test('aiRouteContracts.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'aiRouteContracts.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
