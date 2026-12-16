// Tutti i testi del sito. Modifica qui senza toccare il codice.

export const it = {
  meta: {
    title: 'MC Service Verona: finestre da tetto, riparazioni e sostituzioni',
    description: 'Consulenze, manutenzioni, riparazioni e sostituzioni di finestre per tetti a Verona. Urgenze per danni da grandine.',
  },
  header: {
    cta: 'Richiedi un sopralluogo',
    ctaShort: 'Sopralluogo', // su telefono
  },
  // sezione "Danni da grandine?"
  hail: {
    title: 'Danni da grandine?',
    text: 'Intervengo con urgenza sulle finestre da tetto danneggiate dalla grandine. Chiamami e descrivimi il danno.',
    cta: 'Chiama ora',
    photoAlt: 'Tetto in coppi con diverse finestre da tetto',
  },
  hero: {
    title: 'Dai luce alla tua mansarda',
    text: 'Con la finestra da tetto giusta cambia tutta la casa: una stanza in più da vivere.',
    cta: 'Richiedi un sopralluogo',
    scrollHint: 'Scorri per vedere come è fatta',
  },
  journey: {
    skip: 'Salta intro',
    progressLabel: 'Avanzamento della presentazione',
  },
  layers: {
    cladding: {
      kicker: 'Strato 1 di 4',
      title: "Fuori l'acqua",
      text: ['Il profilo esterno in alluminio copre il telaio', 'e protegge dalle infiltrazioni.'],
    },
    glass: {
      kicker: 'Strato 2 di 4',
      title: 'Dentro il caldo',
      text: ['La vetrocamera isola', 'da freddo e rumore.'],
    },
    wood: {
      kicker: 'Strato 3 di 4',
      title: 'Legno che dura',
      text: ['Il telaio in legno sostiene la finestra', "e rifinisce l'interno."],
    },
    blind: {
      kicker: 'Strato 4 di 4',
      title: 'Il buio quando vuoi',
      text: ['La tenda oscurante scende nelle guide', 'e chiude la luce quando serve.'],
    },
  },
  fallback: {
    windowAlt: 'Finestra da tetto montata: rivestimento in alluminio antracite, vetro e telaio in legno chiaro',
  },
  // testo sulla foto della mansarda, alla fine dell'intro
  room: {
    title: 'La luce torna in casa',
    text: 'Riparo e sostituisco finestre per tetti a Verona.',
    cta: 'Richiedi un sopralluogo',
  },
  afterIntro: {
    kicker: 'Chi sono',
    title: 'MC Service, Verona',
    text: 'Ho lavorato 13 anni come tecnico specializzato in finestre da tetto. Oggi sono un libero professionista e seguo di persona consulenze, manutenzioni, riparazioni e sostituzioni di finestre per tetti.',
  },
  // tre vantaggi (compaiono scorrendo)
  benefits: {
    title: 'Cosa cambia',
    items: [
      { title: 'Più luce', text: 'La mansarda diventa luminosa e accogliente.' },
      { title: 'Più isolamento', text: 'Più comfort in ogni stagione.' },
      { title: 'Addio spifferi', text: 'Una posa corretta chiude bene ogni passaggio d’aria.' },
    ],
  },
  // tre passi, in sequenza, e invito a lasciare il numero (porta al modulo)
  steps: {
    title: 'Come lavoro',
    items: [
      { title: 'Consulenza dedicata', text: 'Scegliamo insieme la soluzione più adatta.' },
      { title: 'Installazione', text: 'Me ne occupo io.' },
      { title: 'Controllo finale', text: 'Verifichi il lavoro insieme a me.' },
    ],
    invite: 'Lascia il tuo numero, ti richiamo io.',
    cta: 'Richiedi un sopralluogo',
  },
  gallery: {
    title: 'I miei lavori',
    text: 'Alcuni dei miei interventi recenti.',
    close: 'Chiudi',
    open: 'Apri la foto', // prefisso per lettori di schermo
    // descrizioni delle foto (chiavi come in config.js → images.gallery)
    items: {
      'foto-10': 'Finestra da tetto con rivestimento grigio, posata su un tetto in coppi',
      'foto-05': 'Sostituzione: apertura nel tetto, nuovo telaio e finestra finita vista da dentro',
      'foto-06': 'Prima e dopo: vecchia finestra smontata e nuova finestra posata',
      'reel-gennaio': 'Finestra da tetto in una mansarda con travi in legno',
      'foto-04': 'Finestra da tetto vista da dentro, con tenda oscurante blu',
      'reel-2023': 'Finestre da tetto su un tetto in coppi',
      'foto-07': 'Finestra da tetto vista da dentro, con rivestimento in legno',
    },
    // didascalie sotto le foto: scrivi tra gli apici. Ogni campo vuoto resta nascosto.
    // fase: per esempio 'Prima', 'Dopo' oppure 'Prima e dopo'
    captions: {
      'foto-10': { intervento: '', zona: '', fase: '' },
      'foto-05': { intervento: '', zona: '', fase: '' },
      'foto-06': { intervento: '', zona: '', fase: '' },
      'reel-gennaio': { intervento: '', zona: '', fase: '' },
      'foto-04': { intervento: '', zona: '', fase: '' },
      'reel-2023': { intervento: '', zona: '', fase: '' },
      'foto-07': { intervento: '', zona: '', fase: '' },
    },
  },
  contact: {
    title: 'Contatti',
    text: 'Per un sopralluogo, una consulenza o un intervento urgente.',
    // nomi dei contatti: non si vedono (bastano le icone), li leggono i lettori di schermo
    phone: 'Telefono',
    whatsappLabel: 'WhatsApp',
    email: 'Email',
    address: 'Indirizzo',
    instagram: 'Instagram',
    whatsapp: 'Scrivimi su WhatsApp', // testo della scheda WhatsApp
  },
  // richiesta di sopralluogo: si invia da WhatsApp o dal programma di posta di chi scrive
  request: {
    title: 'Richiedi un sopralluogo',
    text: 'Raccontami cosa ti serve e, se vuoi, scegli quando preferisci.',
    name: 'Nome',
    phone: 'Telefono',
    area: 'Comune o zona',
    optional: '(facoltativo)',
    type: 'Tipo di intervento',
    // tipi di intervento: la chiave resta fissa, il testo si può cambiare
    types: {
      riparazione: 'Riparazione',
      sostituzione: 'Sostituzione',
      manutenzione: 'Manutenzione',
      consulenza: 'Consulenza',
      grandine: 'Danni da grandine',
    },
    description: 'Descrizione',
    descriptionHint: 'Per esempio: quante finestre, che problema vedi, da quanto tempo',
    // urgenza (casella, oppure tipo "Danni da grandine")
    urgent: {
      check: 'Entra acqua o la finestra non si chiude',
      note: 'Se è urgente, chiama',
      call: 'Chiama ora',
    },
    // giorno e fascia preferiti (facoltativi)
    slot: {
      legend: 'Quando preferisci?',
      hint: 'Ti confermo io l’orario.',
      days: 'Giorno preferito',
      slots: 'Fascia',
      busy: 'occupata',
      closed: 'non disponibile',
      full: 'tutto occupato',
      loading: 'Carico gli orari disponibili…',
      failed: 'Non riesco a mostrare gli orari già occupati: scegli pure, ti confermo io l’orario.',
      clear: 'Togli la preferenza',
    },
    send: 'Invia la richiesta',
    sending: 'Invio in corso…',
    sent: 'Richiesta inviata',
    privacy: 'Uso i dati che scrivi per ricontattarti e gestire la tua richiesta.',
    privacyLink: 'Privacy e cookie',
    photos: 'Potrai aggiungere le foto del danno direttamente nella chat.',
    // esito dell'invio
    okTitle: 'Richiesta ricevuta, grazie!',
    okText: 'Ti ricontatto al numero che hai indicato per fissare il sopralluogo. Se vuoi, scrivimi anche su WhatsApp: il messaggio è già pronto.',
    okWhatsapp: 'Invia anche su WhatsApp',
    failTitle: 'La richiesta non è stata salvata',
    failText: 'Può essere un problema di connessione. Puoi riprovare tra poco, oppure inviarla subito su WhatsApp: il messaggio è già pronto e quello che hai scritto resta qui.',
    failWhatsapp: 'Invia su WhatsApp',
    slowTitle: 'Il salvataggio sta impiegando più del previsto',
    slowText: 'Forse la connessione è lenta: la richiesta continua a partire da sola, non serve premere di nuovo. Intanto puoi inviarla anche su WhatsApp: il messaggio è già pronto.',
    // errori accanto ai campi
    errors: {
      name: 'Scrivi il tuo nome.',
      phoneMissing: 'Scrivi il numero di telefono: ti richiamo lì.',
      phoneInvalid: 'Il numero non sembra corretto: controlla le cifre (per esempio 351 123 4567).',
      type: 'Scegli il tipo di intervento.',
    },
    // testo del messaggio WhatsApp
    message: {
      heading: 'Richiesta di sopralluogo dal sito',
      name: 'Nome',
      phone: 'Telefono',
      area: 'Comune o zona',
      type: 'Intervento',
      description: 'Descrizione',
      urgent: 'URGENTE',
      water: 'Entra acqua o la finestra non si chiude',
      preference: 'Preferenza',
    },
  },
  // pagina /privacy (privacy e cookie). Le parti tra {parentesi} si compilano in src/legal.js.
  // In ogni sezione: una stringa è un paragrafo, un elenco tra [ ] è un elenco puntato.
  privacyPage: {
    title: 'Privacy e cookie',
    metaDescription: 'Come tratto i dati di chi usa il sito e mi chiede un sopralluogo.',
    back: 'Torna al sito',
    intro: 'Qui ti spiego quali dati raccolgo quando usi questo sito, perché lo faccio e quali diritti hai. È l’informativa prevista dall’articolo 13 del Regolamento (UE) 2016/679 (GDPR).',
    updated: 'Ultimo aggiornamento: {aggiornata}',
    sections: [
      {
        title: 'Chi è il titolare del trattamento',
        body: [
          'Il titolare, cioè chi decide come usare i tuoi dati, sono io:',
          ['Nome e ragione sociale: {titolare}', 'Partita IVA: {partitaIva}', 'Sede: {sede}', 'Email: {email}', 'Telefono: {telefono}'],
          'Per qualsiasi domanda sui tuoi dati scrivimi o chiamami.',
        ],
      },
      {
        title: 'Quali dati raccolgo',
        body: [
          'Quando mi mandi il modulo di richiesta ricevo:',
          [
            'nome e telefono (obbligatori);',
            'tipo di intervento (obbligatorio);',
            'zona, descrizione, giorno e fascia oraria preferiti (facoltativi);',
            'se mi segnali che entra acqua, o scegli i danni da grandine, la richiesta viene segnata come urgente;',
            'data e ora dell’invio.',
          ],
          'Se mi chiami o mi scrivi, uso i dati che mi dai (per esempio nome, numero e indirizzo dell’intervento) e posso annotare io la richiesta.',
          'Per gestire l’appuntamento e il lavoro aggiungo ciò che serve: indirizzo, data e durata dell’intervento, note, esito e importo incassato.',
          'Nella descrizione scrivi solo quello che serve per l’intervento: non inserire informazioni sulla salute o altri dati delicati.',
          'Come per ogni sito, i fornitori che lo fanno funzionare ricevono anche dati tecnici, per esempio l’indirizzo IP. Succede anche se non invii niente: quando arrivi al modulo, il sito legge dal database gli orari già occupati.',
        ],
      },
      {
        title: 'Perché li uso e su quale base',
        body: [
          [
            'Per rispondere alla tua richiesta, richiamarti, fissare il sopralluogo e preparare il preventivo: sono misure precontrattuali che mi chiedi tu (art. 6, paragrafo 1, lettera b del GDPR).',
            'Se mi affidi il lavoro, per eseguirlo (art. 6.1.b) e per gli obblighi fiscali e contabili (art. 6.1.c).',
            'Per far funzionare il sito e proteggerlo, attraverso i dati tecnici: è il mio legittimo interesse (art. 6.1.f).',
          ],
          'Non uso i tuoi dati per pubblicità, non li vendo, non ti profilo e non prendo decisioni automatizzate.',
        ],
      },
      {
        title: 'Devi per forza darmeli?',
        body: [
          'No, sei libero. Senza nome, telefono e tipo di intervento però il modulo non si invia e non posso ricontattarti.',
          'I campi facoltativi puoi lasciarli vuoti: al massimo ti chiedo i dettagli al telefono.',
        ],
      },
      {
        title: 'Chi riceve i dati',
        body: [
          [
            'Google (servizio Firebase): ospita il database delle richieste e le tratta per mio conto. Se la connessione al database non riesce, il software di Firebase può caricare una piccola immagine da www.google.com per controllare la rete.',
            'GitHub (servizio GitHub Pages): ospita il sito e registra l’indirizzo IP di chi lo visita, per ragioni di sicurezza.',
            'WhatsApp (Meta): solo se scegli tu di scrivermi lì. In quel caso valgono anche le regole di WhatsApp.',
            'Il mio servizio di posta, Gmail di Google: solo se mi scrivi un’email.',
            'Chi mi segue per la contabilità e le autorità: solo quando serve per un lavoro fatto o quando lo impone la legge.',
          ],
          'I collegamenti a Instagram e a Google Maps sono semplici link: il sito non carica nulla da loro finché non li apri.',
        ],
      },
      {
        title: 'Dati fuori dall’Unione europea',
        body: [
          'Località del database delle richieste: {regioneFirestore}.',
          'Google e GitHub hanno sede negli Stati Uniti e alcuni dati possono essere trattati fuori dall’Unione europea. Entrambe dichiarano di aderire al Data Privacy Framework UE-USA e di usare, dove serve, le clausole contrattuali standard approvate dalla Commissione europea.',
          'Puoi chiedermi maggiori informazioni su queste garanzie.',
        ],
      },
      {
        title: 'Per quanto tempo li conservo',
        body: [
          [
            'Richieste che non diventano un lavoro: {conservazione} dall’ultimo contatto, poi le cancello.',
            'Richieste che diventano un lavoro: {conservazioneLavori}.',
            'Messaggi WhatsApp ed email: con gli stessi tempi.',
            'Dati tecnici: per il tempo stabilito dai fornitori.',
          ],
        ],
      },
      {
        title: 'I tuoi diritti',
        body: [
          'In qualsiasi momento puoi chiedermi di:',
          [
            'sapere quali tuoi dati ho e riceverne una copia;',
            'correggerli o completarli;',
            'cancellarli;',
            'limitarne l’uso;',
            'riceverli in un formato leggibile da un computer, per portarli altrove;',
            'opporti all’uso basato sul mio legittimo interesse.',
          ],
          'Scrivi a {email}: ti rispondo entro un mese.',
          'Se pensi che io non rispetti le regole, puoi presentare reclamo al Garante per la protezione dei dati personali (www.garanteprivacy.it).',
        ],
      },
      {
        title: 'Cookie e memoria del browser',
        body: [
          'Questo sito non usa cookie. Non ci sono statistiche, pubblicità, pixel, controlli anti-robot, mappe o video incorporati, e i caratteri di scrittura sono salvati sul sito stesso. Per questo non vedi il banner dei cookie.',
          'Il software di Firebase, necessario al modulo, salva però nel browser una piccola memoria tecnica (IndexedDB):',
          [
            'firebase-heartbeat-database: si crea quando arrivi al modulo. Contiene le date di utilizzo e la versione del software, che vengono comunicate a Google insieme alle richieste al database. Non contiene il tuo nome né ciò che scrivi.',
            'firebaseLocalStorageDb: si crea solo nella mia area riservata, per tenere aperto il mio accesso. Chi visita il sito non ce l’ha.',
          ],
          'Puoi cancellare tutto quando vuoi dalle impostazioni del browser, alla voce sui dati dei siti.',
        ],
      },
    ],
  },
  // portale di gestione delle richieste (/gestione, non collegato dal sito)
  admin: {
    title: 'Gestione richieste',
    login: {
      title: 'Accesso',
      email: 'Email',
      password: 'Password',
      submit: 'Accedi',
      busy: 'Accesso in corso…',
      wrong: 'Email o password non corrette.',
      tooMany: 'Troppi tentativi: riprova tra qualche minuto.',
      network: 'Connessione assente: controlla la rete e riprova.',
      generic: 'Accesso non riuscito. Riprova.',
      notAllowed: 'Questo account non ha accesso alle richieste.',
    },
    logout: 'Esci',
    // stati: la chiave è quella salvata in Firestore
    states: {
      da_programmare: 'Da programmare',
      programmata: 'Programmate',
      completata: 'Completate',
      rifiutata: 'Rifiutate',
    },
    // stesso stato, al singolare (scheda)
    state: {
      da_programmare: 'Da programmare',
      programmata: 'Programmata',
      completata: 'Completata',
      rifiutata: 'Rifiutata',
    },
    filtersLabel: 'Filtra per stato',
    loading: 'Caricamento delle richieste…',
    empty: {
      da_programmare: 'Nessuna richiesta da programmare.',
      programmata: 'Nessun sopralluogo programmato.',
      completata: 'Nessuna richiesta completata.',
      rifiutata: 'Nessuna richiesta rifiutata.',
    },
    error: 'Non riesco a leggere le richieste. Controlla la connessione; se il problema resta, verifica che le regole di Firestore siano pubblicate.',
    retry: 'Riprova',
    received: 'Arrivata',
    appointment: 'Appuntamento',
    area: 'Comune o zona',
    type: 'Intervento',
    description: 'Descrizione',
    address: 'Indirizzo',
    noArea: 'non indicato',
    call: 'Chiama',
    whatsapp: 'WhatsApp',
    changeState: 'Stato',
    dateTime: 'Data e ora del sopralluogo',
    dateRequired: 'Per “Programmata” servono data e ora.',
    duration: 'Durata',
    minutes: 'min',
    addressPlaceholder: 'Via, numero civico, comune',
    note: 'Nota interna',
    notePlaceholder: 'Visibile solo qui, non al cliente',
    save: 'Salva',
    saving: 'Salvataggio…',
    saved: 'Salvato',
    moved: 'Appuntamento spostato',
    saveError: 'Salvataggio non riuscito. Riprova.',
    unsaved: 'Modifiche non salvate',
    // viste
    views: { cards: 'Schede', calendar: 'Calendario', summary: 'Riepilogo' },
    newRequest: '+ Nuova richiesta',
    // sovrapposizioni (si può salvare lo stesso)
    overlap: 'Attenzione: si accavalla con',
    // conferma su WhatsApp al cliente: {nome}, {azienda}, {giorno}, {ora}
    confirmWhatsapp: 'Conferma su WhatsApp',
    confirmMessage: 'Buongiorno {nome}, sono di {azienda}. Ci vediamo {giorno} alle {ora}.',
    navigate: 'Portami lì',
    // chiusura dell'intervento
    close: {
      open: 'Chiudi intervento',
      edit: 'Modifica chiusura',
      title: 'Chiusura dell’intervento',
      done: 'Cosa è stato fatto',
      donePlaceholder: 'Per esempio: sostituito il vetro, controllata la guarnizione',
      returnQ: 'Serve tornare?',
      yes: 'Sì',
      no: 'No',
      amount: 'Importo incassato (€)',
      amountInvalid: 'Scrivi un importo valido (per esempio 120 o 85,50).',
      returnRequired: 'Indica se serve tornare.',
      save: 'Salva e completa',
      cancel: 'Annulla',
      summary: 'Esito',
      collected: 'Incassato',
      needsReturn: 'Serve tornare',
      noReturn: 'Non serve tornare',
      planReturn: 'Programma ritorno',
      returnCreated: 'Ritorno già creato',
      returnDescription: 'Ritorno dopo l’intervento del {data}.',
      returnError: 'Non sono riuscito a creare il ritorno. Riprova.',
      isReturn: 'Ritorno di un intervento precedente',
    },
    // storico del cliente (stesso numero di telefono)
    history: { title: 'Storico del cliente', none: 'Nessuna richiesta precedente con questo numero.' },
    // calendario
    calendar: {
      prev: 'Precedente',
      next: 'Successivo',
      today: 'Oggi',
      prevWeek: 'Settimana precedente', nextWeek: 'Settimana successiva',
      prevDay: 'Giorno precedente', nextDay: 'Giorno successivo',
      empty: 'Nessun intervento in questo giorno.',
      emptyWeek: 'Nessun intervento in questa settimana.',
      completed: 'completato',
    },
    // riepilogo mensile
    summary: {
      title: 'Riepilogo per mese',
      month: 'Mese',
      closed: 'Interventi chiusi',
      total: 'Totale incassato',
      empty: 'Ancora nessun intervento chiuso.',
      note: 'Conta le richieste completate, nel mese in cui sono state chiuse.',
    },
    // nuova richiesta a mano (per chi telefona)
    manual: {
      title: 'Nuova richiesta',
      text: 'Per chi telefona: dopo il salvataggio la puoi programmare subito.',
      save: 'Salva richiesta',
      cancel: 'Annulla',
      error: 'Non sono riuscito a salvare la richiesta. Riprova.',
    },
    closeDialog: 'Chiudi',
    // richieste urgenti
    urgent: {
      label: 'Urgente',
      banner: '{n} richieste urgenti da programmare',
      bannerOne: '1 richiesta urgente da programmare',
      show: 'Vedi',
      mark: 'Segna come urgente',
      unmark: 'Togli urgenza',
    },
    // giorno e fascia scelti dal cliente
    preference: {
      label: 'Preferenza del cliente',
      confirm: 'Conferma questa fascia',
      force: 'Programma comunque',
      busy: 'Nel frattempo la fascia si è occupata ({chi}). Premi di nuovo per programmare comunque.',
      done: 'Programmata all’inizio della fascia',
    },
    // impostazioni del calendario (giorni proposti nel modulo del sito)
    settings: {
      open: 'Impostazioni',
      title: 'Impostazioni',
      working: 'Giorni lavorativi',
      weekdays: ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'],
      holidays: 'Giorni di ferie',
      add: 'Aggiungi',
      remove: 'Togli',
      none: 'Nessun giorno di ferie.',
      hint: 'Nel modulo del sito i clienti non possono scegliere i giorni non lavorativi, quelli di ferie e i festivi (i festivi sono già compresi).',
      save: 'Salva',
      saved: 'Impostazioni salvate',
    },
  },
  preview: {
    title: 'Tappa 1 — Modello 3D a confronto con il riferimento',
    note: 'Montato e sovrapposizione usano la stessa camera, prospettiva e posa calcolate sulla foto.',
    reference: 'Riferimento (finestra-montata.jpg)',
    mounted: 'Modello 3D montato, stessa inquadratura del riferimento',
    overlay: 'Sovrapposizione: modello al 55% sopra la foto',
    exploded: 'Modello 3D esploso: strati lungo la perpendicolare al vetro, spazi uguali',
  },
};
