/**
 * Layer: api/_lib (server only). The only file that knows the model provider (Ollama Cloud).
 * WHY: plan step 6 - the provider is replaced in one file.
 */

/** One model call. `signal` aborts the request (timeout owned by the caller). */
export type ProviderCall = { system: string; user: string; signal: AbortSignal };

/** Outcome of a call. Provider error text is never carried. */
export type ProviderResult =
  | { ok: true; text: string }
  | { ok: false; kind: 'timeout' | 'provider_limit' | 'server' };

/** A model backend. */
export interface ModelProvider {
  complete(call: ProviderCall): Promise<ProviderResult>;
}

/** Ollama Cloud chat endpoint. */
export const OLLAMA_CHAT_URL = 'https://ollama.com/api/chat';

/**
 * Creates the Ollama Cloud provider.
 * @param opts.apiKey our provider key; opts.model model name; opts.fetchImpl fetch stub for tests.
 * Do not use it to check the user's access code.
 */
export function createOllamaProvider(opts: {
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
}): ModelProvider {
  const doFetch = opts.fetchImpl ?? fetch;
  return {
    async complete({ system, user, signal }) {
      let res: Response;
      try {
        res = await doFetch(OLLAMA_CHAT_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${opts.apiKey}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            model: opts.model,
            stream: false,
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: user },
            ],
          }),
          signal,
        });
      } catch {
        return { ok: false, kind: signal.aborted ? 'timeout' : 'server' };
      }
      // WHY: plan step 6 - 401/403 mean OUR key is refused: server, never wrong_code.
      if (res.status === 429 || res.status === 402) return { ok: false, kind: 'provider_limit' };
      if (!res.ok) return { ok: false, kind: 'server' };
      try {
        const data = (await res.json()) as { message?: { content?: unknown } };
        const text = data?.message?.content;
        return typeof text === 'string' ? { ok: true, text } : { ok: false, kind: 'server' };
      } catch {
        return { ok: false, kind: signal.aborted ? 'timeout' : 'server' };
      }
    },
  };
}
