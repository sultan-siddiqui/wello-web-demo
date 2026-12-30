// O, the extra letter in Wello, as a rigged real-time character.
// Everything is driven by the flat `pose` object, so GSAP can tween any part of it.
import * as THREE from 'three';

const ORANGE = new THREE.Color('#f0760a');
const INK = new THREE.Color('#17120f');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const SHAPE_GLSL = /* glsl */ `
  uniform float uMouthW; uniform float uMouthH; uniform float uMouthY;
  float mouthDist(vec2 q){
    vec2 m = vec2(q.x / uMouthW, (q.y - uMouthY) / uMouthH);
    // slightly egg-shaped slot, wider at the bottom like the logo's O
    m.x *= 1.0 + 0.16 * m.y;
    return length(m);
  }
  vec3 oShape(vec3 p){
    vec3 v = p * vec3(1.02, 1.24, 0.80);
    v.x *= 1.0 - 0.075 * p.y - 0.03 * p.y * p.y;
    v.z *= 1.0 - 0.05 * p.y;
    float front = smoothstep(0.0, 0.35, p.z);
    float d = mouthDist(v.xy);
    float inset = 1.0 - smoothstep(0.70, 1.12, d);
    float rim = exp(-pow((d - 1.26) / 0.20, 2.0));
    v.z += front * (rim * 0.016 - inset * 0.24);
    return v;
  }`;

function bodyMaterial(uniforms) {
  const m = new THREE.MeshPhysicalMaterial({
    color: ORANGE, roughness: 0.52, clearcoat: 0.12, clearcoatRoughness: 0.45,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vShape;\n${SHAPE_GLSL}`)
      .replace('#include <beginnormal_vertex>', /* glsl */ `
        vec3 oP = normalize(position);
        vec3 oUp = abs(oP.y) > 0.98 ? vec3(1.,0.,0.) : vec3(0.,1.,0.);
        vec3 oT = normalize(cross(oUp, oP)); vec3 oB = cross(oP, oT);
        float oE = 0.012;
        vec3 o0 = oShape(oP);
        vec3 oA = oShape(normalize(oP + oT * oE)) - oShape(normalize(oP - oT * oE));
        vec3 oC = oShape(normalize(oP + oB * oE)) - oShape(normalize(oP - oB * oE));
        vec3 objectNormal = normalize(cross(oA, oC));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = o0; vShape = vec3(o0.xy, oP.z);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vShape;\n${SHAPE_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float oD = mouthDist(vShape.xy);
        float oW = fwidth(oD) * 1.2;
        float oIn = (1.0 - smoothstep(0.93 - oW, 0.93 + oW, oD)) * step(0.0, vShape.z);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0022, 0.0018, 0.0016), oIn);
        // soft contact shade around the lip
        diffuseColor.rgb *= 1.0 - 0.28 * (1.0 - oIn) * step(0.0, vShape.z) * (1.0 - smoothstep(0.93, 1.16, oD));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.72, oIn);')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n')
      .replace('vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;',
        'vec3 totalSpecular = (reflectedLight.directSpecular + reflectedLight.indirectSpecular) * (1.0 - 0.9 * oIn);');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= 1.0 - 0.97 * oIn;\n#include <opaque_fragment>');
  };
  return m;
}

// Bendy tube limb, rebuilt every frame from three points.
class Limb {
  constructor(r0, r1, mat, seg = 20, rad = 14) {
    Object.assign(this, { r0, r1, seg, rad });
    const n = (seg + 1) * (rad + 1), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const idx = [];
    for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) {
      const a = i * (rad + 1) + j, b = a + rad + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.end = V(); this.dir = V(0, -1, 0);
    this._ = [V(), V(), V(), V(), V(), V()];
  }
  update(a, m, b) {
    const [p, t, n, bn, prev, ref] = this._;
    const pos = this.mesh.geometry.attributes.position, nor = this.mesh.geometry.attributes.normal;
    ref.set(0, 0, 1);
    let k = 0;
    for (let i = 0; i <= this.seg; i++) {
      const s = i / this.seg, q = 1 - s;
      p.set(0, 0, 0).addScaledVector(a, q * q).addScaledVector(m, 2 * q * s).addScaledVector(b, s * s);
      t.set(0, 0, 0).addScaledVector(a, -2 * q).addScaledVector(m, 2 * (q - s)).addScaledVector(b, 2 * s).normalize();
      n.crossVectors(ref, t); if (n.lengthSq() < 1e-4) n.set(1, 0, 0); n.normalize();
      bn.crossVectors(t, n); ref.copy(bn);
      const r = this.r0 + (this.r1 - this.r0) * s;
      for (let j = 0; j <= this.rad; j++) {
        const th = (j / this.rad) * Math.PI * 2, c = Math.cos(th), d = Math.sin(th);
        const nx = n.x * c + bn.x * d, ny = n.y * c + bn.y * d, nz = n.z * c + bn.z * d;
        pos.setXYZ(k, p.x + nx * r, p.y + ny * r, p.z + nz * r); nor.setXYZ(k, nx, ny, nz); k++;
      }
    }
    this.dir.copy(t); this.end.copy(b); pos.needsUpdate = nor.needsUpdate = true;
  }
}

