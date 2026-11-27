// Merges the route arrays that each feature exports into one list for App.jsx (decision P7).
// Pure (no React), so node:test checks it. App.jsx logs `problems` in development.
//
// Route entry, exported from client/src/features/<feature>/routes.jsx:
//   { path: '/apply/:positionId', roles: ['applicant'], element: <ApplyPage /> }
//   path     starts with "/"; React Router 6 syntax
//   roles    who may open it; left out = public (no sign-in), e.g. C1
//   element  the page
//   shell    false = render without AppShell (default true)

export const ROLES = ['executive', 'applicant', 'interviewer'];

/** groups: [{ owner, routes }] → { routes: [{ path, roles|null, element, shell, owner }], problems: string[] } */
export function collectRoutes(groups) {
  const routes = [];
  const problems = [];
  const ownerOf = new Map();
  for (const { owner, routes: list } of groups) {
    for (const r of list ?? []) {
      if (typeof r.path !== 'string' || !r.path.startsWith('/')) {
        problems.push(`Route "${r.path}" (${owner}) must start with "/".`);
        continue;
      }
      const unknown = (r.roles ?? []).find((role) => !ROLES.includes(role));
      if (unknown) {
        problems.push(`Route ${r.path} (${owner}) has an unknown role "${unknown}"; use executive, applicant or interviewer.`);
        continue;
      }
      if (ownerOf.has(r.path)) {
        problems.push(`Route ${r.path} is registered by both ${ownerOf.get(r.path)} and ${owner}.`);
        continue;
      }
      ownerOf.set(r.path, owner);
      routes.push({ path: r.path, roles: r.roles ?? null, element: r.element, shell: r.shell !== false, owner });
    }
  }
  return { routes, problems };
}

/**
 * Where a signed-in role lands: `preferred` (ROLE_HOME) when that page is registered for the role,
 * else the first page without parameters the role may open, else null (nothing for this role yet).
 * Keeps sign-in working while a feature's home page (C3's /campaign, C10's /interviews) is not in the build.
 */
export function homeFor(role, routes, preferred) {
  const opens = (r) => Array.isArray(r.roles) && r.roles.includes(role) && !r.path.includes(':');
  if (routes.some((r) => r.path === preferred && opens(r))) return preferred;
  return routes.find(opens)?.path ?? null;
}
