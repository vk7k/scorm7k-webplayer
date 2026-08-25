// CMI Data Store & Persistence Manager
import type { ScormVersion, ScormStateListener, UserProfile } from '../types/scorm';

export class CmiStore {
  private static state: Record<string, string> = {};
  private static listeners: Set<ScormStateListener> = new Set();
  private static currentPackageId = 'default';
  private static currentVersion: ScormVersion = '1.2';
  private static userProfile: UserProfile = {
    studentId: 'STUDENT_001',
    studentName: 'Juan Pérez',
    lessonMode: 'normal',
    credit: 'credit'
  };

  static getUserProfile(): UserProfile {
    return { ...this.userProfile };
  }

  static setUserProfile(profile: Partial<UserProfile>): void {
    this.userProfile = { ...this.userProfile, ...profile };
    // Update active core values
    if (this.currentVersion === '1.2') {
      this.state['cmi.core.student_id'] = this.userProfile.studentId;
      this.state['cmi.core.student_name'] = this.userProfile.studentName;
      this.state['cmi.core.lesson_mode'] = this.userProfile.lessonMode;
      this.state['cmi.core.credit'] = this.userProfile.credit;
    } else {
      this.state['cmi.learner_id'] = this.userProfile.studentId;
      this.state['cmi.learner_name'] = this.userProfile.studentName;
      this.state['cmi.mode'] = this.userProfile.lessonMode;
      this.state['cmi.credit'] = this.userProfile.credit;
    }
    this.persist();
    this.notify();
  }

  static initPackage(packageId: string, version: ScormVersion): void {
    this.currentPackageId = packageId;
    this.currentVersion = version;

    const saved = localStorage.getItem(this.getStorageKey());
    if (saved) {
      try {
        this.state = JSON.parse(saved);
        // Set entry to resume
        if (version === '1.2') {
          this.state['cmi.core.entry'] = 'resume';
        } else {
          this.state['cmi.entry'] = 'resume';
        }
      } catch (e) {
        this.resetState(version);
      }
    } else {
      this.resetState(version);
    }
    this.notify();
  }

  static resetState(version: ScormVersion = this.currentVersion): void {
    this.state = {};
    if (version === '1.2') {
      this.state = {
        'cmi.core._children': 'student_id,student_name,lesson_location,credit,lesson_status,entry,score,total_time,lesson_mode,exit,session_time',
        'cmi.core.student_id': this.userProfile.studentId,
        'cmi.core.student_name': this.userProfile.studentName,
        'cmi.core.lesson_location': '',
        'cmi.core.credit': this.userProfile.credit,
        'cmi.core.lesson_status': 'not attempted',
        'cmi.core.entry': 'ab-initio',
        'cmi.core.score._children': 'raw,min,max',
        'cmi.core.score.raw': '',
        'cmi.core.score.min': '0',
        'cmi.core.score.max': '100',
        'cmi.core.total_time': '0000:00:00.00',
        'cmi.core.lesson_mode': this.userProfile.lessonMode,
        'cmi.core.exit': '',
        'cmi.core.session_time': '0000:00:00.00',
        'cmi.suspend_data': '',
        'cmi.launch_data': '',
        'cmi.comments': '',
        'cmi.comments_from_lms': '',
        'cmi.interactions._count': '0',
        'cmi.objectives._count': '0',
        'cmi.student_data._children': 'mastery_score,max_time_allowed,time_limit_action',
        'cmi.student_data.mastery_score': '80',
        'cmi.student_data.max_time_allowed': '',
        'cmi.student_data.time_limit_action': 'continue,no message',
        'cmi.student_preference._children': 'audio,language,speed,text',
        'cmi.student_preference.audio': '0',
        'cmi.student_preference.language': 'es',
        'cmi.student_preference.speed': '0',
        'cmi.student_preference.text': '0'
      };
    } else {
      // SCORM 2004
      this.state = {
        'cmi._version': '1.0',
        'cmi.learner_id': this.userProfile.studentId,
        'cmi.learner_name': this.userProfile.studentName,
        'cmi.location': '',
        'cmi.completion_status': 'unknown',
        'cmi.completion_threshold': '1.0',
        'cmi.success_status': 'unknown',
        'cmi.credit': this.userProfile.credit,
        'cmi.entry': 'ab-initio',
        'cmi.exit': '',
        'cmi.mode': this.userProfile.lessonMode,
        'cmi.progress_measure': '0',
        'cmi.score._children': 'scaled,raw,min,max',
        'cmi.score.scaled': '',
        'cmi.score.raw': '',
        'cmi.score.min': '0',
        'cmi.score.max': '100',
        'cmi.session_time': 'PT0H0M0S',
        'cmi.total_time': 'PT0H0M0S',
        'cmi.suspend_data': '',
        'cmi.launch_data': '',
        'cmi.interactions._count': '0',
        'cmi.objectives._count': '0',
        'cmi.comments_from_learner._count': '0',
        'cmi.comments_from_lms._count': '0',
        'cmi.learner_preference._children': 'audio_level,language,delivery_speed,audio_captioning',
        'cmi.learner_preference.audio_level': '1',
        'cmi.learner_preference.language': 'es',
        'cmi.learner_preference.delivery_speed': '1',
        'cmi.learner_preference.audio_captioning': '0'
      };
    }
    this.persist();
    this.notify();
  }

  static get(key: string): string | undefined {
    return this.state[key];
  }

  static set(key: string, value: string): void {
    this.state[key] = value;
    this.notify();
  }

  static getAll(): Record<string, string> {
    return { ...this.state };
  }

  static persist(): void {
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify(this.state));
    } catch (e) {
      console.warn('Could not persist CMI state to localStorage', e);
    }
  }

  static clearSavedStorage(packageId: string = this.currentPackageId): void {
    localStorage.removeItem(`scorm7k_cmi_${packageId}`);
    this.resetState();
  }

  private static getStorageKey(): string {
    return `scorm7k_cmi_${this.currentPackageId}`;
  }

  static subscribe(listener: ScormStateListener): () => void {
    this.listeners.add(listener);
    listener(this.getAll());
    return () => this.listeners.delete(listener);
  }

  private static notify(): void {
    const copy = this.getAll();
    this.listeners.forEach((listener) => {
      try {
        listener(copy);
      } catch (e) {
        console.error('Error notifying CMI state listener:', e);
      }
    });
  }

  // Quick Action Helpers
  static forceStatus(status: 'passed' | 'completed' | 'failed' | 'incomplete'): void {
    if (this.currentVersion === '1.2') {
      this.set('cmi.core.lesson_status', status);
      if (status === 'passed') {
        this.set('cmi.core.score.raw', '100');
      }
    } else {
      if (status === 'passed') {
        this.set('cmi.success_status', 'passed');
        this.set('cmi.completion_status', 'completed');
        this.set('cmi.score.scaled', '1.0');
        this.set('cmi.score.raw', '100');
      } else if (status === 'failed') {
        this.set('cmi.success_status', 'failed');
        this.set('cmi.completion_status', 'completed');
        this.set('cmi.score.scaled', '0.4');
        this.set('cmi.score.raw', '40');
      } else if (status === 'completed') {
        this.set('cmi.completion_status', 'completed');
      } else {
        this.set('cmi.completion_status', 'incomplete');
        this.set('cmi.success_status', 'unknown');
      }
    }
    this.persist();
  }
}
