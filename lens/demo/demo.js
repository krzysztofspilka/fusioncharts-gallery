// The host page. auto.js has already started Lens with default options, before any chart
// exists, so every chart below is picked up as it renders.
(() => {
  const demo = window.LensDemo;
  const charts = window.LensDemoCharts;
  const { FusionCharts, FusionLens } = window;
  const $ = (id) => document.getElementById(id);

  charts.wireThemeToggle($('theme-toggle'));

  // ── Existing charts: plain FusionCharts, nothing Lens-specific ──
  const revenueChart = demo.draw('column2d', 'chart-revenue', demo.revenue(105000));
  const regionChart = demo.draw('mscolumn2d', 'chart-region', demo.region);
  const conversionChart = demo.draw('line', 'chart-conversion', demo.conversion);
  demo.draw('bar2d', 'chart-queues', demo.queues);
  demo.draw('pie2d', 'chart-share', demo.share);
  demo.draw('column2d', 'chart-private', demo.privateChart);

  let march = 105000;
  $('refresh-march').addEventListener('click', () => {
    march = march === 105000 ? 109500 : 105000;
    revenueChart.setJSONData(charts.styled(demo.revenue(march)));
    $('refresh-status').textContent = `March is now $${march.toLocaleString('en-US')}.`;
  });

  let added = 0;
  $('add-chart').addEventListener('click', () => {
    added += 1;
    const card = document.createElement('article');
    card.className = 'card';
    const target = document.createElement('div');
    target.className = 'chart';
    target.id = `chart-late-${added}`;
    card.append(target);
    $('late-charts').append(card);
    demo.draw('line', target.id, demo.shipments);
  });

  // ── The host's own table and selection ──
  const selected = new Set(['SO-4411', 'SO-4413', 'SO-4415']);
  const body = $('orders-table').tBodies[0];
  const drawOrders = () => {
    body.replaceChildren(
      ...demo.orders.map((row) => {
        const line = document.createElement('tr');
        line.setAttribute('aria-selected', selected.has(row.order) ? 'true' : 'false');
        const pick = document.createElement('td');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = selected.has(row.order);
        box.setAttribute('aria-label', `Select ${row.order}`);
        box.addEventListener('change', () => {
          if (box.checked) selected.add(row.order);
          else selected.delete(row.order);
          drawOrders();
        });
        pick.append(box);
        const cells = [row.order, row.customer, row.region, `$${row.amount.toLocaleString('en-US')}`].map((text, index) => {
          const cell = document.createElement(index === 0 ? 'th' : 'td');
          if (index === 0) cell.scope = 'row';
          if (index === 3) cell.className = 'num';
          cell.textContent = text;
          return cell;
        });
        line.append(pick, ...cells);
        return line;
      }),
    );
    $('selection-status').textContent = `${selected.size} of ${demo.orders.length} rows selected.`;
  };
  drawOrders();

  if (!FusionLens) {
    $('diagnostics-output').textContent = 'Lens did not load. Run "npm run build" first.';
    return;
  }

  // Installations scoped to one section each, created before the page-wide one (an explicit
  // installation retires the one auto.js started). Each takes the charts inside its scope.
  // Actions on hover:
  const hoverLens = FusionLens.init(FusionCharts, { scope: '#hover-zone', ui: { entry: 'hover' } });
  demo.draw('line', 'chart-shipments', demo.shipments);

  // A configured toolbar: the analyst preset in a strip on the left, with an item of the host's own.
  const shareStatus = $('share-status');
  const share = {
    id: 'share',
    label: 'Share',
    icon: 'share',
    title: 'Send the brief to the team',
    onClick: ({ brief }) => {
      shareStatus.textContent = brief
        ? `The host's Share item received the brief of the answer on screen: ${brief.length.toLocaleString('en-US')} characters, ready to send.`
        : "The host's Share item ran. There is no answer on screen yet, so there is no brief to send: run a check first.";
    },
  };
  const toolbarLens = FusionLens.init(FusionCharts, {
    scope: '#toolbar-zone',
    ui: { toolbar: { preset: 'analyst', position: 'left', items: ['lens', '|', 'check', 'ask', '|', 'chart', 'table', 'evidence', 'export', share, 'more'] } },
  });
  const toolbarChart = demo.draw('mscolumn2d', 'chart-toolbar-left', demo.region, '100%');
  toolbarLens.attach(toolbarChart, demo.regionMapping);
  // The minimal preset, for one view, in the host's own header.
  const targetChart = demo.draw('bar2d', 'chart-toolbar-target', demo.queues, '100%');
  toolbarLens.attach(targetChart).configure({ toolbar: { preset: 'minimal', position: 'top', target: 'app-header' } });

  // The chat beside the chart, open from the start. No ai option: this site has no endpoint,
  // so the chat answers locally and says so.
  const chatLens = FusionLens.init(FusionCharts, { scope: '#chat-zone', ui: { chat: { position: 'right', width: 340, open: true } } });
  const chatChart = demo.draw('mscolumn2d', 'chart-chat', demo.region, '100%');
  const chatView = chatLens.attach(chatChart, demo.regionMapping);
  $('chat-ask').addEventListener('click', () => chatView.chat('Which region contributed most to the change in revenue from February to March?'));

  // The page-wide installation, with default options.
  const lens = FusionLens.init(FusionCharts);

  // ── Host declarations for two of the existing charts ──
  const revenueView = lens.attach(revenueChart);
  lens.attach(regionChart, demo.regionMapping);
  lens.attach(conversionChart, demo.conversionMapping);

  // ── Statistics and estimates: a host chart, the Estimate menu's questions, inspect() ──
  const estimatesChart = demo.draw('line', 'chart-estimates', demo.subscriptions);
  const estimatesView = lens.attach(estimatesChart, demo.subscriptionsMapping);
  const offered = (id) => (estimatesView.inspect().estimates ?? []).find((item) => item.id === id && item.eligible)?.question;
  $('estimate-forecast').addEventListener('click', () => estimatesView.ask(offered('forecast') ?? 'Where is revenue heading?'));
  $('estimate-statistic').addEventListener('click', () => estimatesView.ask(offered('statistics') ?? 'What is the average revenue?'));
  estimatesChart.addEventListener('renderComplete', () => {
    $('estimates-output').textContent = JSON.stringify(estimatesView.inspect().estimates ?? [], null, 2);
  });

  // ── Data: one call each ──
  const ticketsView = lens.explore($('rows-tickets'), demo.rows.tickets);
  lens.explore($('rows-queues'), demo.rows.queues);
  lens.explore($('rows-region'), demo.rows.region, demo.regionDataset);
  lens.explore($('rows-ambiguous'), demo.rows.ambiguous);

  // ── Data in other shapes: columns, text with a locale, a URL loaded again on request ──
  lens.explore($('data-columns'), demo.columns);
  lens.explore($('data-text'), demo.germanCsv);
  const urlView = lens.explore($('data-url'), { url: '/samples/weekly-backlog.csv' });
  $('data-reload').addEventListener('click', () => {
    const status = $('data-reload-status');
    status.textContent = 'Loading…';
    Promise.resolve(urlView.reload()).then(() => {
      status.textContent = 'Loaded again: a new revision of the same file.';
    });
  });

  // ── A selection in the host's table, analysed in a modal ──
  const analyze = (rows, selection) => {
    if (typeof lens.analyze !== 'function') return;
    lens.analyze(rows, {
      title: 'Open orders',
      selection,
      total: demo.orders.length,
      surface: 'modal',
      // The host says what its columns mean: the order number identifies a row, the amount is money.
      dataset: {
        fields: {
          order: { role: 'id' },
          customer: { role: 'dimension' },
          region: { role: 'dimension' },
          amount: { role: 'measure', unit: 'USD' },
        },
      },
    });
  };
  $('analyze-selection').addEventListener('click', () => analyze(demo.orders.filter((row) => selected.has(row.order)), true));
  $('analyze-all').addEventListener('click', () => analyze(demo.orders, false));
  $('open-modal').addEventListener('click', () => revenueView.open({ surface: 'modal' }));
  $('ask-revenue').addEventListener('click', () => revenueView.ask('Which month has the highest revenue?'));

  // ── What the developer sees ──
  $('inspect-output').textContent = JSON.stringify(ticketsView.inspect(), null, 2);
  const showDiagnostics = () => {
    const list = $('diagnostics-output');
    const all = [...lens.diagnostics(), ...hoverLens.diagnostics(), ...toolbarLens.diagnostics(), ...chatLens.diagnostics()];
    list.replaceChildren(
      ...all.map((diagnostic) => {
        const item = document.createElement('li');
        const code = document.createElement('span');
        code.className = 'code';
        code.textContent = `${diagnostic.severity} · ${diagnostic.code}`;
        item.append(code, document.createElement('br'), diagnostic.message);
        return item;
      }),
    );
    if (!list.children.length) list.textContent = 'No diagnostics.';
  };
  showDiagnostics();
  setTimeout(showDiagnostics, 1500);

  // For poking at the SDK from the console.
  window.lensDemo = { lens, hoverLens, toolbarLens, chatLens, chatView, urlView, estimatesView, ticketsView, revenueView, revenueChart, regionChart, conversionChart, showDiagnostics };

  // ── Deep links to a state, for review and screenshots ──
  //   ?theme=dark            light or dark, whatever the system says
  //   ?at=rows               scroll to a section: existing, hover, rows, selection, toolbar, chat, estimates, data, developer
  //   ?open=revenue          open monthly revenue (add &surface=modal for the modal)
  //   ?ask=...               open monthly revenue and ask this
  //   ?show=work             with ?open: show the working, or sources
  //   ?refresh=1             with ?open: refresh March afterwards, so the answer expires
  //   ?analyze=selection     analyse the selected order rows in a modal
  //   ?shot=1                with ?at: move the section to the top without scrolling (headless screenshots)
  const params = new URLSearchParams(window.location.search);
  const theme = params.get('theme');
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.setAttribute('data-theme', theme);
    charts.restyle();
  }
  const section = { existing: 'existing-heading', hover: 'hover-heading', rows: 'rows-heading', selection: 'selection-heading', toolbar: 'toolbar-heading', chat: 'chat-heading', estimates: 'estimates-heading', data: 'data-heading', developer: 'developer-heading' }[params.get('at')];
  window.setTimeout(() => {
    if (section && params.has('shot')) {
      // A headless screenshot is taken from the top of the document: move the section there instead of scrolling.
      const top = $(section).closest('section').getBoundingClientRect().top + window.scrollY;
      document.body.style.marginTop = `${-Math.round(top)}px`;
    } else if (section) {
      $(section).scrollIntoView({ block: 'start' });
    }
    const surface = params.get('surface') === 'modal' ? 'modal' : undefined;
    if (params.get('ask')) revenueView.ask(params.get('ask'));
    else if (params.has('open')) revenueView.open({ surface });
    if (params.get('analyze') === 'selection') $('analyze-selection').click();
    window.setTimeout(() => {
      const panel = document.querySelector('[data-fusionlens-ui="panel"]');
      const press = (label) => [...(panel?.shadowRoot?.querySelectorAll('button') ?? [])].find((button) => button.textContent.startsWith(label))?.click();
      if (params.get('show') === 'work') press('Show work');
      if (params.get('show') === 'sources') press('Source values');
      if (params.get('show') === 'developer') press('Developer details');
      if (params.has('refresh')) $('refresh-march').click();
    }, 300);
  }, 400);
})();
