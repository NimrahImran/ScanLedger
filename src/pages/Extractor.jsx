import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload, Camera, FileText, Check, CheckCircle, Alert, XCircle, Download, Copy, Trash, Plus, Sparkle, ScanText, Calc, Sheet, Logo, Wand, Code } from '../components/Icons.jsx';
import { SAMPLES } from '../data/samples.js';
import { prepareFile, fetchAsFile, ACCEPT } from '../lib/image.js';
import { extract, health } from '../lib/api.js';
import { toExcel, toCsv, toJson, download } from '../lib/excel.js';
import { normalizeReceipt, checkReceipt, duplicateKey, CATEGORIES, toNumber, round2 } from '../../shared/receipt.js';

const STAGES = [
  { id: 'prepare', label: 'Preparing the image', icon: Wand },
  { id: 'read', label: 'AI is reading the document', icon: ScanText },
  { id: 'check', label: 'Checking the math', icon: Calc },
  { id: 'done', label: 'Ready for Excel', icon: Sheet },
];
const MAX_FILES = 20;
let nextId = 1;

const money = (n) => (n === null || n === undefined || n === '' ? '' : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const stamp = () => new Date().toISOString().slice(0, 10);

function StatusChip({ doc, check }) {
  if (doc.status === 'waiting') return <span className="status waiting">Waiting</span>;
  if (doc.status === 'working') return <span className="status working"><i className="spin" />Reading</span>;
  if (doc.status === 'failed') return <span className="status failed"><XCircle size={14} />Failed</span>;
  if (check?.status === 'verified') return <span className="status verified"><Check size={14} />Verified</span>;
  if (check?.status === 'review') return <span className="status review"><Alert size={14} />Review</span>;
  return <span className="status unchecked">Done</span>;
}

function SourceNote({ doc }) {
  if (doc.source === 'saved') return <p className="note"><Sparkle size={18} style={{ flex: 'none' }} /><span>The live AI reader is not available right now, so this is the saved result for this sample receipt. Upload your own file when the AI is online, or it is read in basic mode on your device.</span></p>;
  if (doc.source === 'basic') return <p className="note warn"><Alert size={18} style={{ flex: 'none' }} /><span>Basic mode: the AI models were busy, so this was read on your device with plain OCR. Please check the fields; the AI reader is much more accurate.</span></p>;
  if (doc.source === 'ai' && doc.model) return <p className="note"><Sparkle size={18} style={{ flex: 'none' }} /><span>Read by <b className="mono" style={{ fontWeight: 600 }}>{doc.model}</b>{doc.ms ? ` in ${(doc.ms / 1000).toFixed(1)} s` : ''}{doc.fallbacks ? `, after ${doc.fallbacks} busy model${doc.fallbacks > 1 ? 's' : ''} handed over` : ''}.</span></p>;
  return null;
}

function JsonView({ value }) {
  const html = useMemo(() => JSON.stringify(value, null, 2)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/("(?:\\.|[^"\\])*")(\s*:)?/g, (m, str, colon) => (colon ? `<span class="k">${str}</span>${colon}` : `<span class="s">${str}</span>`))
    .replace(/\b(-?\d+(?:\.\d+)?)\b(?![^<]*<\/span>)/g, '<span class="n">$1</span>'), [value]);
  return <pre className="json" dangerouslySetInnerHTML={{ __html: html }} />;
}

