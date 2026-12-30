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
  opts: { timeout?: number; input?: string; maxBuffer?: number; env?: Record<string, string> } = {}
): Promise<{ stdout: string; stderr: string; code: number | null }> {
  return new Promise((resolve) => {
    const child = execFile(
      file,
      args,
      { timeout: opts.timeout ?? 20000, windowsHide: true, maxBuffer: opts.maxBuffer ?? 8 * 1024 * 1024, env: opts.env ? { ...process.env, ...opts.env } : process.env },
      (err: any, stdout, stderr) => {
        resolve({ stdout: String(stdout || ''), stderr: String(stderr || ''), code: err ? (err.code ?? 1) : 0 });
      }
    );
    if (opts.input !== undefined && child.stdin) {
      child.stdin.end(opts.input);
    }
  });
}

function ps(script: string, opts: { timeout?: number; input?: string; env?: Record<string, string> } = {}) {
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
  calculator: 'calc.exe', calc: 'calc.exe', notepad: 'notepad.exe', paint: 'mspaint.exe',
  'file explorer': 'explorer.exe', explorer: 'explorer.exe', files: 'explorer.exe', 'my computer': 'explorer.exe', 'this pc': 'explorer.exe',
  'task manager': 'taskmgr.exe', taskmgr: 'taskmgr.exe', 'control panel': 'control.exe',
  'device manager': 'devmgmt.msc', 'disk management': 'diskmgmt.msc', 'event viewer': 'eventvwr.msc', services: 'services.msc',
  'resource monitor': 'resmon.exe', 'system information': 'msinfo32.exe', 'character map': 'charmap.exe',
  settings: 'ms-settings:', 'windows settings': 'ms-settings:', wifi: 'ms-settings:network-wifi', 'wi-fi': 'ms-settings:network-wifi',
  bluetooth: 'ms-settings:bluetooth', display: 'ms-settings:display', sound: 'ms-settings:sound', battery: 'ms-settings:batterysaver',
  'windows update': 'ms-settings:windowsupdate', apps: 'ms-settings:appsfeatures', privacy: 'ms-settings:privacy', personalization: 'ms-settings:personalization',
  spotify: 'spotify:', discord: 'discord:', steam: 'steam:', whatsapp: 'whatsapp:', camera: 'microsoft.windows.camera:',
  clock: 'ms-clock:', alarms: 'ms-clock:', calendar: 'outlookcal:', maps: 'bingmaps:', store: 'ms-windows-store:', 'microsoft store': 'ms-windows-store:',
  snipping: 'ms-screenclip:', 'snipping tool': 'ms-screenclip:', teams: 'msteams:', zoom: 'zoommtg:',
  chrome: 'chrome', 'google chrome': 'chrome', edge: 'msedge', 'microsoft edge': 'msedge', firefox: 'firefox', brave: 'brave', opera: 'opera',
  vscode: 'code', 'vs code': 'code', 'visual studio code': 'code',
  word: 'winword', excel: 'excel', powerpoint: 'powerpnt', outlook: 'outlook', onenote: 'onenote',
};
const BUILTIN_EXE = new Set(['calc.exe', 'notepad.exe', 'mspaint.exe', 'explorer.exe', 'taskmgr.exe', 'control.exe', 'devmgmt.msc', 'diskmgmt.msc', 'eventvwr.msc', 'services.msc', 'resmon.exe', 'msinfo32.exe', 'charmap.exe']);
// Shells / admin consoles are never opened by NAME. They go through open_terminal, which asks for approval.
const BLOCKED_APP_NAMES = new Set([
  'cmd', 'cmd.exe', 'command prompt', 'powershell', 'powershell.exe', 'pwsh', 'pwsh.exe', 'terminal', 'windows terminal', 'wt', 'bash', 'wsl', 'wsl.exe',
  'regedit', 'regedit.exe', 'registry editor', 'reg', 'msconfig', 'diskpart', 'format', 'rundll32', 'msiexec',
  'wscript', 'cscript', 'mshta', 'certutil', 'bitsadmin',
]);

function electronShell(): any | null {
  try { if (process.versions.electron) { return require('electron').shell; } } catch {}
  return null;
}
async function startTarget(target: string) { return run('cmd.exe', ['/c', 'start', '', target], { timeout: 8000 }); }

