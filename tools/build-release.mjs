// Builds a self-contained, statically hostable copy of the game in dist/.
//   node tools/build-release.mjs            build dist/
//   node tools/build-release.mjs --vendor   refresh vendor/three from node_modules
// The only runtime dependency (three.js) is committed under vendor/three — just the files
// the game reaches — so the repository itself runs on any static host with no install step.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const THREE = join(ROOT, 'node_modules', 'three');
const VENDOR = join(ROOT, 'vendor', 'three');
const SITE_FILES = ['style.css', 'style-items.css', 'style-classes.css', 'style-art.css', 'style-world.css', 'style-ladder.css', 'style-ui.css'];
const IMPORT_RE = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]/g;

/** Every file under src/ (as absolute paths). */
async function sourceFiles() {
  const { readdir } = await import('node:fs/promises');
  const out = [];
  const walk = async dir => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) await walk(full); else if (e.name.endsWith('.js')) out.push(full);
    }
  };
  await walk(join(ROOT, 'src'));
  return out;
}

/** three.js files the game reaches, starting from its bare imports and following relative ones. */
async function threeFiles(sources) {
  const queue = new Set();
  for (const file of sources) {
    const text = await readFile(file, 'utf8');
    for (const m of text.matchAll(IMPORT_RE)) {
      const spec = m[1] || m[2];
      if (spec === 'three') queue.add(join(THREE, 'build', 'three.module.js'));
      else if (spec.startsWith('three/addons/')) queue.add(join(THREE, 'examples', 'jsm', spec.slice('three/addons/'.length)));
    }
  }
  const seen = new Set();
  const todo = [...queue];
  while (todo.length) {
    const file = todo.pop();
    if (seen.has(file)) continue;
    if (!existsSync(file)) throw new Error(`three.js file not found: ${relative(ROOT, file)} — run npm install first`);
    seen.add(file);
    const text = await readFile(file, 'utf8');
    for (const m of text.matchAll(IMPORT_RE)) {
      const spec = m[1] || m[2];
      if (spec.startsWith('.')) todo.push(resolve(dirname(file), spec));
    }
  }
  return [...seen];
}

/** Copy the three.js files the game uses out of node_modules into vendor/three. */
async function vendor() {
  const files = await threeFiles(await sourceFiles());
  await rm(VENDOR, { recursive: true, force: true });
  for (const file of files) {
    const to = join(VENDOR, relative(THREE, file));
    await mkdir(dirname(to), { recursive: true });
    await cp(file, to);
  }
  await cp(join(THREE, 'LICENSE'), join(VENDOR, 'LICENSE'));
  process.stdout.write(`Vendored ${files.length} three.js files into vendor/three
`);
}

async function main() {
  if (process.argv.includes('--vendor')) { await vendor(); return; }
  if (!existsSync(join(VENDOR, 'build', 'three.module.js'))) throw new Error('vendor/three is missing — run: npm install && npm run vendor');
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  await cp(join(ROOT, 'src'), join(DIST, 'src'), { recursive: true });
  for (const f of SITE_FILES) await cp(join(ROOT, f), join(DIST, f));
  await cp(join(ROOT, 'assets'), join(DIST, 'assets'), { recursive: true });

  await cp(join(ROOT, 'vendor'), join(DIST, 'vendor'), { recursive: true });
  const html = await readFile(join(ROOT, 'index.html'), 'utf8');
  if (!html.includes('./vendor/three/')) throw new Error('index.html import map does not point at vendor/three');
  await writeFile(join(DIST, 'index.html'), html.replace('<title>THEOMACHIA — 冥河之誓</title>', `<title>THEOMACHIA — demo v${pkg.version}</title>`));

  // Offline play: ES modules need http, so ship the tiny static server and a launcher.
  await cp(join(ROOT, 'server.js'), join(DIST, 'server.js'));
  await writeFile(join(DIST, 'package.json'), `${JSON.stringify({ name: 'theomachia-demo', version: pkg.version, private: true, type: 'module', scripts: { start: 'node server.js' } }, null, 2)}\n`);
  await writeFile(join(DIST, 'play.bat'), '@echo off\r\nrem Starts the local server and opens the game. Requires Node.js 18+.\r\nstart "" http://localhost:5173\r\nnode server.js\r\n');
  await writeFile(join(DIST, 'README.txt'), [
    `THEOMACHIA — playable demo v${pkg.version}`,
    '',
    'Play in a browser:',
    '  Windows: double-click play.bat (needs Node.js 18 or newer).',
    '  Any OS:  run "node server.js" in this folder, then open http://localhost:5173',
    '  Or host this folder on any static web server.',
    '  Opening index.html directly from disk will NOT work (browsers block modules on file://).',
    '',
    'Controls: WASD move, mouse aim, LMB/RMB/Q/E/R skills, Space dash, 1/2 flasks,',
    '          F interact, C character/stash/crafting, P passives/ascendancy, G skills, M mute.',
    '',
    'Progress is saved in your browser. Three.js is included under its MIT licence (vendor/three/LICENSE).',
    '',
  ].join('\r\n'));
  await writeFile(join(DIST, '.nojekyll'), '');

  process.stdout.write(`Built dist/ (v${pkg.version})\n`);
}

main().catch(err => { process.stderr.write(`Build failed: ${err.message}\n`); process.exitCode = 1; });
