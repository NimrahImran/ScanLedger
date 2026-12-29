import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// "Noise in, data out": a grid of scattered pixels. A scan line sweeps across; every dot it passes
// snaps into its row and turns mint, and the rows stream out on curved lines into one point (WebGL).

export default function NoiseField() {
  const host = useRef(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return undefined; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 5;

    const COLS = 18; const ROWS = 11;
    const N = COLS * ROWS;
    const gridW = 4.2; const gridH = 2.6;
    const ox = -3.3; // grid left edge
    const home = new Float32Array(N * 3);
    const noise = new Float32Array(N * 3);
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const size = new Float32Array(N);
    const seed = new Float32Array(N);
    const mint = new THREE.Color('#A7E8D7'); const white = new THREE.Color('#ffffff'); const plum = new THREE.Color('#C98AB5'); const dim = new THREE.Color('#6B4B63');
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const x = ox + (c / (COLS - 1)) * gridW; const y = -gridH / 2 + (r / (ROWS - 1)) * gridH;
        home.set([x, y, 0], i * 3);
        const s = Math.sin(i * 12.9898) * 43758.5453; const f = s - Math.floor(s);
        seed[i] = f;
        noise.set([x + (f - 0.5) * 0.28, y + (Math.cos(i * 4.1) * 0.5) * 0.22, 0], i * 3);
        size[i] = 7 + f * 9;
      }
    }
    pos.set(noise);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: 1 } },
      vertexShader: `attribute float size; attribute vec3 color; varying vec3 vColor; uniform float uScale;
        void main(){ vColor = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * uScale; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vColor; void main(){ vec2 p = gl_PointCoord - .5; float d = length(p); if(d>.5) discard; float a = smoothstep(.5,.1,d); gl_FragColor = vec4(vColor, a); }`,
    });
    scene.add(new THREE.Points(geo, mat));

    // the scan bar
    const barGeo = new THREE.PlaneGeometry(gridW + 0.5, 0.05);
    const bar = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: '#A7E8D7', transparent: true, opacity: 0.95 }));
    const haloGeo = new THREE.PlaneGeometry(gridW + 0.5, 0.5);
    const haloTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(167,232,215,0)'); gr.addColorStop(0.5, 'rgba(167,232,215,0.45)'); gr.addColorStop(1, 'rgba(167,232,215,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c); })();
    const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(bar, halo);
    bar.position.x = halo.position.x = ox + gridW / 2;

    // the streams: one curve per row, converging on a single point
    const target = new THREE.Vector3(2.75, 0, 0);
    const streams = [];
    for (let r = 0; r < ROWS; r++) {
      const y = -gridH / 2 + (r / (ROWS - 1)) * gridH;
      const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(ox + gridW + 0.12, y, 0), new THREE.Vector3(ox + gridW + 0.9, y, 0), new THREE.Vector3(target.x - 0.9, y * 0.15, 0), target);
      const g = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));
      const m = new THREE.LineBasicMaterial({ color: '#A7E8D7', transparent: true, opacity: 0.0 });
      scene.add(new THREE.Line(g, m));
      streams.push({ m, r, curve });
    }
    const pulses = streams.map((s) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true })); scene.add(m); return { m, s, off: Math.random() }; });
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.11, 32), new THREE.MeshBasicMaterial({ color: '#A7E8D7' }));
    const coreHalo = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(167,232,215,.8)'); gr.addColorStop(1, 'rgba(167,232,215,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    core.position.copy(target); coreHalo.position.copy(target);
    scene.add(coreHalo, core);

    function resize() {
      const w = el.clientWidth || 1; const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      const aspect = w / h;
      // fit the 6.6 x 3.6 scene, leaving room for the labels
      const viewW = Math.max(6.9, 4.1 * aspect); const viewH = viewW / aspect;
      camera.left = -viewW / 2; camera.right = viewW / 2; camera.top = viewH / 2 + 0.12; camera.bottom = -viewH / 2 + 0.12;
      camera.updateProjectionMatrix();
      mat.uniforms.uScale.value = Math.min(1.6, Math.max(0.55, w / 900)) * renderer.getPixelRatio();
    }
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);

    const PERIOD = 6;
    function pose(t) {
      // the bar sweeps up from the bottom, then the grid relaxes back into noise
      const q = (t % PERIOD) / PERIOD;
      const sweep = Math.min(1, q / 0.62);
      const barY = -gridH / 2 - 0.15 + sweep * (gridH + 0.3);
      const relax = q > 0.86 ? (q - 0.86) / 0.14 : 0;
      bar.position.y = halo.position.y = barY;
      bar.material.opacity = q < 0.66 ? 0.95 : Math.max(0, 0.95 - (q - 0.66) * 6);
      halo.material.opacity = bar.material.opacity;
      for (let i = 0; i < N; i++) {
        const hy = home[i * 3 + 1];
        const done = hy < barY ? 1 - relax : 0;
        const jitter = Math.sin(t * 2.2 + seed[i] * 30) * 0.02 * (1 - done);
        pos[i * 3] = noise[i * 3] + (home[i * 3] - noise[i * 3]) * done + jitter;
        pos[i * 3 + 1] = noise[i * 3 + 1] + (home[i * 3 + 1] - noise[i * 3 + 1]) * done + jitter;
        const base = seed[i] > 0.66 ? white : seed[i] > 0.33 ? plum : dim;
        const c = base.clone().lerp(mint, done);
        col.set([c.r, c.g, c.b], i * 3);
        size[i] = (7 + seed[i] * 9) * (1 - done) + 9 * done;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.size.needsUpdate = true;
      streams.forEach((s) => {
        const ry = -gridH / 2 + (s.r / (ROWS - 1)) * gridH;
        s.m.opacity = (ry < barY ? 0.55 : 0.06) * (1 - relax);
      });
      pulses.forEach((p) => {
        const ry = -gridH / 2 + (p.s.r / (ROWS - 1)) * gridH;
        const on = ry < barY && relax < 1;
        p.m.visible = on;
        if (on) { p.m.position.copy(p.s.curve.getPoint((t * 0.55 + p.off) % 1)); }
      });
      const glow = 0.6 + 0.4 * Math.min(1, sweep * 1.4) * (1 - relax);
      coreHalo.scale.setScalar(0.7 + glow * 0.6 + Math.sin(t * 4) * 0.04);
    }

    let raf = 0; let visible = true; const t0 = performance.now();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.02 });
    io.observe(el);
    const loop = () => { raf = requestAnimationFrame(loop); if (!visible || document.hidden) return; pose((performance.now() - t0) / 1000); renderer.render(scene, camera); };
    const still = () => { cancelAnimationFrame(raf); pose(PERIOD * 0.7); renderer.render(scene, camera); };
    const onReduce = () => (reduce.matches ? still() : loop());
    if (reduce.matches) still(); else loop();
    reduce.addEventListener?.('change', onReduce);

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      reduce.removeEventListener?.('change', onReduce);
      scene.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} style={{ position: 'absolute', inset: 0 }} />;
}
