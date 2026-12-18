// Static server for the Lens demo pages. It serves the built bundle from the path the
// specification uses (/vendor/fusionlens/0.1.0/auto.js) and FusionCharts from node_modules,
// all same-origin, under a Content-Security-Policy.
//
//   node scripts/serve-demo.mjs            relaxed CSP (inline styles allowed, FusionCharts needs them)
//   LENS_CSP=strict node scripts/serve-demo.mjs   no inline styles at all
//   LENS_CSP=off    node scripts/serve-demo.mjs   no policy
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT ?? 4173);
const mode = process.env.LENS_CSP ?? 'relaxed';

const mounts = [
  ['/vendor/fusionlens/0.1.0/', join(root, 'dist')],
  ['/vendor/fusioncharts/', join(root, 'node_modules', 'fusioncharts')],
  ['/', join(root, 'demo')],
];

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const policy = [
  "default-src 'self'",
  "script-src 'self'",
  mode === 'strict' ? "style-src 'self'" : "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
].join('; ');

/** The file for a request path; null when there is none; undefined when the path is malformed. */
function resolve(pathname) {
  for (const [prefix, directory] of mounts) {
    if (!pathname.startsWith(prefix)) continue;
    let decoded;
    try {
      decoded = decodeURIComponent(pathname.slice(prefix.length));
    } catch {
      // A malformed escape such as "/%E0%A4%A": a bad request, not a crash.
      return undefined;
    }
    if (decoded.includes('\0')) return undefined;
    const relative = normalize(decoded || 'index.html');
    if (relative.startsWith('..') || relative.includes(`..${sep}`)) return null;
    const file = join(directory, relative);
    if (existsSync(file) && statSync(file).isFile()) return file;
    if (prefix !== '/') return null;
  }
  return null;
}

createServer((request, response) => {
  let pathname;
  try {
    ({ pathname } = new URL(request.url ?? '/', 'http://localhost'));
  } catch {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Bad request');
    return;
  }
  const file = resolve(pathname);
  if (file === undefined) {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Bad request');
    return;
  }
  if (!file) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    return;
  }
  const headers = {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if (mode !== 'off') headers['Content-Security-Policy'] = policy;
  response.writeHead(200, headers);
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => {
  console.log(`Lens demo: http://localhost:${port}/  (CSP: ${mode})`);
});
