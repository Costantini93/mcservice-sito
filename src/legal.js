// DATI DA COMPILARE per "Privacy e cookie" (/privacy) e per la partita IVA nel footer.
// Finché un valore contiene [DA CONFERMARE] nella pagina compare evidenziato.
// Quando il dato è confermato: correggilo e togli la scritta [DA CONFERMARE].

export const DA_CONFERMARE = '[DA CONFERMARE]';

export const legal = {
  // nome e cognome del titolare + ragione sociale (es. "Mario Rossi, ditta individuale MC Service")
  titolare: '[DA CONFERMARE]',
  partitaIva: '[DA CONFERMARE]',
  // sede legale: quello qui sotto è l'indirizzo già scritto sul sito
  sede: 'Vicoletto cieco Pozzo San Marco 5, 37121 Verona [DA CONFERMARE]',
  // recapiti per le richieste sulla privacy: quelli già scritti sul sito
  email: 'mcserviceverona@gmail.com [DA CONFERMARE]',
  telefono: '+39 351 1693663 [DA CONFERMARE]',
  // richieste che NON diventano un lavoro (proposta: 12 mesi). La cancellazione si fa a mano.
  conservazione: '12 mesi [DA CONFERMARE]',
  // richieste che diventano un lavoro (documenti fiscali, garanzie): chiedere al commercialista
  conservazioneLavori: 'il tempo richiesto dalla legge per i documenti del lavoro e della contabilità [DA CONFERMARE]',
  // località del database: console.firebase.google.com → Firestore Database → "Località"
  regioneFirestore: '[DA CONFERMARE]',
  // da cambiare ogni volta che si modifica l'informativa
  aggiornata: '16 dicembre 2026',
};
