import { useDeferredValue, useEffect, useState } from "react";
import { SearchIcon } from "@/components/Icon";
import { withBase } from "@/lib/base-path";
import { settingsHref } from "@/lib/docs/outline";
import { typeName } from "@/lib/docs/type-names";
import type { SettingEntry } from "@/lib/docs/search-index";

const SHOWN = 40;

/** Names that start with the words first, then names that hold them, then settings described with them. */
function match(entries: SettingEntry[], query: string): SettingEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const joined = words.join("");
  const rank = ([name, text]: SettingEntry) => {
    const key = name.toLowerCase();
    if (key.startsWith(joined)) return key === joined ? 0 : 1;
    if (words.every((word) => key.includes(word))) return 2;
    return words.every((word) => key.includes(word) || text.toLowerCase().includes(word)) ? 3 : 4;
  };
  return entries.map((entry) => ({ entry, at: rank(entry) })).filter(({ at }) => at < 4).sort((a, b) => a.at - b.at || a.entry[0].length - b.entry[0].length).map(({ entry }) => entry);
}

/** A search over every setting of every chart type. The list loads with the first look at the box. */
export function SettingFinder() {
  const [entries, setEntries] = useState<SettingEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  useEffect(() => {
    let active = true;
    fetch(withBase("/docs/api/settings.json")).then((response) => response.json()).then((list: SettingEntry[]) => active && setEntries(list), () => active && setEntries([]));
    const asked = new URLSearchParams(location.search).get("q");
    if (asked) queueMicrotask(() => active && setQuery(asked));
    return () => {
      active = false;
    };
  }, []);

  const found = entries ? match(entries, deferred) : [];
  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Find a setting</span>
        <SearchIcon size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-dim" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Try numberPrefix, or rounded corners"
          autoComplete="off"
          spellCheck={false}
          className="pop-field h-14 w-full pl-12 pr-4 text-lg"
        />
      </label>
      {deferred.trim() && entries && (
        <div className="mt-4">
          <p className="text-sm text-muted" role="status">
            {found.length === 0 ? "No settings match." : found.length === 1 ? "1 setting" : `${found.length} settings`}
          </p>
          {found.length > 0 && (
            <ul className="mt-2 !list-none overflow-hidden rounded-xl border border-line bg-surface !pl-0">
              {found.slice(0, SHOWN).map(([name, text, count, type]) => (
                  <li key={name} className="!mt-0 border-line not-first:border-t">
                    <a href={withBase(`${settingsHref(type)}#${name.toLowerCase()}`)} className="block px-4 py-3 !font-normal !no-underline hover:bg-surface2">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <code className="!bg-transparent !p-0 text-sm font-semibold text-ink">{name}</code>
                        <span className="text-note text-muted">{count === 1 ? typeName(type) : `${count} chart types`}</span>
                      </span>
                      <span className="mt-0.5 block text-[0.9375rem] leading-6 text-muted">{text}</span>
                    </a>
                  </li>
              ))}
            </ul>
          )}
          {found.length > SHOWN && <p className="mt-3 text-sm text-muted">Type more to narrow the list.</p>}
        </div>
      )}
    </div>
  );
}
