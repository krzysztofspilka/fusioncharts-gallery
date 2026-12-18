// One example, live. The page draws the source (a host chart, or rows handed to Lens) and
// lists the example's questions: its checks, its statistics and estimates (each with the
// label its answer carries), and its limits. Every answer is computed by Lens when run.
// The page itself states no figure: the prose is the example's own, set as text.
(() => {
  const site = window.LensSite;
  const { el } = site;
  const $ = (id) => document.getElementById(id);

  const id = new URLSearchParams(window.location.search).get('id');
  const fail = (why) => {
    $('example').hidden = true;
    $('missing').hidden = false;
    if (why) $('missing-why').textContent = why;
    document.title = 'No such example | Lens';
  };

  const show = (library, example) => {
    const name = site.functionName(example.function);
    document.title = `${example.title} | Lens`;
    $('crumb').textContent = name;
    $('crumb').href = `/examples.html#${example.function}`;
    $('who').textContent = `${example.role} · ${example.industry}`;
    $('title').textContent = example.title;
    $('decision').textContent = example.decision;
    $('context').textContent = example.context;
    $('takeaway').textContent = example.takeaway;

    // The live source.
    const mounted = site.mount(example, $('source'));
    const ask = (question) => (button) => {
      if (!mounted) return;
      mounted.view.ask(question);
      site.markAsked(button);
    };
    $('checks').replaceChildren(...example.checks.map((check) => site.askRow(check.question, ask(check.question), check.why)));
    const estimates = example.estimates ?? [];
    $('estimates-part').hidden = estimates.length === 0;
    $('estimates').replaceChildren(...estimates.map((item) => site.askRow(item.question, ask(item.question), item.why, item.kind)));
    $('limits').replaceChildren(...example.limits.map((limit) => site.askRow(limit.question, ask(limit.question), limit.why)));

    // How it is wired, for the developer.
    const chart = example.source.kind === 'chart';
    $('meta-function').textContent = name;
    $('meta-industry').textContent = example.industry;
    $('meta-role').textContent = example.role;
    $('meta-source').textContent = chart ? 'A chart this page already draws. Lens reads it in place.' : 'Rows this page holds. Lens draws the view.';
    // The call as the example makes it: with the declaration only when the example has one.
    const declared = Boolean(example.dataset);
    $('meta-call').textContent = chart
      ? (declared ? 'lens.attach(chart, declaration);' : 'lens.attach(chart);')
      : (declared ? 'lens.explore(element, rows, declaration);' : 'lens.explore(element, rows);');
    if (example.dataset) $('meta-dataset').textContent = JSON.stringify(example.dataset, null, 2);
    else $('meta-declares').textContent = 'Nothing. Lens works from the data alone.';

    // Neighbours in the library's order.
    const at = library.examples.indexOf(example);
    const neighbour = (other, label, side) =>
      el('a', { class: side, href: `/example.html?id=${encodeURIComponent(other.id)}` }, [
        el('span', { class: 'eyebrow', text: `${label} · ${site.functionName(other.function)}` }),
        el('span', { class: 'pager-title', text: other.title }),
      ]);
    const links = [];
    if (at > 0) links.push(neighbour(library.examples[at - 1], 'Previous', 'previous'));
    if (at < library.examples.length - 1) links.push(neighbour(library.examples[at + 1], 'Next', 'next'));
    $('pager').replaceChildren(...links);
  };

  site
    .examples()
    .then((library) => {
      const example = library.examples.find((candidate) => candidate.id === id);
      if (example) show(library, example);
      else fail();
    })
    .catch(() => fail('The example library did not load. Run "npm run build", then reload this page.'));
})();
