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
})({"/api/steps/Germany":[200,[{"year":2014,"twh":35.5,"added":null},{"year":2015,"twh":38.1,"added":2.6},{"year":2016,"twh":37.6,"added":-0.5},{"year":2017,"twh":38.8,"added":1.2},{"year":2018,"twh":44.3,"added":5.5},{"year":2019,"twh":45.2,"added":0.9},{"year":2020,"twh":49.5,"added":4.3},{"year":2021,"twh":49.3,"added":-0.2},{"year":2022,"twh":60.3,"added":11},{"year":2023,"twh":63.9,"added":3.6},{"year":2024,"twh":74.1,"added":10.2}]],"/api/steps/Spain":[200,[{"year":2014,"twh":13.7,"added":null},{"year":2015,"twh":13.9,"added":0.2},{"year":2016,"twh":13.6,"added":-0.3},{"year":2017,"twh":14.4,"added":0.8},{"year":2018,"twh":12.7,"added":-1.7},{"year":2019,"twh":15.1,"added":2.4},{"year":2020,"twh":20.7,"added":5.6},{"year":2021,"twh":27.1,"added":6.4},{"year":2022,"twh":35.7,"added":8.6},{"year":2023,"twh":48.6,"added":12.9},{"year":2024,"twh":58.3,"added":9.7}]],"/api/steps/Italy":[200,[{"year":2014,"twh":22.3,"added":null},{"year":2015,"twh":22.9,"added":0.6},{"year":2016,"twh":22.1,"added":-0.8},{"year":2017,"twh":24.4,"added":2.3},{"year":2018,"twh":22.7,"added":-1.7},{"year":2019,"twh":23.7,"added":1},{"year":2020,"twh":24.9,"added":1.2},{"year":2021,"twh":25,"added":0.1},{"year":2022,"twh":28.1,"added":3.1},{"year":2023,"twh":30.7,"added":2.6},{"year":2024,"twh":36,"added":5.3}]],"/api/steps/Brazil":[200,[{"year":2014,"twh":0,"added":null},{"year":2015,"twh":0.1,"added":0.1},{"year":2016,"twh":0.1,"added":0},{"year":2017,"twh":0.8,"added":0.7},{"year":2018,"twh":3.5,"added":2.7},{"year":2019,"twh":6.7,"added":3.2},{"year":2020,"twh":10.7,"added":4},{"year":2021,"twh":16.8,"added":6.1},{"year":2022,"twh":30.1,"added":13.3},{"year":2023,"twh":50.6,"added":20.5},{"year":2024,"twh":70.7,"added":20.1}]]});
