// models.js — The models of everything the player picks up, carries, plays with or rows
// Part of Na Selo. Files share one global scope and load in order (see index.html).
// MODELS[name](...) builds one, the same size and about the same origin as the plain
// shape it stands in for. Only items.js calls these: it joins the parts into a
// few meshes and keeps one copy however many are lying about.
'use strict';

const MODELS = (() => {
const MADE = {}, THREE = KIT.shapes;
const item = (id, make) => { MADE[id] = make; };
const { TAU, clamp, mix, step, rng, M, glass, art, ballSkin, warp, rough, blob, surf, rbox, lathe, rod, tube, ring, shape, plate, arc, flag, paint, shade, add, group } = KIT;
const hex = c => '#' + c.toString(16).padStart(6, '0');
const G = () => new THREE.Group(), H = Math.PI / 2;

// ---------- shared pieces ----------
const oak = () => M('wood', 0xb07a44), darkOak = () => M('wood', 0x6e4426), pale = () => M('wood', 0xd9b482), steel = () => M('steel', 0xc6ccd2), iron = () => M('iron', 0x565a60);
const brass = () => M('steel', 0xd9a83e, { rough: 1.1 }), hide = (c = 0x7a4524) => M('leather', c), linen = c => M('cloth', c, { sheen: 0.3 }), cord = () => M('straw', 0xc9a66a, { tile: 0.3 });
const leafGeo = (len, wide, curl = 0.25) => surf(8, 6, (u, v) => { const w = Math.sin(Math.pow(u, 0.8) * Math.PI) * wide, k = v * 2 - 1; return [u * len, Math.sin(u * 2.4) * len * curl + Math.abs(k) * w * 0.35, k * w]; });
const leafM = (c = 0x5f9a3c) => M('leaf', c, { side: 1, rough: 1 });
const leafAt = (g, len, wide, p, r, c, curl) => add(g, leafGeo(len, wide, curl), leafM(c), p, r);
function wrapCord(g, r, y, turns = 3, t = 0.006) { for (let i = 0; i < turns; i++) add(g, ring(r, t, TAU, 6, 24), cord(), [0, y + (i - (turns - 1) / 2) * t * 1.9, 0], [H, 0, 0]); }
// an open vessel with real thickness: [radius, height] up the outside, then back down the inside
const bowl = (out, wall, seg = 40) => lathe([[0, out[0][1]], ...out, ...[...out].reverse().map(([r, y], i) => [Math.max(0, r - wall), Math.max(y, out[0][1] + wall) + (i ? 0 : 0)]), [0, out[0][1] + wall]], seg);
function petals(g, n, len, wide, m, lift, y = 0, turn = 0, colours) {
  for (let i = 0; i < n; i++) {
    const b = group(g, [0, y, 0], [0, turn + i / n * TAU, 0]);
    const geo = surf(7, 6, (u, v) => { const k = v * 2 - 1, w = Math.sin(Math.pow(u, 0.65) * Math.PI * 0.93) * wide; return [u * len, Math.sin(u * 1.8) * len * lift + k * k * w * 0.45, k * w]; });
    if (colours) paint(geo, x => shade(colours[0], colours[1], x / len));
    add(b, geo, m);
  }
}
const petalM = () => M('fruit', 0xffffff, { side: 1, rough: 2, bump: 0.5 });
// kinds of bloom, so a bunch is not one flower seven times
function bloom(g, kind, colour, p, up, s = 1) {
  const b = group(g, p, [0, 0, 0], s), deep = new THREE.Color(colour).multiplyScalar(0.55), light = new THREE.Color(colour).lerp(new THREE.Color(0xffffff), 0.35);
  if (up) b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...up).normalize());
  if (kind === 'rose') for (const [n, l, w, k, y] of [[6, 0.075, 0.036, 0.45, 0], [5, 0.056, 0.032, 0.95, 0.006], [4, 0.038, 0.026, 1.5, 0.012], [3, 0.022, 0.018, 2.2, 0.018]]) petals(b, n, l, w, petalM(), k, y, n, [deep, light]);
  else if (kind === 'poppy') { petals(b, 5, 0.09, 0.05, petalM(), 0.5, 0, 0, [deep, colour]); add(b, blob(0.017, 3), M('fruit', 0x39401f), [0, 0.02, 0]); for (let i = 0; i < 14; i++) add(b, blob(0.0035, 1), M('plain', 0x2a2018), [Math.cos(i * 2.4) * 0.027, 0.025, Math.sin(i * 2.4) * 0.027]); }
  else { petals(b, 14, 0.085, 0.016, petalM(), 0.18, 0, 0, [colour, light]); petals(b, 14, 0.07, 0.014, petalM(), 0.34, 0.005, 0.2, [colour, light]); add(b, rough(blob(0.026, 4), 0.004, 260), M('fruit', 0xe8a51e, { rough: 2.5 }), [0, 0.01, 0], [0, 0, 0], [1, 0.6, 1]); }
  add(b, lathe([[0, -0.02], [0.008, -0.018], [0.018, 0.002], [0, 0.004]], 10), M('leaf', 0x4e7f34), [0, -0.002, 0]);
  return b;
}
const stem = (g, pts, r = 0.006, c = 0x5d8f3a) => add(g, tube(pts, r, 14, false, 7), M('leaf', c));

// ==================== food ====================
const crustGeo = (w, h, d) => surf(28, 40, (u, v) => {
  const a = v * TAU, end = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 5)), 0.35), c = Math.cos(a), s = Math.sin(a), top = s > 0;
  const x = Math.sign(c) * Math.pow(Math.abs(c), top ? 0.85 : 0.35) * w * (top ? 1.08 : 0.94), y = top ? s * h * 1.05 : -Math.pow(-s, 0.35) * h * 0.72;
  return [x * end, y * (0.35 + 0.65 * end), (u - 0.5) * d];
}, true);
function loaf(g, w, h, d, cuts = 3) {
  const geo = rough(crustGeo(w, h, d), w * 0.05, 22, 3);
  paint(geo, (x, y, z) => { let k = 9; for (let i = 0; i < cuts; i++) k = Math.min(k, Math.abs(z - (i - (cuts - 1) / 2) * d * 0.24 - x * 0.45)); const cut = y > h * 0.55 ? step(d * 0.055, d * 0.02, k) : 0; return shade(shade(0xf0c483, 0xa65a1e, step(-h * 0.6, h * 0.9, y)), 0xf6dcae, cut); });
  warp(geo, (x, y, z) => { let k = 9; for (let i = 0; i < cuts; i++) k = Math.min(k, Math.abs(z - (i - (cuts - 1) / 2) * d * 0.24 - x * 0.45)); return [x, y - (y > h * 0.5 ? h * 0.1 * step(d * 0.05, 0, k) : 0), z]; });
  return add(g, geo, M('crust', 0xffffff));
}
function slice(g, s = 1) {
  const pts = [...arc(0.045, 0.045, 0.045, -0.5, H, 8), ...arc(-0.045, 0.045, 0.045, H, Math.PI + 0.5, 8), [-0.074, -0.055], [-0.066, -0.066], [0.066, -0.066], [0.074, -0.055]];
  add(g, plate(pts, 0.022, 0.004), M('crust', 0xb06a2a));
  add(g, plate(pts.map(([x, y]) => [x * 0.9, y * 0.9 + 0.001]), 0.0236, 0.001), M('crumb', 0xf6e6c2));
}
function breadLoaf() {
  const g = G(), l = group(g, [0, 0, 0], [0.12, 0.62, 0]);
  const body = group(l, [0, 0, -0.03]); loaf(body, 0.082, 0.088, 0.27);
  const a = group(l, [0.004, 0.0, 0.112], [-0.1, 0, 0]); slice(a);
  const b = group(l, [0.014, -0.02, 0.17], [-0.48, 0.08, 0]); slice(b);
  return g;
}
item('bread', breadLoaf);
item('sushi', () => {
  const g = G(), R = rng(7);
  add(g, rbox(0.44, 0.024, 0.28, 0.008), M('wood', 0xd2a469, { clear: 0.35, clearRough: 0.4 }));
  for (const x of [-0.14, 0.14]) add(g, rbox(0.03, 0.03, 0.26, 0.006), darkOak(), [x, -0.026, 0]);
  const riceM = M('fruit', 0xfbf8ee, { rough: 1.6 }), nori = M('leather', 0x15231b, { tile: 0.4, rough: 0.8 });
  const grain = new THREE.CapsuleGeometry(0.0032, 0.005, 3, 6);
  const rice = (p, r, n, y) => { for (let i = 0; i < n; i++) { const a = R() * TAU, k = Math.sqrt(R()) * r; add(p, grain, riceM, [Math.cos(a) * k, y + R() * 0.003, Math.sin(a) * k], [R() * 3, R() * 3, R() * 3]); } };
  for (const [x, z, c] of [[-0.15, -0.075, 0xf4814e], [-0.045, -0.08, 0xa82036], [0.06, -0.072, 0xf4814e], [-0.1, 0.022, 0x9fca6c], [0.005, 0.026, 0xa82036]]) {
    const m = group(g, [x, 0.036, z], [0, x * 9, 0]);
    add(m, lathe([[0.04, -0.025], [0.046, -0.025], [0.047, 0], [0.046, 0.025], [0.041, 0.024]], 28), nori);
    add(m, rod(0.0415, 0.0415, 0.046, 26), riceM); rice(m, 0.036, 46, 0.0235);
    add(m, rough(rbox(0.022, 0.05, 0.02, 0.006), 0.002, 90), M('fruit', c, { rough: 0.7, clear: 0.6 }), [0, 0.0045, 0], [0, 0.4, 0]);
  }
  for (const [x, z, t] of [[0.15, -0.06, 0.1], [0.152, 0.01, -0.06]]) {          // nigiri: salmon over rice
    const n = group(g, [x, 0.03, z], [0, t, 0]);
    add(n, rough(rbox(0.095, 0.03, 0.042, 0.014), 0.003, 80), riceM); 
    add(n, paint(warp(rbox(0.112, 0.012, 0.05, 0.005, 5), (a, b, c) => [a, b - a * a * 5, c]), (a, b, c) => Math.abs(((a * 1.6 + c + 1) * 62) % 1 - 0.5) < 0.12 ? 0xffd9bd : 0xf47c46), M('fruit', 0xffffff, { rough: 0.7, clear: 0.8 }), [0, 0.022, 0]);
  }
  for (let i = 0; i < 5; i++) add(g, surf(6, 10, (u, v) => { const a = v * 4.4 + i; return [Math.cos(a) * (0.012 + u * 0.018), u * 0.02 + Math.sin(a * 3) * 0.003, Math.sin(a) * (0.012 + u * 0.018)]; }), M('fruit', 0xf6bfb0, { side: 1, clear: 0.5 }), [0.165 + (i % 2) * 0.016, 0.014 + i * 0.002, 0.085 + (i % 3) * 0.01]);
  add(g, rough(lathe([[0, 0], [0.024, 0.002], [0.017, 0.02], [0, 0.03]], 18, 5), 0.004, 90), M('fruit', 0x9dbb4b, { rough: 2.4 }), [-0.17, 0.012, 0.092]);
  for (const z of [0.108, 0.122]) add(g, new THREE.CylinderGeometry(0.0032, 0.005, 0.25, 8), M('wood', 0x8a2f22, { clear: 0.6 }), [0.0, 0.018, z], [0, 0.03, H]);
  return g;
});
item('cake', () => {
  const g = G(), sponge = M('crumb', 0xf0c987, { tile: 0.8 }), icing = M('plain', 0xf7a8bb, { rough: 0.42, clear: 0.3 }), cream = M('plain', 0xfff8ec, { rough: 0.5 });
  add(g, lathe([[0, -0.045], [0.128, -0.045], [0.134, -0.04], [0.126, -0.036], [0, -0.036]], 48), M('ceramic', 0xf6f8fa, { clear: 0.8 }));
  const cut = 0.7, seg = (r, y0, y1, m, k = 0) => { const s = shape([[0, 0], ...arc(0, 0, r, cut, TAU, 44)]); const e = new THREE.ExtrudeGeometry(s, { depth: y1 - y0 - k * 2, bevelEnabled: k > 0, bevelSize: k, bevelThickness: k, bevelOffset: -k, bevelSegments: 3 }); e.rotateX(-H); e.translate(0, y0 + k, 0); add(g, e, m); };
  seg(0.096, -0.036, -0.004, sponge); seg(0.0965, -0.004, 0.003, cream); seg(0.0962, 0.003, 0.005, M('plain', 0xb3132b, { rough: 0.2 })); seg(0.096, 0.005, 0.036, sponge); seg(0.1, 0.036, 0.047, icing, 0.004);
  const skirt = surf(2, 90, (u, v) => { const a = -(cut + v * (TAU - cut)), drip = 0.012 + 0.03 * Math.pow(Math.abs(Math.sin(v * 24)), 3) * (0.6 + 0.4 * Math.sin(v * 77)); return [Math.cos(a) * (0.0995 + Math.sin(u * 3) * 0.002), 0.044 - u * drip, Math.sin(a) * 0.1]; });
  add(g, skirt, M('plain', 0xf7a8bb, { rough: 0.42, clear: 0.3, side: 1 }));
  for (let i = 0; i < 9; i++) { const a = -(cut + 0.3 + i * 0.62), p = [Math.cos(a) * 0.078, 0.047, Math.sin(a) * 0.078];
    const sw = surf(16, 24, (u, v) => { const b = v * TAU, r = 0.017 * (1 - u) * (1 + 0.2 * Math.cos(b * 6 + u * 7)); return [Math.cos(b) * r, u * 0.024, Math.sin(b) * r]; }, true); add(g, sw, cream, p);
    if (i % 2 === 0) { add(g, blob(0.0125, 5), M('plain', 0xb80f22, { rough: 0.12, clear: 1 }), [p[0], 0.074, p[2]]); add(g, tube([[0, 0, 0], [0.004, 0.018, 0], [0.013, 0.032, 0.004]], 0.0011, 10), M('plain', 0x55702c), [p[0], 0.084, p[2]]); } }
  return g;
});
item('tray', () => {
  const g = G(), cup = M('ceramic', 0xfaf8f2, { clear: 0.9 });
  add(g, rbox(0.42, 0.018, 0.3, 0.008), M('wood', 0xb98a52, { clear: 0.3, clearRough: 0.4 }));
  for (const [w, d, x, z] of [[0.45, 0.018, 0, 0.152], [0.45, 0.018, 0, -0.152], [0.018, 0.3, 0.216, 0], [0.018, 0.3, -0.216, 0]]) add(g, rbox(w, 0.046, d, 0.006), darkOak(), [x, 0.008, z]);
  for (const s of [-1, 1]) add(g, tube([[0, 0, -0.055], [s * 0.03, 0.02, -0.045], [s * 0.034, 0.024, 0], [s * 0.03, 0.02, 0.045], [0, 0, 0.055]], 0.006, 24), brass(), [s * 0.22, 0.015, 0]);
  for (const [x, z, latte] of [[-0.11, -0.065, 1], [0.11, -0.065, 0]]) {
    const c = group(g, [x, 0.009, z], [0, x > 0 ? -0.6 : 2.7, 0]);
    add(c, lathe([[0, 0.004], [0.03, 0], [0.036, 0.004], [0.072, 0.014], [0.071, 0.017], [0.036, 0.008], [0, 0.007]], 40), cup);
    add(c, lathe([[0, 0.01], [0.026, 0.01], [0.029, 0.016], [0.045, 0.05], [0.051, 0.092], [0.0485, 0.093], [0.042, 0.05], [0, 0.02]], 40), cup);
    add(c, tube([[0.047, 0.078, 0], [0.074, 0.076, 0], [0.076, 0.05, 0], [0.04, 0.036, 0]], 0.0048, 20), cup);
    add(c, new THREE.CircleGeometry(0.0475, 32), art(256, 256, (q) => { const k = q.createRadialGradient(128, 128, 20, 128, 128, 128); k.addColorStop(0, latte ? '#b9783e' : '#3c1f10'); k.addColorStop(0.85, latte ? '#8f5426' : '#2a140a'); k.addColorStop(1, '#c78d50'); q.fillStyle = k; q.fillRect(0, 0, 256, 256); if (latte) { q.fillStyle = '#f7e9cf'; q.strokeStyle = '#a8662f'; for (let i = 0; i < 4; i++) { q.beginPath(); q.ellipse(128, 160 - i * 24, 66 - i * 14, 30 - i * 4, 0, 0, 7); q.fill(); q.lineWidth = 6; q.stroke(); } } }, { rough: 0.16 }), [0, 0.083, 0], [-H, 0, 0]);
  }
  add(g, lathe([[0, 0], [0.05, 0], [0.085, 0.012], [0.083, 0.015], [0.05, 0.005], [0, 0.005]], 40), cup, [0, 0.01, 0.075]);
  const cr = surf(48, 18, (u, v) => { const a = (u - 0.5) * 3.7, fat = Math.pow(Math.sin(u * Math.PI), 0.7), r = 0.03 * fat * (0.86 + 0.14 * Math.abs(Math.sin(u * 22))) + 0.002, b = v * TAU; const R = 0.045 + Math.cos(b) * r; return [Math.sin(a) * R, 0.022 + Math.sin(b) * r * 0.85, Math.cos(a) * R]; }, true);
  add(g, paint(cr, (x, y) => shade(0xe9b260, 0xa0561c, step(0.01, 0.045, y))), M('crust', 0xffffff, { clear: 0.35, clearRough: 0.3 }), [0, 0.014, 0.065]);
  return g;
});
item('mug', () => {
  const g = G();
  for (let i = 0; i < 12; i++) add(g, rbox(0.0295, 0.135, 0.013, 0.004), M('wood', [0x9a6434, 0x84522a, 0xa8713f][i % 3]), [Math.sin(i * TAU / 12) * 0.054, 0, Math.cos(i * TAU / 12) * 0.054], [0, i * TAU / 12, 0]);
  add(g, rod(0.052, 0.052, 0.012, 24), darkOak(), [0, -0.058, 0]);
  for (const y of [-0.045, 0.04]) { add(g, lathe([[0.06, -0.007], [0.0635, -0.006], [0.064, 0], [0.0635, 0.006], [0.06, 0.007]], 36), M('iron', 0x8a8e94), [0, y, 0]); add(g, blob(0.004, 2), iron(), [0, y, 0.064]); }
  add(g, tube([[0.056, 0.042, 0], [0.098, 0.044, 0], [0.108, 0.006, 0], [0.094, -0.034, 0], [0.056, -0.042, 0]], 0.0095, 30), M('wood', 0x7c4b26));
  add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 28), M('plain', 0xc07818, { rough: 0.15 }), [0, 0.03, 0]);
  const R = rng(5), foam = M('plain', 0xfff9ea, { rough: 0.85 });
  add(g, rough(lathe([[0, 0.05], [0.049, 0.054], [0.054, 0.066], [0.044, 0.084], [0.02, 0.095], [0, 0.097]], 40, 5), 0.009, 60, 2), foam);
  for (let i = 0; i < 60; i++) { const a = R() * TAU, k = Math.sqrt(R()) * 0.05; add(g, blob(0.002 + R() * 0.0045, 2), foam, [Math.cos(a) * k, 0.094 - k * k * 12, Math.sin(a) * k]); }
  add(g, lathe([[0, -0.03], [0.007, -0.026], [0.009, -0.012], [0.005, 0.012], [0.007, 0.03], [0, 0.034]], 12, 4), foam, [-0.02, 0.046, 0.06]);
  return g;
});
const veg = (g, r0, y, n, R) => { for (let i = 0; i < n; i++) { const a = R() * TAU, k = Math.sqrt(R()) * r0, p = [Math.cos(a) * k, y, Math.sin(a) * k], r = [R() * 0.7, R() * 6, R() * 0.7]; const t = i % 4;
  if (t === 0) add(g, rod(0.017, 0.016, 0.012, 14), M('fruit', 0xf07a22, { clear: 0.6 }), p, r); else if (t === 1) add(g, rough(rbox(0.03, 0.022, 0.026, 0.006), 0.003, 70), M('fruit', 0xf1d58c, { rough: 1.6, clear: 0.4 }), p, r); else if (t === 2) add(g, rough(rbox(0.034, 0.022, 0.028, 0.007), 0.006, 60), M('fur', 0x7a4026, { clear: 0.5 }), p, r); else leafAt(g, 0.022, 0.008, [p[0], y + 0.01, p[2]], r, 0x4f8f34); } };
item('stew', () => {
  const g = G(), en = M('ceramic', 0x2f4a66, { clear: 0.8 });
  add(g, bowl([[0.118, -0.075], [0.132, -0.068], [0.146, -0.02], [0.15, 0.06], [0.157, 0.072], [0.157, 0.077]], 0.011), en);
  add(g, ring(0.153, 0.0045), M('ceramic', 0xf2efe6, { clear: 0.6 }), [0, 0.0765, 0], [H, 0, 0]);
  add(g, rough(new THREE.CylinderGeometry(0.14, 0.14, 0.012, 44, 1), 0.002, 40), M('fruit', 0xa6441c, { rough: 0.5, clear: 0.9 }), [0, 0.05, 0]);
  veg(g, 0.118, 0.059, 30, rng(11));
  for (const s of [-1, 1]) add(g, tube([[s * 0.146, 0.035, -0.035], [s * 0.192, 0.042, -0.03], [s * 0.198, 0.044, 0], [s * 0.192, 0.042, 0.03], [s * 0.146, 0.035, 0.035]], 0.0085, 26), en);
  add(g, tube([[0.03, 0.05, 0.02], [0.1, 0.13, 0.03], [0.17, 0.2, 0.04]], 0.0075, 14), pale());
  return g;
});
item('supper', () => {
  const g = G(), k = M('kraft', 0xcda06a);
  add(g, rough(rbox(0.22, 0.24, 0.14, 0.008, 6), 0.007, 26, 4), k, [0, -0.01, 0]);
  add(g, warp(rbox(0.222, 0.06, 0.05, 0.005, 6), (x, y, z) => [x, y + Math.sin(x * 40) * 0.003, z + Math.sin(x * 28) * 0.004]), k, [0, 0.13, 0.016], [0.16, 0, 0]);
  add(g, rbox(0.223, 0.022, 0.012, 0.004), M('kraft', 0xb58850), [0, 0.122, 0.046], [0.16, 0, 0]);
  add(g, new THREE.CircleGeometry(0.052, 40), art(256, 256, q => { q.fillStyle = '#b8322c'; q.fillRect(0, 0, 256, 256); q.strokeStyle = '#fbeed2'; q.lineWidth = 6; q.beginPath(); q.arc(128, 128, 112, 0, 7); q.stroke(); q.fillStyle = '#fbeed2'; q.textAlign = 'center'; q.font = 'bold 44px Georgia'; q.fillText('HOT', 128, 118); q.fillText('SUPPER', 128, 164); }), [0, -0.015, 0.0765]);
  add(g, rbox(0.09, 0.07, 0.0015, 0.0005), M('paper', 0xfaf6ea), [0.05, 0.105, 0.058], [0.1, 0, 0.09]);
  return g;
});
function apple(g, p = [0, 0, 0], r = [0, 0, 0], s = 1, c = 0xb3141f, d = 0xd6a93a) {
  const a = group(g, p, r, s);
  const geo = surf(26, 36, (u, v) => { const t = u * Math.PI, b = v * TAU, k = 0.088 * (1 + 0.05 * Math.cos(b * 5) * step(0.4, 1, u)) * (1 - 0.16 * u); const q = k * Math.sin(t) * (1 + 0.12 * Math.sin(t)); return [Math.cos(b) * q, 0.1 + 0.082 * Math.cos(t) - 0.03 * Math.exp(-((q / 0.026) ** 2)) * Math.sign(Math.cos(t)), Math.sin(b) * q]; }, true);
  paint(geo, (x, y, z) => { const b = Math.atan2(z, x), streak = KIT.noise(b / TAU + 0.5, 0.5, 40, 1, 3); return shade(c, d, step(0.35, 1, (Math.cos(b - 0.8) * 0.5 + 0.3) * (y / 0.18) + streak * 0.35 - 0.3) + step(0.022, 0, Math.hypot(x, z)) * 0.8); });
  add(a, geo, M('fruit', 0xffffff, { clear: 0.7, clearRough: 0.2 }));
  add(a, tube([[0, 0.145, 0], [0.003, 0.18, 0.002], [0.016, 0.212, 0.004]], 0.0045, 10), M('bark', 0x6b4a2a));
  leafAt(a, 0.075, 0.021, [0.006, 0.186, 0.002], [0.2, 0.3, 0.1], 0x5b9438);
  return a;
}
item('apple', () => { const g = G(); apple(g); return g; });
function tomato(g, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  const a = group(g, p, r, s);
  add(a, paint(surf(26, 48, (u, v) => { const t = u * Math.PI, b = v * TAU, q = Math.sin(t) * 0.116 * (1 + 0.055 * Math.cos(b * 6) * (0.4 + 0.6 * Math.abs(Math.cos(t)))); return [Math.cos(b) * q, 0.068 + 0.068 * Math.cos(t) - 0.02 * Math.exp(-((q / 0.035) ** 2)) * Math.sign(Math.cos(t)), Math.sin(b) * q]; }, true), (x, y, z) => shade(0xd8281a, 0xe8962e, step(0.06, 0.02, Math.hypot(x, z)) * step(0.05, 0.1, y) * 0.9)), M('fruit', 0xffffff, { clear: 0.9, clearRough: 0.08, bump: 0.3 }));
  for (let i = 0; i < 6; i++) leafAt(a, 0.062, 0.011, [0, 0.12, 0], [0, i * TAU / 6, 0.02], 0x4c8230, 0.35);
  add(a, tube([[0, 0.118, 0], [0.002, 0.14, 0], [0.012, 0.16, 0.004]], 0.006, 8), M('leaf', 0x5b8c38));
}
item('tomato', () => { const g = G(); tomato(g); return g; });
item('tin', () => {
  const g = G(), side = art(1024, 128, (q, w, h) => { q.fillStyle = '#b3242a'; q.fillRect(0, 0, w, h); q.strokeStyle = '#e9bd55'; q.lineWidth = 5; for (const y of [9, h - 9]) { q.beginPath(); q.moveTo(0, y); q.lineTo(w, y); q.stroke(); } for (let i = 0; i < 8; i++) { const x = i * 128 + 64; q.beginPath(); for (let a = 0; a < 15; a += 0.2) q.lineTo(x + Math.cos(a) * a * 2.4, 64 + Math.sin(a) * a * 2.4); q.stroke(); q.beginPath(); q.arc(x + 64, 64, 9, 0, 7); q.stroke(); } }, { rough: 0.32, metal: 0.35 });
  add(g, new THREE.CylinderGeometry(0.16, 0.16, 0.13, 48, 1, true), side, [0, 0.072, 0]);
  add(g, ring(0.159, 0.004), brass(), [0, 0.007, 0], [H, 0, 0]);
  add(g, lathe([[0.166, 0.122], [0.167, 0.15], [0.164, 0.156], [0.15, 0.158], [0.146, 0.155], [0.1, 0.156], [0, 0.156]], 48), M('steel', 0xe0b04a));
  add(g, new THREE.CircleGeometry(0.142, 48), art(512, 512, q => { q.fillStyle = '#b3242a'; q.fillRect(0, 0, 512, 512); q.strokeStyle = '#efc766'; q.lineWidth = 9; for (const r of [238, 170]) { q.beginPath(); q.arc(256, 256, r, 0, 7); q.stroke(); } for (let i = 0; i < 16; i++) { q.save(); q.translate(256, 256); q.rotate(i * TAU / 16); q.beginPath(); q.arc(0, -204, 17, 0, 7); q.stroke(); q.restore(); } q.fillStyle = '#efc766'; for (let i = 0; i < 6; i++) { q.save(); q.translate(256, 256); q.rotate(i * TAU / 6); q.beginPath(); q.ellipse(0, -72, 32, 66, 0, 0, 7); q.fill(); q.restore(); } q.fillStyle = '#b3242a'; q.beginPath(); q.arc(256, 256, 30, 0, 7); q.fill(); }, { rough: 0.3, metal: 0.3 }), [0, 0.1575, 0], [-H, 0, 0]);
  for (const [x, z, t] of [[0.23, 0.06, 0.4], [0.2, 0.14, 2]]) { const c = surf(14, 20, (u, v) => { const a = v * TAU, r = 0.036 * Math.sin(u * Math.PI); return [(u - 0.5) * 0.09, 0.02 + Math.cos(a) * r * 0.55 - Math.abs(u - 0.5) * 0.028, Math.sin(a) * r * 0.55 + (0.5 - Math.abs(u - 0.5)) * 0.05]; }, true); add(g, c, M('crust', 0xe0a350), [x, 0.004, z], [0, t, 0]); }
  add(g, rbox(0.075, 0.001, 0.013, 0.0004), M('paper', 0xffffff), [0.16, 0.004, 0.19], [0, 0.5, 0]);
  return g;
});
item('spice', (n = 0) => {
  const [tone, label] = [[0xe0781c, 'Turmeric'], [0xc83a1c, 'Paprika'], [0xe0b02c, 'Mustard'], [0x8a6432, 'Cumin']][n % 4];
  const g = G();
  add(g, lathe([[0, 0.008], [0.06, 0.008], [0.062, 0.02], [0.062, 0.092], [0, 0.1]], 32), M('soil', tone, { tile: 0.12, rough: 1 }));
  add(g, lathe([[0, 0.002], [0.062, 0.002], [0.069, 0.01], [0.07, 0.115], [0.062, 0.132], [0.06, 0.15]], 40), glass(0xe4f2ee, 0.26));
  add(g, lathe([[0, 0.168], [0.056, 0.168], [0.063, 0.163], [0.064, 0.14], [0.06, 0.138]], 36), M('wood', 0xc49a64));
  add(g, new THREE.CylinderGeometry(0.0712, 0.0712, 0.055, 32, 1, true, -0.7, 2.2), art(512, 192, (q, w, h) => { q.fillStyle = '#f6ecd2'; q.fillRect(0, 0, w, h); q.strokeStyle = '#8a3a1c'; q.lineWidth = 7; q.strokeRect(12, 12, w - 24, h - 24); q.fillStyle = '#5b2413'; q.textAlign = 'center'; q.font = 'italic bold 78px Georgia'; q.fillText(label, w / 2, 120); }), [0, 0.062, 0]);
  wrapCord(g, 0.0635, 0.13, 3, 0.003);
  return g;
});
item('chips', () => {
  const g = G(), c = group(g, [0, 0.12, 0], [0, 0, -1.35]), R = rng(9);
  const news = art(512, 512, (q, w) => { q.fillStyle = '#e6e0cd'; q.fillRect(0, 0, w, w); q.fillStyle = '#26241f'; q.textAlign = 'center'; q.font = 'bold 58px Georgia'; q.fillText('VILLAGE NEWS', 256, 70); q.fillText('FESTIVAL NEARS', 256, 330); for (let k = 0; k < 4; k++) for (let y = 100; y < 500; y += 11) if (y < 280 || y > 350) { q.globalAlpha = 0.72; q.fillRect(14 + k * 124, y, 80 + (y * 7 + k * 13) % 28, 4); } q.globalAlpha = 1; q.fillStyle = '#8b877b'; q.fillRect(138, 120, 106, 90); for (let i = 0; i < 9; i++) { const a = q.createRadialGradient(0, 0, 4, 0, 0, 60); a.addColorStop(0, 'rgba(150,104,30,.5)'); a.addColorStop(1, 'rgba(150,104,30,0)'); q.save(); q.translate(R() * 512, R() * 512); q.fillStyle = a; q.fillRect(-60, -60, 120, 120); q.restore(); } }, { side: 1, rough: 0.9 });
  add(c, surf(16, 48, (u, v) => { const a = v * TAU * 1.08, t = 1 - u, r = mix(0.02, 0.155, t) * (1 + 0.09 * Math.sin(a * 5 + t * 5) * t) + v * 0.004; return [Math.cos(a) * r, (t - 0.5) * 0.36 + (t > 0.9 ? Math.sin(a * 4) * 0.018 : 0), Math.sin(a) * r]; }), news);
  const chip = (p, at, r, l) => add(p, paint(rough(rbox(0.024, l, 0.024, 0.005, 3), 0.003, 60, l * 99), (x, y) => shade(0xf3c44f, 0xc67f22, step(l * 0.36, l * 0.5, Math.abs(y)))), M('plain', 0xffffff, { rough: 0.62 }), at, r);
  for (let i = 0; i < 11; i++) chip(c, [Math.cos(i * 2.4) * 0.028 * Math.sqrt(i), 0.12 + R() * 0.05, Math.sin(i * 2.4) * 0.028 * Math.sqrt(i)], [R() * 0.5 - 0.25, R() * 6, R() * 0.5 - 0.25], 0.12 + R() * 0.07);
  chip(g, [0.31, 0.013, 0.07], [H, 0, 0.7], 0.14); chip(g, [0.27, 0.013, -0.12], [H, 0, -0.5], 0.11);
  return g;
});

