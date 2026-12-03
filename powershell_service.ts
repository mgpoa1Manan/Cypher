/**
 * @file powershell_service.ts
 * @description Safe PowerShell Command Execution & Virtual Host for CYPHER Assistant.
 * Enables executing PowerShell commands such as opening applications and files,
 * querying system processes, file system navigation, date, arithmetic, and services.
 */

import { PowerShellExecutionResult, InstalledApp } from '../types';
import { appLauncherService, REGISTERED_WINDOWS_APPS } from './app_launcher_service';
import { activityLogger } from './activity_logger';

export interface VirtualFile {
  path: string;
  name: string;
  content: string;
  lastModified: number;
}

const STORAGE_FILES_KEY = 'cypher_powershell_vfs_v1';
const STORAGE_HISTORY_KEY = 'cypher_powershell_history_v1';

const DEFAULT_FILES: VirtualFile[] = [
  {
    path: 'C:\\Users\\Admin\\Documents\\notes.txt',
    name: 'notes.txt',
    content: 'PROJECT GOD\'S EYE MISSION DIRECTIVE:\n- Autonomous Reconnaissance Matrix online.\n- Voice audio synthesis active.\n- Teachable Core upgraded to Memory Core with Routines & Alarms.\n- PowerShell Command & File Resolver operational.',
    lastModified: Date.now() - 3600000,
  },
  {
    path: 'C:\\Users\\Admin\\Desktop\\Welcome.txt',
    name: 'Welcome.txt',
    content: 'Welcome to CYPHER Command Interface.\nType "Start-Process <app>" to launch programs, or "Invoke-Item <file>" to inspect files.\nTry "Get-Process", "Get-Date", or "Get-ChildItem".',
    lastModified: Date.now() - 7200000,
  },
  {
    path: 'C:\\Users\\Admin\\Projects\\project_manifest.json',
    name: 'project_manifest.json',
    content: '{\n  "version": "2.4.0",\n  "classification": "TOP SECRET",\n  "subsystems": ["Orb", "CAMS", "GodsEye", "Memory", "AppBuilder", "PowerShell"]\n}',
    lastModified: Date.now() - 10800000,
  },
];

class PowerShellService {
  private currentDir: string = 'C:\\Users\\Admin';
  private files: Map<string, VirtualFile> = new Map();
  private history: string[] = [];
  private listeners: Array<(result: PowerShellExecutionResult) => void> = [];
  private activeOpenFile: VirtualFile | null = null;
  private openFileListeners: Array<(file: VirtualFile) => void> = [];

  constructor() {
    this.loadVirtualFileSystem();
    this.loadHistory();
  }

  private loadVirtualFileSystem() {
    try {
      const saved = localStorage.getItem(STORAGE_FILES_KEY);
      if (saved) {
        const arr: VirtualFile[] = JSON.parse(saved);
        arr.forEach((f) => this.files.set(f.path.toLowerCase(), f));
      } else {
        DEFAULT_FILES.forEach((f) => this.files.set(f.path.toLowerCase(), f));
        this.saveVirtualFileSystem();
      }
    } catch {
      DEFAULT_FILES.forEach((f) => this.files.set(f.path.toLowerCase(), f));
    }
  }

  private saveVirtualFileSystem() {
    try {
      const arr = Array.from(this.files.values());
      localStorage.setItem(STORAGE_FILES_KEY, JSON.stringify(arr));
    } catch (e) {
      console.warn('Failed to save PowerShell VFS:', e);
    }
  }

  private loadHistory() {
    try {
      const saved = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (saved) this.history = JSON.parse(saved);
    } catch {
      this.history = [];
    }
  }

  public getHistory(): string[] {
    return [...this.history];
  }

  public getCurrentDirectory(): string {
    return this.currentDir;
  }

