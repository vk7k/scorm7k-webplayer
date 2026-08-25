// User Simulator Modal
import { CmiStore } from '../core/cmi-store';
import { renderIcon } from './icons';

export class UserSimulator {
  private container: HTMLElement;
  private onProfileChanged: (() => void) | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  public setCallback(cb: () => void): void {
    this.onProfileChanged = cb;
  }

  public show(): void {
    const profile = CmiStore.getUserProfile();

    this.container.innerHTML = `
      <div id="user-sim-modal" class="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
          <div class="flex justify-between items-center pb-3 border-b border-slate-800">
            <h3 class="font-bold text-base text-slate-100 flex items-center gap-2">
              <span class="text-sky-400">${renderIcon('user', 'w-5 h-5')}</span>
              Simulador de Estudiante & Contexto LMS
            </h3>
            <button id="close-user-sim-btn" class="text-slate-400 hover:text-white p-1">
              ${renderIcon('x', 'w-5 h-5')}
            </button>
          </div>

          <div class="py-4 space-y-4 text-xs font-sans">
            <div>
              <label class="block text-slate-300 font-semibold mb-1">Nombre del Estudiante (student_name / learner_name)</label>
              <input 
                id="sim-name" 
                type="text" 
                value="${profile.studentName}"
                class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label class="block text-slate-300 font-semibold mb-1">ID del Estudiante (student_id / learner_id)</label>
              <input 
                id="sim-id" 
                type="text" 
                value="${profile.studentId}"
                class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-slate-300 font-semibold mb-1">Modo de Lección (lesson_mode)</label>
                <select 
                  id="sim-mode"
                  class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                >
                  <option value="normal" ${profile.lessonMode === 'normal' ? 'selected' : ''}>normal</option>
                  <option value="browse" ${profile.lessonMode === 'browse' ? 'selected' : ''}>browse (Vista previa)</option>
                  <option value="review" ${profile.lessonMode === 'review' ? 'selected' : ''}>review (Revisión)</option>
                </select>
              </div>

              <div>
                <label class="block text-slate-300 font-semibold mb-1">Crédito (credit)</label>
                <select 
                  id="sim-credit"
                  class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                >
                  <option value="credit" ${profile.credit === 'credit' ? 'selected' : ''}>credit (Con crédito)</option>
                  <option value="no-credit" ${profile.credit === 'no-credit' ? 'selected' : ''}>no-credit (Sin crédito)</option>
                </select>
              </div>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button id="cancel-user-sim-btn" class="px-4 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 text-xs font-semibold">
              Cancelar
            </button>
            <button id="save-user-sim-btn" class="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-lg shadow-sky-600/30">
              Guardar y Aplicar
            </button>
          </div>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  public hide(): void {
    this.container.innerHTML = '';
  }

  private bindEvents(): void {
    const closeBtn = this.container.querySelector('#close-user-sim-btn');
    const cancelBtn = this.container.querySelector('#cancel-user-sim-btn');
    const saveBtn = this.container.querySelector('#save-user-sim-btn');

    closeBtn?.addEventListener('click', () => this.hide());
    cancelBtn?.addEventListener('click', () => this.hide());

    saveBtn?.addEventListener('click', () => {
      const name = (this.container.querySelector('#sim-name') as HTMLInputElement).value;
      const id = (this.container.querySelector('#sim-id') as HTMLInputElement).value;
      const mode = (this.container.querySelector('#sim-mode') as HTMLSelectElement).value as any;
      const credit = (this.container.querySelector('#sim-credit') as HTMLSelectElement).value as any;

      CmiStore.setUserProfile({
        studentName: name,
        studentId: id,
        lessonMode: mode,
        credit
      });

      this.hide();
      if (this.onProfileChanged) {
        this.onProfileChanged();
      }
    });
  }
}
