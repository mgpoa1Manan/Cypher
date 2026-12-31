/**
 * CYPHER desktop shell: notch window + console window + embedded server.
 * Nothing needs to be installed on the user's machine: the Express server runs inside this process.
 */
const { app, BrowserWindow, ipcMain, globalShortcut, shell, Tray, Menu, screen, safeStorage, nativeImage, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const net = require('net');
const http = require('http');
const crypto = require('crypto');

const PREFERRED_PORT = 47831; // fixed so localStorage (settings/memory) survives restarts
const os = require('os');
const DEV_URL = process.env.ELECTRON_START_URL || '';

const TOKEN = crypto.randomBytes(24).toString('hex');
let port = PREFERRED_PORT;
app.setName('Cypher');
if (process.platform === 'win32') app.setAppUserModelId('com.cypher.assistant'); // taskbar grouping + proper notifications

let win = null;          // the one Cypher window: morphs between notch / peek / window
let consoleWin = null;
let tray = null;
let mode = 'notch';      // 'notch' (tiny pill) | 'peek' (hover-expanded) | 'window' (own window)
let anim = null;
let prefs = {};

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}
app.on('second-instance', () => summon(false));

/* ---------- logging + crash safety ---------- */
function log(...a) {
  try {
    const f = path.join(app.getPath('userData'), 'cypher.log');
    try { if (fs.statSync(f).size > 1_000_000) fs.renameSync(f, f + '.old'); } catch {}
    fs.appendFileSync(f, `[${new Date().toISOString()}] ${a.map((x) => (x && x.stack) || String(x)).join(' ')}\n`);
  } catch {}
}
process.on('uncaughtException', (e) => log('uncaughtException', e));
process.on('unhandledRejection', (e) => log('unhandledRejection', e));

/* ---------- api key storage (encrypted with Windows DPAPI when available) ---------- */
const userData = () => app.getPath('userData');
const keyFile = () => path.join(userData(), 'gemini.key');
const prefsFile = () => path.join(userData(), 'prefs.json');

function loadKey() {
  try {
    const buf = fs.readFileSync(keyFile());
    if (safeStorage.isEncryptionAvailable()) return safeStorage.decryptString(buf);
    return buf.toString('utf8');
  } catch { return ''; }
}
function saveKey(key) {
  const k = String(key || '').trim();
  if (!k) { try { fs.unlinkSync(keyFile()); } catch {} process.env.GEMINI_API_KEY = ''; return; }
  const data = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(k) : Buffer.from(k, 'utf8');
  fs.writeFileSync(keyFile(), data, { mode: 0o600 });
  process.env.GEMINI_API_KEY = k;
}
function loadPrefs() { try { return JSON.parse(fs.readFileSync(prefsFile(), 'utf8')); } catch { return {}; } }
function savePrefs(p) { try { fs.writeFileSync(prefsFile(), JSON.stringify(p)); } catch {} }

/* ---------- embedded server ---------- */
function isFree(p) {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.once('error', () => resolve(false));
    s.once('listening', () => s.close(() => resolve(true)));
    s.listen(p, '127.0.0.1');
  });
}
async function pickPort() {
  if (await isFree(PREFERRED_PORT)) return PREFERRED_PORT;
  return new Promise((resolve) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}
function waitForServer(p, ms = 20000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const req = http.get({ host: '127.0.0.1', port: p, path: '/api/health', timeout: 1500 }, (res) => { res.resume(); resolve(); });
      req.on('error', () => (Date.now() - start > ms ? reject(new Error('Server did not start')) : setTimeout(tick, 250)));
      req.on('timeout', () => req.destroy());
    };
    tick();
  });
}
async function startEmbeddedServer() {
  if (DEV_URL) { port = Number(new URL(DEV_URL).port) || 3000; return; } // dev: `npm run dev` runs the server
  port = await pickPort();
  process.env.PORT = String(port);
  process.env.CYPHER_HOST = '127.0.0.1';
  process.env.CYPHER_TOKEN = TOKEN;
  process.env.CYPHER_DATA_DIR = userData();
  process.env.CYPHER_DIST = path.join(__dirname, '..', 'dist');
  process.env.NODE_ENV = 'production';
  const key = loadKey();
  if (key) process.env.GEMINI_API_KEY = key;
  require(path.join(__dirname, '..', 'dist', 'server.cjs'));
  await waitForServer(port);
}
const baseUrl = () => (DEV_URL ? DEV_URL.replace(/\/$/, '') : `http://127.0.0.1:${port}`);

