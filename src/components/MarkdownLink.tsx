import { withBase } from "@/lib/base-path";
import { twinPath } from "@/lib/markdown/twin-path";

/** A page's Markdown twin: the page's address, as `lib/routes` writes it, and what the twin holds, such as "This comparison". */
export interface Twin {
  path: string;
  what: string;
}

/** The small button at the top right of a page. It opens the page as Markdown in a new tab, for AI agents and plain-text readers. */
export function MarkdownLink({ path, what }: Twin) {
  return (
    <a href={withBase(twinPath(path))} target="_blank" rel="noopener" title={`${what} as Markdown, for AI agents and plain-text readers`} className="pop-button pop-button-small">
      View as Markdown
    </a>
  );
}
