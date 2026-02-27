const express = require('express');
const router = express.Router();
const analyticsEngine = require('./engine');

// GET /api/analytics/summary — Overall system summary
router.get('/summary', (req, res) => {
    const summary = analyticsEngine.getSummary();
    res.json({ success: true, data: summary });
});

// GET /api/analytics/clusters — Complaint clusters
router.get('/clusters', (req, res) => {
    const clusters = analyticsEngine.getClusters();
    res.json({ success: true, count: clusters.length, data: clusters });
});

// GET /api/analytics/correlations — Correlation analysis
router.get('/correlations', (req, res) => {
    const correlations = analyticsEngine.getCorrelations();
    res.json({ success: true, data: correlations });
});

module.exports = router;
