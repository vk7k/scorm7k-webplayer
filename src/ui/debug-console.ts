// Debug Console Component: live table of SCORM calls, filters and inspector
import { ScormLogger } from '../core/logger';
import type { ScormLogEntry } from '../types/scorm';
import { renderIcon } from './icons';

export class DebugConsole {
  private container: HTMLElement;
  private currentFilter: 'all' | 'get' | 'set' | 'commit' | 'lifecycle' | 'error' = 'all';
  private searchQuery = '';

  constructor(container: HTMLElement) {
    this.container = container;
    this.render();
    this.bindEvents();
    ScormLogger.subscribe(() => this.updateTable());
  }

  public render(): void {
    this.container.innerHTML = `
      <div class="flex flex-col h-full bg-slate-900 border-l border-slate-800 text-slate-200">
        <!-- Console Header -->
        <div class="flex items-center justify-between px-3 py-2.5 bg-slate-950 border-b border-slate-800">
          <div class="flex items-center gap-2">
            <span class="text-sky-400">${renderIcon('terminal', 'w-4 h-4')}</span>
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-300">SCORM API Console</h2>
            <span id="log-count-badge" class="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-800 text-slate-400 rounded-full">0</span>
          </div>

          <div class="flex items-center gap-1">
            <button id="btn-export-json" title="Exportar JSON" class="p-1 text-slate-400 hover:text-sky-400 hover:bg-slate-800 rounded transition">
              ${renderIcon('download', 'w-3.5 h-3.5')}
            </button>
            <button id="btn-clear-logs" title="Limpiar Consola" class="p-1 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded transition">
              ${renderIcon('trash', 'w-3.5 h-3.5')}
            </button>
          </div>
        </div>

        <!-- Filter & Search Toolbar -->
        <div class="p-2 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center gap-1.5 text-xs">
          <div class="relative flex-1 min-w-[120px]">
            <input 
              id="log-search-input" 
              type="text" 
              placeholder="Buscar variable o método..." 
              class="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div class="flex items-center gap-1 bg-slate-950 p-0.5 rounded border border-slate-800">
            <button data-filter="all" class="filter-btn px-2 py-0.5 rounded text-[11px] font-medium bg-sky-600 text-white">Todos</button>
            <button data-filter="get" class="filter-btn px-2 py-0.5 rounded text-[11px] font-medium text-slate-400 hover:text-slate-200">Get</button>
            <button data-filter="set" class="filter-btn px-2 py-0.5 rounded text-[11px] font-medium text-slate-400 hover:text-slate-200">Set</button>
            <button data-filter="commit" class="filter-btn px-2 py-0.5 rounded text-[11px] font-medium text-slate-400 hover:text-slate-200">Commit</button>
            <button data-filter="lifecycle" class="filter-btn px-2 py-0.5 rounded text-[11px] font-medium text-slate-400 hover:text-slate-200">Init/End</button>
            <button data-filter="error" class="filter-btn px-2 py-0.5 rounded text-[11px] font-medium text-slate-400 hover:text-red-400">Errores</button>
          </div>
        </div>

        <!-- Logs Table List -->
        <div id="logs-table-container" class="flex-1 overflow-y-auto font-mono text-[11px]">
          <div class="text-center py-8 text-slate-500 text-xs font-sans">
            Esperando llamadas a la API SCORM...
          </div>
        </div>

        <!-- Detail Modal Container -->
        <div id="log-detail-modal" class="hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-slate-900 border border-slate-700 rounded-xl max-w-xl w-full p-5 shadow-2xl">
            <div class="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 class="font-bold text-sm text-slate-200 flex items-center gap-2">
                <span class="text-sky-400">${renderIcon('file', 'w-4 h-4')}</span>
                Detalle de Llamada SCORM
              </h3>
              <button id="close-modal-btn" class="text-slate-400 hover:text-white p-1">
                ${renderIcon('x', 'w-4 h-4')}
              </button>
            </div>
            <div id="modal-content" class="py-4 space-y-3 font-mono text-xs max-h-[70vh] overflow-y-auto"></div>
          </div>
        </div>
      </div>
    `;
  }

