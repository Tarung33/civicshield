/**
 * ═══════════════════════════════════════════════════════════
 *  CivicShield RAG Engine — Retrieval-Augmented Generation
 * ═══════════════════════════════════════════════════════════
 *
 *  Pipeline: RETRIEVE → VALIDATE → GENERATE
 *
 *  Retrieval sources:
 *    1. Legal rules (keyword + semantic matching)
 *    2. Welfare entitlement data (category lookup)
 *    3. Past complaints (TF-IDF + cosine similarity)
 *
 *  Generation constraints:
 *    - NEVER generate conclusions without retrieved proof
 *    - Every explanation must cite retrieved rules and data
 *    - No hallucination, no assumptions
 *    - Prefer precision over verbosity
 *
 *  Consumers: Analytics service, Alerts service, Evidence generation
 */

const { v4: uuidv4 } = require('uuid');
const { tokenize, extractKeywords, matchRules } = require('./nlp');
const { buildTFIDF, cosineSimilarity } = require('./clustering');
const complaintModel = require('../services/complaints/model');
const entitlementModel = require('../services/entitlements/model');
const config = require('../config');

// ───────────────────────────────────────────────
// STEP 1: Retrieve Legal Context
// ───────────────────────────────────────────────

/**
 * Retrieve legal rules relevant to a complaint using keyword + semantic matching.
 * Returns enriched rule objects with match metadata.
 *
 * @param {string} description — complaint free text
 * @param {string} category — complaint category
 * @returns {{ rules: Array, retrievalMeta: object }}
 */
function retrieveLegalContext(description, category) {
    const startTime = Date.now();

    // Primary: keyword-based rule matching (category-scoped)
    const categoryRules = matchRules(description, category);

    // Secondary: cross-category matching for missed rules
    const crossCategoryRules = matchRules(description, null)
        .filter(r => r.category !== category)
        .filter(r => r.confidence >= 0.6); // Only high-confidence cross-matches

    // Deduplicate by rule ID
    const ruleMap = new Map();
    categoryRules.forEach(r => ruleMap.set(r.id, { ...r, matchType: 'primary' }));
    crossCategoryRules.forEach(r => {
        if (!ruleMap.has(r.id)) {
            ruleMap.set(r.id, { ...r, matchType: 'cross-category' });
        }
    });

    const rules = Array.from(ruleMap.values())
        .sort((a, b) => b.confidence - a.confidence);

    return {
        rules,
        retrievalMeta: {
            source: 'legal_rules_knowledge_base',
            primaryMatches: categoryRules.length,
            crossCategoryMatches: crossCategoryRules.length,
            totalRetrieved: rules.length,
            retrievalTimeMs: Date.now() - startTime,
        },
    };
}

// ───────────────────────────────────────────────
// STEP 2: Retrieve Entitlement Context
// ───────────────────────────────────────────────

/**
 * Fetch entitlement rules linked to the complaint category.
 * Includes delivery timelines, eligibility, and SLA requirements.
 *
 * @param {string} category — complaint category
 * @returns {{ entitlement: object|null, complianceRules: Array, retrievalMeta: object }}
 */
function retrieveEntitlementContext(category) {
    const startTime = Date.now();

    const entitlement = entitlementModel.getByCategory(category);
    const legalRules = entitlementModel.getLegalRules(category);

    return {
        entitlement: entitlement
            ? {
                id: entitlement.id,
                schemeName: entitlement.schemeName,
                description: entitlement.description,
                entitlements: entitlement.entitlements,
                eligibility: entitlement.eligibility,
                sla: entitlement.sla,
                coverageDistricts: entitlement.coverageDistricts,
            }
            : null,
        complianceRules: legalRules.map(r => ({
            ruleId: r.id,
            title: r.title,
            description: r.description,
            statute: r.statute,
            obligation: r.obligation,
            penalty: r.penalty,
        })),
        retrievalMeta: {
            source: 'entitlements_knowledge_base',
            entitlementFound: !!entitlement,
            complianceRulesCount: legalRules.length,
            retrievalTimeMs: Date.now() - startTime,
        },
    };
}

// ───────────────────────────────────────────────
// STEP 3: Retrieve Complaint Context
// ───────────────────────────────────────────────

