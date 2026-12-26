// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { addJungenDarkness, enrollInJungen, JUNGEN_DARKNESS_MAX } from './jungenEngine';
import {
  consumeJungenViceDose,
  doseJungeVice,
  JUNGEN_DOSE_TABLE,
  jungeDoseRefusal,
  pendingJungeDose,
} from './jungenOperations';
import type { CampaignState, DoctrinalOfficeId, DynastyHeir, SubstanceId } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id: 'heir_j',
  name: 'Octavius Vex',
  gender: 'male',
  // intellect + cunning = 16, exactly at the Jungen gate.
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Intrigue',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Shadow Intrigue',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  ...overrides,
});

const withHeir = (h: DynastyHeir): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dynasty: { ...base.dynasty, heirs: [h] } };
};

/** An enrolled Junge with stock — the office is deliberately not the Chemist's. */
const enrolled = (opts: {
  darkness?: number;
  psyche?: number;
  addiction?: number;
  ethicalDebt?: number;
  dinarii?: number;
  cycle?: number;
  stock?: Partial<Record<SubstanceId, number>>;
  office?: DoctrinalOfficeId;
  overrides?: Partial<DynastyHeir>;
} = {}): CampaignState => {
  const res = enrollInJungen(withHeir(heir(opts.overrides ?? {})), opts.overrides?.id ?? 'heir_j');
  assert.equal(res.ok, true, 'fixture enrolment succeeds');
  let state = opts.darkness
    ? addJungenDarkness(res.state, opts.overrides?.id ?? 'heir_j', opts.darkness)
    : res.state;
  state = {
    ...state,
    currentOfficeId: opts.office ?? 'aspirans',
    dinarii: opts.dinarii ?? 1000,
    cycle: opts.cycle ?? 5,
    alignment: { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: opts.ethicalDebt ?? 10 },
    viceState: {
      heat: 0,
      dealers: 2,
      comfortDistrict: false,
      lastStepCycle: 0,
      substances: {
        soma: { stock: opts.stock?.soma ?? 10, price: 18, quality: 55 },
        nectar: { stock: opts.stock?.nectar ?? 10, price: 35, quality: 65 },
        dust: { stock: opts.stock?.dust ?? 10, price: 70, quality: 75 },
      },
    },
  };
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) =>
        h.id === (opts.overrides?.id ?? 'heir_j')
          ? {
              ...h,
              ...(opts.psyche !== undefined ? { psyche: opts.psyche } : {}),
              ...(opts.addiction !== undefined ? { drugAddiction: opts.addiction } : {}),
            }
          : h
      ),
    },
  };
};

/** Mark a Junge's Zersetzung rite sealed, as a resolved rite would. */
const sealZersetzung = (state: CampaignState, heirId: string, cycle = 5): CampaignState => ({
  ...state,
  dynasty: {
    ...state.dynasty,
    heirs: state.dynasty.heirs.map((h) =>
      h.id === heirId
        ? {
            ...h,
            jungen: {
              ...h.jungen!,
              mindRites: {
                ...(h.jungen?.mindRites ?? {}),
                zersetzung: { sealed: true, cycle, targetId: 'target_x', beliefErosion: 10 },
              },
            },
          }
        : h
    ),
  },
});

