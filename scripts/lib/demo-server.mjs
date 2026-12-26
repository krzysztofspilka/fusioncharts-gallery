/**
 * Runs an example project's own server and saves what it answers, for a demo that works without one.
 *
 * A demo with `asks` keeps its page, and gets its answers from `answers.js`: every address the page can ask for, with
 * the server's reply to it. A question with a `body` is posted, and `otherwise` answers the ones nobody saved. A demo
 * with `pages` is a site whose server writes the pages, so those are saved whole. A framework that looks for a header
 * from its server gets the ones named in `headers`, with the values the server sent.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const PORT = 4392;
const SERVER = `http://localhost:${PORT}`;

async function ask(address, body) {
  const response = await fetch(SERVER + address, body && { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
  // A question can be turned down on purpose. An address that is only read has to work.
  if (!response.ok && !body) throw new Error(`The server answered ${address} with ${response.status}`);
  return response;
}

/** Runs in the demo, before the project's own code. It gives the answers the server gave, and passes other requests on. */
function answerFrom(saved, otherwise) {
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
}

/** Runs in the demo, before the project's own code. A saved page has no headers, so it gets the ones its server sent. */
function answerWith(headers) {
  const real = window.fetch.bind(window);
  window.fetch = async (request, options) => {
    const answer = await real(request, options);
    const { status, statusText, url, redirected } = answer;
    const whole = new Response(answer.body, { status, statusText, headers: { ...Object.fromEntries(answer.headers), ...headers } });
    return Object.defineProperties(whole, { url: { value: url }, redirected: { value: redirected } });
  };
}

async function save(folder, { asks = [], otherwise, pages = [], headers = [] }) {
  const saved = {};
  for (const question of asks) {
    const { address, body } = typeof question === "string" ? { address: question } : question;
    const response = await ask(address, body);
    saved[address + (body ? JSON.stringify(body) : "")] = [response.status, await response.json()];
  }
  if (asks.length > 0) writeFileSync(join(folder, "answers.js"), `(${answerFrom})(${[saved, otherwise].filter(Boolean).map((part) => JSON.stringify(part)).join(", ")});\n`);
  if (headers.length > 0) {
    const sent = (await ask(pages[0])).headers;
    for (const name of headers) if (!sent.has(name)) throw new Error(`The server sends no ${name}`);
    writeFileSync(join(folder, "answers.js"), `(${answerWith})(${JSON.stringify(Object.fromEntries(headers.map((name) => [name, sent.get(name)])))});\n`);
  }
  const files = new Set();
  const keep = async (address, name) => {
    const body = Buffer.from(await (await ask(address)).arrayBuffer());
    mkdirSync(dirname(join(folder, "saved", name)), { recursive: true });
    writeFileSync(join(folder, "saved", name), body);
    return body.toString();
  };
  for (const address of pages) {
    const html = await keep(address, `${address}index.html`);
    // A <base> says where the page's own addresses start.
    const [, base = address] = html.match(/<base href="([^"]+)"/) ?? [];
    for (const [, file] of html.matchAll(/\s(?:src|href)="([^"]+\.\w+)"/g)) {
      const { origin, pathname } = new URL(file, new URL(base, SERVER));
      if (origin === SERVER) files.add(pathname);
    }
  }
  for (const file of files) await keep(file, file);
}

/** `run` runs a command to its end. The server is stopped before this returns, with everything it started. */
export async function saveFromServer(folder, server, env, run) {
  if (server.prepare) run(folder, server.prepare);
  let log = "";
  const child = spawn("sh", ["-c", server.start], { cwd: folder, env: { ...env, PORT }, detached: true });
  const isRunning = () => child.exitCode === null && child.signalCode === null;
  child.stdout.on("data", (text) => (log += text));
  child.stderr.on("data", (text) => (log += text));
  try {
    for (let tries = 0; !(await fetch(SERVER).then(() => true, () => false)); tries++) {
      if (tries > 120 || !isRunning()) throw new Error(`The server did not start:\n${log.slice(-3000)}`);
      await wait(500);
    }
    await save(folder, server);
  } finally {
    if (isRunning()) process.kill(-child.pid);
  }
}
