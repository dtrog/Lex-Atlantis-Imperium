// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AUDIENCE_AUTHORITIES } from './audienceEngine';
import { createInitialCampaign } from './strategyEngine';
import { capturePrisoner, tortureDungeonRoster } from './tortureEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['tortureDungeonRoster — every living citizen and the non-hologram authorities are offered', () => {
  const campaign = createInitialCampaign(PROFILE);
  const roster = tortureDungeonRoster(campaign);
  assert.ok(campaign.autonomousAgents.length >= 21, 'the fixture carries the full civic roll');
  for (const agent of campaign.autonomousAgents) {
    assert.ok(roster.includes(agent.name), 'every autonomous citizen is on the roster: ' + agent.name);
  }
  for (const authority of AUDIENCE_AUTHORITIES) {
    if (authority.id === 'manus_velium') {
      assert.ok(!roster.includes(authority.speakerName), 'Markus Vellus is a hologram and stays off the roster');
    } else {
      assert.ok(roster.includes(authority.speakerName), 'authority on the roster: ' + authority.speakerName);
    }
  }
  assert.ok(roster.includes('Imperator Aurelian Prime'), 'even the Imperator can be brought to the dungeon');
  assert.ok(!roster.some((name) => /Markus/i.test(name)), 'no Markus alias sneaks into the roster');
  assert.equal(new Set(roster).size, roster.length, 'the roster has no duplicate names');
  assert.ok(!roster.includes(PROFILE.name), 'the sovereign is not on their own dungeon roster');
  assert.ok(!roster.includes('the family psychiatrist'), 'an unhired psychiatrist is not a person on the roster');
}],
  ['tortureDungeonRoster — the struck target is first and the old prisoners are still kept', () => {
  const base = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const withPrisoner = capturePrisoner(base, nation.id, 'siege');
  const prisonerName = withPrisoner.prisoners[0].name;
  const plain = tortureDungeonRoster(withPrisoner);
  assert.ok(plain.includes(prisonerName), 'the cells stay on the roster');

  const struck = tortureDungeonRoster(withPrisoner, 'Aurelia-VII');
  assert.equal(struck[0], 'Aurelia-VII', 'the struck target is preselected first');
  assert.equal(struck.filter((n) => n === 'Aurelia-VII').length, 1, 'and is not repeated');
  assert.ok(struck.includes(prisonerName));

  const stranger = tortureDungeonRoster(withPrisoner, '  Struck Stranger  ');
  assert.equal(stranger[0], 'Struck Stranger', 'a name outside every list is still first when struck');
}],
  ['tortureDungeonRoster — household, living filter, dedupe and legacy-save tolerance', () => {
  const synthetic = {
    autonomousAgents: [{ name: 'Citizen One' }, { name: 'Citizen Two' }, { name: 'Citizen One' }, { name: '   ' }],
    prisoners: [{ name: 'Prisoner One' }],
    dynasty: { heirs: [{ name: 'Heir One' }], spouseName: 'Consort One' },
    slaves: [{ name: 'Living Slave', health: 40 }, { name: 'Perished Slave', health: 0 }],
    familyPsychiatrist: { hired: true, quality: 1, cycles: 1 },
    pets: [{ name: 'Pet One' }],
  } as unknown as CampaignState;

  const roster = tortureDungeonRoster(synthetic, 'Struck Target');
  assert.deepEqual(roster.slice(0, 8), [
    'Struck Target', 'Prisoner One', 'Citizen One', 'Citizen Two', 'Heir One', 'Consort One', 'Living Slave', 'the family psychiatrist',
  ]);
  assert.ok(roster.includes('Imperator Aurelian Prime'));
  assert.ok(roster.includes('Pet One'), 'pets and beasts are offered too');
  assert.ok(!roster.includes('Perished Slave'), 'a slave with no health left is not offered');
  assert.equal(roster.filter((n) => n === 'Citizen One').length, 1, 'duplicate citizens are collapsed');
  assert.ok(roster.every((name) => name.length > 0 && name === name.trim()), 'no blank or padded names');

  const authorityNames = [...AUDIENCE_AUTHORITIES].filter((a) => a.id !== 'manus_velium').map((a) => a.speakerName);
  assert.deepEqual(tortureDungeonRoster(null), authorityNames, 'a missing campaign does not throw and still offers the authorities');
  assert.deepEqual(tortureDungeonRoster(undefined, 'Struck Target'), ['Struck Target', ...authorityNames]);
  assert.deepEqual(tortureDungeonRoster({ autonomousAgents: undefined, slaves: undefined } as unknown as CampaignState), authorityNames, 'legacy saves missing rosters still get the authorities');
}],
];



test('tortureDungeonRoster.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'tortureDungeonRoster.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
