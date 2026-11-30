// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
import { useEffect, useState } from 'react';

export default function useDebouncedValue(value, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}
