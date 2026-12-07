import pg from 'pg';

export let pool;

const pgTypes = {
  getTypeParser(oid, format) {
    if (oid === 1082 && format === 'text') return (value) => value;
    return pg.types.getTypeParser(oid, format);
  },
};

export function createPool(connectionString) {
  if (!connectionString) throw new Error('DATABASE_URL is required.');
  return new pg.Pool({ connectionString, types: pgTypes });
}

export function setPool(databasePool) {
  if (!databasePool || typeof databasePool.query !== 'function') {
    throw new Error('A valid database pool is required.');
  }
  pool = databasePool;
}

export async function tx(callback) {
  if (!pool) throw new Error('The database pool has not been configured.');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
