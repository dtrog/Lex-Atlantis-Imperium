// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  CIVIC_DUTIES,
  CIVIC_ROLES,
  CIVIC_ROLE_DEFAULT_TRUST,
  CIVIC_ROLE_IDS,
  CIVIC_ROLE_MAX_XP,
  CIVIC_ROLE_RANK_LABELS,
  CIVIC_ROLE_RANK_XP,
  civicDutyAvailability,
  civicDutyChoicesAvailable,
  civicRoleDuties,
  civicRoleForOffice,
  civicRoleProgress,
  civicRoleRank,
  civicRoleRankLabel,
  civicRoleTrust,
  civicRoleXp,
  civicTrustDividend,
  createInitialCivicRoleState,
  currentCivicRole,
  getCivicDuty,
  getCivicRole,
  normalizeCivicRoleState,
  performCivicRoleDuty,
} from './civicRoleEngine';
import { DOCTRINAL_OFFICES } from './polityEngine';
import { normalizeCampaign } from './saveSystem';
import { createInitialCampaign } from './strategyEngine';
import type {
  CampaignState,
  CivicRoleId,
  CivicRoleState,
  DoctrinalOfficeId,
  PolityChronicleEntry,
} from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

/** The frozen office → role mapping table from the brief. */
const EXPECTED_OFFICE_ROLE: Record<DoctrinalOfficeId, CivicRoleId> = {
  aspirans: 'citizen',
  civis: 'citizen',
  vetting_agent: 'vetting_agent',
  legifer: 'legifer',
  consiliarius_ethicorum: 'legifer',
  archivist: 'archivist',
  scientist: 'archivist',
  psychiatrist: 'archivist',
  chemist: 'archivist',
  eugenicist: 'archivist',
  libitinarius: 'archivist',
  diplomat: 'envoy',
  speculator: 'envoy',
  custos_umbrae: 'envoy',
  secret_agent: 'envoy',
  executioner: 'warden',
  interrogator: 'warden',
  torturer: 'warden',
  bartender: 'warden',
  debt_collector: 'steward',
  consiliarius_integritatis: 'steward',
  imperator: 'steward',
};

const OFFICE_FOR_ROLE: Record<CivicRoleId, DoctrinalOfficeId> = {
  citizen: 'civis',
  vetting_agent: 'vetting_agent',
  legifer: 'legifer',
  archivist: 'archivist',
  envoy: 'diplomat',
  warden: 'executioner',
  steward: 'imperator',
};

/** Each role's own, non-overlapping verb set (primary first, then posts 0..2). */
const ROLE_VERBS: Record<CivicRoleId, { primary: string; duties: [string, string, string] }> = {
  citizen: { primary: 'help', duties: ['help', 'attend', 'greet'] },
  vetting_agent: { primary: 'inspect', duties: ['inspect', 'question', 'corroborate'] },
  legifer: { primary: 'draft', duties: ['draft', 'amend', 'proclaim'] },
  archivist: { primary: 'certify', duties: ['restore', 'record', 'certify'] },
  envoy: { primary: 'negotiate', duties: ['negotiate', 'convene', 'correspond'] },
  warden: { primary: 'mediate', duties: ['mediate', 'escort', 'drill'] },
  steward: { primary: 'apportion', duties: ['apportion', 'schedule', 'procure'] },
};

const ROLE_NAMES: Record<CivicRoleId, string> = {
  citizen: 'Citizen',
  vetting_agent: 'Vetting Agent',
  legifer: 'Legifer',
  archivist: 'Archivist',
  envoy: 'Envoy',
  warden: 'Warden',
  steward: 'Steward',
};

const EMPTY_CIVIC_ROLE: CivicRoleState = {
  xpByRole: {},
  trustByRole: {},
  dutyCycles: {},
  lastResult: null,
};

function makeCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  return {
    ...createInitialCampaign(PROFILE),
    cycle: 1,
    dinarii: 100,
    ethicalScore: 0,
    dominance: 20,
    ...overrides,
  };
}

/** A campaign in `officeId` with explicit role XP / trust and clean civic state. */
function roleCampaign(
  officeId: DoctrinalOfficeId,
  options: {
    xp?: number;
    trust?: number;
    cycle?: number;
    dinarii?: number;
    ethicalScore?: number;
    dominance?: number;
  } = {}
): CampaignState {
  const roleId = civicRoleForOffice(officeId);
  const civicRole: CivicRoleState = {
    xpByRole: {},
    trustByRole: {},
    dutyCycles: {},
    lastResult: null,
  };
  if (options.xp !== undefined) civicRole.xpByRole = { [roleId]: options.xp };
  if (options.trust !== undefined) civicRole.trustByRole = { [roleId]: options.trust };
  return makeCampaign({
    currentOfficeId: officeId,
    cycle: options.cycle ?? 1,
    dinarii: options.dinarii ?? 100,
    ethicalScore: options.ethicalScore ?? 0,
    dominance: options.dominance ?? 20,
    civicRole,
  });
}

function signed(value: number): string {
  return `${value >= 0 ? '+' : ''}${value}`;
}