// ==================== things that grow, and raw materials ====================
function mushroom(cap, spots, s = 1) {
  const g = G(), R = rng(3);
  add(g, paint(rough(lathe([[0, 0], [0.036, 0.002], [0.05, 0.014], [0.042, 0.034], [0.031, 0.07], [0.03, 0.12], [0, 0.125]], 26, 5), 0.006, 45), (x, y) => shade(0xb99b72, 0xfaf3e2, step(0, 0.05, y))), M('paper', 0xffffff));
  const dome = surf(20, 40, (u, v) => { const t = u * 1.72, a = v * TAU, r = 0.103 * Math.sin(t) * (1 + 0.03 * Math.sin(a * 3)); return [Math.cos(a) * r, 0.112 + Math.cos(t) * 0.082, Math.sin(a) * r]; }, true);
  add(g, paint(dome, (x, y, z) => shade(new THREE.Color(cap).multiplyScalar(0.6), new THREE.Color(cap).lerp(new THREE.Color(0xffb070), 0.12), step(0.098, 0.18, y))), M('fruit', 0xffffff, { clear: 0.7, clearRough: 0.18 }));
  add(g, surf(4, 120, (u, v) => { const a = v * TAU, r = mix(0.03, 0.099, u); return [Math.cos(a) * r, 0.108 - Math.sin(u * Math.PI) * 0.012 + (Math.round(v * 120) % 2) * 0.003, Math.sin(a) * r]; }), M('plain', 0xf0e2c8, { side: 1, rough: 0.95 }));
  add(g, surf(4, 40, (u, v) => { const a = v * TAU, r = 0.03 + u * 0.026; return [Math.cos(a) * r, 0.088 - u * 0.02 - Math.sin(a * 6) * 0.003 * u, Math.sin(a) * r]; }), M('plain', 0xfbf4e4, { side: 1, rough: 0.9 }));
  for (let i = 0; i < (spots ? 26 : 0); i++) { const t = 0.12 + Math.sqrt(R()) * 1.3, a = i * 2.4, k = 0.004 + R() * 0.009; const n = [Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)]; const o = add(g, rough(blob(k, 3), k * 0.4, 200, i), M('plain', 0xfff8ea, { rough: 0.9 }), [n[0] * 0.103, 0.112 + n[1] * 0.082, n[2] * 0.103], [0, 0, 0], [1, 0.45, 1]); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n)); }
  for (let i = 0; i < 9; i++) leafAt(g, 0.07 + R() * 0.04, 0.005, [Math.cos(i * 0.7) * 0.045, 0, Math.sin(i * 0.7) * 0.045], [0, -i * 0.7, 0.9], 0x5f8f3a, -0.1);
  g.scale.setScalar(s);
  return g;
}
item('mushroom', () => mushroom(0xc4281c, true));
item('toadstool', () => mushroom(0x7f3bb4, true));
item('flower', (n = 0) => {
  const g = G();
  [['rose', 0xe0608f], ['daisy', 0xf0c832], ['poppy', 0x8a5ae0], ['daisy', 0xfaf8f2]].slice(n % 4, n % 4 + 1).forEach(([k, c]) => { const x = 0; stem(g, [[x, 0, 0], [x + 0.012, 0.16, 0.006], [x, 0.325, 0]], 0.007); leafAt(g, 0.12, 0.02, [x, 0.07, 0], [0, 0.4, 0.5]); leafAt(g, 0.11, 0.019, [x, 0.1, 0], [0, 3.4, 0.55]); bloom(g, k, c, [x, 0.33, 0], [0.1, 1, 0.55], 1.2); });
  return g;
});
function bunch(paper, ribbon, cols) {
  const g = G(), R = rng(21), kinds = ['rose', 'daisy', 'poppy'];
  const wrap = M('kraft', paper, { side: 1, tile: 0.7 });
  add(g, surf(12, 60, (u, v) => { const a = v * TAU, t = 1 - u, r = 0.026 + 0.076 * Math.pow(t, 1.3) * (1 + 0.05 * Math.sin(a * 9)); return [Math.cos(a) * r, -0.04 + t * (0.165 + 0.018 * Math.sin(a * 3)), Math.sin(a) * r]; }), wrap);
  add(g, surf(4, 40, (u, v) => { const a = v * TAU, r = 0.026 + 0.018 * u + 0.003 * Math.sin(a * 8) * u; return [Math.cos(a) * r, -0.04 - u * 0.045, Math.sin(a) * r]; }), wrap);
  const rib = M('plain', ribbon, { rough: 0.35, side: 1, sheen: 1 });
  add(g, lathe([[0.028, -0.05], [0.031, -0.045], [0.031, -0.032], [0.028, -0.027]], 30), rib);
  for (const s of [-1, 1]) { add(g, surf(14, 3, (u, v) => { const a = u * TAU; return [s * (0.02 - Math.cos(a) * 0.02), Math.sin(a) * 0.012 + s * 0, (v - 0.5) * 0.013 + 0.036]; }), rib, [0, -0.04, 0]); add(g, surf(10, 3, (u, v) => [s * u * 0.022 + (v - 0.5) * 0.012, -u * 0.07, 0.034 + Math.sin(u * 5) * 0.004]), rib, [0, -0.042, 0]); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4; add(g, new THREE.CylinderGeometry(0.0035, 0.004, 0.09, 7), M('leaf', 0x5d8f3a), [Math.cos(a) * 0.02, -0.1, Math.sin(a) * 0.02], [-Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22]); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4; leafAt(g, 0.075, 0.015, [Math.cos(a) * 0.05, 0.105, Math.sin(a) * 0.05], [0, -a, 0.7 + R() * 0.3], [0x5f9a3c, 0x7fae62, 0x43752e][i % 3]); }
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.025 * Math.sqrt(i), y = 0.18 - r * r * 6; bloom(g, kinds[i % 3], cols[i % cols.length], [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * r * 9, 1, Math.sin(a) * r * 9 + 0.2], 0.46 + R() * 0.08); }
  for (let i = 0; i < 16; i++) { const a = i * 1.9, r = 0.05 + R() * 0.04; add(g, blob(0.005, 2), M('plain', 0xfffdf4, { rough: 0.9 }), [Math.cos(a) * r, 0.185 - r * r * 5, Math.sin(a) * r]); }
  return g;
}
item('bouquet', () => bunch(0xe6d4ae, 0xb82c40, [0xe0568e, 0xf0bc2c, 0x8a58d8, 0xee7430, 0xd83636]));
item('tableflowers', () => bunch(0xf4eee2, 0x2c58ac, [0x3a66d0, 0xfaf9f4, 0x86b0ee, 0xfaf9f4]));
item('patch', () => {
  const g = G(), R = rng(31);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.055 * Math.sqrt(i), x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.37 - r * 0.6 + R() * 0.04; stem(g, [[x * 0.4, 0, z * 0.4], [x * 0.9, h * 0.5, z * 0.9], [x, h, z]], 0.005); bloom(g, i % 3 ? 'daisy' : 'rose', [0x3a66d0, 0xfaf9f4, 0x86b0ee][i % 3], [x, h, z], [x * 3, 1, z * 3 + 0.3], 0.85); }
  for (let i = 0; i < 24; i++) leafAt(g, 0.14 + R() * 0.08, 0.017, [Math.cos(i * 2.4) * 0.05, 0, Math.sin(i * 2.4) * 0.05], [0, -i * 2.4, 0.5 + R() * 0.6], [0x5f9a3c, 0x4b7f31][i % 2]);
  return g;
});
item('weed', () => {
  const g = G(), R = rng(17);
  for (let i = 0; i < 11; i++) { const len = 0.2 + R() * 0.07; add(g, surf(26, 6, (u, v) => { const k = v * 2 - 1, tooth = 0.4 + 0.6 * Math.abs((u * 6) % 1 - 0.15), w = 0.034 * Math.sin(Math.pow(u, 1.2) * Math.PI * 0.9 + 0.15) * tooth; return [u * len, Math.sin(u * 2.6) * 0.05 + Math.abs(k) * 0.008, k * w - Math.abs(k) * 0]; }), leafM([0x5a8a2c, 0x6d9c38][i % 2]), [0, 0.004, 0], [0, i * TAU / 11, 0.06 + R() * 0.2]); }
  for (const [x, z, h] of [[0.05, 0.03, 0.27], [-0.07, 0.04, 0.2]]) { stem(g, [[0, 0, 0], [x * 0.8, h * 0.5, z * 0.8], [x, h, z]], 0.007, 0x9ab86a); for (const [n, l, k] of [[26, 0.055, 0.12], [22, 0.044, 0.45], [16, 0.03, 0.95], [10, 0.017, 1.6]]) petals(group(g, [x, h, z]), n, l, 0.0045, M('plain', 0xf6c61c, { side: 1, rough: 0.8 }), k, 0, n); }
  stem(g, [[0, 0, 0], [0.004, 0.17, -0.04], [0, 0.35, -0.06]], 0.006, 0x9ab86a);
  add(g, blob(0.011, 3), M('fur', 0xa08a5c), [0, 0.36, -0.06]);
  const hair = M('plain', 0xffffff, { rough: 1, side: 1 });
  for (let i = 0; i < 110; i++) { const y = 1 - (i + 0.5) / 110 * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996, n = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); const s = group(g, [0, 0.36, -0.06]); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); add(s, new THREE.CylinderGeometry(0.0004, 0.0004, 0.045, 3), hair, [0, 0.032, 0]); add(s, new THREE.CylinderGeometry(0.0085, 0.0005, 0.006, 6, 1, true), M('plain', 0xffffff, { rough: 1, side: 1, alpha: 0.55 }), [0, 0.056, 0]); }
  return g;
});
const ends = {};
const endGrain = () => ends.m || (ends.m = art(512, 512, q => { q.fillStyle = '#dcb67c'; q.fillRect(0, 0, 512, 512); for (let r = 8; r < 250; r += 9 + (r * 7) % 6) { q.strokeStyle = `rgba(140,88,40,${0.3 + (r * 13 % 10) / 22})`; q.lineWidth = 2 + (r % 4); q.beginPath(); for (let a = 0; a < 6.4; a += 0.1) q.lineTo(256 + Math.cos(a) * r * (1 + 0.05 * Math.sin(a * 3 + 1)), 256 + Math.sin(a) * r * (1 + 0.04 * Math.sin(a * 2))); q.closePath(); q.stroke(); } q.strokeStyle = 'rgba(92,52,20,.75)'; q.lineWidth = 3; for (const a of [0.4, 2.3, 3.4, 5.2]) { q.beginPath(); q.moveTo(256, 256); q.lineTo(256 + Math.cos(a) * 175, 256 + Math.sin(a) * 175); q.stroke(); } }, { rough: 0.85 }));
function log(g, r0, r1, len, s = 1) {
  const l = group(g, [0, 0, 0], [0, 0, H]);
  add(l, rough(new THREE.CylinderGeometry(r0, r1, len, 30, 26, true), r0 * 0.16, 3 / r0, s), M('bark', 0x8f6a48, { bump: 1.4, tile: Math.max(0.6, r0 * 6) }));
  for (const [y, r, q] of [[len / 2, r0, -H], [-len / 2, r1, H]]) { add(l, new THREE.CircleGeometry(r * 0.955, 40), endGrain(), [0, y * 1.0005, 0], [q, 0, 0]); add(l, ring(r * 0.95, r * 0.06, TAU, 6, 30), M('bark', 0x6d4d32), [0, y * 0.995, 0], [H, 0, 0]); }
  return l;
}
item('log', () => { const g = G(); log(g, 0.088, 0.092, 0.6).position.y = 0.09; const R = rng(2); for (let i = 0; i < 5; i++) add(g, rough(blob(0.018, 2), 0.01, 60, i), M('fur', 0x71923a), [-0.2 + i * 0.05, 0.172, 0.02 + R() * 0.03], [0, 0, 0], [1.5, 0.45, 1]); return g; });
item('stagelog', () => {
  const g = G(), l = group(g, [0, 0.19, 0], [0, 0.35, 0]); log(l, 0.17, 0.2, 1.7, 5);
  const b = log(l, 0.042, 0.06, 0.2, 8); b.position.set(-0.3, 0.23, 0.05); b.rotation.set(0.3, 0, 0.35);
  for (let i = 0; i < 7; i++) add(l, rough(blob(0.04, 3), 0.02, 40, i), M('fur', 0x6b8c36), [0.1 + (i % 4) * 0.09, 0.175, -0.03 + (i % 3) * 0.05], [0, i, 0], [1.4, 0.35, 1]);
  for (const x of [-0.6, 0.62]) for (let k = 0; k < 3; k++) add(l, ring(0.196 - (x < 0 ? 0 : 0.012) + (x < 0 ? 0 : 0.008), 0.009, TAU, 8, 36), M('straw', 0xc9a66a, { tile: 0.3 }), [x + k * 0.018, 0, 0], [0, H, 0]);
  return g;
});
item('ore', () => {
  const g = G(), R = rng(13);
  const lump = (r, p, s) => { const geo = rough(warp(new THREE.IcosahedronGeometry(r, 9), (x, y, z) => { let n = new THREE.Vector3(x, y, z).normalize(), d = r; for (let i = 0; i < 13; i++) { const q = new THREE.Vector3(KIT.hash(i, s, 1) - 0.5, KIT.hash(i, s, 2) - 0.5, KIT.hash(i, s, 3) - 0.5).normalize(), k = n.dot(q); if (k > 0) d = Math.min(d, r * (0.72 + KIT.hash(i, s, 4) * 0.2) / k); } return n.multiplyScalar(d).toArray(); }), r * 0.06, 24, s);
    paint(geo, (x, y, z) => { const n = KIT.noise3(x * 16, y * 16, z * 16, s), v = Math.abs(KIT.noise3(x * 11 + 4, y * 11, z * 11, s + 5)); return shade(shade(0x4c4146, 0xa84c26, step(0.02, 0.3, n)), 0xc9b9a8, step(0.018, 0.004, v) * 0.7); });
    add(g, geo, M('stone', 0xffffff, { rough: 0.85, bump: 1.6 }), p); };
  lump(0.24, [0, 0.17, 0], 3); lump(0.15, [0.22, 0.09, 0.09], 7); lump(0.07, [-0.2, 0.045, 0.16], 11);
  for (let i = 0; i < 26; i++) { const a = R() * TAU, h = 0.12 + R() * 0.2, r = Math.sqrt(Math.max(0, 0.043 - (h - 0.17) ** 2)) * 0.86; add(g, new THREE.OctahedronGeometry(0.008 + R() * 0.016, 0), M('steel', 0xe8ecf2, { rough: 0.6 }), [Math.cos(a) * r, h, Math.sin(a) * r], [R() * 6, R() * 6, 0]); }
  return g;
});
item('rock', () => { const g = G(), geo = rough(warp(blob(0.34, 9), (x, y, z) => [x * 1.12, y * 0.74, z * 0.95]), 0.05, 5, 4); add(g, paint(geo, (x, y, z) => shade(shade(0x5b6058, 0xb3b0a4, step(-0.22, 0.1, y)), 0x6f8a3c, step(0.12, 0.35, KIT.noise3(x * 7, y * 7, z * 7, 2)) * step(0.02, 0.18, y))), M('stone', 0xffffff, { bump: 1.5 }), [0, 0.23, 0]); return g; });
const beam = (g, w, h, l, p, r, c) => { const b = group(g, p, r); add(b, rough(rbox(w, h, l, 0.012, 4), 0.003, 20, w * 50), M('wood', c, { tile: 1.6, bump: 1.4 })); return b; };
item('timber', () => { const g = G(); beam(g, 0.22, 0.16, 1.5, [-0.13, 0.08, 0], [0, 0.03, 0], 0xb8854c); beam(g, 0.22, 0.16, 1.46, [0.13, 0.08, 0.02], [0, -0.02, 0], 0xc79457); beam(g, 0.22, 0.16, 1.5, [0.01, 0.242, -0.01], [0, 0.05, 0], 0xaa7840); for (const z of [-0.45, 0.45]) for (let k = 0; k < 3; k++) add(g, tube([[-0.25, 0.01, 0], [-0.252, 0.16, 0], [-0.11, 0.33, 0], [0.13, 0.332, 0], [0.252, 0.16, 0], [0.25, 0.01, 0]], 0.009, 40, true), cord(), [0, 0, z + k * 0.018]); return g; });
item('iron', () => { const g = G(); for (let i = 0; i < 4; i++) { const p = [(i % 2) * 0.13 - 0.065, 0.05 + Math.floor(i / 2) * 0.102, (i % 3) * 0.02]; add(g, paint(rbox(0.1, 0.1, 1.2, 0.008, 6), (x, y, z) => shade(0x6b6f76, 0xa4552c, step(0.05, 0.3, KIT.noise3(x * 12 + i, y * 12, z * 9, 3)))), M('iron', 0xffffff, { bump: 1.6 }), p, [0, i * 0.02 - 0.03, 0]); } for (const z of [-0.36, 0.38]) add(g, tube([[-0.122, 0.0, 0], [-0.122, 0.206, 0], [0.122, 0.206, 0], [0.122, 0.0, 0]], 0.006, 40, true), steel(), [0, 0, z]); return g; });

// ==================== things you carry ====================
item('water', () => {
  const g = G();
  add(g, rough(new THREE.CircleGeometry(0.117, 48).rotateX(-H), 0.002, 30), M('plain', 0x3f7fa0, { rough: 0.03, metal: 0.25, clear: 1 }), [0, 0.066, 0]);
  const dew = M('plain', 0xdff2fa, { rough: 0.02, alpha: 0.6, clear: 1 }), R = rng(4); for (let i = 0; i < 18; i++) { const a = R() * TAU, y = 0.05 - R() * 0.12; add(g, blob(0.002 + R() * 0.002, 2), dew, [Math.sin(a) * (0.12 + y * 0.16 + 0.001), y, Math.cos(a) * (0.12 + y * 0.16 + 0.001)]); }
  return g;
});
item('bucket', () => {
  const g = G();
  for (let i = 0; i < 14; i++) { const a = i * TAU / 14, s = group(g, [0, 0, 0], [0, a, 0]); add(s, warp(rbox(0.0555, 0.186, 0.011, 0.003, 3), (x, y, z) => [x * (1 + y * 1.35), y, z + 0.1145 + y * 0.16]), M('wood', [0xa87444, 0x8f5f34, 0xb9854f][i % 3], { bump: 1.3 })); }
  add(g, rod(0.103, 0.103, 0.012, 28), darkOak(), [0, -0.08, 0]);
  for (const [y, r] of [[0.058, 0.1355], [-0.052, 0.1172]]) { add(g, lathe([[r - 0.003, -0.011], [r - 0.001, -0.011], [r + 0.0025, 0.011], [r - 0.002, 0.012]], 44), M('iron', 0x9a9ea4), [0, y, 0]); for (const s of [-1, 1]) add(g, blob(0.0045, 2), steel(), [s * 0.03, y, Math.sqrt(r * r - 0.0009)]); }
  add(g, tube([[-0.13, 0.07, 0], [-0.128, 0.15, 0], [0, 0.235, 0], [0.128, 0.15, 0], [0.13, 0.07, 0]], 0.0042, 40), steel());
  add(g, lathe([[0.004, -0.05], [0.011, -0.048], [0.014, 0], [0.011, 0.048], [0.004, 0.05]], 18, 4), oak(), [0, 0.233, 0], [0, 0, H]);
  for (const s of [-1, 1]) add(g, ring(0.012, 0.004, TAU, 8, 18), steel(), [s * 0.131, 0.072, 0], [0, H, 0]);
  return g;
});
function wicker(g, r0, r1, h, n = 11, c = 0xb98549, sx = 1) {       // canes woven in and out of upright stakes
  const m = M('straw', c, { tile: 0.35, bump: 0.7 }), st = 24;
  for (let i = 0; i < n; i++) { const t = i / (n - 1), r = mix(r0, r1, Math.pow(t, 0.8)); const pts = []; for (let j = 0; j < 72; j++) { const a = j / 72 * TAU, w = Math.cos(a * st / 2 + i * Math.PI) * 0.0045; pts.push([Math.cos(a) * (r + w) * sx, t * h, Math.sin(a) * (r + w)]); } add(g, tube(pts, h / n * 0.5, 144, true, 6), m); }
  for (let i = 0; i < st; i++) { const a = (i + 0.5) / st * TAU; add(g, tube([[Math.cos(a) * r0 * sx, 0, Math.sin(a) * r0], [Math.cos(a) * r1 * sx, h, Math.sin(a) * r1]], 0.0038, 3, false, 6), M('straw', 0x8a5a2c)); }
  for (let k = 0; k < 2; k++) { const pts = []; for (let j = 0; j < 60; j++) { const a = j / 60 * TAU; pts.push([Math.cos(a) * (r1 + Math.cos(a * 18 + k * Math.PI) * 0.005) * sx, h + 0.004 + Math.sin(a * 18 + k * Math.PI) * 0.005, Math.sin(a) * (r1 + Math.cos(a * 18 + k * Math.PI) * 0.005)]); } add(g, tube(pts, 0.006, 180, true, 6), m); }
  add(g, rod(r0, r0, 0.008, 26), M('straw', 0x9a6a38), [0, 0, 0], [0, 0, 0], [sx, 1, 1]);
}
const hoop = (g, r, h, y, sx = 1) => { for (let k = 0; k < 2; k++) { const pts = []; for (let j = 0; j <= 40; j++) { const a = j / 40 * Math.PI, w = Math.cos(j * 1.1 + k * Math.PI) * 0.005; pts.push([Math.cos(a) * (r + w) * sx, y + Math.sin(a) * (h + w), Math.sin(j * 1.1 + k * Math.PI) * 0.005]); } add(g, tube(pts, 0.0062, 90, false, 6), M('straw', 0xa87440, { tile: 0.35 })); } };
item('basket', () => {
  const g = G(), b = group(g, [0, -0.07, 0]); wicker(b, 0.075, 0.095, 0.135, 11, 0xc08c4e, 1.35); hoop(b, 0.095, 0.115, 0.13, 1.35);
  add(b, surf(12, 24, (u, v) => { const a = v * TAU, r = u * 0.112 + 0.001; return [Math.cos(a) * r * 1.32, 0.125 + (u > 0.8 ? (u - 0.8) * -0.12 : 0) + Math.sin(a * 5) * 0.004 * u, Math.sin(a) * r]; }), art(256, 256, q => { q.fillStyle = '#f7f2e6'; q.fillRect(0, 0, 256, 256); q.fillStyle = 'rgba(184,44,48,.55)'; for (let i = 0; i < 8; i++) { q.fillRect(i * 32, 0, 16, 256); q.fillRect(0, i * 32, 256, 16); } }, { side: 1, weave: 'cloth' }));
  apple(b, [-0.06, 0.1, 0.02], [0.2, 0, 0.3], 0.62); apple(b, [-0.005, 0.1, -0.035], [0, 2, -0.2], 0.58, 0x8fae2c, 0xd8c84a); const l = group(b, [0.065, 0.16, 0.012], [0.3, 0.6, 0.12], 0.62); loaf(l, 0.06, 0.06, 0.26);
  return g;
});
function lantern(s = 1) {
  const g = G(), k = M('iron', 0x3a3632), b = brass();
  add(g, rbox(0.15, 0.016, 0.15, 0.005), k, [0, 0.008, 0]); add(g, rbox(0.128, 0.016, 0.128, 0.005), k, [0, 0.022, 0]);
  add(g, rbox(0.132, 0.012, 0.132, 0.004), k, [0, 0.19, 0]); add(g, warp(new THREE.CylinderGeometry(0.03, 0.105, 0.04, 4, 4), (x, y, z) => [x, y - Math.hypot(x, z) * 0.02, z]), k, [0, 0.215, 0], [0, Math.PI / 4, 0]);
  add(g, rod(0.022, 0.026, 0.02, 20), k, [0, 0.238, 0]); add(g, blob(0.011, 4), b, [0, 0.252, 0]);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { add(g, rbox(0.012, 0.165, 0.012, 0.003), k, [x * 0.06, 0.106, z * 0.06]); add(g, blob(0.009, 3), b, [x * 0.066, 0.006, z * 0.066]); }
  for (let i = 0; i < 4; i++) { const f = group(g, [0, 0, 0], [0, i * H, 0]); add(f, new THREE.PlaneGeometry(0.11, 0.155), glass(0xffe9b8, 0.2), [0, 0.107, 0.059]); for (const t of [-1, 1]) add(f, tube([[-0.054, 0.107 + t * 0.076, 0.061], [0, 0.107 + t * 0.0, 0.061], [0.054, 0.107 + t * 0.076, 0.061]], 0.0018, 12, false, 6), k); }
  add(g, rod(0.017, 0.019, 0.055, 20), M('plain', 0xf6ead0, { rough: 0.5, emit: 0xffb050, glow: 0.25 }), [0, 0.057, 0]);
  add(g, lathe([[0, 0], [0.008, 0.008], [0.0095, 0.018], [0.005, 0.036], [0, 0.052]], 16, 5), M('plain', 0xffd070, { emit: 0xffa630, glow: 5 }), [0, 0.088, 0]);
  add(g, tube([[-0.05, 0.215, 0], [-0.052, 0.27, 0], [0, 0.312, 0], [0.052, 0.27, 0], [0.05, 0.215, 0]], 0.0034, 30), b);
  const L = new THREE.PointLight(0xffa850, 0.12, 1.2, 2); L.position.y = 0.11; g.add(L);
  g.scale.setScalar(s);
  return g;
}
item('lantern', () => lantern());
const envelope = (g, p = [0, 0, 0], r = [0, 0, 0], w = 0.18, d = 0.13) => { const e = group(g, p, r), P = M('paper', 0xf4e8cc);
  add(e, warp(rbox(w, 0.005, d, 0.002, 6), (x, y, z) => [x, y + Math.sin(x * 14) * 0.0015, z]), P);
  const f = plate([[-w / 2, 0], [w / 2, 0], [0.008, d * 0.58], [-0.008, d * 0.58]], 0.0016, 0.0004); f.rotateX(H); add(e, f, M('paper', 0xeadbb8), [0, 0.0042, -d / 2]);
  add(e, rough(lathe([[0, 0], [0.02, 0], [0.0225, 0.003], [0.019, 0.006], [0.0155, 0.0045], [0, 0.0045]], 30), 0.0018, 90), M('plain', 0xa01822, { rough: 0.3, clear: 0.6 }), [0, 0.005, d * 0.08]); add(e, plate([0, 1, 2, 3, 4].flatMap(i => { const a = i * TAU / 5 - H; return [[Math.cos(a) * 0.01, Math.sin(a) * 0.01], [Math.cos(a + 0.63) * 0.0045, Math.sin(a + 0.63) * 0.0045]]; }), 0.002, 0.0004).rotateX(-H), M('plain', 0xb82a32, { rough: 0.3 }), [0, 0.0103, d * 0.08]); return e; };
