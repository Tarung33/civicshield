const express = require('express');
const router = express.Router();
const entitlementModel = require('./model');

// GET /api/entitlements — List all entitlements
router.get('/', (req, res) => {
    const entitlements = entitlementModel.getAll();
    res.json({ success: true, count: entitlements.length, data: entitlements });
});

// GET /api/entitlements/rules — List all legal rules
router.get('/rules', (req, res) => {
    const { category } = req.query;
    const rules = entitlementModel.getLegalRules(category);
    res.json({ success: true, count: rules.length, data: rules });
});

// GET /api/entitlements/:category — Get entitlement by category
router.get('/:category', (req, res) => {
    const entitlement = entitlementModel.getByCategory(req.params.category);
    if (!entitlement) return res.status(404).json({ error: true, message: 'Entitlement category not found' });
    res.json({ success: true, data: entitlement });
});

// POST /api/entitlements/:category/check — Check compliance
router.post('/:category/check', (req, res) => {
    const { description } = req.body;
    if (!description) {
        return res.status(400).json({ error: true, message: 'description is required' });
    }
    const result = entitlementModel.checkCompliance(req.params.category, description);
    res.json({ success: true, data: result });
});

module.exports = router;
