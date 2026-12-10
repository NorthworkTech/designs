import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PageShell from './PageShell.jsx';

const W = (name, caption, note) => ({
  src: `/work/${name}.webp`,
  thumb: `/work/${name}-800.webp`,
  caption,
  note,
});

const PROJECTS = [
  {
    id: 'northwork-website',
    cat: 'Website design',
    title: 'Northwork website',
    summary: 'A calm, uncrowded website for Northwork’s devices and services. Each page carries one idea and one clear link.',
    shots: [
      W('northwork-website-01', 'Everything Northwork, in one place.', 'Home page'),
      W('northwork-website-02', 'Your files, on every device.', 'Northwork Cloud'),
      W('northwork-website-03', 'Built for teams.', 'North Space'),
      W('northwork-website-04', 'Simple, honest pricing.', 'Pricing'),
      W('northwork-website-05', 'Find anything fast.', 'Header and sidebar menu'),
      W('northwork-website-06', 'There’s more to explore.', 'Home page tiles'),
    ],
    brief: 'Northwork wanted a website that felt as simple as its products. It needed to introduce devices and services, show clear pricing, and stay easy to use on any screen.',
    did: [
      'Designed a calm, focused home page with four clear sections.',
      'Created dedicated pages for Northwork Cloud, North Space and pricing.',
      'Simplified the navigation to a slim header with a sidebar menu.',
    ],
    result: [
      'A fast, accessible site that scores 100 for accessibility.',
      'Pages where every visitor can find what they need in one or two taps.',
    ],
    services: 'Web design · Information architecture · Responsive design',
    client: { label: 'northwork.app', href: 'https://northwork.app' },
  },
  {
    id: 'northwork-cloud',
    cat: 'Product design',
    title: 'Northwork Cloud',
    summary: 'One calm home for personal files, documents, photos and plans — easy to use on any device.',
    shots: [
      W('northwork-cloud-01', 'Your day, at a glance.', 'Today'),
      W('northwork-cloud-02', 'Your files, on every device.', 'Drive'),
      W('northwork-cloud-03', 'Write without distractions.', 'Docs'),
      W('northwork-cloud-04', 'Numbers, made clear.', 'Sheets'),
      W('northwork-cloud-05', 'Your week, in one view.', 'Calendar'),
      W('northwork-cloud-06', 'Your photos, kept safe.', 'Photos'),
    ],
    brief: 'One calm home for personal files, documents, photos and plans that is easy to use on any device.',
    did: 'Designed the app’s look and layout: the Today screen, Drive, Docs, Sheets with charts, Calendar and Photos. Everything uses one quiet, consistent design and works in landscape and portrait.',
    result: 'Your files, plans and photos sit together in one clear place, with the day’s events and reminders on the first screen.',
    services: 'Product design · UI design · Design system',
    client: { label: 'cloud.northwork.app', href: 'https://cloud.northwork.app' },
  },
  {
    id: 'north-space',
    cat: 'Product design',
    title: 'North Space',
    summary: 'A workspace for businesses that is simple to run and pleasant to work in every day.',
    shots: [
      W('north-space-01', 'Your team’s day, at a glance.', 'Today'),
      W('north-space-02', 'Simple to run.', 'Admin console'),
      W('north-space-03', 'Let clients book a time.', 'Booking page'),
      W('north-space-04', 'Write together, live.', 'Docs, co-editing'),
    ],
    brief: 'A workspace for businesses that is simple to run and pleasant to work in every day.',
    did: 'Designed the team’s Today screen, the admin console for people, apps and security, booking pages that clients can use without signing in, and documents that people edit together in real time.',
    result: 'Teams get one calm workspace, admins get one simple console, and clients can book a time in a few taps.',
    services: 'Product design · UI design · Admin and collaboration flows',
    client: { label: 'space.northwork.app', href: 'https://space.northwork.app' },
  },
];

// Flatten all shots for the lightbox, tagging each with its project offset.
const ALL_SHOTS = PROJECTS.flatMap((p) => p.shots);
const OFFSETS = [];
PROJECTS.reduce((acc, p) => { OFFSETS.push(acc); return acc + p.shots.length; }, 0);

function Detail({ title, body }) {
  return (
    <section className="work-block">
      <h3>{title}</h3>
      {Array.isArray(body) ? <ul>{body.map((x) => <li key={x}>{x}</li>)}</ul> : <p>{body}</p>}
    </section>
  );
}

export default function Work() {
  const [open, setOpen] = useState(null); // global lightbox index into ALL_SHOTS

  useEffect(() => {
    if (open === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % ALL_SHOTS.length);
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + ALL_SHOTS.length) % ALL_SHOTS.length);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <PageShell>
      <main className="quote-main">
        <div className="quote-intro">
          <p className="eyebrow">Our work</p>
          <h1>Real projects, designed by Northdraft Studios.</h1>
          <p className="quote-sub">A look at the work we take on, and how we approach it. More projects as they ship.</p>
        </div>

        {PROJECTS.map((p, pi) => {
          const offset = OFFSETS[pi];
          return (
            <article className="work-project" key={p.id}>
              <div className="work-hero" onClick={() => setOpen(offset)} role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') setOpen(offset); }} aria-label={`View ${p.title}`}>
                <img src={p.shots[0].src} alt={p.shots[0].caption} loading={pi === 0 ? 'eager' : 'lazy'} />
              </div>

              <div className="work-head">
                <div>
                  <span className="work-cat">{p.cat}</span>
                  <h2>{p.title}</h2>
                </div>
                <p className="work-summary">{p.summary}</p>
              </div>

              <div className="work-gallery">
                {p.shots.map((s, i) => (
                  <button type="button" className="work-shot" key={s.src} onClick={() => setOpen(offset + i)} aria-label={`View: ${s.caption}`}>
                    <img src={s.thumb} alt={s.caption} loading="lazy" />
                    <span className="work-shot-cap">{s.note}</span>
                  </button>
                ))}
              </div>

              <div className="work-detail">
                <Detail title="The brief" body={p.brief} />
                <Detail title="What we did" body={p.did} />
                <Detail title="The result" body={p.result} />
                <section className="work-block work-facts">
                  <div>
                    <span className="quote-label">Services</span>
                    <p>{p.services}</p>
                  </div>
                  <div>
                    <span className="quote-label">Client</span>
                    <p><a href={p.client.href} target="_blank" rel="noopener noreferrer">{p.client.label} ↗</a></p>
                  </div>
                </section>
              </div>
            </article>
          );
        })}

        <div className="work-cta">
          <p>Want work like this for your brand?</p>
          <Link to="/start?service=Websites" className="btn btn-primary">Start a project</Link>
        </div>
      </main>

      {open !== null && (
        <div className="lightbox" onClick={() => setOpen(null)} role="dialog" aria-modal="true">
          <button className="lightbox-close" onClick={() => setOpen(null)} aria-label="Close">×</button>
          <figure className="lightbox-fig" onClick={(e) => e.stopPropagation()}>
            <img src={ALL_SHOTS[open].src} alt={ALL_SHOTS[open].caption} />
            <figcaption>{ALL_SHOTS[open].caption} <span>· {ALL_SHOTS[open].note}</span></figcaption>
          </figure>
        </div>
      )}
    </PageShell>
  );
}
