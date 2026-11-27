// Every screen of the build in one list (decision P7). App.jsx renders it; sign-in, "Page not found",
// "Not allowed" and the AppShell menu ask it where a role's home is and which pages exist.
// To add a screen, edit your feature's routes.jsx (see the comment at the top of App.jsx), not this file.
import { ROLE_HOME } from '../auth/AuthContext.jsx';
import { collectRoutes, homeFor } from './routeTable.js';
import { campaignRoutes } from '../features/campaigns/routes.jsx';
import { interviewSetupRoutes } from '../features/interview-setup/routes.jsx';
import { applicationRoutes } from '../features/applications/routes.jsx';
import { scheduleRoutes } from '../features/schedule/routes.jsx';
import { assessmentRoutes } from '../features/assessments/routes.jsx';

export const { routes, problems } = collectRoutes([
  { owner: 'campaigns (Hải)', routes: campaignRoutes },
  { owner: 'interview-setup (Hải)', routes: interviewSetupRoutes },
  { owner: 'applications (Trung)', routes: applicationRoutes },
  { owner: 'schedule (Huy)', routes: scheduleRoutes },
  { owner: 'assessments (Huy)', routes: assessmentRoutes },
]);

/** Is there a page at this exact path? ("/" counts: App.jsx always answers it.) */
export const isRegistered = (path) => path === '/' || routes.some((r) => r.path === path);

/** The role's home page in this build, or null when no page for the role exists yet. */
export const homeOf = (role) => homeFor(role, routes, ROLE_HOME[role]);
