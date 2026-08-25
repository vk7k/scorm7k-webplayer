// SCORM 2004 (3rd & 4th Edition) API Implementation (window.API_1484_11)
import { CmiStore } from './cmi-store';
import { ScormLogger } from './logger';

export class Scorm2004Engine {
  private initialized = false;
  private terminated = false;
  private lastErrorCode = '0';

  private static errorStrings: Record<string, string> = {
    '0': 'No error',
    '101': 'General Exception',
    '102': 'General Initialization Failure',
    '103': 'Already Initialized',
    '104': 'Content Instance Terminated',
    '111': 'General Termination Failure',
    '112': 'Termination Before Initialization',
    '113': 'Termination After Termination',
    '122': 'Retrieve Data Before Initialization',
    '123': 'Retrieve Data After Termination',
    '132': 'Store Data Before Initialization',
    '133': 'Store Data After Termination',
    '142': 'Commit Before Initialization',
    '143': 'Commit After Termination',
    '201': 'General Argument Error',
    '301': 'General Get Failure',
    '351': 'General Set Failure',
    '401': 'Undefined Data Model Element',
    '402': 'Unimplemented Data Model Element',
    '403': 'Data Model Element Value Not Initialized',
    '404': 'Data Model Element Is Read Only',
    '405': 'Data Model Element Is Write Only',
    '406': 'Data Model Element Type Mismatch',
    '407': 'Data Model Element Value Out Of Range',
    '408': 'Data Model Dependency Not Established'
  };

  private readOnlyFields = new Set([
    'cmi._version',
    'cmi.credit',
    'cmi.entry',
    'cmi.launch_data',
    'cmi.learner_id',
    'cmi.learner_name',
    'cmi.max_time_allowed',
    'cmi.mode',
    'cmi.scaled_passing_score',
    'cmi.time_limit_action',
    'cmi.total_time',
    'cmi.comments_from_lms._count',
    'cmi.interactions._children',
    'cmi.interactions._count',
    'cmi.objectives._children',
    'cmi.objectives._count',
    'cmi.score._children'
  ]);

  private writeOnlyFields = new Set([
    'cmi.exit',
    'cmi.session_time'
  ]);

  constructor() {
    this.bindWindowAPI();
  }

  public bindWindowAPI(): void {
    const apiObj = {
      Initialize: (param: string) => this.Initialize(param),
      Terminate: (param: string) => this.Terminate(param),
      GetValue: (element: string) => this.GetValue(element),
      SetValue: (element: string, value: string) => this.SetValue(element, value),
      Commit: (param: string) => this.Commit(param),
      GetLastError: () => this.GetLastError(),
      GetErrorString: (errorCode: string) => this.GetErrorString(errorCode),
      GetDiagnostic: (errorCode: string) => this.GetDiagnostic(errorCode)
    };

    (window as any).API_1484_11 = apiObj;
    (window as any).API = undefined; // clear 1.2
  }

  public Initialize(param: string): string {
    const t0 = performance.now();
    if (param !== '' && param !== '""') {
      this.setError('201');
      this.log('Initialize', undefined, param, 'false', t0);
      return 'false';
    }

    if (this.initialized) {
      this.setError('103');
      this.log('Initialize', undefined, param, 'false', t0);
      return 'false';
    }

    if (this.terminated) {
      this.setError('104');
      this.log('Initialize', undefined, param, 'false', t0);
      return 'false';
    }

    this.initialized = true;
    this.terminated = false;
    this.lastErrorCode = '0';

    // SCORM 2004 default initial completion status
    const currentStatus = CmiStore.get('cmi.completion_status');
    if (!currentStatus || currentStatus === 'unknown' || currentStatus === 'not attempted') {
      CmiStore.set('cmi.completion_status', 'incomplete');
    }

    this.log('Initialize', undefined, param, 'true', t0);
    return 'true';
  }

  public Terminate(param: string): string {
    const t0 = performance.now();
    if (param !== '' && param !== '""') {
      this.setError('201');
      this.log('Terminate', undefined, param, 'false', t0);
      return 'false';
    }

    if (!this.initialized) {
      this.setError(this.terminated ? '113' : '112');
      this.log('Terminate', undefined, param, 'false', t0);
      return 'false';
    }

    this.accumulateSessionTime();

    this.terminated = true;
    this.initialized = false;
    this.lastErrorCode = '0';
    CmiStore.persist();

    this.log('Terminate', undefined, param, 'true', t0);
    return 'true';
  }

