const jwt = require('jsonwebtoken');
const config = require('../config');
const authModel = require('../services/auth/model');

/**
 * JWT authentication middleware.
 * Attaches req.user if valid token present.
 */
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: true, message: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const payload = jwt.verify(token, config.JWT_SECRET);
        const user = authModel.findById(payload.userId);

        if (!user) {
            return res.status(401).json({ error: true, message: 'User not found' });
        }

        req.user = authModel.sanitize(user);
        next();
    } catch (err) {
        return res.status(401).json({ error: true, message: 'Invalid or expired token' });
    }
}

/**
 * Optional auth — attaches user if token present, but doesn't block.
 */
function optionalAuth(req, res, next) {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
            const token = authHeader.split(' ')[1];
            const payload = jwt.verify(token, config.JWT_SECRET);
            const user = authModel.findById(payload.userId);
            if (user) req.user = authModel.sanitize(user);
        } catch (err) {
            // Ignore invalid tokens for optional auth
        }
    }

    next();
}

/**
 * Role-based access control middleware.
 */
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: true, message: 'Authentication required' });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: true, message: 'Insufficient permissions' });
        }
        next();
    };
}

module.exports = { authMiddleware, optionalAuth, requireRole };
