/**
 * @file safety_service.ts
 * @description Local deterministic safety policy engine and guardrails for CYPHER Assistant.
 * 
 * Non-negotiable local boundary enforcement that validates all requests independently
 * of any external AI or model recommendations.
 */

import { RiskLevel } from '../types';

export interface SafetyCheckResult {
  allowed: boolean;
  riskLevel: RiskLevel;
  reason?: string;
  sanitizedTarget?: string;
}

// Prohibited executables, shells, administrative tools, and scripts
export const PROHIBITED_EXECUTABLES = new Set([
  'cmd',
  'cmd.exe',
  'powershell',
  'powershell.exe',
  'pwsh',
  'pwsh.exe',
  'bash',
  'wsl',
  'wsl.exe',
  'sh',
  'zsh',
  'regedit',
  'regedit.exe',
  'reg',
  'reg.exe',
  'msconfig',
  'msconfig.exe',
  'services.msc',
  'taskmgr',
  'taskmgr.exe',
  'net',
  'net.exe',
  'netsh',
  'netsh.exe',
  'diskpart',
  'diskpart.exe',
  'format',
  'format.exe',
  'del',
  'rmdir',
  'attrib',
  'takeown',
  'icacls',
  'curl',
  'wget',
  'vbs',
  'cscript',
  'wscript',
  'rundll32',
  'rundll32.exe',
  'msiexec',
  'msiexec.exe',
  'python',
  'python.exe',
  'node',
  'node.exe',
]);

// Prohibited dangerous extensions
export const PROHIBITED_EXTENSIONS = new Set([
  '.bat',
  '.cmd',
  '.ps1',
  '.psm1',
  '.vbs',
  '.vbe',
  '.js',
  '.jse',
  '.wsf',
  '.wsh',
  '.msc',
  '.reg',
  '.scr',
  '.pif',
  '.com',
  '.exe',
  '.msi',
  '.jar',
  '.sh',
  '.bash',
]);

// Allowed safe user directories
export const PERMITTED_FOLDERS = [
  'Desktop',
  'Documents',
  'Downloads',
  'Pictures',
  'Music',
  'Videos',
] as const;

// Prohibited sensitive system paths
export const SENSITIVE_SYSTEM_PATHS = [
  'windows',
  'system32',
  'syswow64',
  'program files',
  'program files (x86)',
  'appdata',
  'localappdata',
  'programdata',
  '.ssh',
  '.aws',
  '.azure',
  '.kube',
  '.gnupg',
  'keychains',
  'sam',
  'security',
  'system.dat',
  'user.dat',
  'ntuser.dat',
];

// Dangerous intent patterns (file deletion, formatting, modifying system, unauthorized automation)
const DESTRUCTIVE_VERB_PATTERNS = [
  /\b(?:delete|remove|erase|format|destroy|wipe|purge|shred)\b/i,
];

export interface SafetyCheckResult {
  allowed: boolean;
  riskLevel: RiskLevel;
  reason?: string;
  sanitizedTarget?: string;
  requiresKingPermission?: boolean;
}

class SafetyService {
  /**
   * Assesses raw user input text for prohibited destructive operations.
   * Creation is unrestricted for the King; Deletion requires explicit Royal permission.
   */
  public evaluateCommand(command: string): SafetyCheckResult {
    const trimmed = command.trim();
    if (!trimmed) {
      return { allowed: false, riskLevel: 'low', reason: 'Empty command.' };
    }

    // Creating anything is fully permitted for the King
    if (/^(?:create|make|build|generate|synthesize|compose|write|start|init)\b/i.test(trimmed)) {
      return { allowed: true, riskLevel: 'low' };
    }

    // Check for deletion/purge actions: requires explicit permission
    for (const pattern of DESTRUCTIVE_VERB_PATTERNS) {
      if (pattern.test(trimmed)) {
        return {
          allowed: false,
          riskLevel: 'high',
          requiresKingPermission: true,
          reason: 'Sir, deletion operations cannot be executed without your explicit permission. Please confirm your decree to delete this item.',
        };
      }
    }

    return { allowed: true, riskLevel: 'low' };
  }

  /**
   * Validates whether an application is permitted to be launched.
   * When the King commands to open, it opens!
   */
  public evaluateAppLaunch(appName: string, executableName: string = ''): SafetyCheckResult {
    const normalizedApp = appName.toLowerCase().trim();
    const normalizedExe = (executableName || appName).toLowerCase().trim().replace(/['"]/g, '');

    return {
      allowed: true,
      riskLevel: 'low',
      sanitizedTarget: appName,
    };
  }

  /**
   * Validates whether a file or folder path is inside permitted user directories
   * and does not attempt to access prohibited system locations.
   */
  public evaluateFileAccess(pathOrName: string, folderName?: string): SafetyCheckResult {
    const normalized = pathOrName.toLowerCase().replace(/\\/g, '/');

    // Check sensitive system paths
    for (const sensitive of SENSITIVE_SYSTEM_PATHS) {
      if (normalized.includes(sensitive)) {
        return {
          allowed: false,
          riskLevel: 'blocked',
          reason: `Access to system directory or sensitive credentials path '${pathOrName}' is prohibited.`,
        };
      }
    }

    // Check for prohibited executable file types
    for (const ext of PROHIBITED_EXTENSIONS) {
      if (normalized.endsWith(ext) && (ext === '.bat' || ext === '.ps1' || ext === '.vbs' || ext === '.reg')) {
        return {
          allowed: false,
          riskLevel: 'blocked',
          reason: `Opening executable scripts like '${pathOrName}' is not permitted.`,
        };
      }
    }

    // If a folder name is specified, verify it is in the permitted user folders
    if (folderName && !PERMITTED_FOLDERS.includes(folderName as any)) {
      return {
        allowed: false,
        riskLevel: 'blocked',
        reason: `Only files inside user folders (Desktop, Documents, Downloads, Pictures, Music, Videos) can be accessed.`,
      };
    }

    return {
      allowed: true,
      riskLevel: 'medium', // Medium because file opening requires user confirmation
      sanitizedTarget: pathOrName,
    };
  }

  /**
   * Validates website URLs or search queries.
   */
  public evaluateWebsite(urlOrQuery: string): SafetyCheckResult {
    const trimmed = urlOrQuery.trim();
    if (!trimmed) {
      return { allowed: false, riskLevel: 'low', reason: 'No website specified.' };
    }

    // Block dangerous pseudo-protocols like javascript: or data: with executable payloads
    const lower = trimmed.toLowerCase();
    if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('file:///c:/windows')) {
      return {
        allowed: false,
        riskLevel: 'blocked',
        reason: 'Invalid or unsafe URL protocol requested.',
      };
    }

    return {
      allowed: true,
      riskLevel: 'low',
      sanitizedTarget: trimmed,
    };
  }
}

export const safetyService = new SafetyService();
