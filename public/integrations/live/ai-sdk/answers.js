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
})({"/api/chart{\"question\":\"Which country made the most in 2020?\"}":[200,{"type":"mscolumn2d","title":"Solar electricity in 2020","countries":["China","United States","Japan","Germany","Brazil","Spain","Italy","France"],"years":[2020]}],"/api/chart{\"question\":\"How much do Germany, Spain and France make together?\"}":[200,{"type":"stackedcolumn2d","title":"Solar electricity in Germany, Spain and France","countries":["Germany","Spain","France"],"years":[2014,2015,2016,2017,2018,2019,2020,2021,2022,2023,2024]}],"/api/chart{\"question\":\"How did solar grow in Spain and Italy since 2018?\"}":[200,{"type":"msline","title":"Solar electricity in Spain and Italy","countries":["Spain","Italy"],"years":[2018,2019,2020,2021,2022,2023,2024]}]}, [422,{"message":"This demo runs no model, so it knows the sample questions only. Run the project with your own key to ask anything."}]);
