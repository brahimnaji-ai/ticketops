import { useState } from 'react';
import { api, dateText, type Notification, type Page } from './api';
import { ActionForm, Empty, Notice, Pager, Resource, useResource } from './ui';
import { Icon, labelFor } from './workspace';

export function Notifications() {
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(0);
  const [revision, refresh] = useState(0);
  const [success, setSuccess] = useState('');
  const params = new URLSearchParams({ page: String(page), size: '20' });
  if (filter) params.set('readStatus', filter);
  const state = useResource<Page<Notification>>('/notifications?' + params, revision);
  return <>
    <div className="page-heading"><div><div className="eyebrow">Workspace</div><h1>Notifications</h1>
      <p>Updates on tickets and workspace activity.</p></div>
      <label className="compact-select">Read status <select value={filter} onChange={e => { setFilter(e.target.value); setPage(0); setSuccess(''); }}>
        <option value="">All</option><option value="UNREAD">Unread</option><option value="READ">Read</option>
      </select></label>
    </div>
    {success && <Notice kind="success">{success}</Notice>}
    <section className="ticket-panel" aria-label="Notification list">
      <div className="panel-heading"><h2>Inbox</h2>{state.data && <span className="result-count">{state.data.totalElements} results</span>}</div>
      <Resource state={state}>{result => <>
        {result.content.length === 0 && <Empty>No notifications to show.</Empty>}
        {result.content.map(n => <article className={'notification-row ' + (n.readStatus === 'UNREAD' ? 'unread' : '')} key={n.notificationId}>
          <span className="notification-icon"><Icon name="bell" /></span>
          <div className="notification-body"><div className="entry-heading"><strong>{labelFor(n.eventType)}</strong>
            <span className="record-state">{n.readStatus === 'UNREAD' ? 'Unread' : 'Read'}</span></div>
            <small>{dateText(n.createdAt)}</small><p className="preserve">{n.message}</p>
            {n.ticketId != null && <a href={'#/tickets/' + n.ticketId}>Open ticket #{n.ticketId}</a>}
          </div>
          {n.readStatus === 'UNREAD' && <ActionForm label="Mark as read" onSubmit={async () => {
            await api.write('PUT', '/notifications/' + n.notificationId + '/read');
            setSuccess('Notification marked as read.'); refresh(v => v + 1);
          }} />}
        </article>)}
        <Pager page={page} total={result.totalPages} onChange={setPage} />
      </>}</Resource>
    </section>
  </>;
}
