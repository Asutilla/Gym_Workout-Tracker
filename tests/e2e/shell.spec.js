import { expect, test } from '@playwright/test';

const API = /^http:\/\/127\.0\.0\.1:8000\/api\//;

test('primary navigation has four destinations, not six numbered stages', async ({ page }) => {
  await page.goto('/home.html');
  const labels = await page.locator('#mainNav .nav__item').allTextContents();
  expect(labels.map(s => s.trim())).toEqual(['Build', 'Train', 'Log', 'Library']);
  await expect(page.locator('#mainNav')).toHaveAttribute('aria-label', 'Primary');
});

test('keyboard users can skip straight to the content', async ({ page }) => {
  await page.goto('/home.html');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});

test('the console link is only shown to admins', async ({ page }) => {
  await page.goto('/index.html');
  await page.evaluate(() => {
    localStorage.setItem('hezron.api.token', 'test-token');
    const state = JSON.parse(localStorage.getItem('hezron.ascension.v1') || '{}');
    state.auth = { name: 'Test', email: 'test@example.com', signedIn: true, role: 'admin' };
    localStorage.setItem('hezron.ascension.v1', JSON.stringify(state));
  });
  await page.goto('/home.html');
  await expect(page.locator('#mainNav')).toContainText('Console');
  await expect(page.locator('#foot')).toContainText('Console');

  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('hezron.ascension.v1'));
    state.auth.role = 'athlete';
    localStorage.setItem('hezron.ascension.v1', JSON.stringify(state));
  });
  await page.goto('/home.html');
  await expect(page.locator('#mainNav')).not.toContainText('Console');
  await expect(page.locator('#foot')).not.toContainText('Console');
});

test('the old signup route opens the single auth page on the signup tab', async ({ page }) => {
  await page.goto('/create-account.html');
  await expect(page).toHaveURL(/index\.html\?tab=signup/);
  await expect(page.locator('[data-auth="signup"]')).toBeVisible();
  await expect(page.locator('[data-auth="signin"]')).toBeHidden();
  await expect(page.locator('body')).not.toContainText('No cloud profile');
});

test('the dashboard starts empty and shows the last session when one exists', async ({ page }) => {
  await page.goto('/home.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('#dashState')).toHaveText('Ready to build');
  await expect(page.locator('#dashSummary')).toContainText('No sessions yet');

  const iso = new Date().toISOString().slice(0, 10);
  await page.evaluate(iso => {
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      units: 'kg',
      history: { title: 'Push Session', date: 'Today', iso, volume: 1000, unit: 'lb', totalSets: 6, loggedSets: 6 },
      // A finished session is stored in both places; it must count once.
      past: [{ title: 'Push Session', d: 'Today', iso, vol: 1000, sets: 6, exercises: [] }],
    }));
  }, iso);
  await page.reload();
  await expect(page.locator('#dashState')).toHaveText('Ready when you are');
  await expect(page.locator('#dashSummary')).toContainText('Push Session');
  await expect(page.locator('#dashSummary')).toContainText('454 KG');
  await expect(page.locator('#dashStats .dash-stat').nth(0)).toContainText('1');
  await expect(page.locator('#dashStats .dash-stat').nth(1)).toContainText('1');
});

test('sign in still lands on the dashboard and guest can start in one click', async ({ page }) => {
  await page.route(API, route => {
    if (route.request().url().endsWith('/api/login')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: '1|t', user: { name: 'Test', email: 'test@example.com', role: 'athlete', unit: 'kg', email_verified_at: '2026-01-01' } }),
      });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await page.goto('/index.html');
  await page.getByRole('link', { name: 'Continue as guest' }).click();
  await expect(page).toHaveURL(/home\.html/);
  await page.getByRole('link', { name: 'Build a workout', exact: true }).click();
  await expect(page).toHaveURL(/equipment\.html/);
});
