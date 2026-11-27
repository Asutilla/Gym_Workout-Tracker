import { expect, test } from '@playwright/test';

test('the form library lists every muscle and opens a playable demo', async ({ page }) => {
  await page.goto('/exercises.html');

  const cards = page.locator('.demo-card');
  await expect(cards).toHaveCount(13);

  await page.locator('[data-filter="abs"]').click();
  await expect(cards).toHaveCount(1);

  const card = cards.first();
  await card.click();

  const modal = page.locator('#demoModal');
  await expect(modal).toBeVisible();
  const video = modal.locator('video');
  await expect(video).toHaveCount(1);
  const src = await video.getAttribute('src');
  const response = await page.request.get(new URL(src, page.url()).toString());
  expect(response.ok()).toBeTruthy();
  expect(await modal.locator('ol li').count()).toBeGreaterThanOrEqual(4);

  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(card).toBeFocused();
});
