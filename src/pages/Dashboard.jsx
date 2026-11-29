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
  const [tab, setTab] = useState('overview');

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
  const kickoff = async () => {
    const res = await fetch(`/api/projects/${id}/checkout`, { method: 'POST' });
    const d = await res.json().catch(() => ({}));
    if (d.url) window.location.href = d.url;
    else if (d.configured === false) alert('Online payments aren’t set up yet.');
    else alert(d.error || 'Could not start checkout.');
  };

  const used = p.revisions_used || 0;
  const inc = p.revisions_included || 50;
  const revClass = used >= inc ? 'rev-over' : used >= inc - 5 ? 'rev-warn' : used >= inc - 10 ? 'rev-soft' : '';

  return (
    <>
      <div className="proj-tabs">
        {['overview', 'moodboard', 'deliverables', 'proofs'].map((t) => (
          <button key={t} className={`proj-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'moodboard' && <Moodboard id={id} />}
      {tab === 'deliverables' && <Deliverables id={id} canManage={canManage} />}
      {tab === 'proofs' && <Proofs id={id} user={user} />}

      {tab === 'overview' && (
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

        <div className="kickoff-box">
          <span className="quote-label">Kickoff</span>
          <button className="btn btn-primary btn-sm" onClick={kickoff} style={{ marginTop: '0.5rem' }}>Pay kickoff deposit</button>
        </div>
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
      )}
    </>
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

function AddRow({ onAdd, fields, label }) {
  const [vals, setVals] = useState({});
  const submit = async () => {
    const ok = await onAdd(vals);
    if (ok) setVals({});
  };
  return (
    <div className="add-row">
      {fields.map((f) => (
        <input key={f.name} className="w-input" placeholder={f.placeholder} value={vals[f.name] || ''}
          onChange={(e) => setVals((v) => ({ ...v, [f.name]: e.target.value }))} />
      ))}
      <button className="btn btn-primary btn-sm" onClick={submit}>{label}</button>
    </div>
  );
}

function Moodboard({ id }) {
  const [items, setItems] = useState(null);
  const load = () => fetch(`/api/projects/${id}/moodboard`).then((r) => r.json()).then((d) => setItems(d.items || [])).catch(() => setItems([]));
  useEffect(() => { load(); }, [id]);
  const add = async (v) => {
    const res = await fetch(`/api/projects/${id}/moodboard`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ image_url: v.image_url, note: v.note }) });
    if (res.ok) { load(); return true; }
    return false;
  };
  return (
    <div className="panel">
      <h2 className="dash-h2">Moodboard</h2>
      <AddRow onAdd={add} label="Add" fields={[{ name: 'image_url', placeholder: 'Image URL (https://…)' }, { name: 'note', placeholder: 'Note (optional)' }]} />
      {items === null ? <p className="quote-sub">Loading…</p> : items.length === 0 ? <p className="quote-sub">Nothing pinned yet. Add images that capture the vibe.</p> : (
        <div className="mood-grid">
          {items.map((m) => (
            <figure className="mood-item" key={m.id}>
              <img src={m.image_url} alt={m.note || 'moodboard'} loading="lazy" />
              {m.note && <figcaption>{m.note}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

function Deliverables({ id, canManage }) {
  const [files, setFiles] = useState(null);
  const load = () => fetch(`/api/projects/${id}/files`).then((r) => r.json()).then((d) => setFiles(d.files || [])).catch(() => setFiles([]));
  useEffect(() => { load(); }, [id]);
  const add = async (v) => {
    const res = await fetch(`/api/projects/${id}/files`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: v.name, url: v.url, kind: v.kind || 'file' }) });
    if (res.ok) { load(); return true; }
    return false;
  };
  return (
    <div className="panel">
      <h2 className="dash-h2">Deliverables</h2>
      {canManage && <AddRow onAdd={add} label="Add file" fields={[{ name: 'name', placeholder: 'Name (e.g. Logo — SVG)' }, { name: 'url', placeholder: 'Download URL (https://…)' }, { name: 'kind', placeholder: 'Kind (logo, pdf…)' }]} />}
      {files === null ? <p className="quote-sub">Loading…</p> : files.length === 0 ? <p className="quote-sub">No files yet. Final assets will show up here to download.</p> : (
        <div className="file-list">
          {files.map((f) => (
            <a className="file-row reveal in" href={f.url} target="_blank" rel="noopener noreferrer" key={f.id}>
              <span className="file-kind">{f.kind || 'file'}</span>
              <span className="file-name">{f.name}</span>
              <span className="file-dl">Download ↓</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function Proofs({ id, user }) {
  const [proofs, setProofs] = useState(null);
  const [active, setActive] = useState(null);
  const canManage = user.role === 'admin' || user.role === 'designer';
  const load = () => fetch(`/api/projects/${id}/proofs`).then((r) => r.json()).then((d) => { setProofs(d.proofs || []); if (d.proofs && d.proofs[0] && active == null) setActive(d.proofs[0].id); }).catch(() => setProofs([]));
  useEffect(() => { load(); }, [id]);
  const add = async (v) => {
    const res = await fetch(`/api/projects/${id}/proofs`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: v.title, image_url: v.image_url }) });
    if (res.ok) { setActive(null); load(); return true; }
    return false;
  };
  const proof = (proofs || []).find((p) => p.id === active);
  return (
    <div className="panel">
      <h2 className="dash-h2">Proof &amp; approve</h2>
      {canManage && <AddRow onAdd={add} label="Add proof" fields={[{ name: 'title', placeholder: 'Title (optional)' }, { name: 'image_url', placeholder: 'Proof image URL (https://…)' }]} />}
      {proofs === null ? <p className="quote-sub">Loading…</p> : proofs.length === 0 ? <p className="quote-sub">No proofs yet. Designers post versions here for review.</p> : (
        <>
          <div className="proof-versions">
            {proofs.map((p) => (
              <button key={p.id} className={`chip ${active === p.id ? 'active' : ''}`} onClick={() => setActive(p.id)}>
                v{p.version}{p.approved_at ? ' ✓' : ''}
              </button>
            ))}
          </div>
          {proof && <ProofView key={proof.id} proof={proof} user={user} onChange={load} />}
        </>
      )}
    </div>
  );
}

function ProofView({ proof, user, onChange }) {
  const [comments, setComments] = useState([]);
  const [pending, setPending] = useState(null); // {x,y}
  const [text, setText] = useState('');
  const load = () => fetch(`/api/proofs/${proof.id}/comments`).then((r) => r.json()).then((d) => setComments(d.comments || [])).catch(() => setComments([]));
  useEffect(() => { load(); }, [proof.id]);

  const placePin = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPending({ x, y }); setText('');
  };
  const addComment = async () => {
    if (!pending || !text.trim()) return;
    await fetch(`/api/proofs/${proof.id}/comments`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ x: pending.x, y: pending.y, body: text }) });
    setPending(null); setText(''); load();
  };
  const approve = async () => { await fetch(`/api/proofs/${proof.id}/approve`, { method: 'POST' }); onChange(); };

  return (
    <div className="proof-view">
      <div className="proof-stage" onClick={placePin}>
        <img src={proof.image_url} alt={proof.title || 'proof'} />
        {comments.map((c, i) => (
          <span className="pin" key={c.id} style={{ left: `${c.x}%`, top: `${c.y}%` }} title={`${c.author_name}: ${c.body}`}>{i + 1}</span>
        ))}
        {pending && <span className="pin pin-new" style={{ left: `${pending.x}%`, top: `${pending.y}%` }}>+</span>}
      </div>
      {pending && (
        <div className="pin-compose">
          <input className="w-input" autoFocus placeholder="Comment on this spot…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addComment()} />
          <button className="btn btn-primary btn-sm" onClick={addComment}>Pin</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setPending(null)}>Cancel</button>
        </div>
      )}
      <p className="quote-sub" style={{ fontSize: '0.9rem' }}>Click anywhere on the proof to pin a comment.</p>
      <ol className="pin-list">
        {comments.map((c, i) => (
          <li key={c.id}><b>{i + 1}.</b> {c.body} <em className="pin-author">— {c.author_name}</em></li>
        ))}
      </ol>
      <div className="proof-actions">
        {proof.approved_at ? <span className="proof-approved">✓ Approved</span>
          : (user.role === 'admin' || user.role === 'client') && <button className="btn btn-primary" onClick={approve}>Approve this version</button>}
      </div>
    </div>
  );
}
