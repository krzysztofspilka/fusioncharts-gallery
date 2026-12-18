/**
 * Validators for ui.toolbar and ui.lang, in exact parity with FusionLens-Config.schema.json
 * (#/$defs/toolbar, #/$defs/lang; toolbar.test.ts proves it with ajv).
 *
 * Item ids are checked for their form only: an id this build does not know is not an
 * error, so a configuration written for a later version still starts. The toolbar reports
 * such an id as a warning and leaves it out (src/ui/toolbar-config.ts).
 *
 * One rule is deliberately stricter than the schema, which cannot describe functions:
 *   a custom item's onClick must be a function.
 * One is deliberately wider, because JSON cannot hold an element:
 *   target may be an Element as well as an element id.
 *
 * Also used by view.configure({ toolbar }), on its own path.
 */
import type { LensStrings, ToolbarConfig, ToolbarCustomItem, ToolbarEntry, Validation } from '../types';
import { TOOLBAR_ICON_NAMES, TOOLBAR_ITEM_IDS } from '../types';
import type { Sink } from './internal';
import { UNREADABLE, codePointLength, createSink, forEachItem, isArray, isObject, listOf, pointer, quote, readObject, setOwn, show } from './internal';

const TOOLBAR_KEYS = ['preset', 'items', 'hide', 'position', 'target', 'align', 'visibility', 'labels', 'density', 'appearance', 'initial', 'exportMenu'];
const CUSTOM_KEYS = ['id', 'label', 'icon', 'title', 'onClick'];
const PRESETS = ['full', 'analyst', 'viewer', 'compact', 'minimal'] as const;
const POSITIONS = ['top', 'bottom', 'left', 'right'] as const;
const ALIGNS = ['start', 'end'] as const;
const VISIBILITIES = ['always', 'hover', 'compact'] as const;
const LABELS = ['auto', 'icons', 'text'] as const;
const DENSITIES = ['comfortable', 'compact'] as const;
const VARIANTS = ['quiet', 'outlined', 'filled'] as const;

/** An item id: what the schema's #/$defs/toolbarId pattern accepts. */
export const RE_TOOLBAR_ID = /^[a-z][a-z0-9-]{0,31}$/;
const RE_TARGET_ID = /^[A-Za-z][A-Za-z0-9_:.-]{0,127}$/;
const RE_LANG_KEY = /^[a-z][A-Za-z0-9]{0,63}$/;
const MAX_ITEMS = 40;
const MAX_MENU = 20;
const LABEL_MAX = 64;
const TITLE_MAX = 200;
const LANG_MAX = 300;
const LANG_KEYS_MAX = 200;

interface At {
  path: string;
  subject: string;
}

function add(sink: Sink, code: string, at: At, message: string): void {
  sink.add({ code, path: at.path, message });
}

function given(entries: Map<string, unknown>, key: string): unknown {
  const value = entries.get(key);
  return value === UNREADABLE ? undefined : value;
}

function rejectUnknown(entries: Map<string, unknown>, allowed: readonly string[], at: At, sink: Sink): void {
  for (const key of entries.keys()) {
    if (allowed.includes(key)) continue;
    add(sink, 'unknown-option', { path: pointer(at.path, key), subject: '' }, `Unknown option ${quote(`${at.subject.replace(/^"|"$/g, '')}.${key}`)}. Allowed here: ${allowed.join(', ')}.`);
    if (sink.full) return;
  }
}

function checkEnum<T extends string>(value: unknown, allowed: readonly T[], at: At, sink: Sink): T | undefined {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) return value as T;
  add(sink, typeof value === 'string' ? 'invalid-value' : 'invalid-type', at, `${at.subject} must be ${listOf(allowed)}; got ${show(value)}.`);
  return undefined;
}

