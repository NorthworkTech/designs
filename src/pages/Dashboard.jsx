import { useCallback, useEffect, useState } from 'react';
import PageShell from './PageShell.jsx';

const ROLE_LABEL = { admin: 'Admin', designer: 'Designer', client: 'Client' };
const STAGES = ['brief', 'concepts', 'revisions', 'final', 'delivered'];
const STAGE_LABEL = { brief: 'Brief', concepts: 'Concepts', revisions: 'Revisions', final: 'Final', delivered: 'Delivered' };

export default function Dashboard() {
  const [user, setUser] = useState(undefined);
  const [view, setView] = useState({ type: 'home' });

  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((d) => setUser(d.user)).catch(() => setUser(null));
  }, []);

  const signOut = async () => {
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    window.location.href = '/';
  };

  if (user === undefined) return <Shell><p className="quote-sub" style={{ textAlign: 'center' }}>Loading…</p></Shell>;

  if (!user) {
    return (
      <Shell>
        <div className="quote-intro">
          <p className="eyebrow">Portal</p>
          <h1>Your projects, in one place.</h1>
          <p className="quote-sub">Sign in with your Northwork account to see your project status, files, and messages.</p>
          <div className="hero-actions" style={{ justifyContent: 'center', marginTop: '1.6rem' }}>
            <a className="btn btn-primary" href="/api/auth/login">Sign in with Northwork</a>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="dash-head">
        <div>
          <p className="eyebrow">{ROLE_LABEL[user.role] || 'Member'} · Portal</p>
          <h1 className="dash-title">{view.type === 'project' ? 'Project' : `Hi, ${user.name}.`}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          {view.type === 'project' && <button className="btn btn-ghost" onClick={() => setView({ type: 'home' })}>← All projects</button>}
          <button className="btn btn-ghost" onClick={signOut}>Sign out</button>
        </div>
      </div>

      {view.type === 'project'
        ? <ProjectDetail id={view.id} user={user} />
        : <Home user={user} onOpen={(id) => setView({ type: 'project', id })} />}
    </Shell>
  );
}

function Shell({ children }) {
  return <PageShell><main className="quote-main">{children}</main></PageShell>;
}

function Home({ user, onOpen }) {
  const [refresh, setRefresh] = useState(0);
  return (
    <>
      {user.role === 'admin' && <RequestsInbox onConvert={() => setRefresh((n) => n + 1)} onOpen={onOpen} />}
      {user.role === 'admin' && <AdminReviews />}
      <ProjectsList role={user.role} onOpen={onOpen} key={refresh} />
    </>
  );
}

