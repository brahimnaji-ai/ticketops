import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Modal } from './components';
import { api, errorText } from './api';

export function Notice({ children, kind = 'error' }: { children: ReactNode; kind?: 'error' | 'success' | 'info' }) {
  const [visible,show]=useState(true);
  useEffect(()=>{
    if(kind!=='success') return;
    show(true);
    const timer=setTimeout(()=>show(false),4000);
    return ()=>clearTimeout(timer);
  },[children,kind]);
  if(!visible && kind==='success') return null;
  return <div className={'notice ' + kind} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>;
}
export function Loading() { return <p role="status">Loading…</p>; }
export function Empty({ children = 'No results found.' }: { children?: ReactNode }) { return <p className="muted">{children}</p>; }
export function useResource<T>(path: string | null, revision = 0) {
  const key = path === null ? null : path + '|' + revision;
  const [state, setState] = useState<{ key: string; data?: T; error?: string } | null>(null);
  useEffect(() => {
    if (!path || !key) return;
    let active = true;
    api.get<T>(path).then(data => { if (active) setState({ key, data }); })
      .catch(error => { if (active) setState({ key, error: errorText(error) }); });
    return () => { active = false; };
  }, [path, key]);
  return state?.key === key ? state : { data: undefined, error: undefined };
}
export function Resource<T>({ state, children }: { state: { data?: T; error?: string }; children: (data: T) => ReactNode }) {
  if (state.error) return <Notice>{state.error}</Notice>;
  if (state.data === undefined) return <Loading />;
  return <>{children(state.data)}</>;
}
export function ActionForm({ children, onSubmit, label, confirm, danger = false }: {
  children?: ReactNode; onSubmit: (data: FormData) => Promise<void>; label: string; confirm?: string; danger?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pending,setPending]=useState<FormData|null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    if(confirm) { setPending(data); return; }
    await execute(data);
  }
  async function execute(data: FormData) {
    setBusy(true); setError('');
    try { await onSubmit(data); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="action-form">
    <fieldset disabled={busy}>{children}<Button className={danger ? 'danger' : ''} type="submit">{busy ? 'Working…' : label}</Button></fieldset>
    {pending && confirm && <Modal action={label} message={confirm} close={ok=>{
      setPending(null);
      if(ok) void execute(pending);
    }}/>}
    {error && <Notice>{error}</Notice>}
  </form>;
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  const [issue,setIssue]=useState('');
  function validate(target: EventTarget) {
    if(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)
      setIssue(target.validationMessage);
  }
  return <label className="field" onInvalid={e=>validate(e.target)} onInput={e=>{if(issue) validate(e.target);}}>
    <span>{label}</span>{children}{issue && <small role="alert" className="error">{issue}</small>}
  </label>;
}
export function Pager({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  if(total < 2 && page === 0) return null;
  return <div className="pager"><button type="button" disabled={page === 0} onClick={() => onChange(page - 1)}>Previous</button>
    <span>Page {page + 1} of {Math.max(1, total)}</span><button type="button" disabled={page + 1 >= total} onClick={() => onChange(page + 1)}>Next</button></div>;
}
export function go(path: string) { window.location.hash = '#' + path; }
export function text(data: FormData, key: string) { return String(data.get(key) ?? '').trim(); }
