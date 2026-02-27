import { useState, useEffect } from 'react';
import { api } from '../api/client';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Area, AreaChart,
} from 'recharts';
import './Dashboard.css';

const CATEGORY_LABELS = {
    ration_card: 'Ration Card', pension: 'Pension', housing: 'Housing', healthcare: 'Healthcare',
};

const CATEGORY_ICONS = {
    ration_card: '🍚', pension: '👴', housing: '🏠', healthcare: '🏥',
};

const COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

const SEVERITY_COLORS = {
    low: '#06b6d4', medium: '#f59e0b', high: '#f97316', critical: '#ef4444',
};

export default function AdminDashboard() {
    const [summary, setSummary] = useState(null);
    const [timeline, setTimeline] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [correlations, setCorrelations] = useState([]);
    const [verifyResults, setVerifyResults] = useState(null);
    const [loading, setLoading] = useState(true);
    const [verifying, setVerifying] = useState(false);

    useEffect(() => {
        async function load() {
            try {
                const [sumRes, timeRes, corrRes] = await Promise.all([
                    api.getSummary(),
                    api.getComplaintTimeline(),
                    api.getCorrelations(),
                ]);
                setSummary(sumRes.data);
                setTimeline(timeRes.data);
                setCorrelations(corrRes.data);

                await api.generateAlerts();
                const alertRes = await api.getAlerts();
                setAlerts(alertRes.data);
            } catch (err) {
                console.error('Dashboard load error:', err);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    async function handleBatchVerify() {
        setVerifying(true);
        try {
            const res = await api.verifyAll();
            setVerifyResults(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setVerifying(false);
        }
    }

    if (loading) {
        return (
            <div className="page-container">
                <div className="loading-state"><div className="loading-spinner" /><p>Loading system intelligence...</p></div>
            </div>
        );
    }

    const categoryData = summary?.byCategory
        ? Object.entries(summary.byCategory).map(([key, value]) => ({
            name: CATEGORY_LABELS[key] || key,
            icon: CATEGORY_ICONS[key] || '📄',
            value,
        }))
        : [];

    const districtData = summary?.byDistrict
        ? Object.entries(summary.byDistrict).map(([name, value]) => ({ name, value }))
        : [];

    const legitimatePct = verifyResults
        ? Math.round((verifyResults.filter(v => v.status === 'legitimate').length / verifyResults.length) * 100)
        : null;

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Admin Command Center</h1>
                    <p className="page-subtitle">System-wide civic intelligence and analytics</p>
                </div>
                <div className="header-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                        className="btn btn-secondary btn-sm"
                        onClick={handleBatchVerify}
                        disabled={verifying}
                    >
                        {verifying ? 'Verifying...' : 'Batch Verify All'}
                    </button>
                    <span className="live-indicator">
                        <span className="live-dot" /> Live
                    </span>
                </div>
            </div>

            {/* ─── Stat Cards ─── */}
            <div className="stats-grid">
                <div className="stat-card glass-card">
                    <div className="stat-card-icon blue">📊</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Total Complaints</p>
                        <h2 className="stat-card-value">{summary?.totalComplaints || 0}</h2>
                    </div>
                    <div className="stat-card-trend up">↑ 12%</div>
                </div>
                <div className="stat-card glass-card">
                    <div className="stat-card-icon amber">⚡</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Active Cases</p>
                        <h2 className="stat-card-value">{summary?.activeComplaints || 0}</h2>
                    </div>
                    <div className="stat-card-trend neutral">→</div>
                </div>
                <div className="stat-card glass-card">
                    <div className="stat-card-icon green">✅</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Resolved Rate</p>
                        <h2 className="stat-card-value">{summary?.resolvedPercentage || 0}%</h2>
                    </div>
                    <div className="stat-card-trend up">↑ 5%</div>
                </div>
                <div className="stat-card glass-card">
                    <div className="stat-card-icon red">🚨</div>
                    <div className="stat-card-info">
                        <p className="stat-card-label">Systemic Alerts</p>
                        <h2 className="stat-card-value">{alerts.length}</h2>
                    </div>
                    <div className="stat-card-trend down">↓ needs attention</div>
                </div>
            </div>

            {/* Batch Verify Results */}
            {verifyResults && (
                <div className="section-card glass-card" style={{ marginTop: '1rem' }}>
                    <h3 className="section-title">Batch Verification Results</h3>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '13px' }}>
                        <span className="badge badge-green">Legitimate: {verifyResults.filter(v => v.status === 'legitimate').length}</span>
                        <span className="badge badge-amber">Suspicious: {verifyResults.filter(v => v.status === 'suspicious').length}</span>
                        <span className="badge badge-red">Flagged: {verifyResults.filter(v => v.status === 'flagged').length}</span>
                        <span style={{ color: 'var(--text-muted)' }}>Legitimacy Rate: {legitimatePct}%</span>
                    </div>
                </div>
            )}

            {/* ─── Charts Row ─── */}
            <div className="charts-grid">
                <div className="chart-card glass-card">
                    <h3 className="chart-title">Complaints Over Time</h3>
                    <ResponsiveContainer width="100%" height={260}>
                        <AreaChart data={timeline}>
                            <defs>
                                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={d => d.slice(5)} />
                            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                            <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, color: '#0f172a' }} />
                            <Area type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} fill="url(#colorCount)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                <div className="chart-card glass-card">
                    <h3 className="chart-title">By Category</h3>
                    <ResponsiveContainer width="100%" height={260}>
                        <PieChart>
                            <Pie data={categoryData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={4} dataKey="value">
                                {categoryData.map((_, i) => (
                                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, color: '#0f172a' }} />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="pie-legend">
                        {categoryData.map((d, i) => (
                            <span key={d.name} className="pie-legend-item">
                                <span className="pie-dot" style={{ background: COLORS[i % COLORS.length] }} />
                                {d.name} ({d.value})
                            </span>
                        ))}
                    </div>
                </div>

                <div className="chart-card glass-card">
                    <h3 className="chart-title">By District</h3>
                    <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={districtData} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} />
                            <YAxis dataKey="name" type="category" width={80} tick={{ fill: '#64748b', fontSize: 11 }} />
                            <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, color: '#0f172a' }} />
                            <Bar dataKey="value" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* ─── Alerts & Correlations ─── */}
            <div className="bottom-grid">
                <div className="section-card glass-card">
                    <h3 className="section-title">Active Alerts</h3>
                    {alerts.length === 0 ? (
                        <p className="empty-text">No systemic alerts detected.</p>
                    ) : (
                        <div className="alert-list">
                            {alerts.slice(0, 5).map(alert => (
                                <div key={alert.id} className="alert-item">
                                    <div className="alert-severity-bar" style={{ background: SEVERITY_COLORS[alert.severity] }} />
                                    <div className="alert-content">
                                        <div className="alert-header">
                                            <span className={`badge badge-${alert.severity === 'critical' ? 'red' : alert.severity === 'high' ? 'amber' : 'blue'}`}>
                                                {alert.severity}
                                            </span>
                                            <span className="alert-complaints">{alert.complaintCount} complaints</span>
                                        </div>
                                        <h4 className="alert-title">{alert.title}</h4>
                                        <p className="alert-summary">{alert.summary}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="section-card glass-card">
                    <h3 className="section-title">Rule Correlations</h3>
                    {correlations.map(corr => (
                        <div key={corr.category} className="correlation-item">
                            <div className="correlation-header">
                                <span>{CATEGORY_ICONS[corr.category]} {CATEGORY_LABELS[corr.category]}</span>
                                <span className="badge badge-blue">{corr.totalComplaints} complaints</span>
                            </div>
                            {corr.violations.length > 0 ? (
                                <div className="violation-list">
                                    {corr.violations.map(v => (
                                        <div key={v.ruleId} className="violation-item">
                                            <span className="violation-title">{v.ruleTitle}</span>
                                            <div className="violation-meta">
                                                <span className="badge badge-red">{v.affectedComplaints} affected</span>
                                                <span className="confidence-bar">
                                                    <span className="confidence-fill" style={{ width: `${Math.round(v.confidence * 100)}%` }} />
                                                </span>
                                                <span className="confidence-text">{Math.round(v.confidence * 100)}%</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="empty-text">No violations detected</p>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
