const express = require('express');
const jwt = require('jsonwebtoken');
const config = require('../../config');
const authModel = require('./model');
const { authMiddleware } = require('../../middleware/auth');

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new citizen account.
 */
router.post('/register', (req, res) => {
    const { name, phone, aadhaarLast4, district, state, password } = req.body;

    if (!name || !phone || !aadhaarLast4 || !district || !password) {
        return res.status(400).json({
            error: true,
            message: 'name, phone, aadhaarLast4, district, and password are required',
        });
    }

    try {
        const user = authModel.register({ name, phone, aadhaarLast4, district, state, password });
        const token = jwt.sign({ userId: user.id, role: user.role }, config.JWT_SECRET, {
            expiresIn: config.JWT_EXPIRY,
        });

        res.status(201).json({
            success: true,
            data: {
                user: authModel.sanitize(user),
                token,
            },
        });
    } catch (err) {
        res.status(400).json({ error: true, message: err.message });
    }
});

/**
 * POST /api/auth/login
 * Login with phone + password.
 */
router.post('/login', (req, res) => {
    const { phone, password } = req.body;

    if (!phone || !password) {
        return res.status(400).json({ error: true, message: 'phone and password are required' });
    }

    const user = authModel.findByPhone(phone);
    if (!user || !authModel.verifyPassword(user, password)) {
        return res.status(401).json({ error: true, message: 'Invalid phone number or password' });
    }

    const token = jwt.sign({ userId: user.id, role: user.role }, config.JWT_SECRET, {
        expiresIn: config.JWT_EXPIRY,
    });

    res.json({
        success: true,
        data: {
            user: authModel.sanitize(user),
            token,
        },
    });
});

/**
 * GET /api/auth/me
 * Get current authenticated user.
 */
router.get('/me', authMiddleware, (req, res) => {
    res.json({ success: true, data: req.user });
});

module.exports = router;