/**
 * Find semantically similar past complaints.
 * Groups by category and district, counts occurrences within a time window.
 *
 * @param {string} description — new complaint text
 * @param {string} category — complaint category
 * @param {string} district — complaint district
 * @param {number} timeWindowDays — lookback window in days (default 90)
 * @returns {{ similarComplaints: Array, clusterStats: object, retrievalMeta: object }}
 */
function retrieveComplaintContext(description, category, district, timeWindowDays = 90) {
    const startTime = Date.now();

    const allComplaints = complaintModel.getAll();

    // Filter to time window
    const windowStart = new Date();
    windowStart.setDate(windowStart.getDate() - timeWindowDays);
    const recentComplaints = allComplaints.filter(
        c => new Date(c.timestamp) >= windowStart
    );

    // Filter to same category + district for primary matches
    const sameGroup = recentComplaints.filter(
        c => c.category === category && c.district === district
    );

    // Filter to same category (any district) for broader pattern
    const sameCategory = recentComplaints.filter(
        c => c.category === category
    );

    // Build TF-IDF across same-category complaints + the new description
    const docsForTFIDF = [
        { id: '__NEW__', description },
        ...sameCategory.map(c => ({ id: c.id, description: c.description })),
    ];

    const tfidf = buildTFIDF(docsForTFIDF);
    const newVector = tfidf.find(t => t.id === '__NEW__')?.vector || {};

    // Compute similarity scores for each existing complaint
    const similarities = tfidf
        .filter(t => t.id !== '__NEW__')
        .map(t => ({
            complaintId: t.id,
            similarity: cosineSimilarity(newVector, t.vector),
        }))
        .filter(s => s.similarity > 0.01) // Only non-trivial matches
        .sort((a, b) => b.similarity - a.similarity);

    // Build similar complaints list with metadata
    const similarComplaints = similarities.slice(0, 20).map(s => {
        const original = allComplaints.find(c => c.id === s.complaintId);
        return {
            id: s.complaintId,
            category: original?.category,
            district: original?.district,
            description: original?.description,
            status: original?.status,
            timestamp: original?.timestamp,
            similarityScore: Math.round(s.similarity * 1000) / 1000,
            sameDistrict: original?.district === district,
        };
    });

    // Cluster statistics
    const districtCounts = {};
    sameCategory.forEach(c => {
        districtCounts[c.district] = (districtCounts[c.district] || 0) + 1;
    });

    return {
        similarComplaints,
        clusterStats: {
            sameGroupCount: sameGroup.length,       // same category + district
            sameCategoryCount: sameCategory.length,  // same category, any district
            totalRecentCount: recentComplaints.length,
            districtBreakdown: districtCounts,
            timeWindowDays,
        },
        retrievalMeta: {
            source: 'complaints_knowledge_base',
            documentsSearched: sameCategory.length,
            similarFound: similarComplaints.length,
            highSimilarity: similarities.filter(s => s.similarity > 0.3).length,
            retrievalTimeMs: Date.now() - startTime,
        },
    };
}

// ───────────────────────────────────────────────
// GENERATION: Grounded Analysis
// ───────────────────────────────────────────────

/**
 * Using ONLY retrieved context, determine violations, severity, and generate evidence.
 * This function NEVER generates conclusions without retrieved proof.
 *
 * @param {object} legalCtx — output from retrieveLegalContext
 * @param {object} entitlementCtx — output from retrieveEntitlementContext
 * @param {object} complaintCtx — output from retrieveComplaintContext
 * @param {object} input — the original complaint input { description, category, district, timestamp }
 * @returns {object} — strict RAG output JSON
 */
