import { test, expect } from '@playwright/test';

// Desktop and 390px mobile viewports come from playwright.config.js.

// Demo fixtures live in the test, never in production code. The app must open
// with an empty log; these snapshots exercise the populated views on purpose.
function demoState() {
  const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const label = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const mk = (name, muscle, sets) => ({ name, muscle, sets: sets.map(([w, r], i) => ({ n: i + 1, weight: w, reps: r })) });
  const past = [
    { d: label(day(2)), iso: key(day(2)), t: 'Lower Body Quad & Posterior Chain', dur: 54, badges: ['1 PR'], ic: 'leg', exercises: [
      mk('Barbell Back Squat', 'Legs', [[225, 10], [245, 8], [265, 6], [275, 5]]),
      mk('Romanian Deadlift', 'Back', [[185, 10], [205, 8], [225, 8]]),
      mk('Walking Lunge', 'Legs', [[95, 12], [115, 10], [135, 8]]),
    ] },
    { d: label(day(4)), iso: key(day(4)), t: 'Push & Deltoid Focus', dur: 46, badges: [], ic: 'fire', exercises: [
      mk('Flat Barbell Bench Press', 'Chest', [[185, 10], [205, 8], [225, 6]]),
      mk('Seated Barbell Press', 'Shoulders', [[115, 10], [135, 8], [155, 6]]),
      mk('Dumbbell Lateral Raise', 'Shoulders', [[25, 15], [30, 12], [35, 12]]),
    ] },
    { d: label(day(6)), iso: key(day(6)), t: 'Pull & Lat Width Session', dur: 52, badges: ['1 PR'], ic: 'guard', exercises: [
      mk('Weighted Pull-Up', 'Back', [[45, 8], [70, 6], [90, 5]]),
      mk('Barbell Bent-Over Row', 'Back', [[185, 10], [205, 8], [225, 6]]),
      mk('Cable Face Pull', 'Shoulders', [[70, 15], [80, 12], [90, 12]]),
    ] },
    { d: label(day(9)), iso: key(day(9)), t: 'Restorative Mobility & Core', dur: 35, badges: ['Deload'], ic: 'heart', exercises: [
      mk('Cable Crunch', 'Abs', [[90, 15], [100, 12], [110, 12]]),
      mk('Hyperextension', 'Back', [[25, 15], [35, 12], [45, 12]]),
    ] },
  ];
  past.forEach(p => {
    p.sets = p.exercises.reduce((t, e) => t + e.sets.length, 0);
    p.vol = p.exercises.reduce((t, e) => t + e.sets.reduce((s, x) => s + x.weight * x.reps, 0), 0);
  });
  return {
    days: {},
    auth: { name: 'Alex Vance', email: 'alexvance@codepath.app', signedIn: true, role: 'athlete' },
    units: 'kg',
    equipment: ['dumbbells', 'barbell', 'bench', 'bodyweight'],
    muscles: ['chest', 'shoulders', 'biceps', 'abs'],
    history: {
      title: 'Upper Body Hypertrophy', date: 'Today', iso: key(new Date()), time: '08:14 AM', duration: 48,
      volume: 1772, unit: 'kg', totalSets: 6, loggedSets: 6, prs: 2,
      prSets: [{ ex: 'Inclined Dumbbell Bench Press', n: 3 }, { ex: 'Seated Dumbbell Overhead Press', n: 3 }],
      exercises: [
        { name: 'Inclined Dumbbell Bench Press', muscle: 'Chest', sets: [
          { n: 1, weight: 30, reps: 12 }, { n: 2, weight: 34, reps: 10 }, { n: 3, weight: 36, reps: 8 }] },
        { name: 'Seated Dumbbell Overhead Press', muscle: 'Shoulders', sets: [
          { n: 1, weight: 22, reps: 12 }, { n: 2, weight: 25, reps: 10 }, { n: 3, weight: 27, reps: 10 }] },
      ],
    },
    past,
    prs: [
      { muscle: 'Chest', ex: 'Incline DB Press', val: '36 KG', sub: 'x 8 reps', when: 'Today', delta: '+6.6% from previous best' },
      { muscle: 'Legs', ex: 'Barbell Back Squat', val: '166 KG', sub: 'x 5 reps', when: '3d ago', delta: '+2.8% from previous best' },
      { muscle: 'Back / Pull', ex: 'Weighted Pull-Up', val: '+32 KG', sub: 'x 6 reps', when: '6d ago', delta: '+16.6% from previous best' },
      { muscle: 'Shoulders', ex: 'Seated DB Press', val: '27 KG', sub: 'x 10 reps', when: 'Today', delta: '+9.0% from previous best' },
    ],
  };
}

const routes = [
  'home.html', 'equipment.html', 'muscles.html', 'routine.html',
  'tracker.html', 'summary.html', 'history.html', 'profile.html',
  'admin.html', 'index.html', 'create-account.html',
  'forgot-password.html', 'reset-password.html', 'verify-email.html',
  'terms.html', 'privacy.html', 'exercises.html',
];

for (const route of routes) {
  test(`${route} visual snapshot`, async ({ page }, testInfo) => {
    await page.route('**/api/exercises', request => request.abort());
    if (route === 'exercises.html') {
      await page.route('https://i.ytimg.com/**', request => request.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#25282c"/><path d="M220 150v60l54-30z" fill="#ddd"/></svg>',
      }));
    }
    if (route === 'tracker.html') {
      await page.addInitScript(() => {
        localStorage.setItem('hezron.ascension.v1', JSON.stringify({ routine: [{
          id: 'inclinedb', rest: 90,
          sets: [{ n: 1, type: 'WORKING', weight: 20, reps: 10, done: false }],
        }] }));
      });
    }
    if (route === 'admin.html') {
      await page.route('**/api/admin/exercises?*', request => request.fulfill({
        json: { exercises: [{ id: 'inclinedb', name: 'Inclined Dumbbell Bench Press',
          primary_muscle: 'chest', equip: ['dumbbells', 'bench'], pattern: 'Press', tier: 'Tier II' }] },
      }));
      await page.addInitScript(() => {
        localStorage.setItem('hezron.api.token', 'playwright-admin-token');
      });
      await page.route('http://127.0.0.1:8000/api/user', async route => {
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ user: { role: 'admin', name: 'Admin' } }),
        });
      });
      await page.route('http://127.0.0.1:8000/api/admin/users', async route => {
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            users: [{
              name: 'Alex Vance',
              display_name: 'Alex Vance',
              email: 'alexvance@codepath.app',
              role: 'athlete',
              unit: 'kg',
              created_at: '2026-11-24',
            }],
          }),
        });
      });
    }
    if (['history.html', 'summary.html', 'profile.html'].includes(route)) {
      await page.addInitScript(state => {
        localStorage.setItem('hezron.ascension.v1', JSON.stringify(state));
      }, demoState());
    }
    await page.goto(`/${route}`);
    if (route === 'exercises.html') await expect(page.locator('.demo-card__thumb')).toHaveCount(13);
    if (route === 'admin.html') await expect(page.locator('[data-edit="Inclined Dumbbell Bench Press"]')).toBeVisible();
    if (route === 'tracker.html') await expect(page.locator('[data-startset]')).toBeVisible();
    await page.evaluate(() => document.fonts?.ready);
    await expect(page.locator('body')).toBeVisible();

    const name = route.replace('.html', '');
    await expect(page).toHaveScreenshot(`${name}-${testInfo.project.name}.png`, {
      animations: 'disabled',
      maxDiffPixelRatio: 0.02,
      fullPage: true,
    });
  });
}
