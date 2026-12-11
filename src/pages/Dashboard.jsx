import { useCallback, useEffect, useMemo, useState } from 'react';
import PageShell from './PageShell.jsx';

const ROLE_LABEL = { admin: 'Admin', designer: 'Designer', client: 'Client' };
const STAGES = ['brief', 'concepts', 'revisions', 'final', 'delivered'];
const STAGE_LABEL = { brief: 'Brief', concepts: 'Concepts', revisions: 'Revisions', final: 'Final', delivered: 'Delivered' };
const PRIORITY_LABEL = { low: 'Low', normal: 'Normal', high: 'High' };

/* ---------- helpers ---------- */
const n = (v) => Number(v || 0);
const money = (cents) => (cents == null ? null : `$${(cents / 100).toLocaleString('en-US', { maximumFractionDigits: 0 })}`);
const fmtSize = (bytes) => {
  const b = Number(bytes || 0);
  if (!b) return '';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
};
const dayMs = 86400000;
function startOfToday() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function daysUntil(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr); d.setHours(0, 0, 0, 0);
  return Math.round((d - startOfToday()) / dayMs);
}
function fmtDay(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
function relTime(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
const lastActivity = (p) => {
  const a = p.updated_at ? new Date(p.updated_at).getTime() : 0;
  const b = p.last_message_at ? new Date(p.last_message_at).getTime() : 0;
  return Math.max(a, b);
};
function attentionReasons(p) {
  const r = [];
  if (p.status !== 'delivered') {
    const du = daysUntil(p.due_date);
    if (du != null && du < 0) r.push({ k: 'overdue', label: `Overdue ${Math.abs(du)}d` });
    else if (du != null && du <= 3) r.push({ k: 'due', label: du === 0 ? 'Due today' : `Due in ${du}d` });
  }
  if (n(p.revisions_used) >= n(p.revisions_included || 50)) r.push({ k: 'rev', label: 'Revisions at limit' });
  if (n(p.open_comments) > 0) r.push({ k: 'cmt', label: `${n(p.open_comments)} open note${n(p.open_comments) > 1 ? 's' : ''}` });
  if (p.status === 'brief' && !p.designer_name) r.push({ k: 'assign', label: 'No designer' });
  return r;
}

const FIELD_LABELS = {
  about: 'About the project', message: 'Message', business: 'Business / brand',
  vibes: 'Vibes', colours: 'Colors', colors: 'Colors', deadline: 'Deadline',
  inspiration: 'Inspiration / references', budget: 'Budget', timeline: 'Timeline',
  pages: 'Pages', features: 'Features', audience: 'Audience', goal: 'Goal',
};
const PRIMARY_KEYS = ['message', 'about', 'details', 'brief', 'description'];
const labelFor = (k) => FIELD_LABELS[k] || k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' ');

function primaryText(details) {
  if (!details || typeof details !== 'object') return '';
  for (const k of PRIMARY_KEYS) {
    if (typeof details[k] === 'string' && details[k].trim()) return details[k].trim();
  }
  return '';
}

// Renders a request/brief: the long message prominently, then the structured fields.
function BriefBody({ details, estimate, service }) {
  const d = details && typeof details === 'object' ? details : {};
  let primaryKey = null;
  for (const k of PRIMARY_KEYS) { if (typeof d[k] === 'string' && d[k].trim()) { primaryKey = k; break; } }
  const primary = primaryKey ? d[primaryKey] : '';
  const fields = Object.entries(d).filter(([k, v]) => k !== primaryKey && v != null && v !== '' && !(Array.isArray(v) && v.length === 0));
  if (service) fields.unshift(['service', service]);
  if (estimate) fields.unshift(['estimate', estimate]);

  return (
    <div className="brief-body">
      {primary && (
        <div className="req-message">
          <span className="quote-label">{labelFor(primaryKey)}</span>
          <blockquote>{primary}</blockquote>
        </div>
      )}
      {fields.length > 0 && (
        <dl className="brief-fields">
          {fields.map(([k, v]) => (
            <div key={k}>
              <dt>{labelFor(k)}</dt>
              <dd>{Array.isArray(v)
                ? <span className="brief-chips">{v.map((x) => <span className="brief-chip" key={x}>{String(x)}</span>)}</span>
                : typeof v === 'object' ? JSON.stringify(v) : String(v)}</dd>
            </div>
          ))}
        </dl>
      )}
      {!primary && fields.length === 0 && <p className="quote-sub" style={{ fontSize: '0.92rem' }}>No extra details were included.</p>}
    </div>
  );
}

function BriefPanel({ brief }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={`brief-panel ${open ? 'open' : ''}`}>
      <button className="brief-panel-head" onClick={() => setOpen((v) => !v)}>
        <span className="quote-label">Client brief</span>
        <span className="brief-panel-meta">{brief.name || brief.email || 'Request'} · {new Date(brief.created_at).toLocaleDateString()} <span className="brief-caret">{open ? '▾' : '▸'}</span></span>
      </button>
      {open && <BriefBody details={brief.details} estimate={brief.estimate} service={brief.service} />}
    </div>
  );
}

