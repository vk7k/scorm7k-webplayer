// SCORM 1.2 API Implementation (window.API)
import { CmiStore } from './cmi-store';
import { ScormLogger } from './logger';

export class Scorm12Engine {
  private initialized = false;
  private terminated = false;
  private lastErrorCode = '0';

  private static errorStrings: Record<string, string> = {
    '0': 'No error',
    '101': 'General Exception',
    '201': 'Invalid argument error',
    '202': 'Element cannot have children',
    '203': 'Element not an array - cannot have count',
    '301': 'Not initialized',
    '401': 'Not implemented error',
    '402': 'Invalid set value, element is a keyword',
    '403': 'Element is read only',
    '404': 'Element is write only',
    '405': 'Incorrect Data Type'
  };

  private readOnlyFields = new Set([
    'cmi.core._children',
    'cmi.core.student_id',
    'cmi.core.student_name',
    'cmi.core.credit',
    'cmi.core.entry',
    'cmi.core.total_time',
    'cmi.core.lesson_mode',
    'cmi.core.score._children',
    'cmi.comments_from_lms',
    'cmi.launch_data',
    'cmi.student_data._children',
    'cmi.student_data.mastery_score',
    'cmi.student_data.max_time_allowed',
    'cmi.student_data.time_limit_action',
    'cmi.student_preference._children',
    'cmi.interactions._children',
    'cmi.interactions._count',
    'cmi.objectives._children',
    'cmi.objectives._count'
  ]);

  private writeOnlyFields = new Set([
    'cmi.core.exit',
    'cmi.core.session_time'
  ]);

  constructor() {
    this.bindWindowAPI();
  }

  public bindWindowAPI(): void {
    const apiObj = {
      LMSInitialize: (param: string) => this.LMSInitialize(param),
      LMSFinish: (param: string) => this.LMSFinish(param),
      LMSGetValue: (element: string) => this.LMSGetValue(element),
      LMSSetValue: (element: string, value: string) => this.LMSSetValue(element, value),
      LMSCommit: (param: string) => this.LMSCommit(param),
      LMSGetLastError: () => this.LMSGetLastError(),
      LMSGetErrorString: (errorCode: string) => this.LMSGetErrorString(errorCode),
      LMSGetDiagnostic: (errorCode: string) => this.LMSGetDiagnostic(errorCode)
    };

    (window as any).API = apiObj;
    (window as any).API_1484_11 = undefined; // clear 2004
  }

  public LMSInitialize(param: string): string {
    const t0 = performance.now();
    if (param !== '' && param !== '""') {
      this.setError('201');
      this.log('LMSInitialize', undefined, param, 'false', t0);
      return 'false';
    }

    if (this.initialized) {
      this.setError('101');
      this.log('LMSInitialize', undefined, param, 'false', t0);
      return 'false';
    }

    this.initialized = true;
    this.terminated = false;
    this.lastErrorCode = '0';

    // If lesson status is 'not attempted', change to 'incomplete'
    const currentStatus = CmiStore.get('cmi.core.lesson_status');
    if (!currentStatus || currentStatus === 'not attempted') {
      CmiStore.set('cmi.core.lesson_status', 'incomplete');
    }

    this.log('LMSInitialize', undefined, param, 'true', t0);
    return 'true';
  }

  public LMSFinish(param: string): string {
    const t0 = performance.now();
    if (param !== '' && param !== '""') {
      this.setError('201');
      this.log('LMSFinish', undefined, param, 'false', t0);
      return 'false';
    }

    if (!this.initialized || this.terminated) {
      this.setError('301');
      this.log('LMSFinish', undefined, param, 'false', t0);
      return 'false';
    }

    // Accumulate total time
    this.accumulateSessionTime();

    this.terminated = true;
    this.initialized = false;
    this.lastErrorCode = '0';
    CmiStore.persist();

    this.log('LMSFinish', undefined, param, 'true', t0);
    return 'true';
  }

  public LMSGetValue(element: string): string {
    const t0 = performance.now();
    if (!this.initialized) {
      this.setError('301');
      this.log('LMSGetValue', element, undefined, '', t0);
      return '';
    }

    if (!element || typeof element !== 'string') {
      this.setError('201');
      this.log('LMSGetValue', element, undefined, '', t0);
      return '';
    }

    const trimmedElement = element.trim();

    if (this.writeOnlyFields.has(trimmedElement)) {
      this.setError('404');
      this.log('LMSGetValue', trimmedElement, undefined, '', t0);
      return '';
    }

    // Handle _count queries
    if (trimmedElement.endsWith('._count')) {
      const prefix = trimmedElement.replace('._count', '');
      const count = this.calculateArrayCount(prefix);
      this.lastErrorCode = '0';
      this.log('LMSGetValue', trimmedElement, undefined, String(count), t0);
      return String(count);
    }

    const val = CmiStore.get(trimmedElement);
    if (val !== undefined) {
      this.lastErrorCode = '0';
      this.log('LMSGetValue', trimmedElement, undefined, val, t0);
      return val;
    }

    // If key not found, check if valid CMI model
    if (trimmedElement.startsWith('cmi.')) {
      this.lastErrorCode = '0';
      this.log('LMSGetValue', trimmedElement, undefined, '', t0);
      return '';
    }

    this.setError('201');
    this.log('LMSGetValue', trimmedElement, undefined, '', t0);
    return '';
  }

