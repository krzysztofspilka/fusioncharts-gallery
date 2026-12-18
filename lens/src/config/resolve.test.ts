// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveLocale, resolveScope } from './index';

function page(html: string, lang?: string): Document {
  const doc = document.implementation.createHTMLDocument('test');
  doc.body.innerHTML = html;
  if (lang !== undefined) doc.documentElement.setAttribute('lang', lang);
  return doc;
}

describe('resolveScope', () => {
  const doc = page(`
    <main id="customer-dashboard" class="panel"><div class="chart"></div><div class="chart"></div></main>
    <aside class="panel" data-role="filters"></aside>
  `);

  it('resolves an omitted scope to the document', () => {
    expect(resolveScope(doc, undefined)).toEqual({ ok: true, root: doc });
    const result = resolveScope(doc, undefined);
    expect(result.ok && result.root).toBe(doc);
  });

  it('resolves a selector that matches exactly one element to that element', () => {
    const result = resolveScope(doc, '#customer-dashboard');
    expect(result.ok && result.root).toBe(doc.getElementById('customer-dashboard'));
    const byAttribute = resolveScope(doc, '[data-role="filters"]');
    expect(byAttribute.ok && byAttribute.root).toBe(doc.querySelector('aside'));
  });

  it('accepts a selector list when the whole list matches one element', () => {
    const result = resolveScope(doc, '#customer-dashboard, #missing');
    expect(result.ok && result.root).toBe(doc.getElementById('customer-dashboard'));
  });

  it('can resolve the root element itself', () => {
    const result = resolveScope(doc, 'html');
    expect(result.ok && result.root).toBe(doc.documentElement);
  });

  it('resolves in the document it is given, not the global one', () => {
    document.body.innerHTML = '<div id="only-global"></div>';
    expect(resolveScope(doc, '#only-global').ok).toBe(false);
    expect(resolveScope(document, '#only-global').ok).toBe(true);
    expect(resolveScope(document, '#customer-dashboard').ok).toBe(false);
    document.body.innerHTML = '';
  });

  it('fails closed when the selector matches nothing', () => {
    const result = resolveScope(doc, '#operations');
    expect(result).toEqual({
      ok: false,
      diagnostic: {
        code: 'invalid-scope',
        severity: 'error',
        path: '/scope',
        message: '"scope" is "#operations", which matches no element in the document. Initialize after the container exists. Nothing was attached.',
      },
    });
  });

  it('fails closed when the selector matches more than one element', () => {
    for (const selector of ['.panel', '.chart', 'div', '#customer-dashboard, aside', '*']) {
      const result = resolveScope(doc, selector);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.diagnostic).toMatchObject({ code: 'invalid-scope', severity: 'error', path: '/scope' });
        expect(result.diagnostic.message).toContain('It must match exactly one');
      }
    }
    const two = resolveScope(doc, '.panel');
    expect(!two.ok && two.diagnostic.message).toContain('which matches 2 elements');
  });

  it.each(['###', '', '   ', 'div[', '>>', ':not(', '#a b::'])('fails closed on the invalid selector %j', (selector) => {
    let result: ReturnType<typeof resolveScope> | undefined;
    expect(() => { result = resolveScope(doc, selector); }).not.toThrow();
    expect(result?.ok).toBe(false);
    if (result && !result.ok) {
      expect(result.diagnostic).toMatchObject({ code: 'invalid-scope', severity: 'error', path: '/scope' });
      expect(result.diagnostic.message).toContain('"scope"');
    }
  });

  it('names the selector that is not valid CSS', () => {
    const result = resolveScope(doc, 'div[');
    expect(!result.ok && result.diagnostic.message).toBe('"scope" is "div[", which is not a valid CSS selector. Nothing was attached.');
  });

  it('fails closed when querySelectorAll throws for any reason', () => {
    const broken = { querySelectorAll: () => { throw new TypeError('detached'); } } as unknown as Document;
    const result = resolveScope(broken, '#customer-dashboard');
    expect(result.ok).toBe(false);
    expect(!result.ok && result.diagnostic.code).toBe('invalid-scope');
  });

  it('fails closed on a selector that is not a string', () => {
    for (const selector of [null, 5, {}, ['#customer-dashboard'], true]) {
      const result = resolveScope(doc, selector as unknown as string);
      expect(result.ok).toBe(false);
      expect(!result.ok && result.diagnostic.code).toBe('invalid-scope');
    }
  });

  it('fails closed without a document', () => {
    for (const missing of [null, undefined, 5]) {
      for (const selector of [undefined, '#customer-dashboard']) {
        let result: ReturnType<typeof resolveScope> | undefined;
        expect(() => { result = resolveScope(missing as unknown as Document, selector); }).not.toThrow();
        expect(result?.ok).toBe(false);
        expect(result && !result.ok && result.diagnostic.code).toBe('invalid-scope');
      }
    }
  });

  it('keeps the message short for an enormous selector', () => {
    const result = resolveScope(doc, `#${'x'.repeat(50_000)}`);
    expect(!result.ok && result.diagnostic.message.length).toBeLessThan(300);
  });
});

