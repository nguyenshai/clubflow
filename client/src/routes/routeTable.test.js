// Run: npm --prefix client test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectRoutes, homeFor } from './routeTable.js';

const el = (name) => ({ name }); // stands in for a JSX element

test('merges every feature into one list, keeping roles, element and owner', () => {
  const { routes, problems } = collectRoutes([
    { owner: 'applications', routes: [{ path: '/apply/:positionId', roles: ['applicant'], element: el('Apply') }] },
    { owner: 'schedule', routes: [{ path: '/schedule', roles: ['executive'], element: el('Schedule') }] },
  ]);
  assert.deepEqual(problems, []);
  assert.deepEqual(routes.map((r) => [r.owner, r.path, r.roles]), [
    ['applications', '/apply/:positionId', ['applicant']],
    ['schedule', '/schedule', ['executive']],
  ]);
  assert.deepEqual(routes[0].element, el('Apply'));
});

test('roles left out means public (roles null); shell defaults to true and can be turned off', () => {
  const { routes } = collectRoutes([{ owner: 'campaigns', routes: [
    { path: '/', element: el('C1') },
    { path: '/campaigns/:id', element: el('Campaign'), shell: false },
  ] }]);
  assert.deepEqual(routes.map((r) => [r.path, r.roles, r.shell]), [['/', null, true], ['/campaigns/:id', null, false]]);
});

test('a path registered twice is reported with both owners, and only the first is kept', () => {
  const { routes, problems } = collectRoutes([
    { owner: 'applications', routes: [{ path: '/review', roles: ['executive'], element: el('A') }] },
    { owner: 'schedule', routes: [{ path: '/review', roles: ['executive'], element: el('B') }] },
  ]);
  assert.deepEqual(problems, ['Route /review is registered by both applications and schedule.']);
  assert.equal(routes.length, 1);
  assert.equal(routes[0].owner, 'applications');
});

test('a path without a leading slash or an unknown role is reported and dropped', () => {
  const { routes, problems } = collectRoutes([{ owner: 'schedule', routes: [
    { path: 'schedule', roles: ['executive'], element: el('A') },
    { path: '/interviews', roles: ['interviewr'], element: el('B') },
  ] }]);
  assert.deepEqual(problems, [
    'Route "schedule" (schedule) must start with "/".',
    'Route /interviews (schedule) has an unknown role "interviewr"; use executive, applicant or interviewer.',
  ]);
  assert.deepEqual(routes, []);
});

test('homeFor keeps the preferred home when it is registered for that role', () => {
  const { routes } = collectRoutes([{ owner: 'x', routes: [
    { path: '/review', roles: ['executive'], element: el('Review') },
    { path: '/campaign', roles: ['executive'], element: el('C3') },
  ] }]);
  assert.equal(homeFor('executive', routes, '/campaign'), '/campaign');
});

test('homeFor falls back to the first page the role may open when the preferred home is missing', () => {
  // Before C3 lands, /campaign does not exist: the Executive must land on /review, not on "Page not found".
  const { routes } = collectRoutes([{ owner: 'x', routes: [
    { path: '/apply/:positionId', roles: ['applicant'], element: el('Apply') },
    { path: '/review/:id', roles: ['executive'], element: el('Detail') },
    { path: '/review', roles: ['executive'], element: el('Review') },
  ] }]);
  assert.equal(homeFor('executive', routes, '/campaign'), '/review');
});

test('homeFor ignores a preferred home that the role may not open, and answers null when nothing fits', () => {
  const { routes } = collectRoutes([{ owner: 'x', routes: [{ path: '/my/applications', roles: ['applicant'], element: el('C6') }] }]);
  assert.equal(homeFor('interviewer', routes, '/my/applications'), null);
  assert.equal(homeFor('interviewer', routes, '/interviews'), null);
});
