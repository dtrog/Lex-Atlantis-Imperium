// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 40 — Strain Phenotype on the Sand.
 *
 * The Eugenicist preview already promised stat, health and tier changes.
 * This suite pins the next layer: the strain that is written into the slave
 * must also be the strain the arena unit actually fields, and the preview's
 * battle statline must equal that created unit field-for-field.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  applySubjectPsychologyToEncounter,
  officePracticeView,
  performOfficePractice,
  previewEugenicistOutcome,
  type OfficePracticeSubjectOption,
} from './officePractices';
import { createCombatEncounter } from './combatEngine';
import {
  normalizeSpliceStrain,
  spliceStrainLabel,
  splicedArenaPhenotype,
} from './strainPhenotype';
import { eugenicistOutcomeCopy } from '../components/OfficePracticesPanel';
import type { CampaignState, CharacterStats, Slave } from './types';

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

const readyCampaign = (overrides: Partial<CampaignState> = {}): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  dinarii: 1000,
  energyStockpile: 100,
  currentOfficeId: 'eugenicist',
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

const PROTOCOLS = ['legion', 'venator', 'oracle'] as const;
type Protocol = (typeof PROTOCOLS)[number];

function subjectFor(campaign: CampaignState, id = 's1'): OfficePracticeSubjectOption {
  const option = officePracticeView(campaign, 'eugenicist').subjects.find((s) => s.id === id);
  assert.ok(option, 'the living, unspliced slave is offered as a subject');
  return option;
}

/** The six battle numbers the arena unit is actually created with. */
function createdSlaveBoutStats(campaign: CampaignState, id = 's1') {
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'slave_ludus',
      fighter: { kind: 'slave' as const, id, name: `Slave ${id}` },
    },
  });
  const applied = applySubjectPsychologyToEncounter(combat, campaign, id);
  const unit = applied.units.find((u) => u.id === `slave_${id}`);
  assert.ok(unit, 'the slave bout fields the enslaved fighter under slave_<id>');
  assert.equal(unit.faction, 'player');
  return {
    maxHp: unit.maxHp,
    hp: unit.hp,
    attack: unit.attack,
    shield: unit.shield,
    armor: unit.armor,
    moveRange: unit.moveRange,
  };
}

// The three strains stay separate named cases; the body runs once per protocol.
const runProtocolCase = (protocolId: Protocol) => (): void => {
  const campaign = readyCampaign({ slaves: [slave('s1')] });
  const option = subjectFor(campaign);
  const preview = previewEugenicistOutcome(option, protocolId);
  assert.ok(preview, `preview available for ${protocolId}`);
  assert.equal(preview.tierBefore, 0);
  assert.equal(preview.tierAfter, 1);
  assert.equal(preview.clearsLucid, false);
  assert.equal(preview.capped, false);
  assert.equal(preview.noStatGain, false);

  // What the preview calls 'before' is what the unspliced slave would field.
  assert.deepEqual(preview.arenaBefore, createdSlaveBoutStats(campaign));

  const result = performOfficePractice(campaign, 'eugenicist', protocolId, 's1');
  assert.equal(result.ok, true, result.message);
  const after = (result.state.slaves ?? []).find((s) => s.id === 's1');
  assert.ok(after, 'the spliced slave remains on the roster');

  // The preview's 'after' must be the real created, psychology-applied unit.
  assert.deepEqual(preview.arenaAfter, createdSlaveBoutStats(result.state));
};