function checkText(value: unknown, max: number, at: At, sink: Sink): string | undefined {
  if (typeof value !== 'string') {
    add(sink, 'invalid-type', at, `${at.subject} must be text; got ${show(value)}.`);
    return undefined;
  }
  if (value.length === 0) {
    add(sink, 'invalid-value', at, `${at.subject} cannot be empty.`);
    return undefined;
  }
  if (value.length > max && codePointLength(value) > max) {
    add(sink, 'invalid-value', at, `${at.subject} must be at most ${max} characters long; got ${codePointLength(value)}.`);
    return undefined;
  }
  return value;
}

function checkId(value: unknown, at: At, sink: Sink): string | undefined {
  if (typeof value !== 'string') {
    add(sink, 'invalid-type', at, `${at.subject} must be an item id such as "check" or "export"; got ${show(value)}.`);
    return undefined;
  }
  if (!RE_TOOLBAR_ID.test(value)) {
    add(sink, 'invalid-value', at, `${at.subject} must be an item id: a lowercase letter, then up to 31 lowercase letters, digits or hyphens; got ${show(value)}.`);
    return undefined;
  }
  return value;
}

/** An element in a page, not a plain object that looks like one. */
function isElement(value: unknown): value is Element {
  if (typeof value !== 'object' || value === null) return false;
  try {
    return (value as Element).nodeType === 1 && typeof (value as Element).getAttribute === 'function' && Object.prototype.toString.call(value) !== '[object Object]';
  } catch {
    return false;
  }
}

function customItem(value: object, at: At, sink: Sink): ToolbarCustomItem | undefined {
  const entries = readObject(value, at.path, sink);
  if (!entries) return undefined;
  rejectUnknown(entries, CUSTOM_KEYS, at, sink);
  const before = sink.list.length;
  const item: Partial<ToolbarCustomItem> = {};
  const fieldAt = (key: string): At => ({ path: pointer(at.path, key), subject: `${at.subject.slice(0, -1)}.${key}"` });
  const missing = (key: string, what: string): void =>
    add(sink, 'missing-required', fieldAt(key), `${at.subject}: "${key}" is required: ${what}.`);

  const id = given(entries, 'id');
  if (id === undefined) missing('id', 'give the item an id such as "share"');
  else {
    const checked = checkId(id, fieldAt('id'), sink);
    if (checked !== undefined && (TOOLBAR_ITEM_IDS as readonly string[]).includes(checked)) {
      add(sink, 'reserved-id', fieldAt('id'), `${at.subject}: "id" is ${quote(checked)}, which is a built-in item. Give your own item another id, or list "${checked}" as a plain string.`);
    } else if (checked !== undefined) item.id = checked;
  }
  const label = given(entries, 'label');
  if (label === undefined) missing('label', 'the words the item shows and its accessible name');
  else {
    const checked = checkText(label, LABEL_MAX, fieldAt('label'), sink);
    if (checked !== undefined) item.label = checked;
  }
  const icon = given(entries, 'icon');
  if (icon !== undefined) {
    const checked = checkEnum(icon, TOOLBAR_ICON_NAMES, fieldAt('icon'), sink);
    if (checked !== undefined) item.icon = checked;
  }
  const title = given(entries, 'title');
  if (title !== undefined) {
    const checked = checkText(title, TITLE_MAX, fieldAt('title'), sink);
    if (checked !== undefined) item.title = checked;
  }
  const onClick = given(entries, 'onClick');
  if (onClick === undefined) missing('onClick', 'a function that runs when the item is pressed');
  else if (typeof onClick !== 'function') {
    // Stricter than the schema, which cannot describe a function.
    add(sink, 'invalid-handler', fieldAt('onClick'), `${at.subject}: "onClick" must be a function; got ${show(onClick)}.`);
  } else item.onClick = onClick as ToolbarCustomItem['onClick'];
  return sink.list.length === before ? (item as ToolbarCustomItem) : undefined;
}

