import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

test('release automation and CI quality workflow exist', () => {
  assert.ok(existsSync(new URL('../scripts/release.js', import.meta.url)));
  assert.ok(existsSync(new URL('../.github/workflows/quality.yml', import.meta.url)));

  const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(packageJson.scripts.release, /release\.js/);

  const workflow = readFileSync(new URL('../.github/workflows/quality.yml', import.meta.url), 'utf8');
  assert.match(workflow, /npm ci/);
  assert.match(workflow, /npx playwright install chromium/);
  assert.match(workflow, /npm run check/);
  assert.match(workflow, /npm run test:e2e/);
});
