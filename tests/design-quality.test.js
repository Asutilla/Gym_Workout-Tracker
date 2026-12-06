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
  for (const page of ['index.html', 'forgot-password.html', 'reset-password.html']) {
    const html = read(page);
    const controls = [...html.matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g)]
      .filter(m => !/\btype="(hidden|checkbox|submit)"/.test(m[0]));
    for (const control of controls) {
      assert.match(html, new RegExp(`<label[^>]*\\bfor="${control[1]}"`), `${page}: ${control[1]} needs a label`);
    }
  }
});

test('the auth screen exposes no dead provider buttons', () => {
  assert.doesNotMatch(read('index.html'), /data-stub/, 'index.html has a dead control');
});

test('active toolbar filter has dark ink on the orange indicator', () => {
  const css = read('assets/css/shared.css');
  const rule = css.match(/\.toolbar__group button\.is-active\s*\{[^}]*\}/)?.[0] ?? '';
  assert.ok(rule, 'expected toolbar active rule');
  assert.match(rule, /--on-accent/);
  assert.doesNotMatch(rule, /--accent-ink/);
});

test('a fresh profile has no invented history or personal records', () => {
  const app = read('assets/js/app.js');
  const records = read('assets/js/records.js');
  assert.match(app, /prs:\s*\[\s*\]/, 'DEFAULTS.prs must be empty');
  assert.doesNotMatch(app, /prs:\s*\[\s*\{/, 'no seeded PR objects');
  assert.doesNotMatch(records, /function seedHistory/, 'history seeding must be gone');
  assert.doesNotMatch(records, /Alex Vance/, 'no placeholder identity in application code');
});

test('headings close at the level they open', () => {
  for (const page of readdirSync(new URL('.', root)).filter(f => f.endsWith('.html'))) {
    const html = read(page);
    const open = [];
    for (const [, closing, level] of html.matchAll(/<(\/?)h([1-6])\b[^>]*>/g)) {
      if (closing) {
        assert.equal(Number(open.pop()), Number(level), `${page}: closing h${level} does not match its opening tag`);
      } else {
        open.push(Number(level));
      }
    }
    assert.equal(open.length, 0, `${page}: unclosed heading`);
  }
});

test('profile does not display a placeholder identity', () => {
  const html = read('profile.html');
  assert.doesNotMatch(html, /Alex Vance|Pro tier|OP-7491|98\.4%|Powerlifting/i);
  assert.match(html, /id="pfName"[^>]*>Guest athlete/);
});

test('admin dashboard has no fabricated metrics', () => {
  const html = read('admin.html');
  const records = read('assets/js/records.js');
  assert.doesNotMatch(html, /Server status: green|Export database snapshot/);
  const meta = records.match(/const renderMeta[\s\S]*?\n  const focusCounts/)?.[0] ?? '';
  assert.doesNotMatch(meta, /gauge|System latency|Active workouts today/);
});

test('workout defaults reach the generator', () => {
  const app = read('assets/js/app.js');
  const records = read('assets/js/records.js');
  for (const key of ['sets', 'rest', 'repBias', 'warmup']) {
    assert.match(app, new RegExp(`S\\.defaults\\?\\.${key}`), `${key} must affect generation`);
  }
  for (const key of ['rest', 'sets', 'repBias', 'warmup']) {
    assert.match(records, new RegExp(`\\['${key}',`), `${key} must be editable in the profile`);
  }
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

test('the form library uses one video registry and no autoplaying grid', () => {
  const demos = read('assets/js/demos.js');
  assert.equal((demos.match(/const exerciseVideos\s*=/g) || []).length, 1);
  assert.doesNotMatch(demos, /<video[^>]*\bautoplay/);
  assert.match(read('exercises.html'), /id="demoSearch"/);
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

test('every page has a meta description', () => {
  for (const page of readdirSync(new URL('.', root)).filter(f => f.endsWith('.html'))) {
    assert.match(read(page), /<meta name="description" content="[^"]+"/, `${page} needs a description`);
  }
});

test('form controls have accessible names', () => {
  const pages = readdirSync(new URL('.', root)).filter(f => f.endsWith('.html'));
  const sources = [...pages.map(f => read(f)), read('assets/js/app.js'), read('assets/js/records.js'), read('assets/js/tracker.js'), read('assets/js/builder.js')];
  for (const source of sources) {
    for (const match of source.matchAll(/<(input|select|textarea)\b[^>]*>/g)) {
      const tag = match[0];
      if (/type="(hidden|submit|button|checkbox)"/.test(tag)) continue;
      if (/aria-label=|aria-labelledby=/.test(tag)) continue;
      const id = (tag.match(/\bid="([^"]+)"/) || [])[1];
      if (id && /<label[^>]*\bfor="/.test(source) && source.includes(`for="${id}"`)) continue;
      assert.fail(`control without an accessible name: ${tag.slice(0, 100)}`);
    }
  }
});

test('a skip link is placed before the navigation', () => {
  const app = read('assets/js/app.js');
  const chrome = app.match(/function chrome\(\)[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(chrome, /class="skip-link"/);
  assert.match(chrome, /main\.id = "main"/);
  assert.match(read('assets/css/main.css'), /\.skip-link:focus\s*\{[^}]*top:\s*12px/);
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
