import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Forbidden from '../pages/Forbidden.jsx';

/** Signed out: go to sign-in and come back here afterwards. Another role's screen: turned away. */
export default function RequireRole({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  if (roles && !roles.includes(user.role)) return <Forbidden />;
  return children;
}
