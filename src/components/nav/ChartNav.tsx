import { useMemo, useState } from "react";
import { CATEGORY_HOME, chartHref, groupsIn, matchesQuery, type Category } from "@/lib/catalog";
import { Sidebar } from "@/components/site/Sidebar";
import { MiniGlyph } from "@/components/MiniGlyph";
import { NavEmpty, NavHeading, NavOverview, NavRow, NavSearch } from "@/components/nav/parts";

/** The Charts or Stock sidebar, an island on every page of that category. `path` is the current page's address. */
export function ChartSidebar({ category, path }: { category: Category; path: string }) {
  return <Sidebar section={category} nav={(onNavigate) => <ChartNav category={category} path={path} onNavigate={onNavigate} />} />;
}

/** Every demo in the category, by group. */
function ChartNav({ category, path, onNavigate }: { category: Category; path: string; onNavigate?: () => void }) {
  const [query, setQuery] = useState("");
  const home = CATEGORY_HOME[category];

  const groups = useMemo(() => {
    const sections = groupsIn(category);
    if (!query.trim()) return sections;
    return sections.map((g) => ({ ...g, items: g.items.filter((c) => matchesQuery(c, query)) })).filter((g) => g.items.length > 0);
  }, [query, category]);

  return (
    <>
      <NavSearch value={query} onChange={setQuery} placeholder="Search chart or tag" label="Search charts" />
      <nav aria-label="Chart catalog" className="flex-1 overflow-y-auto px-2 pb-6">
        <NavOverview href={home.href} active={path === home.href} onClick={onNavigate} />
        {groups.length === 0 ? (
          <NavEmpty>No charts match “{query}”.</NavEmpty>
        ) : (
          groups.map((group) => (
            <div key={group.id} className="mb-3">
              <NavHeading>{group.label}</NavHeading>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.slug}>
                    <NavRow
                      href={chartHref(item)}
                      active={path === chartHref(item)}
                      glyph={<MiniGlyph type={item.icon ?? item.type} className="mt-0.5 h-4 w-6 shrink-0" />}
                      onClick={onNavigate}
                    >
                      {item.title}
                    </NavRow>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </nav>
    </>
  );
}
