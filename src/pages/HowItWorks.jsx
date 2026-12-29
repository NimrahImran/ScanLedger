import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload, Wand, ScanText, Sparkle, Calc, Sheet, Arrow, Shield, Zap } from '../components/Icons.jsx';
import { useReveal } from '../lib/useReveal.js';
import { health } from '../lib/api.js';

const NoiseField = lazy(() => import('../components/NoiseField.jsx'));

const STEPS = [
  { icon: Upload, title: 'You add a document', what: 'A phone photo, a scan or a PDF. One file or twenty at once.', why: 'Receipts arrive in every shape. Accepting all of them means nobody has to retype anything.' },
  { icon: Wand, title: 'The image is prepared', what: 'In your browser, large photos are resized to 2,000 pixels and re-saved as a light JPEG.', why: 'A 6 MB phone photo becomes a few hundred KB, so it uploads fast and costs less to read.' },
  { icon: ScanText, title: 'A vision model reads it', what: 'A Gemini vision model looks at the whole page at once, like a person would, including Urdu and Arabic text.', why: 'Classic OCR only returns loose words. A vision model also knows which number is the total and which is a phone number.' },
  { icon: Sparkle, title: 'Fields come back as data', what: 'The model must answer in a fixed JSON schema: vendor, date, document number, every line item, tax, total, currency and category.', why: 'A fixed shape means the spreadsheet columns are always the same, for every receipt, from every shop.' },
  { icon: Calc, title: 'The math is checked', what: 'Items must add up to the subtotal, subtotal plus tax and charges must equal the total, and the tax must match its rate.', why: 'AI can misread a digit. Checking the receipt against itself catches that before it reaches your books.' },
  { icon: Sheet, title: 'You review and export', what: 'Fix any field in one click; the check runs again as you type. Then download Excel, CSV or JSON.', why: 'You stay in control. The Excel file is styled, with frozen headers, filters and proper number formats.' },
];

export default function HowItWorks() {
  useReveal();
  const [models, setModels] = useState(null);
  useEffect(() => { health(true).then((h) => setModels(h?.models || null)); }, []);
  const chain = models?.length ? models : ['gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemma-3-27b-it', 'gemma-3-12b-it'];

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="kicker">How it works</span>
          <h1>Noise in. Clean data out.</h1>
          <p className="lead">A receipt is just pixels until something understands it. Here is exactly what happens between your photo and your spreadsheet.</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 50 }}>
        <div className="container">
          <div className="noise-wrap reveal">
            <p className="noise-title" aria-hidden="true">Filtering <b>noise</b></p>
            <Suspense fallback={null}><NoiseField /></Suspense>
            <div className="noise-labels" aria-hidden="true"><span>Raw pixels</span><span>Fields found</span><span>One clean row</span></div>
            <p className="sr-only">An animation: scattered dots are swept by a scan line, snap into neat rows, and stream into a single point.</p>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 10 }} aria-labelledby="steps-title">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">Six steps</span>
            <h2 id="steps-title">What happens, and why it matters</h2>
          </div>
          <div className="timeline">
            {STEPS.map((s, i) => (
              <article key={s.title} className="card t-step reveal">
                <span className="t-num"><s.icon size={28} /></span>
                <div>
                  <span className="kicker" style={{ fontSize: 12 }}>Step {i + 1}</span>
                  <h3 style={{ marginTop: 6 }}>{s.title}</h3>
                  <p className="t-what">{s.what}</p>
                </div>
                <p className="t-why"><b>Why</b>{s.why}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section dark" aria-labelledby="reliable-title">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">Reliable by design</span>
            <h2 id="reliable-title">It keeps working when an AI model is busy</h2>
            <p>Free AI models have limits. ScanLedger never depends on just one.</p>
          </div>
          <div className="split">
            <div className="dark-card reveal">
              <span className="feature-icon mint" style={{ marginBottom: 16 }}><Zap size={28} /></span>
              <h3>The fallback chain</h3>
              <p className="muted" style={{ marginTop: 8 }}>Models are tried in this order. A model that is busy or down is skipped for ten minutes, and the one that last worked goes first.</p>
              <ol className="chain">
                {chain.slice(0, 7).map((m, i) => <li key={m}><i>{i + 1}</i>{m}</li>)}
                <li><i>+</i>On-device OCR in your browser (basic mode)</li>
              </ol>
            </div>
            <div className="dark-card reveal">
              <span className="feature-icon mint" style={{ marginBottom: 16 }}><Shield size={28} /></span>
              <h3>What happens to your files</h3>
              <ul className="chain">
                <li><i>1</i>Sent over HTTPS to the reader</li>
                <li><i>2</i>Read once, in memory only</li>
                <li><i>3</i>Never written to disk or a database</li>
                <li><i>4</i>No account, no tracking cookies</li>
                <li><i>5</i>API key kept on the server, never in the browser</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="json-title">
        <div className="container split" style={{ alignItems: 'center' }}>
          <div className="reveal" style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
            <span className="kicker">Under the hood</span>
            <h2 id="json-title" style={{ fontSize: 'clamp(32px, 4vw, 48px)' }}>Every receipt has the same shape</h2>
            <p className="muted" style={{ fontSize: 18 }}>The reader answers in this structure, numbers as numbers and dates as YYYY-MM-DD. That is why the export never needs fixing by hand. Developers can use the same JSON directly.</p>
            <Link to="/extractor" className="btn btn-primary">Try it yourself <Arrow size={17} /></Link>
          </div>
          <pre className="json reveal" style={{ margin: 0 }}>{`{
  `}<span className="k">"vendor_name"</span>{`: `}<span className="s">"SAFFRON TABLE"</span>{`,
  `}<span className="k">"date"</span>{`: `}<span className="s">"2026-12-08"</span>{`,
  `}<span className="k">"currency"</span>{`: `}<span className="s">"AED"</span>{`,
  `}<span className="k">"category"</span>{`: `}<span className="s">"Dining"</span>{`,
  `}<span className="k">"line_items"</span>{`: [
    { `}<span className="k">"description"</span>{`: `}<span className="s">"Chicken Biryani"</span>{`,
      `}<span className="k">"quantity"</span>{`: `}<span className="n">2</span>{`, `}<span className="k">"unit_price"</span>{`: `}<span className="n">42</span>{`, `}<span className="k">"amount"</span>{`: `}<span className="n">84</span>{` },
    …
  ],
  `}<span className="k">"subtotal"</span>{`: `}<span className="n">230</span>{`,
  `}<span className="k">"service_charge"</span>{`: `}<span className="n">23</span>{`,
  `}<span className="k">"tax_label"</span>{`: `}<span className="s">"VAT"</span>{`, `}<span className="k">"tax_rate"</span>{`: `}<span className="n">5</span>{`, `}<span className="k">"tax_amount"</span>{`: `}<span className="n">11.5</span>{`,
  `}<span className="k">"total"</span>{`: `}<span className="n">264.5</span>{`,
  `}<span className="k">"check"</span>{`: { `}<span className="k">"status"</span>{`: `}<span className="s">"verified"</span>{` }
}`}</pre>
        </div>
      </section>
    </>
  );
}
