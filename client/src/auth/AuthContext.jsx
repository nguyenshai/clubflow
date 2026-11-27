// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
//
// useAuth() → { user, token, signIn(email, password), signOut() }; { token, user } kept in localStorage.
// signIn here does NOT call an endpoint: Hải's 01-auth.md is not committed yet, so it checks the demo
// accounts of TEAM-DECISIONS §4 locally and builds the mock token "token-<user id>".
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ApiError, AUTH_KEY } from '../api/client.js';

const DEMO = [
  { login: 'exec', user: { id: 'u-exec', name: 'Phạm Ngọc Anh', role: 'executive' } },
  { login: 'studentA', user: { id: 'u-studenta', name: 'Student A', role: 'applicant' } },
  { login: 'studentB', user: { id: 'u-studentb', name: 'Student B', role: 'applicant' } },
  { login: 'int-content', user: { id: 'u-int-content', name: 'Trần Quốc Bảo', role: 'interviewer' } },
  { login: 'int-comms', user: { id: 'u-int-comms', name: 'Lê Hải Yến', role: 'interviewer' } },
];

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
    const name = String(email).trim().toLowerCase().replace(/@clubflow\.test$/, '');
    const found = DEMO.find((d) => d.login.toLowerCase() === name && password === `${d.login}-demo`);
    if (!found) throw new ApiError({ status: 401, code: 'INVALID_CREDENTIALS', message: 'Wrong email or password.' });
    const next = { token: `token-${found.user.id}`, user: found.user };
    localStorage.setItem(AUTH_KEY, JSON.stringify(next));
    setAuth(next);
    return found.user;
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
