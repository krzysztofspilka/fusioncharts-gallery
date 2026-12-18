/**
 * Delivering a payload to the host's model, and nothing else. Two routes:
 *
 *   endpoint  POST the payload as JSON to a same-origin path of the host's own server.
 *             Redirects are refused, so the payload cannot be sent on to another origin by
 *             the browser. Cookies go only to the same origin. No key is ever in the page.
 *   request   the host's own function, for any other route it controls.
 *
 * Each round has its own timeout. A failure of any kind is an AiTransportError; the caller
 * answers locally and says why.
 */
import type { AiHostConfig, AiPayload, AiResponse } from '../types';
import { AI_ROUND_TIMEOUT_MS, AiTransportError, readResponse } from './contract';

export type Transport = (payload: AiPayload, signal: AbortSignal) => Promise<AiResponse>;

/** Run `work` with its own abort signal, aborted by `outer`, or after `ms`. */
async function withTimeout<T>(outer: AbortSignal, ms: number, work: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const onAbort = (): void => controller.abort();
  if (outer.aborted) throw new AiTransportError('cancelled');
  outer.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, ms);
  try {
    // The race settles on abort even when the host's function ignores its signal.
    const aborted = new Promise<never>((_resolve, reject) => {
      controller.signal.addEventListener('abort', () => reject(new AiTransportError(timedOut ? 'timeout' : 'cancelled')), { once: true });
    });
    aborted.catch(() => undefined);
    return await Promise.race([work(controller.signal), aborted]);
  } catch (error) {
    if (error instanceof AiTransportError) throw error;
    if (timedOut) throw new AiTransportError('timeout');
    if (outer.aborted) throw new AiTransportError('cancelled');
    throw new AiTransportError('network');
  } finally {
    clearTimeout(timer);
    outer.removeEventListener('abort', onAbort);
  }
}

function accept(value: unknown): AiResponse {
  const response = readResponse(value);
  if (!response) throw new AiTransportError('invalid');
  if (response.stop === 'refused') throw new AiTransportError('refused');
  if (response.stop === 'length') throw new AiTransportError('length');
  return response;
}

/** The transport for a host-mode configuration. `doc` gives the page's origin. */
export function createTransport(config: AiHostConfig, doc: Document, timeoutMs = AI_ROUND_TIMEOUT_MS): Transport {
  const request = config.request;
  if (typeof request === 'function') {
    return (payload, signal) => withTimeout(signal, timeoutMs, async (inner) => accept(await request(payload, inner)));
  }
  const endpoint = config.endpoint ?? '';
  const headers = { ...(config.headers ?? {}) };
  return (payload, signal) =>
    withTimeout(signal, timeoutMs, async (inner) => {
      const view = doc.defaultView;
      const origin = view?.location?.origin;
      const fetcher = view?.fetch?.bind(view);
      if (!origin || origin === 'null' || typeof fetcher !== 'function') throw new AiTransportError('network');
      const url = new URL(endpoint, origin);
      // The configured path is validated; this holds even if the page's base were odd.
      if (url.origin !== origin) throw new AiTransportError('network');
      const response = await fetcher(url.href, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'same-origin',
        redirect: 'error',
        cache: 'no-store',
        referrerPolicy: 'same-origin',
        signal: inner,
      });
      if (!response.ok) throw new AiTransportError('status', response.status);
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new AiTransportError('invalid');
      }
      return accept(body);
    });
}
