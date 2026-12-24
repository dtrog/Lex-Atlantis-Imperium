// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  officePracticeView,
  performOfficePractice,
  previewChemistOutcome,
  previewEugenicistOutcome,
  type ChemistOutcomePreview,
  type EugenicistOutcomePreview,
  type OfficePracticeSubjectOption,
} from './officePractices';
import type {
  CampaignState,
  CharacterStats,
  Prisoner,
  PsychState,
  Slave,
} from './types';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const occurrences = (haystack: string, needle: string) => haystack.split(needle).length - 1;

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const baseStats = (overrides: Partial<CharacterStats> = {}): CharacterStats => ({
  might: 5,
  agility: 5,
  intellect: 5,
  charisma: 5,
  cunning: 5,
  resilience: 5,
  ...overrides,
});

const readyCampaign = (
  currentOfficeId: 'chemist' | 'eugenicist',
  overrides: Partial<CampaignState> = {}
): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  dinarii: 1000,
  energyStockpile: 100,
  currentOfficeId,
  officePractices: {},
  ...overrides,
});

const slave = (id: string, overrides: Partial<Slave> = {}): Slave => ({
  id,
  name: `Slave ${id}`,
  gender: 'male',
  origin: 'Captive',
  capturedCycle: 1,
  stats: baseStats(),
  working: false,
  health: 80,
  workRate: 40,
  rations: 'full',
  ...overrides,
});

const prisoner = (id: string, overrides: Partial<Prisoner> = {}): Prisoner => ({
  id,
  name: `Prisoner ${id}`,
  originNationId: 'n_test',
  originNationName: 'Test Nation',
  source: 'siege',
  capturedCycle: 1,
  infoValue: 20,
  broken: false,
  ...overrides,
});

interface ChemistRun {
  campaign: CampaignState;
  before: Slave;
  option: OfficePracticeSubjectOption;
  preview: ChemistOutcomePreview;
  result: ReturnType<typeof performOfficePractice>;
  after: Slave;
}

interface EugenicistRun {
  campaign: CampaignState;
  before: Slave;
  option: OfficePracticeSubjectOption;
  preview: EugenicistOutcomePreview;
  result: ReturnType<typeof performOfficePractice>;
  after: Slave;
}

function chemistRun(overrides: Partial<Slave> = {}, protocolId = 'fury'): ChemistRun {
  const before = slave('s1', overrides);
  const campaign = readyCampaign('chemist', { slaves: [before] });
  const option = officePracticeView(campaign, 'chemist').subjects.find((s) => s.id === 's1');
  assert.ok(option, 'the living Chemist slave is offered as a subject');
  const preview = previewChemistOutcome(option, protocolId);
  assert.ok(preview, `preview available for ${protocolId}`);
  const result = performOfficePractice(campaign, 'chemist', protocolId, 's1');
  assert.equal(result.ok, true, result.message);
  const after = (result.state.slaves ?? []).find((s) => s.id === 's1');
  assert.ok(after, 'the dosed slave remains on the roster');
  return { campaign, before, option, preview, result, after };
}

function eugenicistRun(overrides: Partial<Slave> = {}, protocolId = 'legion'): EugenicistRun {
  const before = slave('s1', overrides);
  const campaign = readyCampaign('eugenicist', { slaves: [before] });
  const option = officePracticeView(campaign, 'eugenicist').subjects.find((s) => s.id === 's1');
  assert.ok(option, 'the eligible Eugenicist slave is offered as a subject');
  const preview = previewEugenicistOutcome(option, protocolId);
  assert.ok(preview, `preview available for ${protocolId}`);
  const result = performOfficePractice(campaign, 'eugenicist', protocolId, 's1');
  assert.equal(result.ok, true, result.message);
  const after = (result.state.slaves ?? []).find((s) => s.id === 's1');
  assert.ok(after, 'the spliced slave remains on the roster');
  return { campaign, before, option, preview, result, after };
}

/**
 * The heart of the drift guard: every field the preview promises is compared
 * with the slave `performOfficePractice` actually produced.
 */
