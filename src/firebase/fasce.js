// Giorni e fasce orarie per la "fascia preferita" del modulo e per le disponibilità pubbliche.
// Tutto nel fuso di Verona (Europe/Rome), qualunque sia il fuso del telefono o del computer.
// Un giorno si scrive come testo "AAAA-MM-GG" (lo stesso formato controllato da firestore.rules).
import { FASCE, DURATA_PREDEFINITA, LAVORATIVI_PREDEFINITI } from './schema.js';

export const TZ = 'Europe/Rome';
export const FASCE_ORE = { '08-10': [8, 10], '10-12': [10, 12], '14-16': [14, 16], '16-18': [16, 18] };
export { FASCE };

const partsFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
// anno, mese, giorno, ora e minuti di un istante, come li vede un orologio di Verona
export function romeParts(date) {
  const p = Object.fromEntries(partsFmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute };
}
const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (date) => { const p = romeParts(date); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
// aritmetica sui giorni di calendario (senza ore: niente problemi con l'ora legale)
const keyToUTC = (key) => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export function addDays(key, n) {
  const t = new Date(keyToUTC(key) + n * 86400000);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}
// giorno della settimana: 1 = lunedì … 7 = domenica
export const weekday = (key) => ((new Date(keyToUTC(key)).getUTCDay() + 6) % 7) + 1;

// istante in cui a Verona sono le ore `hour` del giorno `key` (ora legale compresa)
export function romeDate(key, hour, minute = 0) {
  const [y, m, d] = key.split('-').map(Number);
  const want = Date.UTC(y, m - 1, d, hour, minute);
  let t = want;
  for (let i = 0; i < 2; i++) { // correzione per lo scarto del fuso in quel momento
    const p = romeParts(new Date(t));
    t += want - Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi);
  }
  return new Date(t);
}

// i prossimi `n` giorni a partire da domani (a Verona)
export function nextDays(n, now = new Date()) {
  const today = dayKey(now);
  return Array.from({ length: n }, (_, i) => addDays(today, i + 1));
}

// Festivi nazionali italiani (con Pasquetta) e 21 maggio, patrono di Verona: mai prenotabili.
// Il 4 ottobre (San Francesco) è di nuovo festa nazionale dal 2026.
const FESTIVI_FISSI = ['01-01', '01-06', '04-25', '05-01', '05-21', '06-02', '08-15', '10-04', '11-01', '12-08', '12-25', '12-26'];
// domenica di Pasqua (calendario gregoriano, metodo di Meeus)
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${pad(month)}-${pad(day)}`;
}
export function isHoliday(key) {
  const y = Number(key.slice(0, 4));
  if (y >= 2026 ? FESTIVI_FISSI.includes(key.slice(5)) : key.slice(5) !== '10-04' && FESTIVI_FISSI.includes(key.slice(5))) return true;
  const sunday = easter(y);
  return key === sunday || key === addDays(sunday, 1); // Pasqua e Pasquetta
}

export const DEFAULT_SETTINGS = { lavorativi: LAVORATIVI_PREDEFINITI, ferie: [] };
export const isWorkingDay = (key, s = DEFAULT_SETTINGS) =>
  (s.lavorativi ?? LAVORATIVI_PREDEFINITI).includes(weekday(key)) && !(s.ferie ?? []).includes(key) && !isHoliday(key);

// Fasce occupate per giorno: una fascia è occupata se un intervento programmato la tocca,
// anche solo in parte. docs: [{ id, data }] come nel portale. Restituisce Map giorno → [fasce].
export function occupiedByDay(docs, { except = null } = {}) {
  const out = new Map();
  for (const { id, data } of docs) {
    if (id === except || data.stato !== 'programmata' || !data.appuntamento) continue;
    const start = typeof data.appuntamento.toDate === 'function' ? data.appuntamento.toDate() : new Date(data.appuntamento);
    if (isNaN(start)) continue;
    const end = new Date(start.getTime() + (Number(data.durata) || DURATA_PREDEFINITA) * 60000);
    // tutti i giorni toccati (di solito uno solo)
    for (let key = dayKey(start), last = dayKey(new Date(end.getTime() - 1)); key <= last; key = addDays(key, 1)) {
      for (const f of FASCE) {
        const [h0, h1] = FASCE_ORE[f];
        if (start < romeDate(key, h1) && end > romeDate(key, h0)) {
          if (!out.has(key)) out.set(key, new Set());
          out.get(key).add(f);
        }
      }
    }
  }
  return new Map([...out].map(([k, set]) => [k, FASCE.filter((f) => set.has(f))]));
}
