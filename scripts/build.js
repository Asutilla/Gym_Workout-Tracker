// Faithful static build: copies the site into dist/ exactly as verified.
// (Vite's own bundler skips classic <script src> files, which would ship a
// dist/ with silently missing JS — so for this no-build project a verbatim
// copy IS the correct build.)
import { cpSync, rmSync, mkdirSync } from 'node:fs';

const src = new URL('../src/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const entry of ['index.html', 'create-account.html', 'home.html', 'equipment.html',
  'muscles.html', 'routine.html', 'tracker.html', 'summary.html',
  'history.html', 'profile.html', 'admin.html', 'exercises.html',
  'forgot-password.html', 'reset-password.html', 'verify-email.html',
  'terms.html', 'privacy.html', 'assets']) {
  cpSync(new URL(`../src/${entry}`, import.meta.url), new URL(`../dist/${entry}`, import.meta.url), { recursive: true });
}

console.log(`build ok: ${src.pathname} -> dist/`);
