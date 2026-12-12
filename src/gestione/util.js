// Strumenti comuni del portale: date, numeri di telefono, sovrapposizioni, collegamenti.
import { DURATA_PREDEFINITA } from '../firebase/schema.js';

export const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.flat().filter((k) => k != null && k !== false));
  return n;
};

export const toDate = (v) => (v?.toDate ? v.toDate() : v instanceof Date ? v : null);
const thisYear = new Date().getFullYear();

// "ven 15 gen, 09:30" (anno solo se diverso da quello in corso)
export const fmt = (d, { weekday = false, time = true } = {}) => d ? new Intl.DateTimeFormat('it-IT', {
  ...(weekday ? { weekday: 'short' } : {}), day: 'numeric', month: 'short',
  ...(d.getFullYear() !== thisYear ? { year: 'numeric' } : {}),
  ...(time ? { hour: '2-digit', minute: '2-digit' } : {}),
}).format(d) : '—';
export const fmtTime = (d) => new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(d);
// "venerdì 15 gennaio" per il messaggio al cliente
export const fmtLongDay = (d) => new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
export const euro = (n) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(n || 0);

export const toLocalInput = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

// numero del cliente in formato internazionale per wa.me: prefisso 39 se manca
export function waNumber(tel) {
  const t = String(tel || '').trim();
  const digits = t.replace(/\D/g, '');
  if (t.startsWith('+')) return digits;
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('39') && digits.length >= 11) return digits;
  return '39' + digits;
}
// stessa persona: stesso numero, comunque sia scritto
export const samePhone = (a, b) => waNumber(a) === waNumber(b);

export const telHref = (tel) => `tel:${String(tel || '').replace(/[^\d+]/g, '')}`;
// il comune si aggiunge solo se l'indirizzo non lo contiene già
export function mapsHref(indirizzo, zona) {
  const dest = zona && !indirizzo.toLowerCase().includes(zona.trim().toLowerCase()) ? `${indirizzo}, ${zona}` : indirizzo;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
}

// inizio e fine di un intervento programmato
export function span(data) {
  const s = toDate(data.appuntamento);
  if (!s) return null;
  return { start: s, end: new Date(s.getTime() + (data.durata || DURATA_PREDEFINITA) * 60000) };
}
// interventi programmati che si accavallano con [start, end), escluso id
export function overlaps(docs, id, start, end) {
  return docs.filter((d) => d.id !== id && d.data.stato === 'programmata').filter((d) => {
    const s = span(d.data);
    return s && s.start < end && start < s.end;
  });
}

// importo scritto a mano: "85,50", "1.200", "120 €" → numero (NaN se non valido)
export function parseEuro(text) {
  let t = String(text || '').replace(/[€\s]/g, '');
  if (!t) return 0;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  return Math.round(parseFloat(t) * 100) / 100;
}

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const startOfWeek = (d) => addDays(startOfDay(d), -((d.getDay() + 6) % 7)); // lunedì
export const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
