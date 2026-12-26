// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildWitnessBeat,
  WITNESS_CANCEL_LABEL,
  WITNESS_METHODS,
  WITNESS_METHOD_SPECS,
  witnessFaceLine,
  witnessGoreAllowed,
  witnessMethodSpec,
  witnessRoster,
  witnessWitnessLine,
} from './schoolWitness';
import type {
  WitnessBeat,
  WitnessBystander,
  WitnessDeedInput,
  WitnessMethod,
  WitnessOutcomeKind,
  WitnessSchool,
} from './schoolWitness';

const YARD_WITNESSES: readonly WitnessBystander[] = [
  { id: 'madchen_yard', name: 'the yard', role: 'the girls at drill' },
  { id: 'heir_alia', name: 'Alia Vex', role: 'her sister at drill' },
];

const GANG_WITNESSES: readonly WitnessBystander[] = [
  { id: 'heir_brutus', name: 'Brutus Vex', role: 'gang brother' },
  { id: 'family_psychiatrist', name: 'Dr. Cassius', role: 'the family psychiatrist' },
];

const MADS = 'Lyra Vex';
const JUNGS = 'Quintus Vex';
const MAD_FACE = 'Livia Vex';
const JUNG_FACE = 'Lucius the Fuller';
const MAD_PLACE = 'the Mädchen yard';
const JUNG_PLACE = 'the Forum';

function deedFor(
  school: WitnessSchool,
  method: WitnessMethod,
  extra: Partial<WitnessDeedInput> = {}
): WitnessDeedInput {
  return {
    school,
    method,
    actorName: school === 'madchen' ? MADS : JUNGS,
    target:
      school === 'madchen'
        ? { id: 'spouse', name: MAD_FACE, relation: 'the consort' }
        : { id: 'agent_1', name: JUNG_FACE, relation: 'a citizen of the forum' },
    witnesses: school === 'madchen' ? YARD_WITNESSES : GANG_WITNESSES,
    place: school === 'madchen' ? MAD_PLACE : JUNG_PLACE,
    ...extra,
  };
}

function beatFor(
  school: WitnessSchool,
  method: WitnessMethod,
  extra: Partial<WitnessDeedInput> = {}
): WitnessBeat {
  const beat = buildWitnessBeat(deedFor(school, method, extra));
  if (!beat) throw new Error('expected a witness beat for ' + school + '/' + method);
  return beat;
}

