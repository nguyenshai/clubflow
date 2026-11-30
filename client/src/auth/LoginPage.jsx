// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { homeOf } from '../routes/appRoutes.jsx';
import Field from '../components/Field.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function LoginPage() {
  usePageTitle('Sign in');
  const { user, signIn } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const next = params.get('next');
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;

  if (user) return <Navigate to={safeNext ?? homeOf(user.role) ?? '/'} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    try {
      const u = await signIn(email, password);
      navigate(safeNext ?? homeOf(u.role) ?? '/', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main id="main" className="cf-login container py-5">
      <h1 className="mb-4">Sign in to ClubFlow</h1>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <form onSubmit={onSubmit} noValidate className="cf-panel d-grid gap-3">
        <Field id="email" label="Email">
          <input type="email" className="form-control" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field id="password" label="Password">
          <input type="password" className="form-control" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <button type="submit" className="btn btn-primary">Sign in</button>
      </form>
    </main>
  );
}