function generateGroundedAnalysis(legalCtx, entitlementCtx, complaintCtx, input) {
    const { rules } = legalCtx;
    const { entitlement, complianceRules } = entitlementCtx;
    const { similarComplaints, clusterStats } = complaintCtx;

    // ── RULE 1: If no relevant rules retrieved → violationDetected = false ──
    if (rules.length === 0) {
        return {
            violationDetected: false,
            category: input.category,
            district: input.district,
            matchedRules: [],
            complaintCount: clusterStats.sameGroupCount + 1,
            timeWindowDays: clusterStats.timeWindowDays,
            severity: 'low',
            explanation: 'No matching legal or policy rules were retrieved for this complaint. ' +
                'The complaint has been logged but no violation can be substantiated without rule matches. ' +
                `Searched ${complianceRules.length} compliance rules for category "${input.category}".`,
            evidenceSummary: 'Insufficient evidence to determine a violation. ' +
                'Complaint recorded for future pattern analysis.',
            confidenceScore: 0.1,
            retrievalTrace: buildRetrievalTrace(legalCtx, entitlementCtx, complaintCtx),
        };
    }

    // ── Determine violation based on retrieved evidence ──
    const matchedRules = rules.map(r => ({
        ruleId: r.id,
        title: r.title,
        description: r.description,
        statute: r.statute,
        obligation: r.obligation || '',
        penalty: r.penalty || '',
        confidence: r.confidence,
        matchedKeywords: r.matchedKeywords,
        matchType: r.matchType,
    }));

    const violationDetected = matchedRules.length > 0;

    // ── Complaint volume analysis ──
    const sameGroupCount = clusterStats.sameGroupCount + 1; // +1 for the new complaint
    const alertThreshold = config.ALERT_THRESHOLD;
    const isSystemic = sameGroupCount >= alertThreshold;

    // ── Severity calculation (grounded in data) ──
    const severity = calculateSeverity(matchedRules, sameGroupCount, entitlement);

    // ── Generate explanation citing ONLY retrieved data ──
    const explanation = buildGroundedExplanation(
        matchedRules, entitlement, clusterStats, similarComplaints, input, isSystemic
    );

    // ── Generate legally defensible evidence summary ──
    const evidenceSummary = buildEvidenceSummary(
        matchedRules, entitlement, clusterStats, input, isSystemic
    );

    // ── Confidence score based on retrieval quality ──
    const confidenceScore = calculateConfidence(matchedRules, sameGroupCount, similarComplaints);

    return {
        violationDetected,
        category: input.category,
        district: input.district,
        matchedRules,
        complaintCount: sameGroupCount,
        timeWindowDays: clusterStats.timeWindowDays,
        severity,
        explanation,
        evidenceSummary,
        confidenceScore,
        isSystemic,
        entitlementContext: entitlement
            ? {
                schemeName: entitlement.schemeName,
                entitlements: entitlement.entitlements,
                sla: entitlement.sla,
            }
            : null,
        similarComplaintIds: similarComplaints
            .filter(c => c.sameDistrict)
            .slice(0, 10)
            .map(c => c.id),
        retrievalTrace: buildRetrievalTrace(legalCtx, entitlementCtx, complaintCtx),
    };
}

// ───────────────────────────────────────────────
// Helper: Severity Calculation
// ───────────────────────────────────────────────

function calculateSeverity(matchedRules, complaintCount, entitlement) {
    let score = 0;

    // Factor 1: Rule match strength
    const avgConfidence = matchedRules.reduce((s, r) => s + r.confidence, 0) / matchedRules.length;
    score += avgConfidence * 30; // max 30 points

    // Factor 2: Volume of complaints
    if (complaintCount >= 5) score += 30;
    else if (complaintCount >= 3) score += 20;
    else if (complaintCount >= 2) score += 10;

    // Factor 3: Number of distinct rules violated
    score += Math.min(matchedRules.length * 8, 20); // max 20 points

    // Factor 4: SLA criticality
    if (entitlement?.sla) {
        if (entitlement.sla.deliveryDays <= 1) score += 10; // urgent SLA
        else if (entitlement.sla.deliveryDays <= 7) score += 7;
        else score += 3;
    }

    // Factor 5: Penalties defined
    const rulesWithPenalties = matchedRules.filter(r => r.penalty && r.penalty.length > 0);
    score += Math.min(rulesWithPenalties.length * 5, 10); // max 10 points

    // Map score to severity (0-100)
    if (score >= 70) return 'critical';
    if (score >= 50) return 'high';
    if (score >= 30) return 'medium';
    return 'low';
}

// ───────────────────────────────────────────────
// Helper: Grounded Explanation
// ───────────────────────────────────────────────

