import { readConfig } from '../config.js';
import { createPool } from '../data/pool.js';
import { seedDatabase } from '../../db/seed.js';

const config = readConfig();
const pool = createPool(config.databaseUrl);

try {
  await seedDatabase(pool, { uploadDir: config.uploadDir });
  console.log('Demo data is seeded.');
} finally {
  await pool.end();
}
