import type { APIRoute } from "astro";
import { settingIndex } from "@/lib/docs/reference";
import { plainText } from "@/lib/docs/render";
import type { SettingEntry } from "@/lib/docs/search-index";

/** The chart type a result opens on: a common one that has the setting, so the page is one most readers know. */
const COMMON = ["column2d", "mscolumn2d", "msline", "stackedcolumn2d", "mscombidy2d", "pie2d", "scatter", "angulargauge", "gantt"];

/** Every setting's name, for the search on the settings page. */
export const GET: APIRoute = () => {
  const entries = settingIndex().map(({ name, text, types }): SettingEntry => [name, plainText(text), types.length, COMMON.find((type) => types.includes(type)) ?? types[0]]);
  return new Response(JSON.stringify(entries), { headers: { "Content-Type": "application/json; charset=utf-8" } });
};
