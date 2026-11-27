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
    if (route === 'admin.html') {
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
