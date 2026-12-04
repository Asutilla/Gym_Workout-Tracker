import { test, expect } from '@playwright/test';

// Desktop and 390px mobile viewports come from playwright.config.js.

const routes = [
  'home.html', 'equipment.html', 'muscles.html', 'routine.html',
  'tracker.html', 'summary.html', 'history.html', 'profile.html',
  'admin.html', 'index.html', 'create-account.html',
  'forgot-password.html', 'reset-password.html', 'verify-email.html',
  'terms.html', 'privacy.html', 'exercises.html',
];

for (const route of routes) {
  test(`${route} visual snapshot`, async ({ page }, testInfo) => {
    await page.route('**/api/exercises', request => request.abort());
    if (route === 'exercises.html') {
      await page.route('https://i.ytimg.com/**', request => request.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#25282c"/><path d="M220 150v60l54-30z" fill="#ddd"/></svg>',
      }));
    }
    if (route === 'tracker.html') {
      await page.addInitScript(() => {
        localStorage.setItem('hezron.ascension.v1', JSON.stringify({ routine: [{
          id: 'inclinedb', rest: 90,
          sets: [{ n: 1, type: 'WORKING', weight: 20, reps: 10, done: false }],
        }] }));
      });
    }
    if (route === 'admin.html') {
      await page.route('**/api/admin/exercises?*', request => request.fulfill({
        json: { exercises: [{ id: 'inclinedb', name: 'Inclined Dumbbell Bench Press',
          primary_muscle: 'chest', equip: ['dumbbells', 'bench'], pattern: 'Press', tier: 'Tier II' }] },
      }));
      await page.addInitScript(() => {
        localStorage.setItem('hezron.api.token', 'playwright-admin-token');
      });
      await page.route('http://127.0.0.1:8000/api/user', async route => {
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ user: { role: 'admin', name: 'Admin' } }),
        });
      });
      await page.route('http://127.0.0.1:8000/api/admin/users', async route => {
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            users: [{
              name: 'Alex Vance',
              display_name: 'Alex Vance',
              email: 'alexvance@codepath.app',
              role: 'athlete',
              unit: 'kg',
              created_at: '2026-11-24',
            }],
          }),
        });
      });
    }
    await page.goto(`/${route}`);
    if (route === 'exercises.html') await expect(page.locator('.demo-card__thumb')).toHaveCount(13);
    if (route === 'admin.html') await expect(page.locator('[data-edit="Inclined Dumbbell Bench Press"]')).toBeVisible();
    if (route === 'tracker.html') await expect(page.locator('[data-startset]')).toBeVisible();
    await page.evaluate(() => document.fonts?.ready);
    await expect(page.locator('body')).toBeVisible();

    const name = route.replace('.html', '');
    await expect(page).toHaveScreenshot(`${name}-${testInfo.project.name}.png`, {
      animations: 'disabled',
      maxDiffPixelRatio: 0.02,
      fullPage: true,
    });
  });
}