function buildGroundedExplanation(matchedRules, entitlement, stats, similar, input, isSystemic) {
    const parts = [];

    // 1. Retrieval summary
    parts.push(
        `[RETRIEVAL] Analyzed complaint in category "${input.category}" from "${input.district}" district. ` +
        `Retrieved ${matchedRules.length} matching legal/policy rule(s) from the knowledge base.`
    );

    // 2. Rule citations
    if (matchedRules.length > 0) {
        parts.push(`[RULE VIOLATIONS]`);
        matchedRules.forEach((r, i) => {
            parts.push(
                `  ${i + 1}. ${r.title} (${r.statute})` +
                ` — Match confidence: ${Math.round(r.confidence * 100)}%` +
                ` — Matched keywords: [${r.matchedKeywords.join(', ')}]`
            );
            if (r.obligation) parts.push(`     Obligation: ${r.obligation}`);
            if (r.penalty) parts.push(`     Penalty: ${r.penalty}`);
        });
    }

    // 3. Entitlement gap (only if retrieved)
    if (entitlement) {
        parts.push(
            `[ENTITLEMENT GAP] Under "${entitlement.schemeName}", citizens are entitled to:` +
            ` ${entitlement.entitlements.join('; ')}.` +
            ` SLA requires delivery within ${entitlement.sla.deliveryDays} day(s),` +
            ` response within ${entitlement.sla.responseHours} hour(s).`
        );
    }

    // 4. Pattern analysis (grounded in complaint data)
    parts.push(
        `[PATTERN ANALYSIS] Found ${stats.sameGroupCount} prior complaint(s) with same category+district` +
        ` within ${stats.timeWindowDays}-day window.` +
        ` Total in category across all districts: ${stats.sameCategoryCount}.`
    );

    if (isSystemic) {
        parts.push(
            `[SYSTEMIC ALERT] Complaint volume (${stats.sameGroupCount + 1}) exceeds threshold (${config.ALERT_THRESHOLD}).` +
            ` This qualifies as a systemic issue requiring investigation.`
        );
    }

    // 5. Similar complaints (grounded)
    const sameDistrictSimilar = similar.filter(c => c.sameDistrict);
    if (sameDistrictSimilar.length > 0) {
        parts.push(
            `[SIMILAR COMPLAINTS] ${sameDistrictSimilar.length} semantically similar complaint(s) found` +
            ` in same district. Top similarity score: ${sameDistrictSimilar[0]?.similarityScore || 'N/A'}.`
        );
    }

    return parts.join('\n');
}

// ───────────────────────────────────────────────
// Helper: Evidence Summary
// ───────────────────────────────────────────────

function buildEvidenceSummary(matchedRules, entitlement, stats, input, isSystemic) {
    const parts = [];

    parts.push(
        `Evidence Report: ${input.category.replace('_', ' ')} complaints in ${input.district} district.`
    );

    if (matchedRules.length > 0) {
        const ruleNames = matchedRules.map(r => `"${r.title}" (${r.statute})`).join('; ');
        parts.push(`Potential violation(s) of: ${ruleNames}.`);
    }

    parts.push(
        `${stats.sameGroupCount + 1} complaint(s) recorded in ${stats.timeWindowDays}-day window.`
    );

    if (entitlement) {
        parts.push(
            `Applicable scheme: ${entitlement.schemeName} with ${entitlement.sla.deliveryDays}-day delivery SLA.`
        );
    }

    if (isSystemic) {
        parts.push(
            `Classification: SYSTEMIC ISSUE — volume exceeds alert threshold of ${config.ALERT_THRESHOLD}.`
        );
    } else {
        parts.push(
            `Classification: ISOLATED INCIDENT — volume below systemic threshold.`
        );
    }

    return parts.join(' ');
}

// ───────────────────────────────────────────────
// Helper: Confidence Calculation
// ───────────────────────────────────────────────

