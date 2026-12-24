// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyLlmError,
  executeWithLlmFailover,
  LlmFailoverTracker,
  LlmProviderDescriptor,
  redactLlmSecrets,
  resolveInitialActiveLlmConfig,
} from './llmFailoverRouter';

const TEST_PROVIDERS: LlmProviderDescriptor[] = [
  {
    id: 'gemini',
    label: 'Google Gemini (Standard Default)',
    defaultModel: 'gemini-4-hydrogen',
    suggestedModels: ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'],
    configured: true,
  },
  {
    id: 'openai',
    label: 'OpenAI API',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'gpt-4.1'],
    configured: true,
  },
  {
    id: 'openrouter',
    label: 'OpenRouter (OpenAI-Compatible)',
    defaultModel: 'openai/gpt-4o-mini',
    suggestedModels: ['openai/gpt-4o-mini'],
    configured: true,
  },
  {
    id: 'custom_openai',
    label: 'Custom OpenAI-Compatible',
    defaultModel: 'llama-3.3-70b-versatile',
    suggestedModels: ['llama-3.3-70b-versatile'],
    configured: false,
  },
];

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['classifyLlmError distinguishes exhausted credits, connection drops, rate limits, and auth errors', () => {
  assert.equal(
    classifyLlmError(new Error('OpenAI API HTTP 429: insufficient_quota · You exceeded your current quota')).category,
    'no_credits'
  );
  assert.equal(
    classifyLlmError(new Error('OpenRouter HTTP 402: Insufficient credits on account')).category,
    'no_credits'
  );
  assert.equal(
    classifyLlmError(new Error('TypeError: fetch failed (ECONNREFUSED 127.0.0.1:11434)')).category,
    'connection_failure'
  );
  assert.equal(
    classifyLlmError(new Error('TimeoutError: The operation was aborted due to timeout')).category,
    'connection_failure'
  );
  assert.equal(
    classifyLlmError(new Error('HTTP 429 RESOURCE_EXHAUSTED: rate limit reached')).category,
    'rate_limit'
  );
  assert.equal(
    classifyLlmError(new Error('HTTP 401: Incorrect API key provided')).category,
    'auth_error'
  );
}],
  ['Automatically falls back when preferred LLM runs out of credits and places it on cooldown', async () => {
  const tracker = new LlmFailoverTracker();
  const calls: string[] = [];

  const firstCall = await executeWithLlmFailover({
    providers: TEST_PROVIDERS,
    preferredProvider: 'openai',
    preferredModel: 'gpt-4o-mini',
    tracker,
    invoke: async (candidate) => {
      calls.push(`${candidate.provider}:${candidate.model}`);
      if (candidate.provider === 'openai') {
        throw new Error('OpenAI API HTTP 429: insufficient_quota · You exceeded your current quota, no more credits');
      }
      return `Served by ${candidate.provider} (${candidate.model})`;
    },
  });

  assert.equal(firstCall.providerUsed, 'gemini');
  assert.equal(firstCall.failoverUsed, true);
  assert.ok(firstCall.failoverNotice?.includes('credits/quota exhausted'));
  assert.deepEqual(calls, ['openai:gpt-4o-mini', 'gemini:gemini-4-hydrogen']);

  // Immediate follow-up call skips cooling-down OpenAI automatically and goes straight to healthy Gemini
  calls.length = 0;
  const secondCall = await executeWithLlmFailover({
    providers: TEST_PROVIDERS,
    preferredProvider: 'openai',
    preferredModel: 'gpt-4o-mini',
    tracker,
    invoke: async (candidate) => {
      calls.push(`${candidate.provider}:${candidate.model}`);
      return `Fast path ${candidate.provider}`;
    },
  });

  assert.equal(secondCall.providerUsed, 'gemini');
  assert.equal(secondCall.failoverUsed, true);
  assert.deepEqual(calls, ['gemini:gemini-4-hydrogen']);

  // Resetting cooldown restores primary provider priority
  tracker.reset('openai');
  assert.equal(tracker.getSnapshot('openai').healthy, true);
}],
  ['Cascades across multiple providers on connection failures and model rate limits', async () => {
  const tracker = new LlmFailoverTracker();
  const calls: string[] = [];

  // Case A: Gemini connection drops AND OpenAI has no credits -> OpenRouter succeeds!
  const multiHop = await executeWithLlmFailover({
    providers: TEST_PROVIDERS,
    preferredProvider: 'gemini',
    preferredModel: 'gemini-4-hydrogen',
    tracker,
    invoke: async (candidate) => {
      calls.push(`${candidate.provider}:${candidate.model}`);
      if (candidate.provider === 'gemini') {
        throw new Error('TypeError: fetch failed (ENOTFOUND generativelanguage.googleapis.com)');
      }
      if (candidate.provider === 'openai') {
        throw new Error('HTTP 402: credit balance is too low');
      }
      return 'OpenRouter emergency backup response';
    },
  });

  assert.equal(multiHop.providerUsed, 'openrouter');
  assert.equal(multiHop.result, 'OpenRouter emergency backup response');
  // Notice gemini-3.1-flash-lite was skipped because Gemini failed with connection_failure!
  assert.deepEqual(calls, [
    'gemini:gemini-4-hydrogen',
    'openai:gpt-4o-mini',
    'openrouter:openai/gpt-4o-mini',
  ]);

  // Case B: Only Gemini configured, primary model hits model-level 429 rate limit -> falls back to gemini-3.1-flash-lite
  const geminiOnly = TEST_PROVIDERS.map((p) => ({
    ...p,
    configured: p.id === 'gemini',
  }));
  const tracker2 = new LlmFailoverTracker();
  const modelHopCalls: string[] = [];

  const modelFallback = await executeWithLlmFailover({
    providers: geminiOnly,
    preferredProvider: 'gemini',
    preferredModel: 'gemini-4-hydrogen',
    tracker: tracker2,
    invoke: async (candidate) => {
      modelHopCalls.push(`${candidate.provider}:${candidate.model}`);
      if (candidate.model === 'gemini-4-hydrogen') {
        throw new Error('HTTP 429 RESOURCE_EXHAUSTED: per-minute model rate limit');
      }
      return 'Served by lightweight Gemini fallback model';
    },
  });

  assert.equal(modelFallback.providerUsed, 'gemini');
  assert.equal(modelFallback.modelUsed, 'gemini-3.1-flash-lite');
  assert.equal(modelFallback.failoverUsed, true);
  assert.deepEqual(modelHopCalls, ['gemini:gemini-4-hydrogen', 'gemini:gemini-3.1-flash-lite']);
}],
  ['Model-agnostic default selection & non-Gemini secondary model hop work across any provider', async () => {
  // 1) If only OpenRouter is configured in .env, auto-select OpenRouter even if DEFAULT_LLM_PROVIDER was left unset or "gemini"
  const openRouterOnly = TEST_PROVIDERS.map((p) => ({
    ...p,
    configured: p.id === 'openrouter',
  }));
  const autoPicked = resolveInitialActiveLlmConfig(openRouterOnly, 'gemini', '');
  assert.equal(autoPicked.provider, 'openrouter');
  assert.equal(autoPicked.model, 'openai/gpt-4o-mini');

  // 2) If OpenAI is explicitly set as DEFAULT_LLM_PROVIDER with custom DEFAULT_LLM_MODEL, honor both
  const explicitOpenAi = resolveInitialActiveLlmConfig(TEST_PROVIDERS, 'openai', 'gpt-4.1');
  assert.equal(explicitOpenAi.provider, 'openai');
  assert.equal(explicitOpenAi.model, 'gpt-4.1');

  // 3) Provider-agnostic secondary model fallback on OpenAI when only OpenAI is configured and custom model 404s
  const openAiOnly = TEST_PROVIDERS.map((p) => ({
    ...p,
    configured: p.id === 'openai',
  }));
  const tracker = new LlmFailoverTracker();
  const hopCalls: string[] = [];
  const res = await executeWithLlmFailover({
    providers: openAiOnly,
    preferredProvider: 'openai',
    preferredModel: 'gpt-custom-preview',
    tracker,
    invoke: async (c) => {
      hopCalls.push(`${c.provider}:${c.model}`);
      if (c.model === 'gpt-custom-preview') {
        throw new Error('OpenAI API HTTP 404: model_not_found');
      }
      return `Recovered on ${c.model}`;
    },
  });
  assert.equal(res.providerUsed, 'openai');
  assert.equal(res.modelUsed, 'gpt-4o-mini');
  assert.deepEqual(hopCalls, ['openai:gpt-custom-preview', 'openai:gpt-4o-mini']);
}],
  ['DEFAULT_LLM_MODEL applies globally even when the named provider is unconfigured', () => {
  // Preferred provider 'custom_openai' is unconfigured; Gemini is first configured.
  // DEFAULT_LLM_MODEL must still override Gemini's default model.
  const picked = resolveInitialActiveLlmConfig(TEST_PROVIDERS, 'custom_openai', 'gemini-3.1-flash-lite');
  assert.equal(picked.provider, 'gemini');
  assert.equal(picked.model, 'gemini-3.1-flash-lite');

  // With no model override, the first configured provider's default wins.
  const plain = resolveInitialActiveLlmConfig(TEST_PROVIDERS, 'custom_openai', '');
  assert.equal(plain.provider, 'gemini');
  assert.equal(plain.model, 'gemini-4-hydrogen');
}],
  ['Provider error messages are redacted so API-key material never reaches clients', () => {
  const openAi = classifyLlmError(
    new Error('OpenAI API HTTP 401: Incorrect API key provided: sk-proj-AbC123dEf456GhI789')
  );
  assert.equal(openAi.category, 'auth_error');
  assert.ok(!openAi.message.includes('AbC123dEf456GhI789'), 'OpenAI key is scrubbed');
  assert.match(openAi.message, /\[redacted-key\]/);

  const gemini = classifyLlmError(
    new Error('API_KEY_INVALID: AIzaSyA1234567890abcdefghijklmnop')
  );
  assert.equal(gemini.category, 'auth_error');
  assert.ok(!gemini.message.includes('AIzaSyA1234567890'), 'Gemini key is scrubbed');

  const proxied = redactLlmSecrets('HTTP 500 from https://proxy.test/v1?api_key=secretvalue123456&x=1');
  assert.ok(!proxied.includes('secretvalue123456'), 'query-string keys are scrubbed');
  assert.equal(redactLlmSecrets('HTTP 429: too many requests'), 'HTTP 429: too many requests');
}],
  ['A failed failover attempt stores only redacted error text', async () => {
  const tracker = new LlmFailoverTracker();
  const onlyOpenAi = TEST_PROVIDERS.map((p) => ({ ...p, configured: p.id === 'openai' }));
  await assert.rejects(
    executeWithLlmFailover({
      providers: onlyOpenAi,
      preferredProvider: 'openai',
      preferredModel: 'gpt-4o-mini',
      tracker,
      invoke: async () => {
        throw new Error('HTTP 401: Incorrect API key provided: sk-proj-ZzYyXx9876543210');
      },
    }),
    (err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      assert.ok(!message.includes('ZzYyXx9876543210'));
      assert.match(message, /\[redacted-key\]/);
      return true;
    }
  );
  const snapshot = tracker.getSnapshot('openai');
  assert.ok(!(snapshot.lastErrorMessage ?? '').includes('ZzYyXx9876543210'));
}],
  ['a cooling-down preferred provider is demoted behind a healthy sibling', async () => {
  const tracker = new LlmFailoverTracker();
  // Put the preferred provider on a long cooldown.
  tracker.recordFailure('gemini', new Error('HTTP 402: insufficient_quota'));
  const calls: string[] = [];
  const res = await executeWithLlmFailover({
    providers: TEST_PROVIDERS,
    preferredProvider: 'gemini',
    preferredModel: 'gemini-4-hydrogen',
    tracker,
    invoke: async (candidate) => {
      calls.push(candidate.provider);
      return candidate.provider;
    },
  });
  assert.equal(res.providerUsed, 'openai', 'a healthy sibling answers before the cooling primary');
  assert.equal(calls[calls.length - 1], 'openai');
  assert.equal(calls.includes('gemini'), false, 'the cooling provider is not tried while a healthy one succeeds');
}],
  ['executeWithLlmFailover rejects clearly when no provider key is configured', async () => {
  const none = TEST_PROVIDERS.map((p) => ({ ...p, configured: false }));
  await assert.rejects(
    executeWithLlmFailover({
      providers: none,
      preferredProvider: 'gemini',
      tracker: new LlmFailoverTracker(),
      invoke: async () => 'never called',
    }),
    /No LLM provider key is configured/
  );
}],
  ['executeWithLlmFailover aborts a stalled provider via attemptTimeoutMs and fails over', async () => {
  const tracker = new LlmFailoverTracker();
  let hung = false;
  let openaiCalls = 0;
  const invoke = async (candidate: { provider: string }) => {
    if (candidate.provider === 'gemini') {
      hung = true;
      await new Promise(() => {}); // stalled provider never resolves
    }
    openaiCalls++;
    return { ok: true, value: candidate.provider };
  };
  const result = await executeWithLlmFailover({
    providers: TEST_PROVIDERS,
    preferredProvider: 'gemini',
    preferredModel: 'gemini-4-hydrogen',
    tracker,
    attemptTimeoutMs: 50,
    invoke,
  });
  assert.equal(hung, true, 'gemini attempt should have started');
  assert.equal(result.providerUsed, 'openai', 'must fail over to openai after gemini times out');
  assert.equal(openaiCalls, 1, 'openai invoked exactly once');
  const failed = result.attempted.find((a) => a.provider === 'gemini' && !a.ok);
  assert.ok(failed, 'timeout must be recorded as a failed gemini attempt');
  assert.match(failed!.errorMessage ?? '', /timed out after 50ms/);
}],
];










test('llmFailoverRouter.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'llmFailoverRouter.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