item('letter', () => { const g = G(); envelope(g); return g; });
item('letters', () => { const g = G(); envelope(g, [0.02, 0.006, 0.03], [0, 0.35, 0], 0.22, 0.16).children.slice(2).forEach(o => o.visible = false); envelope(g, [0, 0.015, 0.02], [0, -0.1, 0], 0.22, 0.16); add(g, rough(warp(blob(0.075, 6), (x, y, z) => [x * 1.25, y * 0.62, z * 0.9]), 0.007, 16), M('stone', 0x9c9f9a, { rough: 0.7 }), [-0.055, 0.056, -0.03]); return g; });
item('scroll', () => {
  const g = G(), l = group(g, [0, 0, 0], [0, 0, H]);
  add(l, surf(4, 90, (u, v) => { const a = v * TAU * 3.4, r = 0.012 + v * 0.022; return [Math.cos(a) * r, (u - 0.5) * 0.22 + Math.sin(a) * 0.0012, Math.sin(a) * r]; }), M('paper', 0xecd9ae, { side: 1 }));
  add(l, rod(0.008, 0.008, 0.25, 14), darkOak()); for (const s of [-1, 1]) add(l, lathe([[0, -0.012], [0.01, -0.01], [0.013, 0], [0.008, 0.01], [0, 0.014]], 18, 4), brass(), [0, s * 0.13, 0]);
  const r = M('plain', 0xa31d30, { rough: 0.35, side: 1, sheen: 1 }); add(l, lathe([[0.0345, -0.01], [0.036, -0.009], [0.036, 0.009], [0.0345, 0.01]], 36), r);
  add(l, rough(rod(0.017, 0.017, 0.007, 26), 0.002, 90), M('plain', 0x9c1420, { rough: 0.28, clear: 0.6 }), [0, 0, 0.0385], [H, 0, 0]);
  for (const s of [-1, 1]) add(l, surf(8, 2, (u, v) => [-u * 0.06, (v - 0.5) * 0.013 + s * (0.005 + u * 0.014), 0.037 - u * u * 0.022]), r);
  return g;
});
item('ledger', () => {
  const g = G(), c = hide(0x5c2e1c);
  for (const y of [-0.032, 0.032]) add(g, rbox(0.27, 0.012, 0.35, 0.004), c, [0, y, 0]);
  for (let i = 0; i < 13; i++) add(g, rbox(0.244 - (i % 3) * 0.003, 0.0036, 0.326 - (i % 2) * 0.004, 0.001), M('paper', i % 2 ? 0xf0e2bf : 0xe4d2a6), [0.002, -0.024 + i * 0.004, 0]);
  add(g, warp(new THREE.CylinderGeometry(0.038, 0.038, 0.35, 24, 1, false, Math.PI, Math.PI).rotateX(H), (x, y, z) => [x * 0.55, y, z]), c, [-0.134, 0, 0]);
  for (const z of [-0.12, -0.04, 0.04, 0.12]) add(g, warp(ring(0.039, 0.004, Math.PI, 8, 18).rotateZ(H), (x, y, zz) => [x * 0.6, y, zz]), brass(), [-0.135, 0, z]);
  for (const [x, z] of [[1, 1], [1, -1]]) add(g, plate([[0, 0], [0.045, 0], [0, 0.045]], 0.0155, 0.002).rotateX(H), brass(), [x * 0.136, 0.0325, z * 0.176], [0, x * z > 0 ? Math.PI : -H, 0]);
  add(g, new THREE.PlaneGeometry(0.15, 0.09), art(400, 240, q => { q.fillStyle = '#efe0b8'; q.fillRect(0, 0, 400, 240); q.strokeStyle = '#7a4a20'; q.lineWidth = 6; q.strokeRect(12, 12, 376, 216); q.fillStyle = '#40220f'; q.textAlign = 'center'; q.font = 'italic bold 56px Georgia'; q.fillText('Lake Accounts', 200, 118); q.font = '38px Georgia'; q.fillText('Vol. III', 200, 180); }), [0.012, 0.0386, -0.05], [-H, 0, 0]);
  add(g, rbox(0.02, 0.079, 0.045, 0.004), hide(0x3c1d12), [0.136, 0, 0]); add(g, rod(0.007, 0.007, 0.006, 14), brass(), [0.124, 0.041, 0]);
  add(g, surf(6, 2, (u, v) => [(v - 0.5) * 0.012 - 0.04, -0.01 - u * u * 0.03, 0.16 + u * 0.05]), M('plain', 0xa31d30, { side: 1, rough: 0.4 }));
  return g;
});
item('scissors', () => {
  const g = G();
  for (const s of [-1, 1]) { const h = group(g, [0, 0.024 + s * 0.004, 0], [0, s * 0.3, 0]);
    add(h, plate([[-0.03, -0.013], [0.05, -0.02], [0.15, -0.013], [0.235, 0.006], [0.15, 0.016], [0.02, 0.016], [-0.03, 0.012]].map(([x, y]) => [x, y * s]), 0.006, 0.0015).rotateX(H), M('steel', 0xe2e7ec, { rough: 0.7 }));
    add(h, tube([[-0.015, 0, 0], [-0.055, 0, s * 0.002], [-0.095, 0, s * 0.004]], 0.0075, 14), M('steel', 0xe2e7ec, { rough: 0.7 }));
    const l = ring(0.034, 0.0095, TAU, 14, 40); add(h, l, M('plain', 0xb01c34, { rough: 0.22, clear: 0.9 }), [-0.128, 0, s * 0.012], [H, 0, 0], [1.2, 1, 1]); }
  add(g, tube([[-0.16, 0, 0], [-0.178, 0, 0.006], [-0.19, 0.004, 0.014]], 0.005, 8), M('steel', 0xe2e7ec), [-0.02, 0.02, 0.06]);
  add(g, rod(0.011, 0.011, 0.018, 24), brass(), [0, 0.026, 0]); add(g, rbox(0.016, 0.002, 0.0025, 0.0005), M('plain', 0x3a2a10), [0, 0.0355, 0], [0, 0.6, 0]);
  g.scale.setScalar(1.25);
  return g;
});
const coin = (g, p, r = [0, 0, 0], s = 1) => { const c = group(g, p, r, s), m = M('steel', 0xe8b23c, { rough: 0.9 }); add(c, lathe([[0, -0.003], [0.028, -0.003], [0.0285, -0.005], [0.032, -0.005], [0.033, 0], [0.032, 0.005], [0.0285, 0.005], [0.028, 0.003], [0, 0.003]], 40), m); for (const u of [-1, 1]) add(c, plate(Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 - H, k = i % 2 ? 0.0085 : 0.0195; return [Math.cos(a) * k, Math.sin(a) * k]; }), 0.003, 0.0008).rotateX(H), m, [0, u * 0.0035, 0]); return c; };
item('purse', () => {
  const g = G(), v = M('cloth', 0x8c1f42, { tile: 1.4, sheen: 1, bump: 0.5 });
  add(g, surf(30, 72, (u, w) => { const a = w * TAU, t = u * Math.PI, y = 0.1 + 0.1 * Math.cos(t), pleat = 1 + 0.07 * Math.cos(a * 15) * step(0.09, 0.19, y), r = 0.142 * Math.pow(Math.sin(t), 0.72) * mix(1, 0.72, step(0.09, 0.2, y)); return [Math.cos(a) * r * pleat, y, Math.sin(a) * r * 0.62 * pleat]; }, true), v);
  const b = M('steel', 0xe2b04a); for (const z of [-0.011, 0.011]) add(g, tube([[-0.098, 0.165, z * 0.6], [-0.092, 0.196, z], [-0.05, 0.216, z], [0, 0.222, z], [0.05, 0.216, z], [0.092, 0.196, z], [0.098, 0.165, z * 0.6]], 0.0062, 40), b);
  for (const s of [-1, 1]) add(g, blob(0.0135, 5), b, [s * 0.01, 0.238, s * 0.007]); for (const s of [-1, 1]) add(g, ring(0.009, 0.002, TAU, 8, 16), b, [s * 0.1, 0.17, 0]);
  const L = []; for (let i = 0; i <= 26; i++) { const t = i / 26; L.push([mix(-0.1, 0.1, t) + 0.03 * Math.sin(t * 6), 0.165 - Math.sin(t * Math.PI) * 0.158, 0.02 + Math.sin(t * Math.PI) * 0.12]); } L.forEach((p, i) => { if (i % 1 === 0 && i < 26) add(g, ring(0.0055, 0.0014, TAU, 6, 12), b, p, [i % 2 ? H : 0, i * 0.3, 0.6]); });
  for (const [x, y, z, t] of [[0.17, 0.006, 0.06, 0], [0.215, 0.006, 0.01, 0], [0.19, 0.017, 0.04, 0.14], [0.1, 0.006, 0.15, 0], [-0.16, 0.006, 0.1, 0]]) coin(g, [x, y, z], [t, x * 9, t]);
  return g;
});
item('picks', () => {
  const g = G(), l = hide(0x6e3f22);
  add(g, warp(rbox(0.34, 0.012, 0.22, 0.004, 9), (x, y, z) => [x, y + Math.max(0, Math.abs(x) - 0.13) * 0.4, z]), l); add(g, rbox(0.27, 0.007, 0.08, 0.003), hide(0x8a5530), [0, 0.009, 0.06]);
  for (let i = 0; i < 6; i++) { const x = -0.11 + i * 0.044; add(g, tube([[x, 0.013, 0.09], [x, 0.014, -0.05], [x, 0.014, -0.12], [x + [0.012, -0.01, 0.006, 0, -0.014, 0.01][i], 0.015, -0.138 + (i % 2) * 0.012], [x + [0.004, 0, 0.014, 0.01, -0.004, 0.014][i], 0.015, -0.15]], 0.0028, 24, false, 8), steel()); add(g, rbox(0.012, 0.008, 0.075, 0.003), i % 2 ? darkOak() : M('steel', 0xd4a63e), [x, 0.016, 0.048]); add(g, rbox(0.022, 0.0015, 0.009, 0.0006), M('cloth', 0xe8d6a8), [x, 0.0215, 0.022]); }
  for (let i = 0; i < 22; i++) add(g, rbox(0.007, 0.0012, 0.0014, 0.0005), M('plain', 0xf0ddb0), [-0.13 + i * 0.0124, 0.0132, 0.096]);
  add(g, tube([[0.17, 0.02, 0], [0.22, 0.005, 0.03], [0.24, -0.002, -0.03], [0.29, -0.002, 0.01]], 0.004, 24), hide(0x4a2a18));
  return g;
});
function oilcan(body, h = 0.18) { const g = G(), t = M('paint', body, { metal: 0.25, clear: 0.6 }), k = brass();
  add(g, lathe([[0, 0], [0.108, 0], [0.112, 0.004], [0.11, 0.01], [0.108, 0.014], [0.092, h - 0.012], [0.095, h - 0.006], [0.092, h], [0.06, h + 0.045], [0.024, h + 0.07], [0.02, h + 0.085], [0, h + 0.085]], 44), t); add(g, ring(0.109, 0.0035), k, [0, 0.008, 0], [H, 0, 0]); add(g, ring(0.0935, 0.003), k, [0, h, 0], [H, 0, 0]);
  add(g, rod(0.024, 0.024, 0.018, 24), k, [0, h + 0.084, 0]); add(g, new THREE.CylinderGeometry(0.0035, 0.011, 0.24, 14), k, [0.075, h + 0.175, 0], [0, 0, -0.62]); add(g, blob(0.012, 4), k, [0.006, h + 0.093, 0]);
  add(g, tube([[-0.02, h + 0.075, 0], [-0.1, h + 0.09, 0], [-0.142, h - 0.01, 0], [-0.13, h * 0.42, 0], [-0.1, h * 0.35, 0]], 0.0068, 30), M('steel', 0xb8bec4));
  add(g, new THREE.CylinderGeometry(0.1015, 0.106, 0.075, 40, 1, true, -0.35, 1.4), art(512, 256, (q, w) => { q.fillStyle = '#f3e4bd'; q.fillRect(0, 0, w, 256); q.strokeStyle = '#26303a'; q.lineWidth = 9; q.strokeRect(14, 14, w - 28, 228); q.fillStyle = '#26303a'; q.textAlign = 'center'; q.font = 'bold 78px Georgia'; q.fillText('LAMP OIL', w / 2, 128); q.font = 'italic 44px Georgia'; q.fillText('burns clean', w / 2, 198); }, { rough: 0.6 }), [0, h * 0.48, 0]); return g; }
item('oilcan', () => oilcan(0xa8261c));
item('lampoil', () => { const g = G(); oilcan(0x2c5a48, 0.16).children.slice().forEach(o => g.add(o)); g.children.forEach(o => o.position.y -= 0.08); return g; });
item('crate', () => {
  const g = G(), w = i => M('wood', [0x9a6a3c, 0x855830, 0xa97848][i % 3], { bump: 1.4 });
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { const f = group(g, [0, 0, 0], [0, k * H, 0]); add(f, rbox(0.56, 0.108, 0.022, 0.006), w(i + k), [0, 0.075 + i * 0.117, 0.28]); if (i < 2) { add(f, rbox(0.06, 0.49, 0.022, 0.006), w(i + 1), [i ? 0.25 : -0.25, 0.25, 0.3]); for (const y of [0.075, 0.19, 0.31, 0.43]) add(f, blob(0.007, 2), iron(), [i ? 0.25 : -0.25, y, 0.312]); } }
  add(g, rbox(0.55, 0.02, 0.55, 0.004), darkOak(), [0, 0.02, 0]); add(g, rbox(0.54, 0.01, 0.54, 0.004), M('straw', 0xcfa960), [0, 0.38, 0]);
  const hm = group(g, [-0.12, 0.46, 0.02], [0, 0.4, 0.5]); add(hm, new THREE.CylinderGeometry(0.014, 0.017, 0.38, 14), pale()); add(hm, rbox(0.12, 0.04, 0.04, 0.008), steel(), [0, 0.19, 0]);
  add(g, plate([[0, 0], [0.42, 0.02], [0.42, 0.055], [0, 0.12]], 0.004, 0.001), steel(), [-0.15, 0.42, -0.12], [0, 0.15, 0.12]); add(g, rbox(0.12, 0.13, 0.024, 0.02), oak(), [-0.19, 0.46, -0.115], [0, 0.15, 0.12]);
  add(g, tube([[0.05, 0.43, 0.1], [0.16, 0.44, 0.16], [0.2, 0.43, 0.06], [0.1, 0.45, 0.02], [0.06, 0.45, 0.13], [0.2, 0.46, 0.14]], 0.014, 60), cord());
  for (const s of [-1, 1]) add(g, tube([[s * 0.313, 0.36, -0.08], [s * 0.36, 0.33, -0.06], [s * 0.36, 0.33, 0.06], [s * 0.313, 0.36, 0.08]], 0.012, 24), cord());
  return g;
});
item('boat', () => {
  const g = G();
  const hull = (y0, y1) => surf(28, 24, (u, v) => { const x = mix(-0.17, 0.215, u), w = 0.066 * Math.pow(Math.sin(Math.min(1, (1 - u) * 1.5 + 0.02) * H), 0.8) * mix(0.82, 1, step(0, 0.25, u)), a = v * TAU, c = Math.cos(a), s = Math.sin(a), y = s > 0 ? y1 : mix(y1, y0 + 0.02 * u * u, Math.pow(-s, 0.6)); return [x, y, c * w * (s > 0 ? 1 : 1 - 0.1 * -s)]; }, true);
  add(g, paint(hull(0, 0.082), (x, y) => y > 0.066 ? 0xf6f1e4 : y > 0.058 ? 0xd7a63c : 0xb51f2a), M('paint', 0xffffff, { clear: 0.9 }));
  add(g, new THREE.ExtrudeGeometry(shape(Array.from({ length: 41 }, (_, i) => { const u = i <= 20 ? i / 20 : (40 - i) / 20, w = 0.058 * Math.pow(Math.sin(Math.min(1, (1 - u) * 1.5 + 0.02) * H), 0.8) * mix(0.82, 1, step(0, 0.25, u)); return [mix(-0.163, 0.205, u), (i <= 20 ? -1 : 1) * w]; })), { depth: 0.006, bevelEnabled: false }).rotateX(-H), pale(), [0, 0.081, 0]);
  for (let i = -3; i < 4; i++) add(g, rbox(0.33, 0.001, 0.0012, 0.0003), M('plain', 0x6b4522), [-0.01, 0.0876, i * 0.013]);
  add(g, rbox(0.075, 0.032, 0.055, 0.006), M('wood', 0x8a5228, { clear: 0.5 }), [-0.095, 0.103, 0]); for (const z of [-0.028, 0.028]) add(g, rod(0.008, 0.008, 0.003, 18), brass(), [-0.095, 0.106, z], [H, 0, 0]);
  add(g, new THREE.CylinderGeometry(0.0045, 0.0075, 0.35, 14), pale(), [0.02, 0.255, 0]); add(g, new THREE.CylinderGeometry(0.004, 0.004, 0.18, 10), pale(), [-0.065, 0.128, 0], [0, 0, H]);
  const sail = (a, b, c, m, belly) => add(g, surf(12, 12, (u, v) => { const x = mix(mix(a[0], b[0], v), c[0], u), y = mix(mix(a[1], b[1], v), c[1], u); return [x, y, Math.sin(v * Math.PI) * (1 - u) * belly]; }), m);
  const cloth = M('cloth', 0xf8f2e2, { side: 1, tile: 0.7 }); sail([0.012, 0.137], [-0.148, 0.137], [0.014, 0.412], cloth, 0.026); sail([0.032, 0.125], [0.19, 0.1], [0.028, 0.37], M('cloth', 0x2f66b4, { side: 1, tile: 0.7 }), 0.022);
  for (const p of [[[0.02, 0.42, 0], [0.205, 0.088, 0]], [[0.02, 0.42, 0], [-0.165, 0.088, 0]], [[0.02, 0.33, 0], [0.01, 0.085, 0.055]], [[0.02, 0.33, 0], [0.01, 0.085, -0.055]]]) add(g, tube([p[0], p[0].map((v, i) => (v + p[1][i]) / 2), p[1]], 0.0011, 4, false, 5), M('plain', 0xe8d9b4));
  add(g, flag(0.05, 0.024, 0.2, 'v'), M('cloth', 0xc8262e, { side: 1 }), [0.02, 0.428, 0], [0, Math.PI, 0]);
  return g;
});
item('chalk', (c0 = 0xf4a8bc) => { const g = G(), c = group(g, [0, 0.12, 0], [H, 0, 0.6]); add(c, rough(lathe([[0, -0.35], [0.1, -0.35], [0.108, -0.34], [0.104, 0.3], [0.085, 0.335], [0.05, 0.35], [0, 0.352]], 36), 0.008, 16), M('stone', c0, { bump: 0.4, tile: 0.7, emit: c0, glow: 0.22 })); add(c, new THREE.CylinderGeometry(0.1165, 0.1185, 0.26, 40, 1, true), art(1024, 256, (q, w) => { q.fillStyle = '#35588e'; q.fillRect(0, 0, w, 256); q.fillStyle = '#f6e7bd'; q.fillRect(0, 20, w, 10); q.fillRect(0, 226, w, 10); q.font = 'bold 96px Georgia'; q.textAlign = 'center'; for (const x of [170, 512, 854]) q.fillText('CHALK', x, 160); }), [0, -0.05, 0]); const R = rng(6); for (let i = 0; i < 14; i++) add(g, rough(blob(0.006 + R() * 0.014, 2), 0.006, 60, i), M('stone', c0, { bump: 0.4, tile: 0.7, emit: c0, glow: 0.22 }), [0.1 + R() * 0.3, 0.006, -0.38 + R() * 0.2]); return g; });
item('coin', () => { const g = G(); coin(g, [0, 0, 0], [0, 0, 0], 8.5); return g; });


