import { COMPARISON_ORDER } from "@/lib/comparisons/paths";
import { withStats } from "@/lib/comparisons/stats";
import type { Library, LibraryEntry, LibraryKind } from "@/lib/comparisons/types";

/*
 * The libraries the Comparisons section covers, one file each in `libraries/`, in the order `COMPARISON_ORDER` in
 * `paths.ts` gives, with their counted rows joined in from `stats.gen.ts`. A file that isn't there yet is skipped, so
 * the section builds while the list grows. The glob needs Vite, so modules that Node imports on its own, such as the
 * Playwright specs, read `paths.ts` instead.
 */

const FILES = import.meta.glob<{ library: LibraryEntry }>("./libraries/*.ts", { eager: true });

const BY_SLUG = new Map(Object.values(FILES).map((m) => [m.library.slug, withStats(m.library)]));

/** Every library with a file, in the section's order. */
export const LIBRARIES: readonly Library[] = COMPARISON_ORDER.flatMap((slug) => BY_SLUG.get(slug) ?? []);

/** FusionCharts itself, the left column of every comparison. */
export const FUSIONCHARTS = BY_SLUG.get("fusioncharts");

/** The libraries FusionCharts is compared with: everything but FusionCharts. */
export const RIVALS: readonly Library[] = LIBRARIES.filter((l) => l.slug !== "fusioncharts");

export const getLibrary = (slug: string): Library | undefined => BY_SLUG.get(slug);

/** The two groups the sidebar and the overview sort the libraries into, with their headings. */
export const KINDS: readonly { kind: LibraryKind; label: string }[] = [
  { kind: "commercial", label: "Commercial" },
  { kind: "open", label: "Open source and free" },
];

/** The libraries FusionCharts is compared with in one group, in the section's order. */
export const rivalsOf = (kind: LibraryKind): readonly Library[] => RIVALS.filter((l) => l.kind === kind);
