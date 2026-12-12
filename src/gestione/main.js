// Portale /gestione: accesso con email e password (senza registrazione) e tre viste:
//   Schede      elenco in tempo reale con filtri per stato
//   Calendario  settimana su schermo largo, giorno sul telefono; un clic apre la scheda
//   Riepilogo   per mese: interventi chiusi e totale incassato
// più "Nuova richiesta" a mano. Chi può leggere e scrivere lo decidono le regole di Firestore
// (solo l'UID del titolare): un altro account entra ma vede "non ha accesso".
import '../styles/base.css';
import './gestione.css';
import { getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { app, db, USE_EMULATORS, EMULATOR_HOST } from '../firebase/app.js';
import { STATI } from '../firebase/schema.js';
import { company, requests } from '../config.js';
import { it } from '../content/it.js';
import { el, toDate } from './util.js';
import { makeCard } from './card.js';
import { createCalendar } from './calendar.js';
import { renderSummary } from './summary.js';
import { setupManual } from './manual.js';
import { setupSettings } from './settings.js';
import { createAvailabilitySync } from './disponibilita.js';

const T = it.admin;
const get = (path) => path.split('.').reduce((o, k) => o?.[k], it);
for (const node of document.querySelectorAll('[data-t]')) node.textContent = get(node.dataset.t) ?? '';
for (const node of document.querySelectorAll('[data-t-label]')) node.setAttribute('aria-label', get(node.dataset.tLabel) ?? '');
document.title = `${T.title} · ${company.name}`;
// logo del sito (public/img): la pagina sta in /gestione/, il logo una cartella sopra
for (const img of document.querySelectorAll('.admin-logo')) {
  if (company.logo) img.src = '../' + company.logo; else img.remove();
}

const auth = getAuth(app);
if (USE_EMULATORS) connectAuthEmulator(auth, `http://${EMULATOR_HOST}:9099`, { disableWarnings: true });

const $ = (s, root = document) => root.querySelector(s);
const loginView = $('.login'), appView = $('.app'), boot = $('.a-boot');

// ---------- accesso ----------
const loginForm = $('.login-card'), loginErr = $('.a-error'), loginBtn = loginForm.querySelector('button');
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#a-email').value.trim(), pass = $('#a-pass').value;
  if (!email || !pass) { showLoginError(T.login.wrong); return; }
  loginBtn.disabled = true; loginBtn.textContent = T.login.busy; loginErr.hidden = true;
  try {
    await signInWithEmailAndPassword(auth, email, pass);
    $('#a-pass').value = '';
  } catch (err) {
    const c = err?.code || '';
    showLoginError(/invalid-credential|wrong-password|user-not-found|invalid-email|user-disabled/.test(c) ? T.login.wrong
      : /too-many-requests/.test(c) ? T.login.tooMany : /network/.test(c) ? T.login.network : T.login.generic);
  } finally {
    loginBtn.disabled = false; loginBtn.textContent = T.login.submit;
  }
});
function showLoginError(msg) { loginErr.textContent = msg; loginErr.hidden = false; }
$('.a-logout').addEventListener('click', () => signOut(auth));

let stopList = null;
onAuthStateChanged(auth, (user) => {
  boot.hidden = true;
  stopList?.(); stopList = null;
  loginView.hidden = !!user; appView.hidden = !user;
  if (user) startList();
  else { cards.clear(); list.replaceChildren(); docs = []; if (dlgCard.open) dlgCard.close(); $('#a-email').focus(); }
});

// ---------- dati ----------
let docs = []; // { id, data }
let loaded = false, failed = null;
const all = () => docs;
// fasce occupate pubbliche: ricalcolate all'apertura e a ogni cambiamento delle richieste
const availability = createAvailabilitySync();
window.__availability = availability; // per le prove automatiche

