import { useEffect, useState } from 'react';
import { api, errorText } from './api';
import { Notice } from './ui';

type Recommendation = {
  suggestedCategoryCode: string;
  suggestedPriority: string;
  summary: string;
  suggestedActions: string[];
  confidence: number;
};
type Analysis = { enabled: boolean; status: string; recommendation: Recommendation | null };

export function TechnicianRecommendation({ ticketId }: { ticketId: number }) {
  const path = '/tickets/' + ticketId + '/recommendation';
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api.get<Analysis>(path).then(result => { if (active) setAnalysis(result); })
      .catch(e => { if (active) setError(errorText(e)); });
    return () => { active = false; };
  }, [path]);

  useEffect(() => {
    if (!analysis?.enabled || !['PENDING', 'PROCESSING'].includes(analysis.status)) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const result = await api.get<Analysis>(path);
        if (!active) return;
        setAnalysis(result); setError('');
        if (['PENDING', 'PROCESSING'].includes(result.status)) timer = setTimeout(poll, 3000);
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

  const processing = analysis && ['PENDING', 'PROCESSING'].includes(analysis.status);
  const result = analysis?.recommendation;
  return <section className="card">
    <h2>AI recommendation</h2>
    <p>Generate advisory troubleshooting suggestions for this ticket.</p>
    {error && <Notice>{error}</Notice>}
    {analysis && !analysis.enabled && <Notice kind="info">AI recommendations are disabled.</Notice>}
    {processing && <Notice kind="info">Analysis is in progress.</Notice>}
    {analysis?.status === 'FAILED' && <Notice>Analysis failed. You can try again.</Notice>}
    {result && <div>
      <p><strong>Suggested category</strong> {result.suggestedCategoryCode}</p>
      <p><strong>Suggested priority</strong> {result.suggestedPriority}</p>
      <p><strong>Summary</strong> {result.summary}</p>
      <strong>Suggested actions</strong>
      <ul>{result.suggestedActions.map((action, index) => <li key={index}>{action}</li>)}</ul>
      <p><strong>Model confidence</strong> {Math.round(result.confidence * 100)}%</p>
    </div>}
    <button type="button" disabled={!analysis?.enabled || submitting || !!processing} onClick={generate}>
      {submitting || processing ? 'Generating…' : result ? 'Generate again' : 'Generate recommendation'}
    </button>
  </section>;
}
