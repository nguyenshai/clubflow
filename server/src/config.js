import path from 'node:path';
import dotenv from 'dotenv';

let loaded = false;

export function readConfig(source = process.env) {
  if (!loaded && source === process.env) {
    dotenv.config();
    loaded = true;
  }

  const port = Number(source.PORT || 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  if (!source.DATABASE_URL) {
    throw new Error('DATABASE_URL is required.');
  }

  if (!source.JWT_SECRET) {
    throw new Error('JWT_SECRET is required.');
  }

  const appToday = source.APP_TODAY || '2026-11-18';
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(appToday)
    ? new Date(`${appToday}T00:00:00Z`)
    : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== appToday) {
    throw new Error('APP_TODAY must be a valid YYYY-MM-DD date.');
  }

  return Object.freeze({
    port,
    databaseUrl: source.DATABASE_URL,
    jwtSecret: source.JWT_SECRET,
    uploadDir: path.resolve(source.UPLOAD_DIR || './uploads'),
    appToday,
  });
}

// The environment's configuration for modules that import it directly (the CV store, the
// applications tests). Read on first use, so importing this file alone needs no environment.
let current;
export const config = new Proxy(
  {},
  {
    get(target, key) {
      current ??= readConfig();
      return current[key];
    },
  },
);
