// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Civic/office guide-domain parity checks: every non-pure registry row owned by
 * `docs/office-practica.md` (Wave 92 split of `docParityRegistry.test.ts`,
 * W2-PROGRAMMER-91-01). Each row still asserts the guide wording and the engine
 * value. The 43 value-free source-pin checks for all guides live in one table in
 * `docParityWorld.test.ts`.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { DOC_PARITY_REGISTRY } from './docParityRegistry';
import { LUDI_ASYLI_FIGHTER_BASE, createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import { normalizeCampaign } from './saveSystem';
import { ARENA_CALLING_CHEMIST_ENERGY } from './arenaCallings';
import { CHANCERY_AUDIT_DELTA, CHANCERY_AUDIT_GLOSS, CHANCERY_AUDIT_LABELS, CHANCERY_PURSE_DA, OFFICE_PRACTICE_IDS, PSYCH_STATE_LABELS, applyChanceryAudit, applySubjectPsychologyToEncounter, chanceryAudit, chanceryAuditSuffix, chanceryChoiceProtocolId, nextDocketCycle, normalizeOfficePractices, officePracticeView, performOfficePractice, previewChemistOutcome, previewEugenicistOutcome, previewPsychArenaStats, psychStateLabel, psychStateOf, roosterFarcePurse, stateOf } from './officePractices';
import { OFFICE_CHANCERY_CREST, OFFICE_CRESTS } from './officeCrests';
import { experimentGenetics } from './eugenicsGeneticsEngine';
import { rehabilitateInmate } from './benevolenceEngine';
import { aetherCapacity } from './diplomacyEngine';
import { ASSET_PATHS } from './data';
import type { AsylumInmate, CampaignState, CharacterStats, CombatState, Prisoner, PsychState, RemainsRecord, Slave } from './types';

// Guides and engine sources are read-only during a test run. Cache each file
// once so the hundreds of parity-row `source()` lookups do not re-read and
// re-decode the same markdown/TS from disk on every assertion.
const sourceCache = new Map<string, string>();
const source = (rel: string): string => {
  let text = sourceCache.get(rel);
  if (text === undefined) {
    text = readFileSync(join(process.cwd(), rel), 'utf8');
    sourceCache.set(rel, text);
  }
  return text;
};

// ── Wave 12 fixtures: a magistrate-era campaign past the Trial of Spirit ──
const CALLING_PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function callingCampaign(): CampaignState {
  const base = createInitialCampaign(CALLING_PROFILE);
  return {
    ...base,
    dinarii: 1000,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
  };
}

function callingSlave(id: string, overrides: Partial<Slave> = {}): Slave {
  return {
    id,
    name: `Slave ${id}`,
    gender: 'male',
    origin: 'Captive',
    capturedCycle: 1,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false,
    health: 85,
    workRate: 40,
    rations: 'full',
    ...overrides,
  };
}

function callingInmate(id: string, overrides: Partial<AsylumInmate> = {}): AsylumInmate {
  return {
    id,
    name: `Inmate ${id}`,
    originKind: 'citizen',
    originId: 'cit_1',
    psyche: 20,
    disorder: 'Test Melancholy',
    criminalRecord: 20,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 1,
    ...overrides,
  };
}

function callingPrisoner(id: string, overrides: Partial<Prisoner> = {}): Prisoner {
  return {
    id,
    name: `Prisoner ${id}`,
    originNationId: 'n_test',
    originNationName: 'Test Nation',
    source: 'siege',
    capturedCycle: 1,
    infoValue: 20,
    broken: false,
    ...overrides,
  };
}

function callingRemains(id: string, overrides: Partial<RemainsRecord> = {}): RemainsRecord {
  return {
    id,
    name: `Remains ${id}`,
    kind: 'slave',
    cause: 'Fell on the sand',
    cycle: 1,
    location: 'Amphitheatrum',
    ...overrides,
  };
}

/** A Wave 16 campaign holding the Imperium with one eligible subject for every office. */
function practiceCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  return {
    ...callingCampaign(),
    currentOfficeId: 'imperator',
    dinarii: 1000,
    energyStockpile: 100,
    cycle: 3,
    slaves: [callingSlave('slot_s1', { geneticTier: 1, health: 80 })],
    asylumInmates: [callingInmate('slot_i1', { enslaved: false, psyche: 50, criminalRecord: 30 })],
    prisoners: [callingPrisoner('slot_p1')],
    remains: [callingRemains('slot_r1')],
    officePractices: {},
    ...overrides,
  };
}


