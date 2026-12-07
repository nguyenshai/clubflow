// The seed removes the CVs of earlier runs from UPLOAD_DIR, but never one that an application still points
// to: an application submitted while the seed runs keeps its CV. Found by the code review of 8372610.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { startServer, endPool, pdfBytes } from './helpers.js';
import { pool } from '../src/data/pool.js';
import { config } from '../src/config.js';
import { removeUnusedCvs } from '../db/seed.js';

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

const exists = (name) => fs.access(path.join(config.uploadDir, name)).then(() => true, () => false);

test('seed CV sweep keeps a CV an application points to and removes the unused ones', async () => {
  const used = `${randomUUID()}.pdf`;
  const unused = `${randomUUID()}.pdf`;
  const other = 'notes.txt';
  for (const name of [used, unused, other]) await fs.writeFile(path.join(config.uploadDir, name), pdfBytes());
  await pool.query("UPDATE applications SET cv_storage_name = $1 WHERE id = 'A12'", [used]);

  await removeUnusedCvs(pool, config.uploadDir);

  assert.equal(await exists(used), true, 'the CV of A12 stays');
  assert.equal(await exists(unused), false, 'a CV nobody points to goes');
  assert.equal(await exists(other), true, 'a file the server did not name stays');
  assert.equal(await exists('demo-a01.pdf'), true, 'the seed CVs stay');
});
