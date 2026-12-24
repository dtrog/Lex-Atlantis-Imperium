// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDemoProfile,
  computeDemoCoverageReport,
  createInitialDemoResults,
  DEMO_PROFILE,
  DEMO_WALKTHROUGH_STEPS,
  executeDemoStep,
  randomDemoMoralPath,
} from './demoWalkthrough';
import { StorageLike } from './saveSystem';
import { createInitialCampaign } from './strategyEngine';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Interactive Demo Walkthrough executes every feature suite with 100% assertion coverage', () => {
  const storage = createMemoryStorage();
  let campaign = createInitialCampaign(DEMO_PROFILE);
  let combat = null;
  const results = createInitialDemoResults();

  for (let i = 0; i < DEMO_WALKTHROUGH_STEPS.length; i++) {
    const step = DEMO_WALKTHROUGH_STEPS[i];
    const start = Date.now();
    const out = executeDemoStep(step.id, campaign, combat, storage);
    campaign = out.campaign;
    combat = out.combat;

    const allOk = out.assertions.length > 0 && out.assertions.every((a) => a.passed);
    assert.equal(
      allOk,
      true,
      `Step ${step.stepNumber} (${step.id}) failed assertions: ${JSON.stringify(
        out.assertions.filter((a) => !a.passed)
      )}`
    );

    results[i] = {
      ...results[i],
      status: allOk ? 'passed' : 'failed',
      assertions: out.assertions,
      summaryNote: out.summaryNote,
      durationMs: Date.now() - start,
    };
  }

  const report = computeDemoCoverageReport(results);
  assert.equal(report.totalSteps, DEMO_WALKTHROUGH_STEPS.length);
  assert.equal(report.passedSteps, DEMO_WALKTHROUGH_STEPS.length);
  assert.equal(report.failedSteps, 0);
  assert.equal(report.allPassed, true);
  assert.equal(report.coveragePercent, 100);
  assert.ok(report.totalAssertions >= 45, 'At least 45 concrete feature assertions verified');
}],
  ['the demo can be run on either the good or the evil path at random', () => {
  const paths = new Set<string>();
  for (let i = 0; i < 40; i += 1) paths.add(randomDemoMoralPath());
  assert.ok(paths.has('good') || paths.has('evil'), 'a path is always chosen');

  assert.notEqual(buildDemoProfile('evil').sigilId, buildDemoProfile('good').sigilId);

  for (const path of ['good', 'evil'] as const) {
    const storage = createMemoryStorage();
    let campaign = createInitialCampaign(buildDemoProfile(path));
    let combat = null;
    for (const step of DEMO_WALKTHROUGH_STEPS) {
      const out = executeDemoStep(step.id, campaign, combat, storage, path);
      campaign = out.campaign;
      combat = out.combat;
      if (step.id === 'identity_world') {
        if (path === 'evil') assert.ok(campaign.ethicalScore < 0, 'the evil path seeds a negative moral compass');
        else assert.ok(campaign.ethicalScore > 0, 'the good path seeds a positive moral compass');
      }
      assert.ok(
        out.assertions.every((a) => a.passed),
        `${path} path step ${step.stepNumber} (${step.id}) failed: ${JSON.stringify(
          out.assertions.filter((a) => !a.passed)
        )}`
      );
    }
  }
}],
  ['the two arena demo flows drive the real-time show engine, not manual AP combat', () => {
  const storage = createMemoryStorage();
  let campaign = createInitialCampaign(DEMO_PROFILE);
  let combat: import('./types').CombatState | null = null;
  const arenaSteps = new Set(['gladiator_tactical_combat', 'war_profession_gladiator']);
  const seen: string[] = [];

  for (const step of DEMO_WALKTHROUGH_STEPS) {
    const out = executeDemoStep(step.id, campaign, combat, storage);
    campaign = out.campaign;
    combat = out.combat;
    if (!arenaSteps.has(step.id)) continue;
    seen.push(step.id);
    assert.ok(
      out.assertions.length > 0 && out.assertions.every((a) => a.passed),
      `${step.id} assertions: ${JSON.stringify(out.assertions.filter((a) => !a.passed))}`
    );
    assert.ok(combat, `${step.id} returns a combat snapshot`);
    const show = combat.arenaShow;
    assert.ok(show, `${step.id} starts a real-time show runtime`);
    assert.equal(combat.spectacle, true);
    assert.ok(show.elapsedMs > 0, `${step.id} advanced the show clock`);
    assert.ok(show.sequence > 0, `${step.id} emitted show strikes`);
    assert.ok((combat.lastActionSeq ?? 0) > 0, `${step.id} produced show events`);
    if (combat.lastActionEvents && combat.lastActionEvents.length > 0) {
      for (const event of combat.lastActionEvents) {
        assert.match(event.id, /^show_\d+_\d+$/);
      }
    }
    if (step.id === 'war_profession_gladiator') {
      assert.equal(combat.phase, 'victory', 'the real-time show resolves itself to victory');
      assert.equal(show.finished, true);
      assert.ok(
        out.assertions.some((a) => /Real-Time Arena Victory/i.test(a.label) && a.passed),
        'the victory assertion is real-time worded'
      );
    }
  }

  assert.deepEqual(seen.sort(), ['gladiator_tactical_combat', 'war_profession_gladiator']);
  for (const id of seen) {
    const step = DEMO_WALKTHROUGH_STEPS.find((s) => s.id === id)!;
    assert.match(step.title, /real-time/i, `${id} title is real-time worded`);
    const copy = `${step.title} ${step.narration} ${step.coveredFeatures.join(' ')}`;
    assert.equal(/3D AP|Turn-Based AP|AP Combat/i.test(copy), false, `${id} no longer advertises AP controls`);
  }
}],
  ['the demo polity step refuses a same-cycle tick instead of minting coin (Wave 91, RT88-03)', () => {
  const storage = createMemoryStorage();
  let campaign = createInitialCampaign(DEMO_PROFILE);
  let combat: import('./types').CombatState | null = null;
  for (const step of DEMO_WALKTHROUGH_STEPS) {
    if (step.id === 'vetting_polity') break;
    const out = executeDemoStep(step.id, campaign, combat, storage);
    campaign = out.campaign;
    combat = out.combat;
  }
  assert.equal(campaign.cycle, 1);
  assert.equal(campaign.polityTick, 1);

  const tickBefore = campaign.polityTick;
  const dinariiBefore = campaign.dinarii;
  const out = executeDemoStep('vetting_polity', campaign, combat, storage);
  const step = DEMO_WALKTHROUGH_STEPS.find((s) => s.id === 'vetting_polity')!;
  assert.equal(out.campaign.polityTick, tickBefore, 'Step Citizens holds its tick at cycle 1');
  assert.ok(
    out.campaign.dinarii - dinariiBefore < 200,
    'only the small vetting stipend is paid — the old raw four-tick loop paid another 1,632 DA at cycle 1'
  );
  const guarded = out.assertions.find((a) => /Cycle-Guarded/i.test(a.label));
  assert.ok(guarded, 'the demo names the guard');
  assert.equal(guarded!.passed, true);
  assert.match(step.narration, /cycle guard/i);
}],
];





test('demoWalkthrough.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'demoWalkthrough.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
