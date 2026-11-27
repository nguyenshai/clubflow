// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// When replacing it (and LoginPage, NotFound, NotAllowed, AppShell): keep sending people to homeOf(role)
// and listing only isRegistered(path) links, from routes/appRoutes.jsx. ROLE_HOME is only the preferred home;
// a role whose home page is not built yet lands on the first page it may open (2026-11-27 review fix).
//
// useAuth() → { user, token, signIn(email, password), signOut() }; { token, user } kept in localStorage.
// signIn calls POST /api/auth/login (docs/api/01-auth.md); the mock answers the demo accounts of docs/data-story.md.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch, AUTH_KEY } from '../api/client.js';

export const ROLE_HOME = { executive: '/campaign', applicant: '/my/applications', interviewer: '/interviews' };
export const ROLE_LABEL = { executive: 'Executive', applicant: 'Applicant', interviewer: 'Interviewer' };

const AuthContext = createContext(null);

function load() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(load);

  const signOut = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    setAuth(null);
  }, []);

  const signIn = useCallback(async (email, password) => {
    const { token, user } = await apiFetch('/api/auth/login', { method: 'POST', body: { email: String(email).trim(), password } });
    const next = { token, user };
    localStorage.setItem(AUTH_KEY, JSON.stringify(next));
    setAuth(next);
    return user;
  }, []);

  useEffect(() => {
    window.addEventListener('clubflow:unauthorized', signOut);
    return () => window.removeEventListener('clubflow:unauthorized', signOut);
  }, [signOut]);

  const value = useMemo(() => ({ user: auth?.user ?? null, token: auth?.token ?? null, signIn, signOut }), [auth, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