const ENGINE_CHECKS: Record<string, (doc: string) => void> = {
  'office-practica-gate-and-common-contract': () => {
    assert.deepEqual([...OFFICE_PRACTICE_IDS], [
      'eugenicist',
      'chemist',
      'psychiatrist',
      'executioner',
      'libitinarius',
    ]);
    const ready = practiceCampaign();
    for (const id of OFFICE_PRACTICE_IDS) {
      const view = officePracticeView(ready, id);
      assert.equal(view.id, id);
      assert.equal(view.protocols.length, 3);
      assert.equal(view.officeHeld, true, `${id} is officeHeld under the Imperium`);
      assert.equal(
        view.protocols.every((p) => p.available),
        true,
        `${id} is available under the Imperium`
      );
      assert.equal(
        officePracticeView({ ...ready, currentOfficeId: id }, id).protocols.every((p) => p.available),
        true,
        `${id} is available to its own office holder`
      );
    }
    const wrongOffice = officePracticeView({ ...ready, currentOfficeId: 'eugenicist' }, 'chemist');
    assert.equal(wrongOffice.protocols[0].available, false);
    assert.equal(wrongOffice.officeHeld, false);
    assert.equal(wrongOffice.protocols[0].reason, 'Requires the office of Chemist (or the Imperium).');
    assert.equal(wrongOffice.subjects.length, 2, 'subjects (slave and prisoner) are previewed even when the office is not held');

    // Reason precedence: office gate → cycle → subjects → per-protocol costs.
    const unheld = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [],
      dinarii: 0,
      energyStockpile: 0,
      officePractices: { lastCycle: { eugenicist: 3 } },
    });
    assert.equal(
      officePracticeView(unheld, 'eugenicist').protocols[0].reason,
      'Requires the office of Eugenicist (or the Imperium).'
    );
    const used = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [],
      dinarii: 0,
      energyStockpile: 0,
      officePractices: { lastCycle: { eugenicist: 3 } },
    });
    assert.equal(officePracticeView(used, 'eugenicist').protocols[0].reason, 'Already practised this cycle.');
    const empty = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [],
      dinarii: 0,
      energyStockpile: 0,
    });
    assert.equal(
      officePracticeView(empty, 'eugenicist').protocols[0].reason,
      'No living slave below Splice Tier 3 is available.'
    );
    const broke = practiceCampaign({ currentOfficeId: 'eugenicist', dinarii: 0, energyStockpile: 0 });
    assert.equal(
      officePracticeView(broke, 'eugenicist').protocols[0].reason,
      'Requires 60 DA and 15 energy.'
    );
    assert.equal(
      officePracticeView(practiceCampaign({ currentOfficeId: 'eugenicist', energyStockpile: 14 }), 'eugenicist')
        .protocols[0].reason,
      'Requires 15 energy.'
    );
    assert.equal(
      officePracticeView(practiceCampaign({ currentOfficeId: 'chemist', energyStockpile: 14 }), 'chemist')
        .protocols[0].reason,
      'Requires 15 energy.'
    );
    const psychiatristBroke = officePracticeView(
      practiceCampaign({ currentOfficeId: 'psychiatrist', dinarii: 14 }),
      'psychiatrist'
    );
    assert.equal(psychiatristBroke.protocols[0].reason, 'Requires 15 DA.');
    assert.equal(psychiatristBroke.protocols[1].available, true, 'Aversion costs 5 DA and stays available');
    assert.equal(psychiatristBroke.protocols[2].available, true, 'Conditioning costs 10 DA and stays available');
    assert.equal(
      officePracticeView(practiceCampaign({ currentOfficeId: 'psychiatrist', dinarii: 4 }), 'psychiatrist')
        .protocols[0].reason,
      'Requires 15 DA.'
    );
    assert.equal(
      officePracticeView(practiceCampaign({ currentOfficeId: 'psychiatrist', dinarii: 7 }), 'psychiatrist')
        .protocols[2].reason,
      'Requires 10 DA.'
    );
    const veryBroke = officePracticeView(
      practiceCampaign({ currentOfficeId: 'psychiatrist', dinarii: 0 }),
      'psychiatrist'
    );
    assert.equal(veryBroke.protocols[0].reason, 'Requires 15 DA.');
    assert.equal(veryBroke.protocols[1].reason, 'Requires 5 DA.');
    assert.equal(veryBroke.protocols[2].reason, 'Requires 10 DA.');

    // One practice per office per cycle; only a success stamps the lock.
    const base = practiceCampaign({ currentOfficeId: 'eugenicist' });
    const rejected = performOfficePractice(base, 'eugenicist', 'legion', 'not-a-subject');
    assert.equal(rejected.ok, false);
    assert.equal(rejected.state, base, 'a failed practice leaves the campaign untouched');
    assert.equal(rejected.message, 'Choose an eligible Living slave below Splice Tier 3.');
    assert.equal(officePracticeView(rejected.state, 'eugenicist').usedThisCycle, false);
    const done = performOfficePractice(base, 'eugenicist', 'legion', 'slot_s1');
    assert.equal(done.ok, true);
    assert.equal(done.state.officePractices?.lastCycle?.eugenicist, base.cycle);
    assert.equal(done.state.officePractices?.lastCycle?.chemist, undefined, 'the lock is per office');
    assert.equal(done.state.markusBriefing, done.message);
    assert.equal(officePracticeView(done.state, 'eugenicist').usedThisCycle, true);
    assert.equal(officePracticeView(done.state, 'chemist').usedThisCycle, false);
    const again = performOfficePractice(done.state, 'eugenicist', 'legion', 'slot_s1');
    assert.equal(again.ok, false);
    assert.equal(again.state, done.state);
    assert.equal(again.message, 'Already practised this cycle.');
    assert.equal(
      officePracticeView({ ...done.state, cycle: base.cycle + 1 }, 'eugenicist').usedThisCycle,
      false,
      'the next cycle reopens the office'
    );
    assert.equal(
      performOfficePractice(base, 'eugenicist', 'not-a-protocol', 'slot_s1').message,
      'Unknown protocol for the Eugenicist.'
    );
  },
  'office-practica-costs': () => {
    const expected: Record<string, [number, number]> = {
      eugenicist: [60, 15],
      chemist: [0, 15],
      executioner: [0, 0],
      libitinarius: [0, 0],
    };
    const ready = practiceCampaign();
    for (const id of OFFICE_PRACTICE_IDS) {
      if (id === 'psychiatrist') continue;
      const [da, energy] = expected[id];
      for (const p of officePracticeView(ready, id).protocols) {
        assert.equal(p.costDinarii, da, `${id} dinarii cost`);
        assert.equal(p.costEnergy, energy, `${id} energy cost`);
      }
    }
    // The Psychiatrist has per-protocol prices: Catharsis 15 DA, Aversion 5 DA, Conditioning 10 DA.
    const psych = officePracticeView(ready, 'psychiatrist');
    assert.deepEqual(
      psych.protocols.map((p) => [p.id, p.costDinarii, p.costEnergy]),
      [
        ['catharsis', 15, 0],
        ['aversion', 5, 0],
        ['conditioning', 10, 0],
      ]
    );
    assert.equal(psych.protocols.every((p) => p.ethicalDelta !== undefined), true);
    const eugenicist = performOfficePractice(ready, 'eugenicist', 'legion', 'slot_s1');
    assert.equal(eugenicist.state.dinarii, ready.dinarii - 60);
    assert.equal(eugenicist.state.energyStockpile, ready.energyStockpile - 15);
    const chemist = performOfficePractice(ready, 'chemist', 'fury', 'slot_s1');
    assert.equal(chemist.state.energyStockpile, ready.energyStockpile - 15, 'Wave 24: a draught costs 15 energy');
    assert.equal(chemist.state.dinarii, ready.dinarii);
    const catharsis = performOfficePractice(ready, 'psychiatrist', 'catharsis', 'slot_i1');
    assert.equal(catharsis.state.dinarii, ready.dinarii - 15);
    assert.equal(catharsis.state.energyStockpile, ready.energyStockpile);
    const aversion = performOfficePractice(ready, 'psychiatrist', 'aversion', 'slot_i1');
    assert.equal(aversion.state.dinarii, ready.dinarii - 5);
    const conditioning = performOfficePractice(ready, 'psychiatrist', 'conditioning', 'slot_i1');
    assert.equal(conditioning.state.dinarii, ready.dinarii - 10);
    const zeroCost: Array<[string, string, string]> = [
      ['executioner', 'quiet_mercy', 'slot_p1'],
      ['libitinarius', 'pyre', 'slot_r1'],
    ];
    for (const [id, protocol, subject] of zeroCost) {
      const out = performOfficePractice(ready, id as never, protocol, subject);
      assert.equal(out.ok, true);
      assert.equal(out.state.dinarii, ready.dinarii, `${id} takes no dinarii`);
      assert.equal(out.state.energyStockpile, ready.energyStockpile, `${id} takes no energy`);
    }
  },
  'office-practica-eugenicist-protocols': () => {
    const base = practiceCampaign({ currentOfficeId: 'eugenicist' });
    const view = officePracticeView(base, 'eugenicist');
    assert.deepEqual(view.protocols.map((p) => p.id), ['legion', 'venator', 'oracle']);
    for (const p of view.protocols) {
      assert.equal(p.costDinarii, 60);
      assert.equal(p.costEnergy, 15);
    }
    const expected = [
      ['legion', 'Legion Strain', { might: 8, resilience: 8, agility: 5, intellect: 5, charisma: 5, cunning: 5 }, 70],
      ['venator', 'Venator Strain', { might: 7, resilience: 5, agility: 9, intellect: 5, charisma: 5, cunning: 5 }, 72],
      ['oracle', 'Oracle Strain', { might: 5, resilience: 8, agility: 5, intellect: 9, charisma: 5, cunning: 5 }, 74],
    ] as const;
    for (const [protocolId, strain, stats, health] of expected) {
      const out = performOfficePractice(base, 'eugenicist', protocolId, 'slot_s1');
      assert.equal(out.ok, true, protocolId);
      const slave = out.state.slaves[0];
      assert.equal(slave.experimentalStrain, strain);
      assert.equal(slave.geneticTier, 2, 'one splice raises the tier by one');
      assert.equal(slave.health, health);
      for (const [stat, value] of Object.entries(stats)) {
        assert.equal(slave.stats[stat as keyof typeof slave.stats], value, `${protocolId} ${stat}`);
      }
      assert.equal(
        slave.psychState,
        protocolId === 'oracle' ? 'lucid' : 'steady',
        `${protocolId} psychState (Wave 24: every splice writes its own condition)`
      );
      if (protocolId === 'oracle') {
        assert.match(out.message, /The Oracle strain gains the Lucid arena condition\./);
      } else {
        assert.match(out.message, /The splice steadies the creature and clears any prior arena condition\./);
      }
      assert.equal(out.state.dinarii, base.dinarii - 60);
      assert.equal(out.state.energyStockpile, base.energyStockpile - 15);
      assert.equal(out.state.officePractices?.lastCycle?.eugenicist, base.cycle);
    }
    // Caps and clamps: stats 1–12, health 1–100, tier cap 3.
    const capped = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [
        callingSlave('capped', {
          geneticTier: 2,
          health: 100,
          stats: { might: 11, agility: 11, intellect: 11, charisma: 11, cunning: 11, resilience: 11 },
        }),
      ],
    });
    const fromTierTwo = performOfficePractice(capped, 'eugenicist', 'legion', 'capped').state.slaves[0];
    assert.equal(fromTierTwo.geneticTier, 3, 'tier 2 → 3, never 4');
    assert.equal(fromTierTwo.stats.might, 12, 'stats clamp at 12');
    assert.equal(fromTierTwo.stats.resilience, 12);
    assert.equal(fromTierTwo.health, 90);
    assert.equal(
      performOfficePractice(capped, 'eugenicist', 'venator', 'capped').state.slaves[0].stats.agility,
      12
    );
    assert.equal(
      performOfficePractice(capped, 'eugenicist', 'oracle', 'capped').state.slaves[0].stats.intellect,
      12
    );
    const fragile = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [callingSlave('fragile', { geneticTier: 0, health: 5 })],
    });
    assert.equal(
      performOfficePractice(fragile, 'eugenicist', 'legion', 'fragile').state.slaves[0].health,
      1,
      'health floors at 1'
    );
    assert.equal(
      performOfficePractice(fragile, 'eugenicist', 'legion', 'fragile').state.slaves[0].geneticTier,
      1,
      'tier 0 → 1'
    );
    // Tier 3 and the dead are not eligible.
    const excluded = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [callingSlave('maxed', { geneticTier: 3 }), callingSlave('dead', { health: 0 })],
    });
    assert.equal(officePracticeView(excluded, 'eugenicist').subjects.length, 0);
    const mixed = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [callingSlave('maxed', { geneticTier: 3 }), callingSlave('ok', { geneticTier: 1 })],
    });
    assert.equal(
      performOfficePractice(mixed, 'eugenicist', 'legion', 'maxed').ok,
      false,
      'a tier 3 subject is refused even when another subject is eligible'
    );
    // Wave 22: the legacy gene-vat experiment is contained at Tier 3 and shares the eugenicist cycle lock.
    const legacy = experimentGenetics(base, 'slot_s1');
    assert.equal(legacy.ok, true, legacy.message);
    assert.equal(legacy.state.officePractices?.lastCycle?.eugenicist, base.cycle, 'a success stamps the eugenicist cycle');
    assert.equal(legacy.state.dinarii, base.dinarii - 80, 'the legacy experiment still costs 80 DA');
    assert.equal(legacy.state.energyStockpile, base.energyStockpile - 20, 'and 20 energy');
    const legacyAgain = experimentGenetics(legacy.state, 'slot_s1');
    assert.equal(legacyAgain.ok, false, 'the legacy experiment cannot repeat in the same cycle');
    assert.equal(legacyAgain.message, 'Already practised this cycle.');
    assert.equal(legacyAgain.state, legacy.state, 'a same-cycle refusal charges nothing');
    const practiceAfterLegacy = performOfficePractice(legacy.state, 'eugenicist', 'legion', 'slot_s1');
    assert.equal(practiceAfterLegacy.ok, false, 'a legacy success locks the Office Practica eugenicist view');
    assert.equal(practiceAfterLegacy.message, 'Already practised this cycle.');
    assert.equal(officePracticeView(legacy.state, 'eugenicist').usedThisCycle, true);
    const legacyAfterPractice = experimentGenetics(
      performOfficePractice(base, 'eugenicist', 'legion', 'slot_s1').state,
      'slot_s1'
    );
    assert.equal(legacyAfterPractice.ok, false, 'an Office Practica success locks the legacy experiment');
    assert.equal(legacyAfterPractice.message, 'Already practised this cycle.');
    const tierThreeLegacy = experimentGenetics(excluded, 'maxed');
    assert.equal(tierThreeLegacy.ok, false);
    assert.equal(
      tierThreeLegacy.message,
      'Splice Tier 3 is complete — the Office Practica has no further strain to give.'
    );
    assert.equal(tierThreeLegacy.state, excluded, 'a Tier 3 refusal leaves the campaign untouched');
    assert.equal(tierThreeLegacy.state.dinarii, excluded.dinarii, 'and charges nothing');
  },
  'office-practica-chemist-protocols': () => {
    const base = practiceCampaign({ currentOfficeId: 'chemist' });
    const view = officePracticeView(base, 'chemist');
    assert.deepEqual(view.protocols.map((p) => p.id), ['fury', 'serenity', 'clarity']);
    assert.equal(view.targetLabel, 'Living slave or war captive');
    for (const p of view.protocols) {
      assert.equal(p.costDinarii, 0);
      assert.equal(p.costEnergy, 15);
    }
    const fury = performOfficePractice(base, 'chemist', 'fury', 'slot_s1');
    assert.equal(fury.ok, true);
    assert.equal(fury.state.slaves[0].psychState, 'feral');
    assert.equal(fury.state.slaves[0].lastDraught, 'Fury Tincture');
    assert.equal(fury.state.slaves[0].experimentalStrain, undefined, 'the Chemist no longer writes experimentalStrain');
    assert.equal(fury.state.slaves[0].chemistDoses, 1);
    assert.equal(fury.state.slaves[0].stats.might, 7);
    assert.equal(fury.state.slaves[0].health, 74);
    assert.equal(fury.state.slaves[0].geneticTier, 1, 'the Chemist leaves the tier alone');
    assert.equal(fury.state.energyStockpile, 85, 'Wave 24: the base 100 energy pays 15 for the draught');
    assert.equal(fury.state.dinarii, base.dinarii);
    const serene = performOfficePractice(base, 'chemist', 'serenity', 'slot_s1');
    assert.equal(serene.state.slaves[0].psychState, 'serene');
    assert.equal(serene.state.slaves[0].lastDraught, 'Serenity Draught');
    assert.equal(serene.state.slaves[0].stats.resilience, 7);
    assert.equal(serene.state.slaves[0].health, 88);
    const clarity = performOfficePractice(base, 'chemist', 'clarity', 'slot_s1');
    assert.equal(clarity.state.slaves[0].psychState, 'lucid');
    assert.equal(clarity.state.slaves[0].lastDraught, 'Clarity Tonic');
    assert.equal(clarity.state.slaves[0].stats.intellect, 7);
    assert.equal(clarity.state.slaves[0].stats.agility, 7);
    assert.equal(clarity.state.slaves[0].health, 80);
    // A pre-existing splice marker survives a Chemist draught.
    const spliced = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('spliced', { experimentalStrain: 'Legion Strain' })],
    });
    const splicedOut = performOfficePractice(spliced, 'chemist', 'clarity', 'spliced').state.slaves[0];
    assert.equal(splicedOut.experimentalStrain, 'Legion Strain');
    assert.equal(splicedOut.lastDraught, 'Clarity Tonic');
    // Only the first two doses bump stats; the third still bends the mind and health.
    const dose1 = performOfficePractice(base, 'chemist', 'fury', 'slot_s1').state;
    const dose2 = performOfficePractice({ ...dose1, cycle: dose1.cycle + 1 }, 'chemist', 'serenity', 'slot_s1').state;
    assert.equal(dose2.slaves[0].chemistDoses, 2);
    assert.equal(dose2.slaves[0].stats.resilience, 7, 'the second dose still bumps');
    assert.equal(dose2.slaves[0].health, 82);
    const dose3 = performOfficePractice({ ...dose2, cycle: dose2.cycle + 1 }, 'chemist', 'clarity', 'slot_s1').state;
    assert.equal(dose3.slaves[0].chemistDoses, 2, 'the dose counter caps at 2');
    assert.equal(dose3.slaves[0].stats.intellect, 5, 'the third dose grants no intellect');
    assert.equal(dose3.slaves[0].stats.agility, 5, 'the third dose grants no agility');
    assert.equal(dose3.slaves[0].psychState, 'lucid', 'the third dose still sets the condition');
    assert.equal(dose3.slaves[0].lastDraught, 'Clarity Tonic');
    // Wave 22: a third+ dose leaves health unchanged as well as the attributes.
    const cappedDose = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('capped', { health: 60, chemistDoses: 2, psychState: 'serene' })],
    });
    for (const [protocol, state, draught] of [
      ['fury', 'feral', 'Fury Tincture'],
      ['serenity', 'serene', 'Serenity Draught'],
      ['clarity', 'lucid', 'Clarity Tonic'],
    ] as const) {
      const capped = performOfficePractice(cappedDose, 'chemist', protocol, 'capped');
      assert.equal(capped.ok, true, capped.message);
      assert.equal(capped.state.slaves[0].health, 60, `${protocol}: a third+ dose leaves health unchanged`);
      assert.equal(capped.state.slaves[0].chemistDoses, 2);
      assert.equal(capped.state.slaves[0].psychState, state);
      assert.equal(capped.state.slaves[0].lastDraught, draught);
      assert.ok(
        capped.message.includes('The attributes are set; the draught only shifts the arena condition now.')
      );
    }
    const corruptDose = performOfficePractice(
      practiceCampaign({
        currentOfficeId: 'chemist',
        slaves: [callingSlave('over', { health: 60, chemistDoses: 99 })],
      }),
      'chemist',
      'serenity',
      'over'
    );
    assert.equal(corruptDose.state.slaves[0].health, 60, 'a corrupt over-cap counter counts as two doses');
    assert.equal(corruptDose.state.slaves[0].chemistDoses, 2);
    const overHealth = performOfficePractice(
      practiceCampaign({
        currentOfficeId: 'chemist',
        slaves: [callingSlave('overhealth', { health: 150, chemistDoses: 2 })],
      }),
      'chemist',
      'serenity',
      'overhealth'
    );
    assert.equal(overHealth.ok, true, overHealth.message);
    assert.equal(
      overHealth.state.slaves[0].health,
      100,
      'Wave 22: a third+ dose health is clamped finite 1..100 (150 → 100, no +8 heal)'
    );
    // Living at any tier; health clamps 1–100.
    const tierThree = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('t3', { geneticTier: 3, health: 100 })],
    });
    assert.deepEqual(
      officePracticeView(tierThree, 'chemist').subjects.map((s) => s.id),
      ['t3', 'slot_p1'],
      'living slaves at any tier and prisoners are both eligible'
    );
    assert.equal(
      performOfficePractice(tierThree, 'chemist', 'serenity', 't3').state.slaves[0].health,
      100,
      'Serenity caps health at 100'
    );
    const low = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('low', { health: 4 })],
    });
    assert.equal(
      performOfficePractice(low, 'chemist', 'fury', 'low').state.slaves[0].health,
      1,
      'Fury floors health at 1'
    );
    const dead = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('dead', { health: 0 })],
    });
    assert.deepEqual(
      officePracticeView(dead, 'chemist').subjects.map((s) => s.id),
      ['slot_p1'],
      'a dead slave is excluded but prisoners are still eligible'
    );
    // War captives: all prisoners are targets after the slaves, and the Chemist only sets their psychState.
    const captiveView = officePracticeView(
      practiceCampaign({
        currentOfficeId: 'chemist',
        slaves: [callingSlave('slot_s1')],
        prisoners: [callingPrisoner('cap', { psychState: 'devout', broken: true, infoValue: 60 })],
      }),
      'chemist'
    );
    assert.deepEqual(captiveView.subjects.map((s) => s.id), ['slot_s1', 'cap']);
    assert.equal(
      captiveView.subjects[1].detail,
      'War captive · Devout — +15% max HP (min +2), +4 shield, −5% attack'
    );
    const captiveBase = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('slot_s1')],
      prisoners: [callingPrisoner('cap', { infoValue: 60, broken: true })],
    });
    const captiveOut = performOfficePractice(captiveBase, 'chemist', 'fury', 'cap');
    assert.equal(captiveOut.ok, true);
    assert.equal(captiveOut.state.prisoners[0].psychState, 'feral');
    assert.equal(captiveOut.state.prisoners[0].infoValue, 60);
    assert.equal(captiveOut.state.prisoners[0].broken, true);
    assert.equal('chemistDoses' in captiveOut.state.prisoners[0], false, 'prisoners get no dose counter');
    assert.equal('lastDraught' in captiveOut.state.prisoners[0], false, 'prisoners get no lastDraught');
    assert.equal(captiveOut.state.slaves[0].psychState, undefined, 'the slave is untouched');
    assert.equal(captiveOut.state.slaves[0].chemistDoses, undefined);
    assert.equal(captiveOut.state.energyStockpile, captiveBase.energyStockpile - 15);
  },
  'office-practica-psychiatrist-protocols': () => {
    const base = practiceCampaign({ currentOfficeId: 'psychiatrist' });
    const view = officePracticeView(base, 'psychiatrist');
    assert.deepEqual(view.protocols.map((p) => p.id), ['catharsis', 'aversion', 'conditioning']);
    assert.deepEqual(
      view.protocols.map((p) => p.costDinarii),
      [15, 5, 10]
    );
    assert.deepEqual(
      view.protocols.map((p) => p.costEnergy),
      [0, 0, 0]
    );
    assert.deepEqual(
      view.protocols.map((p) => p.ethicalDelta),
      [2, -3, -2]
    );
    const catharsis = performOfficePractice(base, 'psychiatrist', 'catharsis', 'slot_i1');
    assert.equal(catharsis.ok, true);
    assert.equal(catharsis.state.asylumInmates[0].psyche, 70);
    assert.equal(catharsis.state.asylumInmates[0].criminalRecord, 20);
    assert.equal(catharsis.state.asylumInmates[0].psychState, 'serene');
    assert.equal(catharsis.state.ethicalScore, base.ethicalScore + 2);
    assert.equal(catharsis.state.dinarii, base.dinarii - 15);
    const aversion = performOfficePractice(base, 'psychiatrist', 'aversion', 'slot_i1');
    assert.equal(aversion.state.asylumInmates[0].psyche, 35);
    assert.equal(aversion.state.asylumInmates[0].criminalRecord, 30);
    assert.equal(aversion.state.asylumInmates[0].psychState, 'devout');
    assert.equal(aversion.state.ethicalScore, base.ethicalScore - 3);
    assert.equal(aversion.state.dinarii, base.dinarii - 5);
    const conditioning = performOfficePractice(base, 'psychiatrist', 'conditioning', 'slot_i1');
    assert.equal(conditioning.state.asylumInmates[0].psyche, 45);
    assert.equal(conditioning.state.asylumInmates[0].psychState, 'feral');
    assert.equal(conditioning.state.ethicalScore, base.ethicalScore - 2);
    assert.equal(conditioning.state.dinarii, base.dinarii - 10);
    assert.equal(conditioning.state.asylumInmates.length, 1, 'the inmate is not removed');
    // Clamps.
    const high = practiceCampaign({
      currentOfficeId: 'psychiatrist',
      asylumInmates: [callingInmate('hi', { psyche: 95, criminalRecord: 5 })],
    });
    const healed = performOfficePractice(high, 'psychiatrist', 'catharsis', 'hi').state.asylumInmates[0];
    assert.equal(healed.psyche, 100);
    assert.equal(healed.criminalRecord, 0);
    const low = practiceCampaign({
      currentOfficeId: 'psychiatrist',
      asylumInmates: [callingInmate('lo', { psyche: 3 })],
    });
    assert.equal(performOfficePractice(low, 'psychiatrist', 'aversion', 'lo').state.asylumInmates[0].psyche, 0);
    assert.equal(
      performOfficePractice(low, 'psychiatrist', 'conditioning', 'lo').state.asylumInmates[0].psyche,
      0
    );
    const floor = practiceCampaign({ currentOfficeId: 'psychiatrist', ethicalScore: -100 });
    assert.equal(
      performOfficePractice(floor, 'psychiatrist', 'aversion', 'slot_i1').state.ethicalScore,
      -100,
      'ethicalScore floors at -100'
    );
    const top = practiceCampaign({ currentOfficeId: 'psychiatrist', ethicalScore: 100 });
    assert.equal(
      performOfficePractice(top, 'psychiatrist', 'catharsis', 'slot_i1').state.ethicalScore,
      100,
      'ethicalScore caps at 100'
    );
    // Only non-enslaved inmates are subjects.
    const guarded = practiceCampaign({
      currentOfficeId: 'psychiatrist',
      asylumInmates: [callingInmate('ward', { enslaved: true })],
    });
    assert.equal(officePracticeView(guarded, 'psychiatrist').subjects.length, 0);
    const mixed = practiceCampaign({
      currentOfficeId: 'psychiatrist',
      asylumInmates: [callingInmate('ward', { enslaved: true }), callingInmate('free')],
    });
    assert.deepEqual(officePracticeView(mixed, 'psychiatrist').subjects.map((s) => s.id), ['free']);
  },
  'office-practica-executioner-protocols': () => {
    const base = practiceCampaign({
      currentOfficeId: 'executioner',
      dominance: 50,
      imperialSuspicion: 10,
      ethicalScore: 0,
    });
    const view = officePracticeView(base, 'executioner');
    assert.deepEqual(view.protocols.map((p) => p.id), ['public_example', 'rooster_farce', 'quiet_mercy']);
    for (const p of view.protocols) {
      assert.equal(p.costDinarii, 0);
      assert.equal(p.costEnergy, 0);
    }
    assert.equal(view.subjects[0].detail, 'war captive · intel 20');
    // Public Example: executed, removed, origin nation loses 2 stability, execution deed + remains.
    const nation = base.nations[0];
    assert.ok(nation, 'the fixture campaign has at least one nation');
    const nationBase = practiceCampaign({
      currentOfficeId: 'executioner',
      dominance: 50,
      imperialSuspicion: 10,
      ethicalScore: 0,
      nations: base.nations.map((n) => (n.id === nation.id ? { ...n, stability: 50 } : n)),
      prisoners: [callingPrisoner('slot_p1', { originNationId: nation.id, originNationName: nation.name })],
    });
    const publicExample = performOfficePractice(nationBase, 'executioner', 'public_example', 'slot_p1');
    assert.equal(publicExample.ok, true);
    assert.deepEqual(publicExample.state.prisoners, [], 'the prisoner is executed and removed');
    assert.equal(publicExample.state.dominance, 54);
    assert.equal(publicExample.state.imperialSuspicion, 7);
    assert.equal(publicExample.state.alignment.tyranny, nationBase.alignment.tyranny + 2);
    assert.equal(publicExample.state.ethicalScore, -4);
    assert.equal(publicExample.state.nations.find((n) => n.id === nation.id)?.stability, 48);
    assert.equal((publicExample.state.remains ?? []).length, (nationBase.remains ?? []).length + 1);
    const executionBody = (publicExample.state.remains ?? []).find((r) => r.name === 'Prisoner slot_p1');
    assert.ok(executionBody, 'the executed prisoner queues a remains record');
    assert.equal(executionBody.kind, 'prisoner');
    assert.equal(executionBody.cause, 'executed by the Carnifex (Public Example)');
    assert.equal(
      publicExample.state.deeds?.filter((d) => d.kind === 'execution').length,
      1,
      'an execution deed is recorded'
    );
    assert.equal(publicExample.message.includes('execution deed'), true);
    // Rooster Farce (Wave 22): 50 + round(intel × 1.1), default intel 20 → 72 DA.
    const rooster = performOfficePractice(base, 'executioner', 'rooster_farce', 'slot_p1');
    assert.equal(rooster.state.dinarii, 1072);
    assert.ok(rooster.message.includes('dinarii +72 (intel 20)'));
    assert.equal(rooster.state.dominance, 51);
    assert.equal(rooster.state.ethicalScore, -4);
    assert.equal(rooster.state.alignment.tyranny, base.alignment.tyranny + 1);
    assert.deepEqual(rooster.state.prisoners, []);
    assert.equal((rooster.state.remains ?? []).length, (base.remains ?? []).length + 1);
    const roosterBody = (rooster.state.remains ?? []).find((r) => r.name === 'Prisoner slot_p1');
    assert.ok(roosterBody, 'the rooster farce queues a remains record');
    assert.equal(roosterBody.kind, 'prisoner');
    assert.equal(rooster.state.deeds?.filter((d) => d.kind === 'execution').length, 1);
    const highIntel = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'executioner', prisoners: [callingPrisoner('rich', { infoValue: 100 })] }),
      'executioner',
      'rooster_farce',
      'rich'
    );
    assert.equal(highIntel.state.dinarii, 1000 + 160, 'intel 100 pays 50 + 110 = 160 DA');
    assert.ok((highIntel.state.remains ?? []).some((r) => r.name === 'Prisoner rich'), 'the high-intel farce queues a body');
    const farceEffect = view.protocols.find((p) => p.id === 'rooster_farce')!.effect;
    assert.ok(
      farceEffect.includes(
        'Dinarii +50 plus 110% of the captive’s intelligence, dominance +1, tyranny +1, ethical score −4.'
      ),
      'the farce effect advertises the Wave 22 formula'
    );
    for (const [infoValue, payout] of [
      [-20, 50],
      [0, 50],
      [10, 61],
      [50, 105],
      [99, 159],
      [250, 160],
    ] as const) {
      const farce = performOfficePractice(
        practiceCampaign({
          currentOfficeId: 'executioner',
          prisoners: [callingPrisoner('farce', { infoValue })],
        }),
        'executioner',
        'rooster_farce',
        'farce'
      );
      assert.equal(farce.ok, true, farce.message);
      assert.equal(farce.state.dinarii, 1000 + payout, `intel ${infoValue} pays ${payout}`);
    }
    // Quiet Mercy releases the prisoner; no execution deed and no remains.
    const mercy = performOfficePractice(base, 'executioner', 'quiet_mercy', 'slot_p1');
    assert.equal(mercy.state.ethicalScore, 4);
    assert.equal(mercy.state.imperialSuspicion, 11);
    assert.deepEqual(mercy.state.prisoners, [], 'the prisoner leaves the cells');
    assert.equal((mercy.state.remains ?? []).length, (base.remains ?? []).length, 'no remains are queued by mercy');
    assert.equal(mercy.state.deeds?.filter((d) => d.kind === 'mercy').length, 1);
    assert.equal(mercy.state.deeds?.filter((d) => d.kind === 'execution').length ?? 0, 0);
    assert.equal(mercy.state.dominance, base.dominance, 'mercy leaves dominance alone');
    // Broken captives show their intel and broken tag in the subject detail.
    const brokenView = officePracticeView(
      practiceCampaign({
        currentOfficeId: 'executioner',
        prisoners: [callingPrisoner('brk', { infoValue: 37.6, broken: true })],
      }),
      'executioner'
    );
    assert.equal(brokenView.subjects[0].detail, 'war captive · intel 38 · broken');
    // Clamps.
    const high = practiceCampaign({
      currentOfficeId: 'executioner',
      dominance: 99,
      imperialSuspicion: 1,
      alignment: { ...base.alignment, tyranny: 99 },
    });
    const pe = performOfficePractice(high, 'executioner', 'public_example', 'slot_p1').state;
    assert.equal(pe.dominance, 100);
    assert.equal(pe.imperialSuspicion, 0);
    assert.equal(pe.alignment.tyranny, 100);
    const low = practiceCampaign({ currentOfficeId: 'executioner', ethicalScore: -100 });
    assert.equal(
      performOfficePractice(low, 'executioner', 'rooster_farce', 'slot_p1').state.ethicalScore,
      -100
    );
    const top = practiceCampaign({ currentOfficeId: 'executioner', ethicalScore: 100 });
    assert.equal(
      performOfficePractice(top, 'executioner', 'quiet_mercy', 'slot_p1').state.ethicalScore,
      100
    );
    // Any prisoner is eligible, including ones with no other qualifications.
    assert.deepEqual(
      officePracticeView(
        practiceCampaign({ currentOfficeId: 'executioner', prisoners: [callingPrisoner('a'), callingPrisoner('b')] }),
        'executioner'
      ).subjects.map((s) => s.id),
      ['a', 'b']
    );
  },
  'office-practica-libitinarius-protocols': () => {
    const base = practiceCampaign({
      currentOfficeId: 'libitinarius',
      dominance: 50,
      ethicalScore: 0,
      imperatorArenaFavor: 0,
      energyStockpile: 100,
    });
    const view = officePracticeView(base, 'libitinarius');
    assert.deepEqual(view.protocols.map((p) => p.id), ['pyre', 'grave', 'study']);
    for (const p of view.protocols) {
      assert.equal(p.costDinarii, 0);
      assert.equal(p.costEnergy, 0);
    }
    const pyre = performOfficePractice(base, 'libitinarius', 'pyre', 'slot_r1');
    assert.equal(pyre.ok, true);
    assert.deepEqual(pyre.state.remains, [], 'the remains are consumed');
    assert.equal(pyre.state.ethicalScore, 3);
    assert.equal(pyre.state.dominance, 51);
    const grave = performOfficePractice(base, 'libitinarius', 'grave', 'slot_r1');
    assert.equal(grave.state.ethicalScore, 2);
    assert.equal(grave.state.faithLevel, base.faithLevel + 2, 'Grave adds faith +2');
    assert.equal(grave.state.imperatorArenaFavor, 2);
    assert.deepEqual(grave.state.remains, []);
    const study = performOfficePractice(base, 'libitinarius', 'study', 'slot_r1');
    assert.equal(study.state.energyStockpile, 120);
    assert.equal(study.state.ethicalScore, -2);
    assert.equal(study.state.alignment.shadow, base.alignment.shadow + 1);
    // The aether grid caps the study: aetherCapacity is 300, or 500 with the void capacitor.
    assert.equal(aetherCapacity(base), 300);
    const fullGrid = practiceCampaign({
      currentOfficeId: 'libitinarius',
      energyStockpile: 300,
      imperatorArenaFavor: 199,
    });
    const fullStudy = performOfficePractice(fullGrid, 'libitinarius', 'study', 'slot_r1');
    assert.equal(fullStudy.ok, false, 'study is unavailable with no grid headroom');
    assert.equal(fullStudy.message, 'The aether grid has no room for another charge.');
    assert.equal(fullStudy.state, fullGrid, 'the refused study changes nothing and consumes no cycle lock');
    const fullGridView = officePracticeView(fullGrid, 'libitinarius');
    assert.equal(fullGridView.protocols[2].available, false);
    assert.equal(fullGridView.protocols[2].reason, 'The aether grid has no room for another charge.');
    assert.equal(fullGridView.protocols[0].available, true, 'Pyre stays available');
    assert.equal(fullGridView.protocols[1].available, true, 'Grave stays available');
    const nearFull = practiceCampaign({ currentOfficeId: 'libitinarius', energyStockpile: 290 });
    const nearFullStudy = officePracticeView(nearFull, 'libitinarius').protocols[2];
    assert.equal(nearFullStudy.available, true, 'Wave 22: any positive headroom makes study available');
    assert.equal(nearFullStudy.reason, '');
    const nearFullOut = performOfficePractice(nearFull, 'libitinarius', 'study', 'slot_r1');
    assert.equal(nearFullOut.ok, true, nearFullOut.message);
    assert.equal(nearFullOut.state.energyStockpile, 300, '290 gains 10 to reach the 300 grid');
    assert.match(nearFullOut.message, /energy \+10 within the aether grid’s capacity/);
    const partial = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'libitinarius', energyStockpile: 281, ethicalScore: 0 }),
      'libitinarius',
      'study',
      'slot_r1'
    );
    assert.equal(partial.ok, true, partial.message);
    assert.equal(partial.state.energyStockpile, 300, '281 → 300 (+19)');
    assert.match(partial.message, /energy \+19 within the aether grid’s capacity/);
    assert.equal(partial.state.ethicalScore, -2, 'the full ethical cost is still paid on partial headroom');
    const oneRoom = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'libitinarius', energyStockpile: 299 }),
      'libitinarius',
      'study',
      'slot_r1'
    );
    assert.equal(oneRoom.ok, true, oneRoom.message);
    assert.equal(oneRoom.state.energyStockpile, 300, '299 → 300 (+1)');
    assert.match(oneRoom.message, /energy \+1 within the aether grid’s capacity/);
    const twentyRoom = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'libitinarius', energyStockpile: 280 }),
      'libitinarius',
      'study',
      'slot_r1'
    ).state;
    assert.equal(twentyRoom.energyStockpile, 300, '20 headroom fills the 300 grid exactly');
    const voidBase = practiceCampaign({
      currentOfficeId: 'libitinarius',
      energyStockpile: 480,
      researchedTechs: [...base.researchedTechs, 'void_capacitor'],
    });
    assert.equal(aetherCapacity(voidBase), 500);
    const voidStudy = performOfficePractice(voidBase, 'libitinarius', 'study', 'slot_r1').state;
    assert.equal(voidStudy.energyStockpile, 500, 'void_capacitor raises the cap to 500');
    const voidPartial = performOfficePractice(
      { ...voidBase, energyStockpile: 481 },
      'libitinarius',
      'study',
      'slot_r1'
    );
    assert.equal(voidPartial.ok, true, voidPartial.message);
    assert.equal(voidPartial.state.energyStockpile, 500, '481 fills 19 to the 500 capacitor cap');
    assert.match(voidPartial.message, /energy \+19 within the aether grid’s capacity/);
    assert.equal(
      officePracticeView({ ...voidBase, energyStockpile: 500 }, 'libitinarius').protocols[2].available,
      false,
      'a full 500 grid blocks study'
    );
    // Faith and arena-favour clamps.
    const fullGrave = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'libitinarius', faithLevel: 100, imperatorArenaFavor: 199 }),
      'libitinarius',
      'grave',
      'slot_r1'
    ).state;
    assert.equal(fullGrave.faithLevel, 100);
    assert.equal(fullGrave.imperatorArenaFavor, 200);
    const floor = practiceCampaign({ currentOfficeId: 'libitinarius', ethicalScore: -100 });
    assert.equal(performOfficePractice(floor, 'libitinarius', 'study', 'slot_r1').state.ethicalScore, -100);
    const top = practiceCampaign({ currentOfficeId: 'libitinarius', ethicalScore: 100 });
    assert.equal(performOfficePractice(top, 'libitinarius', 'pyre', 'slot_r1').state.ethicalScore, 100);
  },
  'office-practica-subject-lists': () => {
    const base = practiceCampaign({
      currentOfficeId: 'imperator',
      slaves: [
        callingSlave('alive_tier2', { geneticTier: 2, health: 70, psychState: 'feral' }),
        callingSlave('dead', { geneticTier: 1, health: 0 }),
        callingSlave('alive_tier3', { geneticTier: 3, health: 60 }),
        callingSlave('alive_tier1', { geneticTier: 1, health: 80 }),
      ],
      asylumInmates: [
        callingInmate('free', { psyche: 50, enslaved: false, psychState: 'serene' }),
        callingInmate('enslaved', { psyche: 10, enslaved: true }),
      ],
      prisoners: [
        callingPrisoner('p1'),
        callingPrisoner('p2', { infoValue: 55, broken: true }),
      ],
      remains: [callingRemains('r1'), callingRemains('r2', { kind: 'other' })],
    });
    const eugenicist = officePracticeView(base, 'eugenicist');
    assert.deepEqual(eugenicist.subjects.map((s) => s.id), ['alive_tier2', 'alive_tier1']);
    assert.equal(eugenicist.targetLabel, 'Living slave below Splice Tier 3');
    assert.equal(eugenicist.subjects[0].detail, 'Splice tier 2 · health 70');
    const chemist = officePracticeView(base, 'chemist');
    assert.deepEqual(chemist.subjects.map((s) => s.id), ['alive_tier2', 'alive_tier3', 'alive_tier1', 'p1', 'p2']);
    assert.equal(chemist.targetLabel, 'Living slave or war captive');
    assert.equal(
      chemist.subjects[0].detail,
      'Health 70 · Feral — +15% attack (min +2), −10% max HP · Dose 0/2'
    );
    assert.equal(chemist.subjects[1].detail, 'Health 60 · Steady — no arena effect · Dose 0/2');
    assert.equal(
      chemist.subjects[2].detail,
      'Health 80 · Steady — no arena effect · Dose 0/2',
      'Wave 26: every living Chemist slave subject prints its clamped dose'
    );
    assert.equal(chemist.subjects[3].detail, 'War captive · Steady — no arena effect');
    assert.equal(chemist.subjects[4].detail, 'War captive · Steady — no arena effect');
    const psychiatrist = officePracticeView(base, 'psychiatrist');
    assert.deepEqual(psychiatrist.subjects.map((s) => s.id), ['free']);
    assert.equal(psychiatrist.targetLabel, 'Non-enslaved asylum inmate');
    assert.equal(psychiatrist.subjects[0].detail, 'Psyche 50 · Serene — +8 shield');
    const executioner = officePracticeView(base, 'executioner');
    assert.deepEqual(executioner.subjects.map((s) => s.id), ['p1', 'p2']);
    assert.deepEqual(executioner.subjects.map((s) => s.detail), [
      'war captive · intel 20',
      'war captive · intel 55 · broken',
    ]);
    assert.equal(executioner.targetLabel, 'War captive');
    const libitinarius = officePracticeView(base, 'libitinarius');
    assert.deepEqual(libitinarius.subjects.map((s) => s.id), ['r1', 'r2']);
    assert.deepEqual(libitinarius.subjects.map((s) => s.detail), [
      'awaiting the rites · Slave · Fell on the sand · cycle 1',
      'awaiting the rites · Other · Fell on the sand · cycle 1',
    ]);
    assert.equal(libitinarius.targetLabel, 'Remains awaiting the rites');
    // Empty-list copy for every office.
    const empty = practiceCampaign({
      currentOfficeId: 'imperator',
      slaves: [],
      asylumInmates: [],
      prisoners: [],
      remains: [],
    });
    assert.equal(
      officePracticeView(empty, 'eugenicist').protocols[0].reason,
      'No living slave below Splice Tier 3 is available.'
    );
    assert.equal(
      officePracticeView(empty, 'chemist').protocols[0].reason,
      'No living slave or war captive is available.'
    );
    assert.equal(
      officePracticeView(empty, 'psychiatrist').protocols[0].reason,
      'No non-enslaved asylum inmate is available.'
    );
    assert.equal(officePracticeView(empty, 'executioner').protocols[0].reason, 'No prisoner awaits sentence.');
    assert.equal(officePracticeView(empty, 'libitinarius').protocols[0].reason, 'No remains await the rites.');
    // A prisoner alone keeps the Chemist available.
    const captiveOnly = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [],
      prisoners: [callingPrisoner('only')],
    });
    assert.deepEqual(officePracticeView(captiveOnly, 'chemist').subjects.map((s) => s.id), ['only']);
    assert.equal(officePracticeView(captiveOnly, 'chemist').protocols[0].available, true);
  },
  'office-practica-psych-arena': () => {
    assert.deepEqual(PSYCH_STATE_LABELS, {
      steady: 'Steady — no arena effect',
      feral: 'Feral — +15% attack (min +2), −10% max HP',
      serene: 'Serene — +8 shield',
      devout: 'Devout — +15% max HP (min +2), +4 shield, −5% attack',
      lucid: 'Lucid — +10% attack, +4 shield',
    });
    assert.equal(psychStateOf(undefined), 'steady');
    assert.equal(psychStateOf('bogus'), 'steady');
    assert.equal(psychStateOf('feral'), 'feral');
    assert.equal(psychStateLabel('bogus'), 'Steady — no arena effect');
    const withState = (
      state: 'feral' | 'serene' | 'devout' | 'lucid' | 'steady',
      via: 'slave' | 'inmate' | 'prisoner' = 'slave'
    ): CampaignState =>
      practiceCampaign(
        via === 'slave'
          ? { slaves: [callingSlave('subject', { psychState: state })] }
          : via === 'inmate'
            ? { asylumInmates: [callingInmate('subject', { psychState: state })] }
            : { prisoners: [callingPrisoner('subject', { psychState: state })] }
      );
    const makeCombat = (extra: Record<string, unknown> = {}): CombatState =>
      ({
        ...extra,
        units: [
          { id: 'ally_bout_subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
          { id: 'slave_subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
          { id: 'ally_subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
          { id: 'pet_subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
          { id: 'ally_bout_other', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
        ],
      }) as unknown as CombatState;
    const feralCombat = makeCombat();
    const feralBefore = JSON.stringify(feralCombat);
    const feral = applySubjectPsychologyToEncounter(feralCombat, withState('feral'), 'subject');
    assert.notEqual(feral, feralCombat, 'a changed encounter is a new object');
    assert.equal(JSON.stringify(feralCombat), feralBefore, 'the input is never mutated');
    for (const i of [0, 1, 2, 3]) {
      assert.equal(feral.units[i].attack, 23, 'feral adds max(2, round(attack × 0.15))');
      assert.equal(feral.units[i].shield, 2);
      assert.equal(feral.units[i].maxHp, 90, 'feral subtracts max(1, round(maxHp × 0.10)) from maxHp');
      assert.equal(feral.units[i].hp, 50, 'hp is clamped to the new maxHp');
    }
    assert.equal(feral.units[4].attack, 20, 'a non-matching unit is untouched');
    const serene = applySubjectPsychologyToEncounter(makeCombat(), withState('serene'), 'subject');
    for (const i of [0, 1, 2, 3]) {
      assert.equal(serene.units[i].shield, 10, 'serene adds 8 shield');
      assert.equal(serene.units[i].attack, 20);
    }
    const devout = applySubjectPsychologyToEncounter(makeCombat(), withState('devout'), 'subject');
    for (const i of [0, 1, 2, 3]) {
      assert.equal(devout.units[i].maxHp, 115, 'devout adds max(2, round(maxHp × 0.15))');
      assert.equal(devout.units[i].hp, 65, 'hp rises by the same amount');
      assert.equal(devout.units[i].attack, 19, 'devout subtracts max(1, round(attack × 0.05)) floored at 1');
      assert.equal(devout.units[i].shield, 6, 'Wave 22: devout also adds +4 shield to the existing 2');
    }
    const lucid = applySubjectPsychologyToEncounter(makeCombat(), withState('lucid'), 'subject');
    for (const i of [0, 1, 2, 3]) {
      assert.equal(lucid.units[i].attack, 22, 'lucid adds round(attack × 0.10)');
      assert.equal(lucid.units[i].shield, 6, 'lucid adds 4 shield');
    }
    // The min bonuses: tiny units still get +2 attack / +2 maxHp, −1 maxHp and −1 attack.
    const tinyCombat = {
      units: [{ id: 'ally_subject', faction: 'player', hp: 3, maxHp: 5, attack: 4, shield: 0 }],
    } as unknown as CombatState;
    const tinyFeral = applySubjectPsychologyToEncounter(tinyCombat, withState('feral'), 'subject').units[0];
    assert.equal(tinyFeral.attack, 6, 'feral attack bonus floors at +2');
    assert.equal(tinyFeral.maxHp, 4, 'feral maxHp cost floors at −1');
    assert.equal(tinyFeral.hp, 3);
    const tinyDevout = applySubjectPsychologyToEncounter(tinyCombat, withState('devout'), 'subject').units[0];
    assert.equal(tinyDevout.maxHp, 7, 'devout maxHp bonus floors at +2');
    assert.equal(tinyDevout.hp, 5);
    assert.equal(tinyDevout.attack, 3, 'devout attack cost floors at −1');
    assert.equal(tinyDevout.shield, 4, 'devout adds +4 shield even on a tiny unit');
    // A missing maxHp is floored at the unit's current hp.
    const missingMax = {
      units: [{ id: 'ally_subject', faction: 'player', hp: 50, attack: 20, shield: 2 }],
    } as unknown as CombatState;
    const missingFeral = applySubjectPsychologyToEncounter(missingMax, withState('feral'), 'subject').units[0];
    assert.equal(missingFeral.maxHp, 45);
    assert.equal(missingFeral.hp, 45);
    const missingDevout = applySubjectPsychologyToEncounter(missingMax, withState('devout'), 'subject').units[0];
    assert.equal(missingDevout.maxHp, 58);
    assert.equal(missingDevout.hp, 58);
    assert.equal(missingDevout.shield, 6, 'the missing-maxHp devout still gets its +4 shield (2 + 4)');
    // steady / absent / invalid leaves the combat object unchanged.
    const steadyCombat = makeCombat();
    assert.equal(applySubjectPsychologyToEncounter(steadyCombat, withState('steady'), 'subject'), steadyCombat);
    assert.equal(applySubjectPsychologyToEncounter(steadyCombat, withState('feral'), 'nobody'), steadyCombat);
    assert.equal(applySubjectPsychologyToEncounter(steadyCombat, withState('feral'), undefined), steadyCombat);
    // The state is also found on an inmate and (Wave 18) a prisoner, and the spectator fighter id is the fallback.
    const viaInmate = applySubjectPsychologyToEncounter(makeCombat(), withState('lucid', 'inmate'), 'subject');
    assert.equal(viaInmate.units[0].attack, 22);
    const viaPrisoner = applySubjectPsychologyToEncounter(makeCombat(), withState('feral', 'prisoner'), 'subject');
    assert.equal(viaPrisoner.units[0].attack, 23);
    assert.equal(viaPrisoner.units[0].maxHp, 90);
    const spectatorCombat = makeCombat({ spectatorBout: { fighter: { id: 'subject' } } });
    assert.equal(applySubjectPsychologyToEncounter(spectatorCombat, withState('feral')).units[0].attack, 23);
    const explicitWins = applySubjectPsychologyToEncounter(
      makeCombat({ spectatorBout: { fighter: { id: 'nobody' } } }),
      withState('feral'),
      'subject'
    );
    assert.equal(explicitWins.units[0].attack, 23, 'the explicit subject id wins');
    assert.equal(
      applySubjectPsychologyToEncounter(
        makeCombat({ spectatorBout: { fighter: { id: 'nobody' } } }),
        withState('feral')
      ).units[0].attack,
      20,
      'an unknown fallback fighter id changes nothing'
    );
    // Only living player units with the four exact id shapes are touched.
    const sideAndDead = {
      units: [
        { id: 'ally_bout_subject', faction: 'enemy', hp: 50, maxHp: 100, attack: 20, shield: 2 },
        { id: 'slave_subject', faction: 'player', hp: 0, maxHp: 100, attack: 20, shield: 2 },
        { id: 'subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
        { id: 'other_ally_subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
      ],
    } as unknown as CombatState;
    assert.equal(
      applySubjectPsychologyToEncounter(sideAndDead, withState('feral'), 'subject'),
      sideAndDead,
      'enemies, the dead, the bare id and near-misses are untouched'
    );
    // hp is capped at the new maxHp.
    const nearFull = {
      units: [{ id: 'ally_subject', faction: 'player', hp: 95, maxHp: 100, attack: 20, shield: 0 }],
    } as unknown as CombatState;
    const nearFullOut = applySubjectPsychologyToEncounter(nearFull, withState('devout'), 'subject');
    assert.equal(nearFullOut.units[0].maxHp, 115);
    assert.equal(nearFullOut.units[0].hp, 110);
  },
  'office-practica-ui': () => {
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'OFFICE_PRACTICE_IDS.map((id) => officePracticeView(campaign, id))',
      'data-testid="office-practices"',
      'Doctrinal Office Practica',
      'The Offices at Work',
      'Hold the office (or the Imperium) · one practice per office each cycle',
      'data-office-practice={view.id}',
      "data-practice-used={view.usedThisCycle ? 'true' : 'false'}",
      "data-practice-office-held={officeLocked ? 'false' : 'true'}",
      'PERFORMED THIS CYCLE',
      'OFFICE REQUIRED',
      'NOT READY',
      'READY',
      'aria-label={`${view.name} practice subject`}',
      'office-practice-subject-${view.id}',
      'view.subjects.length > 1',
      'view.subjects.some((subject) => subject.id === preferred)',
      'view.subjects[0]?.id',
      '{subject.name} — {subject.detail}',
      'const [subjectChoices, setSubjectChoices] = useState<Partial<Record<OfficePracticeId, string>>>({});',
      'setSubjectChoices((prev) => ({ ...prev, [view.id]: event.target.value }))',
      'office-practice-${view.id}-${protocol.id}',
      'const usable = protocol.available && hasSubject;',
      'disabled={!usable}',
      'onPerformOfficePractice(view.id, protocol.id, selectedSubjectId)',
      'data-testid="office-practica-psych-legend"',
      // Wave 18 accordion
      'const [openOffices, setOpenOffices] = useState<Partial<Record<OfficePracticeId, boolean>>>({});',
      'const firstReadyOffice = OFFICE_PRACTICE_IDS.find((id) => {',
      'const open = openOffices[view.id] ?? defaultOpen;',
      'data-testid={`office-practice-toggle-${view.id}`}',
      'aria-expanded={open}',
      'aria-controls={`office-practice-body-${view.id}`}',
      'hidden={!open}',
      'const officeLocked = !view.officeHeld;',
      "const reason = view.protocols.find((p) => !p.available)?.reason ?? '';",
      // Wave 18 art
      'const OFFICE_ART: Record<OfficePracticeId, string> = {',
      'eugenicist: ASSET_PATHS.officeEugenicistArt,',
      'chemist: ASSET_PATHS.officeChemistArt,',
      'psychiatrist: ASSET_PATHS.officePsychiatristArt,',
      'executioner: ASSET_PATHS.officeExecutionerArt,',
      'libitinarius: ASSET_PATHS.officeLibitinariusArt,',
      'src={OFFICE_ART[view.id]}',
      'src={ASSET_PATHS.officeMarkusAuditArt}',
      // Wave 18 Chancery Audit strip and per-protocol chips
      'data-testid="office-practica-audit"',
      "data-markus-in-power={inPower ? 'true' : 'false'}",
      'const inPower = isMarkusInPower(campaign) && !campaign.endingReached;',
      'Chancery Audit · Markus Vellus',
      'markusStandingTier(campaign.markusDispleasure)',
      'markusPurgeImminent(campaign)',
      'const auditLabel = CHANCERY_AUDIT_LABELS[protocol.auditVerdict];',
      'data-testid={`office-practice-audit-${view.id}-${protocol.id}`}',
      'data-audit-verdict={protocol.auditVerdict}',
      'CHANCERY_AUDIT_GLOSS[protocol.auditVerdict]',
      '“{protocol.auditRemark}”',
      'The Chancery is quiet.',
      'The Chancery has noted you.',
      'A debt to the Chancery is accruing.',
      'The Chancery will levy what it is owed.',
      'The Chancery is preparing a purge.',
      // Wave 18 legend derived from the shared labels
      'const psychLegend = ',
      'PSYCH_STATE_LABELS[state]',
      'Psychological states on the sand — {psychLegend}. Steady has no effect.',
      'asylum’s recovery and private-practice measure; it does not set the arena condition — care',
      'care',
      '(Rehabilitate) returns a patient to Steady.',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must render ${JSON.stringify(token)}`);
    }
    assert.equal(panel.includes('reason.startsWith('), false, 'no reason-string sniffing');
    assert.equal(panel.includes('Feral: +15% attack'), false, 'old hard-coded feral legend is gone');
    assert.equal(panel.includes('Serene: +8 shield'), false, 'old hard-coded serene legend is gone');
    assert.equal(panel.includes('Devout: +10% max'), false, 'old hard-coded devout legend is gone');
    assert.equal(panel.includes('Lucid: +5% attack and +3 shield'), false, 'old hard-coded lucid legend is gone');
    // The legend's derived text matches the engine labels.
    const derivedLegend = (['feral', 'serene', 'devout', 'lucid'] as const)
      .map((state) => `${state[0].toUpperCase()}${state.slice(1)}: ${PSYCH_STATE_LABELS[state].split(' — ')[1]}`)
      .join(' · ');
    assert.equal(
      derivedLegend,
      'Feral: +15% attack (min +2), −10% max HP · Serene: +8 shield · Devout: +15% max HP (min +2), +4 shield, −5% attack · Lucid: +10% attack, +4 shield'
    );
    const polity = source('src/components/PolityView.tsx');
    assert.ok(polity.includes("import { OfficePracticesPanel } from './OfficePracticesPanel';"));
    assert.ok(
      polity.includes(
        'onPerformOfficePractice: (officeId: OfficePracticeId, protocolId: string, subjectId: string) => void;'
      )
    );
    const callingIndex = polity.indexOf('<ArenaCallingsPanel');
    const practiceIndex = polity.indexOf('<OfficePracticesPanel');
    assert.ok(callingIndex > 0 && practiceIndex > callingIndex, 'practica mount after the callings panel');
    assert.ok(
      polity.slice(0, practiceIndex).lastIndexOf('<div className="lg:col-span-12">') > callingIndex,
      'practica gets its own full-width lg:col-span-12 cell after ArenaCallingsPanel'
    );
    const mount = polity.slice(practiceIndex, polity.indexOf('/>', practiceIndex) + 2);
    assert.ok(mount.includes('campaign={campaign}'));
    assert.ok(mount.includes('onPerformOfficePractice={onPerformOfficePractice}'));
  },
  'office-practica-app-wiring': () => {
    const app = source('src/App.tsx');
    assert.ok(
      app.includes(
        "import { applySubjectPsychologyToEncounter, performOfficePractice } from './game/officePractices';"
      )
    );
    assert.ok(app.includes('onPerformOfficePractice={performOfficePracticeAction}'));
    const start = app.indexOf('const performOfficePracticeAction = useCallback(');
    assert.ok(start > 0, 'App defines performOfficePracticeAction');
    const fnEnd = app.indexOf('/** Open a living-world arena challenge', start);
    const fn = app.slice(start, fnEnd);
    for (const token of [
      'performOfficePractice(campaign, officeId, protocolId, subjectId)',
      'if (!res.ok) {',
      'setCampaign(res.state);',
      'showToast(res.message);',
    ]) {
      assert.ok(fn.includes(token), `performOfficePracticeAction includes ${token}`);
    }
    assert.equal(fn.includes('setTheater('), false, 'a practice never switches screens');
    const spectatorStart = app.indexOf('const launchSpectatorBout = useCallback(');
    const ownStart = app.indexOf('const launchOwnFighterBout = useCallback(');
    const ownEnd = app.indexOf('/** Wave 12–14 — the arena callings', ownStart);
    assert.ok(spectatorStart > 0 && ownStart > spectatorStart && ownEnd > ownStart);
    for (const [name, slice] of [
      ['spectator', app.slice(spectatorStart, ownStart)],
      ['own-fighter', app.slice(ownStart, ownEnd)],
    ] as const) {
      assert.equal(
        slice.split('encounter = applySubjectPsychologyToEncounter(encounter, campaign, fighter.id);').length - 1,
        1,
        `${name} applies the chosen subject's psych state once`
      );
      const psychAt = slice.indexOf('applySubjectPsychologyToEncounter(encounter, campaign, fighter.id)');
      const boonAt = slice.indexOf(
        'if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling)'
      );
      assert.ok(psychAt > slice.indexOf('createCombatEncounter('), `${name}: psychology runs after the encounter exists`);
      assert.ok(psychAt < boonAt, `${name}: psychology runs before the calling boon`);
    }
  },
  'office-practica-save-compatibility': () => {
    assert.deepEqual(normalizeOfficePractices(null), {});
    assert.deepEqual(normalizeOfficePractices('nope'), {});
    assert.deepEqual(normalizeOfficePractices({}), {});
    assert.deepEqual(
      normalizeOfficePractices({
        lastCycle: {
          eugenicist: 4.9,
          chemist: -2,
          bogus: 3,
          psychiatrist: 'x',
          executioner: NaN,
          libitinarius: 7,
        },
      }),
      { lastCycle: { eugenicist: 4, chemist: 0, libitinarius: 7 } },
      'finite stamps are floored and clamped to non-negative; unknown ids and non-numbers are dropped'
    );
    const normalized = normalizeOfficePractices({ lastCycle: { eugenicist: 3 } });
    assert.deepEqual(normalizeOfficePractices(normalized), normalized, 'the normalizer is idempotent');
    assert.equal(normalizeOfficePractices({ lastCycle: { eugenicist: Infinity } }).lastCycle, undefined);
    assert.equal(normalizeOfficePractices({ lastCycle: {} }).lastCycle, undefined);
    // No seeding on a fresh campaign; legacy saves load an empty object; stray ids are dropped.
    const fresh = createInitialCampaign(CALLING_PROFILE);
    assert.equal(fresh.officePractices, undefined);
    assert.deepEqual(normalizeCampaign(fresh).officePractices, {});
    const customSave = {
      ...callingCampaign(),
      officePractices: { lastCycle: { eugenicist: 2, bogus: 9 } },
    };
    assert.deepEqual(
      normalizeCampaign(customSave as unknown as CampaignState).officePractices,
      { lastCycle: { eugenicist: 2 } }
    );
    // The optional slave/inmate/prisoner psych fields survive the roster normalizers.
    const withPsych = {
      ...callingCampaign(),
      slaves: [
        callingSlave('slave_psych', {
          psychState: 'lucid',
          experimentalStrain: 'Clarity Tonic',
          chemistDoses: 5,
          lastDraught: 'Clarity Tonic',
        }),
      ],
      asylumInmates: [callingInmate('inmate_psych', { psychState: 'devout' })],
      prisoners: [callingPrisoner('prisoner_psych', { psychState: 'feral' })],
    };
    const reloaded = normalizeCampaign(withPsych as unknown as CampaignState);
    assert.equal(reloaded.slaves[0].psychState, 'lucid');
    assert.equal(reloaded.slaves[0].experimentalStrain, 'Clarity Tonic');
    assert.equal(reloaded.slaves[0].lastDraught, 'Clarity Tonic');
    assert.equal(reloaded.slaves[0].chemistDoses, 2, 'chemistDoses is clamped to 0..2 and floored');
    assert.equal(reloaded.asylumInmates[0].psychState, 'devout');
    assert.equal(reloaded.prisoners[0].psychState, 'feral', 'Prisoner.psychState survives the object-array');
    const doseClamp = {
      ...callingCampaign(),
      slaves: [
        callingSlave('neg', { chemistDoses: -4 }),
        callingSlave('frac', { chemistDoses: 1.9 }),
        callingSlave('str', { chemistDoses: 'x' as unknown as number }),
        callingSlave('missing'),
      ],
    };
    const clamped = normalizeCampaign(doseClamp as unknown as CampaignState);
    assert.deepEqual(
      clamped.slaves.map((s) => s.chemistDoses),
      [0, 1, 0, 0],
      'chemistDoses normalizes to a whole number in 0..2 (missing/invalid → 0)'
    );
    // The save mapping and optional type declarations are wired in source.
    const save = source('src/game/saveSystem.ts');
    assert.ok(save.includes("import { normalizeOfficePractices } from './officePractices';"));
    assert.ok(save.includes('officePractices: (value) => normalizeOfficePractices(value),'));
    assert.ok(save.includes('chemistDoses: Math.max(0, Math.min(2, Math.floor(finiteNumber(slave.chemistDoses, 0)))),'));
    // The prisoner normalizer later gained the Wave 91 drug-habit clamp; the
    // office psych fields still normalize through the same array mapping.
    assert.match(save, /prisoners: \(value\) =>\s*objectArray<Record<string, unknown>>\(value\)\.map\(\(prisoner\) => \{/);
    assert.ok(save.includes('drugAddiction: clampNumber(prisoner.drugAddiction, 0, 100, 0),'));
    assert.equal(save.includes('chanceryAudit'), false, 'the Chancery Audit adds no save field');
    const types = source('src/game/types.ts');
    assert.ok(types.includes('export type PsychState ='));
    assert.ok(types.includes('psychState?: PsychState;'));
    assert.ok(types.includes('experimentalStrain?: string;'));
    assert.ok(types.includes('chemistDoses?: number;'));
    assert.ok(types.includes('lastDraught?: string;'));
    assert.ok(types.includes('export interface OfficePracticesState {'));
    assert.ok(types.includes('lastCycle?: Partial<Record<OfficePracticeId, number>>;'));
    assert.ok(types.includes('officePractices?: OfficePracticesState;'));
  },
  'world3d-office-pavilions': () => {
    const world = source('src/components/ImperiumWorld3DView.tsx');
    for (const token of [
      "offices: { label: 'Doctrinal Offices', pos: [0, 7.2, 13.5], target: [0, 0.4, 2.6] },",
      'OFFICE_PRACTICE_IDS.forEach((officeId) => {',
      'const view = officePracticeView(campaign, officeId);',
      'id: `entity_office_${officeId}`',
      'name: `Office of the ${view.name}`',
      "subtitle: `${view.latin} · ${held ? 'Your Office' : 'Not currently held'}`",
      "category: 'Doctrinal Office'",
      "actionLabel: 'Open Office Practica'",
      "actionTarget: { kind: 'office_practice' }",
      'imagePath: world.imagePath',
      'position: [world.x, 0, world.z]',
      'view.subjects.length',
      "| { kind: 'office_practice' };",
      'const officeGroup = new THREE.Group();',
      'officeGroup.position.set(meta.x, 0, meta.z);',
      'new THREE.CylinderGeometry(0.78, 0.92, 0.16',
      'new THREE.BoxGeometry(0.5, 0.95, 0.5)',
      'new THREE.TorusGeometry(0.32, 0.035',
      'new THREE.OctahedronGeometry(0.3, 0)',
      'new THREE.IcosahedronGeometry(0.3, 0)',
      'new THREE.SphereGeometry(0.27',
      'new THREE.ConeGeometry(0.28, 0.52, 4)',
      'new THREE.BoxGeometry(0.4, 0.4, 0.4)',
      'new THREE.MeshBasicMaterial({ color: meta.colorNum })',
      'addStaticLabel(officeGroup, meta.name, meta.color, 2.85, meta.latin);',
      'attachPickableTo(staticPickables, officeGroup, `entity_office_${officeId}`);',
      'const heldPlayableOffice = OFFICE_PRACTICE_IDS.find(',
      'offices: heldPlayableOffice',
      'entity_office_eugenicist',
      'data-testid="world3d-offices"',
      'data-testid={`world3d-office-chip-${officeId}`}',
      'aria-pressed={selected}',
      "jumpToLandmark('offices');",
      'setSelectedEntityId(`entity_office_${officeId}`);',
      '· Your office',
      'Doctrinal Office pavilion',
    ]) {
      assert.ok(world.includes(token), `ImperiumWorld3DView includes ${JSON.stringify(token)}`);
    }
    for (const [id, x, z, color, glyph, imagePath] of [
      ['eugenicist', '-5.4', '2.7', '#7CE0C9', 'octahedron', 'officeEugenicistArt'],
      ['chemist', '-2.8', '4.0', '#E6C7F5', 'icosahedron', 'officeChemistArt'],
      ['psychiatrist', '0', '4.4', '#8FB7FF', 'sphere', 'officePsychiatristArt'],
      ['executioner', '2.8', '4.0', '#F08E8E', 'cone', 'officeExecutionerArt'],
      ['libitinarius', '5.4', '2.7', '#D8B06A', 'cube', 'officeLibitinariusArt'],
    ] as const) {
      const start = world.indexOf(`  ${id}: {`);
      assert.ok(start > 0, `OFFICE_WORLD_META has ${id}`);
      const block = world.slice(start, world.indexOf('  },', start));
      for (const token of [
        `x: ${x},`,
        `z: ${z},`,
        `color: '${color}',`,
        `glyph: '${glyph}',`,
        `imagePath: ASSET_PATHS.${imagePath},`,
      ]) {
        assert.ok(block.includes(token), `OFFICE_WORLD_META.${id} includes ${token}`);
      }
    }
    assert.equal(world.includes('imagePath: ASSET_PATHS.loreEugenicist,'), false, 'Wave 18 dossier art replaced the lore plate');
    const sim = source('src/components/world3d/worldSimulators.ts');
    const keyStart = sim.indexOf('export function computeStructuralSceneKey(');
    const keyEnd = sim.indexOf('\n}', keyStart);
    assert.ok(keyStart > 0 && keyEnd > keyStart, 'computeStructuralSceneKey exists');
    const keySource = sim.slice(keyStart, keyEnd);
    assert.equal(keySource.includes('currentOfficeId'), false, 'the structural scene key needs no office fields');
    assert.equal(keySource.includes('officePractices'), false, 'the structural scene key needs no practice fields');
  },
  'office-practica-chancery-audit': (doc) => {
    assert.deepEqual(CHANCERY_AUDIT_LABELS, { sealed: 'SEALED', noted: 'NOTED', flagged: 'FLAGGED' });
    assert.deepEqual(CHANCERY_AUDIT_DELTA, { sealed: -1, noted: 0, flagged: 2 });
    assert.deepEqual(CHANCERY_AUDIT_GLOSS, {
      sealed: 'The ledger eases.',
      noted: 'Nothing is written.',
      flagged: 'The ledger is marked against you.',
    });
    const expected: Record<string, Record<string, [string, string]>> = {
      eugenicist: {
        legion: ['noted', 'Bulk is honest, and honesty is expensive. I note the purchase.'],
        venator: ['flagged', 'A hunter answers to blood, not to the ledger. I distrust an instrument I cannot audit.'],
        oracle: ['sealed', 'A mind that reads the crowd reads the board. Seal it.'],
      },
      chemist: {
        fury: ['flagged', 'A hammer with a heartbeat. Loud, costly, and yours to explain.'],
        serenity: ['sealed', 'A calm hand is a useful hand. Seal the draught.'],
        clarity: ['noted', 'A sharper mirror, noted. See that it reflects only what you own.'],
      },
      psychiatrist: {
        catharsis: ['noted', 'You opened a wound and called the weeping a cure. I note the charity.'],
        aversion: ['sealed', 'A patient taught to recoil from every soft thought. That is governance. Seal it.'],
        conditioning: ['flagged', 'You spend a patient to make a brute. The Chancery dislikes waste.'],
      },
      executioner: {
        public_example: ['noted', 'A sentence heard across the forum is a sentence the crowd thinks it owns. Note it.'],
        rooster_farce: ['sealed', 'The crowd laughs, the fisc fills, and no one looks at the throne. Seal it.'],
        quiet_mercy: ['flagged', 'Mercy is a private luxury. The ledger is public. I mark the sentiment.'],
      },
      libitinarius: {
        pyre: ['noted', 'Ash is tidy. The Chancery notes tidiness.'],
        grave: ['flagged', 'Marble keeps what the dead should have paid forward. I mark the sentiment.'],
        study: ['sealed', 'The dead make excellent maps. Seal it.'],
      },
    };
    for (const id of OFFICE_PRACTICE_IDS) {
      const view = officePracticeView(practiceCampaign(), id);
      assert.equal(view.protocols.length, 3);
      assert.equal(
        new Set(view.protocols.map((p) => p.auditVerdict)).size,
        3,
        `${id} must carry exactly one of each stamp`
      );
      assert.deepEqual(
        [...view.protocols.map((p) => p.auditVerdict)].sort(),
        ['flagged', 'noted', 'sealed'],
        `${id} stamps are one sealed, one noted, one flagged`
      );
      for (const p of view.protocols) {
        const [verdict, remark] = expected[id][p.id];
        assert.equal(p.auditVerdict, verdict, `${id} ${p.id} verdict`);
        assert.equal(p.auditRemark, remark, `${id} ${p.id} remark`);
        assert.deepEqual(chanceryAudit(id, p.id), { verdict, remark });
        assert.ok(doc.includes(remark), `the guide quotes the ${id} ${p.id} remark`);
      }
    }
    assert.deepEqual(chanceryAudit('eugenicist', 'bogus'), { verdict: 'noted', remark: '' });
    const inPowerBase = (): CampaignState =>
      practiceCampaign({
        currentOfficeId: 'eugenicist',
        markusTakeover: { cycle: 1, previousCompanionId: 'sentinel' },
        markusDispleasure: 50,
      });
    const base = inPowerBase();
    const sealed = applyChanceryAudit(base, 'eugenicist', 'oracle');
    assert.equal(sealed.verdict, 'sealed');
    assert.equal(sealed.inPower, true);
    assert.equal(sealed.delta, -1);
    assert.equal(sealed.state.markusDispleasure, 49);
    assert.notEqual(sealed.state, base, 'an effective audit returns a new campaign');
    const flagged = applyChanceryAudit(base, 'eugenicist', 'venator');
    assert.equal(flagged.delta, 2);
    assert.equal(flagged.state.markusDispleasure, 52);
    const noted = applyChanceryAudit(base, 'eugenicist', 'legion');
    assert.equal(noted.delta, 0);
    assert.equal(noted.state, base, 'NOTED writes nothing');
    // markusAttention.takenOver is the other in-power branch.
    const viaAttention = practiceCampaign({
      markusAttention: { tier: 4, noticeCount: 0, lastTutorCycle: 0, seenLineIds: [], takenOver: true },
      markusDispleasure: 10,
    });
    assert.equal(applyChanceryAudit(viaAttention, 'chemist', 'fury').state.markusDispleasure, 12);
    // Advisory when Markus is not in power or the ending has been reached.
    const advisoryBase = practiceCampaign({ markusDispleasure: 50 });
    const advisory = applyChanceryAudit(advisoryBase, 'eugenicist', 'oracle');
    assert.equal(advisory.inPower, false);
    assert.equal(advisory.delta, 0);
    assert.equal(advisory.state, advisoryBase);
    assert.equal(advisory.state.markusDispleasure, 50);
    const ended = applyChanceryAudit(
      { ...base, endingReached: 'apotheosis_divus' },
      'eugenicist',
      'oracle'
    );
    assert.equal(ended.inPower, false);
    assert.equal(ended.delta, 0);
    // Clamps: an effective delta of 0 at either bound, never below 0 or above 100.
    const zeroBase = practiceCampaign({
      markusTakeover: { cycle: 1, previousCompanionId: 'sentinel' },
      markusDispleasure: 0,
    });
    const atZero = applyChanceryAudit(zeroBase, 'eugenicist', 'oracle');
    assert.equal(atZero.delta, 0);
    assert.equal(atZero.state, zeroBase);
    const hundredBase = practiceCampaign({
      markusTakeover: { cycle: 1, previousCompanionId: 'sentinel' },
      markusDispleasure: 100,
    });
    const atHundred = applyChanceryAudit(hundredBase, 'eugenicist', 'venator');
    assert.equal(atHundred.delta, 0);
    assert.equal(atHundred.state, hundredBase);
    // Exact suffix shapes.
    const remark = 'A mind that reads the crowd reads the board. Seal it.';
    assert.equal(
      chanceryAuditSuffix('sealed', remark, -1, true),
      ` Chancery audit — SEALED: “${remark}” The ledger eases.`
    );
    assert.equal(
      chanceryAuditSuffix('noted', remark, 0, true),
      ` Chancery audit — NOTED: “${remark}”`
    );
    assert.equal(
      chanceryAuditSuffix('flagged', remark, 2, true),
      ` Chancery audit — FLAGGED: “${remark}” The ledger is marked against you.`
    );
    assert.equal(
      chanceryAuditSuffix('flagged', remark, 0, true),
      ` Chancery audit — FLAGGED: “${remark}”`,
      'a clamped STAMP gets no ledger sentence'
    );
    assert.equal(
      chanceryAuditSuffix('sealed', remark, -1, false),
      ` Chancery audit — SEALED (advisory): “${remark}”`
    );
    assert.equal(
      chanceryAuditSuffix('flagged', remark, 2, false),
      ` Chancery audit — FLAGGED (advisory): “${remark}”`,
      'advisory never carries a ledger sentence'
    );
    // Integration: the suffix is appended to the success message and markusBriefing; failures are untouched.
    const sealedRun = performOfficePractice(base, 'eugenicist', 'oracle', 'slot_s1');
    assert.equal(sealedRun.ok, true);
    assert.equal(sealedRun.state.markusDispleasure, 49);
    assert.ok(sealedRun.message.endsWith(` Chancery audit — SEALED: “${remark}” The ledger eases.`));
    assert.equal(sealedRun.state.markusBriefing, sealedRun.message);
    const notedRun = performOfficePractice(base, 'eugenicist', 'legion', 'slot_s1');
    assert.ok(
      notedRun.message.includes(
        ' Chancery audit — NOTED: “Bulk is honest, and honesty is expensive. I note the purchase.”'
      )
    );
    assert.equal(notedRun.message.includes('The ledger eases.'), false);
    assert.equal(notedRun.state.markusDispleasure, 50);
    const advisoryRun = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'eugenicist', markusDispleasure: 50 }),
      'eugenicist',
      'oracle',
      'slot_s1'
    );
    assert.ok(advisoryRun.message.includes(' Chancery audit — SEALED (advisory): '));
    assert.equal(advisoryRun.message.includes('The ledger eases.'), false);
    assert.equal(advisoryRun.state.markusDispleasure, 50);
    const failedRun = performOfficePractice(base, 'eugenicist', 'oracle', 'missing');
    assert.equal(failedRun.ok, false);
    assert.equal(failedRun.state, base);
    assert.equal(failedRun.message.includes('Chancery audit'), false);
    // No direct levy/purge and no new save field: stepMarkusLedger remains the single collector.
    const officeEngine = source('src/game/officePractices.ts');
    assert.ok(officeEngine.includes("import { isMarkusInPower } from './markusLedger';"));
    assert.equal(officeEngine.includes('applyPurge('), false);
    assert.equal(officeEngine.includes('stepMarkusLedger('), false);
  },
  'office-practica-wave18-art': () => {
    const art: Array<[keyof typeof ASSET_PATHS, string]> = [
      ['officeEugenicistArt', 'office_eugenicist_magister_generis.jpg'],
      ['officeChemistArt', 'office_chemist_magister_chemiae.jpg'],
      ['officePsychiatristArt', 'office_psychiatrist_medicus_mentis.jpg'],
      ['officeExecutionerArt', 'office_executioner_carnifex_imperii.jpg'],
      ['officeLibitinariusArt', 'office_libitinarius_undertaker_of_the_marble.jpg'],
      ['officeMarkusAuditArt', 'office_chancery_markus_vellus_audit.jpg'],
    ];
    const gallery = source('docs/artwork-gallery.md');
    for (const [key, file] of art) {
      assert.equal(ASSET_PATHS[key], `/src/assets/images/${file}`, `${key} maps to ${file}`);
      assert.ok(gallery.includes(`src/assets/images/${file}`), `artwork-gallery catalogues ${file}`);
      assert.ok(gallery.includes(file), `artwork-gallery names ${file}`);
    }
    const center = source('src/components/OfficePracticesPanel.tsx');
    const world = source('src/components/ImperiumWorld3DView.tsx');
    for (const [key] of art.slice(0, 5)) {
      assert.ok(center.includes(`ASSET_PATHS.${key}`), `panel uses ${key}`);
      assert.ok(world.includes(`imagePath: ASSET_PATHS.${key},`), `3D offce dossier uses ${key}`);
    }
    assert.ok(center.includes('src={ASSET_PATHS.officeMarkusAuditArt}'), 'audit strip uses the Markus art');
    const catalog = source('src/game/artworkCatalog.ts');
    for (const [key] of art) {
      assert.ok(catalog.includes(`key: '${key}'`), `artworkCatalog catalogues ${key}`);
    }
    for (const [, file] of art) {
      const bytes = readFileSync(join(process.cwd(), 'src/assets/images', file));
      assert.ok(bytes.length > 0, `${file} exists and is non-empty`);
    }
  },
  'office-practica-wave18-ui': () => {
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'const [openOffices, setOpenOffices] = useState<Partial<Record<OfficePracticeId, boolean>>>({});',
      'const firstReadyOffice = OFFICE_PRACTICE_IDS.find((id) => {',
      'campaign.currentOfficeId === view.id ||',
      "campaign.currentOfficeId === 'imperator' && view.id === firstReadyOffice",
      'const open = openOffices[view.id] ?? defaultOpen;',
      'data-testid={`office-practice-toggle-${view.id}`}',
      'aria-expanded={open}',
      'aria-controls={`office-practice-body-${view.id}`}',
      'setOpenOffices((prev) => ({ ...prev, [view.id]: !(prev[view.id] ?? defaultOpen) }))',
      '{!open && reason ? (',
      'id={`office-practice-body-${view.id}`}',
      'hidden={!open}',
      'const officeLocked = !view.officeHeld;',
      'data-testid="office-practica-audit"',
      "data-markus-in-power={inPower ? 'true' : 'false'}",
      'const inPower = isMarkusInPower(campaign) && !campaign.endingReached;',
      '{markusStandingLine(campaign)}',
      'Chancery Audit · Markus Vellus',
      'markusPurgeImminent(campaign)',
      'markusStandingTier(campaign.markusDispleasure)',
      'CHANCERY_AUDIT_LABELS[protocol.auditVerdict]',
      'data-testid={`office-practice-audit-${view.id}-${protocol.id}`}',
      'data-audit-verdict={protocol.auditVerdict}',
      '“{protocol.auditRemark}”',
      'CHANCERY_AUDIT_GLOSS[protocol.auditVerdict]',
      'title={tooltip}',
      'const tooltip = protocolTooltip(protocol);',
      'return `${protocol.available ? protocol.effect : `${protocol.reason} ${protocol.effect}`} — ${audit}`;',
      'const psychLegend = ',
      'PSYCH_STATE_LABELS[state]',
      'Psychological states on the sand — {psychLegend}. Steady has no effect.',
      'asylum’s recovery and private-practice measure; it does not set the arena condition — care',
      'The Shadow Chancellor reads every protocol before it is performed. SEALED eases his displeasure by 1 · FLAGGED adds 2 · NOTED writes nothing.',
      'The Shadow Chancellor keeps his verdicts in the margin — SEALED, NOTED, FLAGGED. They bind only once Markus Vellus has taken the Shadow Chancellor’s seat.',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel (Wave 18) must include ${JSON.stringify(token)}`);
    }
    assert.equal(panel.includes('reason.startsWith('), false);
    assert.equal(panel.includes('Feral: +15% attack'), false);
    assert.equal(panel.includes('+10% max'), false);
    assert.equal(panel.includes('+5% attack and +3 shield'), false);
  },
  'libitinarius-remains-legibility': () => {
    const kinds: Array<[RemainsRecord['kind'], string]> = [
      ['heir', 'Heir'],
      ['spouse', 'Spouse'],
      ['slave', 'Slave'],
      ['prisoner', 'Prisoner'],
      ['citizen', 'Citizen'],
      ['other', 'Other'],
    ];
    const base = practiceCampaign({
      remains: kinds.map(([kind]) => callingRemains(`r_${kind}`, { kind, cause: 'Fell on the sand', cycle: 7 })),
    });
    const view = officePracticeView(base, 'libitinarius');
    assert.equal(view.targetLabel, 'Remains awaiting the rites');
    assert.deepEqual(
      view.subjects.map((s) => s.detail),
      kinds.map(([, label]) => `awaiting the rites · ${label} · Fell on the sand · cycle 7`)
    );
    const unknown = practiceCampaign({
      remains: [callingRemains('r_bogus', { kind: 'bogus' as RemainsRecord['kind'], cause: 'Unknown end', cycle: 2 })],
    });
    assert.equal(
      officePracticeView(unknown, 'libitinarius').subjects[0].detail,
      'awaiting the rites · Other · Unknown end · cycle 2'
    );
    assert.ok(source('src/game/officePractices.ts').includes("targetLabel: 'Remains awaiting the rites'"));
  },
  'office-practica-chancery-purse': () => {
    assert.equal(CHANCERY_PURSE_DA, 10, 'the marked-protocol stipend is 10 DA');
    const rotation = (cycle: number): string[] =>
      OFFICE_PRACTICE_IDS.map((id) => chanceryChoiceProtocolId(id, cycle));
    assert.deepEqual(rotation(0), ['legion', 'fury', 'catharsis', 'public_example', 'pyre']);
    assert.deepEqual(rotation(1), ['venator', 'serenity', 'aversion', 'rooster_farce', 'grave']);
    assert.deepEqual(rotation(2), ['oracle', 'clarity', 'conditioning', 'quiet_mercy', 'study']);
    assert.deepEqual(rotation(3), rotation(0), 'the docket wraps every three cycles');
    assert.deepEqual(rotation(4.9), rotation(1), 'fractional cycles floor');
    assert.deepEqual(rotation(-5), rotation(0), 'negative cycles clamp to zero');
    assert.deepEqual(rotation(Number.NaN), rotation(0), 'NaN cycles clamp to zero');
    assert.deepEqual(rotation(Number.POSITIVE_INFINITY), rotation(0), 'non-finite cycles clamp to zero');
    assert.equal(chanceryChoiceProtocolId('bogus' as never, 1), '', 'an unknown office returns an empty id');
    const powered = practiceCampaign({
      markusAttention: { tier: 4, noticeCount: 1, lastTutorCycle: 0, seenLineIds: [], takenOver: true },
      markusDispleasure: 50,
    });
    for (const id of OFFICE_PRACTICE_IDS) {
      const chosen = chanceryChoiceProtocolId(id, powered.cycle);
      const advisoryView = officePracticeView(practiceCampaign(), id);
      assert.ok(
        advisoryView.protocols.every((p) => p.markedForPurse === false),
        `${id}: advisory view marks no protocol for the purse`
      );
      const poweredView = officePracticeView(powered, id);
      assert.deepEqual(
        poweredView.protocols.filter((p) => p.markedForPurse).map((p) => p.id),
        [chosen],
        `${id}: only the cycle's docket protocol is marked in power`
      );
      const endedView = officePracticeView({ ...powered, endingReached: 'sovereign_leviathan' }, id);
      assert.ok(
        endedView.protocols.every((p) => p.markedForPurse === false),
        `${id}: endingReached disables the purse flag`
      );
    }
    // The marked protocol pays exactly 10 DA more in power, after the audit suffix.
    const markedId = chanceryChoiceProtocolId('chemist', powered.cycle); // cycle 3 % 3 = 0 → fury
    const advisoryRun = performOfficePractice(practiceCampaign(), 'chemist', markedId, 'slot_s1');
    const paidRun = performOfficePractice(powered, 'chemist', markedId, 'slot_s1');
    assert.equal(advisoryRun.ok, true, advisoryRun.message);
    assert.equal(paidRun.ok, true, paidRun.message);
    assert.equal(paidRun.state.dinarii, advisoryRun.state.dinarii + CHANCERY_PURSE_DA);
    const payable = officePracticeView(powered, 'chemist').protocols.find((p) => p.id === markedId)!;
    const auditDelta = applyChanceryAudit(powered, 'chemist', markedId).delta;
    const suffix = chanceryAuditSuffix(
      payable.auditVerdict,
      payable.auditRemark,
      auditDelta,
      true
    );
    const purseSentence = ` The Chancery’s Purse: ${payable.name} was marked on this cycle’s docket. His clerk counts out ${CHANCERY_PURSE_DA} DA.`;
    assert.ok(paidRun.message.endsWith(purseSentence), 'the exact purse sentence closes the message');
    assert.ok(paidRun.message.endsWith(`${suffix}${purseSentence}`), 'the purse follows the audit suffix');
    assert.equal(paidRun.state.markusBriefing, paidRun.message);
    assert.equal(
      paidRun.state.markusDispleasure,
      applyChanceryAudit(powered, 'chemist', markedId).state.markusDispleasure,
      'the purse does not change the audit delta'
    );
    assert.equal(paidRun.state.officePractices?.lastCycle?.chemist, powered.cycle);
    // An unmarked protocol in power pays nothing.
    const unmarkedId = officePracticeView(powered, 'chemist').protocols.find((p) => !p.markedForPurse)!.id;
    const unmarked = performOfficePractice(powered, 'chemist', unmarkedId, 'slot_s1');
    assert.equal(unmarked.ok, true, unmarked.message);
    assert.equal(unmarked.state.dinarii, 1000, 'an unmarked protocol receives no purse');
    assert.equal(unmarked.message.includes('The Chancery’s Purse:'), false);
    // Advisory, ending, failed and repeat attempts pay nothing.
    const advisory = performOfficePractice(practiceCampaign(), 'chemist', markedId, 'slot_s1');
    assert.equal(advisory.state.dinarii, 1000, 'out of power the purse pays nothing');
    assert.equal(advisory.message.includes('The Chancery’s Purse:'), false);
    const ended = performOfficePractice(
      { ...powered, endingReached: 'sovereign_leviathan' },
      'chemist',
      markedId,
      'slot_s1'
    );
    assert.equal(ended.ok, true, ended.message);
    assert.equal(ended.state.dinarii, 1000, 'after the ending the purse pays nothing');
    assert.equal(ended.message.includes('The Chancery’s Purse:'), false);
    assert.match(ended.message, /Chancery audit — .* \(advisory\):/);
    const missing = performOfficePractice(powered, 'chemist', markedId, 'nobody');
    assert.equal(missing.ok, false);
    assert.equal(missing.state, powered, 'a failed practice leaves the exact campaign untouched');
    assert.equal(missing.message.includes('Chancery'), false);
    const repeated = performOfficePractice(paidRun.state, 'chemist', markedId, 'slot_s1');
    assert.equal(repeated.ok, false);
    assert.equal(repeated.message, 'Already practised this cycle.');
    assert.equal(repeated.state, paidRun.state, 'a repeat cannot collect the purse twice');
    const otherOffice = performOfficePractice(paidRun.state, 'libitinarius', 'pyre', 'slot_r1');
    assert.equal(otherOffice.ok, true, otherOffice.message);
    assert.equal(otherOffice.state.dinarii, paidRun.state.dinarii + CHANCERY_PURSE_DA, 'another office can still collect its own purse');
    // NaN-safe purse arithmetic, and the marked purse stacks on the farce's own income.
    const nanPaid = performOfficePractice({ ...powered, dinarii: Number.NaN }, 'chemist', markedId, 'slot_s1');
    assert.equal(nanPaid.state.dinarii, 10, 'NaN dinarii is treated as 0 before the +10 purse');
    const farceId = chanceryChoiceProtocolId('executioner', powered.cycle);
    assert.equal(farceId, 'public_example');
    const farceBase = { ...powered, cycle: 4 }; // cycle 4 % 3 = 1 → rooster_farce
    const farce = performOfficePractice(farceBase, 'executioner', 'rooster_farce', 'slot_p1');
    assert.equal(farce.ok, true, farce.message);
    assert.equal(farce.state.dinarii, 1000 + 72 + CHANCERY_PURSE_DA, 'the farce pays 72 + the 10 DA marked purse');
    assert.ok(farce.message.endsWith(
      ' The Chancery’s Purse: Rooster Farce was marked on this cycle’s docket. His clerk counts out 10 DA.'
    ));
    // Source tokens and the no-save-field promise.
    const engine = source('src/game/officePractices.ts');
    for (const token of [
      'export const CHANCERY_PURSE_DA = 10;',
      'export function chanceryChoiceProtocolId(officeId: OfficePracticeId, cycle: number): string',
      'markedForPurse: boolean;',
      'markedForPurse: inPower && purseProtocolId === p.id,',
      'markedForPurse =',
      'audit.inPower && chanceryChoiceProtocolId(officeId, campaign.cycle) === protocolId',
      '` The Chancery’s Purse: ${protocol.name} was marked on this cycle’s docket. His clerk counts out ${CHANCERY_PURSE_DA} DA.`',
      '{ dinarii: Math.max(0, finite(audit.state.dinarii)) + CHANCERY_PURSE_DA }',
    ]) {
      assert.ok(engine.includes(token), `officePractices must contain ${JSON.stringify(token)}`);
    }
    const save = source('src/game/saveSystem.ts');
    assert.equal(save.includes('CHANCERY_PURSE'), false, 'the purse adds no save field');
    assert.equal(save.includes('markedForPurse'), false, 'the purse adds no save field');
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'CHANCERY_PURSE_DA',
      'chanceryChoiceProtocolId',
      'data-testid="office-practice-purse-copy"',
      '`The Chancery’s Purse · this cycle he pays ${CHANCERY_PURSE_DA} DA for the marked rite in each office. His audit still takes its due.`',
      "'The Chancery’s Purse · the rite is marked in the margin; no stipend is paid while the seal is advisory.'",
      'data-testid={`office-practice-purse-${view.id}-${protocol.id}`}',
      '`His purse · +${CHANCERY_PURSE_DA} DA`',
      "'Marked in the margin'",
      'protocol.markedForPurse ||',
      '!inPower && chanceryChoiceProtocolId(view.id, campaign.cycle) === protocol.id',
      'rounded-full border px-1.5 font-mono-num text-[7px]',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must render ${JSON.stringify(token)}`);
    }
  },
  'office-practica-wave22-crests': () => {
    assert.deepEqual(Object.keys(OFFICE_CRESTS).sort(), [...OFFICE_PRACTICE_IDS].sort());
    for (const id of OFFICE_PRACTICE_IDS) {
      assert.equal(OFFICE_CRESTS[id], `/src/assets/images/crests/office_crest_${id}.jpg`);
      const bytes = readFileSync(join(process.cwd(), 'src/assets/images/crests', `office_crest_${id}.jpg`));
      assert.ok(bytes.length > 10_000, `${id} crest exists and is not empty`);
      // Minimal JPEG SOF parse: every crest must be 512×512.
      let dims: [number, number] | null = null;
      for (let i = 2; i + 9 < bytes.length; ) {
        if (bytes[i] !== 0xff) {
          i += 1;
          continue;
        }
        const marker = bytes[i + 1];
        const len = bytes.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xc3) {
          dims = [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
          break;
        }
        i += 2 + len;
      }
      assert.deepEqual(dims, [512, 512], `${id} crest is 512×512`);
    }
    assert.equal(OFFICE_CHANCERY_CREST, '/src/assets/images/crests/office_crest_chancery_markus.jpg');
    const chancery = readFileSync(join(process.cwd(), 'src/assets/images/crests/office_crest_chancery_markus.jpg'));
    assert.ok(chancery.length > 10_000, 'the Chancery crest exists');
    const crests = source('src/game/officeCrests.ts');
    assert.ok(crests.includes('export const OFFICE_CRESTS: Record<OfficePracticeId, string> = {'));
    assert.ok(crests.includes('export const OFFICE_CHANCERY_CREST ='));
    // The crest layer deliberately stays out of the 97-plate catalogue.
    assert.equal(
      Object.values(ASSET_PATHS).some((value) => String(value).includes('/crests/')),
      false,
      'no crest is registered in ASSET_PATHS'
    );
    assert.equal(source('src/game/data.ts').includes('office_crest_'), false, 'no crest in data.ts');
    assert.equal(source('src/game/artworkCatalog.ts').includes('office_crest_'), false, 'no crest in artworkCatalog.ts');
    assert.equal(source('docs/artwork-gallery.md').includes('office_crest_'), false, 'the artwork gallery stays unchanged');
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      "import { OFFICE_CHANCERY_CREST, OFFICE_CRESTS } from '../game/officeCrests';",
      'src={OFFICE_CRESTS[view.id]}',
      'data-testid={`office-crest-${view.id}`}',
      'h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-[#C89B54]/70',
      'src={OFFICE_CHANCERY_CREST}',
      'data-testid="office-chancery-crest"',
      'h-20 w-20 shrink-0 rounded-full object-cover ring-1 ring-[#C89B54]/70',
      'grayscale opacity-60',
      'src={ASSET_PATHS.officeMarkusAuditArt}',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must include ${JSON.stringify(token)}`);
    }
    const world = source('src/components/ImperiumWorld3DView.tsx');
    for (const token of [
      "import { OFFICE_CRESTS } from '../game/officeCrests';",
      "selectedEntity.id.startsWith('entity_office_')",
      "const officeId = selectedEntity.id.slice('entity_office_'.length) as OfficePracticeId;",
      'const crest = OFFICE_CRESTS[officeId];',
      'src={crest}',
      'data-testid="world3d-office-dossier-crest"',
      'absolute bottom-2.5 left-2.5 h-20 w-20 rounded-full object-cover ring-1 ring-[#C89B54]/80',
    ]) {
      assert.ok(world.includes(token), `ImperiumWorld3DView must include ${JSON.stringify(token)}`);
    }
  },
  'office-practica-wave22-animation': () => {
    const world = source('src/components/ImperiumWorld3DView.tsx');
    for (const token of [
      'const officeAnimations: Array<{',
      '  pivot: THREE.Group;',
      '  ring: THREE.Mesh;',
      '  phase: number;',
      '  spin: number;',
      '  direction: number;',
      '}> = [];',
      'const glyphPivot = new THREE.Group();',
      'glyphPivot.position.y = 1.62;',
      'glyphPivot.add(glyph);',
      'officeGroup.add(glyphPivot);',
      'const sigilRing = new THREE.Mesh(',
      'new THREE.TorusGeometry(0.56, 0.022, isSoftwareGl ? 3 : 6, isSoftwareGl ? 12 : 28)',
      'color: meta.colorNum,',
      'transparent: true,',
      'opacity: 0.72,',
      'depthWrite: false,',
      'sigilRing.rotation.x = Math.PI / 2;',
      'sigilRing.position.y = 1.22;',
      'officeGroup.add(sigilRing);',
      'const officeIndex = officeAnimations.length;',
      'officeAnimations.push({',
      'pivot: glyphPivot,',
      'ring: sigilRing,',
      'phase: officeIndex * 1.2566,',
      'spin: 0.55 + officeIndex * 0.05,',
      'direction: officeIndex % 2 === 0 ? 1 : -1,',
      'for (const sigil of officeAnimations) {',
      'sigil.pivot.rotation.y = simElapsed * sigil.spin * holoRate + sigil.phase;',
      'sigil.pivot.position.y =',
      '1.62 + Math.sin(simElapsed * 1.6 + sigil.phase) * 0.07 * (reducedMotion ? 0.2 : 1);',
      'sigil.ring.rotation.z = simElapsed * 0.45 * sigil.direction * holoRate;',
      'sigil.ring.scale.setScalar(',
      '1 + Math.sin(simElapsed * 2.0 + sigil.phase) * 0.07 * (reducedMotion ? 0.2 : 1)',
      'addStaticLabel(officeGroup, meta.name, meta.color, 2.85, meta.latin);',
      'attachPickableTo(staticPickables, officeGroup, `entity_office_${officeId}`);',
    ]) {
      assert.ok(world.includes(token), `ImperiumWorld3DView must include ${JSON.stringify(token)}`);
    }
    assert.equal(world.includes('officeGroup.add(glyph);'), false, 'the old direct glyph add is gone');
    assert.equal(
      world.split('officeAnimations.push(').length - 1,
      2,
      'four generic pavilion entries + the bespoke Eugenecist fifth sigil',
    );
    assert.ok(
      world.includes('eugenicistGlyphPivot.position.set(-0.62, 2.95, -0.26)'),
      'the Eugenecist pavilion carries its restored fifth sigil above the vat',
    );
    assert.equal(world.split('for (const sigil of officeAnimations)').length - 1, 1, 'one sigil loop');
    assert.equal(world.includes('THREE.TorusGeometry(0.56, 0.022,'), true);
  },
  'wave-22-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/gameplay-complete-guide.md',
      'docs/office-practica.md',
      'docs/eugenics-doctrine.md',
      'docs/arena-breeding-gambling.md',
    ]) {
      assert.ok(source(rel).includes('Wave 22'), `${rel} mentions Wave 22`);
    }
    const gameplay = source('docs/gameplay-complete-guide.md');
    assert.ok(gameplay.includes('docs/office-practica.md'), 'the gameplay guide links the office-practica owner guide');
    const documentation = source('DOCUMENTATION.md');
    assert.ok(documentation.includes('docs/office-practica.md'), 'the master directory links the office-practica guide');
    for (const token of ['CHANCERY_PURSE_DA', '50 + round(intel × 1.1)', 'Devout', 'OFFICE_CRESTS', 'officeAnimations']) {
      assert.ok(documentation.includes(token), `DOCUMENTATION.md restates ${JSON.stringify(token)}`);
      assert.ok(gameplay.includes(token), `the gameplay guide restates ${JSON.stringify(token)}`);
    }
    assert.ok(
      source('docs/office-practica.md').includes('docs/eugenics-doctrine.md'),
      'the owner guide links the eugenics guide'
    );
    assert.ok(
      source('docs/office-practica.md').includes('docs/arena-breeding-gambling.md'),
      'the owner guide links the arena guide'
    );
    const eugenics = source('docs/eugenics-doctrine.md');
    assert.ok(eugenics.includes('Splice Tier 3 is complete — the Office Practica has no further strain to give.'));
    assert.ok(eugenics.includes('No living slave below Splice Tier 3 to refine.'));
    assert.ok(eugenics.includes('`{ autonomous: true }`'));
    const arena = source('docs/arena-breeding-gambling.md');
    assert.ok(arena.includes('`50 + round(intel × 1.1)`'), 'the arena guide carries the Wave 22 Rooster formula');
    assert.ok(arena.includes('`+4` shield'), 'the arena guide carries the Devout shield');
    assert.ok(arena.includes('**The Chancery\'s Purse (Wave 22):**'), 'the arena guide carries the Purse');
    assert.ok(arena.includes('**Legacy gene-vat (Wave 22):**'), 'the arena guide carries the gene-vat lock');
    assert.equal(arena.includes('`25 + round(intel × 0.75)`'), false, 'the old Rooster formula is gone');
    for (const id of [
      'office-practica-chancery-purse',
      'office-practica-wave22-crests',
      'office-practica-wave22-animation',
      'eugenics-gene-vat-wave22',
    ]) {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === id), `the registry carries ${id}`);
    }
  },
  'office-practica-wave24-care-cap': () => {
    const base = practiceCampaign({
      ethicalScore: 10,
      asylumInmates: [
        callingInmate('slot_i1', { enslaved: false, psyche: 30, criminalRecord: 60, psychState: 'feral' }),
      ],
    });
    const first = rehabilitateInmate(base, 'slot_i1');
    assert.equal(first.ok, true, first.message);
    const cared = first.state.asylumInmates[0];
    assert.equal(cared.lastCareCycle, base.cycle, 'care stamps the current cycle');
    assert.equal(first.state.ethicalScore, 12, 'Wave 24: care pays +2 ethics, not +6');
    assert.equal(cared.psyche, 60, 'psyche +30');
    assert.equal(cared.criminalRecord, 45, 'criminalRecord −15');
    assert.equal(cared.psychState, 'steady', 'care returns the arena condition to steady');
    assert.ok(first.state.deeds.some((deed) => deed.kind === 'mercy'), 'care records a mercy deed');
    assert.equal(first.state.markusBriefing, first.message, 'the care briefing is mirrored');
    assert.equal(base.asylumInmates[0].lastCareCycle, undefined, 'the input campaign is not mutated');
    assert.equal(base.asylumInmates[0].psyche, 30, 'the input inmate is not mutated');

    const repeat = rehabilitateInmate(first.state, 'slot_i1');
    assert.equal(repeat.ok, false);
    assert.equal(repeat.message, 'Already received care this cycle.');
    assert.equal(repeat.state, first.state, 'a same-cycle refusal returns the exact campaign unchanged');
    assert.equal(repeat.state.ethicalScore, 12, 'the refusal pays no ethics');
    assert.equal(repeat.state.asylumInmates[0].psyche, 60, 'the refusal heals nothing');
    assert.equal(repeat.state.asylumInmates[0].lastCareCycle, base.cycle, 'the refusal leaves the stamp as it was');
    const missing = rehabilitateInmate(base, 'ghost');
    assert.equal(missing.ok, false);
    assert.equal(missing.message, 'Inmate not found.');
    assert.equal(missing.state, base);

    const nextCycle = rehabilitateInmate({ ...first.state, cycle: base.cycle + 1 }, 'slot_i1');
    assert.equal(nextCycle.ok, true, 'the next cycle reopens care');
    assert.equal(nextCycle.state.ethicalScore, 14, 'the next cycle pays another +2');
    assert.equal(nextCycle.state.asylumInmates[0].lastCareCycle, base.cycle + 1);
    assert.equal(nextCycle.state.asylumInmates[0].psyche, 90, 'psyche +30 again, capped at 100');
    assert.equal(nextCycle.state.asylumInmates[0].criminalRecord, 30, 'criminalRecord −15 again');

    // Legacy saves with no lastCareCycle stay eligible; the stamp survives normalization.
    const legacy = practiceCampaign({ asylumInmates: [callingInmate('slot_i1', { enslaved: false })] });
    assert.equal(legacy.asylumInmates[0].lastCareCycle, undefined);
    assert.equal(rehabilitateInmate(legacy, 'slot_i1').ok, true, 'legacy inmates without lastCareCycle are eligible');
    const saved = normalizeCampaign(first.state);
    assert.equal(saved.asylumInmates[0].lastCareCycle, base.cycle, 'lastCareCycle round-trips through the save normalizer');
    assert.equal(rehabilitateInmate(saved, 'slot_i1').ok, false, 'the saved care lock still holds');
    assert.equal(rehabilitateInmate(saved, 'slot_i1').message, 'Already received care this cycle.');

    const engine = source('src/game/benevolenceEngine.ts');
    for (const token of [
      'if (inmate.lastCareCycle === campaign.cycle)',
      "return { state: campaign, ok: false, message: 'Already received care this cycle.' };",
      'lastCareCycle: campaign.cycle,',
      'ethicalScore: clamp(campaign.ethicalScore + 2, -100, 100),',
      'psyche: clamp(i.psyche + 30, 0, 100),',
      'criminalRecord: clamp(i.criminalRecord - 15, 0, 100),',
    ]) {
      assert.ok(engine.includes(token), `benevolenceEngine must contain ${JSON.stringify(token)}`);
    }
    const types = source('src/game/types.ts');
    assert.ok(types.includes('lastCareCycle?: number;'), 'the optional care-cycle field is typed');
    const polity = source('src/components/PolityView.tsx');
    for (const token of [
      'const caredThisCycle = inmate.lastCareCycle === campaign.cycle;',
      'data-testid={`inmate-rehabilitate-${inmate.id}`}',
      'disabled={caredThisCycle}',
      "title={caredThisCycle ? 'Already received care this cycle.' : undefined}",
      "caredThisCycle ? 'opacity-40 cursor-not-allowed' : ''",
      'onClick={() => onRehabilitateInmate(inmate.id)}',
    ]) {
      assert.ok(polity.includes(token), `PolityView must contain ${JSON.stringify(token)}`);
    }
  },
  'office-practica-wave40-twin-care': () => {
    const base = practiceCampaign({
      ethicalScore: 10,
      asylumInmates: [
        callingInmate('slot_twin', { enslaved: true, psyche: 40, criminalRecord: 60, psychState: 'steady' }),
      ],
      slaves: [
        callingSlave('slave_asylum_slot_twin', { psychState: 'feral', health: 60 }),
      ],
    });
    assert.equal(stateOf(base, 'slot_twin'), 'feral', 'before care the twin owns the condition');
    const cared = rehabilitateInmate(base, 'slot_twin');
    assert.equal(cared.ok, true, cared.message);
    assert.equal(stateOf(cared.state, 'slot_twin'), 'steady', 'care now steadies what the arena reads');
    const twin = cared.state.slaves.find((s) => s.id === 'slave_asylum_slot_twin');
    assert.equal(twin?.psychState, 'steady', 'the twin is steadied');
    assert.equal(twin?.lastCareCycle, base.cycle, 'the twin carries the care stamp');
    assert.equal(cared.state.asylumInmates[0].psyche, 70, 'psyche +30 still lands on the ward row');
    assert.equal(cared.state.asylumInmates[0].criminalRecord, 45, 'criminalRecord −15 still lands');
    assert.equal(cared.state.ethicalScore, 12, 'care still pays +2 ethics');
    assert.ok(cared.state.deeds.some((d) => d.kind === 'mercy'));
    assert.equal(base.slaves.find((s) => s.id === 'slave_asylum_slot_twin')?.psychState, 'feral', 'input untouched');

    const repeat = rehabilitateInmate(cared.state, 'slot_twin');
    assert.equal(repeat.ok, false);
    assert.equal(repeat.state, cared.state, 'the once-per-cycle cap still holds for the twin path');
    const nextCycle = rehabilitateInmate({ ...cared.state, cycle: base.cycle + 1 }, 'slot_twin');
    assert.equal(nextCycle.ok, true, 'the next cycle reopens care');
    assert.equal(nextCycle.state.slaves.find((s) => s.id === 'slave_asylum_slot_twin')?.lastCareCycle, base.cycle + 1);

    const saved = normalizeCampaign(cared.state);
    assert.equal(saved.slaves.find((s) => s.id === 'slave_asylum_slot_twin')?.psychState, 'steady');
    assert.equal(saved.slaves.find((s) => s.id === 'slave_asylum_slot_twin')?.lastCareCycle, base.cycle);
    assert.equal(stateOf(saved, 'slot_twin'), 'steady');

    // Legacy: the twin never carried a state — stateOf falls back to the inmate's own feral value.
    const legacy = practiceCampaign({
      asylumInmates: [callingInmate('slot_legacy', { enslaved: true, psyche: 40, psychState: 'feral' })],
      slaves: [callingSlave('slave_asylum_slot_legacy')],
    });
    assert.equal(stateOf(legacy, 'slot_legacy'), 'feral');
    const legacyCared = rehabilitateInmate(legacy, 'slot_legacy');
    assert.equal(legacyCared.ok, true);
    assert.equal(stateOf(legacyCared.state, 'slot_legacy'), 'steady');
    assert.equal(legacyCared.state.slaves.find((s) => s.id === 'slave_asylum_slot_legacy')?.psychState, 'steady');

    const engine = source('src/game/benevolenceEngine.ts');
    for (const token of [
      'if (inmate.enslaved) {',
      'const twinId = `slave_asylum_${inmateId}`;',
      "{ ...s, psychState: 'steady', lastCareCycle: campaign.cycle }",
      'slaves: state.slaves.map((s) =>',
    ]) {
      assert.ok(engine.includes(token), `benevolenceEngine must contain ${JSON.stringify(token)}`);
    }
    const types = source('src/game/types.ts');
    assert.ok(types.includes('lastCareCycle?: number;'), 'the care-cycle field stays typed');
    const polity = source('src/components/PolityView.tsx');
    assert.ok(polity.includes('onClick={() => onRehabilitateInmate(inmate.id)}'), 'the care button is unchanged');
  },
  'office-practica-wave24-chemist-price': () => {
    const base = practiceCampaign({ currentOfficeId: 'chemist', energyStockpile: 100 });
    for (const protocol of officePracticeView(base, 'chemist').protocols) {
      assert.equal(protocol.costDinarii, 0, `${protocol.id} costs no dinarii`);
      assert.equal(protocol.costEnergy, 15, `${protocol.id} costs 15 energy`);
    }
    const short = practiceCampaign({ currentOfficeId: 'chemist', energyStockpile: 14 });
    for (const protocol of officePracticeView(short, 'chemist').protocols) {
      assert.equal(protocol.available, false);
      assert.equal(protocol.reason, 'Requires 15 energy.');
    }
    const exact = practiceCampaign({ currentOfficeId: 'chemist', energyStockpile: 15 });
    const exactOut = performOfficePractice(exact, 'chemist', 'fury', 'slot_s1');
    assert.equal(exactOut.ok, true, exactOut.message);
    assert.equal(exactOut.state.energyStockpile, 0, 'exactly 15 energy pays for a draught');
    for (const protocol of ['fury', 'serenity', 'clarity'] as const) {
      const res = performOfficePractice(base, 'chemist', protocol, 'slot_s1');
      assert.equal(res.ok, true, res.message);
      assert.equal(res.state.energyStockpile, 85, `${protocol} spends 15 energy`);
      assert.equal(res.state.dinarii, base.dinarii, `${protocol} costs no dinarii`);
    }
    const captive = performOfficePractice(base, 'chemist', 'serenity', 'slot_p1');
    assert.equal(captive.ok, true, captive.message);
    assert.equal(captive.state.energyStockpile, 85, 'a prisoner dose costs the same 15 energy');

    const engine = source('src/game/officePractices.ts');
    const chemistBlock = engine.slice(engine.indexOf('chemist: {'), engine.indexOf('psychiatrist: {'));
    assert.ok(chemistBlock.includes('costEnergy: 15,'), 'the Chemist base costEnergy is 15');
    assert.equal(chemistBlock.includes('costEnergy: 20,'), false, 'the old 20-energy base is gone');
    // The Tincture Batch arena calling is a separate economy and still consumes 20 energy.
    assert.equal(ARENA_CALLING_CHEMIST_ENERGY, 20, 'the Chemist calling keeps its separate 20-energy cost');
  },
  'office-practica-wave24-eugenicist-strains': () => {
    const base = practiceCampaign({ currentOfficeId: 'eugenicist' });
    for (const [protocol, state, message] of [
      ['legion', 'steady', 'The splice steadies the creature and clears any prior arena condition.'],
      ['venator', 'steady', 'The splice steadies the creature and clears any prior arena condition.'],
      ['oracle', 'lucid', 'The Oracle strain gains the Lucid arena condition.'],
    ] as const) {
      const res = performOfficePractice(base, 'eugenicist', protocol, 'slot_s1');
      assert.equal(res.ok, true, res.message);
      assert.equal(res.state.slaves[0].psychState, state, `${protocol} writes ${state}`);
      assert.ok(res.message.includes(message), `${protocol} message`);
      assert.equal(res.state.slaves[0].geneticTier, 2, `${protocol} still raises the tier`);
    }
    const oracle = performOfficePractice(base, 'eugenicist', 'oracle', 'slot_s1');
    assert.equal(oracle.state.slaves[0].psychState, 'lucid');
    for (const protocol of ['legion', 'venator', 'oracle'] as const) {
      const nextCycle = { ...oracle.state, cycle: base.cycle + 1, officePractices: {} };
      const res = performOfficePractice(nextCycle, 'eugenicist', protocol, 'slot_s1');
      assert.equal(res.ok, true, res.message);
      assert.equal(res.state.slaves[0].geneticTier, 3, `${protocol} raises tier 2 → 3 on the next cycle`);
      assert.equal(
        res.state.slaves[0].psychState,
        protocol === 'oracle' ? 'lucid' : 'steady',
        `${protocol} overwrites the prior Lucid across cycles`
      );
      if (protocol === 'oracle') {
        assert.ok(res.message.includes('The Oracle strain gains the Lucid arena condition.'));
      } else {
        assert.ok(res.message.includes('The splice steadies the creature and clears any prior arena condition.'));
      }
    }
    // A Chemist state is overwritten by the splice too.
    const feral = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [callingSlave('slot_s1', { geneticTier: 0, psychState: 'feral' })],
    });
    assert.equal(
      performOfficePractice(feral, 'eugenicist', 'venator', 'slot_s1').state.slaves[0].psychState,
      'steady'
    );
    // Legacy slaves with no psychState splice to the same deterministic state.
    const legacy = practiceCampaign({ currentOfficeId: 'eugenicist' });
    assert.equal(legacy.slaves[0].psychState, undefined);
    assert.equal(
      performOfficePractice(legacy, 'eugenicist', 'legion', 'slot_s1').state.slaves[0].psychState,
      'steady'
    );
    assert.equal(
      performOfficePractice(legacy, 'eugenicist', 'oracle', 'slot_s1').state.slaves[0].psychState,
      'lucid'
    );
    const engine = source('src/game/officePractices.ts');
    assert.ok(engine.includes("psychState: (protocolId === 'oracle' ? 'lucid' : 'steady') as PsychState,"));
    assert.ok(engine.includes('The splice steadies the creature and clears any prior arena condition.'));
    assert.ok(engine.includes('The Oracle strain gains the Lucid arena condition.'));
  },
  'office-practica-wave24-aether-pips': () => {
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      "import { aetherCapacity } from '../game/diplomacyEngine';",
      'const aetherCap = aetherCapacity(campaign);',
      'const aetherStockRaw = Number.isFinite(campaign.energyStockpile) ? campaign.energyStockpile : 0;',
      'const aetherStock = Math.min(aetherCap, Math.max(0, aetherStockRaw));',
      'const aetherPips = Math.max(1, Math.ceil(aetherCap / 20));',
      'const filledAetherPips = Math.min(aetherPips, Math.floor(aetherStock / 20));',
      'const aetherHeadroom = Math.max(0, aetherCap - aetherStock);',
      "{view.id === 'libitinarius' && (",
      'data-testid="office-aether-pips"',
      '{Array.from({ length: aetherPips }, (_, index) => (',
      "data-filled={index < filledAetherPips ? 'true' : 'false'}",
      'index < filledAetherPips',
      '{aetherStock}/{aetherCap} aether · {aetherHeadroom} free · Study up to +20',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must contain ${JSON.stringify(token)}`);
    }
    assert.equal(panel.split('data-testid="office-aether-pips"').length - 1, 1, 'the aether strip renders once');
    assert.equal(panel.split("view.id === 'libitinarius'").length - 1, 1, 'only Libitinarius is gated for the pips');
    const gateAt = panel.indexOf("{view.id === 'libitinarius' && (");
    const pipsAt = panel.indexOf('data-testid="office-aether-pips"');
    assert.ok(gateAt >= 0 && pipsAt > gateAt, 'the strip sits inside the Libitinarius gate');
    const bodyAt = panel.lastIndexOf('id={`office-practice-body-${view.id}`}', pipsAt);
    assert.ok(bodyAt >= 0 && bodyAt < pipsAt, 'the strip lives inside the office body');

    // Pip math mirrors the render: 300 → 15 pips, 500 → 25; filled = floor(stock / 20).
    const base = practiceCampaign();
    const pipsFor = (cap: number) => Math.max(1, Math.ceil(cap / 20));
    const filledFor = (cap: number, rawStock: number) => {
      const stock = Math.min(cap, Math.max(0, Number.isFinite(rawStock) ? rawStock : 0));
      return Math.min(pipsFor(cap), Math.floor(stock / 20));
    };
    assert.equal(aetherCapacity(base), 300);
    assert.equal(pipsFor(aetherCapacity(base)), 15);
    assert.equal(filledFor(300, 281), 14, '281 of 300 fills 14 of 15 pips, 19 headroom');
    assert.equal(300 - 281, 19);
    assert.equal(filledFor(300, 300), 15, 'a full grid fills every pip');
    assert.equal(filledFor(300, Number.NaN), 0, 'a non-finite stock reads as zero');
    assert.equal(filledFor(300, -50), 0, 'a negative stock reads as zero');
    assert.equal(filledFor(300, 999), 15, 'a stock above capacity displays at capacity');
    const voidCap = aetherCapacity({ ...base, researchedTechs: [...base.researchedTechs, 'void_capacitor'] });
    assert.equal(voidCap, 500);
    assert.equal(pipsFor(voidCap), 25);
    assert.equal(filledFor(500, 480), 24, '480 of 500 fills 24 of 25 pips');
    assert.equal(500 - 480, 20);
    assert.equal(source('src/components/OfficePracticesPanel.tsx').includes('office-aether-pips'), true);
    // Display-only: no save field references the strip or the pip count.
    const save = source('src/game/saveSystem.ts');
    assert.equal(save.includes('aetherPips'), false, 'the pips add no save field');
    assert.equal(save.includes('filledAetherPips'), false, 'the pips add no save field');
  },
  'wave-24-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/office-practica.md',
      'docs/gameplay-complete-guide.md',
      'docs/family-relationships.md',
      'docs/feature-overview-good-and-evil.md',
      'docs/zersetzung-and-propaganda.md',
      'docs/eugenics-doctrine.md',
      'docs/arena-breeding-gambling.md',
      'docs/arena-callings.md',
    ]) {
      assert.ok(source(rel).includes('Wave 24'), `${rel} mentions Wave 24`);
    }
    const owner = source('docs/office-practica.md');
    for (const rel of [
      'docs/feature-overview-good-and-evil.md',
      'docs/family-relationships.md',
      'docs/zersetzung-and-propaganda.md',
      'docs/gameplay-complete-guide.md',
      'docs/arena-breeding-gambling.md',
      'docs/arena-callings.md',
      'docs/eugenics-doctrine.md',
    ]) {
      assert.ok(owner.includes(rel), `the office guide links ${rel}`);
    }
    const gameplay = source('docs/gameplay-complete-guide.md');
    assert.ok(gameplay.includes('docs/office-practica.md'), 'the gameplay guide links the office-practica owner guide');
    assert.ok(
      gameplay.includes('docs/feature-overview-good-and-evil.md'),
      'the gameplay guide links the interrogation owner guide'
    );
    const family = source('docs/family-relationships.md');
    assert.ok(family.includes('docs/office-practica.md'), 'the asylum owner guide links office-practica');
    const overview = source('docs/feature-overview-good-and-evil.md');
    assert.ok(overview.includes('docs/office-practica.md'), 'the interrogation owner guide links office-practica');
    const documentation = source('DOCUMENTATION.md');
    assert.ok(documentation.includes('docs/office-practica.md'), 'the master directory links the office-practica guide');
    for (const token of ['lastCareCycle', '15 energy', 'infoYield', 'office-aether-pips', 'steady', 'lucid']) {
      assert.ok(documentation.includes(token), `DOCUMENTATION.md restates ${JSON.stringify(token)}`);
      assert.ok(gameplay.includes(token), `the gameplay guide restates ${JSON.stringify(token)}`);
    }
    for (const id of [
      'office-practica-wave24-care-cap',
      'torture-aether-coil-wave24',
      'office-practica-wave24-chemist-price',
      'office-practica-wave24-eugenicist-strains',
      'office-practica-wave24-aether-pips',
    ]) {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === id), `the registry carries ${id}`);
    }
    // No stale Wave 22-era office values remain in the current-cost / splice prose.
    for (const rel of ['docs/office-practica.md', 'docs/arena-breeding-gambling.md', 'docs/arena-callings.md']) {
      assert.equal(source(rel).includes('Requires 20 energy.'), false, `${rel} carries no stale 20-energy reason`);
    }
    assert.equal(owner.includes('the Chemist still charges'), false, 'the old Chemist price claim is gone');
    assert.equal(owner.includes("does **not** clear a Chemist's state"), false, 'the old splice-condition claim is gone');
    const eugenics = source('docs/eugenics-doctrine.md');
    assert.ok(eugenics.includes("**Legion** and **Venator** set **`'steady'`**"), 'the eugenics guide carries the steady strains');
    assert.ok(eugenics.includes('only **Oracle** sets **`\'lucid\'`**'), 'the eugenics guide keeps Oracle Lucid');
  },
  'office-practica-wave26-fineprint': (doc) => {
    for (const [intel, expected] of [
      [-20, 50],
      [-0.4, 50],
      [0, 50],
      [0.4, 50],
      [10, 61],
      [20, 72],
      [24.4, 76],
      [24.6, 78],
      [50, 105],
      [99, 159],
      [99.4, 159],
      [100, 160],
      [250, 160],
      [Number.NaN, 72],
      [Number.POSITIVE_INFINITY, 72],
      [Number.NEGATIVE_INFINITY, 72],
      [undefined as unknown as number, 72],
    ] as const) {
      assert.equal(roosterFarcePurse(intel), expected, `roosterFarcePurse(${String(intel)})`);
    }
    // Executioner subjects expose the same clamped intel the detail prints, and nothing else exposes it.
    const executionerBase = practiceCampaign({
      currentOfficeId: 'executioner',
      prisoners: [
        callingPrisoner('p20', { infoValue: 20 }),
        callingPrisoner('p0', { infoValue: -20 }),
        callingPrisoner('p250', { infoValue: 250 }),
        callingPrisoner('pnan', { infoValue: Number.NaN }),
        callingPrisoner('pmissing', { infoValue: undefined as unknown as number, broken: true }),
        callingPrisoner('p50', { infoValue: 50.4 }),
      ],
    });
    const executioner = officePracticeView(executionerBase, 'executioner');
    assert.deepEqual(
      executioner.subjects.map((s) => [s.id, s.intel]),
      [
        ['p20', 20],
        ['p0', 0],
        ['p250', 100],
        ['pnan', 20],
        ['pmissing', 20],
        ['p50', 50],
      ]
    );
    assert.deepEqual(
      executioner.subjects.map((s) => s.detail),
      [
        'war captive · intel 20',
        'war captive · intel 0',
        'war captive · intel 100',
        'war captive · intel 20',
        'war captive · intel 20 · broken',
        'war captive · intel 50',
      ]
    );
    for (const officeId of ['eugenicist', 'chemist', 'psychiatrist', 'libitinarius'] as const) {
      for (const subject of officePracticeView(executionerBase, officeId).subjects) {
        assert.equal('intel' in subject, false, `${officeId} subject ${subject.id} exposes no intel`);
      }
    }
    // Every Rooster Farce protocol call pays exactly what the shared helper quotes.
    for (const infoValue of [-20, 0, 10, 20, 24.6, 50, 99, 100, 250, Number.NaN]) {
      const intel = Math.max(0, Math.min(100, Math.round(Number.isFinite(infoValue) ? infoValue : 20)));
      const expectedPurse = roosterFarcePurse(intel);
      const base = practiceCampaign({
        currentOfficeId: 'executioner',
        dinarii: 1000,
        prisoners: [callingPrisoner('farce', { infoValue, broken: true })],
      });
      const run = performOfficePractice(base, 'executioner', 'rooster_farce', 'farce');
      assert.equal(run.ok, true, run.message);
      assert.equal(run.state.dinarii, 1000 + expectedPurse, `intel ${infoValue}: payout ${expectedPurse}`);
      assert.equal(run.state.dinarii - 1000, 50 + Math.round(intel * 1.1));
      assert.ok(run.message.includes(`dinarii +${expectedPurse} (intel ${intel})`), 'message quotes the same purse');
      assert.equal(run.state.prisoners?.length, 0, 'the prisoner is consumed');
      assert.equal(
        run.state.remains?.length,
        (base.remains?.length ?? 0) + 1,
        'the remains are recorded'
      );
    }
    // Chemist slave detail appends the floored/clamped dose; prisoners and other offices do not.
    const chemistBase = practiceCampaign({
      currentOfficeId: 'chemist',
      energyStockpile: 100,
      slaves: [
        callingSlave('d0', { health: 80, psychState: 'steady' }),
        callingSlave('d1', { health: 61, psychState: 'serene', chemistDoses: 1 }),
        callingSlave('d2', { health: 90, psychState: 'feral', chemistDoses: 2 }),
        callingSlave('over', { health: 70, chemistDoses: 5 }),
        callingSlave('under', { health: 70, chemistDoses: -3 }),
        callingSlave('frac', { health: 70, chemistDoses: 1.9 }),
        callingSlave('nan', { health: 70, chemistDoses: Number.NaN }),
        callingSlave('dead', { health: 0, chemistDoses: 2 }),
      ],
      prisoners: [
        callingPrisoner('p1', { psychState: 'steady' }),
        callingPrisoner('p2', { psychState: 'devout' }),
      ],
    });
    const chemist = officePracticeView(chemistBase, 'chemist');
    assert.deepEqual(chemist.subjects.map((s) => s.id), [
      'd0',
      'd1',
      'd2',
      'over',
      'under',
      'frac',
      'nan',
      'p1',
      'p2',
    ]);
    const chemDetail = (id: string) => chemist.subjects.find((s) => s.id === id)!.detail;
    assert.equal(chemDetail('d0'), 'Health 80 · Steady — no arena effect · Dose 0/2');
    assert.equal(chemDetail('d1'), 'Health 61 · Serene — +8 shield · Dose 1/2');
    assert.equal(chemDetail('d2'), 'Health 90 · Feral — +15% attack (min +2), −10% max HP · Dose 2/2');
    assert.equal(chemDetail('over'), 'Health 70 · Steady — no arena effect · Dose 2/2');
    assert.equal(chemDetail('under'), 'Health 70 · Steady — no arena effect · Dose 0/2');
    assert.equal(chemDetail('frac'), 'Health 70 · Steady — no arena effect · Dose 1/2');
    assert.equal(chemDetail('nan'), 'Health 70 · Steady — no arena effect · Dose 0/2');
    assert.equal(chemDetail('p1'), 'War captive · Steady — no arena effect', 'prisoners keep no dose suffix');
    assert.equal(chemDetail('p2'), 'War captive · Devout — +15% max HP (min +2), +4 shield, −5% attack');
    for (const officeId of ['eugenicist', 'psychiatrist', 'executioner', 'libitinarius'] as const) {
      for (const subject of officePracticeView(chemistBase, officeId).subjects) {
        assert.ok(!subject.detail.includes('Dose '), `${officeId} subject ${subject.id} has no dose suffix`);
      }
    }
    const engine = source('src/game/officePractices.ts');
    for (const token of [
      'export function roosterFarcePurse(intel: number): number {',
      'const safeIntel = clamp(Math.round(finite(intel, 20)), 0, 100);',
      'return 50 + Math.round(safeIntel * 1.1);',
      'intel?: number;',
      'detail: `Health ${Math.floor(finite(s.health))} · ${psychStateLabel(s.psychState)} · Dose ${clamp(Math.floor(finite(s.chemistDoses)), 0, 2)}/2`,',
      'const purse = roosterFarcePurse(intel);',
      'intel,',
    ]) {
      assert.ok(engine.includes(token), `officePractices must contain ${JSON.stringify(token)}`);
    }
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'roosterFarcePurse,',
      'const selectedSubject = view.subjects.find((subject) => subject.id === selectedSubjectId);',
      "view.id === 'executioner' && selectedSubject?.intel !== undefined",
      'data-testid="office-executioner-preview"',
      "Sentence preview · Rooster Farce on {selectedSubject.name}:{' '}",
      '+{roosterFarcePurse(selectedSubject.intel)} DA',
      '(intel {selectedSubject.intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must contain ${JSON.stringify(token)}`);
    }
    assert.ok(doc.includes('`office-executioner-preview`'), 'the owner guide pins the preview test id');
  },
  'office-practica-wave29-psych-preview': (doc) => {
    // Engine contract: the shared statline arithmetic and the exported preview helper.
    const office = source('src/game/officePractices.ts');
    for (const token of [
      'export interface PsychArenaStatline {',
      'maxHp: number;',
      'export function previewPsychArenaStats(',
      'function applyPsychStateToStatline(',
      'return applyPsychStateToStatline(psychStateOf(state), {',
      'const next = applyPsychStateToStatline(state, { hp, maxHp, attack, shield });',
    ]) {
      assert.ok(office.includes(token), `officePractices must include ${JSON.stringify(token)}`);
    }
    const combat = source('src/game/combatEngine.ts');
    assert.ok(combat.includes('export const LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const;'));
    assert.ok(
      combat.includes('ludi_asyli: { hp: LUDI_ASYLI_FIGHTER_BASE.hp, attack: LUDI_ASYLI_FIGHTER_BASE.attack'),
      'boutStats.ludi_asyli reads the exported base'
    );
    assert.deepEqual(LUDI_ASYLI_FIGHTER_BASE, { hp: 34, attack: 9, shield: 0 });

    // The five-state table on the real Ludi Asyli base (preview side).
    const expected: Record<PsychState, { maxHp: number; hp: number; attack: number; shield: number }> = {
      steady: { maxHp: 34, hp: 34, attack: 9, shield: 0 },
      serene: { maxHp: 34, hp: 34, attack: 9, shield: 8 },
      devout: { maxHp: 39, hp: 39, attack: 8, shield: 4 },
      feral: { maxHp: 31, hp: 31, attack: 11, shield: 0 },
      lucid: { maxHp: 34, hp: 34, attack: 10, shield: 4 },
    };
    const states: PsychState[] = ['steady', 'feral', 'serene', 'devout', 'lucid'];
    for (const state of states) {
      assert.deepEqual(previewPsychArenaStats(state, LUDI_ASYLI_FIGHTER_BASE), expected[state], `${state} statline`);
    }
    // Corrupt / absent inputs are floored, unknown states behave like Steady, base is never mutated.
    assert.deepEqual(previewPsychArenaStats('serene', { hp: NaN, attack: Infinity, shield: NaN }), {
      maxHp: 0,
      hp: 0,
      attack: 0,
      shield: 8,
    });
    assert.deepEqual(previewPsychArenaStats('devout', { hp: NaN, attack: NaN, shield: Infinity }), {
      maxHp: 2,
      hp: 2,
      attack: 1,
      shield: 4,
    });
    assert.deepEqual(
      previewPsychArenaStats('bogus' as unknown as PsychState, LUDI_ASYLI_FIGHTER_BASE),
      expected.steady
    );
    assert.deepEqual(LUDI_ASYLI_FIGHTER_BASE, { hp: 34, attack: 9, shield: 0 }, 'the helper never mutates its base');

    // Preview ↔ live application parity: full health for every state.
    const campaignFor = (state: PsychState): CampaignState =>
      practiceCampaign({ asylumInmates: [callingInmate('w29', { psychState: state })] });
    const unitFrom = (seed: { hp?: number; maxHp?: number; attack?: number; shield?: number } = {}) =>
      ({
        id: 'ally_bout_w29',
        faction: 'player',
        hp: 34,
        maxHp: 34,
        attack: 9,
        shield: 0,
        ...seed,
      }) as unknown as CombatState['units'][number];
    for (const state of states) {
      const input: CombatState = { units: [unitFrom()] } as unknown as CombatState;
      const before = JSON.stringify(input);
      const out = applySubjectPsychologyToEncounter(input, campaignFor(state), 'w29');
      const unit = out.units[0];
      assert.deepEqual(
        { maxHp: unit.maxHp, hp: unit.hp, attack: unit.attack, shield: unit.shield },
        expected[state],
        `${state}: live unit equals the preview`
      );
      assert.equal(JSON.stringify(input), before, 'live application never mutates its input');
    }
    // Partial health stays live: the devout bonus raises current hp by the same amount, capped.
    const partial = (state: PsychState, seed: { hp?: number; maxHp?: number; attack?: number; shield?: number } = {}) =>
      applySubjectPsychologyToEncounter(
        { units: [unitFrom({ hp: 20, ...seed })] } as unknown as CombatState,
        campaignFor(state),
        'w29'
      ).units[0];
    const partialDevout = partial('devout');
    assert.deepEqual(
      {
        maxHp: partialDevout.maxHp,
        hp: partialDevout.hp,
        attack: partialDevout.attack,
        shield: partialDevout.shield,
      },
      { maxHp: 39, hp: 25, attack: 8, shield: 4 }
    );
    assert.equal(partial('feral').hp, 20, 'feral clamps the penalty without lowering current hp');
    assert.equal(partial('devout', { attack: 1 }).attack, 1, 'the devout attack floor stays 1');
    // Dead / corrupt-health units and unknown subjects are untouched, preserving the old contract.
    const dead: CombatState = { units: [unitFrom({ hp: 0 })] } as unknown as CombatState;
    assert.equal(applySubjectPsychologyToEncounter(dead, campaignFor('serene'), 'w29'), dead);
    const unknownSubject: CombatState = { units: [unitFrom()] } as unknown as CombatState;
    assert.equal(applySubjectPsychologyToEncounter(unknownSubject, campaignFor('feral'), 'nobody'), unknownSubject);

    // The generated Ludi Asyli bout fields the exported base and keeps shield 0.
    const campaign = createInitialCampaign(CALLING_PROFILE);
    const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
      spectator: true,
      spectatorBout: {
        category: 'ludi_asyli',
        fighter: { kind: 'asylum', id: 'w29', name: 'Mad Livia' },
      },
    });
    const fielded = encounter.units.find((unit) => unit.id === 'ally_bout_w29');
    assert.ok(fielded, 'the asylum inmate is fielded as ally_bout_<id>');
    assert.equal(fielded!.faction, 'player');
    assert.equal(fielded!.hp, LUDI_ASYLI_FIGHTER_BASE.hp);
    assert.equal(fielded!.maxHp, LUDI_ASYLI_FIGHTER_BASE.hp);
    assert.equal(fielded!.attack, LUDI_ASYLI_FIGHTER_BASE.attack);
    assert.equal(fielded!.shield, 0);
    assert.deepEqual(
      { maxHp: fielded!.maxHp, hp: fielded!.hp, attack: fielded!.attack, shield: fielded!.shield },
      previewPsychArenaStats('steady', LUDI_ASYLI_FIGHTER_BASE)
    );

    // The Polity line shows the effective (twin-aware) state, never the raw record.
    const twinCampaign: CampaignState = practiceCampaign({
      asylumInmates: [callingInmate('twin', { enslaved: true, psychState: 'steady' })],
      slaves: [callingSlave('slave_asylum_twin', { psychState: 'feral' })],
    });
    assert.equal(stateOf(twinCampaign, 'twin'), 'feral');
    assert.equal(psychStateLabel(stateOf(twinCampaign, 'twin')), 'Feral — +15% attack (min +2), −10% max HP');

    // Panel: the preview is rendered only inside the Psychiatrist's collapsible body, once, in position.
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      "import { LUDI_ASYLI_FIGHTER_BASE } from '../game/combatEngine';",
      'previewPsychArenaStats,',
      'stateOf,',
      'function psychArenaPreviewCopy(campaign: CampaignState, subjectId: string): string {',
      'const stats = previewPsychArenaStats(state, base);',
      'const nowState = stateOf(campaign, subjectId);',
      "const nowLabel = PSYCH_STATE_LABELS[nowState].split(' — ')[0];",
      '`On the sand, before calling boons (Ludi Asyli ${base.hp} HP · ${base.attack} ATK · ${base.shield} shield): ` +',
      "`now ${nowLabel} ${statline(nowState)} · Serene ${statline('serene')} · Devout ${statline('devout')} · Feral ${statline('feral')}`",
      "view.id === 'psychiatrist' && selectedSubject && (",
      'data-testid="office-psych-arena-preview"',
      '{psychArenaPreviewCopy(campaign, selectedSubject.id)}',
      'hidden={!open}',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must contain ${JSON.stringify(token)}`);
    }
    assert.equal(panel.split('data-testid="office-psych-arena-preview"').length - 1, 1, 'one preview element');
    const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
    const bodyEnd = panel.indexOf('</article>', bodyStart);
    assert.ok(bodyStart >= 0 && bodyEnd > bodyStart, 'the preview sits inside the office body');
    const body = panel.slice(bodyStart, bodyEnd);
    const targetBox = body.indexOf('{view.targetLabel}');
    const preview = body.indexOf('data-testid="office-psych-arena-preview"');
    const protocolGrid = body.indexOf('<div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">');
    assert.ok(targetBox >= 0 && preview > targetBox, 'preview renders after the subject box');
    assert.ok(protocolGrid > preview, 'preview renders before the protocol grid');

    // Polity: the effective-state line and its data hooks.
    const polity = source('src/components/PolityView.tsx');
    for (const token of [
      "import { psychStateLabel, stateOf } from '../game/officePractices';",
      'const psychState = stateOf(campaign, inmate.id);',
      'data-testid={`inmate-psych-state-${inmate.id}`}',
      'data-psych-state={psychState}',
      'psyche {inmate.psyche} · {psychStateLabel(psychState)}',
    ]) {
      assert.ok(polity.includes(token), `PolityView must contain ${JSON.stringify(token)}`);
    }
    const lineStart = polity.indexOf('psyche {inmate.psyche}');
    const lineBlock = polity.slice(polity.lastIndexOf('<div', lineStart), polity.indexOf('</div>', lineStart));
    assert.equal(lineBlock.includes('inmate.psychState'), false, 'the line never shows the raw inmate state');

    // Doc: owner guide carries the section, helper contract, table and preview copy.
    assert.ok(doc.includes('## XV. Wave 29 — Asylum on the Sand'));
    assert.ok(doc.includes('## XVIII. Archival Provenance & Cross-References'));
  },
  'office-practica-wave34-docket-ledger': (doc) => {
    // Helper contract: floor the current cycle at 0 (non-finite/missing → 0) then advance one.
    assert.equal(nextDocketCycle(0), 1);
    assert.equal(nextDocketCycle(1), 2);
    assert.equal(nextDocketCycle(2), 3);
    assert.equal(nextDocketCycle(3), 4);
    assert.equal(nextDocketCycle(2.9), 3, 'fractional cycles floor before advancing');
    for (const corrupt of [
      -0.5,
      -1,
      -7,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      undefined as unknown as number,
    ]) {
      assert.equal(nextDocketCycle(corrupt), 1, `corrupt cycle ${String(corrupt)} reads as 0 then advances to 1`);
    }

    const rotations: Record<string, string[]> = {
      eugenicist: ['legion', 'venator', 'oracle'],
      chemist: ['fury', 'serenity', 'clarity'],
      psychiatrist: ['catharsis', 'aversion', 'conditioning'],
      executioner: ['public_example', 'rooster_farce', 'quiet_mercy'],
      libitinarius: ['pyre', 'grave', 'study'],
    };
    for (const officeId of OFFICE_PRACTICE_IDS) {
      const ids = rotations[officeId];
      for (const cycle of [-2, 0, 1, 2, 3, 4, 5.9, Number.NaN]) {
        const current = chanceryChoiceProtocolId(officeId, cycle);
        const next = chanceryChoiceProtocolId(officeId, nextDocketCycle(cycle));
        const safe = Math.max(0, Math.floor(Number.isFinite(cycle) ? cycle : 0));
        assert.equal(current, ids[safe % 3], `${officeId} cycle ${String(cycle)} current mark`);
        assert.equal(next, ids[(safe + 1) % 3], `${officeId} cycle ${String(cycle)} next docket`);
        assert.notEqual(next, current, `${officeId} cycle ${String(cycle)}: the next docket never repeats the current rite`);
      }
    }

    // The view exposes the next protocol, but markedForPurse stays on the current cycle only.
    const powered: CampaignState = practiceCampaign({
      cycle: 1,
      markusAttention: { tier: 4, noticeCount: 1, lastTutorCycle: 0, seenLineIds: [], takenOver: true },
      markusDispleasure: 50,
    });
    for (const officeId of OFFICE_PRACTICE_IDS) {
      const view = officePracticeView(powered, officeId);
      const nextId = chanceryChoiceProtocolId(officeId, nextDocketCycle(powered.cycle));
      assert.ok(view.protocols.some((p) => p.id === nextId), `${officeId}: the next docket resolves in view.protocols`);
      assert.equal(
        view.protocols.find((p) => p.id === nextId)!.markedForPurse,
        false,
        `${officeId}: the next docket is not marked for the purse`
      );
      assert.deepEqual(
        view.protocols.filter((p) => p.markedForPurse).map((p) => p.id),
        [chanceryChoiceProtocolId(officeId, powered.cycle)],
        `${officeId}: only the current-cycle rite is marked in power`
      );
      const advisory = officePracticeView(practiceCampaign({ cycle: 1 }), officeId);
      assert.ok(advisory.protocols.every((p) => p.markedForPurse === false), `${officeId}: no purse mark out of power`);
      const ended = officePracticeView({ ...powered, endingReached: 'sovereign_leviathan' }, officeId);
      assert.ok(ended.protocols.every((p) => p.markedForPurse === false), `${officeId}: endingReached clears the purse mark`);
      assert.ok(
        ended.protocols.some((p) => p.id === chanceryChoiceProtocolId(officeId, nextDocketCycle(powered.cycle))),
        `${officeId}: the next docket still resolves after the ending`
      );
    }

    // The purse still pays the current mark only: at cycle 0 the Chemist's fury pays, the next serenity does not.
    assert.equal(chanceryChoiceProtocolId('chemist', 0), 'fury');
    assert.equal(chanceryChoiceProtocolId('chemist', nextDocketCycle(0)), 'serenity');
    const purseBase = practiceCampaign({
      cycle: 0,
      dinarii: 1000,
      slaves: [callingSlave('w34_purse', { health: 61, chemistDoses: 1, psychState: 'serene' })],
      markusAttention: { tier: 4, noticeCount: 1, lastTutorCycle: 0, seenLineIds: [], takenOver: true },
      markusDispleasure: 50,
    });
    const currentRun = performOfficePractice(purseBase, 'chemist', 'fury', 'w34_purse');
    assert.equal(currentRun.ok, true, currentRun.message);
    assert.equal(
      currentRun.state.dinarii - purseBase.dinarii,
      CHANCERY_PURSE_DA,
      'the current marked rite still pays the +10 DA purse'
    );
    assert.ok(currentRun.message.includes('The Chancery’s Purse: Fury Tincture was marked on this cycle’s docket.'));
    const nextRun = performOfficePractice(purseBase, 'chemist', 'serenity', 'w34_purse');
    assert.equal(nextRun.ok, true, nextRun.message);
    assert.equal(nextRun.state.dinarii, purseBase.dinarii, 'performing the next cycle’s rite now pays nothing');
    assert.equal(nextRun.message.includes('The Chancery’s Purse:'), false);

    // The ledger metadata: Chemist and Eugenicist slave subjects only, detail strings unchanged.
    const ledgerStats = { might: 9, agility: 4, intellect: 11, charisma: 6, cunning: 7, resilience: 8 };
    const campaign: CampaignState = practiceCampaign({
      slaves: [
        callingSlave('w34_chem', { stats: ledgerStats, health: 61, chemistDoses: 1, psychState: 'serene', geneticTier: 2 }),
        callingSlave('w34_eug', { stats: ledgerStats, health: 70.9, geneticTier: 2, chemistDoses: 5, psychState: 'feral' }),
        callingSlave('w34_corrupt', { health: 50, chemistDoses: Number.NaN, geneticTier: Number.NaN }),
        callingSlave('w34_over', { health: 55, chemistDoses: 5, geneticTier: 9 }),
        callingSlave('w34_frac', { health: 57.9, chemistDoses: 1.9, geneticTier: 1.9 }),
        callingSlave('w34_tier3', { health: 45, geneticTier: 3 }),
        callingSlave('w34_nostats', { health: 33, stats: undefined as unknown as Slave['stats'] }),
      ],
      prisoners: [callingPrisoner('w34_prisoner', { psychState: 'devout' })],
      asylumInmates: [callingInmate('w34_inmate', { enslaved: false })],
      remains: [callingRemains('w34_remains')],
    });
    const chemist = officePracticeView(campaign, 'chemist');
    const chemOpt = chemist.subjects.find((s) => s.id === 'w34_chem')!;
    assert.deepEqual(chemOpt.stats, ledgerStats);
    assert.equal(chemOpt.health, 61);
    assert.equal(chemOpt.chemistDoses, 1);
    assert.equal(chemOpt.psychState, 'serene');
    assert.equal(chemOpt.geneticTier, undefined, 'Chemist subjects do not expose the Eugenicist tier');
    assert.equal(chemOpt.detail, 'Health 61 · Serene — +8 shield · Dose 1/2');
    assert.equal(chemist.subjects.find((s) => s.id === 'w34_corrupt')!.chemistDoses, 0);
    assert.equal(
      chemist.subjects.find((s) => s.id === 'w34_corrupt')!.detail,
      'Health 50 · Steady — no arena effect · Dose 0/2'
    );
    assert.equal(chemist.subjects.find((s) => s.id === 'w34_over')!.chemistDoses, 2);
    assert.equal(chemist.subjects.find((s) => s.id === 'w34_frac')!.chemistDoses, 1);
    assert.equal(chemist.subjects.find((s) => s.id === 'w34_frac')!.health, 57);
    const noStatsChem = chemist.subjects.find((s) => s.id === 'w34_nostats')!;
    assert.equal(noStatsChem.stats, undefined);
    assert.equal(noStatsChem.health, 33, 'health metadata survives a corrupt stat block');
    assert.equal(noStatsChem.chemistDoses, 0);
    assert.equal(noStatsChem.detail, 'Health 33 · Steady — no arena effect · Dose 0/2');
    const prisonerOpt = chemist.subjects.find((s) => s.id === 'w34_prisoner')!;
    assert.equal(prisonerOpt.detail, 'War captive · Devout — +15% max HP (min +2), +4 shield, −5% attack');
    for (const field of ['stats', 'health', 'geneticTier', 'chemistDoses', 'psychState'] as const) {
      assert.equal(prisonerOpt[field], undefined, `Chemist prisoner options carry no ${field} metadata`);
    }

    const eugenicist = officePracticeView(campaign, 'eugenicist');
    const eugOpt = eugenicist.subjects.find((s) => s.id === 'w34_eug')!;
    assert.deepEqual(eugOpt.stats, ledgerStats);
    assert.equal(eugOpt.health, 70);
    assert.equal(eugOpt.geneticTier, 2);
    assert.equal(eugOpt.chemistDoses, undefined);
    assert.equal(eugOpt.psychState, undefined);
    assert.equal(eugOpt.detail, 'Splice tier 2 · health 70');
    assert.equal(eugenicist.subjects.find((s) => s.id === 'w34_corrupt')!.geneticTier, 0);
    assert.equal(eugenicist.subjects.find((s) => s.id === 'w34_frac')!.geneticTier, 1);
    assert.equal(eugenicist.subjects.find((s) => s.id === 'w34_frac')!.health, 57);
    assert.ok(!eugenicist.subjects.some((s) => s.id === 'w34_tier3'), 'tier 3 slaves stay ineligible');
    assert.ok(!eugenicist.subjects.some((s) => s.id === 'w34_over'), 'over-cap tiers stay ineligible');
    assert.equal(eugenicist.subjects.find((s) => s.id === 'w34_nostats')!.stats, undefined);
    assert.equal(eugenicist.subjects.find((s) => s.id === 'w34_nostats')!.health, 33);

    for (const officeId of ['psychiatrist', 'executioner', 'libitinarius'] as const) {
      for (const subject of officePracticeView(campaign, officeId).subjects) {
        for (const field of ['stats', 'health', 'geneticTier', 'chemistDoses', 'psychState'] as const) {
          assert.equal(subject[field], undefined, `${officeId} subject ${subject.id} exposes no ${field} ledger metadata`);
        }
      }
    }
    const executionerOption = officePracticeView(campaign, 'executioner').subjects.find((s) => s.id === 'w34_prisoner')!;
    assert.equal(executionerOption.intel, 20, 'Executioner intel metadata is untouched');
    assert.equal(executionerOption.detail, 'war captive · intel 20');

    // No save-field change: the helper and ledger are pure display reads.
    const save = source('src/game/saveSystem.ts');
    for (const token of ['nextDocketCycle', 'office-next-docket', 'office-subject-ledger', 'ledgerStat', 'hasSubjectLedger']) {
      assert.equal(save.includes(token), false, `the save system carries no Wave 34 field (${token})`);
    }
    const office = source('src/game/officePractices.ts');
    for (const token of [
      'export function nextDocketCycle(cycle: unknown): number {',
      'return Math.max(0, Math.floor(finite(cycle))) + 1;',
      'stats?: CharacterStats;',
      'health?: number;',
      'geneticTier?: number;',
      'chemistDoses?: number;',
      'psychState?: PsychState;',
      'stats: s.stats,',
      'geneticTier: tier,',
      'chemistDoses: clamp(Math.floor(finite(s.chemistDoses)), 0, 2),',
      'psychState: psychStateOf(s.psychState),',
    ]) {
      assert.ok(office.includes(token), `officePractices must contain ${JSON.stringify(token)}`);
    }

    // The panel: exact collapsed next-docket markup and the Chemist/Eugenicist ledger.
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'nextDocketCycle,',
      'const nextProtocolId = chanceryChoiceProtocolId(view.id, nextDocketCycle(campaign.cycle));',
      'const nextProtocolName = view.protocols.find((p) => p.id === nextProtocolId)?.name;',
      '{nextProtocolName ? (',
      'data-testid={`office-next-docket-${view.id}`}',
      'data-next-protocol={nextProtocolId}',
      'title="Next cycle\'s marked rite (Chancery\'s Purse)."',
      'Next docket · {nextProtocolName}',
      'data-testid={`office-subject-ledger-${view.id}`}',
      "view.id === 'chemist' || view.id === 'eugenicist'",
      'MGT {ledgerStat(ledgerStats.might)} · AGI {ledgerStat(ledgerStats.agility)} · INT{\' \'}',
      '{ledgerStat(ledgerStats.intellect)} · CHA {ledgerStat(ledgerStats.charisma)} · CUN{\' \'}',
      '{ledgerStat(ledgerStats.cunning)} · RES {ledgerStat(ledgerStats.resilience)}',
      '<span>health {ledgerHealthValue}</span>',
      '<span>Dose {ledgerDoses}/2</span>',
      '<span>{psychStateLabel(selectedSubject?.psychState)}</span>',
      '<span>Splice tier {ledgerTier}/3</span>',
      'function hasSubjectLedger(subject: OfficePracticeSubjectOption | undefined): boolean {',
      'function ledgerStat(value: unknown): number {',
      'Math.max(0, Math.min(12, Math.round(finiteNumber(value) ?? 0)))',
      'Math.max(0, Math.min(100, Math.round(n)))',
      'Math.max(0, Math.min(max, Math.floor(n)))',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must contain ${JSON.stringify(token)}`);
    }
    assert.equal(panel.split('data-testid={`office-next-docket-${view.id}`}').length - 1, 1, 'one next-docket line per office card');
    assert.equal(panel.split('data-testid={`office-subject-ledger-${view.id}`}').length - 1, 1, 'one shared subject ledger in the card markup');

    // Placement: the docket line is after the toggle button and before the hidden body.
    const toggleStart = panel.indexOf('data-testid={`office-practice-toggle-${view.id}`}');
    const toggleClose = panel.indexOf('</button>', toggleStart);
    const docketStart = panel.indexOf('data-testid={`office-next-docket-${view.id}`}');
    const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
    assert.ok(toggleStart > 0 && toggleClose > toggleStart, 'the accordion toggle button exists');
    assert.ok(docketStart > toggleClose, 'the docket line follows the toggle button, not inside it');
    assert.ok(docketStart < bodyStart, 'the docket line sits before the collapsible body so it stays visible while collapsed');
    const body = panel.slice(bodyStart, panel.indexOf('</article>', bodyStart));
    assert.ok(body.slice(0, 200).includes('hidden={!open}'), 'the body still carries hidden={!open}');
    assert.equal(body.includes('office-next-docket-${view.id}'), false, 'the docket line is not inside the hidden body');
    const docketBlockStart = panel.lastIndexOf('{nextProtocolName ? (', docketStart);
    const docketBlock = panel.slice(docketBlockStart, panel.indexOf('</p>', docketStart) + 4);
    assert.equal(docketBlock.includes('inPower'), false, 'the next docket is not gated on Markus power');
    assert.equal(docketBlock.includes('endingReached'), false, 'the next docket is not gated on the ending');
    assert.equal(docketBlock.includes('hidden='), false, 'the next docket is never hidden behind the collapse');
    assert.equal(docketBlock.includes('markedForPurse'), false, 'the next docket never rewrites the current purse flag');

    // Placement: the ledger is inside the body after the subject box and before previews/protocols.
    const ledgerInBody = body.indexOf('office-subject-ledger-${view.id}');
    assert.ok(ledgerInBody > 0, 'the ledger is inside the collapsible body');
    const subjectBox = body.indexOf('{view.targetLabel}');
    const psychPreview = body.indexOf('office-psych-arena-preview');
    const executionerPreview = body.indexOf('office-executioner-preview');
    const protocolGrid = body.indexOf('office-practice-${view.id}-${protocol.id}');
    assert.ok(subjectBox > 0 && subjectBox < ledgerInBody, 'the ledger follows the subject box');
    assert.ok(ledgerInBody < psychPreview, 'the ledger precedes the Psychiatrist preview');
    assert.ok(ledgerInBody < executionerPreview, 'the ledger precedes the Executioner preview');
    assert.ok(ledgerInBody < protocolGrid, 'the ledger precedes the protocol grid');

    // Doc: the owner guide states the helper, the visibility, the metadata and the no-change promise.
    for (const token of [
      '## XVI. Wave 34 — The Docket & the Ledger',
      '`nextDocketCycle(cycle)`',
      '`max(0, floor(finite(cycle))) + 1`',
      '`office-next-docket-<office>`',
      '`data-next-protocol={nextProtocolId}`',
      "`Next cycle's marked rite (Chancery's Purse).`",
      '`Next docket · {nextProtocolName}`',
      '`hidden={!open}`',
      '`office-subject-ledger-<office>`',
      '`MGT n · AGI n · INT n · CHA n · CUN n · RES n`',
      '`health n`',
      '`Dose n/2`',
      '`Splice tier n/3`',
      '## XVIII. Archival Provenance & Cross-References',
    ]) {
      assert.ok(doc.includes(token), `docs/office-practica.md must include ${JSON.stringify(token)}`);
    }
  },
  'office-practica-wave38-outcome-preview': (doc) => {
    // Doc: section numbering, API, caps, copy and the parity promise.
    for (const token of [
      '## XVII. Wave 38 — Before the Dose',
      '## XVIII. Archival Provenance & Cross-References',
      '`previewChemistOutcome(subject, protocolId)`',
      '`previewEugenicistOutcome(subject, protocolId)`',
      '`ChemistOutcomePreview`',
      '`EugenicistOutcomePreview`',
      '`PracticeStatChange`',
      '`CHEMIST_EFFECTS`',
      '`EUGENICIST_EFFECTS`',
      '`rawHealth?: number`',
      '`rawHealth: finite(s.health)`',
      '`dosesBefore = clamp(Math.floor(finite(subject.chemistDoses)), 0, 2)`',
      '`tierBefore = clamp(Math.floor(finite(subject.geneticTier)), 0, 3)`',
      '`healthAfter = clamp(finite(health) - effect.healthLoss, 1, 100)`',
      '`healthAfter = capped ? clamp(finite(health), 1, 100) : clamp(finite(health) + effect.healthDelta, 1, 100)`',
      '`stats fixed · only the condition shifts`',
      '`Chemist outcome preview · Dose {dosesBefore}/2`',
      '`Eugenicist outcome preview`',
      '`office-chemist-outcome-preview`',
      '`office-eugenicist-outcome-preview`',
    ]) {
      assert.ok(doc.includes(token), `docs/office-practica.md must include ${JSON.stringify(token)}`);
    }

    // Engine: shared tables, exported types/helpers, clamps, null guards and the real-branch wiring.
    const engine = source('src/game/officePractices.ts');
    for (const token of [
      'const CHEMIST_EFFECTS: Record<string, ChemistEffectDef> = {',
      'const EUGENICIST_EFFECTS: Record<string, EugenicistEffectDef> = {',
      "fury: { bumps: { might: 2 }, healthDelta: -6, state: 'feral' },",
      "serenity: { bumps: { resilience: 2 }, healthDelta: 8, state: 'serene' },",
      "clarity: { bumps: { intellect: 2, agility: 2 }, healthDelta: 0, state: 'lucid' },",
      "legion: { bumps: { might: 3, resilience: 3 }, healthLoss: 10, state: 'steady' },",
      "venator: { bumps: { agility: 4, might: 2 }, healthLoss: 8, state: 'steady' },",
      "oracle: { bumps: { intellect: 4, resilience: 3 }, healthLoss: 6, state: 'lucid' },",
      'export interface PracticeStatChange {',
      '  stat: keyof CharacterStats;',
      '  from: number;',
      '  to: number;',
      'export interface ChemistOutcomePreview {',
      '  protocolId: string;',
      '  strain: string;',
      '  nextState: PsychState;',
      '  dosesBefore: number;',
      '  dosesAfter: number;',
      '  capped: boolean;',
      '  rawHealth?: number;',
      '  statsBefore: CharacterStats;',
      '  statsAfter: CharacterStats;',
      '  healthBefore: number;',
      '  healthAfter: number;',
      '  healthDelta: number;',
      '  statChanges: PracticeStatChange[];',
      'export interface EugenicistOutcomePreview {',
      '  tierBefore: number;',
      '  tierAfter: number;',
      'export function previewChemistOutcome(',
      'export function previewEugenicistOutcome(',
      '  rawHealth: finite(s.health),',
      'const health = subject.rawHealth ?? subject.health;',
      'const health = outcomeHealth(subject);',
      'if (!effect || !subject || health === undefined) return null;',
      'const dosesBefore = clamp(Math.floor(finite(subject.chemistDoses)), 0, 2);',
      'const capped = dosesBefore >= 2;',
      'dosesAfter: Math.min(2, dosesBefore + 1),',
      'const statsAfter = capped ? statsBefore : bumpStats(subject.stats, effect.bumps);',
      'healthAfter = capped',
      'clamp(finite(health), 1, 100)',
      'clamp(finite(health) + effect.healthDelta, 1, 100)',
      'healthDelta: capped ? 0 : effect.healthDelta,',
      'statChanges: capped ? [] : statChangesOf(statsBefore, statsAfter, effect.bumps),',
      'const tierBefore = clamp(Math.floor(finite(subject.geneticTier)), 0, 3);',
      'tierAfter: Math.min(3, tierBefore + 1),',
      'healthAfter: clamp(finite(health) - effect.healthLoss, 1, 100),',
      'statChanges: statChangesOf(statsBefore, statsAfter, effect.bumps),',
      'const outcome = previewEugenicistOutcome(slave, protocolId);',
      'const outcome = previewChemistOutcome(slave, protocolId);',
      'if (!outcome) return null;',
      'stats: outcome.statsAfter,',
      'health: outcome.healthAfter,',
      'geneticTier: outcome.tierAfter,',
      'experimentalStrain: outcome.strain,',
      'stats: outcome.statsAfter,',
      'psychState: outcome.nextState,',
      'lastDraught: outcome.strain,',
      'chemistDoses: outcome.dosesAfter,',
      "psychState: (protocolId === 'oracle' ? 'lucid' : 'steady') as PsychState,",
      'outcome.nextState',
      'outcome.strain',
    ]) {
      assert.ok(engine.includes(token), `officePractices.ts must contain ${JSON.stringify(token)}`);
    }
    // The real branch no longer keeps a second copy of the protocol tables.
    assert.equal(engine.includes('const healthLoss = protocolId ==='), false, 'no duplicate health-loss table in spliceOrDose');
    assert.equal(engine.includes("const psychState: PsychState = protocolId === 'fury'"), false, 'no duplicate Chemist state table in spliceOrDose');
    assert.equal(engine.includes('stats: outcome.capped ? slave.stats : outcome.statsAfter,'), false, 'the capped Chemist dose writes the sanitized preview stats');

    // Engine behaviour matches the documented baseline copy, caps and null guards.
    const baseline: CharacterStats = { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 };
    const fury = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 0 }, 'fury');
    assert.ok(fury, 'Fury previews at baseline');
    assert.equal(fury.strain, 'Fury Tincture');
    assert.equal(fury.nextState, 'feral');
    assert.equal(fury.dosesBefore, 0);
    assert.equal(fury.dosesAfter, 1);
    assert.equal(fury.capped, false);
    assert.equal(fury.healthBefore, 80);
    assert.equal(fury.healthAfter, 74);
    assert.equal(fury.healthDelta, -6);
    assert.deepEqual(fury.statChanges, [{ stat: 'might', from: 5, to: 7 }]);
    assert.equal(fury.statsAfter.might, 7);

    const serenity = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 0 }, 'serenity');
    assert.ok(serenity);
    assert.equal(serenity.nextState, 'serene');
    assert.equal(serenity.healthAfter, 88);
    assert.deepEqual(serenity.statChanges, [{ stat: 'resilience', from: 5, to: 7 }]);

    const clarity = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 0 }, 'clarity');
    assert.ok(clarity);
    assert.equal(clarity.nextState, 'lucid');
    assert.equal(clarity.healthDelta, 0);
    assert.equal(clarity.healthAfter, 80);
    assert.deepEqual(clarity.statChanges, [
      { stat: 'intellect', from: 5, to: 7 },
      { stat: 'agility', from: 5, to: 7 },
    ]);

    const cappedDose = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 2 }, 'fury');
    assert.ok(cappedDose);
    assert.equal(cappedDose.capped, true);
    assert.equal(cappedDose.dosesBefore, 2);
    assert.equal(cappedDose.dosesAfter, 2);
    assert.equal(cappedDose.healthDelta, 0);
    assert.equal(cappedDose.healthAfter, 80);
    assert.deepEqual(cappedDose.statChanges, []);
    assert.deepEqual(cappedDose.statsAfter, cappedDose.statsBefore);
    const cappedOverHealth = previewChemistOutcome({ stats: baseline, health: 150, chemistDoses: 2 }, 'serenity');
    assert.ok(cappedOverHealth);
    assert.equal(cappedOverHealth.healthBefore, 150);
    assert.equal(cappedOverHealth.healthAfter, 100);
    const cappedAtTwelve = previewChemistOutcome(
      { stats: { ...baseline, might: 12 }, health: 80, chemistDoses: 0 },
      'fury'
    );
    assert.ok(cappedAtTwelve);
    assert.deepEqual(cappedAtTwelve.statChanges, [{ stat: 'might', from: 12, to: 12 }]);
    const floorHealth = previewChemistOutcome({ stats: baseline, health: 3, chemistDoses: 1 }, 'fury');
    assert.ok(floorHealth);
    assert.equal(floorHealth.healthAfter, 1);
    const corruptDose = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 99 }, 'fury');
    assert.ok(corruptDose);
    assert.equal(corruptDose.dosesBefore, 2);
    assert.equal(corruptDose.capped, true);
    assert.equal(corruptDose.dosesAfter, 2);
    const rawFraction = previewChemistOutcome({ stats: baseline, health: 80, rawHealth: 80.7, chemistDoses: 0 }, 'fury');
    assert.ok(rawFraction);
    assert.equal(rawFraction.healthBefore, 80.7, 'rawHealth overrides the floored ledger health');
    assert.equal(rawFraction.healthAfter, 74.7, 'fractional health is previewed unrounded');
    const noRawFraction = previewChemistOutcome({ stats: baseline, health: 80.7, chemistDoses: 0 }, 'fury');
    assert.ok(noRawFraction);
    assert.equal(noRawFraction.healthBefore, 80.7, 'health alone still previews unrounded');
    const rawEug = previewEugenicistOutcome({ stats: baseline, health: 80, rawHealth: 80.5, geneticTier: 0 }, 'legion');
    assert.ok(rawEug);
    assert.equal(rawEug.healthBefore, 80.5);
    assert.equal(rawEug.healthAfter, 70.5);

    assert.equal(previewChemistOutcome(undefined, 'fury'), null);
    assert.equal(previewChemistOutcome({ stats: baseline, health: 80 }, 'legion'), null);
    assert.equal(previewChemistOutcome({ stats: baseline, health: Number.NaN }, 'fury'), null);
    assert.equal(previewChemistOutcome({ stats: baseline }, 'fury'), null, 'a war captive has no health metadata and no preview');

    const legion = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 0 }, 'legion');
    assert.ok(legion);
    assert.equal(legion.strain, 'Legion Strain');
    assert.equal(legion.nextState, 'steady');
    assert.equal(legion.tierBefore, 0);
    assert.equal(legion.tierAfter, 1);
    assert.equal(legion.healthBefore, 80);
    assert.equal(legion.healthAfter, 70);
    assert.deepEqual(legion.statChanges, [
      { stat: 'might', from: 5, to: 8 },
      { stat: 'resilience', from: 5, to: 8 },
    ]);

    const venator = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 0 }, 'venator');
    assert.ok(venator);
    assert.equal(venator.nextState, 'steady');
    assert.equal(venator.healthAfter, 72);
    assert.deepEqual(venator.statChanges, [
      { stat: 'agility', from: 5, to: 9 },
      { stat: 'might', from: 5, to: 7 },
    ]);

    const oracle = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 0 }, 'oracle');
    assert.ok(oracle);
    assert.equal(oracle.strain, 'Oracle Strain');
    assert.equal(oracle.nextState, 'lucid');
    assert.equal(oracle.healthAfter, 74);
    assert.deepEqual(oracle.statChanges, [
      { stat: 'intellect', from: 5, to: 9 },
      { stat: 'resilience', from: 5, to: 8 },
    ]);

    const topTier = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 99 }, 'legion');
    assert.ok(topTier);
    assert.equal(topTier.tierBefore, 3);
    assert.equal(topTier.tierAfter, 3);
    const fracTier = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 2.9 }, 'oracle');
    assert.ok(fracTier);
    assert.equal(fracTier.tierBefore, 2);
    assert.equal(fracTier.tierAfter, 3);
    const lowHealth = previewEugenicistOutcome({ stats: baseline, health: 5, geneticTier: 0 }, 'legion');
    assert.ok(lowHealth);
    assert.equal(lowHealth.healthAfter, 1);
    const fullHealth = previewEugenicistOutcome({ stats: baseline, health: 100, geneticTier: 0 }, 'oracle');
    assert.ok(fullHealth);
    assert.equal(fullHealth.healthAfter, 94);
    const clampedEug = previewEugenicistOutcome(
      { stats: { ...baseline, might: 12, resilience: 12 }, health: 80, geneticTier: 0 },
      'legion'
    );
    assert.ok(clampedEug);
    assert.deepEqual(clampedEug.statChanges, [
      { stat: 'might', from: 12, to: 12 },
      { stat: 'resilience', from: 12, to: 12 },
    ]);
    assert.equal(previewEugenicistOutcome(undefined, 'legion'), null);
    assert.equal(previewEugenicistOutcome({ stats: baseline, health: 80 }, 'fury'), null);
    assert.equal(previewEugenicistOutcome({ stats: baseline, health: Number.POSITIVE_INFINITY }, 'legion'), null);
    assert.equal(previewEugenicistOutcome({ stats: baseline }, 'legion'), null);

    // Panel: imports, helpers, exact copy, one block per own office and inside-body placement.
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'previewChemistOutcome,',
      'previewEugenicistOutcome,',
      'type ChemistOutcomePreview,',
      'type EugenicistOutcomePreview,',
      'type PracticeStatChange,',
      'function statChangeCopy(changes: PracticeStatChange[]): string {',
      'function chemistOutcomeCopy(outcome: ChemistOutcomePreview): string {',
      'function eugenicistOutcomeCopy(outcome: EugenicistOutcomePreview): string {',
      "fury: 'Fury',",
      "serenity: 'Serenity',",
      "clarity: 'Clarity',",
      "legion: 'Legion',",
      "venator: 'Venator',",
      "oracle: 'Oracle',",
      "steady: 'Steady',",
      "feral: 'Feral',",
      "serene: 'Serene',",
      "devout: 'Devout',",
      "lucid: 'Lucid',",
      'stats fixed · only the condition shifts',
      'Chemist outcome preview · Dose {chemistOutcomes[0].dosesBefore}/2',
      "{chemistOutcomes[0].capped ? ' · capped' : ''}",
      'Eugenicist outcome preview',
      'tier ${outcome.tierBefore}/3→${outcome.tierAfter}/3',
      'health ${outcome.healthBefore}→${outcome.healthAfter}',
      'outcome.healthAfter !== outcome.healthBefore',
      'const chemistOutcomes =',
      'const eugenicistOutcomes =',
      "view.id === 'chemist' && showLedger",
      "view.id === 'eugenicist' && showLedger",
      '.map((protocol) => previewChemistOutcome(selectedSubject, protocol.id))',
      '.map((protocol) => previewEugenicistOutcome(selectedSubject, protocol.id))',
      'data-testid="office-chemist-outcome-preview"',
      'data-testid="office-eugenicist-outcome-preview"',
      "{view.id === 'chemist' && chemistOutcomes.length > 0 && (",
      "{view.id === 'eugenicist' && eugenicistOutcomes.length > 0 && (",
      '{chemistOutcomes.map((outcome) => (',
      '{eugenicistOutcomes.map((outcome) => (',
      'data-testid={`office-subject-ledger-${view.id}`}',
      'data-testid="office-psych-arena-preview"',
      'data-testid="office-executioner-preview"',
      'data-testid={`office-practice-${view.id}-${protocol.id}`}',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel.tsx must contain ${JSON.stringify(token)}`);
    }
    assert.equal((panel.match(/office-chemist-outcome-preview/g) ?? []).length, 1, 'exactly one Chemist outcome preview block');
    assert.equal((panel.match(/office-eugenicist-outcome-preview/g) ?? []).length, 1, 'exactly one Eugenicist outcome preview block');
    assert.equal((panel.match(/outcome-preview/g) ?? []).length, 2, 'no other office gains an outcome preview');
    assert.equal((panel.match(/previewChemistOutcome\(/g) ?? []).length, 1, 'only the Chemist card calls the Chemist preview');
    assert.equal((panel.match(/previewEugenicistOutcome\(/g) ?? []).length, 1, 'only the Eugenicist card calls the Eugenicist preview');

    const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
    const bodyEnd = panel.indexOf('</article>', bodyStart);
    const body = panel.slice(bodyStart, bodyEnd);
    assert.ok(body.slice(0, 120).includes('hidden={!open}'), 'the body still carries hidden={!open}');
    const ledgerInBody = body.indexOf('office-subject-ledger-${view.id}');
    const chemPreview = body.indexOf('office-chemist-outcome-preview');
    const eugPreview = body.indexOf('office-eugenicist-outcome-preview');
    const psychPreview = body.indexOf('office-psych-arena-preview');
    const executionerPreview = body.indexOf('office-executioner-preview');
    const protocolGrid = body.indexOf('office-practice-${view.id}-${protocol.id}');
    assert.ok(ledgerInBody > 0, 'the subject ledger is still inside the body');
    assert.ok(chemPreview > ledgerInBody, 'the Chemist preview follows the subject ledger');
    assert.ok(eugPreview > ledgerInBody, 'the Eugenicist preview follows the subject ledger');
    assert.ok(chemPreview < psychPreview && eugPreview < psychPreview, 'both previews precede the Psychiatrist preview');
    assert.ok(chemPreview < executionerPreview && eugPreview < executionerPreview, 'both previews precede the Executioner preview');
    assert.ok(chemPreview < protocolGrid && eugPreview < protocolGrid, 'both previews precede the protocol grid');
    assert.ok(chemPreview < eugPreview, 'the Chemist preview comes before the Eugenicist preview');
  },
};

// Each guide-domain file owns its non-pure engine checks; rows tested elsewhere are skipped here.
const parityCase = (caseName: string): [caseName: string, run: () => void] => {
  const entryId = caseName.slice('doc parity: '.length);
  const entry = DOC_PARITY_REGISTRY.find((candidate) => candidate.id === entryId);
  const check = entry ? ENGINE_CHECKS[entry.id] : undefined;
  if (!entry || !check) throw new Error(`registry entry ${entryId} is not owned by the ${'civic'} guide domain`);

  return [caseName, () => {
    const doc = source(entry.doc);
    for (const pattern of entry.patterns ?? []) {
      assert.match(doc, pattern, `${entry.id}: ${entry.doc} must match ${pattern}`);
    }
    for (const literal of entry.includes ?? []) {
      assert.ok(doc.includes(literal), `${entry.id}: ${entry.doc} must include ${JSON.stringify(literal)}`);
    }
    assert.ok(check, `registry entry ${entry.id} has an engine check`);
    check(doc);
  }];
};

// One literal table row per civic guide row owned by this file, in registry order.
const CASES: Array<[caseName: string, run: () => void]> = [
  parityCase('doc parity: office-practica-gate-and-common-contract'),
  parityCase('doc parity: office-practica-costs'),
  parityCase('doc parity: office-practica-eugenicist-protocols'),
  parityCase('doc parity: office-practica-chemist-protocols'),
  parityCase('doc parity: office-practica-psychiatrist-protocols'),
  parityCase('doc parity: office-practica-executioner-protocols'),
  parityCase('doc parity: office-practica-libitinarius-protocols'),
  parityCase('doc parity: office-practica-subject-lists'),
  parityCase('doc parity: office-practica-psych-arena'),
  parityCase('doc parity: office-practica-ui'),
  parityCase('doc parity: office-practica-app-wiring'),
  parityCase('doc parity: office-practica-save-compatibility'),
  parityCase('doc parity: world3d-office-pavilions'),
  parityCase('doc parity: office-practica-chancery-audit'),
  parityCase('doc parity: office-practica-wave18-art'),
  parityCase('doc parity: office-practica-wave18-ui'),
  parityCase('doc parity: libitinarius-remains-legibility'),
  parityCase('doc parity: office-practica-chancery-purse'),
  parityCase('doc parity: office-practica-wave22-crests'),
  parityCase('doc parity: office-practica-wave22-animation'),
  parityCase('doc parity: wave-22-cross-links'),
  parityCase('doc parity: office-practica-wave24-care-cap'),
  parityCase('doc parity: office-practica-wave40-twin-care'),
  parityCase('doc parity: office-practica-wave24-chemist-price'),
  parityCase('doc parity: office-practica-wave24-eugenicist-strains'),
  parityCase('doc parity: office-practica-wave24-aether-pips'),
  parityCase('doc parity: wave-24-cross-links'),
  parityCase('doc parity: office-practica-wave26-fineprint'),
  parityCase('doc parity: office-practica-wave29-psych-preview'),
  parityCase('doc parity: office-practica-wave34-docket-ledger'),
  parityCase('doc parity: office-practica-wave38-outcome-preview'),
];

test('docParityCivic.test.ts — 31 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'docParityCivic.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
