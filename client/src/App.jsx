// ClubFlow routes: the one place every screen is registered (decision P7, docs/structure.md).
//
// HOW TO ADD A SCREEN — edit only your own feature's routes.jsx, never this file or another member's array:
//
//   // client/src/features/<feature>/routes.jsx
//   export const scheduleRoutes = [
//     { path: '/schedule', roles: ['executive'], element: <SchedulePage /> },   // signed in, executive only
//     { path: '/', element: <CampaignPage /> },                                // no roles = public (C1)
//     { path: '/print', roles: ['executive'], element: <Print />, shell: false }, // without the AppShell
//   ];
//
// - path: React Router 6 syntax, starts with "/". Use the routes of docs/structure.md and FRONTEND.md.
// - roles: 'executive' | 'applicant' | 'interviewer'. Not signed in → /login?next=…; wrong role → "Not allowed".
// - A public page shows the AppShell only when someone is signed in.
// - Duplicate paths, bad paths and unknown roles are printed in the browser console while developing
//   (routes/routeTable.js); the first registration wins.
// - `/` sends a signed-in user to their role's home (ROLE_HOME) until a feature registers "/" itself (C1).
//   While a role's home page is not in the build yet, they land on the first page their role may open.
// - The merged list lives in routes/appRoutes.jsx (sign-in, the error pages and the menu read it too).
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext.jsx';
import LoginPage from './auth/LoginPage.jsx';
import AppShell from './components/AppShell.jsx';
import RequireRole from './routes/RequireRole.jsx';
import NotFound from './routes/NotFound.jsx';
import { homeOf, problems, routes } from './routes/appRoutes.jsx';
if (import.meta.env.DEV) problems.forEach((p) => console.error(`[routes] ${p}`));

const hasRoot = routes.some((r) => r.path === '/');

function Home() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const home = homeOf(user.role);
  if (home) return <Navigate to={home} replace />;
  // Signed in, but no screen for this role is in the build yet (e.g. an interviewer before C10).
  return (
    <AppShell>
      <h1 className="mb-3">Nothing here yet</h1>
      <p className="mb-0">The screens for your role are not in this build yet.</p>
    </AppShell>
  );
}

function Screen({ route }) {
  const { user } = useAuth();
  const withShell = route.shell && (route.roles || user);
  const page = withShell ? <AppShell>{route.element}</AppShell> : route.element;
  return route.roles ? <RequireRole roles={route.roles}>{page}</RequireRole> : page;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {!hasRoot && <Route path="/" element={<Home />} />}
          <Route path="/login" element={<LoginPage />} />
          {routes.map((route) => (
            <Route key={route.path} path={route.path} element={<Screen route={route} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
