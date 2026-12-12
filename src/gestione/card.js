// Scheda di una richiesta, con tutte le azioni. La stessa scheda si usa nell'elenco e nella
// finestra che si apre dal calendario.
//   ctx.all()      tutte le richieste ({ id, data }), per storico, sovrapposizioni e ritorni
//   ctx.open(id)   apre la scheda di un'altra richiesta (per esempio il ritorno appena creato)
//   ctx.changed()  da chiamare dopo un salvataggio (l'elenco si riordina)
import { doc, updateDoc, addDoc, collection, serverTimestamp, deleteField, Timestamp } from 'firebase/firestore';
import { db } from '../firebase/app.js';
import { STATI, LIMITI, DURATA_PREDEFINITA } from '../firebase/schema.js';
import { FASCE_ORE, romeDate, occupiedByDay } from '../firebase/fasce.js';
import { company, requests } from '../config.js';
import { it } from '../content/it.js';
import {
  el, toDate, fmt, fmtTime, fmtLongDay, euro, toLocalInput, waNumber, samePhone, telHref, mapsHref,
  span, overlaps, parseEuro,
} from './util.js';

const T = it.admin;
const TIPI = it.request.types;
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const DURATE = [30, 45, 60, 90, 120, 180, 240, 300, 360, 480];
let uid = 0;

