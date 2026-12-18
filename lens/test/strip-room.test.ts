// @vitest-environment jsdom
/**
 * A toolbar strip on the left or right of a host chart stands in room made beside the plot:
 * the chart is narrowed through FusionCharts' resizeTo (and moved over by a margin on its own
 * element for the left side), together with the chat docked in the same box, and given its
 * size back when the strip goes. Where room cannot be made, the strip goes above the chart.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import type { FakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import { FusionLens } from '../src/index';
import type { Lens, LensView } from '../src/types';

const REVENUE = {
  chart: { caption: 'Monthly revenue' },
  data: [{ label: 'Jan', value: 112000 }, { label: 'Feb', value: 120000 }, { label: 'Mar', value: 105000 }],
};
const settle = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
const rect = (width: number, height = 400) => ({ left: 0, top: 0, width, height, right: width, bottom: height, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;

let FusionCharts: FakeFusionCharts;
let lens: Lens | undefined;

beforeEach(() => {
  FusionCharts = createFakeFusionCharts();
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  lens?.destroy();
  lens = undefined;
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

/** A chart drawn in a 900 × 400 box, with FusionCharts' resizeTo, and the element it draws into. */
function setup(config: Parameters<typeof FusionLens.init>[1] = { attach: 'manual' }, width = 900) {
  lens = FusionLens.init(FusionCharts, config);
  const container = document.createElement('div');
  container.id = 'chart';
  document.body.append(container);
  const chart = new FusionCharts({ type: 'column2d', width: '100%', height: '400', dataFormat: 'json', dataSource: REVENUE });
  chart.renderNow(container);
  const view = lens.attach(chart) as LensView;
  // As FusionCharts does: the chart keeps the size it was last given, as text.
  const resizeTo = vi.fn((next: number | string, height: number | string) => {
    Object.assign(chart as object, { width: String(next), height: String(height) });
  });
  Object.assign(chart as object, { resizeTo, width: '100%', height: '400' });
  container.getBoundingClientRect = () => rect(width);
  const drawn = ((chart as unknown as { ref?: HTMLElement }).ref ?? container.firstElementChild) as HTMLElement;
  drawn.getBoundingClientRect = () => rect(width);
  const toolbar = () => [container.previousElementSibling, container.nextElementSibling].find((node) => node?.getAttribute('data-entry') === 'toolbar') as HTMLElement | undefined;
  return { view, chart, container, drawn, resizeTo, toolbar };
}

describe('room beside the chart for a strip on the left or right', () => {
  it('narrows the chart by the strip\'s width and a gap, so the strip stands beside the plot', () => {
    const { view, resizeTo, toolbar, drawn, container } = setup();
    view.configure({ toolbar: { position: 'right' } });
    expect(resizeTo).toHaveBeenLastCalledWith(900 - 40 - 8, 400);
    expect(drawn.style.getPropertyValue('margin-left')).toBe('');
    expect(toolbar()?.getAttribute('data-mode')).toBe('overlay');
    expect(container.nextElementSibling).toBe(toolbar());
  });

  it('on the left also moves the chart over, by a margin on FusionCharts\' own element', () => {
    const { view, resizeTo, drawn } = setup();
    view.configure({ toolbar: { position: 'left' } });
    expect(resizeTo).toHaveBeenLastCalledWith(852, 400);
    expect(drawn.style.getPropertyValue('margin-left')).toBe('48px');
  });

  it('a compact strip takes less room', () => {
    const { view, resizeTo } = setup();
    view.configure({ toolbar: { position: 'right', density: 'compact' } });
    expect(resizeTo).toHaveBeenLastCalledWith(900 - 36 - 8, 400);
  });

  it('gives the chart its own size back when the position changes and when the view goes', () => {
    const { view, resizeTo, drawn, toolbar } = setup();
    view.configure({ toolbar: { position: 'left' } });
    view.configure({ toolbar: null });
    expect(resizeTo).toHaveBeenLastCalledWith('100%', '400');
    expect(drawn.style.getPropertyValue('margin-left')).toBe('');
    expect(toolbar()?.getAttribute('data-mode')).toBe('row');
    view.configure({ toolbar: { position: 'right' } });
    expect(resizeTo).toHaveBeenLastCalledWith(852, 400);
    view.configure({ toolbar: { position: 'bottom' } });
    expect(resizeTo).toHaveBeenLastCalledWith('100%', '400');
    view.configure({ toolbar: { position: 'left' } });
    view.destroy();
    expect(resizeTo).toHaveBeenLastCalledWith('100%', '400');
    expect(drawn.style.getPropertyValue('margin-left')).toBe('');
  });

  it('puts the strip above a chart too narrow to share its box, and says so', () => {
    const { view, resizeTo, toolbar } = setup({ attach: 'manual' }, 270);
    view.configure({ toolbar: { position: 'left' } });
    expect(toolbar()?.getAttribute('data-mode')).toBe('row');
    expect(toolbar()?.getAttribute('data-position')).toBe('top');
    expect(resizeTo).not.toHaveBeenCalledWith(expect.any(Number), expect.any(Number));
    expect(lens?.diagnostics()).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'toolbar-ignored', path: '/ui/toolbar/position' })]));
  });

  it('gives everything back and goes above when narrowing the chart would change its box', () => {
    const { view, resizeTo, container, toolbar } = setup();
    let width = 900;
    container.getBoundingClientRect = () => rect(width);
    // A shrink-to-fit box: it follows the chart.
    resizeTo.mockImplementation((next: number | string) => {
      if (typeof next === 'number') width = next;
      else width = 900;
    });
    view.configure({ toolbar: { position: 'right' } });
    expect(resizeTo).toHaveBeenLastCalledWith('100%', '400');
    expect(toolbar()?.getAttribute('data-position')).toBe('top');
  });

  it('a table has no chart to narrow: the strip goes above it', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual', ui: { toolbar: { position: 'left' } } });
    const table = document.createElement('table');
    const body = table.createTBody();
    body.insertRow().insertCell().textContent = '1';
    document.body.append(table);
    lens.table?.(table);
    const host = table.previousElementSibling as HTMLElement;
    expect(host.getAttribute('data-entry')).toBe('toolbar');
    expect(host.getAttribute('data-mode')).toBe('row');
  });
});

