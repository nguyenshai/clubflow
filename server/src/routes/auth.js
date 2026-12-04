import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import { createAuthenticate } from '../middleware/auth.js';
import { sendError } from '../errors.js';
import { bodyOf } from '../validate.js';

const ROLES = new Set(['executive', 'applicant', 'interviewer']);
const dummyPasswordHash = bcrypt.hashSync('clubflow-invalid-account', 10);

export function createAuthRouter({ pool, jwtSecret }) {
  if (!pool || typeof pool.query !== 'function') {
    throw new Error('A database pool is required.');
  }
  if (!jwtSecret) throw new Error('JWT_SECRET is required.');

  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });

  router.post('/auth/login', async (req, res) => {
    const body = bodyOf(req);
    const fields = Object.create(null);
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (body.email === undefined || (typeof body.email === 'string' && !email)) {
      fields.email = 'E-mail is required.';
    }
    else if (typeof body.email !== 'string') fields.email = 'E-mail must be a string.';
    else if (email.length > 254) fields.email = 'E-mail must be at most 254 characters.';
    if (body.password === undefined || body.password === '') fields.password = 'Password is required.';
    else if (typeof body.password !== 'string') fields.password = 'Password must be a string.';
    else if (password.length > 200) fields.password = 'Password must be at most 200 characters.';

    for (const key of Object.keys(body)) {
      if (!['email', 'password'].includes(key)) fields[key] = 'Unexpected field.';
    }

    if (Object.keys(fields).length) {
      return sendError(res, 400, 'VALIDATION', 'Some fields are invalid.', fields);
    }

    const result = await pool.query(
      'SELECT id, name, role, email, password_hash FROM users WHERE lower(email) = lower($1) LIMIT 1',
      [email],
    );
    const user = result.rows[0];
    const passwordMatches = await bcrypt.compare(password, user?.password_hash ?? dummyPasswordHash);
    if (
      !user ||
      !passwordMatches ||
      !ROLES.has(user.role)
    ) {
      return sendError(res, 401, 'INVALID_CREDENTIALS', 'E-mail or password is wrong.');
    }

    const publicUser = { id: user.id, name: user.name, role: user.role };
    const token = jwt.sign(
      { name: publicUser.name, role: publicUser.role },
      jwtSecret,
      { subject: publicUser.id, expiresIn: '24h', algorithm: 'HS256' },
    );

    return res.status(200).json({ token, user: publicUser });
  });

  router.get('/auth/me', authenticate, (req, res) => {
    res.status(200).json({
      user: { id: req.user.id, name: req.user.name, role: req.user.role },
    });
  });

  return router;
}
