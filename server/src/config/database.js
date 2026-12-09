const { Pool, types } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

// Preserve PostgreSQL DATE (OID 1082) as 'YYYY-MM-DD' strings without local timezone shift
types.setTypeParser(1082, (val) => val);

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'raw-is-war',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function checkDatabaseConnection() {
  await pool.query('SELECT 1');
  return true;
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  withTransaction,
  checkDatabaseConnection,
};
