/**
 * ui.toolbar resolved for one view: the preset expanded, `items` and `hide` applied,
 * separators tidied, and each choice defaulted. Pure: no DOM.
 *
 * What this build cannot do is never an error here. An id it does not know, an item the
 * view cannot have (a review where there is none, an image on a table) or an `initial` that
 * is not on the strip is left out, and an id it does not know is reported as a warning.
 */
import type {
  Diagnostic, EntryMode, ToolbarConfig, ToolbarCustomItem, ToolbarDensity, ToolbarExportItemId, ToolbarItemId,
  ToolbarLabels, ToolbarPosition, ToolbarPreset, ToolbarVariant, ToolbarView, ToolbarVisibility,
} from '../types';
import { TOOLBAR_EXPORT_ITEM_IDS, TOOLBAR_IMAGE_FORMATS, TOOLBAR_ITEM_IDS } from '../types';

interface PresetDefinition {
  readonly items: readonly string[];
  readonly exportMenu?: readonly string[];
  readonly visibility?: ToolbarVisibility;
  readonly labels?: ToolbarLabels;
  readonly density?: ToolbarDensity;
  readonly align?: 'start' | 'end';
}

const FULL = ['lens', '|', 'check', 'estimate', 'ask', '|', 'chart', 'table', 'figures', 'population', 'evidence', 'export', 'review', 'fullscreen', 'more'];

/** Every Export item, in the order the menu lists them. Image items appear on a host chart only. */
export const DEFAULT_EXPORT_MENU: readonly string[] = ['copy-brief', 'download-brief', 'csv', 'mapping', '|', ...TOOLBAR_IMAGE_FORMATS, 'print'];
/** The brief and the picture: PNG, SVG and PDF (no JPEG beside the PNG), and print. */
const VIEWER_EXPORT_MENU: readonly string[] = ['copy-brief', 'download-brief', '|', ...TOOLBAR_IMAGE_FORMATS.filter((format) => format !== 'jpeg'), 'print'];

/**
 * The named sets. Each is a complete list; `hide` takes items out of one without
 * restating it, and `items` replaces its list.
 */
export const TOOLBAR_PRESETS: Readonly<Record<ToolbarPreset, PresetDefinition>> = {
  /** Everything, in the order of a decision: open, check or ask, look, prove, take away. */
  full: { items: FULL },
  /** The checking work, with the estimates beside it: no key-figure tiles and no fullscreen. */
  analyst: { items: ['lens', '|', 'check', 'estimate', 'ask', '|', 'chart', 'table', 'population', 'evidence', 'export', 'review', 'more'] },
  /** Reading, not working: ask, the key figures, the brief and the picture to take away. No estimates: a viewer asks for one in the chat. */
  viewer: {
    items: ['lens', '|', 'ask', '|', 'chart', 'figures', 'population', 'export', 'fullscreen'],
    exportMenu: VIEWER_EXPORT_MENU,
  },
  /** Everything, folded behind the Lens mark until the viewer opens it. */
  compact: { items: FULL, visibility: 'compact' },
  /** A few icons gathered at the end of the row. */
  minimal: { items: ['lens', 'ask', 'export', 'more'], labels: 'icons', density: 'compact', align: 'end' },
};

/** Items `initial` may name: a view to show, or something that opens. */
const OPENABLE = new Set(['check', 'estimate', 'ask', 'chart', 'table', 'figures', 'evidence', 'export', 'review', 'more']);
const BUILT_IN = new Set<string>(TOOLBAR_ITEM_IDS);
const EXPORT_IDS = new Set<string>(TOOLBAR_EXPORT_ITEM_IDS);
const VIEW_IDS: readonly ToolbarView[] = ['chart', 'table', 'figures'];

export type ToolbarSlot =
  | { readonly kind: 'item'; readonly id: Exclude<ToolbarItemId, 'chart' | 'table' | 'figures'> }
  /** The Chart, Table and Figures switch, where the first of them is listed. */
  | { readonly kind: 'views' }
  | { readonly kind: 'custom'; readonly item: ToolbarCustomItem }
  | { readonly kind: 'separator' };

