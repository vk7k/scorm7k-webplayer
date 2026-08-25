// Main Application Controller
import './style.css';
import { inject } from '@vercel/analytics';
import { ServiceWorkerBridge } from './core/service-worker-bridge';

// Initialize Vercel Web Analytics
inject();
import { Scorm12Engine } from './core/scorm-12-engine';
import { Scorm2004Engine } from './core/scorm-2004-engine';
import { CmiStore } from './core/cmi-store';
import { ScormLogger } from './core/logger';
import { DropzoneView } from './ui/dropzone';
import { PlayerView } from './ui/player-view';
import { DebugConsole } from './ui/debug-console';
import { CmiInspector } from './ui/cmi-inspector';
import { TocDrawer } from './ui/toc-drawer';
import { UserSimulator } from './ui/user-simulator';
import type { ScormPackageMetadata } from './types/scorm';

class ScormApp {
  private appContainer: HTMLElement;
  private modalContainer: HTMLElement;
  private dropzoneView: DropzoneView;
  private playerView: PlayerView;
  private userSimulator: UserSimulator;
  private tocDrawer: TocDrawer | null = null;
  private currentMetadata: ScormPackageMetadata | null = null;

  constructor() {
    this.appContainer = document.getElementById('app') as HTMLElement;
    this.modalContainer = document.getElementById('modal-root') as HTMLElement;

    this.dropzoneView = new DropzoneView(this.appContainer);
    this.playerView = new PlayerView(this.appContainer);
    this.userSimulator = new UserSimulator(this.modalContainer);
  }

  async start(): Promise<void> {
    // 1. Initialize Service Worker Virtual Server
    await ServiceWorkerBridge.init();

    // 2. Setup Dropzone Callback
    this.dropzoneView.setCallback((metadata, launchUrl) => {
      this.launchCourse(metadata, launchUrl);
    });

    // 3. Setup Player View Callbacks
    this.playerView.setCallbacks({
      onReload: () => this.reloadCurrentCourse(),
      onBackToHome: () => this.showHomeScreen(),
      onUserSim: () => this.userSimulator.show()
    });

    // 4. Setup User Simulator Callback
    this.userSimulator.setCallback(() => {
      this.reloadCurrentCourse();
    });

    // 5. Render initial Home screen
    await this.showHomeScreen();
  }

  async showHomeScreen(): Promise<void> {
    await this.dropzoneView.render();
  }

  launchCourse(metadata: ScormPackageMetadata, launchUrl: string): void {
    this.currentMetadata = metadata;
    const version = metadata.manifest.version;

    // 1. Initialize CMI Data Store for this package
    CmiStore.initPackage(metadata.id, version);

    // 2. Clear API Logs for fresh session
    ScormLogger.clear();

    // 3. Initialize appropriate SCORM Engine and attach to window
    if (version === '2004') {
      new Scorm2004Engine();
    } else {
      new Scorm12Engine();
    }

    // 4. Render Player View
    this.playerView.load(metadata, launchUrl);

    // 5. Mount Sub-components in Tabs
    const { consolePane, cmiPane, tocPane } = this.playerView.getPaneContainers();
    new DebugConsole(consolePane);
    new CmiInspector(cmiPane);
    this.tocDrawer = new TocDrawer(tocPane);

    // 6. Setup TOC callback for Multi-SCO switching
    this.tocDrawer.setPackage(metadata, (url, _title, _itemId) => {
      this.playerView.setIframeUrl(url);
    });
  }

  reloadCurrentCourse(): void {
    if (!this.currentMetadata) return;
    const version = this.currentMetadata.manifest.version;

    // Re-bind engine
    if (version === '2004') {
      new Scorm2004Engine();
    } else {
      new Scorm12Engine();
    }

    // Reload iframe
    const iframe = document.getElementById('scorm-iframe') as HTMLIFrameElement;
    if (iframe) {
      iframe.src = iframe.src;
    }
  }
}

// Bootstrap Application on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new ScormApp();
  app.start().catch((err) => console.error('App initialization error:', err));
});
