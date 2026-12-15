import { Link } from 'react-router-dom';
import PageShell from './PageShell.jsx';

const OFFERINGS = [
  {
    title: 'App icons',
    body: 'Crisp, legible icons tuned for the Fio app grid — every size exported and ready to ship.',
    art: (
      <svg viewBox="0 0 320 200" className="gp-art" aria-hidden="true">
        <defs>
          <linearGradient id="gpa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2cd1f5" /><stop offset="0.5" stopColor="#2b5cf0" /><stop offset="1" stopColor="#7c3aed" /></linearGradient>
        </defs>
        <rect width="320" height="200" fill="#f1efe9" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${40 + i * 86} 60)`}>
            <rect width="66" height="66" rx="15" fill={i === 1 ? 'url(#gpa)' : '#191a1f'} />
            <path d={`M18 50 L33 20 L48 50`} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
        <rect x="44" y="140" width="58" height="7" rx="3.5" fill="#d9d7cf" />
        <rect x="130" y="140" width="58" height="7" rx="3.5" fill="#d9d7cf" />
        <rect x="216" y="140" width="58" height="7" rx="3.5" fill="#d9d7cf" />
      </svg>
    ),
  },
  {
    title: 'Feature graphics',
    body: 'Promotional and feature images that explain Fio at a glance — on-brand and sized for every placement.',
    art: (
      <svg viewBox="0 0 320 200" className="gp-art" aria-hidden="true">
        <defs>
          <linearGradient id="gpc" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor="#36d0f6" /><stop offset="0.55" stopColor="#2b5cf0" /><stop offset="1" stopColor="#6b27d6" /></linearGradient>
        </defs>
        <rect width="320" height="200" fill="#f1efe9" />
        <rect x="40" y="36" width="240" height="128" rx="12" fill="url(#gpc)" />
        <rect x="60" y="62" width="120" height="12" rx="6" fill="#ffffff" opacity="0.95" />
        <rect x="60" y="82" width="86" height="8" rx="4" fill="#ffffff" opacity="0.7" />
        <rect x="60" y="116" width="70" height="20" rx="10" fill="#ffffff" />
        <circle cx="232" cy="100" r="34" fill="#ffffff" opacity="0.14" />
      </svg>
    ),
  },
  {
    title: 'Store screenshots',
    body: 'Store screenshots that explain the app at a glance — framed, captioned, and on-brand.',
    art: (
      <svg viewBox="0 0 320 200" className="gp-art" aria-hidden="true">
        <defs>
          <linearGradient id="gpb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2cd1f5" /><stop offset="1" stopColor="#7c3aed" /></linearGradient>
        </defs>
        <rect width="320" height="200" fill="#f1efe9" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${46 + i * 80} 34)`}>
            <rect width="62" height="132" rx="10" fill={i === 1 ? 'url(#gpb)' : '#fff'} stroke="#dcdad3" strokeWidth="1.5" />
            <rect x="12" y="16" width="38" height="7" rx="3.5" fill={i === 1 ? 'rgba(255,255,255,0.8)' : '#c9c7c0'} />
            <rect x="12" y="30" width="26" height="5" rx="2.5" fill={i === 1 ? 'rgba(255,255,255,0.5)' : '#e0ded7'} />
            <rect x="12" y="52" width="38" height="56" rx="6" fill={i === 1 ? 'rgba(255,255,255,0.25)' : '#eceae3'} />
          </g>
        ))}
      </svg>
    ),
  },
];

export default function Fio() {
  return (
    <PageShell>
      <main className="quote-main">
        <div className="quote-intro">
          <p className="eyebrow">Design for Fio</p>
          <h1>App design for Fio.</h1>
          <p className="quote-sub">App icons, feature graphics, and store screenshots — made to spec for Fio, by Northdraft Studios.</p>
          <div className="hero-actions" style={{ justifyContent: 'center', marginTop: '1.6rem' }}>
            <Link to="/start?service=Something%20else" className="btn btn-primary">Start a project</Link>
            <Link to="/quote" className="btn btn-ghost">Get an estimate</Link>
          </div>
        </div>

        <div className="gp-grid">
          {OFFERINGS.map((o) => (
            <article className="gp-card" key={o.title}>
              <div className="gp-media">{o.art}</div>
              <h3>{o.title}</h3>
              <p>{o.body}</p>
            </article>
          ))}
        </div>

        <p className="tools-cta">Building on Fio? <Link to="/start?service=Something%20else">Tell us what you need →</Link></p>
      </main>
    </PageShell>
  );
}
