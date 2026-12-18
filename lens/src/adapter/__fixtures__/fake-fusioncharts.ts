/**
 * A stand-in for the FusionCharts constructor, for tests. FusionCharts needs a real SVG
 * engine to draw, so tests run against this instead.
 *
 * It mimics only behavior that was checked against fusioncharts 4.2.3:
 *
 *   registry     `Fake.items[id]` from construction until dispose.
 *   events       static and instance `addEventListener(type | type[], listener)`; names are
 *                case-insensitive; a duplicate add is ignored; listeners get `(event, args)`
 *                with `event.sender` the chart and a unique `event.eventId`; nothing is
 *                dispatched for a disposed sender.
 *   data         `setChartData` / `setJSONData` store a copy with lower-cased attribute
 *                names and fire `dataUpdated` synchronously; `getJSONData()` returns that
 *                stored object itself, the same reference every time.
 *   render       `render()` empties the container, appends a <span id=chartId>, sets
 *                `options.containerElement` and makes `hasRendered()` true at once. The
 *                draw completes later: `drawComplete`, `rendered` (first time only),
 *                `renderComplete`, and only then `__state.renderComplete = true`.
 *   series       the rendered chart exposes `apiInstance.getDatasets()`, each entry with
 *                `getJSONIndex()` and `getState("visible")`. Series are configured from the
 *                JSON (`visible`, `initiallyHidden`) inside `render()`, `setChartData()` and
 *                `chartType()`, right after the event those calls fire; that resets legend
 *                toggles. Line series report 1/0, column and bar series true/false.
 *   legend       a click fires `legendItemClicked` BEFORE the series is toggled, with
 *                `visible` holding the state it is about to take; with
 *                `interactiveLegend: 0` the event fires and nothing is toggled. The JSON is
 *                never changed by a toggle.
 *   dispose      `beforeDispose`, DOM removal, `disposed`, listeners cleared, registry entry
 *                removed, every own property deleted, then `disposed = true`. Methods of a
 *                disposed chart throw, as the real ones do.
 *   chart types  `getDep(type, "chartapi")` is set for a registered type. A type that is
 *                loaded lazily gets `getDep(type, "dependency")`, a promise, when the first
 *                chart of that type is constructed.
 *   theme        `getDep("fusiontheme", "theme")` is `{ name: "fusion", … }` when registered.
 *
 * What is NOT real: a draw completes only when a test calls `finishRender()` (or uses
 * `renderNow()`), so tests control the timing. `seriesConfiguredOn: "draw"` is not real
 * either: it models a build that leaves the old series in place until the redraw, to
 * exercise the adapter's defensive paths.
 */

export interface FakeEvent {
  type: string;
  eventType: string;
  eventId: number;
  sender: unknown;
  data: unknown;
}

export type FakeListener = (event: FakeEvent, args: unknown) => void;

/**
 * registered  available before any chart is constructed (`fusioncharts/core` + addDep)
 * lazy        registered a moment after the first chart of the type is constructed
 *             (the standard bundle with `fusioncharts.charts.js` on the page)
 * lazy-fail   the module load is attempted and fails
 * lazy-never  the module load is attempted and never settles
 * absent      not registered and nothing to load
 */
export type TypeMode = 'registered' | 'lazy' | 'lazy-fail' | 'lazy-never' | 'absent';

export interface FakeOptions {
  /** Mode per chart type. Types not listed use `defaultTypeMode`. */
  types?: Record<string, TypeMode>;
  /** Default: "registered". */
  defaultTypeMode?: TypeMode;
  /** Register the "fusion" theme. Default: false. */
  fusionTheme?: boolean;
  /** Expose `apiInstance` on rendered charts, as 4.2.3 does. Default: true. */
  internals?: boolean;
  /**
   * "data" (default, as 4.2.3): series are configured as soon as data or type is set.
   * "draw": the old series stay until the next draw completes.
   */
  seriesConfiguredOn?: 'data' | 'draw';
}

