import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import SubmitComplaint from './pages/SubmitComplaint';
import ComplaintTracker from './pages/ComplaintTracker';
import AlertsEvidence from './pages/AlertsEvidence';
import Login from './pages/Login';
import Register from './pages/Register';

function ProtectedLayout() {
    const { isAuthenticated, loading, user } = useAuth();

    if (loading) {
        return (
            <div className="auth-page">
                <div style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading...</div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    const role = user?.role || 'citizen';

    return (
        <div className="app-layout">
            <Sidebar />
            <div style={{ flex: 1 }}>
                <Navbar />
                <main className="main-content">
                    <Routes>
                        <Route path="/" element={<Dashboard />} />

                        {/* Citizen can submit complaints */}
                        {role === 'citizen' && (
                            <Route path="/submit" element={<SubmitComplaint />} />
                        )}

                        {/* Everyone can track complaints */}
                        <Route path="/complaints" element={<ComplaintTracker />} />

                        {/* Officers and admin can view alerts */}
                        {(role === 'officer' || role === 'admin') && (
                            <Route path="/alerts" element={<AlertsEvidence />} />
                        )}

                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/*" element={<ProtectedLayout />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
