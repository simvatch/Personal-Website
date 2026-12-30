// homes-build.js — Walls, windows, doors, roofs and rooms: how a home is put together
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
//   HOMES.shell(g, o)        the outside of a house described by o (see homes-list.js)
//   HOMES.room(g, o)         the inside of four walls, floor to ceiling
//   HOMES.furnish(g, o)      a plain home's furniture, by the kind of room it is
//   HOMES.home(n, x, z, ry)  a whole plain home, with everything you can bump into
'use strict';

{
const { R, pick, M, C, glow, wood, cloth, metal, uvw, add, B, Bn, Cy, Sp, La, To, Tube, grp, lamp, sheet, paint, scatter, bush, flowers,
        P, S, brass, iron, dark, terra, cat } = HOMES;
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const wallAt = (g, geo, m, x, y, z, ry) => { const o = add(g, geo, m, x, y, z, ry); o.isSheet = true; return o; };

// ==================== inside ====================
function curtain(g, x, y, w, h, m) {
  const geo = new THREE.PlaneGeometry(w, h, 14, 3), p = geo.attributes.position, u = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * 25) * .022);
  geo.computeVertexNormals();
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w * 1.6, u.getY(i) * h);
  add(g, geo, HOMES.M(m.k, m.a, m.b, { side: THREE.DoubleSide }), x, y, 0);
}
// Where a window or door is on its wall. f: front (+z), b: back, l and r: the sides; c: how far along x or z
const FACES = { f: [0, 1], b: [0, -1], l: [-1, 0], r: [1, 0] };
const along = (q, out) => (q.f === 'f' || q.f === 'r' ? 1 : -1) * (q.f === 'l' || q.f === 'r' ? -1 : 1) * (out ? 1 : -1) * q.c;
const turn = (f, out) => ({ f: 0, r: PI / 2, b: PI, l: -PI / 2 })[f] + (out ? 0 : PI);

function windowInside(g, q, cur, frame) {
  const m = M('paint', frame);
  for (const a of [-1, 1]) {
    B(g, .08, q.h + .16, .05, m, a * (q.w / 2 + .035), 0, .015);
    B(g, q.w + .16, .08, .05, m, 0, a * (q.h / 2 + .035), .015);
  }
  B(g, q.w + .26, .04, .2, m, 0, -q.h / 2 - .06, .09);
  if (cur) {
    Cy(g, .014, .014, q.w + .7, brass, 0, q.h / 2 + .16, .12, 0, PI / 2);
    for (const a of [-1, 1]) {
      Sp(g, .028, brass, a * (q.w / 2 + .36), q.h / 2 + .16, .12);
      curtain(grp(g, a * (q.w / 2 + .12), 0, .12), 0, -.06, .34, q.h + .42, cur);
    }
  }
  if (q.pot) P.vase(g, q.w * .25, -q.h / 2 - .04, .09, 0x3d6f7a, .8, [0xe0b050, 0xb03a50, 0xf0e8d8]);
}
// o: w, d, h inside; wall, floor, ceil, wains, trim, beams, curtain; wins; door [width, height]
HOMES.room = (g, o) => {
  const { w, d, h } = o, ix = w / 2, iz = d / 2, trim = M('paint', o.trim || 0xeee6d4), wm = M(...o.wall);
  P.top = h;
  for (const f of 'fblr') {
    if (o.skip && o.skip.includes(f)) continue;
    const L = f === 'f' || f === 'b' ? w : d, [sx, sz] = FACES[f], side = grp(g, sx * ix, 0, sz * iz, turn(f, false));
    const wins = (o.wins || []).filter(q => q.f === f), holes = wins.map(q => ({ x: along(q, false), y: q.y, w: q.w, h: q.h }));
    const door = f === 'f' && o.door ? { x: 0, y: o.door[1] / 2, w: o.door[0], h: o.door[1] } : null;
    if (door) holes.push(door);
    wallAt(side, sheet(L, h, holes, .45), wm, 0, 0, 0);
    // skirting, panelling and cornice, broken for the door
    const runs = door ? [[-L / 2, -door.w / 2 - .08], [door.w / 2 + .08, L / 2]] : [[-L / 2, L / 2]];
    for (const [a, b] of runs) {
      const l = b - a, x = (a + b) / 2;
      if (o.wains) {
        wallAt(side, sheet(l, .95, [], .5), M('panel', o.wains, o.wains, { roughness: .55 }), x, 0, .02);
        Bn(side, l, .05, .07, M('paint', o.wains, o.wains, { roughness: .55 }), x, .97, .02);
      }
      if (!o.bare) Bn(side, l, .13, .05, trim, x, .065, .025);
    }
    if (!o.bare) Bn(side, L, .07, .06, trim, 0, h - .035, .03);
    if (door) {
      for (const a of [-1, 1]) B(side, .1, door.h + .1, .05, trim, a * (door.w / 2 + .045), door.h / 2 + .05, .015);
      B(side, door.w + .2, .1, .05, trim, 0, door.h + .05, .015);
    }
    for (const q of wins) windowInside(grp(side, along(q, false), q.y, 0), q, !q.nc && o.curtain && cloth(...o.curtain), o.trim || 0xf0ead8);
  }
  // well and over: stairwells in the floor and the ceiling, as { x, z, w, d }
  if (o.floor) wallAt(g, sheet(w, d, (o.well || []).map(q => ({ x: q.x, y: iz - q.z, w: q.w, h: q.d })), .28), M(...o.floor), 0, 0, iz, 0).rotation.x = -PI / 2;
  if (o.ceil !== null) wallAt(g, sheet(w, d, (o.over || []).map(q => ({ x: q.x, y: iz + q.z, w: q.w, h: q.d })), .6), M(...(o.ceil || ['plaster', 0xefe7d6])), 0, h, -iz, 0).rotation.x = PI / 2;
  if (o.beams) for (let z = -iz + .5; z < iz - .1; z += 1.05) {
    const gap = (o.over || []).find(q => Math.abs(z - q.z) < q.d / 2 + .07), x0 = gap ? gap.x + gap.w / 2 : -ix;   // stop short of the stairs
    B(g, ix - x0, .15, .14, wood(o.beams), (ix + x0) / 2, h - .075, z);
  }
};

