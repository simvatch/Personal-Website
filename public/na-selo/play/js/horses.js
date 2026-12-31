// horses.js — The horses' bodies, coats and tack, and how they move
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// Storybook horses to go with the storybook villagers. Every part is a smooth
// tube through a few rings, welded together with the colours painted on the
// corners, so one material does the lot. A coat is modelled once and shared by
// every horse that wears it.
//
// What the rest of the game relies on: the nose points down +x, feet are at y 0,
// and the saddle suits a rider at SADDLE_Y, a tenth of a metre back.

// By the colours in HORSE_COLOURS: body, mane, points (lower legs and muzzle), markings
const HORSE_COATS = {
  0x8a4a24: { body: 0x9c5022, mane: 0x7a3714, points: 0x7a3a18, blaze: 1, socks: 2 },              // chestnut
  0x6b3a1c: { body: 0x7e421c, mane: 0x1d1714, points: 0x1f1815, blaze: 0.6 },                      // bay
  0x2a2420: { body: 0x2c2624, mane: 0x12100f, points: 0x171413, blaze: 0.8, socks: 1 },            // black
  0x9a9a96: { body: 0xa2a4a4, mane: 0x50525a, points: 0x55565c, dapple: 1 },                       // grey
  0xd9b06a: { body: 0xd9a653, mane: 0xf6ead0, points: 0xb98a48, blaze: 1, socks: 4 },              // palomino
  0xa87c6a: { body: 0xa87c6a, mane: 0x4a2c22, points: 0x4e3026, fleck: 1 },                        // roan
  0xc0a068: { body: 0xc4a065, mane: 0x2c2119, points: 0x3a2b1f, stripe: 1 },                       // dun
  0xeceae2: { body: 0xeceae2, mane: 0xfaf8f2, points: 0xc9bdb2 },                                  // white
  0x4a4038: { body: 0x2f2825, mane: 0x1b1715, points: 0xeae5da, patch: 1, blaze: 1, socks: 4 },    // piebald
  0xc07a5c: { body: 0xc07a5c, mane: 0xe9c9a4, points: 0x9a5a42, fleck: 0.7, socks: 2 },            // strawberry
};

const horseHerd = new Set();     // every horse there is to animate

// The tools the animals are modelled with, for the horses here and the wolves in wolves.js
const beastKit = (() => {
  const { sin, cos, PI, min, max } = Math;
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
  const bell = (x, m, s) => Math.exp(-(((x - m) / s) ** 2));
  const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // only the far side casts the shadow, or the near side comes out in stripes of its own
  const hide = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, shadowSide: THREE.BackSide });

  const Z = V(0, 0, 1);

  class Tube {
    constructor(rings, side = Z, shape) {
      this.rings = rings; this.side = side; this.shape = shape;
      this.path = new THREE.CatmullRomCurve3(rings.map(r => V(r[0], r[1], r[2])), false, 'centripetal');
    }
    frame(u) {
      const R = this.rings, n = R.length - 1, f = min(n - 1e-6, max(0, u * n)), i = Math.floor(f), t = f - i;
      const k = j => {
        const p = o => R[min(n, max(0, i + o))][j], a = p(-1), b = p(0), c = p(1), d = p(2);
        return max(0.0005, 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3));
      };
      const T = this.path.getTangent(u), S = this.side.clone().addScaledVector(T, -this.side.dot(T)).normalize();
      return { c: this.path.getPoint(u), T, S, N: S.clone().cross(T), a: k(3), b: k(4) };
    }
    // a point on the skin: v runs once round from the top, out lifts it off
    at(u, v, out = 0, F = this.frame(u)) {
      const w = v * PI * 2, e = this.shape ? this.shape(u, w) : [1, 1];
      return F.c.clone().addScaledVector(F.N, cos(w) * (F.a * e[1] + out)).addScaledVector(F.S, sin(w) * (F.b * e[0] + out));
    }
    // paint is a colour, or (point, u, v, along, across) => colour
    build(nu, nv, paint, { u0 = 0, u1 = 1, v0 = 0, v1 = 1, out = 0 } = {}) {
      const row = v1 - v0 === 1 ? nv : nv + 1, P = [], K = [], I = [];
      for (let i = 0; i <= nu; i++) {
        const u = u0 + (u1 - u0) * i / nu, F = this.frame(u);
        for (let j = 0; j < row; j++) {
          const v = v0 + (v1 - v0) * j / nv, p = this.at(u, v, typeof out === 'function' ? out(i / nu, j / nv) : out, F);
          const c = typeof paint === 'function' ? paint(p, u, v, i / nu, j / nv) : paint;
          P.push(p.x, p.y, p.z);
          K.push(c.r, c.g, c.b);
        }
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = i * row + j, b = i * row + (j + 1) % row;
        I.push(a, b, a + row, b, b + row, a + row);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      return g;
    }
  }
  function weld(list) {
    const out = { position: [], normal: [], color: [] }, I = [];
    let n = 0;
    for (const g of list) {
      for (const k in out) for (const x of g.attributes[k].array) out[k].push(x);
      for (const i of g.index.array) I.push(i + n);
      n += g.attributes.position.count;
    }
    const g = new THREE.BufferGeometry();
    for (const k in out) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], 3));
    g.setIndex(I);
    return g;
  }
  function dye(g, col, at, scale = V(1, 1, 1), turn = [0, 0, 0]) {
    const c = C(col), n = g.attributes.position.count, k = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(k, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(k, 3));
    return g.applyMatrix4(new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), scale));
  }
  const ball = (at, col, x, y, z, turn) => dye(new THREE.SphereGeometry(1, 9, 7), col, at, V(x, y, z), turn);
  const thong = (pts, a, b, n, col) => new Tube(pts.map(p => [p.x, p.y, p.z, a, b])).build(n, 4, col);

  return { V, C, Z, bell, smooth, hide, Tube, weld, dye, ball, thong };
})();