  public LMSSetValue(element: string, value: string): string {
    const t0 = performance.now();
    if (!this.initialized) {
      this.setError('301');
      this.log('LMSSetValue', element, value, 'false', t0);
      return 'false';
    }

    if (!element || typeof element !== 'string') {
      this.setError('201');
      this.log('LMSSetValue', element, value, 'false', t0);
      return 'false';
    }

    const trimmedElement = element.trim();
    const strVal = String(value ?? '');

    if (this.readOnlyFields.has(trimmedElement)) {
      this.setError('403');
      this.log('LMSSetValue', trimmedElement, strVal, 'false', t0);
      return 'false';
    }

    // Validate lesson_status
    if (trimmedElement === 'cmi.core.lesson_status') {
      const validStatuses = ['passed', 'completed', 'failed', 'incomplete', 'browsed', 'not attempted'];
      if (!validStatuses.includes(strVal.toLowerCase())) {
        this.setError('405');
        this.log('LMSSetValue', trimmedElement, strVal, 'false', t0);
        return 'false';
      }
    }

    // Handle interactions / objectives array updates
    if (trimmedElement.startsWith('cmi.interactions.') || trimmedElement.startsWith('cmi.objectives.')) {
      this.updateArrayCountOnSet(trimmedElement);
    }

    CmiStore.set(trimmedElement, strVal);
    this.lastErrorCode = '0';
    this.log('LMSSetValue', trimmedElement, strVal, 'true', t0);
    return 'true';
  }

  public LMSCommit(param: string): string {
    const t0 = performance.now();
    if (param !== '' && param !== '""') {
      this.setError('201');
      this.log('LMSCommit', undefined, param, 'false', t0);
      return 'false';
    }

    if (!this.initialized) {
      this.setError('301');
      this.log('LMSCommit', undefined, param, 'false', t0);
      return 'false';
    }

    CmiStore.persist();
    this.lastErrorCode = '0';
    this.log('LMSCommit', undefined, param, 'true', t0);
    return 'true';
  }

  public LMSGetLastError(): string {
    return this.lastErrorCode;
  }

  public LMSGetErrorString(errorCode: string): string {
    return Scorm12Engine.errorStrings[errorCode] || 'Unknown error';
  }

  public LMSGetDiagnostic(errorCode: string): string {
    return `Diagnostic info for error code ${errorCode}: ${this.LMSGetErrorString(errorCode)}`;
  }

  private setError(code: string): void {
    this.lastErrorCode = code;
  }

  private log(method: string, element: string | undefined, value: string | undefined, result: string, t0: number): void {
    const duration = Math.round((performance.now() - t0) * 100) / 100;
    ScormLogger.log(
      '1.2',
      method,
      element,
      value,
      result,
      this.lastErrorCode,
      Scorm12Engine.errorStrings[this.lastErrorCode] || '',
      '',
      duration
    );
  }

  private calculateArrayCount(prefix: string): number {
    const all = CmiStore.getAll();
    const indexes = new Set<number>();
    const regex = new RegExp(`^${prefix}\\.(\\d+)\\.`);

    for (const key of Object.keys(all)) {
      const match = key.match(regex);
      if (match) {
        indexes.add(parseInt(match[1], 10));
      }
    }
    return indexes.size;
  }

  private updateArrayCountOnSet(key: string): void {
    const match = key.match(/^(cmi\.(?:interactions|objectives))\.(\d+)\./);
    if (match) {
      const prefix = match[1];
      const idx = parseInt(match[2], 10);
      const countKey = `${prefix}._count`;
      const currentCount = parseInt(CmiStore.get(countKey) || '0', 10);
      if (idx + 1 > currentCount) {
        CmiStore.set(countKey, String(idx + 1));
      }
    }
  }

  private accumulateSessionTime(): void {
    const sessionTime = CmiStore.get('cmi.core.session_time');
    if (!sessionTime || sessionTime === '0000:00:00.00' || sessionTime === '00:00:00') return;

    const totalTime = CmiStore.get('cmi.core.total_time') || '0000:00:00.00';
    const totalMs = this.scormTimeToMs(totalTime) + this.scormTimeToMs(sessionTime);
    CmiStore.set('cmi.core.total_time', this.msToScormTime(totalMs));
    CmiStore.set('cmi.core.session_time', '0000:00:00.00');
  }

  private scormTimeToMs(time: string): number {
    try {
      const parts = time.split(':');
      if (parts.length >= 3) {
        const hours = parseInt(parts[0], 10) || 0;
        const minutes = parseInt(parts[1], 10) || 0;
        const seconds = parseFloat(parts[2]) || 0;
        return (hours * 3600 + minutes * 60 + seconds) * 1000;
      }
    } catch (e) {
      // ignore
    }
    return 0;
  }

  private msToScormTime(ms: number): string {
    const totalSecs = Math.floor(ms / 1000);
    const hours = Math.floor(totalSecs / 3600);
    const minutes = Math.floor((totalSecs % 3600) / 60);
    const seconds = totalSecs % 60;
    const hundredths = Math.floor((ms % 1000) / 10);

    const pad = (n: number, z = 2) => String(n).padStart(z, '0');
    return `${pad(hours, 4)}:${pad(minutes)}:${pad(seconds)}.${pad(hundredths)}`;
  }
}