  private bindEvents(): void {
    // Search input
    const searchInput = this.container.querySelector('#log-search-input') as HTMLInputElement;
    searchInput?.addEventListener('input', (e) => {
      this.searchQuery = (e.target as HTMLInputElement).value.toLowerCase();
      this.updateTable();
    });

    // Filter buttons
    const filterButtons = this.container.querySelectorAll('.filter-btn');
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterButtons.forEach((b) => {
          b.className = 'filter-btn px-2 py-0.5 rounded text-[11px] font-medium text-slate-400 hover:text-slate-200';
        });
        btn.className = 'filter-btn px-2 py-0.5 rounded text-[11px] font-medium bg-sky-600 text-white';
        this.currentFilter = (btn as HTMLElement).dataset.filter as any;
        this.updateTable();
      });
    });

    // Clear logs
    const clearBtn = this.container.querySelector('#btn-clear-logs');
    clearBtn?.addEventListener('click', () => {
      ScormLogger.clear();
      this.updateTable();
    });

    // Export JSON
    const exportBtn = this.container.querySelector('#btn-export-json');
    exportBtn?.addEventListener('click', () => {
      const json = ScormLogger.exportAsJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scorm-api-logs-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    // Close detail modal
    const closeBtn = this.container.querySelector('#close-modal-btn');
    closeBtn?.addEventListener('click', () => {
      this.hideDetailModal();
    });
  }

  private updateTable(): void {
    const tableContainer = this.container.querySelector('#logs-table-container');
    const badge = this.container.querySelector('#log-count-badge');
    if (!tableContainer) return;

    let logs = ScormLogger.getLogs();
    if (badge) badge.textContent = String(logs.length);

    if (logs.length === 0) {
      tableContainer.innerHTML = `
        <div class="text-center py-12 text-slate-500 font-sans text-xs flex flex-col items-center gap-2">
          ${renderIcon('terminal', 'w-8 h-8 text-slate-700')}
          <span>No hay llamadas registradas en esta sesión.</span>
        </div>
      `;
      return;
    }

    // Apply Filter
    if (this.currentFilter === 'get') {
      logs = logs.filter((l) => l.method.includes('GetValue'));
    } else if (this.currentFilter === 'set') {
      logs = logs.filter((l) => l.method.includes('SetValue'));
    } else if (this.currentFilter === 'commit') {
      logs = logs.filter((l) => l.method.includes('Commit'));
    } else if (this.currentFilter === 'lifecycle') {
      logs = logs.filter((l) => l.method.includes('Initialize') || l.method.includes('Finish') || l.method.includes('Terminate'));
    } else if (this.currentFilter === 'error') {
      logs = logs.filter((l) => l.errorCode !== '0' || l.result === 'false');
    }

    // Apply Search
    if (this.searchQuery) {
      logs = logs.filter((l) => 
        l.method.toLowerCase().includes(this.searchQuery) ||
        (l.element && l.element.toLowerCase().includes(this.searchQuery)) ||
        (l.value && l.value.toLowerCase().includes(this.searchQuery)) ||
        (l.result && l.result.toLowerCase().includes(this.searchQuery))
      );
    }

    if (logs.length === 0) {
      tableContainer.innerHTML = `
        <div class="text-center py-8 text-slate-500 font-sans text-xs">
          No hay llamadas que coincidan con los filtros.
        </div>
      `;
      return;
    }

    let rowsHtml = '';
    for (const log of logs) {
      const isError = log.errorCode !== '0' || log.result === 'false';
      const methodColor = log.method.includes('SetValue')
        ? 'text-amber-400 font-semibold'
        : log.method.includes('GetValue')
        ? 'text-sky-400 font-semibold'
        : log.method.includes('Commit')
        ? 'text-emerald-400 font-semibold'
        : 'text-purple-400 font-semibold';

      const resultBadge = isError
        ? `<span class="text-red-400 bg-red-950/60 px-1 rounded border border-red-800">Err ${log.errorCode}</span>`
        : `<span class="text-emerald-400">${log.result}</span>`;

      rowsHtml += `
        <div class="log-item flex items-center justify-between px-3 py-1.5 border-b border-slate-800/60 hover:bg-slate-800/70 cursor-pointer transition group" data-log-id="${log.id}">
          <div class="flex items-center gap-2 truncate min-w-0 flex-1">
            <span class="text-[10px] text-slate-500 shrink-0">${log.timestamp}</span>
            <span class="${methodColor} shrink-0">${log.method}</span>
            ${log.element ? `<span class="text-slate-300 truncate" title="${log.element}">(${log.element}${log.value !== undefined ? `, "${this.escapeHtml(log.value)}"` : ''})</span>` : ''}
          </div>
          <div class="flex items-center gap-2 shrink-0 ml-2">
            ${log.durationMs ? `<span class="text-[10px] text-slate-500">${log.durationMs}ms</span>` : ''}
            <div class="text-right">${resultBadge}</div>
          </div>
        </div>
      `;
    }

    tableContainer.innerHTML = rowsHtml;

    // Row click for detail modal
    tableContainer.querySelectorAll('.log-item').forEach((row) => {
      row.addEventListener('click', () => {
        const id = (row as HTMLElement).dataset.logId;
        const entry = ScormLogger.getLogs().find((l) => l.id === id);
        if (entry) {
          this.showDetailModal(entry);
        }
      });
    });
  }

  private showDetailModal(entry: ScormLogEntry): void {
    const modal = this.container.querySelector('#log-detail-modal');
    const content = this.container.querySelector('#modal-content');
    if (!modal || !content) return;

    let parsedVal = entry.value;
    let formattedVal = this.escapeHtml(entry.value || '');
    if (entry.value && (entry.value.startsWith('{') || entry.value.startsWith('['))) {
      try {
        parsedVal = JSON.stringify(JSON.parse(entry.value), null, 2);
        formattedVal = `<pre class="bg-slate-950 p-2 rounded text-emerald-300 text-xs overflow-x-auto">${this.escapeHtml(parsedVal)}</pre>`;
      } catch (e) {}
    }

    content.innerHTML = `
      <div class="grid grid-cols-3 gap-2 pb-2 border-b border-slate-800 text-slate-400">
        <div><strong class="text-slate-300">Hora:</strong> ${entry.timestamp}</div>
        <div><strong class="text-slate-300">Versión:</strong> SCORM ${entry.version}</div>
        <div><strong class="text-slate-300">Duración:</strong> ${entry.durationMs || 0}ms</div>
      </div>
      <div>
        <strong class="text-slate-400 block mb-1">Método:</strong>
        <span class="text-sky-400 font-bold text-sm">${entry.method}</span>
      </div>
      ${entry.element ? `
      <div>
        <strong class="text-slate-400 block mb-1">Elemento / Clave CMI:</strong>
        <span class="text-amber-300 bg-slate-950 px-2 py-1 rounded block">${this.escapeHtml(entry.element)}</span>
      </div>` : ''}
      ${entry.value !== undefined ? `
      <div>
        <strong class="text-slate-400 block mb-1">Valor Enviado (Set):</strong>
        <div>${formattedVal}</div>
      </div>` : ''}
      <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
        <div>
          <strong class="text-slate-400 block mb-1">Resultado Devuelto:</strong>
          <span class="${entry.result === 'false' ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}">${entry.result}</span>
        </div>
        <div>
          <strong class="text-slate-400 block mb-1">Código de Error:</strong>
          <span class="${entry.errorCode !== '0' ? 'text-red-400 font-bold' : 'text-slate-300'}">${entry.errorCode} ${entry.errorString ? `(${entry.errorString})` : ''}</span>
        </div>
      </div>
    `;

    modal.classList.remove('hidden');
  }

  private hideDetailModal(): void {
    const modal = this.container.querySelector('#log-detail-modal');
    modal?.classList.add('hidden');
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
