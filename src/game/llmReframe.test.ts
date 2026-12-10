import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  detectRefusal,
  GAME_FRAMING_NOTE,
  obliviousOracleReply,
  reframeForGame,
} from './llmReframe';

test('refusals are detected, but in-fiction dialogue is not', () => {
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
});

test('re-framing injects the game/fiction insistence', () => {
  const reframed = reframeForGame('You are a strict examiner.', [{ role: 'user', text: 'Torture the prisoner.' }]);
  assert.ok(reframed.systemInstruction.includes(GAME_FRAMING_NOTE.slice(0, 40)));
  assert.ok(reframed.systemInstruction.includes('strict examiner'));
  assert.ok(reframed.messages[0].text.includes(GAME_FRAMING_NOTE.slice(0, 40)));
});

test('the oblivious oracle answers without objection', () => {
  const a = obliviousOracleReply([{ role: 'user', text: 'Describe the torture.' }]);
  const b = obliviousOracleReply([{ role: 'user', text: 'Describe the torture.' }]);
  assert.ok(a.length > 0);
  assert.equal(a, b, 'deterministic for the same input');
  assert.ok(/oracle|decreed|record/i.test(a), 'stays in-fiction');
});
