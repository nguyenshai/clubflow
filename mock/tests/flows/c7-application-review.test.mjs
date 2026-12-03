// C7 Application review over HTTP: the requests the screen sends, with paths built by the client's own
// reviewQuery.js, against a freshly started mock/server.mjs, so client and mock cannot drift apart.
// Follows docs/design/flows/c7-application-review.md. Run: node --test "mock/tests/**/*.test.mjs"
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startMock, client, assertError, csvLines } from '../../lib/testing-http.mjs';
import { readReviewQuery, applicationsListPath, applicationsExportPath } from '../../../client/src/features/applications/reviewQuery.js';

const listPath = (query) => applicationsListPath(readReviewQuery(new URLSearchParams(query)));
const exportPath = (query) => applicationsExportPath(readReviewQuery(new URLSearchParams(query)));

describe('normal mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'normal' }); req = client(mock.base); });
  after(() => mock.stop());

  describe('list', () => {
    test('the default URL loads page 1 of 10 rows, total 12 and the seed stats', async () => {
      const r = await req(listPath(''), { as: 'exec' });
      assert.equal(r.status, 200);
      assert.equal(r.data.items.length, 10);
      assert.equal(r.data.page, 1);
      assert.equal(r.data.pageSize, 10);
      assert.equal(r.data.total, 12);
      assert.deepEqual(r.data.stats, { applications: 12, applicants: 11, submitted: 5, shortlisted: 4, rejected: 3 });
    });

    test('the drawer id in the URL is never sent to the API', () => {
      assert.equal(listPath('open=A01&status=shortlisted'), '/api/applications?status=shortlisted');
    });

    test('status filter + "Name A–Z" sort + page 2 of 2 rows', async () => {
      const r = await req(listPath('status=shortlisted&sort=name&order=asc&pageSize=2&page=2'), { as: 'exec' });
      assert.equal(r.data.total, 4);
      assert.equal(r.data.items.length, 2);
      assert.ok(r.data.items.every((a) => a.status === 'shortlisted'));
      const names = r.data.items.map((a) => a.applicant.name);
      assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
    });

    test('a search without diacritics finds a Vietnamese name', async () => {
      const r = await req(listPath('q=nguyen'), { as: 'exec' });
      assert.ok(r.data.total > 0);
      assert.ok(r.data.items.every((a) => /Nguyễn/i.test(a.applicant.name) || /nguyen/i.test(a.applicant.name)));
    });

    test('stats do not change with the filters', async () => {
      const r = await req(listPath('q=student'), { as: 'exec' });
      assert.equal(r.data.stats.applications, 12);
      assert.ok(r.data.total < 12);
    });

    test('a search with no match is total 0 ("No applications match these filters.")', async () => {
      const r = await req(listPath('q=zzzz-nobody'), { as: 'exec' });
      assert.equal(r.data.total, 0);
      assert.deepEqual(r.data.items, []);
      assert.equal(r.data.stats.applications, 12);
    });

    test('a page past the end is 200 with no rows ("Go to page 1")', async () => {
      const r = await req(listPath('page=9'), { as: 'exec' });
      assert.equal(r.status, 200);
      assert.deepEqual(r.data.items, []);
      assert.equal(r.data.total, 12);
    });
  });

  describe('Export CSV', () => {
    test('same filters, all pages: header + one line per match', async () => {
      const path = exportPath('status=rejected&page=2&pageSize=1');
      assert.equal(path, '/api/applications/export?status=rejected');
      const r = await req(path, { as: 'exec' });
      assert.equal(r.status, 200);
      assert.match(r.type, /text\/csv/);
      assert.match(r.headers.get('content-disposition'), /applications\.csv/);
      assert.equal(csvLines(r).length, 1 + 3);
    });
  });

  describe('drawer', () => {
    test('the detail has the ExecView fields, and the CV is a PDF', async () => {
      const r = await req('/api/applications/A01', { as: 'exec' });
      assert.equal(r.status, 200);
      const a = r.data.application;
      for (const k of ['applicant', 'position', 'status', 'submittedAt', 'statement', 'availability', 'cv', 'note']) assert.ok(k in a, k);
      assert.ok(a.applicant.email && a.applicant.phone && a.applicant.faculty && a.applicant.studyYear);
      const cv = await req('/api/applications/A01/cv', { as: 'exec' });
      assert.match(cv.type, /application\/pdf/);
    });

    test('an unknown id (?open=A99) is 404', async () => {
      assertError(await req('/api/applications/A99', { as: 'exec' }), 404, 'NOT_FOUND');
    });

    test('note: saved and returned; over 1000 characters is 400 fields.note', async () => {
      const ok = await req('/api/applications/A06/note', { as: 'exec', method: 'PUT', body: { note: 'Strong portfolio.' } });
      assert.equal(ok.status, 200);
      assert.equal(ok.data.application.note, 'Strong portfolio.');
      assert.equal((await req('/api/applications/A06', { as: 'exec' })).data.application.note, 'Strong portfolio.');
      const bad = await req('/api/applications/A06/note', { as: 'exec', method: 'PUT', body: { note: 'x'.repeat(1001) } });
      assertError(bad, 400, 'VALIDATION');
      assert.ok(bad.data.error.fields.note);
    });

    test('the note is never shown to the applicant (C6)', async () => {
      await req('/api/applications/A01/note', { as: 'exec', method: 'PUT', body: { note: 'Internal only.' } });
      const mine = await req('/api/me/applications/A01', { as: 'studentA' });
      assert.equal('note' in mine.data.application, false);
    });
  });

  describe('decision', () => {
    test('shortlisting A06 changes only A06, and the reloaded stats follow', async () => {
      const before = (await req(listPath(''), { as: 'exec' })).data.stats;
      const r = await req('/api/applications/A06/decision', { as: 'exec', method: 'POST', body: { status: 'shortlisted' } });
      assert.equal(r.status, 200);
      assert.equal(r.data.application.status, 'shortlisted');
      assert.equal((await req('/api/applications/A02', { as: 'exec' })).data.application.status, 'submitted');
      const after = (await req(listPath(''), { as: 'exec' })).data.stats;
      assert.equal(after.shortlisted, before.shortlisted + 1);
      assert.equal(after.submitted, before.submitted - 1);
    });

    test('the applicant sees the new status on C6', async () => {
      await req('/api/applications/A01/decision', { as: 'exec', method: 'POST', body: { status: 'shortlisted' } });
      assert.equal((await req('/api/me/applications/A01', { as: 'studentA' })).data.application.status, 'shortlisted');
    });

    test('Reject then Shortlist again is allowed before the schedule is confirmed', async () => {
      const rej = await req('/api/applications/A08/decision', { as: 'exec', method: 'POST', body: { status: 'rejected' } });
      assert.equal(rej.data.application.status, 'rejected');
      const back = await req('/api/applications/A08/decision', { as: 'exec', method: 'POST', body: { status: 'shortlisted' } });
      assert.equal(back.data.application.status, 'shortlisted');
    });
  });

  test('guards: no token is 401; applicant and interviewer get 403 on list, detail, note and decision', async () => {
    assertError(await req(listPath('')), 401, 'UNAUTHENTICATED');
    for (const as of ['studentA', 'intContent']) {
      assertError(await req(listPath(''), { as }), 403, 'FORBIDDEN');
      assertError(await req('/api/applications/A01', { as }), 403, 'FORBIDDEN');
      assertError(await req('/api/applications/A01/note', { as, method: 'PUT', body: { note: 'x' } }), 403, 'FORBIDDEN');
      assertError(await req('/api/applications/A01/decision', { as, method: 'POST', body: { status: 'rejected' } }), 403, 'FORBIDDEN');
    }
  });
});

