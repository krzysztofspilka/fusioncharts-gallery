(function answerFrom(saved, otherwise) {
  const real = window.fetch.bind(window);
  const find = ({ pathname, search, searchParams }, body) => {
    if (body) return saved[pathname + body] ?? otherwise;
    if (!searchParams.has("batch")) return saved[pathname + search];
    // tRPC puts several questions in one address. Each was saved by itself.
    const inputs = JSON.parse(searchParams.get("input") ?? "{}");
    const [, folder, names] = /^(.*\/)([^/]*)$/.exec(pathname);
    const answers = names.split(",").map((name, i) => saved[`${folder}${name}?batch=1&input=${encodeURIComponent(JSON.stringify(inputs[i] === undefined ? {} : { 0: inputs[i] }))}`]);
    return answers.includes(undefined) ? undefined : [200, answers.flatMap(([, answer]) => answer)];
  };
  window.fetch = (request, options) => {
    const [status, answer] = find(new URL(request.url ?? request, location.href), options?.body) ?? [];
    return status ? Promise.resolve(Response.json(answer, { status })) : real(request, options);
  };
})({"/api/growth?since=2018":[200,[{"name":"China","twh":839,"times":4.7},{"name":"United States","twh":303.8,"times":3.3},{"name":"Japan","twh":96.8,"times":1.6},{"name":"Germany","twh":74.1,"times":1.7},{"name":"Brazil","twh":70.7,"times":20.2},{"name":"Spain","twh":58.3,"times":4.6},{"name":"Italy","twh":36,"times":1.6},{"name":"France","twh":25.1,"times":2.2}]],"/api/growth?since=2019":[200,[{"name":"China","twh":839,"times":3.7},{"name":"United States","twh":303.8,"times":2.8},{"name":"Japan","twh":96.8,"times":1.4},{"name":"Germany","twh":74.1,"times":1.6},{"name":"Brazil","twh":70.7,"times":10.6},{"name":"Spain","twh":58.3,"times":3.9},{"name":"Italy","twh":36,"times":1.5},{"name":"France","twh":25.1,"times":2.1}]],"/api/growth?since=2020":[200,[{"name":"China","twh":839,"times":3.2},{"name":"United States","twh":303.8,"times":2.3},{"name":"Japan","twh":96.8,"times":1.3},{"name":"Germany","twh":74.1,"times":1.5},{"name":"Brazil","twh":70.7,"times":6.6},{"name":"Spain","twh":58.3,"times":2.8},{"name":"Italy","twh":36,"times":1.4},{"name":"France","twh":25.1,"times":1.9}]],"/api/growth?since=2021":[200,[{"name":"China","twh":839,"times":2.6},{"name":"United States","twh":303.8,"times":1.8},{"name":"Japan","twh":96.8,"times":1.1},{"name":"Germany","twh":74.1,"times":1.5},{"name":"Brazil","twh":70.7,"times":4.2},{"name":"Spain","twh":58.3,"times":2.2},{"name":"Italy","twh":36,"times":1.4},{"name":"France","twh":25.1,"times":1.6}]],"/api/growth?since=2022":[200,[{"name":"China","twh":839,"times":2},{"name":"United States","twh":303.8,"times":1.5},{"name":"Japan","twh":96.8,"times":1.1},{"name":"Germany","twh":74.1,"times":1.2},{"name":"Brazil","twh":70.7,"times":2.3},{"name":"Spain","twh":58.3,"times":1.6},{"name":"Italy","twh":36,"times":1.3},{"name":"France","twh":25.1,"times":1.3}]],"/api/growth?since=2023":[200,[{"name":"China","twh":839,"times":1.4},{"name":"United States","twh":303.8,"times":1.3},{"name":"Japan","twh":96.8,"times":1},{"name":"Germany","twh":74.1,"times":1.2},{"name":"Brazil","twh":70.7,"times":1.4},{"name":"Spain","twh":58.3,"times":1.2},{"name":"Italy","twh":36,"times":1.2},{"name":"France","twh":25.1,"times":1.1}]]});
