// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applySchoolReceipt,
  gangWitnessFear,
  isSchoolReceiptEntry,
  recentSchoolReceiptEntries,
  SCHOOL_RECEIPT_DEEDS,
  SCHOOL_RECEIPT_FACE_MAX,
  SCHOOL_RECEIPT_HEADLINE_MAX,
  SCHOOL_RECEIPT_TABLE,
  schoolReceiptBeliefLine,
  schoolReceiptChronicleEntry,
  schoolReceiptForDeed,
  schoolReceiptSumBelief,
  type SchoolReceipt,
  type SchoolReceiptDeed,
  type SchoolReceiptInput,
} from './schoolReceipts';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, PolityChronicleEntry } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const campaign = (): CampaignState => createInitialCampaign(PROFILE);

const MADCHEN_DEEDS: SchoolReceiptDeed[] = [
  'humiliate', 'assassinate', 'sabotage', 'bombing', 'assassination',
  'kidnapping', 'arson', 'garrison_turn', 'spectacle_execution',
];
const JUNGEN_DEEDS: SchoolReceiptDeed[] = [
  'zersetzung', 'torture', 'talk', 'extort', 'intimidate', 'hire_actors',
  'destroy_character', 'seizure', 'petition',
];
const REAL_DEEDS: SchoolReceiptDeed[] = [...MADCHEN_DEEDS, ...JUNGEN_DEEDS].filter((deed) => deed !== 'petition');

function receiptOf(input: SchoolReceiptInput): SchoolReceipt {
  const receipt = schoolReceiptForDeed(input);
  assert.ok(receipt, 'expected a receipt for ' + JSON.stringify({ school: input.school, deed: input.deed }));
  return receipt;
}