// ==================== sports: what you hold ====================
const chrome = () => M('steel', 0xe4e9ee, { rough: 0.6 });
function gripWrap(g, r, y0, y1, c, turns = 9) { add(g, new THREE.CylinderGeometry(r, r * 1.06, y1 - y0, 20), M('leather', c, { tile: 0.5 }), [0, (y0 + y1) / 2, 0]); const pts = []; for (let i = 0; i <= turns * 12; i++) { const a = i / 12 * TAU; pts.push([Math.cos(a) * r * 1.03, mix(y0, y1, i / (turns * 12)), Math.sin(a) * r * 1.03]); } add(g, tube(pts, r * 0.09, turns * 14, false, 5), M('leather', new THREE.Color(c).multiplyScalar(0.6).getHex(), { tile: 0.5 })); }
item('racket', () => {
  const g = G(), red = M('paint', 0xc4202c, { clear: 1, rough: 0.8 }), white = M('paint', 0xf6f4ee, { clear: 1, rough: 0.8 });
  const at = a => [Math.cos(a) * 0.106, 0.14 + Math.sin(a) * 0.132, 0], full = Array.from({ length: 48 }, (_, i) => at(i / 48 * TAU));
  add(g, tube(full, 0.0098, 110, true, 14), red, [0, 0, 0], [0, 0, 0], [1, 1, 1.25]);
  for (const a0 of [0.25, 2.35]) add(g, tube(Array.from({ length: 12 }, (_, i) => at(a0 + i / 11 * 0.55)), 0.0103, 24, false, 14), white, [0, 0, 0], [0, 0, 0], [1, 1, 1.25]);
  add(g, tube(Array.from({ length: 16 }, (_, i) => { const [x, y] = at(0.5 + i / 15 * 2.14); return [x * 1.075, 0.14 + (y - 0.14) * 1.065, 0]; }), 0.0042, 34, false, 8), M('rubber', 0x1c1e22), [0, 0, 0], [0, 0, 0], [1, 1, 2.6]);
  for (const s of [-1, 1]) add(g, tube([[s * 0.062, 0.036, 0], [s * 0.036, 0.0, 0], [s * 0.012, -0.045, 0], [s * 0.007, -0.075, 0]], 0.0082, 26, false, 12), red, [0, 0, 0], [0, 0, 0], [1, 1, 1.3]);
  const str = M('plain', 0xf4efdb, { rough: 0.35 });
  for (let i = -7; i <= 7; i++) { const x = i * 0.0132, h = Math.sqrt(Math.max(0, 1 - (x / 0.1) ** 2)) * 0.126; if (h > 0.02) add(g, tube(Array.from({ length: 19 }, (_, k) => [x, 0.14 + (k / 9 - 1) * h, (k + i) % 2 ? 0.0009 : -0.0009]), 0.00085, 36, false, 5), str); }
  for (let i = -9; i <= 9; i++) { const y = i * 0.0132, w = Math.sqrt(Math.max(0, 1 - (y / 0.126) ** 2)) * 0.1; if (w > 0.02) add(g, tube(Array.from({ length: 15 }, (_, k) => [(k / 7 - 1) * w, 0.14 + y, (k + i) % 2 ? -0.0009 : 0.0009]), 0.00085, 28, false, 5), str); }
  gripWrap(g, 0.0165, -0.3, -0.09, 0x23252c, 11); add(g, lathe([[0, -0.312], [0.019, -0.311], [0.0205, -0.303], [0.018, -0.294], [0, -0.293]], 24), M('rubber', 0x17181b)); add(g, lathe([[0.0125, -0.075], [0.0175, -0.078], [0.0185, -0.092], [0.016, -0.096]], 24), M('rubber', 0xf0ede4));
  return g;
});
item('javelin', () => {
  const g = G(), l = group(g, [0, 0, 0], [H, 0, 0]);
  add(l, lathe([[0, -1.2], [0.006, -1.19], [0.014, -0.7], [0.0195, 0], [0.019, 0.5], [0.0135, 1.16]], 24), M('paint', 0xf3f1ea, { clear: 1, rough: 0.7 }));
  for (const [y0, y1, c] of [[0.55, 0.72, 0xc4202c], [0.75, 0.79, 0x2a5ca8], [-0.62, -0.42, 0xc4202c], [-0.68, -0.65, 0x2a5ca8]]) add(l, new THREE.CylinderGeometry(0.0192 - Math.max(0, Math.abs(y1) - 0.5) * 0.007, 0.0192 - Math.max(0, Math.abs(y0) - 0.5) * 0.007, y1 - y0, 24), M('paint', c, { clear: 1 }), [0, (y0 + y1) / 2, 0]);
  add(l, lathe([[0.0136, 1.14], [0.0155, 1.15], [0.015, 1.3], [0.009, 1.41], [0, 1.45]], 24, 4), chrome());
  for (let i = 0; i < 26; i++) add(l, ring(0.0212, 0.0042, TAU, 7, 20), M('straw', i % 9 === 4 ? 0x8a5a2c : 0xd9c08c, { tile: 0.3 }), [0, -0.16 + i * 0.0083, 0], [H, 0.05, 0]);
  return g;
});
item('club', () => {
  const g = G(); add(g, new THREE.CylinderGeometry(0.0085, 0.0065, 0.76, 18), chrome(), [0, -0.27, 0]);
  for (let i = 0; i < 9; i++) add(g, ring(0.0078 - i * 0.0001, 0.0008, TAU, 6, 18), chrome(), [0, -0.12 - i * 0.045, 0], [H, 0, 0]);
  gripWrap(g, 0.0145, 0.08, 0.32, 0x1f2126, 14); add(g, lathe([[0, 0.327], [0.013, 0.326], [0.0165, 0.319], [0.015, 0.312]], 20), M('rubber', 0x17181b)); add(g, rod(0.0105, 0.0095, 0.045, 18), M('plain', 0x141518, { rough: 0.2, clear: 1 }), [0, -0.6, 0]);
  const h = group(g, [0.052, -0.652, 0], [0.42, 0, 0]);
  const blade = plate([[-0.062, -0.026], [0.03, -0.036], [0.075, -0.02], [0.088, 0.012], [0.076, 0.044], [0.04, 0.03], [-0.045, 0.01], [-0.062, 0.006]], 0.018, 0.005); add(h, blade, chrome());
  for (let i = 0; i < 8; i++) add(h, rbox(0.075 - i * 0.002, 0.0016, 0.0012, 0.0004), M('plain', 0x33373d), [0.026 + i * 0.002, -0.022 + i * 0.0068, 0.0092]);
  add(h, plate([[-0.03, -0.014], [0.03, -0.022], [0.062, -0.01], [0.06, 0.018], [0.02, 0.014]], 0.004, 0.001), M('paint', 0xa8202c, { clear: 0.8 }), [0, 0, -0.009]);
  add(g, rod(0.0105, 0.0115, 0.05, 18), chrome(), [-0.002, -0.632, 0]);
  return g;
});
function feathers(g, y, cock, hen, len = 0.15, w = 0.03, r = 0.007) { for (let i = 0; i < 3; i++) { const f = group(g, [0, 0, 0], [0, i / 3 * TAU, 0]); const c = i ? hen : cock;
  const geo = surf(26, 6, (u, v) => { const e = w * Math.pow(Math.sin(Math.min(1, u * 1.15 + 0.05) * Math.PI * 0.62), 0.8) * (u > 0.93 ? (1 - u) * 14 : 1), notch = 1 - 0.1 * step(0.8, 1, Math.abs(Math.sin(u * 19))); return [r + v * e * notch, y + (0.5 - u) * len + v * 0.02 * -1 + v * 0.008, Math.sin(v * 2) * 0.003 + Math.sin(u * 60 + v * 8) * 0.0007]; });
  add(f, paint(geo, (x, yy) => shade(c, new THREE.Color(c).multiplyScalar(0.55), 0.5 + 0.5 * Math.sin((yy * 1.0 + x * 0.9) * 420))), M('fur', 0xffffff, { side: 1 })); add(f, new THREE.CylinderGeometry(0.0011, 0.0011, len, 6), M('plain', 0xf3ead2), [r, y, 0]); } }
function arrowNew(feather, cock, broad, len = 0.76) {              // point down, like the game's
  const g = G(); add(g, new THREE.CylinderGeometry(0.0085, 0.0085, len, 14), M('wood', 0xd2a266, { clear: 0.35 }), [0, 0.09 + len / 2, 0]);
  if (broad) { add(g, plate([[0, 0], [0.043, 0.095], [0.03, 0.115], [0.008, 0.1], [-0.008, 0.1], [-0.03, 0.115], [-0.043, 0.095]], 0.007, 0.0028), M('iron', 0xaab0b8, { rough: 0.7 }), [0, 0, 0]); add(g, new THREE.CylinderGeometry(0.0105, 0.006, 0.07, 14), M('iron', 0x8a9098), [0, 0.105, 0]); }
  else add(g, lathe([[0, 0], [0.009, 0.035], [0.0125, 0.055], [0.0125, 0.095], [0.0095, 0.1]], 20), chrome());
  const top = 0.09 + len; for (const y of [top - 0.225, top - 0.035]) for (let i = 0; i < 6; i++) add(g, ring(0.0089, 0.0011, TAU, 5, 14), M('plain', 0x9c1f28, { rough: 0.5 }), [0, y + i * 0.002, 0], [H, 0, 0]);
  feathers(g, top - 0.13, cock, feather, 0.17, 0.034, 0.0085); for (const s of [-1, 1]) add(g, rbox(0.005, 0.022, 0.012, 0.002), M('plain', cock, { rough: 0.35 }), [s * 0.0048, top + 0.008, 0]); return g;
}
function bow() {
  const g = G(), pt = a => [0, Math.sin(a) * 0.4, -Math.cos(a) * 0.17 - 0.02], S = 1.15;
  const limb = surf(70, 14, (u, v) => { const k = u * 2 - 1, p = pt(k * S), q = pt(k * S + 0.01), rec = Math.pow(Math.max(0, Math.abs(k) - 0.8) / 0.2, 2) * 0.05, a = v * TAU, t = mix(1, 0.42, Math.pow(Math.abs(k), 1.4)); const ty = q[1] - p[1], tz = q[2] - p[2], l = Math.hypot(ty, tz) || 1; const off = Math.sin(a) * 0.0085 * (0.6 + t * 0.6); return [Math.cos(a) * 0.0165 * t, p[1] - tz / l * off, p[2] - rec + ty / l * off]; }, true);
  add(g, limb, M('wood', 0x8a4f24, { clear: 0.7, clearRough: 0.2 }));
  const tip = pt(S), str = M('plain', 0xf2e8cf, { rough: 0.7 }), z = tip[2] - 0.045;
  add(g, tube([[0, tip[1] - 0.004, z], [0, 0, z + 0.004], [0, -tip[1] + 0.004, z]], 0.0028, 20, false, 6), str); add(g, new THREE.CylinderGeometry(0.0027, 0.0027, 0.09, 8), M('plain', 0xa3222e, { rough: 0.6 }), [0, 0, z + 0.004]);
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) add(g, ring(0.0075, 0.0014, TAU, 5, 14), str, [0, s * (tip[1] - 0.012 + i * 0.0024), z - 0.003], [H, 0, 0]); add(g, blob(0.0095, 4), M('stone', 0xf1e6cc, { rough: 0.5 }), [0, s * (tip[1] + 0.006), z - 0.006], [0, 0, 0], [0.8, 1.5, 0.8]); }
  const gr = group(g, [0, 0, pt(0)[2]]); gripWrap(gr, 0.0205, -0.062, 0.062, 0x4a2a18, 9); for (const y of [-0.07, 0.07]) for (let i = 0; i < 4; i++) add(gr, ring(0.0175, 0.0018, TAU, 5, 20), M('plain', 0xc4202c, { rough: 0.4 }), [0, y + i * 0.0033 - 0.005, 0], [H, 0, 0]);
  return g;
}
item('bow', bow);
item('nocked', () => { const g = G(), a = arrowNew(0xe0b02c, 0x2f6fc0, false, 0.66); a.position.set(0.02, 0.026, -0.42); a.rotation.set(H, 0, 0); g.add(a); return g; });
item('arrow', (feather = 0xc4303a, cock = 0xf6f0e0, broad = false) => { const g = G(), a = arrowNew(feather, cock, broad); a.rotation.z = 0.95; a.position.y = 0.01; g.add(a); return g; });
// the same arrow in the air: nose along +z
item('shaft', () => { const g = G(), a = arrowNew(0xe0b02c, 0x2f6fc0, false); a.rotation.x = -H; a.position.z = 0.56; g.add(a); return g; });
item('wolfarrows', () => { const g = G(); for (const [x, z, l, t] of [[-0.022, 0, 0.09, 0.3], [0.022, 0.01, -0.09, 1.4], [0, 0.035, 0, 2.2]]) { const a = arrowNew(0x6a5644, 0xe0d6bf, true); a.position.set(x, 0, z); a.rotation.set(0, t, l); g.add(a); } for (let i = 0; i < 7; i++) add(g, tube(Array.from({ length: 14 }, (_, k) => [Math.cos(k / 14 * TAU) * 0.033, 0, 0.013 + Math.sin(k / 14 * TAU) * 0.034]), 0.0042, 26, true, 6), cord(), [0, 0.4 + i * 0.0075, 0]); add(g, tube([[0.03, 0.42, 0.02], [0.06, 0.4, 0.05], [0.055, 0.34, 0.06]], 0.004, 14), cord()); return g; });
item('quiver', () => {
  const g = G(), l = hide(0x85502a), d = hide(0x40251a);
  add(g, lathe([[0, -0.06], [0.05, -0.06], [0.057, -0.05], [0.07, 0.2], [0.086, 0.555], [0.08, 0.557], [0.066, 0.2], [0.05, -0.04], [0, -0.04]], 40), l);
  for (const [y, r] of [[-0.035, 0.0595], [0.535, 0.0865]]) { add(g, lathe([[r - 0.002, -0.026], [r + 0.0035, -0.024], [r + 0.0045, 0.024], [r - 0.001, 0.026]], 40), d, [0, y, 0]); for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const a = i / 22 * TAU; add(g, rbox(0.009, 0.0022, 0.0022, 0.0008), M('plain', 0xf0ddb0), [Math.sin(a) * (r + 0.0045), y + s * 0.018, Math.cos(a) * (r + 0.0045)], [0, a, 0]); } }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) add(g, tube([[-s * 0.02, 0.2 + i * 0.045, 0.071 + i * 0.003], [0, 0.222 + i * 0.045, 0.0775 + i * 0.003], [s * 0.02, 0.245 + i * 0.045, 0.0745 + i * 0.003]], 0.003, 10), M('leather', 0xd8b070));
  add(g, surf(50, 3, (u, v) => { const a = u * Math.PI; return [-0.075 - Math.sin(a) * 0.12, 0.5 - u * 0.47, (v - 0.5) * 0.026 + Math.sin(u * 7) * 0.012]; }), hide(0x40251a).clone ? M('leather', 0x40251a, { side: 1 }) : d); add(g, plate([[-0.02, -0.02], [0.02, -0.02], [0.02, 0.02], [-0.02, 0.02]], 0.004, 0.001, [[-0.013, -0.013], [0.013, -0.013], [0.013, 0.013], [-0.013, 0.013]].map(p => p) && [[[-0.013, -0.013], [-0.013, 0.013], [0.013, 0.013], [0.013, -0.013]]]), brass(), [-0.19, 0.29, 0.012], [0, H, 0]);
  for (const [x, z, t] of [[-0.035, -0.015, 0], [0.035, -0.02, 1], [0, 0.035, 2], [0.005, -0.045, 3], [0.03, 0.028, 4]]) { const a = arrowNew(t % 2 ? 0xe9bf2a : 0xc4303a, 0x2f66b4, false); a.position.set(x, 0.0, z); a.rotation.set(z * 1.6, t * 1.3, -x * 1.6); g.add(a); }
  return g;
});

