import { expect, test } from '@playwright/test';

const pages = ['home.html', 'equipment.html', 'muscles.html', 'routine.html', 'tracker.html', 'summary.html', 'history.html', 'exercises.html'];

test('the floating stage navigator is gone', async ({ page }) => {
  for (const route of pages) {
    if (route === 'tracker.html') {
      await page.addInitScript(() => localStorage.setItem('hezron.ascension.v1', JSON.stringify({
        live: { title: 'Session', routine: [{ id: 'inclinedb', rest: 90, sets: [{ n: 1, type: 'WORKING', weight: 20, reps: 10, done: false }] }], exIdx: 0, setIdx: 0, elapsed: 0, startedAt: Date.now(), entries: [] },
      })));
    }
    await page.goto(`/${route}`);
    await expect(page.locator('.hub'), `${route} still renders the hub`).toHaveCount(0);
  }
});

test('the equipment action bar never covers the last card', async ({ page }) => {
  await page.goto('/equipment.html');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(120);

  const bar = await page.locator('.eq-bar').boundingBox();
  const last = await page.locator('.eq-card').last().boundingBox();
  expect(bar).not.toBeNull();
  expect(last.y + last.height).toBeLessThan(bar.y + 2);
});

test('a routine title has room on a phone', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hezron.ascension.v1', JSON.stringify({
    muscles: ['chest'], equipment: ['dumbbells', 'barbell', 'bench', 'bodyweight'],
  })));
  await page.goto('/routine.html');

  const title = await page.locator('#rxList .rx__title b').first().boundingBox();
  expect(title.width).toBeGreaterThan(180);
  const actions = await page.locator('#rxList .rx').first().locator('.rx__act').all();
  expect(actions).toHaveLength(3);
  if (page.viewportSize().width <= 760) {
    for (const action of actions) {
      const box = await action.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(40);
    }
  }
});

test('the tracker hides its duplicate target column on phones', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hezron.ascension.v1', JSON.stringify({
    live: { title: 'Session', routine: [{ id: 'inclinedb', rest: 90, sets: [{ n: 1, type: 'WORKING', weight: 20, reps: 10, done: false }] }], exIdx: 0, setIdx: 0, elapsed: 0, startedAt: Date.now(), entries: [] },
  })));
  await page.goto('/tracker.html');

  const hidden = await page.locator('.rx-live__sets th:nth-child(2)').evaluate(node => getComputedStyle(node).display === 'none');
  if (page.viewportSize().width <= 560) expect(hidden).toBe(true);
  else expect(hidden).toBe(false);
  await expect(page.locator('[data-form]')).toHaveAttribute('aria-label', 'Watch exercise demo');
});

test('the admin table advertises horizontal scrolling on phones', async ({ page }) => {
  await page.route('**/api/exercises', route => route.abort());
  await page.route('**/api/admin/exercises?*', route => route.abort());
  await page.route('**/api/user', route => route.fulfill({ json: { user: { role: 'admin', name: 'Admin' } } }));
  await page.route('**/api/admin/users', route => route.fulfill({ json: { users: [] } }));
  await page.addInitScript(() => localStorage.setItem('hezron.api.token', 'test-admin-token'));
  await page.goto('/admin.html');

  const visible = await page.locator('.table-hint').isVisible();
  if (page.viewportSize().width <= 720) expect(visible).toBe(true);
  else expect(visible).toBe(false);
});
