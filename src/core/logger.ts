// SCORM Event Logger
import type { ScormLogEntry, ScormLogListener, ScormVersion } from '../types/scorm';

export class ScormLogger {
  private static logs: ScormLogEntry[] = [];
  private static listeners: Set<ScormLogListener> = new Set();
  private static maxEntries = 1500;

  static log(
    version: ScormVersion,
    method: string,
    element: string | undefined,
    value: string | undefined,
    result: string,
    errorCode: string = '0',
    errorString: string = '',
    diagnostic: string = '',
    durationMs: number = 0
  ): ScormLogEntry {
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}.${now.getMilliseconds().toString().padStart(3, '0')}`;

    const entry: ScormLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: timeStr,
      epoch: Date.now(),
      version,
      method,
      element,
      value,
      result,
      errorCode,
      errorString,
      diagnostic,
      durationMs
    };

    this.logs.unshift(entry); // Newest first

    if (this.logs.length > this.maxEntries) {
      this.logs.pop();
    }

    // Notify listeners
    this.listeners.forEach((listener) => {
      try {
        listener(entry);
      } catch (e) {
        console.error('Error in SCORM log listener:', e);
      }
    });

    return entry;
  }

  static subscribe(listener: ScormLogListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  static getLogs(): ScormLogEntry[] {
    return [...this.logs];
  }

  static clear(): void {
    this.logs = [];
    const dummyClearEntry: ScormLogEntry = {
      id: 'clear',
      timestamp: '',
      epoch: Date.now(),
      version: '1.2',
      method: '__CLEAR__',
      result: 'true',
      errorCode: '0'
    };
    this.listeners.forEach((listener) => listener(dummyClearEntry));
  }

  static exportAsJson(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  static exportAsCsv(): string {
    const headers = ['Timestamp', 'Version', 'Method', 'Element', 'Value', 'Result', 'ErrorCode', 'ErrorString'];
    const rows = this.logs.map((l) => [
      `"${l.timestamp}"`,
      `"${l.version}"`,
      `"${l.method}"`,
      `"${(l.element || '').replace(/"/g, '""')}"`,
      `"${(l.value || '').replace(/"/g, '""')}"`,
      `"${l.result}"`,
      `"${l.errorCode}"`,
      `"${(l.errorString || '').replace(/"/g, '""')}"`
    ]);
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }
}
