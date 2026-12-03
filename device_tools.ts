/**
 * @file device_tools.ts
 * @description Real (not emulated) device tools for the CYPHER agent.
 * Pure Node APIs, so they work inside the packaged Electron app with nothing installed.
 * Windows is the primary target; macOS/Linux have best-effort fallbacks.
 */

import os from 'os';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';

const IS_WIN = process.platform === 'win32';
const IS_MAC = process.platform === 'darwin';

export interface ToolResult {
  ok: boolean;
  data?: any;
  error?: string;
  /** Optional image (data URL) that the agent loop attaches for the model to look at. */
  image?: string;
  /** Optional instruction for the renderer (timers, notifications...). */
  clientAction?: { type: string; [k: string]: any };
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function run(
  file: string,
  args: string[],
  opts: { timeout?: number; input?: string; maxBuffer?: number } = {}
): Promise<{ stdout: string; stderr: string; code: number | null }> {
  return new Promise((resolve) => {
    const child = execFile(
      file,
      args,
      { timeout: opts.timeout ?? 20000, windowsHide: true, maxBuffer: opts.maxBuffer ?? 8 * 1024 * 1024 },
      (err: any, stdout, stderr) => {
        resolve({ stdout: String(stdout || ''), stderr: String(stderr || ''), code: err ? (err.code ?? 1) : 0 });
      }
    );
    if (opts.input !== undefined && child.stdin) {
      child.stdin.end(opts.input);
    }
  });
}

function ps(script: string, opts: { timeout?: number; input?: string } = {}) {
  return run(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
    opts
  );
}

/** Roots the agent may read/write, mirroring CYPHER's original "permitted folders" policy. */
export function allowedRoots(): string[] {
  const home = os.homedir();
  const names = ['Documents', 'Downloads', 'Pictures', 'Music', 'Desktop', 'Videos'];
  const roots: string[] = [];
  for (const n of names) {
    roots.push(path.join(home, n));
    roots.push(path.join(home, 'OneDrive', n));
  }
  return roots.filter((r) => fs.existsSync(r));
}

function resolveSafePath(input: string): { ok: true; full: string } | { ok: false; error: string } {
  if (!input || typeof input !== 'string') return { ok: false, error: 'Path is required.' };
  let p = input.trim().replace(/^["']|["']$/g, '');
  const home = os.homedir();
  // friendly shortcuts: "Documents/foo.txt", "~/Desktop"
  if (p.startsWith('~')) p = path.join(home, p.slice(1));
  if (!path.isAbsolute(p)) p = path.join(home, p);
  const full = path.resolve(p);
  const roots = allowedRoots();
  // realpath guards against symlink/junction escapes when the target exists
  let real = full;
  try {
    if (fs.existsSync(full)) real = fs.realpathSync(full);
  } catch {}
  const inside = roots.some((r) => {
    let rr = r;
    try { rr = fs.realpathSync(r); } catch {}
    const rel = path.relative(rr, real);
    return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  });
  if (!inside) {
    return {
      ok: false,
      error: 'That location is outside the permitted folders (Documents, Downloads, Pictures, Music, Desktop, Videos).',
    };
  }
  return { ok: true, full };
}

/* ------------------------------------------------------------------ */
/* opening things                                                      */
/* ------------------------------------------------------------------ */

const APP_MAP: Record<string, string> = {
  calculator: 'calc.exe',
  calc: 'calc.exe',
  notepad: 'notepad.exe',
  paint: 'mspaint.exe',
  'file explorer': 'explorer.exe',
  explorer: 'explorer.exe',
  files: 'explorer.exe',
  settings: 'ms-settings:',
  spotify: 'spotify:',
  chrome: 'chrome',
  'google chrome': 'chrome',
  edge: 'msedge',
  'microsoft edge': 'msedge',
  firefox: 'firefox',
  vscode: 'code',
  'vs code': 'code',
  'visual studio code': 'code',
  discord: 'discord:',
  steam: 'steam:',
  whatsapp: 'whatsapp:',
  word: 'winword',
  excel: 'excel',
  powerpoint: 'powerpnt',
  outlook: 'outlook',
  camera: 'microsoft.windows.camera:',
  clock: 'ms-clock:',
  calendar: 'outlookcal:',
  maps: 'bingmaps:',
  store: 'ms-windows-store:',
  snipping: 'ms-screenclip:',
  'snipping tool': 'ms-screenclip:',
};

// The original policy: CYPHER never launches shells / admin tools by *name*. (run_powershell is the
// separate, always-confirmed route for that.)
const BLOCKED_APP_NAMES = new Set([
  'cmd', 'cmd.exe', 'powershell', 'powershell.exe', 'pwsh', 'pwsh.exe', 'bash', 'wsl', 'wsl.exe',
  'regedit', 'regedit.exe', 'reg', 'msconfig', 'diskpart', 'format', 'taskmgr', 'rundll32', 'msiexec',
  'wscript', 'cscript', 'mshta', 'certutil', 'bitsadmin',
]);

function electronShell(): any | null {
  try {
    if (process.versions.electron) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('electron').shell;
    }
  } catch {}
  return null;
}

export async function openApp(name: string): Promise<ToolResult> {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return { ok: false, error: 'App name is required.' };
  if (!/^[\w .\-+]{1,60}$/.test(key)) return { ok: false, error: 'That app name contains characters I will not pass to the system.' };
  if (BLOCKED_APP_NAMES.has(key) || BLOCKED_APP_NAMES.has(key.replace(/\.exe$/, ''))) {
    return { ok: false, error: 'Launching shells and admin tools by name is blocked. Use run_powershell, which asks for approval.' };
  }
  const target = APP_MAP[key] || key;
  if (IS_WIN) {
    // `start` resolves App Paths, protocol handlers (spotify:) and Start Menu apps; args are validated above.
    const r = await run('cmd.exe', ['/c', 'start', '', target], { timeout: 8000 });
    if (r.code !== 0) {
      // fall back to a Start-Menu lookup
      const r2 = await ps(
        `$n='${key.replace(/'/g, "''")}'; $a=Get-StartApps | Where-Object { $_.Name -like "*$n*" } | Select-Object -First 1; if($a){ Start-Process "shell:AppsFolder\\$($a.AppID)"; Write-Output $a.Name } else { exit 3 }`,
        { timeout: 12000 }
      );
      if (r2.code !== 0) return { ok: false, error: `I could not find an app called "${name}".` };
      return { ok: true, data: { opened: r2.stdout.trim() || name } };
    }
    return { ok: true, data: { opened: name } };
  }
  if (IS_MAC) {
    const r = await run('open', ['-a', name]);
    return r.code === 0 ? { ok: true, data: { opened: name } } : { ok: false, error: `Could not open ${name}.` };
  }
  const r = await run('xdg-open', [name]);
  return r.code === 0 ? { ok: true, data: { opened: name } } : { ok: false, error: `Could not open ${name}.` };
}

export async function openUrl(url: string): Promise<ToolResult> {
  let u: URL;
  try { u = new URL(url); } catch { return { ok: false, error: 'That is not a valid URL.' }; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return { ok: false, error: 'Only http(s) links can be opened.' };
  const sh = electronShell();
  if (sh) {
    await sh.openExternal(u.toString());
    return { ok: true, data: { opened: u.toString() } };
  }
  const r = IS_WIN ? await run('explorer.exe', [u.toString()]) : IS_MAC ? await run('open', [u.toString()]) : await run('xdg-open', [u.toString()]);
  // explorer.exe returns 1 even on success
  return { ok: IS_WIN ? true : r.code === 0, data: { opened: u.toString() } };
}

/* ------------------------------------------------------------------ */
/* files                                                               */
/* ------------------------------------------------------------------ */

export async function listDirectory(p: string): Promise<ToolResult> {
  const s = resolveSafePath(p);
  if (!s.ok) return { ok: false, error: s.error };
  try {
    const entries = fs.readdirSync(s.full, { withFileTypes: true }).slice(0, 200).map((e) => {
      let size: number | undefined;
      if (e.isFile()) { try { size = fs.statSync(path.join(s.full, e.name)).size; } catch {} }
      return { name: e.name, type: e.isDirectory() ? 'folder' : 'file', size };
    });
    return { ok: true, data: { path: s.full, count: entries.length, entries } };
  } catch (e: any) {
    return { ok: false, error: e.message };
  }
}

export async function readTextFile(p: string): Promise<ToolResult> {
  const s = resolveSafePath(p);
  if (!s.ok) return { ok: false, error: s.error };
  try {
    const st = fs.statSync(s.full);
    if (!st.isFile()) return { ok: false, error: 'That is not a file.' };
    if (st.size > 2 * 1024 * 1024) return { ok: false, error: 'File is larger than 2 MB.' };
    const buf = fs.readFileSync(s.full);
    if (buf.includes(0)) return { ok: false, error: 'That looks like a binary file; I can only read text files.' };
    const text = buf.toString('utf8');
    return { ok: true, data: { path: s.full, truncated: text.length > 60000, content: text.slice(0, 60000) } };
  } catch (e: any) {
    return { ok: false, error: e.message };
  }
}

export async function writeTextFile(p: string, content: string, overwrite = false): Promise<ToolResult> {
  const s = resolveSafePath(p);
  if (!s.ok) return { ok: false, error: s.error };
  try {
    if (fs.existsSync(s.full) && !overwrite) return { ok: false, error: 'File already exists. Ask the user, then retry with overwrite=true.' };
    fs.mkdirSync(path.dirname(s.full), { recursive: true });
    fs.writeFileSync(s.full, String(content ?? ''), 'utf8');
    return { ok: true, data: { path: s.full, bytes: Buffer.byteLength(String(content ?? '')) } };
  } catch (e: any) {
    return { ok: false, error: e.message };
  }
}

/* ------------------------------------------------------------------ */
/* system                                                              */
/* ------------------------------------------------------------------ */

export async function systemInfo(): Promise<ToolResult> {
  const info: any = {
    platform: process.platform,
    os: `${os.type()} ${os.release()}`,
    hostname: os.hostname(),
    user: os.userInfo().username,
    cpu: os.cpus()[0]?.model,
    cores: os.cpus().length,
    memTotalGB: +(os.totalmem() / 1073741824).toFixed(1),
    memFreeGB: +(os.freemem() / 1073741824).toFixed(1),
    uptimeHours: +(os.uptime() / 3600).toFixed(1),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    now: new Date().toString(),
  };
  if (IS_WIN) {
    const b = await ps(
      `$b=Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1; if($b){ "$($b.EstimatedChargeRemaining)|$($b.BatteryStatus)" }`,
      { timeout: 8000 }
    );
    const t = b.stdout.trim();
    if (t) {
      const [pct, status] = t.split('|');
      info.batteryPercent = Number(pct);
      info.batteryCharging = status === '2';
    }
  }
  return { ok: true, data: info };
}

const BLOCKED_PS = [
  /\bformat-volume\b/i, /\bformat\s+[a-z]:/i, /\bdiskpart\b/i, /\bclear-disk\b/i, /\bremove-partition\b/i,
  /\bbcdedit\b/i, /\breg(\.exe)?\s+(delete|add|import)/i, /\bset-itemproperty\b.*\\(hklm|hkcu)/i,
  /\bremove-item\b.*(-recurse|-force).*(c:\\\\?(windows|users)?\\?\s|\\\*)/i,
  /\brm\s+-r/i, /\brd\s+\/s/i, /\bdel\s+\/[sfq]/i, /\bcipher\s+\/w/i, /\bvssadmin\b.*delete/i,
  /\bset-mppreference\b/i, /\bdisable-windowsoptionalfeature\b/i, /\bstop-computer\b/i, /\brestart-computer\b/i,
  /\binvoke-expression\b.*(downloadstring|webclient|iwr|irm)/i, /\b(iex)\b.*(downloadstring|webclient|iwr|irm)/i,
  /\bnet\s+user\b/i, /\bnew-localuser\b/i, /\bamsi\b/i,
];

export function psIsBlocked(command: string): string | null {
  for (const re of BLOCKED_PS) if (re.test(command)) return 'This command matches a blocked destructive or system-altering pattern.';
  return null;
}

export async function runPowerShell(command: string): Promise<ToolResult> {
  if (!IS_WIN) return { ok: false, error: 'run_powershell is only available on Windows.' };
  const blocked = psIsBlocked(command);
  if (blocked) return { ok: false, error: blocked };
  const r = await ps(command, { timeout: 20000 });
  const out = (r.stdout + (r.stderr ? `\n[stderr] ${r.stderr}` : '')).slice(0, 8000);
  return { ok: r.code === 0, data: { exitCode: r.code, output: out } };
}

const MEDIA_KEYS: Record<string, number> = {
  volume_up: 175, volume_down: 174, mute: 173, play_pause: 179, next: 176, previous: 177,
};

export async function mediaControl(action: string, steps = 1): Promise<ToolResult> {
  const code = MEDIA_KEYS[action];
  if (!code) return { ok: false, error: `Unknown media action. Use one of: ${Object.keys(MEDIA_KEYS).join(', ')}` };
  if (!IS_WIN) return { ok: false, error: 'Media keys are only wired up on Windows.' };
  const n = Math.max(1, Math.min(50, Math.round(steps)));
  const r = await ps(`$w=New-Object -ComObject WScript.Shell; 1..${n} | ForEach-Object { $w.SendKeys([char]${code}) }`, { timeout: 8000 });
  return r.code === 0 ? { ok: true, data: { action, steps: n } } : { ok: false, error: r.stderr || 'Failed to send media key.' };
}

export async function getClipboard(): Promise<ToolResult> {
  if (!IS_WIN) return { ok: false, error: 'Clipboard access is only wired up on Windows.' };
  const r = await ps('Get-Clipboard -Raw', { timeout: 6000 });
  return { ok: true, data: { text: r.stdout.slice(0, 20000) } };
}

export async function setClipboard(text: string): Promise<ToolResult> {
  if (!IS_WIN) return { ok: false, error: 'Clipboard access is only wired up on Windows.' };
  const r = await ps('Set-Clipboard -Value ([Console]::In.ReadToEnd())', { timeout: 6000, input: String(text ?? '') });
  return r.code === 0 ? { ok: true, data: { copiedChars: String(text ?? '').length } } : { ok: false, error: r.stderr };
}

export async function screenshot(): Promise<ToolResult> {
  if (!IS_WIN) return { ok: false, error: 'Screen capture is only wired up on Windows.' };
  const tmp = path.join(os.tmpdir(), `cypher_${Date.now()}.png`);
  const script = `
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp=New-Object System.Drawing.Bitmap $b.Width,$b.Height
$g=[System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size)
$max=1600; $scale=[Math]::Min(1,$max/[Math]::Max($b.Width,$b.Height))
$w=[int]($b.Width*$scale); $h=[int]($b.Height*$scale)
$out=New-Object System.Drawing.Bitmap $w,$h
$g2=[System.Drawing.Graphics]::FromImage($out)
$g2.InterpolationMode='HighQualityBicubic'
$g2.DrawImage($bmp,0,0,$w,$h)
$out.Save('${tmp.replace(/\\/g, '\\\\')}',[System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose();$g2.Dispose();$bmp.Dispose();$out.Dispose()`;
  const r = await ps(script, { timeout: 15000 });
  try {
    if (r.code !== 0 || !fs.existsSync(tmp)) return { ok: false, error: r.stderr || 'Screenshot failed.' };
    const b64 = fs.readFileSync(tmp).toString('base64');
    return { ok: true, data: { captured: true }, image: `data:image/png;base64,${b64}` };
  } finally {
    try { fs.unlinkSync(tmp); } catch {}
  }
}

/* ------------------------------------------------------------------ */
/* calculator                                                          */
/* ------------------------------------------------------------------ */

export function calculate(expr: string): ToolResult {
  const cleaned = String(expr || '').replace(/\^/g, '**').replace(/×/g, '*').replace(/÷/g, '/').trim();
  if (!cleaned || cleaned.length > 200 || !/^[0-9+\-*/().,%\s eE*]+$/.test(cleaned)) {
    return { ok: false, error: 'Only plain arithmetic is supported here.' };
  }
  try {
    // eslint-disable-next-line no-new-func
    const v = Function(`"use strict"; return (${cleaned.replace(/,/g, '')});`)();
    if (typeof v !== 'number' || !isFinite(v)) return { ok: false, error: 'Result is not a finite number.' };
    return { ok: true, data: { expression: expr, result: v } };
  } catch {
    return { ok: false, error: 'Could not evaluate that expression.' };
  }
}

/* ------------------------------------------------------------------ */
/* persistent memory (server-side, survives restarts)                  */
/* ------------------------------------------------------------------ */

function memoryFile() {
  const dir = process.env.CYPHER_DATA_DIR || path.join(os.homedir(), '.cypher');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'agent_memory.json');
}

export function loadMemory(): string[] {
  try { return JSON.parse(fs.readFileSync(memoryFile(), 'utf8')).facts || []; } catch { return []; }
}

function saveMemory(facts: string[]) {
  fs.writeFileSync(memoryFile(), JSON.stringify({ facts }, null, 2), 'utf8');
}

export function remember(fact: string): ToolResult {
  const f = String(fact || '').trim().slice(0, 400);
  if (!f) return { ok: false, error: 'Nothing to remember.' };
  const facts = loadMemory();
  if (!facts.includes(f)) facts.push(f);
  saveMemory(facts.slice(-100));
  return { ok: true, data: { stored: f, total: Math.min(facts.length, 100) } };
}

export function forget(match: string): ToolResult {
  const m = String(match || '').toLowerCase().trim();
  if (!m) return { ok: false, error: 'Say what to forget.' };
  const facts = loadMemory();
  const kept = facts.filter((f) => !f.toLowerCase().includes(m));
  saveMemory(kept);
  return { ok: true, data: { removed: facts.length - kept.length } };
}
