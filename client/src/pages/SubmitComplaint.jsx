import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import './SubmitComplaint.css';

const CATEGORIES = [
    { id: 'ration_card', label: 'Ration Card', icon: '🍚', description: 'Food distribution, PDS shop issues' },
    { id: 'pension', label: 'Pension', icon: '👴', description: 'Old age, widow, disability pension' },
    { id: 'housing', label: 'Housing', icon: '🏠', description: 'PMAY, housing subsidy, construction' },
    { id: 'healthcare', label: 'Healthcare', icon: '🏥', description: 'PHC, medicines, hospital access' },
];

const DISTRICTS = {
    Maharashtra: ['Pune', 'Mumbai', 'Nagpur', 'Nashik', 'Thane', 'Kolhapur', 'Aurangabad'],
    Karnataka: ['Bengaluru', 'Mysuru', 'Hubli', 'Mangalore', 'Belagavi', 'Dharwad', 'Shimoga'],
};

export default function SubmitComplaint() {
    const { user } = useAuth();
    const [selected, setSelected] = useState('');
    const [description, setDescription] = useState('');
    const [state, setState] = useState(user?.state || 'Maharashtra');
    const [district, setDistrict] = useState(user?.district || '');
    const [files, setFiles] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    const handleFileChange = (e) => {
        const selected = Array.from(e.target.files).slice(0, 5);
        setFiles(selected);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selected || !description.trim() || !district) {
            setError('Please fill in all fields');
            return;
        }
        setError('');
        setSubmitting(true);
        try {
            const res = await api.submitComplaint({
                category: selected,
                description: description.trim(),
                district,
                state,
            });

            // Upload documents if any
            if (files.length > 0 && res.data?.id) {
                try {
                    const uploadRes = await api.uploadDocuments(res.data.id, files);
                    res.uploadedDocs = uploadRes.data?.uploaded || [];
                } catch (uploadErr) {
                    res.uploadError = uploadErr.message;
                }
            }

            setResult(res);
            setSelected('');
            setDescription('');
            setFiles([]);
        } catch (err) {
            setError(err.message || 'Submission failed. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setResult(null);
        setError('');
    };

    if (result) {
        return (
            <div className="page-container">
                <div className="success-screen animate-fade-in">
                    <div className="success-icon">✓</div>
                    <h2 className="success-title">Complaint Registered</h2>
                    <p className="success-subtitle">Your complaint has been analyzed by AI</p>

                    <div className="result-card glass-card">
                        <div className="result-row">
                            <span className="result-label">Complaint ID</span>
                            <span className="result-value mono">{result.data.id.slice(0, 12)}...</span>
                        </div>
                        <div className="result-row">
                            <span className="result-label">Category</span>
                            <span className="badge badge-blue">{result.data.category.replace('_', ' ')}</span>
                        </div>
                        <div className="result-row">
                            <span className="result-label">Status</span>
                            <span className="badge badge-green">{result.data.status}</span>
                        </div>
                        {result.data.verification && (
                            <div className="result-row">
                                <span className="result-label">Verification</span>
                                <span className={`badge ${result.data.verification.status === 'legitimate' ? 'badge-green' : result.data.verification.status === 'suspicious' ? 'badge-amber' : 'badge-red'}`}>
                                    {result.data.verification.label} ({Math.round(result.data.verification.score * 100)}%)
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Document Upload Results */}
                    {result.uploadedDocs && result.uploadedDocs.length > 0 && (
                        <div className="matched-rules glass-card">
                            <h3 className="matched-title">Uploaded Documents</h3>
                            <p className="matched-subtitle">AI analysis of your supporting documents:</p>
                            {result.uploadedDocs.map((doc, i) => (
                                <div key={i} className="rule-card">
                                    <h4 className="rule-name">{doc.fileName}</h4>
                                    <p className="rule-statute">{doc.analysis?.fileSize} · {doc.analysis?.extension}</p>
                                    <p className="rule-desc">{doc.analysis?.summary}</p>
                                    <div className="rule-meta">
                                        <span className="badge badge-blue">
                                            Relevance: {Math.round((doc.analysis?.relevanceScore || 0) * 100)}%
                                        </span>
                                        {doc.analysis?.documentType && (
                                            <span className="badge badge-purple">{doc.analysis.documentType.label}</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {result.matchedRules && result.matchedRules.length > 0 && (
                        <div className="matched-rules glass-card">
                            <h3 className="matched-title">Matched Legal Rules</h3>
                            <p className="matched-subtitle">Your complaint was automatically analyzed against known regulations:</p>
                            {result.matchedRules.map(rule => (
                                <div key={rule.id} className="rule-card">
                                    <h4 className="rule-name">{rule.title}</h4>
                                    <p className="rule-statute">{rule.statute}</p>
                                    <p className="rule-desc">{rule.description}</p>
                                    <div className="rule-meta">
                                        <span className="badge badge-purple">
                                            Confidence: {Math.round(rule.confidence * 100)}%
                                        </span>
                                        <span className="rule-keywords">
                                            Keywords: {rule.matchedKeywords.join(', ')}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <button className="btn btn-primary" onClick={resetForm}>
                        Submit Another Complaint
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Report an Issue</h1>
                    <p className="page-subtitle">Your complaint is analyzed by AI to detect systemic problems</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="submit-form">
                {/* Category Selection */}
                <div className="form-section">
                    <h3 className="section-label">1. Select Category</h3>
                    <div className="category-grid">
                        {CATEGORIES.map(cat => (
                            <button
                                key={cat.id}
                                type="button"
                                className={`category-card glass-card ${selected === cat.id ? 'selected' : ''}`}
                                onClick={() => setSelected(cat.id)}
                            >
                                <span className="category-icon">{cat.icon}</span>
                                <span className="category-label">{cat.label}</span>
                                <span className="category-desc">{cat.description}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* State & District */}
                <div className="form-section">
                    <h3 className="section-label">2. Location</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', maxWidth: '500px' }}>
                        <select className="form-select" value={state} onChange={e => { setState(e.target.value); setDistrict(''); }}>
                            <option value="Maharashtra">Maharashtra</option>
                            <option value="Karnataka">Karnataka</option>
                        </select>
                        <select className="form-select" value={district} onChange={e => setDistrict(e.target.value)}>
                            <option value="">Choose district...</option>
                            {(DISTRICTS[state] || []).map(d => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Description */}
                <div className="form-section">
                    <h3 className="section-label">3. Describe Your Issue</h3>
                    <textarea
                        className="form-textarea"
                        placeholder="Tell us what happened in your own words. Include details like dates, amounts, and offices involved..."
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        maxLength={2000}
                    />
                    <div className="char-count">{description.length} / 2000</div>
                </div>

                {/* Document Upload */}
                <div className="form-section">
                    <h3 className="section-label">4. Upload Documents (Optional)</h3>
                    <p className="category-desc" style={{ marginBottom: '0.75rem' }}>
                        Upload supporting evidence — ration cards, rejection letters, photos, receipts, etc.
                    </p>
                    <input
                        type="file"
                        multiple
                        accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.webp,.gif"
                        onChange={handleFileChange}
                        className="form-input"
                        style={{ padding: '8px' }}
                    />
                    {files.length > 0 && (
                        <div className="char-count" style={{ textAlign: 'left' }}>
                            {files.length} file(s) selected · {files.map(f => f.name).join(', ')}
                        </div>
                    )}
                </div>

                {error && <div className="form-error">{error}</div>}

                <div className="form-actions">
                    <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                        {submitting ? (
                            <><span className="loading-spinner-sm" /> Analyzing...</>
                        ) : (
                            <>Submit & Analyze</>
                        )}
                    </button>
                    <p className="privacy-note">
                        No personal data is stored. Your complaint is anonymized and used only for pattern detection.
                    </p>
                </div>
            </form>
        </div>
    );
}
