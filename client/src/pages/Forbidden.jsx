import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { homeFor } from '../auth/roles.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function Forbidden() {
  usePageTitle('Not allowed');
  const { user } = useAuth();
  return (
    <>
      <h1>You cannot open this screen</h1>
      <p>This screen belongs to another role.</p>
      <Link className="btn btn-primary" to={user ? homeFor(user.role) : '/'}>
        Go to your home
      </Link>
    </>
  );
}