// ==================== sports: on the ground ====================
const PHI = (1 + Math.sqrt(5)) / 2, norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
const FIVES = [[0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI], [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0], [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1]].map(norm);
const SIXES = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) { const d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (d(FIVES[i], FIVES[j]) > 0.4 && d(FIVES[j], FIVES[k]) > 0.4 && d(FIVES[i], FIVES[k]) > 0.4) SIXES.push(norm([0, 1, 2].map(q => FIVES[i][q] + FIVES[j][q] + FIVES[k][q]))); }
const skins = {};
const footSkin = () => skins.f || (skins.f = ballSkin((x, y, z) => { let a = 0, b = 0, five = false; FIVES.forEach(f => { const d = (f[0] * x + f[1] * y + f[2] * z) / 0.9393; if (d > a) { b = a; a = d; five = true; } else if (d > b) b = d; }); SIXES.forEach(f => { const d = (f[0] * x + f[1] * y + f[2] * z) / 0.915; if (d > a) { b = a; a = d; five = false; } else if (d > b) b = d; }); const e = a - b, seam = step(0, 0.03, e), stitch = e > 0.018 && e < 0.034 && Math.sin((x * 3 + y * 5 + z * 4) * 60) > 0.2 ? 0.12 : 0, n = KIT.noise3(x * 45, y * 45, z * 45), m = KIT.noise3(x * 3, y * 3, z * 3, 5); const c = five ? 0.075 : 0.93 - Math.max(0, m) * 0.1, k = c * (0.4 + 0.6 * seam) - stitch * c; return [[k, k * (five ? 1 : 0.99), k * (five ? 1.1 : 0.95)], seam + n * 0.02 - stitch * 0.5, 0.34 + 0.1 * n]; }, 5, { clearcoat: 0.5, clearcoatRoughness: 0.25 }));
item('football', () => { const g = G(); add(g, new THREE.SphereGeometry(0.34, 64, 40), footSkin(), [0, 0, 0], [0.3, 0.5, 0.2]); return g; });
const DIMPLES = Array.from({ length: 320 }, (_, i) => { const y = 1 - (i + 0.5) / 160, q = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * q, y, Math.sin(a) * q]; });
const golfSkin = () => skins.g || (skins.g = ballSkin((x, y, z) => { let b = -1; for (const d of DIMPLES) { if (Math.abs(d[1] - y) > 0.11) continue; const k = d[0] * x + d[1] * y + d[2] * z; if (k > b) b = k; } const r = Math.acos(Math.min(1, b)) / 0.092, h = r < 1 ? r * r : 1, mark = Math.abs(y) < 0.045 && Math.abs(z) < 0.32 && x > 0; return [mark ? [0.75, 0.12, 0.14] : [0.95 - (1 - h) * 0.12, 0.95 - (1 - h) * 0.12, 0.92 - (1 - h) * 0.1], h, 0.24]; }, 4, { clearcoat: 1, clearcoatRoughness: 0.08 }));
item('golfplay', () => { const g = G(); add(g, new THREE.SphereGeometry(0.16, 40, 28), golfSkin()); return g; });
item('golfball', () => { const g = G(); add(g, new THREE.SphereGeometry(0.14, 64, 40), golfSkin(), [0, 0.2, 0], [0.2, -1.2, 0.25]); add(g, lathe([[0, -0.02], [0.012, 0], [0.014, 0.045], [0.045, 0.068], [0.05, 0.076], [0.042, 0.072], [0, 0.062]], 28), M('paint', 0xe8b52a, { clear: 0.8 })); const R = rng(8); for (let i = 0; i < 46; i++) { const a = R() * TAU, r = 0.08 + R() * 0.2; leafAt(g, 0.06 + R() * 0.08, 0.004, [Math.cos(a) * r, 0, Math.sin(a) * r], [0, R() * 6, 1.1 + R() * 0.3], [0x4e8a30, 0x68a03e][i % 2], -0.1); } return g; });
const seam = Array.from({ length: 160 }, (_, i) => { const t = i / 160 * TAU, a = Math.PI / 4 - (H - 0.44) * Math.cos(t) * 0 , A = 0.75, B = 0.25, x = A * Math.cos(t) + B * Math.cos(3 * t), y = A * Math.sin(t) - B * Math.sin(3 * t), z = 2 * Math.sqrt(A * B) * Math.sin(2 * t); return norm([x, y, z]); });
const tennisSkin = () => skins.t || (skins.t = ballSkin((x, y, z) => { let b = -1; for (const s of seam) { const d = s[0] * x + s[1] * y + s[2] * z; if (d > b) b = d; } const a = Math.acos(Math.min(1, b)), w = step(0.055, 0.075, a), f = KIT.noise3(x * 38, y * 38, z * 38), q = KIT.noise3(x * 90, y * 90, z * 90, 4), k = 0.86 + f * 0.16 + q * 0.12; return [[mix(0.95, 0.8 * k, w), mix(0.95, 0.9 * k, w), mix(0.9, 0.16 * k, w)], w * (0.8 + f * 0.35 + q * 0.4), 0.95]; }, 3, { sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xf4ff9a) }));
item('tennisball', () => { const g = G(); add(g, new THREE.SphereGeometry(0.16, 40, 28), tennisSkin(), [0, 0, 0], [0.5, 0.4, 0.3]); return g; });
const clothFlag = (g, w, h, m, p, r) => add(g, flag(w, h, 0.14), m, p, r);
item('golfflag', (n = 7) => {
  const g = G(); add(g, lathe([[0.34, 0.0], [0.36, 0.004], [0.36, 0.022], [0.345, 0.026], [0.335, 0.02], [0.33, 0.004]], 60), M('paint', 0xffffff)); add(g, new THREE.CircleGeometry(0.335, 48), M('soil', 0x2c2219), [0, 0.006, 0], [-H, 0, 0]);
  add(g, new THREE.CylinderGeometry(0.02, 0.026, 2.2, 18), M('paint', 0xf8f6f0, { clear: 0.9 }), [0, 1.1, 0]); for (let i = 0; i < 3; i++) add(g, new THREE.CylinderGeometry(0.0255, 0.026, 0.14, 18), M('paint', 0xc4202c, { clear: 0.9 }), [0, 0.3 + i * 0.4, 0]); add(g, blob(0.034, 5), brass(), [0, 2.22, 0]);
  const front = flag(0.9, 0.5, 0.16), back = front.clone(), printed = art(720, 400, (q, w, h) => { q.fillStyle = '#c01f2e'; q.fillRect(0, 0, w, h); q.fillStyle = '#f6f1e2'; q.fillRect(0, 0, 26, h); q.fillRect(0, h - 34, w, 8); q.fillRect(0, 26, w, 8); q.font = 'bold 270px Georgia'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(n), w / 2, h / 2 + 12); }, { weave: 'cloth', rep: 9 }), x = back.index, U = back.attributes.uv, N = back.attributes.normal;
  for (let i = 0; i < x.count; i += 3) { const t = x.getX(i); x.setX(i, x.getX(i + 1)); x.setX(i + 1, t); } for (let i = 0; i < U.count; i++) { N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); }
  const V = front.attributes.uv; for (let i = 0; i < V.count; i++) V.setX(i, 1 - V.getX(i));
  add(g, front, printed, [0.024, 1.93, 0]); add(g, back, printed, [0.024, 1.93, 0]);
  for (const y of [1.72, 2.14]) add(g, ring(0.028, 0.005, TAU, 8, 20), brass(), [0, y, 0], [H, 0, 0]); return g;
});
item('cornerflag', () => { const g = G(); add(g, new THREE.CylinderGeometry(0.019, 0.022, 1.3, 18), M('paint', 0xf8f6f0, { clear: 0.9 }), [0, 0.65, 0]); for (const y of [0.2, 0.55, 0.9]) add(g, new THREE.CylinderGeometry(0.0212, 0.0216, 0.1, 18), M('paint', 0xc4202c, { clear: 0.9 }), [0, y, 0]); add(g, blob(0.025, 5), M('rubber', 0x26282c), [0, 1.31, 0]); add(g, lathe([[0, 0], [0.07, 0.002], [0.05, 0.02], [0.026, 0.035]], 28, 4), M('rubber', 0x26282c)); add(g, flag(0.42, 0.28, 0.2, 'swallow'), M('cloth', 0xf0b820, { side: 1, sheen: 0.5 }), [0.02, 1.14, 0]); for (const y of [1.02, 1.26]) add(g, ring(0.022, 0.004, TAU, 8, 18), M('plain', 0xffffff), [0, y, 0], [H, 0, 0]); return g; });
item('hurdle', (y0 = 0.76, W = 3.4) => {
  const g = G(), al = M('steel', 0xd4d9de, { rough: 1.2 }); for (const s of [-1, 1]) for (const k of [0, 1]) { const x = s * (k ? 0.12 : W / 2 - 0.12); add(g, tube([[x, 0.02, 0.62], [x, 0.022, 0.1], [x, 0.03, 0.02], [x, 0.08, 0], [x, y0, 0]], 0.021, 50, false, 14), al); add(g, rod(0.024, 0.024, 0.05, 18), M('rubber', 0x1c1e22), [x, 0.024, 0.62], [H, 0, 0]); add(g, rbox(0.06, 0.05, 0.12, 0.012), M('rubber', 0x1c1e22), [x, 0.027, 0.22]); add(g, rod(0.026, 0.026, 0.06, 18), M('rubber', 0xc4202c), [x, y0 * 0.66, 0]); }
  for (const s of [-1, 1]) { add(g, rbox(W / 2 - 0.05, 0.07, 0.022, 0.01), M('paint', 0xfaf8f2, { clear: 0.9 }), [s * W / 4, y0, 0]); for (const [a, b] of Array.from({ length: Math.max(1, Math.floor((W / 2 - 0.1) / 0.6)) }, (_, i) => [0.12 + i * 0.6, 0.3])) add(g, rbox(b, 0.071, 0.0235, 0.01), M('paint', 0xc4202c, { clear: 0.9 }), [s * (0.05 + a + b / 2 - 0.02), y0, 0]); add(g, tube([[s * 0.12, y0 * 0.4, 0], [s * W / 4, y0 * 0.4, 0], [s * (W / 2 - 0.12), y0 * 0.4, 0]], 0.012, 8), al); }
  return g;
});
item('blocks', () => {
  const g = G(), al = M('steel', 0xc8ced4, { rough: 1.1 }); add(g, rbox(0.62, 0.028, 0.055, 0.006), al, [0, 0.03, 0]); for (let i = 0; i < 22; i++) add(g, rbox(0.006, 0.012, 0.035, 0.002), M('plain', 0x33373d), [-0.27 + i * 0.0257, 0.041, 0]);
  for (const x of [-0.27, 0.27]) { add(g, rbox(0.035, 0.018, 0.2, 0.006), al, [x, 0.014, 0]); for (const z of [-0.08, 0.08]) add(g, new THREE.ConeGeometry(0.006, 0.02, 10), chrome(), [x, 0, z], [Math.PI, 0, 0]); }
  for (const [x, z] of [[-0.12, -0.085], [0.12, 0.085]]) { const b = group(g, [x, 0.045, z], [0, 0, -0.62]); add(b, rbox(0.024, 0.2, 0.125, 0.008), M('paint', 0x1f4f9c, { clear: 0.8 }), [0, 0.095, 0]); add(b, rbox(0.012, 0.18, 0.115, 0.005), M('rubber', 0x25272b), [-0.016, 0.097, 0]); for (let i = 0; i < 9; i++) add(b, rbox(0.005, 0.006, 0.108, 0.002), M('rubber', 0x3b3e44), [-0.0235, 0.022 + i * 0.0185, 0]); add(g, tube([[x + 0.1, 0.13, z], [x + 0.15, 0.08, z], [x + 0.14, 0.045, z * 0.4]], 0.009, 14), al); add(g, rod(0.014, 0.014, 0.012, 6), brass(), [x, 0.05, z * 0.35]); }
  return g;
});
item('target', () => {
  const g = G(), S = M('straw', 0xd9b566, { bump: 1.2 }), f = group(g, [0, 1.5, 0]); for (let i = 0; i < 13; i++) add(f, ring(0.035 + i * 0.0655, 0.036, TAU, 10, 64), S, [0, 0, 0], [0, 0, 0], [1, 1, 2.4]); for (let i = 0; i < 18; i++) add(f, tube([[Math.cos(i * TAU / 18) * 0.1, Math.sin(i * TAU / 18) * 0.1, 0.088], [Math.cos(i * TAU / 18 + 0.1) * 0.5, Math.sin(i * TAU / 18 + 0.1) * 0.5, 0.09], [Math.cos(i * TAU / 18) * 0.86, Math.sin(i * TAU / 18) * 0.86, 0.06]], 0.004, 14, false, 6), cord());
  add(f, new THREE.CircleGeometry(0.64, 72), art(1024, 1024, q => { for (const [r, c] of [[512, '#f4f0e4'], [344, '#2458a4'], [180, '#c4242c'], [74, '#eebc28']]) { q.fillStyle = c; q.beginPath(); q.arc(512, 512, r, 0, 7); q.fill(); } q.strokeStyle = 'rgba(20,20,20,.55)'; q.lineWidth = 3; for (const r of [428, 344, 262, 180, 127, 74, 30]) { q.beginPath(); q.arc(512, 512, r, 0, 7); q.stroke(); } const R = rng(4); q.fillStyle = 'rgba(38,28,18,.85)'; for (let i = 0; i < 34; i++) { q.beginPath(); q.arc(512 + (R() + R() - 1) * 340, 512 + (R() + R() - 1) * 340, 5, 0, 7); q.fill(); } }, { rough: 0.95 }), [0, 0, 0.1]);
  for (let i = 0; i < 4; i++) add(f, new THREE.CylinderGeometry(0.007, 0.007, 0.02, 10), chrome(), [Math.cos(i * H + 0.8) * 0.61, Math.sin(i * H + 0.8) * 0.61, 0.105], [H, 0, 0]);
  for (const s of [-1, 1]) { add(g, warp(rbox(0.09, 2.45, 0.06, 0.012, 4), (x, y, z) => [x, y, z]), M('wood', 0x7a5230, { bump: 1.3 }), [s * 0.42, 1.18, -0.16], [-0.06, 0, s * 0.24]); } add(g, rbox(0.09, 2.5, 0.06, 0.012), M('wood', 0x7a5230), [0, 1.16, -0.5], [0.24, 0, 0]); add(g, rbox(1.3, 0.09, 0.07, 0.012), M('wood', 0x8a5f38), [0, 0.63, -0.09]);
  for (const [x, y, t] of [[0.12, 1.58, 0.1], [-0.2, 1.36, -0.12]]) { const a = arrowNew(0xe0b02c, 0x2f66b4, false); a.position.set(x, y, 0.02); a.rotation.set(H - 0.04, 0, t); g.add(a); }
  return g;
});
const netTex = () => skins.n || (skins.n = (() => { const m = art(128, 128, q => { q.clearRect(0, 0, 128, 128); q.strokeStyle = '#f8f6ee'; q.lineWidth = 13; q.strokeRect(0, 0, 128, 128); q.fillStyle = '#ffffff'; for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128]]) { q.beginPath(); q.arc(x, y, 14, 0, 7); q.fill(); } }, { side: 1, cut: 1 }); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; return m; })());
const net = (g, fn, nx, ny, m = netTex()) => { m.alphaTest = 0.02; m.depthWrite = false; const geo = surf(16, 24, fn), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * nx, uv.getY(i) * ny); return add(g, geo, m); };
item('goal', () => {
  const g = G(), w = M('paint', 0xfaf9f4, { clear: 1, rough: 0.7 }); add(g, tube([[-3.7, 0, 0], [-3.7, 1.2, 0], [-3.7, 2.42, 0], [-3.62, 2.5, 0], [0, 2.5, 0], [3.62, 2.5, 0], [3.7, 2.42, 0], [3.7, 1.2, 0], [3.7, 0, 0]], 0.062, 140, false, 20), w);
  for (const s of [-1, 1]) { add(g, tube([[s * 3.7, 2.45, 0], [s * 3.7, 2.4, -0.7], [s * 3.7, 1.9, -1.1], [s * 3.7, 0.05, -1.9], [s * 3.7, 0.045, -1], [s * 3.7, 0.045, 0]], 0.028, 80, false, 12), w); net(g, (u, v) => { const y = u * 2.45, back = y > 1.9 ? mix(1.1, 0.7, (y - 1.9) / 0.55) : mix(1.9, 1.1, y / 1.9); return [s * 3.7 - s * Math.sin(u * 3.1) * Math.sin(v * 3.1) * 0.1, y, -v * back]; }, 13, 17); }
  add(g, tube([[-3.7, 0.045, -1.9], [0, 0.045, -1.9], [3.7, 0.045, -1.9]], 0.028, 20, false, 12), w);
  net(g, (u, v) => { const t = u, y = t < 0.75 ? t / 0.75 * 1.9 : 1.9 + (t - 0.75) / 0.25 * 0.52, z = t < 0.75 ? -mix(1.9, 1.1, t / 0.75) : -mix(1.1, 0.7, (t - 0.75) / 0.25); return [(v - 0.5) * 7.4, y - Math.sin(v * 9.42) ** 2 * 0.05, z - Math.sin(v * 3.14) * Math.sin(t * 3.14) * 0.22 - Math.sin(v * 22) * 0.02]; }, 62, 22); net(g, (u, v) => [(v - 0.5) * 7.4, 2.42 + u * 0.05 - Math.sin(v * 9.42) ** 2 * 0.04, -mix(0.7, 0.03, u)], 62, 6);
  return g;
});
item('tennisnet', () => {
  const g = G(), sag = v => 1.0 - 0.07 * (1 - (v * 2 - 1) ** 2), dark = skins.d || (skins.d = (() => { const m = art(128, 128, q => { q.strokeStyle = '#24282a'; q.lineWidth = 17; q.strokeRect(0, 0, 128, 128); }, { side: 1, cut: 1 }); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; return m; })());
  net(g, (u, v) => [(v - 0.5) * 11.5, mix(0.04, sag(v), u), Math.sin(v * 25) * 0.012 * (1 - u)], 150, 13, dark); add(g, surf(6, 60, (u, v) => [(v - 0.5) * 11.5, sag(v) - 0.045 + Math.sin(u * TAU) * 0.045, Math.cos(u * TAU) * 0.014]), M('cloth', 0xfbf9f2, { side: 1 })); add(g, rbox(0.06, 0.92, 0.012, 0.004), M('cloth', 0xfbf9f2), [0, 0.47, 0.012]); add(g, rbox(0.1, 0.04, 0.04, 0.008), brass(), [0, 0.03, 0.01]);
  for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(0.052, 0.056, 1.1, 24), M('paint', 0x23503a, { clear: 0.9 }), [s * 5.8, 0.55, 0]); add(g, blob(0.056, 6), M('paint', 0x23503a, { clear: 0.9 }), [s * 5.8, 1.1, 0], [0, 0, 0], [1, 0.6, 1]); add(g, rod(0.045, 0.045, 0.05, 20), chrome(), [s * 5.87, 0.82, 0], [0, 0, H]); add(g, tube([[s * 5.9, 0.82, 0], [s * 5.93, 0.9, 0], [s * 5.93, 0.96, 0.03]], 0.012, 10), chrome()); add(g, lathe([[0.056, 0], [0.09, 0], [0.09, 0.02], [0.056, 0.026]], 28), chrome(), [s * 5.8, 0, 0]); }
  return g;
});
item('furlong', (n = 2) => { const g = G(); for (let i = 0; i < 6; i++) add(g, new THREE.CylinderGeometry(0.045, 0.045, 0.25, 26), M('paint', i % 2 ? 0xb81e28 : 0xf8f6ee, { clear: 0.7 }), [0, 0.125 + i * 0.25, 0]); add(g, rod(0.3, 0.3, 0.05, 60), M('paint', 0xb81e28, { clear: 0.9 }), [0, 1.7, 0], [H, 0, 0]); for (const s of [0, 1]) { add(g, new THREE.CircleGeometry(0.255, 56), art(512, 512, q => { q.fillStyle = '#f8f5ea'; q.fillRect(0, 0, 512, 512); q.strokeStyle = '#1e2430'; q.lineWidth = 8; q.beginPath(); q.arc(256, 256, 232, 0, 7); q.stroke(); q.fillStyle = '#1e2430'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 340px Georgia'; q.fillText(String(n), 256, 262); q.font = 'bold 44px Georgia'; q.fillText('FURLONGS', 256, 432); }, { rough: 0.35 }), [0, 1.7, s ? -0.026 : 0.026], [0, s * Math.PI, 0]); add(g, ring(0.268, 0.012, TAU, 10, 60), brass(), [0, 1.7, s ? -0.026 : 0.026]); } add(g, blob(0.035, 5), brass(), [0, 2.03, 0]); add(g, lathe([[0.045, 0.05], [0.09, 0.03], [0.1, 0], [0, 0]], 26), M('stone', 0x9a9a92)); return g; });
item('jump', () => {
  const g = G(), w = M('paint', 0xf8f6ee, { clear: 0.6 }); for (const s of [-1, 1]) { for (const x of [1.62, 2.12]) { add(g, rbox(0.09, 1.35, 0.09, 0.014), w, [s * x, 0.68, 0]); add(g, warp(new THREE.CylinderGeometry(0.0, 0.066, 0.07, 4), (a, b, c) => [a, b, c]), M('paint', 0xb81e28), [s * x, 1.39, 0], [0, Math.PI / 4, 0]); add(g, rbox(0.09, 0.07, 0.62, 0.012), w, [s * x, 0.035, 0]); } for (const y of [0.28, 0.5, 0.72, 0.94, 1.16]) add(g, rbox(0.44, 0.06, 0.03, 0.008), M('paint', y === 0.72 ? 0xb81e28 : 0xf8f6ee), [s * 1.87, y, 0]); for (let i = 0; i < 3; i++) add(g, lathe([[0.052, 0], [0.07, 0.012], [0.07, 0.03]], 20), M('iron', 0x3c4046, { side: 1 }), [s * 1.55, 0.36 + i * 0.28, 0], [0, 0, 0], [1, 1, 1]); }
  for (let b = 0; b < 3; b++) for (let i = 0; i < 7; i++) add(g, new THREE.CylinderGeometry(0.05, 0.05, 3.1 / 7, 26, 1, i > 0 && i < 6), M('paint', (i + b) % 2 ? 0xf8f6ee : [0xb81e28, 0x2458a4, 0xb81e28][b], { clear: 0.7 }), [(i - 3) * 3.1 / 7, 0.45 + b * 0.28, 0], [0, 0, H]);
  const R = rng(12); for (const x of [-1.05, 0, 1.05]) { add(g, rbox(0.8, 0.16, 0.2, 0.02), M('wood', 0x7a5230), [x, 0.08, 0.16]); for (let i = 0; i < 16; i++) { const p = [x - 0.36 + R() * 0.72, 0.2 + R() * 0.08, 0.1 + R() * 0.13]; if (i % 2) bloom(g, 'daisy', [0xf0bc2c, 0xe0568e, 0xfaf9f4][i % 3], p, [R() - 0.5, 1, 0.5], 0.7); leafAt(g, 0.12, 0.03, [p[0], 0.15, p[2]], [0, R() * 6, 0.9], 0x4f8f34); } }
  return g;
});
item('buoy', () => { const g = G(), o = M('paint', 0xe04a14, { clear: 1 }), w = M('paint', 0xf8f6ee, { clear: 1 }); add(g, lathe([[0, -0.2], [0.24, -0.19], [0.36, -0.1], [0.405, 0.02], [0.405, 0.135]], 60, 5), o); add(g, lathe([[0.405, 0.135], [0.412, 0.14], [0.385, 0.27], [0.325, 0.385]], 60, 4), w); add(g, lathe([[0.325, 0.385], [0.24, 0.52], [0.11, 0.6], [0.075, 0.68], [0.066, 0.92]], 60, 5), o); add(g, ring(0.405, 0.022, TAU, 12, 60), M('rubber', 0x24262a), [0, 0.06, 0], [H, 0, 0]); add(g, lathe([[0.066, 0.9], [0.085, 0.905], [0.085, 0.93], [0.066, 0.94]], 28), chrome()); add(g, lathe([[0, 0.94], [0.055, 0.94], [0.058, 1.0], [0.035, 1.04], [0, 1.05]], 26, 4), M('plain', 0xffc24a, { rough: 0.1, clear: 1, emit: 0xff9a20, glow: 0.6 })); for (const s of [-1, 1]) add(g, tube([[s * 0.09, 0.62, 0], [s * 0.17, 0.68, 0], [s * 0.17, 0.78, 0], [s * 0.075, 0.82, 0]], 0.013, 20), chrome()); return g; });
// One racing scull lying along +x, its collar at the origin: handle inboard (-x),
// blade outboard. `k` is its length against a full-size one.
function scull(k = 0.9) {
  const g = G(), c = M('plain', 0x1b1d22, { rough: 0.3, clear: 1 }), a = 1.6 * k;
  add(g, new THREE.CylinderGeometry(0.017, 0.021, 2.35 * k, 14), c, [0.455 * k, 0, 0], [0, 0, -H]);
  add(g, rod(0.036, 0.036, 0.022, 20), M('plain', 0xb81e28, { rough: 0.4 }), [-0.04, 0, 0], [0, 0, H]); add(g, rod(0.027, 0.027, 0.2, 18), M('plain', 0x2f6cc0, { rough: 0.4 }), [0.06, 0, 0], [0, 0, H]);
  const h = group(g, [-0.76 * k, 0, 0], [0, 0, H]); gripWrap(h, 0.018, -0.08, 0.08, 0x2f6cc0, 5);
  const face = art(512, 256, (q, w, hh) => { q.translate(0, hh); q.scale(1, -1); q.fillStyle = '#1f5fae'; q.fillRect(0, 0, w, hh); q.fillStyle = '#fbf8ee'; q.beginPath(); q.moveTo(210, 0); q.lineTo(300, 0); q.lineTo(400, hh); q.lineTo(310, hh); q.fill(); q.fillStyle = '#c4202c'; q.beginPath(); q.moveTo(315, 0); q.lineTo(355, 0); q.lineTo(455, hh); q.lineTo(415, hh); q.fill(); }, { side: 1, rough: 0.25 });
  // broad and cupped, deeper below the shaft than above it, as a cleaver blade is
  const blade = surf(24, 12, (u, v) => { const j = v * 2 - 1, open = step(0, 0.45, u), corner = u > 0.93 ? Math.sqrt(Math.max(0, 1 - ((u - 0.93) / 0.07) ** 2 * 0.35)) : 1, y = j > 0 ? j * mix(0.018, 0.085, open) * corner : j * mix(0.018, 0.135, open) * corner; return [a + u * 0.46, y, -Math.sin(u * 2.6) * 0.03 - j * j * 0.012 * open]; });
  const uv = blade.attributes.uv, p = blade.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - a) / 0.46, (p.getY(i) + 0.135) / 0.22);
  add(g, blade, face);
  add(g, tube([[a - 0.15, 0, 0], [a + 0.1, 0, -0.016], [a + 0.35, 0.0, -0.026]], 0.0125, 14, false, 8), c);
  return g;
}
item('scull', scull);
item('oar', () => { const g = G(), s = scull(1); s.rotation.x = -H + 0.1; s.position.y = 0.05; g.add(s); return g; });
// A racing shell, bow along +z. The rowers sit facing the stern, so they travel
// backwards. `seats` are the places along it; the sculls are separate, as they move.
item('shell', (...where) => {
  const Z1 = where.pop(), Z0 = where.pop(), seats = where.flat();
  const g = G(), TOP = 0.42, BOT = 0.04, MID = (Z0 + Z1) / 2, HALF = (Z1 - Z0) / 2 + 0.05, end = z => Math.abs((z - MID) / HALF);
  const Z = u => mix(Z0, Z1, u), W = z => 0.3 * Math.pow(Math.max(0, 1 - Math.pow(end(z), 2.3)), 0.8) + 0.006, keel = z => BOT + 0.2 * Math.pow(end(z), 4), top = z => TOP - 0.07 * Math.pow(end(z), 2);
  const white = M('plain', 0xf7f7f3, { rough: 0.22, clear: 1, clearRough: 0.04, side: 1 }), carbon = M('plain', 0x1b1d22, { rough: 0.35, clear: 1, side: 1 }), al = M('steel', 0xd6dbe0, { rough: 0.8 });
  const A = Math.min(...seats) - 0.98, B = Math.max(...seats) + 0.62;           // the open part
  const skin = art(1024, 512, (q, w, h) => { q.fillStyle = '#f8f7f2'; q.fillRect(0, 0, w, h); for (const s of [0, 1]) { const y = f => s ? h - f * h : f * h; const band = (a, b, c) => { q.fillStyle = c; q.fillRect(0, Math.min(y(a), y(b)), w, Math.abs(b - a) * h); }; band(0.045, 0.12, '#1f5fae'); band(0.13, 0.15, '#c4202c'); } }, { side: 1, rough: 0.22 });
  skin.clearcoat = 1; skin.clearcoatRoughness = 0.05;
  const hull = surf(90, 36, (u, v) => { const z = Z(u), a = (v - 0.5) * Math.PI; return [Math.sin(a) * W(z), mix(keel(z), top(z), 1 - Math.pow(Math.cos(a), 0.8)), z]; }), uv = hull.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i));    // the stripes run along it
  add(g, hull, skin);
  for (const [a, b] of [[Z0, A], [B, Z1]]) add(g, surf(30, 12, (u, v) => { const z = mix(a, b, u), k = v * 2 - 1, w = W(z); return [k * w, top(z) + (1 - k * k) * 0.055 * Math.min(1, w / 0.15), z]; }), white);
  // the cockpit: a carbon tray, washboards along both sides, and the splash guard ahead of it
  add(g, surf(30, 16, (u, v) => { const z = mix(A, B, u), a = (v - 0.5) * Math.PI, w = W(z) - 0.022; return [Math.sin(a) * w, mix(0.24, top(z), Math.pow(1 - Math.cos(a), 2.2)), z]; }), carbon);
  for (const z of [A, B]) add(g, new THREE.CircleGeometry(1, 26), carbon, [0, 0.36, z], [0, 0, 0], [W(z) - 0.02, 0.1, 1]);
  for (const s of [-1, 1]) add(g, tube(Array.from({ length: 20 }, (_, i) => { const z = mix(A, B, i / 19); return [s * W(z), top(z) + 0.012, z]; }), 0.013, 40, false, 8), carbon);
  add(g, tube([[-0.2, 0.43, B - 0.18], [-0.12, 0.53, B + 0.06], [0, 0.56, B + 0.2], [0.12, 0.53, B + 0.06], [0.2, 0.43, B - 0.18]], 0.013, 30), carbon);
  add(g, blob(0.034, 6), M('plain', 0xfafafa, { rough: 0.35, clear: 1 }), [0, top(Z1) - 0.03, Z1]); add(g, plate([[-0.05, 0], [0.05, 0], [0.05, 0.1], [-0.05, 0.1]], 0.004, 0.001), M('plain', 0xf6d02c, { rough: 0.4 }), [0, top(Z1 - 0.35) + 0.02, Z1 - 0.35], [0, H, 0]);
  add(g, plate([[-0.09, 0], [0.09, 0], [0.05, -0.12], [-0.03, -0.12]], 0.004, 0.001), carbon, [0, keel(Z0 + 1.2) + 0.01, Z0 + 1.2], [0, H, 0]);
  const name = art(1024, 128, (q, w, h) => { q.clearRect(0, 0, w, h); q.fillStyle = '#1f5fae'; q.font = 'italic bold 104px Georgia'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('NA SELO', w / 2, h / 2 + 4); }, { cut: 1, side: 1, rough: 0.25 });
  for (const s of [-1, 1]) add(g, surf(8, 24, (u, v) => { const z = Z1 - 1.25 + (v - 0.5) * 1.0 * -s, y = mix(0.335, 0.235, u), t = (y - keel(z)) / (top(z) - keel(z)), a = Math.acos(Math.pow(Math.max(0, 1 - t), 1 / 0.8)); return [s * (Math.sin(a) * W(z) + 0.004), y, z]; }), name);
  for (const z of seats) {
    for (const s of [-1, 1]) add(g, rbox(0.018, 0.018, 0.78, 0.005), al, [s * 0.12, 0.4, z - 0.12]);
    const f = group(g, [0, 0.27, z - 0.72], [0.86, 0, 0]); add(f, rbox(0.36, 0.012, 0.3, 0.004), carbon, [0, 0.035, -0.02]);
    for (const s of [-1, 1]) { const o = shoe(f, 0xc8242e, { p: [s * 0.075, 0.03, 0], r: [0, Math.PI, 0] }); o.scale.set(0.85, 0.8, 0.85); add(o, sole(0.005, 0.014), M('rubber', 0xf6f4ec), [0, 0.018, 0]); add(o, rbox(0.105, 0.012, 0.045, 0.004), M('cloth', 0x24262b), [0, 0.088, 0.015], [0.3, 0, 0]); }
    // the riggers: a carbon wing across the boat, a stay behind it, and the pin the gate turns on
    const L = z - 0.42;
    for (const s of [-1, 1]) {
      add(g, tube([[0, 0.45, L - 0.3], [s * 0.26, 0.452, L - 0.28], [s * 0.5, 0.445, L - 0.16], [s * 0.8, 0.425, L]], 0.024, 30, false, 10), carbon); add(g, tube([[s * 0.265, 0.44, L + 0.34], [s * 0.52, 0.442, L + 0.16], [s * 0.8, 0.428, L]], 0.013, 20, false, 8), carbon);
      add(g, new THREE.CylinderGeometry(0.007, 0.007, 0.13, 10), chrome(), [s * 0.8, 0.48, L]); const gate = M('plain', 0x2f6cc0, { rough: 0.35 }); add(g, rbox(0.045, 0.014, 0.06, 0.004), gate, [s * 0.8, 0.458, L]); add(g, rbox(0.045, 0.012, 0.06, 0.004), gate, [s * 0.8, 0.542, L]); add(g, rbox(0.045, 0.09, 0.012, 0.004), gate, [s * 0.8, 0.5, L + 0.032]); add(g, rod(0.014, 0.014, 0.016, 14), brass(), [s * 0.8, 0.56, L]);
    }
  }
  return g;
});
// The sliding seat, on its wheels
item('seat', () => {
  const g = G(), al = M('steel', 0xd6dbe0, { rough: 0.8 });
  for (const s of [-1, 1]) for (const q of [-0.07, 0.07]) add(g, rod(0.02, 0.02, 0.014, 14), M('rubber', 0x2a2c30), [s * 0.12, 0.427, q], [0, 0, H]);
  add(g, surf(24, 40, (u, v) => { const x = (v - 0.5) * 0.31, zz = (u - 0.5) * 0.2, e = Math.pow(Math.abs(x) / 0.155, 4) + Math.pow(Math.abs(zz) / 0.1, 4), k = e > 1 ? Math.pow(e, -0.25) : 1; return [x * k, 0.482 + 0.012 * Math.min(1, e) - 0.016 * Math.exp(-((Math.abs(x) - 0.07) ** 2 + zz * zz) / 0.0016), zz * k]; }), M('plain', 0x24262b, { rough: 0.45, clear: 0.6, side: 1 }));
  add(g, rbox(0.27, 0.02, 0.15, 0.008), al, [0, 0.452, 0]);
  return g;
});
item('feed', () => { const g = G(), z = M('steel', 0xc3cace, { rough: 1.6, metal: 0.55 }); add(g, bowl([[0.148, 0], [0.152, 0.006], [0.155, 0.02], [0.176, 0.15], [0.179, 0.155], [0.18, 0.165], [0.2, 0.298]], 0.004, 56), z); add(g, ring(0.2, 0.007), z, [0, 0.3, 0], [H, 0, 0]); for (const y of [0.1, 0.2]) add(g, ring(0.1555 + (y / 0.3) * 0.045, 0.004), z, [0, y, 0], [H, 0, 0]); add(g, rough(lathe([[0.19, 0.262], [0.15, 0.278], [0.08, 0.3], [0, 0.31]].reverse(), 40, 4), 0.012, 30), M('straw', 0xd4a95a, { tile: 0.3 })); const R = rng(9), o = new THREE.CapsuleGeometry(0.0035, 0.01, 3, 6); for (let i = 0; i < 170; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.18; add(g, o, M('fruit', [0xe6c480, 0xc99a4c, 0xb07e38][i % 3], { rough: 2.2 }), [Math.cos(a) * r, 0.312 - r * r * 1.4 + R() * 0.004, Math.sin(a) * r], [R() * 3, R() * 3, R() * 3]); } add(g, tube([[-0.2, 0.285, 0], [-0.19, 0.36, 0.09], [0, 0.42, 0.16], [0.19, 0.36, 0.09], [0.2, 0.285, 0]], 0.005, 40), chrome()); for (const s of [-1, 1]) add(g, rbox(0.012, 0.045, 0.04, 0.004), z, [s * 0.199, 0.277, 0]); return g; });
function goggles(c, s = 1, y = 0.06) { const g = G(); for (const x of [-1, 1]) { const e = group(g, [x * 0.074, y, 0], [0, x * 0.22, 0]); const o = shape(arc(0, 0, 0.058, 0, TAU, 40, 0.044)); o.holes.push(new THREE.Path(arc(0, 0, 0.045, 0, TAU, 40, 0.032).map(p => new THREE.Vector2(...p)))); const f = new THREE.ExtrudeGeometry(o, { depth: 0.018, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 4 }); add(e, f, M('plain', c, { rough: 0.25, clear: 1 }), [0, 0, -0.008]); add(e, warp(new THREE.SphereGeometry(0.05, 30, 16, 0, TAU, 0, 1.1).rotateX(H), (a, b, d) => [a * 1.05, b * 0.76, (d - 0.026) * 0.55]), M('plain', 0x2a8ab8, { rough: 0.02, metal: 0.55, clear: 1, alpha: 0.82, solid: 1 }), [0, 0, 0.006]); add(e, warp(ring(0.053, 0.009, TAU, 10, 40), (a, b, d) => [a, b * 0.76, d]), M('rubber', 0x22252b), [0, 0, -0.014]); add(e, rbox(0.022, 0.026, 0.01, 0.004), M('plain', c, { rough: 0.25, clear: 1 }), [x * 0.066, 0, -0.002]); }
  add(g, tube([[-0.018, y + 0.004, 0.004], [0, y + 0.012, 0.01], [0.018, y + 0.004, 0.004]], 0.0055, 14), M('rubber', 0x22252b)); for (const k of [0, 1]) add(g, surf(50, 2, (u, v) => { const a = Math.PI * u; return [Math.cos(a) * 0.148, y + (v - 0.5) * 0.011 + (k ? 0.012 : -0.012) * Math.sin(a) - Math.sin(a) * 0.045, -0.004 - Math.sin(a) * 0.17]; }), M('rubber', 0x2d3038, { side: 1 })); add(g, rbox(0.03, 0.036, 0.008, 0.003), M('plain', c, { clear: 1, rough: 0.25 }), [0.04, y - 0.043, -0.168]); g.scale.setScalar(s); return g; }
item('goggles', () => goggles(0x1c5fa8));
item('saddle', () => {
  const g = G(), S = (half, a, b, y, m, th, wide) => { const f = (u, v, o) => { const k = v * 2 - 1, w = half * (wide ? wide(u) : 0.72 + 0.28 * Math.sin(u * Math.PI)); return [Math.sin(k * 1.35) * (w + o), y(u) - (1 - Math.cos(k * 1.35)) * half * 1.35 + o * Math.cos(k * 1.35), mix(a, b, u)]; }; add(g, surf(26, 34, (u, v) => { const e = Math.min(u, 1 - u, v, 1 - v), puff = th * Math.pow(clamp(e * 9), 0.5); return f(u, v, puff); }), m); };
  S(0.168, -0.25, 0.24, () => 0.258, M('fur', 0xf0e6cf, { side: 1 }), 0.016); S(0.208, -0.21, 0.17, () => 0.28, M('leather', 0x4e2a18, { side: 1, clear: 0.3 }), 0.008, u => 0.66 + 0.36 * Math.sin(u * 2.6)); const seat = u => 0.302 + Math.pow(Math.abs(u - 0.47) * 2, 2.2) * 0.085; S(0.118, -0.235, 0.24, seat, M('leather', 0x8e5228, { side: 1, clear: 0.45, clearRough: 0.3 }), 0.018, u => 0.62 + 0.5 * Math.pow(Math.abs(u - 0.62) * 1.5, 1.5) + 0.25 * step(0.4, 0, u));
  add(g, tube([[-0.085, 0.29, 0.2], [-0.05, 0.355, 0.23], [0, 0.383, 0.242], [0.05, 0.355, 0.23], [0.085, 0.29, 0.2]], 0.0135, 36), M('leather', 0x7c4522, { clear: 0.5 })); add(g, tube([[-0.11, 0.31, -0.2], [-0.07, 0.36, -0.235], [0, 0.385, -0.246], [0.07, 0.36, -0.235], [0.11, 0.31, -0.2]], 0.015, 36), M('leather', 0x7c4522, { clear: 0.5 }));
  for (const s of [-1, 1]) { add(g, warp(rbox(0.008, 0.17, 0.024, 0.003, 4), (x, y, z) => [x + s * y * -0.05, y, z]), hide(0x4e2a18), [s * 0.206, 0.125, -0.02]); add(g, ring(0.012, 0.0028, TAU, 8, 18), brass(), [s * 0.214, 0.17, -0.02], [0, H, 0], [1, 1.2, 1]); add(g, tube([[s * 0.21, 0.05, -0.02], [s * 0.211, 0.03, 0.016], [s * 0.212, -0.018, 0.034]], 0.0048, 16), chrome()); add(g, tube([[s * 0.21, 0.05, -0.02], [s * 0.211, 0.03, -0.056], [s * 0.212, -0.018, -0.074]], 0.0048, 16), chrome()); add(g, rbox(0.034, 0.01, 0.112, 0.004), chrome(), [s * 0.212, -0.02, -0.02]); add(g, rbox(0.028, 0.004, 0.09, 0.002), M('rubber', 0x24262a), [s * 0.212, -0.0135, -0.02]); add(g, blob(0.008, 4), brass(), [s * 0.082, 0.336, 0.17]); add(g, blob(0.008, 4), brass(), [s * 0.1, 0.33, -0.16]); }
  return g;
});
item('cup', () => {
  const g = G(), au = M('steel', 0xe9b544, { rough: 0.7 }); add(g, lathe([[0, 0], [0.112, 0], [0.114, 0.006], [0.11, 0.022], [0.098, 0.028], [0.096, 0.052], [0.088, 0.06], [0, 0.06]], 56), M('wood', 0x4a2a16, { clear: 0.9 })); add(g, rbox(0.085, 0.022, 0.004, 0.0015), au, [0, 0.039, 0.0965]);
  add(g, lathe([[0, 0.06], [0.06, 0.06], [0.058, 0.07], [0.03, 0.085], [0.017, 0.105], [0.026, 0.122], [0.017, 0.14], [0.022, 0.165], [0.05, 0.185], [0.093, 0.22], [0.118, 0.27], [0.122, 0.33], [0.129, 0.378], [0.136, 0.386], [0.13, 0.388], [0.12, 0.33], [0.11, 0.27], [0.08, 0.215], [0, 0.19]], 72, 3), au); for (const y of [0.246, 0.35]) add(g, ring(y < 0.3 ? 0.111 : 0.1255, 0.0032, TAU, 8, 72), au, [0, y, 0], [H, 0, 0]);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; add(g, tube([[Math.sin(a) * 0.03, 0.17, Math.cos(a) * 0.03], [Math.sin(a) * 0.084, 0.208, Math.cos(a) * 0.084], [Math.sin(a) * 0.112, 0.243, Math.cos(a) * 0.112]], 0.0045, 12, false, 7), au); } for (const s of [-1, 1]) { add(g, tube([[s * 0.122, 0.355, 0], [s * 0.165, 0.385, 0], [s * 0.2, 0.345, 0], [s * 0.178, 0.275, 0], [s * 0.128, 0.238, 0], [s * 0.1, 0.228, 0]], 0.0072, 50, false, 12), au); add(g, blob(0.0115, 4), au, [s * 0.187, 0.374, 0]); }
  const lf = leafGeo(0.026, 0.0065, 0.15); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = s * (0.14 + i * 0.045), y = 0.272 + i * 0.0075 * (1 - i * 0.02); add(g, lf, au, [Math.sin(a) * 0.119, y, Math.cos(a) * 0.119], [0, a - H, s * 0.9 + 0.7]); } return g;
});

