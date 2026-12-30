// The 3D stage: one renderer, one camera, one flat state object.
// The scroll director writes `W.target`; the loop eases `W.now` towards it.
import * as THREE from 'three';
import { RoomEnvironment } from '../lib/RoomEnvironment.js';
import { createMascot, POSES } from './mascot.js';
import { pouchGeometry, createPouch } from './pouch.js';
import { createOats, garnish, PANTRY } from './props.js';

export const PACKS = {
  apple: { dark: '#00573b', light: '#45a99c' }, choco: { dark: '#a93f17', light: '#e98d3b' }, banana: { dark: '#f29a0c', light: '#fbc62a' },
  blueberry: { dark: '#5b2c86', light: '#e9d3a4' }, pistachio: { dark: '#5fae32', light: '#e9d3a4' }, toffee: { dark: '#e2661c', light: '#e9d3a4' },
};
const OATS = ['apple', 'choco', 'banana'], CLU = ['blueberry', 'pistachio', 'toffee'];
const CAM = 12, FOV = 30, VH = 2 * CAM * Math.tan((FOV * Math.PI) / 360);

export async function createWorld(canvas, onProgress) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.04, 80);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.52;
  const key = new THREE.DirectionalLight('#fff1dd', 2.35); key.position.set(-3, 5, 7); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffc48f', 2.1); rim.position.set(5, 2.5, -4); scene.add(rim);

  const man = new THREE.LoadingManager(); let total = 6, done = 0; const tick = () => onProgress?.(++done / total);
  const TL = new THREE.TextureLoader(man);
  const tex = Object.fromEntries(await Promise.all(Object.keys(PACKS).map(async (n) => { const t = await TL.loadAsync(`assets/packs/${n}.webp`); tick(); return [n, t]; })));

  const geoA = pouchGeometry(), geoB = pouchGeometry({ w: 2.0, h: 2.72, taper: 0.965, depth: 0.27, sag: 0.018 });
  const mk = (n, g) => { const p = createPouch(tex[n], PACKS[n], g); p.visible = false; scene.add(p); return p; };
  const oatsPacks = OATS.map((n) => mk(n, geoA)), cluPacks = CLU.map((n) => mk(n, geoB));
  const garn = OATS.map((n) => { const g = garnish(n); scene.add(g); return g; });
  const storm = createOats(small ? 130 : 260); scene.add(storm.mesh);
  const O = createMascot(!small); scene.add(O.root);

  // soft contact shadows
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d'), gr = sx.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(40,12,0,.62)'); gr.addColorStop(0.5, 'rgba(40,12,0,.25)'); gr.addColorStop(1, 'rgba(40,12,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
  const st = new THREE.CanvasTexture(sc), shadow = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = -1; scene.add(m); return m; };
  const oSh = shadow(), pSh = [...oatsPacks, ...cluPacks].map(shadow);

  // state: positions are fractions of the half-viewport, so every key is resolution independent
  const base = () => ({ ox: 0, oy: 0, os: 0, ory: 0, orx: 0, cx: 0, cy: 0, cz: CAM, oa: 0, oh: 0, oo: 0, on: 0, oz: 1, g0: 0, g1: 0, g2: 0, cs: 0, cxx: 0, cyy: 0,
    ...Object.fromEntries([0, 1, 2].flatMap((i) => [[`p${i}x`, 0], [`p${i}y`, -2], [`p${i}s`, 0], [`p${i}rx`, 0], [`p${i}ry`, 0], [`p${i}rz`, 0]])) });
  const W = { now: base(), target: base(), base, vw: 10, vh: VH, ptr: { x: 0, y: 0 }, vel: 0, grow: 1, clu: 0, drag: 0, dragV: 0, prize: { i: 0, k: 0 }, active: true, O, storm, POSES, oatsPacks, cluPacks, camera, renderer, small };
  W.snap = () => Object.assign(W.now, W.target);

  W.resize = () => {
    const w = innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 800 ? 1.75 : 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); W.vw = VH * camera.aspect; W.pw = w; W.ph = h;
  };
  // pixel box → stage fractions, sized so O's 3.7-unit height fills the box
  W.fromBox = (r) => ({ ox: ((r.left + r.width / 2) / W.pw) * 2 - 1, oy: 1 - ((r.top + r.height * 0.398) / W.ph) * 2, os: ((r.height / W.ph) * VH) / 3.72 });
  const v3 = new THREE.Vector3();
  W.mouthPx = () => { O.mouthWorld(v3).project(camera); return { x: (v3.x + 1) / 2 * W.pw, y: (1 - v3.y) / 2 * W.ph }; };
  W.hitO = (x, y) => { const s = W.now.os; if (s < 0.1 || !O.root.visible) return false; const px = W.ph / VH; const cx = (W.now.ox + 1) / 2 * W.pw, cy = (1 - W.now.oy) / 2 * W.ph; return Math.abs(x - cx) < 1.15 * s * px && Math.abs(y - cy) < 1.35 * s * px; };

  let last = performance.now(), T = 0;
  W.frame = (nowMs) => {
    const dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs; T += dt; W.time = T;
    const k = 1 - Math.exp(-dt * 8.5), n = W.now, g = W.target; for (const q in n) n[q] += (g[q] - n[q]) * k;
    if (!W.active) return;
    const hw = W.vw / 2, hh = VH / 2;
    camera.position.set(n.cx * hw, n.cy * hh, n.cz);
    const P = O.pose; P.x = n.ox * hw; P.y = n.oy * hh; P.s = n.os * W.grow; O.root.visible = n.os > 0.01;
    P.y += (W.grow - 1) * n.os * 2.24;
    if (O.root.visible) { const pry = P.ry, prx = P.rx; P.ry += n.ory; P.rx += n.orx; O.update(dt, T, W.ptr); P.ry = pry; P.rx = prx; }
    oSh.visible = O.root.visible; const gy = P.y + O.GROUND * P.s; oSh.position.set(P.x, gy + 0.02, -0.4); oSh.scale.set(2.7 * P.s * (1 - P.hop * 0.25), 0.42 * P.s, 1); oSh.material.opacity = 0.75 * (1 - Math.min(0.8, P.hop * 0.7));

    W.dragV += (0 - W.drag) * (W.dragging ? 0 : 26) * dt; W.dragV *= Math.exp(-dt * 4.2); W.drag += W.dragV * dt;
    oatsPacks.forEach((p, i) => {
      let s = n[`p${i}s`], x = n[`p${i}x`] * hw, y = n[`p${i}y`] * hh, rx = n[`p${i}rx`], ry = n[`p${i}ry`], rz = n[`p${i}rz`], z = 0;
      const lead = s > 0.6 && Math.abs(n[`p${i}x`]) < 0.2; if (lead) { ry += W.drag + W.ptr.x * 0.16; rx += -W.ptr.y * 0.07; }
      if (W.prize.k > 0.002 && W.prize.i === i) { const e = W.prize.k, q = n.os * 0.86; s = q * e; x = P.x + W.prize.dx * n.os * e; y = P.y - 0.55 * n.os + Math.sin(T * 1.6) * 0.05; z = 0.9; ry = (1 - e) * -6 + W.prize.dx * -0.12; rz = -0.09 * Math.sign(W.prize.dx || 1); rx = 0; }
      p.visible = s > 0.01; if (p.visible) { p.position.set(x, y + Math.sin(T * 1.15 + i * 1.7) * 0.055, z); p.rotation.set(rx, ry, rz + Math.sin(T * 0.8 + i) * 0.012); p.scale.setScalar(s); }
      const sh = pSh[i]; sh.visible = p.visible; if (p.visible) { sh.position.set(x, y - 1.68 * s, z - 0.5); sh.scale.set(2.5 * s, 0.3 * s, 1); sh.material.opacity = 0.62; }
    });
    cluPacks.forEach((p, i) => {
      p.t ??= { x: 0, y: 0, z: 0, s: 0, ry: 0, rz: 0 }; let r = i - W.clu; if (r > 1) r -= 3; if (r < -1) r += 3; const on = r === 0, c = p.t, j = 1 - Math.exp(-dt * 6);
      const D = W.dir || 1, sp = W.vw < 5 ? 0.78 : 1.45;
      c.x += (r * D * sp - c.x) * j; c.y += ((on ? 0 : 0.28) - c.y) * j; c.z += ((on ? 0.8 : -1.3) - c.z) * j; c.ry += ((on ? 0 : -r * D * 0.42) - c.ry) * j; c.rz += ((on ? 0 : -r * D * 0.1) - c.rz) * j; c.s += ((on ? 1 : 0.8) - c.s) * j;
      const s = n.cs * c.s; p.visible = s > 0.01; const x = n.cxx * hw + c.x * n.cs, y = n.cyy * hh + c.y * n.cs;
      if (p.visible) { p.position.set(x, y + Math.sin(T * 1.2 + i * 2) * 0.045, c.z); p.rotation.set(on ? -W.ptr.y * 0.07 : 0, c.ry + (on ? W.drag + W.ptr.x * 0.16 : 0), c.rz); p.scale.setScalar(s); }
      const sh = pSh[i + 3]; sh.visible = p.visible; if (p.visible) { sh.position.set(x, y - 1.55 * s, c.z - 0.5); sh.scale.set(2.8 * s, 0.32 * s, 1); sh.material.opacity = 0.6; }
    });
    garn.forEach((q, i) => { q.k = n[`g${i}`]; const fit = Math.min(1, Math.max(0.7, W.vw / 7.4)); q.position.set(n[`p${i}x`] * hw, n[`p${i}y`] * hh, -0.2); q.scale.set(fit * 0.94, 1, 1); q.update(T, W.drag * 0.35); if (q.visible) q.items.forEach((w) => w.scale.x = w.scale.y); });
    const s = storm.state; s.amount = n.oa; s.hole = n.oh; s.orbit = n.oo; s.near = n.on; s.size = n.oz; s.cx = 0; storm.update(dt, T, W.vw, VH, W.vel);
    renderer.render(scene, camera);
  };

  // thumbnails of every ingredient, rendered once from the same models
  W.thumbs = () => {
    const S = 220, out = {}, sc2 = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20); cam.position.set(0, 0.9, 3.05); cam.lookAt(0, 0, 0);
    sc2.environment = scene.environment; sc2.environmentIntensity = 0.6; const l = key.clone(); sc2.add(l);
    renderer.setPixelRatio(1); renderer.setSize(S, S, false);
    for (const [n, f] of Object.entries(PANTRY)) { const o = f(), w = new THREE.Group(); w.add(o); w.rotation.set(0.12, 0.35, ['date', 'hazelnut', 'mulberry'].includes(n) ? 0.5 : 0); if (n === 'banana') w.rotation.set(0.75, 0.3, 0.2); if (n === 'apple') w.rotation.set(0.1, 2.2, 0.35); sc2.add(w); renderer.render(sc2, cam); out[n] = canvas.toDataURL('image/png'); sc2.remove(w); w.traverse((m) => m.geometry?.dispose()); }
    W.resize(); return out;
  };
  W.resize(); renderer.compile(scene, camera);
  return W;
}
