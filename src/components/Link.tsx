import type { ComponentProps } from "react";
import { withBase } from "@/lib/base-path";

/** A link to a page of this site. It adds the base path, so links work at the root of a domain and under a sub-path alike. */
export function Link({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  return <a href={withBase(href)} {...props} />;
}
