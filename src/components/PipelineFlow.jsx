// The pipeline, drawn like a living system diagram: glowing boxes joined by lines of moving light,
// a document travelling from step to step, and each box lighting up as the document reaches it.

const ICONS = {
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  clean: 'M4 20L15 9M14 4v2M18 8h2M17 5l1.5-1.5M13 5.5l1 1M18.5 10l-1-1',
  ocr: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 10h8M8 14h5',
  ai: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  verify: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  excel: 'M3 4h18v16H3zM3 9h18M3 14h18M9 4v16M15 4v16',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
  flag: 'M12 3l9.5 17h-19zM12 10v4M12 17.5v.01',
};

export const STEPS = [
  { id: 'upload', title: 'Upload', sub: 'Photo or PDF' },
  { id: 'clean', title: 'Clean', sub: 'Resize · sharpen' },
  { id: 'ocr', title: 'Read text', sub: 'Vision OCR' },
  { id: 'ai', title: 'Find fields', sub: 'Vendor · items · tax' },
  { id: 'verify', title: 'Math check', sub: 'Totals must add up' },
  { id: 'excel', title: 'Excel', sub: 'Clean, styled rows' },
];

const SPEED = 1.2; // seconds per step for the travelling document
const LOOP = STEPS.length * SPEED + 1;