/* ---------- glass (Windows 11 acrylic) ---------- */
// Acrylic needs Windows 11 22H2+ (build 22621). Older Windows falls back to a dark translucent CSS look.
const WIN_BUILD = Number((os.release().split('.')[2]) || 0);
const MATERIAL = false; // pure-black design: no see-through material
const glassOpts = () => (MATERIAL ? { backgroundMaterial: 'acrylic', transparent: false } : { transparent: true });

/* ---------- permissions: only our own origin may use mic/camera ---------- */
function lockDownSession(ses) {
  const ours = (url) => { try { const u = new URL(url); return (u.hostname === '127.0.0.1' || u.hostname === 'localhost'); } catch { return false; } };
  ses.setPermissionRequestHandler((wc, permission, cb) => cb(['media', 'notifications', 'geolocation', 'fullscreen'].includes(permission) && ours(wc.getURL())));
  ses.setPermissionCheckHandler((wc, permission, origin) => ['media', 'notifications', 'geolocation', 'fullscreen'].includes(permission) && ours(origin || ''));
}

/* ---------- geometry: everything is relative to the screen, so 1080p@150% and 4K@250% both work ---------- */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function targetBounds(m) {
  const d = screen.getPrimaryDisplay();
  const wa = d.workArea, b = d.bounds;
  // Physical size: assumes a 14" 16:9 panel (31 cm wide), which is the X1 Yoga. DIPs per centimetre:
  const dipPerCm = b.width / 31;
  if (m === 'notch') {
    const cm = clamp(Number(prefs.notchCm) || 1.5, 1, 6);
    const w = Math.round(clamp(cm * dipPerCm, 44, 420)), h = Math.round(clamp(0.6 * dipPerCm, 20, 40));
    return { x: Math.round(b.x + (b.width - w) / 2), y: b.y, width: w, height: h }; // flush with the top edge, like part of the bezel
  }
  if (m === 'peek') {
    const w = Math.round(clamp(wa.width * 0.40, 460, 620)), h = Math.round(clamp(wa.height * 0.7, 380, 560));
    return { x: Math.round(b.x + (b.width - w) / 2), y: b.y, width: w, height: h };
  }
  // window: remembered position/size, kept on-screen
  const sb = prefs.windowBounds;
  const w = Math.round(clamp(sb?.width || wa.width * 0.32, 380, wa.width));
  const h = Math.round(clamp(sb?.height || wa.height * 0.8, 440, wa.height));
  const x = clamp(sb?.x ?? wa.x + wa.width - w - 16, wa.x, wa.x + wa.width - w);
  const y = clamp(sb?.y ?? wa.y + Math.round((wa.height - h) / 2), wa.y, wa.y + wa.height - h);
  return { x, y, width: w, height: h };
}

function animateTo(to, ms = 220) {
  if (!win || win.isDestroyed()) return;
  if (anim) clearInterval(anim);
  const from = win.getBounds();
  const t0 = Date.now();
  anim = setInterval(() => {
    if (!win || win.isDestroyed()) { clearInterval(anim); anim = null; return; }
    const p = Math.min(1, (Date.now() - t0) / ms);
    const e = 1 - Math.pow(1 - p, 3);
    const lerp = (a, b) => Math.round(a + (b - a) * e);
    win.setBounds({ x: lerp(from.x, to.x), y: lerp(from.y, to.y), width: lerp(from.width, to.width), height: lerp(from.height, to.height) }, false);
    if (p >= 1) { clearInterval(anim); anim = null; win.setBounds(to, false); } // final exact pass (fractional DPI drift)
  }, 8);
}

function saveWindowBounds() {
  if (mode !== 'window' || anim || !win) return;
  prefs.windowBounds = win.getBounds();
  savePrefs(prefs);
}

function setMode(m) {
  if (!win || win.isDestroyed() || m === mode) return;
  if (mode === 'window') saveWindowBounds();
  mode = m;
  win.setMinimumSize(0, 0);
  if (m === 'window') {
    win.setSkipTaskbar(false);
    win.setAlwaysOnTop(!!prefs.windowOnTop, 'floating');
    win.setMovable(true); win.setFocusable(true);
  } else {
    win.setSkipTaskbar(true);
    win.setAlwaysOnTop(true, 'screen-saver');
    win.setResizable(false); win.setMovable(false);
    win.setFocusable(m === 'peek');
    if (m === 'notch') win.blur(); // hand the keyboard back to whatever you were doing
  }
  animateTo(targetBounds(m));
  win.webContents.send('win:mode', m);
  if (m === 'window') { win.show(); win.focus(); }
}

