import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // The library uses the bundled 32-movement catalogue when the API is absent.
  await page.route('**/api/exercises', route => route.abort());
});

test('the form library lists every movement and opens a playable demo', async ({ page }) => {
  await page.goto('/exercises.html');

  const cards = page.locator('.demo-card');
  await expect(cards).toHaveCount(32);
  await expect(page.locator('#demoCount')).toHaveText('32 movements');

  await page.locator('[data-filter="abs"]').click();
  await expect(cards).toHaveCount(7);

  const card = cards.first();
  await card.click();

  const modal = page.locator('#demoModal');
  await expect(modal).toBeVisible();
  const player = modal.locator('iframe.demo-video');
  await expect(player).toHaveCount(1);
  await expect(player).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/nfX7IFK9UNI/);
  expect(await modal.locator('ol li').count()).toBeGreaterThanOrEqual(4);

  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(card).toBeFocused();
});

test('the form library filters by equipment and search', async ({ page }) => {
  await page.goto('/exercises.html');
  await expect(page.locator('.demo-card')).toHaveCount(32);

  await page.locator('[data-equipment="dumbbells"]').click();
  await expect(page.locator('.demo-card')).toHaveCount(15);
  await expect(page.locator('[data-demo-ex="lateral"]')).toBeVisible();

  await page.reload();
  await page.locator('#demoSearch').fill('seated calf');
  await expect(page.locator('.demo-card')).toHaveCount(1);
  await expect(page.locator('.demo-card')).toContainText('Seated Dumbbell Calf Raise');

  await page.locator('#demoSearch').fill('no-such-movement');
  await expect(page.locator('#demoGrid')).toContainText('No movements match those filters.');
});

test('every routine movement is findable in the library', async ({ page }) => {
  await page.goto('/exercises.html');
  const names = await page.locator('.demo-card strong').allTextContents();
  const expected = [
    'Inclined Dumbbell Bench Press', 'Goblet Squat', 'Barbell Shrug',
    'Lying Leg Raise & Crunch', 'Standing Calf Raise', 'Weighted Dips',
  ];
  for (const name of expected) {
    expect(names).toContain(name);
  }
});

test('library cards show a lazy YouTube thumbnail for every movement', async ({ page }) => {
  await page.goto('/exercises.html');
  const thumbs = page.locator('.demo-card img.demo-card__thumb');
  await expect(thumbs).toHaveCount(32);
  await expect(thumbs.first()).toHaveAttribute('src', /^https:\/\/i\.ytimg\.com\/vi\/[A-Za-z0-9_-]+\/hqdefault\.jpg$/);
  await expect(thumbs.first()).toHaveAttribute('loading', 'lazy');
  await expect(page.locator('.demo-card video[autoplay]')).toHaveCount(0);
});

test('every muscle card has its own demo that does not change the selection', async ({ page }) => {
  await page.goto('/muscles.html');
  const buttons = page.locator('.muscle-card__demo');
  await expect(buttons).toHaveCount(13);
  const selected = await page.locator('#muCount').textContent();
  await buttons.first().click();
  await expect(page.locator('#demoModal')).toBeVisible();
  await expect(page.locator('#demoModal iframe.demo-video')).toHaveCount(1);
  expect(await page.locator('#muCount').textContent()).toBe(selected);
});

test('the workout pages can open the same demo without leaving their flow', async ({ page }) => {
  await page.addInitScript(() => {
    const routine = [{
      id: 'inclinedb', name: 'Inclined Dumbbell Bench Press',
      sets: [{ n: 1, type: 'reps', weight: 60, reps: 8, done: false }], rest: 90,
    }];
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      muscles: ['chest'],
      routine,
      live: {
        routine, exIdx: 0, setIdx: 0, elapsed: 0, restTotal: 0,
        restLeft: 0, resting: false, startedAt: Date.now(), entries: [],
      },
    }));
  });

  for (const route of ['muscles.html', 'routine.html', 'tracker.html']) {
    await page.goto(`/${route}`);
    if (route === 'tracker.html') await page.locator('.tracker-more summary').click();
    const button = page.locator('[data-demo]').first();
    await expect(button).toHaveCount(1, `${route} has a demo button`);
    await button.click();
    await expect(page.locator('#demoModal')).toBeVisible();
    await expect(page.locator('#demoModal iframe.demo-video')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('#demoModal')).toBeHidden();
  }
});

test('form modals embed the matching YouTube tutorial inline', async ({ page }) => {
  await page.addInitScript(() => {
    const routine = [{
      id: 'dip', name: 'Weighted Dips',
      sets: [{ n: 1, type: 'WORKING', weight: 20, reps: 10, done: false }], rest: 90,
    }];
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      muscles: ['chest'], routine,
      live: {
        title: 'Session', routine, exIdx: 0, setIdx: 0, elapsed: 0,
        restTotal: 0, restLeft: 0, resting: false, phase: 'ready',
        startedAt: Date.now(), entries: [],
      },
    }));
  });

  for (const route of ['routine.html', 'tracker.html']) {
    await page.goto(`/${route}`);
    await page.locator('[data-form]').first().click();
    await expect(page.locator('#formModal')).toHaveClass(/is-open/);
    await expect(page.locator('#demoModal')).toBeHidden();
    await expect(page.locator('#formModal .video__poster iframe.demo-video'))
      .toHaveAttribute('src', /youtube-nocookie\.com\/embed\/UZ_kEpmACZ4/);
    await expect(page.locator('#formModal .video__poster img')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.locator('#formModal .video__poster iframe')).toHaveCount(0);
  }
});
