const entitlementsData = require('../../data/entitlements.json');
const legalRulesData = require('../../data/legalRules.json');

const entitlementModel = {
    getAll() {
        return [...entitlementsData];
    },

    getByCategory(category) {
        return entitlementsData.find(e => e.category === category) || null;
    },

    getLegalRules(category) {
        if (category) return legalRulesData.filter(r => r.category === category);
        return [...legalRulesData];
    },

    getLegalRuleById(id) {
        return legalRulesData.find(r => r.id === id) || null;
    },

    checkCompliance(category, complaintDescription) {
        const entitlement = entitlementsData.find(e => e.category === category);
        const rules = legalRulesData.filter(r => r.category === category);

        if (!entitlement) return { compliant: true, violations: [], entitlement: null };

        const violations = [];
        const descLower = complaintDescription.toLowerCase();

        rules.forEach(rule => {
            const keywordMatches = rule.keywords.filter(kw => descLower.includes(kw.toLowerCase()));
            if (keywordMatches.length >= 2) {
                violations.push({
                    ruleId: rule.id,
                    ruleTitle: rule.title,
                    statute: rule.statute,
                    description: rule.description,
                    penalty: rule.penalty,
                    matchedKeywords: keywordMatches,
                    confidence: Math.min(0.5 + keywordMatches.length * 0.15, 0.95),
                });
            }
        });

        return {
            compliant: violations.length === 0,
            violations,
            entitlement: {
                schemeName: entitlement.schemeName,
                entitlements: entitlement.entitlements,
                sla: entitlement.sla,
            },
        };
    },
};

module.exports = entitlementModel;
