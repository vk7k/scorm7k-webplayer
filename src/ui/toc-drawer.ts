// Table of Contents (TOC) Component for Multi-SCO navigation & Package Diagnostics
import type { ScormManifestItem, ScormPackageMetadata } from '../types/scorm';
import { VirtualFS } from '../core/virtual-fs';
import { renderIcon } from './icons';

export type OnSelectScoCallback = (url: string, title: string, itemId: string) => void;

function formatBytes(bytes: number): string {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export class TocDrawer {
  private container: HTMLElement;
  private metadata: ScormPackageMetadata | null = null;
  private activeItemId = '';
  private onSelectSco: OnSelectScoCallback | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  public setPackage(metadata: ScormPackageMetadata, onSelect: OnSelectScoCallback): void {
    this.metadata = metadata;
    this.onSelectSco = onSelect;
    this.render();
  }

  public setActiveItem(itemId: string): void {
    this.activeItemId = itemId;
    this.render();
  }

  public render(): void {
    if (!this.metadata) {
      this.container.innerHTML = `
        <div class="p-4 text-center text-xs text-slate-500 font-sans">
          No hay información de paquete disponible.
        </div>
      `;
      return;
    }

    const manifest = this.metadata.manifest;
    const org = manifest.organizations.find((o) => o.identifier === manifest.defaultOrganizationId) || manifest.organizations[0];

    const sizeBytes = this.metadata.size;
    const formattedSize = formatBytes(sizeBytes);
    const fileCount = this.metadata.fileCount;

    // Determine performance advice based on size
    let perfBadge = '';
    if (sizeBytes > 100 * 1024 * 1024) {
      perfBadge = `
        <div class="p-2.5 bg-amber-950/40 border border-amber-800/50 rounded-lg text-amber-300 text-[11px] flex items-start gap-2">
          <span class="shrink-0 mt-0.5">${renderIcon('alert', 'w-3.5 h-3.5 text-amber-400')}</span>
          <div>
            <strong class="block font-semibold">Paquete muy pesado (${formattedSize})</strong>
            <span>Contiene recursos pesados (videos/audios). En equipos de gama baja o con poca RAM puede requerir más tiempo al cambiar de módulo.</span>
          </div>
        </div>
      `;
    } else if (sizeBytes > 30 * 1024 * 1024) {
      perfBadge = `
        <div class="p-2.5 bg-sky-950/40 border border-sky-800/50 rounded-lg text-sky-300 text-[11px] flex items-start gap-2">
          <span class="shrink-0 mt-0.5">${renderIcon('database', 'w-3.5 h-3.5 text-sky-400')}</span>
          <div>
            <strong class="block font-semibold">Tamaño moderado (${formattedSize})</strong>
            <span>Carga fluida en la mayoría de navegadores y equipos estándar.</span>
          </div>
        </div>
      `;
    } else {
      perfBadge = `
        <div class="p-2 bg-emerald-950/40 border border-emerald-800/50 rounded-lg text-emerald-300 text-[11px] flex items-center gap-2">
          <span class="shrink-0">${renderIcon('check', 'w-3.5 h-3.5 text-emerald-400')}</span>
          <div>
            <span><strong>Ligero (${formattedSize})</strong> • Carga ultrarrápida en memoria local.</span>
          </div>
        </div>
      `;
    }

    this.container.innerHTML = `
      <div class="flex flex-col h-full bg-slate-900 border-l border-slate-800 text-slate-200">
        <!-- Header -->
        <div class="flex items-center justify-between px-3 py-2.5 bg-slate-950 border-b border-slate-800">
          <div class="flex items-center gap-2">
            <span class="text-indigo-400">${renderIcon('tree', 'w-4 h-4')}</span>
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-300">Módulos del Curso (TOC)</h2>
          </div>
        </div>

        <!-- Package Weight & Diagnostic Card -->
        <div class="p-3 bg-slate-950/60 border-b border-slate-800 space-y-2 text-xs">
          <div class="flex items-center justify-between">
            <span class="text-slate-400 font-medium">Peso total en memoria:</span>
            <span class="text-slate-100 font-mono font-bold">${formattedSize}</span>
          </div>
          <div class="flex items-center justify-between text-[11px] text-slate-500">
            <span>Archivos empaquetados:</span>
            <span class="font-mono text-slate-400">${fileCount} archivos</span>
          </div>
          ${perfBadge}
        </div>

        <!-- Organization Title -->
        ${org ? `
        <div class="px-3 py-2 bg-slate-950/30 border-b border-slate-800/80 text-xs">
          <span class="text-slate-500 text-[10px] uppercase font-bold tracking-wider block">Estructura del Curso:</span>
          <span class="text-sky-300 font-semibold truncate block" title="${org.title}">${org.title}</span>
        </div>
        ` : ''}

        <!-- Items Tree -->
        <div class="flex-1 overflow-y-auto p-2 space-y-1 text-xs font-sans">
          ${org && org.items.length > 0 ? this.renderItems(org.items) : `
            <div class="p-4 text-center text-xs text-slate-500 font-sans">
              Curso de módulo único (Single SCO).
            </div>
          `}
        </div>
      </div>
    `;

    this.bindEvents();
  }

  private renderItems(items: ScormManifestItem[], depth = 0): string {
    let html = '';
    for (const item of items) {
      const isLaunchable = !!item.href;
      const isActive = item.identifier === this.activeItemId;
      const paddingLeft = depth * 14 + 8;

      const itemClass = isActive
        ? 'bg-sky-600/30 text-sky-200 border-sky-500/50 font-semibold'
        : isLaunchable
        ? 'hover:bg-slate-800/80 text-slate-300 border-transparent cursor-pointer'
        : 'text-slate-500 border-transparent cursor-default';

      html += `
        <div 
          class="toc-item flex items-center justify-between p-2 rounded-lg border transition ${itemClass}"
          style="padding-left: ${paddingLeft}px;"
          data-item-id="${item.identifier}"
          data-href="${item.href || ''}"
          data-title="${item.title}"
        >
          <div class="flex items-center gap-2 truncate">
            <span class="${isLaunchable ? 'text-sky-400' : 'text-slate-600'}">
              ${renderIcon(isLaunchable ? 'file' : 'folder', 'w-3.5 h-3.5')}
            </span>
            <span class="truncate">${item.title}</span>
          </div>
          ${isLaunchable ? `<span class="text-[10px] text-slate-500 uppercase font-mono px-1 bg-slate-950/60 rounded">SCO</span>` : ''}
        </div>
      `;

      if (item.children && item.children.length > 0) {
        html += this.renderItems(item.children, depth + 1);
      }
    }
    return html;
  }

  private bindEvents(): void {
    if (!this.metadata) return;
    const pkgId = this.metadata.id;

    this.container.querySelectorAll('.toc-item').forEach((el) => {
      el.addEventListener('click', () => {
        const href = (el as HTMLElement).dataset.href;
        const title = (el as HTMLElement).dataset.title || '';
        const itemId = (el as HTMLElement).dataset.itemId || '';

        if (href && this.onSelectSco) {
          const virtualUrl = VirtualFS.getVirtualUrl(pkgId, href);
          this.activeItemId = itemId;
          this.onSelectSco(virtualUrl, title, itemId);
          this.render();
        }
      });
    });
  }
}
