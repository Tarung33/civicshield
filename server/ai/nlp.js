const legalRules = require('../data/legalRules.json');

// Stopwords to filter out common words from TF-IDF
const STOPWORDS = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'shall', 'can', 'to', 'of', 'in', 'for',
    'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'during',
    'before', 'after', 'above', 'below', 'between', 'out', 'off', 'over',
    'under', 'again', 'further', 'then', 'once', 'and', 'but', 'or', 'nor',
    'not', 'no', 'so', 'if', 'when', 'than', 'too', 'very', 'just', 'about',
    'up', 'its', 'it', 'he', 'she', 'we', 'they', 'them', 'his', 'her',
    'our', 'my', 'your', 'this', 'that', 'these', 'those', 'i', 'me', 'us',
    'who', 'which', 'what', 'where', 'how', 'all', 'each', 'every', 'both',
    'any', 'few', 'more', 'most', 'other', 'some', 'such', 'only', 'own',
    'same', 'also', 'back', 'even', 'still', 'get', 'got', 'go', 'goes',
    'come', 'came', 'make', 'made', 'take', 'took', 'give', 'gave', 'say',
    'said', 'says', 'keep', 'keeps', 'kept', 'let', 'know', 'think',
]);

/**
 * Tokenize and clean text
 */
function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 2 && !STOPWORDS.has(w));
}

/**
 * Extract key phrases from complaint text
 */
function extractKeywords(text) {
    const tokens = tokenize(text);
    const freq = {};
    tokens.forEach(t => { freq[t] = (freq[t] || 0) + 1; });
    return Object.entries(freq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([word, count]) => ({ word, count }));
}

/**
 * Match complaint text against legal rules using keyword overlap
 */
function matchRules(text, category = null) {
    const textLower = text.toLowerCase();
    const tokens = new Set(tokenize(text));

    let rules = [...legalRules];
    if (category) {
        rules = rules.filter(r => r.category === category);
    }

    const matches = [];
    rules.forEach(rule => {
        const keywordHits = rule.keywords.filter(kw => {
            // Check both exact substring and token match
            return textLower.includes(kw.toLowerCase()) ||
                kw.toLowerCase().split(' ').some(part => tokens.has(part));
        });

        if (keywordHits.length >= 2) {
            matches.push({
                ...rule,
                matchedKeywords: keywordHits,
                confidence: Math.min(0.4 + keywordHits.length * 0.12, 0.95),
            });
        }
    });

    return matches.sort((a, b) => b.confidence - a.confidence);
}

/**
 * Auto-detect complaint category from text
 */
function detectCategory(text) {
    const categoryScores = {};
    const textLower = text.toLowerCase();

    legalRules.forEach(rule => {
        const hits = rule.keywords.filter(kw => textLower.includes(kw.toLowerCase()));
        if (hits.length > 0) {
            categoryScores[rule.category] = (categoryScores[rule.category] || 0) + hits.length;
        }
    });

    const sorted = Object.entries(categoryScores).sort((a, b) => b[1] - a[1]);
    return sorted.length > 0 ? sorted[0][0] : null;
}

module.exports = { tokenize, extractKeywords, matchRules, detectCategory };
