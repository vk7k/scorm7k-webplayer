// Table of Contents (TOC) Component for Multi-SCO navigation
import type { ScormManifest, ScormManifestItem } from '../types/scorm';
import { VirtualFS } from '../core/virtual-fs';
import { renderIcon } from './icons';

export type OnSelectScoCallback = (url: string, title: string, itemId: string) => void;

export class TocDrawer {
  private container: HTMLElement;
  private manifest: ScormManifest | null = null;
  private packageId = '';
  private activeItemId = '';
  private onSelectSco: OnSelectScoCallback | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  public setManifest(packageId: string, manifest: ScormManifest, onSelect: OnSelectScoCallback): void {
    this.packageId = packageId;
    this.manifest = manifest;
    this.onSelectSco = onSelect;
    this.render();
  }

  public setActiveItem(itemId: string): void {
    this.activeItemId = itemId;
    this.render();
  }

  public render(): void {
    if (!this.manifest || this.manifest.organizations.length === 0) {
      this.container.innerHTML = `
        <div class="p-4 text-center text-xs text-slate-500 font-sans">
          No hay árbol de contenidos disponible para este curso.
        </div>
      `;
      return;
    }

    const org = this.manifest.organizations.find((o) => o.identifier === this.manifest?.defaultOrganizationId) || this.manifest.organizations[0];

    this.container.innerHTML = `
      <div class="flex flex-col h-full bg-slate-900 border-l border-slate-800 text-slate-200">
        <!-- Header -->
        <div class="flex items-center justify-between px-3 py-2.5 bg-slate-950 border-b border-slate-800">
          <div class="flex items-center gap-2">
            <span class="text-indigo-400">${renderIcon('tree', 'w-4 h-4')}</span>
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-300">Módulos del Curso (TOC)</h2>
          </div>
        </div>

        <div class="p-3 bg-slate-950/50 border-b border-slate-800 text-xs">
          <span class="text-slate-400 font-medium block mb-0.5">Estructura de Organización:</span>
          <span class="text-sky-300 font-semibold">${org.title}</span>
        </div>

        <!-- Items Tree -->
        <div class="flex-1 overflow-y-auto p-2 space-y-1 text-xs font-sans">
          ${this.renderItems(org.items)}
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
    this.container.querySelectorAll('.toc-item').forEach((el) => {
      el.addEventListener('click', () => {
        const href = (el as HTMLElement).dataset.href;
        const title = (el as HTMLElement).dataset.title || '';
        const itemId = (el as HTMLElement).dataset.itemId || '';

        if (href && this.onSelectSco) {
          const virtualUrl = VirtualFS.getVirtualUrl(this.packageId, href);
          this.activeItemId = itemId;
          this.onSelectSco(virtualUrl, title, itemId);
          this.render();
        }
      });
    });
  }
}
