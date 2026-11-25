import { test, expect } from '@playwright/test';

test('home loads and has no page-level horizontal overflow', async ({ page }) => {
  await page.goto('/home.html');
  await expect(page).toHaveTitle(/Hezron Ascension/);
  await expect(page.getByRole('heading', { name: /Stop wasting gym time/i })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Build a workout' })).toBeVisible();

  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