// Finds anything installed: Start Menu apps (incl. Store apps), registered App Paths, PATH programs.
// Names travel in environment variables, never interpolated into script text.
const RESOLVE_SCRIPT = String.raw`
$names = @($env:CYPHER_N, $env:CYPHER_A) | Where-Object { $_ }
$apps = Get-StartApps
foreach ($n in $names) {
  $m = $apps | Where-Object { $_.Name -eq $n } | Select-Object -First 1
  if (-not $m) { $m = $apps | Where-Object { $_.Name -like "$n*" } | Select-Object -First 1 }
  if (-not $m) { $m = $apps | Where-Object { $_.Name -like "*$n*" } | Select-Object -First 1 }
  if ($m) { Start-Process ("shell:AppsFolder\" + $m.AppID); Write-Output $m.Name; exit 0 }
}
foreach ($n in $names) {
  $exe = if ($n -like '*.exe') { $n } else { "$n.exe" }
  foreach ($h in 'HKLM','HKCU') {
    $k = Get-ItemProperty ("{0}:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\{1}" -f $h, $exe) -ErrorAction SilentlyContinue
    if ($k) { Start-Process $k.'(default)'; Write-Output $n; exit 0 }
  }
  $c = Get-Command $n -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($c) { Start-Process $c.Source; Write-Output $n; exit 0 }
}
exit 3
`;

export async function openApp(name: string): Promise<ToolResult> {
  const raw = String(name || '').trim();
  const key = raw.toLowerCase();
  if (!key) return { ok: false, error: 'App name is required.' };
  if (!/^[\w .\-+]{1,60}$/.test(key)) return { ok: false, error: 'That app name contains characters I will not pass to the system.' };
  if (BLOCKED_APP_NAMES.has(key) || BLOCKED_APP_NAMES.has(key.replace(/\.exe$/, ''))) {
    return { ok: false, error: 'Shells and the registry editor are not opened by name. Use open_terminal, which asks for approval.' };
  }
  const alias = APP_MAP[key];
  if (IS_WIN) {
    if (alias && (alias.includes(':') || BUILTIN_EXE.has(alias))) {
      const sh = alias.includes(':') ? electronShell() : null;
      if (sh) { try { await sh.openExternal(alias); return { ok: true, data: { opened: raw } }; } catch {} }
      const r = await startTarget(alias);
      if (r.code === 0) return { ok: true, data: { opened: raw } };
    }
    const r = await ps(RESOLVE_SCRIPT, { timeout: 15000, env: { CYPHER_N: raw, CYPHER_A: alias && !alias.includes(':') ? alias : '' } });
    if (r.code === 0) return { ok: true, data: { opened: r.stdout.trim() || raw } };
    return { ok: false, error: `I could not find an installed app called "${raw}". If it is a website, use open_url; if it is a file or folder, use find_files then open_path.` };
  }
  const r = IS_MAC ? await run('open', ['-a', raw]) : await run('xdg-open', [raw]);
  return r.code === 0 ? { ok: true, data: { opened: raw } } : { ok: false, error: `Could not open ${raw}.` };
}

const SAFE_SCHEMES = new Set([
  'http:', 'https:', 'mailto:', 'tel:', 'sms:', 'spotify:', 'ms-settings:', 'whatsapp:', 'discord:', 'steam:', 'ms-clock:',
  'msteams:', 'zoommtg:', 'outlookcal:', 'bingmaps:', 'ms-screenclip:', 'ms-windows-store:', 'microsoft.windows.camera:',
]);

export async function openUrl(url: string): Promise<ToolResult> {
  let u: URL;
  try { u = new URL(String(url).trim()); } catch { return { ok: false, error: 'That is not a valid link.' }; }
  if (!SAFE_SCHEMES.has(u.protocol)) return { ok: false, error: `Links of type ${u.protocol} are not allowed.` };
  const sh = electronShell();
  if (sh) {
    try { await sh.openExternal(u.toString()); return { ok: true, data: { opened: u.toString() } }; }
    catch (e: any) { return { ok: false, error: e?.message || 'Could not open that link.' }; }
  }
  const r = IS_WIN ? await run('explorer.exe', [u.toString()]) : IS_MAC ? await run('open', [u.toString()]) : await run('xdg-open', [u.toString()]);
  return { ok: IS_WIN ? true : r.code === 0, data: { opened: u.toString() } };
}

