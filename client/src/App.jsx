// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// BrowserRouter; each feature exports a route array { path, roles, element } that is merged here.
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, ROLE_HOME, useAuth } from './auth/AuthContext.jsx';
import LoginPage from './auth/LoginPage.jsx';
import AppShell from './components/AppShell.jsx';
import RequireRole from './routes/RequireRole.jsx';
import NotFound from './routes/NotFound.jsx';
import { applicationRoutes } from './features/applications/routes.jsx';

const featureRoutes = [...applicationRoutes];

function Home() {
  const { user } = useAuth();
  return <Navigate to={user ? ROLE_HOME[user.role] : '/login'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<LoginPage />} />
          {featureRoutes.map(({ path, roles, element }) => (
            <Route
              key={path}
              path={path}
              element={
                <RequireRole roles={roles}>
                  <AppShell>{element}</AppShell>
                </RequireRole>
              }
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
