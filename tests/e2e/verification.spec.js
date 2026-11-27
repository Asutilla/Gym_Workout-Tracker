import { expect, test } from '@playwright/test';

const API = /^http:\/\/127\.0\.0\.1:8000\/api\//;

test('the verification page posts the signed query and links to sign in', async ({ page }) => {
  let posted = null;
  await page.route(API, route => {
    if (route.request().url().endsWith('/api/email/verify')) {
      posted = JSON.parse(route.request().postData() || '{}');
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{"message":"Email verified."}' });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });

  await page.goto('/verify-email.html?id=2&hash=abc&expires=9999999999&signature=deadbeef');
  await expect(page.locator('#veStatus')).toContainText('Email verified');
  expect(posted).toMatchObject({ id: '2', hash: 'abc', signature: 'deadbeef' });
  await expect(page.locator('a[href="index.html"]')).toBeVisible();
});

test('an invalid verification link shows an error', async ({ page }) => {
  await page.route(API, route => route.fulfill({
    status: 422,
    contentType: 'application/json',
    body: '{"message":"This verification link is invalid or has expired."}',
  }));
  await page.goto('/verify-email.html?id=2&hash=abc&expires=1&signature=bad');
  await expect(page.locator('#veStatus')).toContainText('invalid or has expired');
});

test('signup warns when the new account is unverified', async ({ page }) => {
  await page.route(API, route => route.fulfill({
    status: 201,
    contentType: 'application/json',
    body: JSON.stringify({
      token: '1|new',
      user: { name: 'New', email: 'new@example.com', role: 'user', unit: 'kg', email_verified_at: null },
    }),
  }));
  await page.goto('/create-account.html');
  await page.locator('#suName').fill('New');
  await page.locator('#suEmail').fill('new@example.com');
  await page.locator('#suPw').fill('Password123');
  await page.locator('#suPw2').fill('Password123');
  await page.locator('#terms').check({ force: true });
  await page.locator('[data-auth="signup"] [data-submit]').click();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('hezron.verify.notice')))
    .toBe('Check your email to verify your account');
});

test('profile shows resend only for unverified accounts', async ({ page }) => {
  await page.route(API, route => route.fulfill({
    status: 200, contentType: 'application/json', body: '{"message":"If verification is needed, a link has been sent."}',
  }));
  await page.goto('/index.html');
  await page.evaluate(() => localStorage.setItem('hezron.ascension.v1', JSON.stringify({
    auth: { name: 'Athlete', email: 'a@example.com', signedIn: true, verified: false },
  })));
  await page.goto('/profile.html');
  await expect(page.locator('#pfResend')).toBeVisible();
  await page.locator('#pfResend').click();
  await expect(page.locator('.toast')).toContainText('link has been sent');

  await page.evaluate(() => localStorage.setItem('hezron.ascension.v1', JSON.stringify({
    auth: { name: 'Athlete', email: 'a@example.com', signedIn: true, verified: true },
  })));
  await page.reload();
  await expect(page.locator('#pfResend')).toHaveCount(0);
});
