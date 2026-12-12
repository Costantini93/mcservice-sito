// Prova delle regole Firestore sull'emulatore locale (dati finti).
// Avvio: npm run test:regole   (serve Java per l'emulatore di Firestore)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, addDoc, collection, serverTimestamp, Timestamp, deleteField } from 'firebase/firestore';

const OWNER = 'e3W7Lbh7MSdEqqcIegWxjNRZml52';
let env;
const ok = { nome: 'Mario Prova', telefono: '+39 333 000 0000', tipo: 'grandine', stato: 'da_programmare', creataIl: serverTimestamp() };

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'mc-service-prova',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'richieste/esistente'), { ...ok, creataIl: Timestamp.now() });
  });
});

const pub = () => env.unauthenticatedContext().firestore();
const owner = () => env.authenticatedContext(OWNER).firestore();
const other = () => env.authenticatedContext('utente-qualsiasi').firestore();
const req = (db) => collection(db, 'richieste');

// ---- pubblico: solo creazione ----
test('pubblico: crea una richiesta valida (minima)', () => assertSucceeds(addDoc(req(pub()), ok)));
test('pubblico: crea con zona e descrizione', () => assertSucceeds(addDoc(req(pub()), { ...ok, zona: 'Verona', descrizione: 'Prova '.repeat(10) })));
test('pubblico: rifiuta stato diverso da da_programmare', () => assertFails(addDoc(req(pub()), { ...ok, stato: 'programmata' })));
test('pubblico: rifiuta campi non ammessi', () => assertFails(addDoc(req(pub()), { ...ok, nota: 'x' })));
test('pubblico: rifiuta senza telefono', () => { const { telefono, ...d } = ok; return assertFails(addDoc(req(pub()), d)); });
test('pubblico: rifiuta tipo inesistente', () => assertFails(addDoc(req(pub()), { ...ok, tipo: 'altro' })));
test('pubblico: rifiuta nome troppo lungo', () => assertFails(addDoc(req(pub()), { ...ok, nome: 'x'.repeat(81) })));
test('pubblico: rifiuta nome di una lettera', () => assertFails(addDoc(req(pub()), { ...ok, nome: 'x' })));
test('pubblico: rifiuta telefono con lettere', () => assertFails(addDoc(req(pub()), { ...ok, telefono: '333abc4444' })));
test('pubblico: rifiuta descrizione oltre 1000', () => assertFails(addDoc(req(pub()), { ...ok, descrizione: 'x'.repeat(1001) })));
test('pubblico: rifiuta tipi sbagliati (numero al posto del testo)', () => assertFails(addDoc(req(pub()), { ...ok, telefono: 3330000000 })));
test('pubblico: rifiuta data di creazione inventata', () => assertFails(addDoc(req(pub()), { ...ok, creataIl: Timestamp.fromDate(new Date(2020, 0, 1)) })));
test('pubblico: non legge una richiesta', () => assertFails(getDoc(doc(pub(), 'richieste/esistente'))));
test("pubblico: non legge l'elenco", () => assertFails(getDocs(req(pub()))));
test('pubblico: non modifica', () => assertFails(updateDoc(doc(pub(), 'richieste/esistente'), { stato: 'completata', aggiornataIl: serverTimestamp() })));
test('pubblico: non cancella', () => assertFails(deleteDoc(doc(pub(), 'richieste/esistente'))));
test('pubblico: non scrive in altre raccolte', () => assertFails(setDoc(doc(pub(), 'altro/x'), { a: 1 })));

// ---- altro utente con accesso: come il pubblico ----
test('altro utente: non legge', () => assertFails(getDocs(req(other()))));
test('altro utente: non modifica', () => assertFails(updateDoc(doc(other(), 'richieste/esistente'), { stato: 'completata', aggiornataIl: serverTimestamp() })));

