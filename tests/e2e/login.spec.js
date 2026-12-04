import { expect, test } from '@playwright/test';

const API = /^http:\/\/127\.0\.0\.1:8000\/api\//;

async function signIn(page, role, email = 'test@example.com') {
  await page.route(API, route => {
    if (route.request().url().endsWith('/api/login')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          token: '1|test-token',
          user: { name: 'Test User', email, role, unit: 'kg' },
        }),
      });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await page.goto('/index.html');
  await page.locator('#siEmail').fill(email);
  await page.locator('#siPw').fill('password123');
  await page.locator('[data-auth="signin"] [data-submit]').click();
}

test('admin lands on the home cockpit after sign in', async ({ page }) => {
  await signIn(page, 'admin', 'admin');
  await expect(page).toHaveURL(/home\.html/);
});

test('athlete lands on the home cockpit after sign in', async ({ page }) => {
  await signIn(page, 'athlete');
  await expect(page).toHaveURL(/home\.html/);
});

async function seedAuth(page, signedIn) {
  await page.goto('/index.html');
  await page.evaluate(value => {
    localStorage.setItem('hezron.api.token', '1|test-token');
    const raw = localStorage.getItem('hezron.ascension.v1');
    const state = raw ? JSON.parse(raw) : {};
    state.auth = { name: 'Test User', email: 'test@example.com', signedIn: value, remember: true };
    localStorage.setItem('hezron.ascension.v1', JSON.stringify(state));
  }, signedIn);
  await page.goto('/equipment.html');
}

test('equipment shows Sign in when signed out', async ({ page }) => {
  await page.goto('/equipment.html');
  await expect(page.locator('#eqSignIn')).toHaveCount(1);
  await expect(page.locator('#eqSignIn')).toBeVisible();
});

test('equipment hides Sign in when signed in with a token', async ({ page }) => {
  await seedAuth(page, true);
  await expect(page.locator('#eqSignIn')).toHaveCount(1);
  await expect(page.locator('#eqSignIn')).toBeHidden();
});

test('equipment keeps Sign in when the token and cached auth disagree', async ({ page }) => {
  await seedAuth(page, false);
  await expect(page.locator('#eqSignIn')).toHaveCount(1);
  await expect(page.locator('#eqSignIn')).toBeVisible();
});

test('a non-admin with a valid token cannot open the console', async ({ page }) => {
  await page.route(API, route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user: { role: 'athlete', name: 'Test User' } }),
    }));
  await seedAuth(page, true);
  await page.goto('/admin.html');
  await expect(page).toHaveURL(/equipment\.html/);
});

test('both auth pages link to a real forgot-password page', async ({ page }) => {
  for (const route of ['index.html', 'create-account.html']) {
    await page.goto(`/${route}`);
    if (route === 'create-account.html') await page.locator('[data-tab="signin"]').click();
    await expect(page.locator('a[href="forgot-password.html"]').first()).toBeVisible();
  }
});

test('forgot password posts the email and shows the generic message', async ({ page }) => {
  let posted = null;
  await page.route(API, route => {
    if (route.request().url().endsWith('/api/forgot-password')) {
      posted = JSON.parse(route.request().postData() || '{}');
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'If that account exists, a reset link has been sent.' }),
      });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });

  await page.goto('/forgot-password.html');
  expect(page.url()).toContain('/forgot-password.html');
  await page.locator('#frEmail').fill('athlete@example.com');
  await page.locator('[data-reset-submit]').click();

  await expect(page.locator('.toast')).toContainText('If that account exists');
  expect(posted).toEqual({ email: 'athlete@example.com' });
});

test('reset password prefills the link and posts a new password', async ({ page }) => {
  let posted = null;
  await page.route(API, route => {
    if (route.request().url().endsWith('/api/reset-password')) {
      posted = JSON.parse(route.request().postData() || '{}');
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Password reset.' }),
      });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });

  await page.goto('/reset-password.html?token=abc123&email=athlete%40example.com');
  expect(page.url()).toContain('/reset-password.html');
  await expect(page.locator('#rsToken')).toHaveValue('abc123');
  await expect(page.locator('#rsEmail')).toHaveValue('athlete@example.com');

  await page.locator('#rsPw').fill('NewPass456');
  await page.locator('#rsPw2').fill('NewPass456');
  await page.locator('[data-reset-submit]').click();

  await expect(page.locator('.toast')).toContainText('Password reset');
  expect(posted).toEqual({
    token: 'abc123',
    email: 'athlete@example.com',
    password: 'NewPass456',
    password_confirmation: 'NewPass456',
  });
  await expect(page).toHaveURL(/index\.html/);
});
