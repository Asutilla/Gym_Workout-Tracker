import { existsSync, readFileSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const src = new URL('../src/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const node = process.platform === 'win32' ? process.execPath : 'node';

const run = (name, command, args) => {
  const result = spawnSync(command, args, { cwd: new URL('.', root), stdio: 'inherit', shell: false });
  if (result.status !== 0) throw new Error(`${name} failed`);
};

run('Test suite', node, ['--test']);
run('Static build', node, ['scripts/build.js']);

const viteConfig = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
const pages = [...viteConfig.matchAll(/'([^']+\.html)'/g)].map(match => match[1].replace(/^\//, ''));
const sourcePages = await readdir(src);

for (const page of pages) {
  if (!sourcePages.includes(page)) throw new Error(`Source route missing: ${page}`);
  if (!existsSync(new URL(page, dist))) throw new Error(`Built route missing: ${page}`);

  const html = readFileSync(new URL(page, src), 'utf8');
  const refs = [
    ...html.matchAll(/(?:src|href)="(assets\/[^"#?]+)"/g),
  ].map(match => match[1]);

  for (const ref of refs) {
    if (!existsSync(new URL(ref, src))) throw new Error(`${page} references missing source asset: ${ref}`);
    if (!existsSync(new URL(ref, dist))) throw new Error(`${page} references missing built asset: ${ref}`);
  }

  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (duplicates.length) throw new Error(`${page} contains duplicate IDs: ${duplicates.join(', ')}`);
}

console.log(`check ok: ${pages.length} routes, ${pages.length} built pages, local assets verified`);