/* ---------- windows ---------- */
function createWindow() {
  win = new BrowserWindow({
    ...targetBounds('notch'),
    ...glassOpts(),
    frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    hasShadow: false, alwaysOnTop: true, skipTaskbar: true, focusable: false, show: false,
    backgroundColor: '#00000000', title: 'Cypher', icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },
  });
  win.setMinimumSize(0, 0);
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadURL(`${baseUrl()}/#/notch`);
  win.once('ready-to-show', () => win.showInactive());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  let t = null;
  const later = () => { clearTimeout(t); t = setTimeout(saveWindowBounds, 400); };
  win.on('moved', later); win.on('resized', later);
  win.on('closed', () => { win = null; });
  win.webContents.on('render-process-gone', (_e, d) => { log('renderer gone', d.reason); if (win && !win.isDestroyed()) win.reload(); });
}

function openConsole() {
  if (consoleWin && !consoleWin.isDestroyed()) { consoleWin.show(); consoleWin.focus(); return; }
  consoleWin = new BrowserWindow({
    width: 1440, height: 920, minWidth: 1024, minHeight: 680, title: 'CYPHER Console',
    ...(MATERIAL ? { backgroundMaterial: 'acrylic', backgroundColor: '#00000000' } : { backgroundColor: '#000000' }),
    autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false },
  });
  consoleWin.loadURL(`${baseUrl()}/#/`);
  consoleWin.once('ready-to-show', () => consoleWin.show());
  consoleWin.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  consoleWin.on('closed', () => { consoleWin = null; });
}

// Talk key (default F12, which is the star key on a ThinkPad). Voice starts in place: the window does not open or move.
const TALK_KEYS = ['F12', 'F9', 'F8', 'Insert', 'CommandOrControl+Alt+Space', 'CommandOrControl+Shift+Space'];
let talkKeyOk = true;
function talk() { if (win && !win.isDestroyed()) win.webContents.send('win:summon', { listen: true }); }
function applyTalkKeys() {
  for (const k of TALK_KEYS) { try { globalShortcut.unregister(k); } catch {} }
  const key = TALK_KEYS.includes(prefs.talkKey) ? prefs.talkKey : 'F12';
  try { talkKeyOk = !!globalShortcut.register(key, talk); } catch { talkKeyOk = false; }
}

let argosWin = null;
function openArgos() {
  if (argosWin && !argosWin.isDestroyed()) { argosWin.show(); argosWin.focus(); return; }
  argosWin = new BrowserWindow({
    width: 1500, height: 920, minWidth: 1000, minHeight: 640, title: 'ARGOS', backgroundColor: '#000000', autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false },
  });
  argosWin.loadURL(`${baseUrl()}/#/argos`);
  argosWin.once('ready-to-show', () => argosWin.show());
  argosWin.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  argosWin.on('closed', () => { argosWin = null; });
}

function summon(listen) {
  if (!win) return;
  setMode('window');
  win.webContents.send('win:summon', { listen });
}

/* ---------- auto-update (installed build only; the portable exe cannot replace itself) ---------- */
const isPortable = !!process.env.PORTABLE_EXECUTABLE_FILE;
const canUpdate = () => app.isPackaged && !isPortable;
let updater = null;
function setupUpdater() {
  if (!canUpdate()) return;
  try {
    updater = require('electron-updater').autoUpdater;
    updater.logger = { info: (m) => log('[update]', m), warn: (m) => log('[update]', m), error: (m) => log('[update]', m), debug: () => {} };
    updater.autoDownload = true;
    updater.autoInstallOnAppQuit = true;
    updater.on('update-downloaded', (info) => {
      dialog.showMessageBox({ type: 'info', title: 'Cypher update', message: `Cypher ${info.version} is ready.`, detail: 'Restart now to apply it, or it installs next time you quit.', buttons: ['Restart now', 'Later'], defaultId: 0 })
        .then((r) => { if (r.response === 0) updater.quitAndInstall(); });
    });
    updater.on('error', (e) => log('[update] error', e));
    const check = () => updater.checkForUpdates().catch((e) => log('[update] check failed', e));
    setTimeout(check, 15000);
    setInterval(check, 6 * 60 * 60 * 1000);
  } catch (e) { log('updater unavailable', e); }
}

function buildTray() {
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');
  const img = fs.existsSync(iconPath) ? nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 }) : nativeImage.createEmpty();
  tray = new Tray(img);
  tray.setToolTip('Cypher');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: `Cypher v${app.getVersion()}${isPortable ? ' (portable)' : ''}`, enabled: false },
    { type: 'separator' },
    { label: 'Talk to Cypher', click: talk },
    { label: 'Open window', click: () => summon(false) },
    { label: 'Shrink to notch', click: () => setMode('notch') },
    { label: 'Open full console  (Ctrl+Shift+C)', click: openConsole },
    { label: 'Open ARGOS globe  (Ctrl+Shift+G)', click: openArgos },
    { type: 'separator' },
    ...(canUpdate() ? [{ label: 'Check for updates', click: () => updater && updater.checkForUpdates().then((r) => { if (!r || !r.updateInfo || r.updateInfo.version === app.getVersion()) dialog.showMessageBox({ type: 'info', message: 'Cypher is up to date.', buttons: ['OK'] }); }).catch(() => dialog.showMessageBox({ type: 'info', message: 'Could not check for updates right now.', buttons: ['OK'] })) }] : []),
    { label: 'Show log file', click: () => shell.showItemInFolder(path.join(app.getPath('userData'), 'cypher.log')) },
    { label: 'Start with Windows', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (i) => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { type: 'separator' },
    { label: 'Quit Cypher', click: () => app.quit() },
  ]));
  tray.on('click', () => summon(false));
}

