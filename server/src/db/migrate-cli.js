import { readConfig } from '../config.js';
import { runMigrations } from './migrations.js';
import { createPool } from '../data/pool.js';

const config = readConfig();
const pool = createPool(config.databaseUrl);

try {
  await runMigrations(pool);
  console.log('Database migrations are up to date.');
} finally {
  await pool.end();
}
