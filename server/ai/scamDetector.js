/**
 * CivicShield — Scam / Legitimacy Detector
 *
 * Analyzes complaint text to determine if it is legitimate, suspicious, or fraudulent.
 * Uses heuristic text analysis, red-flag detection, and pattern matching.
 */

// Red-flag keywords that indicate potential scam or fraudulent complaints
const SCAM_INDICATORS = [
    'send money', 'bank transfer', 'pay immediately', 'urgent payment',
    'lottery', 'prize winner', 'claim reward', 'click link',
    'share otp', 'share password', 'account number', 'wire transfer',
    'western union', 'bitcoin', 'crypto', 'investment opportunity',
    'double your money', 'guaranteed returns', 'risk free',
    'nigerian prince', 'inheritance', 'million dollars',
];

// Legitimate complaint indicators — specific, grounded details
const LEGITIMACY_INDICATORS = [
    'ration', 'pension', 'housing', 'healthcare', 'hospital', 'phc',
    'pds', 'bpl', 'apl', 'antyodaya', 'pmay', 'ayushman',
    'gram panchayat', 'taluk', 'block office', 'district office',
    'subsidy', 'installment', 'entitlement', 'scheme',
    'collector', 'tehsildar', 'sarpanch', 'rti',
    'months', 'weeks', 'visited', 'applied', 'submitted',
    'rejected', 'denied', 'stopped', 'not received',
];

/**
 * Analyze a complaint for legitimacy.
 *
 * @param {object} complaint - { description, category, district, state }
 * @param {Array} existingComplaints - all complaints for duplicate checking
 * @returns {object} verification result
 */
function analyzeComplaint(complaint, existingComplaints = []) {
    const { description, category } = complaint;
    const text = (description || '').toLowerCase();
    const factors = [];
    let score = 0.5; // Start neutral

    // ── Factor 1: Text length and specificity ──
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    if (wordCount < 5) {
        score -= 0.2;
        factors.push({ factor: 'Very short description', impact: 'negative', detail: `Only ${wordCount} words — lacks detail` });
    } else if (wordCount >= 15) {
        score += 0.1;
        factors.push({ factor: 'Detailed description', impact: 'positive', detail: `${wordCount} words with specific details` });
    }

    // ── Factor 2: Scam keyword detection ──
    const scamMatches = SCAM_INDICATORS.filter(kw => text.includes(kw));
    if (scamMatches.length > 0) {
        score -= 0.15 * scamMatches.length;
        factors.push({
            factor: 'Scam indicators detected',
            impact: 'negative',
            detail: `Matched: ${scamMatches.join(', ')}`,
        });
    }

    // ── Factor 3: Legitimate keyword detection ──
    const legitMatches = LEGITIMACY_INDICATORS.filter(kw => text.includes(kw));
    if (legitMatches.length >= 3) {
        score += 0.15;
        factors.push({
            factor: 'Contains specific civic/welfare terms',
            impact: 'positive',
            detail: `Matched ${legitMatches.length} legitimate terms`,
        });
    } else if (legitMatches.length >= 1) {
        score += 0.05;
        factors.push({
            factor: 'Some civic terms present',
            impact: 'positive',
            detail: `Matched: ${legitMatches.join(', ')}`,
        });
    }

    // ── Factor 4: Category relevance ──
    const categoryKeywords = {
        ration_card: ['ration', 'pds', 'rice', 'wheat', 'sugar', 'kerosene', 'bpl', 'apl', 'fair price', 'dealer', 'grain'],
        pension: ['pension', 'old age', 'widow', 'disability', 'monthly payment', 'bank', 'credit'],
        housing: ['house', 'housing', 'pmay', 'construction', 'installment', 'subsidy', 'shelter', 'contractor'],
        healthcare: ['hospital', 'doctor', 'medicine', 'phc', 'ambulance', 'treatment', 'surgery', 'health', 'insurance'],
    };

    const catWords = categoryKeywords[category] || [];
    const catMatches = catWords.filter(kw => text.includes(kw));
    if (catMatches.length >= 2) {
        score += 0.1;
        factors.push({ factor: 'Description matches category', impact: 'positive', detail: `Relevant terms: ${catMatches.join(', ')}` });
    } else if (catMatches.length === 0 && category) {
        score -= 0.1;
        factors.push({ factor: 'Description does not match category', impact: 'negative', detail: 'No relevant terms for the selected category' });
    }

    // ── Factor 5: Duplicate / repeat pattern ──
    const similarComplaints = existingComplaints.filter(c => {
        if (c.id === complaint.id) return false;
        const otherText = (c.description || '').toLowerCase();
        // Simple Jaccard-like check
        const words1 = new Set(text.split(/\s+/));
        const words2 = new Set(otherText.split(/\s+/));
        let overlap = 0;
        words1.forEach(w => { if (words2.has(w)) overlap++; });
        return overlap / Math.max(words1.size, words2.size) > 0.7;
    });

    if (similarComplaints.length > 0) {
        score -= 0.1;
        factors.push({
            factor: 'Duplicate-like complaint detected',
            impact: 'negative',
            detail: `Similar to ${similarComplaints.length} existing complaint(s)`,
        });
    }

    // ── Factor 6: Emotional manipulation check ──
    const emotionalWords = ['please help', 'dying', 'will die', 'save us', 'desperate', 'beg you', 'only hope'];
    const emotionalMatches = emotionalWords.filter(w => text.includes(w));
    if (emotionalMatches.length >= 2) {
        score -= 0.05;
        factors.push({ factor: 'High emotional language', impact: 'neutral', detail: 'May indicate urgency or manipulation' });
    }

    // ── Factor 7: Contains numbers (specificity) ──
    const numbers = text.match(/\d+/g) || [];
    if (numbers.length >= 2) {
        score += 0.05;
        factors.push({ factor: 'Contains specific numbers', impact: 'positive', detail: 'Indicates concrete details (dates, amounts, durations)' });
    }

    // Clamp score
    score = Math.max(0, Math.min(1, score));

    // Determine status
    let status, label;
    if (score >= 0.6) {
        status = 'legitimate';
        label = 'Likely Legitimate';
    } else if (score >= 0.35) {
        status = 'suspicious';
        label = 'Needs Review';
    } else {
        status = 'flagged';
        label = 'Potentially Fraudulent';
    }

    return {
        score: Math.round(score * 100) / 100,
        status,
        label,
        factors,
        analyzedAt: new Date().toISOString(),
    };
}

module.exports = { analyzeComplaint };
