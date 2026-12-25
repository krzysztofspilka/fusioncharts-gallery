import { withBase } from "@/lib/base-path";

/** Where the integrations' data files sit on this site. Readers copy `integrations/reader/url.ts`. */
export const dataUrl = (file: string) => withBase(`/data/integrations/${file}`);
