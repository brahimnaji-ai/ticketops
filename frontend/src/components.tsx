import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';

// Lucide SVGs from lucide-icons/lucide. See Lucide-LICENSE.txt.
const paths = {
  'bell': <><path d="M10.268 21a2 2 0 0 0 3.464 0" />
  <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" /></>,
  'ticket': <><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
  <path d="M13 5v2" />
  <path d="M13 17v2" />
  <path d="M13 11v2" /></>,
  'settings-2': <><path d="M14 17H5" />
  <path d="M19 7h-9" />
  <circle cx="17" cy="17" r="3" />
  <circle cx="7" cy="7" r="3" /></>,
  'log-out': <><path d="m16 17 5-5-5-5" />
  <path d="M21 12H9" />
  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /></>,
  'plus': <><path d="M5 12h14" />
  <path d="M12 5v14" /></>,
  'list-filter': <><path d="M2 5h20" />
  <path d="M6 12h12" />
  <path d="M9 19h6" /></>,
  'chevron-right': <><path d="m9 18 6-6-6-6" /></>,
  'clock': <><circle cx="12" cy="12" r="10" />
  <path d="M12 6v6l4 2" /></>,
  'shield-check': <><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
  <path d="m9 12 2 2 4-4" /></>,
  'panel-left': <><rect width="18" height="18" x="3" y="3" rx="2" />
  <path d="M9 3v18" /></>,
  'search': <><path d="m21 21-4.34-4.34" />
  <circle cx="11" cy="11" r="8" /></>,
  'sun': <><circle cx="12" cy="12" r="4" />
  <path d="M12 2v2" />
  <path d="M12 20v2" />
  <path d="m4.93 4.93 1.41 1.41" />
  <path d="m17.66 17.66 1.41 1.41" />
  <path d="M2 12h2" />
  <path d="M20 12h2" />
  <path d="m6.34 17.66-1.41 1.41" />
  <path d="m19.07 4.93-1.41 1.41" /></>,
  'moon': <><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" /></>,
  'layers': <><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />
  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />
  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" /></>,
  'inbox': <><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
  <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11" /></>,
  'circle-dashed': <><path d="M10.1 2.182a10 10 0 0 1 3.8 0" />
  <path d="M13.9 21.818a10 10 0 0 1-3.8 0" />
  <path d="M17.609 3.721a10 10 0 0 1 2.69 2.7" />
  <path d="M2.182 13.9a10 10 0 0 1 0-3.8" />
  <path d="M20.279 17.609a10 10 0 0 1-2.7 2.69" />
  <path d="M21.818 10.1a10 10 0 0 1 0 3.8" />
  <path d="M3.721 6.391a10 10 0 0 1 2.7-2.69" />
  <path d="M6.391 20.279a10 10 0 0 1-2.69-2.7" /></>,
  'circle-check': <><circle cx="12" cy="12" r="10" />
  <path d="m16 9-5.5 5.5L8 12" /></>,
  'chart-no-axes-column': <><path d="M5 21v-6" />
  <path d="M12 21V3" />
  <path d="M19 21V9" /></>,
};
export function Icon({name}: {name: keyof typeof paths}) {
  return <svg aria-hidden="true" className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
export function Button(props: ComponentProps<'button'>) { return <button type="button" {...props}/>; }
export function Input(props: ComponentProps<'input'>) { return <input {...props}/>; }
export function Card({className='', ...props}: ComponentProps<'section'>) {
  return <section className={'card '+className} {...props}/>;
}
export function Badge({tone,children}: {tone:string;children:ReactNode}) {
  return <span className={'badge '+tone}>{children}</span>;
}
export function Table({columns,children}: {columns:string[];children:ReactNode}) {
  return <div className="table-wrap" tabIndex={0} role="region" aria-label="Tickets">
    <table><thead><tr>{columns.map(c=><th scope="col" key={c}>{c}</th>)}</tr></thead><tbody>{children}</tbody></table>
  </div>;
}
export function Modal({message,action,close}: {message:string;action:string;close:(ok:boolean)=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=ref.current!; dialog.showModal(); return ()=>dialog.close();},[]);
  return <dialog ref={ref} aria-labelledby="confirm-title" onCancel={()=>close(false)}>
    <h2 id="confirm-title">{message}</h2>
    <div className="actions"><Button autoFocus onClick={()=>close(false)}>Cancel</Button>
      <Button className="danger" onClick={()=>close(true)}>{action}</Button></div>
  </dialog>;
}
