// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// useApi(path | null) → { data, error, loading, reload }. null does not call; a new path aborts the old request.
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api/client.js';

export default function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) {
      setState({ data: null, error: null, loading: false });
      return undefined;
    }
    const ac = new AbortController();
    setState((s) => ({ data: s.data, error: null, loading: true }));
    apiFetch(path, { signal: ac.signal }).then(
      (data) => setState({ data, error: null, loading: false }),
      (error) => {
        if (error.name !== 'AbortError') setState({ data: null, error, loading: false });
      },
    );
    return () => ac.abort();
  }, [path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
