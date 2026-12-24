// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HUMILIATION_PROP_DEFS } from './arenaHumiliation';
import { PATRON_DEFIANCE_FAVOR } from './arenaPatronage';
import { VERDICT_CHANT_LINES } from './verdictMemory';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const arenaSource = readFileSync(path.join(REPO_ROOT, 'src/components/CombatArena3D.tsx'), 'utf8');
const engineSource = readFileSync(path.join(REPO_ROOT, 'src/game/strategyEngine.ts'), 'utf8');
const summarySource = readFileSync(path.join(REPO_ROOT, 'src/components/BattleSummary.tsx'), 'utf8');

/** Visible JSX text of the verdict receipt: JSX comments dropped, tags and their attributes dropped. */
function receiptVisibleText(source: string): string {
  const lines = source.split('\n');
  const marker = lines.findIndex((line) => line.includes('data-testid="spectacle-verdict-receipt"'));
  assert.ok(marker >= 0, 'the verdict receipt block exists in CombatArena3D.tsx');
  // The JSX element opens on the line above its data-testid attribute.
  const start = lines[marker - 1]?.trim() === '<div' ? marker - 1 : marker;
  let end = lines.findIndex((line, index) => index > start && line.includes('data-testid="spectacle-humiliation-receipt"'));
  if (end < 0) end = lines.length;
  return lines
    .slice(start, end)
    .join('\n')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ')
    .replace(/<[^>]+>/g, ' ');
}

