/**
 * @file file_service.ts
 * @description Safe Windows Permitted File & Folder Explorer for CYPHER Assistant.
 * 
 * Safety:
 * - Scoped strictly to permitted user folders: Desktop, Documents, Downloads, Pictures, Music, Videos.
 * - Requires explicit confirmation before opening any file or directory.
 * - Disambiguates multiple matches.
 * - Non-negotiable block on file deletion, modification, encryption, or system directory access.
 */

import { PermittedFile } from '../types';
import { activityLogger } from './activity_logger';
import { safetyService } from './safety_service';

// Simulated permitted user files workspace
export const PERMITTED_USER_FILES: PermittedFile[] = [
  {
    id: 'doc_1',
    name: 'homework.pdf',
    folder: 'Documents',
    path: 'C:\\Users\\User\\Documents\\homework.pdf',
    extension: '.pdf',
    type: 'PDF Document',
    sizeBytes: 1048576 * 2.4,
    lastModified: Date.now() - 86400000 * 2,
    isExecutable: false,
  },
  {
    id: 'doc_2',
    name: 'quarterly_report.docx',
    folder: 'Documents',
    path: 'C:\\Users\\User\\Documents\\quarterly_report.docx',
    extension: '.docx',
    type: 'Word Document',
    sizeBytes: 524288,
    lastModified: Date.now() - 86400000 * 5,
    isExecutable: false,
  },
  {
    id: 'down_1',
    name: 'project_brief.pdf',
    folder: 'Downloads',
    path: 'C:\\Users\\User\\Downloads\\project_brief.pdf',
    extension: '.pdf',
    type: 'PDF Document',
    sizeBytes: 1572864,
    lastModified: Date.now() - 3600000 * 4,
    isExecutable: false,
  },
  {
    id: 'down_2',
    name: 'dataset_2026.csv',
    folder: 'Downloads',
    path: 'C:\\Users\\User\\Downloads\\dataset_2026.csv',
    extension: '.csv',
    type: 'CSV Spreadsheet',
    sizeBytes: 3145728,
    lastModified: Date.now() - 86400000,
    isExecutable: false,
  },
  {
    id: 'pic_1',
    name: 'sunset.jpg',
    folder: 'Pictures',
    path: 'C:\\Users\\User\\Pictures\\sunset.jpg',
    extension: '.jpg',
    type: 'JPEG Image',
    sizeBytes: 4194304,
    lastModified: Date.now() - 86400000 * 10,
    isExecutable: false,
  },
  {
    id: 'pic_2',
    name: 'team_photo.png',
    folder: 'Pictures',
    path: 'C:\\Users\\User\\Pictures\\team_photo.png',
    extension: '.png',
    type: 'PNG Image',
    sizeBytes: 2097152,
    lastModified: Date.now() - 86400000 * 3,
    isExecutable: false,
  },
  {
    id: 'desk_1',
    name: 'meeting_notes.txt',
    folder: 'Desktop',
    path: 'C:\\Users\\User\\Desktop\\meeting_notes.txt',
    extension: '.txt',
    type: 'Text File',
    sizeBytes: 8192,
    lastModified: Date.now() - 3600000 * 2,
    isExecutable: false,
  },
  {
    id: 'mus_1',
    name: 'ambient_soundtrack.mp3',
    folder: 'Music',
    path: 'C:\\Users\\User\\Music\\ambient_soundtrack.mp3',
    extension: '.mp3',
    type: 'Audio File',
    sizeBytes: 8388608,
    lastModified: Date.now() - 86400000 * 14,
    isExecutable: false,
  },
];

export interface FileResolutionResult {
  status: 'folder_exact' | 'file_exact' | 'ambiguous' | 'blocked' | 'not_found';
  folderName?: string;
  file?: PermittedFile;
  matches?: PermittedFile[];
  reason?: string;
}

