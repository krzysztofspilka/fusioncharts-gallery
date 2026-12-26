import settings from "@/lib/docs/reference/settings.json";
import { settingsPageOf } from "@/lib/docs/setting-types";

/** One setting of a chart, a data item or another part of the options. */
export interface Setting {
  /** Where it is on its chart type's page. The first of a name has the name itself, a second one the part it belongs to as well. */
  id: string;
  name: string;
  text: string;
  type: string;
  range: string;
  default: string;
  since: string;
}

export interface SettingGroup {
  label: string;
  /** Where the settings go in the data source, such as `chart` or `dataset`. `options` is beside the data source. */
  object: string;
  settings: Setting[];
}

const ENTRIES = settings.entries as [string, string, string, string, string, string][];
const GROUPS = settings.groups as [string, string][];
const CHARTS = settings.charts as unknown as Record<string, [number, number[]][]>;

function toSetting(entry: number, object: string, taken: Set<string>): Setting {
  const [name, text, type, range, fallback, since] = ENTRIES[entry];
  const key = name.toLowerCase();
  let id = taken.has(key) ? `${object.split(".").at(-1)}-${key}`.toLowerCase() : key;
  while (taken.has(id)) id += "-2";
  taken.add(id);
  return { id, name, text, type, range, default: fallback, since };
}

/** Every chart type with a settings page. Maps share one, under "map", which has an address of its own. */
export const SETTING_TYPES = Object.keys(CHARTS).filter((type) => type !== "map");

export function settingGroups(type: string): SettingGroup[] {
  const taken = new Set<string>();
  return (CHARTS[settingsPageOf(type)] ?? []).map(([group, ids]) => {
    const [label, object] = GROUPS[group];
    return { label, object, settings: ids.map((id) => toSetting(id, object, taken)) };
  });
}

/** One setting of a chart type by its name, in any case. `object` picks between two of the same name, such as a color of the chart and of an item. */
export function findSetting(type: string, name: string, object: string | null = null): (Setting & { object: string }) | null {
  const key = name.toLowerCase();
  const groups = settingGroups(type).filter((group) => !object || group.object === object || group.object.endsWith(`.${object}`));
  for (const group of groups) {
    const found = group.settings.find((setting) => setting.name.toLowerCase() === key);
    if (found) return { ...found, object: group.object };
  }
  return null;
}

/** Every setting's name, once, with the chart types that have it. */
export function settingIndex(): { name: string; text: string; types: string[] }[] {
  const index = new Map<string, { name: string; text: string; types: Set<string> }>();
  for (const type of SETTING_TYPES) {
    for (const [, ids] of CHARTS[type]) {
      for (const id of ids) {
        const [name, text] = ENTRIES[id];
        const key = name.toLowerCase();
        const entry = index.get(key) ?? { name, text, types: new Set() };
        entry.types.add(type);
        index.set(key, entry);
      }
    }
  }
  return [...index.values()].map((entry) => ({ ...entry, types: [...entry.types] })).sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
}

/** Where a group of settings goes in the options, written the way the code reads: `dataSource.dataset[].data[]`. */
export function placeOf(object: string): string {
  if (object === "options") return "the chart's options, beside dataSource";
  return `dataSource.${object}`;
}
