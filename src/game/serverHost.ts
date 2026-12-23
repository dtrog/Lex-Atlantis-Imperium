/**
 * W2-AI-LOOPBACK-01 — bind-address resolution for the Lex Atlantis server.
 *
 * The server exposes paid LLM endpoints, so the safe default is loopback only:
 * an unset (or blank) HOST must bind 127.0.0.1, not all interfaces. Setting
 * HOST explicitly (e.g. `HOST=0.0.0.0`) is the documented opt-in for LAN play.
 */
export const DEFAULT_LISTEN_HOST = '127.0.0.1';

/** Resolve the HTTP listen host from an environment-shaped object. Pure. */
export function resolveListenHost(env: NodeJS.ProcessEnv = process.env): string {
  const raw = typeof env.HOST === 'string' ? env.HOST.trim() : '';
  return raw.length > 0 ? raw : DEFAULT_LISTEN_HOST;
}
