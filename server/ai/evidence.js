const { v4: uuidv4 } = require('uuid');
const { matchRules } = require('./nlp');
const complaintModel = require('../services/complaints/model');
const entitlementModel = require('../services/entitlements/model');

/**
 * Generate a structured evidence report from a cluster of complaints
 */
function generateEvidenceReport(cluster, complaints) {
    const clusterComplaints = complaints.filter(c => cluster.complaints.includes(c.id));
    if (clusterComplaints.length === 0) return null;

    const category = cluster.category;
    const district = cluster.district;

    // Collect all matched rules across cluster complaints
    const allMatchedRules = new Map();
    clusterComplaints.forEach(c => {
        const rules = matchRules(c.description, category);
        rules.forEach(r => {
            if (!allMatchedRules.has(r.id)) {
                allMatchedRules.set(r.id, { ...r, complaintIds: [] });
            }
            allMatchedRules.get(r.id).complaintIds.push(c.id);
        });
    });

    const violatedRules = Array.from(allMatchedRules.values()).map(r => ({
        ruleId: r.id,
        title: r.title,
        statute: r.statute,
        description: r.description,
        penalty: r.penalty,
        confidence: r.confidence,
        affectedComplaints: r.complaintIds.length,
    }));

    // Get entitlement info
    const entitlement = entitlementModel.getByCategory(category);

    // Calculate confidence score
    const avgConfidence = violatedRules.length > 0
        ? violatedRules.reduce((sum, r) => sum + r.confidence, 0) / violatedRules.length
        : 0;
    const sizeBonus = Math.min(clusterComplaints.length * 0.05, 0.2);
    const confidence = Math.min(avgConfidence + sizeBonus, 0.98);

    // Determine severity
    let severity = 'low';
    if (clusterComplaints.length >= 5 && violatedRules.length >= 2) severity = 'critical';
    else if (clusterComplaints.length >= 3) severity = 'high';
    else if (clusterComplaints.length >= 2) severity = 'medium';

    // Generate human-readable title
    const categoryLabels = {
        ration_card: 'Ration Distribution',
        pension: 'Pension Disbursement',
        housing: 'Housing Scheme',
        healthcare: 'Healthcare Access',
    };
    const title = `Systemic ${categoryLabels[category] || category} Issues in ${district}`;

    // Generate summary
    const summary = `${clusterComplaints.length} complaints received from ${district} district ` +
        `regarding ${categoryLabels[category] || category} issues. ` +
        `Analysis identified ${violatedRules.length} potential rule violation(s) ` +
        `across ${cluster.centroidKeywords.slice(0, 4).join(', ')} related issues.`;

    // Generate recommended actions
    const actions = [];
    if (violatedRules.length > 0) {
        actions.push(`Investigate ${violatedRules.length} potential legal/policy violations in ${district}.`);
        actions.push(`Conduct audit of ${categoryLabels[category]} delivery in ${district} district.`);
    }
    if (clusterComplaints.length >= 3) {
        actions.push(`Escalate to District Collector for immediate review.`);
    }
    if (entitlement) {
        actions.push(`Verify SLA compliance: delivery within ${entitlement.sla.deliveryDays} days, response within ${entitlement.sla.responseHours} hours.`);
    }
    actions.push(`Interview affected citizens and cross-verify with official disbursement records.`);

    // Generate detailed explanation
    const explanation = buildExplanation(clusterComplaints, violatedRules, category, district, entitlement);

    return {
        id: uuidv4(),
        title,
        summary,
        severity,
        category,
        district,
        complaintCount: clusterComplaints.length,
        evidenceIds: clusterComplaints.map(c => c.id),
        violatedRules,
        entitlement: entitlement ? {
            schemeName: entitlement.schemeName,
            entitlements: entitlement.entitlements,
            sla: entitlement.sla,
        } : null,
        recommendedActions: actions,
        explanation,
        confidenceScore: Math.round(confidence * 100) / 100,
        generatedAt: new Date().toISOString(),
    };
}

/**
 * Build an explainable AI explanation for why this evidence was generated
 */
function buildExplanation(complaints, rules, category, district, entitlement) {
    const parts = [];

    parts.push(`**Pattern Detection:** ${complaints.length} citizens from ${district} ` +
        `filed complaints about ${category.replace('_', ' ')} issues between ` +
        `${complaints[0]?.timestamp?.split('T')[0] || 'N/A'} and ` +
        `${complaints[complaints.length - 1]?.timestamp?.split('T')[0] || 'N/A'}.`);

    if (rules.length > 0) {
        parts.push(`**Rule Violations:** The complaints match ${rules.length} legal/policy rule(s):`);
        rules.forEach(r => {
            parts.push(`  • _${r.title}_ (${r.statute}) — Confidence: ${Math.round(r.confidence * 100)}%`);
        });
    }

    if (entitlement) {
        parts.push(`**Entitlement Gap:** Under ${entitlement.schemeName}, citizens are entitled to: ` +
            entitlement.entitlements.join('; ') + '.');
        parts.push(`**SLA Breach Risk:** Required response within ${entitlement.sla.responseHours}h, ` +
            `delivery within ${entitlement.sla.deliveryDays} days.`);
    }

    parts.push(`**Systemic Indicator:** The clustering of ${complaints.length} related complaints ` +
        `in a single district suggests a systemic failure rather than isolated incidents.`);

    return parts.join('\n\n');
}

module.exports = { generateEvidenceReport };
