// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { characterTraitsFor } from './lifeSimEngine';
import { createInitialCampaign } from './strategyEngine';

const source = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['characterTraitsFor resolves the traits chosen at creation, in order', () => {
  const campaign = createInitialCampaign(PROFILE);
  campaign.profile.traitIds = ['ascetic_jurist', 'ruthless_machiavellian'];
  const traits = characterTraitsFor(campaign);
  assert.deepEqual(traits.map((t) => t.id), ['ascetic_jurist', 'ruthless_machiavellian']);
  assert.equal(traits[0].name, 'Ascetic Jurist');
  assert.equal(traits[0].tagline, 'Pious Scholar of Lex Atlantis');
}],
  ['characterTraitsFor skips unknown legacy ids and empty profiles', () => {
  const campaign = createInitialCampaign({ ...PROFILE, traitIds: [] });
  assert.deepEqual(characterTraitsFor(campaign), []);
  campaign.profile.traitIds = ['not_a_trait' as never];
  assert.deepEqual(characterTraitsFor(campaign), []);
  campaign.profile.traitIds = ['ascetic_jurist', 'not_a_trait' as never];
  assert.deepEqual(characterTraitsFor(campaign).map((t) => t.id), ['ascetic_jurist']);
}],
  ['W2-PK-06: the Codex sheet names the chosen traits next to the alignment tiles', () => {
  const codex = source('../components/CodexView.tsx');
  assert.match(codex, /import \{ characterTraitsFor, getMoralAlignmentInfo \} from '\.\.\/game\/lifeSimEngine';/);
  assert.match(codex, /data-testid="codex-traits"/);
  assert.match(codex, /data-testid=\{`codex-trait-\$\{trait\.id\}`\}/);
  assert.match(codex, /\{trait\.name\}/);
  assert.match(codex, /\{trait\.tagline\}/);
}],
];



test('characterTraits.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'characterTraits.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
