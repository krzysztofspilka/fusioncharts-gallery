// The examples index: the library grouped by function or by industry. Every word of an
// example comes from its file and goes in as text.
(() => {
  const site = window.LensSite;
  const { el } = site;
  const $ = (id) => document.getElementById(id);

  const by = new URLSearchParams(window.location.search).get('by') === 'industry' ? 'industry' : 'function';
  $(by === 'industry' ? 'by-industry' : 'by-function').setAttribute('aria-current', 'page');

  /** "1 statistic, 2 estimates": the labelled cases an example has, or '' when it has none. */
  const labelled = (example) => {
    const items = example.estimates ?? [];
    const count = (kind, word) => {
      const n = items.filter((item) => item.kind === kind).length;
      return n === 0 ? '' : `${n} ${word}${n === 1 ? '' : 's'}`;
    };
    return [count('statistic', 'statistic'), count('estimate', 'estimate')].filter(Boolean).join(', ');
  };

  const row = (example) =>
    el('li', { class: 'example-row' }, [
      el('p', { class: 'example-title' }, [el('a', { href: `/example.html?id=${encodeURIComponent(example.id)}`, text: example.title })]),
      el('p', { class: 'example-decision', text: example.decision }),
      el('p', { class: 'example-meta' }, [
        el('span', { text: example.role }),
        // The group already names one of the two: show the other.
        el('span', { text: by === 'industry' ? site.functionName(example.function) : example.industry }),
        el('span', { text: example.source.kind === 'chart' ? 'From a chart' : 'From rows' }),
        // Where an example has them, say so: its statistics and estimates are labelled apart.
        ...(labelled(example) ? [el('span', { text: labelled(example) })] : []),
      ]),
    ]);

  site
    .examples()
    .then((library) => {
      site.fillCounts(library);
      const groups = site.groups(library, by);
      $('jump').replaceChildren(...groups.map((group) => el('li', {}, [el('a', { href: `#${group.id}`, text: group.name })])));
      $('groups').replaceChildren(
        ...groups.map((group) =>
          el('section', { class: 'group', id: group.id, 'aria-labelledby': `${group.id}-title` }, [
            el('div', { class: 'group-head' }, [
              el('h2', { id: `${group.id}-title`, text: group.name }),
              el('p', { class: 'count', text: group.examples.length === 1 ? '1 example' : `${group.examples.length} examples` }),
            ]),
            el('ul', { class: 'example-list' }, group.examples.map(row)),
          ]),
        ),
      );
      // The groups arrive after the page: honour a link that points at one.
      const target = groups.find((group) => `#${group.id}` === window.location.hash);
      if (target) document.getElementById(target.id).scrollIntoView({ block: 'start' });
    })
    .catch(() => {
      $('groups').replaceChildren(el('p', { class: 'placeholder', text: 'The example library did not load. Run "npm run build", then reload this page.' }));
    });
})();
