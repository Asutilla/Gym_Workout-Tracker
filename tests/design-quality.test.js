import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = new URL('../src/', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const cssDir = fileURLToPath(new URL('assets/css/', root));

const cssFiles = [];
(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (entry.name.endsWith('.css')) cssFiles.push(p);
  }
})(cssDir);

test('auth form controls have programmatic labels', () => {
  for (const page of ['index.html', 'create-account.html', 'forgot-password.html', 'reset-password.html']) {
    const html = read(page);
    const controls = [...html.matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g)]
      .filter(m => !/\btype="(hidden|checkbox|submit)"/.test(m[0]));
    for (const control of controls) {
      assert.match(html, new RegExp(`<label[^>]*\\bfor="${control[1]}"`), `${page}: ${control[1]} needs a label`);
    }
  }
});

test('auth screens expose no dead provider buttons', () => {
  for (const page of ['index.html', 'create-account.html']) {
    assert.doesNotMatch(read(page), /data-stub/, `${page} has a dead control`);
  }
});

test('active toolbar filter is not dark ink on a transparent surface', () => {
  const css = read('assets/css/shared.css');
  const rule = css.match(/\.toolbar__group button\.is-active\s*\{[^}]*\}/)?.[0] ?? '';
  assert.ok(rule, 'expected toolbar active rule');
  assert.doesNotMatch(rule, /--on-accent/);
  assert.match(rule, /--accent-ink/);
});

test('reduced motion does not kill every transition', () => {
  assert.doesNotMatch(read('assets/css/main.css'), /\*\s*\{[^}]*animation-duration:\s*\.01ms/);
});

test('functional text is at least 11px', () => {
  for (const file of cssFiles) {
    const css = readFileSync(file, 'utf8');
    const small = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)]
      .map(m => parseFloat(m[1]))
      .filter(size => size < 11);
    assert.deepEqual(small, [], `${path.basename(file)} has ${small.length} sub-11px declarations`);
  }
});

test('keyboard focus has a visible global ring', () => {
  const main = read('assets/css/main.css');
  assert.match(main, /:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--accent-ink\)/);
  for (const file of ['assets/css/main.css', 'assets/css/pages/routine.css', 'assets/css/pages/tracker.css']) {
    assert.doesNotMatch(read(file), /(?:input|select):focus\s*\{[^}]*outline:\s*none/);
  }
});

test('status messages are announced to assistive technology', () => {
  const app = read('assets/js/app.js');
  const toast = app.match(/function toast\(msg\)\s*\{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(toast, /srLive|aria-live|role=['"]status['"]/);
});

test('demo clips are not eagerly preloaded', () => {
  const demos = read('assets/js/demos.js');
  assert.doesNotMatch(demos, /preload="metadata"/);
  assert.match(demos, /preload="none"/);
});

test('headings do not skip from h1 to h3', () => {
  for (const page of ['admin.html', 'history.html', 'muscles.html']) {
    const html = read(page);
    const levels = [...html.matchAll(/<h([1-6])\b/g)].map(m => Number(m[1]));
    for (let i = 1; i < levels.length; i++) {
      assert.ok(levels[i] - levels[i - 1] <= 1, `${page}: h${levels[i - 1]} jumps to h${levels[i]}`);
    }
  }
});

test('the design system does not use gradient text', () => {
  for (const file of cssFiles) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /background-clip:\s*text/i, `${path.basename(file)} uses gradient text`);
  }
});

test('mobile auth hides the artwork after the base rule', () => {
  const css = read('assets/css/pages/auth.css');
  const base = css.search(/\.auth__art\s*\{[^}]*display:\s*flex/);
  const mobile = css.search(/@media\s*\(max-width:\s*980px\)\s*\{\s*\.auth__art\s*\{\s*display:\s*none/);
  assert.ok(base >= 0 && mobile > base, 'mobile display:none must override the base flex rule');
});