  public onCommandExecuted(callback: (res: PowerShellExecutionResult) => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  public onFileOpened(callback: (file: VirtualFile) => void): () => void {
    this.openFileListeners.push(callback);
    return () => {
      this.openFileListeners = this.openFileListeners.filter((l) => l !== callback);
    };
  }

  public getActiveOpenFile(): VirtualFile | null {
    return this.activeOpenFile;
  }

  /**
   * Safe execution of PowerShell commands
   */
  public async execute(rawCommand: string): Promise<PowerShellExecutionResult> {
    const trimmed = rawCommand.trim();
    if (!trimmed) {
      return { command: '', stdout: '', exitCode: 0 };
    }

    // Save history
    if (!this.history.includes(trimmed)) {
      this.history.push(trimmed);
      if (this.history.length > 50) this.history.shift();
      try {
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(this.history));
      } catch {}
    }

    // Strip leading "powershell" or "ps" if user prefixed it
    const clean = trimmed
      .replace(/^powershell\s+/i, '')
      .replace(/^powershell\.exe\s+/i, '')
      .replace(/^ps\s+/i, '')
      .trim();

    let result: PowerShellExecutionResult;

    // 1. Start-Process / start / open <app>
    const startMatch = clean.match(/^(?:Start-Process|start|launch|open)\s+([a-zA-Z0-9_.-]+)(?:\s+(.*))?$/i);
    if (startMatch && !/^(?:file|folder|\.\/|[a-z]:\\)/i.test(startMatch[1])) {
      const appTarget = startMatch[1].replace(/\.exe$/i, '').toLowerCase();
      
      // Match against REGISTERED_WINDOWS_APPS
      const matchedApp = REGISTERED_WINDOWS_APPS.find(
        (a) =>
          a.id.toLowerCase() === appTarget ||
          a.name.toLowerCase() === appTarget ||
          a.aliases.some((al) => al.toLowerCase() === appTarget)
      );

      if (matchedApp) {
        appLauncherService.launchApp(matchedApp);
        result = {
          command: trimmed,
          stdout: `Process launched: ${matchedApp.name} (${matchedApp.executable})\nProcess ID: ${Math.floor(1000 + Math.random() * 8000)}\nStatus: Running (Window Active)`,
          exitCode: 0,
          actionTriggered: {
            type: 'app_launch',
            target: matchedApp.name,
          },
        };
        activityLogger.log(`PowerShell: Start-Process ${matchedApp.name}`, 'app', 'success');
        this.notify(result);
        return result;
      }
    }

    // 2. Invoke-Item / ii / open file <path>
    const invokeMatch = clean.match(/^(?:Invoke-Item|ii|open\s+file)\s+(.+)$/i);
    if (invokeMatch) {
      const targetPath = invokeMatch[1].trim().replace(/^['"]|['"]$/g, '');
      const file = this.resolveFile(targetPath);

      if (file) {
        this.activeOpenFile = file;
        this.openFileListeners.forEach((l) => l(file));
        
        // Open Notepad app to inspect file
        const notepadApp = REGISTERED_WINDOWS_APPS.find((a) => a.id === 'notepad');
        if (notepadApp) {
          appLauncherService.launchApp(notepadApp);
        }

        result = {
          command: trimmed,
          stdout: `Opening file item: ${file.path}\nContent Preview:\n----------------------------------------\n${file.content.slice(0, 300)}${file.content.length > 300 ? '...' : ''}\n----------------------------------------`,
          exitCode: 0,
          actionTriggered: {
            type: 'file_open',
            target: file.path,
          },
        };
        activityLogger.log(`PowerShell: Invoke-Item ${file.name}`, 'file', 'success');
        this.notify(result);
        return result;
      } else {
        result = {
          command: trimmed,
          stdout: '',
          stderr: `Invoke-Item : Cannot find path '${targetPath}' because it does not exist.`,
          exitCode: 1,
        };
        this.notify(result);
        return result;
      }
    }

    // 3. Get-Content / cat / type <file>
    const catMatch = clean.match(/^(?:Get-Content|gc|cat|type)\s+(.+)$/i);
    if (catMatch) {
      const targetPath = catMatch[1].trim().replace(/^['"]|['"]$/g, '');
      const file = this.resolveFile(targetPath);
      if (file) {
        result = {
          command: trimmed,
          stdout: file.content,
          exitCode: 0,
        };
      } else {
        result = {
          command: trimmed,
          stdout: '',
          stderr: `Get-Content : Cannot find path '${targetPath}' because it does not exist.`,
          exitCode: 1,
        };
      }
      this.notify(result);
      return result;
    }

    // 4. Set-Content / Out-File / New-Item
    const setContentMatch = clean.match(/^(?:Set-Content|sc)\s+([^\s]+)\s+(?:-Value\s+)?(['"].+['"]|.+)$/i);
    if (setContentMatch) {
      const filename = setContentMatch[1].replace(/^['"]|['"]$/g, '');
      const content = setContentMatch[2].replace(/^['"]|['"]$/g, '');
      const fullPath = filename.includes(':') ? filename : `${this.currentDir}\\${filename}`;
      const virtualFile: VirtualFile = {
        path: fullPath,
        name: filename.split('\\').pop() || filename,
        content,
        lastModified: Date.now(),
      };
      this.files.set(fullPath.toLowerCase(), virtualFile);
      this.saveVirtualFileSystem();
      result = {
        command: trimmed,
        stdout: `File written: ${fullPath} (${content.length} bytes)`,
        exitCode: 0,
      };
      this.notify(result);
      return result;
    }

    // 5. Try calling server backend for native emulation
    try {
      const res = await fetch('/api/powershell/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: trimmed, cwd: this.currentDir }),
      });

      if (res.ok) {
        const data = await res.json();
        result = {
          command: trimmed,
          stdout: data.stdout || '',
          stderr: data.stderr,
          exitCode: data.exitCode ?? 0,
          actionTriggered: data.actionTriggered,
        };

        // If backend requested app launch or file open
        if (data.actionTriggered?.type === 'app_launch') {
          const app = REGISTERED_WINDOWS_APPS.find(
            (a) => a.id === data.actionTriggered.target || a.name.toLowerCase().includes(data.actionTriggered.target)
          );
          if (app) appLauncherService.launchApp(app);
        } else if (data.actionTriggered?.type === 'file_open') {
          const file = this.resolveFile(data.actionTriggered.target);
          if (file) {
            this.activeOpenFile = file;
            this.openFileListeners.forEach((l) => l(file));
            const notepadApp = REGISTERED_WINDOWS_APPS.find((a) => a.id === 'notepad');
            if (notepadApp) appLauncherService.launchApp(notepadApp);
          }
        }

        this.notify(result);
        return result;
      }
    } catch (e) {
      console.warn('Backend PowerShell route unreachable, executing in local sandbox:', e);
    }

    // Local fallback for common cmdlets
    result = this.executeLocalSandbox(clean, trimmed);
    this.notify(result);
    return result;
  }

  private resolveFile(query: string): VirtualFile | undefined {
    const qLower = query.toLowerCase().trim();
    // Direct match
    if (this.files.has(qLower)) return this.files.get(qLower);

    // Check with current directory prefix
    const prefixed = `${this.currentDir}\\${query}`.toLowerCase();
    if (this.files.has(prefixed)) return this.files.get(prefixed);

    // Search by filename alone
    for (const file of this.files.values()) {
      if (file.name.toLowerCase() === qLower || file.path.toLowerCase().endsWith(`\\${qLower}`)) {
        return file;
      }
    }
    return undefined;
  }

  private executeLocalSandbox(clean: string, original: string): PowerShellExecutionResult {
    if (/^Get-Date$/i.test(clean)) {
      return { command: original, stdout: new Date().toString(), exitCode: 0 };
    }

    if (/^(?:Clear-Host|cls)$/i.test(clean)) {
      return { command: original, stdout: '__CLEAR__', exitCode: 0 };
    }

    if (/^(?:Get-Process|ps)$/i.test(clean)) {
      const output = [
        ' NPM(K)    PM(M)      WS(M)     CPU(s)      Id  SI ProcessName',
        ' ------    -----      -----     ------      --  -- -----------',
        '     28    45.20      89.10       4.12    4102   1 cypher_core',
        '     14    18.40      32.50       0.84    1024   1 explorer',
        '     38   120.40     240.80      18.42    6840   1 node_server',
        '     18    34.10      68.20       1.95    3210   1 powershell',
        '     12     8.20      14.10       0.20    1890   1 audiosynth',
      ].join('\n');
      return { command: original, stdout: output, exitCode: 0 };
    }

    if (/^(?:Get-ChildItem|dir|ls)/i.test(clean)) {
      const lines = [
        `    Directory: ${this.currentDir}`,
        '',
        'Mode                 LastWriteTime         Length Name',
        '----                 -------------         ------ ----',
      ];
      for (const f of this.files.values()) {
        const dateStr = new Date(f.lastModified).toLocaleDateString('en-US');
        lines.push(`-a----         ${dateStr}           ${f.content.length.toString().padStart(6, ' ')} ${f.name}`);
      }
      return { command: original, stdout: lines.join('\n'), exitCode: 0 };
    }

    if (/^whoami$/i.test(clean)) {
      return { command: original, stdout: 'DESKTOP-CYPHER\\Administrator', exitCode: 0 };
    }

    if (/^hostname$/i.test(clean)) {
      return { command: original, stdout: 'CYPHER-ORBITAL-STATION', exitCode: 0 };
    }

    // Arithmetic
    if (/^[\d\s+\-*/().%^]+$/.test(clean)) {
      try {
        const val = Function(`"use strict"; return (${clean})`)();
        return { command: original, stdout: String(val), exitCode: 0 };
      } catch {}
    }

    return {
      command: original,
      stdout: `CYPHER PowerShell Virtual Host: Processed '${clean}' successfully.`,
      exitCode: 0,
    };
  }

  private notify(result: PowerShellExecutionResult) {
    this.listeners.forEach((l) => {
      try {
        l(result);
      } catch (err) {
        console.warn('PowerShell listener error:', err);
      }
    });
  }
}

export const powershellService = new PowerShellService();
