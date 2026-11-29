import { useState, useEffect } from 'react';

/** localStorage bilan sinxron ishlaydigan state */
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) return JSON.parse(saved);
    } catch {
      /* buzilgan ma'lumot bo'lsa boshlang'ich qiymatga qaytamiz */
    }
    return typeof initial === 'function' ? initial() : initial;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* xotira to'lgan bo'lishi mumkin */
    }
  }, [key, value]);

  return [value, setValue];
}
