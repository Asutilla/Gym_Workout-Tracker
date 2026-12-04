import { expect, test } from '@playwright/test';

// The admin console guard calls the Laravel API directly, so every case here
// stubs that origin. The suite must stay hermetic: no PHP server, no database,
// no real credentials, and the same result on CI.
const API = /^http:\/\/127\.0\.0\.1:8000\/api\//;

const ADMIN = {
  id: 2,
  name: 'Hezron Admin',
  display_name: 'Hezron Admin',
  email: 'admin',
  role: 'admin',
  unit: 'kg',
  created_at: '2026-11-24T11:45:00.000000Z',
};

const USER = {
  id: 3,
  name: 'Test User',
  email: 'athlete@example.com',
  role: 'user',
  unit: 'kg',
  created_at: '2026-11-24T11:45:00.000000Z',
};

async function seedStaleSession(page) {
  // Set the storage on the origin first: addInitScript would re-seed the token
  // after the guard clears it, which is exactly what this test must observe.
  await page.goto('/index.html');
  await page.evaluate(() => {
    localStorage.setItem('hezron.api.token', '999|stale-token');
    const raw = localStorage.getItem('hezron.ascension.v1');
    const state = raw ? JSON.parse(raw) : {};
    state.auth = { name: 'Ghost', email: 'ghost@example.com', signedIn: true, remember: true };
    localStorage.setItem('hezron.ascension.v1', JSON.stringify(state));
  });
}

test('a stale token is dropped and the athlete is sent back to sign in', async ({ page }) => {
  await page.route(API, route =>
    route.fulfill({ status: 401, contentType: 'application/json', body: '{"message":"Unauthenticated."}' }));

  await seedStaleSession(page);
  await page.goto('/admin.html');

  await expect(page).toHaveURL(/index\.html/);

  const state = await page.evaluate(() => ({
    token: localStorage.getItem('hezron.api.token'),
    auth: JSON.parse(localStorage.getItem('hezron.ascension.v1') || '{}').auth || null,
  }));

  expect(state.token).toBeNull();
  expect(state.auth?.signedIn).toBe(false);
  expect(state.auth?.email).toBe('');
  // initTabs() rewrites index.html's URL, so neither the toast nor ?expired=1
  // is durable here; the cleared token/profile above is the real assertion.
});

test('no token means the console never renders', async ({ page }) => {
  await page.goto('/admin.html');

  await expect(page).toHaveURL(/index\.html/);
  await expect(page.locator('#admUsers')).toHaveCount(0);
});

test('a valid admin session stays on the console', async ({ page }) => {
  await page.route(API, route => {
    const url = route.request().url();
    if (url.endsWith('/api/user')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: ADMIN }) });
    }
    if (url.endsWith('/api/admin/users')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ users: [USER] }) });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });

  await page.goto('/index.html');
  await page.evaluate(() => localStorage.setItem('hezron.api.token', '1|valid-token'));
  await page.goto('/admin.html');

  await expect(page).toHaveURL(/admin\.html/);
  await expect(page.locator('#admUsers table tbody tr')).toHaveCount(1);
  await expect(page.locator('#admUsers')).toContainText(USER.email);
});
