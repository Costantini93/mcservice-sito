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
  // richiamo fisso in alto, sempre visibile
  hail: {
    bar: 'Danni da grandine? Interveniamo con urgenza:',
    barShort: 'Grandine? Urgenze:', // su telefono
    call: 'chiama',
    title: 'Danni da grandine?',
    text: 'Siamo disponibili per gli interventi urgenti su finestre da tetto danneggiate dalla grandine. Chiamaci e descrivici il danno.',
    cta: 'Chiama ora',
    photoAlt: 'Tetto in coppi con diverse finestre da tetto',
  },
  hero: {
    title: 'Più luce sotto il tuo tetto',
    text: 'Consulenze, manutenzioni, riparazioni e sostituzioni di finestre per tetti, a Verona.',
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
    sendWhatsapp: 'Invia su WhatsApp',
    sendEmail: 'Invia per email',
    photos: 'Potrai aggiungere le foto del danno direttamente nella chat.',
    // errori accanto ai campi
    errors: {
      name: 'Scrivi il tuo nome.',
      phoneMissing: 'Scrivi il numero di telefono: ti richiamiamo lì.',
      phoneInvalid: 'Il numero non sembra corretto: controlla le cifre (per esempio 351 123 4567).',
      type: 'Scegli il tipo di intervento.',
    },
    // dopo il clic: il messaggio è pronto, ma lo invia chi scrive (il sito non lo manda da solo)
    openedWhatsapp: 'Si è aperto WhatsApp con il messaggio pronto: controllalo e premi Invia. Quello che hai scritto resta qui.',
    openedEmail: 'Si è aperto il programma di posta con l’email pronta: controllala e premi Invia. Quello che hai scritto resta qui.',
    // testo del messaggio
    message: {
      heading: 'Richiesta di sopralluogo dal sito',
      name: 'Nome',
      phone: 'Telefono',
      area: 'Comune o zona',
      type: 'Intervento',
      description: 'Descrizione',
      subject: 'Richiesta di sopralluogo',
    },
  },
  footer: {
    independent: 'MC Service è un’attività indipendente, non affiliata a Velux e non partner ufficiale del marchio. Velux è un marchio dei rispettivi titolari.',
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
