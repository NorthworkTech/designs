import { useEffect, useRef, useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import QuoteBuilder from './pages/QuoteBuilder.jsx';
import BriefWizard from './pages/BriefWizard.jsx';
import ToolsHub from './pages/ToolsHub.jsx';
import Palette from './pages/tools/Palette.jsx';
import FontPairing from './pages/tools/FontPairing.jsx';
import LogoMockup from './pages/tools/LogoMockup.jsx';
import KitExport from './pages/tools/KitExport.jsx';
import BrandAssets from './pages/tools/BrandAssets.jsx';
import GuidePocket from './pages/GuidePocket.jsx';
import Work from './pages/Work.jsx';
import Dashboard from './pages/Dashboard.jsx';

/* Editable: shown in the hero availability pill */
const AVAILABILITY = 'December 3';

const SERVICES = [
  {
    num: '01',
    title: 'Logos & icons',
    body: 'A custom logo built for your brand, delivered in every format you need — from your website to your business cards.',
  },
  {
    num: '02',
    title: 'Posters & flyers',
    body: 'Posters and flyers designed to communicate clearly, in print or on screen.',
  },
  {
    num: '03',
    title: 'Presentations',
    body: 'Clear, considered slide decks that hold attention.',
  },
  {
    num: '04',
    title: 'Websites',
    body: 'A clean, professional website, tailored to your needs.',
  },
  {
    num: '05',
    title: 'Business cards & stickers',
    body: 'Business cards and stickers, designed and print-ready.',
  },
];

// Real client work. Each item: { src, title, client }.
// Images live in /public/gallery/. Add entries here as work is added.
const GALLERY = [];

/* Case studies — add entries to switch on the "Our Work" section.
   Shape: { id, title, type, client, brief, result, quote, before, after }
   Put images in /public/work/ and reference as "/work/<file>". */
const CASE_STUDIES = [];

const FAQS = [
  {
    q: 'What services does Northdraft Studios offer?',
    a: "We're an online graphic design studio. Our specialties include custom logo and icon design, posters and flyers, presentations, business cards and stickers, and full websites. If you need something design-related that isn't listed, just ask.",
  },
  {
    q: 'How much does a custom logo cost?',
    a: 'Every project is priced to its scope. Send a short description of what you need and we\'ll reply with a clear quote, with no obligation.',
  },
  {
    q: 'Do you work with clients remotely?',
    a: 'Yes. We\'re a fully online studio and work with clients anywhere. Everything happens over email, so your location is never a barrier.',
  },
  {
    q: 'How does the design process work?',
    a: 'It starts with a short conversation about your goals, style, and any references. We then design initial concepts, share them with you, and refine based on your feedback.',
  },
  {
    q: 'How many revisions do I get?',
    a: 'We work with you until the result fits your brand, refining the design based on your feedback.',
  },
  {
    q: 'What files will I receive for my logo?',
    a: 'You\'ll receive your finished logo in the formats you need for digital and print, so it stays sharp everywhere — from your website and social media to business cards and signage.',
  },
  {
    q: 'Can you design and ship physical products?',
    a: 'Yes. Beyond digital files, our print team can produce physical products such as business cards and stickers and ship them to you.',
  },
  {
    q: 'How do I get started?',
    a: 'Email us at designs@northwork.app or call (845) 213-2071 with a bit about your project, and we\'ll reply with next steps and a quote.',
  },
];

/* Wrap content to fade/slide in when it scrolls into view */
function Reveal({ as: Tag = 'div', className = '', children, delay = 0, style, ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.unobserve(el);
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${shown ? 'in' : ''} ${className}`.trim()}
      style={{ transitionDelay: `${delay}ms`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`nav ${scrolled ? 'scrolled' : ''}`}>
      <div className="nav-inner">
        <a href="#top" className="brand">
          <img src="/logo.png" alt="" className="brand-logo" />
          Northdraft<span>Studios</span>
        </a>
        <nav className="nav-links">
          <a href="#services">Services</a>
          <Link to="/work">Work</Link>
          <a href="#products">Products</a>
          <a href="#reviews">Reviews</a>
          <a href="#faq">FAQ</a>
          <Link to="/tools">Tools</Link>
          <Link to="/portal">Portal</Link>
          <a href="#contact">Contact</a>
        </nav>
        <Link to="/quote" className="nav-cta">Get a quote</Link>
      </div>
    </header>
  );
}

function HeroHeadline() {
  // Word-by-word blur-in reveal (Zen-style). "speaks for itself" is the coral accent.
  const words = [
    { t: 'Design' }, { t: 'that' }, { br: true },
    { t: 'speaks', accent: true }, { t: 'for', accent: true }, { t: 'itself.', accent: true },
  ];
  let i = 0;
  return (
    <h1 className="hero-title">
      {words.map((w, idx) =>
        w.br ? (
          <br key={idx} className="title-br" />
        ) : (
          <span
            key={idx}
            className={`word ${w.accent ? 'word-accent' : ''}`}
            style={{ animationDelay: `${(i++) * 90}ms` }}
          >
            {w.t}
          </span>
        )
      )}
    </h1>
  );
}

function BrandGrad({ id }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#2cd1f5" />
      <stop offset="0.5" stopColor="#2b5cf0" />
      <stop offset="1" stopColor="#7c3aed" />
    </linearGradient>
  );
}

/* Abstract line-art backdrop for the hero */
function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-dots" />
    </div>
  );
}

/* Per-service graphic — rich "finished work" compositions shown in the preview */
function ServiceArt({ index }) {
  const G = `sg${index}`;
  const sans = { fontFamily: '"Bricolage Grotesque", sans-serif' };
  const serif = { fontFamily: '"EB Garamond", Georgia, serif' };
  const sh = `url(#${G}sh)`;
  const soft = `url(#${G}soft)`;

  const defs = (
    <defs>
      <linearGradient id={G} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2cd1f5" />
        <stop offset="0.5" stopColor="#2b5cf0" />
        <stop offset="1" stopColor="#7c3aed" />
      </linearGradient>
      <linearGradient id={`${G}v`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#36d0f6" />
        <stop offset="0.55" stopColor="#2b5cf0" />
        <stop offset="1" stopColor="#6b27d6" />
      </linearGradient>
      <linearGradient id={`${G}surface`} x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#f1eee7" />
        <stop offset="1" stopColor="#ddd8cc" />
      </linearGradient>
      <linearGradient id={`${G}wall`} x1="0" y1="0" x2="0.9" y2="1">
        <stop offset="0" stopColor="#f4f1ea" />
        <stop offset="1" stopColor="#e5e0d5" />
      </linearGradient>
      <linearGradient id={`${G}metal`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#c6cad0" />
        <stop offset="0.12" stopColor="#edeff2" />
        <stop offset="0.5" stopColor="#d2d6dc" />
        <stop offset="0.88" stopColor="#eceef1" />
        <stop offset="1" stopColor="#bcc0c7" />
      </linearGradient>
      <linearGradient id={`${G}frame`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#30333a" />
        <stop offset="0.5" stopColor="#1c1e23" />
        <stop offset="1" stopColor="#101115" />
      </linearGradient>
      <linearGradient id={`${G}screen`} x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#f1f4f9" />
      </linearGradient>
      <radialGradient id={`${G}gl`} cx="0.32" cy="0.26" r="0.8">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <filter id={`${G}sh`} x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#1a1c22" floodOpacity="0.22" />
      </filter>
      <filter id={`${G}soft`} x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="9" stdDeviation="11" floodColor="#1a1c22" floodOpacity="0.26" />
      </filter>
      <filter id={`${G}blur`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
    </defs>
  );

  // 0 — Brand identity flat-lay on a desk
  const brand = (
    <g>
      <rect width="320" height="200" fill={`url(#${G}surface)`} />
      <rect width="320" height="200" fill={`url(#${G}gl)`} />
      <g transform="rotate(7 250 112)" filter={soft}>
        <rect x="214" y="52" width="76" height="120" rx="9" fill="#ffffff" />
        <rect x="228" y="66" width="48" height="28" rx="5" fill="#2cd1f5" />
        <rect x="228" y="100" width="48" height="28" rx="5" fill="#2b5cf0" />
        <rect x="228" y="134" width="48" height="26" rx="5" fill="#7c3aed" />
      </g>
      <g transform="rotate(-4 120 104)" filter={soft}>
        <rect x="44" y="28" width="150" height="152" rx="6" fill="#ffffff" />
        <rect x="92" y="54" width="54" height="54" rx="13" fill="#14161c" />
        <image href="/logo.png" x="100" y="62" width="38" height="38" preserveAspectRatio="xMidYMid meet" />
        <text x="119" y="140" style={serif} fontSize="19" fontWeight="600" fill="#17181d" textAnchor="middle">Northdraft</text>
        <text x="119" y="155" style={sans} fontSize="7" letterSpacing="4" fill="#9a9992" textAnchor="middle">STUDIOS</text>
      </g>
      <g transform="rotate(9 118 176)" filter={soft}>
        <rect x="56" y="150" width="104" height="60" rx="8" fill={`url(#${G})`} />
        <image href="/logo.png" x="68" y="162" width="20" height="20" preserveAspectRatio="xMidYMid meet" />
        <rect x="68" y="190" width="54" height="3" rx="1.5" fill="#ffffff" opacity="0.9" />
        <rect x="68" y="198" width="36" height="3" rx="1.5" fill="#ffffff" opacity="0.6" />
      </g>
    </g>
  );

  // 1 — Framed poster on a wall
  const poster = (
    <g>
      <rect width="320" height="200" fill={`url(#${G}wall)`} />
      <rect width="320" height="200" fill={`url(#${G}gl)`} />
      <g filter={soft}>
        <rect x="98" y="18" width="124" height="164" rx="3" fill={`url(#${G}frame)`} />
        <rect x="106" y="26" width="108" height="148" rx="1.5" fill="#ffffff" />
      </g>
      <clipPath id={`${G}pc`}><rect x="114" y="34" width="92" height="132" rx="1" /></clipPath>
      <g clipPath={`url(#${G}pc)`}>
        <rect x="114" y="34" width="92" height="132" fill={`url(#${G}v)`} />
        <circle cx="200" cy="150" r="60" fill={`url(#${G}gl)`} opacity="0.5" />
        <text x="122" y="54" style={sans} fontSize="5.5" letterSpacing="2" fill="#ffffff" opacity="0.85">NORTHDRAFT</text>
        <text x="121" y="90" style={sans} fontSize="23" fontWeight="600" fill="#ffffff" letterSpacing="-0.5">FORM</text>
        <text x="121" y="114" style={sans} fontSize="23" fontWeight="600" fill="#ffffff">&amp;</text>
        <text x="121" y="134" style={sans} fontSize="14.5" fontWeight="600" fill="#ffffff" opacity="0.95" letterSpacing="-0.3">FUNCTION</text>
        <rect x="122" y="144" width="58" height="1.2" fill="#ffffff" opacity="0.6" />
        <text x="122" y="155" style={sans} fontSize="5" letterSpacing="1" fill="#ffffff" opacity="0.9">11.26 · THE HALL</text>
      </g>
      <polygon points="106,26 150,26 118,174 106,174" fill="#ffffff" opacity="0.07" />
    </g>
  );

  // 2 — Presentation slide on a laptop
  const slide = (
    <g>
      <rect width="320" height="200" fill={`url(#${G}surface)`} />
      <rect width="320" height="200" fill={`url(#${G}gl)`} />
      <ellipse cx="160" cy="170" rx="138" ry="13" fill="#15161a" opacity="0.14" filter={`url(#${G}blur)`} />
      <g filter={soft}>
        <rect x="52" y="14" width="216" height="126" rx="10" fill="#1b1d23" />
      </g>
      <rect x="60" y="22" width="200" height="110" rx="3" fill={`url(#${G}screen)`} />
      <circle cx="160" cy="18" r="1" fill="#3a3d45" />
      <clipPath id={`${G}sc`}><rect x="60" y="22" width="200" height="110" rx="3" /></clipPath>
      <g clipPath={`url(#${G}sc)`}>
        <g transform="translate(60,22)">
          <text x="16" y="26" style={serif} fontSize="13" fontWeight="600" fill="#17181d">Quarterly review</text>
          <text x="16" y="38" style={sans} fontSize="6" fill="#8a8a90">Revenue by quarter · 2026</text>
          <circle cx="184" cy="22" r="3" fill={`url(#${G})`} />
          <line x1="16" y1="96" x2="186" y2="96" stroke="#dedcd4" strokeWidth="1" />
          {[[16, 20, '#cfe0fb'], [58, 32, '#9fc0f7'], [100, 44, '#4f7df2'], [142, 56, '#2b5cf0']].map(([x, h, c], i) => (
            <rect key={i} x={x} y={96 - h} width="30" height={h} rx="3" fill={c} />
          ))}
          <polyline points="31,76 73,64 115,52 157,40" fill="none" stroke="#7c3aed" strokeWidth="1.6" strokeLinecap="round" />
          {[[31, 76], [73, 64], [115, 52], [157, 40]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.2" fill="#7c3aed" />)}
          {['Q1', 'Q2', 'Q3', 'Q4'].map((q, i) => <text key={q} x={31 + i * 42} y="108" style={sans} fontSize="5.5" fill="#9a9992" textAnchor="middle">{q}</text>)}
        </g>
      </g>
      <path d="M32 140 H288 L302 156 Q303 160 298 160 H22 Q17 160 18 156 Z" fill={`url(#${G}metal)`} />
      <rect x="140" y="140" width="40" height="5" rx="2.5" fill="#b9bdc4" />
    </g>
  );

  // 3 — Website on a laptop with a phone
  const web = (
    <g>
      <rect width="320" height="200" fill={`url(#${G}surface)`} />
      <rect width="320" height="200" fill={`url(#${G}gl)`} />
      <ellipse cx="150" cy="168" rx="130" ry="12" fill="#15161a" opacity="0.13" filter={`url(#${G}blur)`} />
      <g filter={soft}>
        <rect x="30" y="12" width="208" height="122" rx="9" fill="#1b1d23" />
      </g>
      <rect x="37" y="19" width="194" height="108" rx="3" fill="#f4f2ec" />
      <clipPath id={`${G}wc`}><rect x="37" y="19" width="194" height="108" rx="3" /></clipPath>
      <g clipPath={`url(#${G}wc)`}>
        <g transform="translate(37,19)">
        <rect width="194" height="20" fill="#ffffff" />
        <image href="/logo.png" x="12" y="5" width="10" height="10" preserveAspectRatio="xMidYMid meet" />
        <text x="26" y="13" style={serif} fontSize="8" fontWeight="600" fill="#17181d">Northdraft</text>
        <rect x="150" y="6" width="34" height="9" rx="4.5" fill={`url(#${G})`} />
        <text x="167" y="12.5" style={sans} fontSize="5" fontWeight="600" fill="#ffffff" textAnchor="middle">Start</text>
        <text x="14" y="50" style={serif} fontSize="15" fontWeight="600" fill="#17181d">Build your</text>
        <text x="14" y="68" style={serif} fontSize="15" fontWeight="500" fontStyle="italic" fill="#2b5cf0">brand.</text>
        <rect x="14" y="78" width="46" height="13" rx="6.5" fill="#17181d" />
        <text x="37" y="87" style={sans} fontSize="5.5" fontWeight="500" fill="#ffffff" textAnchor="middle">Get started</text>
        <rect x="124" y="30" width="62" height="54" rx="8" fill={`url(#${G})`} />
        <circle cx="155" cy="54" r="16" fill={`url(#${G}gl)`} />
        </g>
      </g>
      <path d="M14 134 H262 L276 150 Q277 154 272 154 H4 Q-1 150 0 150 Z" fill={`url(#${G}metal)`} />
      <rect x="120" y="134" width="40" height="5" rx="2.5" fill="#b9bdc4" />
      <g filter={soft}>
        <rect x="234" y="92" width="58" height="104" rx="12" fill="#1b1d23" />
        <rect x="238" y="96" width="50" height="96" rx="9" fill="#ffffff" />
      </g>
      <rect x="252" y="99" width="22" height="3" rx="1.5" fill="#1b1d23" />
      <clipPath id={`${G}ph`}><rect x="238" y="104" width="50" height="88" rx="2" /></clipPath>
      <g clipPath={`url(#${G}ph)`}>
        <rect x="238" y="104" width="50" height="34" fill={`url(#${G})`} />
        <text x="246" y="124" style={serif} fontSize="8" fontWeight="600" fill="#ffffff">Build</text>
        <rect x="246" y="146" width="34" height="5" rx="2.5" fill="#e4e2db" />
        <rect x="246" y="156" width="26" height="5" rx="2.5" fill="#eceae4" />
        <rect x="246" y="168" width="34" height="14" rx="4" fill="#17181d" />
      </g>
    </g>
  );

  // 4 — Business cards on a desk
  const cards = (
    <g>
      <rect width="320" height="200" fill={`url(#${G}surface)`} />
      <rect width="320" height="200" fill={`url(#${G}gl)`} />
      <ellipse cx="156" cy="150" rx="128" ry="18" fill="#15161a" opacity="0.12" filter={`url(#${G}blur)`} />
      <g transform="rotate(-8 150 104)" filter={soft}>
        <rect x="74" y="54" width="176" height="104" rx="11" fill={`url(#${G})`} />
        <image href="/logo.png" x="200" y="116" width="34" height="34" opacity="0.9" preserveAspectRatio="xMidYMid meet" />
        <circle cx="112" cy="94" r="40" fill="#ffffff" opacity="0.08" />
      </g>
      <g transform="rotate(5 150 110)" filter={soft}>
        <rect x="60" y="70" width="176" height="104" rx="11" fill="#ffffff" />
        <image href="/logo.png" x="76" y="84" width="26" height="26" preserveAspectRatio="xMidYMid meet" />
        <text x="76" y="134" style={serif} fontSize="17" fontWeight="600" fill="#17181d">Ada Rivera</text>
        <text x="77" y="148" style={sans} fontSize="8" letterSpacing="1.2" fill="#8a8a90">CREATIVE DIRECTOR</text>
        <rect x="76" y="156" width="60" height="2.5" rx="1.25" fill={`url(#${G})`} />
        <text x="76" y="170" style={sans} fontSize="7.5" fill="#a7a59d">ada@studio.com · studio.com</text>
      </g>
    </g>
  );

  const graphics = [brand, poster, slide, web, cards];

  return (
    <svg className="service-art" viewBox="0 0 320 200" aria-hidden="true">
      {defs}
      {graphics[index] || graphics[0]}
    </svg>
  );
}

/* Abstract gradient ribbon motif for the dark bands */
function BandArt() {
  return (
    <svg className="band-art" viewBox="0 0 600 400" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs><BrandGrad id="bda" /></defs>
      <path d="M-40 300 Q 150 120 320 280 T 640 220" stroke="url(#bda)" strokeWidth="2" opacity="0.5" />
      <path d="M-40 340 Q 150 160 320 320 T 640 260" stroke="url(#bda)" strokeWidth="2" opacity="0.3" />
      <circle cx="520" cy="90" r="140" stroke="url(#bda)" strokeWidth="1.5" opacity="0.25" fill="none" />
      <circle cx="520" cy="90" r="90" stroke="url(#bda)" strokeWidth="1.5" opacity="0.2" fill="none" />
    </svg>
  );
}

function Hero() {
  return (
    <section className="hero" id="top">
      <HeroArt />
      <div className="hero-content">
        <p className="eyebrow reveal in">Northdraft Studios</p>
        <HeroHeadline />
        <p className="availability reveal in" style={{ transitionDelay: '480ms' }}>
          <span className="avail-dot" /> Booking new projects · Next opening <strong>{AVAILABILITY}</strong>
        </p>
        <p className="hero-sub reveal in" style={{ transitionDelay: '520ms' }}>
          An online graphic design studio. Custom logos, brand identity, print,
          presentations, and websites.
        </p>
        <div className="hero-actions reveal in" style={{ transitionDelay: '600ms' }}>
          <Link to="/quote" className="btn btn-primary">Get an instant quote</Link>
          <a href="#services" className="btn btn-ghost">Explore services</a>
        </div>
        <p className="hero-meta reveal in" style={{ transitionDelay: '680ms' }}>
          Logos &nbsp;·&nbsp; Brand Identity &nbsp;·&nbsp; Print &nbsp;·&nbsp; Presentations &nbsp;·&nbsp; Websites
        </p>
      </div>
    </section>
  );
}

function DribbbleIcon({ size = 22 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M12 24C5.385 24 0 18.615 0 12S5.385 0 12 0s12 5.385 12 12-5.385 12-12 12zm10.12-10.358c-.35-.11-3.17-.953-6.384-.438 1.34 3.684 1.887 6.684 1.992 7.308 2.3-1.555 3.936-4.02 4.392-6.87zm-6.115 7.808c-.153-.9-.75-4.032-2.19-7.77l-.066.02c-5.79 2.015-7.86 6.025-8.04 6.4 1.73 1.358 3.92 2.166 6.29 2.166 1.42 0 2.77-.29 4-.816zm-11.62-2.58c.232-.4 3.045-5.055 8.332-6.765.135-.045.27-.084.405-.12-.26-.585-.54-1.167-.832-1.74C7.17 11.775 2.206 11.71 1.756 11.7l-.004.312c0 2.633.998 5.037 2.634 6.855zm-2.42-8.955c.46.008 4.683.026 9.477-1.248-1.698-3.018-3.53-5.558-3.8-5.928-2.868 1.35-5.01 3.99-5.676 7.17zM9.6 2.052c.282.38 2.145 2.914 3.822 6 3.645-1.365 5.19-3.44 5.373-3.702-1.81-1.61-4.19-2.586-6.795-2.586-.825 0-1.63.1-2.4.285zm10.335 3.483c-.218.29-1.935 2.493-5.724 4.04.24.49.47.985.68 1.486.08.18.15.36.22.53 3.41-.43 6.8.26 7.14.33-.02-2.42-.88-4.64-2.31-6.38z" />
    </svg>
  );
}

function Services() {
  const [active, setActive] = useState(0);
  const s = SERVICES[active];
  return (
    <section className="section band-white" id="services">
      <Reveal className="section-head">
        <p className="eyebrow">Our Services</p>
        <h2>Everything your brand needs.</h2>
      </Reveal>

      <Reveal className="features">
        <div className="feature-list" role="tablist" aria-label="Services">
          {SERVICES.map((item, i) => (
            <button
              key={item.num}
              role="tab"
              aria-selected={active === i}
              className={`feature-item ${active === i ? 'active' : ''}`}
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
            >
              <span className="feature-num">{item.num}</span>
              <span className="feature-name">{item.title}</span>
              <span className="feature-arrow" aria-hidden="true">→</span>
            </button>
          ))}
          <a className="feature-more" href="#contact">Need something else? Contact us →</a>
        </div>

        <div className="feature-preview">
          <div className="preview-window">
            <div className="preview-bar"><span /><span /><span /></div>
            <div className="preview-body" key={active}>
              <div className="preview-graphic"><ServiceArt index={active} /></div>
              <div className="preview-copy">
                <div className="preview-num">{s.num}</div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function CaseStudies() {
  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState(null);
  if (CASE_STUDIES.length === 0) return null;

  const types = ['All', ...Array.from(new Set(CASE_STUDIES.map((c) => c.type)))];
  const shown = CASE_STUDIES.filter((c) => filter === 'All' || c.type === filter);
  const cs = open != null ? CASE_STUDIES[open] : null;

  return (
    <section className="section band-white" id="work">
      <Reveal className="section-head">
        <p className="eyebrow">Our Work</p>
        <h2>Selected case studies.</h2>
      </Reveal>
      <Reveal className="cs-filters">
        {types.map((t) => (
          <button key={t} className={`chip ${filter === t ? 'active' : ''}`} onClick={() => setFilter(t)}>{t}</button>
        ))}
      </Reveal>
      <div className="cs-grid">
        {shown.map((c) => (
          <Reveal as="button" className="cs-card" key={c.id} onClick={() => setOpen(CASE_STUDIES.indexOf(c))}>
            <div className="cs-thumb"><img src={c.after} alt={c.title} loading="lazy" /></div>
            <div className="cs-meta"><span className="cs-type">{c.type}</span><h3>{c.title}</h3></div>
          </Reveal>
        ))}
      </div>

      {cs && (
        <div className="cs-modal" onClick={() => setOpen(null)} role="dialog" aria-modal="true">
          <div className="cs-dialog" onClick={(e) => e.stopPropagation()}>
            <button className="lightbox-close" onClick={() => setOpen(null)} aria-label="Close">×</button>
            <div className="cs-ba">
              <figure><img src={cs.before} alt="Before" /><figcaption>Before</figcaption></figure>
              <figure><img src={cs.after} alt="After" /><figcaption>After</figcaption></figure>
            </div>
            <div className="cs-body">
              <span className="cs-type">{cs.type}</span>
              <h3>{cs.title}</h3>
              <p className="cs-sec"><b>Brief</b> {cs.brief}</p>
              <p className="cs-sec"><b>Result</b> {cs.result}</p>
              {cs.quote && <blockquote className="cs-quote">“{cs.quote}”<cite>— {cs.client}</cite></blockquote>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Gallery() {
  const [active, setActive] = useState(null); // index of open lightbox image

  useEffect(() => {
    if (active === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setActive(null);
      if (e.key === 'ArrowRight') setActive((i) => (i + 1) % GALLERY.length);
      if (e.key === 'ArrowLeft') setActive((i) => (i - 1 + GALLERY.length) % GALLERY.length);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [active]);

  if (GALLERY.length === 0) return null;

  return (
    <section className="section" id="work">
      <Reveal className="section-head">
        <p className="eyebrow">Our Work</p>
        <h2>Designs we're proud of.</h2>
      </Reveal>

      <div className="gallery">
        {GALLERY.map((item, i) => (
          <Reveal
            as="button"
            type="button"
            className="gallery-item"
            key={item.src}
            onClick={() => setActive(i)}
            aria-label={`View ${item.title}`}
          >
            <img src={item.src} alt={item.title} loading="lazy" />
            <span className="gallery-caption">
              <strong>{item.title}</strong>
              {item.client && <em>{item.client}</em>}
            </span>
          </Reveal>
        ))}
      </div>

      {active !== null && (
        <div className="lightbox" onClick={() => setActive(null)} role="dialog" aria-modal="true">
          <button className="lightbox-close" aria-label="Close">×</button>
          <img
            src={GALLERY[active].src}
            alt={GALLERY[active].title}
            onClick={(e) => e.stopPropagation()}
          />
          <p className="lightbox-caption">
            {GALLERY[active].title}
            {GALLERY[active].client ? ` — ${GALLERY[active].client}` : ''}
          </p>
        </div>
      )}
    </section>
  );
}

function Products() {
  return (
    <section className="band" id="products">
      <BandArt />
      <Reveal className="band-inner">
        <p className="eyebrow eyebrow-light">Physical Products</p>
        <h2>From the screen to your hands.</h2>
        <p className="band-sub">
          Beyond digital design, we produce and ship physical products — printed, packaged,
          and delivered.
        </p>
        <a href="#contact" className="btn btn-light">Get a quote</a>
      </Reveal>
    </section>
  );
}

const FALLBACK_REVIEW = {
  body: 'Clear communication from start to finish, and the final work was exactly what we needed. Delivered on time.',
  author_name: 'M. Magic',
  rating: 5,
};

function Reviews() {
  const [review, setReview] = useState(FALLBACK_REVIEW);
  useEffect(() => {
    fetch('/api/reviews')
      .then((r) => r.json())
      .then((d) => { if (d.reviews && d.reviews.length) setReview(d.reviews[0]); })
      .catch(() => {});
  }, []);
  return (
    <section className="section" id="reviews">
      <Reveal className="section-head">
        <p className="eyebrow">Reviews</p>
        <h2>What our clients say.</h2>
      </Reveal>
      <div className="reviews">
        <Reveal as="figure" className="quote">
          <blockquote>{review.body}</blockquote>
          <figcaption>
            {review.rating ? <span className="stars">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span> : null}
            {' '}— {review.author_name || 'A happy client'}
          </figcaption>
        </Reveal>
      </div>
    </section>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`faq-item ${open ? 'open' : ''}`}>
      <button className="faq-q" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>{q}</span>
        <span className="faq-icon" aria-hidden="true">+</span>
      </button>
      <div className="faq-a-wrap">
        <p className="faq-a">{a}</p>
      </div>
    </div>
  );
}

function Faq() {
  // FAQPage structured data — single source of truth from FAQS.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };

  return (
    <section className="section band-white" id="faq">
      <Reveal className="section-head">
        <p className="eyebrow">FAQ</p>
        <h2>Questions, answered.</h2>
      </Reveal>
      <Reveal className="faq-list">
        {FAQS.map((item) => (
          <FaqItem key={item.q} {...item} />
        ))}
      </Reveal>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </section>
  );
}

function Contact() {
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = (fd.get('name') || '').toString();
    const email = (fd.get('email') || '').toString();
    const message = (fd.get('message') || '').toString();
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, email, source: 'contact', details: { message } }),
      });
      if (res.ok) { setSent(true); return; }
    } catch { /* fall through to email */ }
    const subject = encodeURIComponent(`New project inquiry from ${name}`);
    const bodyText = encodeURIComponent(`${message}\n\n— ${name}\n${email}`);
    window.location.href = `mailto:designs@northwork.app?subject=${subject}&body=${bodyText}`;
    setSent(true);
  };

  return (
    <section className="contact" id="contact">
      <BandArt />
      <Reveal className="contact-inner">
        <p className="eyebrow eyebrow-light">Contact</p>
        <h2>Start a project.</h2>
        <p className="contact-lead">
          Send a message, or find our work on Dribbble.
        </p>

        <div className="contact-cols">
          <div className="contact-form-wrap">
            {sent ? (
              <div className="contact-thanks">
                <h3>Message received.</h3>
                <p>We'll get back to you soon.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="contact-form">
                <div className="field">
                  <label htmlFor="cf-name">Name</label>
                  <input id="cf-name" name="name" type="text" autoComplete="name" required />
                </div>
                <div className="field">
                  <label htmlFor="cf-email">Email</label>
                  <input id="cf-email" name="email" type="email" autoComplete="email" required />
                </div>
                <div className="field">
                  <label htmlFor="cf-message">Message</label>
                  <textarea id="cf-message" name="message" rows="4" required />
                </div>
                <button type="submit" className="btn btn-primary">Send message</button>
              </form>
            )}
          </div>

          <aside className="contact-aside">
            <a
              className="contact-card"
              href="https://dribbble.com/northwork"
              target="_blank"
              rel="noopener noreferrer"
            >
              <DribbbleIcon size={26} />
              <span><strong>Dribbble</strong><em>See our work</em></span>
            </a>
            <a className="contact-card" href="mailto:designs@northwork.app">
              <span><strong>Email</strong><em>designs@northwork.app</em></span>
            </a>
            <a className="contact-card" href="tel:+18452132071">
              <span><strong>Phone</strong><em>(845) 213-2071</em></span>
            </a>
          </aside>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <span className="brand brand-footer">
          <img src="/logo.png" alt="" className="brand-logo" />
          Northdraft<span>Studios</span>
        </span>
        <nav className="footer-links">
          <Link to="/work">Our work</Link>
          <Link to="/quote">Get a quote</Link>
          <Link to="/tools">Free tools</Link>
          <Link to="/guide-pocket">Guide &amp; Pocket</Link>
          <a href="https://community.northwork.app" target="_blank" rel="noopener noreferrer">Community</a>
          <a href="/#faq">FAQ</a>
        </nav>
        <a
          className="social"
          href="https://dribbble.com/northwork"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Northdraft Studios on Dribbble"
        >
          <DribbbleIcon size={22} />
          <span>Dribbble</span>
        </a>
        <p>© {new Date().getFullYear()} Northdraft Studios. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<MarketingHome />} />
      <Route path="/quote" element={<QuoteBuilder />} />
      <Route path="/start" element={<BriefWizard />} />
      <Route path="/tools" element={<ToolsHub />} />
      <Route path="/tools/palette" element={<Palette />} />
      <Route path="/tools/fonts" element={<FontPairing />} />
      <Route path="/tools/mockup" element={<LogoMockup />} />
      <Route path="/tools/kit" element={<KitExport />} />
      <Route path="/tools/brand-assets" element={<BrandAssets />} />
      <Route path="/guide-pocket" element={<GuidePocket />} />
      <Route path="/work" element={<Work />} />
      <Route path="/portal" element={<Dashboard />} />
      <Route path="/admin" element={<Dashboard />} />
      <Route path="/designer" element={<Dashboard />} />
    </Routes>
  );
}

function MarketingHome() {
  return (
    <>
      <div className="grain" aria-hidden="true" />
      <Nav />
      <main>
        <Hero />
        <Services />
        <CaseStudies />
        <Gallery />
        <Products />
        <Reviews />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