/* ---------- ipc ---------- */
const winOf = (e) => BrowserWindow.fromWebContents(e.sender);
ipcMain.on('window-minimize', (e) => winOf(e)?.minimize());
ipcMain.on('window-maximize', (e) => { const w = winOf(e); if (w) (w.isMaximized() ? w.unmaximize() : w.maximize()); });
ipcMain.on('window-close', (e) => winOf(e)?.close());
ipcMain.handle('is-electron', () => true);
ipcMain.handle('get-system-info', () => ({ platform: process.platform, arch: process.arch, version: process.versions.electron, node: process.versions.node }));
ipcMain.on('cypher:get-token', (e) => { e.returnValue = TOKEN; });
ipcMain.on('cypher:get-glass', (e) => { e.returnValue = MATERIAL; });

ipcMain.handle('win:get-state', () => ({
  mode, talkKey: TALK_KEYS.includes(prefs.talkKey) ? prefs.talkKey : 'F12', talkKeyOk, material: MATERIAL, notchCm: prefs.notchCm ?? 1.5, idleSeconds: prefs.idleSeconds ?? 10, windowOnTop: !!prefs.windowOnTop,
  startup: app.getLoginItemSettings().openAtLogin, firstRun: !loadKey(), version: app.getVersion(),
}));
ipcMain.on('win:set-mode', (e, m) => { if (['notch', 'peek', 'window'].includes(m)) setMode(m); });
ipcMain.on('win:set-pref', (e, k, v) => {
  if (k === 'idleSeconds') prefs.idleSeconds = Number(v);
  else if (k === 'talkKey') { prefs.talkKey = String(v); applyTalkKeys(); }
  else if (k === 'notchCm') { prefs.notchCm = Number(v); if (mode === 'notch' && win) animateTo(targetBounds('notch'), 140); }
  else if (k === 'windowOnTop') { prefs.windowOnTop = !!v; if (mode === 'window' && win) win.setAlwaysOnTop(!!v, 'floating'); }
  else if (k === 'startup') { app.setLoginItemSettings({ openAtLogin: !!v }); return; }
  savePrefs(prefs);
});
ipcMain.on('win:open-console', () => openConsole());
ipcMain.on('win:open-argos', () => openArgos());
ipcMain.on('win:quit', () => app.quit());

ipcMain.handle('key:status', () => ({ configured: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.length > 8 }));
ipcMain.handle('key:set', (e, key) => { saveKey(key); return { configured: !!String(key || '').trim() }; });

/* ---------- lifecycle ---------- */
app.whenReady().then(async () => {
  try {
    await startEmbeddedServer();
  } catch (err) {
    dialog.showErrorBox('Cypher could not start', String(err && err.message ? err.message : err));
    app.quit();
    return;
  }
  prefs = loadPrefs();
  lockDownSession(require('electron').session.defaultSession);
  // First launch of an INSTALLED copy: start with Windows (change in settings or tray any time)
  if (canUpdate() && !prefs.firstRunDone) { app.setLoginItemSettings({ openAtLogin: true }); prefs.firstRunDone = true; savePrefs(prefs); }
  createWindow();
  buildTray();
  setupUpdater();
  applyTalkKeys();
  try { globalShortcut.register('CommandOrControl+Shift+C', openConsole); } catch {}
  try { globalShortcut.register('CommandOrControl+Shift+G', openArgos); } catch {}
  // rotating the Yoga / docking / changing scaling: re-anchor to the new screen geometry
  const reanchor = () => { if (win && !win.isDestroyed()) { if (anim) { clearInterval(anim); anim = null; } win.setBounds(targetBounds(mode), false); } };
  screen.on('display-metrics-changed', reanchor);
  screen.on('display-added', reanchor);
  screen.on('display-removed', reanchor);
});

app.on('will-quit', () => globalShortcut.unregisterAll());
// Closing the console must not quit: Cypher lives in the notch and tray.
app.on('window-all-closed', () => { if (!win) app.quit(); });
