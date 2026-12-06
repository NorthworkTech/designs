import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PageShell from './PageShell.jsx';

const SHOTS = [
  { src: '/work/northwork-website-01.webp', thumb: '/work/northwork-website-01-800.webp', caption: 'Everything Northwork, in one place.', note: 'Home page' },
  { src: '/work/northwork-website-02.webp', thumb: '/work/northwork-website-02-800.webp', caption: 'Your files, on every device.', note: 'Northwork Cloud' },
  { src: '/work/northwork-website-03.webp', thumb: '/work/northwork-website-03-800.webp', caption: 'Built for teams.', note: 'North Space' },
  { src: '/work/northwork-website-04.webp', thumb: '/work/northwork-website-04-800.webp', caption: 'Simple, honest pricing.', note: 'Pricing' },
  { src: '/work/northwork-website-05.webp', thumb: '/work/northwork-website-05-800.webp', caption: 'Find anything fast.', note: 'Header and sidebar menu' },
  { src: '/work/northwork-website-06.webp', thumb: '/work/northwork-website-06-800.webp', caption: 'There’s more to explore.', note: 'Home page tiles' },
];

const DID = [
  'Designed an Apple-style home page with four focused sections.',
  'Created dedicated pages for Northwork Cloud, North Space and pricing.',
  'Simplified the navigation to a slim header with a sidebar menu.',
];

const RESULT = [
  'A fast, accessible site that scores 100 for accessibility.',
  'Pages where every visitor can find what they need in one or two taps.',
];

export default function Work() {
  const [open, setOpen] = useState(null); // lightbox index

  useEffect(() => {
    if (open === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % SHOTS.length);
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + SHOTS.length) % SHOTS.length);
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

        <article className="work-project">
          <div className="work-hero" onClick={() => setOpen(0)} role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') setOpen(0); }} aria-label="View Northwork website">
            <img src={SHOTS[0].src} alt={SHOTS[0].caption} />
          </div>

          <div className="work-head">
            <div>
              <span className="work-cat">Website design</span>
              <h2>Northwork website</h2>
            </div>
            <p className="work-summary">
              A calm, uncrowded website for Northwork&rsquo;s devices and services.
              Each page carries one idea and one clear link.
            </p>
          </div>

          <div className="work-gallery">
            {SHOTS.map((s, i) => (
              <button type="button" className="work-shot" key={s.src} onClick={() => setOpen(i)} aria-label={`View: ${s.caption}`}>
                <img src={s.thumb} alt={s.caption} loading="lazy" />
                <span className="work-shot-cap">{s.note}</span>
              </button>
            ))}
          </div>

          <div className="work-detail">
            <section className="work-block">
              <h3>The brief</h3>
              <p>
                Northwork wanted a website that felt as simple as its products. It needed to
                introduce devices and services, show clear pricing, and stay easy to use on any screen.
              </p>
            </section>

            <section className="work-block">
              <h3>What we did</h3>
              <ul>{DID.map((d) => <li key={d}>{d}</li>)}</ul>
            </section>

            <section className="work-block">
              <h3>The result</h3>
              <ul>{RESULT.map((r) => <li key={r}>{r}</li>)}</ul>
            </section>

            <section className="work-block work-facts">
              <div>
                <span className="quote-label">Services</span>
                <p>Web design · Information architecture · Responsive design</p>
              </div>
              <div>
                <span className="quote-label">Client</span>
                <p><a href="https://northwork.app" target="_blank" rel="noopener noreferrer">northwork.app ↗</a></p>
              </div>
            </section>
          </div>

          <div className="work-cta">
            <p>Want work like this for your brand?</p>
            <Link to="/start?service=Websites" className="btn btn-primary">Start a project</Link>
          </div>
        </article>
      </main>

      {open !== null && (
        <div className="lightbox" onClick={() => setOpen(null)} role="dialog" aria-modal="true">
          <button className="lightbox-close" onClick={() => setOpen(null)} aria-label="Close">×</button>
          <figure className="lightbox-fig" onClick={(e) => e.stopPropagation()}>
            <img src={SHOTS[open].src} alt={SHOTS[open].caption} />
            <figcaption>{SHOTS[open].caption} <span>· {SHOTS[open].note}</span></figcaption>
          </figure>
        </div>
      )}
    </PageShell>
  );
}
