const { v4: uuidv4 } = require('uuid');
const seedData = require('../../data/complaints.json');

// In-memory store
let complaints = [...seedData];

const complaintModel = {
    getAll(filters = {}) {
        let result = [...complaints];
        if (filters.category) result = result.filter(c => c.category === filters.category);
        if (filters.district) result = result.filter(c => c.district === filters.district);
        if (filters.state) result = result.filter(c => c.state === filters.state);
        if (filters.status) result = result.filter(c => c.status === filters.status);
        if (filters.userId) result = result.filter(c => c.userId === filters.userId);
        // Sort by newest first
        result.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        return result;
    },

    getById(id) {
        return complaints.find(c => c.id === id) || null;
    },

    create({ category, description, district, state, userId }) {
        const complaint = {
            id: uuidv4(),
            category,
            description,
            district,
            state: state || '',
            userId: userId || null,
            status: 'submitted',
            timestamp: new Date().toISOString(),
            matchedRules: [],
            clusterId: null,
        };
        complaints.unshift(complaint);
        return complaint;
    },

    updateStatus(id, status) {
        const complaint = complaints.find(c => c.id === id);
        if (!complaint) return null;
        complaint.status = status;
        return complaint;
    },

    updateMatchedRules(id, ruleIds) {
        const complaint = complaints.find(c => c.id === id);
        if (complaint) complaint.matchedRules = ruleIds;
        return complaint;
    },

    updateCluster(id, clusterId) {
        const complaint = complaints.find(c => c.id === id);
        if (complaint) complaint.clusterId = clusterId;
        return complaint;
    },

    getStats() {
        const total = complaints.length;
        const byStatus = {};
        const byCategory = {};
        const byDistrict = {};
        const byState = {};
        complaints.forEach(c => {
            byStatus[c.status] = (byStatus[c.status] || 0) + 1;
            byCategory[c.category] = (byCategory[c.category] || 0) + 1;
            byDistrict[c.district] = (byDistrict[c.district] || 0) + 1;
            if (c.state) byState[c.state] = (byState[c.state] || 0) + 1;
        });
        return { total, byStatus, byCategory, byDistrict, byState };
    },

    getTimeline() {
        const timeline = {};
        complaints.forEach(c => {
            const date = c.timestamp.split('T')[0];
            timeline[date] = (timeline[date] || 0) + 1;
        });
        return Object.entries(timeline)
            .map(([date, count]) => ({ date, count }))
            .sort((a, b) => a.date.localeCompare(b.date));
    },
};

module.exports = complaintModel;