HOMES.furnish = (g, o) => {
  const { w, d, v, sig } = o, ix = w / 2, iz = d / 2, s = S[sig], wd = o.wood, fab = cloth(...o.fab), fab2 = cloth(...o.fab2), rug = M(...o.rug, { roughness: .95 });
  const put = (k, x, y, z, ry = 0) => { const q = grp(g, x, y, z, ry); if (k == 'f') q.solid = true; s[k](q); };
  const side = (ix + .58) / 2 + .06;
  const heat = (x, z, ry) => o.heat == 'stove' ? P.stove(g, x, z, ry) : P.fire(g, x, z, ry, ...o.heat);
  if (v == 'dining') {
    o.rnd ? P.rround(g, 0, .1, 1.3, o.rnd) : P.rug(g, 0, .1, 2.6, 1.8, rug);
    const big = sig == 'family', snug = w < 5 || d < 5 && big;
    const tb = o.rt ? P.round(g, 0, .1, .6, wd, fab2) : P.table(g, 0, .1, snug && !big ? 1.05 : big ? 1.6 : 1.35, snug ? .75 : .9, wd, fab2);
    P.chair(g, -(big ? 1.05 : snug ? .78 : .95), .15, Math.PI / 2 - .1, wd, fab);
    P.chair(g, big ? 1.05 : snug ? .78 : .95, .1, -Math.PI / 2 + .15, wd, fab);
    put('t', -.05, .785, -.08);
    P.plate(g, -.4, .782, .3, 1);
    P.plate(g, .42, .782, .28, 1);
    P.mug(g, .2, .782, .33);
    P.pendant(g, 0, 1.98, .1, o.lamp, o.pk || 0);
    P.sideboard(g, 0, -iz + .26, wd);
    P.bowl(g, -.4, .86, -iz + .26);
    P.loaf(g, .1, .86, -iz + .28);
    P.tlamp(g, .58, .86, -iz + .2, o.lamp);
    put('f', side + .05, 0, -iz + .5);
    put('w', -side, 1.75, -iz + .012);
    heat(-ix + .27, -.35, Math.PI / 2);
    const sv = o.heat == 'stove';
    if (!sv) { P.vase(g, -ix + .3, 1.4, -.75, 0xb5653f, 1); P.jar(g, -ix + .3, 1.4, 0, 0xd9a03c, 1.3); }
    P.pic(g, -ix + .02 + (sv ? 0 : .41), 2.05 - sv * .3, sv ? .7 : -.35, Math.PI / 2, .55, .4, o.n);
    P.plant(g, -side - .1, 0, -iz + .42, .95, o.n % 3);
    P.pic(g, ix - .02, 1.75, .1, -Math.PI / 2, .6, .45, o.n + 1);
    P.dresser(g, ix - .24, .35, -Math.PI / 2, wd, 1.2);
    if (w > 7) {
      P.armchair(g, -2.35, .75, 1.15, fab, fab2);
      P.shelf(g, -3.25, -iz + .18, 0, wd, 1.1, 4);
      P.stool(g, -2.65, -.45, wd, .4);
      P.flamp(g, 3.55, -1, o.lamp);
    }
  }
  if (v == 'kitchen') {
    const L = ix + .58;
    P.kitchen(g, -ix + L / 2 + .02, -iz + .31, L, o.cab, wd, false);
    for (let i = 0; i < 3; i++) { P.pan(g, -side - .3 + i * .28, 1.85 - i * .04, -iz + .05, .12 - i * .015); }
    B(g, 1.1, .03, .03, iron, -side, 2.1, -iz + .05);
    for (let i = 0; i < 5; i++) P.jar(g, -side - .42 + i * .14, 2.32, -iz + .13, pick([0xa84030, 0xd9a03c, 0x7a9a4a]));
    B(g, 1.1, .03, .22, wood(wd), -side, 2.3, -iz + .12);
    const bg = w > 7;
    put('f', bg ? 3.02 : side + .12, 0, -iz + .48);
    if (bg) put('w', 1.72, 1.78, -iz + .012);
    else put('w', ix - .012, 1.72, .15, -Math.PI / 2);
    if (bg) {
      P.armchair(g, 3.1, .55, -.9, fab, fab2);
      P.flamp(g, 3.6, -.35, o.lamp);
      P.shelf(g, ix - .2, -1.6, -Math.PI / 2, wd, 1.1, 4);
      P.pic(g, ix - .02, 1.75, .6, -Math.PI / 2, .6, .45, o.n);
      P.stove(g, -ix + .35, -1.55, Math.PI / 2);
      P.plant(g, -2.3, 0, .9, .9, 1 + o.n % 2);
    }
    P.dresser(g, -ix + .24, .2, Math.PI / 2, o.cab2 || wd, 1.3);
    P.rug(g, .55, .55, 2.1, 1.5, rug);
    P.round(g, .6, .55, .5, wd, o.rt ? fab2 : null);
    put('t', .6, .782, .5);
    P.chair(g, -.2, .7, 1.75, wd, fab);
    P.chair(g, 1.38, .5, -1.7, wd, fab);
    P.pendant(g, .55, 2, .5, o.lamp, o.pk || 1);
    P.plant(g, ix - .3, 0, 1.15, .8, o.n % 3);
  }
  if (v == 'living') {
    P.sofa(g, -ix + .48, .05, Math.PI / 2, fab, fab2);
    put('w', -ix + .012, 1.72, .05, Math.PI / 2);
    o.rnd ? P.rround(g, -.55, .3, 1.35, o.rnd) : P.rug(g, -.45, .3, 2.5, 1.9, rug);
    B(g, .65, .05, 1, wood(wd), -.95, .38, .15);
    for (const a of [-1, 1]) for (const b of [-1, 1]) Cy(g, .03, .02, .36, wood(wd), -.95 + a * .25, .18, .15 + b * .42);
    put('t', -.95, .407, .1, Math.PI / 2);
    P.armchair(g, .5, -.75, .45, fab2, fab);
    P.shelf(g, -side, -iz + .18, 0, wd, 1.2, 5);
    put('f', side + .05, 0, -iz + .48);
    heat(ix - .27, .25, -Math.PI / 2);
    const sv = o.heat == 'stove';
    if (!sv) P.vase(g, ix - .3, 1.4, .65, 0x3d6f7a, 1.1, [0xe0b050]);
    P.pic(g, ix - (sv ? .02 : .43), 2.05 - sv * .3, sv ? -.8 : .25, -Math.PI / 2, .6, .42, o.n);
    P.flamp(g, -ix + .3, -1.25, o.lamp);
    P.pendant(g, 0, 2.15, -.1, o.lamp, o.pk || 0, 6);
    P.sideboard(g, 0, -iz + .24, wd, .95);
    P.mug(g, .3, .86, -iz + .24, 0xb5653f);
  }
};

