import { useEffect, useState } from 'react';

/** The value after it has stopped changing for `delay` ms: use it for the search box, so one key is not one request. */
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
