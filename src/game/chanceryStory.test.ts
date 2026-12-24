// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { isOnPalaceAcropolis, isWalkableWorldPoint } from '../components/world3d/worldSimulators';
import { ASSET_PATHS } from './data';
import {
  CHANCERY_FOOTPRINT,
  CHANCERY_LACUNA_PLAQUES,
  CHANCERY_LANDMARK_LABEL,
  CHANCERY_LINE_CAP,
  CHANCERY_MARKUS_NAME,
  CHANCERY_MARKUS_OFFSET,
  CHANCERY_NAME,
  CHANCERY_QUOTES,
  CHANCERY_SCRIBE_NAME,
  CHANCERY_SCRIBE_OFFSET,
  CHANCERY_SEAT_COUNT,
  CHANCERY_SITE,
  CURSUS_HONORUM_ORDER,
  chanceryBlurb,
  chanceryDossierLines,
  chanceryLacuna,
  chanceryLedger,
  chanceryMarkusBlurb,
  chanceryMarkusStatsLine,
  chanceryOfficeId,
  chanceryScribeBlurb,
  chanceryScribeStatsLine,
  chanceryStatsLine,
  cursusHonorumSeats,
  markusBriefingExcerpt,
} from './chanceryStory';
import { DOCTRINAL_OFFICES } from './polityEngine';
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
  Math.max(b.minX - a.maxX, a.minX - b.maxX, b.minZ - a.maxZ, a.minZ - b.minZ);

/** Shortest XZ distance from a point to an axis-aligned box. */
const pointBoxDistance = (x: number, z: number, box: Box): number => {
  const dx = Math.max(box.minX - x, 0, x - box.maxX);
  const dz = Math.max(box.minZ - z, 0, z - box.maxZ);
  return Math.hypot(dx, dz);
};

/**
 * The buildings/lanes that already occupied the palace's west flank when the
 * Chancery was sited (values from ImperiumWorld3DView.tsx):
 *  - palace acropolis plinth: BoxGeometry(7.6, 1.1, 6.2) at (0, -5.5)
 *  - palace steps: BoxGeometry(3.6, 0.55, 1.8) at local z 3.4 (world -2.1)
 *  - north bridge to the Civic Quarter: BoxGeometry(2.8, 0.35, 6.2) at (0, -11.2)
 *  - the Eugenecist pavilion dais + Officina at (-5.4, 2.7), r ≈ 1.3
 */
const KEEP_CLEAR: Box[] = [
  { name: 'palace acropolis', minX: -3.8, maxX: 3.8, minZ: -8.6, maxZ: -2.4 },
  { name: 'palace steps', minX: -1.82, maxX: 1.82, minZ: -3.0, maxZ: -1.1 },
  { name: 'north bridge', minX: -1.4, maxX: 1.4, minZ: -14.3, maxZ: -8.1 },
  { name: 'Eugenecist pavilion', minX: -6.7, maxX: -4.1, minZ: 1.4, maxZ: 4.0 },
];

