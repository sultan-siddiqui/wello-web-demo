// Stand-up pouch built from the real front artwork. Texture space is the pack's own trapezoid,
// so the outline tapers, rounds its corners and bellies out like the real bag.
import * as THREE from 'three';

function backTexture(a, b) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 904; const x = c.getContext('2d');
  x.fillStyle = '#f3efe8'; x.fillRect(0, 0, 512, 904);
  x.fillStyle = a; x.beginPath(); x.moveTo(0, 430); x.quadraticCurveTo(256, 590, 512, 430); x.lineTo(512, 904); x.lineTo(0, 904); x.fill();
  x.fillStyle = b; x.beginPath(); x.ellipse(256, 660, 190, 230, 0, 0, 7); x.fill();
  x.fillStyle = a; x.beginPath(); x.ellipse(256, 660, 58, 138, 0, 0, 7); x.fill();
  for (let i = 0; i < 320; i++) { x.fillStyle = `rgba(60,45,35,${Math.random() * 0.32})`; x.fillRect(Math.random() * 512, Math.random() * 430, 1 + Math.random() * 4, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function pouchGeometry({ w = 1.7, h = 3.0, taper = 0.88, depth = 0.34, sag = 0.022, gusset = 0.75, nx = 44, ny = 72 } = {}) {
  const pos = [], uv = [], idx = [], groups = [];
  const row = nx + 1;
  const side = (sgn) => {
    const base = pos.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny, c = u * 2 - 1;
      // rounded corners
      let half = 1; const rt = 0.045, rb = 0.05;
      if (v < rt * 0.56) { const k = 1 - v / (rt * 0.56); half = 1 - rt * (1 - Math.sqrt(1 - k * k)); }
      if (v > 1 - rb * 0.56) { const k = 1 - (1 - v) / (rb * 0.56); half = 1 - rb * (1 - Math.sqrt(Math.max(0, 1 - k * k))); }
      const cc = c * half, wd = w * (1 + (taper - 1) * v) / 2;
      const y = h / 2 - v * h * (1 - sag * cc * cc * THREE.MathUtils.smoothstep(v, 0.7, 1));
      // belly profile: sealed flat top, fullest low down, open gusset at the foot
      const a = THREE.MathUtils.smoothstep(v, 0.13, 0.62), foot = 1 - (1 - gusset) * THREE.MathUtils.smoothstep(v, 0.8, 1);
      const cross = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(cc), 2.6)), 0.75);
      const z = sgn * (0.008 + depth * a * foot * cross);
      pos.push(cc * wd, y, z); uv.push(sgn > 0 ? (cc + 1) / 2 : 1 - (cc + 1) / 2, 1 - v);
    }
    const s = idx.length;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = base + j * row + i, b = a + 1, c = a + row, d = c + 1;
      sgn > 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
    }
    groups.push([s, idx.length - s]);
  };
  side(1); side(-1);
  // close the foot
  const base = pos.length / 3, f = ny * row, bk = row * (ny + 1) + ny * row, s = idx.length;
  for (let i = 0; i <= nx; i++) for (const o of [f + i, bk + i]) { pos.push(pos[o * 3], pos[o * 3 + 1], pos[o * 3 + 2]); uv.push(0.5, 0.5); }
  for (let i = 0; i < nx; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  groups.push([s, idx.length - s]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  groups.forEach(([a, n], i) => g.addGroup(a, n, i)); g.computeVertexNormals(); return g;
}

export function createPouch(tex, { dark, light, ...dims }, geo) {
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const base = { roughness: 0.66, clearcoat: 0.1, clearcoatRoughness: 0.5, specularIntensity: 0.4, envMapIntensity: 0.75 };
  const mats = [
    new THREE.MeshPhysicalMaterial({ map: tex, color: '#dcd8d2', ...base }),
    new THREE.MeshPhysicalMaterial({ map: backTexture(dark, light), color: '#dcd8d2', ...base }),
    new THREE.MeshStandardMaterial({ color: dark, roughness: 0.6 }),
  ];
  const g = new THREE.Group(), m = new THREE.Mesh(geo, mats); g.add(m); g.mesh = m; return g;
}
