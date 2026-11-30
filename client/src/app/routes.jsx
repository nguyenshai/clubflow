// Every screen of the app. Each owner keeps the routes of their own features in features/<name>/routes.jsx.
import LoginPage from '../features/auth/LoginPage.jsx';
import CampaignPage from '../features/campaign/CampaignPage.jsx';
import ExecutiveHome from '../features/executive/ExecutiveHome.jsx';
import campaignRoutes from '../features/campaign/routes.jsx';
import { applicationRoutes } from '../features/applications/routes.jsx';
import scheduleRoutes from '../features/schedule/routes.jsx';
import Placeholder from '../pages/Placeholder.jsx';

const features = [
  { path: '/', element: <CampaignPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/executive', element: <ExecutiveHome />, roles: ['executive'] },
  ...campaignRoutes,
  ...applicationRoutes,
  ...scheduleRoutes,
];

// The homes of the other two roles exist from the start, so signing in never lands on "not found".
// A feature route with the same path replaces the placeholder.
const placeholders = [
  { path: '/my/applications', element: <Placeholder title="My applications" />, roles: ['applicant'] },
  { path: '/interviews', element: <Placeholder title="My interviews" />, roles: ['interviewer'] },
];

export const routes = [...features, ...placeholders.filter((p) => !features.some((f) => f.path === p.path))];
