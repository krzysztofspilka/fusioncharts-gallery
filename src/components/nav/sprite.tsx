import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/**
 * Draws each distinct row icon of a list once, as a <symbol>, and every row points at it with <use>: a list of 300
 * rows has a few dozen icon shapes. Build time only, as it renders the icons to markup to tell them apart; never
 * import it from an island.
 */
export function iconSprite(prefix: string, viewBox: string) {
  const ids = new Map<string, string>();
  return {
    /** A row's icon. Pass the full <svg>; the first time a shape is seen it joins the sprite. */
    icon(svg: ReactElement, className: string) {
      const inner = renderToStaticMarkup(svg).replace(/^<svg[^>]*>|<\/svg>$/g, "");
      let id = ids.get(inner);
      if (!id) {
        id = `${prefix}-${ids.size}`;
        ids.set(inner, id);
      }
      return (
        <svg viewBox={viewBox} className={className} aria-hidden="true">
          <use href={`#${id}`} />
        </svg>
      );
    },
    /** The symbols themselves. Call it after every row's icon, and draw it once, anywhere in the list. */
    symbols() {
      return (
        <svg className="absolute h-0 w-0 overflow-hidden" aria-hidden="true">
          {[...ids].map(([inner, id]) => (
            <symbol key={id} id={id} viewBox={viewBox} dangerouslySetInnerHTML={{ __html: inner }} />
          ))}
        </svg>
      );
    },
  };
}
