import { Link } from 'react-router-dom';
import { Receipt, Calc, Layers, Globe, Sparkle, Shield, Tag, Copies, Sheet, Eye, Store, Briefcase, User, Chart, Arrow, FileText, Coins } from '../components/Icons.jsx';
import { useReveal } from '../lib/useReveal.js';

const FEATURES = [
  { icon: Receipt, title: 'Line-item extraction', text: 'Each item with quantity, unit price and amount, not only the total.', wide: true },
  { icon: Calc, title: 'Automatic math check', text: 'Items, subtotal, tax, discounts and service charges must all add up.', mint: true },
  { icon: Layers, title: 'Batch upload', text: 'Up to 20 documents at once, read one after another.' },
  { icon: Eye, title: 'Review side by side', text: 'The document next to its fields. Edit anything; the check re-runs as you type.', mint: true },
  { icon: Tag, title: 'Smart categories', text: 'Groceries, dining, fuel, utilities and more, picked for each document.' },
  { icon: Sheet, title: 'Styled Excel export', text: 'Summary, line items and checks on three sheets, with filters and money formats. CSV and JSON too.', wide: true, mint: true },
  { icon: Copies, title: 'Duplicate warning', text: 'Same vendor, date and total twice? You are told before it is counted twice.', wide: true },
  { icon: Sparkle, title: 'Never stuck', text: 'Busy AI model? The next one takes over, with an on-device reader as the last backup.', wide: true, mint: true },
];

const AUDIENCE = [
  { icon: Store, title: 'Shops', text: 'Supplier bills and daily slips into one monthly sheet.' },
  { icon: Briefcase, title: 'Accountants', text: 'Client receipts arrive in WhatsApp photos; leave as clean rows.' },
  { icon: User, title: 'Freelancers', text: 'Expenses ready for tax time, sorted by category.' },
  { icon: Chart, title: 'Finance teams', text: 'Structured JSON that drops straight into your own systems.' },
];

export default function Features() {
  useReveal();
  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="kicker">Features</span>
          <h1>Small tool. Serious bookkeeping.</h1>
          <p className="lead">Everything you need to go from a pile of paper to numbers you can trust, and nothing you don’t.</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 50 }} aria-label="Features">
        <div className="container">
          <div className="bento">
            {FEATURES.map((f) => (
              <article key={f.title} className={`card feature reveal${f.wide ? ' wide' : ''}`}>
                <span className={`feature-icon${f.mint ? ' mint' : ''}`}><f.icon size={28} /></span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section dark" aria-labelledby="fmt-title">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">Formats, languages, currencies</span>
            <h2 id="fmt-title">Built for receipts from Karachi to Dubai</h2>
          </div>
          <div className="formats">
            <div className="dark-card reveal" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
              <span className="feature-icon mint"><FileText size={28} /></span>
              <h3>Files</h3>
              <div className="chip-row" style={{ justifyContent: 'center' }}><span className="chip">JPG</span><span className="chip">PNG</span><span className="chip">WEBP</span><span className="chip">PDF</span><span className="chip">Camera</span></div>
            </div>
            <div className="dark-card reveal" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
              <span className="feature-icon mint"><Globe size={28} /></span>
              <h3>Languages</h3>
              <div className="chip-row" style={{ justifyContent: 'center' }}><span className="chip">English</span><span className="chip" lang="ur" style={{ fontFamily: 'Noto Naskh Arabic, serif' }}>اردو</span><span className="chip" lang="ar" style={{ fontFamily: 'Noto Naskh Arabic, serif' }}>العربية</span><span className="chip">Urdu digits</span></div>
            </div>
            <div className="dark-card reveal" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
              <span className="feature-icon mint"><Coins size={28} /></span>
              <h3>Currencies</h3>
              <div className="chip-row" style={{ justifyContent: 'center' }}><span className="chip">PKR</span><span className="chip">AED</span><span className="chip">SAR</span><span className="chip">USD</span><span className="chip">+ more</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="aud-title">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">Made for</span>
            <h2 id="aud-title">Anyone who hates retyping receipts</h2>
          </div>
          <div className="audience">
            {AUDIENCE.map((a) => (
              <article key={a.title} className="card feature reveal">
                <span className="feature-icon mint"><a.icon size={28} /></span>
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </article>
            ))}
          </div>
          <div className="cta-band reveal" style={{ marginTop: 80 }}>
            <h2>See it read a real receipt</h2>
            <p>Four sample documents are ready, including one with a hidden mistake.</p>
            <div className="hero-actions"><Link to="/extractor" className="btn btn-mint">Open the extractor <Arrow size={17} /></Link></div>
          </div>
        </div>
      </section>
    </>
  );
}
