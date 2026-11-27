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
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, ROLE_HOME, useAuth } from './auth/AuthContext.jsx';
import LoginPage from './auth/LoginPage.jsx';
import AppShell from './components/AppShell.jsx';
import RequireRole from './routes/RequireRole.jsx';
import NotFound from './routes/NotFound.jsx';
import { collectRoutes } from './routes/routeTable.js';
import { campaignRoutes } from './features/campaigns/routes.jsx';
import { interviewSetupRoutes } from './features/interview-setup/routes.jsx';
import { applicationRoutes } from './features/applications/routes.jsx';
import { scheduleRoutes } from './features/schedule/routes.jsx';
import { assessmentRoutes } from './features/assessments/routes.jsx';

const { routes, problems } = collectRoutes([
  { owner: 'campaigns (Hải)', routes: campaignRoutes },
  { owner: 'interview-setup (Hải)', routes: interviewSetupRoutes },
  { owner: 'applications (Trung)', routes: applicationRoutes },
  { owner: 'schedule (Huy)', routes: scheduleRoutes },
  { owner: 'assessments (Huy)', routes: assessmentRoutes },
]);
if (import.meta.env.DEV) problems.forEach((p) => console.error(`[routes] ${p}`));

const hasRoot = routes.some((r) => r.path === '/');

function Home() {
  const { user } = useAuth();
  return <Navigate to={user ? ROLE_HOME[user.role] : '/login'} replace />;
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
