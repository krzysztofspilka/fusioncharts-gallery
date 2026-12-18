/**
 * Light or dark, following the host. In order:
 *
 * 1. A single explicit `color-scheme`, computed on the Lens element, so a value set on
 *    `:root`, `body` or any ancestor counts. Then the page's `<meta name="color-scheme">`.
 * 2. What the host actually paints: the nearest ancestor with a background color decides,
 *    by its luminance. A page that turns dark in a `prefers-color-scheme` media query is
 *    followed this way, and a page that stays light is not darkened by the viewer's
 *    system setting.
 * 3. When nothing tells (the host allows both schemes and paints no background, or paints
 *    the page with an image), the viewer's `prefers-color-scheme`.
 * 4. Otherwise light: a page that declares no scheme and paints nothing is on the
 *    browser's white canvas.
 */
import type { ThemeName } from './styles';

const DARK_QUERY = '(prefers-color-scheme: dark)';
/** Below this relative luminance white text reads better than black: a dark surface. */
const DARK_LUMINANCE = 0.18;

function schemes(value: string | null | undefined): ThemeName[] {
  return (value ?? '')
    .toLowerCase()
    .split(/\s+/)
    .filter((token): token is ThemeName => token === 'light' || token === 'dark');
}

/** Luminance and alpha of a computed color, or null when the notation is not understood. */
function readColor(value: string): { luminance: number; alpha: number } | null {
  const text = value.trim().toLowerCase();
  if (text === '' || text === 'transparent') return { luminance: 1, alpha: 0 };
  let scale = 255;
  let match = /^rgba?\(([^)]+)\)$/.exec(text);
  if (!match) {
    match = /^color\(srgb\s+([^)]+)\)$/.exec(text);
    scale = 1;
  }
  if (!match) return null;
  const parts = (match[1] as string)
    .split(/[\s,/]+/)
    .filter((part) => part !== '')
    .map((part) => Number.parseFloat(part));
  if (parts.length < 3 || parts.some((part) => Number.isNaN(part))) return null;
  const [red, green, blue] = parts.slice(0, 3).map((part) => {
    const unit = Math.min(1, Math.max(0, part / scale));
    return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return { luminance: 0.2126 * red + 0.7152 * green + 0.0722 * blue, alpha: parts[3] ?? 1 };
}

/** The theme of the surface `target` sits on; null when no ancestor paints a color. */
function surfaceTheme(view: Window, target: Element): ThemeName | 'unknown' | null {
  let node: Element | null = target;
  for (let depth = 0; node && depth < 64; depth += 1) {
    const color = readColor(view.getComputedStyle(node).backgroundColor);
    if (color === null) return 'unknown';
    if (color.alpha >= 0.5) return color.luminance < DARK_LUMINANCE ? 'dark' : 'light';
    const root = node.getRootNode();
    node = node.parentElement ?? ('host' in root ? (root as ShadowRoot).host : null);
  }
  return null;
}

function paintsImage(view: Window, element: Element | null): boolean {
  if (!element) return false;
  const image = view.getComputedStyle(element).backgroundImage;
  return image !== '' && image !== 'none';
}

export function resolveTheme(doc: Document, target: Element): ThemeName {
  const view = doc.defaultView;
  if (!view) return 'light';
  try {
    const declared = schemes(view.getComputedStyle(target).getPropertyValue('color-scheme'));
    if (declared.length === 1) return declared[0] as ThemeName;
    const meta = schemes(doc.querySelector('meta[name="color-scheme"]')?.getAttribute('content'));
    if (declared.length === 0 && meta.length === 1) return meta[0] as ThemeName;

    const surface = surfaceTheme(view, target);
    if (surface === 'light' || surface === 'dark') return surface;

    const eitherScheme = declared.length === 2 || meta.length === 2;
    const undecided =
      surface === 'unknown' || eitherScheme || paintsImage(view, doc.body) || paintsImage(view, doc.documentElement);
    if (undecided && typeof view.matchMedia === 'function') return view.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
  } catch {
    // Fall through to light.
  }
  return 'light';
}

interface Watcher {
  target: () => Element;
  apply: (theme: ThemeName) => void;
}

interface DocumentWatch {
  watchers: Set<Watcher>;
  stop(): void;
}

const watches = new WeakMap<Document, DocumentWatch>();

function startWatch(doc: Document): DocumentWatch {
  const watchers = new Set<Watcher>();
  const refresh = (): void => {
    for (const watcher of watchers) watcher.apply(resolveTheme(doc, watcher.target()));
  };
  const view = doc.defaultView;

  let query: MediaQueryList | null = null;
  try {
    query = view && typeof view.matchMedia === 'function' ? view.matchMedia(DARK_QUERY) : null;
  } catch {
    query = null;
  }
  // Safari before 14 has addListener only.
  const modern = query !== null && typeof query.addEventListener === 'function';
  if (query) {
    if (modern) query.addEventListener('change', refresh);
    else if (typeof query.addListener === 'function') query.addListener(refresh);
  }

  // A theme switch in the host usually changes a class or attribute on <html> or <body>.
  let observer: MutationObserver | null = null;
  if (view && typeof view.MutationObserver === 'function') {
    observer = new view.MutationObserver(refresh);
    observer.observe(doc.documentElement, { attributes: true });
    if (doc.body) observer.observe(doc.body, { attributes: true });
  }

  return {
    watchers,
    stop() {
      if (query) {
        if (modern) query.removeEventListener('change', refresh);
        else if (typeof query.removeListener === 'function') query.removeListener(refresh);
      }
      observer?.disconnect();
    },
  };
}

/**
 * Apply the theme now and again whenever the host's mode may have changed: the viewer's
 * system setting, or an attribute of `<html>` or `<body>`. `target` is the element whose
 * surroundings decide (a function when that can change). All watchers in a document
 * share one media-query listener and one observer, released when the last watcher stops.
 * Returns the stop function.
 */
export function watchTheme(
  doc: Document,
  target: Element | (() => Element),
  apply: (theme: ThemeName) => void,
): () => void {
  let watch = watches.get(doc);
  if (!watch) {
    watch = startWatch(doc);
    watches.set(doc, watch);
  }
  const watcher: Watcher = { target: typeof target === 'function' ? target : () => target, apply };
  watch.watchers.add(watcher);
  apply(resolveTheme(doc, watcher.target()));
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    const active = watches.get(doc);
    if (!active) return;
    active.watchers.delete(watcher);
    if (active.watchers.size === 0) {
      active.stop();
      watches.delete(doc);
    }
  };
}
