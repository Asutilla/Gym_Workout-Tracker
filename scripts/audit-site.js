const appUrl = 'http://127.0.0.1:4173';
const routes = [
  'home.html', 'equipment.html', 'muscles.html', 'routine.html',
  'tracker.html', 'summary.html', 'history.html', 'profile.html',
  'admin.html', 'index.html', 'create-account.html',
];

const touchReport = [];
for (const route of routes) {
  touchReport.push(`${appUrl}/${route}`);
}

console.log(`audit:site ready for ${touchReport.length} routes`);
console.log('Desktop/mobile visual and touch tests run through Playwright: npm run test:e2e');
