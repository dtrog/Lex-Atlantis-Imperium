// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  NO_HOSTILE_WAR_LINE,
  REGULATORY_LEGATION_LINE,
  cityMoodLine,
  cityWarFooting,
  houseShortName,
  rivalLegationLine,
} from './cityChronicle';
import { createInitialCampaign } from './strategyEngine';
import { computePublicMood } from './npcSentiment';
import { spreadPropaganda } from './propagandaEngine';
import type { CampaignState, NationStance } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const fresh = (): CampaignState => createInitialCampaign(PROFILE);

const withStances = (
  campaign: CampaignState,
  stances: Record<string, NationStance>
): CampaignState => ({
  ...campaign,
  nations: campaign.nations.map((nation) =>
    stances[nation.id] ? { ...nation, stance: stances[nation.id]! } : nation
  ),
});

const readSource = (relative: string) =>
  readFile(new URL(relative, import.meta.url), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['cityWarFooting reads the same Hostile War stance as the War Table', () => {
  const campaign = fresh();
  const hostile = campaign.nations.filter((nation) => nation.stance === 'hostile');
  assert.ok(hostile.length >= 3, 'a fresh campaign starts with three hostile powers');
  const footing = cityWarFooting(campaign);
  assert.deepEqual(
    footing.names,
    hostile.map((nation) => nation.name)
  );
  assert.equal(footing.count, hostile.length);
  assert.ok(footing.names.includes('Europan Regulatory Directorate'));
  assert.equal(
    footing.line,
    `${hostile.length} powers stand in Hostile War: ${hostile.map((nation) => nation.name).join(', ')}.`
  );
}],
  ['cityWarFooting covers zero, one and three hostile powers in campaign order without mutating', () => {
  const base = fresh();
  const zero = withStances(base, {
    europa: 'neutral',
    eurasia: 'allied',
    china: 'subjugated',
  });
  const before = JSON.stringify(zero);
  const quiet = cityWarFooting(zero);
  assert.equal(quiet.count, 0);
  assert.deepEqual(quiet.names, []);
  assert.equal(quiet.line, NO_HOSTILE_WAR_LINE);
  assert.equal(JSON.stringify(zero), before, 'cityWarFooting must not mutate the campaign');

  const one = withStances(base, {
    europa: 'subjugated',
    eurasia: 'allied',
    china: 'hostile',
  });
  const single = cityWarFooting(one);
  assert.equal(single.count, 1);
  assert.deepEqual(single.names, ['Celestial Mandate Directorate']);
  assert.equal(single.line, '1 power stands in Hostile War: Celestial Mandate Directorate.');

  const three = cityWarFooting(base);
  const ordered = base.nations
    .filter((nation) => nation.stance === 'hostile')
    .map((nation) => nation.name);
  assert.deepEqual(three.names, ordered);
  assert.equal(new Set(three.names).size, three.names.length);
  assert.ok(three.names.every((name) => three.line.includes(name)));
}],
  ['ranks other stances below Hostile War and keeps the alliance/subjugation states separate', () => {
  const base = fresh();
  for (const stance of ['allied', 'neutral', 'subjugated'] as NationStance[]) {
    const campaign = withStances(base, {
      europa: stance,
      eurasia: 'neutral',
      china: 'allied',
    });
    assert.equal(cityWarFooting(campaign).count, 0, `${stance} must not count as Hostile War`);
  }
}],
  ['rivalLegationLine names a hostile base power and keeps the regulatory sentence otherwise', () => {
  const campaign = fresh();
  const rival = campaign.rivalFactions.find((entry) => entry.id === 'geneva_coalition');
  assert.ok(rival, 'geneva_coalition rival exists on the initial campaign');
  assert.equal(rival.baseNationId, 'europa');
  const nation = campaign.nations.find((entry) => entry.id === 'europa')!;
  assert.equal(nation.stance, 'hostile');

  const warLine = rivalLegationLine(rival, campaign);
  assert.match(warLine, /Hostile War/);
  assert.ok(warLine.includes(nation.name));
  assert.ok(warLine.includes(`Regulatory Grip ${nation.regulatoryGrip}%`));
  assert.match(warLine, /War Table/);
  assert.notEqual(warLine, REGULATORY_LEGATION_LINE);

  const subjugated = withStances(campaign, { europa: 'subjugated' });
  assert.equal(rivalLegationLine(rival, subjugated), REGULATORY_LEGATION_LINE);
  const allied = withStances(campaign, { europa: 'allied' });
  assert.equal(rivalLegationLine(rival, allied), REGULATORY_LEGATION_LINE);

  const otherRival = campaign.rivalFactions.find((entry) => entry.id === 'atlantic_hawks')!;
  assert.equal(
    rivalLegationLine(otherRival, campaign),
    REGULATORY_LEGATION_LINE,
    'a rival whose base nation is not hostile keeps the regulatory line'
  );
}],
  ['houseShortName strips one prefix and never leaves the house nameless', () => {
  assert.equal(houseShortName('Domus Corvus'), 'Corvus');
  assert.equal(houseShortName('House Julia'), 'Julia');
  assert.equal(houseShortName('domus severa'), 'severa');
  assert.equal(houseShortName('Domus Domus Corvus'), 'Domus Corvus');
  assert.equal(houseShortName(''), 'Atlantis');
  assert.equal(houseShortName('   '), 'Atlantis');
  assert.equal(houseShortName('Domus '), 'Atlantis');
  assert.equal(houseShortName('Corvus'), 'Corvus');
}],
  ['cityMoodLine speaks for the default, one-broadcast and saturated city', () => {
  const base = fresh();
  const quiet = cityMoodLine(base);
  assert.match(quiet, /trust \d+ · fear \d+ · resentment \d+/);
  assert.ok(computePublicMood(base).dominant === 'trust' || computePublicMood(base).dominant === 'resentment');
  assert.ok(quiet.length > 0);

  const one = spreadPropaganda({ ...base, dinarii: 5000 }, 'atlantis', 'atlantis', 'white_propaganda');
  assert.equal(one.ok, true);
  const oneLine = cityMoodLine(one.state);
  assert.match(oneLine, /trust \d+ · fear \d+ · resentment \d+/);
  assert.notEqual(oneLine, quiet);

  let sat = { ...base, dinarii: 5000 };
  // Wave 80: white truth now sways rather than controls, so the fear-saturation
  // case uses the State Control craft (memetic warfare, +6 State Control).
  for (let i = 0; i < 28; i += 1) {
    const result = spreadPropaganda(sat, 'atlantis', 'atlantis', 'memetic_warfare');
    assert.equal(result.ok, true);
    sat = result.state;
  }
  const saturated = computePublicMood(sat);
  assert.equal(saturated.dominant, 'fear');
  assert.equal(sat.stateControl, 100);
  assert.equal(sat.notoriety, 100);
  const satLine = cityMoodLine(sat);
  // Wave 89: the memetic craft's belief vector drives fear to 100, past the
  // speaking threshold, so the mood now says its authored fear line instead
  // of the flat tally it used to reach at 59.
  assert.equal(saturated.fear, 100);
  assert.match(satLine, /The streets are quiet in the way that costs money/);
  assert.doesNotMatch(satLine, /trust \d+ · fear \d+ · resentment \d+/);
  assert.notEqual(satLine, oneLine);
}],
  ['source guard: the city admits the war and the house is said once', async () => {
  const world = await readSource('../../src/components/ImperiumWorld3DView.tsx');
  const guide = await readSource('../../src/game/progressionGuide.ts');
  for (const [name, source] of [
    ['world view', world],
    ['progression guide', guide],
  ] as const) {
    assert.ok(!source.includes('no war abroad'), `${name} must not deny the war again`);
    assert.ok(!source.includes('no world map'), `${name} must not deny the wider world again`);
  }
  assert.ok(world.includes('cityWarFooting(campaign)'));
  assert.ok(world.includes('Hostile War: ${warFooting.count}'));
  assert.ok(world.includes('${warFooting.line}'));
  assert.ok(world.includes('rivalLegationLine(rival, campaign)'));
  assert.ok(
    world.indexOf('rival.scandal.discovered') <
      world.indexOf('rivalLegationLine(rival, campaign)'),
    'a discovered scandal must still win over the live legation line'
  );
  assert.ok(world.includes('houseShortName(campaign.dynasty.houseName)'));
  assert.ok(world.includes('houseShortName(camp.dynasty.houseName)'));
  assert.ok(world.includes('cityMoodLine(campaign)'));
  assert.ok(world.includes('data-testid="world3d-city-mood"'));
  for (const bad of [
    'House ${campaign.dynasty.houseName}',
    'Domus ${campaign.dynasty.houseName}',
    'Domus ${camp.dynasty.houseName}',
  ]) {
    assert.ok(!world.includes(bad), `house name must not be doubled: ${bad}`);
  }
  assert.match(guide, /War Table once you hold a magistrate's chair/);
}],
  ['Wave 83 — the Codex legacy panel reads the same live city temper (PK-07)', async () => {
  const codex = await readSource('../../src/components/CodexView.tsx');
  assert.ok(codex.includes("import { cityMoodLine } from '../game/cityChronicle';"));
  assert.ok(codex.includes('{cityMoodLine(campaign)}'));
  assert.ok(codex.includes('data-testid="codex-city-mood"'));
}],
];








test('cityChronicle.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'cityChronicle.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
