// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { isWalkableWorldPoint } from '../components/world3d/worldSimulators';
import { ASSET_PATHS } from './data';
import {
  NOCTURNE_FOOTPRINT,
  NOCTURNE_INTERACT_RADIUS,
  NOCTURNE_LEDGER_LINE_CAP,
  NOCTURNE_NAME,
  NOCTURNE_SITE,
  NOCTURNE_SUBSTANCE_ORDER,
  NOCTURNE_TAPSTER_NAME,
  NOCTURNE_TAPSTER_OFFSET,
  nocturneBlurb,
  nocturneLedger,
  nocturneLedgerLines,
  nocturneStatsLine,
  nocturneTapsterBlurb,
  nocturneTapsterStatsLine,
  tapsterLine,
} from './nocturneStory';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState } from './types';

const readWorld = () =>
  readFile(new URL('../../src/components/ImperiumWorld3DView.tsx', import.meta.url), 'utf8');

const PROFILE = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

type Box = { name: string; minX: number; maxX: number; minZ: number; maxZ: number };

const overlaps = (a: Box, b: Box): boolean =>
  a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

/** Axis gap between two boxes (negative means they overlap on that axis). */
const axisGap = (a: Box, b: Box): number =>
  Math.max(b.minX - a.maxX, a.minX - b.maxX, b.minZ - a.maxZ, a.minZ - b.maxZ);

/**
 * The buildings/lanes that already occupied the south-west of the main island
 * when the Nocturne was sited (values from ImperiumWorld3DView.tsx):
 * domus walls + their 4-sided roof footprint (half-side = max(w,d)*0.78/√2),
 * the fountain, the Broker's Scale, the Marble court and the arena bowl.
 */
const KEEP_CLEAR: Box[] = [
  ...[
    { x: -9.4, z: 6.8, w: 2.9, d: 2.4 },
    { x: -12.4, z: 5.4, w: 2.1, d: 1.8 },
    { x: -12.2, z: 8.8, w: 2.2, d: 1.9 },
    { x: -6.2, z: 8.9, w: 2.1, d: 1.8 },
    { x: -5.8, z: 5.6, w: 2.0, d: 1.7 },
  ].map((house, index) => {
    const half = (Math.max(house.w, house.d) * 0.78) / Math.SQRT2;
    return {
      name: `domus ${index + 1}`,
      minX: house.x - half,
      maxX: house.x + half,
      minZ: house.z - half,
      maxZ: house.z + half,
    };
  }),
  { name: 'domus fountain', minX: -9.05, maxX: -7.35, minZ: 6.75, maxZ: 8.45 },
  { name: "Broker's Scale", minX: -4.1, maxX: -2.15, minZ: 8.65, maxZ: 9.35 },
  { name: 'The Marble court', minX: 1.4, maxX: 6.6, minZ: 10.1, maxZ: 13.5 },
  { name: 'Amphitheatrum bowl', minX: 5.3, maxX: 15.1, minZ: 1.3, maxZ: 11.1 },
];

