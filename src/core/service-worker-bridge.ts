// Service Worker Bridge: registers and verifies virtual server sw.js

export class ServiceWorkerBridge {
  private static registered = false;

  static async init(): Promise<boolean> {
    if (!('serviceWorker' in navigator)) {
      console.warn('Service Worker is not supported in this browser environment.');
      return false;
    }

    try {
      // Determine service worker URL relative to the base URL
      const swUrl = new URL('sw.js', window.location.href).href;
      
      const reg = await navigator.serviceWorker.register(swUrl, {
        scope: './'
      });

      // Wait until active
      if (reg.installing) {
        await new Promise<void>((resolve) => {
          reg.installing!.addEventListener('statechange', (e: any) => {
            if (e.target.state === 'activated') {
              resolve();
            }
          });
        });
      }

      await navigator.serviceWorker.ready;
      this.registered = true;
      console.log('✅ SCORM Virtual Service Worker ready.');
      return true;
    } catch (err) {
      console.error('Failed to register Service Worker:', err);
      return false;
    }
  }

  static isReady(): boolean {
    return this.registered || (navigator.serviceWorker?.controller !== null);
  }
}
