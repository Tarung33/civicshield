import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const API = 'http://localhost:5000/api';

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('civicshield_token'));
    const [loading, setLoading] = useState(true);

    // Auto-login on mount if token exists
    useEffect(() => {
        if (token) {
            fetch(`${API}/auth/me`, {
                headers: { Authorization: `Bearer ${token}` },
            })
                .then(r => r.json())
                .then(res => {
                    if (res.success) setUser(res.data);
                    else { setToken(null); localStorage.removeItem('civicshield_token'); }
                })
                .catch(() => { setToken(null); localStorage.removeItem('civicshield_token'); })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    async function login(phone, password) {
        const res = await fetch(`${API}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Login failed');
        localStorage.setItem('civicshield_token', data.data.token);
        setToken(data.data.token);
        setUser(data.data.user);
        return data.data.user;
    }

    async function register({ name, phone, aadhaarLast4, district, state, password }) {
        const res = await fetch(`${API}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, phone, aadhaarLast4, district, state, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Registration failed');
        localStorage.setItem('civicshield_token', data.data.token);
        setToken(data.data.token);
        setUser(data.data.user);
        return data.data.user;
    }

    function logout() {
        localStorage.removeItem('civicshield_token');
        setToken(null);
        setUser(null);
    }

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout, isAuthenticated: !!user }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
