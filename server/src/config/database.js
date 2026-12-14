const { Pool, types } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

// Preserve PostgreSQL DATE (OID 1082) as 'YYYY-MM-DD' strings without local timezone shift
types.setTypeParser(1082, (val) => val);

const connectionString = (process.env.DATABASE_URL || '').trim();
const isLocalConnection =
  !connectionString ||
  connectionString.includes('localhost') ||
  connectionString.includes('127.0.0.1');

const useSsl =
  process.env.DB_SSL === 'true' ||
  (!isLocalConnection && process.env.DB_SSL !== 'false');

const poolConfig = connectionString
  ? {
      connectionString,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'raw-is-war',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    };

const pool = new Pool({
  ...poolConfig,
  max: process.env.VERCEL ? 5 : 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

const initializedClients = new WeakSet();
const originalConnect = pool.connect.bind(pool);

async function ensureClientReady(client) {
  if (!initializedClients.has(client)) {
    await client.query('SET search_path TO public');
    initializedClients.add(client);
  }
  return client;
}

pool.connect = (...args) => {
  if (typeof args[0] === 'function') {
    const cb = args[0];
    return originalConnect((err, client, release) => {
      if (err || !client) return cb(err, client, release);
      ensureClientReady(client)
        .then(() => cb(null, client, release))
        .catch((readyErr) => cb(readyErr, client, release));
    });
  }
  return originalConnect(...args).then(async (client) => {
    try {
      return await ensureClientReady(client);
    } catch (err) {
      client.release(err);
      throw err;
    }
  });
};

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
  query: async (text, params) => {
    const client = await pool.connect();
    try {
      return await client.query(text, params);
    } finally {
      client.release();
    }
  },
  withTransaction,
  checkDatabaseConnection,
};
