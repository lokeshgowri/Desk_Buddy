// Background removal for "My own picture", using tools/cutout.py (rembg).
// The Python venv lives at a short path (%USERPROFILE%\.desk-buddy\venv)
// because onnxruntime's DLLs fail to load from very long folder paths.
// Optional: if the venv isn't there, the app simply uses pictures as they are.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const PYTHON = path.join(os.homedir(), '.desk-buddy', 'venv', 'Scripts', 'python.exe');
const SCRIPT = path.join(ROOT, 'tools', 'cutout.py');

function available() {
  return fs.existsSync(PYTHON) && fs.existsSync(SCRIPT);
}

function run(src, dest) {
  return new Promise((resolve, reject) => {
    execFile(PYTHON, [SCRIPT, src, dest], { windowsHide: true, timeout: 5 * 60 * 1000 },
      (err, _stdout, stderr) => {
        if (err) reject(new Error(stderr.trim().split('\n').pop() || err.message));
        else resolve(dest);
      });
  });
}

module.exports = { available, run };