describe('room for the strip and the chat in the same box', () => {
  it('counts both: the chat on the other side, then the chat closing', async () => {
    const { view, resizeTo, drawn } = setup({ attach: 'manual', ui: { chat: { position: 'right', width: 360 } } });
    view.configure({ toolbar: { position: 'left' } });
    expect(resizeTo).toHaveBeenLastCalledWith(852, 400);
    view.chat();
    await settle();
    // The chart gets what is left after the chat (360 and its 12 px gap) and the strip (40 and 8).
    expect(resizeTo).toHaveBeenLastCalledWith(900 - 372 - 48, 400);
    expect(drawn.style.getPropertyValue('margin-left')).toBe('48px');
    view.closeChat();
    await settle();
    expect(resizeTo).toHaveBeenLastCalledWith(852, 400);
    expect(drawn.style.getPropertyValue('margin-left')).toBe('48px');
    view.configure({ toolbar: null });
    expect(resizeTo).toHaveBeenLastCalledWith('100%', '400');
  });

  it('on the same side: the strip stands next to the chat, and the chart is moved past both', async () => {
    const { view, resizeTo, drawn, toolbar } = setup({ attach: 'manual', ui: { chat: { position: 'left', width: 360 } } });
    view.configure({ toolbar: { position: 'left' } });
    view.chat();
    await settle();
    expect(resizeTo).toHaveBeenLastCalledWith(480, 400);
    expect(drawn.style.getPropertyValue('margin-left')).toBe(`${372 + 48}px`);
    expect(toolbar()?.getAttribute('data-mode')).toBe('overlay');
    view.closeChat();
    await settle();
    expect(drawn.style.getPropertyValue('margin-left')).toBe('48px');
  });

  it('when the strip goes while the chat is open, the chat keeps its room, and the chart gets its size back once the chat closes', async () => {
    const { view, resizeTo, drawn } = setup({ attach: 'manual', ui: { chat: { position: 'right', width: 360 } } });
    view.configure({ toolbar: { position: 'left' } });
    view.chat();
    await settle();
    view.configure({ toolbar: { position: 'top' } });
    expect(resizeTo).toHaveBeenLastCalledWith(900 - 372, 400);
    expect(drawn.style.getPropertyValue('margin-left')).toBe('');
    view.closeChat();
    await settle();
    expect(resizeTo).toHaveBeenLastCalledWith('100%', '400');
  });

  it('a chat opened first keeps its own record; the strip added later gives back only its share', async () => {
    const { view, resizeTo, chart } = setup({ attach: 'manual', ui: { chat: { position: 'right', width: 360 } } });
    view.chat();
    await settle();
    expect(resizeTo).toHaveBeenLastCalledWith(528, 400);
    expect((chart as unknown as { width: string }).width).toBe('528');
    view.configure({ toolbar: { position: 'right' } });
    expect(resizeTo).toHaveBeenLastCalledWith(480, 400);
    view.closeChat();
    await settle();
    expect(resizeTo).toHaveBeenLastCalledWith(852, 400);
    view.configure({ toolbar: null });
    expect(resizeTo).toHaveBeenLastCalledWith('100%', '400');
  });
});

