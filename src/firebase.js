import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  memoryLocalCache, connectFirestoreEmulator,
} from 'firebase/firestore';
import { firebaseConfig } from './firebaseConfig';

// VITE_FIREBASE_EMULATOR=1 — lokal sinov uchun (haqiqiy loyihasiz)
const useEmulator = import.meta.env.VITE_FIREBASE_EMULATOR === '1';

export const isCloudEnabled = useEmulator || !String(firebaseConfig.apiKey).startsWith('YOUR_');

let app = null;
let auth = null;
let db = null;

if (isCloudEnabled) {
  app = initializeApp(useEmulator
    ? { apiKey: 'demo-key', authDomain: 'localhost', projectId: 'demo-savdo', appId: 'demo-app' }
    : firebaseConfig);
  auth = getAuth(app);
  // Oflayn rejim: internet uzilsa ham ishlaydi, ulanganda avtomatik sinxronlanadi
  db = initializeFirestore(app, {
    localCache: useEmulator
      ? memoryLocalCache()
      : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (useEmulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
}

export { app, auth, db };
