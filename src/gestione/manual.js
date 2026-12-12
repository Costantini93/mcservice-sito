// Nuova richiesta a mano (per chi telefona): stessi campi e controlli del modulo pubblico.
// Dopo il salvataggio si apre la sua scheda, per programmarla subito.
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/app.js';
import { TIPI, LIMITI, checkClient, isUrgent } from '../firebase/schema.js';
import { requests } from '../config.js';
import { it } from '../content/it.js';
import { el } from './util.js';

const R = it.request;
const M = it.admin.manual;

export function setupManual(dialog, { open }) {
  const form = el('form', { className: 'manual', noValidate: true });
  const field = (id, label, input, optional) => {
    const err = el('p', { className: 'c-err', id: `${id}-err`, hidden: true });
    input.id = id; input.setAttribute('aria-describedby', err.id);
    return { wrap: el('div', { className: 'c-note' }, el('label', { htmlFor: id }, label, optional ? el('span', { className: 'optional', textContent: ` ${R.optional}` }) : null), input, err), input, err };
  };
  const f = {
    nome: field('m-nome', R.name, el('input', { type: 'text', maxLength: LIMITI.nome[1], autocomplete: 'off' })),
    telefono: field('m-tel', R.phone, el('input', { type: 'tel', maxLength: LIMITI.telefono[1], inputMode: 'tel', autocomplete: 'off' })),
    zona: field('m-zona', R.area, el('input', { type: 'text', maxLength: LIMITI.zona[1], autocomplete: 'off' }), true),
    descrizione: field('m-descr', R.description, el('textarea', { rows: 3, maxLength: LIMITI.descrizione[1] }), true),
  };
  const tipoErr = el('p', { className: 'c-err', id: 'm-tipo-err', hidden: true });
  const tipo = el('fieldset', { className: 'c-states' }, el('legend', { textContent: R.type }),
    TIPI.map((v) => el('label', { className: 'seg' }, el('input', { type: 'radio', name: 'm-tipo', value: v }), el('span', { textContent: R.types[v] }))), tipoErr);
  tipo.setAttribute('aria-describedby', tipoErr.id);
  // urgenza: come nel modulo del sito (acqua che entra, finestra che non si chiude, grandine);
  // la si può comunque togliere o mettere dopo, dalla scheda
  const water = el('input', { type: 'checkbox', id: 'm-acqua' });
  const waterWrap = el('label', { className: 'c-check', htmlFor: water.id }, water, el('span', { textContent: R.urgent.check }));
  const saveBtn = el('button', { type: 'submit', className: 'a-btn a-btn-primary', textContent: M.save });
  const cancel = el('button', { type: 'button', className: 'a-btn a-btn-ghost', textContent: M.cancel });
  const msg = el('p', { className: 'c-err', role: 'alert', hidden: true });
  form.append(
    el('div', { className: 'dlg-head' }, el('h2', { textContent: M.title }), el('button', { type: 'button', className: 'a-btn a-btn-ghost dlg-x', textContent: '×', ariaLabel: it.admin.closeDialog, onclick: () => dialog.close() })),
    el('p', { className: 'muted', textContent: M.text }),
    f.nome.wrap, f.telefono.wrap, f.zona.wrap, tipo, waterWrap, f.descrizione.wrap, msg,
    el('div', { className: 'c-save' }, saveBtn, cancel),
  );
  dialog.append(form);
  cancel.addEventListener('click', () => dialog.close());

  const read = () => ({
    nome: f.nome.input.value.trim(), telefono: f.telefono.input.value.trim(), zona: f.zona.input.value.trim(),
    descrizione: f.descrizione.input.value.trim(), tipo: form.querySelector('input[name=m-tipo]:checked')?.value || '',
  });
  const showErrors = (errs) => {
    for (const k of ['nome', 'telefono']) {
      f[k].err.textContent = errs[k] ? R.errors[errs[k]] : ''; f[k].err.hidden = !errs[k];
      if (errs[k]) f[k].input.setAttribute('aria-invalid', 'true'); else f[k].input.removeAttribute('aria-invalid');
    }
    tipoErr.textContent = errs.tipo ? R.errors[errs.tipo] : ''; tipoErr.hidden = !errs.tipo;
  };
  let tried = false;
  form.addEventListener('input', () => { if (tried) showErrors(checkClient(read())); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    tried = true;
    const d = read();
    const errs = checkClient(d);
    showErrors(errs);
    const first = ['nome', 'telefono', 'tipo'].find((k) => errs[k]);
    if (first) { (first === 'tipo' ? tipo.querySelector('input') : f[first].input).focus(); return; }
    const nuova = { nome: d.nome, telefono: d.telefono, tipo: d.tipo, stato: 'da_programmare', creataIl: serverTimestamp() };
    if (d.zona) nuova.zona = d.zona;
    if (d.descrizione) nuova.descrizione = d.descrizione;
    if (isUrgent({ tipo: d.tipo, acqua: water.checked })) nuova.urgente = true;
    saveBtn.disabled = true; msg.hidden = true;
    try {
      const ref = await addDoc(collection(db, requests.collection), nuova);
      dialog.close();
      open(ref.id, { schedule: true });
    } catch (err) {
      console.warn('Richiesta non salvata:', err.code || err.message);
      msg.textContent = M.error; msg.hidden = false;
    } finally {
      saveBtn.disabled = false;
    }
  });

  return {
    show() {
      form.reset(); tried = false; showErrors({}); msg.hidden = true;
      dialog.showModal(); f.nome.input.focus();
    },
  };
}
