// Player Viewport and Iframe Container
import { CmiStore } from '../core/cmi-store';
import type { ScormPackageMetadata } from '../types/scorm';
import { renderIcon } from './icons';

export function formatBytes(bytes: number): string {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export class PlayerView {
  private container: HTMLElement;
  private currentUrl = '';
  private currentMetadata: ScormPackageMetadata | null = null;
  private activeDevice: 'fit' | 'desktop' | 'tablet' | 'mobile' = 'fit';
  private onReloadRequested: (() => void) | null = null;
  private onBackToHomeRequested: (() => void) | null = null;
  private onUserSimRequested: (() => void) | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    CmiStore.subscribe(() => this.updateStatusBadges());
  }

  public setCallbacks(callbacks: {
    onReload: () => void;
    onBackToHome: () => void;
    onUserSim: () => void;
  }): void {
    this.onReloadRequested = callbacks.onReload;
    this.onBackToHomeRequested = callbacks.onBackToHome;
    this.onUserSimRequested = callbacks.onUserSim;
  }

  public load(metadata: ScormPackageMetadata, url: string): void {
    this.currentMetadata = metadata;
    this.currentUrl = url;
    this.render();
  }

  public setIframeUrl(url: string): void {
    this.currentUrl = url;
    const iframe = this.container.querySelector('#scorm-iframe') as HTMLIFrameElement;
    if (iframe) {
      iframe.src = url;
    }
  }

  public render(): void {
    if (!this.currentMetadata) return;

    const version = this.currentMetadata.manifest.version;
    const versionBadgeClass = version === '2004'
      ? 'bg-purple-900/60 text-purple-300 border-purple-700/60'
      : 'bg-sky-900/60 text-sky-300 border-sky-700/60';

    const formattedSize = formatBytes(this.currentMetadata.size);
    const fileCount = this.currentMetadata.fileCount;

    this.container.innerHTML = `
      <div class="flex flex-col h-full bg-slate-950 text-slate-200">
        <!-- Top Navigation Bar -->
        <header class="h-14 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between gap-3 shrink-0">
          <!-- Left: Home, Version Badge & Course Title -->
          <div class="flex items-center gap-3 min-w-0">
            <button id="btn-back-home" class="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition" title="Volver al Inicio">
              ${renderIcon('folder', 'w-4 h-4')}
            </button>
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${versionBadgeClass}">
                  SCORM ${version}
                </span>
                <h1 class="text-xs md:text-sm font-bold text-slate-100 truncate" title="${this.currentMetadata.name}">
                  ${this.currentMetadata.name}
                </h1>
              </div>
              <p class="text-[10px] text-slate-500 truncate hidden sm:block">vibecodeado con ❤ por <a href="https://victormellado.cl" target="_blank" rel="noopener noreferrer" class="text-slate-400 hover:text-sky-400 hover:underline">vk7k</a> con Antigravity - <a href="https://victormellado.cl" target="_blank" rel="noopener noreferrer" class="text-slate-400 hover:text-sky-400 hover:underline">victormellado.cl</a></p>
            </div>
          </div>

          <!-- Middle: Status Badges & Memory Weight Indicator -->
          <div class="hidden lg:flex items-center gap-2">
            <!-- Memory / File Size Badge -->
            <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700" title="Tamaño total del paquete en memoria local/IndexedDB">
              <span class="text-amber-400 font-bold">${formattedSize}</span>
              <span class="text-slate-500">• ${fileCount} archivos</span>
            </div>

            <!-- Score Badge -->
            <div id="badge-score" class="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
              <span>Puntaje:</span>
              <strong id="score-text" class="text-sky-400">--</strong>
            </div>

            <!-- SCORM Status Badge -->
            <div id="badge-status" class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">
              <span class="w-2 h-2 rounded-full bg-slate-500"></span>
              <span id="status-text">Iniciando...</span>
            </div>
          </div>

          <!-- Right: Viewport Controls, User Sim & Fullscreen -->
          <div class="flex items-center gap-1.5">
            <!-- Viewport Presets -->
            <div class="hidden sm:flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800">
              <button id="vp-fit" title="Ajuste Completo (100%)" class="vp-btn p-1.5 rounded text-slate-400 hover:text-white ${this.activeDevice === 'fit' ? 'bg-sky-600 text-white' : ''}">
                ${renderIcon('desktop', 'w-3.5 h-3.5')}
              </button>
              <button id="vp-tablet" title="Tablet (1024x768)" class="vp-btn p-1.5 rounded text-slate-400 hover:text-white ${this.activeDevice === 'tablet' ? 'bg-sky-600 text-white' : ''}">
                ${renderIcon('tablet', 'w-3.5 h-3.5')}
              </button>
              <button id="vp-mobile" title="Móvil (390x844)" class="vp-btn p-1.5 rounded text-slate-400 hover:text-white ${this.activeDevice === 'mobile' ? 'bg-sky-600 text-white' : ''}">
                ${renderIcon('mobile', 'w-3.5 h-3.5')}
              </button>
            </div>

            <!-- User Simulator Button -->
            <button id="btn-open-user-sim" class="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition border border-slate-700">
              ${renderIcon('user', 'w-3.5 h-3.5 text-sky-400')}
              <span class="hidden md:inline">Perfil</span>
            </button>

            <!-- Reload Button -->
            <button id="btn-reload-course" class="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition" title="Reiniciar Curso">
              ${renderIcon('reset', 'w-4 h-4')}
            </button>

            <!-- Fullscreen Button -->
            <button id="btn-fullscreen" class="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition" title="Pantalla Completa">
              ${renderIcon('maximize', 'w-4 h-4')}
            </button>
          </div>
        </header>

        <!-- Main Body: Viewport + Side Panel -->
        <div class="flex-1 flex overflow-hidden">
          <!-- Left: Iframe Viewport Area -->
          <main id="viewport-wrapper" class="flex-1 flex items-center justify-center bg-slate-950 p-2 sm:p-4 overflow-auto relative">
            <div id="iframe-box" class="w-full h-full bg-white rounded-lg shadow-2xl overflow-hidden transition-all duration-300 relative">
              <iframe
                id="scorm-iframe"
                src="${this.currentUrl}"
                class="w-full h-full border-0"
                allow="autoplay; fullscreen; camera; microphone"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads"
              ></iframe>
            </div>
          </main>

          <!-- Right: Tabbed Sidebar (TOC active by default, Console, CMI) -->
          <aside id="side-panel-wrapper" class="w-80 md:w-96 lg:w-[420px] h-full flex flex-col border-l border-slate-800 bg-slate-900 shrink-0">
            <!-- Sidebar Tab Buttons: Módulos active by default -->
            <div class="flex items-center bg-slate-950 border-b border-slate-800 p-1 text-xs">
              <button data-tab="toc" class="tab-btn flex-1 py-1.5 text-center font-semibold rounded text-sky-400 bg-slate-900 border border-slate-800 flex items-center justify-center gap-1.5">
                ${renderIcon('tree', 'w-3.5 h-3.5')}
                <span>Módulos</span>
              </button>
              <button data-tab="console" class="tab-btn flex-1 py-1.5 text-center font-semibold rounded text-slate-400 hover:text-slate-200 flex items-center justify-center gap-1.5">
                ${renderIcon('terminal', 'w-3.5 h-3.5')}
                <span>Consola API</span>
              </button>
              <button data-tab="cmi" class="tab-btn flex-1 py-1.5 text-center font-semibold rounded text-slate-400 hover:text-slate-200 flex items-center justify-center gap-1.5">
                ${renderIcon('database', 'w-3.5 h-3.5')}
                <span>Variables CMI</span>
              </button>
            </div>

            <!-- Tab Content Containers -->
            <div class="flex-1 overflow-hidden relative">
              <div id="tab-pane-toc" class="tab-pane h-full"></div>
              <div id="tab-pane-console" class="tab-pane h-full hidden"></div>
              <div id="tab-pane-cmi" class="tab-pane h-full hidden"></div>
            </div>
          </aside>
        </div>
      </div>
    `;

    this.bindEvents();
    this.updateStatusBadges();
  }

  private bindEvents(): void {
    // Back to home
    const backBtn = this.container.querySelector('#btn-back-home');
    backBtn?.addEventListener('click', () => {
      if (this.onBackToHomeRequested) this.onBackToHomeRequested();
    });

    // Reload
    const reloadBtn = this.container.querySelector('#btn-reload-course');
    reloadBtn?.addEventListener('click', () => {
      if (this.onReloadRequested) {
        this.onReloadRequested();
      } else {
        const iframe = this.container.querySelector('#scorm-iframe') as HTMLIFrameElement;
        if (iframe) iframe.src = this.currentUrl;
      }
    });

    // User Sim
    const userSimBtn = this.container.querySelector('#btn-open-user-sim');
    userSimBtn?.addEventListener('click', () => {
      if (this.onUserSimRequested) this.onUserSimRequested();
    });

    // Fullscreen
    const fullBtn = this.container.querySelector('#btn-fullscreen');
    fullBtn?.addEventListener('click', () => {
      const box = this.container.querySelector('#iframe-box');
      if (box) {
        if (!document.fullscreenElement) {
          box.requestFullscreen().catch((err) => console.error(err));
        } else {
          document.exitFullscreen().catch((err) => console.error(err));
        }
      }
    });

    // Viewport presets
    const vpFit = this.container.querySelector('#vp-fit');
    const vpTablet = this.container.querySelector('#vp-tablet');
    const vpMobile = this.container.querySelector('#vp-mobile');
    const iframeBox = this.container.querySelector('#iframe-box') as HTMLElement;

    const setViewport = (device: 'fit' | 'desktop' | 'tablet' | 'mobile') => {
      this.activeDevice = device;
      this.container.querySelectorAll('.vp-btn').forEach((b) => {
        b.classList.remove('bg-sky-600', 'text-white');
      });

      if (device === 'fit') {
        vpFit?.classList.add('bg-sky-600', 'text-white');
        iframeBox.style.width = '100%';
        iframeBox.style.height = '100%';
        iframeBox.style.maxWidth = '100%';
        iframeBox.style.maxHeight = '100%';
      } else if (device === 'tablet') {
        vpTablet?.classList.add('bg-sky-600', 'text-white');
        iframeBox.style.width = '1024px';
        iframeBox.style.height = '768px';
        iframeBox.style.maxWidth = '1024px';
        iframeBox.style.maxHeight = '768px';
      } else if (device === 'mobile') {
        vpMobile?.classList.add('bg-sky-600', 'text-white');
        iframeBox.style.width = '390px';
        iframeBox.style.height = '844px';
        iframeBox.style.maxWidth = '390px';
        iframeBox.style.maxHeight = '844px';
      }
    };

    vpFit?.addEventListener('click', () => setViewport('fit'));
    vpTablet?.addEventListener('click', () => setViewport('tablet'));
    vpMobile?.addEventListener('click', () => setViewport('mobile'));

    // Tab buttons
    const tabButtons = this.container.querySelectorAll('.tab-btn');
    const tabPanes = this.container.querySelectorAll('.tab-pane');

    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = (btn as HTMLElement).dataset.tab;
        tabButtons.forEach((b) => {
          b.className = 'tab-btn flex-1 py-1.5 text-center font-semibold rounded text-slate-400 hover:text-slate-200 flex items-center justify-center gap-1.5';
        });
        btn.className = 'tab-btn flex-1 py-1.5 text-center font-semibold rounded text-sky-400 bg-slate-900 border border-slate-800 flex items-center justify-center gap-1.5';

        tabPanes.forEach((pane) => pane.classList.add('hidden'));
        const activePane = this.container.querySelector(`#tab-pane-${tab}`);
        activePane?.classList.remove('hidden');
      });
    });
  }

  private updateStatusBadges(): void {
    const statusEl = this.container.querySelector('#status-text');
    const statusBadge = this.container.querySelector('#badge-status');
    const scoreEl = this.container.querySelector('#score-text');
    if (!statusEl || !statusBadge || !scoreEl) return;

    const version = this.currentMetadata?.manifest.version || '1.2';
    let status = 'not attempted';
    let score = '--';

    if (version === '1.2') {
      status = CmiStore.get('cmi.core.lesson_status') || 'not attempted';
      const rawScore = CmiStore.get('cmi.core.score.raw');
      if (rawScore) score = `${rawScore}%`;
    } else {
      const completion = CmiStore.get('cmi.completion_status') || 'unknown';
      const success = CmiStore.get('cmi.success_status') || 'unknown';
      status = success !== 'unknown' ? success : completion;

      const raw = CmiStore.get('cmi.score.raw');
      const scaled = CmiStore.get('cmi.score.scaled');
      if (raw) score = `${raw}%`;
      else if (scaled) score = `${Math.round(parseFloat(scaled) * 100)}%`;
    }

    statusEl.textContent = status.toUpperCase();
    scoreEl.textContent = score;

    // Status colors
    if (status === 'passed' || status === 'completed') {
      statusBadge.className = 'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-400 border border-emerald-700';
    } else if (status === 'failed') {
      statusBadge.className = 'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-950 text-rose-400 border border-rose-700';
    } else if (status === 'incomplete') {
      statusBadge.className = 'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-950 text-amber-400 border border-amber-700';
    } else {
      statusBadge.className = 'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700';
    }
  }

  public getPaneContainers(): { consolePane: HTMLElement; cmiPane: HTMLElement; tocPane: HTMLElement } {
    return {
      consolePane: this.container.querySelector('#tab-pane-console') as HTMLElement,
      cmiPane: this.container.querySelector('#tab-pane-cmi') as HTMLElement,
      tocPane: this.container.querySelector('#tab-pane-toc') as HTMLElement
    };
  }
}