function makeHand(mat, side) {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mat);
  palm.scale.set(0.165, 0.18, 0.115); palm.position.y = 0.15; g.add(palm);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.042, 14, 28), mat);
  cuff.rotation.x = Math.PI / 2; cuff.position.y = 0.0; g.add(cuff);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.08, 24), mat);
  wrist.position.y = 0.02; g.add(wrist);
  g.fingers = [];
  const cap = new THREE.CapsuleGeometry(0.046, 0.11, 6, 14); cap.translate(0, 0.075, 0);
  for (let i = 0; i < 4; i++) {
    const piv = new THREE.Group(); piv.position.set((i - 1.5) * 0.079, 0.255 - Math.abs(i - 1.4) * 0.022, 0);
    piv.rotation.z = -(i - 1.5) * 0.15; const f = new THREE.Mesh(cap, mat);
    f.scale.setScalar(i === 0 || i === 3 ? 0.9 : 1); piv.add(f); g.add(piv); g.fingers.push(piv);
  }
  const th = new THREE.Group(); th.position.set(-side * 0.13, 0.12, 0.03); th.rotation.z = side * 0.95;
  const tm = new THREE.Mesh(cap, mat); tm.scale.set(1.08, 0.95, 1.08); th.add(tm); g.add(th); g.thumb = th;
  g.curl = (c) => {
    g.fingers.forEach((f) => { f.rotation.x = c * 2.25; f.position.z = c * 0.05; });
    th.rotation.x = c * 0.7; th.rotation.z = side * (0.95 - c * 0.75);
  };
  return g;
}

function makeShoe(mat, dark, ink) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 48, 32), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const heel = THREE.MathUtils.smoothstep(-z, -0.25, 0.75);
    let yy = y * (0.17 + 0.085 * heel); if (y < 0) yy = Math.max(yy, -0.085);
    p.setXYZ(i, x * (0.205 - 0.03 * heel), yy + 0.02, z * 0.37 + 0.12);
  }
  geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, mat));
  const sg = new THREE.SphereGeometry(1, 40, 16), q = sg.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const y = THREE.MathUtils.clamp(q.getY(i) * 0.12, -0.038, 0.038);
    q.setXYZ(i, q.getX(i) * 0.216, y - 0.078, q.getZ(i) * 0.388 + 0.12);
  }
  sg.computeVertexNormals(); g.add(new THREE.Mesh(sg, dark));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.034, 12, 28), mat);
  collar.rotation.x = Math.PI / 2 - 0.18; collar.position.set(0, 0.225, -0.05); g.add(collar);
  for (let i = 0; i < 3; i++) {
    const c = new THREE.CatmullRomCurve3([V(-0.085, -0.028, 0), V(-0.05, 0.016, 0), V(0, 0.03, 0), V(0.05, 0.016, 0), V(0.085, -0.028, 0)]);
    const l = new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.0135, 8), ink);
    l.position.set(0, 0.205 - i * 0.018, 0.105 + i * 0.066); l.rotation.set(0.35, i % 2 ? 0.22 : -0.22, 0); g.add(l);
  }
  return g;
}

