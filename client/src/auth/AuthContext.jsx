import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, configureApi } from '../api/client.js';

// The signed-in user and the token live here, in one context, and are read through useAuth().
// They are kept in localStorage so that a reload keeps the user signed in (see BACKEND.md for why).
// The role always comes from the API's answer, never from the URL.
const AuthContext = createContext(null);
const STORAGE_KEY = 'clubflow.session';

function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return session?.token && session?.user ? session : null;
  } catch {
    return null;
  }
}

function writeSession(session) {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable: the user just has to sign in again after a reload.
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession); // { token, user } or null
  const [notice, setNotice] = useState('');
  const tokenRef = useRef(null);
  tokenRef.current = session?.token ?? null;

  const signOut = useCallback(() => {
    writeSession(null);
    setSession(null);
  }, []);

  // Every request carries the token; a 401 while signed in ends the session with a message.
  useEffect(() => {
    configureApi({
      getToken: () => tokenRef.current,
      onUnauthorized: () => {
        signOut();
        setNotice('Your session has ended. Sign in again.');
      },
    });
  }, [signOut]);

  // After a reload, ask the API who the token belongs to (a 401 signs the user out through onUnauthorized).
  const token = session?.token;
  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    api('/api/auth/me')
      .then(({ user }) => {
        if (cancelled) return;
        setSession((s) => {
          const next = s && { ...s, user };
          writeSession(next);
          return next;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  const signIn = useCallback(async (email, password) => {
    const { token: newToken, user } = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    const next = { token: newToken, user };
    tokenRef.current = newToken;
    writeSession(next);
    setSession(next);
    setNotice('');
    return user;
  }, []);

  const value = useMemo(
    () => ({ user: session?.user ?? null, token: session?.token ?? null, signIn, signOut, notice, clearNotice: () => setNotice('') }),
    [session, signIn, signOut, notice],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}
