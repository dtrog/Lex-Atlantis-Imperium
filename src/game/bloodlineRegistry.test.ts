// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { isHeirFit } from './eugenicsEngine';
import { phrenologyGrade } from './eugenicsGeneticsEngine';
import {
  BLOODLINE_HEIR_CAP,
  BLOODLINE_LINE_CAP,
  BLOODLINE_STOCK_CAP,
  buildBloodlineRegistry,
  bloodlineLedgerBlurb,
  bloodlineLedgerLines,
  bloodlineLedgerStatsLine,
  isEugenicsRemains,
  type BloodlineRegistry,
} from './bloodlineRegistry';
import { createInitialCampaign } from './strategyEngine';
import type {
  CampaignState,
  CharacterStats,
  DynastyHeir,
  EugenicsPolicy,
  RemainsRecord,
  Slave,
  TraitId,
} from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const SIX = { might: 6, agility: 6, intellect: 6, charisma: 6, cunning: 6, resilience: 6 };

const mkHeir = (over: Partial<DynastyHeir> & Pick<DynastyHeir, 'id' | 'name'>): DynastyHeir => ({
  gender: 'male',
  stats: { ...SIX } as CharacterStats,
  generation: 2,
  bornCycle: 1,
  ageCycles: 2,
  parentSpouseName: 'Lady Valeria',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Jurisprudence',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 10,
  politicalStance: 'Civic Reform',
  autonomyMood: 'Devoted',
  willingToJoinMission: false,
  ...over,
});

const mkSlave = (over: Partial<Slave> & Pick<Slave, 'id' | 'name'>): Slave => ({
  gender: 'male',
  origin: 'Europan Regulatory Directorate',
  capturedCycle: 1,
  stats: { ...SIX } as CharacterStats,
  working: false,
  health: 80,
  workRate: 40,
  rations: 'full',
  ...over,
});

const mkPolicy = (over: Partial<EugenicsPolicy> = {}): EugenicsPolicy => ({
  active: true,
  approvedTraits: [],
  rejectedTraits: [],
  ...over,
});

const mkRemains = (id: string, cause: string): RemainsRecord => ({
  id,
  name: `The dead ${id}`,
  kind: 'heir',
  cause,
  cycle: 2,
  location: 'the domus',
});

const withState = (over: Partial<CampaignState>): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  ...over,
});

const lineTexts = (registry: BloodlineRegistry) =>
  bloodlineLedgerLines(registry).map((line) => line.text);