function idList(value: unknown, at: At, sink: Sink, max: number, allowSeparator: boolean, allowCustom: boolean): ToolbarEntry[] | undefined {
  const what = allowCustom ? 'item ids, "|" separators and custom items' : allowSeparator ? 'item ids and "|" separators' : 'item ids';
  if (!isArray(value)) {
    add(sink, 'invalid-type', at, `${at.subject} must be an array of ${what}, for example ["check", "ask"]; got ${show(value)}.`);
    return undefined;
  }
  const before = sink.list.length;
  const list: ToolbarEntry[] = [];
  const length = forEachItem(value, at.path, sink, (item, index) => {
    const itemAt: At = { path: pointer(at.path, index), subject: `"${at.subject.slice(1, -1)}[${index}]"` };
    if (allowSeparator && item === '|') {
      list.push('|');
      return;
    }
    if (allowCustom && isObject(item)) {
      const custom = customItem(item, itemAt, sink);
      if (custom) list.push(custom);
      return;
    }
    if (typeof item !== 'string') {
      add(sink, 'invalid-type', itemAt, `${itemAt.subject} must be ${allowCustom ? 'an item id, "|" or a custom item { id, label, onClick }' : allowSeparator ? 'an item id or "|"' : 'an item id'}; got ${show(item)}.`);
      return;
    }
    const id = checkId(item, itemAt, sink);
    if (id !== undefined) list.push(id);
  });
  if (length > max) add(sink, 'too-many-items', at, `${at.subject} may list at most ${max} entries; got ${length}.`);
  return sink.list.length === before ? list : undefined;
}

/**
 * ui.toolbar, or a view's own toolbar settings. `base` is where it sits ("/ui/toolbar",
 * or "/toolbar" for view.configure). Returns undefined when anything in it is invalid.
 */
export function toolbarOptions(value: unknown, sink: Sink, base = '/ui/toolbar', name = 'ui.toolbar'): ToolbarConfig | undefined {
  const at = (key: string): At => ({ path: pointer(base, key), subject: `"${name}.${key}"` });
  if (!isObject(value)) {
    add(sink, 'invalid-type', { path: base, subject: name }, `"${name}" must be an object such as { "preset": "viewer" }; got ${show(value)}.`);
    return undefined;
  }
  const entries = readObject(value, base, sink);
  if (!entries) return undefined;
  const before = sink.list.length;
  rejectUnknown(entries, TOOLBAR_KEYS, { path: base, subject: `"${name}"` }, sink);
  const config: ToolbarConfig = {};

  const preset = given(entries, 'preset');
  if (preset !== undefined) {
    const checked = checkEnum(preset, PRESETS, at('preset'), sink);
    if (checked !== undefined) config.preset = checked;
  }
  const items = given(entries, 'items');
  if (items !== undefined) {
    const checked = idList(items, at('items'), sink, MAX_ITEMS, true, true);
    if (checked !== undefined) config.items = checked;
  }
  const hide = given(entries, 'hide');
  if (hide !== undefined) {
    const checked = idList(hide, at('hide'), sink, MAX_ITEMS, false, false);
    if (checked !== undefined) config.hide = checked as string[];
  }
  const exportMenu = given(entries, 'exportMenu');
  if (exportMenu !== undefined) {
    const checked = idList(exportMenu, at('exportMenu'), sink, MAX_MENU, true, false);
    if (checked !== undefined) config.exportMenu = checked as string[];
  }
  const position = given(entries, 'position');
  if (position !== undefined) {
    const checked = checkEnum(position, POSITIONS, at('position'), sink);
    if (checked !== undefined) config.position = checked;
  }
  const target = given(entries, 'target');
  if (target !== undefined) {
    if (isElement(target)) {
      // Wider than the schema: JSON cannot hold an element.
      config.target = target;
    } else if (typeof target !== 'string') {
      add(sink, 'invalid-type', at('target'), `"${name}.target" must be an element or the id of one, such as "app-header"; got ${show(target)}.`);
    } else if (!RE_TARGET_ID.test(target)) {
      add(sink, 'invalid-value', at('target'), `"${name}.target" must be an element id (a letter, then letters, digits, "-", "_", ":" or "."), without "#"; got ${show(target)}.`);
    } else config.target = target;
  }
  const align = given(entries, 'align');
  if (align !== undefined) {
    const checked = checkEnum(align, ALIGNS, at('align'), sink);
    if (checked !== undefined) config.align = checked;
  }
  const visibility = given(entries, 'visibility');
  if (visibility !== undefined) {
    const checked = checkEnum(visibility, VISIBILITIES, at('visibility'), sink);
    if (checked !== undefined) config.visibility = checked;
  }
  const labels = given(entries, 'labels');
  if (labels !== undefined) {
    const checked = checkEnum(labels, LABELS, at('labels'), sink);
    if (checked !== undefined) config.labels = checked;
  }
  const density = given(entries, 'density');
  if (density !== undefined) {
    const checked = checkEnum(density, DENSITIES, at('density'), sink);
    if (checked !== undefined) config.density = checked;
  }
  const appearance = given(entries, 'appearance');
  if (appearance !== undefined) {
    const appearanceAt = at('appearance');
    if (!isObject(appearance)) {
      add(sink, 'invalid-type', appearanceAt, `"${name}.appearance" must be an object such as { "variant": "outlined" }; got ${show(appearance)}.`);
    } else {
      const parts = readObject(appearance, appearanceAt.path, sink);
      if (parts) {
        rejectUnknown(parts, ['variant'], appearanceAt, sink);
        const variant = given(parts, 'variant');
        const out: NonNullable<ToolbarConfig['appearance']> = {};
        if (variant !== undefined) {
          const checked = checkEnum(variant, VARIANTS, { path: pointer(appearanceAt.path, 'variant'), subject: `"${name}.appearance.variant"` }, sink);
          if (checked !== undefined) out.variant = checked;
        }
        config.appearance = out;
      }
    }
  }
  const initial = given(entries, 'initial');
  if (initial !== undefined) {
    const checked = checkId(initial, at('initial'), sink);
    if (checked !== undefined) config.initial = checked;
  }
  return sink.list.length === before ? config : undefined;
}

