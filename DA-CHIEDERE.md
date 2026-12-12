# Da chiedere al cliente (MC Service)

Dati che il sito mostra ancora come `[DA CONFERMARE]` o che non vanno inventati.
Quando arrivano, si inseriscono in `src/config.js` (dati) o `src/content/it.js` (testi).

- [ ] **Partita IVA**: compare nel footer come "P.IVA [DA CONFERMARE]" (`company.vat` in `src/config.js`).
- [ ] **Zona servita**: solo Verona città o anche provincia / altre province? (`company.area`).
- [ ] **Logo definitivo**: quello attuale è provvisorio; basta sostituire `public/img/logo.png` (meglio PNG o SVG con fondo trasparente).
- [ ] **Foto**: conferma che le foto in `public/img/lavori/` si possono pubblicare (ci sono interni di case e un locale commerciale) e, se possibile, versioni a risoluzione più alta.
- [ ] **Mansarda finale**: le foto `public/img/mansarda.jpg` e `mansarda-mobile.jpg` si possono pubblicare (diritti / persone o case riconoscibili)?
- [ ] **Privacy**: titolare del trattamento e dati per l'informativa. Ora serve davvero: il modulo salva nome, telefono e descrizione in Firebase (sotto il pulsante c'è "Informativa privacy: [DA CONFERMARE]", testo in `src/content/it.js` → `request.privacy`).
- [ ] **Numero WhatsApp delle richieste**: ora è quello di PROVA (393428691832) in `src/config.js` → `requests.whatsappHref`.