const CASES: Array<[caseName: string, run: () => void]> = [
  ['strain text is normalised: legacy casing and spacing still read as their strain; junk is unrefined', () => {
  assert.equal(normalizeSpliceStrain('Legion Strain'), 'legion');
  assert.equal(normalizeSpliceStrain('  VENATOR   strain '), 'venator');
  assert.equal(normalizeSpliceStrain('oracle'), 'oracle');
  assert.equal(normalizeSpliceStrain('Oracle Strain'), 'oracle');
  assert.equal(normalizeSpliceStrain(''), null);
  assert.equal(normalizeSpliceStrain(undefined), null);
  assert.equal(normalizeSpliceStrain(42), null);
  assert.equal(normalizeSpliceStrain('legion; drop table'), null);
  assert.equal(spliceStrainLabel('garbage'), 'Unrefined');
  assert.equal(spliceStrainLabel('Legion Strain'), 'Legion Strain');

  const plain = splicedArenaPhenotype(undefined);
  assert.deepEqual(plain, { strain: null, armor: 2, moveRange: 3, grant: '' });
  const legion = splicedArenaPhenotype('Legion Strain');
  assert.deepEqual(legion, { strain: 'legion', armor: 3, moveRange: 3, grant: '+1 armour' });
  const venator = splicedArenaPhenotype('Venator Strain');
  assert.deepEqual(venator, { strain: 'venator', armor: 2, moveRange: 4, grant: '+1 move' });
  const oracle = splicedArenaPhenotype('Oracle Strain');
  assert.deepEqual(oracle, { strain: 'oracle', armor: 2, moveRange: 3, grant: '' });
}],
  ['preview equals the created slave unit on the sand: legion', runProtocolCase(PROTOCOLS[0])],
  ['preview equals the created slave unit on the sand: venator', runProtocolCase(PROTOCOLS[1])],
  ['preview equals the created slave unit on the sand: oracle', runProtocolCase(PROTOCOLS[2])],
  ['baseline strain statlines are distinct and no strain strictly dominates another', () => {
  const campaign = readyCampaign({ slaves: [slave('s1')] });
  const option = subjectFor(campaign);
  const statlines: Record<Protocol, NonNullable<ReturnType<typeof previewEugenicistOutcome>>['arenaAfter']> = {
    legion: previewEugenicistOutcome(option, 'legion')!.arenaAfter,
    venator: previewEugenicistOutcome(option, 'venator')!.arenaAfter,
    oracle: previewEugenicistOutcome(option, 'oracle')!.arenaAfter,
  };
  // Fresh all-5 slave: base ATK 18 / HP 60 / shield 4; steady, tier 0 -> 1.
  assert.deepEqual(statlines.legion, { maxHp: 72, hp: 72, attack: 23, shield: 4, armor: 3, moveRange: 3 });
  assert.deepEqual(statlines.venator, { maxHp: 60, hp: 60, attack: 23, shield: 4, armor: 2, moveRange: 4 });
  assert.deepEqual(statlines.oracle, { maxHp: 72, hp: 72, attack: 20, shield: 8, armor: 2, moveRange: 3 });

  const keys = ['attack', 'hp', 'shield', 'armor', 'moveRange'] as const;
  const dominates = (a: typeof statlines.legion, b: typeof statlines.legion) =>
    keys.every((k) => a[k] >= b[k]) && keys.some((k) => a[k] > b[k]);
  for (const a of PROTOCOLS) {
    for (const b of PROTOCOLS) {
      if (a === b) continue;
      assert.equal(
        dominates(statlines[a], statlines[b]),
        false,
        `${a} must not strictly dominate ${b} on attack/hp/shield/armour/move`
      );
    }
  }
  // The trade-off edges the copy claims.
  assert.ok(statlines.legion.armor > statlines.venator.armor && statlines.legion.hp > statlines.venator.hp);
  assert.ok(statlines.venator.moveRange > statlines.legion.moveRange);
  assert.ok(statlines.oracle.shield > statlines.legion.shield);
  assert.ok(statlines.legion.attack > statlines.oracle.attack);
}],
  ['preview follows the slave level and wound modifiers the unit actually gets', () => {
  const campaign = readyCampaign({
    slaves: [slave('s1', { combatLevel: 2, health: 80 })],
    arenaWounds: [
      {
        woundId: 'rib_wrap',
        fighterKey: 'slave:s1',
        fighterName: 'Slave s1',
        gainedCycle: 0,
        healOnCycle: 99,
      },
    ],
  });
  assert.ok((campaign.cycle ?? 0) < 99, 'fixture wound is active at the campaign cycle');
  const option = subjectFor(campaign);
  const preview = previewEugenicistOutcome(option, 'legion');
  assert.ok(preview);
  // Base ATK 18 + level 2 bonus 3 + house epithet boon 1 - rib_wrap 1 = 21; HP 60 + 3 + 0 - 6 = 57.
  assert.equal(preview.arenaBefore.attack, 21);
  assert.equal(preview.arenaBefore.maxHp, 57);
  assert.deepEqual(preview.arenaBefore, createdSlaveBoutStats(campaign));

  const result = performOfficePractice(campaign, 'eugenicist', 'legion', 's1');
  assert.equal(result.ok, true, result.message);
  assert.deepEqual(preview.arenaAfter, createdSlaveBoutStats(result.state));
  // Legion still contributes its +1 armour on top of the live modifiers.
  assert.equal(preview.arenaAfter.armor, 3);
  assert.equal(preview.arenaAfter.maxHp, 69);
}],
  ['legacy or unrecognised stored strain text never grants a trait the doctrine does not name', () => {
  const junk = readyCampaign({ slaves: [slave('s1', { experimentalStrain: '  Mutt   Blood ' })] });
  const junkUnit = createdSlaveBoutStats(junk);
  assert.equal(junkUnit.armor, 2);
  assert.equal(junkUnit.moveRange, 3);
  const junkOption = subjectFor(junk);
  const junkPreview = previewEugenicistOutcome(junkOption, 'legion');
  assert.ok(junkPreview);
  assert.equal(junkPreview.currentStrain, 'Unrefined');
  assert.deepEqual(junkPreview.arenaBefore, junkUnit);
  assert.match(eugenicistOutcomeCopy(junkPreview), /current strain: Unrefined/);

  const legacy = readyCampaign({ slaves: [slave('s1', { experimentalStrain: '  LEGION   strain ' })] });
  const legacyUnit = createdSlaveBoutStats(legacy);
  assert.equal(legacyUnit.armor, 3);
  assert.equal(legacyUnit.moveRange, 3);
  assert.equal(subjectFor(legacy).experimentalStrain, '  LEGION   strain ');
}],
  ['preview copy reads the strain trade-off and the before/after battle line', () => {
  const campaign = readyCampaign({ slaves: [slave('s1')] });
  const option = subjectFor(campaign);
  const legion = previewEugenicistOutcome(option, 'legion');
  const venator = previewEugenicistOutcome(option, 'venator');
  const oracle = previewEugenicistOutcome(option, 'oracle');
  assert.ok(legion && venator && oracle);

  const legionCopy = eugenicistOutcomeCopy(legion);
  assert.match(legionCopy, /on the sand: 18 ATK · 60 HP · 4 shield · 2 armour · move 3 → 23 ATK · 72 HP · 4 shield · 3 armour · move 3 \(\+1 armour\)/);
  assert.match(legionCopy, /current strain: Unrefined/);
  assert.equal(/⚠/.test(legionCopy), false, 'a clean tier-0 splice with stat gain carries no warning');

  const venatorCopy = eugenicistOutcomeCopy(venator);
  assert.match(venatorCopy, /→ 23 ATK · 60 HP · 4 shield · 2 armour · move 4 \(\+1 move\)/);

  const oracleCopy = eugenicistOutcomeCopy(oracle);
  assert.match(oracleCopy, /→ 20 ATK · 72 HP · 8 shield · 2 armour · move 3 \(no strain trait: Lucid is its axis\)/);

  // Pinned legacy head tokens are still present.
  assert.match(legionCopy, /health 80→70 · tier 0\/3→1\/3/);
  assert.match(oracleCopy, /health 80→74 · tier 0\/3→1\/3/);
}],
  ['consequence warnings: a second splice reads the strain already carried, and capped/gainless/lucid-clearing choices flag themselves', () => {
  const first = readyCampaign({ slaves: [slave('s1')] });
  const result = performOfficePractice(first, 'eugenicist', 'legion', 's1');
  assert.equal(result.ok, true, result.message);
  const spliced = subjectFor(result.state);
  const next = previewEugenicistOutcome(spliced, 'venator');
  assert.ok(next);
  assert.equal(next.currentStrain, 'Legion Strain');
  assert.equal(next.clearsLucid, false);
  assert.deepEqual(next.arenaBefore, createdSlaveBoutStats(result.state), 'the before line is the legion body already standing');
  assert.equal(next.arenaBefore.armor, 3);
  const nextCopy = eugenicistOutcomeCopy(next);
  assert.match(nextCopy, /current strain: Legion Strain/);
  assert.match(nextCopy, /on the sand: 23 ATK · 72 HP · 4 shield · 3 armour · move 3 → /);
  assert.match(nextCopy, /move 4 \(\+1 move\)/);

  // A maxed body still burns health and a tier for no stat gain.
  const maxed = readyCampaign({
    slaves: [slave('s1', { stats: baseStats({ might: 12, agility: 12, intellect: 12, charisma: 12, cunning: 12, resilience: 12 }) })],
  });
  const maxedPreview = previewEugenicistOutcome(subjectFor(maxed), 'legion');
  assert.ok(maxedPreview);
  assert.equal(maxedPreview.noStatGain, true);
  assert.equal(maxedPreview.healthBefore, 80);
  assert.equal(maxedPreview.healthAfter, 70);
  assert.match(eugenicistOutcomeCopy(maxedPreview), /⚠ no stat gain/);

  // An already tier-3 body cannot climb further; the preview says so.
  const cappedSubject = { ...subjectFor(readyCampaign({ slaves: [slave('s1')] })), geneticTier: 3 };
  const cappedPreview = previewEugenicistOutcome(cappedSubject, 'legion');
  assert.ok(cappedPreview);
  assert.equal(cappedPreview.capped, true);
  assert.equal(cappedPreview.tierBefore, 3);
  assert.equal(cappedPreview.tierAfter, 3);
  assert.match(eugenicistOutcomeCopy(cappedPreview), /tier capped at 3\/3/);

  // A Lucid slave spliced with legion loses Lucid's +10% attack and +4 shield.
  const lucid = readyCampaign({ slaves: [slave('s1', { psychState: 'lucid' })] });
  const lucidOption = subjectFor(lucid);
  assert.equal(lucidOption.psychState, undefined, 'Chemist-only psychState metadata stays undefined on eugenicist options');
  assert.equal(lucidOption.carriedPsychState, 'lucid', 'the real option carries the slave current condition');
  assert.deepEqual(previewEugenicistOutcome(lucidOption, 'legion')!.arenaBefore, createdSlaveBoutStats(lucid));
  const lucidPreview = previewEugenicistOutcome(lucidOption, 'legion');
  assert.ok(lucidPreview);
  assert.equal(lucidPreview.clearsLucid, true);
  assert.equal(lucidPreview.arenaBefore.attack, 20);
  assert.equal(lucidPreview.arenaBefore.shield, 8);
  assert.equal(lucidPreview.arenaAfter.shield, 4);
  const lucidCopy = eugenicistOutcomeCopy(lucidPreview);
  assert.match(lucidCopy, /20 ATK · 60 HP · 8 shield · 2 armour · move 3 → 23 ATK · 72 HP · 4 shield · 3 armour · move 3/);
  assert.match(lucidCopy, /⚠ clears Lucid/);
  const lucidAfter = performOfficePractice(lucid, 'eugenicist', 'legion', 's1');
  assert.equal(lucidAfter.ok, true, lucidAfter.message);
  assert.deepEqual(lucidPreview.arenaAfter, createdSlaveBoutStats(lucidAfter.state));
}],
];

test('wave40StrainPhenotype.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave40StrainPhenotype.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