// ==================== outside ====================
const TH = { pantile: [.25, .05], slate: [.275, .03], shingle: [.25, .04], thatch: [.8, .24] };
// the simple roof is a little darker, as the rows of tiles are with the shade under each
const shaded = c => [16, 8, 0].reduce((s, k) => s | Math.round((c >> k & 255) * .87) << k, 0);
function face(g, A, Bb, Cc, D, mat, k) {
  if (k != 'thatch') {
    const f = new THREE.BufferGeometry(), up = .03, u = A.distanceTo(Bb), v = A.clone().lerp(Bb, .5).distanceTo(Cc.clone().lerp(D, .5)), e = Bb.clone().sub(A).normalize(), at = p => p.clone().sub(A).dot(e);
    f.setAttribute('position', new THREE.Float32BufferAttribute([A, Bb, D, Cc].flatMap(p => [p.x, p.y + up, p.z]), 3));
    f.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u, 0, at(D), v, at(Cc), v], 2));
    f.setIndex([0, 1, 2, 0, 2, 3]);
    f.computeVertexNormals();
    add(g, f, { ...mat, a: shaded(mat.a), b: shaded(mat.b) }).kind = 'far';
  }
  const [cs, th] = TH[k], L = A.clone().lerp(Bb, .5).distanceTo(Cc.clone().lerp(D, .5)), n = k == 'thatch' ? 1 : Math.max(1, Math.round(L / cs)), ex = Bb.clone().sub(A).normalize(), N = ex.clone().cross(Cc.clone().lerp(D, .5).sub(A.clone().lerp(Bb, .5))).normalize(), ps = [], uv = [];
  const q = (a, b, c, d, va, vb) => {
    for (const [p, v] of [[a, va], [b, va], [c, vb], [a, va], [c, vb], [d, vb]]) { ps.push(p.x, p.y, p.z); uv.push(p.clone().sub(A).dot(ex) + 7, v); }
  };
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = k == 'thatch' ? 1 : Math.min(1, (i + 1.12) / n), l0 = A.clone().lerp(Cc, t0), r0 = Bb.clone().lerp(D, t0), l1 = A.clone().lerp(Cc, t1), r1 = Bb.clone().lerp(D, t1), up = N.clone().multiplyScalar(th), sm = N.clone().multiplyScalar(k == 'thatch' ? .2 : .004);
    q(l0.clone().add(up), r0.clone().add(up), r1.add(sm), l1.add(sm), i * cs, k == 'thatch' ? L : (i + 1) * cs);
    q(l0, r0, r0.clone().add(up), l0.clone().add(up), i * cs - th, i * cs);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const o = add(g, geo, mat);
  if (k == 'thatch') o.kind = 'basic';
}
function ridge(g, a, b, m, r = .1) {
  const L = a.distanceTo(b), n = Math.max(1, Math.round(L / .32)), dir = b.clone().sub(a).normalize();
  for (let i = 0; i < n; i++) {
    const o = add(g, uvw(new THREE.CylinderGeometry(r * .85, r, L / n * 1.08, 6)), m);
    o.kind = 'near';
    o.position.copy(a.clone().lerp(b, (i + .5) / n));
    o.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
  }
  const o = add(g, new THREE.CylinderGeometry(r, r, L, 5, 1, true), m);   // from far off, one plain rod
  o.kind = 'far';
  o.position.copy(a).lerp(b, .5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
}
function roof(g, w, d, y, ov, rise, shape, rf, tm, wm) {
  const rr = Math.min(w, d) < 2 ? .5 : 1, [k, a, b] = rf, m = M(k, a, b, {
    side: THREE.DoubleSide,
    roughness: k == 'slate' ? .55 : .85
  }), X = w / 2 + ov, Z = d / 2 + ov, rm = k == 'thatch' ? M('thatch', 0x8a6a3a, a) : M('plaster', a, b), T = y + rise;
  const drop = shape == 'hip' ? 0 : ov * rise / (shape == 'gx' ? d / 2 : w / 2);
  if (shape == 'hip') {
    if (d > 2) for (const s of [-1, 1]) {
      const ex = X - w / 2 + .12, ez = Z - d / 2 + .12;
      Bn(g, X * 2, .12, ez, tm, 0, y - .02, s * (Z - ez / 2)).kind = 'basic';
      Bn(g, ex, .12, Z * 2, tm, s * (X - ex / 2), y - .021, 0).kind = 'basic';
    } else Bn(g, X * 2, .12, Z * 2, tm, 0, y - .02, 0);
    const e = y + .04, r = Math.max(0, X - Z), rz = Math.max(0, Z - X);
    const c = [V(-X, e, Z), V(X, e, Z), V(X, e, -Z), V(-X, e, -Z)], t1 = V(r, T, rz), t0 = V(-r, T, rz), b1 = V(r, T, -rz), b0 = V(-r, T, -rz);
    face(g, c[0], c[1], t0, t1, m, k);
    face(g, c[1], c[2], t1, b1, m, k);
    face(g, c[2], c[3], b1, b0, m, k);
    face(g, c[3], c[0], b0, t0, m, k);
    ridge(g, c[0], t0, rm);
    ridge(g, c[1], t1, rm);
    ridge(g, c[2], b1, rm);
    ridge(g, c[3], b0, rm);
    if (r) ridge(g, t0, t1, rm, .12);
  }   else {
    const gg = shape == 'gx' ? g : grp(g, 0, 0, 0, Math.PI / 2), [XX, ZZ, ww, dd] = shape == 'gx' ? [X, Z, w, d] : [Z, X, d, w];
    const e = y - drop;
    face(gg, V(-XX, e, ZZ), V(XX, e, ZZ), V(-XX, T, 0), V(XX, T, 0), m, k);
    face(gg, V(XX, e, -ZZ), V(-XX, e, -ZZ), V(XX, T, 0), V(-XX, T, 0), m, k);
    if (k == 'thatch') for (const s of [1, -1]) {
      const u = .2, nz = Math.hypot(ZZ, T - e), oy = .12 * ZZ / nz, oz = .12 * (T - e) / nz * s, q = 14;
      for (let i = 0; i < q; i++) {
        const xa = -XX + 2 * XX * i / q, xb = -XX + 2 * XX * (i + 1) / q, lo = e + (T - e) * (1 - u - (i % 2) * .05), zz = s * ZZ * (u + (i % 2) * .05), a0 = V(s > 0 ? xa : xb, lo + oy, zz + oz), b0 = V(s > 0 ? xb : xa, lo + oy, zz + oz);
        face(gg, a0, b0, V(a0.x, T + oy, oz), V(b0.x, T + oy, oz), M('thatch', 0xa07c44, 0x7a6038, { side: THREE.DoubleSide }), k);
      }
    }
    ridge(gg, V(-XX, T + (k == 'thatch' ? .3 : .03), 0), V(XX, T + (k == 'thatch' ? .3 : .03), 0), rm, k == 'thatch' ? .17 : .12 * rr);
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape([new THREE.Vector2(-dd / 2, 0), new THREE.Vector2(dd / 2, 0), new THREE.Vector2(0, rise - .02)]);
      const q = new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: false });
      const end = add(gg, q, wm, 0, y, 0, s * Math.PI / 2);
      end.position.x = s * (ww / 2 - .16);
      end.kind = 'basic';                         // without its end walls the roof is an empty tent
      for (const b of [-1, 1]) {
        const len = Math.hypot(ZZ, T - e), o = B(gg, .06, .2, len, tm, s * (XX - .02), (e + T) / 2 - .07, b * ZZ / 2, 0, b * Math.atan2(T - e, ZZ));
      }
      if (dd > 3) {
        Cy(gg, .24, .24, .06, tm, s * (ww / 2 + .02), y + rise * .42, 0, 0, 1.57, 28).kind = 'mid';
        Cy(gg, .18, .18, .08, dark, s * (ww / 2 + .02), y + rise * .42, 0, 0, 1.57, 28).kind = 'mid';
      }
    }
  }
}

