import { AR, SAY, NAMES, RECIPES } from './i18n.js';
import { createBackground } from './bg.js';
gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement, REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = gsap.utils.clamp, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const isAr = () => html.lang === 'ar', dir = () => (isAr() ? -1 : 1), portrait = () => innerWidth <= 760 || innerWidth / innerHeight <= 0.8;
history.scrollRestoration = 'manual';

/* ---------------- language ---------------- */
const EN = {}; $$('[data-i]').forEach((e) => (EN[e.dataset.i] = e.innerHTML)); EN.title = document.title;
function applyLang(l) {
  html.lang = l; html.dir = l === 'ar' ? 'rtl' : 'ltr'; const D = l === 'ar' ? AR : EN;
  $$('[data-i]').forEach((e) => { const v = D[e.dataset.i] ?? EN[e.dataset.i]; e.innerHTML = v; }); document.title = D.title;
  const b = $('#lang'); b.textContent = l === 'ar' ? 'English' : 'العربية'; b.lang = l === 'ar' ? 'en' : 'ar'; b.setAttribute('aria-label', l === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
  try { localStorage.wello = l; } catch (e) { /* private mode */ }
  const m = $('.mq span'); m.innerHTML = Array(4).fill(m.innerHTML + '&ensp;').join('');
}
const LBL = { Wello: 'وِلُو', Main: 'القائمة', 'Back to top': 'ارجع للأعلى', 'Super Oats flavours': 'نكهات سوبر أوتس', Flavour: 'النكهة', Recipe: 'الوصفة', 'Oats, milk and banana going into a bowl': 'شوفان وحليب وموز في صحن', 'A day with O': 'يوم مع O', Days: 'الأيام', 'Super Clusters': 'سوبر كلسترز', Crunch: 'قرمشة', Earlier: 'السابق', Later: 'التالي' };
const LB = $$('[aria-label]').filter((e) => LBL[e.getAttribute('aria-label')]).map((e) => [e, e.getAttribute('aria-label')]);
const labels = () => LB.forEach(([e, t]) => e.setAttribute('aria-label', isAr() ? LBL[t] : t));
applyLang(html.lang); labels();

/* ---------------- themes ---------------- */
const TH = {
  orange: { bg: ['#f26522', '#ea5814'], on: '#fdf0e0' }, ink: { bg: ['#130d0a', '#1d130d'], on: '#fdf0e0' }, cream: { bg: ['#fdf0e0', '#f9e4ca'], on: '#17120f' },
  apple: { bg: ['#00573b', '#046645'], on: '#fdf0e0' }, choco: { bg: ['#b34a1d', '#a54116'], on: '#fdf0e0' }, banana: { bg: ['#f6a21a', '#f9b133'], on: '#17120f' },
  feed: { bg: ['#fbb84a', '#f9ac34'], on: '#17120f' }, one: { bg: ['#ffc65c', '#ffbb42'], on: '#17120f' },
  c0: { bg: ['#4d2377', '#592b87'], on: '#fdf0e0' }, c1: { bg: ['#a5cf5a', '#98c54a'], on: '#17120f' }, c2: { bg: ['#ee7a2c', '#e76e1e'], on: '#17120f' },
};
const bg = createBackground($('#bg')); let theme = 'orange';
function setTheme(n, o = {}) {
  if (theme === n) return; theme = n; bg.set(TH[n].bg, o); document.body.style.backgroundColor = TH[n].bg[0]; const on = TH[n].on;
  gsap.killTweensOf(html); if (o.instant) html.style.setProperty('--on', on); else gsap.to(html, { '--on': on, duration: 0.5, delay: 0.18 });
  const lit = ['ink', 'apple', 'choco', 'c0'].includes(n); html.style.setProperty('--btn', lit ? '#fdf0e0' : '#17120f'); html.style.setProperty('--btn-t', lit ? '#17120f' : '#fdf0e0'); html.style.setProperty('--logo-o', on === '#17120f' ? '#e4530f' : 'currentColor');
}
html.style.setProperty('--btn', '#17120f');

/* ---------------- boot ---------------- */
let W, P; const ld = { n: 1 };
const setLd = (v) => gsap.to(ld, { n: v, duration: 0.6, ease: 'power2.out', onUpdate: () => ($('#ld-n').textContent = Math.round(ld.n) + '%') });
const lenis = REDUCED ? null : new Lenis({ lerp: 0.105, wheelMultiplier: 0.95, syncTouch: false, anchors: false });
lenis?.stop();
const scrollY_ = () => window.scrollY;

function pose(name, extra = {}, { dur = 0.75, ease = 'back.out(1.7)' } = {}) {
  if (!P) return; const neutral = { ry: 0, rx: 0, rz: 0, mw: 1, mh: 1, lid: 0.06, lidL: 0, lidR: 0, low: 0, browY: 0, browR: 0, browA: 0, lx: 0, ly: 0, follow: 1, walk: 0, tap: 0, wobble: 0, talk: 0, sh: 0, squash: 0, step: 0.36 };
  gsap.to(P, { ...neutral, ...W.POSES.idle, ...W.POSES[name], ...extra, duration: REDUCED ? 0.01 : dur, ease, overwrite: 'auto' });
}
const hop = (h = 0.55, d = 0.62) => { if (!P || REDUCED) return; gsap.timeline().to(P, { squash: -0.14, duration: 0.13, ease: 'power2.out' }).to(P, { hop: h, squash: 0.1, duration: d * 0.42, ease: 'power2.out' }).to(P, { hop: 0, duration: d * 0.42, ease: 'power2.in' }).to(P, { squash: -0.16, duration: 0.09 }).to(P, { squash: 0, duration: 0.6, ease: 'elastic.out(1.1,.38)' }); };

/* speech bubble */
const bub = $('#bubble'); let bubT;
function say(txt, ms = 2100) {
  bub.firstElementChild.textContent = txt; bub.on = true; clearTimeout(bubT);
  gsap.killTweensOf(bub); gsap.fromTo(bub, { autoAlpha: 1, scale: 0.3, rotate: -8 }, { scale: 1, rotate: -2, duration: 0.55, ease: 'elastic.out(1,.55)' });
  bubT = setTimeout(() => gsap.to(bub, { autoAlpha: 0, scale: 0.6, duration: 0.22, onComplete: () => (bub.on = false) }), ms);
}
const hush = () => { clearTimeout(bubT); gsap.to(bub, { autoAlpha: 0, scale: 0.6, duration: 0.15, overwrite: true, onComplete: () => (bub.on = false) }); };
function placeBubble() {
  if (!bub.on) return; if (!W) return void gsap.set(bub, { x: innerWidth / 2 - bub.offsetWidth / 2, y: innerHeight * 0.3 }); const m = W.mouthPx(), px = W.ph / W.vh, s = W.now.os * W.grow * px, w = bub.offsetWidth, h = bub.offsetHeight;
  let x = m.x + s * 0.62, y = m.y - s * 1.25 - h; const flip = x + w > innerWidth - 10; if (flip) x = Math.max(10, m.x - s * 0.62 - w); y = Math.max(70, y);
  bub.classList.toggle('flip', flip); gsap.set(bub, { x, y, transformOrigin: flip ? '100% 100%' : '0% 100%' });
}

/* ---------------- scroll director ---------------- */
const secBox = (sel) => { const e = $(sel), t = e.getBoundingClientRect().top + scrollY_(), h = e.offsetHeight; return { t, h }; };
const at = (sel, p) => { const { t, h } = secBox(sel), v = innerHeight; return p < 0 ? t + p * v : p > 1 ? t + h - v + (p - 1) * v : t + p * Math.max(0, h - v); };
const box = (sel, shift = 0) => { const e = $$(sel).find((x) => x.offsetParent !== null || x.getClientRects().length); const r = e.getBoundingClientRect(); const fixed = e.closest('#under'); return { left: r.left, width: r.width, height: r.height, top: fixed ? r.top : r.top + scrollY_() - shift }; };

function fitPack() {
  const tops = $$('.fl').map((f) => $('.fl-n', f).getBoundingClientRect().top - f.getBoundingClientRect().top), top = W.ph * 0.135, h = Math.min(...tops) - 8 - top;
  const s = Math.min(1.06, W.vw / 2.7, (h / W.ph) * W.vh / 3.4); return { s, y: 1 - ((top + h / 2) / W.ph) * 2 };
}
/* ---------------- scenes ----------------
   Every scene is one finished layout. Scrolling only chooses the scene; the move into it
   plays on its own clock, so the page never rests halfway through a transition. */
let SC = [], STOPS = [], ci = -1, lastU = 0, lastY = 0, hold = false, diveT = null, blow = null, booted = false;
const STEP = 0.6; // share of a screen between two pinned scenes (matches --h in index.html)
const sceneK = () => SC[ci]?.k;

function buildScenes() {
  const V = $('#hero .stick').offsetHeight, vh = innerHeight, st = STEP * V, fTop = secBox('#flavours').t;
  const flow = (sel) => { const { t, h } = secBox(sel); const more = h - vh; return { y0: t, y1: more > 0.07 * vh ? t + more : t }; };
  const S = { hero: { y0: 0, y1: 0 }, claims: { y0: st, y1: st }, trio: { y0: fTop, y1: fTop }, apple: { y0: fTop + st, y1: fTop + st }, choco: { y0: fTop + 2 * st, y1: fTop + 2 * st }, banana: { y0: fTop + 3 * st, y1: fTop + 3 * st },
    feed: flow('#feed'), make: flow('#make'), recipes: flow('#recipes'), day: flow('#day'), one: flow('#one'), clusters: flow('#clusters'), club: flow('#club'), find: flow('#find'), end: flow('#end') };
  S.end.y1 = Math.max(S.end.y0, document.documentElement.scrollHeight - vh); if (S.end.y1 - S.end.y0 < 0.25 * vh) S.end.y0 = S.end.y1; // a few spare pixels of footer are not worth a second flick
  STOPS = Object.entries(S).map(([k, s]) => ({ k, ...s }));
  // pin: swaps in place · flow: travels with the page · cover / uncover: an opaque section slides over or off the stage
  const lead = { pin: 0.1, flow: 0.35, cover: 0.985, uncover: 0.015 }, back = { pin: 0.1, flow: 0.35, cover: 0.015, uncover: 0.985 };
  SC = [['hero', 'pin'], ['claims', 'pin'], ['trio', 'pin'], ['apple', 'pin'], ['choco', 'pin'], ['banana', 'pin'], ['feed', 'flow', 1], ['solid', 'cover', 0, S.make.y0, S.day.y1], ['one', 'uncover', 1], ['clusters', 'flow', 1], ['solid2', 'cover', 0, S.club.y0, S.find.y1], ['end', 'uncover']]
    .map(([k, how, ride, y0, y1]) => ({ k, y0: y0 ?? S[k].y0, y1: y1 ?? S[k].y1, how, ride, lead: lead[how], back: back[how], v: {} }));
  if (!W) return;

  const d = dir(), pt = portrait(), hero = W.fromBox(box('[data-u=hero] .slot')), feed = W.fromBox(box('#feed .slot', S.feed.y0)), one = W.fromBox(box('#one .slot', S.one.y0)), end = W.fromBox(box('[data-u=end] .slot')), cb = box('#clusters .slot', S.clusters.y0);
  const T = pt ? { x: 0.56, s: Math.min(0.62, W.vw / 5.4), sc: Math.min(0.78, W.vw / 4.3), y: -0.16 } : { x: Math.min(0.5, 3.1 / (W.vw / 2)), s: 0.92, sc: 1.12, y: -0.32 };
  const L = pt ? fitPack() : { s: 1.42, y: 0.03 };
  const off = (i, sg) => ({ [`p${i}x`]: sg * d * (pt ? 2.4 : 1.7), [`p${i}y`]: L.y - 0.1, [`p${i}s`]: L.s * 0.8, [`p${i}ry`]: sg * d * 3.6, [`p${i}rz`]: sg * d * -0.35 });
  const mid = (i) => ({ [`p${i}x`]: 0, [`p${i}y`]: L.y, [`p${i}s`]: L.s, [`p${i}ry`]: -0.1 * d });
  const trio = (y) => ({ p0x: -T.x * d, p0y: y, p0s: T.s, p0ry: 0.34 * d, p0rz: 0.07 * d, p1x: 0, p1y: y - 0.03, p1s: T.sc, p2x: T.x * d, p2y: y, p2s: T.s, p2ry: -0.34 * d, p2rz: -0.07 * d });
  const swirl = { oa: 0.15, oz: 0.75, oo: 1, on: -0.2 }, up = (a, b) => (2 * (b - a)) / W.ph;
  const g1 = up(S.banana.y1, S.feed.y0), g2 = up(S.one.y0, S.clusters.y0), clu = { cs: pt ? Math.min(0.86, W.vw / 3.5) : 0.98, cxx: ((cb.left + cb.width / 2) / W.pw) * 2 - 1, cyy: 1 - ((cb.top + cb.height / 2) / W.ph) * 2 };
  const V3 = {
    hero: { ...hero, ...trio(-2.3) }, claims: { ...trio(-2.3), oa: 1, oh: 1, on: 0.5, oz: 1.25 }, trio: { ...trio(T.y), oa: 0.3, on: -0.6, oz: 0.9 },
    apple: { ...mid(0), ...off(1, 1), ...off(2, 1), g0: 1, ...swirl }, choco: { ...off(0, -1), ...mid(1), ...off(2, 1), g1: 1, ...swirl }, banana: { ...off(0, -1), ...off(1, -1), ...mid(2), g2: 1, ...swirl, ...feed, oy: feed.oy - g1 },
    feed: { ...off(0, -1), ...off(1, -1), ...mid(2), p2y: L.y + g1, g2: 1, oo: 1, oz: 0.75, ...feed },
    one: { ...one, ...clu, cyy: clu.cyy - g2 }, clusters: { ...one, oy: one.oy + g2, ...clu }, end: { ...end, oa: 0.24, oz: 0.9, on: -1 }, solid: {}, solid2: {},
  };
  SC.forEach((s) => (s.v = { ...W.base(), ...V3[s.k] }));
  SC.mouth = { cx: hero.ox, cy: hero.oy + (-0.16 * hero.os) / (W.vh / 2), cz: 0.9 * hero.os };
}

/* targets for the current scene; anything that belongs to a flowing section rides along with it exactly */
const RIDE = ['oy', 'p0y', 'p1y', 'p2y', 'cyy'];
function direct(y, fresh) {
  const s = SC[ci]; if (!s) return; let o = 0;
  if (s.ride) o = s.k === 'one' ? Math.max(0, y - s.y0) : y - s.y0; else if (s.how === 'pin') o = Math.max(0, y - s.y1) * (s.k === 'banana' ? 1 : 0);
  const word = U && $(`[data-u=${U}]`), from = { banana: 'banana', one: 'one' }[U]; if (word) word.style.translate = from ? `0 ${-Math.max(0, y - SC.find((q) => q.k === from).y1)}px` : '';
  if (!W || hold) return; const u = (2 * o) / W.ph; for (const k in s.v) W.target[k] = s.v[k];
  RIDE.forEach((k) => { W.target[k] += u; if (!fresh) W.now[k] += u - lastU; }); lastU = u;
}

function pick(y) {
  let c = ci; const n = SC.length;
  if (c < 0) { c = 0; while (c < n - 1 && y >= SC[c + 1].y0 - 3) c++; return c; }
  if (y >= lastY) while (c < n - 1 && y > SC[c].y1 + SC[c + 1].lead * (SC[c + 1].y0 - SC[c].y1) + 1) c++;
  if (y <= lastY) while (c > 0 && y < SC[c].y0 - SC[c].back * (SC[c].y0 - SC[c - 1].y1) - 1) c--;
  return c;
}
function scene(y, jump) {
  if (jump) ci = -1; const c = pick(y), prev = SC[ci]; lastY = y; if (c === ci) return direct(y);
  ci = c; if (prev && bub.on) hush(); const s = SC[c], cut = jump || !prev || /solid/.test(prev.k + s.k) || Math.abs(SC.indexOf(prev) - c) > 1 && (s.k === 'hero' || s.k === 'end');
  if (diveT) { diveT.kill(); diveT = null; hold = false; } if (s.k !== 'hero' && blow) blow.pause().progress(1); 
  prize(s.k === 'feed' && !!fd.full); if (W && booted && !['one', 'clusters'].includes(s.k)) { gsap.killTweensOf(W, 'grow'); W.grow = 1; }
  ENTER[s.k](prev?.k, cut); direct(y, true); if (cut && !hold) W?.snap();
}

/* each scene states everything on screen, so arriving from anywhere looks the same */
let U = null;
function under(n) {
  if (U === n) return; const prev = U && $(`[data-u=${U}]`), next = n && $(`[data-u=${n}]`); U = n;
  if (prev) gsap.to(prev, { autoAlpha: 0, duration: 0.2, overwrite: true });
  if (next) { gsap.to(next, { autoAlpha: 1, duration: 0.2, overwrite: true });
    const b = $('b', next), r = $('.ring', next); if (r) { gsap.fromTo(r, { scale: 0.2, rotate: -70 }, { scale: 1, rotate: 0, duration: 0.85, ease: 'back.out(1.35)', overwrite: true }); gsap.fromTo(b, { yPercent: 46, scaleY: 0.4, opacity: 0 }, { yPercent: 0, scaleY: 1, opacity: 1, duration: 0.8, ease: 'elastic.out(1,.75)', overwrite: true }); } }
}
let panel = null;
function show(n) {
  if (panel === n) return; const prev = panel && $(panel === 'trio' ? '.trio' : `.fl[data-f=${panel}]`); panel = n;
  if (prev) gsap.to(prev, { autoAlpha: 0, y: -18, duration: 0.18, overwrite: true });
  gsap.to('.rail', { autoAlpha: n && n !== 'trio' ? 1 : 0, duration: 0.25, overwrite: true }); $$('.rail button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.go === n));
  if (!n) return; const el = $(n === 'trio' ? '.trio' : `.fl[data-f=${n}]`); gsap.fromTo(el, { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power3.out', delay: 0.08, overwrite: true });
  $$('[data-c]', el).forEach((c) => { const o = { v: 0 }; gsap.to(o, { v: +c.dataset.c, duration: REDUCED ? 0.01 : 0.9, delay: 0.1, ease: 'power3.out', onUpdate: () => (c.textContent = Math.round(o.v)) }); });
}
let said = false;
function claims(on) {
  if (said === on) return; said = on; const e = $$('.dv');
  if (on) gsap.fromTo(e, { opacity: 0, scale: 0.5, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: REDUCED ? 0.01 : 0.6, stagger: REDUCED ? 0 : 0.11, ease: 'back.out(1.7)', overwrite: true }); else gsap.to(e, { opacity: 0, scale: 1.25, duration: 0.2, overwrite: true });
}
let cl = 0;
const acc = (on) => { if (W) { W.O.bar.visible = on === 'bar'; W.O.band.visible = on === 'band'; } };
const set = (th, un, pn, o = {}) => { setTheme(th, { instant: o.cut, ...o }); under(un); show(pn); acc(o.acc); claims(!!o.claims); };

function diveIn() {
  hold = true; const n = W.now, cam = { cx: n.cx, cy: n.cy, cz: n.cz }, put = () => { Object.assign(W.target, cam); Object.assign(W.now, cam); };
  pose('ta', { mw: 1.5, mh: 1.1, browY: 1.2, follow: 0, lid: 0 }, { dur: 0.3, ease: 'power2.out' }); blow?.timeScale(1).play();
  diveT = gsap.timeline().to(cam, { ...SC.mouth, duration: 0.78, ease: 'power2.in', onUpdate: put }).add(() => { hold = false; diveT = null; set('ink', null, null, { cut: true, claims: true }); direct(scrollY_(), true); W.snap(); });
}
function diveOut() {
  set('orange', 'hero', null, { cut: true }); const v = SC[ci].v, cam = { ...SC.mouth }, put = () => { Object.assign(W.target, cam); Object.assign(W.now, cam); };
  hold = true; Object.assign(W.target, v); W.snap(); put(); blow?.progress(1).timeScale(1.1).reverse(); pose('idle');
  diveT = gsap.timeline().to(cam, { cx: 0, cy: 0, cz: 12, duration: 0.75, ease: 'power3.out', onUpdate: put }).add(() => { hold = false; diveT = null; });
}
const ENTER = {
  hero: (from, cut) => { if (from === 'claims' && W && blow && !REDUCED) return diveOut(); blow?.pause().progress(0); set('orange', 'hero', null, { cut }); pose('idle'); },
  claims: (from) => { if (from === 'hero' && W && blow && !REDUCED) return diveIn(); set('ink', null, null, { claims: true }); },
  trio: (f, cut) => set('cream', null, 'trio', { cut, at: [0.5, 0.42] }),
  apple: (f, cut) => set('apple', 'apple', 'apple', { cut }), choco: (f, cut) => set('choco', 'choco', 'choco', { cut }), banana: (f, cut) => set('banana', 'banana', 'banana', { cut }),
  feed: (f, cut) => { set('feed', f === 'banana' ? 'banana' : null, f === 'banana' ? 'banana' : null, { cut }); if (f === 'solid') return feedIdle(); pose('wave', { browY: 0.7, tap: 0.6 }); gsap.delayedCall(1.1, () => sceneK() === 'feed' && !fd.busy && !fd.eaten.size && feedIdle()); },
  solid: () => set('one', null, null, { cut: true }), solid2: () => set('cream', null, null, { cut: true }),
  one: (f, cut) => { set('one', 'one', null, { cut, acc: 'bar' }); setDay(+$('#days').value, true); },
  clusters: (f, cut) => set('c' + cl, f === 'one' ? 'one' : null, null, { cut, acc: 'bar' }),
  end: () => { set('cream', 'end', null, { cut: true }); pose('cheer', { browY: 0.8, mw: 1.2 }); gsap.delayedCall(0.75, () => { if (sceneK() !== 'end') return; pose('wave', { browY: 0.6, tap: 1 }); hop(0.7); }); },
};

/* ---------------- one flick, one scene ---------------- */
let anim = 0, touching = false, still = 0, seenY = -1, way = 1, inert = false;
const near = (a, b) => Math.abs(a - b) < 4, stopAt = (y) => { let i = 0; STOPS.forEach((s, k) => { if (y >= s.y0 - 4) i = k; }); return i; };
const EASE = (t) => 1 - Math.pow(1 - t, 4);
function glide(y, dur = 0.8, lock = 0) {
  if (!lenis) return window.scrollTo(0, y); const id = (anim = performance.now()), free = () => { if (anim === id) anim = 0; };
  way = y >= scrollY_() ? 1 : -1; inert = true; lenis.scrollTo(y, { duration: dur, easing: EASE, lock: true, force: true }); setTimeout(free, Math.max(dur * 1000 * 0.8, lock));
}
/* native: inside a section taller than the screen there is still something to read */
const roomy = (y, dn) => { const s = STOPS[stopAt(y)]; return s.y1 - s.y0 > innerHeight * 0.5 && y >= s.y0 - 4 && y <= s.y1 + 4 && (dn ? y < s.y1 - 4 : y > s.y0 + 4); };
function step(dn) {
  if (!booted || anim) return; const y = scrollY_(), i = stopAt(y), s = STOPS[i]; let to, k;
  if (dn && y < s.y1 - 4) { to = s.y1; k = s.k; } else if (!dn && y > s.y0 + 4 && y <= s.y1 + 4) { to = s.y0; k = s.k; } else if (dn) { const n = STOPS[i + 1]; if (!n) return; to = n.y0; k = n.k; } else if (y > s.y1 + 4) { to = s.y1; k = s.k; } else { const p = STOPS[i - 1]; if (!p) return; to = p.y1; k = p.k; }
  if (introT?.isActive()) endIntro(); const deep = k === 'claims' && dn || k === 'hero'; glide(to, 0.8, deep ? 980 : 0);
}
function settle(y) {
  if (!booted || anim || touching || !lenis) return; const i = stopAt(y), s = STOPS[i], n = STOPS[i + 1]; if (y <= s.y1 + 4 || !n) return;
  const q = (y - s.y1) / (n.y0 - s.y1); glide(way > 0 ? (q > 0.08 ? n.y0 : s.y1) : q < 0.92 ? s.y1 : n.y0, 0.55);
}
function bindSteps() {
  let lw = 0, ld2 = 0;
  addEventListener('wheel', (e) => {
    if (e.ctrlKey) return; const stop = () => { e.preventDefault(); e.stopPropagation(); }; if (!booted) return stop();
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { if (STOPS[stopAt(scrollY_())].k === 'day') { stop(); dayBy(e.deltaX * dir()); } return; }
    const now = e.timeStamp || performance.now(), d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1); if (!d) return;
    const fresh = now - lw > 150 || (d >= 40 && d >= ld2); lw = now; ld2 = d; if (anim) return stop(); if (inert && !fresh) return stop(); inert = false;
    const y = scrollY_(), dn = e.deltaY > 0; way = dn ? 1 : -1;
    if (roomy(y, dn)) { const s = STOPS[stopAt(y)], to = lenis.targetScroll + (dn ? d : -d); if (dn ? to > s.y1 : to < s.y0) { stop(); lenis.scrollTo(dn ? s.y1 : s.y0, { duration: 0.45, easing: EASE }); inert = true; } return; }
    stop(); step(dn);
  }, { passive: false, capture: true });
  let g = null;
  addEventListener('touchstart', (e) => { touching = true; const t = e.touches[0]; g = e.touches.length > 1 || e.target.closest('.chip,input') ? null : { x: t.clientX, y: t.clientY, m: 0 }; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.m) { if (Math.hypot(dx, dy) < 5) return; g.m = Math.abs(dx) > Math.abs(dy) ? 'side' : !anim && booted && roomy(scrollY_(), dy < 0) ? 'native' : 'step'; way = dy < 0 ? 1 : -1; }
    if (g.m === 'step') { if (e.cancelable) e.preventDefault(); if (!g.done && Math.abs(dy) > 16) { g.done = true; step(dy < 0); } }
  }, { passive: false });
  ['touchend', 'touchcancel'].forEach((n) => addEventListener(n, (e) => { if (!e.touches.length) { touching = false; still = 0; } }, { passive: true }));
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input')) return; const sp = e.key === ' ' && !e.target.closest('button,a');
    const dn = e.key === 'ArrowDown' || e.key === 'PageDown' || (sp && !e.shiftKey), up = e.key === 'ArrowUp' || e.key === 'PageUp' || (sp && e.shiftKey); if (!dn && !up) return;
    const y = scrollY_(); way = dn ? 1 : -1; if (roomy(y, dn)) { const s = STOPS[stopAt(y)]; e.preventDefault(); return void lenis.scrollTo(clamp(s.y0, s.y1, lenis.targetScroll + way * innerHeight * (e.key.startsWith('Arrow') ? 0.25 : 0.8)), { duration: 0.5 }); } e.preventDefault(); step(dn);
  });
}
/* far jumps (menu, buttons) cut through an O-shaped wipe instead of racing past every scene */
async function wipe(mid) {
  const L = $('#loader'), R = Math.hypot(innerWidth, innerHeight) * 0.75, o = { r: R }, put = () => L.style.setProperty('--r', o.r + 'px'); lenis?.stop(); booted = false;
  $('.ld').style.visibility = 'hidden'; L.classList.add('open'); put(); L.style.display = 'grid';
  await gsap.to(o, { r: 0, duration: REDUCED ? 0.01 : 0.45, ease: 'power3.in', onUpdate: put }); await mid(); await wait(60); booted = true; lenis?.start();
  await gsap.to(o, { r: R, duration: REDUCED ? 0.01 : 0.6, ease: 'power3.out', onUpdate: put }); L.style.display = 'none';
}
function land(k) { const s = STOPS.find((q) => q.k === k); window.scrollTo(0, s.y0); lenis?.resize(); lenis?.scrollTo(s.y0, { immediate: true, force: true }); scene(s.y0, true); chrome(s.y0); frame.y = s.y0; ScrollTrigger.update(); }
function goScene(k) { const s = STOPS.find((q) => q.k === k), i = STOPS.indexOf(s), c = stopAt(scrollY_()); if (!s || !booted) return; if (introT?.isActive()) endIntro(); if (Math.abs(i - c) <= 1 || !lenis || (i > 1 && i < 6 && c > 1 && c < 6)) return glide(s.y0, 0.8, i <= 1 && c <= 1 ? 980 : 0); return wipe(() => land(k)); }

