/** resolveLocale and resolveScope where there is no DOM (server rendering, workers, tests). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveLocale, resolveScope } from './index';

describe('without a document', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('has no global document in this environment', () => {
    expect(typeof document).toBe('undefined');
  });

  it('resolves "auto" from the runtime language, then en-US', () => {
    vi.stubGlobal('navigator', { language: 'sv-se' });
    expect(resolveLocale('auto')).toBe('sv-SE');
    vi.stubGlobal('navigator', undefined);
    expect(resolveLocale('auto')).toBe('en-US');
  });

  it('still canonicalizes a concrete tag', () => {
    vi.stubGlobal('navigator', undefined);
    expect(resolveLocale('en-gb')).toBe('en-GB');
  });

  it('fails closed on any scope, including an omitted one', () => {
    const omitted = resolveScope(undefined as unknown as Document, undefined);
    expect(omitted.ok).toBe(false);
    expect(!omitted.ok && omitted.diagnostic).toMatchObject({ code: 'invalid-scope', severity: 'error', path: '/scope' });
    expect(resolveScope(undefined as unknown as Document, '#app').ok).toBe(false);
  });

  it('works with any object that offers querySelectorAll', () => {
    const element = { id: 'app' };
    const doc = { querySelectorAll: (selector: string) => (selector === '#app' ? [element] : []) } as unknown as Document;
    expect(resolveScope(doc, '#app')).toEqual({ ok: true, root: element });
    expect(resolveScope(doc, '#other').ok).toBe(false);
    expect(resolveScope(doc, undefined)).toEqual({ ok: true, root: doc });
  });
});
