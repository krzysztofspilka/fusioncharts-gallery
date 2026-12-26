import { ExternalIcon } from "@/components/Icon";
import { externalRel, siteOf } from "@/lib/comparisons/links";
import type { Library } from "@/lib/comparisons/types";

/** A product's own website, the one link out in its column of a comparison table. */
export function SiteLink({ library }: { library: Library }) {
  return (
    <a
      href={library.website}
      target="_blank"
      rel={externalRel(library.website)}
      className="-mt-1.5 inline-flex min-h-8 items-center gap-1 font-medium text-ink underline decoration-line-strong underline-offset-4 transition hover:decoration-current pointer-coarse:min-h-10"
    >
      {siteOf(library.website)}
      <ExternalIcon size={12} className="shrink-0" />
    </a>
  );
}
