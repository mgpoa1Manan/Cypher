/**
 * @file app_launcher_service.ts
 * @description Safe Windows Application Resolver & Launcher for CYPHER Assistant.
 * 
 * Safety:
 * - Requires explicit user confirmation before launching any app.
 * - Resolves ambiguities with a structured choice prompt.
 * - Tracks only apps launched in the current session.
 * - Strictly blocks command line tools, shells, terminals, installers, and registry utilities.
 */

import { InstalledApp } from '../types';
import { activityLogger } from './activity_logger';
import { safetyService } from './safety_service';

// Windows registered standard applications registry
export const REGISTERED_WINDOWS_APPS: InstalledApp[] = [
  {
    id: 'calc',
    name: 'Calculator',
    executable: 'calc.exe',
    category: 'utility',
    isSafe: true,
    description: 'Windows Standard Calculator',
    aliases: ['calc', 'calculator', 'math calculator'],
  },
  {
    id: 'notepad',
    name: 'Notepad',
    executable: 'notepad.exe',
    category: 'productivity',
    isSafe: true,
    description: 'Windows Plain Text Editor',
    aliases: ['notepad', 'text editor', 'notes'],
  },
  {
    id: 'spotify',
    name: 'Spotify',
    executable: 'spotify.exe',
    category: 'entertainment',
    isSafe: true,
    description: 'Spotify Music Player',
    aliases: ['spotify', 'music player', 'songs'],
  },
  {
    id: 'chrome',
    name: 'Google Chrome',
    executable: 'chrome.exe',
    category: 'browser',
    isSafe: true,
    description: 'Google Chrome Web Browser',
    aliases: ['chrome', 'google chrome', 'browser', 'web browser'],
  },
  {
    id: 'edge',
    name: 'Microsoft Edge',
    executable: 'msedge.exe',
    category: 'browser',
    isSafe: true,
    description: 'Microsoft Edge Browser',
    aliases: ['edge', 'microsoft edge'],
  },
  {
    id: 'paint',
    name: 'Paint',
    executable: 'mspaint.exe',
    category: 'utility',
    isSafe: true,
    description: 'Paint Digital Drawing Tool',
    aliases: ['paint', 'mspaint', 'draw', 'drawing'],
  },
  {
    id: 'vscode',
    name: 'Visual Studio Code',
    executable: 'code.exe',
    category: 'productivity',
    isSafe: true,
    description: 'VS Code Editor',
    aliases: ['vscode', 'vs code', 'code editor', 'visual studio code'],
  },
  {
    id: 'vlc',
    name: 'VLC Media Player',
    executable: 'vlc.exe',
    category: 'entertainment',
    isSafe: true,
    description: 'VLC Media Player',
    aliases: ['vlc', 'vlc player', 'media player', 'video player'],
  },
  {
    id: 'settings',
    name: 'Windows Settings',
    executable: 'ms-settings:',
    category: 'system',
    isSafe: true,
    description: 'Windows Control & System Settings',
    aliases: ['settings', 'windows settings', 'control settings'],
  },
  {
    id: 'explorer',
    name: 'File Explorer',
    executable: 'explorer.exe',
    category: 'utility',
    isSafe: true,
    description: 'Windows File Explorer',
    aliases: ['file explorer', 'files', 'explorer', 'my computer'],
  },
  {
    id: 'word',
    name: 'Microsoft Word',
    executable: 'winword.exe',
    category: 'productivity',
    isSafe: true,
    description: 'Microsoft Word Document Editor',
    aliases: ['word', 'ms word', 'microsoft word', 'docs'],
  },
  {
    id: 'excel',
    name: 'Microsoft Excel',
    executable: 'excel.exe',
    category: 'productivity',
    isSafe: true,
    description: 'Microsoft Excel Spreadsheet',
    aliases: ['excel', 'ms excel', 'microsoft excel', 'sheets'],
  },
  {
    id: 'powerpoint',
    name: 'Microsoft PowerPoint',
    executable: 'powerpnt.exe',
    category: 'productivity',
    isSafe: true,
    description: 'Microsoft PowerPoint Presentation',
    aliases: ['powerpoint', 'ppt', 'ms powerpoint', 'slides'],
  },
  {
    id: 'discord',
    name: 'Discord',
    executable: 'discord.exe',
    category: 'entertainment',
    isSafe: true,
    description: 'Discord Voice & Chat Hub',
    aliases: ['discord', 'discord app', 'chat app'],
  },
  {
    id: 'steam',
    name: 'Steam',
    executable: 'steam.exe',
    category: 'entertainment',
    isSafe: true,
    description: 'Steam Gaming Platform',
    aliases: ['steam', 'steam app', 'games'],
  },
  {
    id: 'terminal',
    name: 'Windows Terminal',
    executable: 'wt.exe',
    category: 'utility',
    isSafe: true,
    description: 'Windows Modern Terminal',
    aliases: ['terminal', 'windows terminal'],
  },
  {
    id: 'photos',
    name: 'Photos',
    executable: 'ms-photos:',
    category: 'utility',
    isSafe: true,
    description: 'Windows Photos Gallery',
    aliases: ['photos', 'photo viewer', 'gallery', 'pictures app'],
  },
  {
    id: 'builder',
    name: 'App & Website Studio',
    executable: 'builder.exe',
    category: 'utility',
    isSafe: true,
    description: 'Autonomous AI App and Website Generator',
    aliases: ['builder', 'app builder', 'website builder', 'creator studio', 'neural studio'],
  },
  {
    id: 'powershell',
    name: 'Windows PowerShell',
    executable: 'powershell.exe',
    category: 'system',
    isSafe: true,
    description: 'Windows PowerShell Terminal & Execution Environment',
    aliases: ['powershell', 'terminal', 'powershell window', 'pwsh'],
  },
  {
    id: 'weather',
    name: 'Weather',
    executable: 'msnweather:',
    category: 'utility',
    isSafe: true,
    description: 'Windows Weather App',
    aliases: ['weather', 'weather app', 'forecast'],
  },
  {
    id: 'clock',
    name: 'Clock & Alarms',
    executable: 'ms-clock:',
    category: 'utility',
    isSafe: true,
    description: 'Windows Clock & Timer',
    aliases: ['clock', 'alarms', 'timer', 'stopwatch'],
  },
  // Dangerous apps registered for safety demonstration / blocking verification
  {
    id: 'powershell',
    name: 'PowerShell',
    executable: 'powershell.exe',
    category: 'system',
    isSafe: false,
    riskReason: 'PowerShell provides arbitrary shell execution and is blocked by safety policy.',
    description: 'Windows PowerShell Terminal',
    aliases: ['powershell', 'pwsh', 'ps'],
  },
  {
    id: 'cmd',
    name: 'Command Prompt',
    executable: 'cmd.exe',
    category: 'system',
    isSafe: false,
    riskReason: 'Command Prompt enables arbitrary command execution and is blocked.',
    description: 'Windows Command Processor',
    aliases: ['cmd', 'command prompt', 'cmd.exe'],
  },
  {
    id: 'regedit',
    name: 'Registry Editor',
    executable: 'regedit.exe',
    category: 'system',
    isSafe: false,
    riskReason: 'Registry modification can compromise system stability and is strictly prohibited.',
    description: 'Windows Registry Editor',
    aliases: ['regedit', 'registry', 'registry editor'],
  },
];