/** ui.lang: plain-text overrides by key. Keys Lens does not use are reported later, as warnings. */
export function langOptions(value: unknown, sink: Sink): LensStrings | undefined {
  const at: At = { path: '/ui/lang', subject: '"ui.lang"' };
  if (!isObject(value)) {
    add(sink, 'invalid-type', at, `"ui.lang" must be an object of words by key, such as { "check": "Prüfen" }; got ${show(value)}.`);
    return undefined;
  }
  const entries = readObject(value, at.path, sink);
  if (!entries) return undefined;
  const before = sink.list.length;
  if (entries.size > LANG_KEYS_MAX) add(sink, 'too-many-items', at, `"ui.lang" may hold at most ${LANG_KEYS_MAX} keys; got ${entries.size}.`);
  const strings: Record<string, string> = {};
  for (const [key, entry] of entries) {
    if (sink.full) break;
    const keyAt: At = { path: pointer(at.path, key), subject: `"ui.lang.${key.slice(0, 64)}"` };
    if (!RE_LANG_KEY.test(key)) {
      add(sink, 'invalid-key', keyAt, `"ui.lang" has the key ${quote(key)}, which is not a key Lens uses: keys are camelCase words such as "copyBrief".`);
      continue;
    }
    // A key whose value is undefined counts as omitted.
    if (entry === UNREADABLE || entry === undefined) continue;
    const text = checkText(entry, LANG_MAX, keyAt, sink);
    if (text !== undefined) setOwn(strings, key, text);
  }
  return sink.list.length === before ? strings : undefined;
}

/** view.configure({ toolbar }): the same rules, reported at "/toolbar". */
export function validateToolbarConfig(input: unknown): Validation<ToolbarConfig> {
  const sink = createSink();
  const value = toolbarOptions(input, sink, '/toolbar', 'toolbar');
  return value !== undefined && sink.list.length === 0 ? { ok: true, value, diagnostics: [] } : { ok: false, diagnostics: sink.list };
}
