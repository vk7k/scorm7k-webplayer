// Dropzone & Package Loader Screen
import { VirtualFS } from '../core/virtual-fs';
import { ManifestParser } from '../core/manifest-parser';
import { SampleLoader } from './sample-loader';
import type { ScormPackageMetadata } from '../types/scorm';
import { renderIcon } from './icons';

export type OnPackageLoadedCallback = (metadata: ScormPackageMetadata, launchUrl: string) => void;

export class DropzoneView {
  private container: HTMLElement;
  private onPackageLoaded: OnPackageLoadedCallback | null = null;
  private isProcessing = false;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  public setCallback(cb: OnPackageLoadedCallback): void {
    this.onPackageLoaded = cb;
  }

  public async render(): Promise<void> {
    const savedPackages = await VirtualFS.listSavedPackages();

    this.container.innerHTML = `
      <div class="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 md:p-8 font-sans">
        <!-- Top App Bar -->
        <header class="max-w-6xl mx-auto w-full flex items-center justify-between pb-6 border-b border-slate-800/80">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
              <span class="text-white">${renderIcon('layers', 'w-6 h-6')}</span>
            </div>
            <div>
              <h1 class="text-xl font-black tracking-tight text-white flex items-center gap-2">
                SCORM7K <span class="text-xs px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/30">100% Web Player</span>
              </h1>
              <p class="text-xs text-slate-400">Reproductor y depurador SCORM 1.2 & 2004 sin servidor backend</p>
              <p class="text-[11px] text-slate-500 mt-0.5">vibecodeado con ❤ por <a href="https://victormellado.cl" target="_blank" rel="noopener noreferrer" class="text-sky-400 hover:underline">vk7k</a> con Antigravity - <a href="https://victormellado.cl" target="_blank" rel="noopener noreferrer" class="text-slate-400 hover:text-sky-400 hover:underline">victormellado.cl</a></p>
            </div>
          </div>

          <div class="hidden sm:flex items-center gap-3 text-xs text-slate-400">
            <span class="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-full border border-slate-800">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Service Worker Activo
            </span>
          </div>
        </header>

        <!-- Main Content Grid -->
        <main class="max-w-6xl mx-auto w-full my-8 space-y-8 flex-1">
          <!-- Drop Area -->
          <div 
            id="drop-target"
            class="relative group border-2 border-dashed border-slate-700 hover:border-sky-500/80 rounded-2xl p-8 md:p-12 text-center bg-slate-900/40 hover:bg-slate-900/80 transition-all duration-300 cursor-pointer shadow-2xl flex flex-col items-center justify-center gap-4"
          >
            <input id="zip-file-input" type="file" accept=".zip" class="hidden" />
            <input id="folder-input" type="file" webkitdirectory directory multiple class="hidden" />

            <div class="w-16 h-16 rounded-2xl bg-slate-800 group-hover:bg-sky-600/20 border border-slate-700 group-hover:border-sky-500/50 flex items-center justify-center text-sky-400 transition-all transform group-hover:scale-110">
              ${renderIcon('upload', 'w-8 h-8')}
            </div>

            <div class="space-y-1">
              <h2 class="text-lg md:text-xl font-bold text-slate-100">
                Arrastra y suelta tu paquete SCORM aquí
              </h2>
              <p class="text-xs md:text-sm text-slate-400 max-w-md">
                Soporta archivos <strong>.ZIP</strong> comprimidos o <strong>Carpetas</strong> descomprimidas de SCORM 1.2 y SCORM 2004.
              </p>
            </div>

            <!-- Action Buttons -->
            <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button 
                id="btn-select-zip" 
                type="button" 
                class="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs md:text-sm font-semibold shadow-lg shadow-sky-600/30 flex items-center gap-2 transition"
              >
                ${renderIcon('file', 'w-4 h-4')}
                Seleccionar Archivo .ZIP
              </button>

              <button 
                id="btn-select-folder" 
                type="button" 
                class="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs md:text-sm font-semibold flex items-center gap-2 transition"
              >
                ${renderIcon('folder', 'w-4 h-4 text-amber-400')}
                Seleccionar Carpeta Local
              </button>
            </div>

            <!-- Progress Bar Overlay -->
            <div id="upload-progress-box" class="hidden w-full max-w-md mt-4 space-y-2">
              <div class="flex justify-between text-xs text-slate-400">
                <span id="progress-status">Descomprimiendo en el navegador...</span>
                <span id="progress-percent">0%</span>
              </div>
              <div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div id="progress-bar-fill" class="h-full bg-sky-500 w-0 transition-all duration-200"></div>
              </div>
            </div>
          </div>

          <!-- Section: 1-Click Sample Courses -->
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <span class="text-amber-400">${renderIcon('sparkles', 'w-4 h-4')}</span>
                Cursos de Prueba Listos para Ejecutar
              </h3>
              <span class="text-xs text-slate-500">Prueba inmediata con 1 clic</span>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- Sample 1 -->
              <div class="p-4 bg-slate-900 border border-slate-800 rounded-xl hover:border-sky-500/50 transition flex flex-col justify-between gap-4">
                <div class="space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-sky-950 text-sky-400 border border-sky-800">SCORM 1.2</span>
                    <span class="text-xs text-slate-400">Evaluación & Cuestionario</span>
                  </div>
                  <h4 class="font-bold text-sm text-slate-100">🛡️ Ciberseguridad y Buenas Prácticas</h4>
                  <p class="text-xs text-slate-400 line-clamp-2">
                    Curso interactivo con seguimiento de progreso, reanudación desde suspend_data y reporte de puntaje hacia la API LMSInitialize/LMSSetValue.
                  </p>
                </div>
                <button 
                  id="btn-load-sample-12"
                  class="w-full py-2 bg-slate-800 hover:bg-sky-600 text-slate-200 hover:text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition"
                >
                  ${renderIcon('play', 'w-3.5 h-3.5')}
                  Cargar SCORM 1.2 Demo
                </button>
              </div>

              <!-- Sample 2 -->
              <div class="p-4 bg-slate-900 border border-slate-800 rounded-xl hover:border-purple-500/50 transition flex flex-col justify-between gap-4">
                <div class="space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-purple-950 text-purple-400 border border-purple-800">SCORM 2004</span>
                    <span class="text-xs text-slate-400">Multi-SCO / Módulos</span>
                  </div>
                  <h4 class="font-bold text-sm text-slate-100">🤖 Fundamentos de IA Moderna</h4>
                  <p class="text-xs text-slate-400 line-clamp-2">
                    Curso estructurado en múltiples objetos de aprendizaje (Multi-SCO) con seguimiento de completitud SCORM 2004 (3rd Edition).
                  </p>
                </div>
                <button 
                  id="btn-load-sample-2004"
                  class="w-full py-2 bg-slate-800 hover:bg-purple-600 text-slate-200 hover:text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition"
                >
                  ${renderIcon('play', 'w-3.5 h-3.5')}
                  Cargar SCORM 2004 Demo
                </button>
              </div>
            </div>
          </div>

          <!-- Section: Recent / Saved Packages in IndexedDB -->
          ${savedPackages.length > 0 ? `
          <div class="space-y-3">
            <h3 class="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <span class="text-sky-400">${renderIcon('database', 'w-4 h-4')}</span>
              Cursos Guardados en el Navegador (${savedPackages.length})
            </h3>
            <div class="divide-y divide-slate-800/80 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              ${savedPackages.map((pkg) => `
                <div class="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-800/40 transition">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2 mb-1">
                      <span class="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-slate-800 text-slate-300 border border-slate-700">
                        SCORM ${pkg.manifest.version}
                      </span>
                      <h4 class="text-xs md:text-sm font-semibold text-slate-200 truncate" title="${pkg.name}">${pkg.name}</h4>
                    </div>
                    <div class="flex items-center gap-3 text-[11px] text-slate-500">
                      <span>${(pkg.size / 1024).toFixed(1)} KB</span>
                      <span>•</span>
                      <span>${pkg.fileCount} archivos</span>
                      <span>•</span>
                      <span>${new Date(pkg.uploadedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button 
                      class="btn-launch-saved px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                      data-pkg-id="${pkg.id}"
                    >
                      ${renderIcon('play', 'w-3 h-3')}
                      Abrir
                    </button>
                    <button 
                      class="btn-delete-saved p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                      data-pkg-id="${pkg.id}"
                      title="Eliminar curso del navegador"
                    >
                      ${renderIcon('trash', 'w-4 h-4')}
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          ` : ''}

          <!-- Feature Cards / Tech Highlights -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 text-xs">
            <div class="p-4 bg-slate-900/50 border border-slate-800 rounded-xl space-y-1">
              <span class="font-bold text-sky-400 flex items-center gap-1.5">
                ${renderIcon('check', 'w-3.5 h-3.5')}
                100% Servidor Estático
              </span>
              <p class="text-slate-400">Funciona directamente desde Nginx, Apache o GitHub Pages sin Node ni PHP.</p>
            </div>
            <div class="p-4 bg-slate-900/50 border border-slate-800 rounded-xl space-y-1">
              <span class="font-bold text-emerald-400 flex items-center gap-1.5">
                ${renderIcon('check', 'w-3.5 h-3.5')}
                Privacidad Total
              </span>
              <p class="text-slate-400">Tus archivos nunca viajan a ningún servidor remoto; todo se procesa en el cliente.</p>
            </div>
            <div class="p-4 bg-slate-900/50 border border-slate-800 rounded-xl space-y-1">
              <span class="font-bold text-purple-400 flex items-center gap-1.5">
                ${renderIcon('check', 'w-3.5 h-3.5')}
                Consola y CMI en Vivo
              </span>
              <p class="text-slate-400">Depuración en tiempo real de llamadas API, errores, puntuaciones y suspend_data.</p>
            </div>
          </div>
        </main>

        <!-- Footer -->
        <footer class="max-w-6xl mx-auto w-full pt-6 border-t border-slate-800/80 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>SCORM7K Web Player • Herramienta de pruebas SCORM 1.2 & 2004 Client-Side</span>
          <span class="text-[11px] text-slate-500">vibecodeado con ❤ por <a href="https://victormellado.cl" target="_blank" rel="noopener noreferrer" class="text-sky-400 hover:underline">vk7k</a> con Antigravity - <a href="https://victormellado.cl" target="_blank" rel="noopener noreferrer" class="text-slate-400 hover:text-sky-400 hover:underline">victormellado.cl</a></span>
        </footer>
      </div>
    `;

    this.bindEvents();
  }

  private bindEvents(): void {
    const dropTarget = this.container.querySelector('#drop-target') as HTMLElement | null;
    const zipInput = this.container.querySelector('#zip-file-input') as HTMLInputElement;
    const folderInput = this.container.querySelector('#folder-input') as HTMLInputElement;
    const btnSelectZip = this.container.querySelector('#btn-select-zip');
    const btnSelectFolder = this.container.querySelector('#btn-select-folder');

    // Trigger file inputs
    btnSelectZip?.addEventListener('click', (e) => {
      e.stopPropagation();
      zipInput?.click();
    });

    btnSelectFolder?.addEventListener('click', (e) => {
      e.stopPropagation();
      folderInput?.click();
    });

    dropTarget?.addEventListener('click', () => {
      zipInput?.click();
    });

    // File input changes
    zipInput?.addEventListener('change', async () => {
      if (zipInput.files && zipInput.files[0]) {
        await this.handleZipFile(zipInput.files[0]);
      }
    });

    folderInput?.addEventListener('change', async () => {
      if (folderInput.files && folderInput.files.length > 0) {
        await this.handleDirectoryFiles(folderInput.files);
      }
    });

    // Drag & Drop events
    ['dragenter', 'dragover'].forEach((eventName) => {
      dropTarget?.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropTarget.classList.add('border-sky-400', 'bg-slate-900');
      });
    });

    ['dragleave', 'drop'].forEach((eventName) => {
      dropTarget?.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropTarget.classList.remove('border-sky-400', 'bg-slate-900');
      });
    });

    dropTarget?.addEventListener('drop', async (e: Event) => {
      const dragEvent = e as DragEvent;
      const dt = dragEvent.dataTransfer;
      if (!dt) return;

      if (dt.files && dt.files.length > 0) {
        const file = dt.files[0];
        if (file.name.endsWith('.zip')) {
          await this.handleZipFile(file);
        } else {
          // Process multiple files or folder
          await this.handleDirectoryFiles(dt.files);
        }
      }
    });

    // Sample Loaders
    this.container.querySelector('#btn-load-sample-12')?.addEventListener('click', async () => {
      this.showProgress('Generando y cargando paquete SCORM 1.2...');
      const metadata = await SampleLoader.loadSample12();
      this.hideProgress();
      if (this.onPackageLoaded) {
        const virtualUrl = VirtualFS.getVirtualUrl(metadata.id, metadata.launchPath);
        this.onPackageLoaded(metadata, virtualUrl);
      }
    });

    this.container.querySelector('#btn-load-sample-2004')?.addEventListener('click', async () => {
      this.showProgress('Generando y cargando paquete SCORM 2004...');
      const metadata = await SampleLoader.loadSample2004();
      this.hideProgress();
      if (this.onPackageLoaded) {
        const virtualUrl = VirtualFS.getVirtualUrl(metadata.id, metadata.launchPath);
        this.onPackageLoaded(metadata, virtualUrl);
      }
    });

    // Saved packages action buttons
    this.container.querySelectorAll('.btn-launch-saved').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pkgId = (btn as HTMLElement).dataset.pkgId;
        if (!pkgId) return;
        const metadata = await VirtualFS.getPackageMetadata(pkgId);
        if (metadata && this.onPackageLoaded) {
          const virtualUrl = VirtualFS.getVirtualUrl(metadata.id, metadata.launchPath);
          this.onPackageLoaded(metadata, virtualUrl);
        }
      });
    });

    this.container.querySelectorAll('.btn-delete-saved').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pkgId = (btn as HTMLElement).dataset.pkgId;
        if (!pkgId) return;
        if (confirm('¿Eliminar este curso del almacenamiento local?')) {
          await VirtualFS.deletePackage(pkgId);
          await this.render();
        }
      });
    });
  }

  private async handleZipFile(file: File): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      this.showProgress('Leyendo archivo ZIP...', 10);
      const buffer = await file.arrayBuffer();

      this.showProgress('Descomprimiendo en memoria...', 30);
      const filesMap = await VirtualFS.extractZip(buffer, (pct) => {
        this.showProgress('Descomprimiendo archivos...', Math.round(30 + pct * 0.4));
      });

      await this.processExtractedFiles(file.name.replace(/\.zip$/i, ''), filesMap, file.size);
    } catch (err: any) {
      alert(`Error al procesar el archivo ZIP: ${err.message || err}`);
      console.error(err);
    } finally {
      this.isProcessing = false;
      this.hideProgress();
    }
  }

  private async handleDirectoryFiles(fileList: FileList): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      this.showProgress('Leyendo carpeta...', 20);
      const filesMap = await VirtualFS.readDirectoryFileList(fileList, (pct) => {
        this.showProgress('Leyendo archivos locales...', Math.round(20 + pct * 0.5));
      });

      let folderName = 'Carpeta SCORM';
      if (fileList[0] && fileList[0].webkitRelativePath) {
        folderName = fileList[0].webkitRelativePath.split('/')[0] || 'Carpeta SCORM';
      }

      await this.processExtractedFiles(folderName, filesMap, 0);
    } catch (err: any) {
      alert(`Error al procesar la carpeta: ${err.message || err}`);
      console.error(err);
    } finally {
      this.isProcessing = false;
      this.hideProgress();
    }
  }

  private async processExtractedFiles(name: string, filesMap: Map<string, Uint8Array>, totalSize: number): Promise<void> {
    this.showProgress('Buscando imsmanifest.xml...', 75);

    // Look for imsmanifest.xml
    let manifestPath = 'imsmanifest.xml';
    if (!filesMap.has(manifestPath)) {
      // Find case-insensitive or nested manifest
      for (const p of filesMap.keys()) {
        if (p.toLowerCase().endsWith('imsmanifest.xml')) {
          manifestPath = p;
          break;
        }
      }
    }

    let manifestXml: string | null = null;
    if (filesMap.has(manifestPath)) {
      manifestXml = await VirtualFS.readFileAsText('', manifestPath, filesMap);
    }

    const packageId = `pkg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    this.showProgress('Guardando en almacenamiento local (IndexedDB)...', 85);
    await VirtualFS.savePackageFiles(packageId, filesMap);

    let manifest = manifestXml ? ManifestParser.parse(manifestXml) : null;
    if (!manifest) {
      // Create fallback manifest if not found
      let entryFile = 'index.html';
      for (const p of filesMap.keys()) {
        if (p.endsWith('.html') || p.endsWith('.htm')) {
          entryFile = p;
          break;
        }
      }
      manifest = {
        version: '1.2',
        schemaVersion: '1.2',
        title: name,
        organizations: [],
        resources: { main: { href: entryFile, type: 'webcontent', scormType: 'sco' } },
        defaultLaunchUrl: entryFile
      };
    }

    const metadata: ScormPackageMetadata = {
      id: packageId,
      name: manifest.title || name,
      size: totalSize || Array.from(filesMap.values()).reduce((acc, f) => acc + f.byteLength, 0),
      fileCount: filesMap.size,
      uploadedAt: Date.now(),
      manifest,
      launchPath: manifest.defaultLaunchUrl || 'index.html'
    };

    await VirtualFS.savePackageMetadata(metadata);
    this.showProgress('¡Listo para reproducir!', 100);

    if (this.onPackageLoaded) {
      const virtualUrl = VirtualFS.getVirtualUrl(packageId, metadata.launchPath);
      this.onPackageLoaded(metadata, virtualUrl);
    }
  }

  private showProgress(text: string, percent = 0): void {
    const box = this.container.querySelector('#upload-progress-box');
    const status = this.container.querySelector('#progress-status');
    const pct = this.container.querySelector('#progress-percent');
    const bar = this.container.querySelector('#progress-bar-fill') as HTMLElement;

    if (box) box.classList.remove('hidden');
    if (status) status.textContent = text;
    if (pct) pct.textContent = `${percent}%`;
    if (bar) bar.style.width = `${percent}%`;
  }

  private hideProgress(): void {
    const box = this.container.querySelector('#upload-progress-box');
    if (box) box.classList.add('hidden');
  }
}
