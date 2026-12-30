// Ingredients, modelled in code: the oat storm, per-flavour garnish, and the "Feed O" pantry.
import * as THREE from 'three';
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, ...o });
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const M = (g, m) => new THREE.Mesh(g, m);
const jitter = (g, k, f = 3) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + k * (Math.sin(x * f * 7 + y * f * 5) * Math.cos(z * f * 6 + x * f * 3)); p.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); return g; };

export function oatGeometry() {
  const g = new THREE.SphereGeometry(1, 18, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const crease = Math.exp(-Math.pow(x / 0.16, 2)) * 0.5;
    p.setXYZ(i, x * 0.72 * (1 + 0.1 * Math.sin(z * 5)), y * (0.2 - crease * 0.12) + 0.12 * x * x + Math.sin(z * 3) * 0.04, z * (1 + 0.05 * Math.sin(x * 9)));
  }
  g.computeVertexNormals(); return g;
}

export function createOats(n) {
  const mesh = new THREE.InstancedMesh(oatGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.82 }), n);
  mesh.frustumCulled = false; const c = new THREE.Color(), pal = ['#f3dcae', '#e8c88f', '#f8e8c8', '#ddb579', '#efd3a0'];
  const d = Array.from({ length: n }, (_, i) => {
    mesh.setColorAt(i, c.set(pal[i % pal.length]));
    return { x: rnd(-1, 1), y: rnd(), z: rnd(-1, 1), r: rnd(0.7, 1.35), v: rnd(0.6, 1.4), a: rnd(6.28), rx: rnd(6), ry: rnd(6), sp: rnd(-1.6, 1.6), ring: Math.pow(rnd(), 0.6) };
  });
  const o = new THREE.Object3D();
  // amount: share visible · rain: fall speed · orbit: 0 rain → 1 swirl round the pack · suck: 0 → 1 into (sx,sy)
  const s = { amount: 0, orbit: 0, size: 1, suck: 0, sx: 0, sy: 0, cx: 0, cy: 0, spin: 1, near: 0, hole: 0 };
  let fall = 0;
  function update(dt, t, vw, vh, vel) {
    mesh.visible = s.amount > 0.004; if (!mesh.visible) return;
    fall += dt * (0.55 + Math.min(4, Math.abs(vel) * 0.004)) * (vel < -40 ? -1 : 1);
    for (let i = 0; i < n; i++) {
      const q = d[i], show = THREE.MathUtils.clamp((s.amount * n - i) / (n * 0.06), 0, 1);
      if (!show) { o.scale.setScalar(0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); continue; }
      const H = vh * 1.5; let y = (((q.y - fall * 0.16 * q.v) % 1) + 1) % 1; y = (y - 0.5) * H;
      const z = q.z * 3.2 + s.near * 2; let x = q.x * vw * 0.62 + Math.sin(t * 0.6 + q.a) * 0.22;
      const an = q.a + t * 0.42 * q.v * s.spin, R = 1.5 + q.ring * 1.15;
      const ox = s.cx + Math.cos(an) * R, oy = s.cy + (q.y - 0.5) * 4.4 + Math.sin(an * 2 + q.a) * 0.15, oz = Math.sin(an) * R;
      let X = x + (ox - x) * s.orbit, Y = y + (oy - y) * s.orbit, Z = z + (oz - z) * s.orbit, k = 1;
      if (s.suck) { const e = THREE.MathUtils.smoothstep(s.suck * 1.6 - q.y * 0.6, 0, 1); X += (s.sx - X) * e; Y += (s.sy - Y) * e; Z += (0.6 - Z) * e; k = 1 - e; }
      // hole: keep the middle clear so type stays readable
      if (s.hole) { const f = 12 / (12 - Z), e = Math.hypot((X * f) / (vw * 0.5), (Y * f) / (vh * 0.31)); k *= 1 - s.hole * (1 - THREE.MathUtils.smoothstep(e, 0.86, 1.12)); }
      o.position.set(X, Y, Z); o.rotation.set(q.rx + t * q.sp, q.ry + t * q.sp * 0.6, 0); o.scale.setScalar(0.135 * q.r * s.size * show * k); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, state: s, update };
}

