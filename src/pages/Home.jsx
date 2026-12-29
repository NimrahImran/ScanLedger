import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Arrow, Sparkle, Check, Sheet, Calc, Receipt, Layers, Globe, Shield, CheckCircle } from '../components/Icons.jsx';
import PipelineFlow from '../components/PipelineFlow.jsx';
import { useReveal } from '../lib/useReveal.js';
import { SAMPLES } from '../data/samples.js';

import FolderScene from '../components/FolderScene.jsx';
const sample = SAMPLES[0].saved;
const money = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Home() {
  useReveal();
  const [live, setLive] = useState(false);
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-stripes" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="hero-badge"><i><Sparkle size={15} /></i>AI invoice &amp; receipt extractor</span>
            <h1 id="hero-title">Receipts in.<br /><em>Excel</em> out.</h1>
            <p className="hero-lead">Snap a photo or drop a PDF. ScanLedger reads the vendor, date, every line item, tax and total, checks that the numbers add up, and hands you a clean Excel sheet.</p>
            <div className="hero-actions">
              <Link to="/extractor" className="btn btn-primary">Try it with a receipt <Arrow size={17} /></Link>
              <Link to="/how-it-works" className="btn btn-ghost">See how it works</Link>
            </div>
            <div className="hero-meta" aria-label="Supported">
              <span className="chip">JPG · PNG · PDF</span>
              <span className="chip">English · <span lang="ur" style={{ fontFamily: 'Noto Naskh Arabic, serif' }}>اردو</span> · <span lang="ar" style={{ fontFamily: 'Noto Naskh Arabic, serif' }}>العربية</span></span>
              <span className="chip">PKR · AED · SAR · USD</span>
            </div>
          </div>
          <div className={`hero-stage${live ? ' live' : ''}`}>
            <picture>
              <source media="(max-width: 640px)" srcSet="/media/hero-poster-phone.webp" />
              <img className="hero-poster" src="/media/hero-poster.webp" alt="" aria-hidden="true" fetchpriority="high" />
            </picture>
            <FolderScene onReady={() => setLive(true)} />
            <div className="float-card" style={{ left: '0%', bottom: '2%' }}>
              <span className="fc-icon"><CheckCircle size={20} /></span>
              <span><b>Math check passed</b><span>4,860 + 243 GST = 5,103</span></span>
            </div>
            <div className="float-card" style={{ right: '0%', bottom: '2%', animationDelay: '1.4s' }}>
              <span className="fc-icon plum"><Sheet size={19} /></span>
              <span><b>receipts.xlsx</b><span>6 line items · 1 sheet</span></span>
            </div>
          </div>
        </div>
        <a href="#pipeline" className="scroll-cue" aria-label="Scroll to the pipeline"><span>Scroll</span><i /></a>
      </section>

      <div className="bridge" aria-hidden="true" />

      <section id="pipeline" className="section dark pipeline-sec" aria-labelledby="pipe-title">
        <div className="container">
          <div className="section-head" style={{ marginBottom: 20 }}>
            <span className="kicker">The pipeline</span>
            <h2 id="pipe-title" className="sr-only">Read, understand, verify, export</h2>
          </div>
          <div className="kinetic" aria-hidden="true">
            <span><b>Read</b> every line.</span>
            <span><b>Understand</b> the fields.</span>
            <span><b>Verify</b> the totals.</span>
            <span><b>Export</b> to Excel.</span>
          </div>
          <p className="muted" style={{ textAlign: 'center', maxWidth: 620, margin: '22px auto 0', fontSize: 18 }}>Each document travels through six steps. If the numbers on the paper do not add up, ScanLedger flags it before it ever reaches your books.</p>
          <div className="reveal"><PipelineFlow /></div>
          <div className="flow-stats reveal">
            <div className="flow-stat"><b>6</b><span>steps for every document</span></div>
            <div className="flow-stat"><b>3</b><span>languages: English, Urdu, Arabic</span></div>
            <div className="flow-stat"><b>2</b><span>backup layers if an AI model is busy</span></div>
            <div className="flow-stat"><b>0</b><span>files stored on the server</span></div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="ba-title" style={{ background: 'linear-gradient(180deg, var(--mint-100), var(--mint-50))' }}>
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">Before and after</span>
            <h2 id="ba-title">From a crumpled slip to rows you can sort</h2>
            <p>This grocery receipt from Karachi became the table on the right. Every number was checked against the receipt’s own subtotal and tax.</p>
          </div>
          <div className="ba reveal">
            <div className="card ba-doc"><img src={SAMPLES[0].file} alt="A grocery receipt from Al-Noor Mart, Karachi, total Rs 5,103" width="814" height="1267" loading="lazy" /></div>
            <div className="ba-arrow" aria-hidden="true"><Arrow size={28} /></div>
            <div className="card ba-sheet">
              <header>
                <b><Sheet size={20} style={{ color: 'var(--plum-500)' }} />AL-NOOR MART · 12 Nov 2026</b>
                <span className="status verified"><Check size={14} />Verified</span>
              </header>
              <div style={{ overflowX: 'auto' }}>
                <table className="xl">
                  <thead><tr><th>Item</th><th className="n">Qty</th><th className="n">Price</th><th className="n">Amount</th></tr></thead>
                  <tbody>
                    {sample.line_items.map((it) => (
                      <tr key={it.description}><td>{it.description}</td><td className="n">{it.quantity}</td><td className="n">{money(it.unit_price)}</td><td className="n">{money(it.amount)}</td></tr>
                    ))}
                    <tr><td>GST 5%</td><td /><td /><td className="n">{money(sample.tax_amount)}</td></tr>
                  </tbody>
                  <tfoot><tr><td>Total (PKR)</td><td /><td /><td className="n">{money(sample.total)}</td></tr></tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="why-title" style={{ paddingTop: 40 }}>
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">Why it is different</span>
            <h2 id="why-title">Not just OCR. An accountant’s eye.</h2>
          </div>
          <div className="feature-grid">
            <article className="card feature reveal">
              <span className="feature-icon"><Receipt size={28} /></span>
              <h3>Every line item</h3>
              <p>Not only the total. Each item with its quantity, unit price and amount, in its own row.</p>
            </article>
            <article className="card feature reveal">
              <span className="feature-icon mint"><Calc size={28} /></span>
              <h3>Math you can trust</h3>
              <p>Items must add up to the subtotal, and subtotal plus tax must equal the total. A mismatch is flagged.</p>
            </article>
            <article className="card feature reveal">
              <span className="feature-icon"><Layers size={28} /></span>
              <h3>Many at once</h3>
              <p>Drop a whole month of receipts. They are read one by one and land in a single Excel file.</p>
            </article>
            <article className="card feature reveal">
              <span className="feature-icon mint"><Globe size={28} /></span>
              <h3>Made for this region</h3>
              <p>Urdu and Arabic text, Urdu digits, day-first dates and PKR, AED and SAR are understood.</p>
            </article>
            <article className="card feature reveal">
              <span className="feature-icon"><Sparkle size={28} /></span>
              <h3>Never stuck</h3>
              <p>If one AI model is busy, the next takes over at once. If all are busy, a basic reader runs on your device.</p>
            </article>
            <article className="card feature reveal">
              <span className="feature-icon mint"><Shield size={28} /></span>
              <h3>Private by default</h3>
              <p>Your file is read and forgotten. Nothing is saved on the server, and there is no sign-up.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container">
          <div className="cta-band reveal">
            <h2>Your next receipt could be a spreadsheet row</h2>
            <p>Try one of the sample receipts, or your own. It takes a few seconds and no account.</p>
            <div className="hero-actions">
              <Link to="/extractor" className="btn btn-mint">Open the extractor <Arrow size={17} /></Link>
              <Link to="/features" className="btn btn-ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.4)', background: 'rgba(255,255,255,.08)' }}>All features</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