/** Patrol envelopes that must not walk through the new hall. */
const PATROLS: Box[] = [
  { name: 'heir courtyard', minX: -9.2, maxX: -5.5, minZ: 8.3, maxZ: 8.95 },
  { name: 'hound circuit', minX: -9.55, maxX: -6.85, minZ: 6.25, maxZ: 8.95 },
  { name: 'spouse walk', minX: -8.2, maxX: -6.8, minZ: 6.2, maxZ: 7.2 },
];

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Nocturne site stays inside the walk mask and clear of every south-west neighbour', () => {
  assert.deepEqual(NOCTURNE_SITE, { x: -5.7, z: 12.0, width: 3.8, depth: 2.8 });
  for (const [actual, expected] of [
    [NOCTURNE_FOOTPRINT.minX, -7.6],
    [NOCTURNE_FOOTPRINT.maxX, -3.8],
    [NOCTURNE_FOOTPRINT.minZ, 10.6],
    [NOCTURNE_FOOTPRINT.maxZ, 13.4],
  ] as const) {
    assert.ok(Math.abs(actual - expected) < 1e-9, `footprint edge ${actual} ≈ ${expected}`);
  }

  // Sample the whole court slab against the walk mask (main island: centre
  // (0, 1), radius 15.2) — not only the corners.
  let minMaskMargin = Infinity;
  for (let x: number = NOCTURNE_FOOTPRINT.minX; x <= NOCTURNE_FOOTPRINT.maxX + 1e-9; x += 0.2) {
    for (let z: number = NOCTURNE_FOOTPRINT.minZ; z <= NOCTURNE_FOOTPRINT.maxZ + 1e-9; z += 0.2) {
      assert.equal(isWalkableWorldPoint(x, z), true, `court slab (${x.toFixed(1)}, ${z.toFixed(1)}) is on land`);
      minMaskMargin = Math.min(minMaskMargin, 15.2 - Math.hypot(x, z - 1));
    }
  }
  assert.ok(minMaskMargin > 0.6, `court keeps a ${minMaskMargin.toFixed(2)} m margin inside the walk mask`);

  // There is a walkable apron in front of the south-facing open hall.
  const apronZ = NOCTURNE_FOOTPRINT.maxZ + 0.8;
  assert.equal(isWalkableWorldPoint(NOCTURNE_SITE.x, apronZ), true, 'an 0.8 m apron in front of the hall is walkable');
  assert.equal(isWalkableWorldPoint(NOCTURNE_SITE.x - 0.9, apronZ), true);
  assert.equal(isWalkableWorldPoint(NOCTURNE_SITE.x + 0.9, apronZ), true);

  // The Tapster's slot is behind the bar, inside the court.
  const tapX = NOCTURNE_SITE.x + NOCTURNE_TAPSTER_OFFSET.x;
  const tapZ = NOCTURNE_SITE.z + NOCTURNE_TAPSTER_OFFSET.z;
  assert.ok(tapX > NOCTURNE_FOOTPRINT.minX && tapX < NOCTURNE_FOOTPRINT.maxX);
  assert.ok(tapZ > NOCTURNE_FOOTPRINT.minZ && tapZ < NOCTURNE_FOOTPRINT.maxZ);

  const site: Box = { name: 'Nocturne court', ...NOCTURNE_FOOTPRINT };
  let nearest = Infinity;
  for (const box of KEEP_CLEAR) {
    assert.equal(overlaps(site, box), false, `Nocturne court overlaps ${box.name}`);
    nearest = Math.min(nearest, axisGap(site, box));
  }
  assert.ok(nearest >= 0.5, `nearest built neighbour is ${nearest.toFixed(2)} m clear (need >= 0.5 m)`);
  for (const box of PATROLS) {
    assert.equal(overlaps(site, box), false, `Nocturne court blocks the ${box.name} patrol`);
  }
}],
  ['the initial campaign ledger is live: licensed tap-room, stocks, dealers and heat', () => {
  const campaign = createInitialCampaign(PROFILE);
  const ledger = nocturneLedger(campaign);

  assert.equal(ledger.tavernOpen, true);
  assert.equal(ledger.tavernStock, 120);
  assert.equal(ledger.regulars, 35);
  assert.equal(ledger.pricePerDrink, 8);
  assert.equal(ledger.till, 0);
  assert.equal(ledger.viceListed, true);
  assert.equal(ledger.dealers, 2);
  assert.equal(ledger.heat, 25);
  assert.equal(ledger.comfortDistrict, false);
  assert.deepEqual(ledger.substances.soma, {
    id: 'soma',
    label: 'Soma',
    listed: true,
    stock: 12,
    price: 18,
    quality: 55,
  });
  assert.deepEqual(ledger.substances.nectar, {
    id: 'nectar',
    label: 'Nectar',
    listed: true,
    stock: 6,
    price: 35,
    quality: 65,
  });
  assert.deepEqual(ledger.substances.dust, {
    id: 'dust',
    label: 'Dust',
    listed: true,
    stock: 0,
    price: 70,
    quality: 75,
  });
  assert.equal(ledger.householdSize, 0);
  assert.equal(ledger.spouseAlcoholism, 0);
  assert.equal(ledger.alcoholDependents, 0);
  assert.equal(ledger.drugDependents, 0);

  const lines = nocturneLedgerLines(campaign);
  assert.equal(lines.length, NOCTURNE_LEDGER_LINE_CAP);
  assert.deepEqual(
    lines.map((line) => line.id),
    ['soma', 'nectar', 'dust', 'taproom', 'dependence'],
  );
  assert.deepEqual(
    lines.map((line) => line.kind),
    ['substance', 'substance', 'substance', 'taproom', 'dependence'],
  );
  assert.equal(lines[0].text, 'Soma — 12 doses · 18 DA · quality 55');
  assert.equal(lines[1].text, 'Nectar — 6 doses · 35 DA · quality 65');
  assert.equal(lines[2].text, 'Dust — dry · 70 DA · quality 75');
  assert.equal(
    lines[3].text,
    'Tap-room — licensed · 35 regulars · cellar 120 drinks · 8 DA a cup · till 0 DA',
  );
  assert.equal(lines[4].text, 'Household — no spouse, heirs or living slaves on the ledger');
  for (const line of lines) assert.doesNotMatch(line.text, /NaN|undefined|null|Infinity/);

  const stats = nocturneStatsLine(campaign);
  assert.match(stats, /Tap-room licensed · 35 regulars · cellar 120/);
  assert.match(stats, /Soma 12 \/ Nectar 6 \/ Dust 0/);
  assert.match(stats, /2 dealers · heat 25/);

  assert.match(tapsterLine(campaign), /dust shelf is bare tonight/);
  assert.match(nocturneTapsterStatsLine(campaign), /0 in the household with a habit · 35 regulars · 2 dealers/);
  assert.match(nocturneBlurb(campaign), /Its charter is sealed: 35 regulars drink at 8 DA a cup from a cellar of 120 and a till of 0 DA\./);
  assert.match(nocturneBlurb(campaign), /2 street dealers work the lane at heat 25; the comfort district is shut\. 12 Soma, 6 Nectar and 0 Dust sit on the vice ledger\./);
  assert.match(nocturneTapsterBlurb(campaign), /Tonight the tap-room is licensed, 35 regulars are drinking, and the cellar holds 120\./);
}],
  ['seeded tavern, vice and household state drives every ledger line and stat', () => {
  const base = createInitialCampaign(PROFILE);
  const seeded = {
    ...base,
    tavernState: { stock: 84, pricePerDrink: 9, regulars: 47, revenue: 310, lastStepCycle: 4 },
    viceState: {
      heat: 38,
      dealers: 3,
      comfortDistrict: true,
      playerAddiction: 12,
      lastStepCycle: 4,
      substances: {
        soma: { stock: 21, price: 20, quality: 58 },
        nectar: { stock: 7, price: 37, quality: 66 },
        dust: { stock: 2, price: 74, quality: 71 },
      },
    },
    spouseState: {
      mood: 'content',
      grievance: 20,
      demand: null,
      abuseHousehold: false,
      substanceAbuse: true,
      committedToAsylum: false,
      runaway: false,
      lastStepCycle: 4,
      alcoholism: 64,
      drugAddiction: 10,
    },
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      spouseAgentId: 'agent_spouse_test',
      heirs: [
        { alcoholism: 20, drugAddiction: 0 },
        { alcoholism: 0, drugAddiction: 35 },
      ],
    },
    slaves: [
      { health: 80, alcoholism: 5, drugAddiction: 0 },
      { health: 0, alcoholism: 99, drugAddiction: 99 }, // dead: must not count
      { health: 90, alcoholism: 0, drugAddiction: 0 },
    ],
  } as unknown as CampaignState;

  const ledger = nocturneLedger(seeded);
  assert.equal(ledger.tavernOpen, true);
  assert.equal(ledger.tavernStock, 84);
  assert.equal(ledger.regulars, 47);
  assert.equal(ledger.pricePerDrink, 9);
  assert.equal(ledger.till, 310);
  assert.equal(ledger.dealers, 3);
  assert.equal(ledger.heat, 38);
  assert.equal(ledger.comfortDistrict, true);
  assert.deepEqual(
    Object.fromEntries(NOCTURNE_SUBSTANCE_ORDER.map((id) => [id, ledger.substances[id].stock])),
    { soma: 21, nectar: 7, dust: 2 },
  );
  assert.equal(ledger.hasSpouse, true);
  assert.equal(ledger.spouseAlcoholism, 64);
  assert.equal(ledger.spouseDrugAddiction, 10);
  assert.equal(ledger.householdSize, 5); // spouse + 2 heirs + 2 living slaves
  assert.equal(ledger.alcoholDependents, 3); // spouse 64, heir 20, slave 5 (dead slave ignored)
  assert.equal(ledger.drugDependents, 2); // spouse 10, heir 35

  const lines = nocturneLedgerLines(seeded);
  assert.equal(lines.length, 5);
  assert.equal(lines[0].text, 'Soma — 21 doses · 20 DA · quality 58');
  assert.equal(lines[1].text, 'Nectar — 7 doses · 37 DA · quality 66');
  assert.equal(lines[2].text, 'Dust — 2 doses · 74 DA · quality 71');
  assert.equal(
    lines[3].text,
    'Tap-room — licensed · 47 regulars · cellar 84 drinks · 9 DA a cup · till 310 DA',
  );
  assert.equal(
    lines[4].text,
    'Household — 3 alcohol-dependent · 2 drug-dependent · spouse alcoholism 64/100 · drug addiction 10/100 · 5 souls',
  );
  for (const line of lines) assert.doesNotMatch(line.text, /NaN|undefined|null|Infinity/);

  const stats = nocturneStatsLine(seeded);
  assert.match(stats, /Tap-room licensed · 47 regulars · cellar 84/);
  assert.match(stats, /Soma 21 \/ Nectar 7 \/ Dust 2/);
  assert.match(stats, /3 dealers · heat 38/);
  assert.match(nocturneTapsterStatsLine(seeded), /5 in the household with a habit · 47 regulars · 3 dealers/);

  const blurb = nocturneBlurb(seeded);
  assert.match(blurb, /47 regulars drink at 9 DA a cup from a cellar of 84 and a till of 310 DA/);
  assert.match(blurb, /3 street dealers work the lane at heat 38; the comfort district is open/);
  assert.match(blurb, /21 Soma, 7 Nectar and 2 Dust/);
  assert.match(blurb, /5 in the household carry a recorded dependence/);

  // Spouse alcoholism 64 crosses the keeper's highest-priority quip branch.
  assert.match(tapsterLine(seeded), /Your consort has been at my counter more than you have/);
  assert.match(nocturneTapsterBlurb(seeded), /Your consort has been at my counter/);
}],
  ['missing and corrupt state degrades to labelled blanks, never NaN or invented stock', () => {
  const base = createInitialCampaign(PROFILE);
  const missing = {
    ...base,
    tavernState: undefined,
    viceState: undefined,
  } as unknown as CampaignState;
  const blank = nocturneLedger(missing);
  assert.equal(blank.tavernOpen, false);
  assert.equal(blank.tavernStock, 0);
  assert.equal(blank.regulars, 0);
  assert.equal(blank.pricePerDrink, 0);
  assert.equal(blank.till, 0);
  assert.equal(blank.viceListed, false);
  assert.equal(blank.dealers, 0);
  assert.equal(blank.heat, 0);
  assert.equal(blank.comfortDistrict, false);
  for (const id of NOCTURNE_SUBSTANCE_ORDER) {
    assert.equal(blank.substances[id].listed, false);
    assert.equal(blank.substances[id].stock, 0);
  }
  const blankLines = nocturneLedgerLines(missing);
  assert.equal(blankLines.length, 5);
  assert.equal(blankLines[0].text, 'Soma — no vice ledger yet');
  assert.equal(blankLines[1].text, 'Nectar — no vice ledger yet');
  assert.equal(blankLines[2].text, 'Dust — no vice ledger yet');
  assert.equal(blankLines[3].text, 'Tap-room — unlicensed · the cellar book is still blank');
  assert.equal(blankLines[4].text, 'Household — no spouse, heirs or living slaves on the ledger');
  for (const line of blankLines) assert.doesNotMatch(line.text, /NaN|undefined|null|Infinity/);
  assert.match(tapsterLine(missing), /^No licence, no cellar, no cups\./);
  assert.doesNotMatch(nocturneStatsLine(missing), /NaN|undefined|Infinity/);
  assert.doesNotMatch(nocturneTapsterStatsLine(missing), /NaN|undefined|Infinity/);
  assert.doesNotMatch(nocturneBlurb(missing), /NaN|undefined|Infinity/);
  assert.doesNotMatch(nocturneTapsterBlurb(missing), /NaN|undefined|Infinity/);

  // Imported JSON is untrusted: wrong types, NaN, Infinity, out-of-band values.
  const corrupt = {
    ...base,
    tavernState: {
      stock: Number.NaN,
      pricePerDrink: Number.POSITIVE_INFINITY,
      regulars: 'many',
      revenue: -12,
    },
    viceState: {
      heat: 999,
      dealers: 99,
      comfortDistrict: 'open',
      substances: {
        soma: { stock: 'lots', price: null, quality: Number.POSITIVE_INFINITY },
        nectar: null,
        dust: { stock: 3 },
      },
    },
    spouseState: { alcoholism: Number.NaN, drugAddiction: -40 },
  } as unknown as CampaignState;
  const bad = nocturneLedger(corrupt);
  assert.equal(bad.tavernOpen, false, 'a tavern ledger with non-finite core fields is not treated as licensed');
  assert.equal(bad.regulars, 0);
  assert.equal(bad.till, 0);
  assert.equal(bad.viceListed, true);
  assert.equal(bad.dealers, 12);
  assert.equal(bad.heat, 100);
  assert.equal(bad.comfortDistrict, false);
  assert.equal(bad.substances.soma.listed, true);
  assert.equal(bad.substances.soma.stock, 0);
  assert.equal(bad.substances.soma.price, 18); // base-price fallback, not NaN
  assert.equal(bad.substances.soma.quality, 0);
  assert.equal(bad.substances.nectar.listed, false);
  assert.equal(bad.substances.dust.listed, true);
  assert.equal(bad.substances.dust.stock, 3);
  assert.equal(bad.substances.dust.price, 70);
  assert.equal(bad.spouseAlcoholism, 0);
  assert.equal(bad.spouseDrugAddiction, 0);
  assert.equal(bad.householdSize, 1);
  assert.equal(bad.alcoholDependents, 0);

  const badLines = nocturneLedgerLines(corrupt);
  assert.equal(badLines.length, 5);
  assert.equal(badLines[0].text, 'Soma — dry · 18 DA · quality 0');
  assert.equal(badLines[1].text, 'Nectar — no supply listed on the vice ledger');
  assert.equal(badLines[2].text, 'Dust — 3 doses · 70 DA · quality 0');
  assert.equal(badLines[3].text, 'Tap-room — unlicensed · the cellar book is still blank');
  assert.equal(
    badLines[4].text,
    'Household — 0 alcohol-dependent · 0 drug-dependent · spouse alcoholism 0/100 · drug addiction 0/100 · 1 soul',
  );
  for (const line of badLines) assert.doesNotMatch(line.text, /NaN|undefined|null|Infinity/);

  // A vice state without a substances object is "no vice ledger yet", not a crash.
  const noSubstances = {
    ...base,
    viceState: { heat: 12, dealers: 1, comfortDistrict: false, lastStepCycle: 0 },
  } as unknown as CampaignState;
  assert.equal(nocturneLedger(noSubstances).viceListed, false);
  assert.equal(nocturneLedgerLines(noSubstances)[0].text, 'Soma — no vice ledger yet');
}],
  ['the Tapster quip follows the live ledger, branch by branch', () => {
  const base = createInitialCampaign(PROFILE);
  const noTavern = { ...base, tavernState: undefined } as unknown as CampaignState;
  assert.match(tapsterLine(noTavern), /No licence, no cellar, no cups/);

  const consort = {
    ...noTavern,
    tavernState: base.tavernState,
    spouseState: { alcoholism: 61, drugAddiction: 0 },
  } as unknown as CampaignState;
  assert.match(tapsterLine(consort), /Your consort has been at my counter/);

  const watched = {
    ...base,
    viceState: { ...base.viceState!, heat: 75 },
  } as unknown as CampaignState;
  assert.match(tapsterLine(watched), /The watch has been asking about the still/);

  const habits = {
    ...base,
    spouseState: { alcoholism: 20, drugAddiction: 0 },
    dynasty: { ...base.dynasty, heirs: [{ alcoholism: 30, drugAddiction: 0 }] },
  } as unknown as CampaignState;
  assert.match(tapsterLine(habits), /I count the cups and the empty phials/);

  const dryStreet = {
    ...base,
    viceState: { ...base.viceState!, dealers: 0 },
  } as unknown as CampaignState;
  assert.match(tapsterLine(dryStreet), /The street dealers have gone to ground/);

  const dust = {
    ...base,
    viceState: {
      ...base.viceState!,
      substances: {
        ...base.viceState!.substances,
        dust: { stock: 4, price: 70, quality: 75 },
      },
    },
  } as unknown as CampaignState;
  assert.match(tapsterLine(dust), /Dust for the night you will not remember/);

  const emptyShelves = {
    ...base,
    viceState: {
      ...base.viceState!,
      substances: {
        soma: { stock: 0, price: 18, quality: 55 },
        nectar: { stock: 0, price: 35, quality: 65 },
        dust: { stock: 0, price: 70, quality: 75 },
      },
    },
  } as unknown as CampaignState;
  const line = tapsterLine(emptyShelves);
  assert.match(line, /Dry shelves and a hot still/);
  assert.doesNotMatch(line, /on the house/, 'the quip must not promise a free-round mechanic');

  // Small household: only one dependent is not enough for the "phials" branch.
  const oneHabit = {
    ...base,
    spouseState: { alcoholism: 20, drugAddiction: 0 },
  } as unknown as CampaignState;
  assert.doesNotMatch(tapsterLine(oneHabit), /phials/);
  assert.match(tapsterLine(oneHabit), /dust shelf is bare tonight/);
}],
  ['the 3D world wires the Nocturne district, entities, ledger block, landmark and LOD label', async () => {
  const world = await readWorld();

  // Imports + constants from the pure module.
  assert.ok(world.includes("from '../game/nocturneStory';"), 'world imports nocturneStory');
  for (const name of [
    'NOCTURNE_INTERACT_RADIUS',
    'NOCTURNE_NAME',
    'NOCTURNE_SITE',
    'NOCTURNE_TAPSTER_NAME',
    'NOCTURNE_TAPSTER_OFFSET',
    'nocturneLedger',
    'nocturneLedgerLines',
    'nocturneStatsLine',
    'nocturneTapsterStatsLine',
    'nocturneBlurb',
    'nocturneTapsterBlurb',
    'tapsterLine',
  ]) {
    assert.ok(world.includes(name), `world imports/uses ${name}`);
  }
  assert.equal(NOCTURNE_NAME, 'The Nocturne · Tavern & Vice Domus');
  assert.equal(NOCTURNE_TAPSTER_NAME, 'The Nocturne · Tapster');
  assert.equal(NOCTURNE_INTERACT_RADIUS, 4.2);

  // Landmark union, camera (south/south-west, before offices) and jump map.
  assert.ok(world.includes("  | 'marble'\n  | 'nocturne'\n  | 'offices';"), 'nocturne is a WorldLandmarkId before offices');
  const nocturneCamera = world.indexOf('  nocturne: {\n    label: \'The Nocturne · Tavern & Vice Domus\',');
  const officesCamera = world.indexOf('  offices: { label: \'Doctrinal Offices\'');
  assert.ok(nocturneCamera > 0, 'Nocturne landmark camera + label exist');
  assert.ok(officesCamera > nocturneCamera, 'Nocturne landmark button order is before offices');
  assert.ok(
    world.includes(
      "label: 'The Nocturne · Tavern & Vice Domus',\n    pos: [-8.0, 5.4, 18.4],\n    target: [-5.7, 1.85, 12.0],",
    ),
    'Nocturne camera approaches from the south-west at the hall centre',
  );
  const jumpMap = world.slice(world.indexOf('const landmarkEntityMap'), world.indexOf('const targetEnt = landmarkEntityMap'));
  assert.ok(jumpMap.includes("nocturne: 'entity_nocturne',"), 'jumpToLandmark maps nocturne to the hall dossier');

  // Entity metadata: category, live ledger, image, action, copy hooks.
  assert.ok(world.includes("| 'Vice & Nightlife'"), 'Vice & Nightlife category is in the WorldEntityMetadata union');
  assert.ok(world.includes("id: 'entity_nocturne',"));
  assert.ok(world.includes("id: 'entity_nocturne_tapster',"));
  assert.ok(world.includes("category: 'Vice & Nightlife'"));
  assert.ok(world.includes('const nocturne = nocturneLedger(campaign);'));
  assert.ok(world.includes('description: nocturneBlurb(campaign)'));
  assert.ok(world.includes('description: nocturneTapsterBlurb(campaign)'));
  assert.ok(world.includes('statsLine: nocturneStatsLine(campaign)'));
  assert.ok(world.includes('statsLine: nocturneTapsterStatsLine(campaign)'));
  assert.ok(world.includes('imagePath: ASSET_PATHS.loreTavernViceDomus'));
  assert.ok(world.includes("actionLabel: 'Open Tavern & Vice'"));
  assert.ok(world.includes("actionTarget: { kind: 'theater', theater: 'polity' }"));
  assert.ok(world.includes('NOCTURNE_SITE.x + NOCTURNE_TAPSTER_OFFSET.x'));
  assert.ok(world.includes('NOCTURNE_SITE.z + NOCTURNE_TAPSTER_OFFSET.z'));

  // Voice mapping: both keep the narrator, explicitly.
  const voiceFn = world.slice(world.indexOf('function voiceSpeakerForEntity'), world.indexOf('function isDistrictLabel'));
  assert.ok(voiceFn.includes("if (id === 'entity_nocturne' || id === 'entity_nocturne_tapster') return 'narrator';"));
  assert.match(voiceFn, /'examinator' \| 'markus' \| 'medicus' \| 'veteran' \| 'libitinarius' \| 'narrator'/);

  // Label LOD: district plate is a district label; the Tapster stays a close-up label.
  const districtFn = world.slice(world.indexOf('function isDistrictLabel'), world.indexOf('function isVenueLabel'));
  assert.ok(districtFn.includes('NOCTURNE'), 'isDistrictLabel classifies the district plate');
  assert.ok(districtFn.includes('^NOCTURNE'), 'the district matcher is anchored so the Tapster label stays close-up');
  assert.ok(world.includes("'NOCTURNE · TAVERN & VICE DOMUS'"));
  assert.ok(world.includes("'THE NOCTURNE · Tapster'"));
  assert.ok(
    world.includes("addStaticLabel(\n      nocturneGroup,\n      'NOCTURNE · TAVERN & VICE DOMUS'"),
    'district label is attached to the hall group',
  );
  assert.ok(
    world.includes("addStaticLabel(\n      nocturneTapsterSlot,\n      'THE NOCTURNE · Tapster'"),
    'Tapster label is attached to the swap-ready slot group',
  );

  // Dossier block + proximity cue.
  assert.ok(world.includes('data-testid="nocturne-ledger-lines"'));
  assert.ok(world.includes('data-testid={`nocturne-ledger-line-${line.id}`}'));
  assert.ok(world.includes('data-testid="nocturne-tapster-quip"'));
  assert.ok(world.includes('data-testid="nocturne-bubble"'));
  assert.ok(world.includes('data-testid="nocturne-bubble-text"'));
  assert.ok(world.includes('data-testid={`world3d-roster-${ent.id}`}'), 'roster rows carry a stable test id');
  assert.ok(world.includes('data-testid="world3d-entity-action"'), 'the dossier action carries a stable test id');
  assert.ok(world.includes('nocturneLedgerLines(campaign)'));
  assert.ok(world.includes('tapsterLine(campaign)'));
  assert.ok(world.includes("selectedEntity.id === 'entity_nocturne' || selectedEntity.id === 'entity_nocturne_tapster'"));
  assert.ok(world.includes('const nextNearNocturne ='));
  assert.ok(world.includes('NOCTURNE_INTERACT_RADIUS'));

  // Build + pickability + hard-coded site fidelity.
  assert.ok(world.includes('nocturneGroup.position.set(NOCTURNE_SITE.x, 0, NOCTURNE_SITE.z);'));
  assert.ok(world.includes("nocturneTapsterSlot.name = 'nocturne_tapster_slot';"));
  assert.ok(world.includes('attachPickableTo(staticPickables, nocturneGroup, \'entity_nocturne\');'));
  assert.ok(world.includes("attachPickableTo(staticPickables, nocturneTapsterSlot, 'entity_nocturne_tapster');"));
  // Blender Tapster GLB swaps into the same slot with a graceful procedural fallback.
  assert.ok(world.includes("'/models/nocturne_tapster.glb'"), 'loader points at the Blender Tapster GLB');
  assert.ok(world.includes('let nocturneTapsterDisposed = false;'));
  assert.ok(world.includes('nocturneTapsterDisposed = true;'), 'cleanup sets the Tapster dispose flag');
  assert.ok(world.includes('nocturneTapsterRig.root.visible = false;'), 'GLB hides the procedural placeholder');
  assert.ok(world.includes('nocturneTapsterLabel.removeFromParent();'), 'GLB removes the procedural label');
  assert.ok(world.includes('const labelIndex = labelSprites.findIndex('), 'procedural label leaves the LOD list');
  assert.ok(world.includes('const tapsterModel = gltf.scene;'));
  assert.ok(world.includes('addInkOutline(tapsterModel);'));
  assert.ok(world.includes('staticPickables.push(tapsterModel);'));
  assert.ok(world.includes('nocturneTapsterSlot.add(tapsterModel);'), 'GLB lands in the shared Tapster slot at y 0.16');
  assert.ok(world.includes("child.userData.entityId = 'entity_nocturne_tapster';"));
  assert.ok(world.includes('runtimeRef.current.pickableObjects = ['), 'runtime pickables refreshes after the GLB loads');
  assert.ok(world.includes("'Nocturne Tapster GLB could not be loaded; the procedural Tapster keeps the bar.'"));
  assert.equal(
    existsSync(new URL('../../public/models/nocturne_tapster.glb', import.meta.url)),
    true,
    'the Blender Tapster GLB exists at the loaded path',
  );
  assert.ok(world.includes('addInkOutline(nocturneGroup);'));
  assert.ok(world.includes('const nocturneBarLight = new THREE.PointLight(0xff9a4a'), 'warm bar light');
  assert.ok(world.includes('const nocturneHearthLight = new THREE.PointLight(0xffb45e'), 'warm hearth light');
  assert.ok(world.includes('if (!isSoftwareGl)') && world.includes('nocturneBarLight'), 'warm lights are hardware-only');
  assert.match(world, /new THREE\.TorusGeometry\(\s*1\.55,\s*0\.055,/, 'vault ribs');
  assert.ok(world.includes("new THREE.GridHelper(") && world.includes('nocturneHoloPivot'), 'cyan holo lattice exists');
  assert.ok(world.includes('nocturneCopperMat') && world.includes('nocturneSomaMat') && world.includes('nocturneNectarMat') && world.includes('nocturneDustMat'));

  // Every described environmental beat is present in the build section.
  const buildStart = world.indexOf('7a4. THE NOCTURNE');
  const buildEnd = world.indexOf('7b. CIVIC QUARTER');
  assert.ok(buildStart > 0 && buildEnd > buildStart, 'Nocturne build section exists before the Civic Quarter');
  const build = world.slice(buildStart, buildEnd);
  for (const token of [
    'nocturneCourt',
    'nocturneCopperMat',
    'nocturneCoil',
    'nocturneBottles',
    'nocturneBanner',
    'nocturneChandelier',
    'nocturnePatron',
    'nocturneBarrel',
    'nocturneLey',
    'nocturneHoloPivot',
    'nocturneHoloMini',
    'addInkOutline(nocturneGroup)',
  ]) {
    assert.ok(build.includes(token), `Nocturne build includes ${token}`);
  }

  // Asset existence: the dossier plate resolves and the file is on disk.
  assert.equal(ASSET_PATHS.loreTavernViceDomus, '/src/assets/images/lore_tavern_vice_domus.jpg');
  assert.equal(existsSync(new URL('../../src/assets/images/lore_tavern_vice_domus.jpg', import.meta.url)), true);
}],
  ['the Nocturne landmark button carries a stable test id', async () => {
  const world = await readWorld();
  assert.ok(world.includes('data-testid={`world3d-landmark-${lmId}`}'), 'landmark buttons expose a stable test id');
}],
];







test('nocturneStory.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'nocturneStory.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
