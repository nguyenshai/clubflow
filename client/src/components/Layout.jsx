import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { NAV, ROLE_LABEL } from '../auth/roles.js';

export default function Layout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const links = user ? (NAV[user.role] ?? []) : [];

  function handleSignOut() {
    signOut();
    navigate('/');
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="border-bottom">
        <nav className="container d-flex flex-wrap align-items-center gap-2 py-2" aria-label="Main">
          <Link className="navbar-brand fw-bold me-3" to="/">
            ClubFlow
          </Link>
          <NavLink className="nav-link px-2" to="/" end>
            Campaign
          </NavLink>
          {links.map((l) => (
            <NavLink key={l.to} className="nav-link px-2" to={l.to}>
              {l.label}
            </NavLink>
          ))}
          <div className="ms-auto d-flex flex-wrap align-items-center gap-2">
            {user ? (
              <>
                <span>
                  {user.name} ({ROLE_LABEL[user.role]})
                </span>
                <button type="button" className="btn btn-outline-secondary" onClick={handleSignOut}>
                  Sign out
                </button>
              </>
            ) : (
              <Link className="btn btn-primary" to="/login">
                Sign in
              </Link>
            )}
          </div>
        </nav>
      </header>
      <main id="main" className="container">
        <Outlet />
      </main>
    </>
  );
}