function calculateConfidence(matchedRules, complaintCount, similarComplaints) {
    let confidence = 0;

    // Rule match confidence (weighted average)
    if (matchedRules.length > 0) {
        const avgRuleConf = matchedRules.reduce((s, r) => s + r.confidence, 0) / matchedRules.length;
        confidence += avgRuleConf * 0.4; // 40% weight
    }

    // Volume confidence
    const volumeFactor = Math.min(complaintCount / 10, 1);
    confidence += volumeFactor * 0.25; // 25% weight

    // Similarity confidence (how many similar complaints were found)
    const highSimilar = similarComplaints.filter(c => c.similarityScore > 0.3).length;
    const similarFactor = Math.min(highSimilar / 5, 1);
    confidence += similarFactor * 0.2; // 20% weight

    // Rule diversity (more rules matched = higher confidence)
    const diversityFactor = Math.min(matchedRules.length / 3, 1);
    confidence += diversityFactor * 0.15; // 15% weight

    return Math.round(Math.min(confidence, 0.98) * 100) / 100;
}

// ───────────────────────────────────────────────
// Helper: Retrieval Trace (for auditability)
// ───────────────────────────────────────────────

function buildRetrievalTrace(legalCtx, entitlementCtx, complaintCtx) {
    return {
        legal: legalCtx.retrievalMeta,
        entitlement: entitlementCtx.retrievalMeta,
        complaints: complaintCtx.retrievalMeta,
        totalRetrievalTimeMs:
            legalCtx.retrievalMeta.retrievalTimeMs +
            entitlementCtx.retrievalMeta.retrievalTimeMs +
            complaintCtx.retrievalMeta.retrievalTimeMs,
    };
}

// ───────────────────────────────────────────────
// PUBLIC API: Run full RAG pipeline
// ───────────────────────────────────────────────

/**
 * Execute the full RAG pipeline for a complaint.
 *
 * @param {object} input — { description: string, category: string, district: string, timestamp?: string }
 * @returns {object} — strict RAG output JSON conforming to the output schema
 */
function runRAGPipeline(input) {
    const { description, category, district } = input;

    if (!description || !category || !district) {
        throw new Error('RAG pipeline requires description, category, and district');
    }

    // ── STEP 1: Retrieve Legal Context ──
    const legalCtx = retrieveLegalContext(description, category);

    // ── STEP 2: Retrieve Entitlement Context ──
    const entitlementCtx = retrieveEntitlementContext(category);

    // ── STEP 3: Retrieve Complaint Context ──
    const complaintCtx = retrieveComplaintContext(description, category, district);

    // ── GENERATE: Grounded analysis using ONLY retrieved context ──
    const result = generateGroundedAnalysis(legalCtx, entitlementCtx, complaintCtx, input);

    return result;
}

/**
 * Run RAG pipeline in batch mode across all current complaints.
 * Used by the alerts service and analytics engine to generate system-wide analysis.
 *
 * @returns {{ analyses: Array, systemicAlerts: Array, summary: object }}
 */
function runBatchRAG() {
    const complaints = complaintModel.getAll();

    // Group complaints by category + district
    const groups = {};
    complaints.forEach(c => {
        const key = `${c.category}__${c.district}`;
        if (!groups[key]) groups[key] = { category: c.category, district: c.district, complaints: [] };
        groups[key].complaints.push(c);
    });

    const analyses = [];
    const systemicAlerts = [];

    Object.values(groups).forEach(group => {
        // Use the most recent complaint as the representative input
        const representative = group.complaints.sort(
            (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
        )[0];

        const analysis = runRAGPipeline({
            description: representative.description,
            category: group.category,
            district: group.district,
            timestamp: representative.timestamp,
        });

        // Override complaint count with actual group size
        analysis.complaintCount = group.complaints.length;

        analyses.push(analysis);

        if (analysis.isSystemic && analysis.violationDetected) {
            systemicAlerts.push({
                id: uuidv4(),
                ...analysis,
                complaintIds: group.complaints.map(c => c.id),
                generatedAt: new Date().toISOString(),
                status: 'active',
            });
        }
    });

    return {
        analyses,
        systemicAlerts,
        summary: {
            totalGroups: Object.keys(groups).length,
            totalAnalyses: analyses.length,
            violationsFound: analyses.filter(a => a.violationDetected).length,
            systemicAlertsGenerated: systemicAlerts.length,
        },
    };
}

module.exports = {
    // Core pipeline
    runRAGPipeline,
    runBatchRAG,
    // Individual retrieval steps (for testing / advanced use)
    retrieveLegalContext,
    retrieveEntitlementContext,
    retrieveComplaintContext,
    // Generation
    generateGroundedAnalysis,
};
