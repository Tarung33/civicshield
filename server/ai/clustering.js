const { v4: uuidv4 } = require('uuid');
const { tokenize } = require('./nlp');
const config = require('../config');

/**
 * Build TF-IDF vectors for a set of documents
 */
function buildTFIDF(documents) {
    const N = documents.length;
    if (N === 0) return [];

    const df = {};
    const docTokens = documents.map(doc => {
        const tokens = tokenize(doc.description);
        const unique = new Set(tokens);
        unique.forEach(t => { df[t] = (df[t] || 0) + 1; });
        return { id: doc.id, tokens, unique };
    });

    return docTokens.map(({ id, tokens }) => {
        const tf = {};
        tokens.forEach(t => { tf[t] = (tf[t] || 0) + 1; });

        const vector = {};
        Object.entries(tf).forEach(([term, count]) => {
            const tfScore = count / tokens.length;
            const idfScore = Math.log(N / (df[term] || 1));
            vector[term] = tfScore * idfScore;
        });

        return { id, vector };
    });
}

/**
 * Cosine similarity between two sparse vectors
 */
function cosineSimilarity(v1, v2) {
    const allTerms = new Set([...Object.keys(v1), ...Object.keys(v2)]);
    let dot = 0, mag1 = 0, mag2 = 0;
    allTerms.forEach(t => {
        const a = v1[t] || 0;
        const b = v2[t] || 0;
        dot += a * b;
        mag1 += a * a;
        mag2 += b * b;
    });
    if (mag1 === 0 || mag2 === 0) return 0;
    return dot / (Math.sqrt(mag1) * Math.sqrt(mag2));
}

/**
 * Extract top keywords from a group of complaints
 */
function extractKeywords(groupComplaints, topN = 8) {
    const allTokens = [];
    groupComplaints.forEach(c => {
        allTokens.push(...tokenize(c.description));
    });
    const kwFreq = {};
    allTokens.forEach(t => { kwFreq[t] = (kwFreq[t] || 0) + 1; });
    return Object.entries(kwFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, topN)
        .map(([w]) => w);
}

/**
 * Cluster complaints using TF-IDF + cosine similarity
 * Groups by:
 *   1. category + district (local clusters)
 *   2. category + state (state-level clusters for broader patterns)
 */
function clusterComplaints(complaints) {
    const clusters = [];

    // ── District-level clusters (category + district) ──
    const districtGroups = {};
    complaints.forEach(c => {
        const key = `${c.category}__${c.district}`;
        if (!districtGroups[key]) districtGroups[key] = [];
        districtGroups[key].push(c);
    });

    Object.entries(districtGroups).forEach(([key, groupComplaints]) => {
        const [category, district] = key.split('__');
        clusters.push({
            clusterId: uuidv4(),
            category,
            district,
            state: groupComplaints[0]?.state || '',
            level: 'district',
            complaints: groupComplaints.map(c => c.id),
            size: groupComplaints.length,
            centroidKeywords: extractKeywords(groupComplaints),
            similarity: 1,
        });
    });

    // ── State-level clusters (category + state) ──
    const stateGroups = {};
    complaints.forEach(c => {
        if (!c.state) return;
        const key = `${c.category}__${c.state}`;
        if (!stateGroups[key]) stateGroups[key] = [];
        stateGroups[key].push(c);
    });

    Object.entries(stateGroups).forEach(([key, groupComplaints]) => {
        const [category, state] = key.split('__');

        // Only add state-level cluster if it captures more complaints
        // than any single district cluster for the same category+state
        const districtMaxForState = Object.entries(districtGroups)
            .filter(([k]) => k.startsWith(category + '__'))
            .filter(([, g]) => g[0]?.state === state)
            .reduce((max, [, g]) => Math.max(max, g.length), 0);

        if (groupComplaints.length > districtMaxForState) {
            clusters.push({
                clusterId: uuidv4(),
                category,
                district: `${state} (state-wide)`,
                state,
                level: 'state',
                complaints: groupComplaints.map(c => c.id),
                size: groupComplaints.length,
                centroidKeywords: extractKeywords(groupComplaints),
                similarity: 1,
            });
        }
    });

    return clusters.sort((a, b) => b.size - a.size);
}

module.exports = { clusterComplaints, buildTFIDF, cosineSimilarity };
