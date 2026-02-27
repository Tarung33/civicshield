import { useState, useEffect } from 'react';
import { api } from '../api/client';
import './ComplaintTracker.css';

const CATEGORY_LABELS = {
    ration_card: 'Ration Card',
    pension: 'Pension',
    housing: 'Housing',
    healthcare: 'Healthcare',
};

const CATEGORY_ICONS = {
    ration_card: '🍚',
    pension: '👴',
    housing: '🏠',
    healthcare: '🏥',
};

const STATUS_COLORS = {
    submitted: 'blue',
    investigating: 'amber',
    resolved: 'green',
    escalated: 'red',
};

export default function ComplaintTracker() {
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ category: '', status: '', district: '' });
    const [expandedId, setExpandedId] = useState(null);
    const [rules, setRules] = useState({});

    useEffect(() => {
        loadComplaints();
    }, [filters]);

    async function loadComplaints() {
        try {
            const params = {};
            if (filters.category) params.category = filters.category;
            if (filters.status) params.status = filters.status;
            if (filters.district) params.district = filters.district;
            const res = await api.getComplaints(params);
            setComplaints(res.data);
        } catch (err) {
            console.error('Failed to load complaints:', err);
        } finally {
            setLoading(false);
        }
    }

    async function toggleExpand(id) {
        if (expandedId === id) {
            setExpandedId(null);
            return;
        }
        setExpandedId(id);
        // Load matched rules for this complaint's category
        const complaint = complaints.find(c => c.id === id);
        if (complaint && !rules[complaint.category]) {
            try {
                const res = await api.getLegalRules(complaint.category);
                setRules(prev => ({ ...prev, [complaint.category]: res.data }));
            } catch (err) {
                console.error('Failed to load rules:', err);
            }
        }
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Complaint Tracker</h1>
                    <p className="page-subtitle">
                        Track and monitor all citizen complaints · {complaints.length} total
                    </p>
                </div>
            </div>

            {/* ─── Filters ─── */}
            <div className="tracker-filters glass-card">
                <select
                    className="form-select filter-select"
                    value={filters.category}
                    onChange={e => setFilters(f => ({ ...f, category: e.target.value }))}
                >
                    <option value="">All Categories</option>
                    {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                    ))}
                </select>
                <select
                    className="form-select filter-select"
                    value={filters.status}
                    onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
                >
                    <option value="">All Statuses</option>
                    <option value="submitted">Submitted</option>
                    <option value="investigating">Investigating</option>
                    <option value="resolved">Resolved</option>
                    <option value="escalated">Escalated</option>
                </select>
                <select
                    className="form-select filter-select"
                    value={filters.district}
                    onChange={e => setFilters(f => ({ ...f, district: e.target.value }))}
                >
                    <option value="">All Districts</option>
                    {['Pune', 'Mumbai', 'Nagpur', 'Nashik', 'Thane', 'Kolhapur', 'Aurangabad',
                        'Bengaluru', 'Mysuru', 'Hubli', 'Mangalore', 'Belagavi'].map(d => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                </select>
                <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setFilters({ category: '', status: '', district: '' })}
                >
                    Clear
                </button>
            </div>

            {loading ? (
                <div className="loading-state">
                    <div className="loading-spinner" />
                    <p>Loading complaints...</p>
                </div>
            ) : (
                <div className="complaints-list">
                    {complaints.map((c, idx) => (
                        <div
                            key={c.id}
                            className={`complaint-row glass-card ${expandedId === c.id ? 'expanded' : ''}`}
                            style={{ animationDelay: `${idx * 50}ms` }}
                        >
                            <div className="complaint-main" onClick={() => toggleExpand(c.id)}>
                                <div className="complaint-icon">
                                    {CATEGORY_ICONS[c.category] || '📄'}
                                </div>
                                <div className="complaint-info">
                                    <div className="complaint-top-row">
                                        <span className={`badge badge-${STATUS_COLORS[c.status]}`}>{c.status}</span>
                                        <span className="badge badge-purple">{CATEGORY_LABELS[c.category]}</span>
                                        <span className="complaint-district">📍 {c.district}</span>
                                    </div>
                                    <p className="complaint-desc">{c.description}</p>
                                    <div className="complaint-meta">
                                        <span className="complaint-id">#{c.id.slice(0, 8)}</span>
                                        <span className="complaint-date">
                                            {new Date(c.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </span>
                                        {c.matchedRules && c.matchedRules.length > 0 && (
                                            <span className="badge badge-amber">{c.matchedRules.length} rules matched</span>
                                        )}
                                    </div>
                                </div>
                                <span className={`expand-icon ${expandedId === c.id ? 'rotated' : ''}`}>▼</span>
                            </div>

                            {expandedId === c.id && (
                                <div className="complaint-details animate-fade-in">
                                    <div className="details-section">
                                        <h4>📋 Full Description</h4>
                                        <p>{c.description}</p>
                                    </div>
                                    {c.matchedRules && c.matchedRules.length > 0 && rules[c.category] && (
                                        <div className="details-section">
                                            <h4>⚖️ Matched Legal Rules</h4>
                                            {rules[c.category]
                                                .filter(r => c.matchedRules.includes(r.id))
                                                .map(r => (
                                                    <div key={r.id} className="detail-rule">
                                                        <strong>{r.title}</strong>
                                                        <p className="rule-statute-text">{r.statute}</p>
                                                        <p>{r.description}</p>
                                                    </div>
                                                ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