const makeHorseMesh = (() => {
  const { sin, cos, PI, abs, min, max } = Math;
  const { V, C, Z, bell, smooth, hide, Tube, weld, dye, ball, thong } = beastKit;
  const noise = (x, y, z) => sin(x * 3.1 + 1.7) * cos(y * 3.7 - 0.6) + 0.55 * sin(z * 4.3 + x * 2.2) + 0.4 * cos(y * 6.1 + z * 3.3 + x * 4.7);

  // rings are [x, y, z, half height, half width], tail end first
  const TRUNK = [[-1.02, 1.50, 0, 0.001, 0.001], [-0.99, 1.49, 0, 0.22, 0.20], [-0.87, 1.47, 0, 0.36, 0.33], [-0.63, 1.45, 0, 0.44, 0.42],
    [-0.32, 1.41, 0, 0.44, 0.435], [0.02, 1.38, 0, 0.44, 0.44], [0.33, 1.40, 0, 0.46, 0.42], [0.58, 1.49, 0, 0.46, 0.375],
    [0.77, 1.65, 0, 0.40, 0.30], [0.91, 1.84, 0, 0.325, 0.225], [1.03, 2.03, 0, 0.265, 0.18], [1.14, 2.21, 0, 0.22, 0.155],
    [1.24, 2.35, 0, 0.175, 0.14], [1.30, 2.43, 0, 0.02, 0.02]];
  // the head is modelled round (1.36, 2.38), then moved onto the neck
  const SKULL = [[1.25, 2.47, 0, 0.02, 0.02], [1.28, 2.45, 0, 0.15, 0.13], [1.38, 2.385, 0, 0.215, 0.185], [1.50, 2.285, 0, 0.21, 0.185],
    [1.61, 2.185, 0, 0.17, 0.152], [1.71, 2.095, 0, 0.148, 0.135], [1.80, 2.015, 0, 0.148, 0.14], [1.87, 1.955, 0, 0.115, 0.115], [1.905, 1.925, 0, 0.02, 0.02]];
  const HEAD_FROM = [1.36, 2.38], HEAD_AT = [1.21, 2.35], HEAD_SIZE = 1.2;
  const LEG = 0.92, LEG_FAT = 1.13, DROP = 1.39 * (LEG - 1);   // legs a touch shorter and rounder than life

  // Model one coat: a geometry for each moving part, and one of the whole horse
  function model(coat) {
    const body = C(coat.body), points = C(coat.points), white = C(0xf4efe4), dark = C(0x1b1512);
    const leather = C(0x7a3f1d), strap = C(0x3f2414), gold = C(0xd9a03c), cloth = C(0x8e2f2a);
    const parts = [], reins = [];
    const part = (parent, x, y, z, list) => parts.push({ parent, at: V(x, y, z), geo: weld(list) }) - 1;

    // the coat at a point: softly darker underneath, then the markings
    const coatAt = p => {
      const c = body.clone();
      if (coat.patch && noise(p.x * 1.15 + 0.5, p.y * 1.1, p.z * 0.9) > 0.28) c.copy(white);
      if (coat.dapple) c.lerp(white, 0.5 * smooth(0.25, 0.8, sin(p.x * 17 + sin(p.y * 9)) * sin(p.y * 17 + sin(p.x * 8 + p.z * 5))) * smooth(1, 1.3, p.y) * smooth(1.25, 0.5, p.x));
      if (coat.fleck) c.lerp(white, coat.fleck * 0.3 * smooth(-0.3, 0.9, sin(p.x * 41 + p.z * 13) * cos(p.y * 37 + p.z * 17)));
      if (coat.stripe && abs(p.z) < 0.05 && p.x < 0.6) c.lerp(points, 0.8);
      return c.multiplyScalar(0.74 + 0.34 * smooth(0.9, 1.75, p.y));
    };

    // ---- barrel, chest and neck in one skin ----
    const trunk = new Tube(TRUNK, Z, (u, w) => {
      const up = max(0, cos(w)), flank = abs(sin(w)), n = u * 13, croup = bell(n, 3, 1.3);
      return [(1 - 0.2 * up * smooth(5, 8, n)) * (1 + 0.09 * croup * flank + 0.1 * bell(n, 7.1, 1) * flank), 1 + 0.02 * croup];
    });
    const skin = [trunk.build(36, 20, coatAt)];

    // ---- mane: overlapping locks, most of them falling to one side ----
    const lock = (a, b, c, w, thick, tint, side) => {
      const q = new THREE.QuadraticBezierCurve3(a, b, c), base = C(coat.mane);
      const R = [0.7, 1, 0.95, 0.65, 0.06].map((k, i) => { const p = q.getPoint(i / 4); return [p.x, p.y, p.z, thick * k, w * k]; });
      return new Tube(R, side).build(5, 5, (p, u) => base.clone().multiplyScalar(tint * (0.8 + 0.4 * sin(u * PI))));
    };
    for (let i = 0; i < 11; i++) {
      const t = i / 10, u = (7.7 + 4.5 * t) / 13, F = trunk.frame(u), a = trunk.at(u, 0, -0.01, F);
      const j = sin(i * 7.3) * 0.5 + 0.5, len = (0.36 + 0.1 * j) * (1 - 0.25 * t), z = F.b + 0.05;
      skin.push(lock(a, a.clone().add(V(-0.03, 0.05, z * 1.15)), a.clone().add(V(-0.06 - 0.05 * j, -len, z + 0.035)), 0.116, 0.045, 0.85 + 0.3 * j, F.T));
      skin.push(lock(a.clone().addScaledVector(F.T, 0.03), a.clone().add(V(-0.04, 0.09, -0.015)), a.clone().add(V(-0.1, -0.05, -0.07)), 0.077, 0.03, 0.9 + 0.2 * j, F.T));
    }

    // ---- tack: cloth, saddle flaps, girth, seat and stirrups ----
    const uAt = x => { let lo = 0, hi = 0.62; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (trunk.path.getPoint(m).x < x) lo = m; else hi = m; } return lo; };
    const puff = h => (i, j) => h * min(1, 6 * min(i, 1 - i, j, 1 - j) + 0.25);
    skin.push(trunk.build(12, 20, (p, u, v, i, j) => (min(i, 1 - i) < 0.1 || min(j, 1 - j) < 0.06 ? gold : cloth).clone().multiplyScalar(0.75 + 0.25 * smooth(1.1, 1.6, p.y)),
      { u0: uAt(-0.44), u1: uAt(0.36), v0: -0.265, v1: 0.265, out: puff(0.034) }));
    skin.push(trunk.build(8, 18, p => leather.clone().multiplyScalar(0.75 + 0.3 * smooth(1.2, 1.8, p.y)), { u0: uAt(-0.2), u1: uAt(0.26), v0: -0.225, v1: 0.225, out: puff(0.058) }));
    skin.push(trunk.build(1, 20, strap, { u0: uAt(0), u1: uAt(0.1), out: 0.018 }));
    const lift = trunk.at(uAt(-0.1), 0).y - 1.775;
    const seat = new Tube([[-0.4, 1.99, 0, 0.001, 0.001], [-0.385, 1.97, 0, 0.06, 0.17], [-0.32, 1.90, 0, 0.09, 0.22], [-0.18, 1.84, 0, 0.08, 0.215],
      [0, 1.83, 0, 0.075, 0.17], [0.13, 1.87, 0, 0.08, 0.13], [0.2, 1.93, 0, 0.075, 0.09], [0.23, 1.99, 0, 0.01, 0.02]]);
    skin.push(seat.build(16, 12, p => leather.clone().multiplyScalar(0.95 + 0.5 * smooth(1.86, 2.05, p.y))).translate(0, lift, 0));
    for (const s of [-1, 1]) {
      skin.push(thong([trunk.at(uAt(0.06), s * 0.2, 0.065), V(0.08, 1.03, s * 0.54)], 0.022, 0.008, 1, strap));
      skin.push(dye(new THREE.TorusGeometry(0.075, 0.012, 4, 10), 0xc9ccd0, V(0.08, 0.96, s * 0.54), V(0.85, 1, 1), [0, PI / 2, 0]));
    }

    // ---- head, on a pivot of its own so it can nod ----
    const skull = new Tube(SKULL, Z, (u, w) => [1 - 0.16 * max(0, -cos(w)), 1]);
    const onNeck = new THREE.Matrix4().makeScale(HEAD_SIZE, HEAD_SIZE, HEAD_SIZE).multiply(new THREE.Matrix4().makeTranslation(-HEAD_FROM[0], -HEAD_FROM[1], 0));
    const muzzle = points.clone().lerp(C(0xd9a79a), coat.blaze ? 0.35 : 0.1);
    const head = [skull.build(22, 20, (p, u, v) => {
      const c = coat.patch ? body.clone() : coatAt(p), a = min(v, 1 - v);
      c.lerp(muzzle, smooth(0.68, 0.84, u));
      if (coat.blaze) c.lerp(white, smooth(0.075 * coat.blaze + 0.02, 0.05 * coat.blaze, a + 0.02 * sin(u * 14)) * smooth(0.2, 0.3, u) * smooth(0.98, 0.86, u));
      return c.multiplyScalar(1 - 0.22 * smooth(0.3, 0.5, a));
    })];
    for (const s of [-1, 1]) {
      const n = V(0.2, 0.25, s).normalize(), eye = (y, out) => skull.at(0.4, s * 0.155, -0.012).add(V(0, y, 0)).addScaledVector(n, out);
      head.push(ball(eye(0, 0.008), 0x1e1612, 0.05, 0.072, 0.03));                     // dark, brown low down, one bright spark
      head.push(ball(eye(-0.025, 0.027), 0x5a3418, 0.032, 0.034, 0.013));
      head.push(ball(eye(0.028, 0.034).add(V(0.014, 0, 0)), 0xffffff, 0.017, 0.019, 0.009));
      head.push(ball(skull.at(0.865, s * 0.17, -0.008), dark, 0.03, 0.02, 0.016, [0, s * 0.3, -0.7]));     // nostril
      const m0 = skull.at(0.8, s * 0.36, 0.002), m1 = skull.at(0.94, s * 0.37, 0.002);                     // mouth
      head.push(thong([m0, m0.clone().lerp(m1, 0.5).add(V(0, 0, s * 0.003)), m1], 0.006, 0.007, 4, dark));
      const E = V(1.335, 2.545, s * 0.1);                                                                  // ear, with a dark hollow
      head.push(new Tube([[E.x, E.y - 0.03, E.z, 0.03, 0.035], [E.x + 0.005, E.y + 0.05, E.z + s * 0.015, 0.04, 0.05], [E.x + 0.02, E.y + 0.13, E.z + s * 0.02, 0.03, 0.038],
        [E.x + 0.045, E.y + 0.215, E.z + s * 0.01, 0.004, 0.005]]).build(8, 8, body));
      head.push(ball(V(E.x + 0.04, E.y + 0.085, E.z + s * 0.017), body.clone().multiplyScalar(0.4), 0.014, 0.07, 0.026, [0, 0, -0.2]));
      // bridle, down the cheek to the bit ring
      const a = skull.at(0.24, s * 0.25, 0.01), b = skull.at(0.645, s * 0.25, 0.01), bit = skull.at(0.79, s * 0.36, 0.012);
      head.push(thong([a, V((a.x + b.x) / 2, (a.y + b.y) / 2, s * 0.184), b, bit], 0.013, 0.006, 8, strap));
      head.push(dye(new THREE.TorusGeometry(0.034, 0.008, 4, 10), gold, bit));
      // reins, from the bit to the front of the saddle
      const rein = skull.at(0.79, s * 0.36, 0.016).applyMatrix4(onNeck).add(V(...HEAD_AT));
      const guide = trunk.at(8.4 / 13, s * 0.27, 0.06);
      const line = new Tube([rein, guide, trunk.at(6.9 / 13, s * 0.13, 0.05), V(0.24, 2 + lift, 0)].map(p => [p.x, p.y, p.z, 0.009, 0.009]));
      skin.push(line.build(9, 4, strap, { u0: 1 / 3 }));
      reins.push({ at: guide, bit: rein, geo: line.build(5, 4, strap, { u1: 1 / 3 }).translate(-guide.x, -guide.y, -guide.z) });   // this end follows the head
    }
    for (let i = 0; i < 5; i++) {                                                      // forelock
      const z = (i - 2) * 0.03;
      head.push(lock(V(1.32, 2.56, z * 0.7), V(1.45, 2.63, z), V(1.53 + 0.03 * sin(i * 5), 2.42 + 0.02 * cos(i * 4), z * 1.7), 0.034, 0.02, 0.9 + 0.08 * i, V(1, 0, 0)));
    }
    for (const [u, w] of [[0.63, 0.035], [0.215, 0.03]]) head.push(skull.build(1, 20, strap, { u0: u, u1: u + w, out: 0.014 }));

    part(-1, 0, 0, 0, skin);
    part(0, HEAD_AT[0], HEAD_AT[1], 0, head.map(g => g.applyMatrix4(onNeck)));

    // ---- tail ----
    const hair = [ball(V(0.03, 0, 0), coat.mane, 0.115, 0.108, 0.105)];      // the dock: hides the open ends when the tail lifts
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * PI * 2, r = i % 2 ? 0.055 : 0.03, j = sin(i * 9.1), y = cos(a) * r, z = sin(a) * r;
      const q = new THREE.CubicBezierCurve3(V(0.04, y * 0.5, z * 0.5), V(-0.24, 0.1 + y, z * 1.4), V(-0.3 + y, -0.45, z * 2.4), V(-0.17 + y * 1.4, -1.02 + 0.1 * j, z * 1.5));
      const R = [0.045, 0.055, 0.065, 0.06, 0.04, 0.004].map((k, n) => { const p = q.getPoint(n / 5); return [p.x, p.y, p.z, k, k * 0.92]; });
      hair.push(new Tube(R).build(9, 5, (p, u) => C(coat.mane).multiplyScalar(0.8 + 0.22 * j + 0.25 * u)));
    }
    part(0, TRUNK[1][0] + 0.01, 1.62, 0, hair);

    // ---- legs: near and far fore, then near and far hind, each with a knee ----
    [[1, 1], [1, -1], [0, 1], [0, -1]].forEach(([fore, s], n) => {
      const sock = n >= 4 - (coat.socks || 0), z = s * 0.23, top = fore ? 1.36 : 1.42, ky = (top + DROP) / top;
      const kneeX = fore ? 0.04 : -0.16, kneeY = fore ? 0.66 : 0.70, stretch = g => g.scale(LEG_FAT, ky, LEG_FAT);
      const legCol = (y, q) => {                         // q: the same point on the body, so the coats meet
        const c = coat.patch ? (y > 0.8 ? coatAt(V(fore ? 0.6 : -0.72, y, z)) : white.clone())
          : coatAt(q).lerp(points, smooth(0.86, 0.55, y));
        return sock ? c.lerp(white, smooth(0.47, 0.41, y)) : c;
      };
      const upper = fore
        ? [[0, 0.16, 0, 0.05, 0.03], [0, 0.06, 0, 0.2, 0.13], [0, -0.14, 0, 0.175, 0.135], [0.02, -0.34, 0, 0.115, 0.095], [0.035, -0.54, 0, 0.08, 0.07], [0.04, -0.68, 0, 0.083, 0.073], [0.04, -0.76, 0, 0.02, 0.02]]
        : [[0.02, 0.2, 0, 0.05, 0.03], [0.02, 0.08, 0, 0.29, 0.155], [0.02, -0.14, 0, 0.26, 0.16], [-0.02, -0.33, 0, 0.17, 0.12], [-0.1, -0.53, 0, 0.1, 0.075], [-0.155, -0.69, 0, 0.088, 0.068], [-0.16, -0.78, 0, 0.02, 0.02]];
      const lower = fore
        ? [[0, 0.07, 0, 0.02, 0.02], [0.003, 0.03, 0, 0.08, 0.07], [0, -0.07, 0, 0.062, 0.054], [0, -0.24, 0, 0.05, 0.043], [0, -0.42, 0, 0.055, 0.048], [0.008, -0.475, 0, 0.066, 0.056], [0.05, -0.55, 0, 0.052, 0.048], [0.075, -0.6, 0, 0.02, 0.02]]
        : [[-0.01, 0.08, 0, 0.02, 0.02], [-0.01, 0.04, 0, 0.085, 0.066], [0, -0.08, 0, 0.066, 0.056], [0.01, -0.26, 0, 0.053, 0.046], [0.015, -0.45, 0, 0.058, 0.05], [0.022, -0.51, 0, 0.068, 0.058], [0.065, -0.59, 0, 0.054, 0.05], [0.09, -0.64, 0, 0.02, 0.02]];
      const hip = part(0, fore ? 0.54 : -0.65, top, z, [stretch(new Tube(upper).build(12, 10, p => legCol(p.y + top, V((fore ? 0.54 : -0.65) + p.x * LEG_FAT, top + p.y * ky, z + p.z * LEG_FAT))))]);
      const hx = fore ? 0.085 : 0.1, floor = -kneeY, horn = C(sock ? 0xb8a184 : 0x2f2621), low = [new Tube(lower).build(14, 9, p => legCol(p.y + kneeY, V((fore ? 0.54 : -0.65) + (kneeX + p.x) * LEG_FAT, top + (kneeY - top + p.y) * ky, z + p.z * LEG_FAT)))];
      low.push(new Tube([[hx - 0.025, floor + 0.125, 0, 0.012, 0.01], [hx - 0.02, floor + 0.115, 0, 0.062, 0.058], [hx, floor + 0.05, 0, 0.08, 0.072], [hx + 0.012, floor + 0.006, 0, 0.092, 0.082], [hx + 0.012, floor, 0, 0.01, 0.01]])
        .build(8, 10, (p, u) => horn.clone().multiplyScalar(0.8 + 0.5 * u)));
      const tuft = (sock ? white : points).clone().multiplyScalar(0.85), d = fore ? 0 : 0.03;
      for (let i = -1; i <= 1; i++) low.push(new Tube([[-0.03, -0.42 - d, i * 0.02, 0.016, 0.016], [-0.075, -0.5 - d, i * 0.03, 0.02, 0.018], [-0.075, -0.59, i * 0.026, 0.003, 0.003]]).build(4, 4, tuft));
      part(hip, kneeX * LEG_FAT, (kneeY - top) * ky, 0, low.map(stretch));
    });

    for (const n of reins) part(0, n.at.x, n.at.y, n.at.z, [n.geo]);

    // the whole horse standing still, for when it is too far off to see it breathe
    const spot = parts.map(() => V(0, 0, 0));
    parts.forEach((p, i) => spot[i].copy(p.at).add(p.parent < 0 ? V(0, DROP, 0) : spot[p.parent]));
    return { parts, reins, whole: weld(parts.map((p, i) => p.geo.clone().translate(spot[i].x, spot[i].y, spot[i].z))) };
  }

  const models = new Map();
  return colour => {
    if (!models.has(colour)) models.set(colour, model(HORSE_COATS[colour] || { body: colour, mane: 0x2a221c, points: 0x2a221c }));
    const { parts, reins, whole } = models.get(colour), g = new THREE.Group();
    const mesh = geo => { const m = new THREE.Mesh(geo, hide); m.castShadow = m.receiveShadow = true; return m; };
    const joint = parts.map(p => { const m = mesh(p.geo); m.position.copy(p.at); return m; });
    parts.forEach((p, i) => (p.parent < 0 ? g : joint[p.parent]).add(joint[i]));
    const still = mesh(whole), [root, head, tail, ...l] = joint;
    root.position.y = DROP;
    still.visible = false;
    g.add(still);
    const bits = reins.map((n, i) => {                      // from the head's pivot to the bit, and from the neck to the bit
      const rest = n.bit.clone().sub(n.at);
      return { mesh: l[8 + i], bit: n.bit.clone().sub(head.position), len: rest.length(), rest: rest.normalize() };
    });
    g.userData.horse = { root, still, head, tail, legs: [0, 2, 4, 6].map(i => ({ hip: l[i], knee: l[i + 1], y: l[i].position.y })), bits, y: DROP,
                         bob: 0, rider: null, seat: null, ground: 0, tilt: 0, jump: 0, laid: false, x: null, z: 0, yaw: 0, speed: 0, step: Math.random() * 6, air: 0, t: Math.random() * 500 };
    horseHerd.add(g);
    return g;
  };
})();

