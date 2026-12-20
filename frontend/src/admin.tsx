import { useState, type ReactNode } from 'react';
import { api, type Category, type Role, type User } from './api';
import { ActionForm, Empty, Field, Notice, Resource, text, useResource } from './ui';
import { labelFor } from './workspace';

function CategorySelect({ categories, initial }: { categories: Category[]; initial?: number | null }) {
  return <Field label="Specialization"><select name="categoryId" required defaultValue={initial || ''}>
    <option value="">Select category</option>{categories.filter(c => c.active).map(c =>
      <option key={c.categoryId} value={c.categoryId}>{c.name}</option>)}</select></Field>;
}
type RecordItem = { id: number; title: string; subtitle: string; active: boolean };
function RecordPicker({ title, items, selected, onSelect }: {
  title: string; items: RecordItem[]; selected: number | null; onSelect: (id: number) => void;
}) {
  const [query, setQuery] = useState('');
  const matching = items.filter(item => (item.title + ' ' + item.subtitle).toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="card record-picker"><h2>{title}</h2>
    <Field label={'Search ' + title.toLowerCase()}><input type="search" value={query} onChange={e => setQuery(e.target.value)} /></Field>
    {!matching.length && <Empty>No matching records.</Empty>}
    <div className="record-list">{matching.map(item => <button type="button" className="record-item" key={item.id}
      aria-pressed={selected === item.id} onClick={() => onSelect(item.id)}>
      <span><strong>{item.title}</strong><small>{item.subtitle}</small></span>
      <span className={'record-state ' + (item.active ? 'active' : '')}>{item.active ? 'Active' : 'Inactive'}</span>
    </button>)}</div>
  </section>;
}
function CreatePanel({ title, children }: { title: string; children: ReactNode }) {
  return <details className="card create-panel"><summary>{title}</summary>{children}</details>;
}
export function AdminManagement({ actorId }: { actorId: number }) {
  const [tab, setTab] = useState<'users' | 'categories'>('users');
  const [secret, setSecret] = useState('');
  const [message, setMessage] = useState('');
  function saved() { setMessage('Changes saved.'); }
  function showSecret(value: string) { setSecret(value); saved(); }
  function changeTab(next: 'users' | 'categories') { setSecret(''); setMessage(''); setTab(next); }
  return <><div className="page-heading"><div><div className="eyebrow">Workspace settings</div>
    <h1>Administration</h1><p>Manage access and incident categories.</p></div></div>
    <div className="tabs" aria-label="Administration sections">
      <button type="button" className={tab === 'users' ? '' : 'secondary'} aria-pressed={tab === 'users'} onClick={() => changeTab('users')}>Accounts</button>
      <button type="button" className={tab === 'categories' ? '' : 'secondary'} aria-pressed={tab === 'categories'} onClick={() => changeTab('categories')}>Categories</button>
    </div>
    {secret && <div className="card secret-panel"><Notice kind="info">Copy this temporary password now and share it securely. It disappears when dismissed or when you leave this view.</Notice>
      <p><code>{secret}</code></p><button type="button" className="secondary" onClick={() => setSecret('')}>Dismiss password</button></div>}
    {message && <Notice kind="success">{message}</Notice>}
    {tab === 'users' ? <Users actorId={actorId} showSecret={showSecret} saved={saved} clear={() => { setSecret(''); setMessage(''); }} /> : <Categories saved={saved} />}
  </>;
}
function Users({ actorId, showSecret, saved, clear }: { actorId: number; showSecret: (s: string) => void; saved: () => void; clear: () => void }) {
  const [revision, refresh] = useState(0);
  const [selected, select] = useState<number | null>(null);
  const [role, setRole] = useState<Role>('EMPLOYEE');
  const [formKey, reset] = useState(0);
  const users = useResource<User[]>('/admin/users', revision);
  const categories = useResource<Category[]>('/admin/categories', revision);
  const detail = useResource<User>(selected ? '/admin/users/' + selected : null, revision);
  function update() { saved(); refresh(v => v + 1); }
  return <>
    <CreatePanel title="Create account"><Resource state={categories}>{cats =>
      <ActionForm key={formKey} label="Create account" onSubmit={async data => {
        const payload = { email: text(data, 'email'), role, ...(role === 'TECHNICIAN' ? { specializationCategoryId: Number(text(data, 'categoryId')) } : {}) };
        const result = await api.write<{ user: User; temporaryPassword: string }>('POST', '/admin/users', payload);
        showSecret(result.temporaryPassword); select(result.user.userId); refresh(v => v + 1); reset(v => v + 1); setRole('EMPLOYEE');
      }}>
        <Field label="Email"><input name="email" type="email" maxLength={254} required /></Field>
        <Field label="Role"><select value={role} onChange={e => setRole(e.target.value as Role)}>
          <option>EMPLOYEE</option><option>TECHNICIAN</option><option>ADMIN</option></select></Field>
        {role === 'TECHNICIAN' && <CategorySelect categories={cats} />}
      </ActionForm>}</Resource></CreatePanel>
    <div className="management-layout">
      <Resource state={users}>{items => <RecordPicker title="Accounts" selected={selected}
        items={items.map(u => ({ id: u.userId, title: u.email, subtitle: labelFor(u.role), active: u.active }))}
        onSelect={id => { clear(); select(id); }} />}</Resource>
      {selected ? <Resource state={detail}>{user => <section className="card record-detail" key={user.userId}>
        <h2>Account #{user.userId}</h2><p className="muted">{labelFor(user.role)} · {user.active ? 'Active' : 'Inactive'}</p>
        <ActionForm label="Update email" onSubmit={async data => {
          await api.write('PATCH', '/admin/users/' + user.userId, { email: text(data, 'email') }); update();
        }}><Field label="Email"><input name="email" type="email" defaultValue={user.email} required maxLength={254} /></Field></ActionForm>
        {user.role === 'TECHNICIAN' && <Resource state={categories}>{cats => <ActionForm label="Change specialization" onSubmit={async data => {
          await api.write('PUT', '/admin/users/' + user.userId + '/specialization', { categoryId: Number(text(data, 'categoryId')) }); update();
        }}><CategorySelect categories={cats} initial={user.specializationCategoryId} /></ActionForm>}</Resource>}
        <div className="section-divider"><h3>Account security</h3>
          <ActionForm label="Reset password" confirm="Reset the password and expire existing sessions?" onSubmit={async () => {
            const result = await api.write<{ temporaryPassword: string }>('POST', '/admin/users/' + user.userId + '/password-reset');
            showSecret(result.temporaryPassword); refresh(v => v + 1);
          }} />
          <ActionForm label={user.active ? 'Deactivate account' : 'Activate account'} danger={user.active}
            confirm={user.active ? 'Deactivate this account?' : undefined} onSubmit={async () => {
              await api.write('POST', '/admin/users/' + user.userId + (user.active ? '/deactivate' : '/activate')); update();
            }} />
          {user.userId !== actorId && <ActionForm label="Delete account" danger
            confirm={`Delete ${user.email} permanently? This ends all sessions and keeps ticket history. Close or reassign outstanding tickets first.`}
            onSubmit={async () => {
              await api.write('DELETE', '/admin/users/' + user.userId);
              clear(); select(null); update();
            }} />}
        </div>
      </section>}</Resource> : <section className="card record-detail"><Empty>Select an account to view its settings.</Empty></section>}
    </div>
  </>;
}
function Categories({ saved }: { saved: () => void }) {
  const [revision, refresh] = useState(0);
  const [selected, select] = useState<number | null>(null);
  const [formKey, reset] = useState(0);
  const categories = useResource<Category[]>('/admin/categories', revision);
  const detail = useResource<Category>(selected ? '/admin/categories/' + selected : null, revision);
  function update() { saved(); refresh(v => v + 1); }
  return <>
    <CreatePanel title="Create category"><ActionForm key={formKey} label="Create category" onSubmit={async data => {
      const category = await api.write<Category>('POST', '/admin/categories', { code: text(data, 'code'), name: text(data, 'name') });
      select(category.categoryId); update(); reset(v => v + 1);
    }}>
      <Field label="Code"><input name="code" required pattern="[A-Za-z][A-Za-z0-9_]{0,29}" maxLength={30} /></Field>
      <Field label="Name"><input name="name" required maxLength={100} /></Field>
    </ActionForm></CreatePanel>
    <div className="management-layout">
      <Resource state={categories}>{items => <RecordPicker title="Categories" selected={selected}
        items={items.map(c => ({ id: c.categoryId, title: c.name, subtitle: c.code, active: c.active }))} onSelect={select} />}</Resource>
      {selected ? <Resource state={detail}>{category => <section className="card record-detail" key={category.categoryId}>
        <h2>{category.code}</h2><ActionForm label="Rename" onSubmit={async data => {
          await api.write('PUT', '/admin/categories/' + category.categoryId, { name: text(data, 'name') }); update();
        }}><Field label="Name"><input name="name" defaultValue={category.name} required maxLength={100} /></Field></ActionForm>
        <div className="section-divider"><ActionForm label={category.active ? 'Deactivate category' : 'Activate category'} danger={category.active}
          confirm={category.active ? 'Deactivate this category?' : undefined} onSubmit={async () => {
            await api.write('POST', '/admin/categories/' + category.categoryId + (category.active ? '/deactivate' : '/activate')); update();
          }} /></div>
      </section>}</Resource> : <section className="card record-detail"><Empty>Select a category to view its settings.</Empty></section>}
    </div>
  </>;
}
