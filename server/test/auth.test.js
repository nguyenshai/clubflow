import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { createAuthenticate, requireRole } from '../src/middleware/auth.js';

const jwtSecret = 'test-secret-for-clubflow-auth';
const users = [
  {
    id: 'u-exec',
    name: 'Phạm Ngọc Anh',
    role: 'executive',
    email: 'exec@clubflow.test',
    password_hash: bcrypt.hashSync('exec-demo', 4),
  },
  {
    id: 'u-studenta',
    name: 'Student A',
    role: 'applicant',
    email: 'studenta@clubflow.test',
    password_hash: bcrypt.hashSync('studenta-demo', 4),
  },
];

function createTestPool() {
  const queries = [];
  return {
    queries,
    async query(text, values) {
      queries.push({ text, values });
      if (!text.includes('FROM users')) throw new Error('Unexpected database query.');
      const email = values[0].toLowerCase();
      return {
        rows: users.filter((user) => user.email.toLowerCase() === email),
      };
    },
  };
}

async function listen(app) {
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  return {
    server,
    baseUrl: `http://127.0.0.1:${server.address().port}`,
  };
}

let server;
let baseUrl;
let pool;

before(async () => {
  pool = createTestPool();
  ({ server, baseUrl } = await listen(createApp({ pool, jwtSecret })));
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

test('auth login returns a signed, expiring JWT and only public user fields', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'exec@clubflow.test', password: 'exec-demo' }),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body.user, { id: 'u-exec', name: 'Phạm Ngọc Anh', role: 'executive' });
  assert.deepEqual(Object.keys(body).sort(), ['token', 'user']);
  const claims = jwt.verify(body.token, jwtSecret, { algorithms: ['HS256'] });
  assert.equal(claims.sub, 'u-exec');
  assert.equal(claims.role, 'executive');
  assert.ok(claims.exp > claims.iat && claims.exp - claims.iat <= 24 * 60 * 60);

  const me = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { authorization: `Bearer ${body.token}` },
  });
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), { user: body.user });
});

test('auth invalid credentials give the same response for unknown email and wrong password', async () => {
  const attempts = await Promise.all([
    fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'exec@clubflow.test', password: 'wrong-password' }),
    }),
    fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'unknown@clubflow.test', password: 'wrong-password' }),
    }),
  ]);
  const responses = await Promise.all(attempts.map(async (response) => ({
    status: response.status,
    body: await response.json(),
  })));

  assert.equal(responses[0].status, 401);
  assert.deepEqual(responses[0], responses[1]);
  assert.deepEqual(responses[0].body, {
    error: {
      code: 'INVALID_CREDENTIALS',
      message: 'E-mail or password is wrong.',
      fields: {},
      details: {},
    },
  });
});

test('auth login validates required fields and rejects unknown fields', async () => {
  const [response, whitespaceEmail] = await Promise.all([
    fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: '', password: '', role: 'executive' }),
    }),
    fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: '   ', password: 'exec-demo' }),
    }),
  ]);
  const body = await response.json();
  const whitespaceBody = await whitespaceEmail.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.code, 'VALIDATION');
  assert.equal(body.error.fields.email, 'E-mail is required.');
  assert.equal(body.error.fields.password, 'Password is required.');
  assert.equal(body.error.fields.role, 'Unexpected field.');
  assert.equal(whitespaceEmail.status, 400);
  assert.equal(whitespaceBody.error.fields.email, 'E-mail is required.');
});

test('auth me refuses expired and wrong-secret bearer tokens', async () => {
  const expiredToken = jwt.sign(
    { name: 'Student A', role: 'applicant' },
    jwtSecret,
    { subject: 'u-studenta', expiresIn: -1 },
  );
  const wrongSecretToken = jwt.sign(
    { name: 'Student A', role: 'applicant' },
    'a-different-secret',
    { subject: 'u-studenta', expiresIn: '1h' },
  );
  const attempts = await Promise.all(
    [expiredToken, wrongSecretToken].map((token) => fetch(`${baseUrl}/api/auth/me`, {
      headers: { authorization: `Bearer ${token}` },
    })),
  );

  for (const response of attempts) {
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.code, 'UNAUTHENTICATED');
  }
});

test('auth me refuses missing and tampered bearer tokens', async () => {
  const noToken = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(noToken.status, 401);
  assert.equal((await noToken.json()).error.code, 'UNAUTHENTICATED');

  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'studenta@clubflow.test', password: 'studenta-demo' }),
  });
  const { token } = await login.json();
  const tampered = `${token.slice(0, -1)}${token.endsWith('a') ? 'b' : 'a'}`;
  const badToken = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { authorization: `Bearer ${tampered}` },
  });

  assert.equal(badToken.status, 401);
  assert.equal((await badToken.json()).error.code, 'UNAUTHENTICATED');
});

test('auth role guard uses the verified token role and rejects alg none', async () => {
  const app = express();
  app.get('/executive', createAuthenticate({ jwtSecret }), requireRole(['executive']), (req, res) => {
    res.json({ id: req.user.id, role: req.user.role });
  });
  const guarded = await listen(app);

  try {
    const applicantToken = jwt.sign(
      { role: 'applicant', name: 'Student A' },
      jwtSecret,
      { subject: 'u-studenta', expiresIn: '1h' },
    );
    const denied = await fetch(`${guarded.baseUrl}/executive`, {
      headers: { authorization: `Bearer ${applicantToken}` },
    });
    assert.equal(denied.status, 403);
    assert.equal((await denied.json()).error.code, 'FORBIDDEN');

    const unsigned = `${Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: 'u-exec', role: 'executive' })).toString('base64url')}.`;
    const refused = await fetch(`${guarded.baseUrl}/executive`, {
      headers: { authorization: `Bearer ${unsigned}` },
    });
    assert.equal(refused.status, 401);
    assert.equal((await refused.json()).error.code, 'UNAUTHENTICATED');
  } finally {
    await new Promise((resolve, reject) => {
      guarded.server.close((err) => (err ? reject(err) : resolve()));
    });
  }
});

test('auth database lookup parameterizes email and CORS is not enabled for arbitrary origins', async () => {
  const start = pool.queries.length;
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://attacker.example',
    },
    body: JSON.stringify({ email: "exec@clubflow.test' OR 1=1 --", password: 'anything' }),
  });
  assert.equal(response.status, 401);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  const query = pool.queries.slice(start).find((entry) => entry.text.includes('FROM users'));
  assert.ok(query);
  assert.match(query.text, /\$1/);
  assert.deepEqual(query.values, ["exec@clubflow.test' OR 1=1 --"]);
});

test('S3 an arbitrary origin is not allowed by the server', async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { origin: 'https://attacker.example' },
  });

  assert.equal(response.status, 401);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
});