export const POSES = {
  idle: { lhx: -1.24, lhy: -0.72, lhz: 0.18, rhx: 1.24, rhy: -0.72, rhz: 0.18, lcurl: 0.35, rcurl: 0.35, lrot: 0, rrot: 0, lbend: 0.35, rbend: 0.35 },
  wave: { rhx: 1.52, rhy: 0.92, rhz: 0.3, rcurl: 0, rrot: 0, rbend: -0.55 },
  hips: { lhx: -0.98, lhy: -0.62, lhz: 0.42, rhx: 0.98, rhy: -0.62, rhz: 0.42, lcurl: 1, rcurl: 1, lbend: 0.95, rbend: 0.95 },
  cheer: { lhx: -1.36, lhy: 1.2, lhz: 0.2, rhx: 1.36, rhy: 1.2, rhz: 0.2, lcurl: 0, rcurl: 0, lbend: -0.45, rbend: -0.45 },
  think: { rhx: 0.36, rhy: -0.34, rhz: 0.98, rcurl: 1, rbend: 0.75, lhx: -0.98, lhy: -0.62, lhz: 0.42, lcurl: 1, lbend: 0.95 },
  ta: { lhx: -1.62, lhy: 0.12, lhz: 0.42, rhx: 1.62, rhy: 0.12, rhz: 0.42, lcurl: 0, rcurl: 0, lbend: 0.4, rbend: 0.4 },
  lift: { lhx: -0.98, lhy: 1.5, lhz: 0.5, rhx: 0.98, rhy: 1.5, rhz: 0.5, lcurl: 1, rcurl: 1, lbend: -0.55, rbend: -0.55 },
  nope: { lhx: -0.72, lhy: 0.0, lhz: 1.02, rhx: 0.72, rhy: 0.0, rhz: 1.02, lcurl: 0, rcurl: 0, lbend: 0.6, rbend: 0.6 },
};

