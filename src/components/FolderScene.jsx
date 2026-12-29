import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Logo } from './Icons.jsx';

// The hero: a glossy plum folder spins in, opens, and invoices rise out of it one after another,
// curling and fluttering as they fly up, with glass bubbles drifting around (WebGL, Three.js).

const PLUM_BACK = '#4A0B3B';
const PLUM_FRONT = '#7C1258';
const MINT = '#A7E8D7';

const easeOutBack = (x) => { const c1 = 1.5; const c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2; const y = 0;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// Back panel with the folder tab on its top-left.
function backShape(w, h, r, tabW, tabH) {
  const s = new THREE.Shape();
  const x = -w / 2;
  s.moveTo(x + r, 0);
  s.lineTo(x + w - r, 0); s.quadraticCurveTo(x + w, 0, x + w, r);
  s.lineTo(x + w, h - r); s.quadraticCurveTo(x + w, h, x + w - r, h);
  s.lineTo(x + tabW + 0.32, h);
  s.quadraticCurveTo(x + tabW + 0.12, h, x + tabW, h + tabH * 0.6);
  s.quadraticCurveTo(x + tabW - 0.08, h + tabH, x + tabW - 0.3, h + tabH);
  s.lineTo(x + r, h + tabH); s.quadraticCurveTo(x, h + tabH, x, h + tabH - r);
  s.lineTo(x, r); s.quadraticCurveTo(x, 0, x + r, 0);
  return s;
}

// Draws one paper (invoice, receipt or sheet) onto a canvas used as its texture.
function paperTexture(kind, seed) {
  const W = 512; const H = 672;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const rnd = (() => { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })();
  const line = (x, y, w, h = 12, col = '#E7DCE4') => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); };
  g.fillStyle = '#FFFFFF';
  if (kind === 'receipt') {
    // thermal slip with a torn bottom edge
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H - 40);
    for (let x = W; x > 0; x -= 32) { g.lineTo(x - 16, H - 10); g.lineTo(x - 32, H - 40); }
    g.closePath(); g.fill();
    g.fillStyle = '#2A0A24'; g.font = '700 38px Sora, sans-serif'; g.textAlign = 'center'; g.fillText('RECEIPT', W / 2, 70);
    line(W / 2 - 110, 92, 220, 10, '#D9CBD6');
    g.setLineDash([10, 10]); g.strokeStyle = '#CDBCC9'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 130); g.lineTo(W - 30, 130); g.stroke();
    for (let i = 0; i < 9; i++) { line(36, 158 + i * 42, 160 + rnd() * 120); line(W - 36 - 70, 158 + i * 42, 70, 12, '#CFC0CB'); }
    g.beginPath(); g.moveTo(30, 552); g.lineTo(W - 30, 552); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#641650'; g.textAlign = 'left'; g.font = '800 30px Sora, sans-serif'; g.fillText('TOTAL', 36, 596);
    g.textAlign = 'right'; g.fillText('5,103.00', W - 36, 596);
  } else if (kind === 'sheet') {
    g.beginPath(); g.roundRect(0, 0, W, H, 22); g.fill();
    g.fillStyle = '#641650'; g.beginPath(); g.roundRect(0, 0, W, 86, [22, 22, 0, 0]); g.fill();
    g.fillStyle = '#FFFFFF'; g.font = '700 30px Sora, sans-serif'; g.fillText('receipts.xlsx', 34, 55);
    const cols = [34, 220, 330, 420];
    for (let r = 0; r < 12; r++) {
      const y = 110 + r * 44;
      if (r % 2 === 0) { g.fillStyle = '#E3F7F0'; g.fillRect(20, y - 8, W - 40, 44); }
      cols.forEach((x, i) => line(x, y + 8, i === 0 ? 140 : 62, 12, r === 0 ? '#8A1762' : '#CFE7DF'));
    }
    g.strokeStyle = '#B9E5D7'; g.lineWidth = 2;
    [200, 310, 400].forEach((x) => { g.beginPath(); g.moveTo(x, 100); g.lineTo(x, 640); g.stroke(); });
  } else {
    g.beginPath(); g.roundRect(0, 0, W, H, 22); g.fill();
    g.fillStyle = '#8A1762'; g.beginPath(); g.roundRect(0, 0, W, 112, [22, 22, 0, 0]); g.fill();
    g.fillStyle = '#FFFFFF'; g.font = '800 46px Sora, sans-serif'; g.fillText('INVOICE', 34, 74);
    g.fillStyle = '#A7E8D7'; g.beginPath(); g.arc(W - 64, 56, 26, 0, Math.PI * 2); g.fill();
    line(34, 146, 200); line(34, 172, 150); line(W - 190, 146, 156, 12, '#D9CBD6'); line(W - 160, 172, 126, 12, '#D9CBD6');
    g.fillStyle = '#F2E6EF'; g.fillRect(28, 222, W - 56, 44);
    line(44, 238, 120, 12, '#8A1762'); line(W - 150, 238, 100, 12, '#8A1762');
    for (let i = 0; i < 6; i++) { const y = 290 + i * 46; line(44, y, 170 + rnd() * 90); line(W - 150, y, 100, 12, '#CFC0CB'); }
    g.fillStyle = '#C8F0E4'; g.beginPath(); g.roundRect(W - 250, 576, 222, 62, 14); g.fill();
    g.fillStyle = '#2A0A24'; g.font = '800 30px Sora, sans-serif'; g.textAlign = 'right'; g.fillText('$1,026.00', W - 44, 618);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function checkMark() {
  const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.12, 0.0, 0), new THREE.Vector3(-0.035, -0.085, 0), new THREE.Vector3(0.13, 0.095, 0)], false, 'catmullrom', 0.05);
  return new THREE.TubeGeometry(path, 24, 0.03, 10, false);
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  grd.addColorStop(0, 'rgba(69,18,58,0.55)'); grd.addColorStop(0.5, 'rgba(69,18,58,0.18)'); grd.addColorStop(1, 'rgba(69,18,58,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function webglOk() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}

export default function FolderScene({ onReady }) {
  const host = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    if (!webglOk()) { setFailed(true); onReady?.(); return undefined; }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const small = window.innerWidth < 700;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch { setFailed(true); onReady?.(); return undefined; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.8));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0.6, 9.4);
    camera.lookAt(0, 0.65, 0);

    scene.add(new THREE.AmbientLight('#ffffff', 0.35));
    const key = new THREE.DirectionalLight('#fff6f0', 2.4); key.position.set(3.5, 5, 5); scene.add(key);
    const rim = new THREE.DirectionalLight(MINT, 1.8); rim.position.set(-5, 2.5, -3); scene.add(rim);
    const fill = new THREE.PointLight('#ffd6ef', 1.2, 14); fill.position.set(-3, -1, 4); scene.add(fill);

    // ---- the folder ----
    const root = new THREE.Group(); scene.add(root);
    const folder = new THREE.Group(); root.add(folder);
    const W = 3.3; const H = 2.35;
    const extrude = { depth: 0.05, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 5, curveSegments: 18 };
    const backMat = new THREE.MeshPhysicalMaterial({ color: PLUM_BACK, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.25, sheenColor: new THREE.Color('#e27cbc') });
    const frontMat = new THREE.MeshPhysicalMaterial({ color: PLUM_FRONT, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.3, sheenColor: new THREE.Color('#ee8fcb') });
    const back = new THREE.Mesh(new THREE.ExtrudeGeometry(backShape(W, H, 0.18, 1.15, 0.3), extrude), backMat);
    back.position.set(0, -H / 2, -0.08);
    folder.add(back);
    // inner lining, a lighter face just in front of the back panel
    const lining = new THREE.Mesh(new THREE.ShapeGeometry(roundedRectShape(W - 0.12, H - 0.1, 0.14)), new THREE.MeshStandardMaterial({ color: '#4F0E3F', roughness: 0.6 }));
    lining.position.set(0, -H / 2 + 0.05, 0.015);
    folder.add(lining);

    const frontPivot = new THREE.Group();
    frontPivot.position.set(0, -H / 2 + 0.02, 0.36);
    folder.add(frontPivot);
    const FH = 1.72;
    const front = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRectShape(W + 0.08, FH, 0.18), extrude), frontMat);
    front.position.z = -0.03;
    frontPivot.add(front);
    // glowing mint edge along the top of the front flap
    const edge = new THREE.Mesh(new THREE.BoxGeometry(W - 0.5, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: MINT }));
    edge.position.set(0, FH - 0.09, 0.075);
    frontPivot.add(edge);
    // the brand's mint check badge
    const badge = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 48), new THREE.MeshPhysicalMaterial({ color: MINT, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 }));
    disc.rotation.x = Math.PI / 2;
    badge.add(disc);
    const tick = new THREE.Mesh(checkMark(), new THREE.MeshStandardMaterial({ color: '#641650', roughness: 0.4 }));
    tick.position.z = 0.045;
    badge.add(tick);
    badge.position.set(W / 2 - 0.55, 0.52, 0.1);
    frontPivot.add(badge);

    // ---- papers ----
    const kinds = ['invoice', 'receipt', 'sheet', 'receipt'];
    const PW = 1.62; const PH = 2.12;
    const papers = kinds.map((kind, i) => {
      const geo = new THREE.PlaneGeometry(PW, PH, 14, 18);
      const base = geo.attributes.position.array.slice();
      const mat = new THREE.MeshStandardMaterial({ map: paperTexture(kind, i + 1), roughness: 0.62, side: THREE.DoubleSide, transparent: true, alphaTest: 0.05 });
      const mesh = new THREE.Mesh(geo, mat);
      folder.add(mesh);
      return { mesh, base, i, lean: [-0.16, 0.12, 0.2, -0.08, 0.06][i], slot: [-0.62, 0.05, 0.6, -0.28, 0.32][i], drift: [-1.15, 0.55, 1.35, -0.7, 1.0][i], spin: [-0.5, 0.35, 0.55, -0.4, 0.45][i] };
    });
    const CYCLE = 8;
    // seconds into the timeline the live scene starts at: the folder has landed and opened, the first invoice is rising
    const START_AT = new URLSearchParams(window.location.search).has('intro') ? 0 : 1.25;

    // ---- glass bubbles ----
    const bubbleMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, transmission: 1, thickness: 0.35, ior: 1.33, clearcoat: 1, transparent: true, opacity: 0.95, attenuationColor: new THREE.Color('#d9fff3'), attenuationDistance: 2 });
    const bubbleGeo = new THREE.SphereGeometry(1, 28, 20);
    const bubbles = Array.from({ length: small ? 8 : 14 }, (_, i) => {
      const m = new THREE.Mesh(bubbleGeo, bubbleMat);
      const r = 0.05 + ((i * 37) % 10) / 100;
      m.scale.setScalar(r);
      const b = { m, x: -2.6 + ((i * 53) % 52) / 10, y: -2 + ((i * 29) % 40) / 10, z: -0.6 + ((i * 17) % 20) / 10, speed: 0.12 + ((i * 13) % 10) / 60, phase: i * 1.7 };
      root.add(m);
      return b;
    });

    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.6), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0.15, -1.9, 0.2);
    root.add(shadow);

    // ---- sizing & interaction ----
    let width = 1; let height = 1; let narrow = false;
    function resize() {
      width = el.clientWidth || 1; height = el.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // keep the whole scene in view on narrow screens
      const fit = camera.aspect < 1.25 ? Math.max(1.12, 1.32 / camera.aspect) : 1;
      camera.position.z = 9.4 * Math.min(fit, 1.9);
      narrow = camera.aspect < 1.25;
      camera.updateProjectionMatrix();
    }
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    function bend(p, amount, flutter, t) {
      const pos = p.mesh.geometry.attributes.position;
      const arr = pos.array; const b = p.base;
      for (let k = 0; k < arr.length; k += 3) {
        const x = b[k]; const y = b[k + 1];
        const v = (y + PH / 2) / PH; // 0 bottom .. 1 top
        arr[k + 2] = amount * v * v * 0.9 + Math.sin(x * 2.2 + t * 5 + p.i) * flutter * v + Math.sin(y * 2.4 + t * 3.6) * flutter * 0.5;
      }
      pos.needsUpdate = true;
      p.mesh.geometry.computeVertexNormals();
    }

    // Places everything for time t (seconds since start).
    function pose(t) {
      // intro: spin in from the side and grow (like a card being dealt)
      const intro = clamp01(t / 1.0);
      const s = 0.35 + 0.65 * easeOutBack(intro);
      root.scale.setScalar(s);
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      const settleY = -0.38 + Math.sin(t * 0.45) * 0.07 + pointer.x * 0.16;
      root.rotation.y = THREE.MathUtils.lerp(-2.9, settleY, easeInOut(intro));
      root.rotation.x = THREE.MathUtils.lerp(0.5, 0.06 + pointer.y * 0.05, easeInOut(intro));
      root.rotation.z = THREE.MathUtils.lerp(-0.35, -0.03, easeInOut(intro));
      root.position.y = THREE.MathUtils.lerp(-1.2, 0.05, easeInOut(intro)) + Math.sin(t * 0.9) * 0.06;
      root.position.x = narrow ? 0 : 0.15;

      // flap opens after the folder lands, then breathes a little
      const open = smooth(0.55, 1.15, t);
      frontPivot.rotation.x = open * (0.42 + Math.sin(t * 1.1) * 0.03);

      // papers: rise out of the folder, curl, and fly up and away; a new one follows
      papers.forEach((p) => {
        const local = t - 0.75 - p.i * (CYCLE / papers.length);
        const m = p.mesh;
        if (local < 0) { m.visible = false; return; }
        m.visible = true;
        const q = (local % CYCLE) / CYCLE;
        const rise = smooth(0, 0.26, q);
        const fly = smooth(0.24, 1, q);
        const insideY = -H / 2 + PH / 2 + 0.06;
        // out of the folder, fanning to its own slot, then drifting up, sideways and towards the camera
        m.position.set(
          p.slot * rise + p.drift * (narrow ? 1.1 : 1.9) * fly,
          insideY + rise * 1.05 + fly * 1.35 + Math.sin(fly * Math.PI) * 0.35,
          0.16 + fly * 2.4,
        );
        m.rotation.set(-0.1 * rise - fly * 0.75, p.spin * fly * 1.2, p.lean * rise * 1.4 + p.spin * fly * 0.8);
        bend(p, -0.3 * rise - fly * 1.05, 0.03 + fly * 0.12, t);
        const fadeIn = smooth(0, 0.07, q); const fadeOut = 1 - smooth(0.6, 0.86, q);
        m.material.opacity = fadeIn * fadeOut;
        m.renderOrder = 2;
      });

      bubbles.forEach((b) => {
        const y = ((b.y + t * b.speed + 2.4) % 4.8) - 2.4;
        b.m.position.set(b.x + Math.sin(t * 0.7 + b.phase) * 0.15, y, b.z + Math.cos(t * 0.5 + b.phase) * 0.1);
      });
      shadow.material.opacity = 0.9 * intro;
      shadow.scale.setScalar(0.85 + Math.sin(t * 0.9) * 0.03);
    }

    let raf = 0; let visible = true; let start = performance.now(); let paused = 0; let pausedAt = 0;
    let shown = false;
    const ready = () => { if (!shown) { shown = true; requestAnimationFrame(() => onReady?.()); } };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      pose((performance.now() - start - paused) / 1000);
      renderer.render(scene, camera);
      ready();
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !visible) paused += performance.now() - pausedAt;
      if (!e.isIntersecting && visible) pausedAt = performance.now();
      visible = e.isIntersecting;
    }, { threshold: 0.02 });
    io.observe(el);

    function still() { cancelAnimationFrame(raf); pose(5.1); renderer.render(scene, camera); ready(); }
    function play() { cancelAnimationFrame(raf); start = performance.now() - (reduce.matches ? 5100 : START_AT * 1000); paused = 0; loop(); }
    const onReduce = () => (reduce.matches ? still() : play());
    if (reduce.matches) still(); else play();
    reduce.addEventListener?.('change', onReduce);
    const onResizeStill = () => { if (reduce.matches) still(); };
    ro.observe(el); window.addEventListener('resize', onResizeStill);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResizeStill);
      reduce.removeEventListener?.('change', onReduce);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map?.dispose(); m.dispose(); }); }
      });
      envTex.dispose(); pmrem.dispose(); renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div ref={host} className="hero-canvas" style={{ position: 'absolute', inset: 0 }}>
      {failed && <div className="hero-fallback"><Logo size={360} /></div>}
    </div>
  );
}