// ---------------------------------------------------------------------------
// 1. Office mapping & role catalog
// ---------------------------------------------------------------------------

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['every doctrinal office maps to exactly one civic role (total mapping)', () => {
  assert.equal(Object.keys(EXPECTED_OFFICE_ROLE).length, 22);
  const officeIds = DOCTRINAL_OFFICES.map((office) => office.id).sort();
  assert.deepEqual(officeIds, Object.keys(EXPECTED_OFFICE_ROLE).sort());
  assert.equal(DOCTRINAL_OFFICES.length, 22);

  for (const [officeId, expected] of Object.entries(EXPECTED_OFFICE_ROLE) as Array<
    [DoctrinalOfficeId, CivicRoleId]
  >) {
    assert.equal(civicRoleForOffice(officeId), expected, `${officeId} → ${expected}`);
  }
  for (const roleId of CIVIC_ROLE_IDS) {
    assert.ok(
      Object.values(EXPECTED_OFFICE_ROLE).includes(roleId),
      `${roleId} is reachable through an office`
    );
  }
  // Unknown / prototype-ish / missing runtime values never throw and stay in the citizen role.
  for (const unknown of ['not_an_office', '__proto__', 'constructor', '', undefined, null, 42]) {
    assert.equal(
      civicRoleForOffice(unknown as unknown as DoctrinalOfficeId),
      'citizen',
      `unknown office ${String(unknown)} falls back to citizen`
    );
  }
}],
  ['seven roles: distinct metadata, 3 duties each, 2 authored choices each, unique ids and rank gates', () => {
  assert.deepEqual(
    CIVIC_ROLES.map((role) => role.id),
    [...CIVIC_ROLE_IDS]
  );
  assert.equal(CIVIC_ROLES.length, 7);
  assert.equal(new Set(CIVIC_ROLE_IDS).size, 7);
  assert.equal(CIVIC_ROLES.length, 7);
  assert.equal(CIVIC_DUTIES.length, 21);

  const accents = new Set<string>();
  const roleVerbs = new Set<string>();
  const dutyIds = new Set<string>();
  const dutyTitles = new Set<string>();
  const scenes = new Set<string>();
  const descriptions = new Set<string>();
  const choiceIds = new Set<string>();
  const choiceLabels = new Set<string>();
  const outcomes = new Set<string>();
  let rankTwoDuties = 0;

  for (const role of CIVIC_ROLES) {
    assert.equal(role.name, ROLE_NAMES[role.id], `${role.id} display name`);
    assert.equal(role.verb, ROLE_VERBS[role.id].primary, `${role.id} primary verb`);
    assert.match(role.accent, /^#[0-9a-f]{6}$/i, `${role.id} accent is a hex colour`);
    assert.equal(accents.has(role.accent.toLowerCase()), false, `${role.id} accent is unique`);
    accents.add(role.accent.toLowerCase());
    assert.equal(roleVerbs.has(role.verb), false, `${role.id} role verb is unique`);
    roleVerbs.add(role.verb);
    assert.ok(role.latin.trim().length >= 4, `${role.id} has a latin flourish`);
    assert.ok(role.summary.trim().length >= 30, `${role.id} has a summary`);
    assert.equal(role.duties.length, 3, `${role.id} has 3 duties`);

    assert.deepEqual(
      role.duties.map((duty) => duty.verb),
      [...ROLE_VERBS[role.id].duties],
      `${role.id} uses its own verb set in post order`
    );

    role.duties.forEach((duty, index) => {
      assert.equal(duty.roleId, role.id, `${duty.id} belongs to ${role.id}`);
      assert.equal(duty.postIndex, index, `${duty.id} postIndex matches its post order`);
      assert.equal(duty.minRank, index === 2 ? 2 : 1, `${duty.id} minRank`);
      if (duty.minRank === 2) rankTwoDuties += 1;
      assert.match(duty.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${duty.id} is kebab-case`);
      assert.equal(dutyIds.has(duty.id), false, `duty id unique: ${duty.id}`);
      dutyIds.add(duty.id);
      assert.equal(dutyTitles.has(duty.title), false, `duty title unique: ${duty.title}`);
      dutyTitles.add(duty.title);
      assert.equal(scenes.has(duty.scene), false, `duty scene unique: ${duty.id}`);
      scenes.add(duty.scene);
      assert.equal(descriptions.has(duty.description), false, `duty description unique: ${duty.id}`);
      descriptions.add(duty.description);
      assert.ok(duty.title.trim().length >= 4, `${duty.id} title`);
      assert.ok(duty.description.trim().length >= 20, `${duty.id} description`);
      assert.ok(duty.scene.trim().length >= 60, `${duty.id} scene is a real mini-scenario`);
      assert.equal(duty.choices.length, 2, `${duty.id} has exactly 2 choices`);
      assert.equal(
        new Set(duty.choices.map((choice) => choice.id)).size,
        2,
        `${duty.id} choice ids are distinct`
      );

      for (const choice of duty.choices) {
        assert.match(choice.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${choice.id} is kebab-case`);
        assert.equal(choiceIds.has(choice.id), false, `choice id unique: ${choice.id}`);
        choiceIds.add(choice.id);
        assert.equal(
          choiceLabels.has(choice.label),
          false,
          `choice label is not a copy-paste: ${choice.label}`
        );
        choiceLabels.add(choice.label);
        assert.equal(outcomes.has(choice.outcome), false, `choice outcome unique: ${choice.id}`);
        outcomes.add(choice.outcome);
        assert.ok(choice.label.trim().length >= 8, `${choice.id} label`);
        assert.ok(choice.detail.trim().length >= 30, `${choice.id} detail`);
        assert.ok(choice.outcome.trim().length >= 60, `${choice.id} outcome is a real consequence`);

        const effects = choice.effects;
        // Every choice explicitly moves role XP and local trust, and nothing is hidden.
        const xpEffect = effects.xp;
        const trustEffect = effects.trust;
        assert.ok(
          typeof xpEffect === 'number' && Number.isFinite(xpEffect) && xpEffect !== 0,
          `${choice.id} sets a finite nonzero xp explicitly`
        );
        assert.ok(
          typeof trustEffect === 'number' && Number.isFinite(trustEffect) && trustEffect !== 0,
          `${choice.id} sets a finite nonzero trust explicitly`
        );
        for (const key of ['dinarii', 'ethicalScore', 'dominance'] as const) {
          const value = effects[key];
          if (value !== undefined) {
            assert.ok(Number.isFinite(value) && value !== 0, `${choice.id} ${key} is finite/nonzero`);
          }
        }
        // The authored `detail` states exactly the numbers the engine will apply.
        assert.ok(
          choice.detail.includes(`${signed(xpEffect)} XP`),
          `${choice.id} detail states XP (${signed(xpEffect)} XP)`
        );
        assert.ok(
          choice.detail.includes(`${signed(trustEffect)} trust`),
          `${choice.id} detail states trust (${signed(trustEffect)} trust)`
        );
        if (effects.dinarii !== undefined) {
          assert.ok(
            choice.detail.includes(`${signed(effects.dinarii)} DA`),
            `${choice.id} detail states dinarii (${signed(effects.dinarii)} DA)`
          );
        }
        if (effects.ethicalScore !== undefined) {
          assert.ok(
            choice.detail.includes(`${signed(effects.ethicalScore)} ethical`),
            `${choice.id} detail states ethicalScore`
          );
        }
        if (effects.dominance !== undefined) {
          assert.ok(
            choice.detail.includes(`${signed(effects.dominance)} dominance`),
            `${choice.id} detail states dominance`
          );
        }
      }
    });
  }

  assert.equal(rankTwoDuties, 7, 'every role has exactly one rank-2 duty');
  assert.equal(CIVIC_DUTIES.length, 21);
  // All 21 duty verbs are distinct; no duty borrows another role's primary verb.
  const allDutyVerbs = CIVIC_DUTIES.map((duty) => duty.verb);
  assert.equal(new Set(allDutyVerbs).size, 21, 'all 21 duty verbs are distinct');
  for (const duty of CIVIC_DUTIES) {
    for (const role of CIVIC_ROLES) {
      if (role.id === duty.roleId) continue;
      assert.notEqual(
        duty.verb,
        role.verb,
        `${duty.id} must not reuse ${role.id}'s primary verb`
      );
    }
  }
  // The Envoy's foreign correspondence is culture/exchange, never military.
  const envoyText = getCivicRole('envoy')
    .duties.map((duty) => `${duty.scene} ${duty.description} ${duty.choices.map((c) => c.outcome).join(' ')}`)
    .join(' ');
  assert.match(envoyText, /academy|scholarly|letter|exchange|tables|treatises/i);
}],
  ['civic duty text stays local and clean: no world map, invasion, conquest, attack, raid or siege content', () => {
  const texts: string[] = [];
  for (const role of CIVIC_ROLES) {
    texts.push(role.id, role.name, role.latin, role.verb, role.summary, role.accent);
    for (const duty of role.duties) {
      texts.push(duty.id, duty.title, duty.verb, duty.description, duty.scene);
      for (const choice of duty.choices) {
        texts.push(choice.id, choice.label, choice.detail, choice.outcome);
      }
    }
  }
  const forbidden: Array<[string, RegExp]> = [
    ['world map', /\bworld[-\s]?map\b/i],
    ['world', /\bworld\b/i],
    ['map', /\bmap\b/i],
    ['invade', /\binvad(?:e|es|ed|ing|er|ers|ion|ions)\b/i],
    ['invasion', /\binvas(?:ion|ions|ive)\b/i],
    ['conquest', /\bconquest\b/i],
    ['conquer', /\bconquer(?:s|ed|ing|or)?\b/i],
    ['attack', /\battack(?:s|ed|ing|er|ers)?\b/i],
    ['siege', /\bsiege(?:s|d)?\b/i],
    ['raid', /\braid(?:s|ed|ing|er|ers)?\b/i],
    ['annex', /\bannex(?:es|ed|ing|ation)?\b/i],
    ['occupy', /\boccup(?:y|ies|ied|ying|ation)\b/i],
    ['province', /\bprovince(?:s)?\b/i],
    ['legion', /\blegion(?:s|aries|ary)?\b/i],
    ['army', /\barm(?:y|ies)\b/i],
    ['fleet', /\bfleet(?:s)?\b/i],
    ['battle', /\bbattle(?:s|field)?\b/i],
    ['war', /\bwar\b/i],
    ['weapon', /\bweapon(?:s|ry)?\b/i],
    ['globe', /\bglobe\b/i],
    ['territory', /\bterritor(?:y|ies)\b/i],
    ['soldier', /\bsoldier(?:s)?\b/i],
    ['military', /\bmilitary\b/i],
    ['incursion', /\bincursion(?:s)?\b/i],
    ['offensive', /\boffensive(?:s)?\b/i],
    ['bomb', /\bbomb(?:s|ed|ing)?\b/i],
    ['strike', /\bstrike(?:s|ing)?\b/i],
    ['assault', /\bassault(?:s|ed|ing)?\b/i],
    ['kill', /\bkill(?:s|ed|ing)?\b/i],
    ['blood', /\bblood\b/i],
  ];
  for (const text of texts) {
    for (const [name, pattern] of forbidden) {
      assert.equal(
        pattern.test(text),
        false,
        `forbidden term "${name}" in: ${text.slice(0, 100)}`
      );
    }
  }
  // Sanity: the forbidden-term scan really does see the authored fields.
  assert.ok(texts.some((text) => text.includes('The Water Rota')));
  assert.ok(texts.length > 250);
}],
  ['rank thresholds: [0,30,70,120,180] drives rank 1..5; finite and negative input is safe', () => {
  assert.deepEqual([...CIVIC_ROLE_RANK_XP], [0, 30, 70, 120, 180]);
  assert.deepEqual([...CIVIC_ROLE_RANK_LABELS], ['I', 'II', 'III', 'IV', 'V']);
  assert.equal(CIVIC_ROLE_MAX_XP, 999999);
  assert.equal(CIVIC_ROLE_DEFAULT_TRUST, 40);

  for (const [xp, rank] of [
    [0, 1],
    [1, 1],
    [29, 1],
    [30, 2],
    [69, 2],
    [70, 3],
    [119, 3],
    [120, 4],
    [179, 4],
    [180, 5],
    [999, 5],
    [999999, 5],
  ] as Array<[number, number]>) {
    assert.equal(civicRoleRank(xp), rank, `civicRoleRank(${xp}) === ${rank}`);
  }
  // Threshold edges are inclusive at the floor and exclusive just below it.
  assert.equal(civicRoleRank(29.99), 1);
  assert.equal(civicRoleRank(30.01), 2);

  // Finite-safe: NaN, negatives and junk never escape 1..5.
  assert.equal(civicRoleRank(Number.NaN), 1);
  assert.equal(civicRoleRank(-1), 1);
  assert.equal(civicRoleRank(-0), 1);
  assert.equal(civicRoleRank(Number.NEGATIVE_INFINITY), 1);
  assert.equal(civicRoleRank(Number.POSITIVE_INFINITY), 5);
  assert.equal(civicRoleRank(undefined as unknown as number), 1);
  assert.equal(civicRoleRank('70' as unknown as number), 1);
  assert.equal(civicRoleRank(null as unknown as number), 1);
  for (const xp of [Number.NaN, -100, 0, 30, 70, 120, 180, 1e12, Number.POSITIVE_INFINITY]) {
    const rank = civicRoleRank(xp);
    assert.ok(Number.isInteger(rank) && rank >= 1 && rank <= 5, `rank stays 1..5 for ${xp}`);
  }

  assert.equal(civicRoleRankLabel(1), 'I');
  assert.equal(civicRoleRankLabel(2), 'II');
  assert.equal(civicRoleRankLabel(3), 'III');
  assert.equal(civicRoleRankLabel(4), 'IV');
  assert.equal(civicRoleRankLabel(5), 'V');
  assert.equal(civicRoleRankLabel(99), 'V');
  assert.equal(civicRoleRankLabel(0), 'I');
  assert.equal(civicRoleRankLabel(-4), 'I');
  assert.equal(civicRoleRankLabel(Number.NaN), 'I');
  assert.equal(civicRoleRankLabel(Number.POSITIVE_INFINITY), 'V');
  assert.equal(civicRoleRankLabel(2.9), 'II');

  // Lookup fallbacks never throw.
  assert.equal(getCivicRole('bogus_role' as CivicRoleId).id, 'citizen');
  assert.equal(getCivicRole(undefined as unknown as CivicRoleId).id, 'citizen');
  assert.equal(getCivicDuty('nope'), undefined);
  assert.equal(getCivicDuty('__proto__'), undefined);
  assert.equal(getCivicDuty('constructor'), undefined);
  assert.equal(getCivicDuty(undefined as unknown as string), undefined);
  assert.equal(getCivicDuty('citizen-water-rota')?.title, 'The Water Rota');
}],
  ['read helpers: XP/trust defaults, clamps, explicit role override and progress band math', () => {
  const base = makeCampaign({ currentOfficeId: 'civis' });
  assert.equal(civicRoleXp(base), 0);
  assert.equal(civicRoleTrust(base), 40);
  assert.equal(currentCivicRole(base).id, 'citizen');
  assert.equal(currentCivicRole(base), getCivicRole('citizen'));
  assert.deepEqual(civicRoleProgress(base), {
    role: getCivicRole('citizen'),
    xp: 0,
    rank: 1,
    xpIntoRank: 0,
    xpForNextRank: 30,
    trust: 40,
  });

  // Missing role entries default (0 XP / 40 trust); corrupt numbers are repaired.
  const corrupt = makeCampaign({
    currentOfficeId: 'civis',
    civicRole: {
      xpByRole: { citizen: Number.NaN, envoy: 42 },
      trustByRole: { citizen: Number.POSITIVE_INFINITY, envoy: 130 },
    },
  });
  assert.equal(civicRoleXp(corrupt), 0);
  assert.equal(civicRoleTrust(corrupt), 40);
  assert.equal(civicRoleXp(corrupt, 'envoy'), 42);
  assert.equal(civicRoleTrust(corrupt, 'envoy'), 100);
  assert.equal(civicRoleXp(corrupt, 'warden'), 0);
  assert.equal(civicRoleTrust(corrupt, 'warden'), 40);

  const clamped = makeCampaign({
    currentOfficeId: 'civis',
    civicRole: { xpByRole: { citizen: 5000000 }, trustByRole: { citizen: -30 } },
  });
  assert.equal(civicRoleXp(clamped), 999999);
  assert.equal(civicRoleTrust(clamped), 0);
  assert.equal(civicRoleRank(civicRoleXp(clamped)), 5);

  const negative = makeCampaign({
    currentOfficeId: 'civis',
    civicRole: { xpByRole: { citizen: -50 }, trustByRole: { citizen: 20 } },
  });
  assert.equal(civicRoleXp(negative), 0);
  assert.equal(civicRoleTrust(negative), 20);

  // A role switch changes the default reader; explicit roleId still reads the old role.
  const switched = makeCampaign({
    currentOfficeId: 'vetting_agent',
    civicRole: { xpByRole: { citizen: 34 }, trustByRole: { citizen: 55 } },
  });
  assert.equal(currentCivicRole(switched).id, 'vetting_agent');
  assert.equal(civicRoleXp(switched), 0);
  assert.equal(civicRoleTrust(switched), 40);
  assert.equal(civicRoleXp(switched, 'citizen'), 34);
  assert.equal(civicRoleTrust(switched, 'citizen'), 55);

  const at = (xp: number, trust = 77) =>
    civicRoleProgress(
      makeCampaign({
        currentOfficeId: 'civis',
        civicRole: { xpByRole: { citizen: xp }, trustByRole: { citizen: trust } },
      })
    );
  assert.deepEqual(
    (({ role: _role, xp, trust, ...band }) => ({ ...band, xp, trust }))(at(29)),
    { xp: 29, trust: 77, rank: 1, xpIntoRank: 29, xpForNextRank: 30 }
  );
  assert.deepEqual(
    (({ role: _role, xp, trust, ...band }) => ({ ...band, xp, trust }))(at(30)),
    { xp: 30, trust: 77, rank: 2, xpIntoRank: 0, xpForNextRank: 40 }
  );
  assert.deepEqual(
    (({ role: _role, xp, trust, ...band }) => ({ ...band, xp, trust }))(at(50)),
    { xp: 50, trust: 77, rank: 2, xpIntoRank: 20, xpForNextRank: 40 }
  );
  assert.deepEqual(
    (({ role: _role, xp, trust, ...band }) => ({ ...band, xp, trust }))(at(70)),
    { xp: 70, trust: 77, rank: 3, xpIntoRank: 0, xpForNextRank: 50 }
  );
  assert.deepEqual(
    (({ role: _role, xp, trust, ...band }) => ({ ...band, xp, trust }))(at(100)),
    { xp: 100, trust: 77, rank: 3, xpIntoRank: 30, xpForNextRank: 50 }
  );
  assert.deepEqual(
    (({ role: _role, xp, trust, ...band }) => ({ ...band, xp, trust }))(at(120)),
    { xp: 120, trust: 77, rank: 4, xpIntoRank: 0, xpForNextRank: 60 }
  );
  assert.deepEqual(
    (({ role: _role, xp, trust, ...band }) => ({ ...band, xp, trust }))(at(180)),
    { xp: 180, trust: 77, rank: 5, xpIntoRank: 0, xpForNextRank: null }
  );
  assert.deepEqual(
    (({ role: _role, xp, trust, ...band }) => ({ ...band, xp, trust }))(at(250)),
    { xp: 250, trust: 77, rank: 5, xpIntoRank: 70, xpForNextRank: null }
  );
  assert.equal(at(50).role.id, 'citizen');
}],
  ['civicRoleDuties lists only the current role, in post order, with lock states and readable reasons', () => {
  const camp = roleCampaign('civis', { xp: 0 });
  const views = civicRoleDuties(camp);
  assert.deepEqual(
    views.map((view) => view.duty.id),
    getCivicRole('citizen').duties.map((duty) => duty.id)
  );
  assert.deepEqual(views.map((view) => view.index), [0, 1, 2]);
  assert.deepEqual(views.map((view) => view.locked), [false, false, true]);
  assert.deepEqual(views.map((view) => view.completedThisCycle), [false, false, false]);
  assert.deepEqual(views.map((view) => view.reason === ''), [true, true, false]);
  assert.equal(views[2].duty.minRank, 2);
  assert.match(views[2].reason, /rank II/);
  assert.match(views[2].reason, /\(30 XP\)/);
  assert.match(views[2].reason, /30 more XP needed/);
  for (const view of views) {
    assert.equal(view.duty.roleId, 'citizen');
    assert.equal(view.completedThisCycle, false);
  }
  // Duties of every other role are absent from the citizen posting list.
  for (const role of CIVIC_ROLES) {
    if (role.id === 'citizen') continue;
    for (const duty of role.duties) {
      assert.equal(
        views.some((view) => view.duty.id === duty.id),
        false,
        `${duty.id} is not listed for a citizen`
      );
    }
  }
}],
  ['switching office switches currentCivicRole and the duty list (civis→citizen, vetting_agent→vetting_agent, imperator→steward, …)', () => {
  const cases: Array<[DoctrinalOfficeId, CivicRoleId]> = [
    ['civis', 'citizen'],
    ['vetting_agent', 'vetting_agent'],
    ['legifer', 'legifer'],
    ['consiliarius_ethicorum', 'legifer'],
    ['archivist', 'archivist'],
    ['scientist', 'archivist'],
    ['libitinarius', 'archivist'],
    ['diplomat', 'envoy'],
    ['custos_umbrae', 'envoy'],
    ['executioner', 'warden'],
    ['bartender', 'warden'],
    ['debt_collector', 'steward'],
    ['consiliarius_integritatis', 'steward'],
    ['imperator', 'steward'],
  ];
  for (const [officeId, roleId] of cases) {
    const camp = makeCampaign({ currentOfficeId: officeId });
    assert.equal(currentCivicRole(camp).id, roleId, `${officeId} → ${roleId}`);
    const views = civicRoleDuties(camp);
    assert.deepEqual(
      views.map((view) => view.duty.id),
      getCivicRole(roleId).duties.map((duty) => duty.id),
      `${officeId} lists the ${roleId} duties`
    );
    assert.ok(views.every((view) => view.duty.roleId === roleId));
  }
  assert.deepEqual(
    [...new Set(cases.map(([, roleId]) => roleId))].sort(),
    [...CIVIC_ROLE_IDS].sort(),
    'all seven roles are reachable through an office'
  );

  // Switching does not erase the previous role's XP/trust, and locks are per role.
  const played = performCivicRoleDuty(
    roleCampaign('civis', { xp: 0 }),
    'citizen-water-rota',
    'carry-the-third-bucket'
  );
  assert.equal(played.ok, true);
  const asVetting: CampaignState = { ...played.state, currentOfficeId: 'vetting_agent' };
  assert.equal(currentCivicRole(asVetting).id, 'vetting_agent');
  assert.equal(civicRoleXp(asVetting, 'citizen'), 16);
  assert.equal(civicRoleTrust(asVetting, 'citizen'), 46);
  assert.equal(civicRoleXp(asVetting), 0);
  assert.equal(civicRoleTrust(asVetting), 40);
  assert.equal(civicDutyAvailability(asVetting, 'vetting-agent-residency-claim').available, true);
  const backToCitizen: CampaignState = { ...played.state, currentOfficeId: 'civis' };
  assert.equal(civicRoleXp(backToCitizen), 16);
  assert.equal(civicDutyAvailability(backToCitizen, 'citizen-water-rota').available, false);
  assert.equal(civicDutyAvailability(backToCitizen, 'citizen-tenement-repairs').available, true);
}],
  ['performCivicRoleDuty success: XP/trust/effects, lastResult, prepended chronicle, message — and no input mutation', () => {
  const camp = roleCampaign('civis');
  const snapshot = structuredClone(camp);
  const beforeChronicle = camp.polityChronicle;
  const duty = getCivicDuty('citizen-water-rota');
  assert.ok(duty);
  const choice = duty.choices[0];
  assert.equal(choice.id, 'carry-the-third-bucket');

  const result = performCivicRoleDuty(camp, duty.id, choice.id);
  assert.equal(result.ok, true);
  assert.equal(result.xpGained, 16);
  assert.equal(result.trustGained, 6);
  const next = result.state;
  assert.notEqual(next, camp);
  assert.notEqual(next.civicRole, camp.civicRole);
  assert.notEqual(next.civicRole?.xpByRole, camp.civicRole?.xpByRole);
  assert.notEqual(next.civicRole?.trustByRole, camp.civicRole?.trustByRole);
  assert.notEqual(next.civicRole?.dutyCycles, camp.civicRole?.dutyCycles);
  assert.notEqual(next.polityChronicle, camp.polityChronicle);

  // The input (including every nested object) is untouched.
  assert.deepEqual(camp, snapshot);

  // Role standing.
  assert.deepEqual(next.civicRole?.xpByRole, { citizen: 16 });
  assert.deepEqual(next.civicRole?.trustByRole, { citizen: 46 });
  assert.deepEqual(next.civicRole?.dutyCycles, { 'citizen-water-rota': 1 });
  assert.deepEqual(next.civicRole?.lastResult, {
    dutyId: 'citizen-water-rota',
    choiceId: 'carry-the-third-bucket',
    label: choice.label,
    text: choice.outcome,
    cycle: 1,
  });
  assert.equal(civicRoleXp(next), 16);
  assert.equal(civicRoleTrust(next), 46);
  assert.equal(civicRoleRank(civicRoleXp(next)), 1);

  // Campaign effects.
  assert.equal(next.ethicalScore, 1); // 0 + 1
  assert.equal(next.dinarii, 100); // no dinarii effect
  assert.equal(next.dominance, 20); // no dominance effect

  // Chronicle entry: prepended newest-first, with the authored outcome as body.
  assert.equal(next.polityChronicle.length, beforeChronicle.length + 1);
  assert.equal(next.polityChronicle[0].kind, 'civic_life');
  assert.equal(next.polityChronicle[0].headline, 'Civic duty: The Water Rota');
  assert.equal(next.polityChronicle[0].body, choice.outcome);
  assert.equal(next.polityChronicle[0].cycle, 1);
  assert.equal(next.polityChronicle[0].tick, camp.polityTick);
  assert.deepEqual(next.polityChronicle[0].speakers, ['Citizen']);
  assert.equal(
    next.polityChronicle[0].id,
    `civic_1_citizen-water-rota_carry-the-third-bucket_${beforeChronicle.length}`
  );
  assert.deepEqual(next.polityChronicle.slice(1), beforeChronicle);
  assert.deepEqual(camp.polityChronicle, snapshot.polityChronicle);

  // Readable message states the consequence.
  assert.match(result.message, /The Water Rota/);
  assert.match(result.message, /Citizen/);
  assert.ok(result.message.includes(choice.outcome));
  assert.match(result.message, /\+16 XP/);
  assert.match(result.message, /\+6 trust/);

  // Everything outside the five touched fields is preserved.
  assert.equal(next.profile, camp.profile);
  assert.equal(next.nations, camp.nations);
  assert.equal(next.vetting, camp.vetting);
  assert.equal(next.autonomousAgents, camp.autonomousAgents);
  const {
    civicRole: _a,
    dinarii: _b,
    ethicalScore: _c,
    dominance: _d,
    polityChronicle: _e,
    ...restNext
  } = next;
  const {
    civicRole: _f,
    dinarii: _g,
    ethicalScore: _h,
    dominance: _i,
    polityChronicle: _j,
    ...restBefore
  } = camp;
  assert.deepEqual(restNext, restBefore);
}],
  ['every authored choice: perform applies its declared xp/trust/effect deltas to a fresh campaign', () => {
  for (const duty of CIVIC_DUTIES) {
    const roleId = duty.roleId;
    const officeId = OFFICE_FOR_ROLE[roleId];
    for (const choice of duty.choices) {
      const before = roleCampaign(officeId, {
        xp: 180, // rank V so every gate is open
        trust: 50,
        dinarii: 1000,
        ethicalScore: 0,
        dominance: 50,
      });
      const result = performCivicRoleDuty(before, duty.id, choice.id);
      assert.equal(result.ok, true, `${duty.id}/${choice.id} performs`);
      assert.equal(result.xpGained, choice.effects.xp ?? 0, `${duty.id}/${choice.id} xpGained`);
      assert.equal(
        result.trustGained,
        choice.effects.trust ?? 0,
        `${duty.id}/${choice.id} trustGained`
      );
      assert.equal(
        civicRoleXp(result.state),
        180 + (choice.effects.xp ?? 0),
        `${duty.id}/${choice.id} XP added`
      );
      assert.equal(
        civicRoleTrust(result.state),
        50 + (choice.effects.trust ?? 0),
        `${duty.id}/${choice.id} trust added`
      );
      assert.equal(
        result.state.dinarii,
        1000 + (choice.effects.dinarii ?? 0),
        `${duty.id}/${choice.id} dinarii`
      );
      assert.equal(
        result.state.ethicalScore,
        choice.effects.ethicalScore ?? 0,
        `${duty.id}/${choice.id} ethicalScore`
      );
      assert.equal(
        result.state.dominance,
        50 + (choice.effects.dominance ?? 0),
        `${duty.id}/${choice.id} dominance`
      );
      assert.equal(result.state.civicRole?.dutyCycles?.[duty.id], 1);
      assert.deepEqual(result.state.civicRole?.lastResult, {
        dutyId: duty.id,
        choiceId: choice.id,
        label: choice.label,
        text: choice.outcome,
        cycle: 1,
      });
      assert.equal(result.state.polityChronicle[0].headline, `Civic duty: ${duty.title}`);
      assert.equal(result.state.polityChronicle[0].body, choice.outcome);
      assert.equal(result.state.polityChronicle[0].id.startsWith('civic_1_'), true);
    }
  }
}],
  ['once-per-cycle lock: repeat refused with same reference; other duties and the next cycle reopen', () => {
  const start = roleCampaign('civis');
  const first = performCivicRoleDuty(start, 'citizen-water-rota', 'carry-the-third-bucket');
  assert.equal(first.ok, true);
  const afterFirst = first.state;

  // Repeating the same duty in the same cycle — even with the other choice — is refused.
  for (const choiceId of ['carry-the-third-bucket', 'sell-your-turn']) {
    const repeat = performCivicRoleDuty(afterFirst, 'citizen-water-rota', choiceId);
    assert.equal(repeat.ok, false);
    assert.equal(repeat.state, afterFirst, 'failure returns the same state reference');
    assert.equal(repeat.xpGained, 0);
    assert.equal(repeat.trustGained, 0);
    assert.match(repeat.message, /already performed/i);
    assert.match(repeat.message, /cycle/i);
    assert.equal(civicRoleXp(repeat.state), 16);
    assert.equal(civicRoleTrust(repeat.state), 46);
    assert.equal(repeat.state.polityChronicle, afterFirst.polityChronicle);
    assert.deepEqual(repeat.state.civicRole, afterFirst.civicRole);
  }
  // Availability & choice rows explain the same lock with the same wording.
  const avail = civicDutyAvailability(afterFirst, 'citizen-water-rota');
  assert.equal(avail.available, false);
  assert.equal(avail.duty?.id, 'citizen-water-rota');
  assert.match(avail.reason, /already performed/i);
  const rows = civicDutyChoicesAvailable(afterFirst, 'citizen-water-rota');
  assert.equal(rows.length, 2);
  assert.ok(rows.every((row) => !row.affordable && row.reason === avail.reason));
  const view = civicRoleDuties(afterFirst).find((item) => item.duty.id === 'citizen-water-rota');
  assert.ok(view);
  assert.equal(view.completedThisCycle, true);
  assert.equal(view.locked, false, 'completed is not a rank lock');
  assert.equal(view.reason, avail.reason);

  // One duty's lock does not lock another duty of the same role.
  const other = performCivicRoleDuty(afterFirst, 'citizen-tenement-repairs', 'patch-and-pitch');
  assert.equal(other.ok, true);
  assert.equal(civicRoleXp(other.state), 16 + 18);
  assert.equal(civicRoleTrust(other.state), 46 + 7);
  assert.equal(other.state.dinarii, 100 - 3);
  assert.equal(other.state.ethicalScore, 2);
  assert.deepEqual(other.state.civicRole?.dutyCycles, {
    'citizen-water-rota': 1,
    'citizen-tenement-repairs': 1,
  });

  // 34 XP is rank II, so the third (rank-2) duty is now open this same cycle.
  assert.equal(civicRoleRank(civicRoleXp(other.state)), 2);
  assert.equal(civicRoleDuties(other.state)[2].locked, false);
  const third = performCivicRoleDuty(other.state, 'citizen-night-market-lamps', 'relight-the-lanterns');
  assert.equal(third.ok, true);
  assert.equal(civicRoleXp(third.state), 34 + 24);
  assert.equal(civicRoleTrust(third.state), 53 + 8);
  assert.equal(third.state.dinarii, 97 - 4);
  assert.equal(third.state.ethicalScore, 3);
  assert.equal(civicRoleDuties(third.state).every((item) => item.completedThisCycle), true);

  // A different role's duty is unaffected by the citizen's locks this cycle.
  const asVetting: CampaignState = { ...third.state, currentOfficeId: 'vetting_agent' };
  assert.equal(civicDutyAvailability(asVetting, 'vetting-agent-residency-claim').available, true);
  const vetting = performCivicRoleDuty(asVetting, 'vetting-agent-residency-claim', 'verify-the-addresses');
  assert.equal(vetting.ok, true);

  // Next cycle: the same duty reopens, XP adds again, and dutyCycles stamps the new cycle.
  const nextCycle: CampaignState = { ...afterFirst, cycle: 2 };
  assert.equal(civicDutyAvailability(nextCycle, 'citizen-water-rota').available, true);
  // A completed duty from the previous cycle is not "completed this cycle".
  const viewsNext = civicRoleDuties(nextCycle);
  assert.equal(viewsNext[0].completedThisCycle, false);
  assert.equal(viewsNext[0].reason, '');
  const again = performCivicRoleDuty(nextCycle, 'citizen-water-rota', 'sell-your-turn');
  assert.equal(again.ok, true);
  assert.equal(again.state.civicRole?.dutyCycles?.['citizen-water-rota'], 2);
  assert.equal(civicRoleXp(again.state), 16 + 10);
  assert.equal(civicRoleTrust(again.state), 46 - 5);
  assert.equal(again.state.dinarii, 106);
  assert.equal(again.state.ethicalScore, 1);
  assert.equal(again.state.polityChronicle[0].cycle, 2);
  assert.equal(again.state.polityChronicle[0].headline, 'Civic duty: The Water Rota');

  // A stamped cycle in the future is not "this cycle": the check is strict equality.
  const futureLock = makeCampaign({
    currentOfficeId: 'civis',
    cycle: 2,
    civicRole: { xpByRole: {}, trustByRole: {}, dutyCycles: { 'citizen-water-rota': 3 }, lastResult: null },
  });
  assert.equal(civicDutyAvailability(futureLock, 'citizen-water-rota').available, true);
}],
  ['the chronicle entry is prepended newest-first and the list is capped at 24', () => {
  const oldEntry = (index: number): PolityChronicleEntry => ({
    id: `old_${index}`,
    cycle: 1,
    tick: 1,
    speakers: ['Old'],
    kind: 'civic_life',
    headline: `Old headline ${index}`,
    body: `Old body ${index}`,
  });
  const existing = Array.from({ length: 24 }, (_, index) => oldEntry(index));
  const camp: CampaignState = {
    ...roleCampaign('civis'),
    polityChronicle: existing,
  };
  const result = performCivicRoleDuty(camp, 'citizen-water-rota', 'carry-the-third-bucket');
  assert.equal(result.ok, true);
  assert.equal(result.state.polityChronicle.length, 24, 'chronicle stays capped at 24');
  assert.equal(
    result.state.polityChronicle[0].id,
    'civic_1_citizen-water-rota_carry-the-third-bucket_24'
  );
  assert.equal(result.state.polityChronicle[0].headline, 'Civic duty: The Water Rota');
  assert.deepEqual(result.state.polityChronicle.slice(1), existing.slice(0, 23));
  // The input list and its entries are not mutated.
  assert.equal(existing.length, 24);
  assert.equal(existing[0].id, 'old_0');
  assert.equal(camp.polityChronicle, existing);

  // Below the cap, no older entries are dropped.
  const short: PolityChronicleEntry[] = [oldEntry(0), oldEntry(1)];
  const grown = performCivicRoleDuty(
    { ...roleCampaign('civis'), polityChronicle: short },
    'citizen-water-rota',
    'sell-your-turn'
  );
  assert.equal(grown.state.polityChronicle.length, 3);
  assert.deepEqual(grown.state.polityChronicle.slice(1), short);
  assert.equal(grown.state.polityChronicle[0].id.endsWith('_2'), true);
}],
  ['rank-2 duty is locked below rank II and unlocks when XP reaches the rank-II threshold (30 XP)', () => {
  // Thresholds [0, 30, 70, 120, 180]: rank II begins at 30 XP (rank III at 70).
  // Lead confirmed the "70" line in the brief's testing note was a typo.
  const at29 = roleCampaign('civis', { xp: 29 });
  assert.equal(civicRoleRank(29), 1);
  const views29 = civicRoleDuties(at29);
  assert.equal(views29[0].locked, false);
  assert.equal(views29[1].locked, false);
  assert.equal(views29[2].locked, true);
  assert.equal(views29[2].completedThisCycle, false);
  assert.match(views29[2].reason, /rank II/);
  assert.match(views29[2].reason, /\(30 XP\)/);
  assert.match(views29[2].reason, /1 more XP needed/);
  assert.equal(civicDutyAvailability(at29, 'citizen-night-market-lamps').available, false);
  const refused = performCivicRoleDuty(at29, 'citizen-night-market-lamps', 'relight-the-lanterns');
  assert.equal(refused.ok, false);
  assert.equal(refused.state, at29, 'rank-locked refusal returns the same reference');
  assert.equal(refused.xpGained, 0);
  assert.equal(refused.trustGained, 0);
  assert.equal(refused.message, views29[2].reason);
  assert.equal(civicRoleXp(at29), 29);
  assert.equal(civicRoleTrust(at29), 40);
  assert.deepEqual(at29.civicRole, {
    xpByRole: { citizen: 29 },
    trustByRole: {},
    dutyCycles: {},
    lastResult: null,
  });
  const lockedRows = civicDutyChoicesAvailable(at29, 'citizen-night-market-lamps');
  assert.equal(lockedRows.length, 2);
  assert.ok(lockedRows.every((row) => !row.affordable && row.reason === views29[2].reason));

  const at30 = roleCampaign('civis', { xp: 30 });
  assert.equal(civicRoleRank(30), 2);
  const views30 = civicRoleDuties(at30);
  assert.deepEqual(views30.map((view) => view.locked), [false, false, false]);
  assert.equal(views30[2].reason, '');
  assert.equal(civicDutyAvailability(at30, 'citizen-night-market-lamps').available, true);
  assert.ok(civicDutyChoicesAvailable(at30, 'citizen-night-market-lamps').every((row) => row.affordable));
  const ok = performCivicRoleDuty(at30, 'citizen-night-market-lamps', 'relight-the-lanterns');
  assert.equal(ok.ok, true);
  assert.equal(civicRoleXp(ok.state), 54); // 30 + 24
  assert.equal(civicRoleTrust(ok.state), 48); // 40 + 8
  assert.equal(ok.state.dinarii, 96); // 100 - 4
  assert.equal(ok.state.ethicalScore, 1);
  assert.equal(civicRoleRank(54), 2);

  // 70 XP is rank III; the rank-2 duty remains available there.
  assert.equal(civicRoleRank(70), 3);
  assert.equal(civicDutyAvailability(roleCampaign('civis', { xp: 70 }), 'citizen-night-market-lamps').available, true);

  // Rank lock is per duty: rank-1 duties work at 0 XP.
  const fresh = roleCampaign('civis', { xp: 0 });
  assert.equal(civicDutyAvailability(fresh, 'citizen-water-rota').available, true);
  assert.equal(civicDutyAvailability(fresh, 'citizen-tenement-repairs').available, true);
  assert.equal(performCivicRoleDuty(fresh, 'citizen-water-rota', 'carry-the-third-bucket').ok, true);

  // Every role's third duty is gated the same way.
  for (const role of CIVIC_ROLES) {
    const officeId = OFFICE_FOR_ROLE[role.id];
    const low = roleCampaign(officeId, { xp: 29 });
    const high = roleCampaign(officeId, { xp: 30 });
    assert.equal(civicRoleDuties(low)[2].locked, true, `${role.id} third duty locked at 29 XP`);
    assert.equal(
      civicRoleDuties(low)[2].duty.minRank,
      2,
      `${role.id} third duty is a rank-2 duty`
    );
    assert.equal(civicRoleDuties(high)[2].locked, false, `${role.id} third duty unlocked at 30 XP`);
    const wrongChoice = performCivicRoleDuty(
      low,
      role.duties[2].id,
      role.duties[2].choices[0].id
    );
    assert.equal(wrongChoice.ok, false);
    assert.equal(wrongChoice.state, low);
  }
}],
  ['refusals: wrong role, unknown duty/choice, non-string ids and invalid cycles fail safely with a clear message', () => {
  const camp = roleCampaign('civis');

  // Wrong role: valid vetting duty attempted while the current role is Citizen.
  const wrongRole = performCivicRoleDuty(camp, 'vetting-agent-residency-claim', 'verify-the-addresses');
  assert.equal(wrongRole.ok, false);
  assert.equal(wrongRole.state, camp);
  assert.equal(wrongRole.xpGained, 0);
  assert.equal(wrongRole.trustGained, 0);
  assert.match(wrongRole.message, /Vetting Agent/);
  assert.match(wrongRole.message, /Citizen/);
  assert.match(wrongRole.message, /role/);
  const wrongAvail = civicDutyAvailability(camp, 'vetting-agent-residency-claim');
  assert.equal(wrongAvail.available, false);
  assert.equal(wrongAvail.duty?.id, 'vetting-agent-residency-claim');
  assert.equal(wrongAvail.reason, wrongRole.message);
  const wrongRows = civicDutyChoicesAvailable(camp, 'vetting-agent-residency-claim');
  assert.equal(wrongRows.length, 2);
  assert.ok(wrongRows.every((row) => !row.affordable && row.reason === wrongAvail.reason));
  assert.deepEqual(camp.civicRole, EMPTY_CIVIC_ROLE);

  // Unknown / prototype-ish duty ids.
  for (const badDuty of [
    'not-a-duty',
    '',
    'citizen-water-rota ',
    'CITIZEN-WATER-ROTA',
    '__proto__',
    'constructor',
    'toString',
    'hasOwnProperty',
  ]) {
    const bad = performCivicRoleDuty(camp, badDuty, 'carry-the-third-bucket');
    assert.equal(bad.ok, false, `unknown duty refused: ${badDuty}`);
    assert.equal(bad.state, camp);
    assert.equal(bad.xpGained, 0);
    assert.equal(bad.trustGained, 0);
    assert.match(bad.message, /unknown civic duty/i);
    const avail = civicDutyAvailability(camp, badDuty);
    assert.equal(avail.available, false);
    assert.equal(avail.duty, undefined);
    assert.equal(avail.reason, bad.message);
    assert.deepEqual(civicDutyChoicesAvailable(camp, badDuty), []);
  }

  // Unknown / prototype-ish choice ids for a valid, available duty.
  for (const badChoice of [
    'not-a-choice',
    '',
    'carry-the-third-bucket ',
    'Carry-The-Third-Bucket',
    '__proto__',
    'constructor',
    'toString',
    'sell-lantern-oil', // a real choice id, but not of this duty
  ]) {
    const bad = performCivicRoleDuty(camp, 'citizen-water-rota', badChoice);
    assert.equal(bad.ok, false, `unknown choice refused: ${badChoice}`);
    assert.equal(bad.state, camp);
    assert.equal(bad.xpGained, 0);
    assert.equal(bad.trustGained, 0);
    assert.match(bad.message, /unknown choice/i);
    assert.deepEqual(camp.civicRole, EMPTY_CIVIC_ROLE);
    assert.equal(camp.polityChronicle.length, 3);
  }

  // Non-string ids (cast through unknown) never throw.
  const junkIds: unknown[] = [undefined, null, 42, true, {}, ['citizen-water-rota'], Symbol('x')];
  for (const junk of junkIds) {
    const badDuty = performCivicRoleDuty(camp, junk as string, 'carry-the-third-bucket');
    assert.equal(badDuty.ok, false);
    assert.equal(badDuty.state, camp);
    assert.match(badDuty.message, /unknown civic duty/i);
    const badChoice = performCivicRoleDuty(camp, 'citizen-water-rota', junk as string);
    assert.equal(badChoice.ok, false);
    assert.equal(badChoice.state, camp);
    assert.match(badChoice.message, /unknown choice/i);
    assert.equal(civicDutyAvailability(camp, junk as string).available, false);
    assert.deepEqual(civicDutyChoicesAvailable(camp, junk as string), []);
  }

  // Invalid campaign cycles: no throw, no half-applied effects, same reference.
  for (const cycle of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1, 1.5, '1']) {
    const broken: CampaignState = { ...camp, cycle: cycle as number };
    const avail = civicDutyAvailability(broken, 'citizen-water-rota');
    assert.equal(avail.available, false, `cycle ${String(cycle)} unavailable`);
    assert.match(avail.reason, /cycle is invalid/i);
    const bad = performCivicRoleDuty(broken, 'citizen-water-rota', 'carry-the-third-bucket');
    assert.equal(bad.ok, false);
    assert.equal(bad.state, broken);
    assert.equal(bad.message, avail.reason);
    assert.equal(bad.xpGained, 0);
    assert.equal(bad.trustGained, 0);
    assert.deepEqual(broken.civicRole, EMPTY_CIVIC_ROLE);
    assert.equal(broken.polityChronicle.length, 3);
    assert.equal(broken.ethicalScore, 0);
  }
  // cycle 0 is a valid non-negative integer cycle (first duty still usable).
  const zeroCycle: CampaignState = { ...camp, cycle: 0 };
  assert.equal(civicDutyAvailability(zeroCycle, 'citizen-water-rota').available, true);
  const zeroDone = performCivicRoleDuty(zeroCycle, 'citizen-water-rota', 'carry-the-third-bucket');
  assert.equal(zeroDone.ok, true);
  assert.equal(zeroDone.state.civicRole?.dutyCycles?.['citizen-water-rota'], 0);
}],
  ['dinarii affordability: negative-cost choices refuse an overdrawn purse and apply exactly when covered', () => {
  // The Leaking Landing / patch-and-pitch costs 3 DA.
  const poor = roleCampaign('civis', { dinarii: 2 });
  const rows = civicDutyChoicesAvailable(poor, 'citizen-tenement-repairs');
  const patch = rows.find((row) => row.choice.id === 'patch-and-pitch');
  const lend = rows.find((row) => row.choice.id === 'lend-tools-for-credit');
  assert.ok(patch);
  assert.ok(lend);
  assert.equal(patch.affordable, false);
  assert.match(patch.reason, /3 DA/);
  assert.match(patch.reason, /1 DA short/);
  assert.equal(lend.affordable, true);
  assert.equal(lend.reason, '');

  const refused = performCivicRoleDuty(poor, 'citizen-tenement-repairs', 'patch-and-pitch');
  assert.equal(refused.ok, false);
  assert.equal(refused.state, poor, 'unaffordable refusal returns the same state reference');
  assert.equal(refused.message, patch.reason);
  assert.equal(refused.xpGained, 0);
  assert.equal(refused.trustGained, 0);
  assert.deepEqual(poor.civicRole, EMPTY_CIVIC_ROLE);
  assert.equal(poor.dinarii, 2);
  assert.equal(poor.polityChronicle.length, 3);
  // The affordable sibling choice still works with the same purse.
  const lent = performCivicRoleDuty(poor, 'citizen-tenement-repairs', 'lend-tools-for-credit');
  assert.equal(lent.ok, true);
  assert.equal(lent.state.dinarii, 7);
  assert.equal(lent.trustGained, -3);

  // Exact boundary: 3 DA covers a 3 DA cost exactly → 0.
  const exact = roleCampaign('civis', { dinarii: 3 });
  assert.equal(civicDutyChoicesAvailable(exact, 'citizen-tenement-repairs')[0].affordable, true);
  const paid = performCivicRoleDuty(exact, 'citizen-tenement-repairs', 'patch-and-pitch');
  assert.equal(paid.ok, true);
  assert.equal(paid.state.dinarii, 0);
  assert.equal(paid.state.civicRole?.xpByRole?.citizen, 18);
  assert.equal(paid.state.civicRole?.trustByRole?.citizen, 47);
  assert.equal(paid.state.ethicalScore, 1);
  assert.equal(paid.xpGained, 18);
  assert.equal(paid.trustGained, 7);
  // One DA more than the cost leaves 1 DA.
  const enough = roleCampaign('civis', { dinarii: 4 });
  assert.equal(performCivicRoleDuty(enough, 'citizen-tenement-repairs', 'patch-and-pitch').state.dinarii, 1);

  // Negative-cost rank-2 duty with a nearly empty purse (envoy letter costs 3 DA).
  const envoyPoor = roleCampaign('diplomat', { xp: 70, dinarii: 2 });
  const letterRows = civicDutyChoicesAvailable(envoyPoor, 'envoy-scholarly-letter');
  assert.equal(letterRows[0].affordable, false);
  assert.match(letterRows[0].reason, /1 DA short/);
  assert.equal(letterRows[1].affordable, true);
  const letterRefused = performCivicRoleDuty(envoyPoor, 'envoy-scholarly-letter', 'answer-with-a-fair-exchange');
  assert.equal(letterRefused.ok, false);
  assert.equal(letterRefused.state, envoyPoor);
  assert.equal(civicRoleXp(letterRefused.state), 70);
  assert.equal(letterRefused.state.dinarii, 2);

  // Positive dinarii effects add; dinarii always floors at 0 even from a corrupt negative value.
  const corrupt = roleCampaign('civis', { dinarii: -12 });
  const sell = performCivicRoleDuty(corrupt, 'citizen-water-rota', 'sell-your-turn');
  assert.equal(sell.ok, true);
  assert.equal(sell.state.dinarii, 0); // Math.max(0, -12 + 6)
  const zero = roleCampaign('civis', { dinarii: 0 });
  assert.equal(performCivicRoleDuty(zero, 'citizen-water-rota', 'sell-your-turn').state.dinarii, 6);
  // A choice with no dinarii effect still floors a corrupt negative purse at 0.
  const noDelta = roleCampaign('civis', { dinarii: -5 });
  const free = performCivicRoleDuty(noDelta, 'citizen-water-rota', 'carry-the-third-bucket');
  assert.equal(free.ok, true);
  assert.equal(free.state.dinarii, 0);
  // A corrupt NaN purse is read as 0 for both affordability and results.
  const nanPurse = roleCampaign('civis', { dinarii: Number.NaN });
  assert.equal(
    civicDutyChoicesAvailable(nanPurse, 'citizen-tenement-repairs')[0].affordable,
    false
  );
  const nanFixed = performCivicRoleDuty(nanPurse, 'citizen-water-rota', 'sell-your-turn');
  assert.equal(nanFixed.ok, true);
  assert.equal(nanFixed.state.dinarii, 6);
}],
  ['clamping: ethicalScore [-100,100], dominance [0,100], trust [0,100], XP [0,999999]', () => {
  // Envoy rank-2 fair exchange: +26 XP, +8 trust, -3 DA, +2 ethical.
  const envoy = roleCampaign('diplomat', {
    xp: 70,
    dinarii: 10,
    ethicalScore: 99,
    dominance: 99,
    trust: 96,
  });
  assert.equal(civicDutyChoicesAvailable(envoy, 'envoy-scholarly-letter')[0].affordable, true);
  const fair = performCivicRoleDuty(envoy, 'envoy-scholarly-letter', 'answer-with-a-fair-exchange');
  assert.equal(fair.ok, true);
  assert.equal(fair.xpGained, 26);
  assert.equal(fair.trustGained, 8);
  assert.equal(fair.state.dinarii, 9); // 10 - 3 + 2 Neighbourly Dividend (trust 96 >= 60, trust-earning choice)
  assert.equal(fair.state.ethicalScore, 100); // 99 + 2 clamped
  assert.equal(fair.state.dominance, 99); // untouched
  assert.equal(civicRoleTrust(fair.state), 100); // 96 + 8 clamped
  assert.equal(civicRoleXp(fair.state), 96); // 70 + 26
  assert.equal(civicRoleRank(civicRoleXp(fair.state)), 3);
  assert.equal(fair.xpGained, 26, 'xpGained reports the nominal effect, not the clamp');

  // Warden harsh choice: +11 XP, -5 trust, +2 dominance, -2 ethical.
  const warden = roleCampaign('executioner', { trust: 3, ethicalScore: 0, dominance: 98 });
  const harsh = performCivicRoleDuty(warden, 'warden-holding-room', 'firm-word-then-extra-hour');
  assert.equal(harsh.ok, true);
  assert.equal(harsh.trustGained, -5);
  assert.equal(civicRoleTrust(harsh.state), 0); // 3 - 5 clamped
  assert.equal(harsh.state.dominance, 100); // 98 + 2 clamped
  assert.equal(harsh.state.ethicalScore, -2); // 0 - 2
  assert.equal(civicRoleXp(harsh.state), 11);

  // Archivist rank-2 flattering-letters choice: +16 XP, -7 trust, +9 DA, -3 ethical.
  const archivist = roleCampaign('archivist', {
    xp: 70,
    ethicalScore: -99,
    trust: 10,
    dinarii: 0,
  });
  const flatter = performCivicRoleDuty(
    archivist,
    'archivist-citizens-letters',
    'certify-the-flattering-ones'
  );
  assert.equal(flatter.ok, true);
  assert.equal(flatter.state.ethicalScore, -100); // -99 - 3 clamped
  assert.equal(flatter.state.dinarii, 9);
  assert.equal(civicRoleTrust(flatter.state), 3); // 10 - 7
  assert.equal(flatter.xpGained, 16);
  assert.equal(flatter.trustGained, -7);

  // Positive ethical clamp: Warden gentle choice (+1 ethical, +7 trust) at the ceiling.
  const kind = roleCampaign('executioner', { ethicalScore: 100, trust: 99 });
  const gentle = performCivicRoleDuty(kind, 'warden-holding-room', 'bring-water-and-wait');
  assert.equal(gentle.state.ethicalScore, 100);
  assert.equal(civicRoleTrust(gentle.state), 100);

  // Negative ethical clamp from a low positive score (0 - 2 → -2) and at the floor.
  const lowEthical = roleCampaign('executioner', { ethicalScore: -99 });
  const lowHarsh = performCivicRoleDuty(
    lowEthical,
    'warden-holding-room',
    'firm-word-then-extra-hour'
  );
  assert.equal(lowHarsh.state.ethicalScore, -100);

  // Trust clamp on the positive side and no negative trust (missing = 40 → 40 + 7).
  const freshWarden = roleCampaign('executioner');
  assert.equal(
    civicRoleTrust(performCivicRoleDuty(freshWarden, 'warden-holding-room', 'bring-water-and-wait').state),
    47
  );

  // XP cap at 999999, with the nominal gain still reported.
  const nearCap = roleCampaign('civis', { xp: 999990 });
  const capped = performCivicRoleDuty(nearCap, 'citizen-water-rota', 'carry-the-third-bucket');
  assert.equal(capped.ok, true);
  assert.equal(capped.xpGained, 16);
  assert.equal(civicRoleXp(capped.state), 999999);

  // Corrupt negative XP is floored to 0 before the gain is added.
  const negativeXp = roleCampaign('civis', { xp: -40 });
  const recovered = performCivicRoleDuty(negativeXp, 'citizen-water-rota', 'carry-the-third-bucket');
  assert.equal(civicRoleXp(recovered.state), 16);

  // Corrupt negative dominance is floored to 0 even when the choice has no dominance delta.
  const negativeDom = roleCampaign('civis', { dominance: -5 });
  const fixedDom = performCivicRoleDuty(negativeDom, 'citizen-water-rota', 'carry-the-third-bucket');
  assert.equal(fixedDom.state.dominance, 0);
  // Dominance gain adds normally.
  const rota = roleCampaign('executioner', { dominance: 40 });
  const assigned = performCivicRoleDuty(rota, 'warden-night-watch-rota', 'assign-both-to-the-rota');
  assert.equal(assigned.state.dominance, 42);
  assert.equal(assigned.xpGained, 10);
  assert.equal(assigned.trustGained, -4);
}],
  ['normalizeCivicRoleState returns a fresh sane empty state for missing or non-object junk', () => {
  for (const junk of [
    undefined,
    null,
    0,
    1,
    'garbage',
    true,
    [],
    [1, 2],
    () => undefined,
    Symbol('x'),
  ]) {
    const got = normalizeCivicRoleState(junk);
    assert.deepEqual(got, EMPTY_CIVIC_ROLE, `junk ${String(junk)} → empty state`);
    assert.equal(typeof got.xpByRole, 'object');
    assert.equal(typeof got.trustByRole, 'object');
    assert.equal(typeof got.dutyCycles, 'object');
    assert.equal(got.lastResult, null);
  }
  const a = normalizeCivicRoleState(undefined);
  const b = normalizeCivicRoleState(undefined);
  assert.notEqual(a, b);
  assert.notEqual(a.xpByRole, b.xpByRole);
  assert.notEqual(a.trustByRole, b.trustByRole);
  assert.notEqual(a.dutyCycles, b.dutyCycles);

  const initial = createInitialCivicRoleState();
  assert.deepEqual(initial, EMPTY_CIVIC_ROLE);
  assert.notEqual(initial, createInitialCivicRoleState());
  assert.deepEqual(normalizeCivicRoleState(initial), initial);
  // A normalized state is always defined with all four keys.
  assert.deepEqual(Object.keys(initial).sort(), ['dutyCycles', 'lastResult', 'trustByRole', 'xpByRole']);
}],
  ['normalizeCivicRoleState keeps only known role ids and duty ids, clamps xp/trust and repairs cycles', () => {
  const rawXp = JSON.parse(
    '{"citizen": 12, "envoy": 9999999, "warden": -5, "legifer": "30", "steward": null, "bogus_role": 77, "__proto__": 500, "constructor": 9}'
  );
  const rawTrust = JSON.parse(
    '{"citizen": 105, "envoy": -7, "warden": 64.5, "legifer": null, "bogus_role": 50, "__proto__": 99}'
  );
  const rawCycles = JSON.parse(
    '{"citizen-water-rota": 3, "envoy-market-truce": 0, "bogus-duty": 2, "citizen-tenement-repairs": -1, "citizen-night-market-lamps": 1.5, "archivist-damaged-roll": "4", "steward-granary-release": null, "__proto__": 7}'
  );
  const got = normalizeCivicRoleState({
    xpByRole: rawXp,
    trustByRole: rawTrust,
    dutyCycles: rawCycles,
    lastResult: null,
    extraUnknown: 'dropped from the state shape',
  });
  assert.deepEqual(got, {
    xpByRole: { citizen: 12, envoy: 999999, warden: 0 },
    trustByRole: { citizen: 100, envoy: 0, warden: 64.5 },
    dutyCycles: { 'citizen-water-rota': 3, 'envoy-market-truce': 0 },
    lastResult: null,
  });
  assert.deepEqual(Object.keys(got).sort(), ['dutyCycles', 'lastResult', 'trustByRole', 'xpByRole']);
  assert.deepEqual(Object.keys(got.xpByRole ?? {}).sort(), ['citizen', 'envoy', 'warden']);
  assert.deepEqual(Object.keys(got.trustByRole ?? {}).sort(), ['citizen', 'envoy', 'warden']);
  assert.deepEqual(Object.keys(got.dutyCycles ?? {}).sort(), ['citizen-water-rota', 'envoy-market-truce']);
  assert.equal(Object.prototype.hasOwnProperty.call(got.xpByRole, 'bogus_role'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(got.dutyCycles, 'bogus-duty'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(got.xpByRole, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(got.dutyCycles, '__proto__'), false);
  // Idempotent: normalizing a normalized state changes nothing.
  assert.deepEqual(normalizeCivicRoleState(got), got);

  // Non-finite values are dropped (so the safe defaults apply), not clamped to a bogus number.
  const nonFinite = normalizeCivicRoleState({
    xpByRole: { citizen: Number.POSITIVE_INFINITY, envoy: Number.NaN, warden: 25 },
    trustByRole: { citizen: Number.NaN, envoy: Number.POSITIVE_INFINITY, warden: 50 },
    dutyCycles: {
      'citizen-water-rota': Number.POSITIVE_INFINITY,
      'citizen-tenement-repairs': Number.NaN,
    },
  });
  assert.deepEqual(nonFinite, {
    xpByRole: { warden: 25 },
    trustByRole: { warden: 50 },
    dutyCycles: {},
    lastResult: null,
  });
  // After repair the missing citizen XP/trust read as the defaults 0/40.
  const nonFiniteCampaign = makeCampaign({ currentOfficeId: 'civis', civicRole: nonFinite });
  assert.equal(civicRoleXp(nonFiniteCampaign), 0);
  assert.equal(civicRoleTrust(nonFiniteCampaign), 40);

  // Missing maps → empty maps; malformed map shapes are ignored.
  assert.deepEqual(normalizeCivicRoleState({ xpByRole: { citizen: 5 } }), {
    xpByRole: { citizen: 5 },
    trustByRole: {},
    dutyCycles: {},
    lastResult: null,
  });
  assert.deepEqual(
    normalizeCivicRoleState({
      xpByRole: [50],
      trustByRole: 'high',
      dutyCycles: ['citizen-water-rota'],
    }),
    EMPTY_CIVIC_ROLE
  );
  // Inherited (non-own) fields are not trusted.
  const inherited = Object.create({
    xpByRole: { citizen: 50 },
    trustByRole: { citizen: 90 },
    dutyCycles: { 'citizen-water-rota': 1 },
  });
  assert.deepEqual(normalizeCivicRoleState(inherited), EMPTY_CIVIC_ROLE);
  // Only own role keys count, even if the map has a polluted prototype.
  const polluted = JSON.parse('{"__proto__": {"citizen": 50}, "warden": 10}');
  assert.deepEqual(normalizeCivicRoleState({ xpByRole: polluted }).xpByRole, { warden: 10 });
}],
  ['normalizeCivicRoleState validates lastResult against known duties/choices and drops mismatches', () => {
  const choice = getCivicDuty('citizen-water-rota')?.choices[1];
  assert.ok(choice);
  const valid = {
    dutyId: 'citizen-water-rota',
    choiceId: choice.id,
    label: choice.label,
    text: choice.outcome,
    cycle: 2,
  };
  assert.deepEqual(normalizeCivicRoleState({ lastResult: valid }).lastResult, valid);

  const invalidCases: unknown[] = [
    null,
    [],
    'text',
    42,
    {},
    { ...valid, dutyId: 'nope' },
    { ...valid, dutyId: '__proto__' },
    { ...valid, choiceId: 'not-a-choice' },
    { ...valid, choiceId: 'restore-from-the-duplicate' }, // real choice id, wrong duty
    { ...valid, choiceId: 'accept-the-purse' }, // real choice id, wrong duty
    { ...valid, label: '' },
    { ...valid, label: 12 },
    { ...valid, label: undefined },
    { ...valid, text: '' },
    { ...valid, text: null },
    { ...valid, cycle: -1 },
    { ...valid, cycle: 1.5 },
    { ...valid, cycle: Number.NaN },
    { ...valid, cycle: Number.POSITIVE_INFINITY },
    { ...valid, cycle: '2' },
    {
      dutyId: 'citizen-water-rota',
      choiceId: choice.id,
      label: choice.label,
      text: choice.outcome,
    }, // missing cycle
  ];
  for (const bad of invalidCases) {
    assert.equal(
      normalizeCivicRoleState({ lastResult: bad }).lastResult,
      null,
      `drops invalid lastResult: ${JSON.stringify(bad)}`
    );
  }
  // Choice `cycle: 0` and long-ish authored text are fine.
  assert.deepEqual(normalizeCivicRoleState({ lastResult: { ...valid, cycle: 0 } }).lastResult, {
    ...valid,
    cycle: 0,
  });

  // Junk sibling fields never take down a valid lastResult.
  const combined = normalizeCivicRoleState({
    xpByRole: { citizen: 'junk' },
    trustByRole: null,
    dutyCycles: 'forever',
    lastResult: valid,
  });
  assert.deepEqual(combined.lastResult, valid);
  assert.deepEqual(combined.xpByRole, {});
  assert.deepEqual(combined.trustByRole, {});
  assert.deepEqual(combined.dutyCycles, {});
  assert.deepEqual(normalizeCivicRoleState(combined), combined);
}],
  ['normalizeCivicRoleState never throws, even on adversarial getters/proxies', () => {
  const throwing = {
    get xpByRole(): unknown {
      throw new Error('boom');
    },
    trustByRole: { citizen: 55 },
  };
  assert.deepEqual(normalizeCivicRoleState(throwing), EMPTY_CIVIC_ROLE);
  const revocable = Proxy.revocable({ xpByRole: { citizen: 10 } }, {});
  revocable.revoke();
  assert.deepEqual(normalizeCivicRoleState(revocable.proxy), EMPTY_CIVIC_ROLE);
  const throwingProxy = new Proxy(
    {},
    {
      get() {
        throw new Error('get trap');
      },
      ownKeys() {
        throw new Error('ownKeys trap');
      },
    }
  );
  assert.deepEqual(normalizeCivicRoleState(throwingProxy), EMPTY_CIVIC_ROLE);

  // Circular references are tolerated (no JSON.stringify inside the normalizer).
  const circular: Record<string, unknown> = { xpByRole: { citizen: 7 } };
  circular.self = circular;
  assert.deepEqual(normalizeCivicRoleState(circular), {
    xpByRole: { citizen: 7 },
    trustByRole: {},
    dutyCycles: {},
    lastResult: null,
  });
}],
  ['createInitialCampaign initializes civicRole; perform → JSON round-trip → normalizeCampaign preserves standing and locks', () => {
  const fresh = createInitialCampaign(PROFILE);
  assert.deepEqual(fresh.civicRole, createInitialCivicRoleState());
  assert.equal(civicRoleXp(fresh), 0);
  assert.equal(civicRoleTrust(fresh), 40);
  assert.equal(currentCivicRole(fresh).id, 'citizen');
  assert.equal(civicDutyAvailability(fresh, 'citizen-water-rota').available, true);
  // Legacy saves that predate the field are also immediately eligible.
  const legacyFresh: CampaignState = { ...fresh };
  delete (legacyFresh as Partial<CampaignState>).civicRole;
  assert.equal(civicDutyAvailability(legacyFresh, 'citizen-water-rota').available, true);
  assert.equal(civicRoleXp(legacyFresh), 0);
  assert.equal(civicRoleTrust(legacyFresh), 40);
  assert.equal(civicRoleProgress(legacyFresh).rank, 1);

  // Play one duty, then round-trip through JSON + the save normalizer.
  const played = performCivicRoleDuty(
    { ...fresh, dinarii: 100 },
    'citizen-water-rota',
    'carry-the-third-bucket'
  );
  assert.equal(played.ok, true);
  assert.equal(played.state.dinarii, 100);
  // `createInitialCampaign` seeds ethicalScore from the moral compass; the
  // duty adds its +1 on top of whatever the profile started with.
  const expectedEthical = Math.min(100, Math.max(-100, fresh.ethicalScore + 1));
  assert.equal(played.state.ethicalScore, expectedEthical);
  const roundTripped = normalizeCampaign(
    JSON.parse(JSON.stringify(played.state)) as CampaignState
  );
  assert.deepEqual(roundTripped.civicRole, played.state.civicRole);
  assert.equal(civicRoleXp(roundTripped), 16);
  assert.equal(civicRoleTrust(roundTripped), 46);
  assert.equal(civicRoleRank(civicRoleXp(roundTripped)), 1);
  const locked = civicDutyAvailability(roundTripped, 'citizen-water-rota');
  assert.equal(locked.available, false);
  assert.match(locked.reason, /already performed/i);
  assert.equal(civicDutyAvailability(roundTripped, 'citizen-tenement-repairs').available, true);
  assert.equal(roundTripped.dinarii, 100);
  assert.equal(roundTripped.ethicalScore, expectedEthical);
  assert.deepEqual(roundTripped.civicRole?.lastResult, played.state.civicRole?.lastResult);
  assert.deepEqual(roundTripped.polityChronicle, played.state.polityChronicle);
  // The normalized copy is fully usable for the next duty in the same cycle.
  const next = performCivicRoleDuty(roundTripped, 'citizen-tenement-repairs', 'lend-tools-for-credit');
  assert.equal(next.ok, true);
  assert.equal(civicRoleXp(next.state), 26);
  assert.equal(civicRoleTrust(next.state), 43);
  assert.equal(next.state.dinarii, 105);
  // And normalizing again keeps the nextResult / dutyCycles.
  const again = normalizeCampaign(JSON.parse(JSON.stringify(next.state)) as CampaignState);
  assert.deepEqual(again.civicRole, next.state.civicRole);

  // Static normalizeCivicRoleState round-trips an engine-produced record.
  assert.deepEqual(normalizeCivicRoleState(played.state.civicRole), played.state.civicRole);

  // Legacy save missing the field → the normalizer backfills an empty usable state.
  const legacy = JSON.parse(JSON.stringify(fresh)) as CampaignState;
  delete legacy.civicRole;
  const repaired = normalizeCampaign(legacy);
  assert.deepEqual(repaired.civicRole, createInitialCivicRoleState());
  assert.equal(civicDutyAvailability(repaired, 'citizen-water-rota').available, true);
  assert.equal(civicRoleXp(repaired), 0);
  assert.equal(civicRoleTrust(repaired), 40);
  assert.equal(civicRoleProgress(repaired).rank, 1);
  assert.equal(repaired.cycle, fresh.cycle);
  assert.equal(repaired.profile.name, fresh.profile.name);

  // Corrupt civicRole → empty safe state; the rest of the campaign stays intact.
  const corrupt = JSON.parse(JSON.stringify(fresh)) as CampaignState;
  (corrupt as unknown as { civicRole: unknown }).civicRole = {
    xpByRole: { citizen: 'lots' },
    trustByRole: null,
    dutyCycles: 'forever',
    lastResult: 7,
  };
  const sanitized = normalizeCampaign(corrupt);
  assert.deepEqual(sanitized.civicRole, createInitialCivicRoleState());
  assert.equal(sanitized.profile.name, fresh.profile.name);
  assert.equal(sanitized.cycle, fresh.cycle);
  assert.equal(sanitized.currentOfficeId, fresh.currentOfficeId);
  assert.equal(sanitized.dinarii, fresh.dinarii);
  assert.equal(civicDutyAvailability(sanitized, 'citizen-water-rota').available, true);
}],
  ['engine source stays pure: no React/Three/DOM imports, no randomness, no wall-clock reads', () => {
  const source = readFileSync(new URL('./civicRoleEngine.ts', import.meta.url), 'utf8');
  assert.equal(source.length > 10000, true, 'read the real engine source');
  assert.equal(
    /\bfrom\s+['"](?:react|react-dom|three)(?:\/[^'"]*)?['"]/.test(source),
    false,
    'no React/Three import'
  );
  assert.equal(
    /\b(?:document|window|localStorage|sessionStorage|navigator|fetch)\s*\./.test(source),
    false,
    'no DOM/browser globals'
  );
  assert.equal(/\bMath\.random\s*\(/.test(source), false, 'no randomness');
  assert.equal(/\bDate\.now\s*\(|\bnew\s+Date\s*\(/.test(source), false, 'no wall-clock reads');
  assert.equal(/\brequire\s*\(/.test(source), false, 'no CommonJS require');
}],
  ['civicTrustDividend helper: threshold and positive-trust gate', () => {
  const at60 = roleCampaign('civis', { trust: 60 });
  assert.equal(civicTrustDividend(at60, 'citizen', 1), 2);
  assert.equal(civicTrustDividend(at60, 'citizen', 0), 0);
  assert.equal(civicTrustDividend(at60, 'citizen', -3), 0);
  const at5999 = roleCampaign('civis', { trust: 59.99 });
  assert.equal(civicTrustDividend(at5999, 'citizen', 6), 0);
  const atDefault = roleCampaign('civis');
  assert.equal(civicTrustDividend(atDefault, 'citizen', 6), 0);
}],
  ['performCivicRoleDuty pays the dividend at trust 60 and not below, message included', () => {
  const camp = roleCampaign('civis', { trust: 60 });
  const res = performCivicRoleDuty(camp, 'citizen-water-rota', 'carry-the-third-bucket');
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 102);
  assert.match(res.message, /\+2 DA/);
  assert.deepEqual(res.state.civicRole?.trustByRole, { citizen: 66 });
  const below = roleCampaign('civis', { trust: 59 });
  const resBelow = performCivicRoleDuty(below, 'citizen-water-rota', 'carry-the-third-bucket');
  assert.equal(resBelow.ok, true);
  assert.equal(resBelow.state.dinarii, 100);
}],
  ['Neighbourly Dividend across all seven roles: trust-earning choices pay authored+2 at trust 60, negative/zero choices never do', () => {
  const offices: DoctrinalOfficeId[] = [
    'civis',
    'vetting_agent',
    'legifer',
    'archivist',
    'diplomat',
    'executioner',
    'debt_collector',
  ];
  let paid = 0;
  for (const officeId of offices) {
    const role = getCivicRole(civicRoleForOffice(officeId));
    for (const duty of role.duties) {
      for (const choice of duty.choices) {
        const trustDelta = choice.effects?.trust ?? 0;
        const authored = choice.effects?.dinarii ?? 0;
        const camp = roleCampaign(officeId, { trust: 60, xp: 180 });
        const res = performCivicRoleDuty(camp, duty.id, choice.id);
        if (!res.ok) continue; // nominal affordability and availability still rule
        const expected = Math.max(0, 100 + authored + (trustDelta > 0 ? 2 : 0));
        assert.equal(res.state.dinarii, expected, `${duty.id}/${choice.id}`);
        if (trustDelta > 0) {
          paid += 1;
          const poor = roleCampaign(officeId, { trust: 59, xp: 180 });
          const resPoor = performCivicRoleDuty(poor, duty.id, choice.id);
          if (resPoor.ok) {
            assert.equal(
              resPoor.state.dinarii,
              Math.max(0, 100 + authored),
              `${duty.id}/${choice.id} below threshold`
            );
          }
        }
      }
    }
  }
  assert.ok(paid >= 7, 'every role has at least one trust-earning choice');
}],
  ['W2-PK-03: CivicRolePanel discloses the dividend on exactly the eligible choices', () => {
  const panel = readFileSync(new URL('../components/CivicRolePanel.tsx', import.meta.url), 'utf8');
  assert.match(panel, /civicTrustDividend,/);
  assert.match(panel, /data-testid=\{`civic-trust-dividend-\$\{choice\.id\}`\}/);
}],
];



// ---------------------------------------------------------------------------
// 2. Rank thresholds, labels, finite safety
// ---------------------------------------------------------------------------



// ---------------------------------------------------------------------------
// 3. Role switching & duty lists
// ---------------------------------------------------------------------------



// ---------------------------------------------------------------------------
// 4. performCivicRoleDuty — success path, locks, effects, purity
// ---------------------------------------------------------------------------







// ---------------------------------------------------------------------------
// 5. Choice affordability, clamping and floors
// ---------------------------------------------------------------------------



// ---------------------------------------------------------------------------
// 6. normalizer
// ---------------------------------------------------------------------------





// ---------------------------------------------------------------------------
// 7. Integration with the campaign/save lifecycle
// ---------------------------------------------------------------------------



// ---------------------------------------------------------------------------
// W2-PK-03 Neighbourly Dividend — trust >= 60 pays +2 DA on trust-earning choices
// ---------------------------------------------------------------------------




test('civicRoleEngine.test.ts — 25 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'civicRoleEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
