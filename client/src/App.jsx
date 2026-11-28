import { Route, Routes } from 'react-router-dom';
import RequireRole from './auth/RequireRole.jsx';
import Layout from './components/Layout.jsx';
import NotFound from './pages/NotFound.jsx';
import { routes } from './app/routes.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {routes.map(({ path, element, roles }) => (
          <Route key={path} path={path} element={roles ? <RequireRole roles={roles}>{element}</RequireRole> : element} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
