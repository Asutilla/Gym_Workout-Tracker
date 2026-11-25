import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

test('visual automation is configured for screenshots and touch checks', () => {
  assert.ok(existsSync(new URL('../tests/e2e/visual.spec.js', import.meta.url)));
  assert.ok(existsSync(new URL('../scripts/audit-site.js', import.meta.url)));

  const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(packageJson.scripts['audit:site']);
  assert.match(packageJson.scripts['audit:site'], /audit-site/);

  const visual = readFileSync(new URL('../tests/e2e/visual.spec.js', import.meta.url), 'utf8');
  assert.match(visual, /toHaveScreenshot/);
});
