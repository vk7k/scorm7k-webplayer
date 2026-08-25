// SCORM Types Definitions

export type ScormVersion = '1.2' | '2004' | 'unknown';

export interface ScormLogEntry {
  id: string;
  timestamp: string;
  epoch: number;
  version: ScormVersion;
  method: string;
  element?: string;
  value?: string;
  result: string;
  errorCode: string;
  errorString?: string;
  diagnostic?: string;
  durationMs?: number;
}

export type ScormLogListener = (entry: ScormLogEntry) => void;
export type ScormStateListener = (cmiTree: Record<string, string>) => void;

export interface ScormManifestItem {
  identifier: string;
  identifierref?: string;
  title: string;
  href?: string;
  scormType?: 'sco' | 'asset';
  parameters?: string;
  children: ScormManifestItem[];
}

export interface ScormManifestOrganization {
  identifier: string;
  title: string;
  items: ScormManifestItem[];
}

export interface ScormManifest {
  version: ScormVersion;
  schemaVersion: string;
  title: string;
  defaultOrganizationId?: string;
  organizations: ScormManifestOrganization[];
  resources: Record<string, { href: string; type: string; scormType: 'sco' | 'asset' }>;
  defaultLaunchUrl?: string;
}

export interface ScormPackageMetadata {
  id: string;
  name: string;
  size: number;
  fileCount: number;
  uploadedAt: number;
  manifest: ScormManifest;
  launchPath: string;
}

export interface UserProfile {
  studentId: string;
  studentName: string;
  lessonMode: 'normal' | 'browse' | 'review';
  credit: 'credit' | 'no-credit';
}
