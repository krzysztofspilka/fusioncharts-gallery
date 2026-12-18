import { describe, expect, it } from 'vitest';
import { EDGE, placeBeside } from './float';

const control = (left: number, top: number, width = 80, height = 30) => ({ left, top, width, right: left + width, bottom: top + height });
const window = { width: 800, height: 600 };

describe('placeBeside: where a floating box goes', () => {
  it('opens under its control, at its start, when it fits there', () => {
    expect(placeBeside(control(100, 100), { width: 300, height: 200 }, window, { align: 'start', gap: 4 })).toEqual({ x: 100, y: 134, maxHeight: 458, side: 'below' });
  });

  it('lines up with the control\'s end, or its middle, when asked', () => {
    expect(placeBeside(control(400, 100), { width: 300, height: 200 }, window, { align: 'end', gap: 4 }).x).toBe(180);
    expect(placeBeside(control(400, 100), { width: 40, height: 20 }, window, { align: 'center', gap: 6 }).x).toBe(420);
  });

  it('flips above the strip when there is not room below and more room above', () => {
    const spot = placeBeside(control(100, 500), { width: 300, height: 200 }, window, { align: 'start', gap: 4 });
    expect(spot.side).toBe('above');
    // Its bottom edge sits the gap above the control.
    expect(spot.y + 200).toBe(496);
  });

  it('stays under the control when neither side has room but below has more, and scrolls within what there is', () => {
    const spot = placeBeside(control(100, 200), { width: 300, height: 900 }, window, { align: 'start', gap: 4 });
    expect(spot.side).toBe('below');
    expect(spot.maxHeight).toBe(600 - EDGE - 234);
  });

  it('moves left to stay inside the window, and keeps its left edge in when nothing fits', () => {
    expect(placeBeside(control(700, 100), { width: 300, height: 100 }, window, { align: 'start', gap: 4 }).x).toBe(800 - EDGE - 300);
    expect(placeBeside(control(700, 100), { width: 900, height: 100 }, window, { align: 'start', gap: 4 }).x).toBe(EDGE);
    expect(placeBeside(control(0, 100, 20), { width: 100, height: 20 }, window, { align: 'center', gap: 6 }).x).toBe(EDGE);
  });

  it('follows a control that has scrolled out of the window rather than sticking to the edge', () => {
    const spot = placeBeside(control(100, -200), { width: 300, height: 200 }, window, { align: 'start', gap: 4 });
    expect(spot.side).toBe('below');
    expect(spot.y).toBe(-166);
  });
});

describe('placeBeside: short windows, vertical strips and confirmations', () => {
  it('never puts a box past the window\'s edge when neither side has its minimum room', () => {
    // 900 × 170, the Export button at 56–86: 72 px below, 44 above.
    const spot = placeBeside(control(100, 56), { width: 300, height: 333 }, { width: 900, height: 170 }, { align: 'start', gap: 4 });
    expect(spot.side).toBe('below');
    expect(spot.maxHeight).toBe(120);
    // It keeps a readable height and covers its control rather than leave the window.
    expect(spot.y + Math.min(333, spot.maxHeight)).toBeLessThanOrEqual(170 - EDGE);
    expect(spot.y).toBeGreaterThanOrEqual(EDGE);
  });

  it('is never taller than the room on the side it went to, where that room is enough', () => {
    const spot = placeBeside(control(100, 300), { width: 300, height: 900 }, window, { align: 'start', gap: 4 });
    // More room above (288) than below (258): it goes above, and is never taller than that.
    expect(spot).toMatchObject({ side: 'above', maxHeight: 300 - 4 - EDGE, y: EDGE });
  });

  it('beside a vertical strip: to its right, or its left where there is more room there, inside the window', () => {
    expect(placeBeside(control(40, 200, 30), { width: 260, height: 200 }, window, { align: 'start', gap: 6, axis: 'horizontal' })).toEqual({ x: 76, y: 200, maxHeight: 600 - 2 * EDGE, side: 'right' });
    const left = placeBeside(control(740, 200, 30), { width: 260, height: 200 }, window, { align: 'start', gap: 6, axis: 'horizontal' });
    expect(left.side).toBe('left');
    expect(left.x).toBe(740 - 6 - 260);
    // A tall box near the bottom moves up to stay inside.
    expect(placeBeside(control(40, 560, 30), { width: 200, height: 300 }, window, { align: 'start', gap: 6, axis: 'horizontal' }).y).toBe(600 - EDGE - 300);
    // A strip on the right prefers its left side.
    expect(placeBeside(control(400, 100, 30), { width: 100, height: 20 }, window, { align: 'center', gap: 6, axis: 'horizontal', prefer: 'left' }).side).toBe('left');
  });

  it('a confirmation goes above its control where there is room, and below where there is not', () => {
    expect(placeBeside(control(100, 200), { width: 90, height: 22 }, window, { align: 'center', gap: 6, minHeight: 0, prefer: 'above' })).toMatchObject({ side: 'above', y: 200 - 6 - 22 });
    expect(placeBeside(control(100, 10), { width: 90, height: 22 }, window, { align: 'center', gap: 6, minHeight: 0, prefer: 'above' }).side).toBe('below');
  });
});
