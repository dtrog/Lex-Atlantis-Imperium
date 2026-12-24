// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const sourcePath = new URL('../components/CombatArena3D.tsx', import.meta.url);
const readSource = () => readFile(sourcePath, 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['battle fullscreen has a fixed-CSS fallback, saves HUD depth, and owns Escape', async () => {
  const source = await readSource();
  assert.ok(source.includes('const [battleFullscreen, setBattleFullscreen] = useState<boolean>(() => Boolean(autoTheatre && combat.arenaShow));'), 'fullscreen is on at first paint for the real-time show entry');
  assert.match(source, /preFullscreenCleanRef\.current = battleClean;/);
  assert.match(source, /if \(!combat\.spectacle\) setBattleClean\(true\);/);
  assert.match(source, /root\.requestFullscreen\(\)\.catch\(\(\) => \{/);
  assert.match(source, /document\.addEventListener\('fullscreenchange', onNativeFullscreenChange\);/);
  assert.match(source, /window\.addEventListener\('keydown', onEscape, true\);/);
  assert.match(source, /event\.stopImmediatePropagation\(\);/);
  assert.match(source, /document\.body\.style\.overflow = 'hidden';/);
  assert.match(source, /setBattleFullscreen\(false\);\s+setBattleClean\(preFullscreenCleanRef\.current\);/);
  assert.match(source, /data-battle-fullscreen=\{battleFullscreen \? 'true' : 'false'\}/);
  const fullscreenCss = source.slice(source.indexOf("[data-testid='combat-arena-3d'][data-battle-fullscreen='true'] {"));
  assert.match(fullscreenCss, /position: fixed !important;/);
  assert.match(fullscreenCss, /height: 100dvh !important;/);
  assert.match(fullscreenCss, /overflow-y: auto !important;/);
  assert.match(fullscreenCss, /padding: max\(8px, env\(safe-area-inset-top\)\)/);
}],
  ['clean field folds prose and side intel, but never the radar or combat controls', async () => {
  const source = await readSource();
  assert.match(source, /const \[battleClean, setBattleClean\] = useState\(false\);/);
  assert.match(source, /data-battle-clean=\{battleClean \? 'true' : 'false'\}/);
  assert.match(source, /data-battle-intel=\{battleIntelOpen \? 'open' : 'closed'\}/);
  const quietRuleStart = source.indexOf("[data-testid='combat-arena-3d'][data-battle-clean='true'][data-battle-intel='closed'] [data-battle-quiet='true']");
  const quietRuleEnd = source.indexOf('display: none !important;', quietRuleStart);
  assert.ok(quietRuleStart > 0 && quietRuleEnd > quietRuleStart, 'the quiet-field CSS rule must exist');
  const quietRule = source.slice(quietRuleStart, quietRuleEnd);
  for (const essential of ['combat-tile-', 'combat-move-btn', 'combat-ability-', 'combat-unit-', 'combat-end-turn']) {
    assert.equal(quietRule.includes(essential), false, essential + ' must remain visible in clean field');
  }
  assert.match(quietRule, /data-testid='combat-companion-guidance'|data-battle-quiet='true'/);
  assert.match(source, /data-battle-quiet='true' className="text-\[11px\] text-\[#A39887\] mt-0\.5"/);
  assert.match(source, /data-testid="combat-companion-guidance"\s+data-battle-quiet='true'/);
  assert.match(source, /data-testid="combat-clean-toggle"/);
  assert.match(source, /data-testid="combat-intel-toggle"/);
  assert.match(source, /\{battleClean && \(/);
  assert.match(source, /data-testid="combat-fullscreen-toggle"/);
  assert.equal((source.match(/data-testid="combat-fullscreen-toggle"/g) || []).length, 2);
}],
  ['clean layout reduces the sidebar and gives the 3D stage priority', async () => {
  const source = await readSource();
  assert.match(source, /data-battle-layout='true' className=\{combat\.spectacle \? 'flex flex-1 flex-col gap-3' : 'grid grid-cols-1 xl:grid-cols-12 gap-4'\}/);
  assert.match(source, /\[data-testid='combat-arena-3d'\]\[data-battle-clean='true'\] \[data-battle-layout='true'\] > :first-child \{\s+flex: 1 1 0%; min-width: 0;/);
  assert.match(source, /\[data-testid='combat-arena-3d'\]\[data-battle-clean='true'\] \[data-battle-layout='true'\] > aside \{\s+flex: 0 0 280px; width: 280px;/);
  assert.match(source, /\[data-testid='combat-arena-3d'\]\[data-battle-clean='true'\] \[data-testid='arena-stage'\] \{\s+height: clamp\(360px, 54vh, 680px\);/);
  assert.match(source, /height: clamp\(360px, 55vh, 760px\);/);
}],
  ['post-fight verdict is an on-demand side overlay and default theatre has no black boxes', async () => {
  const source = await readSource();
  assert.match(source, /data-arena-theatre-outcome='true' className="px-5 pb-5 flex flex-col items-center gap-2"/);
  assert.match(source, /data-arena-theatre-actions='true' className="flex flex-col items-center gap-2"/);
  assert.ok(source.includes("[data-testid='finisher-letterbox'] { display: none !important; }"), 'clean theatre should remove the black finisher bands');
  assert.ok(source.includes(":not([data-arena-overlay='verdict']) [data-arena-theatre-outcome='true'] { display: none !important; }"), 'no verdict card may sit on the sand by default');
  assert.ok(source.includes("[data-arena-overlay='verdict'] [data-arena-theatre-outcome='true'] {"), 'the verdict must open as a side overlay');
  assert.ok(source.includes('position: fixed !important; right: 16px; top: 140px; width: min(460px, calc(100vw - 24px));'), 'verdict overlay must be a slim fixed side sheet');
  assert.ok(source.includes('background: linear-gradient(160deg, rgba(23, 17, 16, 0.8), rgba(9, 8, 11, 0.9));'), 'the overlay is translucent glass, not a black box');
  assert.match(source, /data-arena-overlay=\{arenaOverlay \?\? 'none'\}/);
  assert.match(source, /data-testid=\{`arena-overlay-\$\{kind\}`\}/);
  assert.match(source, /data-testid="arena-theatre-verdict-open"/);
  assert.match(source, /data-testid="arena-theatre-return"/);
  assert.match(source, /if \(arenaOverlay\) \{[\s\S]*setArenaOverlay\(null\);/);
}],
];



// autoTheatre clean mode also suppresses the scissored WebGL imperial inset, not just its DOM frame.
import { readFileSync as readBattleTheatreSource } from 'node:fs';
const arenaSourceForTheatre = readBattleTheatreSource(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
assert.ok(arenaSourceForTheatre.includes('arenaTheatreCleanRef.current = arenaTheatre && !battleIntelOpen;'));
assert.ok(arenaSourceForTheatre.includes('insetEligibleRef.current && !arenaTheatreCleanRef.current'));


test('battleTheatre.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'battleTheatre.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
