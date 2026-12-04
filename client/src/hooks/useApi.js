import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

/**
 * Loads `path` once and again when the path changes (put the query string in the path).
 * const { status, data, error, retry, setData } = useApi('/api/campaigns/current');
 * status is 'loading', 'ready' or 'error'. retry() loads again without reloading the page.
 * Pass enabled: false to wait (for example until an id is known).
 */
export function useApi(path, { enabled = true } = {}) {
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${enabled ? '1' : '0'}:${path ?? ''}:${attempt}`;
  const [state, setState] = useState(() => ({
    requestKey,
    status: enabled && path ? 'loading' : 'ready',
    data: null,
    error: null,
  }));

  useEffect(() => {
    if (!enabled || !path) {
      setState({ requestKey, status: 'ready', data: null, error: null });
      return undefined;
    }
    const controller = new AbortController();
    setState({ requestKey, status: 'loading', data: null, error: null });
    api(path, { signal: controller.signal })
      .then((data) => setState({ requestKey, status: 'ready', data, error: null }))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setState({ requestKey, status: 'error', data: null, error });
      });
    return () => controller.abort();
  }, [path, enabled, attempt, requestKey]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  /** Put the server's answer into the screen after an action (shortlist, save…): no page reload. */
  const setData = useCallback(
    (next) =>
      setState((s) =>
        s.requestKey === requestKey
          ? { ...s, status: 'ready', data: typeof next === 'function' ? next(s.data) : next, error: null }
          : s,
      ),
    [requestKey],
  );
  const currentState =
    state.requestKey === requestKey
      ? state
      : { status: enabled && path ? 'loading' : 'ready', data: null, error: null };
  return { ...currentState, loading: currentState.status === 'loading', retry, reload: retry, setData };
}

export default useApi;
