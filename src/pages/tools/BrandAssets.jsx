import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../PageShell.jsx';

const TEMPLATES = [
  { key: 'social', label: 'Social post', w: 1080, h: 1080 },
  { key: 'card', label: 'Business card', w: 1050, h: 600 },
  { key: 'signature', label: 'Email signature', w: 0, h: 0 },
];

function rasterize(svgEl, w, h, filename) {
  const xml = new XMLSerializer().serializeToString(svgEl);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    c.toBlob((b) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = filename;
      a.click();
    }, 'image/png');
  };
  img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(xml)));
}

export default function BrandAssets() {
  const [tpl, setTpl] = useState('social');
  const [name, setName] = useState('Your Brand');
  const [tagline, setTagline] = useState('A memorable tagline goes here.');
  const [contact, setContact] = useState('hello@yourbrand.com · yourbrand.com');
  const [color, setColor] = useState('#2B5CF0');
  const [logo, setLogo] = useState('/logo.png');
  const [copied, setCopied] = useState(false);
  const svgRef = useRef(null);
  const fileRef = useRef(null);

  const onLogo = (e) => { const f = e.target.files?.[0]; if (f) setLogo(URL.createObjectURL(f)); };
  const t = TEMPLATES.find((x) => x.key === tpl);
  const download = () => rasterize(svgRef.current, t.w, t.h, `${name.toLowerCase().replace(/\s+/g, '-')}-${tpl}.png`);

  const signatureHtml = `<table style="font-family:Arial,sans-serif;color:#1d1e22"><tr><td style="padding-right:14px"><img src="${logo.startsWith('blob:') ? 'YOUR_LOGO_URL' : location.origin + logo}" width="52" alt="${name}"></td><td style="border-left:3px solid ${color};padding-left:14px"><div style="font-weight:700;font-size:15px">${name}</div><div style="color:#6b6b70;font-size:12px">${tagline}</div><div style="font-size:12px;margin-top:3px">${contact}</div></td></tr></table>`;

  return (
    <PageShell>
      <main className="quote-main">
        <div className="quote-intro">
          <p className="eyebrow">Free Tool</p>
          <h1>Brand asset generator.</h1>
          <p className="quote-sub">Make on-brand social posts, business cards, and email signatures. Add your logo and color, then download.</p>
        </div>

        <div className="kit-grid">
          <div className="kit-inputs">
            <div className="service-chips">
              {TEMPLATES.map((x) => (
                <button key={x.key} className={`chip ${tpl === x.key ? 'active' : ''}`} onClick={() => setTpl(x.key)}>{x.label}</button>
              ))}
            </div>
            <div className="quote-field"><label className="quote-label">Brand name</label><input className="w-input" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="quote-field"><label className="quote-label">Tagline</label><input className="w-input" value={tagline} onChange={(e) => setTagline(e.target.value)} /></div>
            <div className="quote-field"><label className="quote-label">Contact line</label><input className="w-input" value={contact} onChange={(e) => setContact(e.target.value)} /></div>
            <div className="quote-field"><label className="quote-label">Brand color</label><input type="color" className="kit-color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: '48px', height: '42px' }} /></div>
            <div className="add-row">
              <button className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>Upload logo</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setLogo('/logo.png')}>Use the mark</button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={onLogo} />
            </div>
          </div>

          <div className="kit-output">
            {tpl === 'signature' ? (
              <>
                <div className="ba-sig-preview" dangerouslySetInnerHTML={{ __html: signatureHtml.replace('YOUR_LOGO_URL', logo) }} />
                <pre className="kit-pre">{signatureHtml}</pre>
                <button className="btn btn-primary" onClick={() => { navigator.clipboard.writeText(signatureHtml).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1400); }); }}>{copied ? 'Copied!' : 'Copy signature HTML'}</button>
              </>
            ) : (
              <>
                <div className="ba-canvas">
                  {tpl === 'social' ? (
                    <svg ref={svgRef} viewBox="0 0 1080 1080" className="ba-svg">
                      <defs><linearGradient id="bag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={color} /><stop offset="1" stopColor={shade(color, -40)} /></linearGradient></defs>
                      <rect width="1080" height="1080" fill="url(#bag)" />
                      <circle cx="880" cy="200" r="220" fill="#ffffff" opacity="0.08" />
                      <image href={logo} x="90" y="110" width="150" height="150" preserveAspectRatio="xMidYMid meet" />
                      <text x="90" y="560" fontFamily="Georgia, serif" fontSize="92" fontWeight="700" fill="#ffffff">{name}</text>
                      <text x="90" y="650" fontFamily="Arial, sans-serif" fontSize="40" fill="#ffffff" opacity="0.9">{tagline}</text>
                      <rect x="90" y="700" width="90" height="6" fill="#ffffff" opacity="0.8" />
                      <text x="90" y="1000" fontFamily="Arial, sans-serif" fontSize="30" fill="#ffffff" opacity="0.85">{contact}</text>
                    </svg>
                  ) : (
                    <svg ref={svgRef} viewBox="0 0 1050 600" className="ba-svg">
                      <rect width="1050" height="600" fill="#ffffff" />
                      <rect width="18" height="600" fill={color} />
                      <image href={logo} x="70" y="70" width="110" height="110" preserveAspectRatio="xMidYMid meet" />
                      <text x="70" y="330" fontFamily="Georgia, serif" fontSize="62" fontWeight="700" fill="#1d1e22">{name}</text>
                      <text x="72" y="380" fontFamily="Arial, sans-serif" fontSize="26" fill="#6b6b70">{tagline}</text>
                      <text x="72" y="520" fontFamily="Arial, sans-serif" fontSize="26" fill={color}>{contact}</text>
                    </svg>
                  )}
                </div>
                <button className="btn btn-primary" onClick={download}>Download PNG</button>
              </>
            )}
          </div>
        </div>

        <p className="tools-cta">Want a full brand system built for you? <Link to="/start?service=Logo%20%26%20Brand">Start a project →</Link></p>
      </main>
    </PageShell>
  );
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp(((n >> 16) & 255) + amt), g = clamp(((n >> 8) & 255) + amt), b = clamp((n & 255) + amt);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
