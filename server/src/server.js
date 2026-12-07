import { createApp } from './app.js';
import { readConfig } from './config.js';
import { runMigrations } from './db/migrations.js';
import { createPool, setPool } from './data/pool.js';

const config = readConfig();
const pool = createPool(config.databaseUrl);
setPool(pool);

try {
  await runMigrations(pool);
} catch (err) {
  console.error('Could not apply database migrations.', err);
  await pool.end();
  throw err;
}

const app = createApp({ pool, jwtSecret: config.jwtSecret, uploadDir: config.uploadDir });
const server = app.listen(config.port, () => {
  console.log(`ClubFlow API listening on port ${config.port}.`);
});

server.on('error', async (err) => {
  console.error('Could not start the ClubFlow API.', err);
  await pool.end();
  process.exitCode = 1;
});

function shutdown() {
  server.close(async (err) => {
    if (err) {
      console.error('Could not stop the ClubFlow API cleanly.', err);
      process.exitCode = 1;
    }
    await pool.end();
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