function useResource(url, enabled = true) {
  const [data, setData] = useState(null);
  const load = useCallback(() => {
    if (!enabled) return;
    fetch(url).then((r) => r.json()).then(setData).catch(() => setData({ error: true }));
  }, [url, enabled]);
  useEffect(() => { load(); }, [load]);
  return [data, load];
}

/* ---------- shell ---------- */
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
          <h1>Your projects and files.</h1>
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
          <h1 className="dash-title">{view.type === 'project' ? 'Project' : user.name}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          {view.type === 'project' && <button className="btn btn-ghost" onClick={() => setView({ type: 'home' })}>← All projects</button>}
          <button className="btn btn-ghost" onClick={signOut}>Sign out</button>
        </div>
      </div>

      {view.type === 'project'
        ? <ProjectDetail id={view.id} user={user} onBack={() => setView({ type: 'home' })} />
        : user.role === 'client'
          ? <ClientHome user={user} onOpen={(id) => setView({ type: 'project', id })} />
          : <StaffHome user={user} onOpen={(id) => setView({ type: 'project', id })} />}
    </Shell>
  );
}

function Shell({ children }) {
  return <PageShell><main className="quote-main dash-main">{children}</main></PageShell>;
}

/* ---------- client home (unchanged, simple) ---------- */
function ClientHome({ onOpen }) {
  const [projects] = useResource('/api/projects');
  const list = projects?.projects || [];
  return (
    <section>
      <h2 className="dash-h2">Your projects <span className="dash-count">{list.length}</span></h2>
      {projects === null ? <p className="quote-sub">Loading…</p> : list.length === 0 ? (
        <p className="quote-sub">No projects yet. Once your project kicks off it will appear here.</p>
      ) : (
        <div className="proj-grid">
          {list.map((p) => <ProjectCard key={p.id} p={p} role="client" onOpen={onOpen} />)}
        </div>
      )}
    </section>
  );
}

/* ---------- staff (admin / designer) home ---------- */
function StaffHome({ user, onOpen }) {
  const isAdmin = user.role === 'admin';
  const [section, setSection] = useState('overview');
  const [projectsRes, reloadProjects] = useResource('/api/projects');
  const [requestsRes, reloadRequests] = useResource('/api/admin/requests', isAdmin);
  const [reviewsRes, reloadReviews] = useResource('/api/admin/reviews', isAdmin);

  const projects = projectsRes?.projects || [];
  const requests = requestsRes?.requests || [];
  const reviews = reviewsRes?.reviews || [];
  const newReqs = requests.filter((r) => r.status === 'new');
  const pendingReviews = reviews.filter((r) => r.status === 'pending');

  const tabs = isAdmin
    ? [['overview', 'Overview'], ['requests', `Requests${newReqs.length ? ` · ${newReqs.length}` : ''}`], ['projects', 'Projects'], ['reviews', `Reviews${pendingReviews.length ? ` · ${pendingReviews.length}` : ''}`]]
    : [['overview', 'Overview'], ['projects', 'Projects']];

  return (
    <>
      <nav className="dash-nav">
        {tabs.map(([k, label]) => (
          <button key={k} className={`dash-navbtn ${section === k ? 'active' : ''}`} onClick={() => setSection(k)}>{label}</button>
        ))}
      </nav>

      {section === 'overview' && (
        <Overview user={user} projects={projects} loading={projectsRes === null}
          newReqs={newReqs} pendingReviews={pendingReviews} onOpen={onOpen} goto={setSection} />
      )}
      {section === 'projects' && (
        <ProjectsSection role={user.role} projects={projects} loading={projectsRes === null}
          onOpen={onOpen} reload={reloadProjects} canCreate={isAdmin} />
      )}
      {section === 'requests' && isAdmin && (
        <RequestsSection requests={requests} loading={requestsRes === null}
          reload={() => { reloadRequests(); reloadProjects(); }} onOpen={onOpen} />
      )}
      {section === 'reviews' && isAdmin && (
        <ReviewsSection reviews={reviews} loading={reviewsRes === null} reload={reloadReviews} />
      )}
    </>
  );
}

