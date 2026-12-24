import { COMPARISON_ORDER } from "@/lib/comparisons/paths";
import type { Library } from "@/lib/comparisons/types";

/*
 * The libraries the Comparisons section covers, one file each in `libraries/`, in the order `COMPARISON_ORDER` in
 * `paths.ts` gives. A file that isn't there yet is skipped, so the section builds while the list grows. The glob needs
 * Vite, so modules that Node imports on its own, such as the Playwright specs, read `paths.ts` instead.
 */

const FILES = import.meta.glob<{ library: Library }>("./libraries/*.ts", { eager: true });

const BY_SLUG = new Map(Object.values(FILES).map((m) => [m.library.slug, m.library]));

/** Every library with a file, in the section's order. */
export const LIBRARIES: readonly Library[] = COMPARISON_ORDER.flatMap((slug) => BY_SLUG.get(slug) ?? []);

/** FusionCharts itself, the left column of every comparison. */
export const FUSIONCHARTS = BY_SLUG.get("fusioncharts");

/** The libraries FusionCharts is compared with: everything but FusionCharts. */
export const RIVALS: readonly Library[] = LIBRARIES.filter((l) => l.slug !== "fusioncharts");

export const getLibrary = (slug: string): Library | undefined => BY_SLUG.get(slug);
