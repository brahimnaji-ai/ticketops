import { statuses, type Page, type Ticket } from './api';
import { Card, Icon } from './components';
import { labelFor } from './workspace';

export function Dashboard({data}:{data:Page<Ticket>}) {
  const rows=data.content;
  const counts=statuses.map(s=>rows.filter(t=>t.status===s).length);
  const days=Array.from({length:7},(_,i)=>{
    const day=new Date();
    day.setDate(day.getDate()-6+i);
    return {label:day.toLocaleDateString(undefined,{month:'short',day:'numeric'}),
      count:rows.filter(t=>new Date(t.createdAt).toDateString()===day.toDateString()).length};
  });
  const peak=Math.max(1,...days.map(d=>d.count));
  const metrics=[
    ['inbox','Matching tickets',data.totalElements],
    ['circle-dashed','Open',counts[0]],
    ['clock','In progress',counts[2]],
    ['circle-check','Resolved',counts[3]]
  ] as const;
  return <section aria-label="Queue overview">
    <div className="metrics">{metrics.map(([icon,label,value],i)=>
      <Card key={label}><span><Icon name={icon}/>{label}</span><strong>{value}</strong>
        <small>{i?'This page':'All pages'}</small></Card>)}</div>
    <div className="charts">
      <Card><h2>By status <small>This page</small></h2>
        {statuses.map((s,i)=><div className="bar" key={s}>{labelFor(s)}
          <progress aria-label={labelFor(s)} max={rows.length||1} value={counts[i]}/><b>{counts[i]}</b></div>)}
      </Card>
      <Card><h2>Tickets created <small>This page · 7 days</small></h2>
        <div className="days">{days.map(d=><div key={d.label}><b>{d.count}</b>
          <svg viewBox="0 0 28 90" aria-hidden="true"><rect x="1" width="26" rx="4" y={90-90*d.count/peak} height={90*d.count/peak}/></svg>
          <small>{d.label}</small></div>)}</div>
      </Card>
    </div>
  </section>;
}
