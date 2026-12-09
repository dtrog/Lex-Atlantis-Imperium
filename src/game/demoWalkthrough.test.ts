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

test('Interactive Demo Walkthrough executes every feature suite with 100% assertion coverage', () => {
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
});


test('the demo can be run on either the good or the evil path at random', () => {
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
});
