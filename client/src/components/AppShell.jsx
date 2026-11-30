// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// docs/ui.md §3: skip link, <nav aria-label="Main"> (left column from 1200 px, wrapping row below),
// top bar with "Name · Role" and Log out, then <main id="main">.
import { NavLink, useNavigate } from 'react-router-dom';
import { ROLE_LABEL } from '../auth/roles.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { isRegistered } from '../routes/appRoutes.jsx';

const NAV = {
  executive: [
    ['/executive/campaigns', 'Campaigns'],
    ['/review', 'Applications'],
    ['/executive/interview-setup', 'Interview setup'],
    ['/executive/schedule', 'Schedule'],
    ['/executive/results', 'Results'],
  ],
  applicant: [
    ['/', 'Open positions'],
    ['/my/applications', 'My applications'],
    ['/notifications', 'Notifications'],
  ],
  interviewer: [['/interviews', 'My interviews']],
};

export default function AppShell({ children }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  // Only pages that are in the build: a link to a screen nobody has built yet would end on "Page not found".
  const links = (NAV[user?.role] ?? []).filter(([to]) => isRegistered(to));

  return (
    <div className="cf-shell">
      <a className="cf-skip" href="#main">Skip to content</a>
      <aside className="cf-sidebar">
        <p className="cf-brand mb-3">ClubFlow</p>
        <nav aria-label="Main">
          <ul className="cf-nav">
            {links.map(([to, label]) => (
              <li key={to}>
                <NavLink to={to} end={to === '/'} className="cf-nav-link">{label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <div className="cf-workspace">
        <header className="cf-topbar">
          <span className="cf-muted">{user ? `${user.name} · ${ROLE_LABEL[user.role]}` : ''}</span>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              signOut();
              navigate('/login');
            }}
          >
            Log out
          </button>
        </header>
        <main id="main" tabIndex={-1} className="cf-main">{children}</main>
      </div>
    </div>
  );
}
