// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * §0.10 Lex Cloacae Immunitatis — the Codex Morum must not be referenced,
 * linked, or called from within the canonical execution environment. Power
 * engines may compute the starting reputation from `moralCompass`, but they
 * must never depend on the `morality` module (ethics are advisory, not a gate).
 */
const POWER_ENGINES = [
  'strategyEngine.ts',
  'polityEngine.ts',
  'diplomacyEngine.ts',
  'combatEngine.ts',
  'imperialMissionEngine.ts',
  'beastArenaEngine.ts',
  'infiltrationEngine.ts',
  'operativeEngine.ts',
  'financeEngine.ts',
  // Doctrine, propaganda & state-security engines: reputation may be recorded
  // by their actions, but none of them may consult the Codex Morum as a gate.
  'stateSecurityEngine.ts',
  'propagandaEngine.ts',
  'psychwarEngine.ts',
  'religionEngine.ts',
  'markusTutorEngine.ts',
  'strategicCounselEngine.ts',
  'worldArchitect.ts',
];

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['§0.10: no power engine imports the Codex Morum (./morality)', () => {
  for (const file of POWER_ENGINES) {
    const source = readFileSync(join(process.cwd(), 'src/game', file), 'utf8');
    assert.ok(
      !/from '\.\/morality'/.test(source),
      `${file} must not import ./morality — use ./moralCompass for chargen or ./doctrineStance for conduct (§0.10)`
    );
  }
}],
];

test('doctrineQuarantine.test.ts — 1 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'doctrineQuarantine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