function startList() {
  loaded = false; failed = null; renderAll();
  availability.reset();
  const q = query(collection(db, requests.collection), orderBy('creataIl', 'desc'));
  stopList = onSnapshot(q, (snap) => {
    loaded = true; failed = null;
    docs = snap.docs.map((d) => ({ id: d.id, data: d.data({ serverTimestamps: 'estimate' }) }));
    renderAll();
    // se una modifica poi fallisce, l'aggiornamento successivo riporta tutto com'era
    availability.update(docs);
  }, (err) => {
    console.warn('Elenco non disponibile:', err.code || err.message);
    failed = err.code === 'permission-denied' ? 'denied' : 'error';
    renderAll();
  });
}

// ---------- viste ----------
const VIEWS = ['cards', 'calendar', 'summary'];
let view = 'cards';
const viewNav = $('.views');
const viewBtns = Object.fromEntries(VIEWS.map((v) => {
  const b = el('button', { type: 'button', className: 'view-btn', textContent: T.views[v] });
  b.addEventListener('click', () => { view = v; renderAll(); });
  viewNav.append(b);
  return [v, b];
}));
const sections = Object.fromEntries(VIEWS.map((v) => [v, $(`.view-${v}`)]));

function renderAll() {
  for (const v of VIEWS) { sections[v].hidden = v !== view; viewBtns[v].setAttribute('aria-pressed', String(v === view)); }
  renderCards(); // aggiorna anche conteggi e messaggio di stato
  if (view !== 'cards' && (failed || !loaded)) { // caricamento ed errori anche nelle altre viste
    sections[view].replaceChildren(el('p', { className: stateMsg.className, textContent: stateMsg.textContent }));
    calendarBuilt = false;
  } else if (view === 'calendar') {
    if (!calendarBuilt) buildCalendar();
    calendar.render();
  } else if (view === 'summary') renderSummary(sections.summary, docs);
  if (dlgCard.open && dialogCard) {
    const d = docs.find((x) => x.id === dialogCard.id);
    if (d) dialogCard.card.refresh(d.data);
  }
  checkPending();
}

// ---------- schede ----------
const nav = $('.filters'), list = $('.cards'), stateMsg = $('.a-state');
const urgentBar = $('.a-urgent'), urgentText = $('.a-urgent-text'), urgentGo = $('.a-urgent-go');
urgentGo.addEventListener('click', () => { filter = 'da_programmare'; renderAll(); });
nav.setAttribute('aria-label', T.filtersLabel);
let filter = 'da_programmare';
const tabs = {};
for (const s of STATI) {
  const n = el('span', { className: 'count', textContent: '0' });
  const b = el('button', { type: 'button', className: `tab tab-${s}` }, el('span', { textContent: T.states[s] }), n);
  b.addEventListener('click', () => { filter = s; renderAll(); });
  tabs[s] = { b, n };
  nav.append(b);
}
const cards = new Map(); // id → scheda
const ctx = { all, open: (id, opts) => openCard(id, opts), changed: () => renderAll() };