  public GetValue(element: string): string {
    const t0 = performance.now();
    if (!this.initialized) {
      this.setError(this.terminated ? '123' : '122');
      this.log('GetValue', element, undefined, '', t0);
      return '';
    }

    if (!element || typeof element !== 'string') {
      this.setError('201');
      this.log('GetValue', element, undefined, '', t0);
      return '';
    }

    const trimmedElement = element.trim();

    if (this.writeOnlyFields.has(trimmedElement)) {
      this.setError('405');
      this.log('GetValue', trimmedElement, undefined, '', t0);
      return '';
    }

    if (trimmedElement.endsWith('._count')) {
      const prefix = trimmedElement.replace('._count', '');
      const count = this.calculateArrayCount(prefix);
      this.lastErrorCode = '0';
      this.log('GetValue', trimmedElement, undefined, String(count), t0);
      return String(count);
    }

    const val = CmiStore.get(trimmedElement);
    if (val !== undefined) {
      this.lastErrorCode = '0';
      this.log('GetValue', trimmedElement, undefined, val, t0);
      return val;
    }

    if (trimmedElement.startsWith('cmi.')) {
      this.lastErrorCode = '0';
      this.log('GetValue', trimmedElement, undefined, '', t0);
      return '';
    }

    this.setError('401');
    this.log('GetValue', trimmedElement, undefined, '', t0);
    return '';
  }

  public SetValue(element: string, value: string): string {
    const t0 = performance.now();
    if (!this.initialized) {
      this.setError(this.terminated ? '133' : '132');
      this.log('SetValue', element, value, 'false', t0);
      return 'false';
    }

    if (!element || typeof element !== 'string') {
      this.setError('201');
      this.log('SetValue', element, value, 'false', t0);
      return 'false';
    }

    const trimmedElement = element.trim();
    const strVal = String(value ?? '');

    if (this.readOnlyFields.has(trimmedElement)) {
      this.setError('404');
      this.log('SetValue', trimmedElement, strVal, 'false', t0);
      return 'false';
    }

    // Validate completion_status
    if (trimmedElement === 'cmi.completion_status') {
      const validStatuses = ['completed', 'incomplete', 'not attempted', 'unknown'];
      if (!validStatuses.includes(strVal.toLowerCase())) {
        this.setError('406');
        this.log('SetValue', trimmedElement, strVal, 'false', t0);
        return 'false';
      }
    }

    // Validate success_status
    if (trimmedElement === 'cmi.success_status') {
      const validStatuses = ['passed', 'failed', 'unknown'];
      if (!validStatuses.includes(strVal.toLowerCase())) {
        this.setError('406');
        this.log('SetValue', trimmedElement, strVal, 'false', t0);
        return 'false';
      }
    }

    // Arrays update
    if (trimmedElement.startsWith('cmi.interactions.') || trimmedElement.startsWith('cmi.objectives.')) {
      this.updateArrayCountOnSet(trimmedElement);
    }

    CmiStore.set(trimmedElement, strVal);
    this.lastErrorCode = '0';
    this.log('SetValue', trimmedElement, strVal, 'true', t0);
    return 'true';
  }

  public Commit(param: string): string {
    const t0 = performance.now();
    if (param !== '' && param !== '""') {
      this.setError('201');
      this.log('Commit', undefined, param, 'false', t0);
      return 'false';
    }

    if (!this.initialized) {
      this.setError(this.terminated ? '143' : '142');
      this.log('Commit', undefined, param, 'false', t0);
      return 'false';
    }

    CmiStore.persist();
    this.lastErrorCode = '0';
    this.log('Commit', undefined, param, 'true', t0);
    return 'true';
  }

  public GetLastError(): string {
    return this.lastErrorCode;
  }

  public GetErrorString(errorCode: string): string {
    return Scorm2004Engine.errorStrings[errorCode] || 'Unknown error';
  }

  public GetDiagnostic(errorCode: string): string {
    return `Diagnostic info for error code ${errorCode}: ${this.GetErrorString(errorCode)}`;
  }

  private setError(code: string): void {
    this.lastErrorCode = code;
  }

  private log(method: string, element: string | undefined, value: string | undefined, result: string, t0: number): void {
    const duration = Math.round((performance.now() - t0) * 100) / 100;
    ScormLogger.log(
      '2004',
      method,
      element,
      value,
      result,
      this.lastErrorCode,
      Scorm2004Engine.errorStrings[this.lastErrorCode] || '',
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
    const sessionTime = CmiStore.get('cmi.session_time');
    if (!sessionTime || sessionTime === 'PT0H0M0S') return;

    const totalTime = CmiStore.get('cmi.total_time') || 'PT0H0M0S';
    const totalSecs = this.isoDurationToSecs(totalTime) + this.isoDurationToSecs(sessionTime);
    CmiStore.set('cmi.total_time', this.secsToIsoDuration(totalSecs));
    CmiStore.set('cmi.session_time', 'PT0H0M0S');
  }

  private isoDurationToSecs(iso: string): number {
    try {
      const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?/);
      if (match) {
        const h = parseFloat(match[1] || '0');
        const m = parseFloat(match[2] || '0');
        const s = parseFloat(match[3] || '0');
        return h * 3600 + m * 60 + s;
      }
    } catch (e) {
      // ignore
    }
    return 0;
  }

  private secsToIsoDuration(secs: number): string {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = Math.round((secs % 60) * 100) / 100;
    return `PT${h}H${m}M${s}S`;
  }
}
