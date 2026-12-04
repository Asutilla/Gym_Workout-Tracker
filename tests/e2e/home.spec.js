import { test, expect } from '@playwright/test';

test('home loads and has no page-level horizontal overflow', async ({ page }) => {
  await page.goto('/home.html');
  await expect(page).toHaveTitle(/Hezron Ascension/);
  await expect(page.getByRole('heading', { name: /Stop wasting gym time/i })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Build a workout' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Repeat last workout' })).toHaveCount(0);

  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

test('Home offers to repeat the last workout beside building a new one', async ({ page }) => {
  await page.addInitScript(() => {
    const key = 'hezron.ascension.v1';
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, JSON.stringify({ past: [{ unit: 'kg', exercises: [{
      name: 'Flat Dumbbell Bench Press',
      sets: [{ n: 1, type: 'WORKING', weight: 20, reps: 10, done: true }],
    }] }] }));
  });
  await page.goto('/home.html');
  await expect(page.getByRole('link', { name: 'Build a workout' })).toBeVisible();
  await page.getByRole('link', { name: 'Repeat last workout' }).click();
  await expect(page).toHaveURL(/routine\.html/);
  await expect(page.locator('#rxList .rx__title b')).toHaveText('Flat Dumbbell Bench Press');
  await expect(page.locator('#rxList .rx.is-done')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Start workout/ })).toBeVisible();
});
