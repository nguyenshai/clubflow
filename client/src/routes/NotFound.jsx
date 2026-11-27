// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { homeOf } from './appRoutes.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function NotFound() {
  usePageTitle('Page not found');
  const { user } = useAuth();
  const home = user ? homeOf(user.role) : '/login';
  return (
    <main id="main" className="container py-5">
      <h1 className="mb-3">Page not found</h1>
      <p>There is no page at this address{user ? ' in this build yet' : ''}.</p>
      {home && <Link to={home}>{user ? 'Go to your home page' : 'Sign in'}</Link>}
    </main>
  );
}
