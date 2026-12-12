// Forma di una richiesta in Firestore (raccolta "richieste").
// GLI STESSI VALORI sono controllati da firestore.rules: se cambi qui, cambia anche lì.
//
// Dati del cliente (scritti alla creazione, poi non si cambiano):
//   nome        testo 2–80
//   telefono    testo 6–25, solo cifre, spazi e + ( ) . / -
//   zona        testo 0–80 (facoltativo)
//   tipo        uno di TIPI
//   descrizione testo 0–1000 (facoltativo)
//   giornoPreferito  "AAAA-MM-GG" (facoltativo, insieme a fasciaPreferita)
//   fasciaPreferita  una di FASCE (facoltativa, insieme a giornoPreferito)
//   urgente     sì/no (facoltativo; il pubblico lo imposta solo alla creazione)
//   stato       alla creazione sempre "da_programmare"
//   creataIl    ora del server
// Solo il titolare (portale /gestione):
//   origine      id della richiesta da cui nasce un ritorno (solo alla creazione)
//   urgente      sì/no (lo può mettere o togliere in ogni momento)
//   stato        uno di STATI
//   appuntamento data e ora (obbligatoria se stato = "programmata")
//   durata       minuti, intero 15–720 (predefinita 60)
//   indirizzo    testo 0–200
//   nota         testo 0–2000 (nota interna)
//   esito        testo 0–2000 (cosa è stato fatto)
//   daTornare    sì/no
//   incassato    euro, numero 0–100000
//   chiusaIl     ora del server alla chiusura dell'intervento
//   aggiornataIl ora del server a ogni modifica

export const TIPI = ['riparazione', 'sostituzione', 'manutenzione', 'consulenza', 'grandine'];
export const STATI = ['da_programmare', 'programmata', 'completata', 'rifiutata'];
export const LIMITI = {
  nome: [2, 80], telefono: [6, 25], zona: [0, 80], descrizione: [0, 1000],
  nota: [0, 2000], indirizzo: [0, 200], esito: [0, 2000], durata: [15, 720], incassato: [0, 100000],
};
export const DURATA_PREDEFINITA = 60;
export const TELEFONO = /^[0-9+ ().\/-]+$/;
//
// Raccolte pubbliche (lettura per tutti, scrittura solo del titolare):
//   disponibilita/{AAAA-MM-GG}  { giorno: "AAAA-MM-GG", occupate: [FASCE…], aggiornataIl }
//                               (niente nomi, telefoni o indirizzi)
//   impostazioni/calendario     { lavorativi: [1…7] (1 = lunedì), ferie: ["AAAA-MM-GG"…], aggiornataIl }
export const FASCE = ['08-10', '10-12', '14-16', '16-18'];
export const LAVORATIVI_PREDEFINITI = [1, 2, 3, 4, 5]; // lunedì–venerdì
export const GIORNO = /^\d{4}-\d{2}-\d{2}$/;

// Urgente: se entra acqua o la finestra non si chiude, oppure se il tipo è "Danni da grandine"
export const isUrgent = ({ tipo, acqua }) => !!acqua || tipo === 'grandine';

// Controllo dei dati del cliente (modulo pubblico e nuova richiesta a mano): '' se va bene,
// altrimenti la chiave dell'errore (testi in content/it.js → request.errors)
export function checkClient(data) {
  const digits = (data.telefono || '').replace(/\D/g, '');
  const [nMin, nMax] = LIMITI.nome, [tMin, tMax] = LIMITI.telefono;
  return {
    nome: data.nome && data.nome.length >= nMin && data.nome.length <= nMax ? '' : 'name',
    telefono: !data.telefono ? 'phoneMissing'
      : (TELEFONO.test(data.telefono) && data.telefono.length >= tMin && data.telefono.length <= tMax && digits.length >= 6 && digits.length <= 15) ? '' : 'phoneInvalid',
    tipo: TIPI.includes(data.tipo) ? '' : 'type',
  };
}
