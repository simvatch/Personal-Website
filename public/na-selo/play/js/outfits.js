// outfits.js — The clothes sold at the outfit shop
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// Each outfit is a cut, never a colour: everything is made from the shirt and
// trouser colours chosen at the wardrobe, plus cream, gold and leather trimmings.
//   wear      one of the villagers' own outfits to start from (see makePerson)
//   top       'cream' | 'skin'   what the body is under it, if not the shirt colour
//   sleeve    'long' | 'short' | 'none' | 'puff'      sleeveCol 'shirt': not the same as top
//   legs      'long' | 'shorts' | 'bare'   skirt: whose colour the lining is
//   socks, shoe, noBelt   stride: how far it lets you step (1 is a full stride)
//   trim(k)   the rest of it, on the body. Skirts and coat tails hang from k.hang
//   arm(k)    anything extra on each arm
const TAU = Math.PI * 2;
const TRAINER = 0xf2f0ea;

// A flat strip lying on the body from (a0, y0) to (a1, y1): lapels, ties, straps.
// a is the angle round from the front, y the height up the trunk, w the width.
function outfitStrip(k, a0, y0, a1, y1, w, out, col) {
  const n = 7, P = [], I = [], len = Math.hypot((a1 - a0) * 0.2, (y1 - y0) * k.B.torso) || 1;
  const da = -(y1 - y0) * k.B.torso / len * w / 2 / 0.2, dy = (a1 - a0) * 0.2 / len * w / 2 / k.B.torso;
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
    const t = i / n, a = a0 + (a1 - a0) * t + da * s, y = y0 + (y1 - y0) * t + dy * s, r = k.girth(y) + out;
    P.push(Math.sin(a) * r, y * k.B.torso, Math.cos(a) * r * k.B.deep);
  }
  for (let i = 0; i < n; i++) { const j = i * 2; I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return k.put(g, col, k.trunk);
}
function outfitButton(k, a, y, out, col, r = 0.014) {
  const g = k.girth(y) + out;
  k.ball(r, col, k.trunk, Math.sin(a) * g, y * k.B.torso, Math.cos(a) * g * k.B.deep, 1, 1, 0.6);
}
// A skirt to `hem` metres below the hips, w wide at the bottom
function outfitSkirt(k, hem, w, col, band) {
  const top = k.girth(0.2) + 0.022, at = t => top + (w - top) * Math.sin(t * Math.PI / 2);
  const pts = [[w, -hem]];
  for (const t of [0.75, 0.5, 0.25]) pts.push([at(t), 0.12 - (hem + 0.12) * t]);
  pts.push([top, 0.12], [k.girth(0.32) + 0.014, 0.32 * k.B.torso]);
  k.turn(pts, col, undefined, undefined, k.hang);
  if (band !== undefined) k.turn([[w + 0.008, -hem + 0.015], [at(0.88) + 0.012, -hem + 0.075]], band, undefined, undefined, k.hang);
}
// An open-fronted coat below the waist
function outfitTails(k, hem, w, col, open) {
  k.turn([[w, -hem], [w * 0.93, -hem * 0.55], [k.girth(0.05) + 0.045, 0], [k.girth(0.25) + 0.035, 0.25 * k.B.torso]], col, open, TAU - open * 2, k.hang);
}
const shade = (c, f) => c.clone().multiplyScalar(f);

