// Real site audit. The previous version printed one line and exited 0, which
// made the CI "audit" step theatre: it could never fail. This one reads the
// built site and the sources, and exits non-zero on anything it finds.
//
// Run `npm run check` first — it builds dist/, and half of these checks need it.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const srcDir = join(projectRoot, 'src');
const distDir = join(projectRoot, 'dist');

const failures = [];
const fail = message => failures.push(message);

const walk = (dir, base = dir) => {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, base));
    else out.push({ full, path: full.slice(base.length + 1).replace(/\\/g, '/') });
  }
  return out;
};

if (!existsSync(distDir)) {
  console.error('audit: dist/ is missing — run `npm run check` (it builds) before auditing.');
  process.exit(1);
}

/* ---------------- routes ---------------- */
const viteConfig = readFileSync(join(projectRoot, 'vite.config.js'), 'utf8');
// vite.config.js lists the pages once, but also opens '/index.html' — dedupe so
// the count matches the number of pages that actually exist.
const routes = [...new Set([...viteConfig.matchAll(/'([^']+\.html)'/g)].map(match => match[1].replace(/^\//, '')))];
if (!routes.length) fail('vite.config.js exposes no routes — the page-list regex broke');

for (const route of routes) {
  for (const [label, dir] of [['src', srcDir], ['dist', distDir]]) {
    if (!existsSync(join(dir, route))) fail(`${label}/${route} is missing`);
  }
}

/* ---------------- assets ---------------- */
const localRef = /(?:src|href)="([^"]+)"/g;
const external = /^(?:[a-z]+:|\/\/|#|data:)/i;

const srcFiles = walk(srcDir);
for (const { full, path } of srcFiles.filter(file => file.path.endsWith('.html'))) {
  const html = readFileSync(full, 'utf8');
  for (const [, ref] of html.matchAll(localRef)) {
    if (external.test(ref)) continue;
    const clean = ref.split(/[?#]/)[0];
    if (!clean) continue;
    if (!existsSync(join(srcDir, clean))) fail(`${path} references a missing asset: ${ref}`);
    if (!existsSync(join(distDir, clean))) fail(`dist/ is missing an asset referenced by ${path}: ${ref}`);
  }
}

/* ---------------- runtime demo media ---------------- */
// These clips are injected by demos.js at runtime, so no HTML reference
// exists for the asset checker above. Audit them from the catalogue instead.
const cataloguePath = join(srcDir, 'assets/data/exercises.json');
if (existsSync(cataloguePath)) {
  let demos = [];
  try { demos = JSON.parse(readFileSync(cataloguePath, 'utf8')); }
  catch { fail('assets/data/exercises.json is not valid JSON'); }
  for (const exercise of Array.isArray(demos) ? demos : []) {
    if (!exercise.clip) { fail(`${exercise.id || 'demo'} has no clip path`); continue; }
    for (const [label, dir] of [['src', srcDir], ['dist', distDir]]) {
      if (!existsSync(join(dir, exercise.clip))) {
        fail(`${label}/ is missing demo clip ${exercise.clip}`);
      }
    }
  }
}

/* ---------------- content rules ---------------- */
const contentFiles = srcFiles.filter(file => /\.(html|js)$/.test(file.path));
const API_ORIGIN = '127.0.0.1:8000';
const CONFIG = 'assets/js/config.js';

for (const { full, path } of contentFiles) {
  const text = readFileSync(full, 'utf8');

  if (path !== CONFIG && text.includes(API_ORIGIN)) {
    fail(`${path} hardcodes the API origin — use window.HEZRON_API from ${CONFIG}`);
  }

  if (path.endsWith('.html')) {
    for (const [tag] of text.matchAll(/<img\b[^>]*>/g)) {
      if (!/\balt=/.test(tag)) fail(`${path} has an <img> without alt: ${tag.slice(0, 70)}`);
    }

    for (const [tag] of text.matchAll(/<a\b[^>]*href="#"[^>]*>/g)) {
      // An inert control is allowed only when it says why it is inert.
      if (!/\bdata-(stub|pending)=/.test(tag)) {
        fail(`${path} has a dead control with no data-stub/data-pending: ${tag.slice(0, 90)}`);
      }
    }
  }
}

/* ---------------- result ---------------- */
if (failures.length) {
  console.error(`audit failed: ${failures.length} problem${failures.length === 1 ? '' : 's'}`);
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}

const htmlCount = srcFiles.filter(file => file.path.endsWith('.html')).length;
console.log(`audit ok: ${routes.length} routes, ${htmlCount} pages, ${srcFiles.length - htmlCount} assets, 0 dead controls`);