// ---- titolare ----
test("titolare: legge l'elenco", () => assertSucceeds(getDocs(req(owner()))));
test('titolare: programma con data e ora', () => assertSucceeds(updateDoc(doc(owner(), 'richieste/esistente'), { stato: 'programmata', appuntamento: Timestamp.fromDate(new Date(2027, 0, 15, 9, 0)), nota: 'Portare scala', aggiornataIl: serverTimestamp() })));
test('titolare: "programmata" senza data è rifiutata', () => assertFails(updateDoc(doc(owner(), 'richieste/esistente'), { stato: 'programmata', aggiornataIl: serverTimestamp() })));
test('titolare: completata e rifiutata', async () => {
  await assertSucceeds(updateDoc(doc(owner(), 'richieste/esistente'), { stato: 'completata', aggiornataIl: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(owner(), 'richieste/esistente'), { stato: 'rifiutata', aggiornataIl: serverTimestamp() }));
});
test('titolare: torna a da programmare togliendo la data', () => assertSucceeds(updateDoc(doc(owner(), 'richieste/esistente'), { stato: 'da_programmare', appuntamento: deleteField(), aggiornataIl: serverTimestamp() })));
test('titolare: stato inesistente rifiutato', () => assertFails(updateDoc(doc(owner(), 'richieste/esistente'), { stato: 'archiviata', aggiornataIl: serverTimestamp() })));
test('titolare: non cambia i dati del cliente', () => assertFails(updateDoc(doc(owner(), 'richieste/esistente'), { telefono: '000000', aggiornataIl: serverTimestamp() })));
test('titolare: nota oltre 2000 rifiutata', () => assertFails(updateDoc(doc(owner(), 'richieste/esistente'), { stato: 'completata', nota: 'x'.repeat(2001), aggiornataIl: serverTimestamp() })));
test('titolare: non cancella', () => assertFails(deleteDoc(doc(owner(), 'richieste/esistente'))));

// ---- campi di lavoro: solo il titolare, con tipo e lunghezza controllati ----
const upd = (db, d) => updateDoc(doc(db, 'richieste/esistente'), { ...d, aggiornataIl: serverTimestamp() });
const prog = { stato: 'programmata', appuntamento: Timestamp.fromDate(new Date(2027, 0, 15, 9, 0)) };
const chiusura = { stato: 'completata', esito: 'Sostituito il vetro', daTornare: true, incassato: 120.5, chiusaIl: serverTimestamp() };

test('pubblico: non crea con indirizzo', () => assertFails(addDoc(req(pub()), { ...ok, indirizzo: 'Via Roma 1' })));
test('pubblico: non crea con durata', () => assertFails(addDoc(req(pub()), { ...ok, durata: 60 })));
test('pubblico: non crea con esito o incassato', () => assertFails(addDoc(req(pub()), { ...ok, esito: 'x', incassato: 10 })));
test('altro utente: non crea con campi del titolare', () => assertFails(addDoc(req(other()), { ...ok, indirizzo: 'Via Roma 1' })));
test('pubblico: non scrive i campi di chiusura', () => assertFails(upd(pub(), chiusura)));

test('titolare: nuova richiesta a mano', () => assertSucceeds(addDoc(req(owner()), { ...ok, zona: 'Verona', descrizione: 'Ha telefonato' })));
test('titolare: ritorno con indirizzo, durata e origine', () => assertSucceeds(addDoc(req(owner()), { ...ok, indirizzo: 'Via Roma 1', durata: 90, origine: 'esistente' })));
test('titolare: nuova richiesta già programmata rifiutata (si programma dopo)', () => assertFails(addDoc(req(owner()), { ...ok, stato: 'programmata' })));
test('titolare: nuova richiesta con esito rifiutata', () => assertFails(addDoc(req(owner()), { ...ok, esito: 'x' })));
test('titolare: nuova richiesta con durata non intera rifiutata', () => assertFails(addDoc(req(owner()), { ...ok, durata: 60.5 })));

test('titolare: programma con durata e indirizzo', () => assertSucceeds(upd(owner(), { ...prog, durata: 90, indirizzo: 'Via Roma 1, Verona' })));
test('titolare: sposta l’appuntamento', async () => {
  await assertSucceeds(upd(owner(), { ...prog, durata: 60 }));
  await assertSucceeds(upd(owner(), { stato: 'programmata', appuntamento: Timestamp.fromDate(new Date(2027, 0, 16, 14, 30)) }));
});
test('titolare: durata sotto 15 minuti rifiutata', () => assertFails(upd(owner(), { ...prog, durata: 5 })));
test('titolare: durata oltre 12 ore rifiutata', () => assertFails(upd(owner(), { ...prog, durata: 1000 })));
test('titolare: durata come testo rifiutata', () => assertFails(upd(owner(), { ...prog, durata: '60' })));
test('titolare: indirizzo oltre 200 rifiutato', () => assertFails(upd(owner(), { ...prog, indirizzo: 'x'.repeat(201) })));
test('titolare: chiude l’intervento', () => assertSucceeds(upd(owner(), chiusura)));
test('titolare: chiude con incassato intero e senza ritorno', () => assertSucceeds(upd(owner(), { ...chiusura, daTornare: false, incassato: 80 })));
test('titolare: incassato negativo rifiutato', () => assertFails(upd(owner(), { ...chiusura, incassato: -5 })));
test('titolare: incassato come testo rifiutato', () => assertFails(upd(owner(), { ...chiusura, incassato: '120' })));
test('titolare: incassato oltre 100000 rifiutato', () => assertFails(upd(owner(), { ...chiusura, incassato: 100001 })));
test('titolare: "serve tornare" non sì/no rifiutato', () => assertFails(upd(owner(), { ...chiusura, daTornare: 'si' })));
test('titolare: esito oltre 2000 rifiutato', () => assertFails(upd(owner(), { ...chiusura, esito: 'x'.repeat(2001) })));
test('titolare: data di chiusura come testo rifiutata', () => assertFails(upd(owner(), { ...chiusura, chiusaIl: '2027-01-15' })));
test('titolare: non aggiunge l’origine dopo la creazione', () => assertFails(upd(owner(), { stato: 'da_programmare', origine: 'altra' })));

// ---- preferenza di giorno e fascia (alla creazione, poi non si cambia) ----
const pref = { giornoPreferito: '2027-01-15', fasciaPreferita: '10-12' };
test('pubblico: crea con giorno e fascia preferiti', () => assertSucceeds(addDoc(req(pub()), { ...ok, ...pref })));
test('pubblico: solo il giorno senza fascia rifiutato', () => assertFails(addDoc(req(pub()), { ...ok, giornoPreferito: '2027-01-15' })));
test('pubblico: solo la fascia senza giorno rifiutata', () => assertFails(addDoc(req(pub()), { ...ok, fasciaPreferita: '10-12' })));
test('pubblico: fascia inesistente rifiutata', () => assertFails(addDoc(req(pub()), { ...ok, ...pref, fasciaPreferita: '12-14' })));
test('pubblico: giorno in formato sbagliato rifiutato', () => assertFails(addDoc(req(pub()), { ...ok, ...pref, giornoPreferito: '15/01/2027' })));
test('pubblico: giorno come data (non testo) rifiutato', () => assertFails(addDoc(req(pub()), { ...ok, ...pref, giornoPreferito: Timestamp.now() })));
test('titolare: nuova richiesta a mano con preferenza', () => assertSucceeds(addDoc(req(owner()), { ...ok, ...pref })));
test('titolare: non cambia la preferenza dopo la creazione', () => assertFails(upd(owner(), { stato: 'da_programmare', ...pref })));

// ---- urgenza: il pubblico la imposta solo alla creazione, poi solo il titolare ----
test('pubblico: crea una richiesta urgente', () => assertSucceeds(addDoc(req(pub()), { ...ok, urgente: true })));
test('pubblico: crea una richiesta non urgente', () => assertSucceeds(addDoc(req(pub()), { ...ok, tipo: 'manutenzione', urgente: false })));
test('pubblico: urgente non sì/no rifiutato', () => assertFails(addDoc(req(pub()), { ...ok, urgente: 'si' })));
test('pubblico: non cambia l’urgenza dopo la creazione', () => assertFails(upd(pub(), { stato: 'da_programmare', urgente: false })));
test('altro utente: non cambia l’urgenza', () => assertFails(upd(other(), { stato: 'da_programmare', urgente: true })));
test('titolare: mette e toglie l’urgenza', async () => {
  await assertSucceeds(upd(owner(), { stato: 'da_programmare', urgente: true }));
  await assertSucceeds(upd(owner(), { stato: 'da_programmare', urgente: false }));
});
test('titolare: urgente non sì/no rifiutato', () => assertFails(upd(owner(), { stato: 'da_programmare', urgente: 1 })));
test('titolare: nuova richiesta a mano urgente', () => assertSucceeds(addDoc(req(owner()), { ...ok, urgente: true })));

// ---- disponibilità pubblica: si legge, la scrive solo il titolare ----
const disp = (db, id = '2027-01-15') => doc(db, `disponibilita/${id}`);
const occ = (o = ['10-12']) => ({ giorno: '2027-01-15', occupate: o, aggiornataIl: serverTimestamp() });
test('pubblico: legge le disponibilità', async () => {
  await env.withSecurityRulesDisabled((c) => setDoc(disp(c.firestore()), { giorno: '2027-01-15', occupate: ['08-10'], aggiornataIl: Timestamp.now() }));
  await assertSucceeds(getDoc(disp(pub())));
  await assertSucceeds(getDocs(collection(pub(), 'disponibilita')));
});
test('pubblico: non scrive le disponibilità', () => assertFails(setDoc(disp(pub()), occ())));
test('altro utente: non scrive le disponibilità', () => assertFails(setDoc(disp(other()), occ())));
test('titolare: scrive e aggiorna le fasce occupate', async () => {
  await assertSucceeds(setDoc(disp(owner()), occ(['08-10', '10-12'])));
  await assertSucceeds(setDoc(disp(owner()), occ([])));
});
test('titolare: niente nomi o telefoni nelle disponibilità', () => assertFails(setDoc(disp(owner()), { ...occ(), nome: 'Mario' })));
test('titolare: fascia inesistente rifiutata', () => assertFails(setDoc(disp(owner()), occ(['12-14']))));
test('titolare: giorno diverso dall’id rifiutato', () => assertFails(setDoc(disp(owner(), '2027-01-16'), occ())));
test('titolare: id che non è un giorno rifiutato', () => assertFails(setDoc(disp(owner(), 'prova'), { ...occ(), giorno: 'prova' })));
test('titolare: non cancella le disponibilità', async () => {
  await env.withSecurityRulesDisabled((c) => setDoc(disp(c.firestore()), { giorno: '2027-01-15', occupate: [], aggiornataIl: Timestamp.now() }));
  await assertFails(deleteDoc(disp(owner())));
});

// ---- impostazioni del calendario: si leggono, le scrive solo il titolare ----
const imp = (db) => doc(db, 'impostazioni/calendario');
const cal = { lavorativi: [1, 2, 3, 4, 5], ferie: ['2027-08-15'], aggiornataIl: serverTimestamp() };
test('pubblico: legge le impostazioni', () => assertSucceeds(getDoc(imp(pub()))));
test('pubblico: non scrive le impostazioni', () => assertFails(setDoc(imp(pub()), cal)));
test('titolare: salva giorni lavorativi e ferie', () => assertSucceeds(setDoc(imp(owner()), cal)));
test('titolare: giorno della settimana inesistente rifiutato', () => assertFails(setDoc(imp(owner()), { ...cal, lavorativi: [0, 1] })));
test('titolare: campi in più nelle impostazioni rifiutati', () => assertFails(setDoc(imp(owner()), { ...cal, nota: 'x' })));
test('pubblico: non legge altri documenti delle impostazioni', () => assertFails(getDoc(doc(pub(), 'impostazioni/altro'))));
