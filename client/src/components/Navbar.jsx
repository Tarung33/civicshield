import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
    const { user, logout } = useAuth();
    const role = user?.role || 'citizen';

    return (
        <nav className="navbar">
            <div className="navbar-left">
                <div className="navbar-brand">
                    <span className="brand-text">CivicShield</span>
                </div>
            </div>
            <div className="navbar-center">
                <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
                    <span className="nav-icon">◈</span> Dashboard
                </NavLink>
                {role === 'citizen' && (
                    <NavLink to="/submit" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <span className="nav-icon">+</span> Report
                    </NavLink>
                )}
                <NavLink to="/complaints" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <span className="nav-icon">≡</span> {role === 'citizen' ? 'My Complaints' : 'Complaints'}
                </NavLink>
                {(role === 'officer' || role === 'admin') && (
                    <NavLink to="/alerts" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <span className="nav-icon">!</span> Alerts
                    </NavLink>
                )}
            </div>
            <div className="navbar-right">
                {user && (
                    <>
                        <span className="badge badge-blue" style={{ fontSize: '11px' }}>
                            {role}
                        </span>
                        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                            {user.name}
                        </span>
                        <button
                            className="btn btn-sm btn-secondary"
                            onClick={logout}
                            style={{ fontSize: '11px', padding: '2px 10px' }}
                        >
                            Sign Out
                        </button>
                    </>
                )}
            </div>
        </nav>
    );
}