function assertChemistMatches(run: ChemistRun): void {
  const { preview, after, before, result } = run;
  assert.equal(after.psychState, preview.nextState, 'the condition matches the preview');
  assert.equal(after.lastDraught, preview.strain, 'the draught marker matches the preview');
  assert.equal(after.chemistDoses, preview.dosesAfter, 'the dose counter matches the preview');
  assert.equal(after.health, preview.healthAfter, 'health matches the preview');
  assert.equal(after.geneticTier, before.geneticTier, 'the Chemist never touches the splice tier');
  assert.equal(
    result.message.includes(preview.strain),
    true,
    'the real message names the previewed draught'
  );
  for (const change of preview.statChanges) {
    assert.equal(preview.statsBefore[change.stat], change.from);
    assert.equal(preview.statsAfter[change.stat], change.to);
    assert.equal((after.stats as CharacterStats)[change.stat], change.to);
  }
  if (preview.capped) {
    assert.equal(preview.statChanges.length, 0, 'no stat changes on a capped dose');
    assert.deepEqual(preview.statsAfter, preview.statsBefore, 'capped preview shows fixed stats');
    assert.deepEqual(after.stats, preview.statsAfter, 'the real capped dose keeps the sanitized stat block');
  } else {
    assert.deepEqual(after.stats, preview.statsAfter, 'the stat block matches the preview');
  }
}

function assertEugenicistMatches(run: EugenicistRun): void {
  const { preview, after, before } = run;
  assert.equal(after.psychState, preview.nextState, 'the condition matches the preview');
  assert.equal(after.experimentalStrain, preview.strain, 'the strain marker matches the preview');
  assert.equal(after.geneticTier, preview.tierAfter, 'the splice tier matches the preview');
  assert.equal(after.health, preview.healthAfter, 'health matches the preview');
  assert.deepEqual(after.stats, preview.statsAfter, 'the stat block matches the preview');
  for (const change of preview.statChanges) {
    assert.equal(preview.statsBefore[change.stat], change.from);
    assert.equal(preview.statsAfter[change.stat], change.to);
    assert.equal((after.stats as CharacterStats)[change.stat], change.to);
  }
  assert.equal(before.chemistDoses, undefined, 'the Eugenicist never writes a Chemist dose');
  assert.equal(after.chemistDoses, undefined, 'the spliced slave carries no Chemist dose');
}