const NO_OPEN_EXT = new Set(['.exe', '.bat', '.cmd', '.com', '.scr', '.msi', '.msix', '.appx', '.ps1', '.psm1', '.vbs', '.vbe', '.js', '.jse', '.wsf', '.wsh', '.hta', '.lnk', '.reg', '.dll', '.jar', '.cpl', '.pif', '.gadget']);

export async function openPath(p: string): Promise<ToolResult> {
  let input = String(p || '').trim().replace(/^["']|["']$/g, '');
  if (!input) return { ok: false, error: 'Path is required.' };
  if (input.startsWith('\\\\') || input.startsWith('//')) return { ok: false, error: 'Network paths are not opened.' };
  const home = os.homedir();
  if (input.startsWith('~')) input = path.join(home, input.slice(1));
  if (!path.isAbsolute(input)) input = path.join(home, input);
  const full = path.resolve(input);
  if (!fs.existsSync(full)) return { ok: false, error: 'That path does not exist. Try find_files to locate it.' };
  const st = fs.statSync(full);
  if (st.isFile() && NO_OPEN_EXT.has(path.extname(full).toLowerCase())) return { ok: false, error: 'I do not launch programs or scripts by file path. Use open_app for installed apps.' };
  const sh = electronShell();
  if (sh) { const err = await sh.openPath(full); return err ? { ok: false, error: err } : { ok: true, data: { opened: full } }; }
  if (IS_WIN) {
    const r = await ps('Start-Process -LiteralPath $env:CYPHER_P', { timeout: 8000, env: { CYPHER_P: full } });
    return r.code === 0 ? { ok: true, data: { opened: full } } : { ok: false, error: r.stderr || 'Could not open it.' };
  }
  const r = await run(IS_MAC ? 'open' : 'xdg-open', [full]);
  return r.code === 0 ? { ok: true, data: { opened: full } } : { ok: false, error: 'Could not open it.' };
}

export async function findFiles(query: string, folder?: string): Promise<ToolResult> {
  const tokens = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return { ok: false, error: 'Say what to look for.' };
  let roots = allowedRoots();
  if (folder) { const s = resolveSafePath(folder); if (!s.ok) return { ok: false, error: s.error }; roots = [s.full]; }
  const SKIP = new Set(['node_modules', '.git', 'appdata', '$recycle.bin']);
  const hits: { path: string; type: string; modified: number; size?: number }[] = [];
  const queue = [...roots];
  const deadline = Date.now() + 4000;
  let visited = 0;
  while (queue.length && visited < 40000 && Date.now() < deadline && hits.length < 200) {
    const dir = queue.shift()!;
    let entries: fs.Dirent[] = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      visited++;
      const full = path.join(dir, e.name);
      const lower = e.name.toLowerCase();
      if (e.isDirectory() && !SKIP.has(lower)) queue.push(full);
      if (tokens.every((t) => lower.includes(t))) {
        try { const st = fs.statSync(full); hits.push({ path: full, type: e.isDirectory() ? 'folder' : 'file', modified: st.mtimeMs, size: e.isFile() ? st.size : undefined }); } catch {}
      }
    }
  }
  hits.sort((a, b) => b.modified - a.modified);
  return { ok: true, data: { count: hits.length, results: hits.slice(0, 25).map((h) => ({ ...h, modified: new Date(h.modified).toISOString().slice(0, 10) })), complete: queue.length === 0 } };
}

const TERMINALS: Record<string, string> = { powershell: 'powershell.exe', cmd: 'cmd.exe', terminal: 'wt.exe', regedit: 'regedit.exe' };
export async function openTerminal(kind: string): Promise<ToolResult> {
  if (!IS_WIN) return { ok: false, error: 'Only available on Windows.' };
  const target = TERMINALS[String(kind || '').toLowerCase()];
  if (!target) return { ok: false, error: `Choose one of: ${Object.keys(TERMINALS).join(', ')}` };
  let r = await startTarget(target);
  if (r.code !== 0 && kind === 'terminal') r = await startTarget('powershell.exe');
  return r.code === 0 ? { ok: true, data: { opened: kind } } : { ok: false, error: `Could not open ${kind}.` };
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