function RequestsInbox({ onConvert, onOpen }) {
  const [reqs, setReqs] = useState(null);
  const load = useCallback(() => {
    fetch('/api/admin/requests').then((r) => r.json()).then((d) => setReqs(d.requests || [])).catch(() => setReqs([]));
  }, []);
  useEffect(() => { load(); }, [load]);

  const convert = async (id) => {
    const res = await fetch('/api/admin/convert', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ request_id: id }) });
    const d = await res.json().catch(() => ({}));
    load();
    onConvert && onConvert();
    if (d.project_id) onOpen(d.project_id);
  };

  if (reqs === null) return <p className="quote-sub">Loading requests…</p>;
  const open = reqs.filter((r) => r.status === 'new');

  return (
    <section style={{ marginBottom: '3rem' }}>
      <h2 className="dash-h2">New requests <span className="dash-count">{open.length}</span></h2>
      {open.length === 0 ? (
        <p className="quote-sub">No new requests. Briefs and contact messages land here.</p>
      ) : (
        <div className="dash-table">
          <div className="dash-row dash-rowhead"><span>When</span><span>Name</span><span>Service</span><span>Contact</span><span /></div>
          {open.map((r) => (
            <div className="dash-row" key={r.id}>
              <span>{new Date(r.created_at).toLocaleDateString()}</span>
              <span>{r.name || '—'}</span>
              <span>{r.service || r.source}{r.estimate ? ` · ${r.estimate}` : ''}</span>
              <span>{r.email || '—'}</span>
              <span><button className="btn btn-primary btn-sm" onClick={() => convert(r.id)}>Convert →</button></span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function ProjectsList({ role, onOpen }) {
  const [projects, setProjects] = useState(null);
  useEffect(() => {
    fetch('/api/projects').then((r) => r.json()).then((d) => setProjects(d.projects || [])).catch(() => setProjects([]));
  }, []);
  if (projects === null) return <p className="quote-sub">Loading projects…</p>;

  return (
    <section>
      <h2 className="dash-h2">Projects <span className="dash-count">{projects.length}</span></h2>
      {projects.length === 0 ? (
        <p className="quote-sub">{role === 'client' ? 'No projects yet. Once your project kicks off it will appear here.' : 'No projects yet.'}</p>
      ) : (
        <div className="proj-grid">
          {projects.map((p) => (
            <button className="proj-card" key={p.id} onClick={() => onOpen(p.id)}>
              <span className={`stage-pill stage-${p.status}`}>{STAGE_LABEL[p.status]}</span>
              <h3>{p.title}</h3>
              <p>{p.service || '—'}{role !== 'client' && p.client_name ? ` · ${p.client_name}` : ''}</p>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function ProjectDetail({ id, user }) {
  const [data, setData] = useState(null);
  const [designerEmail, setDesignerEmail] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(() => {
    fetch(`/api/projects/${id}`).then((r) => r.json()).then(setData).catch(() => setData({ error: true }));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (!data) return <p className="quote-sub">Loading…</p>;
  if (data.error || !data.project) return <p className="quote-sub">Project not found.</p>;
  const p = data.project;
  const canManage = user.role === 'admin' || user.role === 'designer';

  const setStatus = async (status) => {
    await fetch(`/api/projects/${id}/status`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status }) });
    load();
  };
  const logRevision = async (delta) => {
    await fetch(`/api/projects/${id}/revision`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ delta }) });
    load();
  };
  const assign = async () => {
    if (!designerEmail.trim()) return;
    await fetch(`/api/projects/${id}/assign`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ designer_email: designerEmail.trim() }) });
    setDesignerEmail('');
    load();
  };
  const send = async () => {
    if (!msg.trim()) return;
    await fetch(`/api/projects/${id}/messages`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ body: msg }) });
    setMsg('');
    load();
  };

  const used = p.revisions_used || 0;
  const inc = p.revisions_included || 50;
  const revClass = used >= inc ? 'rev-over' : used >= inc - 5 ? 'rev-warn' : used >= inc - 10 ? 'rev-soft' : '';

  return (
    <div className="proj-detail">
      <div className="proj-main">
        <h2 className="proj-name">{p.title}</h2>
        <p className="proj-sub">{p.service || '—'}{p.client_name ? ` · ${p.client_name}` : ''}{p.designer_name ? ` · Designer: ${p.designer_name}` : ''}</p>

        <div className="stage-track">
          {STAGES.map((s) => (
            <button
              key={s}
              className={`stage-step ${p.status === s ? 'active' : ''} ${STAGES.indexOf(s) < STAGES.indexOf(p.status) ? 'done' : ''}`}
              disabled={!canManage}
              onClick={() => canManage && setStatus(s)}
            >
              {STAGE_LABEL[s]}
            </button>
          ))}
        </div>

        <div className={`rev-box ${revClass}`}>
          <div>
            <strong>{used} of {inc}</strong> major revisions used
            {used >= inc - 5 && used < inc && <span className="rev-note"> · Approaching the limit</span>}
            {used >= inc && <span className="rev-note"> · Limit reached — extra revisions available</span>}
          </div>
          {canManage && (
            <div className="rev-actions">
              <button className="btn btn-ghost btn-sm" onClick={() => logRevision(-1)}>−</button>
              <button className="btn btn-ghost btn-sm" onClick={() => logRevision(1)}>Log a revision +</button>
            </div>
          )}
        </div>

        {user.role === 'admin' && (
          <div className="assign-box">
            <span className="quote-label">Assign designer</span>
            <div className="assign-row">
              <input className="w-input" placeholder="designer@email" value={designerEmail} onChange={(e) => setDesignerEmail(e.target.value)} />
              <button className="btn btn-ghost" onClick={assign}>Assign</button>
            </div>
          </div>
        )}

        {user.role === 'client' && p.status === 'delivered' && <ReviewForm projectId={id} />}
      </div>

      <div className="proj-messages">
        <h3 className="dash-h2" style={{ fontSize: '1.3rem' }}>Messages</h3>
        <div className="msg-list">
          {(data.messages || []).length === 0 && <p className="quote-sub" style={{ fontSize: '0.95rem' }}>No messages yet.</p>}
          {(data.messages || []).map((m) => (
            <div className={`msg ${m.author_role !== 'client' ? 'msg-staff' : ''}`} key={m.id}>
              <div className="msg-meta">{m.author_name} · {new Date(m.created_at).toLocaleString()}</div>
              <div className="msg-body">{m.body}</div>
            </div>
          ))}
        </div>
        <div className="msg-compose">
          <textarea className="w-input" rows="3" placeholder="Write a message…" value={msg} onChange={(e) => setMsg(e.target.value)} />
          <button className="btn btn-primary" onClick={send}>Send</button>
        </div>
      </div>
    </div>
  );
}

function AdminReviews() {
  const [reviews, setReviews] = useState(null);
  const load = () => fetch('/api/admin/reviews').then((r) => r.json()).then((d) => setReviews(d.reviews || [])).catch(() => setReviews([]));
  useEffect(() => { load(); }, []);
  const set = async (id, status) => {
    await fetch('/api/admin/reviews', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, status }) });
    load();
  };
  if (reviews === null) return null;
  const pending = reviews.filter((r) => r.status === 'pending');
  if (pending.length === 0) return null;
  return (
    <section style={{ marginBottom: '3rem' }}>
      <h2 className="dash-h2">Reviews to approve <span className="dash-count">{pending.length}</span></h2>
      <div className="rev-mod-list">
        {pending.map((r) => (
          <div className="rev-mod" key={r.id}>
            <div className="rev-mod-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
            <p className="rev-mod-body">“{r.body}”</p>
            <div className="rev-mod-foot">
              <span>— {r.author_name}</span>
              <span>
                <button className="btn btn-primary btn-sm" onClick={() => set(r.id, 'approved')}>Approve</button>{' '}
                <button className="btn btn-ghost btn-sm" onClick={() => set(r.id, 'hidden')}>Hide</button>
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ReviewForm({ projectId }) {
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [done, setDone] = useState(false);
  const submit = async () => {
    if (!body.trim()) return;
    await fetch('/api/reviews', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ project_id: projectId, rating, body }) });
    setDone(true);
  };
  if (done) return <div className="review-form"><p className="quote-sub" style={{ fontSize: '0.95rem' }}>Thanks for the review! It’ll appear on the site once approved.</p></div>;
  return (
    <div className="review-form">
      <span className="quote-label">Leave a review</span>
      <div className="star-pick">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} className={`star ${n <= rating ? 'on' : ''}`} onClick={() => setRating(n)} aria-label={`${n} stars`}>★</button>
        ))}
      </div>
      <textarea className="w-input" rows="3" placeholder="How was it working with Northdraft?" value={body} onChange={(e) => setBody(e.target.value)} />
      <button className="btn btn-primary btn-sm" onClick={submit} style={{ alignSelf: 'flex-start' }}>Submit review</button>
    </div>
  );
}
