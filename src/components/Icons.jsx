// The ScanLedger mark (an open folder with a receipt, a sheet and a check) and the line icons.

export function Logo({ size = 40, title = 'ScanLedger', mono = false }) {
  const back = mono ? 'currentColor' : '#641650';
  const front = mono ? 'currentColor' : '#8A1762';
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={title}>
      <path d="M10 34a6 6 0 0 1 6-6h26l8 8h54a6 6 0 0 1 6 6v58a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill={back} />
      <g transform="rotate(-9 42 44)">
        <path d="M24 16h36v58l-4.5-3-4.5 3-4.5-3-4.5 3-4.5-3-4.5 3-4.5-3-4.5 3z" fill="#FFFFFF" stroke="#E9D3E2" strokeWidth="1.5" />
        <rect x="30" y="24" width="18" height="5" rx="2.5" fill="#8A1762" />
        <rect x="30" y="34" width="24" height="3.5" rx="1.75" fill="#7FD9C1" />
        <rect x="30" y="41" width="20" height="3.5" rx="1.75" fill="#7FD9C1" />
        <rect x="30" y="48" width="24" height="3.5" rx="1.75" fill="#7FD9C1" />
      </g>
      <g transform="rotate(7 78 40)">
        <rect x="58" y="12" width="40" height="54" rx="4" fill="#FFFFFF" stroke="#E9D3E2" strokeWidth="1.5" />
        <path d="M64 22h28M64 30h28M64 38h28M78 22v24" stroke="#A7E8D7" strokeWidth="3" />
        <rect x="64" y="17" width="28" height="5" rx="2" fill="#641650" />
      </g>
      <path d="M6 58h108l-7 46a6 6 0 0 1-6 5H19a6 6 0 0 1-6-5z" fill={front} />
      <circle cx="94" cy="88" r="14" fill="#A7E8D7" />
      <path d="M87 88.5l5 5 9-10" fill="none" stroke="#641650" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const I = ({ size = 20, children, style, className, strokeWidth = 1.9 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style} className={className}>{children}</svg>
);

export const Arrow = (p) => <I {...p}><path d="M5 12h14M13 6l6 6-6 6" /></I>;
export const Upload = (p) => <I {...p}><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></I>;
export const Camera = (p) => <I {...p}><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.5" /></I>;
export const FileText = (p) => <I {...p}><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h4" /></I>;
export const Receipt = (p) => <I {...p}><path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z" /><path d="M9 8h6M9 12h6M9 16h3" /></I>;
export const Sparkle = (p) => <I {...p}><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" /></I>;
export const ScanText = (p) => <I {...p}><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><path d="M8 10h8M8 14h5" /></I>;
export const Wand = (p) => <I {...p}><path d="M4 20L15 9M14 4v2M18 8h2M17 5l1.5-1.5M13 5.5l1 1M18.5 10l-1-1" /></I>;
export const Brain = (p) => <I {...p}><path d="M9 4a3 3 0 0 0-3 3v.5A3 3 0 0 0 4 10.3 3 3 0 0 0 5 15a3 3 0 0 0 3 4 2 2 0 0 0 4 0V6a2 2 0 0 0-3-2z" /><path d="M15 4a3 3 0 0 1 3 3v.5a3 3 0 0 1 2 2.8 3 3 0 0 1-1 4.7 3 3 0 0 1-3 4 2 2 0 0 1-4 0" /></I>;
export const Calc = (p) => <I {...p}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 11h2M14 11h2M8 15h2M14 15h2M8 18h2M14 18h2" /></I>;
export const Sheet = (p) => <I {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M3 14h18M9 4v16M15 4v16" /></I>;
export const Check = (p) => <I {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></I>;
export const CheckCircle = (p) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.8 2.8L16.5 9.5" /></I>;
export const Alert = (p) => <I {...p}><path d="M12 3l9.5 17h-19z" /><path d="M12 10v4M12 17.5v.01" /></I>;
export const XCircle = (p) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></I>;
export const Layers = (p) => <I {...p}><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></I>;
export const Shield = (p) => <I {...p}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></I>;
export const Globe = (p) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" /></I>;
export const Copy = (p) => <I {...p}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></I>;
export const Download = (p) => <I {...p}><path d="M12 4v12M7 11l5 5 5-5M4 20h16" /></I>;
export const Trash = (p) => <I {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></I>;
export const Plus = (p) => <I {...p}><path d="M12 5v14M5 12h14" /></I>;
export const Menu = (p) => <I {...p}><path d="M4 7h16M4 12h16M4 17h16" /></I>;
export const Close = (p) => <I {...p}><path d="M6 6l12 12M18 6L6 18" /></I>;
export const Lock = (p) => <I {...p}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></I>;
export const Refresh = (p) => <I {...p}><path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4" /></I>;
export const Inbox = (p) => <I {...p}><path d="M4 13l2.5-8h11L20 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" /><path d="M4 13h5l1 2h4l1-2h5" /></I>;
export const Tag = (p) => <I {...p}><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.5" /></I>;
export const Copies = (p) => <I {...p}><rect x="4" y="7" width="11" height="14" rx="2" /><path d="M9 3h9a2 2 0 0 1 2 2v12" /><path d="M7 12h5M7 16h3" /></I>;
export const Store = (p) => <I {...p}><path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16" /><path d="M9 20v-6h6v6" /></I>;
export const Briefcase = (p) => <I {...p}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 13h18" /></I>;
export const User = (p) => <I {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></I>;
export const Chart = (p) => <I {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></I>;
export const Bot = (p) => <I {...p}><rect x="4" y="8" width="16" height="12" rx="3" /><path d="M12 4v4M9 13v1M15 13v1M9 17h6" /></I>;
export const Send = (p) => <I {...p}><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" /></I>;
export const Zap = (p) => <I {...p}><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></I>;
export const Eye = (p) => <I {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></I>;
export const Code = (p) => <I {...p}><path d="M8 7l-5 5 5 5M16 7l5 5-5 5" /></I>;
export const Coins = (p) => <I {...p}><ellipse cx="9" cy="7" rx="6" ry="3" /><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7M3 11v4c0 1.7 2.7 3 6 3 1 0 2-.1 2.8-.4" /><circle cx="17" cy="16" r="4" /></I>;