/* header colour over opaque sections, stage on/off */
let SOL = [];
function buildSolid() { SOL = [['#make', '#17120f'], ['#recipes', '#17120f'], ['#day', '#fdf0e0'], ['#club', '#17120f'], ['#find', '#17120f']].map(([s, c]) => ({ ...secBox(s), c })); }
let hd = null;
function chrome(y) {
  const s = SOL.find((o) => y + 40 >= o.t && y + 40 < o.t + o.h), c = s ? s.c : ''; if (c !== hd) { hd = c; $('#top').style.setProperty('--hd', c || 'var(--on)'); $('#top').style.setProperty('--logo-o', s ? (c === '#17120f' && s !== SOL[1] ? '#e4530f' : 'currentColor') : ''); }
  const b = y + innerHeight - 50, m = SOL.find((o) => b >= o.t && b < o.t + o.h); $('#meter').style.setProperty('--hd', m ? m.c : 'var(--on)');
  if (W) W.active = !SOL.some((o, i) => y >= o.t && y + innerHeight <= o.t + o.h) && !(y >= SOL[0].t && y + innerHeight <= SOL[2].t + SOL[2].h) && !(y >= SOL[3].t && y + innerHeight <= SOL[4].t + SOL[4].h);
  const max = document.documentElement.scrollHeight - innerHeight, q = clamp(1, 100, Math.round((y / max) * 100)); $('#meter b').textContent = q + '%'; $('.m-f').style.strokeDasharray = `${q} 100`;
}

