import { useContext, useState, type FormEvent } from 'react';
import { api, dateText, priorities, statuses, type Category, type Comment, type History, type Page, type Session, type Ticket, type User } from './api';
import { ActionForm, Empty, Field, Notice, Pager, Resource, go, text, useResource } from './ui';
import { ticketActions } from './ticket-actions';
import { TechnicianRecommendation } from './recommendation';
import { Dashboard } from './dashboard';
import { Table } from './components';
import { Search, Icon, StatusBadge, PriorityBadge, labelFor } from './workspace';

export function TicketList({ session }: { session: Session }) {
  const [page, setPage] = useState(0);
  const [filters, setFilters] = useState(new URLSearchParams());
  const query = useContext(Search);
  const [seen,setSeen] = useState(0);
  if (query.revision !== seen) {
    setSeen(query.revision);
    setPage(0);
    setFilters(query.term ? new URLSearchParams({title:query.term}) : new URLSearchParams());
  }
  const params = new URLSearchParams(filters);
  params.set('page', String(page)); params.set('size', '20');
  const state = useResource<Page<Ticket>>('/tickets?' + params);
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const name of ['title', 'status', 'priority', 'categoryId']) {
      if (text(data, name)) next.set(name, text(data, name));
    }
    for (const name of ['createdAfter', 'createdBefore']) {
      if (text(data, name)) next.set(name, new Date(text(data, name) + 'T00:00:00').toISOString());
    }
    setPage(0); setFilters(next);
  }
  return <>
    <div className="page-heading">
      <div>
        <h1>{session.role === 'EMPLOYEE' ? 'My tickets' : session.role === 'TECHNICIAN' ? 'Assigned tickets' : 'Ticket queue'}</h1>
        </div>
      {session.role === 'EMPLOYEE' && <a className="button" href="#/tickets/new"><Icon name="plus" /> Create ticket</a>}
    </div>
     {session.role === 'ADMIN' && state.data && <Dashboard data={state.data}/>}
    <details className="filter-panel" key={seen} open={!!filters.size}>
      <summary><Icon name="list-filter" /> Filter tickets <span className="filter-count">{filters.size ? filters.size + ' active' : ''}</span></summary>
      <form className="filters" onSubmit={search}>
        <Field label="Title"><input name="title" defaultValue={filters.get('title') || ''} maxLength={200} /></Field>
        <Field label="Status"><select name="status"><option value="">All</option>{statuses.map(s => <option key={s} value={s}>{labelFor(s)}</option>)}</select></Field>
        <Field label="Priority"><select name="priority"><option value="">All</option>{priorities.map(p => <option key={p} value={p}>{labelFor(p)}</option>)}</select></Field>
        <Field label="Category ID"><input name="categoryId" type="number" min="1" /></Field>
        <Field label="Created from"><input name="createdAfter" type="date" /></Field>
        <Field label="Created before"><input name="createdBefore" type="date" /></Field>
        <div className="filter-actions"><button type="submit">Apply filters</button><button type="reset" className="secondary"
          onClick={() => { setFilters(new URLSearchParams()); setPage(0); }}>Clear</button></div>
      </form>
    </details>
    <section className="ticket-panel" aria-label="Ticket list">
      <div className="panel-heading"><h2>Tickets</h2>{state.data && <span className="result-count">{state.data.totalElements} results</span>}</div>
      <Resource state={state}>{result => <>
        {!result.content.length && <Empty>No tickets match these filters.</Empty>}
        {!!result.content.length && <Table columns={['ID','Subject','Status','Priority','Created']}>
          {result.content.map(t=><tr key={t.ticketId}>
            <td>#{t.ticketId}</td>
            <td><a href={'#/tickets/'+t.ticketId}>{t.title}<Icon name="chevron-right"/></a></td>
            <td><StatusBadge status={t.status}/></td><td><PriorityBadge priority={t.priority}/></td>
            <td><time dateTime={t.createdAt}>{dateText(t.createdAt)}</time></td>
          </tr>)}
        </Table>}
        <Pager page={page} total={result.totalPages} onChange={setPage} />
      </>}</Resource>
    </section>
  </>;
}

