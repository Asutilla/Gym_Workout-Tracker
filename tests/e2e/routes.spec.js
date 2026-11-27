import { test, expect } from '@playwright/test';

const routes = [
  'index.html', 'create-account.html', 'equipment.html', 'muscles.html',
  'routine.html', 'tracker.html', 'summary.html', 'history.html',
  'profile.html', 'admin.html', 'forgot-password.html', 'reset-password.html', 'verify-email.html', 'terms.html', 'privacy.html', 'exercises.html',
];

for (const route of routes) {
  test(`${route} loads without page-level horizontal overflow`, async ({ page }) => {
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
    await expect(page.locator('body')).toBeVisible();
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });
}