/* ---------------- feed O ---------------- */
let fd = { f: 'apple', eaten: new Set(), busy: 0, n: 0 }, thumbs = {};
const feedIdle = () => { if (fd.full) return pose('cheer', { browY: 0.9, mw: 1.1, wobble: 0.5 }); pose('hips', { mw: 1.12, browY: 0.5 }); };
function tray() {
  const r = RECIPES[fd.f], items = [...r]; items.splice(2, 0, 'sugar'); items.splice(6, 0, 'flask'); const N = NAMES[html.lang];
  $('#tray').innerHTML = items.map((k) => `<button type="button" class="chip${fd.eaten.has(k) ? ' eaten' : ''}" data-k="${k}"><img src="${thumbs[k] || 'assets/logo/o.svg'}" alt="" draggable="false"><span>${N[k]}</span></button>`).join('');
  $$('[data-feed]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.feed === fd.f)); count();
}
const prize = (on) => { if (!W) return; W.prize.dx = (portrait() ? 1.45 : 2.15) * dir(); gsap.to(W.prize, { k: on ? 1 : 0, duration: on ? 1.1 : 0.35, ease: on ? 'elastic.out(1,.62)' : 'power2.in', overwrite: true }); };
function count() { $('.feed-in').classList.toggle('full', !!fd.full);  const t = RECIPES[fd.f].length; $('#feed-n').textContent = `${fd.eaten.size}/${t}`; $('.bar i').style.width = (fd.eaten.size / t) * 100 + '%'; $('#again').hidden = !fd.full; }
function resetFeed(f = fd.f) { fd.f = f; fd.eaten.clear(); fd.full = false; if (W) { prize(false); W.prize.i = ['apple', 'choco', 'banana'].indexOf(f); } tray(); feedIdle(); }
function toss(chip, from) {
  const k = chip.dataset.k, bad = k === 'sugar' || k === 'flask'; if (fd.eaten.has(k) || chip.classList.contains('away')) return; if (fd.full && !bad) return;
  const i = $('img', chip), r = from || i.getBoundingClientRect(), f = document.createElement('img'); f.src = i.src; f.className = 'fly'; document.body.append(f); const fw = f.offsetWidth;
  chip.classList.add('away'); const S = SAY[html.lang]; const m = W ? W.mouthPx() : { x: innerWidth / 2, y: innerHeight / 2 };
  const o = { x: r.left + r.width / 2, y: r.top + r.height / 2, t: 0 }, s0 = r.width / fw;
  gsap.set(f, { x: o.x - fw / 2, y: o.y - fw / 2, scale: s0 });
  if (P) gsap.to(P, { mw: 1.75, mh: 1.12, browY: 1.2, lid: 0, lx: clamp(-1, 1, (o.x - m.x) / 320), ly: clamp(-1, 1, (m.y - o.y) / 300), follow: 0, duration: 0.24, overwrite: 'auto' });
  const lift = from ? 40 : Math.min(230, 90 + Math.abs(o.x - m.x) * 0.3), p = { t: 0 };
  gsap.to(p, { t: 1, duration: REDUCED ? 0.05 : from ? 0.3 : 0.62, ease: 'power1.in', onUpdate: () => { const t = p.t, mm = W ? W.mouthPx() : m; gsap.set(f, { x: o.x + (mm.x - o.x) * t - fw / 2, y: o.y + (mm.y - o.y) * t - Math.sin(t * Math.PI) * lift - fw / 2, rotate: t * 420, scale: s0 * (1 - t * 0.45) }); }, onComplete: () => (bad ? spit(f, chip, k, fw) : chomp(f, chip, k)) });
}
function chomp(f, chip, k) {
  f.remove(); chip.classList.remove('away'); chip.classList.add('eaten'); fd.eaten.add(k); count(); say(SAY[html.lang][k]); burst(W?.mouthPx(), 9, ['#f3dcae', '#ddb579', '#fff0d2'], 0.8);
  if (P) gsap.timeline({ onComplete: () => !fd.full && feedIdle() }).to(P, { mw: 0.55, mh: 0.3, squash: -0.12, lid: 0.55, duration: 0.09 }).to(P, { mw: 1.05, mh: 0.85, squash: 0.05, duration: 0.12 }).to(P, { mw: 0.6, mh: 0.34, squash: -0.08, duration: 0.1 }).to(P, { mw: 1.05, mh: 0.8, squash: 0.03, duration: 0.12 }).to(P, { mw: 0.7, mh: 0.45, squash: -0.04, lid: 0.8, low: 0.4, duration: 0.12 }).to(P, { squash: 0, duration: 0.5, ease: 'elastic.out(1,.4)' });
  if (fd.eaten.size === RECIPES[fd.f].length) { fd.full = true; setTimeout(full, REDUCED ? 60 : 850); }
}
function spit(f, chip, k, fw) {
  const m = W ? W.mouthPx() : { x: innerWidth / 2, y: innerHeight / 2 }, sd = Math.random() > 0.5 ? 1 : -1; f.style.opacity = 0;
  if (P) gsap.timeline({ onComplete: feedIdle }).to(P, { mw: 0.45, mh: 0.25, squash: -0.1, lid: 0.4, browR: -1, duration: 0.14 }).to(P, { ...W.POSES.nope, sh: 1, duration: 0.2 }, 0.2).to(P, { mw: 1.6, mh: 1.05, squash: 0.08, duration: 0.1 }, 0.24).to(P, { sh: 0, duration: 0.35 }, 1.15);
  gsap.set(f, { opacity: 1, delay: 0.24 }); const p = { t: 0 }, vx = sd * (innerWidth * 0.32), top = -260;
  gsap.to(p, { t: 1, delay: 0.24, duration: REDUCED ? 0.05 : 1.05, ease: 'none', onUpdate: () => { const t = p.t; gsap.set(f, { opacity: 1, x: m.x + vx * t - fw / 2, y: m.y + top * 4 * t * (1 - t) + t * t * innerHeight * 0.7 - fw / 2, rotate: 800 * t * sd, scale: 0.6 + t * 0.6 }); }, onComplete: () => { f.remove(); chip.classList.remove('away'); } }); say(SAY[html.lang][k], 1900);
}
function full() {
  say(SAY[html.lang].done, 3600); count(); hop(0.9, 0.8); pose('cheer', { browY: 1, mw: 1.25, wobble: 0.6 }); if (!W) return;
  W.prize.i = ['apple', 'choco', 'banana'].indexOf(fd.f); prize(true); burst(W.mouthPx(), 34, ['#f26522', '#fff0d2', '#00573b', '#17120f'], 2);
}
function burst(m, n, col, pow = 1) { if (REDUCED || !m) return; for (let i = 0; i < n; i++) { const e = document.createElement('i'), s = 5 + Math.random() * 10 * Math.min(1.5, pow); e.className = 'crumb'; e.style.cssText = `width:${s}px;height:${s * (0.7 + Math.random() * 0.5)}px;background:${col[i % col.length]}`; document.body.append(e); const a = Math.random() * 6.28, r = (60 + Math.random() * 150) * pow; gsap.set(e, { x: m.x, y: m.y }); gsap.to(e, { x: m.x + Math.cos(a) * r, duration: 0.9, ease: 'power2.out' }); gsap.to(e, { y: m.y + Math.sin(a) * r * 0.7 - 40, duration: 0.4, ease: 'power2.out' }); gsap.to(e, { y: `+=${260 + Math.random() * 200}`, rotate: 400, opacity: 0, delay: 0.38, duration: 0.7, ease: 'power2.in', onComplete: () => e.remove() }); } }
function bindFeed() {
  const t = $('#tray'); let g = null;
  t.addEventListener('pointerdown', (e) => { const c = e.target.closest('.chip'); if (!c || c.classList.contains('eaten') || e.button) return; const i = $('img', c), r = i.getBoundingClientRect(); g = { c, r, sx: e.clientX, sy: e.clientY, dx: 0, dy: 0, moved: false, t: e.timeStamp }; try { c.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } });
  t.addEventListener('pointermove', (e) => { if (!g) return; g.dx = e.clientX - g.sx; g.dy = e.clientY - g.sy; if (!g.moved && Math.hypot(g.dx, g.dy) > 7) { g.moved = true; if (P) gsap.to(P, { mw: 1.6, mh: 1.08, browY: 1, duration: 0.3, overwrite: 'auto' }); } if (g.moved) gsap.set($('img', g.c), { x: g.dx, y: g.dy, zIndex: 9, position: 'relative' }); });
  const up = (e) => { if (!g) return; const { c, moved } = g, i = $('img', c); const r = i.getBoundingClientRect(); if (moved) { c.dataset.drag = 1; setTimeout(() => delete c.dataset.drag, 60); const m = W ? W.mouthPx() : { x: innerWidth / 2, y: innerHeight / 2 }, near = Math.hypot(r.left + r.width / 2 - m.x, r.top + r.height / 2 - m.y) < Math.max(130, innerHeight * 0.22); if (near && e.type === 'pointerup') { toss(c, r); gsap.set(i, { clearProps: 'x,y,zIndex,position' }); } else { if (e.pointerType === 'touch' && e.timeStamp - g.t < 600 && Math.abs(g.dy) > Math.max(36, 1.4 * Math.abs(g.dx))) step(g.dy < 0); // a quick swipe over the tray still turns the page
      gsap.to(i, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1,.6)', clearProps: 'transform,zIndex,position' }); feedIdle(); } } g = null; };
  t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
  t.addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c && !c.dataset.drag) toss(c); });
  $$('[data-feed]').forEach((b) => b.addEventListener('click', () => resetFeed(b.dataset.feed))); $('#again').addEventListener('click', () => resetFeed());
}

/* ---------------- 1% slider ---------------- */
let lastPl = 0;
function setDay(v, quiet) {
  const x = Math.pow(1.01, v - 1 + (v === 365 ? 1 : 0)), q = (v - 1) / 364; $('#one-x').textContent = x < 10 ? x.toFixed(x < 1.1 ? 2 : 1) : x.toFixed(1); $('#one-day').textContent = v; $('#days').style.setProperty('--v', q * 100 + '%'); $('#days').setAttribute('aria-valuetext', `${isAr() ? 'اليوم' : 'Day'} ${v}, ×${x.toFixed(1)}`);
  if (!W) return; const n = v < 60 ? 0 : v < 150 ? 1 : v < 240 ? 2 : v < 320 ? 3 : 4; W.O.bar.plates.forEach((p, i) => p.forEach((m) => (m.visible = i < Math.max(1, n)))); if (sceneK() === 'one') gsap.to(W, { grow: 0.58 + 0.3 * Math.pow(q, 0.75), duration: 0.5, ease: 'back.out(2)', overwrite: 'auto' });
  const strain = q; pose('lift', { browR: -0.3 - strain * 0.7, browY: 0.5 - strain * 0.4, lid: 0.05 + strain * 0.24, mw: 1.1 + strain * 0.35, mh: 0.72 + strain * 0.36, squash: -0.03 - strain * 0.05, wobble: strain * 0.35, step: 0.36 + strain * 0.14 }, { dur: 0.4, ease: 'power2.out' }); if (n !== lastPl && !quiet) { hop(0.16, 0.35); } lastPl = n;
}

/* ---------------- clusters ---------------- */
const CG = [12, 10, 11];
function setCl(i) { cl = i; if (W) { W.clu = i; W.dir = dir(); } $$('[data-cl]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.cl === i)); const o = { v: +$('#cl-g').textContent }; gsap.to(o, { v: CG[i], duration: 0.5, onUpdate: () => ($('#cl-g').textContent = Math.round(o.v)) }); if (sceneK() === 'clusters') setTheme('c' + i); }
let cr = 0;
function crunch() { const S = SAY[html.lang].crunch, b = $('#crunch'), r = b.getBoundingClientRect(); $('.tag', b).textContent = S[cr++ % S.length]; gsap.killTweensOf($$('img', b)); const k = REDUCED ? 0.3 : 1;
  gsap.timeline().to('#crunch .l', { xPercent: -17, yPercent: -5, rotate: -13, duration: 0.13, ease: 'power3.out' }).to('#crunch .r', { xPercent: 17, yPercent: 6, rotate: 12, duration: 0.13, ease: 'power3.out' }, 0).to('#crunch img', { xPercent: 0, yPercent: 0, rotate: 0, duration: 0.9 * k, ease: 'elastic.out(1,.5)' }, 0.42);
  burst({ x: r.left + r.width / 2, y: r.top + r.height * 0.48 }, 26, ['#f3dcae', '#c98a45', '#fff0d2', '#8f4a1c'], 1.5); }

/* ---------------- DOM motion: starts by itself when a section arrives ---------------- */
let ctx, dayTl = null, dayTw = null, dayUser = false, bowlOn = false;
const dayDist = () => Math.max(1, $('.track').scrollWidth - innerWidth);
let dayGoal = 0, dayWait = null, snapT;
/* every resting place has a card in the middle of the screen (first and last sit at the ends) */
const dayStops = () => {
  const w = innerWidth, D = dayDist(), T = $('.track'), full = T.scrollWidth, mid = (e) => (isAr() ? full - e.offsetLeft - e.offsetWidth / 2 : e.offsetLeft + e.offsetWidth / 2);
  return [0, ...$$('figure.dcard', T).map((e) => clamp(0, 1, (mid(e) - w / 2) / D)), 1].filter((p, i, a) => !i || p - a[i - 1] > 0.03);
};
function dayTo(p, dur = 0.7, ease = 'power3.out') { dayGoal = clamp(0, 1, p); dayTw?.kill(); dayTw = gsap.to(dayTl, { progress: dayGoal, duration: REDUCED ? 0.01 : dur, ease }); }
const dayNext = (n) => { const a = dayStops(); return n > 0 ? a.find((p) => p > dayGoal + 0.01) ?? 1 : a.findLast((p) => p < dayGoal - 0.01) ?? 0; };
const daySnap = (p) => dayTo(dayStops().reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a)));
function dayBy(px) {
  dayUser = true; dayWait?.kill(); dayTw?.kill(); dayTl.progress(clamp(0, 1, dayTl.progress() + px / dayDist())); dayGoal = dayTl.progress();
  clearTimeout(snapT); snapT = setTimeout(() => daySnap(dayGoal), 160);
}
function dayPlay(first = true) {
  dayWait?.kill(); if (dayUser || REDUCED || dayGoal > 0.995) return;
  dayWait = gsap.delayedCall(first ? 1.5 : 2.3, () => { dayTo(dayNext(1), 0.95, 'power3.inOut'); dayPlay(false); });
}
function bindDay() {
  const s = $('.day-s'); let g = null;
  s.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; g = { x: e.clientX, y: e.clientY, dx: 0, from: dayGoal, on: false }; });
  addEventListener('pointermove', (e) => { if (!g) return; const dx = e.clientX - g.x; if (!g.on && Math.abs(dx) < 6) return; if (!g.on && Math.abs(e.clientY - g.y) > Math.abs(dx)) return void (g = null); g.on = true; g.dx += dx; g.x = e.clientX; dayBy(-dx * dir()); }, { passive: true });
  const up = () => { if (g?.on) { clearTimeout(snapT); const v = -g.dx * dir(); if (Math.abs(v) > 30) { dayGoal = g.from; dayTo(Math.abs(v) > innerWidth * 0.5 ? dayStops().reduce((a, b) => (Math.abs(b - dayTl.progress()) < Math.abs(a - dayTl.progress()) ? b : a)) : dayNext(v)); } else daySnap(dayGoal); } g = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $$('[data-day]').forEach((b) => b.addEventListener('click', () => { dayUser = true; dayWait?.kill(); dayTo(dayNext(+b.dataset.day)); }));
}
const vid = $('#seq'), steps = $$('.mk-l li');
function bowlAt(q) { $('#sec').textContent = String(Math.min(59, Math.round(q * 59))).padStart(2, '0'); const k = q < 0.33 ? 0 : q < 0.55 ? 1 : 2; steps.forEach((e, i) => e.classList.toggle('on', portrait() ? i === k : i <= k)); $('.mk-o').classList.toggle('done', q > 0.88); }
function bowl(on) { bowlOn = on; if (!on) return vid.pause(); if (REDUCED) { vid.currentTime = 99; return bowlAt(1); } vid.currentTime = 0; bowlAt(0); vid.play().catch(() => { bowlOn = false; vid.poster = 'assets/video/bowl-end.webp'; vid.load(); bowlAt(1); }); }

