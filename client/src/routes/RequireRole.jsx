// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// Not signed in → /login?next=<path+query>. Wrong role → "Not allowed" with a link to the role's home.
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import NotAllowed from './NotAllowed.jsx';

export default function RequireRole({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (roles && !roles.includes(user.role)) return <NotAllowed />;
  return children;
}
