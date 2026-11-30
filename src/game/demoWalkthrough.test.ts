import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeDemoCoverageReport,
  createInitialDemoResults,
  DEMO_PROFILE,
  DEMO_WALKTHROUGH_STEPS,
  executeDemoStep,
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

test('Interactive Demo Walkthrough executes all 10 feature suites with 100% assertion coverage', () => {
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
  assert.equal(report.totalSteps, 11);
  assert.equal(report.passedSteps, 11);
  assert.equal(report.failedSteps, 0);
  assert.equal(report.allPassed, true);
  assert.equal(report.coveragePercent, 100);
  assert.ok(report.totalAssertions >= 33, 'At least 33 concrete feature assertions verified');
});
