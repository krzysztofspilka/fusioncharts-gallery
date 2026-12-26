import { OLD_DOCS_REDIRECTS } from "@/lib/redirects/old-docs";

const NEW_PAGE = new Map(OLD_DOCS_REDIRECTS.map(({ from, to }) => [from, to]));
const OLD_DOCS = "https://www.fusioncharts.com/dev";

/**
 * The page of this site's docs that covers what an address of the old docs did, such as /docs/data/from-a-url. Any other
 * address comes back as it is. Code and prompts people take away keep the old address: it works anywhere, and leads to
 * the new page once this site is live. It reads the whole redirect list, so it is for pages as they are built.
 */
export function docsPage(address: string): string {
  if (!address.startsWith(OLD_DOCS)) return address;
  const page = NEW_PAGE.get(new URL(address).pathname.replace(/\/$/, ""));
  if (!page) throw new Error(`The docs have no page for ${address}`);
  return page;
}