export function CreateTicket() {
  return <section className="card narrow"><h1>Create ticket</h1>
    <ActionForm label="Create ticket" onSubmit={async data => {
      const ticket = await api.write<Ticket>('POST', '/tickets', { title: text(data, 'title'), description: text(data, 'description') });
      go('/tickets/' + ticket.ticketId);
    }}>
      <Field label="Title"><input name="title" required maxLength={200} /></Field>
      <Field label="Description"><textarea name="description" required rows={6} /></Field>
    </ActionForm><a href="#/tickets">Back to tickets</a>
  </section>;
}
function Triage({ ticket, changed }: { ticket: Ticket; changed: () => void }) {
  const categories = useResource<Category[]>('/admin/categories');
  const users = useResource<User[]>('/admin/users');
  const [category, setCategory] = useState(ticket.categoryId ? String(ticket.categoryId) : '');
  const activeCategories = categories.data?.filter(c => c.active) || [];
  const technicians = (users.data || []).filter(u => u.active && u.role === 'TECHNICIAN' &&
    u.specializationCategoryId === Number(category) && u.userId !== ticket.assignedTechnicianUserId);
  return <section className="card"><h2>Administrator actions</h2>
    {categories.error && <Notice>{categories.error}</Notice>}{users.error && <Notice>{users.error}</Notice>}
    {categories.data && users.data ? <>
      <Field label="Category for classification or assignment"><select value={category} onChange={e => setCategory(e.target.value)} required>
        <option value="">Select category</option>{activeCategories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.name}</option>)}
      </select></Field>
      {ticket.status === 'OPEN' && <ActionForm label="Classify" onSubmit={async data => {
        if (!category) throw new Error('Select an active category.');
        await api.write('PUT', '/tickets/' + ticket.ticketId + '/classification', { categoryId: Number(category), priority: text(data, 'priority') }); changed();
      }}><PriorityField initial={ticket.priority} /></ActionForm>}
      {ticket.status === 'OPEN' && <ActionForm label="Assign" onSubmit={async data => {
        if (!category) throw new Error('Select an active category.');
        await api.write('POST', '/tickets/' + ticket.ticketId + '/assign', { technicianId: Number(text(data, 'technicianId')),
          categoryId: Number(category), priority: text(data, 'priority') }); changed();
      }}><TechnicianField technicians={technicians} /><PriorityField initial={ticket.priority} /></ActionForm>}
      {(ticket.status === 'ASSIGNED' || ticket.status === 'IN_PROGRESS') && <Reassign ticket={ticket} users={users.data} categories={activeCategories} changed={changed} />}
    </> : !categories.error && !users.error && <p>Loading assignment options…</p>}
  </section>;
}
function PriorityField({ initial }: { initial: Ticket['priority'] }) {
  return <Field label="Priority"><select name="priority" defaultValue={initial || ''} required>
    <option value="">Select priority</option>{priorities.map(p => <option key={p} value={p}>{labelFor(p)}</option>)}</select></Field>;
}
function TechnicianField({ technicians }: { technicians: User[] }) {
  return <Field label="Technician"><select name="technicianId" required defaultValue="">
    <option value="">Select technician</option>{technicians.map(u => <option key={u.userId} value={u.userId}>{u.email}</option>)}</select></Field>;
}
function Reassign({ ticket, users, categories, changed }: { ticket: Ticket; users: User[]; categories: Category[]; changed: () => void }) {
  const technicians = users.filter(u => u.active && u.role === 'TECHNICIAN' && u.specializationCategoryId === ticket.categoryId &&
    categories.some(c => c.categoryId === u.specializationCategoryId) && u.userId !== ticket.assignedTechnicianUserId);
  return <ActionForm label="Reassign" onSubmit={async data => {
    await api.write('POST', '/tickets/' + ticket.ticketId + '/reassign', { technicianId: Number(text(data, 'technicianId')), reason: text(data, 'reason') }); changed();
  }}><TechnicianField technicians={technicians} /><Field label="Reason"><textarea name="reason" required maxLength={1000} /></Field></ActionForm>;
}
export function TicketDetail({ id, session }: { id: number; session: Session }) {
  const [revision, setRevision] = useState(0);
  const [message, setMessage] = useState('');
  const path = '/tickets/' + id;
  const ticket = useResource<Ticket>(path, revision);
  const comments = useResource<Comment[]>(path + '/comments', revision);
  const history = useResource<History[]>(path + '/history', revision);
  function changed() { setMessage('Changes saved.'); setRevision(v => v + 1); }
  return <>
    <a className="back-link" href="#/tickets"><Icon name="chevron-right" /> Back to tickets</a>
    {message && <Notice kind="success">{message}</Notice>}
    <Resource state={ticket}>{t => {
      const actions = ticketActions(t, session);
      return <>
        <div className="detail-heading"><div className="eyebrow">Incident / #{t.ticketId}</div>
          <h1>{t.title}</h1><div className="detail-badges"><StatusBadge status={t.status} /><PriorityBadge priority={t.priority} /></div>
        </div>
        <div className="detail-layout">
          <div className="detail-content">
            <section className="card"><h2>Description</h2><p className="preserve">{t.description}</p>
              {t.solution && <><h2 className="section-divider">Resolution</h2><p className="preserve">{t.solution}</p></>}
            </section>
            <section className="card"><h2>Comments</h2><Resource state={comments}>{items => <>
              {!items.length && <Empty>No comments yet.</Empty>}
              {items.map(c => <article className="entry" key={c.commentId}>
                <div className="entry-heading"><strong>User #{c.authorUserId}</strong><small>{dateText(c.createdAt)}</small></div>
                <p className="preserve">{c.content}</p></article>)}
            </>}</Resource>
              {actions.comment && <ActionForm label="Add comment" onSubmit={async data => {
                await api.write('POST', path + '/comments', { content: text(data, 'content') }); changed();
              }}><Field label="Comment"><textarea name="content" required placeholder="Add an update for the ticket participants" /></Field></ActionForm>}
            </section>
            <section className="card"><h2>Activity</h2><Resource state={history}>{items => <>
              {!items.length && <Empty>No activity available.</Empty>}
              <div className="timeline">{items.map(h => <article className="timeline-entry" key={h.historyId}>
                <strong>{labelFor(h.eventType)}</strong><small>{dateText(h.occurredAt)} · {labelFor(h.origin)}</small>
                {(h.previousStatus || h.newStatus) && <p>{h.previousStatus ? labelFor(h.previousStatus) : 'Created'} → {h.newStatus ? labelFor(h.newStatus) : '—'}</p>}
                {h.reason && <p className="preserve">{h.reason}</p>}
                {h.actorUserId != null && <small>Actor #{h.actorUserId}</small>}
              </article>)}</div>
            </>}</Resource></section>
          </div>
          <aside className="detail-aside" aria-label="Ticket information and actions">
            <section className="card"><h2>Ticket properties</h2>
              <dl className="properties"><dt>Category</dt><dd>{t.categoryId != null ? '#' + t.categoryId : 'Unclassified'}</dd>
                <dt>Technician</dt><dd>{t.assignedTechnicianUserId != null ? '#' + t.assignedTechnicianUserId : 'Unassigned'}</dd>
                <dt>Created</dt><dd>{dateText(t.createdAt)}</dd>
                {t.resolvedAt && <><dt>Resolved</dt><dd>{dateText(t.resolvedAt)}</dd></>}
                {t.closedAt && <><dt>Closed</dt><dd>{dateText(t.closedAt)}</dd></>}
              </dl>
            </section>
            {actions.review && <section className="card"><h2>Review resolution</h2>
              <ActionForm label="Accept resolution" onSubmit={async () => { await api.write('POST', path + '/resolution/accept'); changed(); }} />
              <ActionForm label="Reject resolution" danger onSubmit={async data => {
                await api.write('POST', path + '/resolution/reject', { reason: text(data, 'reason') }); changed();
              }}><Field label="Reason"><textarea name="reason" required maxLength={1000} /></Field></ActionForm>
            </section>}
            {actions.start && <section className="card"><h2>Work on ticket</h2>
              <ActionForm label="Start work" onSubmit={async () => { await api.write('POST', path + '/start'); changed(); }} /></section>}
            {actions.resolve && <section className="card"><h2>Resolve ticket</h2>
              <ActionForm label="Submit resolution" onSubmit={async data => {
                await api.write('POST', path + '/resolve', { solution: text(data, 'solution') }); changed();
              }}><Field label="Solution"><textarea name="solution" required /></Field></ActionForm></section>}
            {session.role === 'ADMIN' && (actions.classify || actions.reassign) && <Triage key={revision} ticket={t} changed={changed} />}
            {session.role === 'TECHNICIAN' && t.assignedTechnicianUserId === session.userId &&
              <TechnicianRecommendation key={t.ticketId} ticketId={t.ticketId} />}
          </aside>
        </div>
      </>;
    }}</Resource>
  </>;
}