/** The Basilica nave floor is an r = 5.0 disc centred on (-10.2, -3.5). */
const BASILICA_FLOOR = { x: -10.2, z: -3.5, r: 5.0 };
/** Examinator-III's plaza post and the Rival Leaders' pavilion (r 3.8). */
const POINT_KEEP_CLEAR = [
  { name: 'Examinator-III', x: -2.75, z: 0.95, r: 1.0 },
  { name: 'Rival Leaders pavilion', x: 9.7, z: -4.4, r: 3.8 },
];

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Chancery site stays inside the walk mask and clear of the palace, Basilica and bridge', () => {
  assert.deepEqual(CHANCERY_SITE, { x: -6.0, z: -9.9, width: 3.4, depth: 2.4 });
  for (const [actual, expected] of [
    [CHANCERY_FOOTPRINT.minX, -7.7],
    [CHANCERY_FOOTPRINT.maxX, -4.3],
    [CHANCERY_FOOTPRINT.minZ, -11.1],
    [CHANCERY_FOOTPRINT.maxZ, -8.7],
  ] as const) {
    assert.ok(Math.abs(actual - expected) < 1e-9, `footprint edge ${actual} ≈ ${expected}`);
  }

  // Sample the whole court slab against the walk mask (main island: centre
  // (0, 1), radius 15.2) — not only the corners.
  let minMaskMargin = Infinity;
  for (let x: number = CHANCERY_FOOTPRINT.minX; x <= CHANCERY_FOOTPRINT.maxX + 1e-9; x += 0.2) {
    for (let z: number = CHANCERY_FOOTPRINT.minZ; z <= CHANCERY_FOOTPRINT.maxZ + 1e-9; z += 0.2) {
      assert.equal(
        isWalkableWorldPoint(x, z),
        true,
        `court slab (${x.toFixed(1)}, ${z.toFixed(1)}) is on land`,
      );
      minMaskMargin = Math.min(minMaskMargin, 15.2 - Math.hypot(x, z - 1));
    }
  }
  assert.ok(minMaskMargin > 0.6, `court keeps a ${minMaskMargin.toFixed(2)} m margin inside the walk mask`);

  // No corner (or the centre) steps onto the palace acropolis walk-volume.
  for (const [x, z] of [
    [CHANCERY_FOOTPRINT.minX, CHANCERY_FOOTPRINT.minZ],
    [CHANCERY_FOOTPRINT.maxX, CHANCERY_FOOTPRINT.minZ],
    [CHANCERY_FOOTPRINT.maxX, CHANCERY_FOOTPRINT.maxZ],
    [CHANCERY_FOOTPRINT.minX, CHANCERY_FOOTPRINT.maxZ],
    [CHANCERY_SITE.x, CHANCERY_SITE.z],
  ] as const) {
    assert.equal(isOnPalaceAcropolis(x, z), false, `(${x}, ${z}) is not on the acropolis`);
  }

  // There is a walkable apron in front of the open south front.
  const apronZ = CHANCERY_FOOTPRINT.maxZ + 0.8;
  assert.equal(isWalkableWorldPoint(CHANCERY_SITE.x, apronZ), true, 'an 0.8 m apron in front is walkable');
  assert.equal(isWalkableWorldPoint(CHANCERY_SITE.x - 0.9, apronZ), true);
  assert.equal(isWalkableWorldPoint(CHANCERY_SITE.x + 0.9, apronZ), true);

  const site: Box = { name: 'Chancery court', ...CHANCERY_FOOTPRINT };
  let nearest = Infinity;
  for (const box of KEEP_CLEAR) {
    assert.equal(overlaps(site, box), false, `Chancery court overlaps ${box.name}`);
    nearest = Math.min(nearest, axisGap(site, box));
  }
  assert.ok(nearest >= 0.45, `nearest built neighbour is ${nearest.toFixed(2)} m clear (need >= 0.45 m)`);

  // The Basilica's round nave floor: nearest footprint point to the disc.
  const nearestBasilica = Math.min(
    ...([
      [CHANCERY_FOOTPRINT.minX, CHANCERY_FOOTPRINT.minZ],
      [CHANCERY_FOOTPRINT.maxX, CHANCERY_FOOTPRINT.minZ],
      [CHANCERY_FOOTPRINT.maxX, CHANCERY_FOOTPRINT.maxZ],
      [CHANCERY_FOOTPRINT.minX, CHANCERY_FOOTPRINT.maxZ],
    ] as const).map(
      ([x, z]) => Math.hypot(x - BASILICA_FLOOR.x, z - BASILICA_FLOOR.z) - BASILICA_FLOOR.r,
    ),
  );
  // The nearest point of an axis-aligned rectangle to a point outside it is a
  // corner or an edge projection; the closest corner here is the north-east one.
  assert.ok(
    Math.hypot(CHANCERY_FOOTPRINT.maxX - BASILICA_FLOOR.x, CHANCERY_FOOTPRINT.maxZ - BASILICA_FLOOR.z) -
      BASILICA_FLOOR.r >
      0.5,
    'court clears the Basilica nave floor by > 0.5 m',
  );
  assert.ok(nearestBasilica > 0.7, `Basilica floor clearance ${nearestBasilica.toFixed(2)} m`);

  for (const point of POINT_KEEP_CLEAR) {
    const gap =
      Math.min(
        ...[
          [CHANCERY_FOOTPRINT.minX, CHANCERY_FOOTPRINT.minZ],
          [CHANCERY_FOOTPRINT.maxX, CHANCERY_FOOTPRINT.minZ],
          [CHANCERY_FOOTPRINT.maxX, CHANCERY_FOOTPRINT.maxZ],
          [CHANCERY_FOOTPRINT.minX, CHANCERY_FOOTPRINT.maxZ],
        ].map(([x, z]) => Math.hypot(x - point.x, z - point.z)),
      ) - point.r;
    assert.ok(gap > 2, `${point.name} keeps ${gap.toFixed(2)} m from the court`);
  }

  // Both character offsets sit inside the court, not in the walls.
  for (const [name, offset] of [
    ['Markus', CHANCERY_MARKUS_OFFSET],
    ['The Margin', CHANCERY_SCRIBE_OFFSET],
  ] as const) {
    const wx = CHANCERY_SITE.x + offset.x;
    const wz = CHANCERY_SITE.z + offset.z;
    assert.ok(wx > CHANCERY_FOOTPRINT.minX + 0.3 && wx < CHANCERY_FOOTPRINT.maxX - 0.3, `${name} x inside`);
    assert.ok(wz > CHANCERY_FOOTPRINT.minZ + 0.3 && wz < CHANCERY_FOOTPRINT.maxZ - 0.3, `${name} z inside`);
  }
  // The landmark camera is south-west of the court (position z is south of target z).
  assert.ok(-7.0 < CHANCERY_SITE.x && -5.0 > CHANCERY_SITE.z, 'camera sits south-west of the court');
}],
  ['the Cursus Honorum ladder holds all 22 doctrinal seats and lights exactly the held office', () => {
  assert.equal(DOCTRINAL_OFFICES.length, 22, 'the engine still defines 22 doctrinal offices');
  assert.equal(CHANCERY_SEAT_COUNT, 22);
  assert.equal(CURSUS_HONORUM_ORDER.length, 22);
  assert.equal(new Set(CURSUS_HONORUM_ORDER).size, 22, 'no office appears twice on the wall');
  assert.deepEqual(
    [...CURSUS_HONORUM_ORDER].sort(),
    DOCTRINAL_OFFICES.map((office) => office.id).sort(),
    'the wall lists exactly the doctrinal offices',
  );
  assert.equal(CURSUS_HONORUM_ORDER[0], 'aspirans');
  assert.equal(CURSUS_HONORUM_ORDER[21], 'imperator');

  const seats = cursusHonorumSeats('imperator');
  assert.equal(seats.length, 22);
  assert.deepEqual(
    seats.map((seat) => seat.rank),
    Array.from({ length: 22 }, (_, i) => i + 1),
  );
  const lit = seats.filter((seat) => seat.lit);
  assert.equal(lit.length, 1, 'exactly one seat is lit');
  assert.equal(lit[0].officeId, 'imperator');
  assert.equal(lit[0].rank, 22);
  assert.equal(lit[0].tier, 7);
  assert.equal(lit[0].title, 'Imperator Atlantis');

  // Every office lights its own unique seat, in non-decreasing tier order.
  const litRanks = new Set<number>();
  let previousTier = -1;
  for (const officeId of CURSUS_HONORUM_ORDER) {
    const office = DOCTRINAL_OFFICES.find((entry) => entry.id === officeId)!;
    const own = cursusHonorumSeats(office.id);
    const ownLit = own.filter((seat) => seat.lit);
    assert.equal(ownLit.length, 1, `${office.id} lights exactly one seat`);
    assert.equal(ownLit[0].officeId, office.id);
    assert.equal(ownLit[0].tier, office.rank);
    assert.equal(ownLit[0].title, office.title);
    assert.equal(ownLit[0].latinTitle, office.latinTitle);
    litRanks.add(ownLit[0].rank);
    assert.ok(ownLit[0].tier >= previousTier, 'the wall is ordered by doctrinal tier');
    previousTier = ownLit[0].tier;
  }
  assert.equal(litRanks.size, 22, 'each office has its own plaque');

  // Unknown ids fall back safely to the first seat.
  const bogus = cursusHonorumSeats('not_an_office' as never);
  assert.equal(bogus.filter((seat) => seat.lit)[0].officeId, 'aspirans');
}],
  ['the fresh campaign reads a live five-to-six-line Chancery ledger', () => {
  const campaign = createInitialCampaign(PROFILE);
  const ledger = chanceryLedger(campaign);

  assert.equal(ledger.officeId, 'aspirans');
  assert.equal(ledger.officeTitle, 'Civis Aspirans');
  assert.equal(ledger.latinTitle, 'Candidatus Initii');
  assert.equal(ledger.seat, 1);
  assert.equal(ledger.seats, 22);
  assert.equal(ledger.tier, 0);
  assert.deepEqual(ledger.chain, ['Civis Aspirans']);
  assert.equal(ledger.unlockedSeats, 1);
  assert.equal(ledger.takeover, false);
  assert.equal(ledger.displeasure, 0);
  assert.deepEqual(ledger.lacuna, {
    plaqueCount: 12,
    chiselled: 0,
    blank: 12,
    records: 0,
    exposed: 0,
    pending: 0,
    shielded: 0,
    witnessHash: '',
    hasWitness: false,
  });
  assert.ok(ledger.briefing.length > 0, 'the initial markusBriefing is on the desk');
  assert.ok(ledger.briefing.length <= 168, 'the desk briefing is clipped for the dossier');
  assert.equal(chanceryLacuna(campaign).blank, 12);
  assert.equal(CHANCERY_LACUNA_PLAQUES, 12);

  const lines = chanceryDossierLines(campaign);
  assert.ok(lines.length >= 4 && lines.length <= CHANCERY_LINE_CAP);
  assert.equal(lines.length, 6, 'five always-live lines + the current briefing');
  assert.deepEqual(
    lines.map((line) => line.id),
    ['cursus', 'legitimacy', 'lacuna', 'markus', 'briefing', 'door'],
  );
  assert.deepEqual(
    lines.map((line) => line.kind),
    ['cursus', 'legitimacy', 'lacuna', 'markus', 'briefing', 'door'],
  );
  assert.equal(
    lines[0].text,
    'Cursus Honorum — 22 seats · Civis Aspirans lit at rank 1 of 22 · tier 0',
  );
  assert.equal(
    lines[1].text,
    'Chain of title — Civis Aspirans, the first seat · held by appointment, audit and decree; withdrawn only by the Chancery or the Throne',
  );
  assert.equal(
    lines[2].text,
    'Lacuna wall — 12 plaques · 0 chiselled, 12 blank · the Witness Chain is silent',
  );
  assert.equal(
    lines[3].text,
    `Markus Vellus — “${CHANCERY_QUOTES[0]}” “${CHANCERY_QUOTES[1]}”`,
  );
  assert.ok(lines[3].text.includes('The dead may advise the living. They may never rule them.'));
  assert.ok(lines[3].text.includes('The Imperium does not forget — it refiles.'));
  assert.ok(lines[4].text.startsWith('Desk briefing — '), 'the live markusBriefing is on the desk');
  assert.ok(lines[4].text.includes('Shadow Chancellor of Atlantis'));
  assert.match(lines[5].text, /The door has no handle — the brass ledger-knocker answers only a name/);

  for (const line of lines) {
    assert.doesNotMatch(line.text, /NaN|undefined|null|Infinity/);
    assert.ok(line.text.length > 20, 'every line is substantive');
  }
  assert.equal(CHANCERY_SITE.x + CHANCERY_MARKUS_OFFSET.x, -5.98);
  assert.equal(CHANCERY_SITE.z + CHANCERY_MARKUS_OFFSET.z, -10.34);
  assert.equal(CHANCERY_NAME, 'Chancery of the Veil');
  assert.equal(CHANCERY_MARKUS_NAME, 'Markus Vellus');
  assert.equal(CHANCERY_SCRIBE_NAME, 'The Margin');
  assert.equal(CHANCERY_LANDMARK_LABEL, 'Chancery of the Veil · Cursus Honorum');
}],
  ['seeded office, lacuna and briefing state drive every line, stat and blurb', () => {
  const base = createInitialCampaign(PROFILE);
  const seeded = {
    ...base,
    currentOfficeId: 'imperator',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent', 'custos_umbrae', 'imperator'],
    markusBriefing: 'The archive has a new lacuna. The Witness Chain is watching the Archivist.',
    markusDispleasure: 37,
    markusAttention: { ...(base.markusAttention ?? {}), takenOver: true },
    damnatio: [
      {
        id: 'damnatio_5_rival_a',
        targetFactionId: 'rival_a',
        targetName: 'Cassius Vorne',
        targetTitle: 'Rival Leader',
        cycle: 5,
        witnessHash: 'witness:5:rival_a:chron_1,chron_2',
        influenceDelta: 25,
        exposesOnCycle: 9,
        exposed: false,
        erasedEntryIds: ['chron_1', 'chron_2'],
      },
      {
        id: 'damnatio_4_rival_b',
        targetFactionId: 'rival_b',
        targetName: 'Drusa Malleus',
        targetTitle: 'Rival Leader',
        cycle: 4,
        witnessHash: 'witness:4:rival_b:chron_3',
        influenceDelta: 25,
        exposesOnCycle: 8,
        exposed: true,
        erasedEntryIds: ['chron_3'],
      },
      {
        id: 'damnatio_2_rival_c',
        targetFactionId: 'rival_c',
        targetName: 'Lucius Sarn',
        targetTitle: 'Rival Leader',
        cycle: 2,
        witnessHash: 'witness:2:rival_c:chron_4',
        influenceDelta: 25,
        exposesOnCycle: 0,
        exposed: false,
        erasedEntryIds: ['chron_4'],
      },
    ],
  } as unknown as CampaignState;

  const ledger = chanceryLedger(seeded);
  assert.equal(ledger.officeId, 'imperator');
  assert.equal(ledger.officeTitle, 'Imperator Atlantis');
  assert.equal(ledger.seat, 22);
  assert.equal(ledger.tier, 7);
  assert.deepEqual(ledger.chain, [
    'Civis Atlantis',
    'Vetting Agent',
    'Custos Umbrae',
    'Imperator Atlantis',
  ]);
  assert.equal(ledger.unlockedSeats, 5);
  assert.equal(ledger.takeover, true);
  assert.equal(ledger.displeasure, 37);
  assert.equal(ledger.briefing, seeded.markusBriefing);
  assert.deepEqual(ledger.lacuna, {
    plaqueCount: 12,
    chiselled: 3,
    blank: 9,
    records: 3,
    exposed: 1,
    pending: 1,
    shielded: 1,
    witnessHash: 'witness:5:rival_a:chron_1,chron_2',
    hasWitness: true,
  });

  const lines = chanceryDossierLines(seeded);
  assert.equal(lines.length, 6);
  const byId = Object.fromEntries(lines.map((line) => [line.id, line.text]));
  assert.equal(
    byId.cursus,
    'Cursus Honorum — 22 seats · Imperator Atlantis lit at rank 22 of 22 · tier 7',
  );
  assert.equal(
    byId.legitimacy,
    'Chain of title — Civis Atlantis → Vetting Agent → Custos Umbrae → Imperator Atlantis · held by appointment, audit and decree; withdrawn only by the Chancery or the Throne',
  );
  assert.match(byId.lacuna, /12 plaques · 3 chiselled, 9 blank/);
  assert.match(byId.lacuna, /Witness Chain: 3 records \(1 surfaced, 1 pending, 1 sealed\)/);
  assert.match(byId.lacuna, /newest witness:5:rival_a:chron_1,chron_2/);
  assert.equal(
    byId.briefing,
    'Desk briefing — The archive has a new lacuna. The Witness Chain is watching the Archivist.',
  );
  assert.match(byId.door, /the Chancellor now sits behind the desk/);
  for (const line of lines) assert.doesNotMatch(line.text, /NaN|undefined|null|Infinity/);

  // Blurbs and stat bars follow the same live ledger.
  const blurb = chanceryBlurb(seeded);
  assert.match(blurb, /22 brass seats, Imperator Atlantis lit at rank 22/);
  assert.match(blurb, /12 plaques, 3 chiselled, 9 blank/);
  assert.match(blurb, /The Witness Chain holds 3 records: 1 surfaced, 1 pending, 1 sealed\./);
  const markusBlurb = chanceryMarkusBlurb(seeded);
  assert.match(markusBlurb, /Imperator Atlantis lit at rank 22/);
  assert.match(markusBlurb, /Latest briefing: The archive has a new lacuna\./);
  assert.ok(markusBlurb.includes('The dead may advise the living. They may never rule them.'));
  assert.ok(markusBlurb.includes('The Imperium does not forget — it refiles.'));
  const scribeBlurb = chanceryScribeBlurb(seeded);
  assert.match(scribeBlurb, /Of the twelve plaques, 3 bear a chiselled name and 9 remain blank; the cyan witness strip is lit\./);
  assert.match(chanceryStatsLine(seeded), /Imperator Atlantis lit at rank 22 · Lacuna 3\/12 chiselled · Witness Chain 3 records · 5\/22 seats opened/);
  assert.match(chanceryMarkusStatsLine(seeded), /Chancery displeasure 37\/100 · Witness Chain 3 records/);
  assert.match(chanceryScribeStatsLine(seeded), /3 chiselled · Witness Chain 3 records · witness strip lit/);

  // A very long witness seal is clipped in the dossier line.
  const longHash = `witness:9:rival_z:${'x'.repeat(80)}`;
  const longSeal = {
    ...seeded,
    damnatio: [{ ...seeded.damnatio![0], witnessHash: longHash }],
  } as CampaignState;
  const longLacuna = chanceryDossierLines(longSeal).find((line) => line.id === 'lacuna')!;
  assert.ok(longLacuna.text.includes('…'), 'a long witness seal is clipped');
  assert.equal(longLacuna.text.includes(longHash), false);
  assert.equal(chanceryLacuna(longSeal).witnessHash, longHash, 'the ledger keeps the full seal');

  // The fresh-campaign blurbs also read correctly (empty wall, silent chain).
  const fresh = createInitialCampaign(PROFILE);
  assert.match(chanceryBlurb(fresh), /12 plaques, 0 chiselled, 12 blank/);
  assert.match(chanceryBlurb(fresh), /The Witness Chain is silent\./);
  assert.match(chanceryScribeBlurb(fresh), /All twelve plaques are still blank and the cyan witness strip is dark/);
  assert.match(chanceryMarkusBlurb(fresh), /The desk is quiet|Latest briefing:/);
}],
  ['missing, corrupt and out-of-band Chancery state degrades safely — never NaN, never a crash', () => {
  const base = createInitialCampaign(PROFILE);

  // Absent fields on a partial save.
  const bare = {} as unknown as CampaignState;
  assert.equal(chanceryOfficeId(bare), 'aspirans');
  const bareLedger = chanceryLedger(bare);
  assert.equal(bareLedger.officeId, 'aspirans');
  assert.equal(bareLedger.seat, 1);
  assert.equal(bareLedger.lacuna.chiselled, 0);
  assert.equal(bareLedger.briefing, '');
  assert.equal(bareLedger.takeover, false);
  assert.equal(bareLedger.displeasure, 0);
  assert.equal(chanceryDossierLines(bare).length, 5, 'no briefing line when the desk is silent');
  assert.deepEqual(
    chanceryDossierLines(bare).map((line) => line.id),
    ['cursus', 'legitimacy', 'lacuna', 'markus', 'door'],
  );

  // Wrong types and out-of-band values.
  const corrupt = {
    ...base,
    currentOfficeId: 'archduke_of_nowhere',
    unlockedOfficeIds: 'all of them',
    markusBriefing: 42,
    markusDispleasure: Number.POSITIVE_INFINITY,
    markusAttention: 'taken over',
    markusTakeover: null,
    damnatio: [
      null,
      'not a record',
      { foo: 1 },
      {
        targetFactionId: 'rival_x',
        targetName: 'Someone',
        exposed: 'yes',
        exposesOnCycle: Number.NaN,
        witnessHash: 12345,
      },
    ],
  } as unknown as CampaignState;
  assert.equal(chanceryOfficeId(corrupt), 'aspirans');
  const badLedger = chanceryLedger(corrupt);
  assert.equal(badLedger.seat, 1);
  assert.equal(badLedger.unlockedSeats, 1);
  assert.equal(badLedger.displeasure, 0);
  assert.equal(badLedger.takeover, false);
  assert.equal(badLedger.briefing, '');
  assert.deepEqual(badLedger.lacuna, {
    plaqueCount: 12,
    chiselled: 1,
    blank: 11,
    records: 1,
    exposed: 0,
    pending: 0,
    shielded: 1,
    witnessHash: '',
    hasWitness: true,
  });
  const badLines = chanceryDossierLines(corrupt);
  assert.equal(badLines.length, 5);
  assert.match(badLines.find((line) => line.id === 'lacuna')!.text, /1 chiselled, 11 blank · Witness Chain: 1 record \(0 surfaced, 0 pending, 1 sealed\)$/);

  // Out-of-band displeasure clamps; a 500-char briefing is collapsed + clipped.
  const loud = {
    ...base,
    markusDispleasure: 999,
    markusBriefing: `  ${'word '.repeat(120)}\n\nsecond line `,
    damnatio: 'nope',
    markusAttention: { takenOver: true },
  } as unknown as CampaignState;
  assert.equal(chanceryLedger(loud).displeasure, 100);
  const clipped = markusBriefingExcerpt(loud);
  assert.ok(clipped.length <= 168, `excerpt ${clipped.length} chars`);
  assert.ok(clipped.endsWith('…'));
  assert.equal(/[\n\r]/.test(clipped), false, 'the excerpt is one line');
  assert.equal(chanceryLacuna(loud).records, 0, 'a non-array damnatio reads as no lacuna');
  assert.ok(chanceryDossierLines(loud).find((line) => line.id === 'door')!.text.includes('Chancellor now sits'));

  // Twenty records cap at the twelve plaques on the wall.
  const many = {
    ...base,
    damnatio: Array.from({ length: 20 }, (_, i) => ({
      id: `damnatio_${i}`,
      targetFactionId: `rival_${i}`,
      targetName: `Rival ${i}`,
      witnessHash: `witness:${i}:rival_${i}`,
      exposesOnCycle: i + 1,
      exposed: false,
      erasedEntryIds: [],
    })),
  } as unknown as CampaignState;
  const capped = chanceryLacuna(many);
  assert.equal(capped.records, 12);
  assert.equal(capped.chiselled, 12);
  assert.equal(capped.blank, 0);
  assert.equal(capped.pending, 12);

  // No output path ever leaks NaN / undefined / Infinity.
  for (const line of [...badLines, ...chanceryDossierLines(loud), ...chanceryDossierLines(many)]) {
    assert.doesNotMatch(line.text, /NaN|undefined|Infinity/);
  }
  for (const value of [
    chanceryStatsLine(corrupt),
    chanceryStatsLine(loud),
    chanceryMarkusStatsLine(corrupt),
    chanceryScribeStatsLine(corrupt),
    chanceryBlurb(corrupt),
    chanceryMarkusBlurb(corrupt),
    chanceryScribeBlurb(corrupt),
    chanceryBlurb(loud),
  ]) {
    assert.doesNotMatch(value, /NaN|undefined|Infinity/);
  }
}],
  ['the 3D world wires the Chancery district, entities, landmark, dossier block and label tiers', async () => {
  const world = await readWorld();

  // Imports + constants from the pure module.
  assert.ok(world.includes("from '../game/chanceryStory';"), 'world imports chanceryStory');
  for (const name of [
    'CHANCERY_MARKUS_NAME',
    'CHANCERY_MARKUS_OFFSET',
    'CHANCERY_NAME',
    'CHANCERY_SCRIBE_NAME',
    'CHANCERY_SCRIBE_OFFSET',
    'CHANCERY_SEAT_COUNT',
    'CHANCERY_SITE',
    'chanceryBlurb',
    'chanceryDossierLines',
    'chanceryLacuna',
    'chanceryLedger',
    'chanceryMarkusBlurb',
    'chanceryMarkusStatsLine',
    'chanceryOfficeId',
    'chanceryScribeBlurb',
    'chanceryScribeStatsLine',
    'chanceryStatsLine',
    'cursusHonorumSeats',
  ]) {
    assert.ok(world.includes(name), `world imports/uses ${name}`);
  }

  // Landmark union, camera (south-west, after Nocturne, before offices) and jump map.
  // The union member order is irrelevant to the button order (the bar walks
  // Object.keys(LANDMARK_CAMERAS)), and the union keeps the pinned
  // `marble | nocturne | offices` tail intact for nocturneStory.test.ts.
  assert.ok(world.includes("  | 'chancery'\n"), 'chancery is a WorldLandmarkId');
  const nocturneCamera = world.indexOf("  nocturne: {\n    label: 'The Nocturne · Tavern & Vice Domus',");
  const chanceryCamera = world.indexOf("  chancery: {\n    label: 'Chancery of the Veil · Cursus Honorum',");
  const officesCamera = world.indexOf("  offices: { label: 'Doctrinal Offices'");
  assert.ok(chanceryCamera > nocturneCamera, 'Chancery landmark button comes after Nocturne');
  assert.ok(officesCamera > chanceryCamera, 'Chancery landmark button comes before offices');
  assert.ok(
    world.includes(
      "label: 'Chancery of the Veil · Cursus Honorum',\n    pos: [-7.0, 4.2, -5.0],\n    target: [-6.0, 1.5, -9.7],",
    ),
    'Chancery landmark camera approaches from the south-west',
  );
  const jumpMap = world.slice(
    world.indexOf('const landmarkEntityMap'),
    world.indexOf('const targetEnt = landmarkEntityMap'),
  );
  assert.ok(jumpMap.includes("chancery: 'entity_chancery',"), 'jumpToLandmark maps chancery to the hall dossier');

  // Entity metadata: category, live ledgers, images, action, positions.
  assert.ok(world.includes("| 'Shadow Chancery'"), 'Shadow Chancery category is in the WorldEntityMetadata union');
  for (const id of ['entity_chancery', 'entity_chancery_markus', 'entity_chancery_scribe']) {
    assert.ok(world.includes(`id: '${id}',`), `${id} metadata exists`);
  }
  assert.equal(world.match(/category: 'Shadow Chancery'/g)?.length, 3, 'all three entities carry the new category');
  assert.ok(world.includes("name: CHANCERY_NAME,"));
  assert.ok(world.includes("subtitle: 'Markus Vellus · Cursus Honorum',"));
  assert.ok(world.includes("subtitle: 'The Veil’s Hand · Shadow Chancellor',"));
  assert.ok(world.includes("subtitle: 'Scribe of the Lacuna',"));
  assert.ok(world.includes('description: chanceryBlurb(campaign)'));
  assert.ok(world.includes('description: chanceryMarkusBlurb(campaign)'));
  assert.ok(world.includes('description: chanceryScribeBlurb(campaign)'));
  assert.ok(world.includes('statsLine: chanceryStatsLine(campaign)'));
  assert.ok(world.includes('statsLine: chanceryMarkusStatsLine(campaign)'));
  assert.ok(world.includes('statsLine: chanceryScribeStatsLine(campaign)'));
  assert.ok(world.includes('imagePath: ASSET_PATHS.officeMarkusAuditArt'));
  assert.ok(world.includes("imagePath: getCharacterPortrait('markus')"));
  assert.ok(world.includes('imagePath: ASSET_PATHS.loreInfiltration'));
  assert.equal(world.match(/actionLabel: 'Open the Civic Dossier'/g)?.length, 3, 'all three actions say Open the Civic Dossier');
  assert.ok(world.includes('position: [CHANCERY_SITE.x, 0, CHANCERY_SITE.z],'));
  assert.ok(world.includes('CHANCERY_SITE.x + CHANCERY_MARKUS_OFFSET.x'));
  assert.ok(world.includes('CHANCERY_SITE.z + CHANCERY_MARKUS_OFFSET.z'));
  assert.ok(world.includes('CHANCERY_SITE.x + CHANCERY_SCRIBE_OFFSET.x'));
  assert.ok(world.includes('CHANCERY_SITE.z + CHANCERY_SCRIBE_OFFSET.z'));

  // Voice mapping: Markus keeps the markus casting; the hall and The Margin are narrator.
  const voiceFn = world.slice(
    world.indexOf('function voiceSpeakerForEntity'),
    world.indexOf('function isDistrictLabel'),
  );
  assert.ok(voiceFn.includes("if (id === 'entity_chancery_markus') return 'markus';"));
  assert.ok(voiceFn.includes("if (id === 'entity_chancery' || id === 'entity_chancery_scribe') return 'narrator';"));
  assert.ok(world.includes('voiceSpeakerForEntity(selectedEntity.id)'), 'dossier Speak still casts by entity');

  // Label LOD: the district plate is a district label; the actors stay close-up.
  const districtFn = world.slice(world.indexOf('function isDistrictLabel'), world.indexOf('function isVenueLabel'));
  assert.ok(districtFn.includes('^CHANCERY\\b'), 'the district matcher is anchored so actor labels stay close-up');
  assert.ok(world.includes("'CHANCERY OF THE VEIL'"));
  assert.ok(world.includes("'MARKUS VELLUS'"));
  assert.ok(world.includes("'THE MARGIN'"));
  assert.ok(
    world.includes(
      "addStaticLabel(\n      chanceryGroup,\n      'CHANCERY OF THE VEIL',\n      '#E0B04E',\n      3.06,\n      'The door has no handle · Cursus Honorum',\n    );",
    ),
    'the district plate rides the hall group',
  );

  // Dossier block + required test ids.
  assert.ok(world.includes('data-testid="chancery-lines"'));
  assert.ok(world.includes('data-testid={`chancery-line-${line.id}`}'));
  assert.ok(world.includes('data-testid="chancery-markus-line"'));
  assert.ok(world.includes('data-testid="chancery-lacuna-line"'));
  assert.ok(world.includes('chanceryDossierLines(campaign)'));
  assert.ok(world.includes('chanceryLedger(campaign)'));
  assert.ok(
    world.includes("selectedEntity.id === 'entity_chancery' ||\n                  selectedEntity.id === 'entity_chancery_markus' ||\n                  selectedEntity.id === 'entity_chancery_scribe'"),
    'the dossier block opens for all three Chancery entities',
  );
  assert.ok(world.includes('data-testid="world3d-entity-action"'), 'the dossier action keeps its stable test id');

  // Build + pickability + live wall.
  const buildStart = world.indexOf('7a5. THE CHANCERY OF THE VEIL');
  const buildEnd = world.indexOf('7b. CIVIC QUARTER');
  assert.ok(buildStart > 0 && buildEnd > buildStart, 'the Chancery build section exists before the Civic Quarter');
  const build = world.slice(buildStart, buildEnd);
  for (const token of [
    'chanceryGroup.position.set(CHANCERY_SITE.x, 0, CHANCERY_SITE.z);',
    'const CHANCERY_FLOOR = 0.14;',
    'const chanceryStart = chanceryLedger(campaignRef.current);',
    'const chancerySeatsNow = cursusHonorumSeats(chanceryStart.officeId);',
    'chanceryDoorSlab',
    'chanceryStepLower',
    'chanceryStepUpper',
    'chanceryKnockerPlate',
    'chanceryKnockerRing',
    'chanceryKnockerBoss',
    'chanceryCursusPanel',
    'chancerySlots',
    'chanceryLacunaPanel',
    'chanceryLacunaSlots',
    'chanceryLedgerBook',
    'chanceryMapGlow',
    'chanceryMapMat',
    'chanceryCandle',
    'chanceryCandleFlames',
    'chanceryLanternBody',
    'chanceryWitnessMat',
    'addInkOutline(chanceryGroup);',
    'attachPickableTo(staticPickables, chanceryGroup, \'entity_chancery\');',
    'attachPickableTo(staticPickables, chanceryMarkusSlot, \'entity_chancery_markus\');',
    'attachPickableTo(staticPickables, chanceryScribeSlot, \'entity_chancery_scribe\');',
    'scene.add(chanceryGroup);',
  ]) {
    assert.ok(build.includes(token), `Chancery build includes ${token}`);
  }
  assert.ok(build.includes('for (let seat = 0; seat < CHANCERY_SEAT_COUNT; seat += 1)'), '22 Cursus slots are generated from the canonical count');
  assert.equal((build.match(/for \(let i = 0; i < 12; i \+= 1\)/g) ?? []).length, 1, '12 lacuna plaques are generated');
  assert.equal((build.match(/for \(let i = 0; i < 9; i \+= 1\)/g) ?? []).length, 1, 'the witness hash strip has 9 cyan bars');
  assert.ok(build.includes('i < chanceryStart.lacuna.chiselled ? chanceryChiselledMat : chanceryBrassDimMat'), 'chiselled plaques read the live Witness Chain state');
  assert.ok(build.includes('lit ? chanceryLitMat : chanceryBrassDimMat'), 'the held office seat is lit at build time');
  assert.ok(build.includes('const chanceryWarmLight = new THREE.PointLight(0xffb45e'), 'one warm point light');
  assert.ok(build.includes('const chanceryMapLight = new THREE.PointLight(0x3ee8d2'), 'one cyan point light');
  assert.equal(build.match(/new THREE\.PointLight\(/g)?.length, 2, 'exactly two point lights for the court');
  assert.ok(build.includes('if (!isSoftwareGl) {\n      const chanceryWarmLight'), 'the two point lights are hardware-only');
  assert.equal(build.includes('TextureLoader'), false, 'no new texture loader in the Chancery section');
  // The live-wall update lives in the animation loop (outside the 7a5 build slice).
  assert.ok(world.includes('const chanceryOfficeNow = chanceryOfficeId(campaignRef.current);'), 'the loop reads currentOfficeId');
  assert.ok(world.includes('chanceryLitOfficeId = chanceryOfficeNow;'), 'the lit seat follows currentOfficeId in the loop');
  assert.ok(world.includes('const lacunaNow = chanceryLacuna(campaignRef.current);'), 'the lacuna wall follows the live Witness Chain');
  assert.ok(world.includes('chanceryLacunaSlots[i].material ='), 'the loop swaps the chiselled plaque materials');
  assert.ok(world.includes('chanceryCandleFlames[i].scale.y ='), 'the candle flames flicker in the loop');

  // Markus's second markus_vellus.glb load into the named slot.
  assert.ok(build.includes("'/models/markus_vellus.glb'"), 'loads the existing markus GLB a second time');
  assert.ok(build.includes("markusModel.name = 'chancery_markus_glb';"));
  assert.ok(build.includes("chanceryMarkusSlot.name = 'chancery_markus_slot';"));
  assert.ok(build.includes('chanceryMarkusSlot.add(markusModel);'));
  assert.ok(build.includes('chanceryMarkusFallback.root.visible = false;'), 'GLB hides the procedural seated councillor');
  assert.ok(build.includes('chanceryMarkusLabel.removeFromParent();'), 'GLB removes the procedural Markus label');
  assert.ok(build.includes("child.userData.entityId = 'entity_chancery_markus';"));

  // The Margin: chancery_scribe.glb swap + graceful procedural fallback.
  assert.ok(build.includes("'/models/chancery_scribe.glb'"), 'loader points at chancery_scribe.glb');
  assert.ok(build.includes("chanceryScribeSlot.name = 'chancery_scribe_slot';"));
  assert.ok(build.includes('const scribeModel = gltf.scene;'));
  assert.ok(build.includes('chanceryScribeSlot.add(scribeModel);'), 'the GLB lands in the shared scribe slot');
  assert.ok(build.includes('chanceryScribeFallback.root.visible = false;'), 'GLB hides the procedural scribe');
  assert.ok(build.includes("containerRef.current?.setAttribute('data-scribe-loaded', '1');"), 'successful load marks data-scribe-loaded');
  assert.ok(build.includes('chanceryScribeLabel.removeFromParent();'), 'GLB removes the procedural scribe label');
  assert.ok(build.includes('const labelIndex = labelSprites.findIndex('), 'the procedural label leaves the LOD list');
  assert.ok(build.includes('staticPickables.push(scribeModel);'));
  assert.ok(build.includes("child.userData.entityId = 'entity_chancery_scribe';"));
  assert.ok(build.includes('runtimeRef.current.pickableObjects = ['), 'runtime pickables refresh after each GLB load');
  assert.ok(build.includes("'Chancery scribe GLB could not be loaded; the procedural Margin keeps the lacuna.'"));
  assert.ok(build.includes("'THE MARGIN',\n      '#D8B06A',\n      2.02,\n      'Scribe of the Lacuna',"), 'procedural fallback label is THE MARGIN');
  assert.ok(build.includes('chanceryScribeFallback = buildArticulatedHumanoid('), 'procedural hooded fallback is built');
  assert.ok(build.includes('chanceryScribeFallback.root.visible = false;') && build.includes('chanceryScribeFallback.root.add(chanceryScribeTablet);'));
  // Labels: the hall gets the only district plate; actors stay close-up.
  assert.ok(build.includes("addStaticLabel(\n      chanceryScribeSlot,\n      'THE MARGIN',"), 'scribe label is attached to the swap-ready slot');
  assert.ok(build.includes("addStaticLabel(\n      chanceryMarkusSlot,\n      'MARKUS VELLUS',"), 'Markus label is attached to the swap-ready slot');
  assert.ok(world.includes('chanceryMarkusDisposed = true;'), 'cleanup sets the Markus dispose flag');
  assert.ok(world.includes('chanceryScribeDisposed = true;'), 'cleanup sets the scribe dispose flag');
}],
  ['the Chancery assets resolve on disk and the GLB swap contract is complete', async () => {
  const world = await readWorld();

  // Dossier plates resolve and exist on disk.
  assert.equal(ASSET_PATHS.officeMarkusAuditArt, '/src/assets/images/office_chancery_markus_vellus_audit.jpg');
  assert.equal(ASSET_PATHS.loreInfiltration, '/src/assets/images/lore_infiltration.jpg');
  assert.equal(ASSET_PATHS.markusPortrait, '/src/assets/images/portrait_markus_vellus_1796062837862.jpg');
  for (const asset of [
    'src/assets/images/office_chancery_markus_vellus_audit.jpg',
    'src/assets/images/lore_infiltration.jpg',
    'src/assets/images/portrait_markus_vellus_1796062837862.jpg',
  ]) {
    assert.equal(existsSync(new URL(`../../${asset}`, import.meta.url)), true, `${asset} exists`);
  }

  // Both GLBs the district loads exist at the requested paths.
  for (const model of ['markus_vellus.glb', 'chancery_scribe.glb']) {
    assert.equal(
      existsSync(new URL(`../../public/models/${model}`, import.meta.url)),
      true,
      `public/models/${model} exists`,
    );
  }

  // The success path still hides the fallback + removes its label; failure
  // keeps the fallback and never sets data-scribe-loaded (checked in the build test).
  const buildStart = world.indexOf('7a5. THE CHANCERY OF THE VEIL');
  const buildEnd = world.indexOf('7b. CIVIC QUARTER');
  const build = world.slice(buildStart, buildEnd);
  const scribeLoadIndex = build.indexOf("'/models/chancery_scribe.glb'");
  const scribeBlock = build.slice(scribeLoadIndex, scribeLoadIndex + 3600);
  assert.ok(scribeBlock.includes('chanceryScribeFallback.root.visible = false;'));
  assert.ok(scribeBlock.includes("containerRef.current?.setAttribute('data-scribe-loaded', '1');"));
  assert.ok(scribeBlock.indexOf('data-scribe-loaded') < scribeBlock.indexOf('Chancery scribe GLB could not be loaded'), 'data-scribe-loaded is set only inside the success callback');
  assert.ok(world.includes("if (chanceryScribeDisposed) return;"), 'a disposed world ignores a late scribe GLB load');
  assert.ok(world.includes("if (chanceryMarkusDisposed) return;"), 'a disposed world ignores a late Markus GLB load');
}],
];







test('chanceryStory.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'chanceryStory.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
