// Shared by the site's pages: the example library, small DOM helpers, and the one Lens
// installation of the page. Nothing here writes HTML from data: text goes in as textContent.
window.LensSite = (() => {
  const FUNCTION_NAMES = {
    finance: 'Finance',
    sales: 'Sales',
    'supply-chain': 'Supply chain',
    'customer-operations': 'Customer operations',
    'product-growth': 'Product and growth',
    people: 'People',
    marketing: 'Marketing',
  };
  const functionName = (id) => FUNCTION_NAMES[id] ?? String(id).replace(/-/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
  const slug = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /** An element. `text` sets textContent, `class` the class name; other options are attributes. */
  const el = (tag, options = {}, children = []) => {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(options)) {
      if (value === undefined || value === null || value === false) continue;
      if (name === 'text') node.textContent = value;
      else if (name === 'class') node.className = value;
      else node.setAttribute(name, value === true ? '' : value);
    }
    node.append(...children);
    return node;
  };

  // ── The example library: demo/examples.json, built from examples/<function>/<id>.json ──
  let library;
  const examples = () => {
    library ??= fetch('/examples.json').then((response) => {
      if (!response.ok) throw new Error(`examples.json: ${response.status}`);
      return response.json();
    });
    return library;
  };

  /**
   * The counts the pages state. None is typed into a page: each is taken from the library
   * as it is when the page loads, so it cannot go stale.
   */
  const counts = (data) => {
    const industries = new Set(data.examples.map((example) => example.industry));
    const functions = new Set(data.examples.map((example) => example.function));
    const count = (key) => data.examples.reduce((sum, example) => sum + (example[key]?.length ?? 0), 0);
    const checks = count('checks');
    const estimates = count('estimates');
    const limits = count('limits');
    return {
      examples: data.examples.length,
      // Every case the test suite runs: the checks, the statistics and estimates, and the limits.
      cases: checks + estimates + limits,
      checks,
      estimates,
      limits,
      functions: functions.size,
      industries: industries.size,
    };
  };
  const fillCounts = (data, root = document) => {
    const values = counts(data);
    for (const node of root.querySelectorAll('[data-count]')) {
      const value = values[node.getAttribute('data-count')];
      if (value === undefined) continue;
      node.textContent = value.toLocaleString('en-US');
      // A sentence that states a count stays out of sight until the count is in it.
      node.closest('[data-counts]')?.setAttribute('data-counted', '');
    }
    return values;
  };

  /** Groups of examples: by function in the library's order, or by industry in alphabetical order. */
  const groups = (data, by) => {
    if (by === 'industry') {
      const names = [...new Set(data.examples.map((example) => example.industry))].sort((a, b) => a.localeCompare(b));
      return names.map((name) => ({ id: slug(name), name, examples: data.examples.filter((example) => example.industry === name) }));
    }
    return data.functions
      .map((id) => ({ id, name: functionName(id), examples: data.examples.filter((example) => example.function === id) }))
      .filter((group) => group.examples.length > 0);
  };

  // ── Theme: the system's, unless ?theme=light|dark says otherwise (for review and screenshots) ──
  const stated = new URLSearchParams(window.location.search).get('theme');
  if (stated === 'light' || stated === 'dark') document.documentElement.setAttribute('data-theme', stated);
  // Host charts are dressed by charts.js: dress them again when the system setting changes.
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.LensDemoCharts?.restyle());

  // ── Lens ──
  // auto.js has already started an installation with default options. FusionLens.init
  // returns the page's handle to it: explore() for data, attach() for a chart's declarations.
  let installation;
  const lens = () => {
    if (installation) return installation;
    if (!window.FusionLens || !window.FusionCharts) return null;
    installation = window.FusionLens.init(window.FusionCharts);
    return installation;
  };
  /**
   * An installation of its own for one part of the page (the hero, with its chat), with
   * options the page-wide one does not have. The page-wide one is taken over first, so the
   * charts that auto.js found stay with it; this one takes over the charts inside `scope`.
   */
  const install = (scope, config = {}) => {
    if (!lens()) return null;
    return window.FusionLens.init(window.FusionCharts, { ...config, scope, attach: 'manual' });
  };
  const missing = () => el('p', { class: 'placeholder', text: 'Lens did not load. Run "npm run build", then reload this page.' });

  let sequence = 0;
  /**
   * Draw an example's chart in `slot` with FusionCharts, as a host application would. The
   * presentation is the page's own: with several series the value labels are left to the
   * tooltips, and lines keep the legend markers FusionCharts draws for them.
   */
  const drawChart = (example, slot) => {
    sequence += 1;
    const { chartType, dataSource } = example.source;
    const series = Array.isArray(dataSource.dataset) ? dataSource.dataset.length : 1;
    const points = Array.isArray(dataSource.data) ? dataSource.data.length : (dataSource.categories?.[0]?.category?.length ?? 0);
    const page = {};
    if (series > 2) page.showValues = '0';
    // Columns and points narrower than a value label, or horizontal bars on a narrow screen,
    // would print their labels over each other: there the values stay in the tooltips.
    const bars = /bar/.test(chartType);
    if ((!bars && points > 0 && slot.clientWidth / points < 64) || (bars && slot.clientWidth < 560)) page.showValues = '0';
    if (series > 1 && /line$/.test(chartType)) page.drawCustomLegendIcon = '0';
    // A rate stored as a fraction (0.0296) would print as 0.03 at the chart's default two
    // decimals: there the values stay in the tooltips too.
    const values = Array.isArray(dataSource.data) ? dataSource.data.map((point) => Number(point.value)) : [];
    if (values.length && values.every((value) => Math.abs(value) < 1) && !dataSource.chart?.numberSuffix) page.showValues = '0';
    const target = el('div', { class: 'chart', id: `host-chart-${sequence}` });
    slot.replaceChildren(el('div', { class: 'chart-card' }, [target]));
    return window.LensDemoCharts.draw(chartType, target.id, { ...dataSource, chart: { ...page, ...dataSource.chart } }, '100%');
  };

  /**
   * Put an example's source in `slot`, live. A chart example is drawn by this page with
   * FusionCharts and handed to lens.attach; a rows example is handed to lens.explore.
   * `ready` resolves when there is something to ask: at once for rows, after the first
   * render for a chart.
   */
  const mount = (example, slot, api = lens()) => {
    if (!api) {
      slot.replaceChildren(missing());
      return null;
    }
    if (example.source.kind === 'chart') {
      const chart = drawChart(example, slot);
      const ready = new Promise((resolve) => {
        const done = () => {
          chart.removeEventListener('renderComplete', done);
          resolve();
        };
        chart.addEventListener('renderComplete', done);
      });
      const view = api.attach(chart, example.dataset);
      return {
        kind: 'chart',
        view,
        ready,
        destroy() {
          view.destroy();
          chart.dispose();
        },
      };
    }
    const target = el('div', { class: 'lens-view' });
    slot.replaceChildren(target);
    const view = api.explore(target, example.source.rows, example.dataset);
    return { kind: 'rows', view, ready: Promise.resolve(), destroy: () => view.destroy() };
  };

  /**
   * Ask a question and keep the answer where the source is: a Lens view states it in
   * place, and so does the Lens toolbar on a chart. ask() also opens the drawer, so the
   * drawer is closed again and focus goes back to where it was.
   */
  const askInPlace = (mounted, question, control) => {
    const before = control ?? document.activeElement;
    mounted.view.ask(question);
    mounted.view.close();
    giveFocusBack(before);
  };

  /**
   * Ask in the chat beside the source. The chat takes focus to its question field; the page
   * hands it back to the control the visitor used, so a second question is one click away.
   * The chat announces each settled answer itself.
   */
  const askInChat = (mounted, question, control) => {
    const before = control ?? document.activeElement;
    mounted.view.chat(question);
    giveFocusBack(before);
  };

  const giveFocusBack = (before) => {
    if (before && before !== document.body && before.isConnected && typeof before.focus === 'function') {
      before.focus({ preventScroll: true });
      return;
    }
    // Nothing had focus (an answer asked as the page loads): blurring alone would leave the
    // browser's Tab starting point inside the component. Put it back at the top of the page,
    // so the first Tab still reaches "Skip to content".
    const body = document.body;
    const stated = body.getAttribute('tabindex');
    body.setAttribute('tabindex', '-1');
    body.focus({ preventScroll: true });
    if (stated === null) body.removeAttribute('tabindex');
    else body.setAttribute('tabindex', stated);
  };

  /** The label an answer carries, as Lens shows it: Checked, Statistic or Estimate. */
  const KINDS = { checked: 'Checked', statistic: 'Statistic', estimate: 'Estimate' };
  const kindTag = (kind) => el('span', { class: 'kind-tag', 'data-kind': kind, text: KINDS[kind] ?? kind });

  /**
   * A row of a question list: a button that asks, and optionally why the answer matters.
   * `kind` puts the label the answer will carry in front of the question.
   */
  const askRow = (question, onAsk, why, kind) => {
    const text = el('span', { class: 'ask-text', text: question });
    const button = el('button', { type: 'button', class: 'ask' }, [
      kind ? el('span', { class: 'ask-body' }, [kindTag(kind), text]) : text,
      el('span', { class: 'ask-mark', 'aria-hidden': 'true' }),
    ]);
    button.addEventListener('click', () => onAsk(button));
    const item = el('li', {}, [button]);
    if (why) {
      sequence += 1;
      const id = `why-${sequence}`;
      button.setAttribute('aria-describedby', id);
      item.append(el('p', { class: 'why', id, text: why }));
    }
    return item;
  };
  const markAsked = (button) => {
    button.setAttribute('data-asked', '');
    button.querySelector('.ask-mark').textContent = 'Asked';
  };

  /** Tabs with arrow keys, Home and End. `select(index)` is called when the choice changes. */
  const wireTabs = (list, select) => {
    const tabs = () => [...list.querySelectorAll('[role="tab"]')];
    const choose = (index, focus) => {
      tabs().forEach((tab, at) => {
        tab.setAttribute('aria-selected', at === index ? 'true' : 'false');
        tab.tabIndex = at === index ? 0 : -1;
      });
      if (focus) tabs()[index].focus();
      select(index);
    };
    list.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) choose(tabs().indexOf(tab), false);
    });
    list.addEventListener('keydown', (event) => {
      const all = tabs();
      const at = all.indexOf(document.activeElement);
      if (at < 0) return;
      const to = { ArrowRight: (at + 1) % all.length, ArrowLeft: (at - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      choose(to, true);
    });
    return choose;
  };

  return { functionName, slug, el, examples, counts, fillCounts, groups, lens, install, missing, drawChart, mount, askInPlace, askInChat, askRow, kindTag, markAsked, wireTabs };
})();
