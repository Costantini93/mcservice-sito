// Firebase (versione di PROVA). Un'unica inizializzazione per il sito e per /gestione.
// Con VITE_FIREBASE_EMULATORS=1 (npm run dev:emu) usa gli emulatori locali invece del progetto vero.
import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { requests } from '../config.js';

export const USE_EMULATORS = import.meta.env.VITE_FIREBASE_EMULATORS === '1';
export const EMULATOR_HOST = '127.0.0.1';

const app = initializeApp(requests.firebase);
export const db = getFirestore(app);
if (USE_EMULATORS) connectFirestoreEmulator(db, EMULATOR_HOST, 8080);
export { app };
