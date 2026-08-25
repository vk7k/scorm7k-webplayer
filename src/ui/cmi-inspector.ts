// CMI Tree Inspector & Live Editor
import { CmiStore } from '../core/cmi-store';
import { renderIcon } from './icons';

export class CmiInspector {
  private container: HTMLElement;
  private searchQuery = '';

  constructor(container: HTMLElement) {
    this.container = container;
    this.render();
    this.bindEvents();
    CmiStore.subscribe(() => this.updateList());
  }

  public render(): void {
    this.container.innerHTML = `
      <div class="flex flex-col h-full bg-slate-900 border-l border-slate-800 text-slate-200">
        <!-- Header -->
        <div class="flex items-center justify-between px-3 py-2.5 bg-slate-950 border-b border-slate-800">
          <div class="flex items-center gap-2">
            <span class="text-amber-400">${renderIcon('database', 'w-4 h-4')}</span>
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-300">Inspector CMI en Vivo</h2>
          </div>

          <!-- Quick Actions Dropdown / Buttons -->
          <div class="flex items-center gap-1">
            <button id="btn-quick-pass" title="Forzar Aprobado (Passed)" class="px-2 py-0.5 text-[11px] font-semibold bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded hover:bg-emerald-600 hover:text-white transition">
              Aprobar
            </button>
            <button id="btn-quick-fail" title="Forzar Reprobado (Failed)" class="px-2 py-0.5 text-[11px] font-semibold bg-rose-600/30 text-rose-300 border border-rose-500/40 rounded hover:bg-rose-600 hover:text-white transition">
              Reprobar
            </button>
            <button id="btn-quick-reset" title="Reiniciar Variables CMI" class="p-1 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded transition">
              ${renderIcon('reset', 'w-3.5 h-3.5')}
            </button>
          </div>
        </div>

        <!-- Search Bar -->
        <div class="p-2 bg-slate-900 border-b border-slate-800">
          <input 
            id="cmi-search-input" 
            type="text" 
            placeholder="Filtrar variables CMI (ej: suspend_data, score)..." 
            class="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <!-- Variables List -->
        <div id="cmi-items-container" class="flex-1 overflow-y-auto font-mono text-xs divide-y divide-slate-800/60 p-2 space-y-1">
          <!-- Populated dynamically -->
        </div>
      </div>
    `;
  }

  private bindEvents(): void {
    const searchInput = this.container.querySelector('#cmi-search-input') as HTMLInputElement;
    searchInput?.addEventListener('input', (e) => {
      this.searchQuery = (e.target as HTMLInputElement).value.toLowerCase();
      this.updateList();
    });

    const passBtn = this.container.querySelector('#btn-quick-pass');
    passBtn?.addEventListener('click', () => {
      CmiStore.forceStatus('passed');
    });

    const failBtn = this.container.querySelector('#btn-quick-fail');
    failBtn?.addEventListener('click', () => {
      CmiStore.forceStatus('failed');
    });

    const resetBtn = this.container.querySelector('#btn-quick-reset');
    resetBtn?.addEventListener('click', () => {
      if (confirm('¿Deseas reiniciar todas las variables CMI de esta sesión?')) {
        CmiStore.resetState();
      }
    });
  }

  private updateList(): void {
    const container = this.container.querySelector('#cmi-items-container');
    if (!container) return;

    const state = CmiStore.getAll();
    const keys = Object.keys(state).sort();

    const filteredKeys = keys.filter((key) => {
      if (!this.searchQuery) return true;
      const val = state[key] || '';
      return key.toLowerCase().includes(this.searchQuery) || val.toLowerCase().includes(this.searchQuery);
    });

    if (filteredKeys.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8 text-slate-500 font-sans text-xs">
          No se encontraron variables CMI.
        </div>
      `;
      return;
    }

    let html = '';
    for (const key of filteredKeys) {
      const val = state[key];
      const isImportant = key.includes('lesson_status') || key.includes('completion_status') || key.includes('success_status') || key.includes('score.raw') || key.includes('score.scaled') || key.includes('suspend_data');
      
      const keyClass = isImportant ? 'text-amber-300 font-semibold' : 'text-sky-300';

      html += `
        <div class="group bg-slate-950/40 hover:bg-slate-950 rounded p-2 border border-slate-800/80 hover:border-slate-700 transition">
          <div class="flex items-center justify-between mb-1">
            <span class="text-[11px] ${keyClass} select-all truncate" title="${key}">${key}</span>
            <button class="copy-key-btn opacity-0 group-hover:opacity-100 text-slate-500 hover:text-slate-200 transition p-0.5" data-key="${key}" title="Copiar nombre de variable">
              ${renderIcon('copy', 'w-3 h-3')}
            </button>
          </div>
          <div class="flex items-center gap-1.5">
            <input 
              type="text" 
              class="cmi-edit-input w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-0.5 text-xs text-emerald-300 focus:outline-none focus:border-amber-400 focus:bg-slate-800"
              data-cmi-key="${key}"
              value="${this.escapeHtml(val)}"
            />
          </div>
        </div>
      `;
    }

    container.innerHTML = html;

    // Attach listeners for live editing
    container.querySelectorAll('.cmi-edit-input').forEach((input) => {
      input.addEventListener('change', (e) => {
        const target = e.target as HTMLInputElement;
        const key = target.dataset.cmiKey;
        if (key) {
          CmiStore.set(key, target.value);
          CmiStore.persist();
        }
      });
    });

    // Attach copy button listeners
    container.querySelectorAll('.copy-key-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = (btn as HTMLElement).dataset.key;
        if (key) {
          navigator.clipboard.writeText(key);
          btn.innerHTML = renderIcon('checkIcon', 'w-3 h-3 text-emerald-400');
          setTimeout(() => {
            btn.innerHTML = renderIcon('copy', 'w-3 h-3');
          }, 1500);
        }
      });
    });
  }

  private escapeHtml(str: string): string {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
