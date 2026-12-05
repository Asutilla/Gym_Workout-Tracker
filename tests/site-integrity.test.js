import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import test from 'node:test';

const sourceDir = new URL('../src/', import.meta.url);

test('all HTML routes exist and reference only local assets that exist', async () => {
  const viteConfig = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
  const pages = [...viteConfig.matchAll(/'([^']+\.html)'/g)].map(match => match[1]);
  assert.equal(pages.length, 18);

  for (const page of pages) {
    const htmlPath = new URL(`./${page}`, sourceDir);
    assert.ok(existsSync(htmlPath), `${page} should exist`);
    const html = readFileSync(htmlPath, 'utf8');

    const localRefs = [
      ...html.matchAll(/(?:src|href)="(assets\/[^"#?]+)"/g),
      ...html.matchAll(/(?:src|href)="([^"#?]+\.html)"/g),
    ].map(match => match[1]);

    for (const ref of localRefs) {
      const target = ref.endsWith('.html')
        ? new URL(ref, sourceDir)
        : new URL(ref, sourceDir);
      assert.ok(existsSync(target), `${page} references missing local target ${ref}`);
    }
  }
});

test('the auth page uses the supplied hero image', async () => {
  for (const page of ['index.html']) {
    const html = readFileSync(new URL(`./${page}`, sourceDir), 'utf8');
    assert.match(html, /assets\/img\/hero-auth\.jpg/, `${page} uses the new image`);
    assert.doesNotMatch(html, /hero-sign(in|up)\.jpg/, `${page} has no old image`);
  }
  const signup = readFileSync(new URL('./create-account.html', sourceDir), 'utf8');
  assert.match(signup, /index\.html\?tab=signup/, 'the old signup route redirects to the single auth page');
  assert.ok(existsSync(new URL('./assets/img/hero-auth.jpg', sourceDir)));
  assert.ok(!existsSync(new URL('./assets/img/hero-signin.jpg', sourceDir)));
  assert.ok(!existsSync(new URL('./assets/img/hero-signup.jpg', sourceDir)));
});

test('every HTML page has unique element IDs', async () => {
  const entries = await readdir(sourceDir);
  const pages = entries.filter(name => name.endsWith('.html'));

  for (const page of pages) {
    const html = readFileSync(new URL(page, sourceDir), 'utf8');
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    assert.deepEqual(duplicates, [], `${page} contains duplicate IDs: ${duplicates.join(', ')}`);
  }
});