function motion() {
  ctx?.revert(); dayTw?.kill(); ctx = gsap.context(() => {
    const d = dir(), ar = isAr();
    // hero: the word blows apart as we fall into O
    const hw = `[data-u=hero] .word-${ar ? 'ar' : 'en'}`; blow = gsap.timeline({ paused: true }).to('.hero-copy', { autoAlpha: 0, y: -40, duration: 0.2 }, 0);
    $$(`${hw} .lt, ${hw} .fl-b`).forEach((e, i, a) => blow.to(e, { x: (i - a.length * 0.7) * 520 * (ar ? -1 : 1), y: (i % 2 ? 1 : -1) * 900, rotate: (i % 2 ? 1 : -1) * 34, transformOrigin: '50% 50%', duration: 0.74, ease: 'power2.in' }, 0.02));
    // headings
    $$('.solid h2').forEach((h) => { const s = new SplitText(h, { type: ar ? 'words' : 'words,chars', wordsClass: 'w' }); gsap.from(ar ? s.words : s.chars, { yPercent: 70, scaleY: 0.2, opacity: 0, transformOrigin: '50% 100%', duration: 0.7, stagger: ar ? 0.05 : 0.014, ease: 'elastic.out(1,.75)', scrollTrigger: { trigger: h.closest('section'), start: 'top 70%' } }); });
    // one bowl, made in real time
    ScrollTrigger.create({ trigger: '#make', start: 'top 55%', end: 'bottom 45%', onToggle: (s) => bowl(s.isActive) });
    gsap.from('.mk-o', { scale: 0.45, rotate: -14 * d, duration: 0.9, ease: 'back.out(1.4)', scrollTrigger: { trigger: '#make', start: 'top 70%' } });
    gsap.from('.card', { y: 120, rotate: (i) => (i - 1) * 7, opacity: 0, stagger: 0.07, duration: 0.8, ease: 'back.out(1.3)', scrollTrigger: { trigger: '#recipes', start: 'top 60%' }, clearProps: 'transform' });
    gsap.from('.more li', { x: 50 * d, opacity: 0, stagger: 0.07, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: '.more', start: 'top 98%' } });

    // O's day: walks itself from sunrise to lights out; drag, swipe or tap the arrows to take over
    const tr = $('.track'), sun = $('.sun'), sp = { t: 0 }, ems = $$('.dcard em'); ems.forEach((e) => { e._on = false; gsap.set(e, { scale: 0 }); }); dayUser = false; dayGoal = 0; dayWait?.kill();
    dayTl = gsap.timeline({ paused: true });
    dayTl.to(sp, { t: 1, ease: 'none', duration: 1, onUpdate: () => { const t = sp.t, x = ar ? 1 - t : t; gsap.set(tr, { x: -dayDist() * d * t }); gsap.set(sun, { x: x * (innerWidth * 1.1) - innerWidth * 0.12, y: innerHeight * (0.72 - Math.sin(t * Math.PI) * 0.66), rotate: t * 220 * d }); ems.forEach(tick); } }, 0);
    [['#5a4a8c', 0.1], ['#f0955a', 0.26], ['#4fa8c9', 0.42], ['#3a90b8', 0.55], ['#e2602c', 0.72], ['#5b2456', 0.86], ['#141736', 0.98]].forEach(([c, t], i, a) => dayTl.to('#day', { backgroundColor: c, ease: 'none', duration: t - (a[i - 1]?.[1] ?? 0) }, a[i - 1]?.[1] ?? 0));
    dayTl.fromTo(sun, { backgroundColor: '#ffb067' }, { backgroundColor: '#ffe08a', duration: 0.4, ease: 'none' }, 0).to(sun, { backgroundColor: '#ff7a3a', duration: 0.32, ease: 'none' }, 0.42).to(sun, { backgroundColor: '#fdf0e0', duration: 0.2, ease: 'none' }, 0.78);
    function tick(e) { const r = e.parentNode.getBoundingClientRect(), c = r.left + r.width / 2, on = ar ? c > innerWidth * 0.25 : c < innerWidth * 0.75; if (on !== e._on) { e._on = on; gsap.to(e, { scale: on ? 1 : 0, duration: 0.45, ease: 'back.out(2.4)', overwrite: true }); } }
    dayTl.progress(0.0001);
    ScrollTrigger.create({ trigger: '#day', start: 'top 40%', end: 'bottom 60%', onToggle: (s) => (s.isActive ? dayPlay() : dayWait?.kill()) });

    // strips drift on their own
    const loop = (el, w, sp2) => { if (!REDUCED) gsap.fromTo(el, { x: 0 }, { x: () => -w() * d, duration: w() / sp2, ease: 'none', repeat: -1 }); };
    loop('.strip', () => ($('.strip').scrollWidth + parseFloat(getComputedStyle($('.strip')).columnGap)) / 2, 70); loop('.mq span', () => $('.mq span').offsetWidth / 4, 95);
    gsap.from('.shelves li', { y: -60, rotate: () => gsap.utils.random(-12, 12), opacity: 0, stagger: 0.05, duration: 0.8, ease: 'bounce.out', scrollTrigger: { trigger: '#find', start: 'top 50%' } });
    gsap.from('.crunch', { scale: 0.4, rotate: 40, opacity: 0, duration: 0.8, ease: 'back.out(1.5)', scrollTrigger: { trigger: '#clusters', start: 'top 55%' } });
  });
}
const vids = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause())), { rootMargin: '10%' }); if (!REDUCED) $$('video:not(#seq)').forEach((v) => vids.observe(v));