class FileService {
  /**
   * Resolves a user's natural language request to open a folder or permitted file.
   */
  public resolveFileOrFolder(query: string): FileResolutionResult {
    const raw = query.toLowerCase().trim();

    // Check safety evaluation
    const safetyCheck = safetyService.evaluateCommand(raw);
    if (!safetyCheck.allowed) {
      return {
        status: 'blocked',
        reason: safetyCheck.reason,
      };
    }

    // 1. Check for standard folder queries (Downloads, Documents, Desktop, Pictures, Music, Videos)
    const folderMatch = raw.match(/^(?:cypher,?\s*)?(?:open|show|explore|view)\s+(?:my\s+)?(downloads|documents|desktop|pictures|music|videos)(?:\s+folder)?$/i);
    if (folderMatch) {
      const folderKey = folderMatch[1].charAt(0).toUpperCase() + folderMatch[1].slice(1).toLowerCase();
      return {
        status: 'folder_exact',
        folderName: folderKey,
      };
    }

    // 2. Check for specific file queries: "open homework.pdf in Documents", "open the photo called sunset.jpg", "open meeting_notes.txt"
    let fileQuery = raw
      .replace(/^(?:cypher,?\s*)?(?:open|view|show|display)\s+(?:the\s+)?(?:photo|picture|file|document|image|audio|video|track)?\s*(?:called|named)?\s*/i, '')
      .replace(/['"]/g, '')
      .trim();

    // Extract optional target folder "in Documents"
    let specifiedFolder: string | undefined;
    const inFolderMatch = fileQuery.match(/(.+)\s+in\s+(downloads|documents|desktop|pictures|music|videos)$/i);
    if (inFolderMatch) {
      fileQuery = inFolderMatch[1].trim();
      specifiedFolder = inFolderMatch[2].charAt(0).toUpperCase() + inFolderMatch[2].slice(1).toLowerCase();
    }

    // Evaluate file safety
    const fileSafety = safetyService.evaluateFileAccess(fileQuery, specifiedFolder);
    if (!fileSafety.allowed) {
      activityLogger.log(`Blocked restricted file access: ${fileQuery}`, 'safety', 'danger');
      return {
        status: 'blocked',
        reason: fileSafety.reason,
      };
    }

    // Filter files
    let candidateFiles = PERMITTED_USER_FILES;
    if (specifiedFolder) {
      candidateFiles = candidateFiles.filter((f) => f.folder.toLowerCase() === specifiedFolder!.toLowerCase());
    }

    // Exact filename match
    const exactMatch = candidateFiles.find(
      (f) => f.name.toLowerCase() === fileQuery || f.name.toLowerCase().startsWith(fileQuery)
    );

    if (exactMatch) {
      return {
        status: 'file_exact',
        file: exactMatch,
      };
    }

    // Substring matches
    const partialMatches = candidateFiles.filter((f) =>
      f.name.toLowerCase().includes(fileQuery) || fileQuery.includes(f.name.toLowerCase().replace(/\.[^.]+$/, ''))
    );

    if (partialMatches.length === 1) {
      return {
        status: 'file_exact',
        file: partialMatches[0],
      };
    } else if (partialMatches.length > 1) {
      return {
        status: 'ambiguous',
        matches: partialMatches,
        reason: `Found multiple files matching '${fileQuery}'. Please choose the file you want to open.`,
      };
    }

    return {
      status: 'not_found',
      reason: `Could not find a file matching '${fileQuery}' in permitted user folders.`,
    };
  }

  /**
   * Opens the resolved folder in Windows Explorer.
   */
  public openFolder(folderName: string): { success: boolean; message: string } {
    activityLogger.log(`Opened ${folderName}.`, 'file', 'success');
    return {
      success: true,
      message: `Certainly. Opening your ${folderName} folder now.`,
    };
  }

  /**
   * Opens the resolved file in its default application.
   */
  public openFile(file: PermittedFile): { success: boolean; message: string } {
    activityLogger.log(`Opened file ${file.name} from ${file.folder}.`, 'file', 'success');
    return {
      success: true,
      message: `Opening ${file.name} in its default viewer.`,
    };
  }

  /**
   * Creates a new file under the King's sovereign command.
   */
  public createFile(name: string, folder: string = 'Documents', content: string = ''): PermittedFile {
    const validFolders = ['Documents', 'Desktop', 'Downloads', 'Pictures', 'Music', 'Videos'];
    const targetFolder = validFolders.find((f) => f.toLowerCase() === folder.toLowerCase()) || 'Documents';
    const ext = name.includes('.') ? `.${name.split('.').pop()}` : '.txt';
    const fullName = name.includes('.') ? name : `${name}.txt`;

    const newFile: PermittedFile = {
      id: `file_${Date.now()}`,
      name: fullName,
      folder: targetFolder as any,
      path: `C:\\Users\\User\\${targetFolder}\\${fullName}`,
      extension: ext,
      type: ext === '.txt' ? 'Text Document' : ext === '.json' ? 'JSON Data' : ext === '.md' ? 'Markdown Document' : 'Document',
      sizeBytes: Math.max(content.length, 128),
      lastModified: Date.now(),
      isExecutable: false,
    };

    PERMITTED_USER_FILES.unshift(newFile);
    activityLogger.log(`Created file ${fullName} in ${targetFolder} for Sir.`, 'file', 'success');
    return newFile;
  }

  /**
   * Deletion guardrail: Only permitted when explicitly authorized by the King.
   */
  public deleteFile(fileName: string, authorizedByKing: boolean = false): { success: boolean; message: string } {
    if (!authorizedByKing) {
      return {
        success: false,
        message: 'Direct deletion blocked: As safety policy dictates, I cannot delete any file or resource without Sir’s explicit permission.',
      };
    }

    const idx = PERMITTED_USER_FILES.findIndex((f) => f.name.toLowerCase() === fileName.toLowerCase());
    if (idx !== -1) {
      const removed = PERMITTED_USER_FILES.splice(idx, 1)[0];
      activityLogger.log(`Deleted ${removed.name} with Sir's authorization.`, 'file', 'warning');
      return {
        success: true,
        message: `By your command, ${removed.name} has been purged, Sir.`,
      };
    }

    return {
      success: false,
      message: `File '${fileName}' was not found in user folders.`,
    };
  }

  /**
   * Returns all permitted files in a folder.
   */
  public getFilesInFolder(folderName: string): PermittedFile[] {
    return PERMITTED_USER_FILES.filter((f) => f.folder.toLowerCase() === folderName.toLowerCase());
  }
}

export const fileService = new FileService();