export interface ResolvedToolbar {
  readonly slots: readonly ToolbarSlot[];
  /** The views in the switch, in order; fewer than two means there is no switch. */
  readonly views: readonly ToolbarView[];
  readonly exportMenu: readonly (ToolbarExportItemId | '|')[];
  readonly position: ToolbarPosition;
  readonly align: 'start' | 'end';
  readonly visibility: ToolbarVisibility;
  readonly labels: ToolbarLabels;
  readonly density: ToolbarDensity;
  readonly variant: ToolbarVariant;
  readonly target: Element | string | null;
  readonly initial: string | null;
  readonly diagnostics: readonly Diagnostic[];
}

export interface ToolbarContext {
  /** The views this subject has (a table's own rows are its "chart"). */
  readonly views: readonly ToolbarView[];
  /** The view takes part in a review. */
  readonly review: boolean;
  /** The view has estimates to offer (the Estimate menu). */
  readonly estimate?: boolean;
  /** The browser can show an element full screen. */
  readonly fullscreen: boolean;
  /** Image formats the subject can be saved in, and whether it prints itself. */
  readonly image: { readonly formats: readonly string[]; readonly print: boolean } | null;
  /** The installation's ui.entry, which sets the visibility when ui.toolbar does not. */
  readonly entry?: EntryMode;
}

const isCustom = (entry: unknown): entry is ToolbarCustomItem =>
  typeof entry === 'object' && entry !== null && typeof (entry as ToolbarCustomItem).id === 'string';

function warn(path: string, message: string): Diagnostic {
  return { code: 'toolbar-ignored', severity: 'warning', message, path };
}

/** Drop separators at either end and any that follow another. */
function tidy<T>(list: readonly T[], isSeparator: (item: T) => boolean): T[] {
  const out: T[] = [];
  for (const item of list) {
    if (isSeparator(item) && (out.length === 0 || isSeparator(out[out.length - 1] as T))) continue;
    out.push(item);
  }
  while (out.length > 0 && isSeparator(out[out.length - 1] as T)) out.pop();
  return out;
}