function rebuild() { const k = STOPS[stopAt(scrollY_())]?.k, rest = booted && !anim && k && !roomyAt(k); bg.resize(); W?.resize(); buildScenes(); buildSolid(); if (rest && lenis) lenis.scrollTo(STOPS.find((s) => s.k === k).y0, { immediate: true, force: true }); if (hold) return; direct(scrollY_(), true); if (!anim) W?.snap(); chrome(scrollY_()); }
const roomyAt = (k) => { const s = STOPS.find((q) => q.k === k); return s.y1 - s.y0 > 6; };
ScrollTrigger.addEventListener('refresh', () => rebuild());

/* ---------------- frame ---------------- */
let ly = 0; const raw = { x: 0, y: 0 };
function frame(t, dtms) {
  const y = scrollY_(); const v = (y - ly) / Math.max(1, dtms) * 1000; if (y !== ly && !anim) way = y > ly ? 1 : -1; ly = y; if (W) { W.vel += (v - W.vel) * 0.15; W.ptr.x += (raw.x - W.ptr.x) * 0.12; W.ptr.y += (raw.y - W.ptr.y) * 0.12; }
  if (y !== frame.y) { frame.y = y; still = 0; scene(y); chrome(y); } else if ((still += dtms) > 130) { still = -400; settle(y); }
  if (bowlOn && vid.duration) bowlAt(vid.currentTime / vid.duration);
  if (!W || W.active) { bg.s.y = -y / innerHeight * 0.12; bg.frame(t); } if (W) W.frame(performance.now()); placeBubble();
}

