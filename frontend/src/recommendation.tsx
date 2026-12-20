import { useEffect, useState } from 'react';
import { api, errorText, type Priority } from './api';
import { Notice } from './ui';
import { Icon, labelFor, PriorityBadge } from './workspace';

type Recommendation = {
  suggestedCategoryCode: string;
  suggestedPriority: Priority;
  summary: string;
  suggestedActions: string[];
  confidence: number | null;
};
type Analysis = { enabled: boolean; status: string; recommendation: Recommendation | null };
const pending = (status: string) => status === 'PENDING' || status === 'PROCESSING';

export function TechnicianRecommendation({ ticketId }: { ticketId: number }) {
  const path = '/tickets/' + ticketId + '/recommendation';
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [revision, retry] = useState(0);

  useEffect(() => {
    let active = true;
    api.get<Analysis>(path).then(result => { if (active) { setAnalysis(result); setError(''); } })
      .catch(e => { if (active) setError(errorText(e)); });
    return () => { active = false; };
  }, [path, revision]);

  useEffect(() => {
    if (!analysis?.enabled || !pending(analysis.status)) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const result = await api.get<Analysis>(path);
        if (!active) return;
        setAnalysis(result); setError('');
        if (pending(result.status)) timer = setTimeout(poll, 3000);
      } catch (e) {
        if (active) { setError(errorText(e)); timer = setTimeout(poll, 5000); }
      }
    }
    timer = setTimeout(poll, 3000);
    return () => { active = false; clearTimeout(timer); };
  }, [path, analysis?.enabled, analysis?.status]);

  async function generate() {
    setSubmitting(true); setError('');
    try { setAnalysis(await api.write<Analysis>('POST', path)); }
    catch (e) { setError(errorText(e)); }
    finally { setSubmitting(false); }
  }
  const processing = !!analysis && pending(analysis.status);
  const result = analysis?.recommendation;
  return <section className="card ai-panel">
    <div className="panel-kicker"><Icon name="shield-check" /> Technician tools</div>
    <h2>AI recommendation</h2><p className="muted">Advisory troubleshooting suggestions. Ticket decisions remain with the team.</p>
    {!analysis && !error && <p role="status">Loading recommendation status…</p>}
    {error && <Notice>{error}</Notice>}
    {error && !analysis && <button className="secondary" onClick={() => retry(v => v + 1)}>Retry</button>}
    {analysis && !analysis.enabled && <Notice kind="info">AI recommendations are disabled.</Notice>}
    {processing && <Notice kind="info"><span className="spinner" aria-hidden="true" /> Analysis in progress.</Notice>}
    {analysis?.status === 'FAILED' && <Notice>Analysis failed. You can request another recommendation.</Notice>}
    {result && <div className="recommendation-result">
      <div className="suggestion-meta"><span><small>Suggested category</small><strong>{labelFor(result.suggestedCategoryCode)}</strong></span>
        <span><small>Suggested priority</small><PriorityBadge priority={result.suggestedPriority} /></span></div>
      <h3>Summary</h3><p className="preserve">{result.summary}</p>
      <h3>Suggested actions</h3><ul>{result.suggestedActions.map((action, index) => <li key={index}>{action}</li>)}</ul>
      {result.confidence != null && <small>Model confidence · {Math.round(result.confidence * 100)}%</small>}
    </div>}
    <button type="button" disabled={!analysis?.enabled || submitting || processing} onClick={generate}>
      {submitting || processing ? 'Generating…' : result || analysis?.status === 'FAILED' ? 'Generate again' : 'Generate recommendation'}
    </button>
  </section>;
}
