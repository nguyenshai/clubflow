import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

/**
 * Loads `path` once and again when the path changes (put the query string in the path).
 * const { status, data, error, retry, setData } = useApi('/api/campaigns/current');
 * status is 'loading', 'ready' or 'error'. retry() loads again without reloading the page.
 * Pass enabled: false to wait (for example until an id is known).
 */
export function useApi(path, { enabled = true } = {}) {
  const [state, setState] = useState({
    status: enabled && path ? 'loading' : 'ready',
    data: null,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || !path) {
      setState({ status: 'ready', data: null, error: null });
      return undefined;
    }
    const controller = new AbortController();
    setState((s) => ({ ...s, status: 'loading', error: null }));
    api(path, { signal: controller.signal })
      .then((data) => setState({ status: 'ready', data, error: null }))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setState({ status: 'error', data: null, error });
      });
    return () => controller.abort();
  }, [path, enabled, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  /** Put the server's answer into the screen after an action (shortlist, save…): no page reload. */
  const setData = useCallback(
    (next) => setState((s) => ({ ...s, status: 'ready', data: typeof next === 'function' ? next(s.data) : next })),
    [],
  );
  return { ...state, loading: state.status === 'loading', retry, reload: retry, setData };
}

export default useApi;
