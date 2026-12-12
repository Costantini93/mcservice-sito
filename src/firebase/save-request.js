// Salvataggio di una richiesta dal modulo pubblico. Si carica solo quando serve (import dinamico),
// così Firebase non rallenta l'apertura del sito.
// Restituisce la promessa della scrittura: si risolve quando Firestore conferma (senza rete
// Firestore riprova da solo, quindi la conferma può arrivare anche tardi).
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './app.js';
import { requests } from '../config.js';
import { FASCE, GIORNO, isUrgent } from './schema.js';

export async function saveRequest(data) {
  const doc = { nome: data.nome, telefono: data.telefono, tipo: data.tipo, stato: 'da_programmare', creataIl: serverTimestamp() };
  if (data.zona) doc.zona = data.zona;
  if (data.descrizione) doc.descrizione = data.descrizione;
  // giorno e fascia preferiti: entrambi o nessuno
  if (GIORNO.test(data.giorno || '') && FASCE.includes(data.fascia)) { doc.giornoPreferito = data.giorno; doc.fasciaPreferita = data.fascia; }
  // si scrive solo se è urgente (assente = non urgente)
  if (isUrgent({ tipo: data.tipo, acqua: data.acqua === 'si' })) doc.urgente = true;
  const ref = await addDoc(collection(db, requests.collection), doc);
  return ref.id;
}
