// Which app is in front? (Windows only; elsewhere every second counts as "Other".)
//
// Runs one long-lived, hidden PowerShell process. Each time we write a line to its
// stdin it answers with "processName<TAB>friendly name" for the foreground window.
// When this app exits, stdin closes and the PowerShell loop ends by itself.

const { spawn } = require('child_process');

const PS_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class MochiForeground {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
}
'@
$friendly = @{}
while ($true) {
  $line = [Console]::In.ReadLine()
  if ($line -eq $null) { break }
  $out = ''
  try {
    $hwnd = [MochiForeground]::GetForegroundWindow()
    [uint32]$procId = 0
    [void][MochiForeground]::GetWindowThreadProcessId($hwnd, [ref]$procId)
    if ($procId -ne 0) {
      $p = Get-Process -Id $procId
      $n = $p.ProcessName
      if ($n -eq 'ApplicationFrameHost') {
        $sb = New-Object System.Text.StringBuilder 256
        [void][MochiForeground]::GetWindowText($hwnd, $sb, 256)
        $out = $n + [char]9 + $sb.ToString()
      } else {
        if (-not $friendly.ContainsKey($n)) {
          $d = $null
          try { $d = $p.MainModule.FileVersionInfo.FileDescription } catch {}
          if (-not $d) { $d = $n }
          $friendly[$n] = $d.Trim()
        }
        $out = $n + [char]9 + $friendly[$n]
      }
    }
  } catch {}
  [Console]::Out.WriteLine($out)
  [Console]::Out.Flush()
}
`;

// Processes that are part of Windows itself rather than "an app you used".
const SYSTEM_NAMES = {
  explorer: 'Desktop & File Explorer',
  LockApp: null,
  SearchHost: 'Windows Search',
  StartMenuExperienceHost: 'Start menu',
  ShellExperienceHost: 'Windows shell',
  Idle: null,
};

class ActiveWindowWatcher {
  constructor() {
    this.current = null; // { process, name }
    this.proc = null;
    this.restarts = 0;
    this.buffer = '';
    this.supported = process.platform === 'win32';
  }

  start() {
    if (!this.supported || this.proc) return;
    const encoded = Buffer.from(PS_SCRIPT, 'utf16le').toString('base64');
    try {
      this.proc = spawn(
        'powershell.exe',
        ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
        { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }
      );
    } catch (err) {
      console.warn('[activeWindow] could not start watcher:', err.message);
      this.supported = false;
      return;
    }
    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', (chunk) => this._onData(chunk));
    this.proc.on('error', () => {});
    this.proc.on('exit', () => {
      this.proc = null;
      if (this.stopped) return;
      // Try a few restarts, then give up quietly (screen time still works, minus app names).
      if (++this.restarts <= 3) setTimeout(() => this.start(), 5000);
      else this.supported = false;
    });
  }

  _onData(chunk) {
    this.buffer += chunk;
    let idx;
    while ((idx = this.buffer.indexOf('\n')) >= 0) {
      const line = this.buffer.slice(0, idx).replace(/\r$/, '');
      this.buffer = this.buffer.slice(idx + 1);
      this.current = parseLine(line);
    }
  }

  /** Ask for a fresh reading; `current` updates a moment later. */
  poll() {
    if (this.proc && this.proc.stdin.writable) {
      try {
        this.proc.stdin.write('\n');
      } catch {
        /* process is restarting */
      }
    }
  }

  /** Friendly name of the app in front, or "Other". */
  appName() {
    if (!this.current) return 'Other';
    return this.current.name || 'Other';
  }

  stop() {
    this.stopped = true;
    if (this.proc) {
      try {
        this.proc.stdin.end();
        this.proc.kill();
      } catch {
        /* already gone */
      }
    }
  }
}

function parseLine(line) {
  if (!line) return null;
  const [processName, friendly] = line.split('\t');
  if (processName in SYSTEM_NAMES) {
    const mapped = SYSTEM_NAMES[processName];
    return mapped ? { process: processName, name: mapped } : null;
  }
  let name = (friendly || processName || '').trim();
  if (processName === 'ApplicationFrameHost') name = name || 'Windows app';
  if (!name) return null;
  // Some apps ship long descriptions; keep the dashboard tidy.
  if (name.length > 40) name = `${name.slice(0, 38)}…`;
  return { process: processName, name };
}

module.exports = { ActiveWindowWatcher, parseLine };
