const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./config');
const errorHandler = require('./middleware/errorHandler');

// Import routes
const complaintRoutes = require('./services/complaints/routes');
const entitlementRoutes = require('./services/entitlements/routes');
const analyticsRoutes = require('./services/analytics/routes');
const alertRoutes = require('./services/alerts/routes');
const ragRoutes = require('./services/rag/routes');
const authRoutes = require('./services/auth/routes');
const verifyRoutes = require('./services/verification/routes');

const app = express();

// ─── Security & Parsing ─────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: config.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// ─── Static file serving for uploads ─────────────────────────
app.use('/uploads', express.static(config.UPLOAD_DIR));

// ─── Health Check ────────────────────────────────────────────
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'CivicShield API',
        version: '2.0.0',
        timestamp: new Date().toISOString(),
    });
});

// ─── Mount Microservice Routes ───────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/entitlements', entitlementRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/rag', ragRoutes);
app.use('/api/verify', verifyRoutes);

// ─── 404 Handler ─────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ error: true, message: `Route ${req.method} ${req.path} not found` });
});

// ─── Error Handler ───────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ────────────────────────────────────────────
app.listen(config.PORT, () => {
    console.log(`
  ╔══════════════════════════════════════════════╗
  ║         CivicShield API Server v2.0          ║
  ║──────────────────────────────────────────────║
  ║  Port:    ${String(config.PORT).padEnd(34)} ║
  ║  Env:     ${String(config.NODE_ENV).padEnd(34)} ║
  ║  CORS:    ${String(config.CORS_ORIGIN).padEnd(34)} ║
  ╚══════════════════════════════════════════════╝
  `);
});

module.exports = app;