/* ---------------- input ---------------- */
function bind() {
  addEventListener('pointermove', (e) => { let cx = 0.5, cy = 0.45; if (W && W.now.os > 0.1) { cx = (W.now.ox + 1) / 2; cy = (1 - W.now.oy) / 2 - 0.12; } raw.x = clamp(-1, 1, (e.clientX / innerWidth - cx) * 2.1); raw.y = clamp(-1, 1, -(e.clientY / innerHeight - cy) * 2.1); if (W?.dragging) { W.drag += (e.clientX - W.dragging) * 0.012; W.dragV = (e.clientX - W.dragging) * 0.5; W.dragging = e.clientX; } }, { passive: true });
  if (matchMedia('(hover: none)').matches) { let n = 0; setInterval(() => { n++; raw.x = Math.sin(n * 1.7) * 0.6; raw.y = Math.cos(n * 1.1) * 0.35; }, 1700); }
  addEventListener('pointerdown', (e) => { if (!W || e.target.closest('a,button,input,.solid')) return; if (['trio', 'apple', 'choco', 'banana', 'clusters'].includes(sceneK())) W.dragging = e.clientX; });
  ['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, () => W && (W.dragging = 0)));
  let pk = 0; addEventListener('click', (e) => { if (!W || e.target.closest('a,button,input,.solid') || !W.hitO(e.clientX, e.clientY)) return; const L = SAY[html.lang].poke; say(L[pk % L.length], 1500); burst({ x: e.clientX, y: e.clientY }, 8, ['#fdf0e0', '#17120f'], 0.7);
    const m = [() => hop(0.75), () => gsap.fromTo(P, { ry: 0 }, { ry: Math.PI * 2 * (pk % 2 ? 1 : -1), duration: 1, ease: 'back.inOut(1.2)', onComplete: () => (P.ry = 0) }), () => gsap.timeline().to(P, { lidL: 0.94, browA: 1, duration: 0.12 }).to(P, { lidL: 0, browA: 0, delay: 0.7, duration: 0.2 }), () => gsap.timeline().to(P, { squash: -0.32, mw: 1.6, duration: 0.1 }).to(P, { squash: 0, mw: 1, duration: 1.1, ease: 'elastic.out(1.2,.3)' }), () => gsap.timeline().to(P, { talk: 1, lid: 0.5, low: 0.6, duration: 0.15 }).to(P, { talk: 0, lid: 0.06, low: 0, delay: 0.8, duration: 0.25 })]; m[pk % m.length](); pk++; });
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const h = a.getAttribute('href').slice(1); goScene(h === 'flavours' ? 'trio' : h); }));
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => goScene(b.dataset.go)));
  $('.trio').style.pointerEvents = 'none'; $$('.card').forEach((c) => c.addEventListener('click', () => { const o = c.getAttribute('aria-expanded') !== 'true'; $$('.card').forEach((k) => k.setAttribute('aria-expanded', k === c && o)); }));
  $('#days').addEventListener('input', (e) => setDay(+e.target.value)); $$('[data-cl]').forEach((b) => b.addEventListener('click', () => setCl(+b.dataset.cl))); $('#crunch').addEventListener('click', crunch);
  let py = 0; addEventListener('scroll', () => { const y = scrollY_(), dn = y > py + 4, up = y < py - 4; if (dn || up) { $('#top').classList.toggle('away', dn && y > innerHeight * 0.5); py = y; } }, { passive: true });
  $('#lang').addEventListener('click', switchLang); bindDay(); if (lenis) bindSteps();
}
async function switchLang() {
  if (!booted) return; if (introT?.isActive()) endIntro(); const k = STOPS[stopAt(scrollY_())].k;
  await wipe(async () => {
    ctx?.revert(); applyLang(isAr() ? 'en' : 'ar'); labels(); tray(); if (W) W.dir = dir();
    gsap.killTweensOf(['.uw', '.trio', '.fl', '.dv', '.rail']); gsap.set('.uw, .trio, .fl, .rail', { autoAlpha: 0 }); gsap.set('.dv', { opacity: 0 }); U = null; panel = null; said = false;
    await document.fonts.ready; heroFlip(true); motion(); ScrollTrigger.refresh(); setCl(cl); land(k);
  });
}