function windowOutside(g, q, o) {
  const f = M('paint', o.trim), { w, h } = q;
  for (const a of [-1, 1]) {
    B(g, .075, h, .1, f, a * (w / 2 - .035), 0, -.03);
    B(g, w, .075, .1, f, 0, a * (h / 2 - .035), -.03);
  }
  B(g, .035, h, .05, f, 0, 0, -.04);
  for (const y of h > 1.2 ? [-.2, .2] : [.05]) B(g, w, .035, .05, f, 0, y, -.04);
  if (!q.blind) {                                 // the thickness of the wall
    for (const a of [-1, 1]) {
      Bn(g, .02, h, .15, f, a * (w / 2 - .01), 0, -.075);
      Bn(g, w, .02, .15, f, 0, a * (h / 2 - .01), -.075);
    }
  }
  HOMES.pane(grp(g, 0, 0, -.06), w, h, o.cur || 0xe8dcc0, q.blind, q.y > 3);
  B(g, w + .2, .07, .2, o.sill || M('flag', 0xb0a898), 0, -h / 2 - .035, .05);
  B(g, w + .22, .13, .08, f, 0, h / 2 + .065, .02);
  if (o.shut && !q.ns) for (const a of [-1, 1]) {
    const s = grp(g, a * (w / 2 + w * .27 + .02), 0, .035), m = M('paint', o.shut), sw = w * .5;
    Bn(s, sw, h + .04, .03, M('louvre', o.shut), 0, 0, 0).kind = 'basic';
    for (const b of [-1, 1]) {
      B(s, .05, h + .05, .05, m, b * (sw / 2 - .025), 0, .005);
      B(s, sw, .06, .05, m, 0, b * (h / 2 - .01), .005);
    }
    B(s, sw, .05, .045, m, 0, 0, .005);
  }
  if (o.box && !q.nb) {
    B(g, w, .17, .2, wood(0x6e4a2e), 0, -h / 2 - .06, .2);
    scatter(g, 46, q => {
      q.position.set(R(-w / 2, w / 2), -h / 2 + R(0, .13), .2 + R(-.1, .13));
      q.rotation.set(R(-1, 1), R(6), R(6));
      q.scale.setScalar(.075);
    }, 0x4f8238);
    flowers(g, 34, 0, -h / 2 + .1, .24, w / 2, .08, .1, o.box, .05);
  }
}
const lantern = (g, x, y, z) => {
  B(g, .03, .03, .16, iron, x, y + .16, z - .05);
  B(g, .13, .2, .13, C(0xffc878, .6, { night: 1 }), x, y, z);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B(g, .015, .22, .015, iron, x + a * .065, y, z + b * .065);
  add(g, new THREE.ConeGeometry(.12, .1, 4), iron, x, y + .15, z, .785);
};
HOMES.lantern = lantern;