// ==================== clothes and kit ====================
item('duffel', () => {
  const g = G(), c = M('cloth', 0x6d6440, { tile: 1.5 }), l = hide(0x55301c); add(g, surf(40, 48, (u, v) => { const a = v * TAU, k = Math.abs(u * 2 - 1), e = Math.pow(Math.max(0, 1 - k ** 9), 0.3), w = 1 + 0.03 * Math.sin(u * 40 + Math.sin(a * 3) * 2) * (0.4 + 0.6 * Math.sin(a)) + 0.03 * Math.sin(a * 4 + u * 9); const r = 0.195 * e * w; return [(u - 0.5) * 0.66, Math.max(0.006, 0.19 + Math.sin(a) * r * (Math.sin(a) > 0 ? 0.97 : 1)), Math.cos(a) * r * 1.05]; }, true), c);
  for (const x of [-0.15, 0.15]) add(g, surf(48, 3, (u, v) => { const a = u * TAU; return [x + (v - 0.5) * 0.042, Math.max(0.008, 0.19 + Math.sin(a) * 0.201), Math.cos(a) * 0.211]; }), M('leather', 0x55301c, { side: 1 })); for (const z of [-1, 1]) add(g, tube([[-0.15, 0.36, z * 0.09], [-0.13, 0.45, z * 0.08], [0, 0.49, z * 0.05], [0.13, 0.45, z * 0.08], [0.15, 0.36, z * 0.09]], 0.012, 40), l);
  for (let i = 0; i < 40; i++) add(g, rbox(0.007, 0.006, 0.016, 0.002), brass(), [-0.25 + i * 0.0128, 0.389 - ((i - 20) / 20) ** 4 * 0.012, 0]); add(g, rbox(0.012, 0.006, 0.034, 0.002), brass(), [0.24, 0.392, 0.024], [0, 0.4, 0]);
  add(g, new THREE.CircleGeometry(0.06, 40), art(256, 256, q => { q.fillStyle = '#e9dcb4'; q.fillRect(0, 0, 256, 256); q.strokeStyle = '#2c4a34'; q.lineWidth = 14; q.beginPath(); q.arc(128, 128, 108, 0, 7); q.stroke(); q.fillStyle = '#2c4a34'; q.font = 'bold 40px Georgia'; q.textAlign = 'center'; q.fillText('NA SELO', 128, 200); q.fillRect(88, 92, 80, 58); q.beginPath(); q.moveTo(76, 94); q.lineTo(128, 48); q.lineTo(180, 94); q.fill(); }, { weave: 'cloth' }), [0, 0.2, 0.209]);
  for (const s of [-1, 1]) add(g, ring(0.02, 0.0045, TAU, 8, 22), brass(), [s * 0.336, 0.24, 0], [0, H, 0]); add(g, tube([[-0.34, 0.23, 0], [-0.4, 0.05, 0.1], [-0.2, 0.012, 0.32], [0.1, 0.012, 0.36], [0.38, 0.03, 0.18], [0.34, 0.23, 0]], 0.0115, 80), l); return g;
});
const footW = u => (0.034 + 0.018 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.72)) * Math.pow(Math.sin(clamp(u * 0.96 + 0.03) * Math.PI), 0.32);
function sole(out, h) { const p = []; for (const s of [1, -1]) for (let i = 0; i <= 26; i++) { const u = s > 0 ? i / 26 : 1 - i / 26; p.push([s * (footW(u) + out), -(u - 0.5) * (0.3 + out * 2)]); } return plate(p, h, 0.004).rotateX(-H); }
function shoe(g, c, o) { const s = group(g, o.p, o.r); const len = 0.3, foot = surf(36, 28, (u, v) => { const a = v * TAU, cx = Math.cos(a), sy = Math.sin(a), w = (0.034 + 0.018 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.72)) * Math.pow(Math.sin(clamp(u * 0.96 + 0.03) * Math.PI), 0.32), h = mix(0.1, 0.032, step(0.15, 0.95, u)) * Math.pow(Math.sin(clamp(u * 0.97 + 0.025) * Math.PI), 0.25), t = sy > 0 ? 1 : 0; return [Math.sign(cx) * Math.pow(Math.abs(cx), 0.75) * w * (t ? 1 - 0.32 * sy : 1), 0.028 + (t ? Math.pow(sy, 0.85) * h : sy * 0.008), (u - 0.5) * len]; }, true);
  add(s, foot, o.m || M('cloth', c, { tile: 0.7, sheen: 0.4 })); return s; }
item('spikes', () => {
  const g = G(); for (const k of [-1, 1]) { const s = shoe(g, 0xc8242e, { p: [k * 0.1, k > 0 ? 0.013 : 0.052, 0], r: k > 0 ? [0, 0.3, 0] : [0.0, -0.35, 1.45] });
    add(s, sole(0.007, 0.018), M('rubber', 0xf6f4ec), [0, 0.018, 0]);
    add(s, warp(ring(0.03, 0.0085, TAU, 10, 34).rotateX(H), (x, y, z) => [x * 0.95, y - z * 0.32, z * 1.55]), M('terry', 0x2a2c33), [0, 0.118, -0.062]); add(s, plate(arc(0, 0, 0.027, 0, TAU, 24, 0.044), 0.002, 0.0005).rotateX(-H), M('plain', 0x131418), [0, 0.112, -0.06], [0.3, 0, 0]);
    for (const x of [-1, 1]) add(s, tube([[x * 0.047, 0.03, 0.05], [x * 0.047, 0.06, 0.0], [x * 0.038, 0.075, -0.04], [x * 0.044, 0.04, -0.09]], 0.0055, 26), M('paint', 0xfaf8f2, { clear: 0.5 })); for (let i = 0; i < 5; i++) add(s, tube([[-0.021, 0.098 - i * 0.0085, -0.004 + i * 0.017], [0, 0.109 - i * 0.0085, 0.002 + i * 0.017], [0.021, 0.098 - i * 0.0085, 0.008 + i * 0.017]], 0.0028, 12, false, 6), M('cloth', 0xffffff)); for (const x of [-1, 1]) { add(s, warp(ring(0.017, 0.0025, TAU, 7, 20), (a, b, c) => [a * 1.25, b * 0.8, c]), M('cloth', 0xffffff), [x * 0.021, 0.115, -0.008], [-1.2, 0, x * 0.3]); }
    for (const [x, z] of [[-0.028, 0.09], [0.028, 0.09], [-0.03, 0.045], [0.03, 0.045], [0, 0.115], [0, 0.02]]) { add(s, rod(0.006, 0.006, 0.004, 12), chrome(), [x, 0.009, z]); add(s, new THREE.ConeGeometry(0.0035, 0.016, 10), chrome(), [x, -0.001, z], [Math.PI, 0, 0]); } }
  return g;
});
item('boots', () => {
  const g = G(), l = M('leather', 0x70411f, { clear: 0.5, clearRough: 0.3 }), d = M('leather', 0x3a2114, { clear: 0.3 }); for (const k of [-1, 1]) { const s = shoe(g, 0, { p: [k * 0.11, 0.004, 0], r: [0, k * 0.34, 0], m: l });
    add(s, surf(40, 40, (u, v) => { const a = v * TAU, y = 0.06 + u * 0.46, w = mix(0.048, 0.068, step(0.12, 0.75, u)) + 0.006 * Math.sin(u * 3.1), cr = 0.005 * Math.sin(u * 46 + Math.sin(a) * 2) * step(0.32, 0.12, u); return [Math.cos(a) * (w + cr), y + (u > 0.98 ? Math.sin(a) * 0.012 : 0), Math.sin(a) * (w * 1.18 + cr) - 0.092 + 0.035 * (1 - step(0, 0.2, u))]; }), M('leather', 0x70411f, { side: 1, clear: 0.5, clearRough: 0.3 }));
    add(s, warp(ring(0.07, 0.007, TAU, 10, 40).rotateX(H), (x, y, z) => [x, y + z * 0.14, z * 1.18]), d, [0, 0.52, -0.092]); add(s, warp(new THREE.CylinderGeometry(0.0705, 0.0695, 0.06, 40, 1, true), (x, y, z) => [x, y, z * 1.18]), M('leather', 0x3a2114, { side: 1 }), [0, 0.485, -0.092]); add(s, sole(0.005, 0.014), d, [0, 0.022, 0]); add(s, rbox(0.074, 0.03, 0.08, 0.006), d, [0, 0.008, -0.105]);
    add(s, tube(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return [Math.cos(a) * 0.055, 0.1 + Math.sin(a) * 0.012, -0.07 + Math.sin(a) * 0.066]; }), 0.0052, 50, true, 8), d); add(s, ring(0.011, 0.0026, TAU, 8, 4), brass(), [k * 0.057, 0.1, -0.07], [0, H, 0.78]); for (const x of [-1, 1]) add(s, tube([[x * 0.062, 0.5, -0.092], [x * 0.071, 0.56, -0.092], [x * 0.066, 0.5, -0.075]], 0.004, 14), M('cloth', 0xd8c49a)); } return g;
});
item('shinpads', () => { const g = G(); for (const k of [-1, 1]) { const p = group(g, [k * 0.13, 0, 0], [-0.12, k * 0.25, 0]); const S = (o, m, i = 0) => add(p, surf(30, 24, (u, v) => { const b = (v - 0.5) * 2, w = (0.068 + 0.016 * u) * (1 - Math.pow(Math.abs(u * 2 - 1), 6) * 0.45) - i, a = b * 1.15; return [Math.sin(a) * w, 0.012 + u * 0.33 - i * 0 + (1 - Math.abs(b)) * 0.012 * (u > 0.5 ? 1 : -1) * step(0.3, 0.5, Math.abs(u - 0.5)), Math.cos(a) * w * 0.8 - 0.05 + o + (o > 0 ? 0.006 * step(0.25, 0.1, Math.abs(b)) + 0.004 * step(0.1, 0.03, Math.abs(Math.abs(b) - 0.55)) : 0)]; }), m); S(0.004, M('paint', 0xf07010, { side: 1, clear: 1 })); S(-0.006, M('terry', 0x2b2e35, { side: 1 })); for (const y of [0.09, 0.25]) { add(p, tube(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return [Math.sin(a) * 0.078, y, Math.cos(a) * 0.066 - 0.045]; }), 0.0052, 50, true, 8), M('cloth', 0x1e2026), [0, 0, 0], [0, 0, 0], [1, 1, 1]); add(p, rbox(0.03, 0.026, 0.006, 0.002), M('cloth', 0x1e2026), [0.066, y, 0.0], [0, 1.1, 0]); } add(p, new THREE.CircleGeometry(0.02, 5), M('plain', 0xfdf8ea, { rough: 0.4 }), [0, 0.28, 0.0235], [-0.02, 0, 0.3]); } return g; });
item('towel', () => { const g = G(), t = M('terry', 0x3a93b4), f = (y, w, d, k, m = t) => add(g, surf(16, 44, (u, v) => { const a = v * TAU, c = Math.cos(a), s = Math.sin(a), e = Math.pow(Math.max(0.0, 1 - Math.abs(u * 2 - 1) ** 14), 0.4); return [(u - 0.5) * w, y + Math.sign(s) * Math.pow(Math.abs(s), 0.55) * 0.026 * e + Math.sin(u * 5 + k) * 0.004, Math.sign(c) * Math.pow(Math.abs(c), 0.35) * d / 2 + Math.sin(u * 9 + k) * 0.004]; }, true), m); f(0.03, 0.5, 0.33, 0); f(0.082, 0.49, 0.32, 2); f(0.132, 0.48, 0.31, 4); for (const x of [-0.19, -0.165, 0.165, 0.19]) add(g, warp(rbox(0.013, 0.004, 0.3, 0.001, 6), (a, b, c) => [a, b - Math.pow(Math.abs(c) / 0.15, 10) * 0.02, c]), M('terry', 0xf6f1e2), [x, 0.1595 + Math.sin((x / 0.48 + 0.5) * 5 + 4) * 0.004, 0]); const R = rng(3); for (let i = 0; i < 40; i++) add(g, tube([[-0.25 + i * 0.0128, 0.03, 0.163], [-0.25 + i * 0.0128 + R() * 0.006, 0.014, 0.178], [-0.25 + i * 0.0128 + R() * 0.01, 0.004, 0.19]], 0.0022, 5, false, 5), M('cloth', 0xf6f1e2)); return g; });
item('vest', () => { const g = G(), side = (s) => surf(34, 30, (u, v) => { const y = 0.02 + u * 0.44, b = v * 2 - 1, arm = step(0.55, 0.8, u), w = 0.178 - 0.012 * Math.sin(u * 3.1) - arm * 0.078, neck = s > 0 ? 0.15 : 0.06, dip = arm * step(0.62, 0, Math.abs(b) - 0.0) * neck * step(0.58, 1, u); return [b * w + (arm > 0.5 ? Math.sign(b) * 0 : 0), y - dip, s * (0.05 * Math.sqrt(Math.max(0, 1 - b * b * 0.98)) * (1 - 0.7 * step(0.7, 1, u)) + 0.004) + Math.sin(b * 9 + u * 5) * 0.004 + Math.sin(u * 17 + b * 3) * 0.002]; }); const m = art(512, 640, (q, w, h) => { q.translate(0, h); q.scale(1, -1); q.fillStyle = '#274d96'; q.fillRect(0, 0, w, h); q.fillStyle = '#f5efde'; q.fillRect(0, 300, w, 92); q.fillStyle = '#b8242e'; q.fillRect(0, 334, w, 24); q.font = 'bold 58px Georgia'; q.textAlign = 'center'; q.fillStyle = '#f5efde'; q.fillText('NA SELO R.C.', w / 2, 262); q.strokeStyle = 'rgba(255,255,255,.35)'; q.setLineDash([8, 6]); q.lineWidth = 3; q.beginPath(); q.moveTo(0, 622); q.lineTo(w, 622); q.stroke(); }, { side: 1, weave: 'cloth', rep: 7 }); add(g, side(1), m); add(g, side(-1), m); for (const s of [1, -1]) { const top = v => { const b = v * 2 - 1, w = 0.1; return [b * w, 0.46 - step(0.62, 0, Math.abs(b)) * (s > 0 ? 0.15 : 0.06), s * (0.05 * Math.sqrt(1 - b * b * 0.98) * 0.3 + 0.006)]; }; add(g, tube(Array.from({ length: 25 }, (_, i) => top(i / 24)), 0.0055, 50, false, 8), M('cloth', 0xf5efde)); } return g; });

