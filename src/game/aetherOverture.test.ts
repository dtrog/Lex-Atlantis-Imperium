// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  AETHER_OVERTURE_BEATS,
  AETHER_OVERTURE_PLATE_URLS,
  AETHER_OVERTURE_TOTAL_MS,
  clampAetherBeat,
  stepAetherBeat,
} from './aetherOverture';

const ROOT = process.cwd();
interface BriefBeat {
  id: string; order: number; durationMs: number; eyebrow: string; headline: string; body: string;
  image: string; imageAlt: string;
}
interface Brief { beats: BriefBeat[]; playback: { totalDurationMs: number }; }
const brief = JSON.parse(readFileSync(join(ROOT, 'docs/art/aether-eclipse-overture-brief.json'), 'utf8')) as Brief;

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['overture storyboard matches the locked brief beat for beat', () => {
  assert.equal(AETHER_OVERTURE_BEATS.length, 5);
  assert.equal(AETHER_OVERTURE_TOTAL_MS, 26000);
  assert.equal(brief.playback.totalDurationMs, AETHER_OVERTURE_TOTAL_MS);
  assert.deepEqual(AETHER_OVERTURE_BEATS.map((beat) => beat.id), brief.beats.map((beat) => beat.id));
  for (const [index, beat] of AETHER_OVERTURE_BEATS.entries()) {
    const expected = brief.beats[index];
    assert.equal(expected.order, index + 1);
    for (const key of ['id', 'durationMs', 'eyebrow', 'headline', 'body', 'image', 'imageAlt'] as const) {
      assert.equal(beat[key], expected[key], `beat ${index + 1} ${key}`);
    }
  }
}],
  ['overture beat stepping is clamped and pure', () => {
  assert.equal(clampAetherBeat(-3), 0);
  assert.equal(clampAetherBeat(9), 4);
  assert.equal(clampAetherBeat(2.9), 2);
  assert.equal(stepAetherBeat(0, -1), 0);
  assert.equal(stepAetherBeat(0, 1), 1);
  assert.equal(stepAetherBeat(4, 1), 4);
}],
  ['overture plates exist and the component keeps the modal keyboard contract', () => {
  for (const url of Object.values(AETHER_OVERTURE_PLATE_URLS)) {
    assert.equal(existsSync(join(ROOT, 'public', url)), true, `${url} must exist`);
  }
  assert.equal(existsSync(join(ROOT, 'docs/art/blender/atlantis-aether-eclipse.png')), true, 'Blender hero plate is bundled from docs/art');
  const component = readFileSync(join(ROOT, 'src/components/AetherEclipseOverture.tsx'), 'utf8');
  assert.ok(component.includes('createPortal(frame, document.body)'));
  assert.ok(component.includes('aria-modal="true"'));
  assert.ok(component.includes('role="progressbar"'));
  assert.ok(component.includes('window.addEventListener(\'keydown\', onKeyDown, true)'));
  assert.ok(component.includes('event.stopImmediatePropagation();'));
  assert.ok(component.includes('latestRef.current.onClose()'));
  assert.ok(component.includes('if (reducedMotion) setPaused(true);'));
  const css = readFileSync(join(ROOT, 'src/index.css'), 'utf8');
  assert.ok(css.includes('.aether-overture'));
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(css.includes("[data-paused='true']"));
}],
];



test('aetherOverture.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'aetherOverture.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
