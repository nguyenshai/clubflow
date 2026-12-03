// C6 My applications over HTTP: the requests the screen sends, against a freshly started mock/server.mjs.
// Follows docs/design/flows/c6-my-applications.md. Run: node --test "mock/tests/**/*.test.mjs"
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startMock, client, assertError } from '../../lib/testing-http.mjs';

const APPLICANT_VIEW_KEYS = ['id', 'interview', 'position', 'result', 'status', 'submittedAt'];

describe('normal mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'normal' }); req = client(mock.base); });
  after(() => mock.stop());

  test('list: studentA sees only A01 and A02, oldest first, without note', async () => {
    const r = await req('/api/me/applications', { as: 'studentA' });
    assert.equal(r.status, 200);
    assert.deepEqual(r.data.items.map((a) => a.id), ['A01', 'A02']);
    for (const a of r.data.items) {
      assert.deepEqual(Object.keys(a).sort(), APPLICANT_VIEW_KEYS);
      assert.ok(a.position.title && a.position.department, 'card shows title and department');
    }
  });

  test('list: studentB sees only A12', async () => {
    const r = await req('/api/me/applications', { as: 'studentB' });
    assert.deepEqual(r.data.items.map((a) => a.id), ['A12']);
  });

  test('detail: own application opens without note; someone else\'s is 404 NOT_FOUND', async () => {
    const own = await req('/api/me/applications/A01', { as: 'studentA' });
    assert.equal(own.status, 200);
    assert.equal(own.data.application.id, 'A01');
    assert.equal('note' in own.data.application, false);
    assertError(await req('/api/me/applications/A12', { as: 'studentA' }), 404, 'NOT_FOUND');
  });

  test('detail: an unknown id (/my/applications/A99) is 404 ("This application was not found.")', async () => {
    assertError(await req('/api/me/applications/A99', { as: 'studentA' }), 404, 'NOT_FOUND');
  });

  test('"View my CV": own CV is a PDF, another student\'s is 403', async () => {
    const own = await req('/api/applications/A01/cv', { as: 'studentA' });
    assert.equal(own.status, 200);
    assert.match(own.type, /application\/pdf/);
    assert.equal(own.data.subarray(0, 4).toString(), '%PDF');
    assertError(await req('/api/applications/A12/cv', { as: 'studentA' }), 403, 'FORBIDDEN');
  });

  test('a new application (C5) shows up at the end of the list', async () => {
    const form = new FormData();
    const fields = { positionId: 'p-events', fullName: 'Student A', studentId: '24120001', email: 'studenta@clubflow.test', phone: '0901234567', faculty: 'Information Technology', studyYear: '2', statement: 'I organised two orientation days.' };
    for (const [k, v] of Object.entries(fields)) form.append(k, v);
    form.append('availability', 's-0900');
    form.append('cv', new File([Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2000, 0x20)])], 'cv.pdf', { type: 'application/pdf' }));
    const sent = await req('/api/applications', { as: 'studentA', method: 'POST', body: form });
    assert.equal(sent.status, 201);
    const r = await req('/api/me/applications', { as: 'studentA' });
    assert.deepEqual(r.data.items.map((a) => a.id), ['A01', 'A02', sent.data.application.id]);
    assert.equal(r.data.items.at(-1).status, 'submitted');
  });

  test('guards: no token is 401, an executive or interviewer is 403', async () => {
    assertError(await req('/api/me/applications'), 401, 'UNAUTHENTICATED');
    assertError(await req('/api/me/applications', { as: 'exec' }), 403, 'FORBIDDEN');
    assertError(await req('/api/me/applications', { as: 'intContent' }), 403, 'FORBIDDEN');
  });
});

describe('empty mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'empty' }); req = client(mock.base); });
  after(() => mock.stop());

  test('"You haven\'t applied yet.": no items', async () => {
    const r = await req('/api/me/applications', { as: 'studentA' });
    assert.equal(r.status, 200);
    assert.deepEqual(r.data.items, []);
  });
});

describe('error mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'error' }); req = client(mock.base); });
  after(() => mock.stop());

  test('list, detail and CV answer 500 SERVER_ERROR in the agreed shape (the screen shows Retry)', async () => {
    assertError(await req('/api/me/applications', { as: 'studentA' }), 500, 'SERVER_ERROR');
    assertError(await req('/api/me/applications/A01', { as: 'studentA' }), 500, 'SERVER_ERROR');
    assertError(await req('/api/applications/A01/cv', { as: 'studentA' }), 500, 'SERVER_ERROR');
  });
});

describe('slow mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'slow' }); req = client(mock.base); });
  after(() => mock.stop());

  test('the list takes about 2 s, long enough to see "Loading your applications…"', async () => {
    const t = Date.now();
    assert.equal((await req('/api/me/applications', { as: 'studentA' })).status, 200);
    assert.ok(Date.now() - t >= 1900, `took ${Date.now() - t} ms`);
  });
});