function receiptSource(source: string): string {
  const lines = source.split('\n');
  const marker = lines.findIndex((line) => line.includes('data-testid="spectacle-verdict-receipt"'));
  const start = lines[marker - 1]?.trim() === '<div' ? marker - 1 : marker;
  let end = lines.findIndex((line, index) => index > start && line.includes('data-testid="spectacle-humiliation-receipt"'));
  if (end < 0) end = lines.length;
  return lines.slice(start, end).join('\n');
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['T4 every humiliation crowd line is the mob shouting, never a narrator describing it', () => {
    assert.ok(HUMILIATION_PROP_DEFS.length >= 5, 'the humiliation props are present');
    // A narrator names its own subject: "The tiers honk back...". A shout is addressed to the champion.
    const narratorVoice = /^(The|A|An)\s+(tiers|crowd|mob|sand)\b/i;
    for (const prop of HUMILIATION_PROP_DEFS) {
      assert.ok(prop.crowdLine.trim().length > 0, `prop ${prop.id} has a crowd line`);
      assert.ok(
        !narratorVoice.test(prop.crowdLine),
        `prop ${prop.id} crowdLine "${prop.crowdLine}" speaks as a narrator about the crowd instead of shouting`,
      );
      assert.ok(prop.crowdLine.length <= 60, `prop ${prop.id} crowdLine is a shout, not a paragraph`);
    }
  }],
  ['T6 one death word on the poster: the fatality word is the MORS the banner and the praeco already say', () => {
    const posterMatch = arenaSource.match(/fatalityCine\.kind === 'humiliation' \? 'HUMILIATION' : '([A-Z]+)'/);
    assert.ok(posterMatch, 'the verdict poster picks its fatality word from one literal');
    const posterWord = posterMatch[1];
    assert.equal(posterWord, 'MORS', `the death poster word is MORS, got ${posterWord}`);
    const bannerAt = arenaSource.indexOf('data-testid="finisher-banner"');
    assert.ok(bannerAt >= 0, 'the finisher banner exists');
    const bannerText = arenaSource.slice(bannerAt, bannerAt + 900);
    assert.ok(/>\s*MORS\s*</.test(bannerText), 'the finisher banner reads MORS');
    assert.ok(!/fatalityCine\.kind === 'humiliation' \? 'HUMILIATION' : 'FATALITY'/.test(arenaSource), 'the old FATALITY poster word is gone');
  }],
  ['T6 the first-blood verdict line does not repeat the label the summary prints beside it', () => {
    const blockMatch = engineSource.match(/const FIRST_BLOOD_VERDICT_LINES[^=]*=\s*\{([\s\S]*?)\};/);
    assert.ok(blockMatch, 'FIRST_BLOOD_VERDICT_LINES exists');
    const lines: Record<string, string> = {};
    for (const match of blockMatch[1].matchAll(/(slay|spare|humiliate|none):\s*'([^']+)'/g)) {
      lines[match[1]] = match[2];
    }
    const labelBlock = summarySource.match(/const verdictLabel[^=]*=\s*\{([\s\S]*?)\};/);
    assert.ok(labelBlock, 'BattleSummary renders a verdict label per verdict');
    const labels: Record<string, string> = {};
    for (const match of labelBlock[1].matchAll(/(slay|spare|humiliate|none):\s*'([^']+)'/g)) {
      labels[match[1]] = match[2];
    }
    for (const verdict of ['slay', 'spare', 'humiliate', 'none'] as const) {
      assert.ok(lines[verdict], `FIRST_BLOOD_VERDICT_LINES.${verdict} exists`);
      assert.ok(labels[verdict], `BattleSummary has a label for ${verdict}`);
      const lowerLine = lines[verdict].toLowerCase();
      const lowerLabel = labels[verdict].toLowerCase();
      assert.ok(
        !lowerLine.startsWith(lowerLabel),
        `the ${verdict} line "${lines[verdict]}" repeats its label "${labels[verdict]}" at the start`,
      );
    }
  }],
  ['T7 the verdict receipt narrates the mob — the numbers stay in the data attributes', () => {
    const block = receiptSource(arenaSource);
    const visible = receiptVisibleText(arenaSource);
    const arithmetic = /satiety|streak|meter holds|→|applied [+−-]?\d/;
    const hit = visible.match(arithmetic);
    assert.equal(hit, null, `the visible receipt still recites arithmetic: "${hit?.[0]}"`);
    for (const attribute of [
      'data-testid="spectacle-verdict-receipt"',
      'data-verdict={verdictReceipt.choice}',
      'data-streak={verdictReceipt.streak}',
      'data-satiety={verdictReceipt.satiety}',
      'data-chant={verdictReceipt.chant ?? \'\'}',
      'data-chant-matched={verdictReceipt.chantMatched ? \'true\' : \'false\'}',
      'data-chant-favour={verdictReceipt.chantFavour}',
      'data-favour={verdictReceipt.favour}',
      'data-applied-favour={verdictReceipt.applied.fervor}',
      'data-favour-before={verdictReceipt.before?.fervor ?? \'\'}',
      'data-favour-after={verdictReceipt.after?.fervor ?? \'\'}',
    ]) {
      assert.ok(block.includes(attribute), `the receipt keeps ${attribute}`);
    }
    assert.ok(
      !/The verdict receipt · \{verdictReceipt\.choice\}/.test(block),
      'the receipt header no longer prints the raw verdict enum',
    );
  }],
  ['W2-PSY-98A the live chant forecast shows the tiers\' own line, never a number, before the victory sheet', () => {
    const lines = arenaSource.split('\n');
    const forecastAt = lines.findIndex((line) => line.includes('data-testid="crowd-chant-forecast"'));
    assert.ok(forecastAt >= 0, 'the crowd meter carries the crowd-chant-forecast probe');
    const victoryAt = lines.findIndex((line) => line.includes('data-testid="spectacle-verdict-patron"'));
    assert.ok(victoryAt > forecastAt, 'the forecast sits in the bout HUD ahead of the victory sheet');
    const forecastCloseAt = lines.findIndex((line, index) => index > forecastAt && line.trim() === '</div>');
    assert.ok(forecastCloseAt > forecastAt, 'the forecast block closes after its chant line');
    const forecastLines = lines.slice(forecastAt - 3, forecastCloseAt + 3);
    const forecastSource = forecastLines.join('\n');
    assert.ok(
      forecastSource.includes('!terminalPhase && !verdictGiven'),
      'the forecast is hidden once the bout is terminal (victory sheet owns the chant there)'
    );
    assert.ok(
      forecastSource.includes('data-chant={verdictPreviews.humiliate.chant}'),
      'data-chant is the verdictChant(crowd, combat.crowdDemand) preview, not a hardcoded thumb'
    );
    assert.ok(
      forecastSource.includes('{VERDICT_CHANT_LINES[verdictPreviews.humiliate.chant]}'),
      'the forecast text is the verbatim VERDICT_CHANT_LINES line for the predicted chant'
    );
    const visibleForecast = forecastLines.join('\n').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.ok(!/\d/.test(visibleForecast), `the forecast carries no digits or arithmetic: "${visibleForecast.trim()}"`);
    for (const line of Object.values(VERDICT_CHANT_LINES)) {
      assert.ok(!/\d|−|\+/.test(line), `chant line "${line}" is words only`);
    }
    assert.deepEqual(VERDICT_CHANT_LINES, {
      slay: 'the tiers bay for blood',
      humiliate: 'they want a jest',
      spare: 'they would see mercy',
    });
  }],
  ['W2-PSY-98A the bout HUD and victory sheet show the patron ask from the staged request, with the refusal price read from the constant', () => {
    assert.ok(
      arenaSource.includes('data-testid="spectacle-verdict-patron"'),
      'the victory sheet carries the patron ask probe'
    );
    assert.ok(
      arenaSource.includes('data-testid="arena-stage-bill-patron"'),
      'the card bill carries the patron ask probe'
    );
    assert.ok(
      arenaSource.includes('{patronAsk.conditionLine}'),
      'both asks print the selector\'s condition line (patronRequestConditionLine)'
    );
    assert.ok(
      arenaSource.includes('Give the thumb they named, or the patron takes −{PATRON_DEFIANCE_FAVOR} favour.'),
      'the victory sheet prints the −4 refusal price from PATRON_DEFIANCE_FAVOR, not a literal'
    );
    assert.ok(
      arenaSource.includes('patron −{PATRON_DEFIANCE_FAVOR} if refused'),
      'the named-thumb button carries the "patron −4 if refused" note'
    );
    assert.ok(
      arenaSource.includes("patronNamedThumb === 'spare'") &&
        arenaSource.includes("patronNamedThumb === 'slay'") &&
        arenaSource.includes("patronNamedThumb === 'humiliate'"),
      'the note sits on all three thumb buttons, gated by the named thumb'
    );
    const calls = arenaSource.match(/patronNamedThumb === '[a-z]+' && \(/g) ?? [];
    assert.equal(calls.length, 3, 'exactly the three buttons carry the note');
    assert.equal(PATRON_DEFIANCE_FAVOR, 4, 'the refusal price the UI prints is 4');
    assert.ok(
      arenaSource.includes('stagedPatronAskView && combat.arenaSeasonCard?.patronRequestId === stagedPatronAskView.requestId'),
      'the ask is keyed to the card actually being fought by patronRequestId'
    );
    const billAt = arenaSource.indexOf('data-testid="arena-stage-bill-patron"');
    const billSource = arenaSource.slice(billAt, billAt + 900);
    assert.ok(!/−4(?![0-9])/.test(billSource.replace(/\$\{[^}]+\}/g, '')), 'the bill does not hardcode −4');
  }],
];

test('voiceProse.test.ts — 6 cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'voiceProse.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) },
  );
});
