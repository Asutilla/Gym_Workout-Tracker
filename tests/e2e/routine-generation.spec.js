import { expect, test } from '@playwright/test';

const ALL_MUSCLES = [
  'chest', 'back', 'shoulders', 'traps', 'biceps', 'triceps', 'forearms',
  'abs', 'obliques', 'quads', 'glutes', 'hamstrings', 'calves',
];

const ALL_EQUIPMENT = [
  'dumbbells', 'barbell', 'bench', 'bodyweight', 'cable', 'bands',
  'smith', 'legpress', 'ezbar', 'plates',
];

test.beforeEach(async ({ page }) => {
  await page.route('**/api/exercises', route => route.abort());
});

test('all muscles and all equipment generate two exercises per muscle with demos', async ({ page }) => {
  await page.addInitScript(({ muscles, equipment }) => {
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      muscles, equipment, routine: null,
    }));
  }, { muscles: ALL_MUSCLES, equipment: ALL_EQUIPMENT });

  await page.goto('/routine.html');

  const rows = page.locator('#rxList .rx');
  expect(await rows.count()).toBeGreaterThanOrEqual(26);

  const labels = await page.locator('#rxList .rx__title span').allTextContents();
  const muscles = labels.map(text => text.split(' • ')[0]);
  for (const name of new Set(muscles)) {
    expect(muscles.filter(value => value === name).length, name).toBeGreaterThanOrEqual(2);
  }

  const ids = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('hezron.ascension.v1')).routine.map(row => row.id));
  expect(new Set(ids).size).toBe(ids.length);

  const total = await rows.count();
  for (let i = 0; i < total; i += 1) {
    await page.locator(`[data-form="${i}"]`).click();
    const player = page.locator('#formModal .video__poster iframe.demo-video');
    await expect(player).toHaveCount(1);
    await expect(player).toHaveAttribute('src', /youtube-nocookie\.com\/embed\//);
    await page.keyboard.press('Escape');
  }
});

test('a muscle with limited compatible equipment still generates without duplicates', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      muscles: ['chest', 'calves'], equipment: ['bodyweight'], routine: null,
    }));
  });

  await page.goto('/routine.html');

  const rows = page.locator('#rxList .rx');
  expect(await rows.count()).toBeGreaterThanOrEqual(1);
  const names = await page.locator('#rxList .rx__title b').allTextContents();
  expect(new Set(names).size).toBe(names.length);

  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});