export function makeCard(id, ctx) {
  const u = `c${++uid}`; // id unici anche se la stessa richiesta è in elenco e nella finestra
  const li = el('li', { className: 'card' });
  li.dataset.id = id;

  // ---- intestazione e dati ----
  const name = el('h2', { className: 'c-name' });
  const badge = el('span', { className: 'badge' });
  const urgentBadge = el('span', { className: 'badge badge-urgent', textContent: T.urgent.label });
  const urgentBtn = el('button', { type: 'button', className: 'a-btn a-btn-ghost c-urgent-toggle' });
  const urgentMsg = el('span', { className: 'c-save-msg', role: 'status' });
  // preferenza del cliente (giorno e fascia) e programmazione con un tocco
  const prefText = el('p', { className: 'c-pref-text' });
  const prefBtn = el('button', { type: 'button', className: 'a-btn a-btn-primary c-pref-confirm' });
  const prefMsg = el('p', { className: 'c-warn', role: 'status', hidden: true });
  const prefBox = el('div', { className: 'c-pref' }, prefText, prefBtn, prefMsg);
  const returnFlag = el('p', { className: 'c-flag', textContent: T.close.isReturn });
  const appt = el('p', { className: 'c-appt' });
  const received = el('p', { className: 'c-received' });
  const dl = el('dl', { className: 'c-data' });
  const call = el('a', { className: 'a-btn a-btn-primary' }, T.call);
  const wa = el('a', { className: 'a-btn c-wa', target: '_blank', rel: 'noopener' }, T.whatsapp);
  const confirm = el('a', { className: 'a-btn c-confirm', target: '_blank', rel: 'noopener' }, T.confirmWhatsapp);
  const nav = el('a', { className: 'a-btn c-nav', target: '_blank', rel: 'noopener' }, T.navigate);
  const actions2 = el('div', { className: 'c-actions c-actions2' }, confirm, nav);

  // ---- esito (richieste completate) ----
  const outcome = el('div', { className: 'c-outcome' });

  // ---- storico del cliente ----
  const histCount = el('span', { className: 'count' });
  const histList = el('ul', { className: 'c-history' });
  const history = el('details', { className: 'c-hist' }, el('summary', {}, T.history.title, ' ', histCount), histList);

  // ---- gestione: stato, appuntamento (data, durata, indirizzo), nota ----
  const form = el('form', { className: 'c-manage', noValidate: true });
  const fsState = el('fieldset', { className: 'c-states' }, el('legend', { textContent: T.changeState }));
  const radios = {};
  for (const s of STATI) {
    const r = el('input', { type: 'radio', name: `stato-${u}`, value: s });
    radios[s] = r;
    fsState.append(el('label', { className: `seg seg-${s}` }, r, el('span', { textContent: T.state[s] })));
  }
  const dt = el('input', { type: 'datetime-local', id: `dt-${u}` });
  dt.setAttribute('aria-describedby', `err-${u}`);
  const dtErr = el('p', { className: 'c-err', id: `err-${u}`, hidden: true, textContent: T.dateRequired });
  const dur = el('select', { id: `dur-${u}` }, DURATE.map((m) => el('option', { value: String(m), textContent: m < 60 || m % 60 ? `${m} ${T.minutes}` : `${m / 60} h` })));
  const addr = el('input', { type: 'text', id: `ind-${u}`, maxLength: LIMITI.indirizzo[1], placeholder: T.addressPlaceholder, autocomplete: 'off' });
  const overlapMsg = el('p', { className: 'c-warn', role: 'status', hidden: true });
  const sched = el('div', { className: 'c-sched' },
    el('div', { className: 'c-dt' }, el('label', { htmlFor: dt.id, textContent: T.dateTime }), dt, dtErr),
    el('div', { className: 'c-dur' }, el('label', { htmlFor: dur.id, textContent: T.duration }), dur),
    el('div', { className: 'c-addr' }, el('label', { htmlFor: addr.id, textContent: T.address }), addr),
    overlapMsg,
  );
  const note = el('textarea', { id: `nota-${u}`, rows: 2, maxLength: LIMITI.nota[1], placeholder: T.notePlaceholder });
  const save = el('button', { type: 'submit', className: 'a-btn a-btn-primary', textContent: T.save });
  const saveMsg = el('span', { className: 'c-save-msg', role: 'status' });
  form.append(fsState, sched,
    el('div', { className: 'c-note' }, el('label', { htmlFor: note.id, textContent: T.note }), note),
    el('div', { className: 'c-save' }, save, saveMsg));

  // ---- chiusura dell'intervento ----
  const closeBtn = el('button', { type: 'button', className: 'a-btn c-close-open' });
  const closeForm = el('form', { className: 'c-closeform', noValidate: true, hidden: true });
  const done = el('textarea', { id: `esito-${u}`, rows: 3, maxLength: LIMITI.esito[1], placeholder: T.close.donePlaceholder });
  const retYes = el('input', { type: 'radio', name: `torna-${u}`, value: 'si' });
  const retNo = el('input', { type: 'radio', name: `torna-${u}`, value: 'no' });
  const retErr = el('p', { className: 'c-err', hidden: true, textContent: T.close.returnRequired });
  const amount = el('input', { type: 'text', id: `inc-${u}`, inputMode: 'decimal', placeholder: '0,00', autocomplete: 'off' });
  const amountErr = el('p', { className: 'c-err', hidden: true, textContent: T.close.amountInvalid });
  const closeSave = el('button', { type: 'submit', className: 'a-btn a-btn-primary', textContent: T.close.save });
  const closeCancel = el('button', { type: 'button', className: 'a-btn a-btn-ghost', textContent: T.close.cancel });
  const closeMsg = el('span', { className: 'c-save-msg', role: 'status' });
  closeForm.append(
    el('h3', { textContent: T.close.title }),
    el('div', { className: 'c-note' }, el('label', { htmlFor: done.id, textContent: T.close.done }), done),
    el('fieldset', { className: 'c-yesno' }, el('legend', { textContent: T.close.returnQ }),
      el('label', { className: 'seg' }, retYes, el('span', { textContent: T.close.yes })),
      el('label', { className: 'seg' }, retNo, el('span', { textContent: T.close.no })), retErr),
    el('div', { className: 'c-note c-amount' }, el('label', { htmlFor: amount.id, textContent: T.close.amount }), amount, amountErr),
    el('div', { className: 'c-save' }, closeSave, closeCancel, closeMsg),
  );

  li.append(
    el('div', { className: 'c-head' }, name, el('span', { className: 'c-badges' }, urgentBadge, badge)),
    returnFlag, appt, received, dl, prefBox,
    el('div', { className: 'c-actions' }, call, wa),
    actions2, outcome, history,
    el('div', { className: 'c-urgentbar' }, urgentBtn, urgentMsg),
    form,
    el('div', { className: 'c-closebar' }, closeBtn), closeForm,
  );

  let current = null; // dati salvati
  let dirty = false;
  const chosen = () => STATI.find((s) => radios[s].checked);

  // avviso di sovrapposizione: si calcola sui valori scritti nel modulo (si può salvare lo stesso)
  function checkOverlap() {
    overlapMsg.hidden = true;
    if (chosen() !== 'programmata' || !dt.value) return;
    const start = new Date(dt.value);
    if (isNaN(start)) return;
    const end = new Date(start.getTime() + Number(dur.value) * 60000);
    const hits = overlaps(ctx.all(), id, start, end);
    if (!hits.length) return;
    overlapMsg.hidden = false;
    overlapMsg.textContent = `${T.overlap}: ` + hits.map((h) => { const s = span(h.data); return `${h.data.nome} (${fmtTime(s.start)}–${fmtTime(s.end)})`; }).join(', ');
  }
  const syncSched = () => { sched.hidden = chosen() !== 'programmata'; if (sched.hidden) dtErr.hidden = true; checkOverlap(); };
  const markDirty = () => { dirty = true; saveMsg.textContent = T.unsaved; saveMsg.className = 'c-save-msg is-dirty'; syncSched(); };
  form.addEventListener('input', markDirty);
  form.addEventListener('change', markDirty);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const stato = chosen();
    const upd = { stato, nota: note.value.trim().slice(0, LIMITI.nota[1]), aggiornataIl: serverTimestamp() };
    let moved = false;
    if (stato === 'programmata') {
      const d = dt.value ? new Date(dt.value) : null;
      if (!d || isNaN(d)) { dtErr.hidden = false; dt.setAttribute('aria-invalid', 'true'); dt.focus(); return; }
      dtErr.hidden = true; dt.removeAttribute('aria-invalid');
      upd.appuntamento = Timestamp.fromDate(d);
      upd.durata = Number(dur.value) || DURATA_PREDEFINITA;
      const a = addr.value.trim().slice(0, LIMITI.indirizzo[1]);
      if (a) upd.indirizzo = a; else if (current?.indirizzo) upd.indirizzo = deleteField();
      const before = toDate(current?.appuntamento);
      moved = current?.stato === 'programmata' && before && before.getTime() !== d.getTime();
    } else if (stato === 'da_programmare') upd.appuntamento = deleteField();
    await write(upd, save, T.save, saveMsg, moved ? T.moved : T.saved);
  });

  async function write(upd, btn, label, msg, okText) {
    btn.disabled = true; btn.textContent = T.saving; msg.textContent = ''; msg.className = 'c-save-msg';
    try {
      await updateDoc(doc(db, requests.collection, id), upd);
      dirty = false;
      msg.textContent = okText; msg.className = 'c-save-msg is-ok';
      ctx.changed?.();
      return true;
    } catch (err) {
      console.warn('Salvataggio non riuscito:', err.code || err.message);
      msg.textContent = T.saveError; msg.className = 'c-save-msg is-error';
      return false;
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  }

  // urgenza: si mette e si toglie a mano (anche sulle richieste inserite dal portale)
  // (scrittura a parte: non tocca le modifiche non salvate del modulo qui sotto)
  urgentBtn.addEventListener('click', async () => {
    urgentBtn.disabled = true; urgentMsg.textContent = ''; urgentMsg.className = 'c-save-msg';
    try {
      await updateDoc(doc(db, requests.collection, id), { urgente: !current?.urgente, aggiornataIl: serverTimestamp() });
      urgentMsg.textContent = T.saved; urgentMsg.className = 'c-save-msg is-ok';
      ctx.changed?.();
    } catch (err) {
      console.warn('Urgenza non salvata:', err.code || err.message);
      urgentMsg.textContent = T.saveError; urgentMsg.className = 'c-save-msg is-error';
    } finally { urgentBtn.disabled = false; }
  });

  // "Conferma questa fascia": programma all'inizio della fascia preferita. Se nel frattempo la
  // fascia si è occupata lo dice, e programma solo con un secondo tocco.
  let prefWarned = false;
  prefBtn.addEventListener('click', async () => {
    const { giornoPreferito: g, fasciaPreferita: f } = current || {};
    if (!g || !FASCE_ORE[f]) return;
    const busy = (occupiedByDay(ctx.all(), { except: id }).get(g) || []).includes(f);
    if (busy && !prefWarned) {
      const [h0, h1] = FASCE_ORE[f], a = romeDate(g, h0), b = romeDate(g, h1);
      const who = overlaps(ctx.all(), id, a, b).map((h) => h.data.nome).join(', ');
      prefWarned = true;
      prefMsg.hidden = false;
      prefMsg.textContent = fill(T.preference.busy, { chi: who });
      prefBtn.textContent = T.preference.force;
      return;
    }
    const upd = {
      stato: 'programmata', appuntamento: Timestamp.fromDate(romeDate(g, FASCE_ORE[f][0])),
      durata: Number(current.durata) || DURATA_PREDEFINITA, aggiornataIl: serverTimestamp(),
    };
    if (await write(upd, prefBtn, T.preference.confirm, saveMsg, T.preference.done)) { prefWarned = false; prefMsg.hidden = true; }
  });

  // chiusura: cosa è stato fatto, serve tornare, incassato → "completata"
  closeBtn.addEventListener('click', () => {
    closeForm.hidden = !closeForm.hidden;
    if (!closeForm.hidden) {
      done.value = current.esito || '';
      retYes.checked = current.daTornare === true; retNo.checked = current.daTornare === false;
      amount.value = current.incassato ? String(current.incassato).replace('.', ',') : '';
      retErr.hidden = amountErr.hidden = true; closeMsg.textContent = '';
      done.focus();
    }
  });
  closeCancel.addEventListener('click', () => { closeForm.hidden = true; });
  closeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const value = parseEuro(amount.value);
    retErr.hidden = retYes.checked || retNo.checked;
    amountErr.hidden = !isNaN(value) && value <= LIMITI.incassato[1];
    if (!retErr.hidden) { retYes.focus(); return; }
    if (!amountErr.hidden) { amount.setAttribute('aria-invalid', 'true'); amount.focus(); return; }
    amount.removeAttribute('aria-invalid');
    const upd = {
      stato: 'completata', esito: done.value.trim().slice(0, LIMITI.esito[1]), daTornare: retYes.checked,
      incassato: value, aggiornataIl: serverTimestamp(),
    };
    if (!current.chiusaIl) upd.chiusaIl = serverTimestamp(); // la data di chiusura resta la prima
    if (await write(upd, closeSave, T.close.save, closeMsg, T.saved)) closeForm.hidden = true;
  });

  // ritorno: nuova richiesta con gli stessi dati del cliente, da programmare
  async function planReturn(btn) {
    btn.disabled = true;
    const d = current;
    const nuova = {
      nome: d.nome, telefono: d.telefono, tipo: d.tipo, stato: 'da_programmare', creataIl: serverTimestamp(), origine: id,
      descrizione: fill(T.close.returnDescription, { data: fmt(toDate(d.appuntamento) || toDate(d.chiusaIl), { time: false }) }),
    };
    if (d.zona) nuova.zona = d.zona;
    if (d.indirizzo) nuova.indirizzo = d.indirizzo;
    if (d.durata) nuova.durata = d.durata;
    try {
      const ref = await addDoc(collection(db, requests.collection), nuova);
      ctx.open?.(ref.id);
    } catch (err) {
      console.warn('Ritorno non creato:', err.code || err.message);
      btn.disabled = false;
      outcome.append(el('p', { className: 'c-err', textContent: T.close.returnError }));
    }
  }

  function refresh(data) {
    current = data;
    const all = ctx.all();
    name.textContent = data.nome || '—';
    badge.textContent = T.state[data.stato] ?? data.stato;
    badge.className = `badge badge-${data.stato}`;
    returnFlag.hidden = !data.origine;
    // urgenza: etichetta e bordo rossi; il pulsante la mette o la toglie
    urgentBadge.hidden = !data.urgente;
    li.classList.toggle('is-urgent', !!data.urgente);
    urgentBtn.textContent = data.urgente ? T.urgent.unmark : T.urgent.mark;
    // preferenza del cliente
    const hasPref = !!(data.giornoPreferito && FASCE_ORE[data.fasciaPreferita]);
    prefBox.hidden = !hasPref;
    if (hasPref) {
      const [h0, h1] = FASCE_ORE[data.fasciaPreferita];
      prefText.replaceChildren(el('strong', { textContent: `${T.preference.label}: ` }),
        `${fmtLongDay(romeDate(data.giornoPreferito, 12))}, ${h0}–${h1}`);
      prefBtn.hidden = data.stato !== 'da_programmare';
      if (prefBtn.hidden || !prefWarned) { prefBtn.textContent = T.preference.confirm; prefMsg.hidden = true; prefWarned = false; }
    }

    const s = span(data);
    appt.hidden = !(s && (data.stato === 'programmata' || data.stato === 'completata'));
    if (s) appt.replaceChildren(el('strong', { textContent: `${T.appointment}: ` }), `${fmt(s.start, { weekday: true })}–${fmtTime(s.end)}`);
    received.textContent = `${T.received}: ${fmt(toDate(data.creataIl))}`;

    const telLink = el('a', { className: 'c-tel', href: telHref(data.telefono), textContent: data.telefono || '' });
    const row = (k, v, cls) => [el('dt', { textContent: k }), el('dd', { className: cls || '' }, v)];
    dl.replaceChildren(
      ...row(it.request.phone, telLink),
      ...row(T.area, data.zona || T.noArea, data.zona ? '' : 'muted'),
      ...(data.indirizzo ? row(T.address, data.indirizzo) : []),
      ...row(T.type, TIPI[data.tipo] ?? data.tipo),
      ...(data.descrizione ? row(T.description, data.descrizione, 'c-desc') : []),
    );
    call.href = telHref(data.telefono); call.setAttribute('aria-label', `${T.call} ${data.nome}`);
    wa.href = `https://wa.me/${waNumber(data.telefono)}`; wa.setAttribute('aria-label', `${T.whatsapp} ${data.nome}`);
    // conferma dell'appuntamento: il messaggio è pronto, lo invia il titolare
    confirm.hidden = !(data.stato === 'programmata' && s);
    if (s) confirm.href = `https://wa.me/${waNumber(data.telefono)}?text=${encodeURIComponent(fill(T.confirmMessage, { nome: data.nome, azienda: company.name, giorno: fmtLongDay(s.start), ora: fmtTime(s.start) }))}`;
    nav.hidden = !data.indirizzo;
    if (data.indirizzo) nav.href = mapsHref(data.indirizzo, data.zona);
    actions2.hidden = confirm.hidden && nav.hidden;

    // esito e ritorno
    outcome.replaceChildren();
    outcome.hidden = data.stato !== 'completata';
    if (data.stato === 'completata') {
      const ret = all.find((x) => x.data.origine === id);
      outcome.append(
        el('h3', { textContent: T.close.summary }),
        data.esito ? el('p', { className: 'c-desc', textContent: data.esito }) : null,
        el('p', {}, el('strong', { textContent: `${T.close.collected}: ` }), euro(data.incassato)),
        data.daTornare != null ? el('p', { textContent: data.daTornare ? T.close.needsReturn : T.close.noReturn }) : null,
      );
      if (data.daTornare) {
        if (ret) {
          const go = el('button', { type: 'button', className: 'a-btn a-btn-ghost', textContent: `${T.close.returnCreated} →` });
          go.addEventListener('click', () => ctx.open?.(ret.id));
          outcome.append(go);
        } else {
          const b = el('button', { type: 'button', className: 'a-btn a-btn-primary c-plan-return', textContent: T.close.planReturn });
          b.addEventListener('click', () => planReturn(b));
          outcome.append(b);
        }
      }
    }
    closeBtn.textContent = data.stato === 'completata' ? T.close.edit : T.close.open;
    // "Chiudi intervento" solo sulle programmate; sulle completate resta "Modifica chiusura"
    closeBtn.hidden = !(data.stato === 'programmata' || data.stato === 'completata');
    if (closeBtn.hidden) closeForm.hidden = true;

    // storico: le altre richieste con lo stesso numero, con il loro esito
    const prev = all.filter((x) => x.id !== id && samePhone(x.data.telefono, data.telefono))
      .sort((a, b) => (toDate(b.data.creataIl)?.getTime() ?? 0) - (toDate(a.data.creataIl)?.getTime() ?? 0));
    histCount.textContent = String(prev.length);
    histList.replaceChildren(...(prev.length ? prev.map((x) => {
      const d = x.data, when = toDate(d.appuntamento) || toDate(d.creataIl);
      const b = el('button', { type: 'button', className: 'c-hist-item' },
        el('span', { className: `badge badge-${d.stato}`, textContent: T.state[d.stato] }), ' ',
        el('strong', { textContent: fmt(when, { time: false }) }), ` · ${TIPI[d.tipo] ?? d.tipo}`,
        d.stato === 'completata' ? ` · ${euro(d.incassato)}` : '',
        d.esito ? el('span', { className: 'c-hist-esito', textContent: d.esito }) : null);
      b.addEventListener('click', () => ctx.open?.(x.id));
      return el('li', {}, b);
    }) : [el('li', { className: 'muted', textContent: T.history.none })]));

    if (!dirty) { // i campi seguono i dati salvati solo se non li si sta modificando
      for (const st of STATI) radios[st].checked = st === data.stato;
      dt.value = s ? toLocalInput(s.start) : '';
      dur.value = String(DURATE.includes(data.durata) ? data.durata : DURATA_PREDEFINITA);
      addr.value = data.indirizzo || '';
      note.value = data.nota || '';
    }
    syncSched();
  }

  return { li, refresh, dirty: () => dirty, focusSchedule: () => { radios.programmata.focus(); } };
}
