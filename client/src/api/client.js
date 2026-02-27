const API_BASE = '/api';

function getAuthHeaders() {
    const token = localStorage.getItem('civicshield_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
}

async function request(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
        headers: { ...getAuthHeaders(), ...options.headers },
        ...options,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data;
}

export const api = {
    // Auth
    login: (phone, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ phone, password }) }),
    register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    getMe: () => request('/auth/me'),

    // Complaints
    getComplaints: (params = {}) => {
        const qs = new URLSearchParams(params).toString();
        return request(`/complaints${qs ? '?' + qs : ''}`);
    },
    getComplaint: (id) => request(`/complaints/${id}`),
    submitComplaint: (data) => request('/complaints', { method: 'POST', body: JSON.stringify(data) }),
    updateComplaintStatus: (id, status) => request(`/complaints/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    getComplaintStats: () => request('/complaints/stats'),
    getComplaintTimeline: () => request('/complaints/timeline'),

    // Document upload (multipart/form-data, not JSON)
    uploadDocuments: (complaintId, files) => {
        const formData = new FormData();
        files.forEach(f => formData.append('documents', f));
        const token = localStorage.getItem('civicshield_token');
        return fetch(`${API_BASE}/complaints/${complaintId}/upload`, {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: formData,
        }).then(r => r.json());
    },
    getDocuments: (complaintId) => request(`/complaints/${complaintId}/documents`),

    // Verification
    verifyComplaint: (id) => request(`/verify/${id}`, { method: 'POST' }),
    getVerification: (id) => request(`/verify/${id}`),
    verifyAll: () => request('/verify/batch/all', { method: 'POST' }),

    // Entitlements
    getEntitlements: () => request('/entitlements'),
    getEntitlement: (category) => request(`/entitlements/${category}`),
    getLegalRules: (category) => request(`/entitlements/rules${category ? '?category=' + category : ''}`),
    checkCompliance: (category, description) => request(`/entitlements/${category}/check`, { method: 'POST', body: JSON.stringify({ description }) }),

    // Analytics
    getSummary: () => request('/analytics/summary'),
    getClusters: () => request('/analytics/clusters'),
    getCorrelations: () => request('/analytics/correlations'),

    // Alerts
    getAlerts: (params = {}) => {
        const qs = new URLSearchParams(params).toString();
        return request(`/alerts${qs ? '?' + qs : ''}`);
    },
    getAlert: (id) => request(`/alerts/${id}`),
    generateAlerts: () => request('/alerts/generate', { method: 'POST' }),
    updateAlertStatus: (id, status) => request(`/alerts/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

    // RAG Engine
    ragAnalyze: (data) => request('/rag/analyze', { method: 'POST', body: JSON.stringify(data) }),
    ragBatch: () => request('/rag/batch', { method: 'POST' }),
    ragRetrieveLegal: (data) => request('/rag/retrieve/legal', { method: 'POST', body: JSON.stringify(data) }),
    ragRetrieveEntitlement: (data) => request('/rag/retrieve/entitlement', { method: 'POST', body: JSON.stringify(data) }),
    ragRetrieveComplaints: (data) => request('/rag/retrieve/complaints', { method: 'POST', body: JSON.stringify(data) }),
};
