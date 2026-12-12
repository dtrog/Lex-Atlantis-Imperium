export type RoutableLlmProviderId = 'gemini' | 'openai' | 'openrouter' | 'custom_openai';

export type LlmFailureCategory =
  | 'no_credits'
  | 'rate_limit'
  | 'connection_failure'
  | 'auth_error'
  | 'server_or_model_error';

export interface LlmProviderDescriptor {
  id: RoutableLlmProviderId;
  label: string;
  defaultModel: string;
  suggestedModels: string[];
  configured: boolean;
}

export interface LlmProviderHealthState {
  provider: RoutableLlmProviderId;
  healthy: boolean;
  cooldownUntil: number;
  consecutiveFailures: number;
  lastErrorCategory: LlmFailureCategory | null;
  lastErrorMessage: string | null;
  lastFailedAt: string | null;
  lastSucceededAt: string | null;
}

export interface LlmAttemptRecord {
  provider: RoutableLlmProviderId;
  providerLabel: string;
  model: string;
  ok: boolean;
  errorCategory?: LlmFailureCategory;
  errorMessage?: string;
}

export interface LlmFailoverResult<T> {
  result: T;
  providerUsed: RoutableLlmProviderId;
  providerLabel: string;
  modelUsed: string;
  failoverUsed: boolean;
  failoverNotice: string | null;
  attempted: LlmAttemptRecord[];
}

/**
 * Remove credential material from an upstream error message before it is
 * stored in the health tracker or surfaced to the client. Provider errors
 * routinely echo the offending key (OpenAI: "Incorrect API key provided:
 * sk-...", Gemini: AIza..., proxies: ?api_key=...); the client must never
 * receive it, even in a failure notice.
 */