function renderCards() {
  const counts = Object.fromEntries(STATI.map((s) => [s, 0]));
  for (const d of docs) if (counts[d.data.stato] !== undefined) counts[d.data.stato]++;
  for (const s of STATI) {
    tabs[s].n.textContent = String(counts[s]);
    tabs[s].b.setAttribute('aria-pressed', String(s === filter));
  }
  if (failed) {
    stateMsg.className = 'a-state is-error';
    stateMsg.replaceChildren(failed === 'denied' ? T.login.notAllowed : T.error, ' ');
    if (failed !== 'denied') {
      const retry = el('button', { type: 'button', className: 'a-btn a-btn-ghost', textContent: T.retry });
      retry.addEventListener('click', () => { stopList?.(); startList(); });
      stateMsg.append(retry);
    }
    list.replaceChildren(); cards.clear();
    return;
  }
  if (!loaded) { stateMsg.className = 'a-state'; stateMsg.textContent = T.loading; return; }

  // avviso: urgenti ancora da programmare (sparisce quando sono programmate, completate o rifiutate)
  const urgentToDo = docs.filter((d) => d.data.urgente && d.data.stato === 'da_programmare');
  urgentBar.hidden = !urgentToDo.length;
  urgentText.textContent = urgentToDo.length === 1 ? T.urgent.bannerOne : T.urgent.banner.replace('{n}', urgentToDo.length);
  urgentGo.hidden = filter === 'da_programmare';

  let shown = docs.filter((d) => d.data.stato === filter);
  const time = (v) => toDate(v)?.getTime() ?? 0;
  // le programmate in ordine di appuntamento (la più vicina in alto); le altre: le più recenti in alto
  if (filter === 'programmata') shown = shown.slice().sort((a, b) => (toDate(a.data.appuntamento)?.getTime() ?? Infinity) - (toDate(b.data.appuntamento)?.getTime() ?? Infinity));
  // da programmare: prima le urgenti, la più vecchia per prima; poi le altre, le più recenti in alto
  if (filter === 'da_programmare') {
    const urg = shown.filter((d) => d.data.urgente).sort((a, b) => time(a.data.creataIl) - time(b.data.creataIl));
    shown = [...urg, ...shown.filter((d) => !d.data.urgente)];
  }
  stateMsg.className = 'a-state';
  stateMsg.textContent = shown.length ? '' : T.empty[filter];

  // schede riusate: una modifica in corso non si perde quando arrivano aggiornamenti
  const keep = new Set(shown.map((d) => d.id));
  for (const [id, c] of cards) if (!keep.has(id) && !c.dirty()) { c.li.remove(); cards.delete(id); }
  shown.forEach((d, i) => {
    let c = cards.get(d.id);
    if (!c) { c = makeCard(d.id, ctx); cards.set(d.id, c); }
    c.refresh(d.data);
    if (list.children[i] !== c.li) list.insertBefore(c.li, list.children[i] ?? null);
  });
  // schede con modifiche non salvate che hanno cambiato stato altrove: restano in fondo
  for (const [id, c] of cards) if (!keep.has(id)) { const d = docs.find((x) => x.id === id); if (d) c.refresh(d.data); list.append(c.li); }
}

// ---------- calendario ----------
let calendar = null, calendarBuilt = false;
function buildCalendar() {
  sections.calendar.replaceChildren();
  calendar = createCalendar(sections.calendar, { all, open: (id) => openCard(id) });
  calendarBuilt = true;
}

// ---------- scheda in una finestra (dal calendario, dallo storico, dopo un ritorno) ----------
const dlgCard = $('.dlg-card'), dlgBody = dlgCard.querySelector('.dlg-body');
let dialogCard = null;
dlgCard.querySelector('.dlg-x').addEventListener('click', () => dlgCard.close());
dlgCard.addEventListener('click', (e) => { if (e.target === dlgCard) dlgCard.close(); }); // clic fuori
function openCard(id, { schedule = false } = {}) {
  const d = docs.find((x) => x.id === id);
  if (!d) { pending = { id, schedule }; return; } // appena creata: arriva col prossimo aggiornamento
  const card = makeCard(id, ctx);
  card.refresh(d.data);
  dialogCard = { id, card };
  dlgBody.replaceChildren(card.li);
  if (!dlgCard.open) dlgCard.showModal();
  dlgBody.scrollTop = 0;
  if (schedule) card.focusSchedule();
}
// richiesta appena creata (a mano o ritorno): la si apre appena compare nei dati
// (renderAll, chiamata a ogni aggiornamento, controlla se è arrivata)
let pending = null;
function checkPending() {
  if (pending && docs.some((x) => x.id === pending.id)) { const p = pending; pending = null; openCard(p.id, { schedule: p.schedule }); }
}

// ---------- nuova richiesta a mano ----------
const manual = setupManual($('.dlg-manual'), { open: openCard });
$('.a-new').addEventListener('click', () => manual.show());

// ---------- impostazioni: giorni lavorativi e ferie ----------
const settings = setupSettings($('.dlg-settings'));
$('.a-settings').addEventListener('click', () => settings.show());
