import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

// Multi-page static app: every .html file is an entry, all asset references
// are relative, and the classic (non-module) scripts share globals through
// the page scope — Vite dev passes them through untouched.
const pages = [
  'index.html',
  'create-account.html',
  'home.html',
  'equipment.html',
  'muscles.html',
  'routine.html',
  'tracker.html',
  'summary.html',
  'history.html',
  'profile.html',
  'admin.html',
  'exercises.html',
  'forgot-password.html',
  'reset-password.html',
  'verify-email.html',
  'terms.html',
  'privacy.html',
];

export default {
  // Site sources live in src/ (pages + assets); project root holds tooling only.
  root: 'src',
  // 'mpa' so a mistyped URL 404s instead of silently serving index.html.
  appType: 'mpa',
  // Relative asset paths so dist/ works from disk or any subpath.
  base: './',
  server: {
    // IPv4 loopback: reachable as both 127.0.0.1 and localhost in every browser.
    host: '127.0.0.1',
    port: 5173,
    strictPort: false,
    open: '/index.html',
  },
  build: {
    rollupOptions: {
      // Without this Vite builds only index.html and the other ten pages
      // silently never make it into dist/.
      input: Object.fromEntries(
        pages.map((p) => [p.replace('.html', ''), resolve(rootDir, 'src', p)]),
      ),
    },
  },
};