/** Mark a Junge graduated, as the Elite latch would. */
const graduate = (state: CampaignState, heirId: string): CampaignState => ({
  ...state,
  dynasty: {
    ...state.dynasty,
    heirs: state.dynasty.heirs.map((h) =>
      h.id === heirId ? { ...h, jungen: { ...h.jungen!, graduated: true } } : h
    ),
  },
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the dosing table holds exactly the three vices with the documented rites and numbers', () => {
    assert.deepEqual(Object.keys(JUNGEN_DOSE_TABLE).sort(), ['dust', 'nectar', 'soma'], 'no fourth substance, no morphia');
    assert.deepEqual(
      { rite: JUNGEN_DOSE_TABLE.nectar.rite, darkness: JUNGEN_DOSE_TABLE.nectar.darkness, psyche: JUNGEN_DOSE_TABLE.nectar.psyche, dependence: JUNGEN_DOSE_TABLE.nectar.dependence },
      { rite: 'zersetzung', darkness: 6, psyche: -4, dependence: 12 },
      'Nectar: +6 darkness for the next Zersetzung, −4 psyche, +12 dependence'
    );
    assert.deepEqual(
      { rite: JUNGEN_DOSE_TABLE.soma.rite, darkness: JUNGEN_DOSE_TABLE.soma.darkness, psyche: JUNGEN_DOSE_TABLE.soma.psyche, dependence: JUNGEN_DOSE_TABLE.soma.dependence },
      { rite: 'interrogation', darkness: 4, psyche: -2, dependence: 0 },
      'Soma: +4 darkness for the next interrogation, −2 psyche'
    );
    assert.deepEqual(
      { rite: JUNGEN_DOSE_TABLE.dust.rite, darkness: JUNGEN_DOSE_TABLE.dust.darkness, psyche: JUNGEN_DOSE_TABLE.dust.psyche, dependence: JUNGEN_DOSE_TABLE.dust.dependence, ethical: JUNGEN_DOSE_TABLE.dust.ethical },
      { rite: 'torture', darkness: 8, psyche: -8, dependence: 0, ethical: -10 },
      'Dust: +8 darkness for the next torture act, −8 psyche, −10 ethical debt'
    );
    assert.equal('ethical' in JUNGEN_DOSE_TABLE.nectar, false, 'only Dust touches the alignment ledger');
  }],
  ['each dose consumes one stock, writes a pending ledger entry, and leaves darkness for its rite', () => {
    for (const id of ['nectar', 'soma', 'dust'] as SubstanceId[]) {
      const state = enrolled({ darkness: 20 });
      const res = doseJungeVice(state, 'heir_j', id);
      assert.equal(res.ok, true, id + ' dose succeeds');
      assert.equal(res.state.viceState!.substances[id].stock, 9, id + ' stock −1');
      for (const other of (['nectar', 'soma', 'dust'] as SubstanceId[]).filter((o) => o !== id)) {
        assert.equal(res.state.viceState!.substances[other].stock, 10, other + ' stock untouched');
      }
      const h = res.state.dynasty.heirs[0];
      assert.equal(h.jungen?.viceDoses?.length, 1, 'one dose on the ledger');
      const entry = h.jungen!.viceDoses![0];
      assert.equal(entry.substance, id);
      assert.equal(entry.mission, JUNGEN_DOSE_TABLE[id].rite, 'rite recorded as the mission');
      assert.equal(entry.bonus, JUNGEN_DOSE_TABLE[id].darkness);
      assert.equal(entry.cycle, 5, 'cycle recorded');
      assert.equal(entry.consumedCycle, undefined, 'pending until its rite resolves');
      assert.equal(h.jungen?.darkness, 20, id + ' darkness is untouched at purchase');
      assert.match(res.message, /pending/, 'the receipt says the darkness is pending');
      assert.equal(state.dynasty.heirs[0].jungen?.viceDoses?.length, 0, 'input campaign is not mutated');
      assert.equal(state.dynasty.heirs[0].jungen?.darkness, 20, 'input darkness is not mutated');
    }
  }],
  ['consuming a dose at the darkness ceiling clamps to 100 and still records the full bonus', () => {
    const state = enrolled({ darkness: 97 });
    const dosed = doseJungeVice(state, 'heir_j', 'dust');
    assert.equal(dosed.ok, true);
    assert.equal(dosed.state.dynasty.heirs[0].jungen?.darkness, 97, 'still pending: darkness untouched at purchase');
    const spent = consumeJungenViceDose(dosed.state, 'heir_j', 'torture');
    assert.equal(spent.consumed, true, 'the torture rite spends the Dust dose');
    assert.equal(spent.bonus, 8, 'the full Dust bonus is reported');
    assert.equal(spent.darknessBefore, 97);
    assert.equal(spent.darknessAfter, JUNGEN_DARKNESS_MAX, 'clamped at 100 when booked');
    assert.equal(spent.state.dynasty.heirs[0].jungen?.viceDoses?.[0].bonus, 8, 'the ledger keeps the full bonus');
    assert.equal(spent.state.dynasty.heirs[0].jungen?.viceDoses?.[0].consumedCycle, 5, 'stamped with the resolution cycle');
    assert.equal(spent.state.viceState!.substances.dust.stock, 9, 'the dose was consumed at purchase');
  }],
  ['one dose per Junge per cycle: the second of the cycle is refused, the next cycle opens again', () => {
    const state = enrolled({ darkness: 10 });
    const first = doseJungeVice(state, 'heir_j', 'nectar');
    assert.equal(first.ok, true);
    assert.equal(first.state.dynasty.heirs[0].jungen?.darkness, 10, 'Nectar books no darkness at purchase');
    const again = doseJungeVice(first.state, 'heir_j', 'soma');
    assert.equal(again.ok, false, 'a second dose in the same cycle is refused');
    assert.equal(again.state, first.state, 'refusal returns the campaign unchanged');
    assert.match(again.message, /already been dosed this cycle/);
    assert.equal(again.state.viceState!.substances.soma.stock, 10, 'no stock spent on the refusal');
    assert.equal(again.state.dynasty.heirs[0].jungen?.viceDoses?.length, 1, 'no second ledger entry');
    assert.equal(again.state.dynasty.heirs[0].jungen?.darkness, 10, 'no darkness booked by the refusal');

    const nextCycle: CampaignState = { ...first.state, cycle: first.state.cycle + 1 };
    const next = doseJungeVice(nextCycle, 'heir_j', 'soma');
    assert.equal(next.ok, true, 'the next cycle may be dosed again, for another rite');
    assert.equal(next.state.dynasty.heirs[0].jungen?.viceDoses?.length, 2);
    assert.deepEqual(next.state.dynasty.heirs[0].jungen?.viceDoses?.map((d) => d.cycle), [5, 6]);
    assert.equal(next.state.dynasty.heirs[0].jungen?.darkness, 10, 'neither pending dose has booked darkness yet');
  }],
  ['a dose given to one Junge does not gate his brother in the same cycle', () => {
    const base = enrolled();
    const second = heir({ id: 'heir_k', name: 'Lucius Vex' });
    let state: CampaignState = { ...base, dynasty: { ...base.dynasty, heirs: [...base.dynasty.heirs, second] } };
    state = enrollInJungen(state, 'heir_k').state;
    assert.equal(doseJungeVice(state, 'heir_j', 'nectar').ok, true);
    assert.equal(doseJungeVice(state, 'heir_k', 'soma').ok, true, 'the gate is per Junge, not per house');
  }],
  ['Nectar and Soma book their psyche and dependence side effects at purchase; Dust books psyche and ethical debt', () => {
    const nectar = doseJungeVice(enrolled({ darkness: 4, psyche: 100, addiction: 0 }), 'heir_j', 'nectar');
    assert.equal(nectar.ok, true);
    assert.equal(nectar.state.dynasty.heirs[0].psyche, 96, 'Nectar: −4 psyche');
    assert.equal(nectar.state.dynasty.heirs[0].drugAddiction, 12, 'Nectar: +12 dependence');
    assert.equal(nectar.state.dynasty.heirs[0].jungen?.viceDoses?.[0].psycheDelta, -4);
    assert.equal(nectar.state.dynasty.heirs[0].jungen?.viceDoses?.[0].dependenceDelta, 12);
    assert.equal(nectar.state.alignment.ethicalDebt, 10, 'Nectar leaves ethical debt alone');

    const soma = doseJungeVice(enrolled({ darkness: 4, psyche: 80, addiction: 0 }), 'heir_j', 'soma');
    assert.equal(soma.state.dynasty.heirs[0].psyche, 78, 'Soma: −2 psyche');
    assert.equal(soma.state.dynasty.heirs[0].drugAddiction, 0, 'Soma leaves dependence alone');
    assert.equal(soma.state.dynasty.heirs[0].jungen?.viceDoses?.[0].psycheDelta, -2);
    assert.equal(soma.state.dynasty.heirs[0].jungen?.viceDoses?.[0].dependenceDelta, undefined, 'no zero delta is booked');
    assert.equal(soma.state.alignment.ethicalDebt, 10);

    const dust = doseJungeVice(enrolled({ darkness: 4, psyche: 50, addiction: 0, ethicalDebt: 15 }), 'heir_j', 'dust');
    assert.equal(dust.state.dynasty.heirs[0].psyche, 42, 'Dust: −8 psyche');
    assert.equal(dust.state.alignment.ethicalDebt, 5, 'Dust: −10 ethical debt');
    assert.equal(dust.state.dynasty.heirs[0].drugAddiction, 0, 'Dust leaves dependence alone');
    assert.equal(dust.state.dynasty.heirs[0].jungen?.viceDoses?.[0].psycheDelta, -8);
    assert.equal(dust.state.dynasty.heirs[0].jungen?.viceDoses?.[0].ethicalDelta, -10);
  }],
  ['psyche, dependence and ethical debt are clamped to their bounds and the ledger records only what was applied', () => {
    const low = doseJungeVice(enrolled({ darkness: 2, psyche: 3, addiction: 95, ethicalDebt: 4 }), 'heir_j', 'dust');
    assert.equal(low.ok, true);
    assert.equal(low.state.dynasty.heirs[0].psyche, 0, 'psyche cannot fall below 0');
    assert.equal(low.state.dynasty.heirs[0].jungen?.viceDoses?.[0].psycheDelta, -3, 'only the applied −3 is booked');
    assert.equal(low.state.alignment.ethicalDebt, 0, 'ethical debt cannot fall below 0');
    assert.equal(low.state.dynasty.heirs[0].jungen?.viceDoses?.[0].ethicalDelta, -4, 'only the applied −4 is booked');
    assert.equal(low.state.dynasty.heirs[0].drugAddiction, 95, 'Dust adds no dependence');

    const maxed = doseJungeVice(enrolled({ darkness: 2, psyche: 100, addiction: 95 }), 'heir_j', 'nectar');
    assert.equal(maxed.ok, true);
    assert.equal(maxed.state.dynasty.heirs[0].drugAddiction, 100, 'dependence cannot rise above 100');
    assert.equal(maxed.state.dynasty.heirs[0].jungen?.viceDoses?.[0].dependenceDelta, 5, 'only the applied +5 is booked');
    assert.equal(maxed.state.dynasty.heirs[0].psyche, 96);
  }],
  ['an unknown substance — including the dropped morphia — is refused and spends nothing', () => {
    const state = enrolled({ darkness: 10 });
    for (const bad of ['morphia', 'bogus', '', 'Nectar']) {
      const res = doseJungeVice(state, 'heir_j', bad);
      assert.equal(res.ok, false, bad + ' is refused');
      assert.equal(res.state, state, 'refusal returns the campaign by reference');
      assert.match(res.message, /Unknown substance/);
    }
    assert.equal(state.dynasty.heirs[0].jungen?.viceDoses?.length, 0, 'no ledger entry');
    assert.equal(state.dynasty.heirs[0].jungen?.darkness, 10, 'no darkness change');
    assert.deepEqual(
      [state.viceState!.substances.soma.stock, state.viceState!.substances.nectar.stock, state.viceState!.substances.dust.stock],
      [10, 10, 10],
      'no stock spent'
    );
    assert.equal(state.dinarii, 1000, 'no dinarii spent');
  }],
  ['a boy who is not of the Jungen — or no heir at all — is refused', () => {
    const plain = withHeir(heir());
    const withVice: CampaignState = {
      ...plain,
      currentOfficeId: 'aspirans',
      dinarii: 1000,
      viceState: {
        heat: 0, dealers: 2, comfortDistrict: false, lastStepCycle: 0,
        substances: {
          soma: { stock: 10, price: 18, quality: 55 },
          nectar: { stock: 10, price: 35, quality: 65 },
          dust: { stock: 10, price: 70, quality: 75 },
        },
      },
    };
    const res = doseJungeVice(withVice, 'heir_j', 'nectar');
    assert.equal(res.ok, false, 'unenrolled heir refused');
    assert.equal(res.state, withVice);
    assert.match(res.message, /not of the Jungen/);
    assert.equal(res.state.viceState!.substances.nectar.stock, 10, 'stock untouched');
    assert.equal(res.state.dynasty.heirs[0].jungen?.viceDoses, undefined, 'no vice ledger is seeded on a refusal');

    const ghost = doseJungeVice(withVice, 'heir_missing', 'nectar');
    assert.equal(ghost.ok, false);
    assert.equal(ghost.state, withVice);
    assert.match(ghost.message, /No such heir/);

    const ok = doseJungeVice(enrolled({ darkness: 0 }), 'heir_j', 'nectar');
    assert.equal(ok.ok, true, 'the same boy once enrolled may be dosed');
  }],
  ['no stock refuses the dose before any state changes', () => {
    const empty = enrolled({ darkness: 10, stock: { nectar: 0 } });
    const res = doseJungeVice(empty, 'heir_j', 'nectar');
    assert.equal(res.ok, false);
    assert.equal(res.state, empty, 'campaign returned by reference');
    assert.match(res.message, /No Nectar left/);
    assert.equal(res.state.dynasty.heirs[0].jungen?.darkness, 10);
    assert.equal(res.state.dynasty.heirs[0].jungen?.viceDoses?.length, 0);
    assert.equal(res.state.dinarii, 1000, 'nothing charged when refused');

    const noVice: CampaignState = { ...enrolled({ darkness: 10 }), viceState: undefined };
    const bare = doseJungeVice(noVice, 'heir_j', 'soma');
    assert.equal(bare.ok, false, 'a campaign without a vice economy has no stock to spend');
    assert.equal(bare.state, noVice);
  }],
  ['the dose costs the substance price × current darkness / 20 in dinarii', () => {
    // Nectar price 35, darkness 20 → 35 × 20 / 20 = 35 DA.
    const at20 = doseJungeVice(enrolled({ darkness: 20, dinarii: 1000 }), 'heir_j', 'nectar');
    assert.equal(at20.ok, true);
    assert.equal(at20.state.dinarii, 965, '35 DA charged at darkness 20');
    // Dust price 70, darkness 10 → 70 × 10 / 20 = 35 DA.
    const dust = doseJungeVice(enrolled({ darkness: 10, dinarii: 100 }), 'heir_j', 'dust');
    assert.equal(dust.ok, true);
    assert.equal(dust.state.dinarii, 65, '70 × 10 / 20 = 35 DA charged');
    // Soma price 18, darkness 13 → 11.7 → 12 DA (rounded to whole dinarii).
    const soma = doseJungeVice(enrolled({ darkness: 13, dinarii: 100 }), 'heir_j', 'soma');
    assert.equal(soma.ok, true);
    assert.equal(soma.state.dinarii, 88, '11.7 DA rounds to 12');
    // Darkness 0 → 0 DA: the first dose is free.
    const free = doseJungeVice(enrolled({ darkness: 0, dinarii: 1000 }), 'heir_j', 'soma');
    assert.equal(free.ok, true);
    assert.equal(free.state.dinarii, 1000, 'price × 0 / 20 = 0 DA');

    const broke = enrolled({ darkness: 20, dinarii: 10 });
    const refused = doseJungeVice(broke, 'heir_j', 'nectar');
    assert.equal(refused.ok, false, 'cannot pay the 35 DA dose with 10 DA');
    assert.equal(refused.state, broke, 'refusal spends nothing');
    assert.match(refused.message, /Not enough dinarii/);
    assert.equal(refused.state.viceState!.substances.nectar.stock, 10, 'no stock spent on the refusal');
    assert.equal(refused.state.dynasty.heirs[0].jungen?.darkness, 20, 'no darkness on the refusal');
  }],
  ['a graduated Junge has no rite left to spend a dose on, so the tray refuses him', () => {
    const state = enrolled({ darkness: 30 });
    const graduated = graduate(state, 'heir_j');
    const res = doseJungeVice(graduated, 'heir_j', 'soma');
    assert.equal(res.ok, false, 'graduation closes the dosing tray');
    assert.equal(res.state, graduated, 'refusal returns the campaign by reference');
    assert.match(res.message, /has graduated/);
    assert.equal(res.state.dynasty.heirs[0].jungen?.graduated, true, 'the Elite latch is preserved');
    assert.equal(res.state.dynasty.heirs[0].jungen?.darkness, 30);
    assert.equal(res.state.viceState!.substances.soma.stock, 10, 'no stock spent');
    assert.equal(res.state.dinarii, 1000, 'no dinarii spent');
    assert.equal(res.state.dynasty.heirs[0].jungen?.viceDoses?.length, 0, 'no ledger entry');
  }],
  ['a rite already sealed cannot spend a dose, so its substance is refused while an open rite is still dosed', () => {
    const sealed = sealZersetzung(enrolled({ darkness: 30 }), 'heir_j');
    const nectar = doseJungeVice(sealed, 'heir_j', 'nectar');
    assert.equal(nectar.ok, false, 'Nectar sharpens Zersetzung, which is already sealed');
    assert.equal(nectar.state, sealed, 'refusal returns the campaign by reference');
    assert.match(nectar.message, /has already sealed the zersetzung rite/);
    assert.equal(sealed.viceState!.substances.nectar.stock, 10, 'no stock spent');
    assert.equal(sealed.dynasty.heirs[0].jungen?.viceDoses?.length, 0, 'no ledger entry');
    assert.equal(sealed.dynasty.heirs[0].jungen?.darkness, 30);
    assert.equal(jungeDoseRefusal(sealed, 'heir_j', 'nectar'), nectar.message, 'the refusal helper says the same');

    const soma = doseJungeVice(sealed, 'heir_j', 'soma');
    assert.equal(soma.ok, true, 'Soma is for the interrogation rite, which is still open');
  }],
  ['no office gate: any office may dose a Junge when stock and the rites allow it', () => {
    const offices: DoctrinalOfficeId[] = ['aspirans', 'civis', 'eugenicist', 'chemist', 'imperator'];
    for (const office of offices) {
      const state = enrolled({ darkness: 10, office });
      const res = doseJungeVice(state, 'heir_j', 'nectar');
      assert.equal(res.ok, true, `${office} may dose a Junge`);
      assert.equal(res.state.dynasty.heirs[0].jungen?.viceDoses?.length, 1, 'the dose is ledged');
      assert.equal(jungeDoseRefusal(state, 'heir_j', 'nectar'), '', 'the refusal helper has no office complaint');
    }
    // Supply is the only gate that remains: no stock → still refused.
    const empty = enrolled({ darkness: 10, office: 'aspirans', stock: { nectar: 0 } });
    const res = doseJungeVice(empty, 'heir_j', 'nectar');
    assert.equal(res.ok, false, 'no stock is refused regardless of office');
    assert.match(res.message, /No Nectar left/);
  }],
  ['a dose is pending until its named rite: consuming books the darkness once, stamps consumedCycle, and is idempotent', () => {
    const state = enrolled({ darkness: 20 });
    const dosed = doseJungeVice(state, 'heir_j', 'nectar');
    assert.equal(dosed.ok, true);
    assert.equal(dosed.state.dynasty.heirs[0].jungen?.darkness, 20, 'purchase books no darkness');
    assert.equal(pendingJungeDose(dosed.state.dynasty.heirs[0])?.substance, 'nectar', 'the dose is pending');
    assert.equal(pendingJungeDose(dosed.state.dynasty.heirs[0], 'zersetzung')?.bonus, 6, 'pending for Zersetzung');
    assert.equal(pendingJungeDose(dosed.state.dynasty.heirs[0], 'interrogation'), undefined, 'not pending for another rite');
    assert.equal(jungeDoseRefusal(dosed.state, 'heir_j', 'soma'), 'Octavius Vex has already been dosed this cycle.');

    const wrong = consumeJungenViceDose(dosed.state, 'heir_j', 'interrogation');
    assert.equal(wrong.consumed, false, 'another rite does not spend the dose');
    assert.equal(wrong.state, dosed.state, 'no-op returns the campaign by reference');
    assert.equal(wrong.bonus, 0);

    const spent = consumeJungenViceDose(dosed.state, 'heir_j', 'zersetzung');
    assert.equal(spent.consumed, true, 'the named rite spends the dose');
    assert.equal(spent.substance, 'nectar');
    assert.equal(spent.bonus, 6);
    assert.equal(spent.darknessBefore, 20);
    assert.equal(spent.darknessAfter, 26);
    assert.equal(spent.state.dynasty.heirs[0].jungen?.darkness, 26, 'darkness booked when the rite is spent');
    assert.equal(spent.state.dynasty.heirs[0].jungen?.viceDoses?.[0].consumedCycle, 5, 'consumedCycle records the cycle of the rite');
    assert.equal(pendingJungeDose(spent.state.dynasty.heirs[0]), undefined, 'nothing is pending after the rite');
    assert.equal(spent.state.viceState!.substances.nectar.stock, 9, 'consumption spends no further stock');
    assert.equal(spent.state.dinarii, dosed.state.dinarii, 'consumption costs no further dinarii');
    assert.equal(dosed.state.dynasty.heirs[0].jungen?.darkness, 20, 'input campaign is not mutated');
    assert.equal(dosed.state.dynasty.heirs[0].jungen?.viceDoses?.[0].consumedCycle, undefined, 'input dose is still pending');

    const again = consumeJungenViceDose(spent.state, 'heir_j', 'zersetzung');
    assert.equal(again.consumed, false, 'a spent dose cannot be spent twice');
    assert.equal(again.state, spent.state);
    assert.equal(again.state.dynasty.heirs[0].jungen?.darkness, 26, 'no second darkness booking');

    const missing = consumeJungenViceDose(dosed.state, 'heir_missing', 'zersetzung');
    assert.equal(missing.consumed, false, 'no heir, nothing to consume');
    assert.equal(missing.state, dosed.state);
  }],
  ['a pending dose blocks a second dose for the same rite in a later cycle, while another rite is still open', () => {
    const state = enrolled({ darkness: 10 });
    const first = doseJungeVice(state, 'heir_j', 'nectar');
    assert.equal(first.ok, true);
    const later: CampaignState = { ...first.state, cycle: 6 };
    const blocked = doseJungeVice(later, 'heir_j', 'nectar');
    assert.equal(blocked.ok, false, 'no second pending Nectar for the same rite');
    assert.equal(blocked.state, later, 'refusal returns the campaign by reference');
    assert.match(blocked.message, /already has a pending dose for the zersetzung rite/);
    assert.equal(jungeDoseRefusal(later, 'heir_j', 'nectar'), blocked.message, 'the refusal helper says the same');
    assert.equal(blocked.state.viceState!.substances.nectar.stock, 9, 'no second stock spent');
    assert.equal(blocked.state.dinarii, first.state.dinarii, 'no second charge');
    assert.equal(blocked.state.dynasty.heirs[0].jungen?.viceDoses?.length, 1);

    const other = doseJungeVice(later, 'heir_j', 'soma');
    assert.equal(other.ok, true, 'Soma is for another rite and may be bought');
    assert.equal(other.state.dynasty.heirs[0].jungen?.viceDoses?.length, 2);

    const spent = consumeJungenViceDose(other.state, 'heir_j', 'zersetzung');
    assert.equal(spent.consumed, true, 'the Zersetzung rite spends only the Nectar dose');
    assert.equal(spent.state.dynasty.heirs[0].jungen?.darkness, 16, '10 + 6');
    assert.equal(pendingJungeDose(spent.state.dynasty.heirs[0])?.substance, 'soma', 'the Soma dose is still pending');
    const laterStill: CampaignState = { ...spent.state, cycle: 7 };
    const retry = doseJungeVice(laterStill, 'heir_j', 'nectar');
    assert.equal(retry.ok, true, 'a spent dose no longer counts as pending (the real rite seal is the engine\'s guard)');
    assert.equal(retry.state.dynasty.heirs[0].jungen?.viceDoses?.length, 3);
  }],
];

test('jungenOperations.test.ts — 16 cases', async () => {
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
    failures.length + ' of ' + CASES.length + " case(s) failed in jungenOperations.test.ts:\n" + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});
