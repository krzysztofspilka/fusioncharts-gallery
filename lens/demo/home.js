// The landing page. Every live block is the real SDK: the hero, the working and the limits
// run on examples from the library, the data section on samples and on files the visitor
// drops, the configurator on a chart this page draws. The page supplies the questions and
// the settings; Lens computes every answer.
(() => {
  const site = window.LensSite;
  const { el } = site;
  const $ = (id) => document.getElementById(id);

  // Which examples the page puts on show. Each id is a file under examples/.
  // The stage shows charts an application already draws: one from each of five functions.
  const HERO = ['parks-budget-against-actual', 'q3-quota-attainment-by-rep', 'cases-on-hand-by-storage-class', 'sla-resolution-rate-by-month', 'claims-attrition-by-quarter'];
  const CONFIGURE = ['overtime-hours-by-plant', 'first-response-time-by-channel'];
  const LABELS = 'landing-page-conversion-redesign';
  const WORKING = 'paid-spend-by-channel';
  const LIMITS = 'overdue-receivables-by-customer';
  const WAY_CHART = 'first-response-time-by-channel';
  const WAY_TABLE = 'open-tickets-by-queue';
  // The rows of the specification's own install snippet, as the "Your data" tab prints them.
  const WAY_ROWS = [
    { date: '2026-03-02', tickets: 35 },
    { date: '2026-03-09', tickets: 42 },
  ];

  const who = (example) => `${example.role} · ${example.industry}`;
  const link = (example) => `/example.html?id=${encodeURIComponent(example.id)}`;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  /** Bring a node on screen after a question was asked from elsewhere on the page. */
  const reveal = (node, within = 0.55) => {
    const box = node.getBoundingClientRect();
    if (box.top >= 0 && box.top < window.innerHeight * within) return;
    node.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  };

  // ── 1. The component: the toolbar and the chat on a decision the visitor picks ──
  // Wide, the chat docks beside the chart: Lens narrows the chart and gives its width back
  // on close. Narrow, there is no room beside it, so the page gives the chat an element of
  // its own under the chart (ui.chat.target). The hero has an installation of its own for that.
  const WIDE = window.matchMedia('(min-width: 900px)');
  const stage = (find) => {
    const chosen = HERO.map(find).filter(Boolean);
    if (!chosen.length) return;
    const tabs = $('stage-tabs');
    tabs.replaceChildren(
      ...chosen.map((example, index) =>
        el('button', {
          type: 'button',
          class: 'tab',
          role: 'tab',
          id: `stage-tab-${index}`,
          'aria-controls': 'stage-panel',
          'aria-selected': index === 0 ? 'true' : 'false',
          tabindex: index === 0 ? '0' : '-1',
          text: site.functionName(example.function),
        }),
      ),
    );
    let shown = 0;
    let live = null;
    const show = (index) => {
      shown = index;
      const example = chosen[index];
      live?.mounted?.destroy();
      live?.installation?.destroy();
      $('stage-chat').replaceChildren();
      const wide = WIDE.matches;
      $('stage').toggleAttribute('data-docked', wide);
      const installation = site.install('#stage', {
        ui: { chat: wide ? { position: 'right', width: 340, open: true } : { target: '#stage-chat', open: true } },
      });
      $('stage-panel').setAttribute('aria-labelledby', `stage-tab-${index}`);
      $('stage-who').textContent = who(example);
      $('stage-decision').textContent = example.decision;
      $('stage-link').href = link(example);
      const mounted = site.mount(example, $('stage-view'), installation);
      const current = { installation, mounted };
      live = current;
      // Lead with an answer where the chat sits beside the chart: the example's first
      // question, asked once the chart is drawn, unless the visitor has asked one already.
      let askedByVisitor = false;
      if (wide) {
        mounted?.ready.then(() => {
          if (live === current && !askedByVisitor) site.askInChat(mounted, example.checks[0].question);
        });
      }
      // Two checks and, where the example has one, a statistic or an estimate with its label.
      const extra = (example.estimates ?? [])[0];
      const picks = [...example.checks.slice(0, extra ? 2 : 3), ...(extra ? [extra] : [])];
      $('stage-questions').replaceChildren(
        ...picks.map((check) => {
          const chip = el('button', { type: 'button', class: 'chip' }, check.kind ? [site.kindTag(check.kind), check.question] : [check.question]);
          chip.addEventListener('click', () => {
            if (!mounted) return;
            askedByVisitor = true;
            // A chart still drawing is asked once it is drawn.
            mounted.ready.then(() => {
              if (live !== current) return;
              site.askInChat(mounted, check.question, chip);
              if (!WIDE.matches) reveal($('stage-chat'), 0.5);
            });
          });
          return chip;
        }),
      );
    };
    site.wireTabs(tabs, show);
    show(0);
    // Crossing the width where the chat fits beside the chart: set the stage up again.
    WIDE.addEventListener('change', () => show(shown));
  };

  // ── 2. The data an app already has ──
  // Fictional results in the shapes the services return them, as an app's own API would
  // pass them through. The declarations say what the columns mean, as the host would.
  const net = (rows) => rows.map(([month, value]) => ({ month, net_revenue: value }));
  const POSTGRES = {
    command: 'SELECT',
    rowCount: 6,
    fields: [{ name: 'month', dataTypeID: 25 }, { name: 'net_revenue', dataTypeID: 1700 }],
    rows: net([['2026-05', '412880.00'], ['2026-06', '436120.50'], ['2026-07', '429310.00'], ['2026-08', '451975.25'], ['2026-09', '468402.00'], ['2026-10', '459880.75']]),
  };
  const BIGQUERY = {
    kind: 'bigquery#queryResponse',
    schema: { fields: [{ name: 'week', type: 'DATE', mode: 'NULLABLE' }, { name: 'signups', type: 'INTEGER', mode: 'NULLABLE' }] },
    rows: [['2026-09-07', '412'], ['2026-09-14', '447'], ['2026-09-21', '398'], ['2026-09-28', '463'], ['2026-10-05', '471'], ['2026-10-12', '455'], ['2026-10-19', '502'], ['2026-10-26', '488']]
      .map((row) => ({ f: row.map((v) => ({ v })) })),
    totalRows: '8',
    jobComplete: true,
  };
  const SNOWFLAKE = {
    resultSetMetaData: {
      numRows: 5,
      format: 'jsonv2',
      rowType: [{ name: 'WAREHOUSE', type: 'text', nullable: false }, { name: 'UNITS_ON_HAND', type: 'fixed', scale: 0, nullable: false }],
    },
    data: [['Leeds', '18240'], ['Rotterdam', '22615'], ['Lyon', '9870'], ['Gdansk', '14402'], ['Porto', '11935']],
  };
  const SAMPLES = [
    {
      id: 'postgres',
      label: 'Postgres result',
      source: () => POSTGRES,
      dataset: {
        fields: {
          month: { role: 'time', type: 'date', format: 'YYYY-MM' },
          net_revenue: { role: 'measure', label: 'Net revenue', unit: 'USD', aggregation: 'sum' },
        },
      },
      code: [
        '// node-postgres, passed through by your API as JSON',
        "const result = await api.get('/reports/net-revenue');",
        "// { fields: [{ name: 'month' }, { name: 'net_revenue' }],",
        "//   rows: [{ month: '2026-05', net_revenue: '412880.00' }, …] }",
        '',
        'lens.explore(element, result, {',
        '  fields: {',
        "    month: { role: 'time', type: 'date', format: 'YYYY-MM' },",
        "    net_revenue: { role: 'measure', label: 'Net revenue', unit: 'USD', aggregation: 'sum' },",
        '  },',
        '});',
      ],
    },
    {
      id: 'bigquery',
      label: 'BigQuery result',
      source: () => BIGQUERY,
      code: [
        '// BigQuery jobs.query response, passed through by your API',
        "const response = await api.get('/reports/weekly-signups');",
        "// { schema: { fields: [{ name: 'week', type: 'DATE' }, { name: 'signups', type: 'INTEGER' }] },",
        "//   rows: [{ f: [{ v: '2026-09-07' }, { v: '412' }] }, …], totalRows: '8' }",
        '',
        'lens.explore(element, response);',
      ],
    },
    {
      id: 'snowflake',
      label: 'Snowflake result',
      source: () => SNOWFLAKE,
      dataset: {
        fields: {
          WAREHOUSE: { role: 'dimension', label: 'Warehouse' },
          UNITS_ON_HAND: { role: 'measure', label: 'Units on hand' },
        },
      },
      code: [
        '// Snowflake SQL API response (jsonv2), passed through by your API',
        "const response = await api.get('/reports/stock');",
        "// { resultSetMetaData: { rowType: [{ name: 'WAREHOUSE', type: 'text' },",
        "//                                  { name: 'UNITS_ON_HAND', type: 'fixed' }] },",
        "//   data: [['Leeds', '18240'], …] }",
        '',
        'lens.explore(element, response, {',
        '  fields: {',
        "    WAREHOUSE: { role: 'dimension', label: 'Warehouse' },",
        "    UNITS_ON_HAND: { role: 'measure', label: 'Units on hand' },",
        '  },',
        '});',
      ],
    },
    {
      id: 'csv',
      label: 'CSV at a URL',
      file: '/samples/weekly-backlog.csv',
      source: () => ({ url: '/samples/weekly-backlog.csv' }),
      code: [
        '// Lens fetches the file from the page; refresh: 60 would load it again each minute',
        "lens.explore(element, { url: '/samples/weekly-backlog.csv' });",
      ],
    },
    {
      id: 'xlsx',
      label: 'Excel file at a URL',
      file: '/samples/headcount-by-department.xlsx',
      source: () => ({ url: '/samples/headcount-by-department.xlsx' }),
      code: [
        '// The workbook is read in the browser: the first visible sheet, its first row as the fields',
        "lens.explore(element, { url: '/samples/headcount-by-department.xlsx' });",
      ],
    },
  ];
  const size = (bytes) => (bytes < 1024 ? `${bytes} bytes` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} kB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

  const bring = () => {
    const api = site.lens();
    const slot = $('bring-view');
    if (!api) {
      slot.replaceChildren(site.missing());
      return;
    }
    let view = null;
    const showView = (source, dataset) => {
      view?.destroy();
      const target = el('div', { class: 'lens-view' });
      slot.replaceChildren(target);
      view = dataset ? api.explore(target, source, dataset) : api.explore(target, source);
    };
    const note = $('bring-file-note');
    const buttons = SAMPLES.map((sample) => {
      const button = el('button', { type: 'button', class: 'segment', 'aria-pressed': 'false', text: sample.label });
      button.addEventListener('click', () => choose(sample));
      return button;
    });
    $('samples').replaceChildren(...buttons);
    const press = (sample) => buttons.forEach((button, index) => button.setAttribute('aria-pressed', SAMPLES[index] === sample ? 'true' : 'false'));
    const choose = (sample) => {
      press(sample);
      $('bring-code').textContent = sample.code.join('\n');
      if (sample.file) {
        const name = sample.file.split('/').pop();
        note.replaceChildren('To try the drop yourself, ', el('a', { href: sample.file, download: name, text: `download ${name}` }), ' and drop it above.');
        note.hidden = false;
      } else {
        note.hidden = true;
      }
      showView(sample.source(), sample.dataset);
    };
    const takeFile = (file) => {
      if (!file) return;
      press(null);
      note.hidden = true;
      $('bring-code').textContent = [`// ${file.name}, ${size(file.size)}, from a drop or <input type="file">`, 'lens.explore(element, file);'].join('\n');
      showView(file);
    };
    const input = $('drop-file');
    input.addEventListener('change', () => {
      takeFile(input.files?.[0]);
      input.value = '';
    });
    const drop = $('drop');
    const over = (on) => drop.toggleAttribute('data-over', on);
    drop.addEventListener('dragover', (event) => {
      event.preventDefault();
      over(true);
    });
    drop.addEventListener('dragleave', () => over(false));
    drop.addEventListener('drop', (event) => {
      event.preventDefault();
      over(false);
      takeFile(event.dataTransfer?.files?.[0]);
    });
    choose(SAMPLES[0]);
  };

  // ── 3. The toolbar, configured: one chart, view.configure, and the settings as code ──
  const CHOICES = {
    preset: ['full', 'analyst', 'viewer', 'compact', 'minimal'],
    position: ['top', 'bottom', 'left', 'right'],
    variant: ['quiet', 'outlined', 'filled'],
    density: ['comfortable', 'compact'],
    labels: ['auto', 'icons', 'text'],
  };
  // What a preset sets for itself: the controls follow it, and only a change from it is written.
  const PRESET_LOOK = { minimal: { density: 'compact', labels: 'icons' } };
  const lookOf = (preset) => ({ density: 'comfortable', labels: 'auto', ...PRESET_LOOK[preset] });

  const configure = (find) => {
    const example = CONFIGURE.map(find).find(Boolean);
    const form = $('configure-form');
    const slot = $('configure-chart-slot');
    if (!example) return;
    const api = site.lens();
    if (!api) {
      slot.replaceChildren(site.missing());
      return;
    }
    for (const group of form.querySelectorAll('.segments[data-key]')) {
      const key = group.getAttribute('data-key');
      group.replaceChildren(
        ...CHOICES[key].map((value, index) =>
          el('label', { class: 'segment' }, [
            el('input', { type: 'radio', name: `toolbar-${key}`, value, checked: index === 0 }),
            el('span', { text: value }),
          ]),
        ),
      );
    }
    const mounted = site.mount(example, slot, api);
    const read = () => Object.fromEntries(Object.keys(CHOICES).map((key) => [key, form.elements[`toolbar-${key}`].value]));
    const set = (key, value) => {
      for (const input of form.querySelectorAll(`input[name="toolbar-${key}"]`)) input.checked = input.value === value;
    };
    const settings = () => {
      const chosen = read();
      const look = lookOf(chosen.preset);
      const toolbar = {};
      if (chosen.preset !== 'full') toolbar.preset = chosen.preset;
      if (chosen.position !== 'top') toolbar.position = chosen.position;
      if (chosen.variant !== 'quiet') toolbar.appearance = { variant: chosen.variant };
      if (chosen.density !== look.density) toolbar.density = chosen.density;
      if (chosen.labels !== look.labels) toolbar.labels = chosen.labels;
      return toolbar;
    };
    const write = (toolbar) => {
      const entries = Object.entries(toolbar);
      if (!entries.length) {
        $('configure-code').textContent = 'FusionLens.init(FusionCharts);\n// The defaults: the full set, on top.';
        return;
      }
      const value = (v) => (typeof v === 'string' ? `'${v}'` : `{ ${Object.entries(v).map(([k, w]) => `${k}: '${w}'`).join(', ')} }`);
      $('configure-code').textContent = [
        'FusionLens.init(FusionCharts, {',
        '  ui: {',
        '    toolbar: {',
        ...entries.map(([key, v]) => `      ${key}: ${value(v)},`),
        '    },',
        '  },',
        '});',
        '// or for one view: view.configure({ toolbar: { … } })',
      ].join('\n');
    };
    const status = $('configure-status');
    const apply = () => {
      const toolbar = settings();
      write(toolbar);
      mounted.view.configure({ toolbar: Object.keys(toolbar).length ? toolbar : null });
      // A side strip needs room beside the chart; where the card is too narrow, Lens puts it above.
      const wanted = read().position;
      window.setTimeout(() => {
        const strip = slot.querySelector('[data-fusionlens-ui="entry"][data-position]');
        const actual = strip?.getAttribute('data-position');
        status.textContent = (wanted === 'left' || wanted === 'right') && actual === 'top' ? `This card is too narrow to keep the chart readable beside a ${wanted} strip, so Lens put the strip above it.` : '';
      }, 120);
    };
    form.addEventListener('change', (event) => {
      if (event.target.name === 'toolbar-preset') {
        const look = lookOf(event.target.value);
        set('density', look.density);
        set('labels', look.labels);
      }
      apply();
    });
    form.addEventListener('submit', (event) => event.preventDefault());
    mounted.ready.then(apply);
  };

  // ── 2. Labels: one chart, a checked figure, a statistic and two estimates ──
  const labels = (find) => {
    const example = find(LABELS);
    if (!example) return;
    $('labels-who').textContent = who(example);
    $('labels-decision').textContent = example.decision;
    const mounted = site.mount(example, $('labels-view'));
    if (!mounted) return;
    const row = (question, kind) => site.askRow(question, () => mounted.view.ask(question), undefined, kind);
    const list = $('labels-questions');
    const estimates = example.estimates ?? [];
    list.replaceChildren(
      ...(example.checks[0] ? [row(example.checks[0].question, 'checked')] : []),
      ...estimates.map((item) => row(item.question, item.kind)),
    );
    // A statistic for this chart, in the words Lens itself offers in its Estimate menu.
    mounted.ready.then(() => {
      const statistic = (mounted.view.inspect().estimates ?? []).find((item) => item.kind === 'statistic' && item.eligible && item.question);
      if (statistic && list.children.length > 0) list.children[0].after(row(statistic.question, 'statistic'));
    });
  };

  // ── 5. The working: a chart this page draws, with Lens on it ──
  const working = (find) => {
    const example = find(WORKING);
    if (!example) return;
    $('working-who').textContent = who(example);
    $('working-decision').textContent = example.decision;
    const mounted = site.mount(example, $('working-view'));
    const picks = ['contribution', 'compare'].map((tool) => example.checks.find((check) => check.tool === tool)).filter(Boolean);
    $('working-questions').replaceChildren(
      ...picks.map((check) => site.askRow(check.question, () => mounted?.view.ask(check.question))),
    );
  };

  // ── 6. The limits: questions the rows cannot answer as asked ──
  // The ones Lens narrows: a cause, and a total that would add balances across dates.
  const limits = (find) => {
    const example = find(LIMITS);
    if (!example) return;
    $('limits-who').textContent = who(example);
    $('limits-decision').textContent = example.decision;
    const slot = $('limits-view');
    const mounted = site.mount(example, slot);
    const narrowed = example.limits.filter((limit) => limit.expect?.kind === 'narrower');
    $('limits-questions').replaceChildren(
      // The library lists the total first; the page's sentence names the cause first.
      ...[...narrowed].reverse().map((limit) =>
        site.askRow(limit.question, (button) => {
          if (!mounted) return;
          site.askInPlace(mounted, limit.question, button);
          const why = $('limits-why');
          why.textContent = limit.why;
          // Side by side, the answer is beside the list: bring the view up if it is out of
          // sight. Stacked, the reason sits between the list and the view: bring the reason
          // to the top, with Lens's answer right under it.
          const stacked = slot.getBoundingClientRect().top >= why.getBoundingClientRect().bottom;
          if (stacked) reveal(why, 0.25);
          else reveal(slot);
        }),
      ),
    );
  };

  // ── 7. The decisions, by function and by industry ──
  const directory = (library) => {
    const row = (group, href) =>
      el('li', {}, [
        el('a', { href }, [
          el('span', { class: 'dir-name', text: group.name }),
          el('span', { class: 'count' }, [String(group.examples.length), el('span', { class: 'visually-hidden', text: group.examples.length === 1 ? ' example' : ' examples' })]),
        ]),
      ]);
    $('by-function').replaceChildren(...site.groups(library, 'function').map((group) => row(group, `/examples.html#${group.id}`)));
    $('by-industry').replaceChildren(...site.groups(library, 'industry').map((group) => row(group, `/examples.html?by=industry#${group.id}`)));
  };

  // ── 8. The three ways in, each running beside its snippet ──
  const ways = (find) => {
    const api = site.lens();
    const make = {
      // Nothing but a chart: auto.js, loaded by this page, finds it and adds the toolbar.
      chart: () => {
        const example = find(WAY_CHART);
        if (example) site.drawChart(example, $('way-chart-view'));
      },
      // A plain HTML table, built here from an example's values, then one call.
      table: () => {
        const example = find(WAY_TABLE);
        if (!example) return;
        const source = example.source.dataSource;
        const table = el('table', { class: 'host-table', id: 'open-tickets' }, [
          el('caption', { text: source.chart.caption }),
          el('thead', {}, [el('tr', {}, [el('th', { scope: 'col', text: source.chart.xAxisName }), el('th', { scope: 'col', class: 'num', text: source.chart.yAxisName })])]),
          el('tbody', {}, source.data.map((point) => el('tr', {}, [el('th', { scope: 'row', text: point.label }), el('td', { class: 'num', text: String(point.value) })]))),
        ]);
        $('way-table-view').replaceChildren(el('div', { class: 'host-table-card' }, [table]));
        if (typeof api.table === 'function') api.table(table);
      },
      rows: () => {
        const target = el('div', { class: 'lens-view' });
        $('way-rows-view').replaceChildren(target);
        api.explore(target, WAY_ROWS);
      },
    };
    const names = Object.keys(make);
    const made = new Set();
    const show = (index) => {
      names.forEach((name, at) => {
        $(`way-${name}`).hidden = at !== index;
      });
      const name = names[index];
      if (made.has(name)) return;
      made.add(name);
      if (api) make[name]();
      else $(`way-${name}-view`).replaceChildren(site.missing());
    };
    site.wireTabs($('ways-tabs'), show);
    show(0);
  };

  // ── 9. Where the data goes: what this tab has requested, counted by the browser itself ──
  const meter = () => {
    if (typeof PerformanceObserver !== 'function' || !performance.getEntriesByType) return;
    const count = () => {
      const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
      let here = 0;
      let elsewhere = 0;
      for (const entry of entries) {
        let url;
        try {
          url = new URL(entry.name, window.location.href);
        } catch {
          continue;
        }
        if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
        if (url.origin === window.location.origin) here += 1;
        else elsewhere += 1;
      }
      $('meter-here').textContent = String(here);
      $('meter-elsewhere').textContent = String(elsewhere);
      $('meter').hidden = false;
    };
    try {
      new PerformanceObserver(count).observe({ type: 'resource', buffered: true });
    } catch {
      return;
    }
    count();
  };

  site
    .examples()
    .then((library) => {
      const find = (id) => library.examples.find((example) => example.id === id);
      site.fillCounts(library);
      directory(library);
      stage(find);
      labels(find);
      bring();
      configure(find);
      working(find);
      limits(find);
      ways(find);
    })
    .catch(() => {
      $('stage-view').replaceChildren(el('p', { class: 'placeholder', text: 'The example library did not load. Run "npm run build", then reload this page.' }));
    })
    .finally(meter);
})();
