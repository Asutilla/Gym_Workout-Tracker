import { expect, test } from '@playwright/test';

const API = /^http:\/\/127\.0\.0\.1:8000\/api\//;
const ADMIN = { id: 1, name: 'Admin', email: 'admin@hezron.local', role: 'admin', unit: 'kg', email_verified_at: '2026-11-01T00:00:00Z' };
const ATHLETE = { id: 2, name: 'Alex', display_name: 'Alex Vance', email: 'alex@example.com', role: 'user', unit: 'kg', email_verified_at: null };

function exercise(i) {
  return {
    id: `lift${i}`, name: `Lift ${i}`, short_name: `L${i}`, primary_muscle: 'chest',
    secondary_muscles: [], equip: ['dumbbells'], pattern: 'Press', tier: 'Tier I',
    clip_path: 'assets/media/demos/chest.mp4', demo_steps: ['One.', 'Two.', 'Three.', 'Four.'],
    cue: 'Control the movement.', targets: [], mistakes: [], archived_at: null,
  };
}

async function seedAdmin(page, { users = [ADMIN, ATHLETE], exercises = Array.from({ length: 14 }, (_, i) => exercise(i)) } = {}) {
  await page.addInitScript(() => {
    localStorage.setItem('hezron.api.token', '1|admin-token');
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({ auth: { signedIn: true, role: 'admin' } }));
  });
  await page.route(API, route => {
    const url = route.request().url();
    const json = body => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.endsWith('/api/user')) return json({ user: ADMIN });
    if (url.endsWith('/api/admin/users')) return json({ users });
    if (/\/api\/admin\/users\/\d+\/resend-verification$/.test(url)) return json({ message: 'Verification email sent.' });
    if (url.endsWith('/api/exercises') || url.endsWith('/api/admin/exercises') || url.includes('/api/admin/exercises?')) {
      return json({ exercises });
    }
    if (/resend/.test(url)) return json({ message: 'Verification email sent.' });
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
}

test('the library table has every muscle filter and pages through exercises', async ({ page }) => {
  await seedAdmin(page);
  await page.goto('/admin.html');

  await expect(page.locator('#admPills .pill')).toHaveCount(14);
  await expect(page.locator('#admLib tbody tr')).toHaveCount(12);
  await expect(page.locator('.admin-pager')).toContainText('1–12 of 14');

  await page.locator('[data-page="next"]').click();
  await expect(page.locator('#admLib tbody tr')).toHaveCount(2);
  await expect(page.locator('.admin-pager')).toContainText('13–14 of 14');

  await page.locator('#admSearch').fill('lift 13');
  await expect(page.locator('#admLib tbody tr')).toHaveCount(1);
  await expect(page.locator('#admLib')).toContainText('Lift 13');
});

test('real account stats and verification filters come from the API', async ({ page }) => {
  await seedAdmin(page);
  await page.goto('/admin.html');

  await expect(page.locator('#admStats')).toContainText('2accounts');
  await expect(page.locator('#admStats')).toContainText('1verified');
  await expect(page.locator('#admUserTable tbody tr')).toHaveCount(2);

  await page.locator('#admUserVerified').selectOption('unverified');
  await expect(page.locator('#admUserTable tbody tr')).toHaveCount(1);
  await expect(page.locator('#admUserTable')).toContainText('alex@example.com');

  await page.locator('#admUserSearch').fill('admin@');
  await expect(page.locator('#admUserTable')).toContainText('No athletes match those filters.');
});

test('an admin can resend verification to an unverified athlete', async ({ page }) => {
  const calls = [];
  await seedAdmin(page);
  page.on('request', request => {
    if (request.url().includes('/resend-verification')) calls.push(request.url());
  });
  await page.goto('/admin.html');
  await page.locator('#admUserVerified').selectOption('unverified');

  await page.locator('[data-resend="2"]').click();
  await expect(page.locator('.toast')).toContainText('Verification email sent');
  expect(calls.some(url => url.includes('/api/admin/users/2/resend-verification'))).toBe(true);
});

test('the editor blocks duplicate ids, previews a demo and guards unsaved edits', async ({ page }) => {
  await seedAdmin(page, { exercises: [exercise(0)] });
  await page.goto('/admin.html');
  await page.locator('#admNewEx').click();

  await page.locator('#aeId').fill('lift0');
  await page.locator('#aeName').fill('Duplicate');
  await page.locator('#aeSave').click();
  await expect(page.locator('.field__err')).toContainText('already in use');
  await expect(page.locator('#adminExerciseModal')).toHaveClass(/is-open/);

  await page.locator('#aeSteps').fill('Custom setup.\nCustom movement.\nCustom finish.\nCustom mistake.');
  await page.locator('#aePreview').click();
  await expect(page.locator('#demoModal')).toBeVisible();
  await expect(page.locator('#demoModal ol li').first()).toContainText('Custom setup');
  // An id with no tutorial must say so rather than playing another lift's clip.
  await expect(page.locator('#demoModal .demo-unavailable')).toContainText('No embedded tutorial');
  await expect(page.locator('#demoModal iframe.demo-video')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#demoModal')).toBeHidden();
  await expect(page.locator('#adminExerciseModal')).toHaveClass(/is-open/);

  page.once('dialog', dialog => dialog.dismiss());
  await page.locator('#adminExerciseModal [data-close]').first().click();
  await expect(page.locator('#adminExerciseModal')).toHaveClass(/is-open/);

  page.once('dialog', dialog => dialog.dismiss());
  await page.locator('#adminExerciseModal').click({ position: { x: 2, y: 2 } });
  await expect(page.locator('#adminExerciseModal')).toHaveClass(/is-open/);

  page.once('dialog', dialog => dialog.accept());
  await page.locator('#adminExerciseModal [data-close]').first().click();
  await expect(page.locator('#adminExerciseModal')).not.toHaveClass(/is-open/);
});

test('previewing an existing exercise uses its own tutorial', async ({ page }) => {
  const known = { ...exercise(0), id: 'inclinedb', name: 'Inclined Dumbbell Bench Press' };
  await seedAdmin(page, { exercises: [known] });
  await page.goto('/admin.html');
  await page.locator('[data-edit="Inclined Dumbbell Bench Press"]').click();
  await page.locator('#aePreview').click();

  await expect(page.locator('#demoModal iframe.demo-video'))
    .toHaveAttribute('src', /youtube-nocookie\.com\/embed\/IP4oeKh1Sd4/);
});

test('a 422 from the API is shown on the offending field', async ({ page }) => {
  await seedAdmin(page, { exercises: [exercise(0)] });
  await page.route(API, route => {
    if (route.request().url().endsWith('/api/admin/exercises') && route.request().method() === 'POST') {
      return route.fulfill({
        status: 422, contentType: 'application/json',
        body: JSON.stringify({ message: 'Validation failed.', errors: { equip: ['The selected equipment is invalid.'] } }),
      });
    }
    return route.fallback();
  });
  await page.goto('/admin.html');
  await page.locator('#admNewEx').click();
  await page.locator('#aeId').fill('newlift');
  await page.locator('#aeName').fill('New Lift');
  await page.locator('#aeSave').click();

  await expect(page.locator('.field__err')).toContainText('equipment is invalid');
  await expect(page.locator('#adminExerciseModal')).toHaveClass(/is-open/);
});