export function redactLlmSecrets(input: string): string {
  return input
    .replace(/\b(?:sk|rk|pk)-[A-Za-z0-9_-]{6,}/g, '[redacted-key]')
    .replace(/\bAIza[0-9A-Za-z_-]{10,}/g, '[redacted-key]')
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/=-]{6,}/gi, '$1[redacted]')
    .replace(/((?:api[_-]?key|access[_-]?token|secret)["'\s:=]+)[A-Za-z0-9._~+/=-]{6,}/gi, '$1[redacted]');
}

export function classifyLlmError(err: unknown): {
  category: LlmFailureCategory;
  message: string;
  cooldownMs: number;
} {
  const rawMessage =
    err instanceof Error
      ? err.cause instanceof Error
        ? `${err.message} (${err.cause.message})`
        : err.message
      : String(err ?? 'Unknown LLM error');

  const message = redactLlmSecrets(rawMessage);
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('402') ||
    lower.includes('insufficient_quota') ||
    lower.includes('exceeded your current quota') ||
    lower.includes('credit balance is too low') ||
    lower.includes('insufficient credits') ||
    lower.includes('no more credits') ||
    lower.includes('out of credits') ||
    lower.includes('billing_hard_limit') ||
    lower.includes('payment required') ||
    (lower.includes('billing') && lower.includes('quota'))
  ) {
    return {
      category: 'no_credits',
      message,
      cooldownMs: 5 * 60_000, // 5 minutes
    };
  }

  if (
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('etimedout') ||
    lower.includes('econnreset') ||
    lower.includes('ehostunreach') ||
    lower.includes('enetunreach') ||
    lower.includes('fetch failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('socket hang up') ||
    lower.includes('timed out') ||
    lower.includes('timeouterror') ||
    lower.includes('aborterror') ||
    lower.includes('aborted due to timeout') ||
    lower.includes('und_err_connect_timeout')
  ) {
    return {
      category: 'connection_failure',
      message,
      cooldownMs: 45_000, // 45 seconds
    };
  }

  if (
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('invalid api key') ||
    lower.includes('api_key_invalid') ||
    lower.includes('incorrect api key') ||
    lower.includes('unauthorized') ||
    lower.includes('permission_denied')
  ) {
    return {
      category: 'auth_error',
      message,
      cooldownMs: 5 * 60_000, // 5 minutes
    };
  }

  if (
    lower.includes('429') ||
    lower.includes('rate limit') ||
    lower.includes('rate_limit') ||
    lower.includes('resource_exhausted') ||
    lower.includes('too many requests') ||
    lower.includes('quota exceeded')
  ) {
    return {
      category: 'rate_limit',
      message,
      cooldownMs: 45_000, // 45 seconds
    };
  }

  return {
    category: 'server_or_model_error',
    message,
    cooldownMs: 30_000, // 30 seconds
  };
}

export class LlmFailoverTracker {
  private states = new Map<RoutableLlmProviderId, LlmProviderHealthState>();

  private ensureState(provider: RoutableLlmProviderId): LlmProviderHealthState {
    let st = this.states.get(provider);
    if (!st) {
      st = {
        provider,
        healthy: true,
        cooldownUntil: 0,
        consecutiveFailures: 0,
        lastErrorCategory: null,
        lastErrorMessage: null,
        lastFailedAt: null,
        lastSucceededAt: null,
      };
      this.states.set(provider, st);
    }
    return st;
  }

  isCoolingDown(provider: RoutableLlmProviderId, now = Date.now()): boolean {
    const st = this.ensureState(provider);
    if (st.cooldownUntil > now) {
      return true;
    }
    if (!st.healthy && st.cooldownUntil <= now) {
      st.healthy = true;
    }
    return false;
  }

  recordSuccess(provider: RoutableLlmProviderId, now = Date.now()): void {
    const st = this.ensureState(provider);
    st.healthy = true;
    st.cooldownUntil = 0;
    st.consecutiveFailures = 0;
    st.lastErrorCategory = null;
    st.lastErrorMessage = null;
    st.lastSucceededAt = new Date(now).toISOString();
  }

  recordFailure(
    provider: RoutableLlmProviderId,
    err: unknown,
    now = Date.now()
  ): { category: LlmFailureCategory; message: string } {
    const st = this.ensureState(provider);
    const classified = classifyLlmError(err);
    st.healthy = false;
    st.consecutiveFailures += 1;
    st.cooldownUntil = now + classified.cooldownMs;
    st.lastErrorCategory = classified.category;
    st.lastErrorMessage = classified.message.slice(0, 260);
    st.lastFailedAt = new Date(now).toISOString();
    return { category: classified.category, message: classified.message };
  }

  reset(provider?: RoutableLlmProviderId): void {
    if (provider) {
      this.states.delete(provider);
    } else {
      this.states.clear();
    }
  }

  getSnapshot(provider: RoutableLlmProviderId, now = Date.now()): LlmProviderHealthState {
    const cooling = this.isCoolingDown(provider, now);
    const st = this.ensureState(provider);
    return {
      ...st,
      healthy: !cooling,
    };
  }
}

export function resolveInitialActiveLlmConfig(
  providers: LlmProviderDescriptor[],
  envDefaultProvider?: string,
  envDefaultModel?: string
): { provider: RoutableLlmProviderId; model: string } {
  const cleanProvider = (envDefaultProvider || '').trim().toLowerCase() as RoutableLlmProviderId;
  const cleanModel = (envDefaultModel || '').trim();

  const explicitDesc = providers.find((p) => p.id === cleanProvider);
  if (explicitDesc && explicitDesc.configured) {
    return {
      provider: explicitDesc.id,
      model: cleanModel || explicitDesc.defaultModel,
    };
  }

  // Auto-select the first actually configured provider if DEFAULT_LLM_PROVIDER is unset or unconfigured.
  // DEFAULT_LLM_MODEL is a global override: it wins whenever it is set, no matter which provider
  // ends up active (including when the named provider is unconfigured and another one serves).
  const firstConfigured = providers.find((p) => p.configured);
  if (firstConfigured) {
    return {
      provider: firstConfigured.id,
      model: cleanModel || firstConfigured.defaultModel,
    };
  }

  const fallbackDesc = explicitDesc ?? providers[0];
  return {
    provider: fallbackDesc?.id ?? 'gemini',
    model: cleanModel || fallbackDesc?.defaultModel || 'gemini-4-hydrogen',
  };
}

export interface ExecuteWithFailoverParams<T> {
  providers: LlmProviderDescriptor[];
  preferredProvider: RoutableLlmProviderId;
  preferredModel?: string;
  tracker: LlmFailoverTracker;
  now?: number;
  invoke: (candidate: {
    provider: RoutableLlmProviderId;
    providerLabel: string;
    model: string;
  }) => Promise<T>;
  /** Per-attempt timeout in ms (default 120000). Prevents indefinite hangs on stalled providers. */
  attemptTimeoutMs?: number;
}

export async function executeWithLlmFailover<T>(
  params: ExecuteWithFailoverParams<T>
): Promise<LlmFailoverResult<T>> {
  const { providers, preferredProvider, preferredModel, tracker, invoke } = params;
  const now = params.now ?? Date.now();
  const attemptTimeoutMs = params.attemptTimeoutMs ?? 120_000;

  const configured = providers.filter((p) => p.configured);
  if (configured.length === 0) {
    throw new Error(
      'No LLM provider key is configured on the server. Configure GEMINI_API_KEY (standard) or an OpenAI-compatible secret in Settings > Secrets.'
    );
  }

  // Order candidates: preferred provider first (if configured & not cooling down),
  // then other healthy configured providers, then cooling-down configured providers as last resort.
  const orderedProviders = [...configured].sort((a, b) => {
    const aCooling = tracker.isCoolingDown(a.id, now) ? 1 : 0;
    const bCooling = tracker.isCoolingDown(b.id, now) ? 1 : 0;
    if (aCooling !== bCooling) return aCooling - bCooling;

    const aPref = a.id === preferredProvider ? 0 : 1;
    const bPref = b.id === preferredProvider ? 0 : 1;
    return aPref - bPref;
  });

  // Build candidate (provider, model) chain:
  // 1) Primary model on each ordered provider (healthy preferred first -> healthy siblings -> cooling-down last)
  // 2) Provider-agnostic secondary model fallback (defaultModel or alternate suggestedModel) for model-specific 404/429 errors
  const candidates: Array<{
    provider: RoutableLlmProviderId;
    providerLabel: string;
    model: string;
  }> = [];

  for (const prov of orderedProviders) {
    const primaryModel =
      prov.id === preferredProvider && preferredModel?.trim()
        ? preferredModel.trim()
        : prov.defaultModel;
    candidates.push({
      provider: prov.id,
      providerLabel: prov.label,
      model: primaryModel,
    });
  }

  for (const prov of orderedProviders) {
    const fallbackModel = [prov.defaultModel, ...prov.suggestedModels].find(
      (m) => m && !candidates.some((c) => c.provider === prov.id && c.model === m)
    );
    if (fallbackModel) {
      candidates.push({
        provider: prov.id,
        providerLabel: prov.label,
        model: fallbackModel,
      });
    }
  }

  const attempted: LlmAttemptRecord[] = [];
  const skipProviderSet = new Set<RoutableLlmProviderId>();

  for (const candidate of candidates) {
    if (skipProviderSet.has(candidate.provider)) {
      continue;
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      // Per-attempt timeout: a stalled provider must not block the whole queue.
      // AbortSignal.timeout is supported in Node 18+ / modern browsers; fall back to Promise.race.
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          const err = new Error(`LLM attempt timed out after ${attemptTimeoutMs}ms`);
          err.name = 'TimeoutError';
          reject(err);
        }, attemptTimeoutMs);
      });
      const result = await Promise.race([invoke(candidate), timeoutPromise]);
      tracker.recordSuccess(candidate.provider, Date.now());
      attempted.push({
        provider: candidate.provider,
        providerLabel: candidate.providerLabel,
        model: candidate.model,
        ok: true,
      });

      const failedPrior = attempted.filter((a) => !a.ok);
      const failoverUsed =
        failedPrior.length > 0 || candidate.provider !== preferredProvider;

      let failoverNotice: string | null = null;
      if (failedPrior.length > 0) {
        const firstFail = failedPrior[0];
        const reasonLabel =
          firstFail.errorCategory === 'no_credits'
            ? 'credits/quota exhausted'
            : firstFail.errorCategory === 'connection_failure'
              ? 'connection failure'
              : firstFail.errorCategory === 'rate_limit'
                ? 'rate limit'
                : firstFail.errorCategory === 'auth_error'
                  ? 'API key rejected'
                  : 'upstream error';
        failoverNotice = `Auto-failover: ${firstFail.providerLabel} (${reasonLabel}) → ${candidate.providerLabel} (${candidate.model}).`;
      } else if (candidate.provider !== preferredProvider) {
        const prefCooling = tracker.getSnapshot(preferredProvider, now);
        if (!prefCooling.healthy && prefCooling.lastErrorCategory) {
          failoverNotice = `Auto-failover (${preferredProvider} cooling down after ${prefCooling.lastErrorCategory.replace(/_/g, ' ')}) → ${candidate.providerLabel} (${candidate.model}).`;
        }
      }

      return {
        result,
        providerUsed: candidate.provider,
        providerLabel: candidate.providerLabel,
        modelUsed: candidate.model,
        failoverUsed,
        failoverNotice,
        attempted,
      };
    } catch (err: unknown) {
      const recorded = tracker.recordFailure(candidate.provider, err, Date.now());
      attempted.push({
        provider: candidate.provider,
        providerLabel: candidate.providerLabel,
        model: candidate.model,
        ok: false,
        errorCategory: recorded.category,
        errorMessage: recorded.message.slice(0, 180),
      });

      // If a provider failed due to account-wide no_credits, auth_error, or network connection failure,
      // skip any secondary model on that same provider and immediately hop to the next provider.
      if (
        recorded.category === 'no_credits' ||
        recorded.category === 'auth_error' ||
        recorded.category === 'connection_failure'
      ) {
        skipProviderSet.add(candidate.provider);
      }
    } finally {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    }
  }

  const summary = attempted
    .map(
      (a) =>
        `${a.providerLabel} (${a.model}): ${a.errorCategory ?? 'failed'} — ${a.errorMessage ?? 'error'}`
    )
    .join(' | ');

  throw new Error(`All configured LLM providers failed (${attempted.length} attempt(s)): ${summary}`);
}
