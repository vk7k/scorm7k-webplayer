// SCORM7K Service Worker - Virtual Web Server for Client-Side SCORM Execution
const SW_VERSION = 'scorm7k-v1.0.0';
const DB_NAME = 'ScormVirtualFS_DB';
const DB_STORE = 'scorm_files';
const VIRTUAL_PREFIX = '/__scorm_virtual__/';

// Install and activate immediately
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Helper to open IndexedDB in Service Worker
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Helper to get a file record from IndexedDB
async function getFileFromDB(packageId, normalizedPath) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const store = tx.objectStore(DB_STORE);
      const key = `${packageId}:${normalizedPath}`;
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('[SW] Error reading IndexedDB:', err);
    return null;
  }
}

// Determine MIME type from file extension
function getMimeType(filePath) {
  const ext = filePath.split('.').pop().toLowerCase();
  const mimeMap = {
    'html': 'text/html; charset=utf-8',
    'htm': 'text/html; charset=utf-8',
    'js': 'application/javascript; charset=utf-8',
    'mjs': 'application/javascript; charset=utf-8',
    'css': 'text/css; charset=utf-8',
    'json': 'application/json; charset=utf-8',
    'xml': 'application/xml; charset=utf-8',
    'svg': 'image/svg+xml',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'webp': 'image/webp',
    'ico': 'image/x-icon',
    'bmp': 'image/bmp',
    'mp4': 'video/mp4',
    'webm': 'video/webm',
    'ogg': 'video/ogg',
    'mp3': 'audio/mpeg',
    'wav': 'audio/wav',
    'aac': 'audio/aac',
    'm4a': 'audio/mp4',
    'woff': 'font/woff',
    'woff2': 'font/woff2',
    'ttf': 'font/ttf',
    'otf': 'font/otf',
    'eot': 'application/vnd.ms-fontobject',
    'pdf': 'application/pdf',
    'txt': 'text/plain; charset=utf-8',
    'zip': 'application/zip',
    'wasm': 'application/wasm',
    'vtt': 'text/vtt; charset=utf-8',
  };
  return mimeMap[ext] || 'application/octet-stream';
}

// Intercept fetch requests for the virtual SCORM server
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Check if the request is targeting the virtual SCORM filesystem
  const virtualIndex = url.pathname.indexOf(VIRTUAL_PREFIX);
  if (virtualIndex === -1) {
    return; // Pass through normal requests
  }

  event.respondWith((async () => {
    // Extract packageId and relative file path
    // Example pathname: /__scorm_virtual__/pkg_123/story_content/slides.js
    const subPath = url.pathname.slice(virtualIndex + VIRTUAL_PREFIX.length);
    const slashIdx = subPath.indexOf('/');
    
    if (slashIdx === -1) {
      return new Response('Invalid SCORM Virtual Path', { status: 400 });
    }

    const packageId = decodeURIComponent(subPath.slice(0, slashIdx));
    let rawFilePath = decodeURIComponent(subPath.slice(slashIdx + 1));

    // Normalize path (remove leading slashes or query parameters)
    rawFilePath = rawFilePath.split('?')[0].split('#')[0];
    if (rawFilePath.startsWith('/')) {
      rawFilePath = rawFilePath.slice(1);
    }

    let fileRecord = await getFileFromDB(packageId, rawFilePath);

    // If direct match failed, try case-insensitive or decoded variations
    if (!fileRecord) {
      fileRecord = await getFileFromDB(packageId, rawFilePath.toLowerCase());
    }

    if (!fileRecord) {
      console.warn(`[SW] 404 Not Found: [${packageId}] "${rawFilePath}"`);
      return new Response(`Virtual SCORM File Not Found: ${rawFilePath}`, {
        status: 404,
        headers: { 'Content-Type': 'text/plain' }
      });
    }

    const mimeType = fileRecord.mimeType || getMimeType(rawFilePath);
    const data = fileRecord.data; // ArrayBuffer, Uint8Array or Blob
    const totalSize = data.byteLength || data.size || 0;

    // Handle Range Requests (essential for HTML5 video/audio playback in Storyline/Captivate)
    const rangeHeader = event.request.headers.get('range');
    if (rangeHeader && totalSize > 0) {
      const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
      if (match) {
        const start = parseInt(match[1], 10);
        const end = match[2] ? parseInt(match[2], 10) : totalSize - 1;

        if (start < totalSize) {
          const sliceData = data.slice ? data.slice(start, end + 1) : data.subarray(start, end + 1);
          return new Response(sliceData, {
            status: 206,
            statusText: 'Partial Content',
            headers: {
              'Content-Type': mimeType,
              'Content-Range': `bytes ${start}-${end}/${totalSize}`,
              'Content-Length': String(end - start + 1),
              'Accept-Ranges': 'bytes',
              'Cache-Control': 'no-cache',
              'Access-Control-Allow-Origin': '*',
              'Cross-Origin-Resource-Policy': 'cross-origin'
            }
          });
        }
      }
    }

    // Normal 200 OK Response
    return new Response(data, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': String(totalSize),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-cache',
        'Access-Control-Allow-Origin': '*',
        'Cross-Origin-Resource-Policy': 'cross-origin'
      }
    });
  })());
});
