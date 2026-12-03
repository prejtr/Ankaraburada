import { useEffect, useState } from 'react';

/** Değer `delay` ms boyunca değişmezse güncellenir (arama isteklerini azaltır). */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
