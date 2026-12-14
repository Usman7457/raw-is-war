const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { checkDatabaseConnection } = require('./config/database');
const { apiLimiter } = require('./middleware/rateLimiter');
const { uploadsDir } = require('./middleware/upload');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { authenticateToken, requireAdminRole } = require('./middleware/auth');
const { handleValidation } = require('./middleware/validate');
const { updateTimelineMomentValidation } = require('./validators/rivalriesValidator');
const { updateReignValidation } = require('./validators/championshipsValidator');
const { idParamValidation } = require('./validators/superstarsValidator');
const archiveController = require('./controllers/archiveController');
const rivalriesController = require('./controllers/rivalriesController');
const championshipsController = require('./controllers/championshipsController');

const authRoutes = require('./routes/authRoutes');
const archiveRoutes = require('./routes/archiveRoutes');
const superstarsRoutes = require('./routes/superstarsRoutes');
const rivalriesRoutes = require('./routes/rivalriesRoutes');
const eventsRoutes = require('./routes/eventsRoutes');
const matchesRoutes = require('./routes/matchesRoutes');
const championshipsRoutes = require('./routes/championshipsRoutes');
const storiesRoutes = require('./routes/storiesRoutes');
const mediaRoutes = require('./routes/mediaRoutes');
const contactRoutes = require('./routes/contactRoutes');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    xFrameOptions: { action: 'deny' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        mediaSrc: ["'self'", 'blob:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  })
);

const defaultOrigins = [
  'http://localhost:5173',
  'https://raw-is-war-fe.vercel.app',
  'https://rawiswar.com',
  'https://www.rawiswar.com',
];
const envOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) return true;
  if (/^https:\/\/raw-is-war-[a-z0-9-]+\.vercel\.app$/i.test(origin)) return true;
  return false;
}

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      const err = new Error('Origin not allowed by CORS policy.');
      err.statusCode = 403;
      return callback(err);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    maxAge: 86400,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Safely serve uploaded media assets with strong cache and MIME sniffing headers
app.use(
  '/uploads',
  express.static(uploadsDir, {
    dotfiles: 'deny',
    maxAge: '1d',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
    },
  })
);

// Dynamic SEO sitemap & robots endpoints
app.get('/sitemap.xml', archiveController.getSitemapXml);
app.get('/api/sitemap.xml', archiveController.getSitemapXml);
app.get('/robots.txt', archiveController.getRobotsTxt);

app.get('/', (req, res) => {
  res.json({
    success: true,
    service: 'raw-is-war-api',
    health: '/api/health',
  });
});

app.get('/api/health', async (req, res) => {
  try {
    await checkDatabaseConnection();
    return res.json({
      success: true,
      status: 'ok',
      service: 'raw-is-war-api',
      database: 'connected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return res.status(503).json({
      success: false,
      status: 'degraded',
      service: 'raw-is-war-api',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

app.use('/api', apiLimiter);

// Admin & Auth Routes
app.use('/api/admin', authRoutes);
app.use('/api/auth', authRoutes);

// Archive Telemetry, Eras, About, Search & Admin Stats
app.use('/api', archiveRoutes);

// Core Domain APIs
app.use('/api/superstars', superstarsRoutes);
app.use('/api/rivalries', rivalriesRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/matches', matchesRoutes);
app.use('/api/championships', championshipsRoutes);
app.use('/api/stories', storiesRoutes);
app.use('/api/articles', storiesRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/contact', contactRoutes);

// Clean top-level resource routes for timeline chapters and championship reigns
app.put(
  '/api/rivalry-timeline/:id',
  authenticateToken,
  requireAdminRole,
  updateTimelineMomentValidation,
  handleValidation,
  rivalriesController.updateTimelineMoment
);
app.delete(
  '/api/rivalry-timeline/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  rivalriesController.deleteTimelineMoment
);
app.put(
  '/api/reigns/:id',
  authenticateToken,
  requireAdminRole,
  updateReignValidation,
  handleValidation,
  championshipsController.updateReign
);
app.delete(
  '/api/reigns/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  championshipsController.deleteReign
);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
