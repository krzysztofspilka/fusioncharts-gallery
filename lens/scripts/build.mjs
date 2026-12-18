// Builds the three bundles and the type declarations into dist/.
//   dist/index.js       ES module for bundlers  (import { FusionLens } from '@fusioncharts/lens')
//   dist/fusionlens.js  script tag, exposes window.FusionLens, attaches nothing by itself
//   dist/auto.js        script tag, exposes window.FusionLens and attaches to the page's charts
import { execFileSync } from 'node:child_process';
import { rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = (file) => join(root, 'dist', file);
rmSync(join(root, 'dist'), { recursive: true, force: true });

const common = {
  absWorkingDir: root,
  bundle: true,
  target: 'es2020',
  sourcemap: true,
  legalComments: 'none',
  logLevel: 'warning',
};

await build({ ...common, entryPoints: ['src/index.ts'], format: 'esm', outfile: out('index.js') });
await build({ ...common, entryPoints: ['src/global.ts'], format: 'iife', minify: true, outfile: out('fusionlens.js') });
await build({ ...common, entryPoints: ['src/auto.ts'], format: 'iife', minify: true, outfile: out('auto.js') });

if (!process.argv.includes('--no-types')) {
  execFileSync(join(root, 'node_modules', '.bin', 'tsc'), ['-p', 'tsconfig.build.json'], { cwd: root, stdio: 'inherit' });
}

for (const file of ['index.js', 'fusionlens.js', 'auto.js']) {
  console.log(`${file.padEnd(16)} ${(statSync(out(file)).size / 1024).toFixed(1)} kB`);
}