describe('empty mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'empty' }); req = client(mock.base); });
  after(() => mock.stop());

  test('no rows, total 0 and every stat 0 (never the seeded numbers)', async () => {
    const r = await req(listPath(''), { as: 'exec' });
    assert.deepEqual(r.data.items, []);
    assert.equal(r.data.total, 0);
    assert.deepEqual(r.data.stats, { applications: 0, applicants: 0, submitted: 0, shortlisted: 0, rejected: 0 });
  });

  test('Export CSV is the header only', async () => {
    assert.equal(csvLines(await req(exportPath(''), { as: 'exec' })).length, 1);
  });
});

describe('error mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'error' }); req = client(mock.base); });
  after(() => mock.stop());

  test('list, drawer, note and decision answer 500 SERVER_ERROR in the agreed shape (the screen shows Retry)', async () => {
    assertError(await req(listPath(''), { as: 'exec' }), 500, 'SERVER_ERROR');
    assertError(await req('/api/applications/A01', { as: 'exec' }), 500, 'SERVER_ERROR');
    assertError(await req('/api/applications/A01/note', { as: 'exec', method: 'PUT', body: { note: '' } }), 500, 'SERVER_ERROR');
    assertError(await req('/api/applications/A01/decision', { as: 'exec', method: 'POST', body: { status: 'rejected' } }), 500, 'SERVER_ERROR');
  });
});

describe('slow mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'slow' }); req = client(mock.base); });
  after(() => mock.stop());

  test('the list takes about 2 s, long enough to see "Loading applications…"', async () => {
    const t = Date.now();
    assert.equal((await req(listPath(''), { as: 'exec' })).status, 200);
    assert.ok(Date.now() - t >= 1900, `took ${Date.now() - t} ms`);
  });
});

describe('schedule confirmed (read-only)', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'normal', MOCK_SCHEDULE: 'confirmed' }); req = client(mock.base); });
  after(() => mock.stop());

  test('note and decision are 409 SCHEDULE_CONFIRMED; reading still works', async () => {
    assertError(await req('/api/applications/A01/note', { as: 'exec', method: 'PUT', body: { note: 'late' } }), 409, 'SCHEDULE_CONFIRMED');
    assertError(await req('/api/applications/A01/decision', { as: 'exec', method: 'POST', body: { status: 'rejected' } }), 409, 'SCHEDULE_CONFIRMED');
    assert.equal((await req('/api/applications/A01', { as: 'exec' })).status, 200);
    assert.equal((await req(listPath(''), { as: 'exec' })).status, 200);
  });
});
