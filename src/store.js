import { useState, useEffect, useRef, useCallback } from 'react';
import { collection, doc, onSnapshot, writeBatch, setDoc } from 'firebase/firestore';
import { db, isCloudEnabled } from './firebase';
import { useAuth } from './auth/AuthContext';
import { useLocalStorage } from './hooks';

/* ------------------------------------------------------------------
 * Ma'lumotlar ombori.
 * Sahifalar eskicha ishlaydi: [list, setList] — setList butun massivni oladi.
 * Bulut rejimida o'zgargan/yangi/o'chgan yozuvlargina Firestore'ga yoziladi
 * (shops/{uid}/{collection}/{id}) va boshqa qurilmalarda real vaqtda ko'rinadi.
 * ------------------------------------------------------------------ */

/** Kalitlari tartiblangan JSON — Firestore maydon tartibini o'zgartirgani uchun kerak */
const stable = (v) => {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v);
};

/** undefined maydonlarni olib tashlaydi (Firestore ularni qabul qilmaydi) */
const clean = (o) => JSON.parse(JSON.stringify(o));

const CHUNK = 400; // Firestore batch limiti 500

export function useCloudList(name, _localKey, order = 'asc') {
  const { user } = useAuth();
  const uid = user?.uid;
  const [list, setListState] = useState([]);
  const [ready, setReady] = useState(false);
  const listRef = useRef([]);
  const synced = useRef(new Map()); // id -> stable json (Firestore'dagi holat)
  const stamps = useRef(new Map()); // id -> _t (tartib uchun)

  useEffect(() => {
    if (!uid) return undefined;
    const col = collection(db, 'shops', uid, name);
    const unsub = onSnapshot(
      col,
      (snap) => {
        const rows = [];
        const map = new Map();
        const ts = new Map();
        snap.forEach((d) => {
          const { _t = 0, ...item } = d.data();
          rows.push({ item, t: _t });
          map.set(d.id, stable(item));
          ts.set(d.id, _t);
        });
        rows.sort((a, b) => (order === 'desc' ? b.t - a.t : a.t - b.t));
        const items = rows.map((r) => r.item);
        synced.current = map;
        stamps.current = ts;
        listRef.current = items;
        setListState(items);
        setReady(true);
      },
      (err) => {
        console.error(`Firestore (${name}):`, err);
        setReady(true);
      },
    );
    return unsub;
  }, [uid, name, order]);

  const setList = useCallback((updater) => {
    if (!uid) return;
    const next = typeof updater === 'function' ? updater(listRef.current) : updater;
    listRef.current = next;
    setListState(next);

    const ops = [];
    const nextIds = new Set();
    const base = Date.now();
    next.forEach((item, idx) => {
      const id = String(item.id);
      nextIds.add(id);
      const obj = clean(item);
      const json = stable(obj);
      if (synced.current.get(id) === json) return;
      let t = stamps.current.get(id);
      if (t === undefined) {
        t = order === 'desc' ? base - idx * 0.001 : base + idx * 0.001;
        stamps.current.set(id, t);
      }
      synced.current.set(id, json);
      ops.push({ type: 'set', id, data: { ...obj, _t: t } });
    });
    [...synced.current.keys()].forEach((id) => {
      if (!nextIds.has(id)) {
        synced.current.delete(id);
        stamps.current.delete(id);
        ops.push({ type: 'delete', id });
      }
    });

    for (let i = 0; i < ops.length; i += CHUNK) {
      const batch = writeBatch(db);
      ops.slice(i, i + CHUNK).forEach((op) => {
        const ref = doc(db, 'shops', uid, name, op.id);
        if (op.type === 'set') batch.set(ref, op.data);
        else batch.delete(ref);
      });
      batch.commit().catch((e) => console.error(`Firestore yozish xatosi (${name}):`, e));
    }
  }, [uid, name, order]);

  return [list, setList, ready];
}

/** Bitta hujjat (masalan sozlamalar) */
export function useCloudDoc(name, _localKey, initial) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [value, setValueState] = useState(initial);
  const [ready, setReady] = useState(false);
  const ref = useRef(initial);

  useEffect(() => {
    if (!uid) return undefined;
    return onSnapshot(
      doc(db, 'shops', uid, 'meta', name),
      (snap) => {
        const v = snap.exists() ? { ...initial, ...snap.data() } : initial;
        ref.current = v;
        setValueState(v);
        setReady(true);
      },
      (err) => {
        console.error(`Firestore (${name}):`, err);
        setReady(true);
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, name]);

  const setValue = useCallback((updater) => {
    if (!uid) return;
    const next = typeof updater === 'function' ? updater(ref.current) : updater;
    ref.current = next;
    setValueState(next);
    setDoc(doc(db, 'shops', uid, 'meta', name), clean(next)).catch((e) => console.error(e));
  }, [uid, name]);

  return [value, setValue, ready];
}

/* ---------------- Lokal (bulutsiz) rejim ---------------- */
export function useLocalList(_name, localKey) {
  const [v, set] = useLocalStorage(localKey, []);
  return [v, set, true];
}

export function useLocalDoc(_name, localKey, initial) {
  const [v, set] = useLocalStorage(localKey, initial);
  return [v, set, true];
}

// Rejim build vaqtida aniqlanadi (o'zgarmas), shuning uchun hook tartibi barqaror
export const useList = isCloudEnabled ? useCloudList : useLocalList;
export const useDoc = isCloudEnabled ? useCloudDoc : useLocalDoc;