// Every horse is moved by something different: my own keys, another player, an
// AI jockey, a match being watched. So the legs simply follow however far the
// horse has actually gone since the last frame.
// A horse goes at (x, z), so high above whatever ground there is. How the ground
// lies is looked up below, and eased, so a kerb is one quick smooth step.
function placeHorse(g, x, jump, z, yaw) {
  const h = g.userData.horse;
  h.jump = jump;
  g.position.set(x, h.ground + jump, z);
  g.rotation.y = yaw - Math.PI / 2;               // the model's nose is +x, travel is +z
}
const FORE = 0.6, HIND = 0.7;                     // how far the feet are from the middle
function layHorse(g, h, moved, dt) {
  if (!moved && h.laid) return;
  const s = Math.sin(g.rotation.y + Math.PI / 2), c = Math.cos(g.rotation.y + Math.PI / 2), p = g.position;
  const a = groundHeightAt(p.x + s * FORE, p.z + c * FORE, 0), b = groundHeightAt(p.x - s * HIND, p.z - c * HIND, 0);
  const lie = (a * HIND + b * FORE) / (FORE + HIND), tilt = Math.atan2(a - b, FORE + HIND);
  const k = h.x === null || moved > 2 ? 1 : Math.min(1, dt * 14);
  h.ground += (lie - h.ground) * k;
  h.tilt += (tilt - h.tilt) * k;
  h.laid = Math.abs(lie - h.ground) + Math.abs(tilt - h.tilt) < 0.001;
  p.y = h.ground + h.jump;
  g.rotation.z = h.tilt;
}
// What a horse does with itself while it stands: breathes, shifts its weight, rests
// a hind leg, looks about, drops its head, shakes it, paws the ground, swishes at
// flies. It is all worked out from the horse's own clock, so there is nothing to
// keep, and each horse is at a different point in it. calm fades the lot out as
// the horse moves off.
const horsePose = { yaw: 0, nod: 0, lean: 0, breath: 0, swish: 0, hip: [0, 0, 0, 0], knee: [0, 0, 0, 0], lift: [0, 0, 0, 0] };
function horseIdle(t, calm) {
  const { sin, floor, abs, PI } = Math, { smooth } = beastKit, o = horsePose;
  const luck = n => { const r = abs(sin(n * 12.9898 + 4.1) * 43758.5453); return r - floor(r); };
  const hold = (x, edge) => smooth(0, edge, x) * smooth(1, 1 - edge, x);     // eases in, stays, eases out
  o.hip.fill(0); o.knee.fill(0); o.lift.fill(0);
  o.breath = calm * 0.014 * sin(t * 1.5);
  o.nod = 0.03 * sin(t * 0.9);
  o.yaw = 0.05 * sin(t * 0.37);

  // one thing at a time, nine seconds each
  const n = floor(t / 9), x = t / 9 - n, act = luck(n), side = luck(n + 0.5) < 0.5 ? -1 : 1;
  if (act < 0.34) {                                         // a look to one side
    o.yaw += side * 0.36 * hold(x, 0.16);
    o.nod += 0.05 * hold(x, 0.16);
  } else if (act < 0.58) o.nod -= 0.26 * hold(x, 0.25);     // head down, half asleep
  else if (act < 0.72) {                                    // a shake of the head
    const k = hold(Math.min(1, x * 4.5), 0.3);
    o.yaw += 0.17 * k * sin(t * 15);
    o.nod -= 0.1 * k;
  } else if (act < 0.86) {                                  // paws the ground, three times
    const k = hold(Math.min(1, x * 2.6), 0.2), i = side < 0 ? 0 : 1, s = sin(x * 2.6 * PI * 6);
    o.hip[i] = calm * k * (0.3 + 0.2 * s);
    o.knee[i] = -calm * k * (0.75 - 0.3 * s);
    o.nod -= 0.08 * k;
  }

  // the weight goes from side to side, and the hind leg it has left rests on its toe
  const m = floor(t / 21), y = t / 21 - m, off = m & 1, rest = hold(y, 0.07);
  o.lean = calm * 0.016 * rest * (off ? 1 : -1);
  if (luck(m + 0.25) < 0.75) {
    const k = calm * rest;
    o.hip[2 + off] = k * 0.24; o.knee[2 + off] = -k * 0.52;
    o.lift[2 + off] = 0.045 * k * (2 - k);                  // or the tipped hoof goes into the ground
  }

  const f = floor(t / 4), z = t / 4 - f;                    // a swish or two at the flies
  o.swish = calm * (0.08 * sin(t * 1.4) + (luck(f + 0.75) < 0.55 ? 0.42 * hold(Math.min(1, z * 1.8), 0.25) * sin(z * 1.8 * PI * 4) : 0));
  o.nod *= calm; o.yaw *= calm;
  return o;
}
const reinTo = new THREE.Vector3();
const HORSE_WALK = [Math.PI / 2, Math.PI * 1.5, 0, Math.PI], HORSE_RUN = [0, 0.7, Math.PI, Math.PI + 0.7];
function updateHorseMeshes(dt) {
  if (!(dt > 0)) return;
  const { sin, cos, min, max, hypot } = Math, ease = min(1, dt * 8);
  const nearby = [26, 18, 9, 5][GFX.level];                  // metres within which a standing horse fidgets
  for (const g of horseHerd) {
    if (!g.parent) { horseHerd.delete(g); continue; }        // taken off the field for good
    const h = g.userData.horse, p = g.position;
    const dx = h.x === null ? 0 : p.x - h.x, dz = h.x === null ? 0 : p.z - h.z;
    let v = (dx * cos(g.rotation.y) - dz * sin(g.rotation.y)) / dt;   // forwards is +x in the model
    const moved = h.x === null ? 9 : hypot(dx, dz) + Math.abs(g.rotation.y - h.yaw);
    if (hypot(dx, dz) > 2) v = 0;                                     // put somewhere else, not ridden there
    layHorse(g, h, moved, dt);
    h.x = p.x; h.z = p.z; h.yaw = g.rotation.y;
    if (horse && horse.mesh === g) pos.y = RIDE_EYE + p.y;            // my own eyes go up and down with it
    const seat = h.seat;                                              // another player, given anew each frame by mpUpdate
    if (seat) { seat.position.y = p.y + SADDLE_Y + h.bob; h.seat = null; }
    h.speed += (v - h.speed) * ease;
    h.air += ((h.jump > 0.05 ? 1 : 0) - h.air) * min(1, dt * 10);
    const away = hypot(p.x - camera.position.x, p.z - camera.position.z), idle = min(1, max(0, (nearby - away) / 1.5));   // settles before it swaps
    const pace = min(14, Math.abs(h.speed)), far = pace < 0.05 && h.air < 0.05 && away > nearby;
    if (h.still.visible !== far) { h.still.visible = far; h.root.visible = !far; }
    h.still.castShadow = away < 45;
    if (far) continue;
    h.t += dt;
    const go = min(1, pace / 1.2) * (1 - h.air), run = max(0, min(1, (pace - 4) / 4)), reach = 0.24 + 0.36 * min(1, pace / 11);
    if (pace > 0.05) h.step += Math.sign(h.speed) * (3 + 0.9 * pace) * dt;
    const w = h.step;
    const o = horseIdle(h.t, (1 - go) * (1 - h.air) * idle);
    h.legs.forEach((leg, i) => {
      const a = w + HORSE_WALK[i] + (HORSE_RUN[i] - HORSE_WALK[i]) * run, fore = i < 2;
      leg.hip.position.y = leg.y + o.lift[i];
      leg.hip.rotation.z = go * sin(a) * reach + h.air * (fore ? 0.75 : -0.6) + o.hip[i];
      leg.knee.rotation.z = -(fore ? 1 : 0.75) * go * max(0, cos(a)) * (0.7 + 0.55 * run) - h.air * (fore ? 1.5 : 0.4) + o.knee[i];   // tucked up over a jump
    });
    h.root.position.y = h.y + go * (run * (0.02 + 0.025 * sin(w + 0.6)) + (1 - run) * 0.01 * sin(w * 2));
    h.root.rotation.z = go * run * 0.03 * sin(w + 1.6);
    h.root.rotation.x = o.lean;
    h.root.scale.z = 1 + o.breath;                                    // the ribs go in and out
    const bob = h.bob;
    h.bob = h.root.position.y - h.y;                                  // a rider goes up and down with the saddle
    if (seat) seat.position.y += h.bob - bob;
    if (h.rider) h.rider.position.y = SADDLE_Y + h.bob;
    h.head.rotation.z = go * sin(w * 2 - w * run) * (0.035 + 0.03 * run) + o.nod;
    h.head.rotation.y = o.yaw;
    h.tail.rotation.z = -go * (0.12 + 0.6 * run) + go * run * 0.1 * sin(w);
    h.tail.rotation.x = 0.1 * go * sin(h.t * 3.6) + o.swish;
    for (const b of h.bits) {                                         // the reins stay on the bit, wherever the head has gone
      const d = reinTo.copy(b.bit).applyEuler(h.head.rotation).add(h.head.position).sub(b.mesh.position), len = d.length();
      b.mesh.quaternion.setFromUnitVectors(b.rest, d.divideScalar(len));
      b.mesh.scale.setScalar(len / b.len);
      b.mesh.castShadow = false;                                      // too thin to be worth drawing twice (addHorse turns them all on)
    }
  }
}
