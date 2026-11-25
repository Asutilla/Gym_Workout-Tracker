import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
  });
});

test('primary workout flow from equipment through routine', async ({ page }) => {
  await page.goto('/equipment.html');
  await expect(page.getByRole('heading', { name: 'Select your equipment' })).toBeVisible();

  await page.getByRole('button', { name: /Dumbbells/ }).click();
  await page.getByRole('button', { name: /Barbell/ }).click();
  await page.getByRole('button', { name: /Adjustable Bench/ }).click();

  await page.getByRole('button', { name: /Next: select muscles/ }).click();
  await expect(page).toHaveURL(/muscles\.html/);
  await expect(page.getByRole('heading', { name: 'Select target muscles' })).toBeVisible();

  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await page.getByRole('button', { name: /Chest Pectoralis major/ }).click();
  await page.getByRole('button', { name: /Back Lats & Rhomboids/ }).click();

  await page.getByRole('button', { name: /Next: routine/ }).click();
  await expect(page).toHaveURL(/routine\.html/);
  await expect(page.getByRole('heading', { name: 'Generated routine' })).toBeVisible();

  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
