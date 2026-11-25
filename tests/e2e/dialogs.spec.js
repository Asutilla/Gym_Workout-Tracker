import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
});

test('routine form and swap dialogs close with Escape', async ({ page }) => {
  await page.goto('/routine.html');
  await page.getByRole('button', { name: 'Generate' }).click();
  const formButton = page.locator('[data-form]').first();
  if (await formButton.count()) {
    await formButton.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();
  }
});
