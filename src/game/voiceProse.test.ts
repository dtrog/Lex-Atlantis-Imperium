// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HUMILIATION_PROP_DEFS } from './arenaHumiliation';
import { PATRON_DEFIANCE_FAVOR } from './arenaPatronage';
import { VERDICT_CHANT_LINES } from './verdictMemory';
import { diffConsequences } from '../components/RiteOfConsequence';
import type { CampaignState } from './types';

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


/** The victory-sheet JSX only: from its Spectacle outcome comment to the Squad Unit Cards comment. */
function victorySheetSource(source: string): string {
  const start = source.indexOf('{/* Spectacle outcome: the verdict card, the thumbs, then one action */}');
  const end = source.indexOf('{/* Squad Unit Cards', start + 1);
  assert.ok(start >= 0 && end > start, 'the victory-sheet block exists in CombatArena3D.tsx');
  return source.slice(start, end);
}

/** Index just after a tag's closing '>', honouring quotes, {expressions} and self-closing tags. */
function jsxTagEnd(src: string, start: number): { end: number; selfClosing: boolean } {
  let j = start + 1;
  let brace = 0;
  let quote: string | null = null;
  while (j < src.length) {
    const c = src[j];
    if (quote) {
      if (c === '\\') j += 1;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') brace += 1;
    else if (c === '}') brace = Math.max(0, brace - 1);
    else if (c === '>' && brace === 0) {
      return { end: j + 1, selfClosing: src.slice(start, j).trimEnd().endsWith('/') };
    }
    j += 1;
  }
  return { end: src.length, selfClosing: false };
}

function jsxParseElement(src: string, start: number): { text: string; end: number } {
  const opening = jsxTagEnd(src, start);
  if (opening.selfClosing) return { text: '', end: opening.end };
  let i = opening.end;
  let out = '';
  while (i < src.length) {
    if (src.startsWith('</', i)) {
      const close = jsxTagEnd(src, i);
      return { text: out, end: close.end };
    }
    if (src[i] === '<') {
      const el = jsxParseElement(src, i);
      out += ' ' + el.text + ' ';
      i = el.end;
      continue;
    }
    if (src[i] === '{') {
      const r = jsxParseExpression(src, i);
      out += ' ' + r.text + ' ';
      i = r.end;
      continue;
    }
    let j = i;
    while (j < src.length && src[j] !== '<' && src[j] !== '{') j++;
    out += ' ' + src.slice(i, j) + ' ';
    i = j;
  }
  return { text: out, end: i };
}

function jsxParseExpression(src: string, i: number): { text: string; end: number } {
  let out = '';
  let j = i + 1;
  let depth = 1;
  while (j < src.length) {
    const d = src[j];
    if (d === "'" || d === '"' || d === '`') {
      const q = d;
      j++;
      let chunk = '';
      while (j < src.length) {
        const e = src[j];
        if (e === '\\') {
          chunk += src[j + 1] ?? '';
          j += 2;
          continue;
        }
        if (e === q) {
          j++;
          break;
        }
        if (q === '`' && e === '$' && src[j + 1] === '{') {
          let dd = 1;
          j += 2;
          while (j < src.length && dd > 0) {
            if (src[j] === '{') dd++;
            else if (src[j] === '}') dd--;
            j++;
          }
          chunk += ' ';
          continue;
        }
        chunk += e;
        j++;
      }
      out += ' ' + chunk + ' ';
      continue;
    }
    if (d === '<' && (/[A-Za-z]/.test(src[j + 1] ?? '') || src[j + 1] === '>')) {
      const el = jsxParseElement(src, j);
      out += ' ' + el.text + ' ';
      j = el.end;
      continue;
    }
    if (d === '{') depth++;
    if (d === '}' && --depth === 0) return { text: out, end: j + 1 };
    j++;
  }
  return { text: out, end: j };
}

/** Everything a reader sees on the victory sheet by default: JSX text nodes and string literals, never code. */
function jsxVisibleText(src: string): string {
  let out = '';
  let i = 0;
  while (i < src.length) {
    if (src[i] === '<') {
      if (src[i + 1] === '/') {
        i = jsxTagEnd(src, i).end;
        continue;
      }
      const el = jsxParseElement(src, i);
      out += ' ' + el.text + ' ';
      i = el.end;
      continue;
    }
    if (src[i] === '{') {
      const r = jsxParseExpression(src, i);
      out += ' ' + r.text + ' ';
      i = r.end;
      continue;
    }
    let j = i;
    while (j < src.length && src[j] !== '<' && src[j] !== '{') j++;
    out += ' ' + src.slice(i, j) + ' ';
    i = j;
  }
  return out;
}

/** What the victory sheet shows with the reckoning <details> still closed. */
function victorySheetDefaultText(source: string): string {
  const closed = victorySheetSource(source)
    .replace(/<details[\s\S]*?<\/details>/g, ' ')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ');
  return jsxVisibleText(closed)
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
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
  ['W2-PROP-101A — the default verdict sheet is prose only; arithmetic, prices, trial meta and the belief line sit once in the closed reckoning / on the receipt', () => {
    const sheet = victorySheetSource(arenaSource);
    const detailsMatch = sheet.match(/<details[\s\S]*?<\/details>/);
    assert.ok(detailsMatch, 'the victory sheet carries a closed <details> reckoning');
    const reckoning = detailsMatch[0];
    assert.equal((sheet.match(/<details/g) ?? []).length, 1, 'there is exactly one disclosure on the sheet');
    assert.ok(reckoning.includes('data-testid="spectacle-verdict-reckoning"'), 'the disclosure is the reckoning probe');
    assert.ok(reckoning.includes('<summary') && reckoning.includes('Read the reckoning'), 'the disclosure is opened by a summary');
    assert.ok(!/<details[^>]*\bopen\b/.test(reckoning), 'the reckoning starts closed');
    // The reckoning lives in the actions column, right above the receipt/conclude controls.
    const actionsAt = sheet.indexOf("data-arena-theatre-actions='true'");
    const detailsAt = sheet.indexOf('<details');
    const concludeAt = sheet.indexOf('data-testid="combat-conclude"');
    assert.ok(actionsAt >= 0 && detailsAt > actionsAt && concludeAt > detailsAt, 'the reckoning sits inside the verdict actions above Conclude');

    const visible = victorySheetDefaultText(arenaSource);
    assert.ok(visible.length > 200, 'the default sheet still has prose on it');
    for (const forbidden of [/satiety/i, /favour/i, /streak/i, /\bDA\b/, /satisfaction/i, /\d/, /\+/, /%/, /×/, /−/]) {
      const hit = visible.match(forbidden);
      if (!hit) continue;
      const at = hit.index ?? 0;
      assert.fail('the default visible victory sheet carries ' + String(forbidden) + ': "' + hit[0] + '" in "' + visible.slice(Math.max(0, at - 40), at + 40) + '"');
    }
    // The three thumb buttons are prose only — no price in the button, title or label.
    for (const verdict of ['spare', 'slay', 'humiliate'] as const) {
      const at = sheet.indexOf('data-testid="spectacle-verdict-' + verdict + '"');
      assert.ok(at >= 0, verdict + ' button exists');
      const open = sheet.lastIndexOf('<button', at);
      const close = sheet.indexOf('</button>', at);
      assert.ok(open >= 0 && close > open, verdict + ' button is a <button> element');
      const buttonText = jsxVisibleText(sheet.slice(jsxTagEnd(sheet, open).end, close)).replace(/\s+/g, ' ').trim();
      assert.ok(buttonText.length > 0, verdict + ' button has a visible label');
      assert.ok(!/\d/.test(buttonText), verdict + ' button label "' + buttonText + '" mentions no number');
      assert.ok(!/satiety|favour|streak/i.test(buttonText), verdict + ' button label mentions no favour/satiety/streak word');
      assert.ok(!/[+−%×]/.test(buttonText), verdict + ' button label mentions no arithmetic');
      const buttonMarkup = sheet.slice(open, close);
      assert.ok(!/title=\{[^}]*\d/.test(buttonMarkup), verdict + ' button title mentions no number');
    }
    assert.ok(visible.includes('Spare the fallen — thumb up'), 'the spare button speaks in prose');
    assert.ok(visible.includes('Humiliate the fallen — thumb sideways'), 'the humiliate button speaks in prose');
    assert.ok(visible.includes('The rite forbids the downward thumb') && visible.includes('Slay the fallen — thumb down'), 'the slay button speaks in prose (and is refused on a trial)');
    assert.ok(visible.includes('Give the thumb they named, or the patron will not forget.'), 'the patron ask stays on the default face as a request, not a price');
    assert.ok(
      visible.includes('The tiers chant') && visible.includes('give the thumb they call for, and the tiers will remember it; deny them and they will not forget.'),
      'the chant forecast stays on the default face without a number',
    );
    assert.ok(!visible.includes('A nonlethal vetting rite'), 'the trial meta line (with its purse/XP/career arithmetic) lives only in the reckoning');

    // Opening the reckoning shows, word for word, the sentences the buttons used to carry as tooltips.
    const formerTooltips = [
      'Slay the fallen: −6 Ethics, +3 Tyranny, and the body queued for the Libitinarius. Favour pays satiety +14 → +10 → +6 → +4 as the mob sates, plus +6 when the tiers bay for blood (−4 when they do not).',
      'Spare the fallen: +4 Ethics, −2 Dominance, and −4 Suspicion unless the Imperator is sadistic. Favour pays +8 satiety when the tiers chant for mercy (+14 with the +6 chant), −10 satiety otherwise, and −4 when they chant for another thumb.',
      "Humiliate the fallen: dress them in random comedy rigs, spare their blood, and let the crowd roar with laughter. On the next arena card the rivals\\' side enters shaken: −2 attack, −1 armour. Spectacle rises. Favour pays satiety +16 → +10 → +6 → +4 as the mob sates, plus +6 when the tiers want a jest (−4 when they do not).",
    ];
    for (const sentence of formerTooltips) {
      assert.ok(reckoning.includes(sentence), 'the reckoning carries the former tooltip word for word: ' + sentence.slice(0, 44) + '…');
      assert.ok(!visible.includes(sentence), 'that sentence is not on the default face');
    }
    for (const token of ['+8 satiety', '−10 satiety', '+14', '+16', '→ +10', 'satiety', 'Favour']) {
      assert.ok(reckoning.includes(token), 'the reckoning carries ' + token);
    }
    // B3 inner cost: humiliate's reckoning names its ethics / dominance / tyranny price beside the rivals' debuff.
    const humiliateHead = reckoning.indexOf('humiliate · rivals −2 atk / −1 arm');
    assert.ok(humiliateHead >= 0, "the reckoning still carries the rivals' debuff short label");
    const humiliateBlock = reckoning.slice(humiliateHead, humiliateHead + 1600);
    for (const token of ['−2 Ethics', '+2 Dominance', '+1 Tyranny', '−2 attack', '−1 armour']) {
      assert.ok(humiliateBlock.includes(token), 'the humiliate reckoning names ' + token);
    }
    assert.ok(!visible.includes('rivals −2 atk') && !visible.includes('−1 arm'), 'the humiliate cost face is only inside the reckoning');

    // Current favour/patron prices, grade arithmetic, trial meta and the humiliation tally: exactly one home each, in the reckoning.
    for (const [probe, needle, where] of [
      ['spectacle-verdict-prices', 'data-testid="spectacle-verdict-prices"', 'reckoning'],
      ['spectacle-verdict-grade-math', 'data-testid="spectacle-verdict-grade-math"', 'reckoning'],
      ['spectacle-verdict-trial-meta', 'data-testid="spectacle-verdict-trial-meta"', 'reckoning'],
      ['spectacle-verdict-spare-favour', 'data-testid="spectacle-verdict-spare-favour"', 'reckoning'],
      ['spectacle-verdict-slay-favour', 'data-testid="spectacle-verdict-slay-favour"', 'reckoning'],
      ['spectacle-verdict-humiliate-favour', 'data-testid="spectacle-verdict-humiliate-favour"', 'reckoning'],
      ['spectacle-verdict-patron-price', 'data-testid="spectacle-verdict-patron-price"', 'reckoning'],
      ['arena-humiliation-reaction', 'data-testid="arena-humiliation-reaction"', 'reckoning'],
      ['spectacle-verdict-belief', 'data-testid="spectacle-verdict-belief"', 'receipt'],
    ] as const) {
      assert.equal(sheet.split(needle).length - 1, 1, probe + ' exists exactly once in the sheet');
      if (where === 'reckoning') assert.ok(reckoning.includes(needle), probe + ' lives in the closed reckoning');
      else {
        assert.ok(!reckoning.includes(needle), probe + ' is not inside the reckoning');
        assert.ok(receiptSource(arenaSource).includes(needle), probe + ' lives on the receipt');
      }
    }
    const receipt = receiptSource(arenaSource);
    assert.ok(receipt.includes('{verdictBeliefLine(verdictReceipt.choice)}'), 'the receipt renders the verdict belief line');
    assert.ok(!visible.includes('Ave the crowd'), 'the belief line is not on the default face (it rides the receipt)');
    assert.ok(sheet.includes('verdictFavourLine(verdictPreviews.spare)') && sheet.includes('verdictFavourLine(verdictPreviews.slay)') && sheet.includes('verdictFavourLine(verdictPreviews.humiliate)'), 'the favour lines are rendered from the forecast previews');
    // The numbers stay machine-readable in named data attributes (tooling / e2e keep reading them).
    for (const attr of ['data-favour=', 'data-satiety=', 'data-chant-favour=', 'data-grade=', 'data-spectacle=', 'data-purse-bonus=', 'data-verdict=', 'data-favour-before=', 'data-favour-after=', 'data-applied-favour=', 'data-chant-matched=']) {
      assert.ok(sheet.includes(attr), 'the sheet still carries the ' + attr + ' data attribute');
    }
  }],
  ['W2-PSYCH-101-01 — Manipulate names its Affinity price and the Rite diff names the Auctoritas / vow streak a dose gives back', () => {
    // 1. Manipulate: the success toast and the crime-tab copy both name the −6 Affinity the engine takes.
    const lifeSimSource = readFileSync(path.join(REPO_ROOT, 'src/game/lifeSimEngine.ts'), 'utf8');
    const manipulateSuccess = lifeSimSource.match(/summary = `You subtly manipulated[^`]+`;/);
    assert.ok(manipulateSuccess, 'the manipulate success summary exists in lifeSimEngine.ts');
    assert.ok(manipulateSuccess[0].includes('-6 Affinity'), 'the manipulate success summary names the -6 Affinity cost: ' + manipulateSuccess[0]);
    assert.ok(manipulateSuccess[0].includes('-11 Ethical Score'), 'the manipulate success summary still names the Ethics cost');
    const politySource = readFileSync(path.join(REPO_ROOT, 'src/components/PolityView.tsx'), 'utf8');
    const manipulateLabel = politySource.match(/Manipulate \(§13\.9\)[\s\S]{0,500}?<\/button>/);
    assert.ok(manipulateLabel, 'the Manipulate button exists in PolityView.tsx');
    assert.ok(manipulateLabel[0].includes('-6 Affinity'), 'the Manipulate button copy names the -6 Affinity cost');
    assert.ok(manipulateLabel[0].includes('-11 Ethics'), 'the Manipulate button copy still names the Ethics cost');

    // 2. Rite diff: the simulated Auctoritas and vow streak are shown, and a dose that voids the Empty Cup says so.
    const base = {
      cycle: 5,
      dinarii: 100,
      dominance: 50,
      ethicalScore: 40,
      alignment: { tyranny: 10, shadow: 5 },
      energyStockpile: 3,
      auctoritas: 20,
      slaves: [],
      dynasty: { heirs: [] },
      viceState: { playerAddiction: 1, playerWithdrawal: 0, substances: { wine: { stock: 2 } } },
      asceticVow: {
        streak: 2,
        total: 2,
        lastCycle: 5,
        emptyCupKeep: { cycle: 5, streak: 1, total: 1, lastCycle: 4, coinVows: 0, auctoritasDelta: 5, dinariiDelta: 0, ethicalDelta: 2 },
      },
    } as unknown as CampaignState;
    const dosed = { ...base, ethicalScore: 38, auctoritas: 15, asceticVow: { streak: 1, total: 1, lastCycle: 4 } } as unknown as CampaignState;
    const lines = diffConsequences(base, dosed);
    assert.ok(lines.some((line) => line.includes('The Vow of the Empty Cup is voided')), 'the Rite diff says the Empty Cup was voided: ' + JSON.stringify(lines));
    assert.ok(lines.includes('Auctoritas −5'), 'the Rite diff lists Auctoritas −5: ' + JSON.stringify(lines));
    assert.ok(lines.includes('Vow streak −1'), 'the Rite diff lists Vow streak −1: ' + JSON.stringify(lines));
    assert.ok(lines.includes('Vows kept (total) −1'), 'the Rite diff lists the lifetime vow total step');
    assert.ok(lines.includes('Ethical standing −2'), 'the existing Ethics line is still there');

    const kept = { ...base, cycle: 6, auctoritas: 25, asceticVow: { streak: 3, total: 3, lastCycle: 6 } } as unknown as CampaignState;
    const priorKept = { ...base, cycle: 6, asceticVow: { streak: 2, total: 2, lastCycle: 5 } } as unknown as CampaignState;
    const keptLines = diffConsequences(priorKept, kept);
    assert.ok(keptLines.includes('A vow is kept this cycle.'), 'a kept vow is named in the Rite diff: ' + JSON.stringify(keptLines));
    assert.ok(keptLines.includes('Auctoritas +5'), 'a kept vow raises Auctoritas in the Rite diff');
    assert.ok(keptLines.includes('Vow streak +1'), 'a kept vow raises the streak in the Rite diff');
    const riteSource = readFileSync(path.join(REPO_ROOT, 'src/components/RiteOfConsequence.tsx'), 'utf8');
    assert.ok(riteSource.includes('asceticAuctoritas(after) - asceticAuctoritas(before)'), 'the Rite diff reads Auctoritas from the simulated state, never a literal');
    assert.ok(riteSource.includes('asceticVowOf(before)') && riteSource.includes('asceticVowOf(after)'), 'the Rite diff reads the vow from the simulated state');
  }],
];

test('voiceProse.test.ts — 8 cases', async () => {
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