function Field({ label, value, onChange, flag, type = 'text', full, mono, list }) {
  const id = `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className={`field${full ? ' full' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {list ? (
        <select id={id} className="input select" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          {list.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input id={id} className={`input${mono ? ' num' : ''}${flag ? ' flag' : ''}`} type={type} inputMode={mono ? 'decimal' : undefined} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

export default function Extractor() {
  const [docs, setDocs] = useState([]);
  const [sel, setSel] = useState(null);
  const [over, setOver] = useState(false);
  const [tab, setTab] = useState('details');
  const [ai, setAi] = useState(null); // null = checking, true/false
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const busy = useRef(false);
  const fileInput = useRef(null);
  const camInput = useRef(null);
  const docsRef = useRef(docs);
  docsRef.current = docs;

  useEffect(() => { health().then((h) => setAi(!!h?.ai)); }, []);

  const update = useCallback((id, patch) => setDocs((all) => all.map((d) => (d.id === id ? { ...d, ...(typeof patch === 'function' ? patch(d) : patch) } : d))), []);

  // Reads the queue one document at a time.
  const run = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      for (;;) {
        const doc = docsRef.current.find((d) => d.status === 'waiting');
        if (!doc) break;
        update(doc.id, { status: 'working', stage: 0 });
        let prepared;
        try {
          prepared = await prepareFile(doc.file);
          update(doc.id, { preview: prepared.preview || doc.preview, mime: prepared.mime, stage: 1 });
        } catch (e) { update(doc.id, { status: 'failed', error: e.message }); continue; }
        try {
          const j = await extract(prepared);
          update(doc.id, { stage: 2 });
          await new Promise((r) => setTimeout(r, 350));
          update(doc.id, { status: 'done', stage: 3, receipt: j.receipt, source: 'ai', model: j.model, ms: j.ms, fallbacks: (j.attempts || []).filter((a) => !a.ok).length });
          setAi(true);
        } catch (e) {
          if (e.code === 'NOT_DOCUMENT') { update(doc.id, { status: 'failed', error: 'This does not look like a receipt, bill or invoice.' }); continue; }
          if (['NO_KEY', 'BUSY', 'FAILED', 'NETWORK'].includes(e.code) || e.status >= 500) {
            if (e.code === 'NO_KEY') setAi(false);
            if (doc.sample) {
              update(doc.id, { status: 'done', stage: 3, receipt: normalizeReceipt(doc.sample.saved), source: 'saved' });
              continue;
            }
            if (prepared.mime === 'application/pdf') { update(doc.id, { status: 'failed', error: 'The AI reader is busy and PDFs need it. Try again in a minute, or upload a photo of the page.' }); continue; }
            try {
              update(doc.id, { stage: 1, basic: true });
              const { readOnDevice } = await import('../lib/basicOcr.js');
              const receipt = await readOnDevice(prepared.preview);
              update(doc.id, { status: 'done', stage: 3, receipt, source: 'basic' });
            } catch { update(doc.id, { status: 'failed', error: 'The document could not be read. Try a sharper, well-lit photo.' }); }
            continue;
          }
          update(doc.id, { status: 'failed', error: e.message });
        }
      }
    } finally { busy.current = false; }
  }, [update]);

  const add = useCallback((files, sample = null) => {
    const list = [...files].slice(0, MAX_FILES);
    if (!list.length) return;
    const room = MAX_FILES - docsRef.current.length;
    if (room <= 0) { setNotice(`You can add up to ${MAX_FILES} documents at a time. Export these first, then clear the list.`); return; }
    const fresh = list.slice(0, room).map((file) => ({
      id: nextId++, file, name: file.name || 'document', status: 'waiting', stage: 0, sample,
      preview: sample ? sample.file : (file.type.startsWith('image/') ? URL.createObjectURL(file) : null),
      thumb: sample ? sample.thumb : null, mime: file.type,
    }));
    if (list.length > room) setNotice(`Only the first ${room} files were added (limit ${MAX_FILES}).`); else setNotice('');
    setDocs((d) => [...d, ...fresh]);
    setSel((s) => s ?? fresh[0].id);
    if (!sample && fresh.length) setSel(fresh[0].id);
    setTimeout(run, 0);
  }, [run]);

  async function trySample(s) {
    const file = await fetchAsFile(s.file, `${s.id}.jpg`);
    const id = nextId;
    add([file], s);
    setSel(id);
    setTab('details');
    showResult();
  }

  // paste an image with Ctrl+V
  useEffect(() => {
    const onPaste = (e) => {
      const files = [...(e.clipboardData?.files || [])].filter((f) => /^image\/|pdf$/.test(f.type));
      if (files.length) { e.preventDefault(); add(files); }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [add]);

  const resultRef = useRef(null);
  const showResult = () => { if (window.innerWidth < 1080) setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); };
  const doc = docs.find((d) => d.id === sel) || null;
  const check = doc?.receipt ? checkReceipt(doc.receipt) : null;
  const done = docs.filter((d) => d.status === 'done' && d.receipt);
  const dupes = useMemo(() => {
    const seen = new Map(); const out = new Map();
    done.forEach((d) => { const k = duplicateKey(d.receipt); if (!k) return; if (seen.has(k)) out.set(d.id, seen.get(k)); else seen.set(k, d.name); });
    return out;
  }, [done]);
  const flags = new Set((check?.issues || []).map((i) => i.field));

  const setField = (k, v, num = false) => update(doc.id, (d) => ({ receipt: { ...d.receipt, [k]: num ? round2(toNumber(v)) ?? (v === '' ? null : d.receipt[k]) : v } }));
  const setNum = (k) => (v) => update(doc.id, (d) => ({ receipt: { ...d.receipt, [k]: v === '' ? null : (toNumber(v) ?? d.receipt[k]) } }));
  const setItem = (i, k, v) => update(doc.id, (d) => {
    const items = d.receipt.line_items.map((it, j) => {
      if (j !== i) return it;
      const next = { ...it, [k]: k === 'description' ? v : (v === '' ? null : (toNumber(v) ?? it[k])) };
      if ((k === 'quantity' || k === 'unit_price') && next.quantity !== null && next.unit_price !== null) next.amount = round2(next.quantity * next.unit_price);
      return next;
    });
    return { receipt: { ...d.receipt, line_items: items } };
  });
  const addItem = () => update(doc.id, (d) => ({ receipt: { ...d.receipt, line_items: [...d.receipt.line_items, { description: '', quantity: 1, unit_price: null, amount: null }] } }));
  const delItem = (i) => update(doc.id, (d) => ({ receipt: { ...d.receipt, line_items: d.receipt.line_items.filter((_, j) => j !== i) } }));

  function remove(id) {
    setDocs((all) => {
      const left = all.filter((d) => d.id !== id);
      if (sel === id) setSel(left[0]?.id ?? null);
      return left;
    });
  }

  const exportDocs = () => done.map((d) => ({ name: d.name, receipt: d.receipt }));
  async function excel() { download(await toExcel(exportDocs()), `scanledger-${stamp()}.xlsx`); }
  async function copyJson() {
    try { await navigator.clipboard.writeText(JSON.stringify({ ...doc.receipt, check }, null, 2)); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ }
  }

  const r = doc?.receipt;
  const sumLines = r ? round2(r.line_items.reduce((s, it) => s + (it.amount ?? 0), 0)) : 0;

  return (
    <>
      <section className="page-head" style={{ paddingBottom: 40 }}>
        <div className="container" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 20, justifyContent: 'space-between' }}>
          <div>
            <span className="kicker">Extractor</span>
            <h1 style={{ maxWidth: '16ch' }}>Turn a receipt into rows</h1>
            <p className="lead">Upload photos or PDFs of receipts, bills or invoices. Check the fields, fix anything in one click, and download Excel.</p>
          </div>
          <span className="pill" role="status">
            <i className={`dot${ai === false ? ' off' : ''}`} aria-hidden="true" />
            {ai === null ? 'Checking the AI reader…' : ai ? 'AI reader online' : 'AI reader offline · basic mode'}
          </span>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 34 }}>
        <div className="container ex-layout">
          <aside className="card panel" aria-label="Add documents">
            <h2>Add documents</h2>
            <div
              className={`drop${over ? ' over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
            >
              <span className="drop-ic"><Upload size={28} /></span>
              <b>Drop files here</b>
              <small>JPG, PNG, WEBP or PDF · up to {MAX_FILES} at once</small>
              <div className="drop-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => fileInput.current?.click()}><Plus size={17} />Choose files</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => camInput.current?.click()}><Camera size={17} />Camera</button>
              </div>
              <input ref={fileInput} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; showResult(); }} />
              <input ref={camInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { add(e.target.files); e.target.value = ''; showResult(); }} />
            </div>
            {notice && <p className="note warn" style={{ marginTop: 12 }}>{notice}</p>}

            <h3 style={{ fontSize: 16, marginTop: 24, letterSpacing: '-0.01em' }}>Or try a sample</h3>
            <div className="samples">
              {SAMPLES.map((s) => (
                <button key={s.id} type="button" className="sample" onClick={() => trySample(s)}>
                  <img src={s.thumb} alt="" width="44" height="52" loading="lazy" />
                  <span>{s.label}<small>{s.place}</small></span>
                </button>
              ))}
            </div>

            {docs.length > 0 && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 24 }}>
                  <h3 style={{ fontSize: 16, letterSpacing: '-0.01em' }}>Your documents ({docs.length})</h3>
                  <button type="button" className="btn btn-ghost btn-sm" style={{ minHeight: 40, padding: '0 14px' }} onClick={() => { setDocs([]); setSel(null); }}>Clear</button>
                </div>
                <div className="queue" role="list">
                  {docs.map((d) => (
                    <button type="button" role="listitem" key={d.id} className={`q-item${d.id === sel ? ' sel' : ''}`} onClick={() => { setSel(d.id); showResult(); }} aria-current={d.id === sel}>
                      {d.thumb || d.preview ? <img src={d.thumb || d.preview} alt="" /> : <span style={{ width: 38, height: 44, borderRadius: 7, display: 'grid', placeItems: 'center', background: 'var(--mint-200)', color: 'var(--plum-600)', flex: 'none' }}><FileText size={18} /></span>}
                      <span className="q-txt"><b>{d.receipt?.vendor_name || d.name}</b><small>{d.receipt?.total != null ? `${d.receipt.currency || ''} ${money(d.receipt.total)}` : d.name}</small></span>
                      <StatusChip doc={d} check={d.receipt ? checkReceipt(d.receipt) : null} />
                    </button>
                  ))}
                </div>
                <div className="actions">
                  <button type="button" className="btn btn-primary btn-sm" disabled={!done.length} onClick={excel}><Download size={17} />Excel ({done.length})</button>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={!done.length} onClick={() => download(toCsv(exportDocs()), `scanledger-${stamp()}.csv`)}>CSV</button>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={!done.length} onClick={() => download(toJson(exportDocs()), `scanledger-${stamp()}.json`)}>JSON</button>
                </div>
              </>
            )}
            <p className="muted" style={{ fontSize: 13.5, marginTop: 22, display: 'flex', gap: 8, alignItems: 'flex-start' }}><CheckCircle size={16} style={{ flex: 'none', marginTop: 2 }} />Files are read and forgotten. Nothing is stored on the server.</p>
          </aside>

          <div className="card panel" aria-live="polite" ref={resultRef} style={{ scrollMarginTop: 'calc(var(--nav-h) + 12px)' }}>
            {!doc && (
              <div className="result-empty">
                <div className="big"><Logo size={150} title="" /></div>
                <h2>Your results appear here</h2>
                <p className="muted" style={{ maxWidth: 420 }}>Add a receipt, or tap one of the samples. The fuel slip has a deliberate mistake, so you can watch the math check catch it.</p>
              </div>
            )}

            {doc && (
              <>
                <div className="result-head">
                  <h2>{r?.vendor_name || doc.name}</h2>
                  <StatusChip doc={doc} check={check} />
                  <button type="button" className="icon-btn" onClick={() => remove(doc.id)} aria-label="Remove this document"><Trash size={18} /></button>
                </div>

                <div className="result-grid">
                  <div className="preview">
                    {doc.preview ? <img src={doc.preview} alt={`Uploaded document ${doc.name}`} /> : <div className="pdf"><FileText size={42} />PDF document<small className="muted">{doc.name}</small></div>}
                    {doc.status === 'working' && <span className="scanbar" aria-hidden="true" />}
                  </div>

                  <div>
                    {(doc.status === 'working' || doc.status === 'waiting') && (
                      <div className="steps" aria-label="Progress">
                        {STAGES.map((s, i) => {
                          const state = i < doc.stage ? 'done' : i === doc.stage && doc.status === 'working' ? 'now' : '';
                          const Ic = s.icon;
                          return (
                            <div key={s.id} className={`step ${state}`}>
                              <i>{state === 'done' ? <Check size={16} /> : state === 'now' ? <span className="spin" /> : <Ic size={16} />}</i>
                              {i === 1 && doc.basic ? 'Reading on your device (basic mode)' : s.label}
                            </div>
                          );
                        })}
                        <p className="muted" style={{ fontSize: 14, marginTop: 4 }}>Usually a few seconds. If one AI model is busy, the next one takes over by itself.</p>
                      </div>
                    )}

                    {doc.status === 'failed' && (
                      <div className="check-box review" role="alert" style={{ marginTop: 0 }}>
                        <XCircle size={24} style={{ color: 'var(--bad)', flex: 'none' }} />
                        <div><b>Could not read this file</b><p style={{ marginTop: 4 }}>{doc.error}</p></div>
                      </div>
                    )}

                    {doc.status === 'done' && r && (
                      <>
                        <SourceNote doc={doc} />
                        {dupes.has(doc.id) && <p className="note warn" style={{ marginTop: 10 }}><Alert size={18} style={{ flex: 'none' }} /><span>Possible duplicate: same vendor, date and total as <b>{dupes.get(doc.id)}</b>.</span></p>}
                        <div className="tabs" role="tablist" aria-label="Result views">
                          {[['details', 'Details'], ['items', `Line items (${r.line_items.length})`], ['json', 'JSON']].map(([k, l]) => (
                            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>
                          ))}
                        </div>

                        {tab === 'details' && (
                          <div className="fields" style={{ marginTop: 18 }}>
                            <Field label="Vendor" value={r.vendor_name} onChange={(v) => setField('vendor_name', v)} flag={flags.has('vendor_name')} full />
                            <Field label="Date" type="date" value={r.date} onChange={(v) => setField('date', v)} flag={flags.has('date')} />
                            <Field label="Document no." value={r.invoice_number} onChange={(v) => setField('invoice_number', v)} />
                            <Field label="Category" value={r.category} onChange={(v) => setField('category', v)} list={CATEGORIES} />
                            <Field label="Currency" value={r.currency} onChange={(v) => setField('currency', v.toUpperCase().slice(0, 3))} />
                            <Field label="Subtotal" value={r.subtotal ?? ''} onChange={setNum('subtotal')} flag={flags.has('subtotal')} mono />
                            <Field label={`Tax${r.tax_label ? ` (${r.tax_label}${r.tax_rate ? ` ${r.tax_rate}%` : ''})` : ''}`} value={r.tax_amount ?? ''} onChange={setNum('tax_amount')} flag={flags.has('tax_amount')} mono />
                            <Field label="Discount" value={r.discount ?? ''} onChange={setNum('discount')} mono />
                            <Field label="Service charge" value={r.service_charge ?? ''} onChange={setNum('service_charge')} mono />
                            <Field label="Total" value={r.total ?? ''} onChange={setNum('total')} flag={flags.has('total')} mono />
                            <Field label="Payment" value={r.payment_method} onChange={(v) => setField('payment_method', v)} />
                            <Field label="Tax ID" value={r.vendor_tax_id} onChange={(v) => setField('vendor_tax_id', v)} full />
                          </div>
                        )}

                        {tab === 'items' && (
                          <div className="table-wrap">
                            <table className="items">
                              <colgroup><col /><col className="c-q" /><col className="c-u" /><col className="c-a" /><col className="c-x" /></colgroup>
                              <thead><tr><th>Description</th><th className="n">Qty</th><th className="n">Price</th><th className="n">Amount</th><th><span className="sr-only">Remove</span></th></tr></thead>
                              <tbody>
                                {r.line_items.map((it, i) => (
                                  <tr key={i} className={flags.has(`line_items.${i}`) ? 'bad' : ''}>
                                    <td><input className="input" aria-label={`Item ${i + 1} description`} value={it.description} onChange={(e) => setItem(i, 'description', e.target.value)} /></td>
                                    <td><input className="input num" inputMode="decimal" aria-label={`Item ${i + 1} quantity`} value={it.quantity ?? ''} onChange={(e) => setItem(i, 'quantity', e.target.value)} /></td>
                                    <td><input className="input num" inputMode="decimal" aria-label={`Item ${i + 1} unit price`} value={it.unit_price ?? ''} onChange={(e) => setItem(i, 'unit_price', e.target.value)} /></td>
                                    <td><input className="input num" inputMode="decimal" aria-label={`Item ${i + 1} amount`} value={it.amount ?? ''} onChange={(e) => setItem(i, 'amount', e.target.value)} /></td>
                                    <td><button type="button" className="icon-btn" style={{ width: 38, height: 38 }} onClick={() => delItem(i)} aria-label={`Remove item ${i + 1}`}><Trash size={15} /></button></td>
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot><tr><td>Sum of items</td><td /><td /><td className="mono" style={{ textAlign: 'right' }}>{money(sumLines)}</td><td /></tr></tfoot>
                            </table>
                            <div style={{ padding: 10 }}><button type="button" className="btn btn-ghost btn-sm" onClick={addItem}><Plus size={16} />Add a line</button></div>
                          </div>
                        )}

                        {tab === 'json' && <JsonView value={{ ...r, check }} />}

                        <div className={`check-box ${check.status}`}>
                          {check.status === 'verified' ? <CheckCircle size={24} style={{ color: 'var(--ok)', flex: 'none' }} /> : check.status === 'review' ? <Alert size={24} style={{ color: 'var(--warn)', flex: 'none' }} /> : <Calc size={24} style={{ color: 'var(--plum-600)', flex: 'none' }} />}
                          <div>
                            <b>{check.status === 'verified' ? 'The numbers add up' : check.status === 'review' ? 'Please check this' : 'Nothing to check yet'}</b>
                            <ul>
                              {check.issues.map((i) => <li key={i.text}>{i.text}</li>)}
                              {check.passed.map((p) => <li key={p}>{p}</li>)}
                              {!check.issues.length && !check.passed.length && <li>Add the subtotal or line items to run the math check.</li>}
                            </ul>
                          </div>
                        </div>

                        <div className="actions">
                          <button type="button" className="btn btn-primary btn-sm" onClick={async () => download(await toExcel([{ name: doc.name, receipt: r }]), `${(r.vendor_name || 'receipt').replace(/[^\w-]+/g, '-').toLowerCase()}.xlsx`)}><Download size={17} />Download Excel</button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={copyJson}><Copy size={17} />{copied ? 'Copied' : 'Copy JSON'}</button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        <div className="container" style={{ marginTop: 26 }}>
          <p className="muted" style={{ fontSize: 15, textAlign: 'center' }}>Curious what happens inside? <Link to="/how-it-works">See how it works</Link>.</p>
        </div>
      </section>
    </>
  );
}
