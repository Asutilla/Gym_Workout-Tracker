import { expect, test } from '@playwright/test';

test('a fresh browser has no invented sessions or personal records', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/history.html');

  await expect(page.locator('#hiStats')).toContainText(/0\s*workouts/);
  await expect(page.locator('#hiChart')).toContainText('No sessions logged yet');
  await expect(page.locator('#hiPrs')).toContainText('No personal records yet');
  await expect(page.locator('#logList')).toContainText('No sessions in this date range.');
});

test('summary shows an empty state instead of redirecting to history', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/summary.html');

  await expect(page).toHaveURL(/summary\.html/);
  await expect(page.getByRole('heading', { name: 'Nothing to summarise yet' })).toBeVisible();
  await expect(page.locator('#sumCsv')).toBeHidden();
});

test('workout defaults actually change the generated routine', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      defaults: { rest: 120, sets: 5, repBias: 'strength', warmup: 2 },
      equipment: ['dumbbells', 'barbell', 'bench', 'bodyweight'],
      muscles: ['chest'],
    }));
  });
  await page.goto('/routine.html');

  await expect(page.locator('#rxList .rx')).toHaveCount(2);
  const rows = page.locator('#rxList .rx').first().locator('.rx__table tbody tr');
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(0)).toContainText('WARMUP');
  await expect(rows.nth(1)).toContainText('WARMUP');
  await expect(rows.nth(2)).toContainText('4-6');
  await expect(page.locator('#rxList .rx').first()).toContainText('120s rest');
});

test('workout defaults survive a reload', async ({ page }) => {
  await page.goto('/profile.html');
  await page.getByRole('button', { name: 'Workout defaults' }).click();
  await page.locator('[data-seg][data-key="sets"] button[data-v="5"]').click();
  await page.reload();
  await page.getByRole('button', { name: 'Workout defaults' }).click();

  await expect(page.locator('[data-seg][data-key="sets"] button[data-v="5"]')).toHaveClass(/is-active/);
});

test('admin dashboard reports real API data and no fabricated metrics', async ({ page }) => {
  await page.route('**/api/exercises', route => route.abort());
  await page.route('**/api/admin/exercises?*', route => route.abort());
  await page.route('**/api/user', route => route.fulfill({ json: { user: { role: 'admin', name: 'Admin' } } }));
  await page.route('**/api/admin/users', route => route.fulfill({
    json: { users: [{ name: 'Ada', display_name: 'Ada', email: 'ada@example.com', role: 'athlete', unit: 'kg', created_at: '2026-12-01' }] },
  }));
  await page.addInitScript(() => localStorage.setItem('hezron.api.token', 'test-admin-token'));
  await page.goto('/admin.html');

  await expect(page.locator('#admStats')).toContainText('Registered athletes');
  await expect(page.locator('#admStats')).toContainText('1accounts');
  await expect(page.locator('#admStats')).not.toContainText('System latency');
  await expect(page.locator('#admStatus')).toHaveText('Server reachable');
});