const GORE_WORDS = /\b(?:blood\w*|bleed\w*|wound\w*|dismember\w*|decapitat\w*|stabs?|stabbed|knife|knives|blade\w*|gore)\b/i;
const PLACEHOLDER = /\{[a-z]+\}/;
const ALL_KINDS: readonly WitnessOutcomeKind[] = [
  'mockery',
  'killing',
  'ruin',
  'captivity',
  'subversion',
  'confession',
  'transformation',
  'social_ruin',
];

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  [
    'every school owns its method vocabulary and every row is complete',
    () => {
      assert.deepEqual(
        [...WITNESS_METHODS.madchen].sort(),
        [
          'arson',
          'assassinate',
          'assassination',
          'bombing',
          'execution',
          'garrison_turn',
          'humiliate',
          'kidnapping',
          'sabotage',
          'spectacle_execution',
        ]
      );
      assert.deepEqual(
        [...WITNESS_METHODS.jungen].sort(),
        [
          'destroy_character',
          'extort',
          'hire_actors',
          'interrogation',
          'intimidate',
          'splicing',
          'talk',
          'torture',
          'zersetzung',
        ]
      );
      const all = [...WITNESS_METHODS.madchen, ...WITNESS_METHODS.jungen];
      assert.equal(new Set(all).size, all.length, 'the schools must not share a method word');
      assert.equal(WITNESS_METHOD_SPECS.length, all.length);
      for (const spec of WITNESS_METHOD_SPECS) {
        for (const key of ['label', 'reading', 'outcomeLine', 'failLine', 'aftermathLine', 'failAftermathLine', 'confirm'] as const) {
          assert.ok(spec[key].trim().length > 0, spec.school + '/' + spec.method + ' has an empty ' + key);
        }
        assert.notEqual(spec.outcomeLine, spec.failLine, spec.method);
        assert.notEqual(spec.aftermathLine, spec.failAftermathLine, spec.method);
        assert.ok(ALL_KINDS.includes(spec.outcome), spec.method + ' has an unknown outcome kind');
        assert.equal(witnessMethodSpec(spec.school, spec.method), spec);
      }
      assert.equal(witnessMethodSpec('madchen', 'torture'), null, 'the other school must not lend its method');
      assert.equal(witnessMethodSpec('jungen', 'humiliate'), null);
      assert.equal(witnessMethodSpec('madchen', 'not-a-method' as unknown as WitnessMethod), null);
      assert.equal(witnessMethodSpec('madchen', 'humiliate')?.label, 'Humiliate');
      assert.equal(witnessMethodSpec('jungen', 'destroy_character')?.label, 'Destroy Character');
    },
  ],
  [
    'the pre-commitment names the actor, the face and the witnesses before anything is written',
    () => {
      const beat = beatFor('madchen', 'humiliate');
      assert.equal(beat.label, 'Humiliate');
      assert.equal(beat.preCommitment.title, 'Humiliate — ' + MAD_FACE);
      assert.match(beat.preCommitment.kicker, /watching/i);
      const body = beat.preCommitment.body;
      assert.ok(body.includes(MADS), 'the actor is named');
      assert.ok(body.includes(MAD_FACE), 'the face is named');
      assert.ok(body.includes('the consort'), 'the relation is named');
      assert.ok(body.includes('the yard (the girls at drill)'), 'the crowd is named');
      assert.ok(body.includes('Alia Vex (her sister at drill)'), 'the second witness is named');
      assert.match(body, /confirm/i);
      assert.match(body, /nothing is written/i);
      assert.ok(beat.preCommitment.confirmLabel.length > 0);
      assert.notEqual(beat.preCommitment.confirmLabel, beat.preCommitment.cancelLabel);
      assert.equal(beat.preCommitment.cancelLabel, WITNESS_CANCEL_LABEL);
      assert.deepEqual(beat.witnesses, [
        'the yard (the girls at drill)',
        'Alia Vex (her sister at drill)',
      ]);
      assert.equal(beat.witnessLine, beat.witnesses.join(', '));
      assert.ok(body.includes(beat.witnessLine));
      assert.equal(beat.face.id, 'spouse');
      assert.equal(beat.face.name, MAD_FACE);
      assert.equal(beat.face.relation, 'the consort');
    },
  ],
  [
    'a beat with no named face, no actor, no place or no audience is null',
    () => {
      assert.equal(
        buildWitnessBeat(deedFor('madchen', 'humiliate', { target: { id: 'spouse', name: '   ', relation: 'the consort' } })),
        null
      );
      assert.equal(
        buildWitnessBeat(deedFor('madchen', 'humiliate', { target: { id: '  ', name: MAD_FACE } })),
        null
      );
      assert.equal(buildWitnessBeat(deedFor('madchen', 'humiliate', { witnesses: [] })), null);
      assert.equal(
        buildWitnessBeat(
          deedFor('madchen', 'humiliate', {
            witnesses: [
              { name: '   ', role: 'the girls at drill' },
              { id: 'quiet', name: '', role: '' },
            ],
          })
        ),
        null
      );
      assert.equal(buildWitnessBeat(deedFor('madchen', 'humiliate', { actorName: '   ' })), null);
      assert.equal(buildWitnessBeat(deedFor('madchen', 'humiliate', { place: '   ' })), null);
      assert.equal(buildWitnessBeat(deedFor('madchen', 'humiliate', { school: 'jungen' })), null);
      assert.equal(beatFor('madchen', 'humiliate').success, true, 'success defaults to true');
      const failed = beatFor('madchen', 'humiliate', { success: false });
      assert.equal(failed.success, false);
      assert.equal(failed.preCommitment.title, beatFor('madchen', 'humiliate').preCommitment.title);
    },
  ],
  [
    'the outcome kind follows the method, not one bloodlust ladder for every deed',
    () => {
      const table: Array<[WitnessSchool, WitnessMethod, WitnessOutcomeKind]> = [
        ['madchen', 'humiliate', 'mockery'],
        ['madchen', 'assassinate', 'killing'],
        ['madchen', 'execution', 'killing'],
        ['madchen', 'sabotage', 'ruin'],
        ['madchen', 'bombing', 'ruin'],
        ['madchen', 'assassination', 'killing'],
        ['madchen', 'kidnapping', 'captivity'],
        ['madchen', 'arson', 'ruin'],
        ['madchen', 'garrison_turn', 'subversion'],
        ['madchen', 'spectacle_execution', 'killing'],
        ['jungen', 'zersetzung', 'subversion'],
        ['jungen', 'torture', 'killing'],
        ['jungen', 'interrogation', 'confession'],
        ['jungen', 'splicing', 'transformation'],
        ['jungen', 'talk', 'social_ruin'],
        ['jungen', 'extort', 'social_ruin'],
        ['jungen', 'intimidate', 'social_ruin'],
        ['jungen', 'hire_actors', 'social_ruin'],
        ['jungen', 'destroy_character', 'social_ruin'],
      ];
      for (const [school, method, outcome] of table) {
        assert.equal(beatFor(school, method).outcome, outcome, school + '/' + method);
      }
      assert.notEqual(beatFor('madchen', 'humiliate').outcomeLine, beatFor('madchen', 'sabotage').outcomeLine);
      assert.notEqual(beatFor('jungen', 'zersetzung').outcomeLine, beatFor('jungen', 'torture').outcomeLine);
      const lines = new Set(WITNESS_METHOD_SPECS.map((spec) => spec.outcomeLine));
      assert.equal(lines.size, WITNESS_METHOD_SPECS.length, 'every method writes its own success line');
    },
  ],
  [
    'only the Mädchen’s own blade work may drive the wound ladder',
    () => {
      const goreMethods = new Set(['assassinate', 'execution', 'spectacle_execution']);
      for (const spec of WITNESS_METHOD_SPECS) {
        assert.equal(spec.gore, goreMethods.has(spec.method), spec.method + ' gore flag');
        assert.equal(witnessGoreAllowed(spec.school, spec.method), spec.gore);
        if (spec.gore) assert.equal(spec.lethal, true, spec.method + ': gore implies lethal');
      }
      assert.equal(witnessGoreAllowed('madchen', 'humiliate'), false);
      assert.equal(witnessGoreAllowed('madchen', 'assassination'), false, 'the quiet ladder keeps her name out of it');
      assert.equal(witnessGoreAllowed('jungen', 'torture'), false);
      assert.equal(witnessGoreAllowed('jungen', 'splicing'), false);
      assert.equal(witnessGoreAllowed('madchen', 'nope' as unknown as WitnessMethod), false);
    },
  ],
  [
    'no gore vocabulary reaches a method where the blade is not the truth',
    () => {
      for (const spec of WITNESS_METHOD_SPECS) {
        if (spec.gore) continue;
        for (const success of [true, false]) {
          const beat = beatFor(spec.school, spec.method, { success });
          const text = [
            beat.outcomeLine,
            beat.aftermathLine,
            beat.preCommitment.title,
            beat.preCommitment.body,
            beat.preCommitment.confirmLabel,
          ].join(' | ');
          assert.doesNotMatch(
            text,
            GORE_WORDS,
            spec.school + '/' + spec.method + ' (' + (success ? 'success' : 'failure') + ') leaks gore language: ' + text
          );
        }
      }
    },
  ],
  [
    'the blade line and its slip both speak the method’s truth, and every hit names its face or place',
    () => {
      const execution = beatFor('madchen', 'execution');
      assert.match(execution.outcomeLine, /does not get up/i);
      assert.ok(execution.outcomeLine.includes(MADS));
      assert.ok(execution.outcomeLine.includes(MAD_FACE));
      assert.ok(execution.outcomeLine.includes('the consort'));
      const miss = beatFor('madchen', 'execution', { success: false });
      assert.notEqual(miss.outcomeLine, execution.outcomeLine);
      assert.match(miss.outcomeLine, /hand falters/i);
      assert.ok(miss.outcomeLine.includes(MAD_FACE));
      assert.match(beatFor('madchen', 'assassinate').outcomeLine, /knife/i);
      assert.match(beatFor('jungen', 'torture').outcomeLine, /does not come out of the room/i);

      for (const spec of WITNESS_METHOD_SPECS) {
        const hit = beatFor(spec.school, spec.method);
        const slip = beatFor(spec.school, spec.method, { success: false });
        assert.notEqual(hit.outcomeLine, slip.outcomeLine, spec.method + ' must not reuse its hit line on a slip');
        const face = spec.school === 'madchen' ? MAD_FACE : JUNG_FACE;
        const place = spec.school === 'madchen' ? MAD_PLACE : JUNG_PLACE;
        assert.ok(
          hit.outcomeLine.includes(face) || hit.outcomeLine.includes(place),
          spec.method + ' success line names neither the face nor the place: ' + hit.outcomeLine
        );
        assert.ok(
          slip.outcomeLine.includes(face) || slip.outcomeLine.includes(place),
          spec.method + ' failure line names neither the face nor the place: ' + slip.outcomeLine
        );
      }
    },
  ],
  [
    'the aftermath is the caller’s state-read line when given, and a grounded default otherwise',
    () => {
      const custom = beatFor('jungen', 'zersetzung', {
        aftermath: '  Asylum admits Lucius the Fuller — Zersetzung trauma.  ',
      });
      assert.equal(custom.aftermathLine, 'Asylum admits Lucius the Fuller — Zersetzung trauma.');
      const blank = beatFor('jungen', 'zersetzung', { aftermath: '   ' });
      assert.ok(blank.aftermathLine.length > 0);
      assert.ok(blank.aftermathLine.includes(JUNG_FACE));
      assert.ok(blank.aftermathLine.includes(JUNG_PLACE));

      for (const spec of WITNESS_METHOD_SPECS) {
        const hit = beatFor(spec.school, spec.method);
        const slip = beatFor(spec.school, spec.method, { success: false });
        assert.ok(hit.aftermathLine.trim().length > 0, spec.method);
        assert.ok(slip.aftermathLine.trim().length > 0, spec.method);
        assert.notEqual(hit.aftermathLine, slip.aftermathLine, spec.method + ' hit and slip aftermaths must differ');
        const face = spec.school === 'madchen' ? MAD_FACE : JUNG_FACE;
        const place = spec.school === 'madchen' ? MAD_PLACE : JUNG_PLACE;
        assert.ok(hit.aftermathLine.includes(face) || hit.aftermathLine.includes(place), spec.method + ' aftermath');
        assert.ok(slip.aftermathLine.includes(face) || slip.aftermathLine.includes(place), spec.method + ' fail aftermath');
        const fallback = beatFor(spec.school, spec.method, { aftermath: '' });
        assert.equal(hit.aftermathLine, fallback.aftermathLine);
        assert.equal(slip.aftermathLine, beatFor(spec.school, spec.method, { success: false, aftermath: '' }).aftermathLine);
      }
    },
  ],
  [
    'a slip keeps the method’s own vocabulary and never claims the deed was done',
    () => {
      assert.match(beatFor('madchen', 'humiliate', { success: false }).outcomeLine, /does not catch/i);
      assert.match(beatFor('madchen', 'sabotage', { success: false }).outcomeLine, /found before it takes/i);
      assert.match(beatFor('madchen', 'bombing', { success: false }).outcomeLine, /charge is found before it lights/i);
      assert.match(beatFor('jungen', 'zersetzung', { success: false }).outcomeLine, /laughs it off/i);
      assert.match(beatFor('jungen', 'torture', { success: false }).outcomeLine, /still breathing/i);

      for (const spec of WITNESS_METHOD_SPECS) {
        const hit = beatFor(spec.school, spec.method);
        const slip = beatFor(spec.school, spec.method, { success: false });
        assert.notEqual(hit.outcomeLine, slip.outcomeLine);
        assert.notEqual(hit.aftermathLine, slip.aftermathLine);
        assert.doesNotMatch(slip.outcomeLine, /\{[a-z]+\}/);
        assert.doesNotMatch(slip.aftermathLine, /\{[a-z]+\}/);
      }
    },
  ],
  [
    'the Jungen shadow methods read as themselves and are never dressed as her blade',
    () => {
      const z = beatFor('jungen', 'zersetzung');
      assert.equal(z.outcome, 'subversion');
      assert.equal(z.gore, false);
      assert.equal(z.lethal, false);
      assert.ok(z.outcomeLine.includes(JUNG_FACE));
      assert.match(z.outcomeLine, /trusts no one/i);
      assert.doesNotMatch(z.outcomeLine, /blood|knife|blade/i);

      const t = beatFor('jungen', 'torture');
      assert.equal(t.outcome, 'killing');
      assert.equal(t.gore, false);
      assert.match(t.outcomeLine, /does not come out of the room/i);

      const i = beatFor('jungen', 'interrogation');
      assert.equal(i.outcome, 'confession');
      assert.match(i.outcomeLine, /words run dry/i);

      const s = beatFor('jungen', 'splicing');
      assert.equal(s.outcome, 'transformation');
      assert.equal(s.lethal, true);
      assert.match(s.outcomeLine, /beast's frame/i);
      assert.ok(s.outcomeLine.includes(JUNG_FACE));
      assert.match(s.preCommitment.body, /beast/i);
      assert.match(s.preCommitment.body, /subject/i);

      for (const method of WITNESS_METHODS.jungen) {
        const beat = beatFor('jungen', method);
        assert.equal(beat.school, 'jungen');
        assert.match(beat.preCommitment.kicker, /gang/i);
        assert.doesNotMatch(beat.preCommitment.kicker, /yard/i);
      }
      for (const method of WITNESS_METHODS.madchen) {
        assert.match(beatFor('madchen', method).preCommitment.kicker, /yard/i);
      }
    },
  ],
  [
    'the witness roll call trims, de-duplicates and formats, and a blank name never counts',
    () => {
      const roster = witnessRoster([
        { id: 'yard', name: '  the yard  ', role: '  the girls at drill  ' },
        { id: 'yard2', name: 'the yard', role: 'the girls at drill' },
        { id: 'blank', name: '   ', role: 'should be dropped' },
        { id: 'alia', name: 'Alia Vex' },
        { id: 'alia2', name: 'Alia Vex', role: 'her sister at drill' },
      ]);
      assert.deepEqual(roster, [
        'the yard (the girls at drill)',
        'Alia Vex',
        'Alia Vex (her sister at drill)',
      ]);
      assert.equal(
        witnessWitnessLine([
          { name: 'the yard', role: 'the girls at drill' },
          { name: 'the yard', role: 'the girls at drill' },
          { name: 'Cassia' },
        ]),
        'the yard (the girls at drill), Cassia'
      );
      assert.equal(witnessFaceLine({ id: 'x', name: 'Livia Vex', relation: 'the consort' }), 'Livia Vex (the consort)');
      assert.equal(witnessFaceLine({ id: 'x', name: 'Livia Vex' }), 'Livia Vex');
      assert.equal(witnessFaceLine({ id: 'x', name: '  Livia Vex  ', relation: '  ' }), 'Livia Vex');

      const beat = beatFor('jungen', 'talk', {
        witnesses: [
          { name: 'the gang', role: 'brothers' },
          { name: 'the gang', role: 'brothers' },
          { name: 'the Umbra post', role: 'watching' },
        ],
      });
      assert.deepEqual(beat.witnesses, ['the gang (brothers)', 'the Umbra post (watching)']);
      assert.equal(beat.preCommitment.body.split('the gang (brothers)').length - 1, 1, 'a repeated witness is printed once');
      assert.ok(beat.preCommitment.body.includes('the Umbra post (watching)'));
    },
  ],
  [
    'every school × method gives a filled beat whose gore never outruns the method',
    () => {
      for (const school of ['madchen', 'jungen'] as const) {
        for (const method of WITNESS_METHODS[school]) {
          const hit = beatFor(school, method);
          const slip = beatFor(school, method, { success: false });
          assert.ok(ALL_KINDS.includes(hit.outcome), school + '/' + method + ' outcome');
          assert.equal(hit.school, school);
          assert.equal(hit.method, method);
          assert.equal(hit.face.name, school === 'madchen' ? MAD_FACE : JUNG_FACE);
          assert.equal(hit.face.id, school === 'madchen' ? 'spouse' : 'agent_1');
          assert.equal(hit.gore, witnessGoreAllowed(school, method));
          if (hit.gore) assert.equal(hit.lethal, true);
          for (const beat of [hit, slip]) {
            const texts = [
              beat.preCommitment.title,
              beat.preCommitment.kicker,
              beat.preCommitment.body,
              beat.preCommitment.confirmLabel,
              beat.preCommitment.cancelLabel,
              beat.outcomeLine,
              beat.aftermathLine,
              beat.witnessLine,
              beat.kicker,
              beat.label,
            ];
            for (const text of texts) {
              assert.ok(typeof text === 'string' && text.trim().length > 0, school + '/' + method + ' has an empty line');
              assert.doesNotMatch(text, PLACEHOLDER, school + '/' + method + ' leaks a placeholder: ' + text);
            }
            assert.ok(beat.preCommitment.title.includes(beat.label));
            assert.ok(beat.preCommitment.title.includes(hit.face.name));
            assert.ok(beat.preCommitment.body.includes(hit.face.name));
            assert.ok(beat.preCommitment.body.includes(school === 'madchen' ? MADS : JUNGS));
            assert.ok(beat.preCommitment.body.includes(beat.witnessLine));
          }
        }
      }
    },
  ],
];

test('schoolWitness.test.ts — ' + CASES.length + ' cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(
    ({ caseName, error }) => '  - ' + caseName + ': ' + (error instanceof Error ? error.message : String(error))
  );
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'schoolWitness.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});
