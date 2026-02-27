import { useState, useEffect } from 'react';
import { api } from '../api/client';
import './AlertsEvidence.css';

const SEVERITY_COLORS = {
    low: '#06b6d4', medium: '#f59e0b', high: '#f97316', critical: '#ef4444',
};
const SEVERITY_BADGE = {
    low: 'cyan', medium: 'amber', high: 'amber', critical: 'red',
};

export default function AlertsEvidence() {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [expandedId, setExpandedId] = useState(null);

    useEffect(() => { loadAlerts(); }, []);

    async function loadAlerts() {
        try {
            const res = await api.getAlerts();
            setAlerts(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    async function handleGenerate() {
        setGenerating(true);
        try {
            await api.generateAlerts();
            await loadAlerts();
        } catch (err) {
            console.error(err);
        } finally {
            setGenerating(false);
        }
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Alerts & Evidence</h1>
                    <p className="page-subtitle">AI-generated systemic alerts with explainable evidence reports</p>
                </div>
                <button className="btn btn-primary" onClick={handleGenerate} disabled={generating}>
                    {generating ? '⏳ Analyzing...' : '🔄 Run Analysis'}
                </button>
            </div>

            {loading ? (
                <div className="loading-state"><div className="loading-spinner" /><p>Loading alerts...</p></div>
            ) : alerts.length === 0 ? (
                <div className="empty-state glass-card">
                    <div className="empty-icon">🔍</div>
                    <h3>No Systemic Alerts Detected</h3>
                    <p>The system has not yet detected complaint patterns exceeding thresholds. Click "Run Analysis" to trigger evaluation.</p>
                </div>
            ) : (
                <div className="alerts-grid">
                    {alerts.map(alert => (
                        <div key={alert.id} className={`alert-card-full glass-card ${expandedId === alert.id ? 'expanded' : ''}`}>
                            <div className="alert-card-header" onClick={() => setExpandedId(expandedId === alert.id ? null : alert.id)}>
                                <div className="alert-severity-indicator" style={{ background: SEVERITY_COLORS[alert.severity] }} />
                                <div className="alert-card-info">
                                    <div className="alert-card-badges">
                                        <span className={`badge badge-${SEVERITY_BADGE[alert.severity]}`}>{alert.severity}</span>
                                        <span className="badge badge-blue">{alert.category.replace('_', ' ')}</span>
                                        <span className="alert-card-loc">📍 {alert.district}</span>
                                    </div>
                                    <h3 className="alert-card-title">{alert.title}</h3>
                                    <p className="alert-card-summary">{alert.summary}</p>
                                    <div className="alert-card-meta">
                                        <span>📊 {alert.complaintCount} complaints</span>
                                        <span>⚖️ {alert.violatedRules?.length || 0} rules violated</span>
                                        <span>🎯 {Math.round(alert.confidenceScore * 100)}% confidence</span>
                                    </div>
                                </div>
                                <span className={`expand-icon ${expandedId === alert.id ? 'rotated' : ''}`}>▼</span>
                            </div>

                            {expandedId === alert.id && (
                                <div className="alert-evidence animate-fade-in">
                                    {/* Explanation */}
                                    <div className="evidence-section">
                                        <h4>🧠 Why This Alert Was Generated</h4>
                                        <div className="explanation-content">
                                            {alert.explanation?.split('\n\n').map((p, i) => (
                                                <p key={i} dangerouslySetInnerHTML={{ __html: p.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/_(.*?)_/g, '<em>$1</em>') }} />
                                            ))}
                                        </div>
                                    </div>

                                    {/* Violated Rules */}
                                    {alert.violatedRules?.length > 0 && (
                                        <div className="evidence-section">
                                            <h4>⚖️ Violated Rules</h4>
                                            {alert.violatedRules.map(r => (
                                                <div key={r.ruleId} className="evidence-rule">
                                                    <div className="evidence-rule-header">
                                                        <strong>{r.title}</strong>
                                                        <span className="badge badge-red">{Math.round(r.confidence * 100)}%</span>
                                                    </div>
                                                    <p className="evidence-statute">{r.statute}</p>
                                                    <p>{r.description}</p>
                                                    <p className="evidence-penalty">⚠️ Penalty: {r.penalty}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Entitlement Info */}
                                    {alert.entitlement && (
                                        <div className="evidence-section">
                                            <h4>📋 Entitlement Details</h4>
                                            <div className="entitlement-box">
                                                <strong>{alert.entitlement.schemeName}</strong>
                                                <ul>{alert.entitlement.entitlements.map((e, i) => <li key={i}>{e}</li>)}</ul>
                                                <p className="sla-info">SLA: Delivery within {alert.entitlement.sla.deliveryDays} days · Response within {alert.entitlement.sla.responseHours} hours</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Recommended Actions */}
                                    {alert.recommendedActions?.length > 0 && (
                                        <div className="evidence-section">
                                            <h4>✅ Recommended Actions</h4>
                                            <ol className="actions-list">
                                                {alert.recommendedActions.map((a, i) => <li key={i}>{a}</li>)}
                                            </ol>
                                        </div>
                                    )}

                                    {/* Evidence IDs */}
                                    <div className="evidence-section">
                                        <h4>🔗 Linked Complaints ({alert.evidenceIds?.length})</h4>
                                        <div className="evidence-ids">
                                            {alert.evidenceIds?.map(id => (
                                                <span key={id} className="evidence-id-tag">#{id.slice(0, 8)}</span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* RAG Analysis */}
                                    {alert.ragAnalysis && (
                                        <div className="evidence-section rag-section">
                                            <h4>🤖 RAG Grounded Analysis</h4>
                                            <div className="rag-badges">
                                                <span className={`badge badge-${alert.ragAnalysis.violationDetected ? 'red' : 'cyan'}`}>
                                                    {alert.ragAnalysis.violationDetected ? '⚠ Violation Detected' : '✓ No Violation'}
                                                </span>
                                                {alert.ragAnalysis.isSystemic && (
                                                    <span className="badge badge-amber">🔴 Systemic Alert</span>
                                                )}
                                                <span className="badge badge-blue">
                                                    {alert.ragAnalysis.matchedRuleCount} rules matched
                                                </span>
                                                <span className="badge badge-cyan">
                                                    🎯 {Math.round(alert.ragAnalysis.confidenceScore * 100)}% confidence
                                                </span>
                                            </div>

                                            {/* RAG Explanation */}
                                            <div className="rag-explanation">
                                                {alert.ragAnalysis.explanation?.split('\n').map((line, i) => {
                                                    if (line.startsWith('[')) {
                                                        const label = line.match(/\[(.*?)\]/)?.[1] || '';
                                                        const rest = line.replace(/\[.*?\]\s*/, '');
                                                        return (
                                                            <div key={i} className="rag-line">
                                                                <span className="rag-label">{label}</span>
                                                                <span className="rag-text">{rest}</span>
                                                            </div>
                                                        );
                                                    }
                                                    if (line.trim().startsWith('•') || line.trim().match(/^\d+\./)) {
                                                        return <div key={i} className="rag-line rag-indent">{line}</div>;
                                                    }
                                                    return line.trim() ? <div key={i} className="rag-line">{line}</div> : null;
                                                })}
                                            </div>

                                            {/* Evidence Summary */}
                                            <div className="rag-summary-box">
                                                <strong>📄 Evidence Summary</strong>
                                                <p>{alert.ragAnalysis.evidenceSummary}</p>
                                            </div>

                                            {/* Retrieval Trace */}
                                            {alert.ragAnalysis.retrievalTrace && (
                                                <div className="rag-trace">
                                                    <strong>🔎 Retrieval Trace</strong>
                                                    <div className="trace-grid">
                                                        <div className="trace-item">
                                                            <span className="trace-label">Legal Rules</span>
                                                            <span className="trace-value">{alert.ragAnalysis.retrievalTrace.legal?.totalRetrieved || 0} retrieved</span>
                                                            <span className="trace-time">{alert.ragAnalysis.retrievalTrace.legal?.retrievalTimeMs || 0}ms</span>
                                                        </div>
                                                        <div className="trace-item">
                                                            <span className="trace-label">Entitlements</span>
                                                            <span className="trace-value">{alert.ragAnalysis.retrievalTrace.entitlement?.entitlementFound ? 'Found' : 'N/A'}</span>
                                                            <span className="trace-time">{alert.ragAnalysis.retrievalTrace.entitlement?.retrievalTimeMs || 0}ms</span>
                                                        </div>
                                                        <div className="trace-item">
                                                            <span className="trace-label">Similar Complaints</span>
                                                            <span className="trace-value">{alert.ragAnalysis.retrievalTrace.complaints?.similarFound || 0} found</span>
                                                            <span className="trace-time">{alert.ragAnalysis.retrievalTrace.complaints?.retrievalTimeMs || 0}ms</span>
                                                        </div>
                                                    </div>
                                                    <div className="trace-total">
                                                        Total retrieval: {alert.ragAnalysis.retrievalTrace.totalRetrievalTimeMs || 0}ms
                                                    </div>
                                                </div>
                                            )}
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
