const express = require('express');
const { analyzeComplaint } = require('../../ai/scamDetector');
const complaintModel = require('../complaints/model');

const router = express.Router();

/**
 * POST /api/verify/:complaintId
 * Run scam/legitimacy analysis on a complaint.
 */
router.post('/:complaintId', (req, res) => {
    const { complaintId } = req.params;
    const complaints = complaintModel.getAll();
    const complaint = complaints.find(c => c.id === complaintId);

    if (!complaint) {
        return res.status(404).json({ error: true, message: 'Complaint not found' });
    }

    const result = analyzeComplaint(complaint, complaints);

    // Store result on complaint
    complaint.verification = result;

    res.json({ success: true, data: result });
});

/**
 * GET /api/verify/:complaintId
 * Get verification result for a complaint.
 */
router.get('/:complaintId', (req, res) => {
    const { complaintId } = req.params;
    const complaints = complaintModel.getAll();
    const complaint = complaints.find(c => c.id === complaintId);

    if (!complaint) {
        return res.status(404).json({ error: true, message: 'Complaint not found' });
    }

    if (!complaint.verification) {
        return res.json({ success: true, data: null, message: 'Not yet verified' });
    }

    res.json({ success: true, data: complaint.verification });
});

/**
 * POST /api/verify/batch/all
 * Verify all complaints at once.
 */
router.post('/batch/all', (req, res) => {
    const complaints = complaintModel.getAll();
    const results = complaints.map(c => {
        const result = analyzeComplaint(c, complaints);
        c.verification = result;
        return { complaintId: c.id, ...result };
    });

    res.json({ success: true, data: results });
});

module.exports = router;