describe('resolveLocale', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', { language: 'de-DE' });
    document.documentElement.removeAttribute('lang');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute('lang');
  });

  it('passes a concrete tag through in canonical form, whatever the page says', () => {
    const doc = page('', 'fr');
    expect(resolveLocale('en-US', doc)).toBe('en-US');
    expect(resolveLocale('en-us', doc)).toBe('en-US');
    expect(resolveLocale('zh-hans-cn', doc)).toBe('zh-Hans-CN');
    expect(resolveLocale('PT-br')).toBe('pt-BR');
  });

  it('resolves "auto" to the page language first', () => {
    expect(resolveLocale('auto', page('', 'fr-ca'))).toBe('fr-CA');
    expect(resolveLocale('auto', page('', 'ja'))).toBe('ja');
    expect(resolveLocale('auto', page('', '  es-419 '))).toBe('es-419');
  });

  it('falls back to the browser language when the page states none', () => {
    expect(resolveLocale('auto', page(''))).toBe('de-DE');
    expect(resolveLocale('auto', page('', ''))).toBe('de-DE');
    expect(resolveLocale('auto', page('', '   '))).toBe('de-DE');
  });

  it('falls back to the browser language when the page language is not a well-formed tag', () => {
    expect(resolveLocale('auto', page('', 'en_US'))).toBe('de-DE');
    expect(resolveLocale('auto', page('', '!!'))).toBe('de-DE');
    expect(resolveLocale('auto', page('', 'x'))).toBe('de-DE');
    expect(resolveLocale('auto', page('', 'en-US, fr'))).toBe('de-DE');
  });

  it('judges the page language by its form only: Intl falls back by itself for an unknown language', () => {
    expect(resolveLocale('auto', page('', 'english'))).toBe('english');
    expect(() => new Intl.NumberFormat(resolveLocale('auto', page('', 'english')))).not.toThrow();
  });

  it('canonicalizes the browser language', () => {
    vi.stubGlobal('navigator', { language: 'pt-br' });
    expect(resolveLocale('auto', page(''))).toBe('pt-BR');
  });

  it('falls back to en-US when neither the page nor the browser gives a valid tag', () => {
    for (const language of ['', 'C', 'en_US.UTF-8', undefined, null, 5]) {
      vi.stubGlobal('navigator', { language });
      expect(resolveLocale('auto', page(''))).toBe('en-US');
    }
    vi.stubGlobal('navigator', undefined);
    expect(resolveLocale('auto', page(''))).toBe('en-US');
    vi.stubGlobal('navigator', { get language(): string { throw new Error('blocked'); } });
    expect(resolveLocale('auto', page(''))).toBe('en-US');
  });

  it('uses the global document when none is passed', () => {
    document.documentElement.setAttribute('lang', 'nl-be');
    expect(resolveLocale('auto')).toBe('nl-BE');
    document.documentElement.removeAttribute('lang');
    expect(resolveLocale('auto')).toBe('de-DE');
  });

  it('prefers the document it is given over the global one', () => {
    document.documentElement.setAttribute('lang', 'nl');
    expect(resolveLocale('auto', page('', 'sv'))).toBe('sv');
  });

  it('resolves a tag that is not well formed like "auto", and never throws', () => {
    const doc = page('', 'it');
    for (const locale of ['en_US', '', 'AUTO', '!!', null, undefined, 5, {}]) {
      let resolved: string | undefined;
      expect(() => { resolved = resolveLocale(locale as string, doc); }).not.toThrow();
      expect(resolved).toBe('it');
    }
  });

  it('survives a document that cannot be read', () => {
    const broken = { get documentElement(): Element { throw new Error('detached'); } } as unknown as Document;
    expect(resolveLocale('auto', broken)).toBe('de-DE');
    expect(resolveLocale('auto', {} as Document)).toBe('de-DE');
  });

  it('always returns a tag Intl accepts', () => {
    for (const lang of ['fr-ca', 'english', 'en_US', '', 'zz-ZZ']) {
      const resolved = resolveLocale('auto', page('', lang));
      expect(() => new Intl.NumberFormat(resolved)).not.toThrow();
      expect(Intl.getCanonicalLocales(resolved)).toEqual([resolved]);
    }
  });
});