/* hello → wello. One letter, both languages. */
function heroFlip(done) {
  const w = `[data-u=hero] .word-${isAr() ? 'ar' : 'en'}`; gsap.set(`${w} .fl-a`, { scaleY: done ? 0 : 1, opacity: done ? 0 : 1 }); gsap.set(`${w} .fl-b`, { scaleY: done ? 1 : 0, opacity: done ? 1 : 0 }); if (done) return null;
  return gsap.timeline().to(`${w} .fl-a`, { scaleY: 0, duration: 0.2, ease: 'power3.in' }).set(`${w} .fl-a`, { opacity: 0 }).set(`${w} .fl-b`, { opacity: 1 }).to(`${w} .fl-b`, { scaleY: 1, duration: 0.95, ease: 'elastic.out(1.15,.42)' });
}
let introT = null;
function endIntro() { introT.progress(1, true); introT = null; $('#loader').style.display = 'none'; heroFlip(true); if (W) { gsap.killTweensOf(W, 'grow'); W.grow = 1; } }
function intro() {
  const w = `[data-u=hero] .word-${isAr() ? 'ar' : 'en'}`, L = $('#loader'), o = { r: 0 }, R = Math.hypot(innerWidth, innerHeight) * 0.75; L.style.setProperty('--r', '0px'); L.classList.add('open');
  heroFlip(false); const flip = () => { heroFlip(false); P && gsap.timeline().to(P, { squash: -0.12, duration: 0.12 }).to(P, { squash: 0, duration: 0.7, ease: 'elastic.out(1.1,.4)' }); };
  const lt = [`${w} .fl-a > g, ${w} .fl-a > path`, ...$$(`${w} .lt`)]; if (W) W.grow = REDUCED ? 1 : 0.001;
  const T = (introT = gsap.timeline({ onComplete: () => (L.style.display = 'none') })), ready = () => { ScrollTrigger.refresh(); booted = true; lenis?.start(); };
  T.to('.ld', { scale: 0.7, opacity: 0, duration: 0.3, ease: 'power2.in' }).to(o, { r: R, duration: REDUCED ? 0.01 : 1.1, ease: 'power3.inOut', onUpdate: () => L.style.setProperty('--r', o.r + 'px') }, '<.1');
  if (!REDUCED) { const svg = $(`${w} svg`); T.from(svg, { yPercent: 34, scaleY: 0.35, opacity: 0, transformOrigin: '50% 100%', duration: 1, ease: 'elastic.out(1,.62)' }, 0.55); if (W) T.to(W, { grow: 1, duration: 0.95, ease: 'back.out(1.7)' }, 0.95).add(() => { hop(0.8, 0.8); pose('wave', { browY: 0.9, tap: 1, mw: 1.15 }); }, 1.15);
    T.from('.hero-copy > *', { y: 46, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out' }, 1.1).from('#top > *', { y: -40, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out', clearProps: 'all' }, 1.1).add(flip, 2.35).add(() => scrollY_() < innerHeight * 0.3 && pose('idle', { browY: 0.3 }), 3.3); }
  else heroFlip(true);
  T.add(ready, REDUCED ? 0.1 : 1.7);
}

(async function boot() {
  gsap.ticker.lagSmoothing(500, 33); setLd(18);
  try { const { createWorld } = await import('./world.js'); W = await createWorld($('#gl'), (p) => setLd(20 + p * 62)); P = W.O.pose; W.dir = dir(); thumbs = W.thumbs(); } catch (e) { console.info('3D stage unavailable:', e.message); html.classList.add('no3d'); W = null; }
  await document.fonts.ready; bind(); bindFeed(); tray(); setCl(0); window.scrollTo(0, 0);
  if (!REDUCED) lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t, d) => { lenis?.raf(t * 1000); frame(t, d); });
  motion(); rebuild(); setDay(1, true); scene(0, true); setLd(100); await wait(REDUCED ? 50 : 650); ScrollTrigger.refresh(); intro();
  window.__w = { get W() { return W; }, at, goScene, step, lenis, get scene() { return sceneK(); }, get stops() { return STOPS; }, get busy() { return !!anim || hold; }, get day() { return dayTl.progress(); }, toss, setCl, setDay, switchLang, say, hop, pose };
})();
