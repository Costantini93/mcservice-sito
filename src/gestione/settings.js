// Impostazioni del calendario (documento pubblico impostazioni/calendario):
// giorni lavorativi (predefiniti lunedì–venerdì) e giorni di ferie. Il modulo del sito non
// propone i giorni non lavorativi e quelli di ferie.
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/app.js';
import { DEFAULT_SETTINGS, dayKey } from '../firebase/fasce.js';
import { it } from '../content/it.js';
import { el } from './util.js';

const S = it.admin.settings;
const REF = () => doc(db, 'impostazioni', 'calendario');
const WEEK = [1, 2, 3, 4, 5, 6, 7];

export function setupSettings(dialog) {
  const days = WEEK.map((n) => el('input', { type: 'checkbox', value: String(n) }));
  const ferie = new Set();
  const list = el('ul', { className: 'set-list' });
  const date = el('input', { type: 'date', id: 'set-ferie' });
  const add = el('button', { type: 'button', className: 'a-btn a-btn-ghost', textContent: S.add });
  const save = el('button', { type: 'submit', className: 'a-btn a-btn-primary', textContent: S.save });
  const msg = el('span', { className: 'c-save-msg', role: 'status' });
  const form = el('form', { className: 'set-form', noValidate: true },
    el('fieldset', { className: 'set-days' }, el('legend', { textContent: S.working }),
      ...days.map((c, i) => el('label', { className: 'seg' }, c, el('span', { textContent: S.weekdays[i] })))),
    el('div', { className: 'set-ferie' },
      el('label', { htmlFor: date.id, textContent: S.holidays }),
      el('div', { className: 'set-add' }, date, add), list),
    el('p', { className: 'sum-note', textContent: S.hint }),
    el('div', { className: 'c-save' }, save, msg));
  dialog.append(
    el('div', { className: 'dlg-head' }, el('h2', { textContent: S.title }),
      el('button', { type: 'button', className: 'a-btn a-btn-ghost dlg-x', textContent: '×', ariaLabel: it.admin.closeDialog, onclick: () => dialog.close() })),
    el('div', { className: 'dlg-pad' }, form));
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  const fmt = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  function drawList() {
    const today = dayKey(new Date());
    const keys = [...ferie].filter((k) => k >= today).sort();
    list.replaceChildren(...(keys.length ? keys.map((k) => {
      const [y, m, d] = k.split('-').map(Number);
      const rm = el('button', { type: 'button', className: 'a-btn a-btn-ghost set-rm', textContent: S.remove });
      rm.setAttribute('aria-label', `${S.remove} ${fmt.format(new Date(Date.UTC(y, m - 1, d)))}`);
      rm.addEventListener('click', () => { ferie.delete(k); drawList(); dirty(); });
      return el('li', {}, el('span', { textContent: fmt.format(new Date(Date.UTC(y, m - 1, d))) }), rm);
    }) : [el('li', { className: 'muted', textContent: S.none })]));
  }
  const dirty = () => { msg.textContent = it.admin.unsaved; msg.className = 'c-save-msg is-dirty'; };
  form.addEventListener('change', (e) => { if (e.target !== date) dirty(); });
  add.addEventListener('click', () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value)) { date.focus(); return; }
    ferie.add(date.value); date.value = ''; drawList(); dirty();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    save.disabled = true; save.textContent = it.admin.saving; msg.textContent = '';
    try {
      const today = dayKey(new Date());
      await setDoc(REF(), {
        lavorativi: days.filter((c) => c.checked).map((c) => Number(c.value)),
        ferie: [...ferie].filter((k) => k >= today).sort().slice(0, 366), // le ferie passate non servono più
        aggiornataIl: serverTimestamp(),
      });
      msg.textContent = S.saved; msg.className = 'c-save-msg is-ok';
    } catch (err) {
      console.warn('Impostazioni non salvate:', err.code || err.message);
      msg.textContent = it.admin.saveError; msg.className = 'c-save-msg is-error';
    } finally { save.disabled = false; save.textContent = S.save; }
  });

  return {
    async show() {
      msg.textContent = ''; msg.className = 'c-save-msg';
      let s = DEFAULT_SETTINGS;
      try { const snap = await getDoc(REF()); if (snap.exists()) s = snap.data(); } catch (err) { console.warn('Impostazioni non lette:', err.code || err.message); }
      for (const c of days) c.checked = (s.lavorativi ?? DEFAULT_SETTINGS.lavorativi).includes(Number(c.value));
      ferie.clear(); for (const k of s.ferie ?? []) ferie.add(k);
      drawList();
      if (!dialog.open) dialog.showModal();
    },
  };
}
