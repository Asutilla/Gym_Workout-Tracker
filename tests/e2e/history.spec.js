import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('frequency calendar shows login, workout and rest days with a CSV column', async ({ page }) => {
  await page.addInitScript(() => {
    const now = new Date();
    const key = n => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      days: {
        [key(1)]: { login: true, sessionStart: false, setsCompleted: 0, workout: false },
        [key(2)]: { login: true, sessionStart: true, setsCompleted: 5, workout: true },
        [key(3)]: { login: false, sessionStart: false, setsCompleted: 0, workout: false },
      },
      history: null,
      past: [],
    }));
  });

  await page.goto('/history.html');

  await expect(page.locator('.cal__d.is-login')).toHaveCount(1);
  await expect(page.locator('.cal__d.is-workout')).toHaveCount(1);
  await expect(page.locator('.cal__d.is-rest')).toHaveCount(1);
  await expect(page.locator('.cal-legend')).toContainText('Rest');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#hiCsv').click(),
  ]);
  const csv = readFileSync(await download.path(), 'utf8');
  expect(csv).toContain('Day status');
});

test('the latest workout is counted once even when it is also archived', async ({ page }) => {
  await page.addInitScript(() => {
    const iso = new Date().toISOString().slice(0, 10);
    const session = {
      title: 'Double Check Session', date: 'Today', iso, time: '10:00', duration: 30,
      exercises: [{ name: 'Incline Press', muscle: 'Chest', sets: [{ n: 1, weight: 20, reps: 10, done: true }] }],
      volume: 200, unit: 'kg', totalSets: 1, loggedSets: 1, elapsedSec: 1800,
    };
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      history: session, past: [{ ...session }],
    }));
  });

  await page.goto('/history.html');
  await expect(page.locator('#hiStats')).toContainText(/1\s*workout/);
  await expect(page.locator('.log__row')).toHaveCount(1);
});

test('login days do not inflate the workout frequency', async ({ page }) => {
  await page.addInitScript(() => {
    const now = new Date();
    const key = d => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const days = {};
    for (let d = 1; d <= 7; d++) days[key(d)] = { login: true, workout: false };
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      days, history: null, past: [],
    }));
  });

  await page.goto('/history.html');
  await expect(page.locator('#hiConsistency')).toHaveText('0.0 workouts / wk');
});

test('frequency reflects a workout recorded in the day log', async ({ page }) => {
  await page.addInitScript(() => {
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      days: { [key]: { login: true, sessionStart: true, setsCompleted: 5, workout: true } },
      history: null,
      past: [],
    }));
  });

  await page.goto('/history.html');
  await expect(page.locator('.cal__d.is-workout')).toHaveCount(1);
  await expect(page.locator('#hiConsistency')).toHaveText('0.3 workouts / wk');
});

test('a rest day can be logged, persisted and removed', async ({ page }) => {
  await page.goto('/index.html');
  await page.evaluate(() => {
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    localStorage.setItem('hezron.ascension.v1', JSON.stringify({
      days: { [key]: { login: true, sessionStart: false, setsCompleted: 0, workout: false } },
      history: null,
      past: [],
    }));
  });

  await page.goto('/history.html');
  await expect(page.locator('#hiRestDays')).toHaveText('0 days');
  await expect(page.locator('.cal__d.is-login')).toHaveCount(1);

  await page.locator('#hiRestAdd').click();
  await expect(page.locator('.cal__d.is-rest')).toHaveCount(1);
  await expect(page.locator('#hiRestDays')).toHaveText('1 day');
  await expect(page.locator('#hiRestAdd')).toHaveText('Remove rest day');

  await page.reload();
  await expect(page.locator('.cal__d.is-rest')).toHaveCount(1);
  await expect(page.locator('#hiRestAdd')).toHaveText('Remove rest day');

  await page.locator('#hiRestAdd').click();
  await expect(page.locator('.cal__d.is-rest')).toHaveCount(0);
  await expect(page.locator('.cal__d.is-login')).toHaveCount(1);
  await expect(page.locator('#hiRestDays')).toHaveText('0 days');
});