export interface FakeDataset {
  getJSONIndex(): number;
  getState(name: string): unknown;
  config: { JSONData: Record<string, unknown> };
}

export interface FakeChart {
  id: string;
  args: Record<string, unknown>;
  options: {
    chartType: string;
    dataSource: unknown;
    dataFormat: string;
    containerElement?: HTMLElement;
    containerElementId?: string;
  };
  jsVars: { hcObj?: unknown; drawCount: number };
  __state: { renderComplete?: boolean; renderInvoked?: boolean };
  ref?: HTMLElement;
  apiInstance?: { getName(): string; getDatasets(): FakeDataset[] };
  disposed?: boolean;

  chartType(value?: string, options?: Record<string, unknown>): string;
  getJSONData(): unknown;
  setJSONData(data: unknown): void;
  setChartData(data: unknown, format?: string): void;
  hasRendered(): boolean;
  render(container?: string | Element): FakeChart;
  dispose(): void;
  addEventListener(type: string | string[], listener: FakeListener): unknown;
  removeEventListener(type: string | string[], listener: FakeListener): void;

  /** Test control: completes the pending draw. Returns false when there was nothing to draw. */
  finishRender(): boolean;
  /** Test control: `render(container)` followed by `finishRender()`. */
  renderNow(container?: string | Element): FakeChart;
  /** Test control: a redraw without new data (a resize). Legend state is kept. */
  resize(): void;
  /** Test control: a viewer clicks the legend entry of one series. `argsOverride` replaces the event arguments. */
  clickLegend(datasetIndex: number, argsOverride?: unknown): void;
  /** Test control: number of live listeners on this chart. */
  listenerCount(): number;
}

export interface FakeFusionCharts {
  new (options?: Record<string, unknown>): FakeChart;
  items: Record<string, FakeChart>;
  options: Record<string, unknown>;
  version: string[];
  addEventListener(type: string | string[], listener: FakeListener): unknown;
  removeEventListener(type: string | string[], listener: FakeListener): void;
  getDep(name: string, type?: string): unknown;
  addDep(dep: unknown): void;

  /** Test control: live static listeners plus live listeners on every chart in `items`. */
  listenerCount(): number;
  /** Test control: errors thrown by listeners (the real library rethrows them on a timer). */
  errors: unknown[];
  /** Test control: every event dispatched, as "type@chartId". */
  log: string[];
  /** Test control: dispatches an event exactly as the library would. */
  fire(type: string, sender: unknown, args?: unknown): void;
}

interface Slot {
  listener: FakeListener;
  removed: boolean;
}

type SlotMap = Map<string, Slot[]>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The lower-casing copy FusionCharts makes of incoming data. */
function normalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalize);
  if (isRecord(value)) {
    const copy: Record<string, unknown> = {};
    for (const key of Object.keys(value)) copy[key.toLowerCase()] = normalize(value[key]);
    return copy;
  }
  return value;
}

function parse(data: unknown): unknown {
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return data ?? {};
}

function pluckNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (!value && value !== false && value !== 0) continue;
    const numeric = Number(value);
    if (Number.isNaN(numeric)) continue;
    return numeric;
  }
  return undefined;
}

function addTo(slots: SlotMap, type: string | string[], listener: FakeListener): unknown {
  if (Array.isArray(type)) return type.map((entry) => addTo(slots, entry, listener));
  if (typeof type !== 'string' || typeof listener !== 'function') return undefined;
  const key = type.toLowerCase();
  const slot = slots.get(key) ?? [];
  slots.set(key, slot);
  if (slot.some((entry) => entry.listener === listener && !entry.removed)) return false;
  slot.push({ listener, removed: false });
  return listener;
}

function removeFrom(slots: SlotMap, type: string | string[], listener: FakeListener): void {
  if (Array.isArray(type)) {
    type.forEach((entry) => removeFrom(slots, entry, listener));
    return;
  }
  if (typeof type !== 'string') return;
  for (const entry of slots.get(type.toLowerCase()) ?? []) {
    if (entry.listener === listener) entry.removed = true;
  }
}

