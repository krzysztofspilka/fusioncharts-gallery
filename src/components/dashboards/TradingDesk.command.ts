import { SECURITIES } from "@/components/dashboards/TradingDesk.data";

/** The command bar's functions: a short code, a plain name and the panel it opens. */
interface Fn {
  code: string;
  name: string;
  panel: string;
}

const FUNCTIONS: Fn[] = [
  { code: "CHART", name: "Daily chart", panel: "chart" },
  { code: "INTRA", name: "Intraday chart", panel: "intraday" },
  { code: "BOOK", name: "Order book", panel: "book" },
  { code: "VOL", name: "Option volatility", panel: "vol" },
  { code: "MAP", name: "Market map", panel: "map" },
  { code: "MOVERS", name: "Market movers", panel: "movers" },
  { code: "CLOSES", name: "Daily closes", panel: "world" },
  { code: "NEWS", name: "News", panel: "news" },
  { code: "FED", name: "Fed decisions", panel: "calendar" },
  { code: "CURVE", name: "Yield curve", panel: "curve" },
  { code: "FX", name: "Currency matrix", panel: "fx" },
  { code: "POS", name: "Positions", panel: "blotter" },
  { code: "ALERTS", name: "Alerts", panel: "alerts" },
  { code: "BUY", name: "Buy ticket", panel: "ticket" },
  { code: "SELL", name: "Sell ticket", panel: "ticket" },
];

export interface Command {
  symbol?: string;
  fn?: Fn;
  order?: { side: "buy" | "sell"; qty?: number; limit?: number };
}

export type Parsed = { ok: true; command: Command } | { ok: false; token: string };

function quantity(token: string): number | null {
  const m = /^(\d+(?:\.\d+)?)(K|M)?$/.exec(token);
  if (!m) return null;
  const n = Number(m[1]) * (m[2] === "K" ? 1000 : m[2] === "M" ? 1_000_000 : 1);
  return Number.isFinite(n) ? n : null;
}

/** Each instrument by its code and by its screen label without the slash or spaces: EURUSD, US10Y, USGAS. */
const ALIASES = new Map(SECURITIES.flatMap((s) => [[s.symbol, s.symbol] as const, [s.label.toUpperCase().replace(/[/\s]/g, ""), s.symbol] as const]));

function byName(token: string): string | null {
  if (token.length < 3) return null;
  const hit = SECURITIES.find((s) => s.name.toUpperCase().startsWith(token));
  return hit ? hit.symbol : null;
}

/** Reads a command such as `EURUSD`, `NEWS`, `BRENT VOL` or `BUY 5M EUR/USD 1.0850`. */
export function parse(text: string): Parsed | null {
  const tokens = text.toUpperCase().replace(/\//g, "").replace(/[@,$]/g, " ").split(/\s+/).filter(Boolean);
  if (!tokens.length) return null;
  const command: Command = {};
  for (const t of tokens) {
    if (t === "AT" || t === "GO") continue;
    const alias = ALIASES.get(t);
    if (alias) {
      command.symbol = alias;
      continue;
    }
    if (t === "BUY" || t === "B" || t === "SELL" || t === "S") {
      command.order = { side: t.startsWith("B") ? "buy" : "sell" };
      command.fn = FUNCTIONS.find((f) => f.code === (t.startsWith("B") ? "BUY" : "SELL"));
      continue;
    }
    const fn = FUNCTIONS.find((f) => f.code === t);
    if (fn) {
      command.fn = fn;
      continue;
    }
    const n = quantity(t);
    if (n !== null && command.order) {
      if (command.order.qty === undefined) command.order.qty = Math.round(n);
      else command.order.limit = n;
      continue;
    }
    const named = byName(t);
    if (named) {
      command.symbol = named;
      continue;
    }
    return { ok: false, token: t };
  }
  return { ok: true, command };
}

export interface Suggestion {
  id: string;
  /** Replaces the last word typed. */
  insert: string;
  code: string;
  label: string;
}

/** Suggestions for the last word typed. */
export function suggest(text: string): Suggestion[] {
  const words = text.toUpperCase().split(/\s+/);
  const last = words[words.length - 1].replace(/\//g, "");
  if (!last) return [];
  const out: Suggestion[] = [];
  for (const s of SECURITIES) {
    const plain = s.label.toUpperCase().replace(/[/\s]/g, "");
    if (s.symbol.startsWith(last) || plain.startsWith(last) || (last.length >= 2 && s.name.toUpperCase().includes(last))) out.push({ id: `s-${s.symbol}`, insert: s.symbol, code: s.label, label: s.name });
  }
  for (const f of FUNCTIONS) {
    if (f.code.startsWith(last) || (last.length >= 3 && f.name.toUpperCase().includes(last))) out.push({ id: `f-${f.code}`, insert: f.code, code: f.code, label: f.name });
  }
  return out.slice(0, 7);
}

/** The text after choosing a suggestion: the last word becomes the suggestion. */
export function complete(text: string, s: Suggestion): string {
  const words = text.trim().split(/\s+/);
  words[words.length - 1] = s.insert;
  return words.join(" ");
}
