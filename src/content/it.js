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
    text: 'Siamo disponibili per gli interventi urgenti su finestre da tetto danneggiate dalla grandine. Chiamaci e descrivici il danno.',
    cta: 'Chiama ora',
    photoAlt: 'Tetto in coppi con diverse finestre da tetto',
  },
  hero: {
    title: 'Finestre da tetto a Verona', // spazio fisso: "a" resta con "Verona"
    text: '13 anni da tecnico in Velux. Consulenze, manutenzioni, riparazioni e sostituzioni: il lavoro lo seguo io.',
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
    text: 'Ripariamo e sostituiamo finestre per tetti a Verona.',
    cta: 'Richiedi un sopralluogo',
  },
  afterIntro: {
    kicker: 'Chi siamo',
    title: 'MC Service, Verona',
    text: 'Il titolare ha lavorato 13 anni in Velux come tecnico specializzato. Oggi è un libero professionista e segue di persona consulenze, manutenzioni, riparazioni e sostituzioni di finestre per tetti.',
  },
  gallery: {
    title: 'I nostri lavori',
    text: 'Alcuni interventi recenti.',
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
      'foto-09': 'Locale commerciale con lucernari a soffitto',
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
    whatsapp: 'Scrivici su WhatsApp', // testo della scheda WhatsApp
  },
  // richiesta di sopralluogo: si invia da WhatsApp o dal programma di posta di chi scrive
  request: {
    title: 'Richiedi un sopralluogo',
    text: 'Raccontaci cosa ti serve: ti richiamiamo per fissare il sopralluogo.',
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
      hint: 'Ti confermiamo noi l’orario.',
      days: 'Giorno preferito',
      slots: 'Fascia',
      busy: 'occupata',
      closed: 'non disponibile',
      full: 'tutto occupato',
      loading: 'Carico gli orari disponibili…',
      failed: 'Non riusciamo a mostrare gli orari già occupati: scegli pure, ti confermiamo noi l’orario.',
      clear: 'Togli la preferenza',
    },
    send: 'Invia la richiesta',
    sending: 'Invio in corso…',
    sent: 'Richiesta inviata',
    privacy: 'I dati che scrivi vengono salvati solo per ricontattarti. Informativa privacy: [DA CONFERMARE]',
    photos: 'Potrai aggiungere le foto del danno direttamente nella chat.',
    // esito dell'invio
    okTitle: 'Richiesta ricevuta, grazie!',
    okText: 'Ti ricontattiamo al numero che hai indicato per fissare il sopralluogo. Se vuoi, scrivici anche su WhatsApp: il messaggio è già pronto.',
    okWhatsapp: 'Invia anche su WhatsApp',
    failTitle: 'Non siamo riusciti a salvare la richiesta',
    failText: 'Può essere un problema di connessione. Puoi riprovare tra poco, oppure inviarla subito su WhatsApp: il messaggio è già pronto e quello che hai scritto resta qui.',
    failWhatsapp: 'Invia su WhatsApp',
    slowTitle: 'Il salvataggio sta impiegando più del previsto',
    slowText: 'Forse la connessione è lenta: la richiesta continua a partire da sola, non serve premere di nuovo. Intanto puoi inviarla anche su WhatsApp: il messaggio è già pronto.',
    // errori accanto ai campi
    errors: {
      name: 'Scrivi il tuo nome.',
      phoneMissing: 'Scrivi il numero di telefono: ti richiamiamo lì.',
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
      hint: 'Nel modulo del sito i clienti non possono scegliere i giorni non lavorativi e quelli di ferie.',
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
