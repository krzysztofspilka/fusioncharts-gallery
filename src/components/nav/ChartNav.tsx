import { CATEGORY_HOME, chartHref, groupsIn, type Category, type ChartMeta } from "@/lib/catalog";
import { MiniGlyph } from "@/components/MiniGlyph";
import { NavGroup, NavOverview, NavRow } from "@/components/nav/parts";
import { iconSprite } from "@/components/nav/sprite";

/** What the filter box looks in: the title, the chart type and the tags, as `matchesQuery` in the catalog does. */
const searchText = (chart: ChartMeta) => [chart.title, chart.type, ...chart.tags].join("\n").toLowerCase();

/** Every demo of FusionCharts or FusionStock, by group, for its fold in `DemoNav.astro`. Static HTML: `path` is the current page's address. */
export function ChartNav({ category, path }: { category: Category; path: string }) {
  const home = CATEGORY_HOME[category];
  const sprite = iconSprite(`nav-${category}`, "0 0 64 40");
  const groups = groupsIn(category).map((group) => ({
    group,
    rows: group.items.map((item) => ({ item, href: chartHref(item), glyph: sprite.icon(<MiniGlyph type={item.icon ?? item.type} />, "mt-px h-5 w-7 shrink-0") })),
  }));

  return (
    <>
      {sprite.symbols()}
      <NavOverview href={home.href} active={path === home.href} />
      {groups.map(({ group, rows }) => (
        <NavGroup key={group.id} label={group.label}>
          {rows.map(({ item, href, glyph }) => (
            <NavRow key={item.slug} href={href} active={path === href} glyph={glyph} search={searchText(item)}>
              {item.title}
            </NavRow>
          ))}
        </NavGroup>
      ))}
    </>
  );
}
