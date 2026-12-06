import { expect, test } from '@playwright/test';

const API = /^http:\/\/127\.0\.0\.1:8000\/api\//;
const ADMIN = { id: 2, name: 'Admin', email: 'admin@hezron.local', role: 'admin', unit: 'kg' };
const EXERCISE = {
  id: 'testlift', name: 'Test Lift', short_name: 'Test', primary_muscle: 'chest',
  secondary_muscles: ['shoulders'], equip: ['dumbbells'], pattern: 'Press', tier: 'I',
  clip_path: 'assets/media/demos/chest.mp4', demo_steps: ['One.', 'Two.', 'Three.', 'Four.'],
  cue: 'Keep the shoulder blades down.', targets: ['Chest'], mistakes: [], archived_at: null,
};

async function seedAdmin(page, { exercises = [EXERCISE], role = 'admin', apiRole = 'admin' } = {}) {
  await page.addInitScript(({ role, exercise }) => {
    localStorage.setItem('hezron.api.token', '1|admin-token');
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({ auth: { signedIn: true, role } }));
    localStorage.setItem('hezron.exercises.v1', JSON.stringify([exercise]));
  }, { role, exercise: exercises[0] });
  await page.route(API, route => {
    const url = route.request().url();
    const json = body => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.endsWith('/api/user')) return json({ user: { ...ADMIN, role } });
    if (url.endsWith('/api/admin/users')) {
      return apiRole === 'admin'
        ? json({ users: [ADMIN] })
        : route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"Administrator access required."}' });
    }
    if (url.includes('/api/admin/') && apiRole !== 'admin') {
      return route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"Administrator access required."}' });
    }
    const path = new URL(url).pathname;
    if (path === '/api/exercises' || path === '/api/admin/exercises') return json({ exercises });
    if (/\/api\/admin\/exercises\/[^/]+\/restore$/.test(url)) return json({ exercise: EXERCISE });
    if (/\/api\/admin\/exercises\/[^/]+$/.test(url)) {
      if (route.request().method() === 'DELETE') return json({ message: 'Exercise archived.' });
      return json({ exercise: EXERCISE });
    }
    if (url.endsWith('/api/admin/cache/purge')) return json({ message: 'Cache purged.' });
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
}

test('admin can create, edit, archive, restore and purge from the console', async ({ page }) => {
  const calls = [];
  const payloads = [];
  await seedAdmin(page);
  page.on('request', request => {
    if (!request.url().includes('/api/admin/')) return;
    calls.push(`${request.method()} ${new URL(request.url()).pathname}`);
    if (['POST', 'PUT'].includes(request.method()) && request.postData()) {
      payloads.push(JSON.parse(request.postData()));
    }
  });

  await page.goto('/admin.html');
  await expect(page.locator('#admLib tbody tr')).toHaveCount(1);

  await page.locator('#admNewEx').click();
  await expect(page.locator('#adminExerciseModal')).toHaveClass(/is-open/);
  expect((await page.locator('#aeSteps').inputValue()).split('\n').filter(Boolean).length).toBe(4);
  await page.locator('#aeId').fill('newlift');
  await page.locator('#aeName').fill('New Lift');
  await page.locator('#aePrimary').selectOption('back');
  await page.locator('#aeSave').click();
  await expect(page.locator('#adminExerciseModal')).not.toHaveClass(/is-open/);
  expect(calls).toContain('POST /api/admin/exercises');

  await page.locator('[data-edit="Test Lift"]').click();
  await expect(page.locator('#aeName')).toHaveValue('Test Lift');
  await expect(page.locator('#aeTargets')).toHaveValue('Chest');
  await page.locator('#aeSteps').fill('One.\nTwo.\nThree.\nFour.\nFive.');
  await page.locator('#aeSave').click();
  expect(calls).toContain('PUT /api/admin/exercises/testlift');
  const editPayload = payloads.find(p => p.name === 'Test Lift');
  expect(editPayload.targets).toEqual(['Chest']);
  expect(editPayload.mistakes).toEqual([]);

  await page.locator('[data-archive="testlift"]').click();
  expect(calls).toContain('DELETE /api/admin/exercises/testlift');
  await expect(page.locator('[data-restore="testlift"]')).toHaveCount(1);
  await page.locator('[data-restore="testlift"]').click();
  expect(calls).toContain('POST /api/admin/exercises/testlift/restore');

  await page.evaluate(() => localStorage.setItem('hezron.exercises.v1', JSON.stringify([{ id: 'stale' }])));
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#admPurge').click();
  expect(calls).toContain('POST /api/admin/cache/purge');
  expect(await page.evaluate(() => localStorage.getItem('hezron.exercises.v1'))).toBe(null);
});

test('archived exercises show a restore button after a reload', async ({ page }) => {
  const archived = { ...EXERCISE, archived_at: '2026-11-28T00:00:00Z' };
  await seedAdmin(page, { exercises: [archived] });
  await page.goto('/admin.html');
  await expect(page.locator('[data-restore="testlift"]')).toHaveCount(1);
  await expect(page.locator('[data-archive="testlift"]')).toHaveCount(0);
});

test('a non-admin is refused by the API', async ({ page }) => {
  await seedAdmin(page, { apiRole: 'athlete' });
  const responses = [];
  page.on('response', response => {
    if (response.url().includes('/api/admin/')) responses.push(response.status());
  });
  await page.goto('/admin.html');
  await page.locator('#admNewEx').click();
  await page.locator('#aeSave').click();
  await expect(page.locator('.toast')).toContainText('Could not save');
  expect(responses).toContain(403);
});