/* ---------- single ingredients ---------- */
export function appleSlice() {
  const g = new THREE.Group(), ph = 0.95, R = 0.42;
  const skin = M(new THREE.SphereGeometry(R, 28, 24, 0, ph), std('#c3161c', { roughness: 0.28, clearcoat: 0.7 })); g.add(skin);
  const flesh = std('#fbeec7', { roughness: 0.7, side: THREE.DoubleSide }), half = new THREE.CircleGeometry(R * 0.985, 28, -Math.PI / 2, Math.PI);
  const seed = std('#4a2412', { roughness: 0.3 });
  [0, ph].forEach((a, i) => { const f = M(half, flesh); f.rotation.y = Math.PI - a + (0); f.rotation.y = -a + Math.PI; const h = new THREE.Group(); h.add(f);
    const c = M(new THREE.SphereGeometry(0.055, 14, 10), seed); c.scale.set(0.5, 1, 0.4); c.position.set(-Math.cos(a) * 0.13, 0.02, Math.sin(a) * 0.13); h.add(c); g.add(h); });
  g.children[0].geometry.computeVertexNormals(); const w = new THREE.Group(); g.position.set(0.24, 0, -0.12); w.add(g); return w;
}
export function cinnamon() {
  const L = 1.05, S = 60, pos = [], idx = [];
  for (let k = 0; k < 2; k++) for (let i = 0; i <= S; i++) { const s = i / S, a = (s - 0.5) * 11.5, r = 0.028 + 0.1 * Math.abs(s - 0.5) * 2; const sx = s < 0.5 ? -0.075 : 0.075; for (const y of [-L / 2, L / 2]) pos.push(sx + Math.cos(a) * (r + k * 0.012) * (s < 0.5 ? 1 : -1), y + Math.sin(a * 3) * 0.012, Math.sin(a) * (r + k * 0.012)); }
  const row = (S + 1) * 2; for (let k = 0; k < 2; k++) for (let i = 0; i < S; i++) { const a = k * row + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return M(g, std('#a4551f', { roughness: 0.78, side: THREE.DoubleSide }));
}
let banTex;
export function banana() {
  if (!banTex) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const gr = x.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#f6dc8d'); gr.addColorStop(0.42, '#fff0bd'); gr.addColorStop(0.85, '#fdeab0'); gr.addColorStop(1, '#f3d27a'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; x.strokeStyle = 'rgba(214,160,60,.55)'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 56, 128 + Math.sin(a) * 56); x.stroke(); for (let j = 0; j < 7; j++) { x.fillStyle = 'rgba(92,52,20,.85)'; x.beginPath(); x.ellipse(128 + Math.cos(a + 0.5 + rnd(-0.35, 0.35)) * rnd(14, 44), 128 + Math.sin(a + 0.5 + rnd(-0.35, 0.35)) * rnd(14, 44), 3.4, 5.4, a, 0, 7); x.fill(); } }
    banTex = new THREE.CanvasTexture(c); banTex.colorSpace = THREE.SRGBColorSpace; }
  const cap = std('#ffffff', { map: banTex, roughness: 0.45, clearcoat: 0.3 });
  const g = new THREE.CylinderGeometry(0.33, 0.33, 0.12, 40, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.035 * Math.cos(a * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  return M(g, [std('#f7dd92', { roughness: 0.5 }), cap, cap]);
}
export function choco() { const g = jitter(new THREE.DodecahedronGeometry(0.3, 0), 0); const p = g.attributes.position, m = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); m[k] ??= [rnd(0.7, 1.25), rnd(0.45, 0.85), rnd(0.7, 1.25)]; p.setXYZ(i, p.getX(i) * m[k][0], p.getY(i) * m[k][1], p.getZ(i) * m[k][2]); } g.computeVertexNormals(); return M(g, std('#3b1d10', { roughness: 0.34, clearcoat: 0.35, flatShading: true })); }
export function hazelnut() { const pts = [[0, -0.25], [0.1, -0.24], [0.2, -0.17], [0.255, -0.05], [0.25, 0.07], [0.19, 0.18], [0.09, 0.26], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)); const g = new THREE.Group(); g.add(M(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(24), 32), std('#a65a22', { roughness: 0.4, clearcoat: 0.4 }))); const b = M(new THREE.SphereGeometry(0.2, 24, 12), std('#dcb380', { roughness: 0.9 })); b.scale.set(1, 0.42, 1); b.position.y = -0.18; g.add(b); return g; }
export function peanut() { const pts = [[0, -0.42], [0.12, -0.39], [0.2, -0.27], [0.19, -0.12], [0.135, 0], [0.18, 0.13], [0.19, 0.26], [0.11, 0.37], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)); return M(jitter(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(40), 36), 0.05, 5), std('#dba55f', { roughness: 0.85 })); }
export function oatFlake() { const m = M(oatGeometry(), std('#efd2a0', { roughness: 0.8 })); m.scale.setScalar(0.3); const g = new THREE.Group(); g.add(m); return g; }
function pile(geo, colors, n, r, size, flat = 0.4) { const g = new THREE.Group(); const im = new THREE.InstancedMesh(geo, std('#ffffff', { roughness: 0.4, clearcoat: 0.3 }), n), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt(i / n) * r, h = (1 - q / r) * r * flat; o.position.set(Math.cos(a) * q, h * rnd(0.6, 1.1) - 0.12, Math.sin(a) * q); o.rotation.set(rnd(3), rnd(6), rnd(3)); o.scale.setScalar(size * rnd(0.8, 1.2)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(colors[i % colors.length])); } g.add(im); return g; }
const seedGeo = (a, b, c) => { const g = new THREE.SphereGeometry(1, 16, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 - 0.42 * Math.max(0, y); p.setXYZ(i, p.getX(i) * a * k, y * b, p.getZ(i) * c * k); } g.computeVertexNormals(); return g; };
export const chia = () => pile(seedGeo(0.7, 1, 0.6), ['#3a322d', '#6b6058', '#1f1a17', '#8b8078'], 150, 0.42, 0.045, 0.6);
export const flax = () => pile(seedGeo(0.55, 1, 0.24), ['#9c5a23', '#7d4218', '#b87333'], 110, 0.42, 0.075, 0.55);
export const sunflower = () => pile(seedGeo(0.5, 1, 0.32), ['#e9dcc0', '#d8c8a6', '#f2e8d2'], 34, 0.4, 0.15, 0.6);
export const buckwheat = () => pile(new THREE.TetrahedronGeometry(1, 1), ['#c9a271', '#a97e4e', '#ddbf92'], 60, 0.4, 0.085, 0.6);
export const powder = (c1, c2) => { const g = new THREE.Group(); const q = jitter(new THREE.SphereGeometry(0.42, 48, 32, 0, 6.29, 0, 1.6), 0.05, 6); const m = M(q, std(c1, { roughness: 1 })); m.scale.y = 0.72; m.position.y = -0.14; g.add(m); g.add(pile(new THREE.IcosahedronGeometry(1, 0), [c1, c2], 60, 0.54, 0.028, 0.02)); return g; };
export const date = () => { const g = new THREE.SphereGeometry(1, 40, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.05 * Math.sin(a * 9 + p.getY(i) * 2.4) + 0.02 * Math.sin(a * 21); p.setXYZ(i, p.getX(i) * 0.2 * k, p.getY(i) * 0.4, p.getZ(i) * 0.2 * k); } g.computeVertexNormals(); return M(g, std('#5d2a12', { roughness: 0.32, clearcoat: 0.6 })); };
export const mulberry = () => { const g = new THREE.Group(), s = new THREE.SphereGeometry(0.082, 14, 10), m = std('#efe6cf', { roughness: 0.5 }); for (let r = 0; r < 7; r++) { const y = (r - 3) * 0.105, R = 0.17 * Math.sqrt(Math.max(0.05, 1 - Math.pow((r - 3) / 3.7, 2))); for (let k = 0; k < 7; k++) { const b = M(s, m); const a = k * 0.8976 + r * 0.45; b.position.set(Math.cos(a) * R, y, Math.sin(a) * R); g.add(b); } } return g; };
export const nutButter = (c) => { const g = new THREE.Group(); const pts = []; for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * 17; pts.push(V(Math.cos(a) * 0.34 * (1 - t * 0.86), t * 0.34 - 0.18, Math.sin(a) * 0.34 * (1 - t * 0.86))); } g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.105, 14), std(c, { roughness: 0.3, clearcoat: 0.6 }))); return g; };
export const sugar = () => { const g = new THREE.Group(), m = std('#ffffff', { roughness: 0.85 }), b = jitter(new THREE.BoxGeometry(0.36, 0.36, 0.36, 10, 10, 10), 0.012, 9); [[-0.2, -0.15, 0, 0.1], [0.21, -0.15, 0.08, -0.35], [0.01, 0.21, 0.02, 0.5]].forEach(([x, y, z, r]) => { const c = M(b, m); c.position.set(x, y, z); c.rotation.y = r; g.add(c); }); return g; };
export const flask = () => { const g = new THREE.Group(), glass = std('#dff6ff', { transparent: true, opacity: 0.42, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide }); const L = (a) => new THREE.LatheGeometry(a.map(([x, y]) => new THREE.Vector2(x, y)), 36); g.add(M(L([[0, -0.36], [0.34, -0.36], [0.38, -0.3], [0.1, 0.12], [0.1, 0.4], [0.14, 0.42]]), glass)); g.add(M(L([[0, -0.33], [0.32, -0.33], [0.345, -0.29], [0.19, -0.04], [0, -0.04]]), std('#46e35c', { roughness: 0.2, emissive: '#1d9c33', emissiveIntensity: 0.5 }))); [[0.05, 0.03], [-0.06, 0.12], [0.02, 0.24]].forEach(([x, y]) => { const b = M(new THREE.SphereGeometry(0.035, 12, 10), std('#7dff8f', { emissive: '#1d9c33', emissiveIntensity: 0.6 })); b.position.set(x, y, 0); g.add(b); }); return g; };