export function createMascot(hi = true) {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const U = { uMouthW: { value: 0.215 }, uMouthH: { value: 0.68 }, uMouthY: { value: -0.16 } };
  const skin = new THREE.MeshPhysicalMaterial({ color: ORANGE, roughness: 0.52, clearcoat: 0.12, clearcoatRoughness: 0.45 });
  const skinDark = new THREE.MeshStandardMaterial({ color: '#d95f0c', roughness: 0.6 });
  const ink = new THREE.MeshPhysicalMaterial({ color: INK, roughness: 0.55, clearcoat: 0.15 });
  const white = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.16, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  const pupilM = new THREE.MeshPhysicalMaterial({ color: '#0b0908', roughness: 0.1, clearcoat: 1 });
  const glint = new THREE.MeshBasicMaterial({ color: '#ffffff' });

  const egg = new THREE.Mesh(new THREE.SphereGeometry(1, hi ? 288 : 224, hi ? 220 : 176), bodyMaterial(U));
  egg.frustumCulled = false; body.add(egg);

  // eyes
  const eyes = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 0.222, 0.775, 0.53); g.rotation.set(-0.26, s * 0.12, 0); g.scale.setScalar(1.14);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 40, 30), white); ball.scale.set(0.98, 1.16, 0.8); g.add(ball);
    const piv = new THREE.Group(); g.add(piv);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.098, 28, 20), pupilM); pu.scale.set(1, 1.12, 0.42); pu.position.z = 0.136; piv.add(pu);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 10), glint); gl.position.set(-0.034, 0.052, 0.178); piv.add(gl);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.217, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), skin);
    lid.scale.set(0.99, 1.15, 0.86); g.add(lid);
    const low = new THREE.Mesh(new THREE.SphereGeometry(0.214, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), skin);
    low.scale.set(0.99, 1.13, 0.86); g.add(low);
    const brow = new THREE.Group(); body.add(brow);
    const curve = new THREE.CatmullRomCurve3([V(-0.15, -0.04, 0), V(-0.075, 0.02, 0.02), V(0, 0.038, 0.028), V(0.075, 0.02, 0.02), V(0.15, -0.04, 0)]);
    const bt = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.036, 12), ink); brow.add(bt);
    [-1, 1].forEach((e) => { const c = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), ink); c.position.set(e * 0.15, -0.04, 0); brow.add(c); });
    body.add(g);
    return { g, piv, lid, low, brow, s };
  });

  // limbs
  const arms = [-1, 1].map((s) => { const l = new Limb(0.125, 0.1, ink); root.add(l.mesh); const h = makeHand(skin, s); root.add(h); return { l, h, s }; });
  const legs = [-1, 1].map((s) => { const l = new Limb(0.165, 0.118, ink); root.add(l.mesh); const f = makeShoe(skin, skinDark, ink); root.add(f); return { l, f, s }; });

  // props O can wear or hold
  const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.085, 14, 80), new THREE.MeshStandardMaterial({ color: '#fff5e6', roughness: 0.9 }));
  band.rotation.x = Math.PI / 2 - 0.05; band.scale.set(0.505, 0.4, 0.9); band.position.y = 1.075; band.visible = false; body.add(band);
  const bar = new THREE.Group(); root.add(bar); bar.visible = false;
  const steel = new THREE.MeshStandardMaterial({ color: '#c9c4be', metalness: 0.9, roughness: 0.28 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 4.2, 20), steel); rod.rotation.z = Math.PI / 2; bar.add(rod);
  const plateM = [new THREE.MeshPhysicalMaterial({ color: '#17120f', roughness: 0.45, clearcoat: 0.4 }), new THREE.MeshPhysicalMaterial({ color: '#fff0dc', roughness: 0.5 })];
  bar.plates = [0, 1, 2, 3].map((i) => {
    const r = 0.38 + i * 0.1; const out = [];
    [-1, 1].forEach((s) => {
      const p = new THREE.Mesh(new THREE.TorusGeometry(r * 0.66, r * 0.34, 18, 40), plateM[i % 2]);
      p.scale.z = 0.24; p.rotation.y = Math.PI / 2; p.position.x = s * (1.98 - i * 0.17); bar.add(p); out.push(p);
    });
    return out;
  });

  const pose = {
    ...POSES.idle, x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, squash: 0, hop: 0,
    mw: 1, mh: 1, lid: 0.06, lidL: 0, lidR: 0, low: 0, browY: 0, browR: 0, browA: 0, lx: 0, ly: 0, follow: 1,
    walk: 0, step: 0.36, tap: 0, wobble: 0, talk: 0, sh: 0,
  };
  const st = { blink: 0, next: 2.2, lookX: 0, lookY: 0, phase: 0, t: 0, yaw: 0, pitch: 0 };
  const A = V(), M = V(), B = V(), UP = V(0, 1, 0), D = V(), qx = new THREE.Quaternion(), qy = new THREE.Quaternion();

  function update(dt, t, ptr) {
    const p = pose; st.t += dt;
    // blink
    st.next -= dt; if (st.next < 0) { st.blink = 1; st.next = 1.8 + Math.random() * 3.4; }
    st.blink = Math.max(0, st.blink - dt * 5.5);
    const bl = Math.sin(Math.min(1, st.blink) * Math.PI);
    // look
    const k = 1 - Math.exp(-dt * 7);
    st.lookX += ((ptr.x * p.follow + p.lx) - st.lookX) * k; st.lookY += ((ptr.y * p.follow + p.ly) - st.lookY) * k;
    st.yaw += (THREE.MathUtils.clamp(ptr.x, -1, 1) * 0.26 * p.follow - st.yaw) * (1 - Math.exp(-dt * 3.4));
    st.pitch += (THREE.MathUtils.clamp(-ptr.y, -1, 1) * 0.1 * p.follow - st.pitch) * (1 - Math.exp(-dt * 3.4));

    st.phase += dt * 7.2 * p.walk; const ph = st.phase, w = Math.min(1, p.walk);
    const breath = Math.sin(t * 2.1) * 0.012;
    root.position.set(p.x, p.y + p.hop * p.s, p.z); root.scale.setScalar(Math.max(1e-4, p.s));
    root.rotation.set(0, p.ry * 0.0, 0);
    const sq = p.squash + breath + w * Math.abs(Math.sin(ph)) * 0.03;
    body.position.set(Math.sin(ph) * 0.05 * w, sq * 0.95 + Math.abs(Math.cos(ph)) * 0.07 * w, 0);
    body.scale.set(1 - sq * 0.55, 1 + sq, 1 - sq * 0.55);
    body.rotation.set(p.rx + st.pitch, p.ry + st.yaw, p.rz + Math.sin(ph) * 0.06 * w + Math.sin(t * 9) * 0.05 * p.wobble + Math.sin(t * 28) * 0.05 * p.sh);
    if (p.sh) body.rotation.y += Math.sin(t * 17) * 0.34 * p.sh;

    const talk = p.talk * (0.5 + 0.5 * Math.sin(t * 19)) * 0.35;
    U.uMouthW.value = Math.max(0.02, 0.215 * p.mw * (1 + talk * 0.3)); U.uMouthH.value = Math.max(0.02, 0.68 * p.mh * (1 - talk));

    eyes.forEach((e) => {
      const lx = THREE.MathUtils.clamp(st.lookX, -1, 1), ly = THREE.MathUtils.clamp(st.lookY, -1, 1);
      e.piv.rotation.set(-ly * 0.42 + 0.22, lx * 0.5, 0);
      const c = THREE.MathUtils.clamp(p.lid + bl + (e.s < 0 ? p.lidL : p.lidR) - ly * 0.05, 0, 1);
      e.lid.rotation.x = -0.95 + c * 2.5;
      e.low.rotation.x = Math.PI + 1.25 - THREE.MathUtils.clamp(p.low + bl * 0.3, 0, 1) * 1.5;
      e.brow.position.set(e.s * 0.235, 1.125 + p.browY * 0.1 - c * 0.03 + e.s * p.browA * 0.06, 0.545 - p.browY * 0.04);
      e.brow.rotation.set(-0.5, e.s * 0.28, e.s * (-0.16 + p.browR * 0.5) + p.browA * 0.12);
    });

    body.updateMatrix();
    const grip = V();
    arms.forEach(({ l, h, s }) => {
      const L = s < 0 ? 'l' : 'r';
      A.set(s * 0.93, -0.06, 0.12).applyMatrix4(body.matrix);
      B.set(p[L + 'hx'], p[L + 'hy'], p[L + 'hz']);
      if (w) { B.z += Math.sin(ph) * s * 0.55 * w; B.y += Math.abs(Math.sin(ph)) * 0.12 * w; }
      B.y += body.position.y * 0.8 + Math.sin(t * 2.1 + s) * 0.012; B.x += body.position.x;
      if (p.tap && s > 0) { B.x += Math.sin(t * 10) * 0.17 * p.tap; }
      M.addVectors(A, B).multiplyScalar(0.5); const bend = p[L + 'bend'];
      M.x += s * (0.18 + 0.36 * Math.abs(bend)); M.y -= bend * 0.38; M.z -= 0.12;
      l.update(A, M, B);
      h.position.copy(B); D.copy(l.dir);
      qx.setFromUnitVectors(UP, D); h.quaternion.copy(qx);
      qy.setFromAxisAngle(UP, p[L + 'rot']); h.quaternion.multiply(qy);
      if (p.tap && s > 0) { qy.setFromAxisAngle(V(0, 0, 1), -Math.sin(t * 10) * 0.35 * p.tap); h.quaternion.premultiply(qy); }
      h.curl(p[L + 'curl']); grip.addScaledVector(B, 0.5);
    });
    if (bar.visible) bar.position.set(0, grip.y + 0.17, grip.z + 0.03);

    legs.forEach(({ l, f, s }) => {
      const sw = Math.sin(ph + (s > 0 ? Math.PI : 0)), up = Math.max(0, Math.cos(ph + (s > 0 ? Math.PI : 0)));
      A.set(s * 0.36, -1.0, 0.0).applyMatrix4(body.matrix);
      const air = Math.max(0, p.hop);
      B.set(s * p.step, -1.93 + up * 0.26 * w + air * 0.12, sw * 0.5 * w + 0.02);
      f.position.set(B.x, B.y - 0.2, B.z);
      f.rotation.set((up * 0.55 - Math.max(0, sw) * 0.3) * w + air * 0.7, s * 0.3 * (1 - w * 0.8), 0);
      M.addVectors(A, B).multiplyScalar(0.5); M.z += 0.12 + up * 0.35 * w + Math.max(0, -sq) * 0.9; M.x += s * (0.03 + Math.max(0, -sq) * 0.5);
      l.update(A, M, B);
    });
  }

  const mouthWorld = (out = V()) => body.localToWorld(out.set(0, U.uMouthY.value, 0.62));
  return { root, body, pose, update, mouthWorld, band, bar, eyes, egg, blink: () => (st.blink = 1), GROUND: -2.24 };
}
