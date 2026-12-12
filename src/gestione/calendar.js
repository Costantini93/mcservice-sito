// Calendario degli interventi: settimana su schermo largo, giorno sul telefono.
// Mostra le richieste programmate (e le completate, attenuate) con ora, nome, comune e tipo.
// Un clic su un intervento apre la sua scheda con tutte le azioni.
import { it } from '../content/it.js';
import { el, span, fmtTime, addDays, startOfDay, startOfWeek, sameDay } from './util.js';

const T = it.admin;
const C = T.calendar;
const TIPI = it.request.types;
const HOUR_PX = 56; // altezza di un'ora
const wide = matchMedia('(min-width: 760px)');

export function createCalendar(root, { all, open }) {
  let anchor = startOfDay(new Date());
  const title = el('h2', { className: 'cal-title' });
  const prev = el('button', { type: 'button', className: 'a-btn a-btn-ghost cal-nav' }, '‹');
  const next = el('button', { type: 'button', className: 'a-btn a-btn-ghost cal-nav' }, '›');
  const today = el('button', { type: 'button', className: 'a-btn a-btn-ghost', textContent: C.today });
  const grid = el('div', { className: 'cal-grid' });
  const empty = el('p', { className: 'a-state' });
  root.append(el('div', { className: 'cal-bar' }, prev, today, next, title), empty, grid);

  const step = (n) => { anchor = addDays(anchor, n * (wide.matches ? 7 : 1)); render(); };
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  today.addEventListener('click', () => { anchor = startOfDay(new Date()); render(); });
  wide.addEventListener('change', () => render());
  // sul telefono si scorre anche con un gesto orizzontale
  let x0 = null;
  grid.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  grid.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 70) step(dx < 0 ? 1 : -1);
  });

  function render() {
    const week = wide.matches;
    const first = week ? startOfWeek(anchor) : anchor;
    const days = Array.from({ length: week ? 7 : 1 }, (_, i) => addDays(first, i));
    const last = addDays(first, days.length);
    prev.setAttribute('aria-label', week ? C.prevWeek : C.prevDay);
    next.setAttribute('aria-label', week ? C.nextWeek : C.nextDay);
    const f = (d, o) => new Intl.DateTimeFormat('it-IT', o).format(d);
    title.textContent = week
      ? `${f(first, { day: 'numeric', month: 'short' })} – ${f(addDays(last, -1), { day: 'numeric', month: 'short', year: 'numeric' })}`
      : f(first, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    // interventi nel periodo
    const events = all().filter((d) => (d.data.stato === 'programmata' || d.data.stato === 'completata'))
      .map((d) => ({ ...d, s: span(d.data) })).filter((d) => d.s && d.s.start < last && d.s.end > first);
    // fascia oraria: 7–20, allargata se un intervento è prima o dopo
    let h0 = 7, h1 = 20;
    for (const e of events) { h0 = Math.min(h0, e.s.start.getHours()); h1 = Math.max(h1, Math.min(24, e.s.end.getHours() + (e.s.end.getMinutes() ? 1 : 0))); }
    empty.textContent = events.length ? '' : (week ? C.emptyWeek : C.empty);

    grid.style.setProperty('--days', String(days.length));
    grid.style.setProperty('--hour', `${HOUR_PX}px`);
    const now = new Date();
    const head = el('div', { className: 'cal-head' }, el('span'), days.map((d) => el('div', { className: `cal-day-h${sameDay(d, now) ? ' is-today' : ''}` },
      el('span', { className: 'cal-wd', textContent: f(d, { weekday: 'short' }) }), el('span', { className: 'cal-dn', textContent: f(d, { day: 'numeric' }) }))));
    const hours = el('div', { className: 'cal-hours' }, Array.from({ length: h1 - h0 }, (_, i) => el('span', { textContent: `${String(h0 + i).padStart(2, '0')}:00` })));
    const weights = []; // per ogni giorno: quanti interventi al massimo stanno affiancati
    const cols = days.map((d) => {
      const col = el('div', { className: `cal-col${sameDay(d, now) ? ' is-today' : ''}` });
      col.style.height = `${(h1 - h0) * HOUR_PX}px`;
      const dayEnd = addDays(d, 1);
      const mine = events.filter((e) => e.s.start < dayEnd && e.s.end > d).sort((a, b) => a.s.start - b.s.start);
      // interventi accavallati affiancati: ognuno nella prima colonna libera del suo gruppo
      const lanes = []; let group = [];
      const flush = () => { const n = Math.max(1, ...group.map((g) => g.lane + 1)); group.forEach((g) => { g.lanes = n; }); group = []; lanes.length = 0; };
      for (const e of mine) {
        if (group.length && !group.some((g) => g.s.end > e.s.start)) flush();
        let lane = lanes.findIndex((end) => end <= e.s.start);
        if (lane < 0) { lane = lanes.length; lanes.push(e.s.end); } else lanes[lane] = e.s.end;
        e.lane = lane; group.push(e);
      }
      flush();
      weights.push(Math.max(1, ...mine.map((e) => e.lanes)));
      for (const e of mine) {
        const start = Math.max(e.s.start, d), end = Math.min(e.s.end, dayEnd);
        const top = ((start - d) / 3600000 - h0) * HOUR_PX;
        const h = Math.max(30, ((end - start) / 3600000) * HOUR_PX - 2);
        const done = e.data.stato === 'completata';
        // prima il nome, poi l'ora; nei riquadri stretti l'ora di fine e comune/tipo spariscono (CSS)
        const meta = [e.data.zona, TIPI[e.data.tipo]].filter(Boolean).join(' · ');
        const b = el('button', { type: 'button', className: `cal-ev${done ? ' is-done' : ''}${e.data.urgente ? ' is-urgent' : ''}${e.lanes > 1 ? ' is-narrow' : ''}${h < 44 ? ' is-short' : ''}${h < 62 ? ' no-meta' : ''}` },
          el('strong', { className: 'cal-ev-name', textContent: e.data.nome }),
          el('span', { className: 'cal-ev-time' }, fmtTime(e.s.start), el('span', { className: 'cal-ev-end', textContent: `–${fmtTime(e.s.end)}` })),
          el('span', { className: 'cal-ev-meta', textContent: meta }));
        b.title = `${e.data.nome}\n${fmtTime(e.s.start)}–${fmtTime(e.s.end)}${meta ? `\n${meta}` : ''}`;
        b.style.top = `${top}px`; b.style.height = `${h}px`;
        b.style.left = `calc(${(100 / e.lanes) * e.lane}% + 2px)`; b.style.width = `calc(${100 / e.lanes}% - 4px)`;
        b.setAttribute('aria-label', `${fmtTime(e.s.start)}, ${e.data.nome}, ${[e.data.zona, TIPI[e.data.tipo]].filter(Boolean).join(', ')}${e.data.urgente ? `, ${it.admin.urgent.label}` : ''}${done ? `, ${C.completed}` : ''}`);
        b.addEventListener('click', () => open(e.id));
        col.append(b);
      }
      // ora attuale
      if (sameDay(d, now)) {
        const y = ((now - d) / 3600000 - h0) * HOUR_PX;
        if (y > 0 && y < (h1 - h0) * HOUR_PX) { const line = el('div', { className: 'cal-now' }); line.style.top = `${y}px`; col.append(line); }
      }
      return col;
    });
    const body = el('div', { className: 'cal-body' }, hours, cols);
    // settimana: i giorni con interventi affiancati prendono più spazio, così i nomi si leggono
    if (week) {
      const tpl = `48px ${weights.map((w) => `minmax(0, ${w}fr)`).join(' ')}`;
      head.style.gridTemplateColumns = tpl; body.style.gridTemplateColumns = tpl;
    }
    grid.replaceChildren(head, body);
  }

  return { render };
}
