// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
import { Link } from 'react-router-dom';
import { ROLE_HOME, useAuth } from '../auth/AuthContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function NotFound() {
  usePageTitle('Page not found');
  const { user } = useAuth();
  return (
    <main id="main" className="container py-5">
      <h1 className="mb-3">Page not found</h1>
      <p>There is no page at this address{user ? ' in this build yet' : ''}.</p>
      <Link to={user ? ROLE_HOME[user.role] : '/login'}>{user ? 'Go to your home page' : 'Sign in'}</Link>
    </main>
  );
}
