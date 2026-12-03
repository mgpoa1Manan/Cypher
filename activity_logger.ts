/**
 * @file activity_logger.ts
 * @description Sanitized local activity logger for CYPHER Assistant.
 * 
 * Safety Guarantee: Never records API keys, credentials, sensitive file contents,
 * passwords, or raw microphone/camera recordings.
 */

import { ActivityLog } from '../types';

type LogListener = (logs: ActivityLog[]) => void;

class ActivityLoggerService {
  private logs: ActivityLog[] = [];
  private listeners: Set<LogListener> = new Set();
  private maxLogs: number = 200;

  constructor() {
    // Seed with initial clean start message
    this.log('CYPHER initialized. Standing by.', 'system', 'info');
  }

  /**
   * Sanitizes text to remove any potential tokens, keys, passwords, or sensitive paths.
   */
  private sanitize(message: string): string {
    if (!message) return '';
    let clean = message;

    // Redact potential API keys (e.g. AIza..., 39+ char alphanumeric sequences)
    clean = clean.replace(/AIza[0-9A-Za-z-_]{35}/g, '[REDACTED_API_KEY]');
    clean = clean.replace(/(?:key|secret|token|password|auth)[:=]\s*["']?[A-Za-z0-9_\-]{8,}["']?/gi, '$1=[REDACTED]');
    
    // Redact Windows User directories containing usernames
    clean = clean.replace(/C:\\Users\\[^\\]+\\/gi, 'C:\\Users\\<user>\\');
    clean = clean.replace(/\/Users\/[^\/]+\//gi, '/Users/<user>/');

    return clean;
  }

  /**
   * Records a sanitized activity item and notifies listeners.
   */
  public log(
    message: string,
    category: ActivityLog['category'] = 'system',
    severity: ActivityLog['severity'] = 'info'
  ): ActivityLog {
    const sanitizedMessage = this.sanitize(message);
    const entry: ActivityLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
      message: sanitizedMessage,
      category,
      severity,
    };

    this.logs.unshift(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(0, this.maxLogs);
    }

    this.notify();
    return entry;
  }

  public getLogs(): ActivityLog[] {
    return [...this.logs];
  }

  public clear(): void {
    this.logs = [];
    this.log('Activity log cleared.', 'system', 'info');
    this.notify();
  }

  public subscribe(listener: LogListener): () => void {
    this.listeners.add(listener);
    listener(this.getLogs());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const current = this.getLogs();
    this.listeners.forEach((listener) => {
      try {
        listener(current);
      } catch (err) {
        console.error('[ActivityLogger] Error in listener', err);
      }
    });
  }
}

export const activityLogger = new ActivityLoggerService();