describe('room lost, never a loop', () => {
  /** The strip as browsers draw it on a touch screen: 54 px, wider than the room first reserved for it. */
  function drawStripsAt(width: number) {
    const real = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const host = (this.getRootNode() as ShadowRoot).host as HTMLElement | undefined;
      if (this.classList.contains('fl-toolbar') && host?.getAttribute('data-mode') === 'overlay') return rect(width, 260);
      return real.call(this);
    });
  }
  /** A ResizeObserver that reports for one element when asked. */
  function observers() {
    const view = document.defaultView as Window & typeof globalThis;
    const watched: { callback: () => void; targets: Element[] }[] = [];
    Object.defineProperty(view, 'ResizeObserver', {
      configurable: true,
      value: class {
        entry: { callback: () => void; targets: Element[] };
        constructor(callback: () => void) {
          this.entry = { callback, targets: [] };
          watched.push(this.entry);
        }
        observe(target: Element): void {
          this.entry.targets.push(target);
        }
        disconnect(): void {
          this.entry.targets = [];
        }
      },
    });
    return {
      resize(target: Element): void {
        for (const entry of [...watched]) if (entry.targets.includes(target)) entry.callback();
      },
      release(): void {
        Reflect.deleteProperty(view, 'ResizeObserver');
      },
    };
  }
  const frames = async (count = 3) => {
    for (let index = 0; index < count; index += 1) await settle(20);
  };

  it('at every box width from 240 to 360 px, configure returns, and the strip ends up beside the chart or above it, once', async () => {
    drawStripsAt(54);
    const outcomes = new Map<number, string>();
    for (let width = 240; width <= 360; width += 1) {
      const { view, resizeTo, toolbar, container } = setup({ attach: 'manual' }, width);
      const started = Date.now();
      view.configure({ toolbar: { position: 'left' } });
      // Synchronous: it came back at once.
      expect(Date.now() - started, `${width}`).toBeLessThan(500);
      await frames();
      const hosts = [container.previousElementSibling, container.nextElementSibling].filter((node) => node?.getAttribute('data-entry') === 'toolbar');
      expect(hosts, `${width}`).toHaveLength(1);
      const mode = toolbar()?.getAttribute('data-mode');
      expect(['overlay', 'row'], `${width}`).toContain(mode);
      // Settled: a few more frames change nothing, and the chart was resized only a few times.
      const calls = resizeTo.mock.calls.length;
      await frames();
      expect(toolbar()?.getAttribute('data-mode'), `${width}`).toBe(mode);
      expect(resizeTo.mock.calls.length, `${width}`).toBe(calls);
      expect(calls, `${width}`).toBeLessThan(6);
      // Beside the chart only where 240 px of chart remain beside the strip as drawn.
      expect(mode === 'overlay', `${width}`).toBe(width - 54 - 8 >= 240);
      if (mode === 'row') expect(resizeTo, `${width}`).toHaveBeenLastCalledWith('100%', '400');
      outcomes.set(width, mode as string);
      lens?.destroy();
      lens = undefined;
      document.body.replaceChildren();
    }
    expect(outcomes.get(298)).toBe('row');
    expect(outcomes.get(313)).toBe('overlay');
  }, 60000);

  it('brings the strip back to the side, once, when the box grows past where the room went', async () => {
    const resize = observers();
    try {
      drawStripsAt(54);
      const { view, container, toolbar } = setup({ attach: 'manual' }, 290);
      view.configure({ toolbar: { position: 'left' } });
      await frames();
      expect(toolbar()?.getAttribute('data-mode')).toBe('row');
      // Still as narrow: it stays above, and does not try again.
      resize.resize(container);
      await frames();
      expect(toolbar()?.getAttribute('data-mode')).toBe('row');
      // Wider: back beside the chart.
      container.getBoundingClientRect = () => rect(420);
      ((container.firstElementChild ?? container) as HTMLElement).getBoundingClientRect = () => rect(420);
      resize.resize(container);
      await frames();
      expect(toolbar()?.getAttribute('data-mode')).toBe('overlay');
      // Narrower again: above again, without a loop.
      container.getBoundingClientRect = () => rect(280);
      resize.resize(container);
      await frames();
      expect(toolbar()?.getAttribute('data-mode')).toBe('row');
    } finally {
      resize.release();
    }
  });
});
