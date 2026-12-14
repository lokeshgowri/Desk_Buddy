// Turns on Settings > "Start with Windows" without opening the app.
// Usage (with Desk Buddy closed):  node tools/enable-autostart.js
// The next time Desk Buddy starts, it registers itself to start at sign-in
// from the folder it was started from.

const fs = require('fs');
const path = require('path');

const dir = path.join(process.env.APPDATA, 'Desk Buddy');
const file = path.join(dir, 'desk-buddy-data.json');

let data = {};
try {
  data = JSON.parse(fs.readFileSync(file, 'utf8'));
} catch {
  // No data yet: the app fills in everything else on first start.
}
data.settings = { ...(data.settings || {}), launchAtLogin: true };
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(file, JSON.stringify(data, null, 2));
console.log('Start with Windows: on ->', file);
