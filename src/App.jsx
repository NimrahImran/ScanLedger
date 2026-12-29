import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, NavLink, Link, useLocation } from 'react-router-dom';
import { Logo, Menu, Close, Arrow } from './components/Icons.jsx';
import Home from './pages/Home.jsx';

const Extractor = lazy(() => import('./pages/Extractor.jsx'));
const HowItWorks = lazy(() => import('./pages/HowItWorks.jsx'));
const Features = lazy(() => import('./pages/Features.jsx'));
const About = lazy(() => import('./pages/About.jsx'));
const Inbox = lazy(() => import('./pages/Inbox.jsx'));

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/extractor', label: 'Extractor' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/features', label: 'Features' },
  { to: '/about', label: 'About' },
];

const TITLES = {
  '/': 'ScanLedger · Receipts in. Excel out.',
  '/extractor': 'Extractor · ScanLedger',
  '/how-it-works': 'How it works · ScanLedger',
  '/features': 'Features · ScanLedger',
  '/about': 'About & contact · ScanLedger',
  '/inbox': 'Inbox · ScanLedger',
};

export function Brand({ size = 38 }) {
  return (
    <Link to="/" className="brand" aria-label="ScanLedger home">
      <Logo size={size} title="" />
      <span className="brand-name">Scan<span>Ledger</span></span>
    </Link>
  );
}

function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  return (
    <>
      <header className={`nav${scrolled || open ? ' scrolled' : ''}`}>
        <div className="container nav-inner">
          <Brand />
          <nav className="nav-links" aria-label="Main">
            {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>)}
          </nav>
          <div className="nav-cta">
            <Link to="/extractor" className="btn btn-primary btn-sm">Try it free <Arrow size={16} /></Link>
            <button className="icon-btn menu-btn" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <Close /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {open && (
        <nav className="mobile-menu" aria-label="Main">
          {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>)}
          <Link to="/extractor" className="btn btn-primary">Try it free <Arrow size={16} /></Link>
        </nav>
      )}
    </>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 380 }}>
            <Brand />
            <p>Receipts in. Excel out. AI that reads invoices and receipts, checks the math and hands you a clean spreadsheet.</p>
          </div>
          <nav className="footer-links" aria-label="Footer">
            {LINKS.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
          </nav>
        </div>
        <div className="footer-bottom">
          <span>Built by <b>Nimra Imran</b> · AI Engineer</span>
          <span>© 2026 ScanLedger · Files are processed, never stored.</span>
        </div>
      </div>
    </footer>
  );
}

function NotFound() {
  return (
    <div className="notfound">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
        <Logo size={110} />
        <h1 style={{ fontSize: 'clamp(40px, 6vw, 64px)' }}>Page not found</h1>
        <p className="muted">This page does not exist. The receipts are this way.</p>
        <Link to="/" className="btn btn-primary">Back to home <Arrow size={16} /></Link>
      </div>
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = TITLES[pathname] || 'ScanLedger';
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <a href="#main" className="sr-only">Skip to content</a>
      <Nav />
      <main id="main">
        <Suspense fallback={<div style={{ minHeight: '100svh' }} />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/extractor" element={<Extractor />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/features" element={<Features />} />
            <Route path="/about" element={<About />} />
            <Route path="/inbox" element={<Inbox />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {pathname !== '/inbox' && <Footer />}
    </>
  );
}