// The boards of a front door, hung from the left as the old ones were: the hinge is at x 0
HOMES.door = (o, w, h) => {
  HOMES.outdoors();
  const g = new THREE.Group(), q = grp(g, w / 2, 0, 0), m = M('paint', o.door, o.door, { roughness: .45 }), W = w - .06, H = h - .06;
  for (let i = 0; i < 6; i++) B(q, W / 6 - .008, H, .06, m, -W / 2 + W / 12 + i * W / 6, H / 2 + .02, 0);
  Bn(q, W - .02, H - .02, .03, m, 0, H / 2 + .02, 0);
  for (const c of q.children) c.kind = 'basic';
  const pane = C(0x5a7078, .05);
  if (o.dw) {
    Cy(q, .2, .2, .08, m, 0, 1.6, 0, PI / 2);
    Cy(q, .15, .15, .09, pane, 0, 1.6, 0, PI / 2);
  } else {
    B(q, .5, .42, .075, pane, 0, 1.62, 0);
    B(q, .03, .42, .085, m, 0, 1.62, 0);
    B(q, .5, .03, .085, m, 0, 1.62, 0);
  }
  for (const s of [-1, 1]) {
    for (const y of [.4, 1.15, 1.95]) B(q, .62, .055, .012, iron, -.28, y, s * .035);
    To(q, .05, .012, brass, .47, 1.05, s * .05);
    Sp(q, .03, brass, .47, 1.1, s * .05);
  }
  return HOMES.leaf(g);
};

