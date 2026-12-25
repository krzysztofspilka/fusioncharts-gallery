import { useSyncExternalStore } from "react";
import { isWithin, ROUTES } from "@/lib/routes";

/*
 * The site in other languages, through Weglot. Its script loads only when a reader opens the language menu, or comes
 * back with a language chosen before, so everyone else loads nothing from Weglot. The languages on offer are the ones
 * set in the Weglot dashboard.
 */

/** Weglot's public project key, set at build time. It is safe to publish: it only names the project. */
const API_KEY: string | undefined = import.meta.env.PUBLIC_WEGLOT_API_KEY || undefined;

/** Without a key the menu stays out of a build. The dev server shows it, with a note on what is missing. */
export const LANGUAGE_MENU: boolean = Boolean(API_KEY) || import.meta.env.DEV;

const SCRIPT_URL = "https://cdn.weglot.com/weglot.min.js";
/** Where Weglot keeps the reader's choice, in localStorage. */
const STORAGE_KEY = "wglang";
const SITE_LANGUAGE = "en";
/** Weglot reports a failed start only in the console, so the menu stops waiting after this long. */
const PATIENCE_MS = 10_000;

interface WeglotLanguage {
  language_to: string;
  custom_code?: string | null;
  enabled?: boolean;
}

interface WeglotApi {
  options: { language_from: string; languages?: WeglotLanguage[] };
  initialize: (options: Record<string, unknown>) => void;
  getLanguageName: (code: string) => string;
  getCurrentLang: () => string;
  switchTo: (code: string) => void;
  on: (event: "initialized" | "languageChanged", callback: (language: string) => void) => void;
}

declare global {
  interface Window {
    Weglot?: WeglotApi;
  }
}

export interface LanguageState {
  status: "idle" | "loading" | "ready" | "failed" | "no-key";
  languages: { code: string; name: string }[];
  current: string;
}

const INITIAL: LanguageState = { status: API_KEY ? "idle" : "no-key", languages: [], current: SITE_LANGUAGE };
let state = INITIAL;
const listeners = new Set<() => void>();

function update(next: Partial<LanguageState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLanguages(): LanguageState {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL);
}

function start(weglot: WeglotApi, path: string) {
  weglot.on("initialized", () => {
    const { language_from, languages = [] } = weglot.options;
    // With a refused key Weglot still starts, with no languages.
    if (!language_from) return update({ status: "failed" });
    const codes = [language_from, ...languages.filter((l) => l.enabled !== false).map((l) => l.custom_code || l.language_to)];
    update({ status: "ready", languages: codes.map((code) => ({ code, name: weglot.getLanguageName(code) })), current: weglot.getCurrentLang() });
  });
  weglot.on("languageChanged", (current) => update({ current }));
  // Dashboards and data source pages keep writing new text. Translating each change would use up the plan's words, so
  // there only the text on the page when it opens is translated.
  const live = isWithin(path, ROUTES.dashboards) || isWithin(path, ROUTES.dataSources);
  weglot.initialize({
    api_key: API_KEY,
    hide_switcher: true,
    inject_weglot_css: false,
    loading_bar: false,
    wait_transition: false,
    cache: true,
    dynamics: live ? [] : [{ value: "body" }],
    // Code must stay as written, and charts redraw their own text.
    excluded_blocks: ["pre", "code", ".fusioncharts-container", '[data-testid="fc-canvas"]'].map((value) => ({ value })),
  });
}

/** Loads Weglot and its languages, once. `path` is the current page's address. */
export function loadLanguages(path: string) {
  if (state.status !== "idle") return;
  update({ status: "loading" });
  const fail = () => {
    if (state.status === "loading") update({ status: "failed" });
  };
  const script = document.createElement("script");
  script.src = SCRIPT_URL;
  script.onload = () => (window.Weglot ? start(window.Weglot, path) : fail());
  script.onerror = fail;
  document.head.append(script);
  setTimeout(fail, PATIENCE_MS);
}

/** Loads Weglot for a reader who chose another language on an earlier page. */
export function resumeLanguage(path: string): () => void {
  let chosen: string | null = null;
  try {
    chosen = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage is blocked, so no choice was kept.
  }
  if (!chosen || chosen === SITE_LANGUAGE) return () => {};
  // React must find the English text it was built with, so this waits until every island has hydrated.
  const timer = setInterval(() => {
    if (document.querySelector("astro-island[ssr]")) return;
    clearInterval(timer);
    loadLanguages(path);
  }, 50);
  return () => clearInterval(timer);
}

export function switchLanguage(code: string) {
  window.Weglot?.switchTo(code);
}