/* ---------- overview ---------- */
function Overview({ user, projects, loading, newReqs, pendingReviews, onOpen, goto }) {
  const isAdmin = user.role === 'admin';
  const active = projects.filter((p) => p.status !== 'delivered');
  const delivered = projects.filter((p) => p.status === 'delivered');
  const dueSoon = active.filter((p) => { const d = daysUntil(p.due_date); return d != null && d >= 0 && d <= 7; });
  const attention = projects
    .map((p) => ({ p, reasons: attentionReasons(p) }))
    .filter((x) => x.reasons.length > 0)
    .sort((a, b) => (daysUntil(a.p.due_date) ?? 99) - (daysUntil(b.p.due_date) ?? 99));
  const pipeline = active.reduce((s, p) => s + n(p.value_cents), 0);

  const tiles = isAdmin
    ? [
      { label: 'Active projects', value: active.length, section: 'projects' },
      { label: 'New requests', value: newReqs.length, section: 'requests', accent: newReqs.length > 0 },
      { label: 'Need attention', value: attention.length, accent: attention.length > 0 },
      { label: 'Reviews to approve', value: pendingReviews.length, section: 'reviews', accent: pendingReviews.length > 0 },
      { label: 'Due this week', value: dueSoon.length },
      ...(pipeline > 0 ? [{ label: 'Active pipeline', value: money(pipeline) }] : []),
    ]
    : [
      { label: 'My active projects', value: active.length, section: 'projects' },
      { label: 'Need attention', value: attention.length, accent: attention.length > 0 },
      { label: 'Due this week', value: dueSoon.length },
      { label: 'Delivered', value: delivered.length },
    ];

  if (loading) return <p className="quote-sub">Loading…</p>;

  return (
    <>
      <div className="stat-grid">
        {tiles.map((t) => (
          <button key={t.label} className={`stat-tile ${t.accent ? 'accent' : ''} ${t.section ? 'clickable' : ''}`}
            onClick={() => t.section && goto(t.section)} disabled={!t.section}>
            <span className="stat-value">{t.value}</span>
            <span className="stat-label">{t.label}</span>
          </button>
        ))}
      </div>

      <section className="over-block">
        <h2 className="dash-h2">Needs attention <span className="dash-count">{attention.length}</span></h2>
        {attention.length === 0 ? (
          <p className="quote-sub">Nothing needs attention. Everything is on track.</p>
        ) : (
          <div className="attn-list">
            {attention.slice(0, 8).map(({ p, reasons }) => (
              <button className="attn-row" key={p.id} onClick={() => onOpen(p.id)}>
                <span className={`stage-pill stage-${p.status}`}>{STAGE_LABEL[p.status]}</span>
                <span className="attn-title">{p.title}{isAdmin && p.client_name ? <em> · {p.client_name}</em> : null}</span>
                <span className="attn-reasons">
                  {reasons.map((r) => <span key={r.k} className={`attn-chip attn-${r.k}`}>{r.label}</span>)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="over-block">
        <h2 className="dash-h2">Recent activity</h2>
        {projects.length === 0 ? <p className="quote-sub">No projects yet.</p> : (
          <div className="attn-list">
            {[...projects].sort((a, b) => lastActivity(b) - lastActivity(a)).slice(0, 6).map((p) => (
              <button className="attn-row" key={p.id} onClick={() => onOpen(p.id)}>
                <span className={`stage-pill stage-${p.status}`}>{STAGE_LABEL[p.status]}</span>
                <span className="attn-title">{p.title}{isAdmin && p.client_name ? <em> · {p.client_name}</em> : null}</span>
                <span className="attn-when">{lastActivity(p) ? relTime(new Date(lastActivity(p)).toISOString()) : '—'}</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

/* ---------- projects section ---------- */
function ProjectCard({ p, role, onOpen }) {
  const du = daysUntil(p.due_date);
  const overdue = p.status !== 'delivered' && du != null && du < 0;
  const used = n(p.revisions_used), inc = n(p.revisions_included || 50);
  return (
    <button className="proj-card" onClick={() => onOpen(p.id)}>
      <div className="proj-card-top">
        <span className={`stage-pill stage-${p.status}`}>{STAGE_LABEL[p.status]}</span>
        {role !== 'client' && !p.designer_name && p.status !== 'delivered' && <span className="unclaimed-flag" title="No designer yet">Unclaimed</span>}
        {p.priority === 'high' && <span className="prio-flag" title="High priority">High priority</span>}
      </div>
      <h3>{p.title}</h3>
      <p className="proj-card-sub">{p.service || '—'}{role !== 'client' && p.client_name ? ` · ${p.client_name}` : ''}</p>
      {role !== 'client' && (
        <div className="proj-card-foot">
          {p.due_date && <span className={`pc-due ${overdue ? 'over' : ''}`}>{overdue ? 'Overdue' : 'Due'} {fmtDay(p.due_date)}</span>}
          {inc > 0 && <span className="pc-rev">{used}/{inc} rev</span>}
          {n(p.message_count) > 0 && <span className="pc-msg">{n(p.message_count)} msg</span>}
          {n(p.open_comments) > 0 && <span className="pc-note">{n(p.open_comments)} note{n(p.open_comments) > 1 ? 's' : ''}</span>}
        </div>
      )}
    </button>
  );
}

function ProjectsSection({ role, projects, loading, onOpen, reload, canCreate }) {
  const [q, setQ] = useState('');
  const [stage, setStage] = useState('all');
  const [sort, setSort] = useState('activity');
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    let list = projects;
    if (stage === 'active') list = list.filter((p) => p.status !== 'delivered');
    else if (stage !== 'all') list = list.filter((p) => p.status === stage);
    const term = q.trim().toLowerCase();
    if (term) list = list.filter((p) => `${p.title} ${p.service || ''} ${p.client_name || ''}`.toLowerCase().includes(term));
    const sorted = [...list];
    if (sort === 'activity') sorted.sort((a, b) => lastActivity(b) - lastActivity(a));
    else if (sort === 'due') sorted.sort((a, b) => (daysUntil(a.due_date) ?? 9999) - (daysUntil(b.due_date) ?? 9999));
    else if (sort === 'title') sorted.sort((a, b) => a.title.localeCompare(b.title));
    return sorted;
  }, [projects, q, stage, sort]);

  return (
    <section>
      <div className="proj-toolbar">
        <input className="w-input dash-search" placeholder="Search projects…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="w-input dash-select" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="all">All stages</option>
          <option value="active">Active only</option>
          {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
        </select>
        <select className="w-input dash-select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="activity">Recent activity</option>
          <option value="due">Due date</option>
          <option value="title">Title</option>
        </select>
        {canCreate && <button className="btn btn-primary btn-sm" onClick={() => setCreating((v) => !v)}>{creating ? 'Close' : '+ New project'}</button>}
      </div>

      {creating && canCreate && <NewProjectForm onCreated={(id) => { setCreating(false); reload(); onOpen(id); }} />}

      {loading ? <p className="quote-sub">Loading projects…</p> : filtered.length === 0 ? (
        <p className="quote-sub">{projects.length === 0 ? 'No projects yet.' : 'No projects match your filters.'}</p>
      ) : (
        <div className="proj-grid">
          {filtered.map((p) => <ProjectCard key={p.id} p={p} role={role} onOpen={onOpen} />)}
        </div>
      )}
    </section>
  );
}

function NewProjectForm({ onCreated }) {
  const [f, setF] = useState({ title: '', service: '', client_email: '', designer_email: '', due_date: '', value: '', priority: 'normal' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const submit = async () => {
    if (!f.title.trim()) { setErr('Title is required.'); return; }
    setBusy(true); setErr('');
    const res = await fetch('/api/projects', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(f) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (d.project_id) onCreated(d.project_id);
    else setErr(d.error === 'title_required' ? 'Title is required.' : 'Could not create the project.');
  };
  return (
    <div className="newproj">
      <div className="newproj-grid">
        <input className="w-input" placeholder="Title *" value={f.title} onChange={(e) => set('title', e.target.value)} />
        <input className="w-input" placeholder="Service (e.g. Logo & brand)" value={f.service} onChange={(e) => set('service', e.target.value)} />
        <input className="w-input" placeholder="Client email (optional)" value={f.client_email} onChange={(e) => set('client_email', e.target.value)} />
        <input className="w-input" placeholder="Designer email (optional)" value={f.designer_email} onChange={(e) => set('designer_email', e.target.value)} />
        <label className="np-field"><span>Due date</span><input type="date" className="w-input" value={f.due_date} onChange={(e) => set('due_date', e.target.value)} /></label>
        <label className="np-field"><span>Value ($)</span><input type="number" min="0" className="w-input" value={f.value} onChange={(e) => set('value', e.target.value)} /></label>
        <label className="np-field"><span>Priority</span>
          <select className="w-input" value={f.priority} onChange={(e) => set('priority', e.target.value)}>
            <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option>
          </select>
        </label>
      </div>
      {err && <p className="np-err">{err}</p>}
      <button className="btn btn-primary btn-sm" onClick={submit} disabled={busy}>{busy ? 'Creating…' : 'Create project'}</button>
    </div>
  );
}

/* ---------- requests section ---------- */
function RequestsSection({ requests, loading, reload, onOpen }) {
  const [tab, setTab] = useState('new');
  const [openId, setOpenId] = useState(null);
  const [touched, setTouched] = useState(false);

  // On first load, land on a tab that has something (e.g. all requests already converted).
  useEffect(() => {
    if (touched || loading || requests.length === 0) return;
    const has = (s) => requests.some((r) => r.status === s);
    if (!has('new')) setTab(has('converted') ? 'converted' : has('archived') ? 'archived' : 'new');
  }, [loading, requests, touched]);
  const pick = (k) => { setTouched(true); setTab(k); };

  const convert = async (id) => {
    const res = await fetch('/api/admin/convert', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ request_id: id }) });
    const d = await res.json().catch(() => ({}));
    reload();
    if (d.project_id) onOpen(d.project_id);
  };
  const archive = async (id, status) => {
    await fetch('/api/admin/requests', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, status }) });
    reload();
  };

  const shown = requests.filter((r) => (tab === 'new' ? r.status === 'new' : tab === 'archived' ? r.status === 'archived' : r.status === 'converted'));
  const counts = {
    new: requests.filter((r) => r.status === 'new').length,
    converted: requests.filter((r) => r.status === 'converted').length,
    archived: requests.filter((r) => r.status === 'archived').length,
  };

  return (
    <section>
      <div className="sub-tabs">
        {[['new', 'New'], ['converted', 'Converted'], ['archived', 'Archived']].map(([k, label]) => (
          <button key={k} className={`sub-tab ${tab === k ? 'active' : ''}`} onClick={() => pick(k)}>{label} <span className="dash-count sm">{counts[k]}</span></button>
        ))}
      </div>

      {loading ? <p className="quote-sub">Loading requests…</p> : shown.length === 0 ? (
        <p className="quote-sub">{tab === 'new' ? 'No new requests. Briefs and contact messages land here.' : `No ${tab} requests.`}</p>
      ) : (
        <div className="req-list">
          {shown.map((r) => {
            const open = openId === r.id;
            const preview = primaryText(r.details);
            return (
              <div className={`req-card ${open ? 'open' : ''}`} key={r.id}>
                <button className="req-main" onClick={() => setOpenId(open ? null : r.id)}>
                  <span className="req-when">{new Date(r.created_at).toLocaleDateString()}</span>
                  <span className="req-name">{r.name || 'No name'}</span>
                  <span className="req-service">{r.service || r.source}{r.estimate ? ` · ${r.estimate}` : ''}</span>
                  <span className="req-contact">{r.email || '—'}</span>
                  <span className="req-caret">{open ? '▾' : '▸'}</span>
                </button>
                {preview && !open && <button className="req-preview" onClick={() => setOpenId(r.id)}>“{preview}”</button>}
                {open && (
                  <div className="req-detail">
                    <BriefBody details={r.details} estimate={r.estimate} />
                    <div className="req-actions">
                      {r.status === 'new' && <button className="btn btn-primary btn-sm" onClick={() => convert(r.id)}>Convert to project →</button>}
                      {r.status === 'new' && <button className="btn btn-ghost btn-sm" onClick={() => archive(r.id, 'archived')}>Archive</button>}
                      {r.status === 'archived' && <button className="btn btn-ghost btn-sm" onClick={() => archive(r.id, 'new')}>Restore</button>}
                      {r.status === 'converted' && r.project_id && <button className="btn btn-ghost btn-sm" onClick={() => onOpen(r.project_id)}>Open project →</button>}
                      {r.email && <a className="btn btn-ghost btn-sm" href={`mailto:${r.email}`}>Email</a>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ---------- reviews section ---------- */
function ReviewsSection({ reviews, loading, reload }) {
  const set = async (id, status) => {
    await fetch('/api/admin/reviews', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, status }) });
    reload();
  };
  const pending = reviews.filter((r) => r.status === 'pending');
  const approved = reviews.filter((r) => r.status === 'approved');
  if (loading) return <p className="quote-sub">Loading reviews…</p>;
  return (
    <section>
      <h2 className="dash-h2">Reviews to approve <span className="dash-count">{pending.length}</span></h2>
      {pending.length === 0 ? <p className="quote-sub">No reviews waiting. Client reviews appear here before going live.</p> : (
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
      )}
      {approved.length > 0 && (
        <>
          <h2 className="dash-h2" style={{ marginTop: '2.4rem' }}>Live on the site <span className="dash-count">{approved.length}</span></h2>
          <div className="rev-mod-list">
            {approved.map((r) => (
              <div className="rev-mod" key={r.id}>
                <div className="rev-mod-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                <p className="rev-mod-body">“{r.body}”</p>
                <div className="rev-mod-foot">
                  <span>— {r.author_name}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => set(r.id, 'hidden')}>Hide</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/* ---------- project detail ---------- */
function ProjectDetail({ id, user }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('overview');

  const load = useCallback(() => {
    fetch(`/api/projects/${id}`).then((r) => r.json()).then(setData).catch(() => setData({ error: true }));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (!data) return <p className="quote-sub">Loading…</p>;
  if (data.error || !data.project) return <p className="quote-sub">Project not found.</p>;
  const p = data.project;
  const canManage = user.role === 'admin' || user.role === 'designer';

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
      {tab === 'overview' && <ProjectOverview id={id} p={p} data={data} user={user} canManage={canManage} reload={load} />}
    </>
  );
}

function ProjectOverview({ id, p, data, user, canManage, reload }) {
  const [msg, setMsg] = useState('');
  const [claimMsg, setClaimMsg] = useState('');

  const setStatus = async (status) => {
    await fetch(`/api/projects/${id}/status`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status }) });
    reload();
  };
  const logRevision = async (delta) => {
    await fetch(`/api/projects/${id}/revision`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ delta }) });
    reload();
  };
  const claim = async (release = false) => {
    setClaimMsg('');
    const res = await fetch(`/api/projects/${id}/claim`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ release }) });
    const d = await res.json().catch(() => ({}));
    if (d.already_claimed) setClaimMsg(`Already claimed${d.designer_name ? ` by ${d.designer_name}` : ''}.`);
    reload();
  };
  const send = async () => {
    if (!msg.trim()) return;
    await fetch(`/api/projects/${id}/messages`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ body: msg }) });
    setMsg('');
    reload();
  };
  const kickoff = async () => {
    const res = await fetch(`/api/projects/${id}/checkout`, { method: 'POST' });
    const d = await res.json().catch(() => ({}));
    if (d.url) window.location.href = d.url;
    else if (d.configured === false) alert('Online payments aren’t set up yet.');
    else alert(d.error || 'Could not start checkout.');
  };

  const used = n(p.revisions_used);
  const inc = n(p.revisions_included || 50);
  const revClass = used >= inc ? 'rev-over' : used >= inc - 5 ? 'rev-warn' : used >= inc - 10 ? 'rev-soft' : '';
  const du = daysUntil(p.due_date);
  const overdue = p.status !== 'delivered' && du != null && du < 0;

  return (
    <div className="proj-detail">
      <div className="proj-main">
        <div className="proj-head-row">
          <div>
            <h2 className="proj-name">{p.title}</h2>
            <p className="proj-sub">{p.service || '—'}{p.client_name ? ` · ${p.client_name}` : ''}{p.designer_name ? ` · Designer: ${p.designer_name}` : ''}</p>
          </div>
          <div className="proj-badges">
            {p.priority && p.priority !== 'normal' && <span className={`prio-badge prio-${p.priority}`}>{PRIORITY_LABEL[p.priority]}</span>}
            {p.due_date && <span className={`due-badge ${overdue ? 'over' : ''}`}>{overdue ? 'Overdue' : 'Due'} {fmtDay(p.due_date)}</span>}
            {money(p.value_cents) && <span className="val-badge">{money(p.value_cents)}</span>}
          </div>
        </div>

        {data.brief && <BriefPanel brief={data.brief} />}

        <div className="stage-track">
          {STAGES.map((s) => (
            <button key={s}
              className={`stage-step ${p.status === s ? 'active' : ''} ${STAGES.indexOf(s) < STAGES.indexOf(p.status) ? 'done' : ''}`}
              disabled={!canManage} onClick={() => canManage && setStatus(s)}>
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

        {canManage && <ProjectMeta id={id} p={p} isAdmin={user.role === 'admin'} reload={reload} />}

        {canManage && (
          <div className={`claim-box ${p.designer_name ? 'claimed' : ''}`}>
            {p.designer_name ? (
              <>
                <span><strong>Claimed by {p.designer_name}</strong></span>
                <button className="btn btn-ghost btn-sm" onClick={() => claim(true)}>Release</button>
              </>
            ) : (
              <>
                <span>Unclaimed — the first designer to claim it takes it.</span>
                <button className="btn btn-primary btn-sm" onClick={() => claim(false)}>Claim this project</button>
              </>
            )}
            {claimMsg && <span className="claim-msg">{claimMsg}</span>}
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
  );
}

function ProjectMeta({ id, p, isAdmin, reload }) {
  const [due, setDue] = useState(p.due_date ? String(p.due_date).slice(0, 10) : '');
  const [priority, setPriority] = useState(p.priority || 'normal');
  const [value, setValue] = useState(p.value_cents != null ? String(p.value_cents / 100) : '');
  const [notes, setNotes] = useState(p.notes || '');
  const [savedAt, setSavedAt] = useState(0);

  const save = async (patch) => {
    await fetch(`/api/projects/${id}/meta`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch) });
    setSavedAt(Date.now());
    reload();
  };

  return (
    <div className="meta-box">
      <span className="quote-label">Project details {savedAt ? <em className="meta-saved">· Saved</em> : null}</span>
      <div className="meta-grid">
        <label className="np-field"><span>Due date</span>
          <input type="date" className="w-input" value={due} onChange={(e) => setDue(e.target.value)} onBlur={() => save({ due_date: due || null })} />
        </label>
        <label className="np-field"><span>Priority</span>
          <select className="w-input" value={priority} onChange={(e) => { setPriority(e.target.value); save({ priority: e.target.value }); }}>
            <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option>
          </select>
        </label>
        {isAdmin && (
          <label className="np-field"><span>Value ($)</span>
            <input type="number" min="0" className="w-input" value={value} onChange={(e) => setValue(e.target.value)} onBlur={() => save({ value: value === '' ? null : value })} />
          </label>
        )}
      </div>
      <label className="np-field"><span>Internal notes {isAdmin ? '' : '(team only)'}</span>
        <textarea className="w-input" rows="2" placeholder="Notes for the team — not shown to the client." value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => save({ notes })} />
      </label>
    </div>
  );
}

/* ---------- reviews form (client) ---------- */
function ReviewForm({ projectId }) {
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [done, setDone] = useState(false);
  const submit = async () => {
    if (!body.trim()) return;
    await fetch('/api/reviews', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ project_id: projectId, rating, body }) });
    setDone(true);
  };
  if (done) return <div className="review-form"><p className="quote-sub" style={{ fontSize: '0.95rem' }}>Thanks. Your review will appear on the site once approved.</p></div>;
  return (
    <div className="review-form">
      <span className="quote-label">Leave a review</span>
      <div className="star-pick">
        {[1, 2, 3, 4, 5].map((nn) => (
          <button key={nn} className={`star ${nn <= rating ? 'on' : ''}`} onClick={() => setRating(nn)} aria-label={`${nn} stars`}>★</button>
        ))}
      </div>
      <textarea className="w-input" rows="3" placeholder="How was it working with Northdraft?" value={body} onChange={(e) => setBody(e.target.value)} />
      <button className="btn btn-primary btn-sm" onClick={submit} style={{ alignSelf: 'flex-start' }}>Submit review</button>
    </div>
  );
}

/* ---------- shared add-row ---------- */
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
      {items === null ? <p className="quote-sub">Loading…</p> : items.length === 0 ? <p className="quote-sub">Nothing pinned yet. Add images that capture the direction.</p> : (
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
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const [showLink, setShowLink] = useState(false);
  const load = () => fetch(`/api/projects/${id}/files`).then((r) => r.json()).then((d) => setFiles(d.files || [])).catch(() => setFiles([]));
  useEffect(() => { load(); }, [id]);

  const upload = async (file) => {
    if (!file) return;
    setErr(''); setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('name', file.name);
    const res = await fetch(`/api/projects/${id}/files`, { method: 'POST', body: fd });
    setUploading(false);
    if (res.ok) load();
    else {
      const d = await res.json().catch(() => ({}));
      setErr(d.error === 'too_large' ? 'That file is over the 50 MB limit.' : d.error === 'storage_not_configured' ? 'File storage isn’t set up yet.' : 'Upload failed. Try again.');
    }
  };
  const addLink = async (v) => {
    const res = await fetch(`/api/projects/${id}/files`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: v.name, url: v.url, kind: v.kind || 'file' }) });
    if (res.ok) { load(); return true; }
    return false;
  };
  const remove = async (fid) => {
    if (!window.confirm('Remove this file?')) return;
    await fetch(`/api/files/${fid}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="panel">
      <h2 className="dash-h2">Deliverables</h2>
      {canManage && (
        <div className="upload-box">
          <label className={`uploader ${uploading ? 'busy' : ''}`}>
            <input type="file" hidden disabled={uploading}
              onChange={(e) => { const f = e.target.files[0]; upload(f); e.target.value = ''; }} />
            <span className="uploader-ic">↑</span>
            <span>{uploading ? 'Uploading…' : 'Upload a file'}<em>Up to 50 MB · stored securely</em></span>
          </label>
          <button className="link-toggle" onClick={() => setShowLink((v) => !v)}>{showLink ? 'Hide link option' : 'or add by link'}</button>
          {showLink && <AddRow onAdd={addLink} label="Add link" fields={[{ name: 'name', placeholder: 'Name (e.g. Logo — SVG)' }, { name: 'url', placeholder: 'Download URL (https://…)' }, { name: 'kind', placeholder: 'Kind (logo, pdf…)' }]} />}
          {err && <p className="np-err" style={{ marginTop: '0.6rem' }}>{err}</p>}
        </div>
      )}
      {files === null ? <p className="quote-sub">Loading…</p> : files.length === 0 ? <p className="quote-sub">No files yet. Final assets will appear here to download.</p> : (
        <div className="file-list">
          {files.map((f) => (
            <div className="file-row reveal in" key={f.id}>
              <span className="file-kind">{f.kind || 'file'}</span>
              <a className="file-name" href={`/api/files/${f.id}?dl=1`}>{f.name}</a>
              {f.size ? <span className="file-size">{fmtSize(f.size)}</span> : null}
              <a className="file-dl" href={`/api/files/${f.id}?dl=1`}>Download ↓</a>
              {canManage && <button className="file-del" onClick={() => remove(f.id)} aria-label="Remove file">×</button>}
            </div>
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
  const proof = (proofs || []).find((pp) => pp.id === active);
  return (
    <div className="panel">
      <h2 className="dash-h2">Proof &amp; approve</h2>
      {canManage && <AddRow onAdd={add} label="Add proof" fields={[{ name: 'title', placeholder: 'Title (optional)' }, { name: 'image_url', placeholder: 'Proof image URL (https://…)' }]} />}
      {proofs === null ? <p className="quote-sub">Loading…</p> : proofs.length === 0 ? <p className="quote-sub">No proofs yet. Designers post versions here for review.</p> : (
        <>
          <div className="proof-versions">
            {proofs.map((pp) => (
              <button key={pp.id} className={`chip ${active === pp.id ? 'active' : ''}`} onClick={() => setActive(pp.id)}>
                v{pp.version}{pp.approved_at ? ' ✓' : ''}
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
  const [pending, setPending] = useState(null);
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
