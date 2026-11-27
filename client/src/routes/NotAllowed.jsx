// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
import { Link } from 'react-router-dom';
import { ROLE_HOME, useAuth } from '../auth/AuthContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function NotAllowed() {
  usePageTitle('Not allowed');
  const { user } = useAuth();
  return (
    <>
      <h1 className="mb-3">Not allowed</h1>
      <div className="alert alert-warning" role="alert">You don't have access to this page.</div>
      {user && <Link to={ROLE_HOME[user.role]}>Go to your home page</Link>}
    </>
  );
}
