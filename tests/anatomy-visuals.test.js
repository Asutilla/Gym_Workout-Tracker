import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const sourceDir = new URL('../src/', import.meta.url);

test('home cockpit renders the shared inline anatomy map', async () => {
  const home = await readFile(new URL('home.html', sourceDir), 'utf8');
  const shared = await readFile(new URL('assets/css/shared.css', sourceDir), 'utf8');

  assert.match(home, /id="cockpitMap"/);
  assert.match(home, /id="ckFront"/);
  assert.match(home, /id="ckBack"/);
  assert.match(home, /class="bodymap"/);
  assert.doesNotMatch(home, /anatomy-front\.png/);
  assert.match(shared, /\.bm-region\s*\{/);
});

test('muscle selector renders an inline front/back map instead of a stale raster', async () => {
  const muscles = await readFile(new URL('muscles.html', sourceDir), 'utf8');
  const builder = await readFile(new URL('assets/js/builder.js', sourceDir), 'utf8');
  const styles = await readFile(new URL('assets/css/shared.css', sourceDir), 'utf8');
  const pageStyles = await readFile(new URL('assets/css/pages/muscles.css', sourceDir), 'utf8');

  assert.match(muscles, /viewBox="0 0 535 462"/);
  assert.match(muscles, /id="bmFront"/);
  assert.match(muscles, /id="bmBack"/);
  assert.match(muscles, /class="bm-shell"/);
  assert.doesNotMatch(muscles, /anatomy-dual\.png/);
  assert.match(builder, /ANATOMY\.muscles/);
  assert.match(builder, /function mountBodyRegions/);
  assert.match(styles, /\.bm-region/);
  assert.doesNotMatch(pageStyles, /\.bm-region\s*\{/);
  assert.doesNotMatch(pageStyles, /\.bm-sil\b/);
});

test('anatomy titles paint last so the body paths cannot cover them', async () => {
  for (const [page, id] of [['home.html', 'cockpitMap'], ['muscles.html', 'bodyMap']]) {
    const html = await readFile(new URL(page, sourceDir), 'utf8');
    const svg = html.match(new RegExp(`<svg id="${id}"[\\s\\S]*?</svg>`))?.[0];
    assert.ok(svg, `${page} contains #${id}`);
    const titles = [...svg.matchAll(/<text class="bm-title"/g)];
    assert.equal(titles.length, 2, `${page} has exactly two titles`);
    const afterTitles = svg.slice(titles[1].index);
    assert.doesNotMatch(afterTitles, /<g\b|<\/g>/, `${page} titles are the last children`);
    assert.match(afterTitles, /<\/svg>/);
  }
});

test('anatomy titles are centred over their body views', async () => {
  for (const [page, id] of [['home.html', 'cockpitMap'], ['muscles.html', 'bodyMap']]) {
    const html = await readFile(new URL(page, sourceDir), 'utf8');
    const svg = html.match(new RegExp(`<svg id="${id}"[\\s\\S]*?</svg>`))?.[0];
    assert.ok(svg, `${page} contains #${id}`);
    assert.match(svg, /<text class="bm-title" x="115" y="18">Anterior/, `${page} anterior label centred`);
    assert.match(svg, /<text class="bm-title" x="412" y="18">Posterior/, `${page} posterior label centred`);
  }
});

test('muscle stage chip matches the routine step that follows it', async () => {
  const muscles = await readFile(new URL('muscles.html', sourceDir), 'utf8');

  assert.match(muscles, /3\. Routine/);
  assert.doesNotMatch(muscles, /3\. Exercises/);
});

test('history reports a real session trend and consistency target', async () => {
  const history = await readFile(new URL('history.html', sourceDir), 'utf8');

  assert.match(history, /Session volume trend/);
  assert.match(history, /id="hiConsistency"/);
  assert.match(history, /id="hiLegend"/);
  assert.doesNotMatch(history, /5\.2 workouts \/ wk/);
});

test('shared stat cards are loaded on pages outside the tracker', async () => {
  const shared = await readFile(new URL('assets/css/shared.css', sourceDir), 'utf8');
  const history = await readFile(new URL('history.html', sourceDir), 'utf8');

  assert.match(shared, /\.stat-row\s*\{/);
  assert.match(shared, /\.stat\s*\{/);
  assert.match(history, /assets\/css\/shared\.css/);
});

test('profile tabs are styled without loading the routine stylesheet', async () => {
  const profile = await readFile(new URL('profile.html', sourceDir), 'utf8');
  const records = await readFile(new URL('assets/css/pages/records.css', sourceDir), 'utf8');

  assert.match(profile, /class="tabs tabs--profile"/);
  assert.doesNotMatch(profile, /assets\/css\/pages\/routine\.css/);
  assert.match(records, /\.tabs--profile\s*\{/);
});

test('summary and history detail tables share the global component styles', async () => {
  const shared = await readFile(new URL('assets/css/shared.css', sourceDir), 'utf8');
  const routine = await readFile(new URL('assets/css/pages/routine.css', sourceDir), 'utf8');
  const tracker = await readFile(new URL('assets/css/pages/tracker.css', sourceDir), 'utf8');

  assert.match(shared, /\.rx__table\s*\{/);
  assert.match(shared, /\.sum-ex\s*\{/);
  assert.doesNotMatch(routine, /\.rx__table\s*\{/);
  assert.doesNotMatch(tracker, /\.sum-ex\s*\{/);
});