export function resolveToolbar(config: ToolbarConfig | null | undefined, context: ToolbarContext): ResolvedToolbar {
  const given = config ?? {};
  const diagnostics: Diagnostic[] = [];
  const preset = TOOLBAR_PRESETS[given.preset ?? 'full'] ?? TOOLBAR_PRESETS.full;
  const listed: readonly unknown[] = given.items ?? preset.items;
  const itemsPath = given.items ? '/ui/toolbar/items' : '';

  const hidden = new Set<string>();
  (given.hide ?? []).forEach((id, index) => {
    if (typeof id !== 'string') return;
    const known = BUILT_IN.has(id) || listed.some((entry) => isCustom(entry) && entry.id === id);
    if (!known) diagnostics.push(warn(`/ui/toolbar/hide/${index}`, `The toolbar has no item "${id}" to hide, so "hide" ignores it.`));
    hidden.add(id);
  });

  const available = (id: string): boolean => {
    if (id === 'review') return context.review;
    if (id === 'estimate') return context.estimate === true;
    if (id === 'fullscreen') return context.fullscreen;
    if (id === 'chart' || id === 'table' || id === 'figures') return context.views.includes(id);
    return true;
  };

  const slots: ToolbarSlot[] = [];
  const seen = new Set<string>();
  const views: ToolbarView[] = [];
  listed.forEach((entry, index) => {
    const at = itemsPath === '' ? '/ui/toolbar/preset' : `${itemsPath}/${index}`;
    if (entry === '|') {
      slots.push({ kind: 'separator' });
      return;
    }
    if (isCustom(entry)) {
      if (seen.has(entry.id)) {
        diagnostics.push(warn(at, `The toolbar lists the item "${entry.id}" more than once; only the first is shown.`));
        return;
      }
      seen.add(entry.id);
      if (!hidden.has(entry.id)) slots.push({ kind: 'custom', item: entry });
      return;
    }
    if (typeof entry !== 'string') return;
    if (!BUILT_IN.has(entry)) {
      diagnostics.push(warn(at, `This build of Lens has no toolbar item "${entry}", so it is left out.`));
      return;
    }
    if (seen.has(entry)) {
      diagnostics.push(warn(at, `The toolbar lists the item "${entry}" more than once; only the first is shown.`));
      return;
    }
    seen.add(entry);
    if (hidden.has(entry) || !available(entry)) return;
    if (entry === 'chart' || entry === 'table' || entry === 'figures') {
      if (views.length === 0) slots.push({ kind: 'views' });
      views.push(entry);
      return;
    }
    slots.push({ kind: 'item', id: entry as Exclude<ToolbarItemId, 'chart' | 'table' | 'figures'> });
  });
  // A switch to the table or the figures always has the way back to the chart.
  if (views.length > 0 && !views.includes('chart') && context.views.includes('chart')) views.unshift('chart');
  const switchShown = views.length >= 2;
  const tidied = tidy(
    slots.filter((slot) => slot.kind !== 'views' || switchShown),
    (slot) => slot.kind === 'separator',
  );

  // The Export menu: its own list, with only what this subject can give.
  const menuGiven = given.exportMenu ?? preset.exportMenu ?? DEFAULT_EXPORT_MENU;
  const menu: (ToolbarExportItemId | '|')[] = [];
  const menuSeen = new Set<string>();
  menuGiven.forEach((id, index) => {
    if (id === '|') {
      menu.push('|');
      return;
    }
    if (typeof id !== 'string') return;
    if (!EXPORT_IDS.has(id)) {
      diagnostics.push(warn(`/ui/toolbar/exportMenu/${index}`, `The Export menu has no item "${id}" in this build, so it is left out.`));
      return;
    }
    if (menuSeen.has(id)) return;
    menuSeen.add(id);
    const image = context.image;
    const picture = (TOOLBAR_IMAGE_FORMATS as readonly string[]).includes(id);
    if (id === 'print' ? !image?.print : picture && !image?.formats.includes(id as (typeof TOOLBAR_IMAGE_FORMATS)[number])) return;
    menu.push(id as ToolbarExportItemId);
  });

  const entryVisibility: ToolbarVisibility | undefined =
    context.entry === 'hover' ? 'hover' : context.entry === 'button' ? 'compact' : undefined;
  const visibility = given.visibility ?? entryVisibility ?? preset.visibility ?? 'always';

  let initial: string | null = null;
  if (typeof given.initial === 'string') {
    const onStrip = given.initial === 'chart' || given.initial === 'table' || given.initial === 'figures'
      ? views.includes(given.initial) && switchShown
      : tidied.some((slot) => slot.kind === 'item' && slot.id === given.initial);
    if (OPENABLE.has(given.initial) && onStrip) initial = given.initial;
    else diagnostics.push(warn('/ui/toolbar/initial', `"initial" is "${given.initial}", which is not an item on this toolbar that can open, so nothing opens on load.`));
  }

  return {
    slots: tidied,
    views: switchShown ? views : [],
    exportMenu: tidy(menu, (id) => id === '|'),
    position: given.position ?? 'top',
    align: given.align ?? preset.align ?? 'start',
    visibility,
    labels: given.labels ?? preset.labels ?? 'auto',
    density: given.density ?? preset.density ?? 'comfortable',
    variant: given.appearance?.variant ?? 'quiet',
    target: given.target ?? null,
    initial,
    diagnostics,
  };
}

/** The installation's settings with a view's own on top: the keys a view gives replace the installation's. */
export function mergeToolbar(base: ToolbarConfig | undefined, own: ToolbarConfig | null | undefined): ToolbarConfig | undefined {
  if (!own) return base;
  const inherited: ToolbarConfig = { ...(base ?? {}) };
  // A view that names its own preset takes that preset's list, not the installation's.
  if (own.preset !== undefined) {
    delete inherited.items;
    delete inherited.hide;
    delete inherited.exportMenu;
  }
  const merged: ToolbarConfig = { ...inherited, ...own };
  if (base?.appearance || own.appearance) merged.appearance = { ...(base?.appearance ?? {}), ...(own.appearance ?? {}) };
  return merged;
}

export { VIEW_IDS };
