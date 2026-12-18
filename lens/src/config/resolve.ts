/**
 * Resolution of the two app options that depend on the page: the scope root and the
 * display locale.
 */
import type { Diagnostic, ResolveLocaleFn, ResolveScopeFn } from '../types';
import { canonicalLocale, quote, show } from './internal';

/** Used when neither the page nor the browser states a usable locale. */
export const FALLBACK_LOCALE = 'en-US';

function invalidScope(message: string): { ok: false; diagnostic: Diagnostic } {
  return { ok: false, diagnostic: { code: 'invalid-scope', severity: 'error', message, path: '/scope' } };
}

/**
 * Finds the one element a `scope` selector names. No selector means the whole document.
 * Anything else that is not exactly one element fails closed, so a typo can never widen
 * discovery to the whole page.
 */
export const resolveScope: ResolveScopeFn = (doc, selector) => {
  try {
    if (typeof doc !== 'object' || doc === null) {
      return invalidScope('No document is available to resolve "scope" in. Initialize FusionLens in the browser, after the document exists.');
    }
    if (selector === undefined) return { ok: true, root: doc };
    if (typeof selector !== 'string' || selector.length === 0) {
      return invalidScope(`"scope" must be a CSS selector for one element, such as "#customer-dashboard"; got ${show(selector)}. Nothing was attached.`);
    }
    let matches: ArrayLike<Element>;
    try {
      matches = doc.querySelectorAll(selector);
    } catch {
      return invalidScope(`"scope" is ${quote(selector)}, which is not a valid CSS selector. Nothing was attached.`);
    }
    const count = matches.length;
    const root = matches[0];
    if (count === 1 && root !== undefined && root !== null) return { ok: true, root };
    if (count > 1) {
      return invalidScope(`"scope" is ${quote(selector)}, which matches ${count} elements. It must match exactly one, for example an id selector. Nothing was attached.`);
    }
    return invalidScope(`"scope" is ${quote(selector)}, which matches no element in the document. Initialize after the container exists. Nothing was attached.`);
  } catch {
    return invalidScope('"scope" could not be resolved in this document. Nothing was attached.');
  }
};

function pageLocale(doc: Document | undefined): string | null {
  try {
    const page = doc ?? (typeof document === 'undefined' ? undefined : document);
    const lang = page?.documentElement?.getAttribute('lang');
    return typeof lang === 'string' ? canonicalLocale(lang.trim()) : null;
  } catch {
    return null;
  }
}

function browserLocale(): string | null {
  try {
    return typeof navigator === 'undefined' ? null : canonicalLocale(navigator.language);
  } catch {
    return null;
  }
}

/**
 * The locale used for display formatting. A concrete tag is returned in canonical form.
 * "auto" (or a tag that is not well formed) resolves to the page's `<html lang>`, then the
 * browser language, then "en-US". When `doc` is omitted the global document is used.
 */
export const resolveLocale: ResolveLocaleFn = (locale, doc) => {
  if (locale !== 'auto') {
    const canonical = canonicalLocale(locale);
    if (canonical !== null) return canonical;
  }
  return pageLocale(doc) ?? browserLocale() ?? FALLBACK_LOCALE;
};