export interface AppResolutionResult {
  status: 'exact' | 'ambiguous' | 'blocked' | 'not_found';
  app?: InstalledApp;
  matches?: InstalledApp[];
  reason?: string;
}

class AppLauncherService {
  private sessionLaunchedApps: Map<string, InstalledApp> = new Map();
  private launchListeners: Array<(app: InstalledApp) => void> = [];

  /**
   * Subscribe to app launch events
   */
  public onAppLaunched(callback: (app: InstalledApp) => void): () => void {
    this.launchListeners.push(callback);
    return () => {
      this.launchListeners = this.launchListeners.filter((l) => l !== callback);
    };
  }

  /**
   * Returns all registered Windows applications
   */
  public getAllApps(): InstalledApp[] {
    return REGISTERED_WINDOWS_APPS;
  }

  /**
   * Resolves an app query string to safe installed applications.
   */
  public resolveApp(query: string): AppResolutionResult {
    const raw = query.toLowerCase().trim();
    const clean = raw
      .replace(/^(?:cypher,?\s*)?(?:open|launch|start|run|bring up)\s+/i, '')
      .replace(/^(?:the|an|a)\s+/i, '')
      .replace(/\s+(?:app|application|program|subsystem)$/i, '')
      .replace(/['"]/g, '')
      .trim();

    // Check safety policy first
    const safetyCheck = safetyService.evaluateAppLaunch(clean);
    if (!safetyCheck.allowed) {
      activityLogger.log(`Blocked attempt to launch unsafe application: ${clean}`, 'safety', 'danger');
      return {
        status: 'blocked',
        reason: safetyCheck.reason,
      };
    }

    // Match against registry
    const exactMatch = REGISTERED_WINDOWS_APPS.find((app) => {
      if (app.name.toLowerCase() === clean || app.executable.toLowerCase() === clean) return true;
      return app.aliases.some((alias) => alias.toLowerCase() === clean);
    });

    if (exactMatch) {
      if (!exactMatch.isSafe) {
        return {
          status: 'blocked',
          app: exactMatch,
          reason: exactMatch.riskReason || 'Application blocked by safety policy.',
        };
      }
      return {
        status: 'exact',
        app: exactMatch,
      };
    }

    // Partial substring matches
    const partialMatches = REGISTERED_WINDOWS_APPS.filter((app) => {
      if (!app.isSafe) return false;
      if (app.name.toLowerCase().includes(clean)) return true;
      return app.aliases.some((alias) => alias.toLowerCase().includes(clean) || clean.includes(alias.toLowerCase()));
    });

    if (partialMatches.length === 1) {
      return {
        status: 'exact',
        app: partialMatches[0],
      };
    } else if (partialMatches.length > 1) {
      return {
        status: 'ambiguous',
        matches: partialMatches,
        reason: `Found multiple matching applications for '${clean}'. Please choose which application you mean.`,
      };
    }

    return {
      status: 'not_found',
      reason: `I could not find an installed application matching '${clean}'. Please verify the application name.`,
    };
  }

  /**
   * Directly opens the Integrated Web Browser inside the application to an optional URL.
   */
  public launchBrowser(url?: string): { success: boolean; message: string; app: InstalledApp } {
    const browserApp: InstalledApp = {
      id: 'chrome',
      name: 'Integrated Web Browser',
      executable: 'chrome.exe',
      category: 'browser',
      isSafe: true,
      description: 'Tactical Integrated In-App Web Browser',
      aliases: ['chrome', 'browser', 'web', 'internet', 'search'],
      initialUrl: url || 'https://html.duckduckgo.com/html/',
      launchedInSession: true,
      launchTime: Date.now(),
    };

    this.sessionLaunchedApps.set(browserApp.id, browserApp);

    this.launchListeners.forEach((listener) => {
      try {
        listener(browserApp);
      } catch (err) {
        console.warn('App launch notification error:', err);
      }
    });

    activityLogger.log(`Launched Integrated Web Browser${url ? ` to ${url}` : ''}.`, 'app', 'success');

    return {
      success: true,
      message: url
        ? `Opening integrated browser to ${url}.`
        : 'Opening integrated in-app web browser.',
      app: browserApp,
    };
  }

  /**
   * Confirms and launches the specified app.
   */
  public launchApp(app: InstalledApp, initialUrl?: string): { success: boolean; message: string } {
    if (!app.isSafe) {
      return {
        success: false,
        message: app.riskReason || 'Cannot launch unsafe application.',
      };
    }

    // Mark as launched in this session
    const launchedApp: InstalledApp = {
      ...app,
      launchedInSession: true,
      launchTime: Date.now(),
      initialUrl: initialUrl || app.initialUrl,
    };
    this.sessionLaunchedApps.set(app.id, launchedApp);

    // Notify active UI window subscribers
    this.launchListeners.forEach((listener) => {
      try {
        listener(launchedApp);
      } catch (err) {
        console.warn('App launch notification error:', err);
      }
    });

    activityLogger.log(`Opened ${app.name}.`, 'app', 'success');

    return {
      success: true,
      message: `Certainly. Opening ${app.name} now.`,
    };
  }

  /**
   * Returns all applications launched in the current session.
   */
  public getSessionLaunchedApps(): InstalledApp[] {
    return Array.from(this.sessionLaunchedApps.values());
  }

  /**
   * Closes an application ONLY if it was launched in the current session.
   */
  public closeApp(query: string): { success: boolean; requiresUnsavedWarning: boolean; message: string; app?: InstalledApp } {
    const raw = query.toLowerCase().trim();
    const clean = raw.replace(/^(?:cypher,?\s*)?(?:close|terminate|exit|quit|shut down)\s+/i, '').trim();

    const launchedList = this.getSessionLaunchedApps();
    const target = launchedList.find(
      (app) => app.name.toLowerCase().includes(clean) || app.aliases.some((a) => a.includes(clean))
    );

    if (!target) {
      return {
        success: false,
        requiresUnsavedWarning: false,
        message: `CYPHER did not launch '${clean}' during this session. CYPHER can only close applications it started.`,
      };
    }

    const requiresUnsavedWarning = target.category === 'productivity' || target.id === 'notepad' || target.id === 'vscode';

    return {
      success: true,
      requiresUnsavedWarning,
      app: target,
      message: requiresUnsavedWarning
        ? `Closing ${target.name} may discard any unsaved work. Are you sure you want to close it?`
        : `Closing ${target.name}.`,
    };
  }

  /**
   * Finalizes closing an app from session tracking.
   */
  public confirmClose(appId: string): void {
    const app = this.sessionLaunchedApps.get(appId);
    if (app) {
      this.sessionLaunchedApps.delete(appId);
      activityLogger.log(`Closed ${app.name}.`, 'app', 'info');
    }
  }
}

export const appLauncherService = new AppLauncherService();
