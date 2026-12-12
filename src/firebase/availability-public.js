// Disponibilità per il modulo pubblico: giorni lavorativi/ferie e fasce già occupate.
// Legge solo documenti pubblici (impostazioni/calendario e disponibilita), mai le richieste.
// Si carica solo quando il modulo sta per comparire (import dinamico).
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from './app.js';
import { DEFAULT_SETTINGS } from './fasce.js';

export async function loadAvailability(first, last) {
  const [s, d] = await Promise.all([
    getDoc(doc(db, 'impostazioni', 'calendario')),
    getDocs(query(collection(db, 'disponibilita'), where('giorno', '>=', first), where('giorno', '<=', last))),
  ]);
  const data = s.exists() ? s.data() : {};
  const settings = {
    lavorativi: Array.isArray(data.lavorativi) ? data.lavorativi : DEFAULT_SETTINGS.lavorativi,
    ferie: Array.isArray(data.ferie) ? data.ferie : [],
  };
  const busy = new Map(d.docs.map((x) => [x.id, Array.isArray(x.data().occupate) ? x.data().occupate : []]));
  return { settings, busy };
}
