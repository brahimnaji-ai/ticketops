import { useState, createContext, useEffect, type ReactNode } from 'react';
import type { Session, Priority, TicketStatus } from './api';
import { ActionForm, go } from './ui';
import { Badge, Icon, Button, Input } from './components';
export { Icon };
export const Search = createContext<{term:string; revision:number}>({term:'',revision:0});
export function labelFor(value:string) {
  return value.charAt(0).toUpperCase()+value.slice(1).toLowerCase().replaceAll('_',' ');
}
function Brand() {
  return <a className="brand" href="#/tickets" aria-label="SmartDesk"><i><Icon name="layers"/></i><span>SmartDesk</span></a>;
}
export function Sidebar({session,route,compact,toggle}: {session:Session;route:string;compact:boolean;toggle:()=>void}) {
  const links = [
    ['tickets','ticket','Tickets'], ['notifications','bell','Notifications'], ['admin','settings-2','Administration']
  ] as const;
  return <aside className="sidebar"><Brand/>
    <Button className="collapse" aria-label={compact?'Expand sidebar':'Collapse sidebar'} aria-expanded={!compact} onClick={toggle}><Icon name="panel-left"/></Button>
    <nav aria-label="Workspace">{links.map(([key,icon,label])=>key==='admin' && session.role!=='ADMIN'?null:
      <a key={key} href={'#/'+key} aria-label={label} title={label} aria-current={route.startsWith('/'+key)?'page':undefined}>
        <Icon name={icon}/><span>{label}</span></a>)}</nav>
  </aside>;
}
export function WorkspaceShell({session,route,logout,children}: {
  session:Session|null;route:string;logout:()=>Promise<void>;children:ReactNode;
}) {
  const [compact,setCompact]=useState(false);
  const [dark,setDark]=useState(()=>localStorage.theme ? localStorage.theme==='dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  const [search,setSearch]=useState({term:'',revision:0});
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';},[dark]);
  useEffect(()=>setSearch({term:'',revision:0}),[session?.userId]);
  useEffect(()=>{if(route!=='/tickets') setSearch({term:'',revision:0});},[route]);
  const theme=<Button aria-label="Dark mode" aria-pressed={dark} onClick={()=>{localStorage.theme=dark?'light':'dark';setDark(!dark);}}>
    <Icon name={dark?'sun':'moon'}/></Button>;
  if(!session || session.mustChangePassword) return <main className="auth-main">
    <header><Brand/>{theme}</header>{children}{session && <ActionForm label="Sign out" onSubmit={logout}/>}</main>;
  return <div className={'workspace'+(compact?' compact':'')}>
    <Sidebar session={session} route={route} compact={compact} toggle={()=>setCompact(!compact)}/>
    <div className="workspace-body">
      <header className="topbar">
        <form role="search" key={session.userId} onSubmit={e=>{
          e.preventDefault();
          setSearch({term:String(new FormData(e.currentTarget).get('q')).trim(),revision:search.revision+1});
          if(route!=='/tickets') go('/tickets');
          e.currentTarget.reset();
        }}><Icon name="search"/><Input name="q" type="search" aria-label="Search tickets by title" placeholder="Search tickets" maxLength={200}/></form>
        {theme}<a href="#/notifications" aria-label="Notifications"><Icon name="bell"/></a>
        <div className="identity"><i>{session.email[0].toUpperCase()}</i><span>{session.email}<small>{labelFor(session.role)}</small></span></div>
        <ActionForm label="Sign out" onSubmit={logout}/>
      </header>
      <Search.Provider value={search}><main className="workspace-main">{children}</main></Search.Provider>
    </div>
  </div>;
}
export function StatusBadge({status}:{status:TicketStatus}) {
  return <Badge tone={'status '+status}><i/>{labelFor(status)}</Badge>;
}
export function PriorityBadge({priority}:{priority:Priority|null}) {
  return <Badge tone={priority||'none'}>{priority?labelFor(priority):'Unclassified'}</Badge>;
}