// o.w, o.d, o.h are the size over the walls; t is how thick they are
HOMES.shell = (g, o) => {
  HOMES.outdoors();
  const { w, d, h } = o, t = o.t || .15, wm = M(...o.wall), tm = M('paint', o.trim), [dw, dh] = o.size || [1.3, 2.15], fz = d / 2;
  const seg = (w / 2 - dw / 2) / 2 + dw / 2, rise = o.rise || h * .72, ov = o.ov || .45, inner = C(0xb8ab94, 1);
  for (const f of 'fblr') {
    const L = f === 'f' || f === 'b' ? w : d, [sx, sz] = FACES[f], side = grp(g, sx * w / 2, 0, sz * d / 2, turn(f, true));
    const wins = o.wins.filter(q => q.f === f), holes = wins.filter(q => !q.blind).map(q => ({ x: along(q, true), y: q.y, w: q.w, h: q.h }));
    if (f === 'f') holes.push({ x: 0, y: dh / 2, w: dw, h: dh });
    Object.assign(wallAt(side, sheet(L, h, holes, 1), wm, 0, 0, 0), { eaves: h, kind: 'basic' });
    // the back of the wall: hidden behind the wallpaper, but it keeps the sun out of the room
    wallAt(side, sheet(L - .02, h, holes.map(q => ({ ...q, x: -q.x })), 50), inner, 0, 0, -t + .03, PI).kind = 'basic';
    for (const q of wins) windowOutside(grp(side, along(q, true), q.y, 0), q, o);
  }
  // a lid over the room. Under a gable the slopes start right at the wall top, so there it is
  // thinner and stops short of them, or its edges would come out through the tiles
  if (!o.loft) {
    const [lx, lz, lh] = o.shape == 'gx' ? [.04, .12, .03] : o.shape == 'gz' ? [.12, .04, .03] : [.04, .04, .1];
    Bn(g, w - lx, lh, d - lz, inner, 0, h + .005 + lh / 2, 0).kind = 'basic';
  }
  if (o.base) {
    const m = M(...o.base), bh = o.bh || .5, L = (w - dw) / 2 + .045;            // stops just behind the door frame
    for (const a of [-1, 1]) {
      Bn(g, L, bh, .12, m, a * (dw / 2 + .015 + L / 2), bh / 2, fz + .02);
      Bn(g, .12, bh, d + .1, m, a * (w / 2 + .02), bh / 2, 0);
    }
    Bn(g, w, bh, .12, m, 0, bh / 2, -fz - .02);
  }
  if (o.quoin) for (const a of [-1, 1]) for (let i = 0; i < Math.floor((h - (o.shape == 'hip' ? .12 : .62)) / .3); i++) {
    const l = i % 2 ? .42 : .28, k = i % 2 ? .28 : .42, m = M('flag', o.quoin);
    B(g, l, .28, .06, m, a * (w / 2 + .02 - l / 2), .15 + i * .3, fz + .02);
    B(g, .06, .28, k, m, a * (w / 2 + .02), .15 + i * .3, fz + .03 - k / 2);
  }
  if (o.frame) {                                  // timbers
    const m = wood(o.frame);
    const from = g.children.length, z = fz + .015, y0 = o.base ? o.bh || .5 : 0, y1 = o.fy || 0, H = h - y0, mid = (h + y0) / 2, L = (w - dw) / 2 - .1;
    for (const x of [-w / 2 + .08, w / 2 - .08]) B(g, .16, H, .07, m, x, mid, z);
    for (const x of [-dw / 2 - .16, dw / 2 + .16]) B(g, .14, H, .07, m, x, mid, z);
    B(g, w, .16, .07, m, 0, h - .08, z);
    if (y1) B(g, w, .2, .08, m, 0, y1, z);
    for (const a of [-1, 1]) {
      B(g, L, .13, .06, m, a * seg, y0 + .08, z);
      if (!y1) for (const b of [-1, 1]) B(g, .1, .85, .05, m, a * seg + b * (L / 2 - .25), h - .4, z, 0, 0, b * -.6);
      for (const zz of [-fz + .08, -.75, .75, fz - .08]) B(g, .07, H, .15, m, a * (w / 2 + .015), mid, zz);
      B(g, .07, .16, d, m, a * (w / 2 + .015), h - .08, 0);
      if (y1) B(g, .08, .2, d, m, a * (w / 2 + .015), y1, 0);
    }
    for (const c of g.children.slice(from)) c.kind = 'basic';
  }
  if (o.band) for (const y of o.band) {
    B(g, w + .12, .16, .08, tm, 0, y, fz + .02);
    for (const a of [-1, 1]) B(g, .08, .16, d + .1, tm, a * (w / 2 + .02), y, 0);
  }
  if (o.corner) for (const a of [-1, 1]) for (const b of [-1, 1]) {
    B(g, .16, h, .05, tm, a * (w / 2 - .06), h / 2, b * (fz + .015));
    B(g, .05, h, .16, tm, a * (w / 2 + .015), h / 2, b * (fz - .06));
  }
  // round the door
  for (const a of [-1, 1]) {
    B(g, .12, dh + .1, .08, tm, a * (dw / 2 + .06), dh / 2 + .05, fz + .03);
    Bn(g, .02, dh, t, tm, a * (dw / 2 - .008), dh / 2, fz - t / 2);
  }
  Bn(g, dw, .02, t, tm, 0, dh - .008, fz - t / 2);
  B(g, dw + .32, .16, .14, tm, 0, dh + .09, fz + .04);
  if (!o.porch) Bn(g, 1.8, .06, .7, M('flag', 0xa8a092), 0, .03, fz + .35);
  roof(g, w, d, h, ov, rise, o.shape, o.roof, tm, wm);
  if (!o.nochim) {
    const cy = o.cy ?? h + rise * .55, m = M(...(o.chim || ['brick', 0xa86048, 0xd0c0a8])), x = o.cx ?? w / 3.4, z = o.cz ?? -d / 6, top = cy + .35 + (o.ch || 2.1) / 2;
    Bn(g, .62, o.ch || 2.1, .62, m, x, cy + .35, z).kind = 'basic';
    B(g, .78, .12, .78, M('flag', 0x9a9184), x, top, z);
    for (const a of [-1, 1]) Cy(g, .1, .12, .34, terra, x + a * .15, top + .2, z).kind = 'mid';
  }
  if (o.shape != 'gz' && o.roof[0] != 'thatch') {  // gutter and drainpipe
    const y = o.shape == 'hip' ? h - .02 : h - ov * rise / fz - .02, z = fz + ov + .05;
    Cy(g, .055, .055, w + .7, iron, 0, y, z, 0, PI / 2);
    Tube(g, [[w / 2 + .1, y, z], [w / 2 + .08, y - .25, fz + .12], [w / 2 - .06, y - .45, fz + .09], [w / 2 - .06, .2, fz + .09]], .035, iron);
  }
  for (const f of o.feats || []) {
    const [n, a] = f.split(':'), s = a ? +a : 1;
    FEATS[n](g, o, s, { w, d, h, fz, seg, rise, tm });
  }
};
const FEATS = {
  hood(g, o, s, { fz, tm }) {
    const q = grp(g, 0, 2.42, fz + .02);
    roof(grp(q, 0, 0, .4), 1.6, .8, .1, .12, .5, 'gz', o.roof, tm, M('boards', o.trim));
    for (const b of [-1, 1]) {
      B(q, .08, .08, .7, wood(0x6e4a2e), b * .78, .06, .38);
      B(q, .07, .75, .07, wood(0x6e4a2e), b * .78, -.22, .32, 0, .8);
    }
  },
  lantern(g, o, s, { fz }) { lantern(g, s * .98, 1.85, fz + .14); },
  bench(g, o, s, { fz, seg }) {
    const q = grp(g, s * seg, 0, fz + .42), m = wood(0x8a6540);
    q.solid = true;
    for (let i = 0; i < 3; i++) B(q, 1.5, .035, .13, m, 0, .45, -.14 + i * .15);
    for (let i = 0; i < 2; i++) B(q, 1.5, .12, .03, m, 0, .66 + i * .17, -.24, 0, -.1);
    for (const b of [-1, 1]) {
      B(q, .06, .9, .06, m, b * .68, .45, -.24);
      B(q, .06, .45, .06, m, b * .68, .22, .16);
      B(q, .06, .05, .45, m, b * .68, .66, -.03);
    }
    B(q, .36, .34, .12, cloth(o.shut || 0xb5653f, 'plaid', 0xf0e6d0), .45, .64, -.12, 0, -.2, 0, .05);
  },
  barrel(g, o, s, { w, fz }) {
    const q = grp(g, s * (w / 2 + .45), 0, fz - .3);
    q.solid = true;
    La(q, [[0, 0], [.27, 0], [.33, .4], [.28, .8], [.25, .8], [.25, .74], [0, .74]], wood(0x7a5636));
    for (const y of [.12, .68]) To(q, .29, .018, iron, 0, y, 0, PI / 2);
    Cy(q, .25, .25, .01, C(0x4a6a78, .05), 0, .76, 0);
  },
  wood(g, o, s, { fz, seg }) {
    const q = grp(g, s * seg, 0, fz + .32);
    q.solid = true;
    for (let i = 0; i < 26; i++) {
      const r = Math.floor(i / 7);
      Cy(q, .085, .085, .5, wood(pick([0x8a6540, 0x7a5636, 0xa07a50])), -.55 + (i % 7) * .18 + (r % 2) * .09, .1 + r * .155, 0, PI / 2);
    }
  },
  ivy(g, o, s, { w, h, fz }) {
    const x0 = s * (w / 2), wins = o.wins.filter(q => q.f === 'f'), top = h - (o.shape == 'hip' ? .1 : .6);
    scatter(g, h > 4 ? 1100 : 620, q => {
      let x, y, k = 0;
      do {
        const u = Math.pow(R(), 1.5);
        x = x0 - s * u * w * .42;
        y = Math.pow(R(), .8) * top;
        k++;
      } while (k < 40 && (wins.some(p => Math.abs(x - p.c) < p.w / 2 + .1 && Math.abs(y - p.y) < p.h / 2 + .12) || Math.abs(x) < .9 && y < 2.5 ||
                          Math.sin(y * 2.3 + x) * .5 + .75 < Math.abs(x - x0) / (w * .34)));
      q.position.set(x, y, fz + R(.03, .13));
      q.rotation.set(R(-.9, .1), R(-.6, .6), 3.1 + R(-.8, .8));
      q.scale.setScalar(R(.09, .15));
    }, [0x3f6f2f, 0x5a8a3c, 0x4a7a35]);
  },
  roses(g, o, s, { fz }) {
    for (const b of [-1, 1]) Tube(g, [[b * .85, 0, fz + .18], [b * .88, 1.2, fz + .16], [b * .75, 2.2, fz + .2], [0, 2.55, fz + .22]], .02, wood(0x4a3a24));
    const arch = (q, a, z0, z1) => q.position.set(Math.cos(a) * .92 + R(-.14, .14), Math.sin(a) < .75 ? Math.sin(a) * 2.4 : 2.05 + Math.sin(a) * .42 + R(-.12, .12), fz + R(z0, z1));
    scatter(g, 230, q => { arch(q, R(PI), .1, .32); q.rotation.set(R(-1, 1), R(-1, 1), R(6)); q.scale.setScalar(.1); }, 0x4a7a35);
    scatter(g, 60, q => { arch(q, R(PI), .25, .36); q.rotation.set(R(-.5, .5), R(-.5, .5), R(6)); q.scale.setScalar(.07); }, o.rose || [0xd9506a, 0xf0a0b0, 0xf5e0d8]);
  },
  pots(g, o, s, { fz }) {
    for (const b of [-1, 1]) {
      const q = grp(g, b * 1.2, 0, fz + .42, 0, 1.15);
      q.solid = true;
      La(q, [[0, 0], [.13, 0], [.17, .26], [.19, .26], [.19, .3], [.15, .3], [0, .27]], terra).kind = 'near';
      bush(q, 0, .5, 0, .24, 0x4f8238, 70, 1.1);
      flowers(q, 16, 0, .55, .05, .2, .2, .2, o.box || [0xf0e8d8, 0xe0b050], .05);
    }
  },
  hives(g, o, s, { w, fz }) {
    for (let i = 0; i < 3; i++) {
      const q = grp(g, s * (w / 2 + .9), 0, fz - 1.6 - i * 1.0, s * PI / 2), c = [0xf0e6cc, 0xe0b860, 0x9ab8b0][i];
      q.solid = true;
      for (let k = 0; k < 3; k++) B(q, .55, .26, .5, M('paint', c), 0, .42 + k * .27, 0);
      B(q, .66, .06, .6, metal(0x9a9d9a, .5), 0, 1.13, 0);
      for (const u of [-1, 1]) B(q, .06, .3, .4, wood(0x8a6540), u * .2, .15, 0);
      B(q, .3, .03, .015, dark, 0, .33, .25);
    }
  },
  vane(g, o, s, { h, rise }) {
    const y = h + rise + .1;
    Cy(g, .014, .014, .9, iron, 0, y + .4, 0);
    B(g, .6, .02, .02, iron, 0, y + .55, 0, .5);
    add(g, new THREE.ConeGeometry(.06, .15, 4), iron, .3, y + .55, -.16, .5, 0, -PI / 2);
    Sp(g, .1, iron, 0, y + .92, 0, 1.4, .8, .2);
    Sp(g, .05, iron, .13, y + 1.03, 0, 1, 1, .4);
  },
  cat(g, o, s, { fz }) { cat(g, .72, .06, fz + .5, .3, 0xd98a3c); },
  bike(g, o, s, { fz, seg }) { const q = grp(g, s * seg, 0, fz + .35); q.solid = true; S.bicycle.f(q); },
  boots(g, o, s, { fz }) {
    for (const b of [0, 1]) {
      Cy(g, .06, .055, .3, C(0x3a5a3a, .35), .72 + b * .16, .22, fz + .35);
      Sp(g, .065, C(0x3a5a3a, .35), .72 + b * .16, .1, fz + .42, .9, .7, 1.5);
    }
  },
  // flowers and shrubs along the front wall, clear of whatever else stands there
  beds(g, o, s, { w, fz }) {
    for (const a of [-1, 1]) {
      if (o.bare == a) continue;                  // something of the game's own stands there
      if (o.feats.some(f => /^(bench|wood|bike)/.test(f) && (f.includes('-1') ? -1 : 1) == a)) continue;
      const from = o.feats.includes('pots') ? 1.85 : 1.35;
      for (let i = 0; i < 3; i++) {
        const x = a * (from + i * (w / 2 - from - .2) / 2), r = R(.22, .32);
        bush(g, x, r * .75, fz + .36, r, pick([0x4b7a35, 0x5a8a45, 0x3f6f35]), 80, .9);
        if (i % 2 == o.n % 2) flowers(g, 26, x, r * 1.1, fz + .44, r * .9, r * .6, r * .8, pick([[0xd9506a, 0xf0a0b0], [0x7a5aa8, 0xa890d0], [0xf0d060, 0xf5f0e0], [0xe07a40, 0xf0b050]]), .05);
      }
    }
  },
};
// A covered porch on posts. o.porch: w, d, posts [x...], deck height, underside height
HOMES.porch = (g, o, fz) => {
  const { w: pw, d: pd, h: ph, deck, posts, roof: rf } = o.porch, m = wood(0xa8845a), tm = M('paint', o.trim), pz = o.porch.z;
  Bn(g, pw, deck - .03, pd, M('stone', 0x8f887a, 0xb0a898), 0, (deck - .03) / 2, fz + pd / 2).kind = 'basic';
  for (let i = 0; i < Math.floor(pd / .16); i++) B(g, pw + .06, .035, .15, m, 0, deck - .0175, fz + .08 + i * .16);
  for (const x of [-posts, posts]) {
    Cy(g, .06, .075, ph - deck, tm, x, (ph + deck) / 2, pz);
    B(g, .2, .1, .2, tm, x, deck + .05, pz);
    B(g, .22, .08, .22, tm, x, ph - .04, pz);
    B(g, .4, .05, .05, tm, x - Math.sign(x) * .16, ph - .2, pz, 0, 0, Math.sign(-x) * .8);
  }
  B(g, pw + .1, .1, .12, tm, 0, ph + .03, pz);
  B(g, pw + .2, .03, pd, M('boards', o.trim), 0, ph + .06, fz + pd / 2).kind = 'basic';
  const mt = M(rf[0], rf[1], rf[2], { side: THREE.DoubleSide }), e = ph + .08, T = ph + .34, X = pw / 2 + .25, Z = fz + pd + .22;
  face(g, V(-X, e, Z), V(X, e, Z), V(-X + .5, T, fz), V(X - .5, T, fz), mt, rf[0]);
  face(g, V(X, e, Z), V(X, e, fz), V(X - .5, T, fz + .01), V(X - .5, T, fz), mt, rf[0]);
  face(g, V(-X, e, fz), V(-X, e, Z), V(-X + .5, T, fz), V(-X + .5, T, fz + .01), mt, rf[0]);
  B(g, X * 2, .1, .05, tm, 0, e, Z - .02);
  lantern(g, 1.05, 1.95, fz + .14);
};
HOMES.rails = (g, x, z0, z1, deck, trim) => {
  const L = z1 - z0, q = grp(g, x, deck, (z0 + z1) / 2, PI / 2), tm = M('paint', trim);
  B(q, L, .06, .08, tm, 0, .66, 0);
  B(q, L, .05, .05, tm, 0, .12, 0);
  for (let i = 1; i < L / .15; i++) Cy(q, .017, .017, .54, tm, -L / 2 + i * .15, .38, 0);
};