function assertLedgerShape(registry: BloodlineRegistry) {
  assert.ok(registry.heirs.length <= BLOODLINE_HEIR_CAP, 'heirs capped at three');
  assert.ok(registry.stock.length <= BLOODLINE_STOCK_CAP, 'stock capped at two');
  assert.ok(registry.upkeep === 3, 'upkeep is the 3-Aether gene-vat draw');
  assert.equal(registry.heated, registry.standard.active, 'heated mirrors the active standard');
  const lines = bloodlineLedgerLines(registry);
  assert.ok(lines.length <= BLOODLINE_LINE_CAP, `dossier lines capped at ${BLOODLINE_LINE_CAP}`);
  assert.equal(lines[0].kind, 'standard', 'first line is the trait standard');
  assert.equal(lines[lines.length - 1].kind, 'vats', 'last line is the vats/roll line');
  for (const line of lines) assert.ok(line.text.trim().length > 0, 'no blank ledger line');
  return lines;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['an empty campaign yields a cold, neutral registry and neutral dossier copy', () => {
  const camp = createInitialCampaign(PROFILE);
  const reg = buildBloodlineRegistry(camp);

  assert.equal(reg.house, 'Domus Corvus');
  assert.equal(reg.generation, 1);
  assert.deepEqual(reg.standard, {
    active: false,
    approved: [],
    rejected: [],
    approvedTraitIds: [],
    rejectedTraitIds: [],
  });
  assert.deepEqual(reg.heirs, []);
  assert.deepEqual(reg.stock, []);
  assert.equal(reg.heirTotal, 0);
  assert.equal(reg.stockTotal, 0);
  assert.equal(reg.struckCount, 0);
  assert.equal(reg.heated, false);
  assert.equal(reg.upkeep, 3);

  const lines = assertLedgerShape(reg);
  assert.equal(lines.length, 4);
  assert.equal(lines[0].text, 'Trait Standard — ABOLISHED (+12 Ethical)');
  assert.equal(lines[1].text, 'No heirs are written in the bloodline roll.');
  assert.equal(lines[2].text, 'No stock stands in the gene-vats.');
  assert.equal(lines[3].text, 'Vats cold · 0 Aether/cycle · 0 struck from the roll');
  assert.ok(!lines.some((line) => /UNFIT|FIT/.test(line.text)), 'no verdicts are invented');

  assert.match(bloodlineLedgerBlurb(reg), /trait standard/i);
  assert.match(bloodlineLedgerBlurb(reg), /phrenology/i);
  assert.match(bloodlineLedgerBlurb(reg), /gene-vat/i);
  assert.match(bloodlineLedgerStatsLine(reg), /Trait Standard ABOLISHED/);
  assert.match(bloodlineLedgerStatsLine(reg), /Vats cold/);
}],
  ['approved-empty lets every heir fit; a listed approved trait selects who fits', () => {
  const heirs = [
    mkHeir({ id: 'h1', name: 'Aulus Vellus', inheritedTraitIds: ['iron_blooded' as TraitId] }),
    mkHeir({ id: 'h2', name: 'Livia Vellus', inheritedTraitIds: ['silver_tongued' as TraitId] }),
    mkHeir({ id: 'h3', name: 'Drusus Vellus', inheritedTraitIds: [] }),
  ];

  const approvedEmpty = mkPolicy({ approvedTraits: [], rejectedTraits: [] });
  const regEmpty = buildBloodlineRegistry(withState({ eugenicsPolicy: approvedEmpty, dynasty: { ...createInitialCampaign(PROFILE).dynasty, heirs } }));
  assert.equal(regEmpty.standard.active, true);
  assert.equal(regEmpty.heated, true);
  assert.deepEqual(regEmpty.standard.approved, []);
  assert.deepEqual(regEmpty.standard.rejected, []);
  for (const heir of heirs) {
    assert.equal(isHeirFit(heir, approvedEmpty), true);
  }
  assert.deepEqual(regEmpty.heirs.map((heir) => heir.fit), [true, true, true]);
  assert.match(lineTexts(regEmpty)[0], /^Trait Standard — ACTIVE · no approved or rejected traits set$/);

  const approvedListed = mkPolicy({ approvedTraits: ['iron_blooded' as TraitId], rejectedTraits: [] });
  const regListed = buildBloodlineRegistry(withState({ eugenicsPolicy: approvedListed, dynasty: { ...createInitialCampaign(PROFILE).dynasty, heirs } }));
  assert.deepEqual(regListed.standard.approved, ['Iron-Blooded']);
  assert.deepEqual(regListed.standard.rejected, []);
  assert.equal(regListed.heated, true);
  for (const heir of heirs) {
    const row = regListed.heirs.find((entry) => entry.id === heir.id)!;
    assert.equal(row.fit, isHeirFit(heir, approvedListed), `engine parity for ${heir.name}`);
  }
  assert.equal(regListed.heirs.find((entry) => entry.id === 'h1')!.fit, true);
  assert.equal(regListed.heirs.find((entry) => entry.id === 'h2')!.fit, false);
  assert.equal(regListed.heirs.find((entry) => entry.id === 'h3')!.fit, false);

  const lines = assertLedgerShape(regListed);
  assert.equal(
    lines[0].text,
    'Trait Standard — ACTIVE · approved: Iron-Blooded · rejected: none'
  );
  const texts = lines.map((line) => line.text);
  assert.ok(texts.includes('Aulus Vellus · Gen 2 · Iron-Blooded · FIT'));
  assert.ok(texts.includes('Livia Vellus · Gen 2 · Silver-Tongued · UNFIT — struck through'));
  assert.ok(texts.includes('Drusus Vellus · Gen 2 · no recorded trait · UNFIT — struck through'));
  const struck = lines.find((line) => line.struck)!;
  assert.equal(struck.verdict, 'UNFIT');
  assert.equal(struck.struckPrefix, 'Livia Vellus');
  assert.ok(struck.text.startsWith('Livia Vellus'), 'the struck prefix is the leading name');
}],
  ['a rejected trait beats an approved trait and the UNFIT heir is struck through', () => {
  const heir = mkHeir({
    id: 'h_both',
    name: 'Aulus Vellus',
    generation: 3,
    inheritedTraitIds: ['iron_blooded' as TraitId, 'benevolent_steward' as TraitId],
  });
  const policy = mkPolicy({
    approvedTraits: ['iron_blooded' as TraitId],
    rejectedTraits: ['benevolent_steward' as TraitId],
  });
  assert.equal(isHeirFit(heir, policy), false, 'rejected always disqualifies');

  const reg = buildBloodlineRegistry(
    withState({ eugenicsPolicy: policy, dynasty: { ...createInitialCampaign(PROFILE).dynasty, heirs: [heir] } })
  );
  assert.deepEqual(reg.standard.approved, ['Iron-Blooded']);
  assert.deepEqual(reg.standard.rejected, ['Benevolent Steward']);
  assert.equal(reg.heirs.length, 1);
  assert.equal(reg.heirs[0].fit, false);
  assert.deepEqual(reg.heirs[0].traits, ['Iron-Blooded', 'Benevolent Steward']);

  const lines = assertLedgerShape(reg);
  assert.equal(
    lines[0].text,
    'Trait Standard — ACTIVE · approved: Iron-Blooded · rejected: Benevolent Steward'
  );
  const heirLine = lines.find((line) => line.kind === 'heir')!;
  assert.equal(heirLine.text, 'Aulus Vellus · Gen 3 · Iron-Blooded, Benevolent Steward · UNFIT — struck through');
  assert.equal(heirLine.verdict, 'UNFIT');
  assert.equal(heirLine.struck, true);
  assert.equal(heirLine.struckPrefix, 'Aulus Vellus');
  assert.ok(heirLine.text.includes('UNFIT'), 'the verdict is written, not colour-only');

  // Rejected traits also disqualify when no approved traits are listed.
  const rejectedOnly = mkPolicy({ approvedTraits: [], rejectedTraits: ['benevolent_steward' as TraitId] });
  assert.equal(isHeirFit(heir, rejectedOnly), false);
  assert.equal(isHeirFit(mkHeir({ id: 'plain', name: 'Plain' }), rejectedOnly), true);
}],
  ['rows and dossier lines are capped; UNFIT heirs and spliced stock come first', () => {
  const policy = mkPolicy({
    approvedTraits: ['iron_blooded' as TraitId],
    rejectedTraits: ['benevolent_steward' as TraitId],
  });
  const heirs = [
    mkHeir({ id: 'h1', name: 'Heir One', inheritedTraitIds: ['iron_blooded' as TraitId] }),
    mkHeir({ id: 'h2', name: 'Heir Two', inheritedTraitIds: ['iron_blooded' as TraitId] }),
    mkHeir({ id: 'h3', name: 'Heir Three', inheritedTraitIds: ['iron_blooded' as TraitId] }),
    mkHeir({ id: 'h4', name: 'Heir Four', inheritedTraitIds: ['benevolent_steward' as TraitId] }),
    mkHeir({ id: 'h5', name: 'Heir Five', inheritedTraitIds: ['benevolent_steward' as TraitId] }),
  ];
  const stock = [
    mkSlave({ id: 's1', name: 'Unrefined One' }),
    mkSlave({
      id: 's2',
      name: 'Dama',
      origin: 'Europan Regulatory Directorate',
      experimentalStrain: 'Oracle Strain',
      geneticTier: 2,
      psychState: 'lucid',
      stats: { might: 9, agility: 9, intellect: 9, charisma: 9, cunning: 9, resilience: 9 },
    }),
    mkSlave({ id: 's3', name: 'Brutus', experimentalStrain: 'Legion Strain', geneticTier: 3 }),
    mkSlave({ id: 's4', name: 'Unrefined Two' }),
  ];
  const remains = [
    mkRemains('r1', 'terminated for failing the trait standard'),
    mkRemains('r2', 'purged for failing the trait standard'),
    mkRemains('r3', 'fell by the lion'),
  ];
  const reg = buildBloodlineRegistry(
    withState({
      eugenicsPolicy: policy,
      dynasty: { ...createInitialCampaign(PROFILE).dynasty, heirs },
      slaves: stock,
      remains,
    })
  );

  assert.equal(reg.heirTotal, 5);
  assert.equal(reg.stockTotal, 4);
  assert.equal(reg.heirs.length, BLOODLINE_HEIR_CAP);
  assert.equal(reg.stock.length, BLOODLINE_STOCK_CAP);
  assert.equal(reg.struckCount, 2);

  // UNFIT heirs are never hidden by the cap.
  assert.deepEqual(
    reg.heirs.map((heir) => heir.id),
    ['h4', 'h5', 'h1']
  );
  assert.equal(reg.heirs[0].fit, false);
  assert.equal(reg.heirs[1].fit, false);
  assert.equal(reg.heirs[2].fit, true);

  // The most refined stock leads: tier 3 Legion before tier 2 Oracle.
  assert.deepEqual(
    reg.stock.map((entry) => entry.id),
    ['s3', 's2']
  );
  assert.equal(reg.stock[0].tierLabel, 'Tier 3/3');
  assert.equal(reg.stock[1].strain, 'Oracle Strain');

  const lines = assertLedgerShape(reg);
  assert.equal(lines.length, BLOODLINE_LINE_CAP);
  assert.equal(lines.filter((line) => line.kind === 'heir').length, 2);
  assert.equal(lines.filter((line) => line.kind === 'stock').length, 1);
  assert.ok(lines.some((line) => line.text.includes('UNFIT — struck through')));
  assert.ok(lines.some((line) => line.text.includes('Heir Four')));
  assert.ok(!lines.some((line) => line.text.includes('Heir Three')), 'cap trims fit heirs first');
  assert.ok(lines[3].text.startsWith('Stock — Brutus · Legion Strain · Tier 3/3 · Steady · Common 36/72'));
  assert.equal(
    lines[4].text,
    'Vats heated · −3 Aether/cycle · 2 struck from the roll'
  );
  const stats = bloodlineLedgerStatsLine(reg);
  assert.match(stats, /5 heirs · 4 stock · 2 struck/);
  assert.match(bloodlineLedgerBlurb(reg), /5 heirs are written in the roll; 2 names are struck from it/);
}],
  ['spliced stock surfaces strain, clamped tier, psych state and phrenology grade', () => {
  const oracle = mkSlave({
    id: 's_oracle',
    name: 'Dama',
    origin: 'Europan Regulatory Directorate',
    experimentalStrain: 'Oracle Strain',
    geneticTier: 2,
    psychState: 'lucid',
    stats: { might: 9, agility: 9, intellect: 9, charisma: 9, cunning: 9, resilience: 9 },
  });
  const unrefined = mkSlave({ id: 's_plain', name: 'Pallas', origin: 'Market Auction' });
  const reg = buildBloodlineRegistry(withState({ slaves: [unrefined, oracle] }));

  assert.equal(reg.stock.length, 2);
  const row = reg.stock.find((entry) => entry.id === 's_oracle')!;
  assert.equal(row.name, 'Dama');
  assert.equal(row.strain, 'Oracle Strain');
  assert.equal(row.tier, 2);
  assert.equal(row.tierLabel, 'Tier 2/3');
  assert.equal(row.psychState, 'lucid');
  assert.equal(row.psychLabel, 'Lucid');
  assert.deepEqual(phrenologyGrade(oracle), { grade: 'Superior', score: 54 });
  assert.equal(row.grade, 'Superior');
  assert.equal(row.score, 54);
  assert.equal(row.foreign, true);
  assert.equal(row.spliced, true);

  const plainRow = reg.stock.find((entry) => entry.id === 's_plain')!;
  assert.equal(plainRow.strain, 'Unrefined');
  assert.equal(plainRow.tier, 0);
  assert.equal(plainRow.tierLabel, 'Tier 0/3');
  assert.equal(plainRow.psychState, 'steady');
  assert.equal(plainRow.psychLabel, 'Steady');
  assert.equal(plainRow.grade, 'Common');
  assert.equal(plainRow.foreign, false);
  assert.equal(plainRow.spliced, false);

  const lines = assertLedgerShape(reg);
  const stockLines = lines.filter((line) => line.kind === 'stock').map((line) => line.text);
  assert.ok(
    stockLines.includes('Stock — Dama · Oracle Strain · Tier 2/3 · Lucid · Superior 54/72'),
    'Oracle tier-2 stock reads as the report asks'
  );
  assert.ok(stockLines.includes('Stock — Pallas · Unrefined · Tier 0/3 · Steady · Common 36/72'));

  // Tier is clamped to 0–3 for corrupt/legacy values.
  const clamped = buildBloodlineRegistry(
    withState({
      slaves: [
        mkSlave({ id: 's_high', name: 'Too High', experimentalStrain: 'Legion Strain', geneticTier: 99 }),
        mkSlave({ id: 's_low', name: 'Too Low', geneticTier: -5 }),
      ],
    })
  );
  assert.equal(clamped.stock.find((entry) => entry.id === 's_high')!.tier, 3);
  assert.equal(clamped.stock.find((entry) => entry.id === 's_high')!.tierLabel, 'Tier 3/3');
  assert.equal(clamped.stock.find((entry) => entry.id === 's_low')!.tier, 0);
  assert.equal(clamped.stock.find((entry) => entry.id === 's_low')!.tierLabel, 'Tier 0/3');
}],
  ['heated vs cold follows eugenicsPolicy.active; upkeep stays 3 Aether', () => {
  const active = buildBloodlineRegistry(
    withState({ eugenicsPolicy: mkPolicy({ approvedTraits: ['iron_blooded' as TraitId] }) })
  );
  assert.equal(active.heated, true);
  assert.equal(active.upkeep, 3);
  assert.equal(active.standard.active, true);
  assert.match(lineTexts(active)[0], /^Trait Standard — ACTIVE/);
  assert.ok(lineTexts(active).includes('Vats heated · −3 Aether/cycle · 0 struck from the roll'));

  const cold = buildBloodlineRegistry(
    withState({ eugenicsPolicy: { active: false, approvedTraits: ['iron_blooded' as TraitId], rejectedTraits: ['benevolent_steward' as TraitId] } })
  );
  assert.equal(cold.heated, false);
  assert.equal(cold.upkeep, 3);
  assert.equal(cold.standard.active, false);
  assert.deepEqual(cold.standard.approved, [], 'a cold/abolished standard carries no live lists');
  assert.deepEqual(cold.standard.rejected, []);
  assert.equal(lineTexts(cold)[0], 'Trait Standard — ABOLISHED (+12 Ethical)');
  assert.ok(lineTexts(cold).includes('Vats cold · 0 Aether/cycle · 0 struck from the roll'));
  assert.match(bloodlineLedgerStatsLine(cold), /Vats cold/);
}],
  ['struckCount counts only eugenics-cause remains', () => {
  const remains = [
    mkRemains('r1', 'terminated for failing the trait standard'),
    mkRemains('r2', 'purged for failing the trait standard'),
    mkRemains('r3', 'eugenics experiment went wrong'),
    mkRemains('r4', 'fell by the lion'),
    mkRemains('r5', 'worked to death'),
  ];
  assert.equal(isEugenicsRemains(remains[0]), true);
  assert.equal(isEugenicsRemains(remains[1]), true);
  assert.equal(isEugenicsRemains(remains[2]), true);
  assert.equal(isEugenicsRemains(remains[3]), false);
  assert.equal(isEugenicsRemains(remains[4]), false);
  assert.equal(isEugenicsRemains(null), false);
  assert.equal(isEugenicsRemains({ cause: 42 }), false);

  const reg = buildBloodlineRegistry(withState({ remains, eugenicsPolicy: mkPolicy() }));
  assert.equal(reg.struckCount, 3);
  assert.ok(lineTexts(reg).includes('Vats heated · −3 Aether/cycle · 3 struck from the roll'));

  // Unfit heirs without a recorded body are not "struck from the roll".
  const noRemains = buildBloodlineRegistry(
    withState({
      eugenicsPolicy: mkPolicy({ rejectedTraits: ['benevolent_steward' as TraitId] }),
      dynasty: {
        ...createInitialCampaign(PROFILE).dynasty,
        heirs: [mkHeir({ id: 'h', name: 'Unfit Child', inheritedTraitIds: ['benevolent_steward' as TraitId] })],
      },
    })
  );
  assert.equal(noRemains.struckCount, 0);
  assert.equal(noRemains.heirs[0].fit, false);
}],
  ['corrupt arrays, stats and missing blocks never throw and degrade to neutral copy', () => {
  const base = createInitialCampaign(PROFILE);
  const corrupt = {
    ...base,
    eugenicsPolicy: { active: 'yes', approvedTraits: 'iron_blooded', rejectedTraits: 7 },
    dynasty: {
      ...base.dynasty,
      houseName: 42,
      generation: Number.NaN,
      heirs: [
        null,
        7,
        'not an heir',
        { id: 11, name: '   ', generation: 'old', inheritedTraitIds: 'iron_blooded' },
        { id: 'h_ok', name: '  Livia Vellus  ', generation: 2.9, inheritedTraitIds: ['benevolent_steward', null, 5] },
      ],
    },
    slaves: [
      null,
      { id: 3, name: null, stats: null, geneticTier: 99, psychState: 'weird', origin: 42, experimentalStrain: 7 },
      {
        id: 's_ok',
        name: '  Dama  ',
        origin: 'Europan Regulatory Directorate',
        stats: { might: Number.NaN, agility: 'x', intellect: 8, charisma: 8, cunning: 8, resilience: 8 },
        geneticTier: -4,
        psychState: 'lucid',
      },
      { id: 's_no_stats', name: 'Statless', stats: undefined, origin: 'Market Auction' },
    ],
    remains: [null, 5, { cause: null }, { cause: 'eugenics cull' }],
  } as unknown as CampaignState;

  const reg = buildBloodlineRegistry(corrupt);
  assert.equal(reg.house, 'Unrecorded House');
  assert.equal(reg.generation, 1);
  assert.equal(reg.standard.active, false, 'non-boolean active is treated as abolished');
  assert.deepEqual(reg.standard.approved, []);
  assert.deepEqual(reg.standard.rejected, []);
  assert.equal(reg.heated, false);
  assert.equal(reg.struckCount, 1);

  assert.equal(reg.heirTotal, 2, 'only record-shaped heirs are counted');
  assert.equal(reg.heirs.length, 2);
  assert.equal(reg.heirs[0].name, 'Unnamed heir');
  assert.equal(reg.heirs[0].generation, 1);
  assert.deepEqual(reg.heirs[0].traits, []);
  assert.equal(reg.heirs[1].name, 'Livia Vellus');
  assert.equal(reg.heirs[1].generation, 2);
  assert.deepEqual(reg.heirs[1].traits, ['Benevolent Steward']);

  assert.equal(reg.stockTotal, 3);
  const badStock = reg.stock.find((entry) => entry.name === 'Unnamed stock')!;
  assert.equal(badStock.tier, 3, 'corrupt tier clamps to 3');
  assert.equal(badStock.psychState, 'steady', 'unknown psych state degrades to steady');
  assert.equal(badStock.psychLabel, 'Steady');
  assert.equal(badStock.grade, 'Common', 'missing stats fall back to the engine neutral 6s');
  assert.equal(badStock.score, 36);
  assert.equal(badStock.foreign, false, 'missing origin is not treated as foreign stock');
  assert.equal(badStock.strain, 'Unrefined');

  const okStock = reg.stock.find((entry) => entry.name === 'Dama')!;
  assert.equal(okStock.tier, 0, 'negative tier clamps to 0');
  assert.equal(okStock.psychState, 'lucid');
  assert.equal(okStock.psychLabel, 'Lucid');
  assert.equal(okStock.foreign, true);
  assert.equal(okStock.tierLabel, 'Tier 0/3');
  // NaN and non-numbers count as the engine fallback 6: 6+6+8+8+8+8 = 44 → Promising.
  assert.equal(okStock.score, 44);
  assert.equal(okStock.grade, 'Promising');

  // The stock cap keeps the two most notable rows; the stat-less third is read alone.
  assert.equal(reg.stock.length, BLOODLINE_STOCK_CAP);
  const statlessReg = buildBloodlineRegistry(
    withState({ slaves: [{ id: 's_no_stats', name: 'Statless', stats: undefined, origin: 'Market Auction' }] as unknown as Slave[] })
  );
  const statless = statlessReg.stock.find((entry) => entry.name === 'Statless')!;
  assert.equal(statless.score, 36);
  assert.equal(statless.grade, 'Common');

  const lines = assertLedgerShape(reg);
  assert.ok(lines.length <= BLOODLINE_LINE_CAP);
  assert.ok(lines.some((line) => line.text.includes('Livia Vellus')));
  assert.ok(lines.some((line) => line.text.includes('Vats cold')));
}],
  ['missing/null campaign objects never throw and yield the neutral registry', () => {
  for (const bad of [null, undefined, {}, { dynasty: null, slaves: 'nope', eugenicsPolicy: 7, remains: {} }]) {
    const reg = buildBloodlineRegistry(bad as unknown as CampaignState);
    assert.equal(reg.house, 'Unrecorded House');
    assert.equal(reg.generation, 1);
    assert.equal(reg.standard.active, false);
    assert.deepEqual(reg.heirs, []);
    assert.deepEqual(reg.stock, []);
    assert.equal(reg.struckCount, 0);
    assert.equal(reg.heated, false);
    assert.equal(reg.upkeep, 3);
    const lines = bloodlineLedgerLines(reg);
    assert.ok(lines.length <= BLOODLINE_LINE_CAP);
    assert.equal(lines[0].text, 'Trait Standard — ABOLISHED (+12 Ethical)');
    assert.ok(lines.some((line) => line.text === 'No heirs are written in the bloodline roll.'));
    assert.ok(lines.some((line) => line.text === 'No stock stands in the gene-vats.'));
  }
}],
  ['the selector is pure: no mutation, no shared state, deterministic output', () => {
  const base = createInitialCampaign(PROFILE);
  const campaign: CampaignState = {
    ...base,
    eugenicsPolicy: mkPolicy({
      approvedTraits: ['iron_blooded' as TraitId],
      rejectedTraits: ['benevolent_steward' as TraitId],
    }),
    dynasty: {
      ...base.dynasty,
      heirs: [
        mkHeir({ id: 'h1', name: 'Aulus Vellus', inheritedTraitIds: ['iron_blooded' as TraitId] }),
        mkHeir({ id: 'h2', name: 'Livia Vellus', inheritedTraitIds: ['benevolent_steward' as TraitId] }),
      ],
    },
    slaves: [
      mkSlave({ id: 's1', name: 'Dama', experimentalStrain: 'Oracle Strain', geneticTier: 2, psychState: 'lucid' }),
    ],
    remains: [mkRemains('r1', 'terminated for failing the trait standard')],
  };
  const snapshot = JSON.parse(JSON.stringify(campaign)) as CampaignState;
  const frozenBefore = structuredClone(campaign);

  const first = buildBloodlineRegistry(campaign);
  const second = buildBloodlineRegistry(campaign);

  assert.deepEqual(campaign, frozenBefore, 'the campaign object graph is untouched');
  assert.equal(JSON.stringify(campaign), JSON.stringify(snapshot), 'campaign JSON is unchanged');
  assert.deepEqual(first, second, 'the selector is deterministic');

  // Returned rows are fresh objects, not references into the save.
  assert.notEqual(first.heirs, campaign.dynasty.heirs);
  assert.notEqual(first.heirs[0], campaign.dynasty.heirs[0]);
  assert.notEqual(first.heirs[0].inheritedTraitIds, campaign.dynasty.heirs[0].inheritedTraitIds);
  assert.notEqual(first.standard.approvedTraitIds, campaign.eugenicsPolicy.approvedTraits);
  assert.notEqual(first.stock, campaign.slaves);
  assert.notEqual(first.stock[0], campaign.slaves[0]);
  first.heirs[0].name = 'Mutated';
  first.stock[0].tier = 0;
  first.standard.approved.push('Mutated');
  assert.equal(campaign.dynasty.heirs[0].name, 'Aulus Vellus');
  assert.equal(campaign.slaves[0].geneticTier, 2);
  assert.deepEqual(campaign.eugenicsPolicy.approvedTraits, ['iron_blooded']);

  // And a frozen campaign still works (no writes attempted in strict mode).
  assert.doesNotThrow(() => buildBloodlineRegistry(Object.freeze(campaign)));
}],
  ['the five-line cap holds for every mix of heirs, stock and standard state', () => {
  const heirsPool = [
    mkHeir({ id: 'h1', name: 'H1', inheritedTraitIds: ['benevolent_steward' as TraitId] }),
    mkHeir({ id: 'h2', name: 'H2', inheritedTraitIds: ['iron_blooded' as TraitId] }),
    mkHeir({ id: 'h3', name: 'H3', inheritedTraitIds: ['benevolent_steward' as TraitId] }),
    mkHeir({ id: 'h4', name: 'H4', inheritedTraitIds: ['iron_blooded' as TraitId] }),
  ];
  const stockPool = [
    mkSlave({ id: 's1', name: 'S1', experimentalStrain: 'Oracle Strain', geneticTier: 2, psychState: 'lucid' }),
    mkSlave({ id: 's2', name: 'S2' }),
    mkSlave({ id: 's3', name: 'S3', experimentalStrain: 'Legion Strain', geneticTier: 1 }),
  ];
  const base = createInitialCampaign(PROFILE);
  for (const active of [false, true]) {
    for (let heirCount = 0; heirCount <= heirsPool.length; heirCount += 1) {
      for (let stockCount = 0; stockCount <= stockPool.length; stockCount += 1) {
        const reg = buildBloodlineRegistry(
          withState({
            eugenicsPolicy: mkPolicy({
              active,
              approvedTraits: ['iron_blooded' as TraitId],
              rejectedTraits: ['benevolent_steward' as TraitId],
            }),
            dynasty: { ...base.dynasty, heirs: heirsPool.slice(0, heirCount) },
            slaves: stockPool.slice(0, stockCount),
          })
        );
        const lines = assertLedgerShape(reg);
        if (heirCount === 0) {
          assert.ok(lines.some((line) => line.kind === 'empty' && line.text.includes('heirs')));
        } else {
          assert.ok(lines.some((line) => line.kind === 'heir'), `heir line when ${heirCount} heirs exist`);
        }
        if (stockCount === 0) {
          // Three full heir lines fill the last seat, so the empty-stock note is
          // dropped to respect the five-line cap.
          const stockNoteExpected = reg.heirs.length < BLOODLINE_HEIR_CAP;
          assert.equal(
            lines.some((line) => line.kind === 'empty' && line.text.includes('stock')),
            stockNoteExpected
          );
        } else {
          assert.ok(lines.some((line) => line.kind === 'stock'), `stock line when ${stockCount} stock exist`);
        }
        assert.ok(lines.length <= BLOODLINE_LINE_CAP);
      }
    }
  }
}],
  ['the 3D world wires the Bloodline Ledger entity, dossier block and stateful vat', async () => {
  const world = await readFile(
    new URL('../../src/components/ImperiumWorld3DView.tsx', import.meta.url),
    'utf8',
  );
  // New read-only pickable in the roster and dossier, reusing the eugenicist plate.
  assert.ok(world.includes("id: 'entity_bloodline_ledger'"));
  assert.ok(world.includes("imagePath: ASSET_PATHS.officeEugenicistArt"));
  assert.ok(world.includes("attachPickableTo(staticPickables, ledgerPickable, 'entity_bloodline_ledger');"));
  assert.ok(world.includes('data-testid="bloodline-ledger-lines"'));
  assert.ok(world.includes('bloodlineLedgerLines(registry)'));
  assert.ok(world.includes('buildBloodlineRegistry(campaign)'));
  assert.ok(world.includes('line.struckPrefix'), 'the UNFIT name is struck through in the DOM');
  assert.ok(
    world.includes('data-testid="world3d-open-bloodline-ledger"'),
    'the eugenicist dossier links straight to the ledger',
  );
  assert.ok(world.includes("setSelectedEntityId('entity_bloodline_ledger')"));
  // The vat glow reads live policy state; the pavilion mapping stays intact.
  assert.ok(world.includes('campaignRef.current.eugenicsPolicy?.active === true'));
  assert.ok(world.includes(": 'entity_office_eugenicist',"));
  assert.ok(world.includes("attachPickableTo(staticPickables, officeGroup, `entity_office_${officeId}`);"));
}],
];












test('bloodlineRegistry.test.ts — 12 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'bloodlineRegistry.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
