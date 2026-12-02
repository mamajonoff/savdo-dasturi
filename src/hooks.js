import { useState, useEffect, useRef, useCallback } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

const COLLECTION = 'data';

const readLocal = (key) => {
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) return JSON.parse(saved);
  } catch {
    /* buzilgan ma'lumot bo'lsa boshlang'ich qiymatga qaytamiz */
  }
  return undefined;
};

const writeLocal = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* xotira to'lgan bo'lishi mumkin */
  }
};

const resolveInitial = (initial) => (typeof initial === 'function' ? initial() : initial);

/** Faqat shu brauzerda (localStorage) saqlanadigan state — interfeys holati uchun */
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    const saved = readLocal(key);
    return saved !== undefined ? saved : resolveInitial(initial);
  });

  useEffect(() => {
    writeLocal(key, value);
  }, [key, value]);

  return [value, setValue];
}

/**
 * Firebase (Firestore) bilan sinxron ishlaydigan state. useState bilan bir xil interfeys.
 * - Har bir `key` Firestore'dagi `data/{key}` hujjatiga yoziladi;
 * - localStorage tezkor kesh sifatida qoladi (sahifa darhol ochiladi, offlaynda ham ishlaydi);
 * - Bulutda hujjat hali yo'q bo'lsa, mavjud mahalliy ma'lumot avtomatik yuklab qo'yiladi;
 * - Firebase sozlanmagan bo'lsa, oddiy localStorage rejimida ishlaydi.
 */
export function useCloudState(key, initial) {
  const [value, setValueState] = useState(() => {
    const saved = readLocal(key);
    return saved !== undefined ? saved : resolveInitial(initial);
  });
  const valueRef = useRef(value);
  const lastJson = useRef(JSON.stringify(value));

  const setValue = useCallback(
    (next) => {
      const resolved = typeof next === 'function' ? next(valueRef.current) : next;
      const json = JSON.stringify(resolved);
      if (json === lastJson.current) return;
      lastJson.current = json;
      valueRef.current = resolved;
      setValueState(resolved);
      writeLocal(key, resolved);
      if (db) {
        setDoc(doc(db, COLLECTION, key), { json, updatedAt: Date.now() }).catch((err) => {
          console.error(`Firestore'ga yozib bo'lmadi (${key}):`, err);
        });
      }
    },
    [key],
  );

  useEffect(() => {
    if (!db) return undefined;
    const ref = doc(db, COLLECTION, key);
    return onSnapshot(
      ref,
      { includeMetadataChanges: false },
      (snap) => {
        // O'zimiz yozgan, hali serverga yetmagan o'zgarishlarni qayta qo'llamaymiz
        if (snap.metadata.hasPendingWrites) return;
        if (!snap.exists()) {
          // Bulut bo'sh: mavjud (mahalliy yoki boshlang'ich) ma'lumotni yuklaymiz
          if (!snap.metadata.fromCache) {
            setDoc(ref, { json: lastJson.current, updatedAt: Date.now() }).catch((err) => {
              console.error(`Firestore'ga yuklab bo'lmadi (${key}):`, err);
            });
          }
          return;
        }
        const json = snap.data().json;
        if (typeof json !== 'string' || json === lastJson.current) return;
        try {
          const parsed = JSON.parse(json);
          lastJson.current = json;
          valueRef.current = parsed;
          setValueState(parsed);
          writeLocal(key, parsed);
        } catch {
          console.error(`Buluttagi ma'lumot buzilgan: ${key}`);
        }
      },
      (err) => console.error(`Firestore'dan o'qib bo'lmadi (${key}):`, err),
    );
  }, [key]);

  return [value, setValue];
}

/** Zaxiradan tiklash: bir nechta kalitni birdaniga (mahalliy + bulutga) yozadi */
export async function saveKeys(data) {
  const entries = Object.entries(data);
  entries.forEach(([key, value]) => writeLocal(key, value));
  if (isFirebaseConfigured && db) {
    await Promise.all(
      entries.map(([key, value]) =>
        setDoc(doc(db, COLLECTION, key), { json: JSON.stringify(value), updatedAt: Date.now() }),
      ),
    );
  }
}
