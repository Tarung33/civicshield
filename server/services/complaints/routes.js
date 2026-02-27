const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const complaintModel = require('./model');
const nlp = require('../../ai/nlp');
const { analyzeDocument } = require('../../ai/docAnalyzer');
const { analyzeComplaint } = require('../../ai/scamDetector');
const config = require('../../config');

// ─── Multer upload config ────────────────────────────────────
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.resolve(config.UPLOAD_DIR);
        const fs = require('fs');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e6);
        cb(null, uniqueSuffix + '-' + file.originalname);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
    fileFilter: (req, file, cb) => {
        const allowed = ['.pdf', '.doc', '.docx', '.txt', '.jpg', '.jpeg', '.png', '.webp', '.gif'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowed.includes(ext)) cb(null, true);
        else cb(new Error('File type not allowed. Allowed: pdf, doc, docx, txt, jpg, png, webp, gif'));
    },
});

// GET /api/complaints — List all complaints (with optional filters)
router.get('/', (req, res) => {
    const { category, district, status, userId, state } = req.query;
    const complaints = complaintModel.getAll({ category, district, status, userId, state });
    res.json({ success: true, count: complaints.length, data: complaints });
});

// GET /api/complaints/stats — Get complaint statistics
router.get('/stats', (req, res) => {
    const stats = complaintModel.getStats();
    res.json({ success: true, data: stats });
});

// GET /api/complaints/timeline — Get complaint timeline
router.get('/timeline', (req, res) => {
    const timeline = complaintModel.getTimeline();
    res.json({ success: true, data: timeline });
});

// GET /api/complaints/:id — Get single complaint
router.get('/:id', (req, res) => {
    const complaint = complaintModel.getById(req.params.id);
    if (!complaint) return res.status(404).json({ error: true, message: 'Complaint not found' });
    res.json({ success: true, data: complaint });
});

// POST /api/complaints — Submit new complaint
router.post('/', (req, res) => {
    const { category, description, district, state } = req.body;
    if (!category || !description || !district) {
        return res.status(400).json({ error: true, message: 'category, description, and district are required' });
    }

    // Get userId from auth if available
    const userId = req.user?.id || null;
    const complaint = complaintModel.create({ category, description, district, state, userId });

    // Auto-match legal rules via NLP
    const matchedRules = nlp.matchRules(description, category);
    complaintModel.updateMatchedRules(complaint.id, matchedRules.map(r => r.id));
    complaint.matchedRules = matchedRules.map(r => r.id);

    // Auto-detect category if "other"
    if (category === 'other') {
        const detected = nlp.detectCategory(description);
        if (detected) complaint.category = detected;
    }

    // Auto-verify complaint
    const allComplaints = complaintModel.getAll();
    complaint.verification = analyzeComplaint(complaint, allComplaints);

    res.status(201).json({ success: true, data: complaint, matchedRules });
});

// POST /api/complaints/:id/upload — Upload documents for a complaint
router.post('/:id/upload', upload.array('documents', 5), (req, res) => {
    const complaint = complaintModel.getById(req.params.id);
    if (!complaint) return res.status(404).json({ error: true, message: 'Complaint not found' });

    if (!req.files || req.files.length === 0) {
        return res.status(400).json({ error: true, message: 'No files uploaded' });
    }

    // Initialize documents array
    if (!complaint.documents) complaint.documents = [];

    const analyses = req.files.map(file => {
        const analysis = analyzeDocument(file, complaint.category);
        const doc = {
            id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            fileName: file.originalname,
            storedName: file.filename,
            size: file.size,
            mimetype: file.mimetype,
            uploadedAt: new Date().toISOString(),
            analysis,
        };
        complaint.documents.push(doc);
        return doc;
    });

    res.json({ success: true, data: { complaintId: complaint.id, uploaded: analyses } });
});

// GET /api/complaints/:id/documents — Get documents for a complaint
router.get('/:id/documents', (req, res) => {
    const complaint = complaintModel.getById(req.params.id);
    if (!complaint) return res.status(404).json({ error: true, message: 'Complaint not found' });
    res.json({ success: true, data: complaint.documents || [] });
});

// PATCH /api/complaints/:id/status — Update complaint status
router.patch('/:id/status', (req, res) => {
    const { status } = req.body;
    const valid = ['submitted', 'investigating', 'resolved', 'escalated'];
    if (!valid.includes(status)) {
        return res.status(400).json({ error: true, message: `status must be one of: ${valid.join(', ')}` });
    }
    const complaint = complaintModel.updateStatus(req.params.id, status);
    if (!complaint) return res.status(404).json({ error: true, message: 'Complaint not found' });
    res.json({ success: true, data: complaint });
});

module.exports = router;

