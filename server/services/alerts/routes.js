const express = require('express');
const router = express.Router();
const alertsEngine = require('./engine');

// GET /api/alerts — List all alerts
router.get('/', (req, res) => {
    const { severity, status, category } = req.query;
    const alerts = alertsEngine.getAll({ severity, status, category });
    res.json({ success: true, count: alerts.length, data: alerts });
});

// POST /api/alerts/generate — Trigger alert generation
router.post('/generate', (req, res) => {
    const result = alertsEngine.generate();
    res.json({ success: true, data: result });
});

// GET /api/alerts/:id — Get single alert with full evidence
router.get('/:id', (req, res) => {
    const alert = alertsEngine.getById(req.params.id);
    if (!alert) return res.status(404).json({ error: true, message: 'Alert not found' });
    res.json({ success: true, data: alert });
});

// PATCH /api/alerts/:id/status — Update alert status
router.patch('/:id/status', (req, res) => {
    const { status } = req.body;
    const valid = ['active', 'acknowledged', 'resolved'];
    if (!valid.includes(status)) {
        return res.status(400).json({ error: true, message: `status must be one of: ${valid.join(', ')}` });
    }
    const alert = alertsEngine.updateStatus(req.params.id, status);
    if (!alert) return res.status(404).json({ error: true, message: 'Alert not found' });
    res.json({ success: true, data: alert });
});

module.exports = router;
