import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import './Dashboard.css';

const CATEGORY_LABELS = {
    ration_card: 'Ration Card', pension: 'Pension', housing: 'Housing', healthcare: 'Healthcare',
};

const STATUS_COLORS = {
    submitted: 'blue', investigating: 'amber', resolved: 'green', escalated: 'red',
};

export default function CitizenDashboard() {
    const { user } = useAuth();
    const [allComplaints, setAllComplaints] = useState([]);
    const [myComplaints, setMyComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState('my'); // 'my' or 'district'

    useEffect(() => {
        async function load() {
            try {
                // Load all complaints for the user's district
                const districtRes = await api.getComplaints({ district: user?.district });
                setAllComplaints(districtRes.data);

                // Load only this user's complaints
                if (user?.id) {
                    const myRes = await api.getComplaints({ userId: user.id });
                    setMyComplaints(myRes.data);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [user?.district, user?.id]);

    const displayedComplaints = viewMode === 'my' ? myComplaints : allComplaints;
    const mySubmitted = myComplaints.filter(c => c.status === 'submitted').length;
    const myInvestigating = myComplaints.filter(c => c.status === 'investigating').length;
    const myResolved = myComplaints.filter(c => c.status === 'resolved').length;
    const myEscalated = myComplaints.filter(c => c.status === 'escalated').length;

    if (loading) {
        return (
            <div className="page-container">
                <div className="loading-state"><div className="loading-spinner" /><p>Loading your dashboard...</p></div>
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Welcome, {user?.name}</h1>
                    <p className="page-subtitle">{user?.district}, {user?.state} · Aadhaar ****{user?.aadhaarLast4}</p>
                </div>
                <Link to="/submit" className="btn btn-primary">+ Report New Issue</Link>
            </div>

            {/* ─── Stats (My Complaints only) ─── */}
            <div className="stats-grid">
                <div className="stat-card glass-card">
                    <div className="stat-card-icon blue">📋</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">My Complaints</p>
                        <h2 className="stat-card-value">{myComplaints.length}</h2>
                    </div>
                </div>
                <div className="stat-card glass-card">
                    <div className="stat-card-icon amber">⏳</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Under Review</p>
                        <h2 className="stat-card-value">{mySubmitted + myInvestigating}</h2>
                    </div>
                </div>
                <div className="stat-card glass-card">
                    <div className="stat-card-icon green">✓</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Resolved</p>
                        <h2 className="stat-card-value">{myResolved}</h2>
                    </div>
                </div>
                <div className="stat-card glass-card">
                    <div className="stat-card-icon red">↑</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Escalated</p>
                        <h2 className="stat-card-value">{myEscalated}</h2>
                    </div>
                </div>
            </div>

            {/* ─── Complaints List with Toggle ─── */}
            <div className="bottom-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="section-card glass-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
                        <h3 className="section-title" style={{ margin: 0 }}>
                            {viewMode === 'my' ? 'My Complaints' : `All in ${user?.district}`}
                        </h3>
                        <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                                className={`btn btn-sm ${viewMode === 'my' ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setViewMode('my')}
                                style={{ fontSize: '11px' }}
                            >
                                My Reports ({myComplaints.length})
                            </button>
                            <button
                                className={`btn btn-sm ${viewMode === 'district' ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setViewMode('district')}
                                style={{ fontSize: '11px' }}
                            >
                                District ({allComplaints.length})
                            </button>
                            <Link to="/complaints" className="btn btn-secondary btn-sm" style={{ fontSize: '11px' }}>View All</Link>
                        </div>
                    </div>

                    {displayedComplaints.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                            {viewMode === 'my' ? (
                                <>
                                    <p>You haven't filed any complaints yet.</p>
                                    <Link to="/submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>File Your First Complaint</Link>
                                </>
                            ) : (
                                <p>No complaints in your district yet.</p>
                            )}
                        </div>
                    ) : (
                        <div className="alert-list">
                            {displayedComplaints.slice(0, 8).map(c => (
                                <div key={c.id} className="alert-item">
                                    <div className="alert-severity-bar" style={{ background: STATUS_COLORS[c.status] === 'blue' ? '#3b82f6' : STATUS_COLORS[c.status] === 'amber' ? '#f59e0b' : STATUS_COLORS[c.status] === 'green' ? '#10b981' : '#ef4444' }} />
                                    <div className="alert-content">
                                        <div className="alert-header">
                                            <span className={`badge badge-${STATUS_COLORS[c.status]}`}>{c.status}</span>
                                            <span className="badge badge-purple">{CATEGORY_LABELS[c.category]}</span>
                                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>📍 {c.district}</span>
                                            {c.verification && (
                                                <span className={`badge badge-${c.verification.status === 'legitimate' ? 'green' : 'amber'}`}>
                                                    {c.verification.label}
                                                </span>
                                            )}
                                        </div>
                                        <p className="alert-summary">{c.description.length > 120 ? c.description.slice(0, 120) + '...' : c.description}</p>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                                            #{c.id.slice(0, 8)} · {new Date(c.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                            {c.documents?.length > 0 && ` · ${c.documents.length} doc(s)`}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* ─── Quick Actions ─── */}
            <div className="charts-grid" style={{ marginTop: '1.5rem' }}>
                <Link to="/submit" className="chart-card glass-card" style={{ textDecoration: 'none', cursor: 'pointer', textAlign: 'center', padding: '2rem' }}>
                    <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>+</h3>
                    <p className="chart-title">Report New Issue</p>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>File a complaint about civic services</p>
                </Link>
                <Link to="/complaints" className="chart-card glass-card" style={{ textDecoration: 'none', cursor: 'pointer', textAlign: 'center', padding: '2rem' }}>
                    <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>≡</h3>
                    <p className="chart-title">Track Complaints</p>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>View status and updates</p>
                </Link>
                <Link to="/alerts" className="chart-card glass-card" style={{ textDecoration: 'none', cursor: 'pointer', textAlign: 'center', padding: '2rem' }}>
                    <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>!</h3>
                    <p className="chart-title">View Alerts</p>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>See systemic issues in your area</p>
                </Link>
            </div>
        </div>
    );
}
