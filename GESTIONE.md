# Richieste di sopralluogo e portale /gestione (versione di PROVA)

Il modulo del sito salva le richieste in Firestore (raccolta `richieste`).
Il portale `/gestione` serve a vederle e gestirle. Non è collegato dal sito e non va nei motori di ricerca.

## Dove sono le cose

| Cosa | File |
|---|---|
| Configurazione Firebase e numero WhatsApp di PROVA | `src/config.js` → `requests` |
| Testi del modulo e del portale | `src/content/it.js` → `request`, `admin` |
| Regole di sicurezza | `firestore.rules` |
| Forma dei dati (stessi limiti delle regole) | `src/firebase/schema.js` |
| Portale | `gestione/index.html`, `src/gestione/` |
| Prove delle regole | `tests/regole.test.mjs` |

## 1. Pubblicare le regole (una volta, e a ogni modifica di `firestore.rules`)

**Ogni volta che cambia `firestore.rules`, va ripubblicato.** Con le regole vecchie succede questo:
- una richiesta con fascia preferita o urgente viene rifiutata;
- il modulo non mostra le fasce occupate;
- il portale non salva urgenze, disponibilità e impostazioni.

Finché le regole non sono pubblicate, Firestore resta chiuso a tutti:
- il modulo mostra "Non siamo riusciti a salvare la richiesta" e propone WhatsApp;
- il portale mostra un errore.

1. Apri <https://console.firebase.google.com/> e scegli il progetto **mc-service-prova**.
2. Nel menu a sinistra: **Firestore Database**, poi la scheda **Regole**.
3. Cancella tutto il testo presente e incolla l'intero contenuto di `firestore.rules`.
4. Premi **Pubblica**. Le regole valgono entro circa un minuto.

## 2. Provare

1. Avvia il sito con `npm run dev` e apri <http://localhost:5173/>.
2. Invia una richiesta di prova dal modulo, con dati finti. Deve comparire "Richiesta ricevuta, grazie!".
3. Apri <http://localhost:5173/gestione/> e accedi con la tua email e la tua password.
4. Trovi la richiesta in "Da programmare". Per programmarla:
   - scegli "Programmata";
   - inserisci data e ora;
   - premi Salva.

   La richiesta passa nel filtro "Programmate".

Online, dopo il push, il portale è su <https://costantini93.github.io/mcservice-sito/gestione/>.

## Cosa fa il portale

- **Schede / Calendario / Riepilogo**: tre viste in alto.
  - **Calendario**: settimana su desktop, giorno su telefono. Usa ‹, "Oggi" e ›; sul telefono puoi anche scorrere col dito. Le completate restano visibili ma attenuate. Toccando un intervento si apre la sua scheda.
- **+ Nuova richiesta**: per chi telefona. Ha gli stessi campi del modulo pubblico; dopo il salvataggio si apre la scheda, pronta da programmare.
- **Nella scheda**:
  - **Programmare**: data e ora, durata (predefinita 1 h) e indirizzo. Se l'intervento si accavalla con un altro compare un avviso, ma puoi salvare lo stesso. Per spostare un appuntamento cambi data e ora e premi Salva.
  - **Conferma su WhatsApp**: apre WhatsApp con il messaggio già scritto. L'invio lo fai tu.
  - **Portami lì**: apre Google Maps sull'indirizzo.
  - **Chiudi intervento**: scrivi cosa è stato fatto, indichi se serve tornare e l'importo incassato; la richiesta passa a "Completata". Se serve tornare, compare **Programma ritorno**, che crea una nuova richiesta con gli stessi dati del cliente.
  - **Storico del cliente**: le altre richieste con lo stesso telefono, con il loro esito.
- **Riepilogo**: per ogni mese, gli interventi chiusi e il totale incassato.
- **Urgenti**: una richiesta è urgente se il cliente spunta "Entra acqua o la finestra non si chiude" oppure sceglie "Danni da grandine". Le urgenti da programmare stanno in cima, la più vecchia per prima, con bordo ed etichetta rossi. Sopra le schede compare un avviso con il loro numero, che sparisce quando sono programmate, completate o rifiutate. Nel calendario hanno il bordo rosso. Dalla scheda puoi togliere o mettere l'urgenza a mano.
- **Fascia preferita**: nel modulo il cliente può scegliere un giorno tra i prossimi 14 (da domani) e una fascia tra 8–10, 10–12, 14–16 e 16–18. Nella scheda compare la preferenza con **Conferma questa fascia**, che programma all'inizio della fascia. Se nel frattempo la fascia si è occupata, il portale lo dice e programma solo con un secondo tocco.
- **Disponibilità pubbliche**: il modulo mostra come occupate le fasce toccate, anche in parte, da un intervento programmato. Le legge dalla raccolta pubblica `disponibilita`, che contiene solo giorno e fasce: niente nomi, telefoni o indirizzi. La aggiorna il portale: ricalcola tutto quando lo apri e riscrive i giorni cambiati a ogni modifica (programmi, sposti, rifiuti, riporti a "da programmare").
  Il calcolo avviene solo con il portale aperto: se programmi un intervento da un altro strumento, il modulo lo vede alla prossima apertura del portale.
- **Impostazioni** (in alto): giorni lavorativi (predefiniti lunedì–venerdì) e giorni di ferie. Nel modulo i giorni non lavorativi, quelli di ferie e quelli già tutti pieni non si possono scegliere.

## Prove automatiche delle regole

Servono Java (21 o più recente) per l'emulatore di Firestore. Su questo PC c'è una copia portatile in `%LOCALAPPDATA%\jre-portable`; in PowerShell:

```
$env:Path = "$env:LOCALAPPDATA\jre-portable\jdk-21.0.13.1+2-jre\bin;" + $env:Path
npm run test:regole
```

Esito al 12/12/2026: 84 prove su 84 superate (13/12/2026).

Le prove girano su un database finto, locale, che non tocca il progetto vero.

Per provare tutto in locale senza toccare il progetto vero:
1. in un terminale avvia gli emulatori con `npm run emulatori`;
2. in un altro terminale avvia il sito con `npm run dev:emu`.

## Da sapere (è una prova)

- **Account:** chiunque conosca la configurazione web può creare un account Firebase. Le regole però lasciano leggere e modificare solo il tuo UID: un altro account entra nel portale ma vede "non ha accesso".
- **Spam:** il modulo pubblico non ha protezione anti-spam (App Check/reCAPTCHA). Le regole limitano campi e lunghezze, ma non il numero di invii.
- **Cancellazione:** nessuno può cancellare una richiesta, nemmeno dal portale. Per toglierle si usa la console di Firebase.
- **Privacy, da fare a mano:** la pagina `/privacy` dice che le richieste non diventate un lavoro si cancellano dopo il periodo scritto in `src/legal.js` (proposta: 12 mesi). Non succede da solo: ogni tanto (per esempio una volta al mese) va in console.firebase.google.com → Firestore Database → `richieste`, apri quelle vecchie (campo `creataIl`) che non sono diventate un lavoro e scegli "Elimina documento". Lo stesso se qualcuno chiede di essere cancellato. Ricordati anche delle chat WhatsApp e delle email.
