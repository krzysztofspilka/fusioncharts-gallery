import { KINDS, rivalsOf } from "@/lib/comparisons";
import { withBase } from "@/lib/base-path";
import { DYNAMIC_TITLE } from "@/lib/comparisons/dynamic";
import { DYNAMIC_PATH, comparisonHref } from "@/lib/comparisons/paths";
import { ColumnsIcon } from "@/components/Icon";
import type { Library } from "@/lib/comparisons/types";
import { ROUTES } from "@/lib/routes";
import { NavGroup, NavList, NavNoMatch, NavOverview, NavRow, NavSearch } from "@/components/nav/parts";

/** What the filter box looks in: the library's name, its tagline and its group. */
const searchText = (library: Library, group: string) => [library.name, library.tagline, group].join("\n").toLowerCase();

/** The library's logo, small, on a white chip as on the overview's tiles. */
function Logo({ library }: { library: Library }) {
  return (
    <span className="mt-px grid size-[18px] shrink-0 place-items-center rounded bg-white shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]">
      <img src={withBase(library.logo)} alt="" width={14} height={14} loading="lazy" decoding="async" className="size-3.5 object-contain" />
    </span>
  );
}

/**
 * The Comparisons sidebar's list: the overview, then each library FusionCharts is compared with, commercial ones
 * first, then the open-source and free ones. Static HTML, drawn inside the section's sidebar frame; `path` is the
 * current page's address, which marks its row.
 */
export function ComparisonNav({ path }: { path: string }) {
  const groups = KINDS.map((k) => ({ ...k, libraries: rivalsOf(k.kind) })).filter((g) => g.libraries.length > 0);
  return (
    <>
      <NavSearch placeholder="Search libraries" label="Find a library" />
      <NavList label="Library comparisons">
        <NavOverview href={ROUTES.comparisons} active={path === ROUTES.comparisons} />
        <ul className="-mt-2 mb-3 space-y-0.5">
          <NavRow href={DYNAMIC_PATH} active={path === DYNAMIC_PATH} glyph={<ColumnsIcon size={16} className="mt-0.5 shrink-0 text-dim" />} search="dynamic comparison head to head many libraries">
            {DYNAMIC_TITLE}
          </NavRow>
        </ul>
        {groups.map((group) => (
          <NavGroup key={group.kind} label={group.label}>
            {group.libraries.map((library) => {
              const href = comparisonHref(library.slug);
              return (
                <NavRow key={library.slug} href={href} active={path === href} glyph={<Logo library={library} />} search={searchText(library, group.label)}>
                  {library.name}
                </NavRow>
              );
            })}
          </NavGroup>
        ))}
        <NavNoMatch noun="libraries" />
      </NavList>
    </>
  );
}
