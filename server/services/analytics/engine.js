const complaintModel = require('../complaints/model');
const { clusterComplaints } = require('../../ai/clustering');
const { matchRules } = require('../../ai/nlp');
const entitlementModel = require('../entitlements/model');

const analyticsEngine = {
    /**
     * Get overall system summary
     */
    getSummary() {
        const stats = complaintModel.getStats();
        const complaints = complaintModel.getAll();
        const clusters = clusterComplaints(complaints);

        const systemicClusters = clusters.filter(c => c.size >= 3);
        const resolvedPct = stats.total > 0
            ? Math.round(((stats.byStatus.resolved || 0) / stats.total) * 100)
            : 0;

        // Calculate average response time (mock)
        const avgResponseDays = 4.2;

        return {
            totalComplaints: stats.total,
            activeComplaints: stats.total - (stats.byStatus.resolved || 0),
            resolvedPercentage: resolvedPct,
            avgResponseDays,
            totalClusters: clusters.length,
            systemicClusters: systemicClusters.length,
            byCategory: stats.byCategory,
            byDistrict: stats.byDistrict,
            byStatus: stats.byStatus,
            byState: stats.byState || {},
        };
    },

    /**
     * Get complaint clusters
     */
    getClusters() {
        const complaints = complaintModel.getAll();
        const clusters = clusterComplaints(complaints);

        // Update complaint records with cluster IDs
        clusters.forEach(cluster => {
            cluster.complaints.forEach(cId => {
                complaintModel.updateCluster(cId, cluster.clusterId);
            });
        });

        return clusters;
    },

    /**
     * Get correlations between complaints, rules, and entitlements
     */
    getCorrelations() {
        const complaints = complaintModel.getAll();
        const correlations = [];

        // Group by category
        const categories = [...new Set(complaints.map(c => c.category))];

        categories.forEach(category => {
            const catComplaints = complaints.filter(c => c.category === category);
            const entitlement = entitlementModel.getByCategory(category);
            const rules = entitlementModel.getLegalRules(category);

            // Find which rules are being violated
            const ruleViolations = {};
            catComplaints.forEach(c => {
                const matched = matchRules(c.description, category);
                matched.forEach(r => {
                    if (!ruleViolations[r.id]) {
                        ruleViolations[r.id] = { rule: r, complaints: [] };
                    }
                    ruleViolations[r.id].complaints.push(c.id);
                });
            });

            correlations.push({
                category,
                totalComplaints: catComplaints.length,
                entitlement: entitlement ? entitlement.schemeName : 'Unknown',
                rulesChecked: rules.length,
                violations: Object.values(ruleViolations).map(v => ({
                    ruleId: v.rule.id,
                    ruleTitle: v.rule.title,
                    statute: v.rule.statute,
                    affectedComplaints: v.complaints.length,
                    confidence: v.rule.confidence,
                })),
            });
        });

        return correlations;
    },
};

module.exports = analyticsEngine;
