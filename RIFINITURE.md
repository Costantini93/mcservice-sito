# Rifiniture da fare sul modello 3D

Annotate dopo l'approvazione della tappa 1 (12/12/2026). Da applicare prima della consegna.

- [ ] **Telaio antracite più scuro con riflessi metallici**: abbassare `colors.aluminium` in
      `src/config.js` e alzare metalness/envMapIntensity in `makeMaterials()` di
      `src/scene/window.js`, così il colore scuro resta leggibile grazie ai riflessi.
- [x] **Venatura del legno visibile**: fatto il 12/12/2026 (pino più caldo, anelli più marcati
      in `pineTexture()`, `src/scene/window.js`).
- [ ] **Ombra più sfumata**: aumentare `key.shadow.radius` e ridurre l'opacità del
      `ShadowMaterial` in `src/scene/stage.js`.
- [ ] **Pannello scuro posteriore** (è la tenda oscurante, l'ultimo strato): chiarirlo o
      toglierlo dalla vista esplosa statica. Nel viaggio di scroll la tenda ha già il suo
      titolo ("Il buio quando vuoi") e scende mentre è in evidenza; valutare se basta.