// ==================== what you can stand on and bump into ====================
const bumps = (T, lot, y = 0, top = 1e9) => {
  for (const s of lot.solids) T.addBox((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, (s.x1 - s.x0) / 2 - .03, (s.z1 - s.z0) / 2 - .03, y, Math.min(top, Math.max(y + .8, s.y1)));
};
HOMES.bumps = bumps;
// Steps up the slopes of a roof, so that anybody landing on it stays there
HOMES.roofSteps = (T, w, d, y, ov, rise, shape, steps = 5) => {
  const X = w / 2 + ov, Z = d / 2 + ov;
  for (let i = 0; i < steps; i++) {
    const k = i / steps, less = shape === 'hip' ? k * Math.min(X, Z) : 0;
    const drop = shape === 'hip' ? 0 : -ov * rise / (shape === 'gx' ? d / 2 : w / 2);
    T.addPlat(0, 0, shape === 'gz' ? X * (1 - k) : X - less, shape === 'gx' ? Z * (1 - k) : Z - less, y + Math.max(.1, drop + (rise - drop) * k + .1));
  }
};

// The benches, barrels and pots standing about outside
HOMES.standing = g => {
  for (const c of g.children) if (c.solid) {
    const b = new THREE.Box3().setFromObject(c);
    addObstacle((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, (b.max.x - b.min.x) / 2 - .05, (b.max.z - b.min.z) / 2 - .05, 0, Math.min(1.1, b.max.y));
  }
};

// ==================== a plain home ====================
HOMES.order = [];                                 // which home each room in HOMES.shown belongs to
HOMES.home = (n, x, z, rotY) => {
  const o = HOMES.list[n], { w, d, h } = o, t = .15, T = houseTransform(x, z, rotY), side = Math.round(Math.sin(rotY)) !== 0;
  const doorW = 1.3, doorH = 2.15, fz = d / 2 - t / 2, segW = (w - 2 * t - doorW) / 2, mid = doorW / 2 + segW / 2;
  HOMES.order.push(n);
  addNoHorses(x, z, (side ? d : w) / 2, (side ? w : d) / 2);
  addRoom(x, z, (side ? d : w) / 2, (side ? w : d) / 2);
  // the walls: capped, so the roof above is walkable
  T.addWall(-mid, fz, segW / 2, t / 2, 0, h);
  T.addWall(mid, fz, segW / 2, t / 2, 0, h);
  T.addWall(0, -fz, (w - 2 * t) / 2, t / 2, 0, h);
  T.addWall(-(w - t) / 2, 0, t / 2, d / 2, 0, h);
  T.addWall((w - t) / 2, 0, t / 2, d / 2, 0, h);
  T.addCeil(0, 0, w / 2, d / 2, h);
  const wins = [{ f: 'f', c: -mid, y: 1.6, w: 1, h: 1.1 }, { f: 'f', c: mid, y: 1.6, w: 1, h: 1.1 }, { f: 'b', c: 0, y: 1.62, w: 1.15, h: 1.1, nb: 1, ns: 1, pot: 1 },
                { f: 'l', c: 0, y: 1.6, w: 1, h: 1.1, blind: 1 }, { f: 'r', c: 0, y: 1.6, w: 1, h: 1.1, blind: 1 }];
  const ex = { ...o.ex, w, d, h, n, wins, cur: o.inn.curtain[0], feats: [...o.ex.feats || [], 'beds'] };
  HOMES.roofSteps(T, w, d, h, ex.ov || .45, ex.rise || h * .72, ex.shape);

  HOMES.seed(n + 5);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  HOMES.shell(g, ex);
  HOMES.outside(g);
  // a plain slab under the floor: it also tells the grass where not to grow (see grass.js)
  const slab = new THREE.Group();
  slab.position.set(x, 0, z);
  slab.rotation.y = rotY;
  fbox(slab, w - .1, .02, d - .1, mat.stoneD, 0, .012, 0).castShadow = false;
  scene.add(slab);

  const pivot = new THREE.Group();
  pivot.position.set(-doorW / 2, 0, fz);
  const leaf = HOMES.door(ex, doorW, doorH);
  pivot.add(leaf);
  slab.add(pivot);
  const [dwx, dwz] = T.toWorld(0, d / 2);
  leaf.place.splice(0, 2, dwx, dwz);
  doors.push({ pivot, x: dwx, z: dwz, openAngle: 1.9 });
  const [px, pz] = T.toWorld(0, d / 2 + 1);
  addPath(px, pz, 2.2, 2.2);

  HOMES.seed(n + 77);
  const inn = { ...o.inn, w: w - 2 * t, d: d - 2 * t, h: h - .045, n, v: o.v, sig: o.sig }, r = new THREE.Group(), all = grp(r, 0, .035, 0);
  HOMES.room(all, { ...inn, wins: wins.filter(q => !q.blind), door: [doorW, doorH - .035] });
  const f = grp(all);
  if (n % 2) f.scale.x = -1;                      // every other home is the other way round
  HOMES.furnish(f, inn);
  B(all, .95, .015, .5, M('weave', pick([0x8a6a48, 0x6a5a4a, 0x7a4a3a])), 0, .012, inn.d / 2 - .32);
  const lot = HOMES.lotOf(r, { hx: inn.w / 2, hz: inn.d / 2, y0: .035, h: inn.h });
  bumps(T, lot, 0, h);
  HOMES.inside([lot], x, z, rotY, w / 2, d / 2);
  HOMES.standing(g);
};
}
