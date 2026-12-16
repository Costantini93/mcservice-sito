# Da chiedere al cliente (MC Service)

Dati che il sito mostra ancora come `[DA CONFERMARE]` o che non vanno inventati.
Quando arrivano, si inseriscono in `src/config.js` (dati) o `src/content/it.js` (testi).

- [ ] **Partita IVA**: compare nel footer e in "Privacy e cookie" (`partitaIva` in `src/legal.js`).
- [ ] **Zona servita**: solo Verona città o anche provincia / altre province? (`company.area`).
- [ ] **Logo definitivo**: quello attuale è provvisorio; basta sostituire `public/img/logo.png` (meglio PNG o SVG con fondo trasparente).
- [ ] **Foto**: conferma che le foto in `public/img/lavori/` si possono pubblicare (ci sono interni di case e un locale commerciale) e, se possibile, versioni a risoluzione più alta.
- [ ] **Mansarda finale**: le foto `public/img/mansarda.webp` e `mansarda-mobile.webp` si possono pubblicare (diritti / persone o case riconoscibili)?
- [ ] **Privacy** (tutto in `src/legal.js`): nome, cognome e ragione sociale del titolare; sede legale (è l'indirizzo sul sito?); email e telefono per le richieste sulla privacy; va bene conservare 12 mesi le richieste senza lavoro?
- [ ] **Commercialista**: per quanto tempo conservare le richieste diventate un lavoro; chi riceve i dati per la contabilità.
- [ ] **Firebase**: località del database Firestore (console → Firestore Database), da scrivere in `src/legal.js`.
- [ ] **Numero WhatsApp delle richieste**: ora è quello di PROVA (393428691832) in `src/config.js` → `requests.whatsappHref`.
