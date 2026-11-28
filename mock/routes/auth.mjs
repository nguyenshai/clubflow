// Sign-in (docs/api/01-auth.md). The token is `token-<user id>`: it still works after the mock restarts.
import { error, invalid } from '../lib/errors.mjs';

const ALL_ROLES = ['executive', 'applicant', 'interviewer'];
const publicUser = (u) => ({ id: u.id, name: u.name, role: u.role });

function login(ctx) {
  const email = typeof ctx.body?.email === 'string' ? ctx.body.email.trim() : '';
  const password = typeof ctx.body?.password === 'string' ? ctx.body.password : '';
  const fields = {};
  if (!email) fields.email = 'E-mail is required.';
  else if (email.length > 254) fields.email = 'E-mail must be at most 254 characters.';
  if (!password) fields.password = 'Password is required.';
  else if (password.length > 200) fields.password = 'Password must be at most 200 characters.';
  if (Object.keys(fields).length) return invalid(fields);
  const user = ctx.db.users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  // The same answer for a wrong password and an unknown e-mail.
  if (!user) return error(401, 'INVALID_CREDENTIALS', 'E-mail or password is wrong.');
  return { status: 200, body: { token: `token-${user.id}`, user: publicUser(user) } };
}

export const routes = [
  { method: 'POST', path: '/api/auth/login', handler: login },
  { method: 'GET', path: '/api/auth/me', roles: ALL_ROLES, handler: (ctx) => ({ status: 200, body: { user: publicUser(ctx.user) } }) },
];
