import { useEffect, useState } from 'react';

function readStored(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** useState that survives app restarts. `normalize` repairs missing or outdated stored values. */
export function useStoredState<T>(key: string, normalize: (raw: unknown) => T) {
  const [value, setValue] = useState<T>(() => normalize(readStored(key)));
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private mode or storage full: the app still works, it just won't remember.
    }
  }, [key, value]);
  return [value, setValue] as const;
}

export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
