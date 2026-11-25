import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const sourceDir = new URL('../src/', import.meta.url);
const htmlFiles = [
  'index.html', 'create-account.html', 'home.html', 'equipment.html', 'muscles.html',
  'routine.html', 'tracker.html', 'summary.html', 'history.html', 'profile.html', 'admin.html',
];

test('every page uses the precision shell styles', async () => {
  for (const file of htmlFiles) {
    const html = await readFile(new URL(file, sourceDir), 'utf8');
    if (file !== 'index.html' && file !== 'create-account.html') {
      assert.match(html, /assets\/css\/shared\.css/);
    }
  }
});

test('public copy excludes military and fabricated system language', async () => {
  const banned = /\b(tactical|mil-spec|military|telemetry|biometric|hardware encrypted|node uptime|FIPS|callsign|14\.2k\+|99\.98%|14,290|1,842)\b/i;
  for (const file of ['index.html', 'create-account.html', 'home.html', 'admin.html', 'profile.html']) {
    const html = await readFile(new URL(file, sourceDir), 'utf8');
    assert.doesNotMatch(html, banned, `${file} contains fabricated or military copy`);
  }
});

test('runtime copy is plain and truthful', async () => {
  const files = ['app.js', 'auth.js', 'builder.js', 'routine.js', 'tracker.js', 'records.js'];
  const banned = /\b(tactical|mil-spec|telemetry|biometric|protocol synthesized|lock telemetry|callsign|comms relay|operator)\b/i;
  for (const file of files) {
    const js = await readFile(new URL(`assets/js/${file}`, sourceDir), 'utf8');
    assert.doesNotMatch(js, banned, `${file} contains outdated runtime copy`);
  }
});