const OUTFITS = [
  { id: 'classic', name: 'Shirt & trousers' },
  { id: 'tee', name: 'T-shirt & shorts', sleeve: 'short', legs: 'shorts', shoe: TRAINER, noBelt: true,
    trim: k => { k.wrap(0.92, 1, 0.022, shade(k.shirt, 0.8)); k.wrap(0.13, 0.22, 0.016, k.shirt); } },
  { id: 'stripes', name: 'Sailor jumper', noBelt: true,
    trim: k => {
      for (const y of [0.2, 0.33, 0.46, 0.59, 0.72]) k.wrap(y, y + 0.055, 0.008, k.cream);
      k.wrap(0.1, 0.22, 0.018, k.shirt);             // up past the top of the trousers
      k.wrap(0.84, 0.93, 0.03, k.cream, 0.5, TAU - 1);
      for (const s of [-1, 1]) outfitStrip(k, s * 0.5, 0.88, s * 0.06, 0.62, 0.075, 0.024, k.cream);
      outfitButton(k, 0, 0.6, 0.03, k.pants, 0.036);
      for (const s of [-1, 1]) outfitStrip(k, s * 0.03, 0.58, s * 0.16, 0.42, 0.04, 0.026, k.pants);
    },
    arm: k => { for (const y of [-0.09, -0.17]) k.tube(k.B.arm * 1.13, k.B.arm * 1.1, 0.012, k.cream, k.arm, y); } },
  { id: 'hoodie', name: 'Hoodie & joggers', shoe: TRAINER, noBelt: true,
    trim: k => {
      const d = shade(k.shirt, 0.78);
      k.wrap(0.08, 0.22, 0.026, d);
      k.wrap(0.2, 0.44, 0.022, d, -0.62, 1.24);
      k.ball(0.17, k.shirt, k.trunk, 0, 0.5, -0.17, 1.15, 0.62, 0.72);
      k.ball(0.13, d, k.trunk, 0, 0.55, -0.15, 1.1, 0.5, 0.7);
      for (const s of [-1, 1]) { outfitStrip(k, s * 0.2, 0.9, s * 0.17, 0.62, 0.018, 0.026, k.cream); outfitButton(k, s * 0.17, 0.61, 0.026, k.cream, 0.013); }
    } },
  { id: 'dungarees', name: 'Dungarees', wear: 'dungarees' },
  { id: 'cardigan', name: 'Cardigan & scarf', top: 'cream',  noBelt: true,
    trim: k => {
      k.wrap(0.06, 0.92, 0.022, k.shirt, 0.32, TAU - 0.64);
      k.wrap(0.06, 0.15, 0.03, shade(k.shirt, 0.8), 0.32, TAU - 0.64);
      for (const s of [-1, 1]) { k.wrap(0.06, 0.88, 0.032, shade(k.shirt, 0.8), s > 0 ? 0.3 : -0.42, 0.12); k.wrap(0.22, 0.38, 0.032, shade(k.shirt, 0.88), s > 0 ? 0.62 : -1.06, 0.44); }
      for (const y of [0.25, 0.4, 0.55]) outfitButton(k, 0.36, y, 0.04, k.gold);
      const m = k.put(new THREE.TorusGeometry(0.15, 0.052, 8, 18), k.pants, k.trunk, 0, 0.55, 0.01);
      m.rotation.x = Math.PI / 2;
      outfitStrip(k, -0.3, 0.9, -0.24, 0.42, 0.1, 0.05, k.pants);
      outfitStrip(k, -0.242, 0.5, -0.24, 0.45, 0.1, 0.054, k.cream);
    }, sleeveCol: 'shirt' },
  { id: 'waistcoat', name: 'Waistcoat & bow tie', top: 'cream',
    trim: k => {
      k.wrap(0.12, 0.58, 0.02, k.shirt);
      k.wrap(0.56, 0.92, 0.02, k.shirt, 0.5, TAU - 1);
      for (const s of [-1, 1]) outfitStrip(k, s * 0.304, 0.51, s * 0.79, 0.88, 0.07, 0.0245, k.shirt);   // slants the opening to follow the lapels
      for (const s of [-1, 1]) { outfitStrip(k, s * 0.03, 0.55, s * 0.52, 0.92, 0.07, 0.027, shade(k.shirt, 0.72)); outfitStrip(k, s * 0.35, 0.34, s * 0.75, 0.35, 0.02, 0.026, shade(k.shirt, 0.72)); }
      for (const y of [0.22, 0.34, 0.46]) outfitButton(k, 0, y, 0.026, k.gold);
      for (const s of [-1, 1]) k.ball(0.045, k.pants, k.trunk, s * 0.045, 0.505, 0.175, 1.1, 0.75, 0.5);
      k.ball(0.02, shade(k.pants, 0.7), k.trunk, 0, 0.505, 0.19);
    } },
  { id: 'suit', name: 'Smart suit', noBelt: true,
    trim: k => {
      const d = shade(k.shirt, 0.72);
      k.wrap(0.5, 0.97, 0.012, k.cream, -0.42, 0.84);
      outfitStrip(k, 0, 0.93, 0, 0.5, 0.05, 0.02, k.pants);
      outfitButton(k, 0, 0.9, 0.022, k.pants, 0.026);
      k.wrap(0.02, 0.5, 0.024, k.shirt);
      k.wrap(0.48, 0.92, 0.02, k.shirt, 0.42, TAU - 0.84);
      for (const s of [-1, 1]) outfitStrip(k, s * 0.337, 0.43, s * 0.767, 0.91, 0.07, 0.0265, k.shirt);  // slants the opening to follow the lapels
      for (const s of [-1, 1]) { outfitStrip(k, s * 0.04, 0.46, s * 0.47, 0.94, 0.085, 0.032, d); outfitStrip(k, s * 0.42, 0.2, s * 0.85, 0.2, 0.035, 0.03, d); }
      for (const y of [0.24, 0.38]) outfitButton(k, 0, y, 0.03, k.gold);
      outfitStrip(k, 0.62, 0.66, 0.86, 0.68, 0.035, 0.03, k.cream);
    } },
  { id: 'coat', name: 'Long coat', top: 'cream',  sleeveCol: 'shirt', stride: 0.6,
    trim: k => {
      const d = shade(k.shirt, 0.75);
      k.wrap(0.24, 0.92, 0.035, k.shirt, 0.3, TAU - 0.6);
      outfitTails(k, 0.42, 0.315, k.shirt, 0.3);
      k.wrap(0.86, 0.99, 0.055, d, 0.5, TAU - 1);
      for (const s of [-1, 1]) { outfitStrip(k, s * 0.34, 0.5, s * 0.6, 0.92, 0.1, 0.045, d); for (const y of [0.32, 0.48]) outfitButton(k, s * 0.42, y, 0.045, k.gold); }
      k.wrap(0.22, 0.29, 0.046, k.leather, 0.3, TAU - 0.6);
    },
    arm: k => k.tube(k.B.arm * 1.06, k.B.arm * 1.1, 0.03, shade(k.shirt, 0.75), k.elbow, -0.17) },
  { id: 'puffer', name: 'Puffer jacket', noBelt: true, shoe: TRAINER,
    trim: k => {
      const pts = [];
      for (let i = 0; i <= 32; i++) { const y = 0.06 + i / 32 * 0.88; pts.push([k.girth(y) + 0.022 + Math.abs(Math.sin(i / 32 * Math.PI * 4)) * 0.045, y * k.B.torso]); }
      k.turn(pts, k.shirt);
      outfitStrip(k, 0, 0.1, 0, 0.92, 0.022, 0.078, k.cream);   // clear of the padding
      const m = k.put(new THREE.TorusGeometry(0.15, 0.05, 8, 18), k.pants, k.trunk, 0, 0.55, 0);
      m.rotation.x = Math.PI / 2;
    },
    arm: k => { for (const [p, y, r] of [[k.arm, -0.05, 1.42], [k.arm, -0.16, 1.38], [k.elbow, 0, 1.3], [k.elbow, -0.12, 1.2]]) k.ball(k.B.arm * r, k.shirt, p, 0, y, 0, 1, 0.82, 1); } },
  { id: 'poncho', name: 'Poncho',
    trim: k => {
      // out over the round tops of the arms, then down
      const fall = new THREE.SplineCurve([[0.13, 0.645], [0.24, 0.632], [0.32, 0.575], [0.375, 0.47], [0.415, 0.32], [0.445, 0.145]].map(p => new THREE.Vector2(...p)));
      const part = (a, b, col, out = 0) => { const p = [], n = Math.ceil((b - a) * 10); for (let i = 0; i <= n; i++) { const q = fall.getPoint(a + (b - a) * i / n); p.push([q.x + out, q.y + out * 0.5]); } k.turn(p.reverse(), col); };
      part(0, 1, k.shirt);
      part(0.5, 0.58, k.cream, 0.006); part(0.62, 0.74, k.pants, 0.006); part(0.78, 0.86, k.cream, 0.006);
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; k.ball(0.017, k.cream, k.trunk, Math.sin(a) * 0.445, 0.13, Math.cos(a) * 0.445 * k.B.deep, 0.7, 1.7, 0.7); }
    },
    // the cloth over each arm: hidden until you reach out, for reins or oars
    arm: k => { for (const [r0, y0, r1, y1, col] of [[0.086, -0.03, 0.094, -0.29, k.shirt], [0.096, -0.26, 0.1, -0.293, k.cream]]) k.put(new THREE.CylinderGeometry(r0, r1, y0 - y1, 12, 1, true), col, k.arm, 0, (y0 + y1) / 2, 0); } },
  { id: 'dress', name: 'Village dress', wear: 'dress', skirt: 'shirt' },
  { id: 'sundress', name: 'Sundress', top: 'skin', sleeve: 'none', legs: 'bare', skirt: 'shirt', shoe: 0xc98a50, noBelt: true,
    trim: k => {
      k.wrap(0.1, 0.76, 0.014, k.shirt);
      k.wrap(0.7, 0.77, 0.02, k.pants);
      for (const s of [-1, 1]) { outfitStrip(k, s * 0.5, 0.74, s * 0.75, 0.97, 0.035, 0.014, k.shirt); outfitStrip(k, Math.PI + s * 0.5, 0.74, Math.PI + s * 0.75, 0.97, 0.035, 0.014, k.shirt); }
      outfitSkirt(k, 0.33, 0.35, k.shirt, k.pants);
      k.wrap(0.27, 0.36, 0.026, k.pants);
      for (const [a, y] of [[0.4, 0.5], [-0.3, 0.58], [0.05, 0.44], [-0.6, 0.45], [0.7, 0.6]]) outfitButton(k, a, y, 0.014, k.cream, 0.018);
    } },
  { id: 'skirt', name: 'Blouse & skirt', sleeve: 'puff', legs: 'bare', skirt: 'pants', shoe: 0x3a2a26, noBelt: true,
    trim: k => {
      outfitSkirt(k, 0.36, 0.34, k.pants, shade(k.pants, 0.7));
      k.wrap(0.26, 0.34, 0.026, k.leather); outfitButton(k, 0, 0.3, 0.03, k.gold, 0.024);
      k.wrap(0.86, 0.95, 0.035, k.cream, 0.12, TAU - 0.24);
      for (const y of [0.44, 0.57, 0.7]) outfitButton(k, 0, y, 0.004, k.cream);
    } },
  { id: 'gown', name: 'Ball gown', sleeve: 'puff', legs: 'bare', skirt: 'shirt', noBelt: true, stride: 0.5,
    trim: k => {
      outfitSkirt(k, 0.6, 0.5, k.shirt, k.gold);
      k.turn([[0.496, -0.36], [0.464, -0.24], [0.41, -0.12], [0.335, 0], [k.girth(0.25) + 0.05, 0.1]], k.pants, 0.5, TAU - 1, k.hang);   // overskirt, open at the front
      k.wrap(0.28, 0.39, 0.034, k.pants);
      k.ball(0.06, k.pants, k.trunk, -0.06, 0.2, -0.24, 1.2, 0.8, 0.6); k.ball(0.06, k.pants, k.trunk, 0.06, 0.2, -0.24, 1.2, 0.8, 0.6);
      k.wrap(0.8, 0.86, 0.016, k.gold);
      for (let i = -3; i <= 3; i++) outfitButton(k, i * 0.24, 0.93, 0.022, k.cream, 0.02);
    } },
  { id: 'kit', name: 'Football kit', sleeve: 'short', legs: 'shorts', socks: true, shoe: 0x26262a, noBelt: true,
    trim: k => {
      k.wrap(0.13, 0.22, 0.016, k.shirt);
      k.wrap(0.92, 1, 0.022, k.cream);
      outfitStrip(k, 0.75, 0.86, -0.75, 0.3, 0.1, 0.01, k.cream);
      const b = Math.PI;                                   // number 7 on the back
      outfitStrip(k, b - 0.35, 0.74, b + 0.35, 0.74, 0.045, 0.01, k.cream); outfitStrip(k, b + 0.33, 0.74, b - 0.08, 0.34, 0.045, 0.011, k.cream);
    },
    arm: k => k.tube(k.B.arm * 1.33, k.B.arm * 1.34, 0.012, k.cream, k.arm, -0.12) },
  { id: 'karate', name: 'Karate suit', shoe: 0xd8b890, noBelt: true,
    trim: k => {
      const d = shade(k.shirt, 0.78);
      k.wrap(-0.06, 0.3, 0.024, k.shirt);
      k.turn([[k.girth(0) + 0.075, -0.13], [k.girth(0.2) + 0.024, 0.12]], k.shirt, undefined, undefined, k.hang);
      outfitStrip(k, -0.75, 0.95, 0.4, 0.34, 0.075, 0.014, d); outfitStrip(k, 0.75, 0.95, -0.4, 0.34, 0.075, 0.02, d);
      k.wrap(0.24, 0.34, 0.036, k.pants);
      k.ball(0.035, k.pants, k.trunk, 0, 0.29 * k.B.torso, 0.245);
      for (const s of [-1, 1]) outfitStrip(k, s * 0.04, 0.28, s * 0.22, 0.02, 0.045, 0.05, k.pants);
    } },
  { id: 'pyjamas', name: 'Pyjamas', shoe: 0xe8a0a8, noBelt: true,
    trim: k => {
      k.wrap(0.05, 0.3, 0.018, k.shirt); k.wrap(0.04, 0.09, 0.026, k.cream);
      for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) outfitButton(k, (i + (r % 2) / 2) / 9 * TAU, 0.17 + r * 0.155, r ? 0.002 : 0.02, k.cream, 0.017);
      for (const s of [-1, 1]) outfitStrip(k, s * 0.08, 0.72, s * 0.55, 0.95, 0.07, 0.022, k.cream);
      for (const y of [0.25, 0.42, 0.59]) outfitButton(k, 0, y, 0.014, k.pants, 0.018);
    },
    arm: k => k.tube(k.B.arm * 0.98, k.B.arm * 1.0, 0.02, k.cream, k.elbow, -0.2) },
  { id: 'cape', name: 'Hero cape', stride: 0.75,
    trim: k => {
      // in two lengths: the top half stays on when you sit or ride, the rest would go through the seat
      k.turn([[0.39, -0.5], [0.347, -0.25], [0.307, 0], [0.293, 0.1]], k.pants, Math.PI - 1.15, 2.3, k.hang);
      k.turn([[0.293, 0.1], [0.275, 0.25], [0.248, 0.46], [0.19, 0.565], [0.14, 0.61]], k.pants, Math.PI - 1.15, 2.3);
      for (const s of [-1, 1]) { k.ball(0.04, k.gold, k.trunk, s * 0.15, 0.525, 0.125); outfitStrip(k, s * 0.8, 0.9, s * 1.6, 0.93, 0.06, 0.045, k.pants); }
      const g = k.girth(0.64) + 0.012;                    // a star on the chest
      const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.036 : 0.086, a = i * Math.PI / 5; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
      k.put(indexed(new THREE.ExtrudeGeometry(star, { depth: 0.024, bevelEnabled: false })), k.gold, k.trunk, 0, 0.62 * k.B.torso, g * k.B.deep - 0.012);
    } },
];
// weldBody wants every shape to have an index
function indexed(g) {
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  return g;
}
