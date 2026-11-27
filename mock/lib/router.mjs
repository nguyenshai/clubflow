// Finds the route for METHOD /path. A route with fewer :params wins, so
// /api/campaigns/current is not read as /api/campaigns/:id.
export function findRoute(routes, method, path) {
  let best = null;
  for (const route of routes) {
    if (route.method !== method) continue;
    const want = route.path.split('/');
    const got = path.split('/');
    if (want.length !== got.length) continue;
    const params = {};
    let paramCount = 0;
    let ok = true;
    for (let i = 0; i < want.length && ok; i += 1) {
      if (want[i].startsWith(':')) {
        try {
          params[want[i].slice(1)] = decodeURIComponent(got[i]);
        } catch {
          ok = false;
        }
        paramCount += 1;
      } else if (want[i] !== got[i]) {
        ok = false;
      }
    }
    if (ok && (!best || paramCount < best.paramCount)) best = { route, params, paramCount };
  }
  return best && { route: best.route, params: best.params };
}
