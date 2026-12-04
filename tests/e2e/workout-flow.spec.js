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
  await page.route('**/api/exercises', route => route.abort());
  await page.goto('/index.html');
  await page.getByRole('link', { name: 'Continue as guest' }).click();
  await expect(page).toHaveURL(/home\.html/);
  await page.getByRole('link', { name: 'Build a workout', exact: true }).click();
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
  await expect(page.locator('#rxList .rx').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Generate', exact: true })).toHaveCount(0);

  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);

  await page.getByRole('button', { name: /Start workout/ }).click();
  await expect(page).toHaveURL(/tracker\.html/);
  await page.locator('[data-startset]').click();
  await page.locator('[data-complete]').click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#lkFinishTop').click();
  await expect(page).toHaveURL(/summary\.html/);
  await page.goto('/home.html');
  await expect(page.getByRole('link', { name: 'Repeat last workout' })).toBeVisible();
});

test('the tracker starts rest automatically and advances between exercises', async ({ page }) => {
  await page.addInitScript(() => {
    const routine = [{
      id: 'inclinedb', name: 'Inclined Dumbbell Bench Press', muscle: 'chest',
      sets: [{ n: 1, type: 'WORKING', weight: 20, reps: 10, done: false }], rest: 90,
    }, ...['flatdb', 'decline'].map(id => ({
      id, sets: [{ n: 1, type: 'WORKING', weight: 20, reps: 10, done: false }], rest: 90,
    }))];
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
  await page.getByRole('button', { name: 'Skip rest' }).click();
  await expect(page.getByRole('heading', { name: 'Flat Dumbbell Bench Press' })).toBeVisible();

  await page.locator('[data-startset]').click();
  await page.locator('[data-complete]').click();
  await expect(page.locator('.rest.is-live')).toBeVisible();
  await page.evaluate(() => {
    const key = 'hezron.ascension.v1';
    const state = JSON.parse(localStorage.getItem(key));
    state.live.restEndsAt = Date.now() - 1000;
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Decline Dumbbell Press' })).toBeVisible();
  await expect(page.locator('[data-startset]')).toBeVisible();
  await page.locator('[data-startset]').click();
  await page.locator('[data-complete]').click();
  await expect(page.locator('.rest.is-live')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Finish workout', exact: true })).toBeVisible();
});

test('the swap station offers a real alternative for the smallest muscle groups', async ({ page }) => {
  await page.addInitScript(() => {
    const routine = [{
      id: 'shrug', name: 'Barbell Shrug', muscle: 'traps',
      sets: [{ n: 1, type: 'WORKING', weight: 20, reps: 10, done: false }], rest: 60,
    }];
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      muscles: ['traps'], equipment: ['barbell'], routine,
    }));
  });

  await page.goto('/routine.html');
  await page.locator('[data-swap]').first().click();
  await expect(page.locator('#swapModal')).toBeVisible();
  await expect(page.locator('#swapFilters')).toContainText(/All matching \(1\)/);
  await expect(page.locator('#swapList .alt')).toHaveCount(1);
  await expect(page.locator('#swapList')).toContainText('Dumbbell Shrug');

  await page.locator('#swapList [data-demo]').click();
  await expect(page.locator('#demoModal')).toBeVisible();
  await expect(page.locator('#swapModal')).not.toHaveClass(/is-open/);
  await expect(page.locator('#demoTitle')).toHaveText('Dumbbell Shrug');
  await expect(page.locator('#demoModal iframe.demo-video'))
    .toHaveAttribute('src', /youtube-nocookie\.com\/embed\/sWeYG_I5HA4/);
});
