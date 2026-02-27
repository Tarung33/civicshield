module.exports = {
    PORT: process.env.PORT || 5000,
    NODE_ENV: process.env.NODE_ENV || 'development',
    CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
    ALERT_THRESHOLD: parseInt(process.env.ALERT_THRESHOLD, 10) || 3,
    CLUSTER_SIMILARITY_THRESHOLD: parseFloat(process.env.CLUSTER_SIMILARITY_THRESHOLD) || 0.05,
    JWT_SECRET: process.env.JWT_SECRET || 'civicshield-secret-key-change-in-production',
    JWT_EXPIRY: process.env.JWT_EXPIRY || '7d',
    UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads',
};
