// Virtual File System using IndexedDB & fflate
import { unzip, strFromU8 } from 'fflate';
import type { ScormPackageMetadata } from '../types/scorm';

const DB_NAME = 'ScormVirtualFS_DB';
const DB_VERSION = 1;
const STORE_FILES = 'scorm_files';
const STORE_PACKAGES = 'scorm_packages';

export class VirtualFS {
  private static dbPromise: Promise<IDBDatabase> | null = null;

  static getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_FILES)) {
          const fileStore = db.createObjectStore(STORE_FILES, { keyPath: 'id' });
          fileStore.createIndex('packageId', 'packageId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_PACKAGES)) {
          db.createObjectStore(STORE_PACKAGES, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    return this.dbPromise;
  }

  // Normalize path (removes leading slash, fixes windows backslashes)
  static normalizePath(path: string): string {
    return path.replace(/\\/g, '/').replace(/^\/+/, '');
  }

  // Extract a ZIP file buffer into memory map
  static async extractZip(buffer: ArrayBuffer | Uint8Array, progressCb?: (progress: number) => void): Promise<Map<string, Uint8Array>> {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const filesMap = new Map<string, Uint8Array>();

    return new Promise((resolve, reject) => {
      unzip(bytes, (err, unzipped) => {
        if (err) {
          return reject(err);
        }
        let total = Object.keys(unzipped).length;
        let count = 0;
        for (const [rawPath, fileBytes] of Object.entries(unzipped)) {
          // Skip directories ending in /
          if (!rawPath.endsWith('/')) {
            const cleanPath = this.normalizePath(rawPath);
            filesMap.set(cleanPath, fileBytes);
          }
          count++;
          if (progressCb && total > 0) {
            progressCb(Math.round((count / total) * 100));
          }
        }
        resolve(filesMap);
      });
    });
  }

  // Read files from a directory FileList (webkitdirectory)
  static async readDirectoryFileList(fileList: FileList, progressCb?: (progress: number) => void): Promise<Map<string, Uint8Array>> {
    const filesMap = new Map<string, Uint8Array>();
    const total = fileList.length;

    for (let i = 0; i < total; i++) {
      const file = fileList[i];
      // webkitRelativePath format: "folderName/sub/index.html"
      let relativePath = file.webkitRelativePath || file.name;
      // Strip root folder name if present
      const firstSlash = relativePath.indexOf('/');
      if (firstSlash !== -1) {
        relativePath = relativePath.slice(firstSlash + 1);
      }
      relativePath = this.normalizePath(relativePath);

      const arrayBuffer = await file.arrayBuffer();
      filesMap.set(relativePath, new Uint8Array(arrayBuffer));

      if (progressCb) {
        progressCb(Math.round(((i + 1) / total) * 100));
      }
    }

    return filesMap;
  }

  // Save all files of a package to IndexedDB
  static async savePackageFiles(
    packageId: string,
    filesMap: Map<string, Uint8Array>
  ): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(STORE_FILES, 'readwrite');
    const store = tx.objectStore(STORE_FILES);

    for (const [path, data] of filesMap.entries()) {
      const key = `${packageId}:${path}`;
      store.put({
        id: key,
        packageId,
        path,
        data,
        size: data.byteLength
      });
    }

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Save package metadata
  static async savePackageMetadata(metadata: ScormPackageMetadata): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(STORE_PACKAGES, 'readwrite');
    const store = tx.objectStore(STORE_PACKAGES);
    store.put(metadata);
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Get package metadata
  static async getPackageMetadata(packageId: string): Promise<ScormPackageMetadata | null> {
    const db = await this.getDB();
    const tx = db.transaction(STORE_PACKAGES, 'readonly');
    const store = tx.objectStore(STORE_PACKAGES);
    const request = store.get(packageId);
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  // List all stored packages
  static async listSavedPackages(): Promise<ScormPackageMetadata[]> {
    const db = await this.getDB();
    const tx = db.transaction(STORE_PACKAGES, 'readonly');
    const store = tx.objectStore(STORE_PACKAGES);
    const request = store.getAll();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        const list = request.result as ScormPackageMetadata[];
        list.sort((a, b) => b.uploadedAt - a.uploadedAt);
        resolve(list);
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Delete package and its files
  static async deletePackage(packageId: string): Promise<void> {
    const db = await this.getDB();
    
    // Delete package metadata
    const txMeta = db.transaction(STORE_PACKAGES, 'readwrite');
    txMeta.objectStore(STORE_PACKAGES).delete(packageId);

    // Delete files with packageId index
    const txFiles = db.transaction(STORE_FILES, 'readwrite');
    const store = txFiles.objectStore(STORE_FILES);
    const index = store.index('packageId');
    const request = index.openCursor(IDBKeyRange.only(packageId));

    request.onsuccess = (event: any) => {
      const cursor = event.target.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };

    return new Promise((resolve, reject) => {
      txFiles.oncomplete = () => resolve();
      txFiles.onerror = () => reject(txFiles.error);
    });
  }

  // Read a specific file as text (e.g. imsmanifest.xml)
  static async readFileAsText(packageId: string, filePath: string, filesMap?: Map<string, Uint8Array>): Promise<string | null> {
    const norm = this.normalizePath(filePath);

    if (filesMap && filesMap.has(norm)) {
      return strFromU8(filesMap.get(norm)!);
    }

    const db = await this.getDB();
    const tx = db.transaction(STORE_FILES, 'readonly');
    const store = tx.objectStore(STORE_FILES);
    const request = store.get(`${packageId}:${norm}`);

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        if (request.result && request.result.data) {
          resolve(strFromU8(request.result.data));
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Get virtual URL for iframe src
  static getVirtualUrl(packageId: string, relativePath: string): string {
    const cleanPath = this.normalizePath(relativePath);
    // Base URL resolution
    const base = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
    return `${base}__scorm_virtual__/${encodeURIComponent(packageId)}/${cleanPath}`;
  }
}
