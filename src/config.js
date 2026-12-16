// Dati aziendali e colori. Cambia qui: il resto del sito li legge da questo file.
import { legal } from './legal.js';

export const company = {
  name: 'MC Service',
  city: 'Verona',
  phone: '+39 351 1693663',
  phoneHref: 'tel:+393511693663',
  whatsappHref: 'https://wa.me/393511693663',
  email: 'mcserviceverona@gmail.com',
  address: 'Vicoletto cieco Pozzo San Marco 5, 37121 Verona',
  mapsHref: 'https://www.google.com/maps/search/?api=1&query=Vicoletto+cieco+Pozzo+San+Marco+5%2C+37121+Verona',
  instagram: 'https://www.instagram.com/mc__service__/',
  instagramHandle: '@mc__service__',
  area: '[DA CONFERMARE]', // zona servita
  vat: `P.IVA ${legal.partitaIva}`, // si compila in src/legal.js
  // Logo provvisorio: per cambiarlo basta sovrascrivere public/img/logo.png (meglio con fondo trasparente),
  // o cambiare questo percorso. null = al posto del logo compare il nome scritto.
  logo: 'img/logo.png',
};

// Richieste di sopralluogo: versione di PROVA con Firebase (piano Spark).
// La configurazione web di Firebase non è segreta: la protezione la danno le regole (firestore.rules).
export const requests = {
  collection: 'richieste',
  // numero di PROVA per "Invia anche su WhatsApp" dopo l'invio del modulo
  // (i contatti del sito restano quelli di company)
  whatsappHref: 'https://wa.me/393428691832',
  firebase: {
    apiKey: 'AIzaSyBK7zbXCVRE06oJrfo3nr8rAKog9PVolds',
    authDomain: 'mc-service-prova.firebaseapp.com',
    projectId: 'mc-service-prova',
    storageBucket: 'mc-service-prova.firebasestorage.app',
    messagingSenderId: '1042619404286',
    appId: '1:1042619404286:web:be62ef84b67fb487403aaf',
  },
};

export const colors = {
  background: '#ecebe8', // grigio chiaro caldo
  surface: '#f6f5f2',
  text: '#2b2d2f', // antracite
  textMuted: '#5c5f62',
  accent: '#c98a2b', // ambra, l'unico accento
  accentText: '#8a5a12', // ambra scura per testo su fondo chiaro (contrasto AA)
  // icone dei contatti (stessi valori in styles/base.css): telefono antracite (= text), email ambra (= accent)
  brick: '#a4472f', // indirizzo
  whatsapp: '#25d366', // verde ufficiale WhatsApp
  error: '#a3341f', // errori nei campi del modulo (stesso valore in styles/base.css)

  // Materiali del modello 3D
  aluminium: '#62676a', // misurato sulla foto di riferimento
  wood: '#fbf6ee', // tinta che moltiplica la texture del pino (bianco = colori della texture)
  blind: '#33373a',
};

// Immagini di sfondo. Se un file manca, metti null: verrà usato uno sfondo sfumato.
export const images = {
  reference: 'img/finestra-montata.jpg',
  exploded: null, // finestra-esplosa.jpg non trovata
  roof: null, // tetto.jpg non trovata
  // Mansarda finale: foto orizzontale su schermi larghi, verticale su schermi verticali.
  // Se una foto non si carica (o metti null) si usa la mansarda disegnata nel codice.
  room: 'img/mansarda.webp', // 1920 x 1080
  roomPortrait: 'img/mansarda-mobile.webp', // 1080 x 1920
  // foto del richiamo "grandine"
  hail: 'img/lavori/mcservice-tetto-grandine.jpg',
  // galleria "I nostri lavori": la chiave collega la foto alla sua descrizione in content/it.js (gallery.items)
  gallery: {
    'foto-10': 'img/lavori/mcservice-foto-10.jpg',
    'foto-05': 'img/lavori/mcservice-foto-05.jpg',
    'foto-06': 'img/lavori/mcservice-foto-06.jpg',
    'reel-gennaio': 'img/lavori/mcservice-reel-gennaio.jpg',
    'foto-04': 'img/lavori/mcservice-foto-04.jpg',
    'reel-2023': 'img/lavori/mcservice-reel-2023.jpg',
    'foto-07': 'img/lavori/mcservice-foto-07.jpg',
  },
};
