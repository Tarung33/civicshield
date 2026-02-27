const express = require('express');
const router = express.Router();
const {
    runRAGPipeline,
    runBatchRAG,
    retrieveLegalContext,
    retrieveEntitlementContext,
    retrieveComplaintContext,
} = require('../../ai/rag');

/**
 * POST /api/rag/analyze
 * Run RAG pipeline on a single complaint input.
 *
 * Body: { description: string, category: string, district: string, timestamp?: string }
 * Returns: Strict RAG output JSON
 */
router.post('/analyze', (req, res) => {
    const { description, category, district, timestamp } = req.body;

    if (!description || !category || !district) {
        return res.status(400).json({
            error: true,
            message: 'description, category, and district are required',
        });
    }

    try {
        const result = runRAGPipeline({ description, category, district, timestamp });
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ error: true, message: err.message });
    }
});

/**
 * POST /api/rag/batch
 * Run RAG pipeline across all existing complaints (grouped by category+district).
 * Used by dashboards and system-wide analysis.
 */
router.post('/batch', (req, res) => {
    try {
        const result = runBatchRAG();
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ error: true, message: err.message });
    }
});

/**
 * POST /api/rag/retrieve/legal
 * Standalone legal context retrieval (for debugging / transparency).
 *
 * Body: { description: string, category: string }
 */
router.post('/retrieve/legal', (req, res) => {
    const { description, category } = req.body;
    if (!description || !category) {
        return res.status(400).json({ error: true, message: 'description and category are required' });
    }
    const result = retrieveLegalContext(description, category);
    res.json({ success: true, data: result });
});

/**
 * POST /api/rag/retrieve/entitlement
 * Standalone entitlement context retrieval.
 *
 * Body: { category: string }
 */
router.post('/retrieve/entitlement', (req, res) => {
    const { category } = req.body;
    if (!category) {
        return res.status(400).json({ error: true, message: 'category is required' });
    }
    const result = retrieveEntitlementContext(category);
    res.json({ success: true, data: result });
});

/**
 * POST /api/rag/retrieve/complaints
 * Standalone complaint context retrieval.
 *
 * Body: { description: string, category: string, district: string, timeWindowDays?: number }
 */
router.post('/retrieve/complaints', (req, res) => {
    const { description, category, district, timeWindowDays } = req.body;
    if (!description || !category || !district) {
        return res.status(400).json({ error: true, message: 'description, category, and district are required' });
    }
    const result = retrieveComplaintContext(description, category, district, timeWindowDays || 90);
    res.json({ success: true, data: result });
});

module.exports = router;
