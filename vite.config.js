import { defineConfig } from 'vite';

export default defineConfig({
  // percorsi relativi: il sito funziona anche in una sottocartella (GitHub Pages: /mcservice-sito/)
  base: './',
  build: {
    rollupOptions: { input: { main: 'index.html', preview: 'preview.html' } },
  },
  server: {
    watch: {
      // Non sorvegliare archivi e installer (spesso bloccati da altri programmi).
      // public/ invece va sorvegliata: il server serve solo i file di public/ che conosce,
      // quindi un'immagine aggiunta a server avviato risulterebbe mancante.
      ignored: ['**/*.exe', '**/*.zip', '**/*.msi'],
      // un file si segnala solo quando ha finito di essere copiato: una copia in corso
      // (file bloccato) aveva fatto cadere il server
      awaitWriteFinish: { stabilityThreshold: 600, pollInterval: 100 },
    },
  },
});
