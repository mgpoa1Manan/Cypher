# Cypher Notch: how to run it

**Installing it (recommended):** run `Cypher-Setup.exe`. It installs for your user only (no admin), adds Start Menu and
desktop shortcuts, appears in *Settings → Apps*, starts with Windows, lives in the tray, and updates itself.
Windows may show a blue "Windows protected your PC" box because the app is not code-signed: click *More info → Run anyway*.
`Cypher-portable.exe` runs without installing (no auto-update, no startup entry).

**Using it:** First launch: hover the pill at the top of your screen, paste a free
Gemini key (aistudio.google.com/apikey) in the gear panel. Nothing else to install.

| Action | How |
| --- | --- |
| Expand | Hover the pill |
| Talk | 🎙 button or **Ctrl+Shift+Space** |
| Stop everything | **Esc** or ■ |
| Full dashboard | ⤢ button, tray icon, or **Ctrl+Shift+C** |
| Hands-free "Cypher…" | ⚙ settings checkbox |

**Building the exe (once):** either push this folder to GitHub and run *Actions → Build Cypher (Windows)*, or on any PC with
Node installed double-click `BUILD_ME.bat`. Output: `release/Cypher-portable.exe`.

**Developing:** `npm install`, `npm run dev` in one terminal, `npm run electron:dev` in another.

**Releasing an update:** commit your changes, then tag them: `git tag v1.0.1 && git push --tags` (or create a release in the
GitHub web UI). The workflow builds it, and installed copies download it and offer a restart.
Logs live in `%APPDATA%\Cypher\cypher.log` (tray → Show log file).