// ==================== festival ====================
const bright = [0xcf2f36, 0xeebb28, 0x2f6cc0, 0x3f9a48, 0xcf4a96];
item('fcrate', () => {
  const g = G(); for (let k = 0; k < 4; k++) { const f = group(g, [0, 0, 0], [0, k * H, 0]); for (let i = 0; i < 3; i++) add(f, rbox(0.55, 0.112, 0.02, 0.006), M('wood', [0xc08d54, 0xad7a42, 0xcc9b62][(i + k) % 3], { bump: 1.3 }), [0, 0.07 + i * 0.128, 0.268]); for (const s of [-1, 1]) { add(f, rbox(0.05, 0.4, 0.02, 0.006), M('wood', 0x96683a), [s * 0.248, 0.2, 0.286]); for (const y of [0.07, 0.2, 0.33]) add(f, blob(0.006, 2), iron(), [s * 0.248, y, 0.297]); } } add(g, rbox(0.52, 0.015, 0.52, 0.004), darkOak(), [0, 0.02, 0]); add(g, rough(rbox(0.5, 0.06, 0.5, 0.02, 8), 0.02, 14), M('straw', 0xe0bf74), [0, 0.32, 0]);
  const R = rng(8); for (let i = 0; i < 60; i++) add(g, tube([[R() * 0.44 - 0.22, 0.35, R() * 0.44 - 0.22], [R() * 0.44 - 0.22, 0.37 + R() * 0.03, R() * 0.44 - 0.22]].flatMap((p, j) => j ? [p] : [p, [p[0] + 0.03, 0.385, p[2] + 0.02]]), 0.0022, 6, false, 4), M('plain', 0xe6c87e, { rough: 0.9 }));
  for (const [i, x, z, r] of [[1, -0.13, -0.1, 0.12], [4, 0.12, -0.12, 0.11], [2, 0.05, 0.09, 0.105]]) paperLamp(g, bright[i], [x, 0.44, z], [0.2 * i, 0, 0.15 * (i - 2)], r / 0.22); add(g, tube([[-0.27, 0.4, 0.3], [-0.14, 0.36, 0.312], [0, 0.345, 0.314], [0.14, 0.36, 0.312], [0.27, 0.4, 0.3]], 0.0035, 30), cord()); for (let i = 0; i < 5; i++) pennant(g, bright[i], [(i - 2) * 0.108, 0.352 + ((i - 2) / 2) ** 2 * 0.03, 0.315], 0.092, 0.13);
  const sp = coil(bright[0], 4, 0.18, 0.04); sp.position.set(-0.16, 0.42, 0.15); sp.rotation.y = 0.6; g.add(sp); return g;
});
function pennant(g, c, p, w, h, r = [0, 0, 0]) { const o = add(g, surf(10, 8, (u, v) => { const k = (v - 0.5) * (1 - u); return [k * w, -u * h, Math.sin(u * 3 + v * 2) * 0.007 + Math.sin(v * 7) * 0.003 * (1 - u)]; }), M('cloth', c, { side: 1 }), p, r); add(g, rbox(w * 1.02, 0.011, 0.005, 0.002), M('cloth', 0xf6f0de), p, r); return o; }
function paperLamp(g, c, p, r, s = 1) { const l = group(g, p, r, s), rib = new THREE.Color(c).multiplyScalar(0.7).getHex(); const geo = surf(54, 40, (u, v) => { const t = mix(0.42, Math.PI - 0.42, u), a = v * TAU, k = 1 + 0.018 * Math.cos(u * TAU * 9); return [Math.cos(a) * Math.sin(t) * 0.22 * k, Math.cos(t) * 0.2, Math.sin(a) * Math.sin(t) * 0.22 * k]; }, true); add(l, geo, M('paper', c, { emit: c, glow: 0.42 })); for (let i = 1; i < 9; i++) { const t = mix(0.42, Math.PI - 0.42, i / 9 + 0.0); add(l, ring(Math.sin(t) * 0.2235, 0.0022, TAU, 6, 48), M('plain', rib, { rough: 0.7 }), [0, Math.cos(t) * 0.2, 0], [H, 0, 0]); } for (const s of [-1, 1]) add(l, lathe([[0.06, 0], [0.09, 0.002], [0.094, 0.012], [0.09, 0.024], [0.06, 0.026]], 36), M('steel', 0xe0ae40), [0, s * 0.186 - 0.013, 0]); add(l, tube([[-0.06, 0.2, 0], [-0.045, 0.255, 0], [0, 0.28, 0], [0.045, 0.255, 0], [0.06, 0.2, 0]], 0.0045, 26), M('steel', 0xe0ae40)); add(l, blob(0.016, 4), M('plain', 0xc42630, { rough: 0.4 }), [0, -0.215, 0]); for (let i = 0; i < 18; i++) { const a = i * 2.4, q = 0.012 * Math.sqrt(i / 18); add(l, tube([[Math.cos(a) * q * 0.6, -0.225, Math.sin(a) * q * 0.6], [Math.cos(a) * q * 1.4, -0.29, Math.sin(a) * q * 1.4], [Math.cos(a) * q * 1.8, -0.36, Math.sin(a) * q * 1.8]], 0.0018, 6, false, 4), M('plain', 0xd8323a, { rough: 0.5 })); } return l; }
item('paperlantern', (c = 0xd8382c) => { const g = G(); paperLamp(g, c, [0, 0.215, 0], [0, 0.3, 1.15]); return g; });
item('chest', () => {
  const g = G(), w = i => M('wood', [0x6d4022, 0x7a4a28][i % 2], { clear: 0.35, bump: 1.2 }), b = brass(); for (let i = 0; i < 3; i++) { for (const s of [-1, 1]) { add(g, rbox(0.6, 0.096, 0.022, 0.005), w(i), [0, 0.052 + i * 0.099, s * 0.189]); add(g, rbox(0.022, 0.096, 0.36, 0.005), w(i + 1), [s * 0.289, 0.052 + i * 0.099, 0]); } } add(g, rbox(0.56, 0.02, 0.36, 0.004), w(0), [0, 0.02, 0]);
  const lid = group(g, [0, 0.3, -0.2], [-1.25, 0, 0]); for (let i = 0; i < 6; i++) { const a = i / 5 * Math.PI; add(lid, rbox(0.61, 0.018, 0.125, 0.004), w(i), [0, Math.sin(a) * 0.1 + 0.01, 0.2 - Math.cos(a) * 0.185], [a - H, 0, 0]); } for (const s of [-1, 1]) add(lid, new THREE.CircleGeometry(0.2, 26, 0, Math.PI), M('wood', 0x6d4022, { side: 1 }), [s * 0.294, 0, 0.2], [0, H, 0], [1, 0.58, 1]); for (const x of [-0.22, 0.22]) { add(lid, tube(Array.from({ length: 12 }, (_, i) => { const a = i / 11 * Math.PI; return [x, Math.sin(a) * 0.122 + 0.004, 0.2 - Math.cos(a) * 0.205]; }), 0.009, 26, false, 6), b, [0, 0, 0], [0, 0, 0], [1, 1, 1]); add(g, rbox(0.045, 0.3, 0.006, 0.002), b, [x, 0.15, 0.202]); for (const y of [0.04, 0.15, 0.26]) add(g, blob(0.0065, 3), b, [x, y, 0.207]); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(g, rbox(0.05, 0.05, 0.05, 0.006), b, [x * 0.279, 0.026, z * 0.179]); add(g, plate([[-0.045, -0.055], [0.045, -0.055], [0.052, 0.04], [0, 0.058], [-0.052, 0.04]], 0.008, 0.002), b, [0, 0.215, 0.204]); add(g, new THREE.CircleGeometry(0.009, 20), M('plain', 0x120d08), [0, 0.222, 0.2085]); add(g, plate([[-0.004, -0.028], [0.004, -0.028], [0.003, 0], [-0.003, 0]], 0.001, 0), M('plain', 0x120d08), [0, 0.218, 0.2085]);
  const cols = [0xc4283c, 0xeebb28, 0x2f6cc0, 0xf6f0e2, 0x8a44b4], sat = c => M('plain', c, { rough: 0.32, side: 1, sheen: 1 }); for (const [i, x, z] of [[0, -0.19, -0.04], [1, -0.04, 0.05], [2, 0.12, -0.06], [4, 0.2, 0.08], [3, -0.08, -0.1]]) { const r = group(g, [x, 0.325, z], [0.6, 0, x * 2]); for (let k = 0; k < 6; k++) add(r, lathe([[0.034, -0.028], [0.05 + k * 0.0046, -0.029], [0.05 + k * 0.0046, 0.029], [0.034, 0.028]], 40), sat(cols[i])); add(r, lathe([[0.02, -0.032], [0.036, -0.032], [0.036, 0.032], [0.02, 0.032], [0.02, -0.032]], 26), M('wood', 0xd9b482)); }
  for (const [i, x, l] of [[0, -0.16, 0.26], [1, -0.06, 0.2], [2, 0.1, 0.29], [4, 0.18, 0.22]]) add(g, surf(40, 3, (u, v) => { const t = u * 1.35; return [x + (v - 0.5) * 0.04 + Math.sin(u * 9 + i) * 0.014 * u, t < 0.3 ? 0.318 + Math.sin(t * 10) * 0.008 : Math.max(0.006, 0.318 - (t - 0.3) * l * 1.3), t < 0.3 ? 0.05 + t * 0.58 : 0.222 + Math.sin(u * 13 + i) * 0.012 + (0.318 - (t - 0.3) * l * 1.3 < 0.006 ? (t - 0.9) * 0.2 : 0)]; }), sat(cols[i])); return g;
});
function coil(c, turns, len, r) { const g = G(); add(g, surf(turns * 26, 3, (u, v) => { const a = u * turns * TAU, k = r * (0.65 + 0.35 * Math.sin(u * Math.PI)); return [(u - 0.5) * len + (v - 0.5) * 0.045 + Math.sin(u * 20) * 0.004, k + 0.006 - Math.cos(a) * k, Math.sin(a) * k + Math.sin(u * 5) * 0.03]; }), M('paper', c, { side: 1, rough: 0.6 })); return g; }
item('streamer', (c0 = 0xd22c34) => { const g = G(); const a = coil(c0, 6, 0.6, 0.065); a.rotation.y = 0.2; g.add(a); const b = coil(shade(c0, 0xffffff, 0.6).getHex(), 4, 0.36, 0.045); b.position.set(0.05, 0, 0.16); b.rotation.y = -0.6; g.add(b); const c = coil(c0 === 0xffd435 ? 0x40c8e0 : 0xeebb28, 3, 0.26, 0.036); c.position.set(-0.16, 0, 0.19); c.rotation.y = 0.9; g.add(c); return g; });
item('confetti', () => { const g = G(); add(g, surf(34, 60, (u, v) => { const a = v * TAU, y = u * 0.33, n = step(0.19, 0.245, y), fl = step(0.255, 0.33, y), r = mix(0.155 * Math.pow(Math.sin(clamp(y / 0.27 + 0.1) * Math.PI * 0.9), 0.45), 0.032, n) + fl * 0.05, f = 1 + 0.13 * Math.cos(a * 11) * (n * 0.9 + 0.1) + 0.02 * Math.sin(a * 3 + y * 20); return [Math.cos(a) * r * f, y, Math.sin(a) * r * f]; }), M('cloth', 0xdcc08a, { side: 1, tile: 1.6 })); for (let i = 0; i < 3; i++) add(g, ring(0.037, 0.0052, TAU, 8, 30), cord(), [0, 0.244 + i * 0.009, 0], [H, 0.1 * i, 0]); add(g, tube([[0.036, 0.25, 0], [0.08, 0.21, 0.05], [0.1, 0.15, 0.07]], 0.0045, 16), cord()); const R = rng(77); for (let i = 0; i < 130; i++) { const a = R() * TAU, r = i < 95 ? 0.16 + R() * 0.2 : R() * 0.05, up = i < 95 ? 0.003 : 0.325; add(g, i % 2 ? new THREE.CircleGeometry(0.0085, 10) : new THREE.PlaneGeometry(0.016, 0.012), M('plain', bright[i % 5], { side: 1, rough: 0.5 }), [Math.cos(a) * r, up + R() * 0.006, Math.sin(a) * r], [-H + (R() - 0.5) * 0.8, (R() - 0.5) * 0.8, R() * 6]); } return g; });
item('bunting', () => { const g = G(), l = group(g, [0, 0.062, 0], [H, 0, 0]); for (let i = 0; i < 9; i++) add(l, ring(0.02 + i * 0.0048, 0.004, TAU, 6, 40), M('cloth', bright[i % 5]), [0, 0, 0], [0, 0, 0], [1, 1, 12]); add(l, rod(0.015, 0.015, 0.2, 18), oak(), [0, 0, 0], [H, 0, 0]); const pts = Array.from({ length: 24 }, (_, i) => { const t = i / 23; return [0.03 + t * 0.62, 0.012 + 0.05 * step(0.2, 0, t), Math.sin(t * 6) * 0.05]; }); add(g, tube(pts, 0.0036, 60), cord()); for (let i = 0; i < 6; i++) { const t = 0.12 + i * 0.16, p = pts[Math.min(23, Math.round(t * 23))]; pennant(g, bright[i % 5], [p[0], 0.016, p[2]], 0.092, 0.13, [-1.44, 0, -0.25 + Math.cos(t * 6) * 0.3]); } return g; });
function rosetteNew(g, c, gold, s = 1) { const f = (r0, r1, n, col, z) => add(g, surf(4, n * 4, (u, v) => { const a = v * TAU, r = mix(r0, r1, u); return [Math.cos(a) * r, Math.sin(a) * r, z + Math.abs(((v * n) % 1) - 0.5) * 0.03 * u]; }), M('cloth', col, { side: 1, tile: 0.5, sheen: 0.8 })); f(0.03, 0.124, 26, c, 0); f(0.03, 0.094, 22, 0xf8f2e2, 0.011); f(0.03, 0.07, 18, c, 0.021); const m = group(g, [0, 0, 0.034], [H, 0, 0]); add(m, lathe([[0, -0.004], [0.046, -0.004], [0.049, 0], [0.047, 0.005], [0.041, 0.004], [0, 0.003]], 44), M('steel', 0xe6b03e)); add(m, plate(Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 + H, k = i % 2 ? 0.0125 : 0.03; return [Math.cos(a) * k, Math.sin(a) * k]; }), 0.005, 0.0015).rotateX(-H), M('steel', 0xf4d070), [0, 0.0055, 0]); for (const s of [-1, 1]) add(g, surf(16, 6, (u, v) => { const y = -0.06 - u * 0.2 - (u > 0.98 ? Math.abs(v - 0.5) * -0.05 : 0) - (u > 0.98 ? 0.02 : 0); return [s * (0.024 + u * 0.034) + (v - 0.5) * 0.046, y, -0.004 + Math.sin(u * 7 + s) * 0.008]; }), M('cloth', c, { side: 1, tile: 0.5, sheen: 0.8 })); }
item('rosette', (c = 0xc42a36) => { const g = G(); rosetteNew(g, c); return g; });
item('critic', () => { const g = G(); rosetteNew(group(g, [0, 0, 0], [0, 0, 0], 1.75), 0xd9a02c); return g; });
item('festflag', (c = 0xc42a36) => { const g = G(); add(g, new THREE.CylinderGeometry(0.009, 0.0105, 0.57, 16), M('wood', 0xc99a62, { clear: 0.4 }), [0, 0.285, 0]); add(g, lathe([[0, 0.565], [0.011, 0.568], [0.014, 0.582], [0.006, 0.6], [0, 0.615]], 18, 4), brass()); const f = flag(0.25, 0.2, 0.26, 'v'); add(g, f, art(320, 256, (q, w, h) => { q.fillStyle = hex(c); q.fillRect(0, 0, w, h); q.fillStyle = c === 0xffd435 ? '#c42a36' : '#f0c040'; for (let i = 0; i < 12; i++) { q.save(); q.translate(96, 128); q.rotate(i * TAU / 12); q.fillRect(-4, -62, 8, 26); q.restore(); } q.beginPath(); q.arc(96, 128, 32, 0, 7); q.fill(); }, { side: 1, weave: 'cloth', rep: 4 }), [0.01, 0.455, 0]); for (const y of [0.375, 0.535]) add(g, ring(0.0118, 0.0025, TAU, 6, 16), cord(), [0, y, 0], [H, 0, 0]); return g; });
item('oiljar', () => { const g = G(); add(g, paint(lathe([[0, 0], [0.085, 0], [0.098, 0.008], [0.112, 0.06], [0.11, 0.12], [0.09, 0.175], [0.052, 0.205], [0.043, 0.225], [0.044, 0.25], [0.054, 0.262], [0.053, 0.27], [0.04, 0.27]], 52, 4), (x, y, z) => { const a = Math.atan2(z, x), d = 0.105 + 0.022 * Math.sin(a * 5) + 0.012 * Math.sin(a * 11 + 1); return y > d ? shade(0xc07a2c, 0x8a4a18, (y - d) * 7) : shade(0xb99874, 0xa5825e, y * 8); }), M('ceramic', 0xffffff, { clear: 0.75 })); for (const y of [0.03, 0.045]) add(g, ring(y < 0.04 ? 0.1055 : 0.1095, 0.0018, TAU, 6, 50), M('plain', 0x7a5a3c), [0, y, 0], [H, 0, 0]); add(g, rough(rod(0.04, 0.034, 0.05, 24), 0.002, 90), M('stone', 0xd0a268, { tile: 0.4 }), [0, 0.285, 0]); wrapCord(g, 0.047, 0.234, 4, 0.0038); for (const s of [-1, 1]) add(g, tube([[s * 0.046, 0.232, 0], [s * 0.088, 0.228, 0], [s * 0.106, 0.19, 0], [s * 0.095, 0.155, 0]], 0.0085, 22), M('ceramic', 0xa8602a, { clear: 0.75 })); add(g, rbox(0.055, 0.036, 0.002, 0.0008), M('kraft', 0xe0c08a), [0.03, 0.18, 0.098], [-0.5, 0.25, -0.12]); add(g, tube([[0.01, 0.232, 0.046], [0.018, 0.21, 0.075], [0.012, 0.192, 0.09]], 0.0018, 10), cord()); return g; });
item('banner', () => { const g = G(); for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(0.0135, 0.016, 0.64, 16), M('wood', 0x9a6636, { clear: 0.4 }), [s * 0.35, 0.32, 0]); add(g, blob(0.021, 5), brass(), [s * 0.35, 0.65, 0]); for (const y of [0.36, 0.57]) add(g, tube([[s * 0.35, y, 0.014], [s * 0.33, y - 0.004, 0.004], [s * 0.315, y, 0]], 0.0035, 8), cord()); } add(g, surf(14, 50, (u, v) => { const b = Math.sin(v * Math.PI); return [(v - 0.5) * 0.65, 0.585 - u * 0.25 - b * 0.03 - (u > 0.9 ? Math.abs(Math.sin(v * 25)) * 0.018 : 0), Math.sin(v * 12 + u) * 0.011 + b * 0.02 * u]; }), art(1024, 400, (q, w, h) => { q.fillStyle = '#b8264a'; q.fillRect(0, 0, w, h); q.strokeStyle = '#f0c040'; q.lineWidth = 14; q.strokeRect(24, 24, w - 48, h - 60); q.fillStyle = '#f9ecc4'; q.textAlign = 'center'; q.font = 'bold 150px Georgia'; q.fillText('FESTIVAL', w / 2, 190); q.font = 'italic 74px Georgia'; q.fillText('at the old well', w / 2, 292); }, { side: 1, weave: 'cloth', rep: 10 })); return g; });
item('poster', () => { const g = G(); add(g, surf(24, 18, (u, v) => { const c = Math.max(0, u - 0.86) * Math.max(0, v - 0.75) * 9; return [(v - 0.5) * 0.8 - c * 0.02, (0.5 - u) * 1.12, 0.006 + Math.sin(u * 8) * 0.004 + c * 0.35]; }), art(800, 1120, (q, w, h) => { const s = q.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#2c1e56'); s.addColorStop(0.6, '#a83c7c'); s.addColorStop(1, '#f0a050'); q.fillStyle = s; q.fillRect(0, 0, w, h); const R = rng(5); q.fillStyle = '#fff2c8'; for (let i = 0; i < 70; i++) { q.globalAlpha = R(); q.fillRect(R() * w, R() * 480, 4, 4); } q.globalAlpha = 1; q.fillStyle = '#2a1838'; q.beginPath(); q.moveTo(0, 860); for (let x = 0; x <= w; x += 20) q.lineTo(x, 830 - Math.sin(x / 130) * 38); q.lineTo(w, h); q.lineTo(0, h); q.fill(); q.fillRect(292, 690, 216, 180); q.fillRect(306, 500, 20, 200); q.fillRect(474, 500, 20, 200); q.beginPath(); q.moveTo(250, 520); q.lineTo(400, 400); q.lineTo(550, 520); q.fill(); const l = q.createRadialGradient(400, 610, 6, 400, 610, 190); l.addColorStop(0, 'rgba(255,236,150,1)'); l.addColorStop(0.2, 'rgba(255,200,90,.8)'); l.addColorStop(1, 'rgba(255,180,80,0)'); q.fillStyle = l; q.fillRect(200, 410, 400, 400); q.fillStyle = '#fff0b8'; q.fillRect(382, 586, 36, 50); for (let i = 0; i < 11; i++) { q.fillStyle = ['#e0403c', '#f0c040', '#3f8ad0', '#58b050'][i % 4]; const x = i * 74, y = 300 + Math.sin(i / 10 * 3.14) * 60; q.beginPath(); q.moveTo(x, y); q.lineTo(x + 60, y + 4); q.lineTo(x + 30, y + 62); q.fill(); } q.fillStyle = '#fff0c4'; q.textAlign = 'center'; q.font = 'bold 146px Georgia'; q.fillText('FESTIVAL', w / 2, 190); q.font = 'italic bold 82px Georgia'; q.fillText('at the old well', w / 2, 990); q.font = '44px Georgia'; q.fillText('Lanterns, supper and dancing', w / 2, 1062); }, { side: 1, rough: 0.75 })); for (const [x, y, c] of [[-1, 1, 0xc42a36], [1, 1, 0x2f6cc0], [-1, -1, 0x3f9a48]]) add(g, blob(0.012, 4), M('plain', c, { rough: 0.2, clear: 1 }), [x * 0.375, y * 0.535, 0.016]); return g; });
item('stewgoods', (only = 0) => {
  const g = G(), R = rng(15); for (let i = only; i <= only; i++) { const c = group(g); for (let k = 0; k < 4; k++) { const f = group(c, [0, 0, 0], [0, k * H, 0]); for (let j = 0; j < 4; j++) add(f, rbox(0.48, 0.108, 0.018, 0.005), M('wood', [0xb27f48, 0xa06f3a, 0xc08d54][(i + j + k) % 3]), [0, 0.065 + j * 0.122, 0.235]); } add(c, rbox(0.49, 0.02, 0.49, 0.005), M('wood', 0xa87640), [0, 0.5, 0]); const b = group(c, [0, 0.515, 0]); wicker(b, 0.15, 0.19, 0.11, 9, 0xbb8748);
    if (i === 0) for (let n = 0; n < 9; n++) { const p = []; for (let j = 0; j < 60; j++) { const a = j * 0.42, r = 0.03 + (j % 14) * 0.0028; p.push([Math.cos(a) * r, (j / 60) * 0.02 + Math.sin(a * 2) * 0.004, Math.sin(a) * r]); } add(b, tube(p, 0.0036, 64, false, 4), M('plain', 0xf0d690, { rough: 0.55 }), [Math.cos(n * 2.4) * 0.036 * Math.sqrt(n), 0.105 + (n < 3 ? 0.03 : 0), Math.sin(n * 2.4) * 0.036 * Math.sqrt(n)]); }
    if (i === 1) for (let n = 0; n < 5; n++) { const f = group(b, [(n % 2 - 0.5) * 0.05, 0.12 + n * 0.012, (n - 2) * 0.052], [0.3 * (n % 2 ? 1 : -1), (n % 2 ? 0.25 : Math.PI - 0.2), 0.08]); add(f, paint(surf(30, 24, (u, v) => { const a = v * TAU, r = 0.036 * Math.pow(Math.sin(Math.min(1, u * 1.08) * Math.PI), 0.62) + 0.003; return [(u - 0.5) * 0.27, Math.sin(a) * r, Math.cos(a) * r * 0.55]; }, true), (x, y) => shade(0xf0f4f4, 0x48667c, step(-0.012, 0.02, y))), M('fish', 0xffffff, { metal: 0.35, clear: 1 })); add(f, plate([[0, 0], [0.06, 0.045], [0.045, 0], [0.06, -0.045]], 0.004, 0.001), M('leaf', 0x5e7c90), [0.118, 0, 0]); add(f, plate([[-0.03, 0], [0.03, 0], [0.02, 0.03]], 0.003, 0.0008), M('leaf', 0x5e7c90), [0.01, 0.03, 0]); for (const s of [-1, 1]) { add(f, blob(0.0065, 4), M('plain', 0xf4ecc0, { clear: 1, rough: 0.1 }), [-0.107, 0.006, s * 0.0115]); add(f, blob(0.0036, 3), M('plain', 0x080808, { clear: 1, rough: 0.1 }), [-0.108, 0.006, s * 0.0165]); } }
    if (i === 2) for (let n = 0; n < 7; n++) tomato(b, [Math.cos(n * 2.4) * 0.048 * Math.sqrt(n), 0.05 + (n < 2 ? 0.055 : 0.0), Math.sin(n * 2.4) * 0.048 * Math.sqrt(n)], [R() * 0.6 - 0.3, R() * 6, R() * 0.6 - 0.3], 0.62);
    if (i === 3) { add(b, rough(lathe([[0, 0.2], [0.05, 0.175], [0.13, 0.118], [0.182, 0.1]], 44, 4), 0.006, 40), M('soil', 0xd8641a, { tile: 0.16 })); for (let n = 0; n < 7; n++) add(b, paint(tube([[0, 0, 0], [0.03, 0.012, 0], [0.065, 0.008, 0.01], [0.09, -0.006, 0.022]], 0.0085, 16, false, 9), x => shade(0x4c7a2c, 0xc41c14, x * 120)), M('fruit', 0xffffff, { clear: 1 }), [Math.cos(n) * 0.09, 0.15, Math.sin(n) * 0.09], [0, n * 1.7, 0.1]); } }
  return g;
});
item('stewpot', () => { const g = G(), k = M('iron', 0x474b52); add(g, bowl([[0.3, 0.42], [0.42, 0.5], [0.52, 0.72], [0.53, 0.86], [0.49, 0.98], [0.52, 1.02]], 0.03, 64), k); add(g, ring(0.505, 0.026, TAU, 12, 64), k, [0, 1.02, 0], [H, 0, 0]); add(g, rough(new THREE.CircleGeometry(0.475, 60).rotateX(-H), 0.008, 12), M('fruit', 0xa6441c, { rough: 0.45, clear: 1 }), [0, 0.95, 0]); const s = group(g, [0, 0.965, 0], [0, 0, 0], 1.9); veg(s, 0.2, 0, 52, rng(3)); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.3; add(g, tube([[Math.cos(a) * 0.36, 0.5, Math.sin(a) * 0.36], [Math.cos(a) * 0.43, 0.25, Math.sin(a) * 0.43], [Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48]], 0.032, 18), k); } for (const q of [-1, 1]) add(g, ring(0.075, 0.015, TAU, 10, 28), k, [q * 0.57, 0.84, 0], [0, 0, 0]); add(g, tube([[0.02, 0.9, 0], [0.2, 1.22, 0.02], [0.4, 1.55, 0.05]], 0.02, 20), pale()); for (let i = 0; i < 6; i++) { const l = log(g, 0.045, 0.055, 0.62, i); l.position.set(0, 0.07 + (i % 2) * 0.05, 0); l.rotation.set(0, i * Math.PI / 6 * 2.1, H + 0.06); } const R = rng(6); for (let i = 0; i < 9; i++) add(g, lathe([[0, 0], [0.045, 0.02], [0.05, 0.07], [0.026, 0.16], [0, 0.24]], 14, 4), M('plain', [0xff8a20, 0xffc040, 0xff5a10][i % 3], { emit: [0xff6a10, 0xffb030, 0xff3a00][i % 3], glow: 2.4, alpha: 0.85 }), [Math.cos(i * 2.4) * 0.17 * R(), 0.1, Math.sin(i * 2.4) * 0.17], [0, 0, R() * 0.4 - 0.2], 0.8 + R() * 0.7); for (let i = 0; i < 14; i++) add(g, rough(blob(0.03 + R() * 0.03, 3), 0.015, 30, i), M('stone', 0x8d8b84), [Math.cos(i * TAU / 14) * 0.62, 0.03, Math.sin(i * TAU / 14) * 0.62]); return g; });

// ==================== story finds ====================
const chisel = () => M('stone', 0xb4b2a4, { bump: 1.5 }), fresh = () => M('stone', 0xdcd8c8, { bump: 2 });
const shard = (i, name, make) => item('shard' + i, make);
const worn = geo => paint(geo, (x, y, z) => shade(shade(0x8f8d80, 0xffffff, step(-0.2, 0.25, KIT.noise3(x * 13, y * 13, z * 13))), 0x9aa86a, step(0.18, 0.42, KIT.noise3(x * 7, y * 7, z * 7, 4)) * 0.7)), S = (g, geo, p, r, s) => add(g, worn(rough(geo, 0.004, 40)), chisel(), p, r, s);
shard(0, 'Statue base', () => { const g = G(); S(g, warp(rbox(0.62, 0.12, 0.62, 0.012, 9), (x, y, z) => { const c = Math.max(0, x + z - 0.46); return [x - c * 0.7, y - (y > 0 ? c * 0.3 : 0), z - c * 0.6]; }), [0, 0.06, 0]); S(g, rbox(0.52, 0.03, 0.52, 0.012, 8), [0, 0.132, 0]); S(g, rbox(0.47, 0.085, 0.47, 0.01, 8), [0, 0.185, 0]); for (const x of [-0.09, 0.09]) add(g, rough(rbox(0.12, 0.035, 0.22, 0.02, 7), 0.014, 30, x * 99), fresh(), [x, 0.238, 0]); add(g, new THREE.PlaneGeometry(0.36, 0.055), art(720, 110, (q, w, h) => { q.clearRect(0, 0, w, h); q.fillStyle = 'rgba(58,54,44,1)'; q.font = 'bold 74px Georgia'; q.textAlign = 'center'; q.fillText('OUR FOUNDER', w / 2, 80); }, { cut: 1 }), [0, 0.185, 0.2405]); add(g, rough(blob(0.05, 4), 0.02, 25), fresh(), [0.33, 0.04, 0.34]); return g; });
shard(1, 'Statue legs', () => { const g = G(); for (const x of [-0.1, 0.1]) { S(g, lathe([[0, 0.02], [0.062, 0.03], [0.07, 0.1], [0.074, 0.25], [0.096, 0.256], [0.098, 0.285], [0.08, 0.295], [0.09, 0.42], [0.094, 0.52], [0, 0.53]], 32, 3), [x, 0, 0]); const s = shoe(g, 0, { p: [x, -0.006, 0.055], r: [0, x * 1.2, 0], m: chisel() }); s.scale.set(1.35, 1, 0.92); S(g, rbox(0.11, 0.02, 0.27, 0.006, 6), [x, 0.012, 0.052], [0, x * 1.2, 0]); } S(g, rbox(0.37, 0.1, 0.2, 0.04, 8), [0, 0.52, 0]); add(g, rough(rbox(0.31, 0.035, 0.16, 0.015, 8), 0.02, 26), fresh(), [0, 0.572, 0], [0, 0, 0.06]); return g; });
shard(2, 'Statue torso', () => { const g = G(); S(g, surf(34, 64, (u, v) => { const a = v * TAU, y = 0.02 + u * 0.43, w = 0.165 + 0.055 * step(0.25, 0.85, u) - 0.09 * step(0.88, 1, u), f = 1 + 0.035 * Math.cos(a * 9) * step(0.4, 0, u); return [Math.cos(a) * w * f, y, Math.sin(a) * w * 0.66 * f]; }, true), [0, 0, 0]); S(g, surf(6, 50, (u, v) => { const a = v * TAU; return [Math.cos(a) * (0.182 + Math.sin(u * TAU) * 0.008), 0.145 + Math.cos(u * TAU) * 0.018, Math.sin(a) * (0.122 + Math.sin(u * TAU) * 0.008)]; }), [0, 0, 0]); S(g, rbox(0.05, 0.045, 0.018, 0.006), [0, 0.145, 0.13]); for (const s of [-1, 1]) S(g, plate([[0, 0.12], [s * 0.095, 0.08], [s * 0.06, 0.03], [s * 0.075, 0.01], [s * 0.012, -0.1]].sort(() => 0), 0.018, 0.004), [0, 0.32, 0.138], [-0.12, 0, 0]); for (const y of [0.09, 0.19, 0.225]) S(g, blob(0.0125, 4), [0.0, y, 0.133]); S(g, tube([[-0.18, 0.4, 0], [-0.25, 0.36, 0], [-0.275, 0.24, 0.02], [-0.262, 0.1, 0.04]], 0.058, 26, false, 18), [0, 0, 0]); add(g, rough(rod(0.075, 0.08, 0.05, 26, 0.015), 0.018, 30), fresh(), [0, 0.455, 0]); add(g, rough(rod(0.062, 0.066, 0.05, 26, 0.015), 0.018, 30, 4), fresh(), [0.205, 0.365, 0], [0, 0, -1.2]); add(g, rough(rod(0.05, 0.05, 0.03, 20, 0.012), 0.014, 30, 4), fresh(), [-0.261, 0.09, 0.04]); return g; });
shard(3, 'Statue head', () => { const g = G(); add(g, rough(rod(0.095, 0.115, 0.07, 28, 0.02), 0.018, 28), fresh(), [0, 0.035, 0]); S(g, warp(blob(0.165, 9), (x, y, z) => [x * 0.92, y * 1.14, z * (z > 0 ? 0.98 : 1) - (z > 0 && Math.abs(y - 0.02) < 0.05 ? 0.012 * step(0.05, 0, Math.abs(y - 0.03)) : 0)]), [0, 0.235, 0]); S(g, warp(new THREE.ConeGeometry(0.03, 0.09, 14, 6), (x, y, z) => [x, y, z * 0.9]), [0, 0.235, 0.165], [-0.3, 0, 0]); for (const s of [-1, 1]) { S(g, blob(0.024, 5), [s * 0.056, 0.268, 0.137], [0, 0, 0], [1.3, 0.75, 0.6]); S(g, tube([[s * 0.022, 0.3, 0.157], [s * 0.056, 0.313, 0.153], [s * 0.095, 0.293, 0.125]], 0.0115, 14), [0, 0, 0]); S(g, warp(blob(0.036, 5), (x, y, z) => [x * 0.4, y, z * 0.7]), [s * 0.154, 0.24, 0]); S(g, tube([[0, 0.196, 0.172], [s * 0.035, 0.194, 0.167], [s * 0.078, 0.172, 0.135]], 0.0145, 16), [0, 0, 0]); } S(g, surf(24, 60, (u, v) => { const a = (v - 0.5) * 3.5, d = u, c = 1 + 0.06 * Math.sin(a * 13 + Math.sin(d * 9) * 1.5); return [Math.sin(a) * mix(0.155, 0.05, d * d) * c, 0.215 - d * 0.17, Math.cos(a) * mix(0.15, 0.085, d * d) * c + 0.035 * Math.sin(d * 3) * Math.max(0, Math.cos(a))]; }), [0, 0, 0]); S(g, lathe([[0, 0.352], [0.2, 0.348], [0.275, 0.334], [0.282, 0.342], [0.27, 0.352], [0.175, 0.366], [0.163, 0.38], [0.15, 0.47], [0.13, 0.5], [0, 0.49]], 52, 3), [0, 0, 0]); S(g, lathe([[0.166, 0.372], [0.172, 0.374], [0.168, 0.402], [0.158, 0.402]], 44), [0, 0, 0]); return g; });
shard(4, 'Lantern arm', () => { const g = G(); add(g, rough(rod(0.084, 0.084, 0.045, 26, 0.014), 0.016, 30), fresh(), [-0.35, 0.09, 0], [0, 0, H]); S(g, lathe([[0, -0.2], [0.066, -0.2], [0.07, -0.05], [0.082, 0.2], [0, 0.2]], 30, 3), [-0.15, 0.09, 0], [0, 0, H]); S(g, lathe([[0.066, -0.032], [0.088, -0.03], [0.09, 0.03], [0.066, 0.032]], 30), [0.03, 0.09, 0], [0, 0, H]); S(g, rbox(0.115, 0.115, 0.1, 0.04, 6), [0.115, 0.09, 0]); for (let i = 0; i < 4; i++) S(g, tube([[0.09 + i * 0.024, 0.135, -0.035], [0.1 + i * 0.024, 0.142, 0.03], [0.1 + i * 0.024, 0.1, 0.062], [0.1 + i * 0.024, 0.05, 0.05]], 0.0155, 18, false, 10), [0, 0, 0]); S(g, ring(0.058, 0.0125, TAU, 10, 30), [0.2, 0.09, 0], [H, 0, 0]); const l = group(g, [0.34, 0, 0]); for (const y of [0.018, 0.245]) S(l, rbox(0.2, 0.034, 0.2, 0.008, 5), [0, y, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) S(l, rbox(0.026, 0.2, 0.026, 0.006), [x * 0.079, 0.13, z * 0.079]); S(l, warp(new THREE.CylinderGeometry(0.02, 0.145, 0.085, 4, 5), (x, y, z) => [x, y, z]), [0, 0.302, 0], [0, Math.PI / 4, 0]); S(l, blob(0.024, 5), [0, 0.36, 0]); S(l, lathe([[0, 0.04], [0.035, 0.05], [0.045, 0.085], [0.02, 0.15], [0, 0.185]], 24, 4), [0, 0, 0]); return g; });
item('tracks', () => {
  const g = G(), R = rng(3);
  for (let i = 0; i < 5; i++) {                  // each foot pushed into its own patch of soft ground, thinning out to nothing
    const p = group(g, [(i % 2) * 0.4 - 0.2, 0, i * 0.55], [0, (i % 2 ? -1 : 1) * 0.12, 0]);
    const geo = surf(34, 64, (u, v) => { const a = v * TAU, r = u * (0.235 + 0.03 * Math.sin(a * 3 + i) + 0.02 * Math.sin(a * 7 + i * 2)), x = Math.cos(a) * r, z = Math.sin(a) * r + 0.03; let k = Math.hypot(x / 1.15, z + 0.01) / 0.078; for (const [tx, tz] of [[-0.1, 0.085], [-0.042, 0.138], [0.042, 0.138], [0.1, 0.085]]) k = Math.min(k, Math.hypot((x - tx) * 1.2, (z - tz) * 0.85) / 0.034); const e = step(1, 0.72, u); return [x, 0.002 + e * (0.03 + KIT.noise3(x * 11 + i, z * 11, 0) * 0.012 - 0.03 * step(1.05, 0.7, k) + 0.012 * step(1.6, 1.15, k) * step(0.95, 1.15, k)), z]; }, true);
    add(p, paint(geo, (x, y) => shade(0x3a2a1e, 0x9a7650, step(0.0, 0.04, y))), M('soil', 0xffffff, { bump: 0.7, side: 1 }));
    for (const [tx, tz] of [[-0.1, 0.12], [-0.042, 0.176], [0.042, 0.176], [0.1, 0.12]]) add(p, new THREE.ConeGeometry(0.006, 0.026, 8), M('soil', 0x33251a), [tx, 0.022, tz], [H, 0, 0]);
    for (let n = 0; n < 7; n++) { const a = R() * TAU; add(p, rough(blob(0.005 + R() * 0.01, 3), 0.004, 60, n), M('soil', 0x7c5c3e), [Math.cos(a) * 0.2, 0.012, Math.sin(a) * 0.2]); }
  }
  return g;
});
item('killsite', () => {
  let g = G(); const top = g, geo = surf(60, 80, (u, v) => { const a = v * TAU, r = u * (1.15 + 0.18 * Math.sin(a * 3) + 0.1 * Math.sin(a * 7)), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.82 + 0.45, e = 1 - step(0.72, 1, u); let h = KIT.noise3(x * 5, z * 5, 1) * 0.07 + KIT.noise3(x * 14, z * 14, 2) * 0.03; for (const [px, pz, t] of [[-0.35, 0.1, 0.3], [0.3, -0.05, 1.2], [0.75, 0.65, 2.1], [-0.7, 0.5, 4], [0.1, 1.05, 5.2]]) { const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), q = Math.atan2(dz, dx) - t; if (Math.cos(q) > -0.6) h -= 0.05 * step(0.04, 0, Math.abs(d - 0.095)); } return [x, 0.005 + (0.04 + h) * e, z]; }, false); add(g, paint(geo, (x, y) => shade(0x33241a, 0x86633f, step(-0.03, 0.09, y))), M('soil', 0xffffff, { side: 1 })); const R = rng(8); for (let i = 0; i < 34; i++) { const a = R() * TAU, r = 0.3 + R() * 0.8; add(g, rough(blob(0.015 + R() * 0.035, 3), 0.02, 26, i), M('soil', i % 2 ? 0x6b4c30 : 0x46301f), [Math.cos(a) * r, 0.05, Math.sin(a) * r * 0.8 + 0.45]); }
  const l = M('leather', 0x6e3f22, { side: 1, clear: 0.2 }); g = group(g, [0, 0.035, 0]); add(g, surf(60, 3, (u, v) => { const a = u * 5.2 + 0.5; return [0.1 + Math.cos(a) * 0.17, 0.085 + (v - 0.5) * 0.006 + Math.sin(a * 2) * 0.012, 0.45 + Math.sin(a) * (0.17 + (v - 0.5) * 0.045)]; }), l); add(g, surf(30, 3, (u, v) => [0.25 + u * 0.36, 0.09 + Math.sin(u * 6) * 0.02, 0.4 - u * 0.2 + (v - 0.5) * 0.036]), l); add(g, ring(0.034, 0.0065, TAU, 10, 30), chrome(), [0.25, 0.1, 0.4], [-1.3, 0, 0]); add(g, ring(0.022, 0.005, TAU, 8, 4), brass(), [0.5, 0.115, 0.27], [-1.4, 0, 0.5]); for (let i = 0; i < 90; i++) { const s = R() * 0.14; add(g, tube([[-0.5 + R() * 0.05, 0.09, 0.62 + s], [-0.4, 0.1 + R() * 0.02, 0.66 + s * 0.8], [-0.24 + R() * 0.08, 0.085, 0.6 + s * 1.4]], 0.0013, 10, false, 4), M('plain', [0xc9c9cf, 0x9a9aa2, 0xe2e2e6][i % 3], { rough: 0.6 })); } return top;
});
item('menus', () => { const g = G(); for (let k = 0; k < 4; k++) { const f = group(g, [0, 0, 0], [0, k * H, 0]), w = k % 2 ? 0.5 : 0.7, d = k % 2 ? 0.35 : 0.25; for (let i = 0; i < 3; i++) add(f, rbox(w, 0.115, 0.02, 0.006), M('wood', [0xb27f48, 0xa06f3a, 0xc08d54][(i + k) % 3], { bump: 1.3 }), [0, 0.065 + i * 0.13, d - 0.01]); } add(g, rbox(0.66, 0.02, 0.46, 0.004), M('wood', 0x96683a), [0, 0.38, 0]); const N = [['SAKURA', '#f3ead6', '#a82436'], ['ROMA', '#1f5a38', '#f6ecd2'], ['DRAGON', '#a8242c', '#f0c454'], ['DELHI', '#d08a1e', '#4a1c10'], ['RANCH', '#6a3a1e', '#f4dfb0'], ['THE CATCH', '#234f8a', '#f4efe0']]; N.forEach(([t, b, c], i) => { const m = group(g, [(i % 2 - 0.5) * 0.12, 0.398 + i * 0.0145, 0], [0, i * 0.35 - 0.7, 0]); add(m, rbox(0.34, 0.011, 0.46, 0.004), M('leather', new THREE.Color(b).getHex(), { tile: 1.4, clear: 0.4 })); add(m, new THREE.PlaneGeometry(0.31, 0.43), art(420, 580, (q, w, h) => { q.fillStyle = b; q.fillRect(0, 0, w, h); q.strokeStyle = c; q.lineWidth = 7; q.strokeRect(20, 20, w - 40, h - 40); q.lineWidth = 3; q.strokeRect(34, 34, w - 68, h - 68); q.fillStyle = c; q.textAlign = 'center'; q.font = `bold ${t.length > 7 ? 54 : 70}px Georgia`; q.fillText(t, w / 2, 160); q.font = 'italic 46px Georgia'; q.fillText('Menu', w / 2, 236); for (let y = 300; y < 510; y += 34) q.fillRect(90, y, w - 180, 4); }, { rough: 0.5 }), [0, 0.0062, 0], [-H, 0, 0]); }); return g; });
item('cat', () => {
  const g = G(), fur = M('fur', 0xffffff, { bump: 1.2 }), O = 0xd98a3c, D = 0x9c5218, W = 0xfbf2e2; const tab = (x, y, z, f) => shade(shade(O, D, step(0.35, 0.8, Math.sin(x * f + Math.sin(z * 22) * 0.7 + KIT.noise3(x * 20, y * 20, z * 20) * 1.4))), 0xf0c288, step(0.17, 0.12, y) * 0.6);
  add(g, paint(surf(46, 36, (u, v) => { const a = v * TAU, x = mix(-0.27, 0.2, u), r = 0.112 * Math.pow(Math.sin(clamp(u * 0.94 + 0.03) * Math.PI), 0.42) * (1 + 0.07 * Math.sin(u * 6 + 2.4)); return [x, 0.225 + Math.sin(a) * r * (Math.sin(a) < 0 ? 0.9 : 1.02) + 0.012 * u, Math.cos(a) * r * 0.86]; }, true), (x, y, z) => x > 0.08 && y < 0.25 ? shade(tab(x, y, z, 74), W, step(0.1, 0.17, x)) : tab(x, y, z, 74)), fur);
  for (const [x, b] of [[0.11, 0], [-0.17, 1]]) for (const s of [-1, 1]) { add(g, paint(tube(b ? [[x + 0.02, 0.21, s * 0.06], [x + 0.045, 0.13, s * 0.07], [x - 0.02, 0.085, s * 0.068], [x + 0.005, 0.025, s * 0.066]] : [[x, 0.2, s * 0.055], [x + 0.005, 0.1, s * 0.06], [x + 0.008, 0.025, s * 0.06]], b ? 0.033 : 0.029, 24, false, 16), (px, y, z) => y < 0.055 ? W : tab(px * 0.2, y, z, 10) && shade(O, D, step(0.4, 0.9, Math.sin(y * 105)))), fur); add(g, warp(blob(0.036, 6), (a, y, z) => [a * 1.3, y * 0.66, z * (1 + 0.05 * Math.sin(a * 80))]), M('fur', W), [x + 0.022, 0.024, s * 0.063]); for (const k of [-1, 1]) add(g, rbox(0.022, 0.012, 0.0022, 0.001), M('fur', 0xd8b890), [x + 0.058, 0.026, s * 0.063 + k * 0.009]); }
  const h = group(g, [0.225, 0.375, 0]); add(h, paint(warp(blob(0.115, 10), (x, y, z) => { const m = step(0.05, 0.11, x) * step(0.05, -0.03, y); return [x * (0.95 + m * 0.18), y * 0.9, z * (1.06 - m * 0.18)]; }), (x, y, z) => { const mz = x > 0.045 && y < 0.012 + Math.abs(z) * 0.1 && Math.abs(z) < 0.062; return mz || (x > 0.06 && Math.abs(z) < 0.012 && y < 0.05) ? W : shade(O, D, step(0.45, 0.9, y > 0.03 ? Math.sin(z * 130) : Math.sin(y * 110 + x * 30) * step(0.05, 0.08, Math.abs(z)))); }), fur);
  for (const s of [-1, 1]) { const e = shape([[-0.044, 0], [0, 0.088], [0.044, 0]]); add(h, warp(new THREE.ConeGeometry(0.047, 0.095, 18, 5), (x, y, z) => [x * 0.42 + (y > -0.04 ? 0 : 0), y, z]), M('fur', O), [-0.018, 0.112, s * 0.066], [s * 0.3, 0, 0.04]); add(h, warp(new THREE.ConeGeometry(0.032, 0.072, 14, 4), (x, y, z) => [x * 0.3, y, z]), M('fur', 0xf0b0a4), [-0.004, 0.106, s * 0.065], [s * 0.3, 0, 0.04]); add(h, blob(0.0225, 6), M('plain', 0xa8c83c, { rough: 0.05, clear: 1 }), [0.083, 0.02, s * 0.047], [0, -s * 0.35, 0], [0.62, 1, 1.05]); add(h, warp(blob(0.0135, 5), (x, y, z) => [x * 0.5, y * 1.35, z * 0.42]), M('plain', 0x060606, { rough: 0.04, clear: 1 }), [0.0935, 0.02, s * 0.0505], [0, -s * 0.35, 0]); add(h, blob(0.0032, 3), M('plain', 0xffffff, { emit: 0xffffff, glow: 0.8 }), [0.0995, 0.028, s * 0.048]); add(h, warp(blob(0.03, 6), (x, y, z) => [x, y * 0.8, z]), M('fur', W), [0.107, -0.032, s * 0.02]); for (const t of [-0.2, 0, 0.22]) add(h, tube([[0.118, -0.03, s * 0.034], [0.128, -0.028 + t * 0.05, s * 0.085], [0.118, -0.034 + t * 0.13, s * 0.15]], 0.0008, 12, false, 4), M('plain', 0xffffff, { rough: 0.3 })); }
  add(h, warp(blob(0.0125, 5), (x, y, z) => [x * 0.7, y * 0.75, z * 1.25 * (1 + y * 30)]), M('plain', 0xe08a86, { rough: 0.35 }), [0.137, -0.012, 0]);
  add(g, paint(tube([[-0.25, 0.25, 0], [-0.33, 0.27, 0.02], [-0.375, 0.36, 0.03], [-0.36, 0.46, 0.02], [-0.3, 0.5, 0], [-0.27, 0.465, -0.01]], 0.0265, 60, false, 16), (x, y, z) => shade(O, D, step(0.2, 0.7, Math.sin(y * 110 + x * 60)))), fur); add(g, blob(0.0265, 5), M('fur', D), [-0.27, 0.465, -0.01]); add(g, ring(0.078, 0.0085, TAU, 10, 40), hide(0xa8242c), [0.165, 0.295, 0], [0, H, 0.55]); add(g, blob(0.0155, 5), brass(), [0.228, 0.24, 0]); return g;
});

// ==================== litter ====================
const lit = (id, name, kind, make) => item(id, make);
lit('core', 'Apple core', 'apple core', () => { const g = G(); add(g, paint(surf(30, 34, (u, v) => { const a = v * TAU, y = 0.01 + u * 0.31, bite = step(0.12, 0.3, u) * step(0.88, 0.7, u), r = 0.118 * Math.pow(Math.sin(clamp(u * 0.9 + 0.06) * Math.PI), 0.5) * (1 - bite * (0.42 + 0.14 * Math.abs(Math.sin(a * 3.5 + u * 9)) + 0.05 * Math.sin(a * 9))); return [Math.cos(a) * r, y - 0.018 * step(0.03, 0, r) * (u > 0.5 ? 1 : -1), Math.sin(a) * r]; }, true), (x, y) => { const u = (y - 0.01) / 0.31, r = Math.hypot(x, 0); return u < 0.17 || u > 0.83 ? 0xb0202a : shade(0xf4e4b4, 0xc98d44, step(0.1, 0.5, KIT.noise3(x * 30, y * 22, r * 20) + 0.25)); }), M('fruit', 0xffffff, { rough: 1.6 })); for (const a of [0.4, 2.4, 4.5]) add(g, blob(0.0095, 4), M('plain', 0x3a1e10, { rough: 0.2, clear: 1 }), [Math.cos(a) * 0.046, 0.165, Math.sin(a) * 0.046], [0, 0, 0.2], [0.7, 1.7, 0.7]); add(g, tube([[0, 0.3, 0], [0.004, 0.35, 0], [0.024, 0.4, 0.004]], 0.0062, 10), M('bark', 0x6b4a2a)); return g; });
lit('banana', 'Banana peel', 'banana peel', () => { const g = G(); for (let i = 0; i < 4; i++) { const b = group(g, [0, 0, 0], [0, i * H + 0.2 * (i % 2), 0]), L = 0.3 - (i % 2) * 0.05; const f = o => surf(26, 10, (u, v) => { const k = v * 2 - 1, w = 0.05 * Math.pow(Math.sin(clamp(u * 0.86 + 0.13) * Math.PI), 0.6), y = 0.13 * Math.pow(1 - u, 2.2) + 0.014 * Math.sin(u * 7 + i) * u + 0.008 + (1 - k * k) * 0.014; return [0.012 + u * L, y - o, k * w]; }); add(b, paint(f(0), (x, y, z) => shade(0xf2c81e, 0x4a2c10, step(0.22, 0.4, KIT.noise3(x * 34 + i, y * 30, z * 60)) + step(L * 0.9, L, x))), M('fruit', 0xffffff, { side: 1, rough: 1.5 })); add(b, f(0.004), M('fur', 0xf8ecc0, { side: 1 })); } add(g, tube([[0, 0.12, 0], [0.004, 0.16, 0.003], [0.02, 0.205, 0.008]], 0.0135, 12), M('fruit', 0xb8a02c, { rough: 1.6 })); add(g, blob(0.0145, 3), M('bark', 0x3a2412), [0.021, 0.208, 0.008]); return g; });
lit('fishbone', 'Fish skeleton', 'fish skeleton', () => { const g = G(), b = M('fur', 0xf4ecd6, { rough: 0.7 }); for (let i = 0; i < 19; i++) { const x = 0.2 - i * 0.0245; add(g, lathe([[0, -0.0105], [0.0095, -0.0095], [0.0055, 0], [0.0095, 0.0095], [0, 0.0105]], 12), b, [x, 0.05, 0], [0, 0, H]); const l = 0.088 * Math.pow(Math.sin(clamp((i + 2) / 21) * Math.PI), 0.7); for (const s of [-1, 1]) add(g, tube([[x, 0.05, 0], [x - 0.018, 0.05 + l * 0.16, s * l * 0.55], [x - 0.046, 0.022, s * l]], 0.0028, 12, false, 6), b); if (i % 2) add(g, tube([[x, 0.05, 0], [x - 0.012, 0.075, 0], [x - 0.026, 0.05 + l * 0.6, 0]], 0.0022, 8, false, 5), b); } add(g, warp(blob(0.068, 8), (x, y, z) => { const e = Math.hypot(x - 0.016, y - 0.014) < 0.02 ? 0.55 : 1, m = x > 0.03 && Math.abs(y + 0.012) < 0.008 ? 0.72 : 1; return [x * 1.3 * m, y * 0.85, z * 0.52 * e]; }), b, [0.275, 0.058, 0]); for (const s of [-1, 1]) add(g, blob(0.0145, 4), M('plain', 0x1c1814), [0.293, 0.071, s * 0.013]); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.17; add(g, tube([[-0.262, 0.05, 0], [-0.3, 0.05 + a * 0.02, a * 0.07], [-0.355 + Math.abs(a) * -0.02, 0.05 + a * 0.01, a * 0.13]], 0.0034, 10, false, 6), b); } return g; });
lit('bottle', 'Glass bottle', 'bottle', () => { const g = G(), l = group(g, [-0.05, 0.09, 0], [0, 0, H]); const gl = M('plain', 0x2c7a48, { rough: 0.05, alpha: 0.62, clear: 1, clearRough: 0.03, side: 1, solid: 1 }); add(l, lathe([[0, -0.2], [0.06, -0.205], [0.082, -0.2], [0.09, -0.185], [0.09, 0.06], [0.084, 0.095], [0.05, 0.15], [0.036, 0.19], [0.034, 0.3], [0.041, 0.303], [0.042, 0.322], [0.034, 0.326]], 52, 3), gl); add(l, new THREE.CylinderGeometry(0.0905, 0.0905, 0.13, 52, 1, true), art(1024, 256, (q, w, h) => { q.fillStyle = '#f2e6c4'; q.fillRect(0, 0, w, h); q.strokeStyle = '#a8242c'; q.lineWidth = 12; q.beginPath(); q.moveTo(0, 20); q.lineTo(w, 20); q.moveTo(0, h - 20); q.lineTo(w, h - 20); q.stroke(); q.fillStyle = '#23402c'; q.textAlign = 'center'; for (const x of [170, 512, 854]) { q.font = 'bold 62px Georgia'; q.fillText('ELDER', x, 122); q.font = 'italic 44px Georgia'; q.fillText('fizz', x, 178); } }), [0, -0.06, 0]); add(l, new THREE.CylinderGeometry(0.083, 0.083, 0.1, 40), M('plain', 0x9ab04a, { rough: 0.05, alpha: 0.35 }), [0, -0.14, 0]); const c = group(g, [-0.42, 0.012, 0.09], [0.12, 0, 0]); add(c, surf(6, 63, (u, v) => { const a = v * TAU, r = u < 0.5 ? u * 0.084 : 0.042 + (u - 0.5) * 0.014 * (1 + 0.55 * Math.cos(a * 21)); return [Math.cos(a) * r, u < 0.5 ? 0.012 : 0.012 - (u - 0.5) * 0.034, Math.sin(a) * r]; }), M('paint', 0xb8242e, { metal: 0.6, side: 1, clear: 0.7 })); return g; });
lit('fork', 'Plastic fork', 'plastic fork', () => { const g = G(), p = M('plain', 0xf6f7f8, { rough: 0.24, clear: 0.8, alpha: 0.94, solid: 1 }); const outline = [[0.24, -0.016], [0.25, 0], [0.24, 0.016], [0.02, 0.012], [-0.05, 0.02], [-0.08, 0.046], [-0.235, 0.05], [-0.25, 0.041], [-0.235, 0.032], [-0.12, 0.03], [-0.112, 0.024], [-0.12, 0.018], [-0.235, 0.018], [-0.25, 0.009], [-0.235, 0], [-0.12, 0], [-0.112, -0.006], [-0.12, -0.012], [-0.235, -0.014], [-0.25, -0.023], [-0.235, -0.032], [-0.12, -0.032], [-0.235, -0.05], [-0.08, -0.046], [-0.05, -0.02], [0.02, -0.012]]; const T = [-0.0405, -0.0135, 0.0135, 0.0405]; const body = plate([[0.235, -0.017], [0.247, -0.008], [0.247, 0.008], [0.235, 0.017], [0.02, 0.012], [-0.04, 0.02], [-0.07, 0.044], [-0.125, 0.048], [-0.125, -0.048], [-0.07, -0.044], [-0.04, -0.02], [0.02, -0.012]], 0.009, 0.003).rotateX(-H); const bend = (x, y, z) => [x, y + 0.012 + Math.max(0, -x - 0.02) * Math.max(0, x + 0.19) * 1.1 + 0.012 * Math.sin(clamp(x / 0.25) * 3), z]; add(g, warp(body, bend), p); for (const z of T) add(g, warp(rbox(0.135, 0.008, 0.0145, 0.004, 5), (x, y, zz) => bend(x - 0.187, y, zz * (1 - Math.max(0, -x) * 7) + z)), p); add(g, rbox(0.17, 0.004, 0.006, 0.002), p, [0.13, 0.023, 0]); return g; });
lit('knife', 'Lost knife', 'knife', () => { const g = G(); add(g, plate([[0.045, -0.03], [-0.2, -0.035], [-0.265, -0.022], [-0.312, 0.012], [-0.25, 0.03], [0.045, 0.032]], 0.012, 0.005).rotateX(-H), M('steel', 0xdfe5ea, { rough: 0.7 }), [0, 0.02, 0]); add(g, plate([[0.04, -0.028], [0.215, -0.03], [0.235, -0.012], [0.232, 0.02], [0.2, 0.032], [0.12, 0.024], [0.04, 0.03]], 0.03, 0.009).rotateX(-H), M('wood', 0x55301c, { clear: 0.6 }), [0, 0.02, 0]); for (const x of [0.075, 0.13, 0.19]) add(g, rod(0.0068, 0.0068, 0.032, 16), brass(), [x, 0.02, 0]); add(g, rbox(0.012, 0.036, 0.062, 0.004), M('steel', 0xc4a45a), [0.042, 0.02, 0]); return g; });
lit('pizza', 'Pizza box', 'pizza box', () => { const g = G(), k = M('kraft', 0xd2ab78), kin = M('kraft', 0xbd9560); add(g, rbox(0.5, 0.006, 0.5, 0.002), kin, [0, 0.004, 0]); for (const [w, d, x, z] of [[0.5, 0.006, 0, 0.248], [0.5, 0.006, 0, -0.248], [0.006, 0.5, 0.248, 0], [0.006, 0.5, -0.248, 0]]) add(g, rbox(w, 0.05, d, 0.002), k, [x, 0.028, z]); const l = group(g, [0, 0.052, -0.25], [-1.95, 0, 0]); add(l, rbox(0.51, 0.006, 0.51, 0.002), k, [0, 0, 0.255]); add(l, new THREE.PlaneGeometry(0.49, 0.49), art(512, 512, q => { q.fillStyle = '#c99c66'; q.fillRect(0, 0, 512, 512); const a = q.createRadialGradient(256, 256, 40, 256, 256, 220); a.addColorStop(0, 'rgba(130,80,28,.45)'); a.addColorStop(1, 'rgba(130,80,28,0)'); q.fillStyle = a; q.fillRect(0, 0, 512, 512); }), [0, -0.0042, 0.255], [H, 0, 0]); add(l, new THREE.PlaneGeometry(0.49, 0.49), art(512, 512, q => { q.fillStyle = '#d8b484'; q.fillRect(0, 0, 512, 512); q.fillStyle = '#b8242e'; q.textAlign = 'center'; q.font = 'bold 110px Georgia'; q.fillText('ROMA', 256, 210); q.font = 'italic 56px Georgia'; q.fillText('wood-fired pizza', 256, 290); q.fillStyle = '#2c6a3c'; q.fillRect(80, 330, 352, 12); }), [0, 0.0042, 0.255], [-H, 0, 0]);
  add(g, new THREE.CircleGeometry(0.2, 40), art(256, 256, q => { q.fillStyle = '#bd9560'; q.fillRect(0, 0, 256, 256); const R = rng(2); for (let i = 0; i < 26; i++) { q.fillStyle = `rgba(120,62,16,${0.1 + R() * 0.25})`; q.beginPath(); q.ellipse(R() * 256, R() * 256, 8 + R() * 30, 6 + R() * 20, R() * 3, 0, 7); q.fill(); } }), [0, 0.0075, 0], [-H, 0, 0]); const s = group(g, [0.02, 0.012, 0.12], [0, 0.5, 0]); const A = 0.38; const c = shape([[0, 0], ...arc(0, 0, 0.23, H - A, H + A, 14)]); const e = new THREE.ExtrudeGeometry(c, { depth: 0.012, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }).rotateX(-H); add(s, e, M('crust', 0xe0a850)); const t = new THREE.ExtrudeGeometry(shape([[0, 0.012], ...arc(0, 0, 0.2, H - A * 0.92, H + A * 0.92, 14)]), { depth: 0.004, bevelEnabled: false }).rotateX(-H); add(s, paint(warp(t, (x, y, z) => [x, y, z]), (x, y, z) => shade(0xf4c452, 0xd0381c, step(-0.1, 0.35, KIT.noise3(x * 45, z * 45, 1)))), M('fruit', 0xffffff, { clear: 0.7, rough: 1.2 }), [0, 0.0135, 0]); for (const [x, z] of [[0.0, -0.085], [-0.03, -0.15], [0.038, -0.16]]) add(s, rough(rod(0.021, 0.021, 0.005, 26), 0.002, 60), M('fruit', 0xa82418, { clear: 0.8 }), [x, 0.0205, z]); leafAt(s, 0.04, 0.012, [0.01, 0.021, -0.12], [0, 1, 0.05], 0x3f7a2c, 0.1); add(s, rough(tube(arc(0, 0, 0.222, H - A, H + A, 12).map(([x, y]) => [x, 0.014, -y]), 0.0175, 40, false, 14), 0.005, 40), M('crust', 0xd08a3a), [0, 0, 0]); add(g, rough(tube([[-0.16, 0.022, 0.1], [-0.13, 0.024, 0.16], [-0.07, 0.022, 0.19]], 0.016, 22, false, 12), 0.005, 40), M('crust', 0xc88434)); return g; });
lit('can', 'Crushed can', 'can', () => { const g = G(), l = group(g, [0, 0.083, 0], [0, 0, H]); const can = new THREE.CylinderGeometry(0.085, 0.085, 0.226, 72, 40, true), p = can.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), d = 0; d += 0.034 * Math.exp(-((y - 0.01) ** 2) / 0.0016) * Math.exp(-((Math.abs(a - 0.2)) ** 2) / 0.5); d += 0.02 * Math.exp(-((y + 0.05) ** 2) / 0.0006) * Math.exp(-((a + 0.9) ** 2) / 0.3); d += 0.006 * Math.sin(a * 5 + y * 60) * Math.exp(-(y ** 2) / 0.004); const k = 1 - d / 0.085; p.setXYZ(i, x * k, y + d * 0.2, z * k); } can.computeVertexNormals(); add(l, can, art(1024, 512, (q, w, h) => { const s = q.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#c42030'); s.addColorStop(1, '#8e1424'); q.fillStyle = s; q.fillRect(0, 0, w, h); q.fillStyle = '#f6ead0'; q.beginPath(); q.moveTo(0, 350); for (let x = 0; x <= w; x += 16) q.lineTo(x, 330 + Math.sin(x / 163) * 60); for (let x = w; x >= 0; x -= 16) q.lineTo(x, 372 + Math.sin(x / 163) * 60); q.fill(); q.textAlign = 'center'; q.font = 'italic bold 128px Georgia'; for (const x of [256, 768]) q.fillText('Cherry', x, 200); q.font = 'bold 58px Georgia'; for (const x of [256, 768]) q.fillText('SODA', x, 268); }, { rough: 0.3, metal: 0.55 })); const al = M('steel', 0xdde2e6); add(l, lathe([[0.0845, 0.112], [0.078, 0.126], [0.0745, 0.13], [0.071, 0.128], [0.069, 0.12], [0, 0.119]], 56), al); add(l, lathe([[0.0845, -0.112], [0.076, -0.126], [0.07, -0.128], [0.06, -0.116], [0, -0.108]], 56), M('steel', 0xdde2e6, { side: 1 })); add(l, plate(arc(0, 0, 0.018, 0, TAU, 20, 0.024), 0.001, 0).rotateX(-H), M('plain', 0x0c0c0e), [0, 0.1205, 0.034]); add(l, warp(ring(0.0145, 0.0035, TAU, 8, 26).rotateX(H), (x, y, z) => [x, y, z * 1.3]), al, [0, 0.1245, -0.012], [0.15, 0, 0]); add(l, rod(0.005, 0.005, 0.005, 14), al, [0, 0.122, 0.006]); return g; });
return MADE;
})();
