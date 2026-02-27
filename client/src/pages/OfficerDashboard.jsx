import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import './Dashboard.css';

const CATEGORY_LABELS = {
    ration_card: 'Ration Card', pension: 'Pension', housing: 'Housing', healthcare: 'Healthcare',
};

const STATUS_OPTIONS = ['submitted', 'investigating', 'resolved', 'escalated'];

const STATUS_COLORS = {
    submitted: 'blue', investigating: 'amber', resolved: 'green', escalated: 'red',
};

export default function OfficerDashboard() {
    const { user } = useAuth();
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [verifying, setVerifying] = useState(null);
    const [updatingStatus, setUpdatingStatus] = useState(null);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        loadComplaints();
    }, []);

    async function loadComplaints() {
        try {
            const res = await api.getComplaints({ district: user?.district });
            setComplaints(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    async function handleVerify(id) {
        setVerifying(id);
        try {
            await api.verifyComplaint(id);
            await loadComplaints();
        } catch (err) {
            console.error(err);
        } finally {
            setVerifying(null);
        }
    }

    async function handleStatusChange(id, newStatus) {
        setUpdatingStatus(id);
        try {
            await api.updateComplaintStatus(id, newStatus);
            await loadComplaints();
        } catch (err) {
            console.error(err);
        } finally {
            setUpdatingStatus(null);
        }
    }

    const filtered = filter === 'all'
        ? complaints
        : complaints.filter(c => c.status === filter);

    const pending = complaints.filter(c => c.status === 'submitted').length;
    const investigating = complaints.filter(c => c.status === 'investigating').length;
    const resolved = complaints.filter(c => c.status === 'resolved').length;
    const flagged = complaints.filter(c => c.verification?.status === 'flagged').length;

    if (loading) {
        return (
            <div className="page-container">
                <div className="loading-state"><div className="loading-spinner" /><p>Loading district data...</p></div>
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Officer Dashboard</h1>
                    <p className="page-subtitle">District: {user?.district}, {user?.state} · Managing {complaints.length} complaints</p>
                </div>
                <span className="badge badge-blue" style={{ fontSize: '13px', padding: '6px 14px' }}>Officer</span>
            </div>

            {/* ─── Stats ─── */}
            <div className="stats-grid">
                <div className="stat-card glass-card" onClick={() => setFilter('submitted')} style={{ cursor: 'pointer' }}>
                    <div className="stat-card-icon blue">📥</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Pending Review</p>
                        <h2 className="stat-card-value">{pending}</h2>
                    </div>
                </div>
                <div className="stat-card glass-card" onClick={() => setFilter('investigating')} style={{ cursor: 'pointer' }}>
                    <div className="stat-card-icon amber">🔍</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Investigating</p>
                        <h2 className="stat-card-value">{investigating}</h2>
                    </div>
                </div>
                <div className="stat-card glass-card" onClick={() => setFilter('resolved')} style={{ cursor: 'pointer' }}>
                    <div className="stat-card-icon green">✓</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Resolved</p>
                        <h2 className="stat-card-value">{resolved}</h2>
                    </div>
                </div>
                <div className="stat-card glass-card" onClick={() => setFilter('all')} style={{ cursor: 'pointer' }}>
                    <div className="stat-card-icon red">⚠</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Flagged</p>
                        <h2 className="stat-card-value">{flagged}</h2>
                    </div>
                </div>
            </div>

            {/* ─── Filter Tabs ─── */}
            <div className="section-card glass-card" style={{ marginTop: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <h3 className="section-title" style={{ margin: 0 }}>
                        District Complaints
                        {filter !== 'all' && <span className="badge badge-blue" style={{ marginLeft: '8px' }}>{filter}</span>}
                    </h3>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {['all', ...STATUS_OPTIONS].map(s => (
                            <button
                                key={s}
                                className={`btn btn-sm ${filter === s ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setFilter(s)}
                                style={{ textTransform: 'capitalize', fontSize: '11px' }}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>

                {filtered.length === 0 ? (
                    <p className="empty-text">No complaints match this filter.</p>
                ) : (
                    <div className="alert-list">
                        {filtered.map(c => (
                            <div key={c.id} className="alert-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <div className="alert-severity-bar" style={{
                                        background: STATUS_COLORS[c.status] === 'blue' ? '#3b82f6' :
                                            STATUS_COLORS[c.status] === 'amber' ? '#f59e0b' :
                                                STATUS_COLORS[c.status] === 'green' ? '#10b981' : '#ef4444',
                                    }} />
                                    <div className="alert-content" style={{ flex: 1 }}>
                                        <div className="alert-header" style={{ flexWrap: 'wrap' }}>
                                            <span className={`badge badge-${STATUS_COLORS[c.status]}`}>{c.status}</span>
                                            <span className="badge badge-purple">{CATEGORY_LABELS[c.category]}</span>
                                            {c.verification && (
                                                <span className={`badge badge-${c.verification.status === 'legitimate' ? 'green' : c.verification.status === 'suspicious' ? 'amber' : 'red'}`}>
                                                    {c.verification.label} ({Math.round(c.verification.score * 100)}%)
                                                </span>
                                            )}
                                            {c.documents?.length > 0 && (
                                                <span className="badge badge-blue">{c.documents.length} doc(s)</span>
                                            )}
                                        </div>
                                        <p className="alert-summary">{c.description}</p>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                                            #{c.id.slice(0, 8)} · {new Date(c.timestamp).toLocaleDateString('en-IN')}
                                        </div>
                                    </div>
                                </div>

                                {/* Officer Actions */}
                                <div style={{ display: 'flex', gap: '8px', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-glass)', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginRight: '4px' }}>Update Status:</span>
                                    {STATUS_OPTIONS.map(s => (
                                        <button
                                            key={s}
                                            className={`btn btn-sm ${c.status === s ? 'btn-primary' : 'btn-secondary'}`}
                                            disabled={c.status === s || updatingStatus === c.id}
                                            onClick={() => handleStatusChange(c.id, s)}
                                            style={{ textTransform: 'capitalize', fontSize: '10px', padding: '2px 8px' }}
                                        >
                                            {s}
                                        </button>
                                    ))}
                                    {!c.verification && (
                                        <button
                                            className="btn btn-sm btn-secondary"
                                            onClick={() => handleVerify(c.id)}
                                            disabled={verifying === c.id}
                                            style={{ fontSize: '10px', padding: '2px 8px', marginLeft: 'auto' }}
                                        >
                                            {verifying === c.id ? 'Verifying...' : 'Run AI Verify'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
