// Disponibilità pubbliche (raccolta "disponibilita"): per ogni giorno solo le fasce occupate,
// senza nomi, telefoni o indirizzi. Le calcola il portale dalle richieste programmate:
// - all'apertura ricalcola tutto (da oggi in avanti) e corregge i giorni diversi;
// - poi a ogni aggiornamento delle richieste (programmo, sposto, rifiuto, riporto a "da
//   programmare", anche da un altro dispositivo) riscrive solo i giorni cambiati.
import { collection, query, where, getDocs, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/app.js';
import { dayKey, occupiedByDay } from '../firebase/fasce.js';

const COLL = 'disponibilita';

export function createAvailabilitySync() {
  let stored = null; // giorno → "fasce,separate" com'è salvato ora
  let loading = null, timer = null, running = Promise.resolve(), latest = [];

  async function load() {
    const today = dayKey(new Date());
    const snap = await getDocs(query(collection(db, COLL), where('giorno', '>=', today)));
    stored = new Map(snap.docs.map((d) => [d.id, (d.data().occupate || []).join(',')]));
  }

  async function write(docs) {
    if (!stored) { loading ??= load().catch((e) => { loading = null; throw e; }); await loading; }
    const today = dayKey(new Date());
    const want = occupiedByDay(docs);
    const days = new Set([...want.keys(), ...stored.keys()].filter((k) => k >= today));
    const changes = [];
    for (const k of days) {
      const v = (want.get(k) || []).join(',');
      if ((stored.get(k) ?? '') !== v || (!stored.has(k) && v)) changes.push([k, v]);
    }
    for (const [k, v] of changes) {
      await setDoc(doc(db, COLL, k), { giorno: k, occupate: v ? v.split(',') : [], aggiornataIl: serverTimestamp() });
      stored.set(k, v);
    }
    return changes.length;
  }

  return {
    // da chiamare a ogni aggiornamento delle richieste; le scritture si mettono in fila
    update(docs) {
      latest = docs;
      clearTimeout(timer);
      timer = setTimeout(() => {
        running = running.then(() => write(latest)).then(
          (n) => { if (n) console.info(`Disponibilità aggiornate: ${n} giorni`); },
          (err) => console.warn('Disponibilità non aggiornate:', err.code || err.message),
        );
      }, 300);
    },
    reset() { stored = null; loading = null; clearTimeout(timer); },
    get settled() { return running; },
  };
}
