import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import './Sidebar.css';

export default function Sidebar() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);

    useEffect(() => {
        api.getSummary().then(res => setStats(res.data)).catch(() => { });
    }, []);

    const role = user?.role || 'citizen';

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <div className="sidebar-logo">
                    <div className="logo-shield">CS</div>
                    <div>
                        <h1 className="logo-text">CivicShield</h1>
                        <p className="logo-tagline">
                            {role === 'admin' ? 'Admin Panel' : role === 'officer' ? 'Officer Panel' : 'Citizen Portal'}
                        </p>
                    </div>
                </div>
            </div>

            <nav className="sidebar-nav">
                <NavLink to="/" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} end>
                    <span className="sidebar-icon">◈</span>
                    <span>Dashboard</span>
                </NavLink>

                {/* Citizen-only: Report Issue */}
                {role === 'citizen' && (
                    <NavLink to="/submit" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="sidebar-icon">+</span>
                        <span>Report Issue</span>
                    </NavLink>
                )}

                {/* Everyone sees complaint tracker */}
                <NavLink to="/complaints" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                    <span className="sidebar-icon">≡</span>
                    <span>{role === 'citizen' ? 'My Complaints' : 'All Complaints'}</span>
                </NavLink>

                {/* Officer & Admin: Alerts */}
                {(role === 'officer' || role === 'admin') && (
                    <NavLink to="/alerts" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="sidebar-icon">!</span>
                        <span>Alerts & Evidence</span>
                    </NavLink>
                )}
            </nav>

            {/* Stats section — admin and officer only */}
            {(role === 'admin' || role === 'officer') && stats && (
                <div className="sidebar-stats">
                    <h3 className="sidebar-stats-title">
                        {role === 'admin' ? 'System Stats' : 'District Stats'}
                    </h3>
                    <div className="stat-item">
                        <span className="stat-label">Total Complaints</span>
                        <span className="stat-value">{stats.totalComplaints}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">Active Cases</span>
                        <span className="stat-value text-amber">{stats.activeComplaints}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">Resolved</span>
                        <span className="stat-value text-green">{stats.resolvedPercentage}%</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">Systemic Alerts</span>
                        <span className="stat-value text-red">{stats.systemicClusters}</span>
                    </div>
                </div>
            )}

            <div className="sidebar-footer">
                {user && (
                    <>
                        <div className="sidebar-footer-badge">
                            <span style={{
                                display: 'inline-block',
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                background: role === 'admin' ? '#ef4444' : role === 'officer' ? '#3b82f6' : '#10b981',
                                marginRight: '6px',
                            }} />
                            {user.name}
                        </div>
                        <p className="sidebar-footer-text">
                            {role.charAt(0).toUpperCase() + role.slice(1)} · {user?.district}, {user?.state}
                        </p>
                    </>
                )}
            </div>
        </aside>
    );
}
