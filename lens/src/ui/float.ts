/**
 * Where a floating box (a toolbar menu, a small form, a tooltip) goes beside the control
 * that opened it. From a horizontal strip: under the control when it fits there, above when
 * there is more room above. From a vertical strip: beside it, on the side with room. In
 * every case it is moved so it stays inside the window, and it is never taller than the
 * window has room for: a box in the top layer is fixed to the window, and what is past its
 * edge could never be scrolled into view.
 *
 * Plain geometry: the caller measures the control and the box and applies the result
 * through a stylesheet of its own. Nothing here touches the DOM.
 */

/** The part of a DOMRect the placement reads. */
export interface Box {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
  readonly width: number;
}

export interface Placement {
  /** The box's left edge, in viewport pixels. */
  readonly x: number;
  /** The box's top edge, in viewport pixels. */
  readonly y: number;
  /** The tallest the box may be where it went; past that it scrolls. */
  readonly maxHeight: number;
  readonly side: 'below' | 'above' | 'right' | 'left';
}

/** Distance kept from the window's edges. */
export const EDGE = 8;

export interface PlaceOptions {
  readonly align: 'start' | 'end' | 'center';
  readonly gap: number;
  /** Below this the side with more room is taken, and the box may cover its control rather than leave the window. */
  readonly minHeight?: number;
  /** vertical (default): below or above the control. horizontal: to its right or its left. */
  readonly axis?: 'vertical' | 'horizontal';
  /** The side to take when the box fits there. Default: below, or right. */
  readonly prefer?: Placement['side'];
}

export function placeBeside(
  anchor: Box,
  size: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
  options: PlaceOptions,
): Placement {
  if (options.axis === 'horizontal') return placeSideways(anchor, size, viewport, options);
  const { align, gap } = options;
  const minHeight = options.minHeight ?? 120;
  const below = viewport.height - EDGE - (anchor.bottom + gap);
  const above = anchor.top - gap - EDGE;
  let side: 'below' | 'above';
  if (options.prefer === 'above') side = size.height <= above || above > below ? 'above' : 'below';
  // Under the control unless it does not fit there and there is more room above.
  else side = size.height > below && above > below ? 'above' : 'below';
  const room = Math.max(0, side === 'below' ? below : above);
  // Never taller than the window. Where the side's room is very short the box keeps a
  // readable height and moves over its control instead of past the window's edge.
  const maxHeight = room >= minHeight ? room : Math.max(0, Math.min(minHeight, viewport.height - 2 * EDGE));
  const height = Math.min(size.height, maxHeight);
  let y = side === 'below' ? anchor.bottom + gap : anchor.top - gap - height;
  if (room < minHeight) y = Math.max(EDGE, Math.min(y, viewport.height - EDGE - height));
  let x = align === 'start' ? anchor.left : align === 'end' ? anchor.right - size.width : anchor.left + anchor.width / 2 - size.width / 2;
  // Moved left when it would leave the window; the left edge wins when nothing fits.
  x = Math.max(EDGE, Math.min(x, viewport.width - EDGE - size.width));
  return { x, y, maxHeight, side };
}

/** Beside a control in a vertical strip: right of it, or left where there is more room. */
function placeSideways(
  anchor: Box,
  size: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
  options: PlaceOptions,
): Placement {
  const { align, gap } = options;
  const right = viewport.width - EDGE - (anchor.right + gap);
  const left = anchor.left - gap - EDGE;
  const side: 'right' | 'left' =
    options.prefer === 'left' ? (size.width <= left || left > right ? 'left' : 'right') : size.width > right && left > right ? 'left' : 'right';
  let x = side === 'right' ? anchor.right + gap : anchor.left - gap - size.width;
  x = Math.max(EDGE, Math.min(x, viewport.width - EDGE - size.width));
  const maxHeight = Math.max(0, viewport.height - 2 * EDGE);
  const height = Math.min(size.height, maxHeight);
  const anchorHeight = anchor.bottom - anchor.top;
  let y = align === 'start' ? anchor.top : align === 'end' ? anchor.bottom - height : anchor.top + anchorHeight / 2 - height / 2;
  y = Math.max(EDGE, Math.min(y, viewport.height - EDGE - height));
  return { x, y, maxHeight, side };
}
