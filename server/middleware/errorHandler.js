function errorHandler(err, req, res, _next) {
    console.error('[CivicShield Error]', err.stack || err.message);
    const status = err.statusCode || 500;
    res.status(status).json({
        error: true,
        message: err.message || 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
}

module.exports = errorHandler;
