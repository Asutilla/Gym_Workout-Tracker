import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    // Clear once per tab, not on every reload — the phase test reloads mid-rest.
    if (!sessionStorage.getItem('wf-seeded')) {
      localStorage.clear();
      sessionStorage.setItem('wf-seeded', '1');
    }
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

test('the live tracker uses start, complete, rest and next as separate actions', async ({ page }) => {
  await page.addInitScript(() => {
    const routine = [{
      id: 'inclinedb', name: 'Inclined Dumbbell Bench Press', muscle: 'chest',
      sets: [{ n: 1, type: 'WORKING', weight: 20, reps: 10, done: false }], rest: 90,
    }];
    if (localStorage.getItem('hezron.ascension.v1')) return;
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      routine,
      live: {
        title: 'Test session', routine, exIdx: 0, setIdx: 0, elapsed: 0,
        restTotal: 0, restLeft: 0, resting: false, startedAt: Date.now(), entries: [],
      },
    }));
  });

  await page.goto('/tracker.html');
  await expect(page.locator('[data-startset]')).toBeVisible();
  await expect(page.locator('[data-complete]')).toHaveCount(0);

  await page.locator('[data-startset]').click();
  await expect(page.locator('[data-complete]')).toHaveText(/Complete set/);

  await page.locator('[data-complete]').click();
  await expect(page.locator('[data-startrest]')).toBeVisible();
  await expect(page.locator('[data-rest="skip"]')).toHaveCount(0);

  await page.locator('[data-startrest]').click();
  await expect(page.locator('.rest.is-live')).toBeVisible();

  // The countdown must resume from elapsed time, not restart at 90s.
  await page.waitForTimeout(2200);
  const seconds = async () => {
    const [mm, ss] = (await page.locator('#restClock').textContent()).split(':').map(Number);
    return mm * 60 + ss;
  };
  expect(await seconds()).toBeLessThan(90);
  await page.reload();
  await expect(page.locator('.rest.is-live')).toBeVisible();
  await expect.poll(seconds).toBeLessThan(90);
  expect(await seconds()).toBeGreaterThan(0);
  await expect(page.locator('[data-nextset]')).toBeVisible();

  await page.locator('[data-nextset]').click();
  await expect(page.locator('.rest.is-live')).toHaveCount(0);
});
