// Riepilogo per mese: interventi chiusi e totale incassato (richieste completate, nel mese di
// chiusura; per quelle chiuse prima che esistesse la data di chiusura conta l'appuntamento).
import { it } from '../content/it.js';
import { el, toDate, euro } from './util.js';

const S = it.admin.summary;

export function renderSummary(root, docs) {
  const months = new Map(); // "2027-01" → { date, n, total }
  for (const d of docs) {
    if (d.data.stato !== 'completata') continue;
    const when = toDate(d.data.chiusaIl) || toDate(d.data.appuntamento) || toDate(d.data.aggiornataIl);
    if (!when) continue;
    const key = `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}`;
    const m = months.get(key) ?? { date: new Date(when.getFullYear(), when.getMonth(), 1), n: 0, total: 0 };
    m.n++; m.total += Number(d.data.incassato) || 0;
    months.set(key, m);
  }
  const rows = [...months.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  const monthName = (d) => new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' }).format(d);
  root.replaceChildren(
    el('h2', { className: 'sum-title', textContent: S.title }),
    rows.length ? el('table', { className: 'sum-table' },
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', textContent: S.month }), el('th', { scope: 'col', textContent: S.closed }), el('th', { scope: 'col', textContent: S.total }))),
      el('tbody', {}, rows.map(([, m]) => el('tr', {}, el('th', { scope: 'row', textContent: monthName(m.date) }), el('td', { textContent: String(m.n) }), el('td', { textContent: euro(m.total) })))),
    ) : el('p', { className: 'a-state', textContent: S.empty }),
    el('p', { className: 'sum-note', textContent: S.note }),
  );
}
