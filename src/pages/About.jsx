import { useState } from 'react';
import { Receipt, Bot, Chart, Check, Send, Sparkle, Briefcase } from '../components/Icons.jsx';
import { useReveal } from '../lib/useReveal.js';

const SKILLS = ['Python', 'Computer vision', 'OCR', 'Large language models', 'RAG systems', 'Agentic AI', 'Machine learning', 'Data analysis', 'React', 'Node.js APIs', 'Three.js', 'Vercel'];

const SERVICES = [
  { icon: Receipt, title: 'Document automation', text: 'Invoices, receipts, forms and IDs read into clean, checked data for your sheets or software.' },
  { icon: Bot, title: 'AI assistants and agents', text: 'Chatbots and agents that answer customers, sort messages and take busy work off your team.' },
  { icon: Chart, title: 'Data and ML apps', text: 'Forecasts, dashboards and prediction models, from raw data to a live web app.' },
];

const EMPTY = { name: '', email: '', service: 'Document automation', message: '', website: '' };

function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle');
  const [serverError, setServerError] = useState('');
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: null }); };

  function check() {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (form.message.trim().length < 10) e.message = 'Write a message of at least 10 characters.';
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function submit(e) {
    e.preventDefault();
    if (!check()) return;
    setState('sending'); setServerError('');
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Your message could not be sent.');
      setState('sent'); setForm(EMPTY);
    } catch (err) { setServerError(err.message); setState('idle'); }
  }

  if (state === 'sent') {
    return (
      <div className="card form" role="status">
        <div className="ok-box">
          <Check size={24} style={{ color: 'var(--ok)', flex: 'none' }} />
          <div><b>Message sent</b><p className="muted" style={{ marginTop: 4 }}>Thank you. I will reply to your email soon.</p>
            <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 14 }} onClick={() => setState('idle')}>Send another message</button></div>
        </div>
      </div>
    );
  }

  return (
    <form className="card form" onSubmit={submit} noValidate aria-labelledby="contact-title">
      <div>
        <h2 id="contact-title" style={{ fontSize: 30 }}>Send a message</h2>
        <p className="muted" style={{ marginTop: 6 }}>Tell me what documents you work with and what you would like automated.</p>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="c-name">Your name</label>
          <input id="c-name" className="input" autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} placeholder="Ayesha Khan" />
          {errors.name && <span className="err">{errors.name}</span>}
        </div>
        <div className="field">
          <label htmlFor="c-email">Email</label>
          <input id="c-email" className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} placeholder="you@company.com" />
          {errors.email && <span className="err">{errors.email}</span>}
        </div>
      </div>
      <div className="field">
        <label htmlFor="c-service">What do you need?</label>
        <select id="c-service" className="input select" value={form.service} onChange={set('service')}>
          {SERVICES.map((s) => <option key={s.title}>{s.title}</option>)}
          <option>Something else</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="c-msg">Message</label>
        <textarea id="c-msg" className="input" value={form.message} onChange={set('message')} aria-invalid={!!errors.message} placeholder="We get about 300 supplier invoices a month and…" />
        {errors.message && <span className="err">{errors.message}</span>}
      </div>
      <div className="honey" aria-hidden="true"><label htmlFor="c-web">Website</label><input id="c-web" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></div>
      {serverError && <p className="err" role="alert">{serverError}</p>}
      <button className="btn btn-primary" disabled={state === 'sending'} style={{ alignSelf: 'flex-start' }}><Send size={17} />{state === 'sending' ? 'Sending…' : 'Send message'}</button>
    </form>
  );
}

export default function About() {
  useReveal();
  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="kicker">About &amp; contact</span>
          <h1>Built by Nimra Imran</h1>
          <p className="lead">An AI Engineer from Karachi who builds tools that take boring, repetitive work off people’s desks.</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 50 }}>
        <div className="container about-grid">
          <article className="card about-card reveal">
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <span className="avatar" aria-hidden="true">NI</span>
              <div>
                <h2 style={{ fontSize: 30 }}>Nimra Imran</h2>
                <p className="muted" style={{ fontWeight: 700 }}>AI Engineer · Karachi, Pakistan</p>
              </div>
            </div>
            <p>ScanLedger started from a simple question: why do shops and accountants still type receipts into Excel by hand? It combines a vision language model that reads the page, a strict data schema, and a math check that catches the model’s mistakes, wrapped in an interface anyone can use.</p>
            <p>I build AI automation for businesses: document extraction, chatbots and RAG assistants that answer from your own files, agents, and data apps with dashboards.</p>
            <div className="chip-row" aria-label="Skills">{SKILLS.map((s) => <span key={s} className="chip">{s}</span>)}</div>
          </article>
          <div className="reveal"><ContactForm /></div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 10 }} aria-labelledby="svc-title">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker"><Briefcase size={16} />Services</span>
            <h2 id="svc-title">What I can build for you</h2>
          </div>
          <div className="feature-grid">
            {SERVICES.map((s, i) => (
              <article key={s.title} className="card feature reveal">
                <span className={`feature-icon${i % 2 ? ' mint' : ''}`}><s.icon size={28} /></span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>
          <p className="muted reveal" style={{ textAlign: 'center', marginTop: 34, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}><Sparkle size={16} />Every project comes with clean code, a live demo and a clear handover.</p>
        </div>
      </section>
    </>
  );
}
