import { expect, test } from '@playwright/test';

test('both signup panes link to real terms and privacy pages', async ({ page }) => {
  for (const route of ['index.html', 'create-account.html']) {
    await page.goto(`/${route}`);
    await page.locator('[data-tab="signup"]').click();
    await expect(page.locator('a[href="terms.html"]').first()).toBeVisible();
    await expect(page.locator('a[href="privacy.html"]').first()).toBeVisible();
    await expect(page.locator('a[data-pending="M5"]')).toHaveCount(0);
    await page.locator('a[href="terms.html"]').first().click();
    await expect(page).toHaveURL(/terms\.html/);
    await page.goBack();
    await page.locator('[data-tab="signup"]').click();
    await page.locator('a[href="privacy.html"]').first().click();
    await expect(page).toHaveURL(/privacy\.html/);
    await expect(page.locator('a[href="assets/media/demos/NOTICE.md"]')).toBeVisible();
  }
});

test('terms and privacy pages render real copy and are linked in the footer', async ({ page }) => {
  for (const [route, heading] of [['terms.html', 'Terms of use'], ['privacy.html', 'Privacy']]) {
    await page.goto(`/${route}`);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await expect(page.locator('.panel__bd')).toContainText('capstone project');
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
  }
  await page.goto('/index.html');
  await expect(page.locator('#foot a[href="terms.html"]')).toBeVisible();
  await expect(page.locator('#foot a[href="privacy.html"]')).toBeVisible();
});