function plain(belief: { trust: number; fear: number; resentment: number }) {
  return { trust: belief.trust, fear: belief.fear, resentment: belief.resentment };
}

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['the table holds one deed per school action and the Mädchen charge is no longer zero', () => {
    assert.deepEqual([...SCHOOL_RECEIPT_DEEDS].sort(), [...MADCHEN_DEEDS, ...JUNGEN_DEEDS].sort());
    for (const deed of SCHOOL_RECEIPT_DEEDS) {
      const def = SCHOOL_RECEIPT_TABLE[deed];
      assert.equal(def.deed, deed);
      assert.equal(def.school, MADCHEN_DEEDS.includes(deed) ? 'madchen' : 'jungen');
      assert.ok(def.label.length > 0, deed + ' has a label');
      assert.ok(def.phrase.includes('{target}'), deed + ' phrase names the target');
      for (const axis of ['trust', 'fear', 'resentment'] as const) {
        assert.ok(Number.isInteger(def.belief[axis]), deed + '.' + axis + ' is a whole number');
      }
      if (deed !== 'petition') {
        const weight = Math.abs(def.belief.trust) + Math.abs(def.belief.fear) + Math.abs(def.belief.resentment);
        assert.ok(weight > 0, deed + ' moves at least one register (the Wave 117 zero is closed)');
      }
    }
    // The canonical Mädchen charge (Wave 117 finding F1: the strike table was {0,0,0}).
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.humiliate.belief), { trust: 0, fear: 0, resentment: 2 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.assassinate.belief), { trust: -1, fear: 2, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.sabotage.belief), { trust: 0, fear: 1, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.bombing.belief), { trust: -1, fear: 1, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.assassination.belief), { trust: -1, fear: 2, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.kidnapping.belief), { trust: -1, fear: 0, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.arson.belief), { trust: -1, fear: 1, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.garrison_turn.belief), { trust: -1, fear: 0, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.spectacle_execution.belief), { trust: 0, fear: 0, resentment: 2 });
    // The Junge strike table (jungeTargetOps.ts:352-445): zersetzung and torture.
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.zersetzung.belief), { trust: -1, fear: 0, resentment: 1 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.torture.belief), { trust: 0, fear: 2, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.talk.belief), { trust: -1, fear: 0, resentment: 1 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.extort.belief), { trust: 0, fear: 1, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.intimidate.belief), { trust: 0, fear: 2, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.hire_actors.belief), { trust: -1, fear: 0, resentment: 2 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.destroy_character.belief), { trust: -2, fear: 1, resentment: 3 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.seizure.belief), { trust: 0, fear: 1, resentment: 0 });
    assert.deepEqual(plain(SCHOOL_RECEIPT_TABLE.petition.belief), { trust: 0, fear: 0, resentment: 0 });
    // Witness defaults: the city saw these; it did not see those.
    for (const deed of ['humiliate', 'assassinate', 'bombing', 'assassination', 'arson', 'spectacle_execution'] as const) {
      assert.equal(SCHOOL_RECEIPT_TABLE[deed].witness, 'public', deed + ' is a public deed');
    }
    for (const deed of ['sabotage', 'kidnapping', 'garrison_turn'] as const) {
      assert.equal(SCHOOL_RECEIPT_TABLE[deed].witness, 'none', deed + ' is a silent deed');
    }
    for (const deed of JUNGEN_DEEDS) {
      assert.equal(SCHOOL_RECEIPT_TABLE[deed].witness, 'none', deed + ' is never a public witness');
    }
    // The whisper table: every Junge deed whispers except the seizure, which is done in the dark.
    for (const deed of JUNGEN_DEEDS) {
      assert.equal(SCHOOL_RECEIPT_TABLE[deed].whisper, deed !== 'seizure', deed + ' whisper flag');
    }
    for (const deed of MADCHEN_DEEDS) assert.equal(SCHOOL_RECEIPT_TABLE[deed].whisper, false);
  }],

  ['a landed deed prints one receipt, a failed roll prints nothing, and a cross-school deed is refused', () => {
    for (const deed of REAL_DEEDS) {
      const school = SCHOOL_RECEIPT_TABLE[deed].school;
      assert.ok(schoolReceiptForDeed({ school, deed, landed: true, actorName: 'Livia Vex', targetName: 'Tribune Cassius' }));
      assert.ok(schoolReceiptForDeed({ school, deed, actorName: 'Livia Vex', targetName: 'Tribune Cassius' }), 'landed defaults to true');
      assert.equal(schoolReceiptForDeed({ school, deed, landed: false, actorName: 'Livia Vex', targetName: 'Tribune Cassius' }), null, deed + ' failed roll must print nothing');
    }
    assert.equal(schoolReceiptForDeed({ school: 'madchen', deed: 'zersetzung' }), null);
    assert.equal(schoolReceiptForDeed({ school: 'jungen', deed: 'humiliate' }), null);
    assert.equal(schoolReceiptForDeed({ school: 'jungen', deed: 'assassinate' }), null);
    assert.equal(schoolReceiptForDeed({ school: 'madchen', deed: 'torture' }), null);
    assert.equal(schoolReceiptForDeed(null as unknown as SchoolReceiptInput), null);
    assert.equal(schoolReceiptForDeed({} as SchoolReceiptInput), null);
    assert.equal(schoolReceiptForDeed({ school: 'madchen', deed: 'nonsense' as SchoolReceiptDeed }), null);
    assert.equal(schoolReceiptForDeed({ school: 'elf' as SchoolReceiptInput['school'], deed: 'humiliate' }), null);
    assert.equal(schoolReceiptForDeed({ school: 'jungen', deed: 'toString' as SchoolReceiptDeed }), null, 'prototype keys are not deeds');
    // One landed deed => exactly one new receipt entry on the chronicle.
    const before = campaign();
    const landed = schoolReceiptForDeed({ school: 'madchen', deed: 'humiliate', actorName: 'Livia Vex', targetName: 'Tribune Cassius', cycle: before.cycle });
    assert.ok(landed);
    const after = applySchoolReceipt(before, landed);
    assert.equal(recentSchoolReceiptEntries(after, 10).length, 1);
    assert.equal(recentSchoolReceiptEntries(before, 10).length, 0, 'an untouched campaign carries no receipt');
  }],

  ['every headline ends with its printed belief delta, names its target and fits the 140 budget', () => {
    for (const deed of REAL_DEEDS) {
      const def = SCHOOL_RECEIPT_TABLE[deed];
      const r = receiptOf({ school: def.school, deed, actorName: 'Livia Vex', targetName: 'Tribune Cassius', cycle: 7 });
      assert.ok(r.headline.length <= SCHOOL_RECEIPT_HEADLINE_MAX, deed + ' headline is ' + r.headline.length + ' chars: ' + r.headline);
      assert.ok(r.headline.endsWith(' (' + r.beliefLine + ')'), deed + ' headline must end with the delta: ' + r.headline);
      assert.ok(r.headline.includes('Tribune Cassius'), deed + ' headline names the target');
      assert.ok(r.headline.startsWith(r.headline.slice(0, 1)) && !/undefined|null|NaN/.test(r.headline), deed + ' headline is clean');
      assert.ok(r.shortHeadline.length <= SCHOOL_RECEIPT_FACE_MAX);
      assert.equal(r.shortHeadline, def.label + ' — Tribune Cassius');
      assert.notEqual(r.beliefLine, 'no belief moved', deed + ' prints a real delta');
      assert.equal(r.cycle, 7);
      assert.ok(r.id.startsWith('school_receipt_' + def.school + '_' + deed + '_7_'), 'id: ' + r.id);
      assert.equal(r.deed, deed);
      assert.equal(r.school, def.school);
      assert.equal(r.label, def.label);
      assert.equal(r.targetName, 'Tribune Cassius');
    }
    assert.equal(schoolReceiptBeliefLine({ trust: 0, fear: 0, resentment: 0 }), 'no belief moved');
    assert.equal(schoolReceiptBeliefLine({ trust: 2, fear: -1, resentment: 0 }), 'trust +2, fear -1');
    assert.equal(schoolReceiptBeliefLine(null), 'no belief moved');
  }],

  ['the city names the hand only when someone saw; silence never names it', () => {
    const seen = receiptOf({ school: 'madchen', deed: 'humiliate', actorName: 'Livia Vex', targetName: 'Tribune Cassius' });
    assert.equal(seen.witness, 'public');
    assert.equal(seen.blamed, 'Livia Vex');
    assert.equal(seen.actorName, 'Livia Vex');
    assert.ok(seen.headline.startsWith('Livia Vex — '), seen.headline);
    assert.equal(seen.witnessLine, 'Livia Vex is named.');
    assert.ok(!seen.headline.startsWith('A whisper'));

    const silent = receiptOf({ school: 'madchen', deed: 'sabotage', actorName: 'Livia Vex', targetName: 'Tribune Cassius' });
    assert.equal(silent.witness, 'none');
    assert.equal(silent.blamed, null);
    assert.equal(silent.actorName, 'Livia Vex', 'the caller knows the hand');
    assert.ok(!silent.headline.includes('Livia Vex'), 'but the city does not: ' + silent.headline);
    assert.ok(silent.headline.includes('no one knows who was there'));
    assert.equal(silent.witnessLine, 'No one knows who was there.');
    assert.ok(!silent.headline.startsWith('A whisper'));

    // Explicit overrides are honoured both ways.
    const draggedIntoLight = receiptOf({ school: 'madchen', deed: 'sabotage', actorName: 'Livia Vex', targetName: 'Tribune Cassius', witness: 'public' });
    assert.equal(draggedIntoLight.witness, 'public');
    assert.equal(draggedIntoLight.blamed, 'Livia Vex');
    assert.ok(draggedIntoLight.headline.startsWith('Livia Vex — Sabotage in Tribune Cassius:'));
    const hushed = receiptOf({ school: 'madchen', deed: 'humiliate', actorName: 'Livia Vex', targetName: 'Tribune Cassius', witness: 'none' });
    assert.equal(hushed.witness, 'none');
    assert.equal(hushed.blamed, null);
    assert.ok(!hushed.headline.includes('Livia Vex'));

    const anonymous = receiptOf({ school: 'madchen', deed: 'arson', targetName: 'Tribune Cassius' });
    assert.equal(anonymous.witness, 'public');
    assert.equal(anonymous.actorName, null);
    assert.equal(anonymous.blamed, null);
    assert.equal(anonymous.witnessLine, 'The city names no one.');
    assert.ok(!/undefined|null|NaN/.test(anonymous.headline));

    // The Junge is never named by the whisper, even when the caller passes him.
    for (const deed of ['zersetzung', 'torture', 'talk', 'extort', 'intimidate', 'hire_actors', 'destroy_character', 'petition'] as const) {
      const whisper = receiptOf({ school: 'jungen', deed, actorName: 'Octavius Vex', targetName: 'Tribune Cassius', witness: 'public' });
      assert.notEqual(whisper.blamed, 'Octavius Vex', deed + ' whisper must not blame the Junge');
    }
    const whisper = receiptOf({ school: 'jungen', deed: 'zersetzung', actorName: 'Octavius Vex', targetName: 'Tribune Cassius' });
    assert.equal(whisper.witness, 'none');
    assert.equal(whisper.blamed, null);
    assert.ok(whisper.headline.startsWith('A whisper in the Civic Quarter: '), whisper.headline);
    assert.ok(!whisper.headline.includes('Octavius Vex'));
    assert.equal(whisper.witnessLine, 'No one knows who was there.');
  }],

  ['the gang is the witness a whisper needs: +1 fear at 1-2 brothers, +2 at 3-4, capped at four', () => {
    assert.equal(gangWitnessFear(0), 0);
    assert.equal(gangWitnessFear(1), 1);
    assert.equal(gangWitnessFear(2), 1);
    assert.equal(gangWitnessFear(3), 2);
    assert.equal(gangWitnessFear(4), 2);
    assert.equal(gangWitnessFear(9), 2, 'never more than four brothers count');
    assert.equal(gangWitnessFear(-3), 0);
    assert.equal(gangWitnessFear(Number.NaN), 0);

    const lone = receiptOf({ school: 'jungen', deed: 'zersetzung', actorName: 'Octavius Vex', targetName: 'Tribune Cassius', gang: 0 });
    assert.equal(lone.witness, 'none');
    assert.equal(lone.gang, 0);
    assert.deepEqual(plain(lone.belief), { trust: -1, fear: 0, resentment: 1 });
    assert.ok(lone.headline.startsWith('A whisper in the Civic Quarter: '));

    const one = receiptOf({ school: 'jungen', deed: 'zersetzung', targetName: 'Tribune Cassius', gang: 1 });
    assert.equal(one.witness, 'gang');
    assert.equal(one.gang, 1);
    assert.equal(one.blamed, null);
    assert.deepEqual(plain(one.belief), { trust: -1, fear: 1, resentment: 1 });
    assert.ok(one.headline.startsWith('A whisper in the Civic Quarter, backed by 1 of his brothers: '), one.headline);
    assert.ok(one.headline.endsWith(' (trust -1, fear +1, resentment +1)'));
    assert.equal(one.witnessLine, 'The whisper is backed by 1 of his brothers.');

    const two = receiptOf({ school: 'jungen', deed: 'zersetzung', targetName: 'Tribune Cassius', gang: 2 });
    assert.deepEqual(plain(two.belief), { trust: -1, fear: 1, resentment: 1 });
    const three = receiptOf({ school: 'jungen', deed: 'zersetzung', targetName: 'Tribune Cassius', gang: 3 });
    assert.deepEqual(plain(three.belief), { trust: -1, fear: 2, resentment: 1 });
    assert.ok(three.headline.includes('backed by 3 of his brothers'));
    const four = receiptOf({ school: 'jungen', deed: 'zersetzung', targetName: 'Tribune Cassius', gang: 4 });
    assert.deepEqual(plain(four.belief), { trust: -1, fear: 2, resentment: 1 });
    const nine = receiptOf({ school: 'jungen', deed: 'zersetzung', targetName: 'Tribune Cassius', gang: 9 });
    assert.equal(nine.gang, 4);
    assert.deepEqual(plain(nine.belief), plain(four.belief));
    // The bonus adds on top of whatever the deed already cost: torture is fear +2, gang of three makes it +4.
    const torture = receiptOf({ school: 'jungen', deed: 'torture', targetName: 'Tribune Cassius', gang: 3 });
    assert.deepEqual(plain(torture.belief), { trust: 0, fear: 4, resentment: 0 });
    assert.ok(torture.headline.endsWith(' (fear +4)'));

    // Explicit witnesses win: a hushed gang gives no bonus; a gang of none falls back to silence.
    const hushed = receiptOf({ school: 'jungen', deed: 'zersetzung', targetName: 'Tribune Cassius', gang: 4, witness: 'none' });
    assert.equal(hushed.witness, 'none');
    assert.equal(hushed.gang, 0);
    assert.deepEqual(plain(hushed.belief), { trust: -1, fear: 0, resentment: 1 });
    assert.ok(!hushed.headline.includes('backed by'));
    const emptyGang = receiptOf({ school: 'jungen', deed: 'zersetzung', targetName: 'Tribune Cassius', gang: 0, witness: 'gang' });
    assert.equal(emptyGang.witness, 'none');
    assert.ok(emptyGang.headline.startsWith('A whisper in the Civic Quarter: '));

    // A Mädchen deed never becomes a gang whisper: the gang is the Junge's alone.
    const madchen = receiptOf({ school: 'madchen', deed: 'sabotage', targetName: 'Tribune Cassius', gang: 4 });
    assert.equal(madchen.witness, 'none');
    assert.equal(madchen.gang, 0);
    assert.deepEqual(plain(madchen.belief), { trust: 0, fear: 1, resentment: 0 });
  }],

  ['a four-target mission board prints one petition receipt carrying the summed delta', () => {
    const deltas = [
      SCHOOL_RECEIPT_TABLE.talk.belief,
      SCHOOL_RECEIPT_TABLE.talk.belief,
      SCHOOL_RECEIPT_TABLE.intimidate.belief,
      SCHOOL_RECEIPT_TABLE.destroy_character.belief,
    ];
    const total = schoolReceiptSumBelief(deltas);
    assert.deepEqual(plain(total), { trust: -4, fear: 3, resentment: 5 });
    assert.deepEqual(schoolReceiptSumBelief([]), { trust: 0, fear: 0, resentment: 0 });
    assert.deepEqual(schoolReceiptSumBelief(null), { trust: 0, fear: 0, resentment: 0 });
    assert.deepEqual(schoolReceiptSumBelief([{ fear: 2 }, null, { trust: 3 }]), { trust: 3, fear: 2, resentment: 0 });
    assert.deepEqual(schoolReceiptSumBelief([{ trust: Number.NaN, fear: 1 } as unknown as { trust: number }]), { trust: 0, fear: 1, resentment: 0 });

    const r = receiptOf({ school: 'jungen', deed: 'petition', targetName: '4 names broken', actorName: 'Octavius Vex', belief: total, cycle: 9 });
    assert.deepEqual(plain(r.belief), { trust: -4, fear: 3, resentment: 5 });
    assert.equal(r.beliefLine, 'trust -4, fear +3, resentment +5');
    assert.ok(r.headline.startsWith('A whisper in the Civic Quarter: '), r.headline);
    assert.ok(r.headline.includes('4 names broken'));
    assert.ok(r.headline.endsWith(' (trust -4, fear +3, resentment +5)'), r.headline);
    assert.ok(r.headline.length <= SCHOOL_RECEIPT_HEADLINE_MAX);
    assert.equal(r.targetName, '4 names broken');
    assert.equal(r.shortHeadline, 'Petition — 4 names broken');
    assert.equal(r.witness, 'none');
    assert.equal(r.blamed, null);
    assert.equal(schoolReceiptForDeed({ school: 'jungen', deed: 'petition', belief: total, landed: false }), null, 'a failed petition prints nothing');
    // The override is printed verbatim (gang 0 here), and a gang still adds its fear on top of it.
    const override = receiptOf({ school: 'jungen', deed: 'torture', targetName: 'Tribune Cassius', belief: { fear: 5 } });
    assert.deepEqual(plain(override.belief), { trust: 0, fear: 5, resentment: 0 });
    assert.ok(override.headline.endsWith(' (fear +5)'));
    const withGang = receiptOf({ school: 'jungen', deed: 'petition', targetName: '4 names broken', belief: total, gang: 3 });
    assert.deepEqual(plain(withGang.belief), { trust: -4, fear: 5, resentment: 5 });
    assert.ok(withGang.headline.includes('backed by 3 of his brothers'));
    assert.ok(withGang.headline.endsWith(' (trust -4, fear +5, resentment +5)'));
  }],

  ['long names are cut at a word boundary and the belief suffix always survives', () => {
    const longActor = 'Livia '.repeat(60).trim();
    const longTarget = 'Quintus '.repeat(40).trim();
    const r = receiptOf({ school: 'madchen', deed: 'humiliate', actorName: longActor, targetName: longTarget });
    assert.ok(r.headline.length <= SCHOOL_RECEIPT_HEADLINE_MAX, 'headline is ' + r.headline.length);
    assert.ok(r.headline.endsWith(' (resentment +2)'), r.headline);
    assert.ok(r.headline.includes('…'));
    assert.ok(!r.headline.includes('  '));
    assert.ok(!/undefined|null|NaN/.test(r.headline + r.shortHeadline));
    assert.ok(r.shortHeadline.length <= SCHOOL_RECEIPT_FACE_MAX);
    assert.ok(r.shortHeadline.endsWith('…'));
    assert.ok(r.shortHeadline.startsWith('Humiliate — '));

    const junge = receiptOf({ school: 'jungen', deed: 'destroy_character', targetName: longTarget, gang: 4 });
    assert.ok(junge.headline.length <= SCHOOL_RECEIPT_HEADLINE_MAX, 'headline is ' + junge.headline.length);
    assert.ok(junge.headline.endsWith(' (trust -2, fear +3, resentment +3)'), junge.headline);
    assert.ok(junge.headline.includes('…'));
    assert.equal(junge.beliefLine, 'trust -2, fear +3, resentment +3');

    // The suffix is what survives first: a 300-char actor cannot push the delta off the page.
    const huge = receiptOf({ school: 'madchen', deed: 'assassinate', actorName: 'Xavier '.repeat(50), targetName: 'Cassius' });
    assert.ok(huge.headline.length <= SCHOOL_RECEIPT_HEADLINE_MAX);
    assert.ok(huge.headline.endsWith(' (trust -1, fear +2)'), huge.headline);
  }],

  ['names are cleaned, empty names fall back, and junk never prints undefined', () => {
    const messy = receiptOf({ school: 'madchen', deed: 'humiliate', actorName: '  Livia\n\n Vex  ', targetName: ' Tribune\tCassius ' });
    assert.equal(messy.actorName, 'Livia Vex');
    assert.equal(messy.targetName, 'Tribune Cassius');
    assert.ok(messy.headline.startsWith('Livia Vex — Tribune Cassius is humiliated'), messy.headline);

    const noTarget = receiptOf({ school: 'madchen', deed: 'humiliate', actorName: 'Livia Vex' });
    assert.equal(noTarget.targetName, 'the target');
    assert.ok(noTarget.headline.includes('Livia Vex — the target is humiliated'), noTarget.headline);

    const bare = receiptOf({ school: 'madchen', deed: 'bombing' });
    assert.equal(bare.actorName, null);
    assert.equal(bare.targetName, 'the target');
    assert.equal(bare.blamed, null);
    assert.equal(bare.witnessLine, 'The city names no one.');
    assert.ok(!/undefined|null|NaN/.test(bare.headline + ' ' + bare.shortHeadline + ' ' + bare.witnessLine), bare.headline);
    assert.ok(bare.headline.startsWith('the target') || bare.headline.includes('the target'));

    const junk = receiptOf({
      school: 'jungen',
      deed: 'torture',
      actorName: 42 as unknown as string,
      targetName: { name: 'x' } as unknown as string,
      belief: { fear: Number.NaN } as unknown as { fear: number },
      cycle: 'x' as unknown as number,
    });
    assert.equal(junk.actorName, null);
    assert.equal(junk.targetName, 'the target');
    assert.equal(junk.beliefLine, 'no belief moved');
    assert.ok(junk.headline.endsWith(' (no belief moved)'), junk.headline);
    assert.equal(junk.cycle, null);
    assert.ok(junk.id.includes('_x_'), junk.id);
    assert.ok(!/undefined|null|NaN/.test(junk.headline + ' ' + junk.shortHeadline + ' ' + junk.witnessLine));

    const noCycle = receiptOf({ school: 'madchen', deed: 'arson', targetName: 'Tribune Cassius' });
    assert.equal(noCycle.cycle, null);
    assert.ok(noCycle.id.startsWith('school_receipt_madchen_arson_x_'), noCycle.id);
  }],

  ['the chronicle entry is one civic_life act carrying the headline, the belief and the witness', () => {
    const base = campaign();
    const r = receiptOf({ school: 'madchen', deed: 'humiliate', actorName: 'Livia Vex', targetName: 'Tribune Cassius', cycle: base.cycle });
    const entry = schoolReceiptChronicleEntry(r, base);
    const count = base.polityChronicle?.length ?? 0;
    assert.equal(entry.id, r.id + '_' + count);
    assert.ok(entry.id.startsWith('school_receipt_'));
    assert.equal(entry.cycle, base.cycle);
    assert.equal(entry.tick, base.polityTick);
    assert.deepEqual(entry.speakers, ['The Acta Diurna']);
    assert.equal(entry.kind, 'civic_life');
    assert.equal(entry.headline, r.headline);
    assert.equal(entry.body, 'The city believes: resentment +2. Livia Vex is named.');
    assert.ok(!/undefined|null|NaN/.test(entry.headline + ' ' + entry.body));
    assert.equal(isSchoolReceiptEntry(entry), true);
    // The existing chronicle entry (the vetting summons) is not a receipt.
    assert.equal(isSchoolReceiptEntry(base.polityChronicle[0]), false);
    assert.equal(isSchoolReceiptEntry(null), false);
    assert.equal(isSchoolReceiptEntry({}), false);
    assert.equal(isSchoolReceiptEntry('school_receipt_x'), false);
    // A busy chronicle lengthens the id, so two receipts never collide.
    const longer = { ...base, polityChronicle: [...(base.polityChronicle ?? []), entry] };
    assert.equal(schoolReceiptChronicleEntry(r, longer).id, r.id + '_' + (count + 1));
    // A hushed receipt carries the silence into the body.
    const quiet = receiptOf({ school: 'madchen', deed: 'sabotage', targetName: 'Tribune Cassius' });
    const quietEntry = schoolReceiptChronicleEntry(quiet, base);
    assert.equal(quietEntry.body, 'The city believes: fear +1. No one knows who was there.');
  }],

  ['applySchoolReceipt adds the delta once, prepends the act and never mutates the campaign', () => {
    const base = campaign();
    const before = JSON.stringify(base);
    const r = receiptOf({ school: 'madchen', deed: 'humiliate', actorName: 'Livia Vex', targetName: 'Tribune Cassius', cycle: base.cycle });
    const after = applySchoolReceipt(base, r);
    assert.notEqual(after, base);
    assert.deepEqual(plain(after.propagandaBelief!), { trust: 0, fear: 0, resentment: 2 });
    assert.equal(after.propagandaBelief!.resentment, (base.propagandaBelief?.resentment ?? 0) + 2);
    assert.equal(after.polityChronicle.length, base.polityChronicle.length + 1);
    assert.equal(after.polityChronicle[0].id, r.id + '_' + base.polityChronicle.length);
    assert.equal(after.polityChronicle[0].headline, r.headline);
    assert.equal(after.polityChronicle[0].kind, 'civic_life');
    assert.equal(after.polityChronicle[1].id, base.polityChronicle[0].id, 'older acts keep their order');
    assert.equal(JSON.stringify(base), before, 'the input campaign is untouched');
    assert.equal(base.propagandaBelief, undefined);

    // One receipt, one application: a second landed deed moves belief a second time.
    const twice = applySchoolReceipt(after, r);
    assert.equal(twice.propagandaBelief!.resentment, 4);
    assert.equal(twice.polityChronicle.length, base.polityChronicle.length + 2);
    assert.equal(twice.polityChronicle[0].id, r.id + '_' + after.polityChronicle.length);
    assert.notEqual(twice.polityChronicle[0].id, after.polityChronicle[0].id);

    // A failed roll hands null: nothing changes, not even the reference.
    assert.equal(applySchoolReceipt(base, null), base);
    assert.equal(applySchoolReceipt(base, undefined), base);

    // The clamp is the existing addPropagandaBelief one (-100..100).
    const nearClamp: CampaignState = { ...base, propagandaBelief: { trust: 98, fear: -100, resentment: 99 } };
    const hard = receiptOf({ school: 'jungen', deed: 'destroy_character', targetName: 'Tribune Cassius', gang: 4 });
    assert.deepEqual(plain(hard.belief), { trust: -2, fear: 3, resentment: 3 });
    const clamped = applySchoolReceipt(nearClamp, hard);
    assert.deepEqual(plain(clamped.propagandaBelief!), { trust: 96, fear: -97, resentment: 100 });
  }],

  ['the chronicle is capped at 28 and the Acta board reads the newest three receipts', () => {
    const base = campaign();
    const fillers: PolityChronicleEntry[] = Array.from({ length: 30 }, (_, i) => ({
      id: 'chron_x_' + i,
      cycle: 1,
      tick: i,
      speakers: ['X'],
      kind: 'civic_life',
      headline: 'Filler ' + i,
      body: 'b',
    }));
    const r1 = receiptOf({ school: 'madchen', deed: 'humiliate', actorName: 'Livia Vex', targetName: 'Tribune Cassius', cycle: base.cycle });
    const r2 = receiptOf({ school: 'madchen', deed: 'assassinate', actorName: 'Livia Vex', targetName: 'Brutus', cycle: base.cycle });
    const r3 = receiptOf({ school: 'jungen', deed: 'torture', targetName: 'Cassius', cycle: base.cycle });
    const r4 = receiptOf({ school: 'jungen', deed: 'zersetzung', targetName: 'Nerva', gang: 2, cycle: base.cycle });

    let full: CampaignState = { ...base, polityChronicle: fillers, propagandaBelief: undefined };
    full = applySchoolReceipt(full, r1);
    assert.equal(full.polityChronicle.length, 28, 'the chronicle stays capped at 28');
    assert.equal(full.polityChronicle[0].headline, r1.headline);
    assert.equal(full.polityChronicle[27].id, 'chron_x_26', 'the tail is trimmed, not reordered');

    let state: CampaignState = { ...base, propagandaBelief: undefined };
    state = applySchoolReceipt(state, r1);
    state = applySchoolReceipt(state, r2);
    state = applySchoolReceipt(state, r3);
    state = applySchoolReceipt(state, r4);
    assert.equal(recentSchoolReceiptEntries(state).length, 3, 'the default read is three');
    const three = recentSchoolReceiptEntries(state);
    assert.deepEqual(three.map((e) => e.headline), [r4.headline, r3.headline, r2.headline], 'newest first');
    assert.equal(recentSchoolReceiptEntries(state, 1).length, 1);
    assert.equal(recentSchoolReceiptEntries(state, 1)[0].headline, r4.headline);
    assert.equal(recentSchoolReceiptEntries(state, 0).length, 0);
    assert.equal(recentSchoolReceiptEntries(state, 10).length, 4);
    assert.ok(three.every((e) => isSchoolReceiptEntry(e)));
    assert.ok(!three.some((e) => e.headline === r1.headline), 'the oldest receipt is out of the board');
    assert.ok(recentSchoolReceiptEntries(base).length === 0);
    // Belief is the sum of the four printed receipts: trust -2, fear +5 (assassinate +2, torture +2, the gang-backed zersetzung +1), resentment +3 (humiliate 2, zersetzung 1).
    assert.deepEqual(plain(state.propagandaBelief!), { trust: -2, fear: 5, resentment: 3 });
    const sum = schoolReceiptSumBelief([r1.belief, r2.belief, r3.belief, r4.belief]);
    assert.deepEqual(plain(state.propagandaBelief!), plain(sum));
    assert.ok(recentSchoolReceiptEntries(state).every((e) => e.kind === 'civic_life' && e.headline.length <= SCHOOL_RECEIPT_HEADLINE_MAX));
  }],
];

test('schoolReceipts.test.ts — 11 cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in schoolReceipts.test.ts:\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) },
  );
});