export const PANTRY = {
  oats: () => { const g = new THREE.Group(); [[0, 0, 0, 0.5, 0.2], [-0.22, -0.16, 0.1, 1.2, 1.4], [0.24, -0.14, 0.08, 0.9, 2.6], [0.02, 0.26, -0.1, 0.3, 0.9]].forEach(([x, y, z, a, b]) => { const f = oatFlake(); f.position.set(x, y, z); f.rotation.set(a, b, a); g.add(f); }); return g; },
  apple: appleSlice, cinnamon: () => powder('#a4551f', '#7d3b10'), date, flax, sunflower, chia, hazelnut, cocoa: () => powder('#4a2414', '#2e140a'), buckwheat, banana, peanut: () => nutButter('#c98436'), mulberry, sugar, flask,
};

export function garnish(kind) {
  const set = { apple: [appleSlice, cinnamon, appleSlice, cinnamon, appleSlice, oatFlake, cinnamon, appleSlice], choco: [choco, hazelnut, choco, choco, hazelnut, choco, hazelnut, choco], banana: [banana, peanut, banana, banana, peanut, banana, oatFlake, banana] }[kind];
  const g = new THREE.Group(); g.k = 0; g.visible = false;
  g.items = set.map((f, i) => { const m = f(), w = new THREE.Group(); w.add(m); const a = (i % 2 ? Math.PI : 0) + (((i >> 1) + 0.5) / Math.ceil(set.length / 2) - 0.5) * 1.5; w.u = { a, r: 1.95 + (i % 3) * 0.34, y: ((i * 0.618) % 1 - 0.5) * 3.5, s: 0.78 + ((i * 0.37) % 1) * 0.5, sp: rnd(-0.6, 0.6), rx: rnd(6), rz: rnd(6) }; g.add(w); return w; });
  g.update = (t, vel = 0) => { g.visible = g.k > 0.002; if (!g.visible) return; g.items.forEach((w, i) => { const u = w.u, a = u.a + Math.sin(t * 0.32 + i * 1.3) * 0.26 + vel; const k = THREE.MathUtils.clamp(g.k * 1.7 - (i / set.length) * 0.7, 0, 1), e = 1 - Math.pow(1 - k, 3); w.position.set(Math.cos(a) * u.r * (0.4 + 0.6 * e), u.y + Math.sin(t * 0.9 + i) * 0.1, Math.sin(a) * u.r * 0.85); w.rotation.set(u.rx + t * u.sp, t * u.sp, u.rz); w.scale.setScalar(u.s * e + 1e-4); }); };
  return g;
}
