import { useEffect, useState } from 'react';
import PageShell from './PageShell.jsx';

const ROLE_LABEL = { admin: 'Admin', designer: 'Designer', client: 'Client' };

export default function Dashboard() {
  const [user, setUser] = useState(undefined); // undefined = loading

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, []);

  const signOut = async () => {
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    window.location.href = '/';
  };

  if (user === undefined) {
    return <PageShell><main className="quote-main"><p className="quote-sub" style={{ textAlign: 'center' }}>Loading…</p></main></PageShell>;
  }

  if (!user) {
    return (
      <PageShell>
        <main className="quote-main">
          <div className="quote-intro">
            <p className="eyebrow">Portal</p>
            <h1>Your projects, in one place.</h1>
            <p className="quote-sub">Sign in with your Northwork account to see your project status, files, and messages.</p>
            <div className="hero-actions" style={{ justifyContent: 'center', marginTop: '1.6rem' }}>
              <a className="btn btn-primary" href="/api/auth/login">Sign in with Northwork</a>
            </div>
          </div>
        </main>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <main className="quote-main">
        <div className="dash-head">
          <div>
            <p className="eyebrow">{ROLE_LABEL[user.role] || 'Member'} · Portal</p>
            <h1 className="dash-title">Hi, {user.name}.</h1>
          </div>
          <button className="btn btn-ghost" onClick={signOut}>Sign out</button>
        </div>
        {user.role === 'admin' ? <AdminRequests /> : <RolePlaceholder role={user.role} />}
      </main>
    </PageShell>
  );
}

function AdminRequests() {
  const [state, setState] = useState({ loading: true, requests: [] });
  useEffect(() => {
    fetch('/api/admin/requests')
      .then((r) => r.json())
      .then((d) => setState({ loading: false, requests: d.requests || [] }))
      .catch(() => setState({ loading: false, requests: [] }));
  }, []);

  if (state.loading) return <p className="quote-sub">Loading requests…</p>;

  return (
    <section>
      <h2 className="dash-h2">Requests <span className="dash-count">{state.requests.length}</span></h2>
      {state.requests.length === 0 ? (
        <p className="quote-sub">No requests yet. New briefs and contact messages will appear here.</p>
      ) : (
        <div className="dash-table">
          <div className="dash-row dash-rowhead">
            <span>When</span><span>Name</span><span>Service</span><span>Source</span><span>Contact</span>
          </div>
          {state.requests.map((r) => (
            <div className="dash-row" key={r.id}>
              <span>{new Date(r.created_at).toLocaleDateString()}</span>
              <span>{r.name || '—'}</span>
              <span>{r.service || '—'}{r.estimate ? ` · ${r.estimate}` : ''}</span>
              <span><em className="dash-tag">{r.source}</em></span>
              <span>{r.email || '—'}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function RolePlaceholder({ role }) {
  return (
    <div className="dash-placeholder">
      <p className="quote-sub">
        {role === 'designer'
          ? 'Your assigned projects will appear here. The full designer workspace is coming next.'
          : 'Your projects, files, and messages will appear here once your project kicks off.'}
      </p>
    </div>
  );
}
