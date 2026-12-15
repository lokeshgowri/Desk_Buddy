// Puts two shortcuts on your desktop:
//   "Desk Buddy"       starts the app (or opens the dashboard if it's already running)
//   "Stop Desk Buddy"  asks the running app to quit, saving today's stats first
//
// Usage:  npm run shortcuts
// Run it again after moving the project folder so the shortcuts point to the new place.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { iconPNG } = require('../src/main/icon');

const root = path.resolve(__dirname, '..');
const electron = path.join(root, 'node_modules', 'electron', 'dist', 'electron.exe');
if (!fs.existsSync(electron)) {
  console.error('Electron is not installed yet. Run "npm install" first.');
  process.exit(1);
}

// An .ico file can hold PNG images directly; use the buddy's face at a few sizes.
function writeIco(file) {
  const sizes = [16, 32, 48, 256];
  const pngs = sizes.map((s) => iconPNG(s));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // icon
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(s >= 256 ? 0 : s, e); // 0 means 256
    header.writeUInt8(s >= 256 ? 0 : s, e + 1);
    header.writeUInt16LE(1, e + 4); // planes
    header.writeUInt16LE(32, e + 6); // bits per pixel
    header.writeUInt32LE(pngs[i].length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += pngs[i].length;
  });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([header, ...pngs]));
}

const icon = path.join(root, 'build', 'desk-buddy.ico');
writeIco(icon);

// Windows shortcuts (.lnk) are made with the WScript.Shell COM object.
// Values go in as environment variables, so paths with spaces need no quoting games.
const script = `
$desktop = [Environment]::GetFolderPath('Desktop')
$shell = New-Object -ComObject WScript.Shell
function New-BuddyShortcut($name, $arguments, $icon, $description) {
  $lnk = $shell.CreateShortcut((Join-Path $desktop "$name.lnk"))
  $lnk.TargetPath = $env:DB_ELECTRON
  $lnk.Arguments = $arguments
  $lnk.WorkingDirectory = $env:DB_ROOT
  $lnk.IconLocation = $icon
  $lnk.Description = $description
  $lnk.Save()
  Write-Output (Join-Path $desktop "$name.lnk")
}
New-BuddyShortcut 'Desk Buddy' ('"' + $env:DB_ROOT + '"') ($env:DB_ICON + ',0') 'Start Desk Buddy (opens the dashboard if it is already running)'
New-BuddyShortcut 'Stop Desk Buddy' ('"' + $env:DB_ROOT + '" --quit') "$env:SystemRoot\\System32\\shell32.dll,27" 'Quit Desk Buddy (saves today''s stats first)'
`;

const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
  env: { ...process.env, DB_ELECTRON: electron, DB_ROOT: root, DB_ICON: icon },
  encoding: 'utf8',
});
console.log('Made:\n' + out.trim());
