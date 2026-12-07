import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readConfig } from '../src/config.js';

test('configuration parses required values and defaults', () => {
  const config = readConfig({
    DATABASE_URL: 'postgres://localhost/clubflow',
    JWT_SECRET: 'test-secret',
  });

  assert.equal(config.port, 3001);
  assert.equal(config.databaseUrl, 'postgres://localhost/clubflow');
  assert.equal(config.jwtSecret, 'test-secret');
  assert.equal(config.appToday, '2026-11-18');
  assert.equal(Object.isFrozen(config), true);
});

test('S2 configuration refuses to start without a JWT secret', () => {
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgres://localhost/clubflow' }),
    /JWT_SECRET is required/,
  );
});

test('configuration rejects an invalid port', () => {
  assert.throws(
    () => readConfig({
      PORT: '70000',
      DATABASE_URL: 'postgres://localhost/clubflow',
      JWT_SECRET: 'test-secret',
    }),
    /PORT must be an integer/,
  );
});

test('configuration rejects a calendar date that does not exist', () => {
  assert.throws(
    () => readConfig({
      DATABASE_URL: 'postgres://localhost/clubflow',
      JWT_SECRET: 'test-secret',
      APP_TODAY: '2026-02-31',
    }),
    /APP_TODAY must be a valid YYYY-MM-DD date/,
  );
});
