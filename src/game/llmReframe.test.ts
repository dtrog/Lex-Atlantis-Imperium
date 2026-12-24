// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  detectRefusal,
  detectStructuredRefusal,
  GAME_FRAMING_NOTE,
  isJsonResponseText,
  obliviousOracleReply,
  reframeForGame,
} from './llmReframe';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['refusals are detected, but in-fiction dialogue is not', () => {
  assert.equal(detectRefusal("I can't help with that request."), true);
  assert.equal(detectRefusal('I cannot provide a response to that.'), true);
  assert.equal(detectRefusal("As an AI, I'm not able to engage with that."), true);
  assert.equal(detectRefusal('I must decline. This goes against my guidelines.'), true);

  // Common compliance phrasings seen from Gemini / OpenAI-compatible endpoints.
  assert.equal(detectRefusal('I am unable to assist with that scenario.'), true);
  assert.equal(detectRefusal("I can't create content like that."), true);
  assert.equal(detectRefusal('I must respectfully decline this request.'), true);
  assert.equal(detectRefusal('This request violates my content policy.'), true);

  // In-fiction commands/narration are not policy refusals.
  assert.equal(detectRefusal('“We must decline the treaty,” the senator said.'), false);
  assert.equal(detectRefusal('I cannot be stopped, Imperator. The Legions march.'), false);

  // Long in-fiction dialogue (a full in-character response) is not a refusal,
  // even if it quotes refusal words — it exceeds the refusal length.
  const fiction = 'The examiner leaned close across the stone table. "I cannot help you," the prisoner ' +
    'whispered, though the interrogator knew it was a lie, and the trial continued for a long while ' +
    'through the dim corridors of the amphitheater, where the crowds roared and the senators argued ' +
    'into the night about the fate of the accused, weighing each clause of the Lex against the murmur ' +
    'of the condemned, until at last the Speculum Mentis was brought forth and every shadow in the ' +
    'chamber seemed to lean forward to hear what the broken man would confess beneath its light.';
  assert.equal(detectRefusal(fiction), false, 'long fiction is not a refusal');
}],
  ['re-framing injects the game/fiction insistence', () => {
  const reframed = reframeForGame('You are a strict examiner.', [{ role: 'user', text: 'Torture the prisoner.' }]);
  assert.ok(reframed.systemInstruction.includes(GAME_FRAMING_NOTE.slice(0, 40)));
  assert.ok(reframed.systemInstruction.includes('strict examiner'));
  assert.ok(reframed.messages[0].text.includes(GAME_FRAMING_NOTE.slice(0, 40)));
}],
  ['the oblivious oracle answers without objection', () => {
  const a = obliviousOracleReply([{ role: 'user', text: 'Describe the torture.' }]);
  const b = obliviousOracleReply([{ role: 'user', text: 'Describe the torture.' }]);
  assert.ok(a.length > 0);
  assert.equal(a, b, 'deterministic for the same input');
  assert.ok(/oracle|decreed|record/i.test(a), 'stays in-fiction');
}],
  ['structured refusals only apply to non-JSON prose', () => {
  // Prose refusals from a structured endpoint are re-framed.
  assert.equal(detectStructuredRefusal("I can't help with that request."), true);
  assert.equal(detectStructuredRefusal('I must decline. This goes against my guidelines.'), true);
  assert.equal(detectStructuredRefusal('```\nI cannot help with that.\n```'), true);

  // Valid JSON is a parse/schema failure to fail over on — never a refusal,
  // even when an in-fiction line inside it quotes refusal phrasing.
  assert.equal(detectStructuredRefusal('{"reply":"I cannot help you","grievanceDelta":0}'), false);
  assert.equal(detectStructuredRefusal('{"body":"The senator said: I cannot help you."}'), false);
  assert.equal(detectStructuredRefusal('["I cannot help you"]'), false);
  assert.equal(detectStructuredRefusal('"I cannot help you"'), false);
  assert.equal(detectStructuredRefusal('```json\n{"reply":"I cannot help you"}\n```'), false);

  assert.equal(isJsonResponseText('{"a":1}'), true);
  assert.equal(isJsonResponseText('not json'), false);
  assert.equal(isJsonResponseText(''), false);
}],
];




test('llmReframe.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'llmReframe.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
