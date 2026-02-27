const { v4: uuidv4 } = require('uuid');
const complaintModel = require('../complaints/model');
const { clusterComplaints } = require('../../ai/clustering');
const { generateEvidenceReport } = require('../../ai/evidence');
const { runRAGPipeline } = require('../../ai/rag');
const config = require('../../config');

// In-memory alerts store
let alerts = [];

const alertsEngine = {
    /**
     * Get all alerts
     */
    getAll(filters = {}) {
        let result = [...alerts];
        if (filters.severity) result = result.filter(a => a.severity === filters.severity);
        if (filters.status) result = result.filter(a => a.status === filters.status);
        if (filters.category) result = result.filter(a => a.category === filters.category);
        return result.sort((a, b) => new Date(b.generatedAt) - new Date(a.generatedAt));
    },

    /**
     * Get alert by ID
     */
    getById(id) {
        return alerts.find(a => a.id === id) || null;
    },

    /**
     * Generate alerts using the RAG pipeline.
     * Clusters complaints, then runs RAG analysis on each cluster
     * that exceeds the threshold to produce grounded, evidence-backed alerts.
     */
    generate() {
        // Clear old alerts so all data (incl. Karnataka) gets fresh analysis
        alerts = [];

        const complaints = complaintModel.getAll();
        const clusters = clusterComplaints(complaints);
        const threshold = config.ALERT_THRESHOLD;

        const newAlerts = [];

        clusters.forEach(cluster => {
            // Only generate alerts for clusters meeting the threshold
            if (cluster.size >= threshold) {
                // Check if we already have an active alert for this category + district
                const existing = alerts.find(
                    a => a.category === cluster.category &&
                        a.district === cluster.district &&
                        a.status === 'active'
                );

                if (!existing) {
                    // Use the most recent complaint as representative for RAG input
                    const clusterComps = complaints.filter(
                        c => cluster.complaints.includes(c.id)
                    );
                    const representative = clusterComps.sort(
                        (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
                    )[0];

                    // ── Run RAG pipeline for grounded analysis ──
                    let ragAnalysis = null;
                    try {
                        ragAnalysis = runRAGPipeline({
                            description: representative.description,
                            category: cluster.category,
                            district: cluster.district,
                            timestamp: representative.timestamp,
                        });
                    } catch (err) {
                        console.error('[RAG Error]', err.message);
                    }

                    // Also generate the legacy evidence report
                    const evidence = generateEvidenceReport(cluster, complaints);

                    if (evidence) {
                        const alert = {
                            id: evidence.id,
                            severity: ragAnalysis?.severity || evidence.severity,
                            title: evidence.title,
                            summary: evidence.summary,
                            category: evidence.category,
                            district: evidence.district,
                            complaintCount: evidence.complaintCount,
                            evidenceIds: evidence.evidenceIds,
                            violatedRules: evidence.violatedRules,
                            entitlement: evidence.entitlement,
                            recommendedActions: evidence.recommendedActions,
                            explanation: evidence.explanation,
                            confidenceScore: ragAnalysis?.confidenceScore || evidence.confidenceScore,
                            status: 'active',
                            generatedAt: evidence.generatedAt,
                            // ── RAG Enhancement ──
                            ragAnalysis: ragAnalysis
                                ? {
                                    violationDetected: ragAnalysis.violationDetected,
                                    severity: ragAnalysis.severity,
                                    explanation: ragAnalysis.explanation,
                                    evidenceSummary: ragAnalysis.evidenceSummary,
                                    confidenceScore: ragAnalysis.confidenceScore,
                                    isSystemic: ragAnalysis.isSystemic,
                                    matchedRuleCount: ragAnalysis.matchedRules?.length || 0,
                                    retrievalTrace: ragAnalysis.retrievalTrace,
                                }
                                : null,
                        };
                        alerts.unshift(alert);
                        newAlerts.push(alert);
                    }
                }
            }
        });

        return {
            generated: newAlerts.length,
            totalActive: alerts.filter(a => a.status === 'active').length,
            alerts: newAlerts,
        };
    },

    /**
     * Update alert status
     */
    updateStatus(id, status) {
        const alert = alerts.find(a => a.id === id);
        if (!alert) return null;
        alert.status = status;
        return alert;
    },
};

module.exports = alertsEngine;