function countLive(slots: SlotMap | undefined): number {
  let count = 0;
  slots?.forEach((slot) => {
    count += slot.filter((entry) => !entry.removed).length;
  });
  return count;
}

const SINGLE_SERIES = new Set(['line', 'column2d', 'bar2d']);
const LINE_FAMILY = new Set(['line', 'msline']);

export function createFakeFusionCharts(fakeOptions: FakeOptions = {}): FakeFusionCharts {
  const staticSlots: SlotMap = new Map();
  const instanceSlots = new WeakMap<object, SlotMap>();
  const registered = new Set<string>();
  const loading = new Map<string, Promise<unknown>>();
  const themes = new Map<string, unknown>();
  const internals = fakeOptions.internals !== false;
  const configureEarly = fakeOptions.seriesConfiguredOn !== 'draw';
  let lastEventId = 0;
  let lastChartId = 0;

  const modeOf = (type: string): TypeMode => fakeOptions.types?.[type] ?? fakeOptions.defaultTypeMode ?? 'registered';
  const isRegistered = (type: string): boolean => registered.has(type) || modeOf(type) === 'registered';

  if (fakeOptions.fusionTheme) themes.set('fusiontheme', { name: 'fusion', theme: {} });

  const dispatch = (slots: SlotMap | undefined, key: string, scope: unknown, event: FakeEvent, args: unknown): void => {
    const slot = slots?.get(key);
    if (!slot) return;
    for (let index = 0; index < slot.length; index += 1) {
      const entry = slot[index];
      if (entry.removed) {
        slot.splice(index, 1);
        index -= 1;
        continue;
      }
      try {
        entry.listener.call(scope, event, args ?? {});
      } catch (error) {
        Fake.errors.push(error);
      }
    }
  };

  const fire = (type: string, sender: unknown, args?: unknown): void => {
    if (isRecord(sender) && sender.disposed) return;
    const key = type.toLowerCase();
    const event: FakeEvent = { type: key, eventType: key, eventId: (lastEventId += 1), sender, data: args };
    Fake.log.push(`${key}@${isRecord(sender) && typeof sender.id === 'string' ? sender.id : '?'}`);
    dispatch(staticSlots, key, Fake, event, args);
    if (typeof sender === 'object' && sender !== null) dispatch(instanceSlots.get(sender), key, sender, event, args);
  };

  /** What the first chart of a type triggers: the standard bundle starts loading the module. */
  const requestType = (type: string): void => {
    if (isRegistered(type) || loading.has(type)) return;
    const mode = modeOf(type);
    if (mode === 'lazy') {
      loading.set(
        type,
        Promise.resolve().then(() => {
          // One chart module registers all of its types together.
          registered.add(type);
          for (const other of Object.keys(fakeOptions.types ?? {})) {
            if (modeOf(other) === 'lazy') registered.add(other);
          }
          return { __esModule: true };
        }),
      );
    } else if (mode === 'lazy-fail') {
      const failed = Promise.reject(new Error('Loading chunk failed.'));
      failed.catch(() => undefined);
      loading.set(type, failed);
    } else if (mode === 'lazy-never') {
      loading.set(type, new Promise(() => undefined));
    } else if (mode === 'absent') {
      // The real event's sender is an internal object here, not the chart.
      fire('chartTypeInvalid', {}, {});
    }
  };

  interface Internal {
    pendingDraw: boolean;
    drawnOnce: boolean;
    /** The data object the series were last configured from. */
    configuredFrom: unknown;
    configuredType: string;
    visible: unknown[];
  }
  const internal = new WeakMap<object, Internal>();
  const stateOf = (chart: object): Internal => {
    let state = internal.get(chart);
    if (!state) {
      state = { pendingDraw: false, drawnOnce: false, configuredFrom: undefined, configuredType: '', visible: [] };
      internal.set(chart, state);
    }
    return state;
  };

  const datasetsJson = (chart: FakeChart): Record<string, unknown>[] => {
    const source = chart.options.dataSource;
    if (SINGLE_SERIES.has(chart.chartType())) return [{}];
    const list = isRecord(source) && Array.isArray(source.dataset) ? source.dataset : [];
    return list.map((entry) => (isRecord(entry) ? entry : {}));
  };

  /** Series configuration: visibility comes from the JSON, as in the series' parseAttributes. */
  const configureSeries = (chart: FakeChart): void => {
    const state = stateOf(chart);
    const type = chart.chartType();
    const source = chart.options.dataSource;
    const chartAttributes = isRecord(source) && isRecord(source.chart) ? source.chart : {};
    // The series components belong to the data they were configured from: after a data
    // update they stay as they are until the next draw.
    const configured = datasetsJson(chart);
    state.visible = configured.map((json) => {
      const starts = pluckNumber(json.visible, !Number(json.initiallyhidden), 1) === 1;
      if (!LINE_FAMILY.has(type)) return starts;
      return starts && pluckNumber(json.drawline, chartAttributes.drawlines, 1);
    });
    state.configuredFrom = source;
    state.configuredType = type;
    if (!internals) return;
    const visible = state.visible;
    chart.apiInstance = {
      getName: () => type,
      getDatasets: () =>
        configured.map((json, index) => ({
          getJSONIndex: () => index,
          getState: (name: string) => (name === 'visible' ? visible[index] : undefined),
          config: { JSONData: json },
        })),
    };
  };

  class Chart {
    id!: string;
    args!: Record<string, unknown>;
    options!: FakeChart['options'];
    jsVars!: FakeChart['jsVars'];
    __state!: FakeChart['__state'];
    ref?: HTMLElement;
    apiInstance?: FakeChart['apiInstance'];
    disposed?: boolean;

    constructor(options: Record<string, unknown> = {}) {
      this.args = options;
      this.id = typeof options.id === 'string' ? options.id : `chartobject-${(lastChartId += 1)}`;
      this.__state = {};
      this.jsVars = { drawCount: 0 };
      this.options = {
        chartType: '',
        dataSource: {},
        dataFormat: 'json',
        // The real option holds `renderAt` as given: an element id, or the element itself.
        containerElementId: options.renderAt as string | undefined,
      };
      const self = this as unknown as FakeChart;
      if (typeof options.type === 'string' && options.type !== '') {
        this.options.chartType = options.type.replace(/^[\s\S]*\//, '');
        requestType(self.chartType());
      }
      // The initial data fires dataUpdated before the chart is in the registry.
      self.setChartData(options.dataSource, typeof options.dataFormat === 'string' ? options.dataFormat : 'json');
      Fake.items[this.id] = self;
      fire('initialized', this, options);
    }

    chartType(this: FakeChart, value?: string, options?: Record<string, unknown>): string {
      if (typeof value === 'string' && value !== '') {
        const previous = (this.options.chartType || '').toLowerCase();
        this.options.chartType = value.replace(/^[\s\S]*\//, '');
        const next = this.options.chartType.toLowerCase();
        requestType(next);
        if (options && options.dataSource !== undefined && options.dataSource !== null) {
          this.setChartData(options.dataSource, typeof options.dataFormat === 'string' ? options.dataFormat : 'json');
        }
        const state = stateOf(this);
        if (this.__state.renderInvoked) state.pendingDraw = true;
        if (state.drawnOnce && previous !== next && isRegistered(next)) {
          fire('chartTypeChanged', this, { previousType: previous, newType: next });
          if (this.disposed) return next;
          if (configureEarly) configureSeries(this);
        }
      }
      return (this.options.chartType || '').toLowerCase();
    }

    getJSONData(this: FakeChart): unknown {
      return this.options.dataSource;
    }

    setJSONData(this: FakeChart, data: unknown): void {
      this.setChartData(data, 'json');
    }

    setChartData(this: FakeChart, data: unknown, format = 'json'): void {
      const stored = normalize(parse(data));
      this.options.dataSource = stored;
      this.options.dataFormat = format.toLowerCase();
      fire('dataUpdated', this, { data: stored, dataSource: data, format: 'json' });
      if (this.disposed) return;
      if (!this.__state.renderInvoked) return;
      const state = stateOf(this);
      state.pendingDraw = true;
      // The event comes first; the series are configured from the new data right after.
      if (configureEarly && state.drawnOnce && isRegistered(this.chartType())) configureSeries(this);
    }

    hasRendered(this: FakeChart): boolean {
      const owner = this.jsVars.hcObj as { hasRendered?: unknown } | undefined;
      return Boolean(owner && owner.hasRendered);
    }

    render(this: FakeChart, container?: string | Element): FakeChart {
      if (this.disposed) return this;
      let target: unknown = container ?? this.options.containerElementId ?? this.options.containerElement;
      if (typeof target === 'string') target = typeof document === 'undefined' ? null : document.getElementById(target);
      if (target === undefined || target === null) {
        fire('containerNotFound', this, {});
        return this;
      }
      const element = target as HTMLElement;
      while (element.firstChild) element.removeChild(element.firstChild);
      const inner = element.ownerDocument.createElement('span');
      inner.setAttribute('id', this.id);
      element.appendChild(inner);
      this.options.containerElement = element;
      this.options.containerElementId = element.id;
      this.__state.renderInvoked = true;
      this.jsVars.hcObj = this;
      stateOf(this).pendingDraw = true;
      fire('beforeRender', this, { container: element });
      if (this.disposed) return this;
      // Without a registered chart type only a message is shown inside the span.
      if (isRegistered(this.chartType())) {
        this.ref = inner;
        if (configureEarly) configureSeries(this);
      }
      return this;
    }

    finishRender(this: FakeChart): boolean {
      if (this.disposed) return false;
      const state = stateOf(this);
      if (!state.pendingDraw || !this.__state.renderInvoked || !isRegistered(this.chartType())) return false;
      state.pendingDraw = false;
      if (!this.ref && this.options.containerElement) {
        this.ref = (this.options.containerElement.firstElementChild as HTMLElement | null) ?? undefined;
      }
      // New data or a new type: the series are configured again from the JSON.
      if (state.configuredFrom !== this.options.dataSource || state.configuredType !== this.chartType()) {
        configureSeries(this);
      }
      this.jsVars.drawCount += 1;
      fire('drawComplete', this, { drawCount: this.jsVars.drawCount });
      if (this.disposed) return true;
      if (!state.drawnOnce) {
        state.drawnOnce = true;
        fire('rendered', this, { renderer: 'javascript' });
        if (this.disposed) return true;
      }
      fire('renderComplete', this, { drawCount: this.jsVars.drawCount, renderer: 'javascript' });
      if (this.disposed) return true;
      this.__state.renderComplete = true;
      return true;
    }

    renderNow(this: FakeChart, container?: string | Element): FakeChart {
      this.render(container);
      this.finishRender();
      return this;
    }

    resize(this: FakeChart): void {
      if (this.disposed || !this.__state.renderInvoked) return;
      stateOf(this).pendingDraw = true;
    }

    clickLegend(this: FakeChart, datasetIndex: number, argsOverride?: unknown): void {
      if (this.disposed) return;
      const state = stateOf(this);
      if (!state.drawnOnce || datasetIndex < 0 || datasetIndex >= state.visible.length) return;
      const json = datasetsJson(this)[datasetIndex] ?? {};
      const args =
        argsOverride !== undefined
          ? argsOverride
          : { datasetName: json.seriesname, datasetIndex, id: undefined, visible: !state.visible[datasetIndex] };
      // The event comes first; the series is toggled afterwards.
      fire('legendItemClicked', this, args);
      if (this.disposed) return;
      const source = this.options.dataSource;
      const chartAttributes = isRecord(source) && isRecord(source.chart) ? source.chart : {};
      if (pluckNumber(chartAttributes.interactivelegend, 1) === 0) return;
      const nowVisible = !state.visible[datasetIndex];
      state.visible[datasetIndex] = LINE_FAMILY.has(this.chartType()) ? (nowVisible ? 1 : 0) : nowVisible;
    }

    dispose(this: FakeChart): void {
      if (this.disposed) return;
      fire('beforeDispose', this, {});
      const inner = this.options.containerElement?.firstElementChild;
      if (inner && inner.id === this.id) inner.parentNode?.removeChild(inner);
      delete this.apiInstance;
      fire('disposed', this, {});
      instanceSlots.get(this)?.forEach((slot) => {
        slot.length = 0;
      });
      delete Fake.items[this.id];
      const shell = this as unknown as Record<string, unknown>;
      for (const key of Object.keys(shell)) delete shell[key];
      this.disposed = true;
    }

    addEventListener(this: FakeChart, type: string | string[], listener: FakeListener): unknown {
      let slots = instanceSlots.get(this);
      if (!slots) {
        slots = new Map();
        instanceSlots.set(this, slots);
      }
      return addTo(slots, type, listener);
    }

    removeEventListener(this: FakeChart, type: string | string[], listener: FakeListener): void {
      const slots = instanceSlots.get(this);
      if (slots) removeFrom(slots, type, listener);
    }

    listenerCount(this: FakeChart): number {
      return countLive(instanceSlots.get(this));
    }
  }

  const Fake = Chart as unknown as FakeFusionCharts;
  Fake.items = {};
  Fake.options = {};
  Fake.version = ['4', '2', '3'];
  Fake.errors = [];
  Fake.log = [];
  Fake.fire = fire;
  Fake.addEventListener = (type, listener) => addTo(staticSlots, type, listener);
  Fake.removeEventListener = (type, listener) => removeFrom(staticSlots, type, listener);
  Fake.listenerCount = () =>
    countLive(staticSlots) + Object.values(Fake.items).reduce((sum, chart) => sum + chart.listenerCount(), 0);
  Fake.getDep = (name, type) => {
    const key = typeof name === 'string' ? name.toLowerCase() : '';
    if (type === 'chartapi' || type === undefined) {
      if (isRegistered(key)) return Chart;
      if (type === 'chartapi') return undefined;
    }
    if (type === 'dependency' || type === undefined) {
      if (loading.has(key)) return loading.get(key);
      if (type === 'dependency') return undefined;
    }
    return themes.get(key);
  };
  Fake.addDep = (dep) => {
    if (!isRecord(dep) && typeof dep !== 'function') return;
    const source = dep as { name?: unknown; type?: unknown; extension?: unknown; getName?: () => unknown; getType?: () => unknown };
    const name = String((typeof source.getName === 'function' ? source.getName() : source.name) ?? '').toLowerCase();
    const type = String((typeof source.getType === 'function' ? source.getType() : source.type) ?? '').toLowerCase();
    if (name === '') return;
    if (type === 'theme') themes.set(name, source.extension ?? dep);
    else if (type === 'chartapi') registered.add(name);
  };
  return Fake;
}

// ─── Chart data used across the adapter tests ────────────────────────────────

export function singleSeriesData(chart: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    chart: { caption: 'Weekly tickets', xAxisName: 'Week', yAxisName: 'Tickets', ...chart },
    data: [
      { label: '2026-03-02', value: '35' },
      { label: '2026-03-09', value: '42' },
      { label: '2026-03-16', value: 39 },
    ],
  };
}

export function multiSeriesData(chart: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    chart: { caption: 'Revenue by region', xAxisName: 'Quarter', yAxisName: 'Revenue', numberPrefix: '$', ...chart },
    categories: [{ category: [{ label: 'Q1' }, { label: 'Q2' }, { label: 'Q3' }] }],
    dataset: [
      { seriesName: 'North', data: [{ value: '100' }, { value: '120' }, { value: '90' }] },
      { seriesName: 'South', data: [{ value: '80' }, { value: '70' }, { value: '95' }] },
    ],
  };
}
