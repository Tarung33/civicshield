import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

const DISTRICTS = {
    Maharashtra: ['Pune', 'Mumbai', 'Nagpur', 'Nashik', 'Thane', 'Kolhapur', 'Aurangabad'],
    Karnataka: ['Bengaluru', 'Mysuru', 'Hubli', 'Mangalore', 'Belagavi', 'Dharwad', 'Shimoga'],
};

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({
        name: '',
        phone: '',
        aadhaarLast4: '',
        state: 'Maharashtra',
        district: '',
        password: '',
        confirmPassword: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    function update(field, value) {
        setForm(prev => ({ ...prev, [field]: value }));
        if (field === 'state') setForm(prev => ({ ...prev, district: '', state: value }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');

        if (form.password !== form.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (!/^\d{4}$/.test(form.aadhaarLast4)) {
            setError('Enter exactly 4 digits of your Aadhaar');
            return;
        }

        if (!/^\d{10}$/.test(form.phone)) {
            setError('Enter a valid 10-digit phone number');
            return;
        }

        if (form.password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setLoading(true);

        try {
            await register({
                name: form.name,
                phone: form.phone,
                aadhaarLast4: form.aadhaarLast4,
                district: form.district,
                state: form.state,
                password: form.password,
            });
            navigate('/');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-logo">CS</div>
                    <h1 className="auth-title">Create Account</h1>
                    <p className="auth-subtitle">Register for CivicShield</p>
                </div>

                <form className="auth-form" onSubmit={handleSubmit}>
                    {error && <div className="auth-error">{error}</div>}

                    <div className="auth-field">
                        <label>Full Name</label>
                        <input
                            type="text"
                            placeholder="As per Aadhaar card"
                            value={form.name}
                            onChange={e => update('name', e.target.value)}
                            required
                        />
                    </div>

                    <div className="auth-row">
                        <div className="auth-field">
                            <label>Phone Number</label>
                            <input
                                type="tel"
                                placeholder="10 digits"
                                value={form.phone}
                                onChange={e => update('phone', e.target.value)}
                                maxLength={10}
                                required
                            />
                        </div>
                        <div className="auth-field">
                            <label>Aadhaar (Last 4)</label>
                            <input
                                type="text"
                                placeholder="XXXX"
                                value={form.aadhaarLast4}
                                onChange={e => update('aadhaarLast4', e.target.value)}
                                maxLength={4}
                                required
                            />
                        </div>
                    </div>

                    <div className="auth-row">
                        <div className="auth-field">
                            <label>State</label>
                            <select value={form.state} onChange={e => update('state', e.target.value)}>
                                <option value="Maharashtra">Maharashtra</option>
                                <option value="Karnataka">Karnataka</option>
                            </select>
                        </div>
                        <div className="auth-field">
                            <label>District</label>
                            <select value={form.district} onChange={e => update('district', e.target.value)} required>
                                <option value="">Select district</option>
                                {(DISTRICTS[form.state] || []).map(d => (
                                    <option key={d} value={d}>{d}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="auth-row">
                        <div className="auth-field">
                            <label>Password</label>
                            <input
                                type="password"
                                placeholder="Min 6 chars"
                                value={form.password}
                                onChange={e => update('password', e.target.value)}
                                required
                            />
                        </div>
                        <div className="auth-field">
                            <label>Confirm Password</label>
                            <input
                                type="password"
                                placeholder="Re-enter"
                                value={form.confirmPassword}
                                onChange={e => update('confirmPassword', e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <button className="auth-btn" type="submit" disabled={loading}>
                        {loading ? 'Creating account...' : 'Create Account'}
                    </button>
                </form>

                <div className="auth-note">
                    Only the last 4 digits of your Aadhaar are stored for verification. Your full Aadhaar number is never saved.
                </div>

                <div className="auth-footer">
                    Already have an account? <Link to="/login">Sign In</Link>
                </div>
            </div>
        </div>
    );
}