const CHEMIST_PROTOCOLS = ['fury', 'serenity', 'clarity'] as const;
const EUGENICIST_PROTOCOLS = ['legion', 'venator', 'oracle'] as const;

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 38 — Chemist preview matches performOfficePractice for every protocol, dose and clamp edge', () => {
  const statBlocks: Array<Partial<CharacterStats>> = [
    {},
    { might: 12, agility: 12, intellect: 12, charisma: 12, cunning: 12, resilience: 12 },
    { might: 1, agility: 1, intellect: 1, charisma: 1, cunning: 1, resilience: 1 },
    { might: 12, agility: 2, intellect: 11, charisma: 7, cunning: 3, resilience: 12 },
  ];
  for (const protocolId of CHEMIST_PROTOCOLS) {
    for (const doses of [0, 1, 2]) {
      for (const health of [80, 3, 100, 150]) {
        for (const statOverrides of statBlocks) {
          const run = chemistRun(
            {
              health,
              chemistDoses: doses,
              stats: baseStats(statOverrides),
              psychState: 'devout',
            },
            protocolId
          );
          assertChemistMatches(run);
          assert.equal(run.preview.protocolId, protocolId);
          assert.equal(run.preview.capped, doses >= 2, 'only the third+ dose is capped');
          assert.equal(run.preview.dosesBefore, doses);
          assert.equal(run.preview.dosesAfter, Math.min(2, doses + 1));
          assert.equal(run.option.chemistDoses, doses, 'the subject metadata feeds the preview');
        }
      }
    }
  }
}],
  ['Wave 38 — Chemist preview spells out the exact first/second dose numbers, cap and health clamps', () => {
  // First dose: Fury quickens might and costs health.
  const fury = chemistRun({ stats: baseStats(), health: 80, chemistDoses: 0 }, 'fury');
  assert.deepEqual(fury.preview.statChanges, [{ stat: 'might', from: 5, to: 7 }]);
  assert.equal(fury.preview.nextState, 'feral');
  assert.equal(fury.preview.strain, 'Fury Tincture');
  assert.equal(fury.preview.healthBefore, 80);
  assert.equal(fury.preview.healthAfter, 74);
  assert.equal(fury.preview.healthDelta, -6);
  assert.equal(fury.preview.capped, false);
  assert.equal(fury.after.stats?.might, 7);

  // Serenity: resilience +2, health +8.
  const serenity = chemistRun({ stats: baseStats(), health: 80, chemistDoses: 0 }, 'serenity');
  assert.deepEqual(serenity.preview.statChanges, [{ stat: 'resilience', from: 5, to: 7 }]);
  assert.equal(serenity.preview.nextState, 'serene');
  assert.equal(serenity.preview.healthBefore, 80);
  assert.equal(serenity.preview.healthAfter, 88);
  assert.equal(serenity.preview.healthDelta, 8);
  assert.equal(serenity.after.stats?.resilience, 7);

  // Clarity: intellect +2, agility +2, health untouched.
  const clarity = chemistRun({ stats: baseStats(), health: 80, chemistDoses: 0 }, 'clarity');
  assert.deepEqual(clarity.preview.statChanges, [
    { stat: 'intellect', from: 5, to: 7 },
    { stat: 'agility', from: 5, to: 7 },
  ]);
  assert.equal(clarity.preview.nextState, 'lucid');
  assert.equal(clarity.preview.healthBefore, 80);
  assert.equal(clarity.preview.healthAfter, 80);
  assert.equal(clarity.preview.healthDelta, 0);
  assert.equal(clarity.after.stats?.intellect, 7);
  assert.equal(clarity.after.stats?.agility, 7);

  // Second dose still quickens and clamps health at 1 / 100.
  const second = chemistRun({ stats: baseStats(), health: 3, chemistDoses: 1 }, 'fury');
  assert.equal(second.preview.dosesBefore, 1);
  assert.equal(second.preview.dosesAfter, 2);
  assert.equal(second.preview.capped, false);
  assert.deepEqual(second.preview.statChanges, [{ stat: 'might', from: 5, to: 7 }]);
  assert.equal(second.preview.healthAfter, 1, 'fury health clamps at 1');
  assert.equal(second.after.health, 1);
  const healed = chemistRun({ stats: baseStats(), health: 98, chemistDoses: 1 }, 'serenity');
  assert.equal(healed.preview.healthAfter, 100, 'serenity health clamps at 100');
  assert.equal(healed.after.health, 100);

  // Third+ dose: stats and health are fixed; only the condition shifts.
  for (const [protocolId, state] of [
    ['fury', 'feral'],
    ['serenity', 'serene'],
    ['clarity', 'lucid'],
  ] as const) {
    const capped = chemistRun({ stats: baseStats(), health: 60, chemistDoses: 2 }, protocolId);
    assert.equal(capped.preview.capped, true);
    assert.deepEqual(capped.preview.statChanges, []);
    assert.deepEqual(capped.preview.statsAfter, capped.preview.statsBefore);
    assert.equal(capped.preview.healthBefore, 60);
    assert.equal(capped.preview.healthAfter, 60);
    assert.equal(capped.preview.healthDelta, 0);
    assert.equal(capped.preview.nextState, state);
    assert.equal(capped.preview.dosesAfter, 2);
    assert.deepEqual(capped.after.stats, baseStats());
    assert.equal(capped.after.health, 60);
    assert.equal(capped.after.psychState, state);
    assert.ok(capped.result.message.includes('The attributes are set; the draught only shifts the arena condition now.'));
  }
  // A corrupt over-cap health is still normalized to 100 even when capped.
  const overHealth = chemistRun({ stats: baseStats(), health: 150, chemistDoses: 2 }, 'serenity');
  assert.equal(overHealth.preview.healthBefore, 150);
  assert.equal(overHealth.preview.healthAfter, 100);
  assert.equal(overHealth.after.health, 100);
}],
  ['Wave 38 — Chemist preview clamps stats at 12 and sanitizes corrupt metadata', () => {
  // A stat already at 12 stays 12; the other protocol stats still rise.
  const atCap = chemistRun(
    { stats: baseStats({ might: 12, resilience: 11 }), health: 80, chemistDoses: 0 },
    'fury'
  );
  assert.deepEqual(atCap.preview.statChanges, [{ stat: 'might', from: 12, to: 12 }]);
  assert.equal(atCap.preview.statsAfter.might, 12);
  assert.equal(atCap.preview.statsBefore.resilience, 11);
  assert.equal(atCap.after.stats?.might, 12);

  const corruptStats = {
    might: 99,
    agility: -5,
    intellect: Number.NaN,
    charisma: 6,
    cunning: 6,
    resilience: 12,
  } as CharacterStats;
  const corrupt = chemistRun({ stats: corruptStats, health: 80, chemistDoses: 0 }, 'clarity');
  assert.equal(corrupt.preview.statsBefore.might, 12);
  assert.equal(corrupt.preview.statsBefore.agility, 1);
  assert.equal(corrupt.preview.statsBefore.intellect, 6, 'a non-finite stat falls back to 6');
  assert.deepEqual(corrupt.preview.statChanges, [
    { stat: 'intellect', from: 6, to: 8 },
    { stat: 'agility', from: 1, to: 3 },
  ]);
  assert.equal(corrupt.after.stats?.might, 12);
  assert.equal(corrupt.after.stats?.agility, 3);
  assert.equal(corrupt.after.stats?.intellect, 8);
  assert.equal(corrupt.after.stats?.resilience, 12);

  // Corrupt/fractional dose counters clamp and floor exactly like the real practice.
  const overDose = chemistRun({ health: 80, chemistDoses: 99 }, 'fury');
  assert.equal(overDose.preview.dosesBefore, 2);
  assert.equal(overDose.preview.capped, true);
  assert.equal(overDose.after.chemistDoses, 2);
  assert.equal(overDose.after.stats?.might, 5);
  const underDose = chemistRun({ health: 80, chemistDoses: -4 }, 'fury');
  assert.equal(underDose.preview.dosesBefore, 0);
  assert.equal(underDose.preview.capped, false);
  assert.equal(underDose.preview.dosesAfter, 1);
  assert.equal(underDose.after.chemistDoses, 1);
  const fracDose = chemistRun({ health: 80, chemistDoses: 1.9 }, 'fury');
  assert.equal(fracDose.preview.dosesBefore, 1);
  assert.equal(fracDose.preview.dosesAfter, 2);
  assert.equal(fracDose.preview.capped, false);
  assert.equal(fracDose.after.chemistDoses, 2);
  const nanDose = chemistRun({ health: 80, chemistDoses: Number.NaN }, 'fury');
  assert.equal(nanDose.preview.dosesBefore, 0);

  // Missing/unknown inputs refuse a preview instead of throwing.
  assert.equal(previewChemistOutcome(undefined, 'fury'), null);
  assert.equal(previewChemistOutcome({ health: 80, stats: baseStats() }, 'legion'), null);
  assert.equal(previewChemistOutcome({ health: 80, stats: baseStats() }, ''), null);
  assert.equal(previewChemistOutcome({ health: Number.NaN, stats: baseStats() }, 'fury'), null);
  assert.equal(previewChemistOutcome({ health: Number.POSITIVE_INFINITY, stats: baseStats() }, 'fury'), null);
  assert.equal(previewChemistOutcome({ stats: baseStats() }, 'fury'), null);
  // A subject with health but no stats sanitizes to the safe 6s baseline.
  const noStats = previewChemistOutcome({ health: 80 }, 'clarity');
  assert.ok(noStats);
  assert.deepEqual(noStats.statsBefore, baseStats({ might: 6, agility: 6, intellect: 6, charisma: 6, cunning: 6, resilience: 6 }));
  assert.deepEqual(noStats.statChanges, [
    { stat: 'intellect', from: 6, to: 8 },
    { stat: 'agility', from: 6, to: 8 },
  ]);
}],
  ['Wave 38 — Chemist war captives stay condition-only and deliberately get no preview', () => {
  for (const protocolId of CHEMIST_PROTOCOLS) {
    const captive = prisoner('p1', { psychState: 'steady' });
    const bystander = slave('s1', { health: 80, chemistDoses: 0 });
    const campaign = readyCampaign('chemist', { slaves: [bystander], prisoners: [captive] });
    const view = officePracticeView(campaign, 'chemist');
    const option = view.subjects.find((s) => s.id === 'p1');
    assert.ok(option, 'the war captive is offered to the Chemist');
    assert.equal(option.health, undefined);
    assert.equal(option.stats, undefined);
    assert.equal(option.chemistDoses, undefined);
    assert.equal(option.psychState, undefined);
    assert.equal(previewChemistOutcome(option, protocolId), null, 'no numeric preview without metadata');

    const result = performOfficePractice(campaign, 'chemist', protocolId, 'p1');
    assert.equal(result.ok, true, result.message);
    const after = (result.state.prisoners ?? []).find((p) => p.id === 'p1');
    assert.ok(after);
    assert.equal(after.psychState, protocolId === 'fury' ? 'feral' : protocolId === 'serenity' ? 'serene' : 'lucid');
    assert.equal('chemistDoses' in after, false, 'prisoners never gain a dose counter');
    assert.equal('lastDraught' in after, false, 'prisoners never gain a draught marker');
    assert.equal('health' in after, false, 'prisoners never gain health');
    assert.deepEqual(result.state.slaves, [bystander], 'the Chemist does not touch another slave');
    assert.ok(result.message.includes('The captive will carry it onto the sand.'));
  }
}],
  ['Wave 38 — Eugenicist preview matches performOfficePractice for every protocol, tier and clamp edge', () => {
  const statBlocks: Array<Partial<CharacterStats>> = [
    {},
    { might: 12, agility: 12, intellect: 12, charisma: 12, cunning: 12, resilience: 12 },
    { might: 1, agility: 1, intellect: 1, charisma: 1, cunning: 1, resilience: 1 },
    { might: 12, agility: 2, intellect: 11, charisma: 7, cunning: 3, resilience: 12 },
  ];
  for (const protocolId of EUGENICIST_PROTOCOLS) {
    for (const tier of [0, 1, 2]) {
      for (const health of [80, 5, 100]) {
        for (const statOverrides of statBlocks) {
          const run = eugenicistRun(
            {
              health,
              geneticTier: tier,
              stats: baseStats(statOverrides),
              psychState: 'feral',
            },
            protocolId
          );
          assertEugenicistMatches(run);
          assert.equal(run.preview.protocolId, protocolId);
          assert.equal(run.preview.tierBefore, tier, 'the subject metadata feeds the preview');
          assert.equal(run.preview.tierAfter, Math.min(3, tier + 1));
          assert.equal(run.option.geneticTier, tier);
        }
      }
    }
  }
}],
  ['Wave 38 — Eugenicist preview spells out exact tier, stat, health and condition results', () => {
  // Tier 0, baseline 5s, health 80.
  const legion = eugenicistRun({ stats: baseStats(), health: 80, geneticTier: 0 }, 'legion');
  assert.deepEqual(legion.preview.statChanges, [
    { stat: 'might', from: 5, to: 8 },
    { stat: 'resilience', from: 5, to: 8 },
  ]);
  assert.equal(legion.preview.healthBefore, 80);
  assert.equal(legion.preview.healthAfter, 70);
  assert.equal(legion.preview.tierBefore, 0);
  assert.equal(legion.preview.tierAfter, 1);
  assert.equal(legion.preview.nextState, 'steady');
  assert.equal(legion.preview.strain, 'Legion Strain');
  assert.equal(legion.after.geneticTier, 1);
  assert.equal(legion.after.experimentalStrain, 'Legion Strain');

  const venator = eugenicistRun({ stats: baseStats(), health: 80, geneticTier: 0 }, 'venator');
  assert.deepEqual(venator.preview.statChanges, [
    { stat: 'agility', from: 5, to: 9 },
    { stat: 'might', from: 5, to: 7 },
  ]);
  assert.equal(venator.preview.healthAfter, 72);
  assert.equal(venator.preview.tierAfter, 1);
  assert.equal(venator.preview.nextState, 'steady');
  assert.equal(venator.preview.strain, 'Venator Strain');

  const oracle = eugenicistRun({ stats: baseStats(), health: 80, geneticTier: 0, psychState: 'feral' }, 'oracle');
  assert.deepEqual(oracle.preview.statChanges, [
    { stat: 'intellect', from: 5, to: 9 },
    { stat: 'resilience', from: 5, to: 8 },
  ]);
  assert.equal(oracle.preview.healthAfter, 74);
  assert.equal(oracle.preview.tierAfter, 1);
  assert.equal(oracle.preview.nextState, 'lucid');
  assert.equal(oracle.preview.strain, 'Oracle Strain');
  assert.equal(oracle.after.psychState, 'lucid');

  // A tier 2 splice reaches tier 3; the non-Oracle splice steadies a Feral slave.
  const top = eugenicistRun({ stats: baseStats(), health: 80, geneticTier: 2, psychState: 'feral' }, 'legion');
  assert.equal(top.preview.tierBefore, 2);
  assert.equal(top.preview.tierAfter, 3);
  assert.equal(top.preview.nextState, 'steady');
  assert.equal(top.after.geneticTier, 3);
  assert.equal(top.after.psychState, 'steady');
  assert.ok(top.result.message.includes('splice tier 3/3'));
  assert.ok(top.result.message.includes('Eligible for the Ludi Monstrorum.'));

  // Health floors at 1 and caps at 100.
  const low = eugenicistRun({ stats: baseStats(), health: 5, geneticTier: 0 }, 'legion');
  assert.equal(low.preview.healthBefore, 5);
  assert.equal(low.preview.healthAfter, 1, 'splice health clamps at 1');
  assert.equal(low.after.health, 1);
  const floorOracle = eugenicistRun({ stats: baseStats(), health: 1, geneticTier: 0 }, 'oracle');
  assert.equal(floorOracle.preview.healthAfter, 1);
  const full = eugenicistRun({ stats: baseStats(), health: 100, geneticTier: 0 }, 'oracle');
  assert.equal(full.preview.healthAfter, 94);

  // Stats at 12 stay at 12 (visible clamp), low stats still only move by the protocol bump.
  const capped = eugenicistRun(
    { stats: baseStats({ might: 12, resilience: 12 }), health: 80, geneticTier: 0 },
    'legion'
  );
  assert.deepEqual(capped.preview.statChanges, [
    { stat: 'might', from: 12, to: 12 },
    { stat: 'resilience', from: 12, to: 12 },
  ]);
  assert.deepEqual(capped.after.stats, baseStats({ might: 12, resilience: 12 }));
  const fromOne = eugenicistRun(
    { stats: baseStats({ might: 1, resilience: 1 }), health: 80, geneticTier: 0 },
    'legion'
  );
  assert.deepEqual(fromOne.preview.statChanges, [
    { stat: 'might', from: 1, to: 4 },
    { stat: 'resilience', from: 1, to: 4 },
  ]);
}],
  ['Wave 38 — Eugenicist preview sanitizes corrupt stats/tier and handles the tier-3 cap', () => {
  const corruptStats = {
    might: 99,
    agility: -5,
    intellect: Number.NaN,
    charisma: 6,
    cunning: 6,
    resilience: 12,
  } as CharacterStats;
  const corrupt = eugenicistRun({ stats: corruptStats, health: 80, geneticTier: 0 }, 'venator');
  assert.equal(corrupt.preview.statsBefore.might, 12);
  assert.equal(corrupt.preview.statsBefore.agility, 1);
  assert.equal(corrupt.preview.statsBefore.intellect, 6, 'a non-finite stat falls back to 6');
  assert.deepEqual(corrupt.preview.statChanges, [
    { stat: 'agility', from: 1, to: 5 },
    { stat: 'might', from: 12, to: 12 },
  ]);
  assert.equal(corrupt.after.stats?.intellect, 6);
  assert.equal(corrupt.after.stats?.agility, 5);

  // Fractional/corrupt eligible tiers floor and clamp like the real practice.
  const fracTier = eugenicistRun({ stats: baseStats(), health: 80, geneticTier: 2.9 }, 'oracle');
  assert.equal(fracTier.preview.tierBefore, 2);
  assert.equal(fracTier.preview.tierAfter, 3);
  assert.equal(fracTier.after.geneticTier, 3);
  const negativeTier = eugenicistRun({ stats: baseStats(), health: 80, geneticTier: -4 }, 'legion');
  assert.equal(negativeTier.preview.tierBefore, 0);
  assert.equal(negativeTier.preview.tierAfter, 1);
  assert.equal(negativeTier.after.geneticTier, 1);
  const nanTier = eugenicistRun({ stats: baseStats(), health: 80, geneticTier: Number.NaN }, 'legion');
  assert.equal(nanTier.preview.tierBefore, 0);
  assert.equal(nanTier.preview.tierAfter, 1);
  assert.equal(nanTier.after.geneticTier, 1);

  // Tier 3 subjects are filtered out of the real practice, but the helper
  // still models the cap: a splice never pushes a tier above 3.
  const tierThree = previewEugenicistOutcome(
    { stats: baseStats(), health: 80, geneticTier: 3 },
    'legion'
  );
  assert.ok(tierThree);
  assert.equal(tierThree.tierBefore, 3);
  assert.equal(tierThree.tierAfter, 3);
  assert.ok(tierThree.statChanges.some((c) => c.stat === 'might' && c.to === 8));
  const maxed = previewEugenicistOutcome(
    { stats: baseStats(), health: 80, geneticTier: 99 },
    'legion'
  );
  assert.ok(maxed);
  assert.equal(maxed.tierBefore, 3);
  assert.equal(maxed.tierAfter, 3);
  const maxedCampaign = readyCampaign('eugenicist', {
    slaves: [slave('t3', { health: 80, geneticTier: 3 })],
  });
  assert.equal(
    officePracticeView(maxedCampaign, 'eugenicist').subjects.some((s) => s.id === 't3'),
    false,
    'tier 3 slaves stay ineligible, so the practiced next tier is always ≤ 3'
  );

  // Missing/unknown inputs refuse a preview instead of throwing.
  assert.equal(previewEugenicistOutcome(undefined, 'legion'), null);
  assert.equal(previewEugenicistOutcome({ health: 80, stats: baseStats() }, 'fury'), null);
  assert.equal(previewEugenicistOutcome({ health: 80, stats: baseStats() }, ''), null);
  assert.equal(previewEugenicistOutcome({ health: Number.NaN, stats: baseStats() }, 'legion'), null);
  assert.equal(previewEugenicistOutcome({ health: Number.POSITIVE_INFINITY, stats: baseStats() }, 'legion'), null);
  assert.equal(previewEugenicistOutcome({ stats: baseStats() }, 'legion'), null);
  // Health present without stats sanitizes to the safe 6s baseline.
  const noStats = previewEugenicistOutcome({ health: 80, geneticTier: 0 }, 'legion');
  assert.ok(noStats);
  assert.deepEqual(noStats.statsBefore, baseStats({ might: 6, agility: 6, intellect: 6, charisma: 6, cunning: 6, resilience: 6 }));
  assert.deepEqual(noStats.statChanges, [
    { stat: 'might', from: 6, to: 9 },
    { stat: 'resilience', from: 6, to: 9 },
  ]);
}],
  ['Wave 38 — preview helpers are pure and never mutate their subject input', () => {
  const subject: OfficePracticeSubjectOption = {
    id: 's1',
    name: 'Slave s1',
    detail: 'Health 80 · Steady — no arena effect · Dose 1/2',
    stats: baseStats(),
    health: 80,
    geneticTier: 1,
    chemistDoses: 1,
    psychState: 'steady',
  };
  const snapshot = JSON.stringify(subject);
  for (const protocolId of CHEMIST_PROTOCOLS) {
    const preview = previewChemistOutcome(subject, protocolId);
    assert.ok(preview);
    preview.statsBefore.might = 0;
    preview.statsAfter.agility = 0;
  }
  const subject2 = JSON.parse(snapshot) as OfficePracticeSubjectOption;
  for (const protocolId of EUGENICIST_PROTOCOLS) {
    const preview = previewEugenicistOutcome(subject2, protocolId);
    assert.ok(preview);
    preview.statsBefore.might = 0;
    preview.statsAfter.agility = 0;
  }
  assert.equal(JSON.stringify(subject), snapshot, 'Chemist previews never mutate the subject');
  assert.equal(JSON.stringify(subject2), snapshot, 'Eugenicist previews never mutate the subject');
}],
  ['Wave 38 — the real Chemist/Eugenicist branch runs through the preview helpers (source pins)', async () => {
  const engine = await read('src/game/officePractices.ts');
  for (const token of [
    'export function previewChemistOutcome(',
    'export function previewEugenicistOutcome(',
    'export interface ChemistOutcomePreview {',
    'export interface EugenicistOutcomePreview {',
    'const CHEMIST_EFFECTS: Record<string, ChemistEffectDef> = {',
    'const EUGENICIST_EFFECTS: Record<string, EugenicistEffectDef> = {',
    'const outcome = previewChemistOutcome(slave, protocolId);',
    'const outcome = previewEugenicistOutcome(slave, protocolId);',
    'stats: outcome.statsAfter,',
    'health: outcome.healthAfter,',
    'psychState: outcome.nextState,',
    'lastDraught: outcome.strain,',
    'chemistDoses: outcome.dosesAfter,',
    'geneticTier: outcome.tierAfter,',
    'experimentalStrain: outcome.strain,',
  ]) {
    assert.ok(engine.includes(token), `officePractices.ts must contain ${JSON.stringify(token)}`);
  }
  // The preview tables own the protocol constants, not a second copy in spliceOrDose.
  assert.equal(
    occurrences(engine, 'const bumps: Partial<Record<keyof CharacterStats, number>>'),
    0,
    'spliceOrDose no longer keeps its own protocol bump table'
  );
  assert.equal(
    occurrences(engine, 'const healthLoss = protocolId ==='),
    0,
    'spliceOrDose no longer keeps its own protocol health-loss table'
  );
}],
  ['Wave 38 — OfficePracticesPanel pins both outcome previews, their guards and their placement', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');

  for (const token of [
    'previewChemistOutcome,',
    'previewEugenicistOutcome,',
    'type ChemistOutcomePreview,',
    'type EugenicistOutcomePreview,',
    'type PracticeStatChange,',
    'function statChangeCopy(changes: PracticeStatChange[]): string {',
    'function chemistOutcomeCopy(outcome: ChemistOutcomePreview): string {',
    'function eugenicistOutcomeCopy(outcome: EugenicistOutcomePreview): string {',
    'stats fixed · only the condition shifts',
    'Chemist outcome preview · Dose {chemistOutcomes[0].dosesBefore}/2',
    'Eugenicist outcome preview',
    'tier ${outcome.tierBefore}/3→${outcome.tierAfter}/3',
    'health ${outcome.healthBefore}→${outcome.healthAfter}',
    'const chemistOutcomes =',
    'const eugenicistOutcomes =',
    "view.id === 'chemist' && showLedger",
    "view.id === 'eugenicist' && showLedger",
    '.map((protocol) => previewChemistOutcome(selectedSubject, protocol.id))',
    '.map((protocol) => previewEugenicistOutcome(selectedSubject, protocol.id))',
    "data-testid=\"office-chemist-outcome-preview\"",
    "data-testid=\"office-eugenicist-outcome-preview\"",
    "{view.id === 'chemist' && chemistOutcomes.length > 0 && (",
    "{view.id === 'eugenicist' && eugenicistOutcomes.length > 0 && (",
    '{chemistOutcomes.map((outcome) => (',
    '{eugenicistOutcomes.map((outcome) => (',
  ]) {
    assert.ok(panel.includes(token), `OfficePracticesPanel.tsx must contain ${JSON.stringify(token)}`);
  }

  // Only these two offices get an outcome preview; each helper is called once.
  assert.equal(occurrences(panel, 'office-chemist-outcome-preview'), 1);
  assert.equal(occurrences(panel, 'office-eugenicist-outcome-preview'), 1);
  assert.equal(occurrences(panel, 'outcome-preview'), 2, 'no other office gains an outcome preview');
  assert.equal(occurrences(panel, 'previewChemistOutcome('), 1, 'only the Chemist card calls the Chemist preview');
  assert.equal(occurrences(panel, 'previewEugenicistOutcome('), 1, 'only the Eugenicist card calls the Eugenicist preview');

  // The preview strips sit inside the hidden office body, after the subject
  // ledger and before the existing previews and the protocol grid.
  const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
  const bodyEnd = panel.indexOf('</article>', bodyStart);
  const body = panel.slice(bodyStart, bodyEnd);
  const ledgerInBody = body.indexOf('office-subject-ledger-${view.id}');
  const chemPreview = body.indexOf('office-chemist-outcome-preview');
  const eugPreview = body.indexOf('office-eugenicist-outcome-preview');
  const psychPreview = body.indexOf('office-psych-arena-preview');
  const executionerPreview = body.indexOf('office-executioner-preview');
  const protocolGrid = body.indexOf('office-practice-${view.id}-${protocol.id}');
  assert.ok(body.slice(0, 120).includes('hidden={!open}'), 'the body still carries hidden={!open}');
  assert.ok(ledgerInBody > 0, 'the subject ledger is still inside the body');
  assert.ok(chemPreview > ledgerInBody, 'the Chemist preview follows the subject ledger');
  assert.ok(eugPreview > ledgerInBody, 'the Eugenicist preview follows the subject ledger');
  assert.ok(chemPreview < psychPreview, 'the Chemist preview precedes the Psychiatrist preview');
  assert.ok(eugPreview < psychPreview, 'the Eugenicist preview precedes the Psychiatrist preview');
  assert.ok(chemPreview < protocolGrid && eugPreview < protocolGrid, 'both previews precede the protocol grid');
  assert.ok(executionerPreview > chemPreview && executionerPreview > eugPreview);
  assert.ok(chemPreview < eugPreview, 'Chemist preview comes before the Eugenicist preview');

  // The existing ledger, Psychiatrist/Executioner previews, pips and testids survive.
  for (const token of [
    'function hasSubjectLedger(subject: OfficePracticeSubjectOption | undefined): boolean {',
    'data-testid={`office-subject-ledger-${view.id}`}',
    'data-testid="office-psych-arena-preview"',
    'data-testid="office-executioner-preview"',
    'data-testid="office-aether-pips"',
    'data-testid={`office-practice-${view.id}-${protocol.id}`}',
  ]) {
    assert.ok(panel.includes(token), `existing OfficePracticesPanel markup must survive (${JSON.stringify(token)})`);
  }
}],
];










test('wave38OutcomePreview.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave38OutcomePreview.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
