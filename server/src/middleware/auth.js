import jwt from 'jsonwebtoken';
import { sendError } from '../errors.js';

const ROLES = new Set(['executive', 'applicant', 'interviewer']);

export function createAuthenticate({ jwtSecret }) {
  if (!jwtSecret) throw new Error('JWT_SECRET is required.');

  return (req, res, next) => {
    const header = req.get('authorization') ?? '';
    const match = /^Bearer ([^\s]+)$/.exec(header);
    if (!match) {
      return sendError(res, 401, 'UNAUTHENTICATED', 'Sign in first.');
    }

    let claims;
    try {
      claims = jwt.verify(match[1], jwtSecret, { algorithms: ['HS256'] });
    } catch (err) {
      if (err instanceof jwt.JsonWebTokenError || err instanceof jwt.NotBeforeError) {
        return sendError(res, 401, 'UNAUTHENTICATED', 'Sign in first.');
      }
      return next(err);
    }

    if (
      typeof claims.sub !== 'string' ||
      typeof claims.name !== 'string' ||
      !ROLES.has(claims.role)
    ) {
      return sendError(res, 401, 'UNAUTHENTICATED', 'Sign in first.');
    }

    req.user = { id: claims.sub, name: claims.name, role: claims.role };
    return next();
  };
}

export function requireRoles(...roles) {
  if (roles.length === 0 || roles.some((role) => !ROLES.has(role))) {
    throw new Error('requireRoles needs at least one valid role.');
  }

  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, 'UNAUTHENTICATED', 'Sign in first.');
    }
    if (!roles.includes(req.user.role)) {
      return sendError(res, 403, 'FORBIDDEN', 'You do not have permission to access this resource.');
    }
    return next();
  };
}

export function requireRole(roles) {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  return requireRoles(...allowedRoles);
}
