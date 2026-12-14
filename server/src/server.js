const dotenv = require('dotenv');
dotenv.config();

const app = require('./app');
const { pool, checkDatabaseConnection } = require('./config/database');

const PORT = Number(process.env.PORT) || 5000;

function validateSecurityEnvironment() {
  const jwtSecret = process.env.JWT_SECRET || '';
  if (!jwtSecret || jwtSecret.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SECURITY: JWT_SECRET must be set to at least 32 characters in production.');
    }
    console.warn('[security] Warning: JWT_SECRET should be at least 32 random characters.');
  }
}

async function startServer() {
  try {
    validateSecurityEnvironment();
    await checkDatabaseConnection();
    console.log('[server] PostgreSQL connection verified.');

    const server = app.listen(PORT, () => {
      console.log(`[server] RAW IS WAR API listening on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[server] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[server] Failed to connect to PostgreSQL:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