function Icon({ name, x, y, size = 28 }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" className="ic" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

function Node({ x, y, w, h, step, i, small = false, delay }) {
  return (
    <g className={`flow-node${small ? ' small' : ''}`} transform={`translate(${x} ${y})`}>
      <rect className="box" width={w} height={h} rx="20" />
      {delay !== undefined && <rect className="glow" width={w} height={h} rx="20" style={{ animationDelay: `${delay}s`, animationDuration: `${LOOP}s` }} />}
      {small ? (
        <>
          <Icon name={step.icon} x={18} y={h / 2 - 12} size={24} />
          <text x={54} y={h / 2 - 3}>{step.title}</text>
          <text className="sub" x={54} y={h / 2 + 17}>{step.sub}</text>
        </>
      ) : (
        <>
          <Icon name={step.id} x={w / 2 - 15} y={18} size={30} />
          <text x={w / 2} y={h - 38} textAnchor="middle">{step.title}</text>
          <text className="sub" x={w / 2} y={h - 17} textAnchor="middle">{step.sub}</text>
          <text className="sub" x={14} y={22} style={{ fontSize: 12, fill: 'rgba(167,232,215,.8)', fontFamily: 'var(--mono)' }}>{String(i + 1).padStart(2, '0')}</text>
        </>
      )}
    </g>
  );
}

function Traveller({ path }) {
  return (
    <g>
      <g>
        <rect x="-15" y="-19" width="30" height="38" rx="5" fill="#fff" />
        <rect x="-10" y="-12" width="14" height="4" rx="2" fill="#8A1762" />
        <rect x="-10" y="-4" width="20" height="3" rx="1.5" fill="#A7E8D7" />
        <rect x="-10" y="2" width="16" height="3" rx="1.5" fill="#A7E8D7" />
        <rect x="-10" y="8" width="20" height="3" rx="1.5" fill="#A7E8D7" />
        <animateMotion dur={`${LOOP}s`} repeatCount="indefinite" path={path} keyPoints="0;1;1" keyTimes={`0;${((LOOP - 1) / LOOP).toFixed(3)};1`} calcMode="linear" />
      </g>
      <circle r="26" fill="url(#travGlow)">
        <animateMotion dur={`${LOOP}s`} repeatCount="indefinite" path={path} keyPoints="0;1;1" keyTimes={`0;${((LOOP - 1) / LOOP).toFixed(3)};1`} calcMode="linear" />
      </circle>
    </g>
  );
}

export default function PipelineFlow() {
  // Desktop: one row of six steps with two side branches.
  const W = 160; const H = 126; const GAP = 48; const Y = 120;
  const xs = STEPS.map((_, i) => i * (W + GAP));
  const midY = Y + H / 2;
  const main = `M${W / 2} ${midY} H${xs[5] + W / 2}`;
  const branchA = { x: xs[3] - 10, y: Y + H + 70, w: W + 20, h: 74, step: { icon: 'tag', title: 'Category', sub: 'and currency' } };
  const branchB = { x: xs[4] - 10, y: Y + H + 70, w: W + 20, h: 74, step: { icon: 'flag', title: 'Flag it', sub: 'if numbers differ' } };

  // Phone: a vertical column.
  const VW = 250; const VH = 100; const VG = 54; const VX = 55;
  const ys = STEPS.map((_, i) => 20 + i * (VH + VG));
  const vmain = `M${VX + VW / 2} ${ys[0] + VH / 2} V${ys[5] + VH / 2}`;

  return (
    <div className="flow-wrap">
      <svg className="flow-svg h" viewBox={`-10 0 ${xs[5] + W + 20} ${Y + H + 160}`} role="img" aria-label="Pipeline: upload, clean, read text, find fields, math check, Excel">
        <defs>
          <radialGradient id="travGlow"><stop offset="0" stopColor="#A7E8D7" stopOpacity=".55" /><stop offset="1" stopColor="#A7E8D7" stopOpacity="0" /></radialGradient>
        </defs>
        <text x={xs[4] + W / 2} y={Y - 34} textAnchor="middle" style={{ fill: 'rgba(255,255,255,.55)', fontSize: 13, fontWeight: 700, letterSpacing: '.12em' }}>TRIGGER CHECK</text>
        <path className="flow-line" d={`M${xs[4] + W / 2} ${Y - 26} V${Y}`} />
        {xs.slice(0, 5).map((x, i) => (
          <g key={i}>
            <path className="flow-line" d={`M${x + W} ${midY} H${xs[i + 1]}`} />
            <path className="flow-dash" d={`M${x + W} ${midY} H${xs[i + 1]}`} />
          </g>
        ))}
        {[branchA, branchB].map((b, i) => {
          const fromX = (i === 0 ? xs[3] : xs[4]) + W / 2;
          const d = `M${fromX} ${Y + H} V${b.y}`;
          return <g key={i}><path className="flow-line" d={d} /><path className={`flow-dash${i ? ' soft' : ''}`} d={d} /></g>;
        })}
        <Traveller path={main} />
        {STEPS.map((s, i) => <Node key={s.id} x={xs[i]} y={Y} w={W} h={H} step={s} i={i} delay={(i * SPEED - 0.35).toFixed(2)} />)}
        <Node {...branchA} small />
        <Node {...branchB} small />
      </svg>

      <svg className="flow-svg v" viewBox={`0 0 ${VX * 2 + VW} ${ys[5] + VH + 30}`} role="img" aria-label="Pipeline: upload, clean, read text, find fields, math check, Excel">
        <defs>
          <radialGradient id="travGlowV"><stop offset="0" stopColor="#A7E8D7" stopOpacity=".55" /><stop offset="1" stopColor="#A7E8D7" stopOpacity="0" /></radialGradient>
        </defs>
        {ys.slice(0, 5).map((y, i) => (
          <g key={i}>
            <path className="flow-line" d={`M${VX + VW / 2} ${y + VH} V${ys[i + 1]}`} />
            <path className="flow-dash" d={`M${VX + VW / 2} ${y + VH} V${ys[i + 1]}`} />
          </g>
        ))}
        <g>
          <g>
            <rect x="-13" y="-17" width="26" height="34" rx="5" fill="#fff" />
            <rect x="-8" y="-10" width="12" height="4" rx="2" fill="#8A1762" />
            <rect x="-8" y="-2" width="16" height="3" rx="1.5" fill="#A7E8D7" />
            <rect x="-8" y="4" width="13" height="3" rx="1.5" fill="#A7E8D7" />
            <animateMotion dur={`${LOOP}s`} repeatCount="indefinite" path={vmain} keyPoints="0;1;1" keyTimes={`0;${((LOOP - 1) / LOOP).toFixed(3)};1`} calcMode="linear" />
          </g>
        </g>
        {STEPS.map((s, i) => (
          <g key={s.id} className="flow-node" transform={`translate(${VX} ${ys[i]})`}>
            <rect className="box" width={VW} height={VH} rx="20" />
            <rect className="glow" width={VW} height={VH} rx="20" style={{ animationDelay: `${(i * SPEED - 0.35).toFixed(2)}s`, animationDuration: `${LOOP}s` }} />
            <Icon name={s.id} x={22} y={VH / 2 - 15} size={30} />
            <text x={68} y={VH / 2 - 4}>{s.title}</text>
            <text className="sub" x={68} y={VH / 2 + 18}>{s.sub}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
