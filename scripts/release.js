import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const node = process.platform === 'win32' ? process.execPath : 'node';

function run(name, command, args) {
  const result = spawnSync(command, args, {
    cwd: new URL('../', import.meta.url),
    stdio: 'inherit',
    shell: false,
  });
  if (result.status !== 0) throw new Error(`${name} failed`);
}

run('Quality checks', node, ['scripts/check.js']);
run('Browser tests', node, ['node_modules/@playwright/test/cli.js', 'test']);

const viteConfig = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
const pages = [...viteConfig.matchAll(/'([^']+\.html)'/g)].map(match => match[1].replace(/^\//, ''));
for (const page of pages) {
  if (!existsSync(new URL(`../dist/${page}`, import.meta.url))) {
    throw new Error(`Release artifact missing: ${page}`);
  }
}

console.log(`release ready: ${pages.length} pages verified in dist/`);
