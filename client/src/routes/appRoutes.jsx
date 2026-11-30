// A route registry over the routes actually rendered by App.jsx.
import { HOME } from '../auth/roles.js';
import { routes as appRoutes } from '../app/routes.jsx';
import { collectRoutes, homeFor } from './routeTable.js';

export const { routes, problems } = collectRoutes([{ owner: 'ClubFlow', routes: appRoutes }]);

/** Is there a page at this exact path? ("/" counts: App.jsx always answers it.) */
export const isRegistered = (path) => path === '/' || routes.some((r) => r.path === path);

/** The role's home page in this build, or null when no page for the role exists yet. */
export const homeOf = (role) => homeFor(role, routes, HOME[role]);
