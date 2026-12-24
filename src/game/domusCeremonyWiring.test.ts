// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['domus ceremonies are announced from the real household handlers', () => {
  const hub = source('../components/HouseholdHubPanel.tsx');
  assert.match(hub, /announceDomusCeremony\(\{\s*kind: 'dose'/);
  // A strike is its own rite: it carries the deed the engine recorded, never the
  // disciplineSpouse message regex (which turned every brawl into "HELD").
  assert.match(hub, /announceDomusCeremony\(ceremonyForStrike\(\{/);
  assert.doesNotMatch(hub, /ceremonyForDiscipline/);
  assert.doesNotMatch(hub, /message: res\.message/);
  assert.match(hub, /deed: deed\?\.label/);
  assert.match(hub, /brand: deed\?\.epithet/);
  assert.match(hub, /detail: substanceLabel\(id\)/);
  assert.equal((hub.match(/announceDomusCeremony\(/g) ?? []).length, 2);
  for (const target of ['spouse', 'heir', 'slave']) {
    assert.ok(hub.includes(`onClick={() => brawl('${target}')}`), `brawl button for ${target}`);
  }

  const app = source('../App.tsx');
  assert.match(app, /subscribeDomusCeremony\(\(scene\) => setDomusCeremony\(scene\)\)/);
  assert.match(app, /\{domusCeremony && \(\s*<DomusCeremony3D \{\.\.\.domusCeremony\} onClose=\{\(\) => \{ setDomusCeremony\(null\); flushDeedQueue\(\); \}\} \/>/);
  assert.match(app, /kind: 'office'/);
  assert.match(app, /announceDomusCeremony\(ceremonyForAdultery\(\{/);
  assert.match(app, /message: res\.message/);
  // Only the spouse discipline roll still uses the held/backfired message builder.
  assert.equal(
    (app.match(/announceDomusCeremony\(ceremonyForDiscipline\(/g) ?? []).length,
    1,
    'only the spouse roll announces via ceremonyForDiscipline',
  );
  // Slave orders pass before/after state so a no-op or care mode never announces a lesson.
  assert.match(app, /const scene = ceremonyForSlaveOrder\(\{/);
  assert.match(app, /before: campaign,\s*after: next,/);
  assert.match(app, /if \(scene\) announceDomusCeremony\(scene\);/);
  const builder = source('./domusCeremony.ts');
  assert.match(builder, /if \(input\.mode !== 'work_harder' && input\.mode !== 'eat_less'\) return null;/);
}],
  ['domus ceremony chamber has the four scheduled beats and stable test hooks', () => {
  const chamber = source('../components/DomusCeremony3D.tsx');
  assert.match(chamber, /const AT: Record<Phase, number> = \{ one: 0, two: 2\.4, three: 4\.8 \};/);
  assert.match(chamber, /const DONE_AT = 6\.6;/);
  for (const hook of [
    'domus-cinematic',
    'domus-ceremony-phase-label',
    'domus-ceremony-close',
    'domus-ceremony-canvas-wrap',
    'domus-ceremony-primary',
    'domus-ceremony-secondary',
    'domus-ceremony-ledger',
    'domus-phase-label',
    'domus-phase-line',
  ]) {
    assert.ok(chamber.includes(`data-testid="${hook}"`) || chamber.includes(`data-testid="${hook}"`), `hook ${hook}`);
  }
  // All four kinds get a distinct 3D set; the shared ring carries every rite.
  for (const kind of ["kind === 'office'", "kind === 'dose'", "kind === 'adultery'", "kind === 'discipline'"]) {
    assert.ok(chamber.includes(kind), `scene branch for ${kind}`);
  }
  assert.match(chamber, /domus_ring/);
  assert.match(chamber, /data-kind=\{kind\}/);
  assert.match(chamber, /data-phase=\{phase\}/);
}],
  ['domus phase clock fires one score cue per beat with a re-arm guard', () => {
  const chamber = source('../components/DomusCeremony3D.tsx');
  assert.ok(chamber.includes("from '../game/audio'"), 'imports the audio engine');
  assert.ok(chamber.includes('audioEngine.playDomusCue(kind, beat)'), 'plays the beat cue');
  assert.ok(chamber.includes('if (cueRef.current.fired.has(beat)) return;'), 'guards StrictMode replays');
  for (const beat of ['one', 'two', 'three', 'done']) {
    assert.ok(chamber.includes(`fire('${beat}')`), `beat ${beat} is fired from the clock`);
  }
}],
  ['Domus wagers are armed before they fire: preview, prompt, then structured outcome', () => {
  const polity = source('../components/PolityView.tsx');
  // The trigger shows the same preview the commit path calls — no passive odds.
  assert.match(polity, /const preview = previewDisciplineSpouse\(campaign\);/);
  assert.match(polity, /const preview = previewAdultery\(campaign, slave\.id\);/);
  assert.match(polity, /const preview = previewDisciplineSpouse\(campaign\);/);
  assert.match(polity, /<RiteOfConsequence[\s\S]{0,500}open=\{Boolean\(stakesPrompt\)\}/);
  assert.match(polity, /onClick=\{openDisciplineWager\}/);
  assert.match(polity, /onClick=\{openAdulteryWager\}/);
  assert.doesNotMatch(polity, /onClick=\{\(\) => setInteractionNotice\(onDisciplineSpouse\(\)\.message\)\}/);
  assert.doesNotMatch(polity, /onClick=\{\(\) => setInteractionNotice\(onAdultery\(\)\.message\)\}/);
  for (const mode of ['work_harder', 'eat_less', 'work_less', 'eat_more']) {
    assert.ok(polity.includes(`openSlaveOrderWager(slave.id, '${mode}')`), `slave order ${mode} is armed`);
  }
  assert.match(polity, /confirmLabel: 'Deliver the discipline'/);
  assert.match(polity, /confirmLabel: 'Risk the bed'/);
  assert.match(polity, /confirmLabel: 'Carry out the order'/);

  // The real handlers pass the structured result (the exact previewed roll)
  // into the chamber instead of letting English prose decide the outcome.
  const app = source('../App.tsx');
  assert.equal((app.match(/outcome: res\.outcome,/g) ?? []).length, 1, 'discipline passes the structured outcome');
  assert.match(
    app,
    /outcome: res\.outcome === 'hidden' \? 'hidden' : res\.outcome === 'poisoned' \? 'poisoned' : 'caught',/,
    'adultery passes the structured outcome — including the fatal poisoned branch (W2-PSY-01)',
  );
  assert.equal((app.match(/threshold: res\.threshold,/g) ?? []).length, 2);
  assert.equal((app.match(/chance: res\.chance,/g) ?? []).length, 2);
  assert.doesNotMatch(
    app,
    /outcome: res\.outcome === 'hidden' \? 'hidden' : 'caught',/,
    'the old two-way coercion is gone: a poisoned outcome is never re-labelled caught',
  );

  // Household brawls use the same gate: preview diff, confirm, re-run on commit.
  const hub = source('../components/HouseholdHubPanel.tsx');
  assert.match(hub, /const preview = brawlHouseholdMember\(campaign, target\);/);
  assert.match(hub, /setRitePrompt\(\{/);
  assert.match(hub, /confirmLabel: 'Seal the blow'/);
  assert.match(hub, /const res = brawlHouseholdMember\(current, target\);/);
  assert.match(hub, /announceDomusCeremony\(ceremonyForStrike\(\{/);
  assert.match(hub, /effects,/);
  assert.doesNotMatch(
    hub,
    /const res = brawlHouseholdMember\(campaign, target\);\s*apply\(res\)/,
    'a brawl must not commit straight from the click'
  );
}],
  ['W2-PSY-14: the chamber stages the outcome — a witness for a caught affair, an upright target for a backfired rod', () => {
  const stage = source('../components/DomusCeremony3D.tsx');
  assert.match(stage, /if \(outcome === 'caught'\) \{[\s\S]*?witnessFigure = new THREE\.Group\(\)/, 'a caught affair builds a witness silhouette');
  assert.match(stage, /container\.dataset\.witness = witnessFigure \? 'true' : 'false';/);
  assert.match(stage, /outcome === 'backfired' \? -0\.2 : 0\.34/, 'a backfired discipline straightens the target instead of cowing them');
  assert.match(stage, /container\.dataset\.outcomeStaging = outcome === 'caught' \? 'witness' : outcome === 'backfired' \? 'upright' : 'base';/);
}],
];





test('domusCeremonyWiring.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'domusCeremonyWiring.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
