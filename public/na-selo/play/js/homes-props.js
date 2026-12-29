// homes-props.js — The furniture and belongings in the village's homes
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// HOMES.P  furniture: each is P.name(parent, x, z, ...) or P.name(parent, x, y, z, ...)
// HOMES.S  what makes each home its own: f stands on the floor, w hangs on a wall, t sits on a table
// They are made out of the shapes in homes.js. P.top is the height of the ceiling overhead.
'use strict';

{
const { R, pick, M, C, glow, wood, cloth, metal, uvw, add, B, Bn, Cy, Sp, La, To, Tube, grp, lamp, paint, scatter, bush, flowers, P, S } = HOMES;
P.top = 3;
const brass = metal(0xb8924a, .3), iron = metal(0x2b2c2e, .5), steel = metal(0xa9adb0, .25), copper = metal(0xb8683c, .28), china = C(0xf3efe4, .25), dark = C(0x1b1b1d, .4), paper = C(0xefe6cf, .9), terra = M('plaster', 0xb5653f, 0xc98560);
const books = [0x7a2f2a, 0x2f4f6a, 0x3f5f3f, 0xb08a3c, 0x5a3a5c, 0xd9cdb0, 0x8a4a2a, 0x24454a];
Object.assign(P, {
  table(g, x, z, w = 1.3, d = .9, c = 0x9c7a52, cl) {
    const o = grp(g, x, 0, z);
    B(o, w, .06, d, wood(c), 0, .74, 0);
    B(o, w - .16, .09, d - .16, wood(c), 0, .67, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) Cy(o, .045, .032, .7, wood(c), a * (w / 2 - .1), .35, b * (d / 2 - .1));
    if (cl) { B(o, w * .36, .012, d + .04, cl, 0, .776, 0); for (const b of [-1, 1]) B(o, w * .36, .2, .012, cl, 0, .68, b * (d / 2 + .015)); }
    return o;
  },
  round(g, x, z, r = .55, c = 0x9c7a52, cl) {
    const o = grp(g, x, 0, z);
    Cy(o, r, r, .05, cl || wood(c), 0, .75, 0, 0, 0, 40);
    if (cl) add(o, uvw(new THREE.CylinderGeometry(r + .01, r + .05, .24, 40, 1, true)), cl, 0, .65, 0);
    Cy(o, .06, .09, .7, wood(c), 0, .37, 0);
    for (let i = 0; i < 3; i++) B(o, .42, .05, .07, wood(c), Math.cos(i * 2.1) * .18, .05, -Math.sin(i * 2.1) * .18, i * 2.1);
    return o;
  },
  chair(g, x, z, ry, c = 0x9c7a52, cu) {
    const o = grp(g, x, 0, z, ry), m = wood(c);
    B(o, .44, .04, .42, m, 0, .45, 0);
    if (cu) B(o, .4, .06, .38, cu, 0, .49, 0, 0, 0, 0, .03);
    for (const a of [-1, 1]) {
      Cy(o, .02, .016, .45, m, a * .18, .22, .17, 0, 0, 10);
      Cy(o, .02, .016, .45, m, a * .18, .22, -.17, 0, 0, 10);
      Cy(o, .02, .02, .55, m, a * .19, .73, -.2, -.1, 0, 10);
    }
    B(o, .44, .1, .03, m, 0, .97, -.23, 0, -.1);
    for (let i = -1; i < 2; i++) B(o, .04, .42, .015, m, i * .1, .72, -.2, 0, -.1);
    return o;
  },
  stool(g, x, z, c = 0x8a6540, h = .45) {
    const o = grp(g, x, 0, z);
    Cy(o, .18, .17, .04, wood(c), 0, h, 0);
    for (let i = 0; i < 3; i++) Cy(o, .018, .018, h, wood(c), Math.cos(i * 2.1) * .13, h / 2, Math.sin(i * 2.1) * .13, 0, 0, 8);
    return o;
  },
  sofa(g, x, z, ry, m, cu = m, w = 1.9) {
    const o = grp(g, x, 0, z, ry);
    B(o, w, .24, .78, m, 0, .24, 0, 0, 0, 0, .05);
    for (const a of [-1, 1]) {
      B(o, w / 2 - .17, .18, .62, m, a * (w / 4 - .08), .43, .06, 0, 0, 0, .07);
      B(o, w / 2 - .17, .5, .2, m, a * (w / 4 - .08), .68, -.24, 0, -.16, 0, .08);
      B(o, .2, .5, .8, m, a * (w / 2 - .06), .4, 0, 0, 0, 0, .09);
      Cy(o, .025, .02, .13, wood(0x54371f), a * (w / 2 - .12), .06, .3);
    }
    B(o, w, .6, .16, m, 0, .5, -.36, 0, -.08, 0, .07);
    B(o, .4, .4, .13, cu, -w * .28, .68, -.06, .2, -.35, .1, .06);
    B(o, .38, .38, .13, cu, w * .27, .67, -.05, -.25, -.35, -.1, .06);
    return o;
  },
  armchair(g, x, z, ry, m, cu = m) {
    const o = grp(g, x, 0, z, ry);
    B(o, .74, .24, .72, m, 0, .25, 0, 0, 0, 0, .06);
    B(o, .52, .16, .58, m, 0, .43, .06, 0, 0, 0, .07);
    B(o, .72, .74, .18, m, 0, .72, -.3, 0, -.14, 0, .09);
    for (const a of [-1, 1]) { B(o, .16, .46, .72, m, a * .34, .4, .02, 0, 0, 0, .08); Cy(o, .02, .02, .13, wood(0x54371f), a * .28, .06, .28); }
    B(o, .36, .34, .12, cu, 0, .64, -.1, 0, -.3, .15, .06);
    return o;
  },
  bookrow(g, x, y, z, w, d = .17) {
    let q = x - w / 2;
    while (q < x + w / 2 - .05) {
      const t = R(.02, .05), h = R(.17, .27);
      if (R() < .1) { q += .07; continue; }
      B(g, t, h, d, C(pick(books), .75), q + t / 2, y + h / 2, z, 0, 0, R() < .1 ? .12 : 0, .004);
      q += t + .003;
    }
  },
  shelf(g, x, z, ry, c = 0x6e4a2e, w = 1.2, n = 5, fill) {
    const o = grp(g, x, 0, z, ry), m = wood(c), h = n * .37 + .08;
    B(o, w, h, .03, m, 0, h / 2, -.14);
    for (const a of [-1, 1]) B(o, .04, h, .32, m, a * (w / 2 - .02), h / 2, 0);
    for (let i = 0; i <= n; i++) {
      const y = .06 + i * .37;
      B(o, w, .03, .31, m, 0, y, 0);
      if (i < n) (fill || ((oo, yy) => {
        if (R() < .72) P.bookrow(oo, 0, yy, 0, w - .12);
        else { P.bookrow(oo, -w * .22, yy, 0, w * .4); P.vase(oo, w * .22, yy, 0, pick([0x3d6f7a, 0xb5653f, 0xd9b65a]), .7); }
      }))(o, y + .016, i, w);
    }
    B(o, w + .08, .05, .36, m, 0, h + .03, 0);
    return o;
  },
  vase(g, x, y, z, c = 0x3d6f7a, s = 1, fl) {
    const o = grp(g, x, y, z, 0, s);
    La(o, [[0, 0], [.055, 0], [.09, .07], [.085, .14], [.04, .2], [.055, .24], [.045, .24], [.03, .2]], C(c, .25));
    if (fl) {
      scatter(o, 26, q => {
        q.position.set(R(-.09, .09), R(.26, .36), R(-.09, .09));
        q.rotation.set(R(-1, 1), R(6), R(6));
        q.scale.setScalar(.04);
      }, 0x4b7a35);
      flowers(o, 40, 0, .4, 0, .12, .07, .12, fl, .035);
    }
    return o;
  },
  plant(g, x, y, z, s = 1, k = 0) {
    const o = grp(g, x, y, z, R(6), s);
    La(o, [[0, 0], [.13, 0], [.17, .26], [.19, .26], [.19, .3], [.15, .3], [.14, .25], [0, .25]], terra);
    if (k == 0) for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = R(.18, .34), h = R(.5, .95);
      Tube(o, [[0, .25, 0], [Math.cos(a) * r * .4, h * .8, Math.sin(a) * r * .4], [Math.cos(a) * r, h, Math.sin(a) * r]], .008, C(0x3f6a2f));
      const l = Sp(o, .13, C(0x3f7a35, .4), Math.cos(a) * r, h, Math.sin(a) * r, 1, .08, .7);
      l.rotation.set(R(-.5, .5), a, R(-.5, .2));
    } else if (k == 1) bush(o, 0, .48, 0, .25, 0x5a8a45, 380, 1, .05);
    else for (let i = 0; i < 14; i++) {
      const a = i * 2.4, r = R(.25, .45);
      Tube(o, [[0, .25, 0], [Math.cos(a) * r * .5, R(.6, .85), Math.sin(a) * r * .5], [Math.cos(a) * r, R(.3, .6), Math.sin(a) * r]], .014, C(0x5c8f3f, .5));
    }
    return o;
  },
  mug(g, x, y, z, c = 0x3d6f7a) { Cy(g, .037, .032, .085, C(c, .3), x, y + .043, z); To(g, .025, .007, C(c, .3), x + .043, y + .045, z); },
  plate(g, x, y, z, food) {
    La(g, [[0, .004], [.07, .004], [.115, .018], [.115, .024], [.07, .011], [0, .011]], china, x, y, z);
    if (food) for (let i = 0; i < 4; i++) Sp(g, .025, C(pick([0xc98a50, 0xb03028, 0x5a8a45, 0xe0b050]), .6), x + R(-.04, .04), y + .03, z + R(-.04, .04));
  },
  loaf(g, x, y, z, ry = 0) {
    const o = grp(g, x, y, z, ry);
    Sp(o, .11, M('plaster', 0xc08040, 0xe0b070), 0, .055, 0, 1.5, .6, .8);
    for (let i = -1; i < 2; i++) B(o, .015, .01, .12, C(0xefcf95), i * .07, .12, 0, .4);
  },
  bowl(g, x, y, z, c = 0x4a6f86, f = [0xb8402e, 0xd98a30, 0x86a040]) {
    La(g, [[0, .0], [.06, 0], [.15, .08], [.14, .085], [.05, .015], [0, .015]], C(c, .3), x, y, z);
    for (let i = 0; i < 7; i++) Sp(g, .042, C(pick(f), .4), x + Math.cos(i * 1.05) * .07 * (i ? 1 : 0), y + .075 + (i ? 0 : .045), z + Math.sin(i * 1.05) * .07 * (i ? 1 : 0));
  },
  jar(g, x, y, z, c, s = 1) {
    Cy(g, .045 * s, .045 * s, .11 * s, C(c, .15), x, y + .055 * s, z);
    Cy(g, .047 * s, .047 * s, .02 * s, cloth(pick([0xb03a30, 0xe8dfc8, 0x3f6a8a])), x, y + .12 * s, z);
  },
  pan(g, x, y, z, r = .13, m = copper) { Cy(g, r, r * .9, .05, m, x, y, z, Math.PI / 2); B(g, .025, .2, .012, iron, x, y + r + .09, z); },
  kitchen(g, x, z, len, c, top = 0x9c7a52, up = true) {
    const o = grp(g, x, 0, z), m = M('paint', c, c, { roughness: .5 }), n = Math.max(3, Math.round(len / .55)), w = len / n;
    B(o, len, .1, .5, dark, 0, .05, -.03);
    for (let i = 0; i < n; i++) {
      const q = -len / 2 + w * (i + .5), st = i == n - 1;
      if (st) {
        B(o, w - .02, .78, .58, iron, q, .49, 0);
        B(o, w - .12, .4, .02, C(0x140d0a, .15), q, .42, .3);
        Cy(o, .012, .012, w - .1, brass, q, .68, .34, 0, Math.PI / 2);
        for (const a of [-1, 1]) for (const b of [-1, 1]) Cy(o, .08, .08, .015, dark, q + a * .12, .945, b * .13);
        La(o, [[0, 0], [.1, 0], [.11, .13], [.1, .14], [0, .14]], pick([copper, C(0xb03a30, .3), C(0x3f6a7a, .3)]), q - .12, .95, -.13);
        To(o, .03, .006, iron, q - .12, 1.12, -.13);
        continue;
      }
      B(o, w - .015, .78, .54, m, q, .49, 0);
      if (i % 3 == 1) for (let k = 0; k < 3; k++) {
        B(o, w - .06, .22, .02, m, q, .24 + k * .245, .275);
        Sp(o, .016, brass, q, .24 + k * .245, .3);
      } else { B(o, w - .06, .7, .02, m, q, .49, .275); B(o, w - .17, .56, .012, m, q, .49, .285); Sp(o, .016, brass, q + w * .33, .6, .3); }
    }
    B(o, len + .03, .045, .62, wood(top), 0, .915, .01);
    const sx = -len / 2 + w * 1.5;
    B(o, .46, .03, .36, china, sx, .935, .03);
    B(o, .38, .012, .28, C(0xc9cfd0, .1), sx, .952, .03);
    Tube(o, [[sx, .93, -.17], [sx, 1.2, -.17], [sx, 1.24, -.08], [sx, 1.17, -.03]], .013, brass);
    P.loaf(o, len / 2 - w - .25, .94, .1, .3);
    P.jar(o, -len / 2 + .1, .94, -.12, 0xd8c08a, 1.4);
    P.jar(o, -len / 2 + .24, .94, -.14, 0x7a4a30, 1.2);
    if (up) {
      B(o, .75, .035, .22, wood(top), -len / 2 + .4, 1.62, -.18);
      for (let i = 0; i < 6; i++) P.jar(o, -len / 2 + .1 + i * .115, 1.64, -.18, pick([0xa84030, 0xd9a03c, 0x7a9a4a, 0x6a3a4a]), R(.9, 1.3));
      for (let i = 0; i < 4; i++) P.mug(o, -len / 2 + .12 + i * .17, 1.49, -.12, pick([0x3d6f7a, 0xb5653f, 0xe8dfc8]));
    }
    return o;
  },
  fridge(g, x, z, c = 0xe9e5d8) {
    const o = grp(g, x, 0, z), m = C(c, .25);
    B(o, .72, 1.75, .64, m, 0, .9, 0, 0, 0, 0, .09);
    B(o, .7, .012, .02, dark, 0, 1.25, .318);
    for (const y of [1.4, 1.02]) B(o, .03, .22, .04, steel, -.28, y, .35);
    B(o, .12, .15, .004, paper, .1, 1.45, .325, 0, 0, .08);
    B(o, .1, .1, .004, C(0xe0b050), .02, 1.05, .325, 0, 0, -.1);
    return o;
  },
  dresser(g, x, z, ry, c = 0x6e4a2e, w = 1.3) {
    const o = grp(g, x, 0, z, ry), m = wood(c);
    B(o, w, .85, .44, m, 0, .47, 0);
    for (const a of [-1, 1]) {
      B(o, w / 2 - .06, .5, .02, m, a * w / 4, .36, .225);
      B(o, w / 2 - .06, .17, .02, m, a * w / 4, .75, .225);
      Sp(o, .018, brass, a * .07, .4, .245);
      Sp(o, .018, brass, a * w / 4, .75, .245);
    }
    B(o, w + .05, .04, .48, m, 0, .91, 0);
    B(o, w, 1, .03, m, 0, 1.42, -.19);
    for (const a of [-1, 1]) B(o, .03, 1, .22, m, a * (w / 2 - .015), 1.42, -.1);
    for (let i = 0; i < 3; i++) {
      B(o, w, .025, .22, m, 0, 1.25 + i * .33, -.1);
      if (i < 2) for (let k = 0; k < 5; k++) {
        const p = grp(o, -w / 2 + .15 + k * (w - .3) / 4, 1.38 + i * .33, -.13);
        p.rotation.x = 1.35;
        P.plate(p, 0, 0, 0);
        Cy(p, .05, .05, .004, C(pick([0x3f6a8a, 0xb03a30, 0x5a8a45])), 0, .013, 0);
      }
    }
    B(o, w + .08, .06, .28, m, 0, 1.95, -.09);
    P.vase(o, -.35, .93, .05, 0x3d6f7a, 1, [0xe0b050, 0xf0e8d8]);
    P.bowl(o, .25, .93, .04);
    return o;
  },
  sideboard(g, x, z, c = 0x6e4a2e, w = 1.5) {
    const o = grp(g, x, 0, z), m = wood(c);
    B(o, w, .7, .42, m, 0, .47, 0);
    B(o, w + .06, .04, .47, m, 0, .84, 0);
    for (let i = 0; i < 3; i++) {
      const q = (i - 1) * w / 3;
      B(o, w / 3 - .05, .58, .02, m, q, .46, .215);
      B(o, w / 3 - .17, .44, .012, m, q, .46, .228);
      Sp(o, .017, brass, q + .14, .5, .24);
    }
    for (const a of [-1, 1]) Cy(o, .03, .02, .14, m, a * (w / 2 - .08), .06, .14);
    return o;
  },
  fire(g, x, z, ry, k = 'stone', c = 0x9a9184, li = 9) {
    const o = grp(g, x, 0, z, ry), m = k == 'tile' ? M('tile', c, 0xf0ead8, { roughness: .25 }) : k == 'plaster' ? M('plaster', c) : M(k, c, 0xb8ad98);
    for (const a of [-1, 1]) Bn(o, .34, 1.1, .5, m, a * .55, .55, 0);
    Bn(o, 1.44, .3, .5, m, 0, 1.15, 0);
    B(o, 1.64, .09, .62, wood(0x5a3c24), 0, 1.35, .03);
    Bn(o, 1.1, P.top - 1.37, .36, m, 0, (P.top + 1.37) / 2, -.06);
    Bn(o, .78, 1, .04, C(0x1d1613, 1), 0, .5, -.22);
    B(o, 1.6, .06, .85, M('flag', 0x847c70), 0, .03, .18);
    for (let i = 0; i < 3; i++) Cy(o, .05, .05, .5, wood(0x3a2616), 0, .13 + (i == 2 ? .08 : 0), i == 2 ? 0 : i * .13 - .06, 0, 1.57 + R(-.15, .15), 10);
    for (let i = 0; i < 9; i++) {
      const h = R(.14, .36);
      add(o, new THREE.ConeGeometry(.05, h, 8), glow(pick([0xff7a1a, 0xffa030, 0xffd060]), 3.4), R(-.19, .19), .18 + h / 2, R(-.06, .08)).castShadow = false;
    }
    lamp(o, 0, .55, .32, 0xff7a30, li, 7);
    return o;
  },
  stove(g, x, z, ry) {
    const o = grp(g, x, 0, z, ry);
    B(o, .55, .62, .45, iron, 0, .47, 0, 0, 0, 0, .04);
    B(o, .62, .04, .52, iron, 0, .8, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) Cy(o, .02, .03, .17, iron, a * .22, .08, b * .17);
    B(o, .34, .28, .01, glow(0xff7a20, 2.6), 0, .46, .228);
    for (const a of [-1, 0, 1]) B(o, .012, .3, .02, iron, a * .1, .46, .238);
    Cy(o, .07, .07, P.top - .8, iron, 0, (P.top + .8) / 2, -.08);
    La(o, [[0, 0], [.1, 0], [.11, .1], [.04, .14], [0, .15]], copper, .12, .82, .05);
    B(o, 1, .05, 1, M('flag', 0x7b746a), 0, .025, .1);
    for (let i = 0; i < 5; i++) Cy(o, .05, .05, .34, wood(0x7a5636), -.62 + (i % 3) * .1, .07 + Math.floor(i / 3) * .09, .1, 1.57);
    lamp(o, 0, .5, .6, 0xff7a30, 5, 6);
    return o;
  },
  rug(g, x, z, w, d, m, edge = 0xe8dfc8) {
    B(g, w, .014, d, m, x, .018, z, 0, 0, 0, .006);
    for (const a of [-1, 1]) for (let i = 0; i < d / .1; i++) B(g, .07, .006, .05, cloth(edge), x + a * (w / 2 + .03), .014, z - d / 2 + .05 + i * .1, R(-.15, .15), 0, 0, .002);
  },
  rround(g, x, z, r, cs) {
    cs.forEach((c, i) => Cy(g, r * (1 - i / cs.length), r * (1 - i / cs.length), .012 + i * .003, cloth(c), x, .014, z, 0, 0, 48));
  },
  pendant(g, x, y, z, c = 0xe8d8b0, k = 0, li = 9) {
    const o = grp(g, x, y, z);
    Cy(o, .006, .006, P.top - y - .1, dark, 0, (P.top - y - .1) / 2 + .1, 0);
    const sh = C(c, .8, { side: THREE.DoubleSide, emissive: c, emissiveIntensity: .35 });
    if (k == 0) add(o, new THREE.CylinderGeometry(.09, .24, .2, 28, 1, true), sh);
    else if (k == 1) add(o, new THREE.SphereGeometry(.19, 24, 12, 0, 6.3, 0, 1.6), sh);
    else {
      To(o, .3, .018, iron, 0, 0, 0, 1.57);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        Cy(o, .015, .015, .1, china, Math.cos(a) * .3, .06, Math.sin(a) * .3);
        Sp(o, .018, glow(0xffc060, 8), Math.cos(a) * .3, .135, Math.sin(a) * .3, 1, 1.7, 1);
      }
    }
    if (k < 2) Sp(o, .045, glow(0xffd9a0, 6), 0, -.03, 0);
    lamp(o, 0, -.12, 0, 0xffbd78, li, 10, true);
    o.traverse(q => { if (q.isMesh) q.castShadow = false; });
    return o;
  },
  tlamp(g, x, y, z, c = 0xe0b878, li = 1.6) {
    const o = grp(g, x, y, z);
    La(o, [[0, 0], [.07, 0], [.07, .015], [.025, .04], [.045, .12], [.012, .2], [0, .2]], brass);
    add(o, new THREE.CylinderGeometry(.06, .13, .16, 24, 1, true), C(c, .9, {
      side: THREE.DoubleSide,
      emissive: c,
      emissiveIntensity: .9
    }), 0, .28, 0).castShadow = false;
    lamp(o, 0, .3, .05, 0xffb468, li, 5);
    return o;
  },
  flamp(g, x, z, c = 0xe0b878) {
    Cy(g, .14, .16, .03, brass, x, .015, z);
    Cy(g, .012, .012, 1.4, brass, x, .7, z);
    const o = grp(g, x, 1.2, z, 0, 1.7);
    add(o, new THREE.CylinderGeometry(.07, .14, .17, 24, 1, true), C(c, .9, {
      side: THREE.DoubleSide,
      emissive: c,
      emissiveIntensity: .8
    }), 0, .15, 0).castShadow = false;
    lamp(g, x, 1.45, z, 0xffb468, 3, 5);
  },
  pic(g, x, y, z, ry, w = .5, h = .4, k = 0, fr = 0x54371f) {
    const o = grp(g, x, y, z, ry);
    B(o, w + .08, h + .08, .035, wood(fr), 0, 0, 0);
    const sky = [[0xf0d8a8, 0xa8c4c8], [0xf3b27a, 0x7a6a90], [0xdfe8e0, 0x8fb8d0], [0xefe6cf, 0xefe6cf]][k % 4], X = w / 2, Y = h / 2, q = [[-X, -Y, X, -Y, X, Y, -X, Y, ...sky, 0]];
    if (k % 4 == 3) for (let i = 0; i < 6; i++) {
      const u = (i / 5 - .5) * w * .7, v = Y * R(.1, .6), s = w * .055, c = pick([0xb8402e, 0xd99a30, 0x6a5a90]);
      q.push([-.006, -Y * .85, .006, -Y * .85, u + .006, v, u - .006, v, 0x4f7a40, 0x4f7a40, 1], [u - s, v, u, v - s, u + s, v, u, v + s, c, c, 2]);
    } else [[.5, 0x8aa08a], [.62, 0x6a8a55], [.76, 0x48683a]].forEach(([p, c], n) => {
      const top = i => Y - h * (p + .09 * Math.sin(i * 26 / 38 + p * 30 + k));
      for (let i = 0; i < 10; i++) { const a = -X + w * i / 10, b = a + w / 10; q.push([a, -Y, b, -Y, b, top(i + 1), a, top(i), c, c, n + 1]); }
    });
    paint(o, q, 0, 0, .0195);
    return o;
  },
  bed(g, x, z, w, m, c = 0x6e4a2e, ry = 0) {
    const o = grp(g, x, 0, z, ry), f = wood(c);
    B(o, w, .22, 2, f, 0, .28, 0);
    for (const a of [-1, 1]) {
      Cy(o, .04, .035, 1.15, f, a * w / 2, .57, -1);
      Sp(o, .05, f, a * w / 2, 1.18, -1);
      Cy(o, .04, .035, .7, f, a * w / 2, .35, 1);
      Sp(o, .05, f, a * w / 2, .73, 1);
    }
    B(o, w, .55, .05, f, 0, .82, -1);
    B(o, w, .28, .05, f, 0, .48, 1);
    B(o, w - .08, .24, 1.9, cloth(0xf0ebdc), 0, .47, 0, 0, 0, 0, .09);
    B(o, w - .02, .16, 1.32, m, 0, .555, .27, 0, 0, 0, .075);
    B(o, w - .04, .06, .28, cloth(0xf5f0e4), 0, .62, -.42, 0, 0, 0, .03);
    for (const a of w > 1.2 ? [-1, 1] : [0]) B(o, w > 1.2 ? w / 2 - .14 : w - .25, .16, .38, cloth(0xf5f0e4), a * w / 4, .66, -.72, 0, .25, 0, .075);
    return o;
  },
  tub(g, x, z, ry, c = 0xf3efe4) {
    const o = grp(g, x, 0, z, ry);
    const p = [[0, .12], [.3, .13], [.36, .25], [.4, .56], [.43, .6], [.41, .62], [.38, .58], [.33, .25], [.27, .18], [0, .17]];
    const q = La(o, p, C(c, .18));
    q.scale.x = 2;
    const wt = Cy(o, .37, .37, .01, C(0x8fc0c4, .05, { metalness: .1 }), 0, .47, 0);
    wt.scale.x = 2;
    for (let i = 0; i < 9; i++) Sp(o, R(.03, .07), C(0xffffff, .3), R(-.6, .2), .48, R(-.2, .2), 1, .6, 1);
    for (const a of [-1, 1]) for (const b of [-1, 1]) Sp(o, .06, brass, a * .5, .08, b * .2);
    Tube(o, [[.88, 0, 0], [.88, .75, 0], [.8, .84, 0], [.7, .78, 0]], .016, brass);
  },
  basin(g, x, z, ry, c = 0x3d6f7a) {
    const o = grp(g, x, 0, z, ry), m = M('paint', c);
    B(o, .8, .72, .45, m, 0, .4, 0);
    for (const a of [-1, 1]) { B(o, .35, .6, .02, m, a * .19, .4, .23); Sp(o, .015, brass, a * .05, .45, .25); }
    B(o, .86, .04, .5, china, 0, .78, 0);
    La(o, [[0, .02], [.1, .02], [.19, .12], [.2, .12], [.12, 0], [0, 0]], china, 0, .8, 0);
    Tube(o, [[0, .8, -.2], [0, 1.02, -.2], [0, 1.02, -.08]], .012, brass);
    Cy(o, .3, .3, .02, brass, 0, 1.55, -.215, Math.PI / 2, 0, 40);
    Cy(o, .27, .27, .024, C(0xdfe8ea, .03, { metalness: 1 }), 0, 1.55, -.213, Math.PI / 2, 0, 40);
  },
  loo(g, x, z, ry) {
    const o = grp(g, x, 0, z, ry);
    La(o, [[0, 0], [.12, 0], [.11, .15], [.2, .36], [.2, .4], [0, .4]], china, 0, 0, .08);
    Cy(o, .21, .21, .035, wood(0x8a6540), 0, .42, .08);
    B(o, .4, .34, .17, china, 0, .6, -.2, 0, 0, 0, .04);
  },
  rail(g, x, z, L, ry) {
    const o = grp(g, x, 0, z, ry);
    B(o, L, .05, .07, wood(0x54371f), 0, .95, 0);
    for (let i = 0; i <= L / .14; i++) Cy(o, .015, .015, .92, wood(0x9c7a52), -L / 2 + i * .14, .47, 0, 0, 0, 8);
  },
  stairs(g, x, z0, w, c = 0x9c7a52, runner) {
    for (let i = 0; i < 10; i++) {
      const top = .305 * (i + 1), z = z0 - .66 * i;
      B(g, w, top - .04, .64, M('paint', 0xeae2d0), x, top / 2 - .02, z);
      B(g, w + .03, .04, .69, wood(c), x, top - .02, z + .02);
      if (runner) { B(g, w * .6, .012, .69, runner, x, top + .003, z + .02); B(g, w * .6, .27, .012, runner, x, top - .15, z + .335); }
    }
    for (let i = 0; i < 10; i++) Cy(g, .017, .017, .85, wood(0x54371f), x + w / 2 - .03, .305 * (i + 1) + .42, z0 - .66 * i, 0, 0, 8);
    const a = Math.atan2(3.05 - .305, 5.94);
    B(g, .06, .06, Math.hypot(5.94, 2.745) + .3, wood(0x54371f), x + w / 2 - .03, .305 * 5.5 + .87, z0 - 2.97, 0, a);
  }
});
const board = (g, w, h, c = 0x7a5636) => B(g, w, h, .03, wood(c), 0, 0, 0);
const clock = (g, x, y, r, c, a) => {
  Cy(g, r, r, .05, wood(c), x, y, 0, Math.PI / 2, 0, 36);
  Cy(g, r * .84, r * .84, .054, paper, x, y, 0, Math.PI / 2, 0, 36);
  for (let i = 0; i < 12; i++) B(g, .008, r * .13, .004, dark, x + Math.sin(i * .5236) * r * .7, y + Math.cos(i * .5236) * r * .7, .03, 0, 0, -i * .5236);
  B(g, .012, r * .55, .005, dark, x + Math.sin(a) * r * .25, y + Math.cos(a) * r * .25, .033, 0, 0, -a);
  B(g, .014, r * .38, .005, dark, x + Math.sin(a * 3) * r * .17, y + Math.cos(a * 3) * r * .17, .036, 0, 0, -a * 3);
};
const shelfW = (g, w, y, c = 0x7a5636) => {
  B(g, w, .03, .2, wood(c), 0, y, .1);
  for (const a of [-1, 1]) B(g, .025, .12, .14, wood(c), a * (w / 2 - .12), y - .07, .08);
};
const fish = (g, x, y, z, c, s = 1, ry = 0) => {
  const o = grp(g, x, y, z, ry, s);
  Sp(o, .1, C(c, .3), 0, 0, 0, 1.8, .7, .35);
  add(o, new THREE.ConeGeometry(.07, .12, 4), C(c, .3), -.21, 0, 0, 0, 0, -1.57).scale.z = .3;
  Sp(o, .012, dark, .12, .02, .03);
};
const cat = (g, x, y, z, ry, c) => {
  const o = grp(g, x, y, z, ry), m = M('thatch', c);
  Sp(o, .13, m, 0, .13, -.04, .85, 1.1, 1.05);
  Sp(o, .085, m, 0, .33, .05);
  for (const a of [-1, 1]) {
    add(o, new THREE.ConeGeometry(.03, .06, 6), m, a * .045, .41, .05);
    Cy(o, .024, .024, .16, m, a * .05, .08, .08);
    Sp(o, .012, C(0x8fae3a, .2), a * .035, .345, .125);
  }
  Tube(o, [[.05, .05, -.14], [.22, .04, -.08], [.24, .05, .08]], .022, m);
};
const guitar = (g, x, y, z, rz, c) => {
  const o = grp(g, x, y, z);
  o.rotation.z = rz;
  const m = C(c, .25);
  for (const [r, q] of [[.17, 0], [.13, .22]]) Cy(o, r, r, .08, m, 0, q, 0, Math.PI / 2, 0, 32);
  Cy(o, .05, .05, .083, dark, 0, .14, 0, Math.PI / 2);
  B(o, .05, .55, .03, wood(0x3a2616), 0, .55, .035);
  B(o, .08, .13, .025, wood(0x3a2616), 0, .88, .03);
  for (let i = -1; i < 2; i++) B(o, .003, .85, .003, steel, i * .012, .4, .055);
};
Object.assign(S, {
  clocks: {
    f(g) {
      const m = wood(0x5a2f1c);
      B(g, .5, .45, .32, m, 0, .23, 0);
      B(g, .36, 1.05, .24, m, 0, .97, 0);
      B(g, .24, .85, .02, dark, 0, .97, .12);
      Cy(g, .075, .075, .015, brass, .03, .75, .135, Math.PI / 2);
      B(g, .012, .5, .01, brass, .015, 1.05, .135);
      B(g, .5, .5, .3, m, 0, 1.75, 0);
      const o = grp(g, 0, 0, .14);
      clock(o, 0, 1.75, .2, 0x5a2f1c, 1);
      add(g, new THREE.ConeGeometry(.36, .2, 4), m, 0, 2.1, 0, .785).scale.z = .6;
    },
    w(g) {
      clock(g, -.4, .15, .22, 0x5a2f1c, .9);
      clock(g, .12, .3, .15, 0x9c7a52, .95);
      clock(g, .45, -.02, .19, 0x3d6f7a, .92);
      clock(g, .05, -.18, .12, 0xb8924a, .9);
    },
    t(g) {
      B(g, .22, .05, .16, wood(0x5a2f1c), 0, .025, 0);
      const o = grp(g, 0, .03, .02);
      clock(o, 0, .12, .11, 0x5a2f1c, .9);
      for (let i = 0; i < 4; i++) Cy(g, R(.012, .03), .02, .006, brass, .2 + R(-.05, .05), .004, R(-.1, .1), 0, 0, 10);
    }
  },
  jam: {
    f(g) {
      P.shelf(g, 0, 0, 0, 0x8a6540, 1.2, 5, (o, y, i, w) => {
        for (let k = 0; k < 9; k++) P.jar(o, -w / 2 + .12 + k * .12, y, R(-.02, .04), [0xa02838, 0xd9862c, 0x5a2a4a, 0xc9a23a, 0x7a9a3a][i], 1.15 + (i % 2) * .5);
      });
    },
    w(g) {
      shelfW(g, 1.2, 0);
      for (let i = 0; i < 8; i++) P.jar(g, -.48 + i * .137, .015, .1, pick([0xa02838, 0xd9862c, 0x5a2a4a]), 1.2);
      P.pan(g, -.3, -.4, .05, .15);
      P.pan(g, .2, -.38, .05, .11);
    },
    t(g) { P.bowl(g, 0, 0, 0, 0xe8dfc8, [0xa02838, 0xc03a48]); P.jar(g, .22, 0, .05, 0xa02838, 1.2); P.jar(g, -.2, 0, .08, 0xd9862c, 1.2); }
  },
  books: {
    f(g) {
      P.shelf(g, 0, 0, 0, 0x4a3020, 1.3, 6);
      for (let i = 0; i < 6; i++) B(g, .24, .04, .17, C(pick(books), .7), .45, .02 + i * .041, .42, R(-.4, .4));
    },
    w(g) {
      shelfW(g, 1.3, -.15, 0x4a3020);
      P.bookrow(g, 0, -.135, .1, 1.2);
      shelfW(g, 1.3, .25, 0x4a3020);
      P.bookrow(g, -.15, .265, .1, .9);
      P.vase(g, .5, .265, .1, 0xb5653f, .8);
    },
    t(g) {
      for (let i = 0; i < 4; i++) B(g, .22, .035, .16, C(books[i], .7), -.08, .018 + i * .036, 0, i * .25);
      for (const a of [-1, 1]) B(g, .14, .012, .2, paper, .22 + a * .068, .015, .05, 0, 0, a * .12);
    }
  },
  chess: {
    f(g) {
      P.stool(g, -.5, .2);
      P.round(g, 0, 0, .4, 0x54371f);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        const c = (i + j) % 2;
        B(g, .06, .012, .06, wood(c ? 0x3a2616 : 0xdcc294), (i - 3.5) * .06, .785, (j - 3.5) * .06, 0, 0, 0, .002);
        if (j < 2 || j > 5) {
          const h = j == 0 || j == 7 ? R(.07, .11) : .055;
          La(g, [[0, 0], [.02, 0], [.009, h * .5], [.013, h * .75], [0, h]], C(j < 4 ? 0x2a1a10 : 0xeadfc0, .35), (i - 3.5) * .06, .79, (j - 3.5) * .06);
        }
      }
      P.stool(g, .5, .25);
    },
    w(g) {
      P.pic(g, -.35, .1, 0, 0, .5, .38, 1);
      shelfW(g, .55, -.1);
      for (let i = 0; i < 3; i++) { La(g, [[0, 0], [.05, 0], [.015, .04], [.06, .15], [.05, .15], [0, .06]], brass, -.17 + i * .17, -.085, .1); }
      g.children.slice(-3).forEach(o => o.position.x += .0);
    },
    t(g) { P.mug(g, 0, 0, 0, 0x7a2f2a); B(g, .3, .02, .2, paper, .2, .01, 0, .3); }
  },
  herbs: {
    f(g) {
      const m = wood(0x8a6540);
      for (let i = 0; i < 3; i++) {
        B(g, 1.1, .035, .28, m, 0, .35 + i * .4, -.2 + 0 * i);
        for (let k = 0; k < 4; k++) {
          const o = grp(g, -.4 + k * .27, .37 + i * .4, -.18, 0, .62);
          La(o, [[0, 0], [.1, 0], [.14, .2], [.12, .2], [0, .18]], terra);
          bush(o, 0, .3, 0, .15, pick([0x5a8a45, 0x7a9a5a, 0x4a7a4a, 0x8a9a6a]), 150, 1, .045);
        }
      }
      for (const a of [-1, 1]) B(g, .05, 1.25, .28, m, a * .53, .62, -.2);
    },
    w(g) {
      B(g, 1.3, .04, .04, wood(0x54371f), 0, .35, .08);
      for (let i = 0; i < 6; i++) {
        const x = -.52 + i * .21, c = pick([0x7a8a4a, 0x8a7aa0, 0x9a8a50, 0x6a8a5a]);
        Cy(g, .02, .02, .1, C(0xc9b080), x, .27, .08);
        scatter(g, 90, o => {
          const t = R();
          o.position.set(x + R(-.08, .08) * t, .24 - t * .32, .08 + R(-.05, .05) * t);
          o.rotation.set(R(-.4, .4), R(3), 3.1 + R(-.5, .5));
          o.scale.setScalar(.04);
        }, c);
      }
    },
    t(g) {
      Cy(g, .09, .06, .1, M('stone', 0xb8b0a0), 0, .05, 0);
      Cy(g, .02, .03, .17, M('stone', 0xb8b0a0), .04, .13, 0, 0, -.5);
      scatter(g, 40, o => { o.position.set(R(.12, .3), .01, R(-.08, .08)); o.rotation.set(-1.5, 0, R(6)); o.scale.setScalar(.04); }, 0x5a8a45);
    }
  },
  piano: {
    f(g) {
      const m = C(0x4a2416, .2);
      B(g, 1.35, 1.15, .34, m, 0, .6, -.12, 0, 0, 0, .02);
      B(g, 1.35, .1, .3, m, 0, .68, .18);
      B(g, 1.22, .02, .13, china, 0, .74, .24);
      for (let i = 0; i < 22; i++) if (![2, 6].includes(i % 7)) B(g, .026, .025, .08, dark, -.57 + i * .054, .757, .215);
      for (const a of [-1, 1]) B(g, .06, .65, .08, m, a * .62, .33, .28);
      B(g, .34, .24, .012, paper, 0, 1, .07, 0, -.15);
      P.tlamp(g, -.5, 1.18, -.1, 0x5a8a6a, 1);
      P.stool(g, 0, .68, 0x3a2616);
    },
    w(g) { P.pic(g, 0, .3, 0, 0, .7, .45, 1); },
    t(g) { for (let i = 0; i < 4; i++) B(g, .2, .004, .28, paper, i * .04, .004 + i * .004, 0, i * .3); }
  },
  family: {
    f(g) {
      const m = wood(0xb08a5c);
      for (const a of [-1, 1]) for (const b of [-1, 1]) Cy(g, .02, .02, .75, m, a * .2, .37, b * .17 + .02, b * .1, -a * .1, 8);
      B(g, .36, .04, .34, m, 0, .72, 0);
      B(g, .36, .4, .03, m, 0, .95, -.17);
      B(g, .42, .03, .22, m, 0, .92, .22);
      P.bowl(g, .02, .94, .22, 0x5a9ab0, [0xe0b050]);
      Sp(g, .11, C(0xb03a30, .4), -.5, .11, .25);
      for (let i = 0; i < 5; i++) B(g, .1, .1, .1, C([0xb03a30, 0x3f6a8a, 0xe0b050, 0x5a8a45, 0xd98a30][i], .5), .45 + (i % 2) * .12 * (i < 4 ? 1 : .5), .05 + Math.floor(i / 2) * .101, .3, i);
    },
    w(g) {
      for (let i = 0; i < 6; i++) {
        const o = grp(g, (i % 3 - 1) * .4, i < 3 ? .2 : -.17, .002);
        B(o, .28, .28, .005, paper, 0, 0, 0, 0, 0, R(-.08, .08));
        Sp(o, .05, C(pick([0xe0b050, 0xb03a30]), .9), -.05, .04, .005, 1, 1, .1);
        B(o, .1, .08, .006, C(0x3f6a8a), .05, -.05, .004);
        B(o, .24, .02, .006, C(0x5a8a45), 0, -.1, .005);
      }
    },
    t(g) { P.bowl(g, 0, 0, 0, 0xb5653f); P.mug(g, .22, 0, .1, 0xe0b050); P.mug(g, -.22, 0, .08, 0x5a8a45); }
  },
  fishing: {
    f(g) {
      for (let i = 0; i < 4; i++) {
        const x = -.35 + i * .2;
        Cy(g, .006, .016, 2.3, wood(0x9c7a52), x, 1.12, -.1, -.08, 0, 8);
        Cy(g, .035, .035, .04, brass, x, .45, 0, 0, 1.57);
      }
      Cy(g, .27, .22, .36, M('weave', 0xa8845a), .38, .18, .1);
      fish(g, .38, .38, .1, 0x8aa0a8, 1, .4);
      fish(g, .4, .4, .2, 0xa89878, .9, 2.8);
      for (const a of [0, 1]) {
        Cy(g, .065, .06, .38, C(0x3a4a34, .4), -.42 + a * .17, .22, .35);
        Sp(g, .08, C(0x3a4a34, .4), -.42 + a * .17, .05, .42, .85, .6, 1.5);
      }
    },
    w(g) {
      board(g, .95, .34);
      fish(g, .02, 0, .06, 0x6f8a78, 2.1);
      for (let i = 0; i < 6; i++) Sp(g, .045, C([0xb03a30, 0xf0ead8][i % 2], .5), -.5 + i * .2, .33 - Math.sin(i / 5 * 3.14) * .08, .03);
    },
    t(g) {
      B(g, .3, .06, .2, C(0x3f6a4a, .4), 0, .03, 0);
      for (let i = 0; i < 4; i++) Sp(g, .018, C(pick([0xb03a30, 0xe0b050]), .3), .22, .018, -.08 + i * .05);
    }
  },
  loom: {
    f(g) {
      const m = wood(0xb08a5c);
      for (const a of [-1, 1]) {
        B(g, .07, 1.6, .07, m, a * .58, .8, -.1);
        B(g, .07, .07, .6, m, a * .58, .5, .15);
        B(g, .07, .5, .07, m, a * .58, .25, .4);
      }
      for (const y of [1.55, .5]) Cy(g, .045, .045, 1.15, m, 0, y, y > 1 ? -.1 : .2, 0, 1.57);
      for (let i = 0; i < 40; i++) Cy(g, .0025, .0025, 1.12, C(0xe8dfc8), -.45 + i * .023, 1.02, .05, -.28, 0, 4);
      B(g, .92, .52, .015, M('kilim', 0xa83a2e, 0xe8d8b0), 0, .77, .13, 0, -.28);
      for (let i = 0; i < 5; i++) Sp(g, .08, M('thatch', [0xa83a2e, 0x3f6a7a, 0xe0b050, 0x5a7a45, 0xe8dfc8][i]), .2 + i * .1 - (i > 2 ? .25 : 0), .08 + (i > 2 ? .13 : 0), .62);
    },
    w(g) { Cy(g, .015, .015, 1.25, wood(0x54371f), 0, .38, .03, 0, 1.57); B(g, 1.1, .72, .012, M('kilim', 0x2f4f6a, 0xe0b878), 0, .01, .03); },
    t(g) { for (let i = 0; i < 3; i++) Sp(g, .06, M('thatch', [0xa83a2e, 0x3f6a7a, 0xe0b050][i]), i * .13 - .13, .06, i % 2 * .08); }
  },
  easel: {
    f(g) {
      const m = wood(0xb08a5c);
      for (const a of [-1, 1]) Cy(g, .018, .018, 1.75, m, a * .22, .87, .08, -.1, a * .13, 8);
      Cy(g, .018, .018, 1.7, m, 0, .84, -.2, .22, 0, 8);
      B(g, .7, .04, .08, m, 0, .72, .16);
      const o = P.pic(g, 0, 1.08, .13, 0, .72, .6, 0, 0xe8dfc8);
      o.rotation.x = -.1;
      for (let i = 0; i < 3; i++) B(g, .5, .4, .025, paper, .55, .2, -.05 + i * .05, .3, -.15);
    },
    w(g) {
      P.pic(g, -.42, .1, 0, 0, .38, .48, 3);
      P.pic(g, .08, .2, 0, 0, .42, .3, 1);
      P.pic(g, .1, -.2, 0, 0, .3, .24, 2);
      P.pic(g, .5, .05, 0, 0, .26, .34, 3);
    },
    t(g) {
      const o = Cy(g, .15, .15, .012, wood(0xb08a5c), 0, .01, 0);
      o.scale.x = 1.3;
      for (let i = 0; i < 6; i++) Sp(g, .02, C([0xb03a30, 0x3f6a8a, 0xe0b050, 0x5a8a45, 0xf5f0e4, 0x6a4a80][i], .3), Math.cos(i) * .11, .02, Math.sin(i) * .09, 1, .5, 1);
      Cy(g, .04, .035, .12, china, .28, .06, 0);
      for (let i = 0; i < 4; i++) Cy(g, .005, .005, .2, wood(0x9c7a52), .28 + R(-.02, .02), .16, 0, R(-.2, .2), R(-.2, .2), 6);
    }
  },
  cheese: {
    f(g) {
      P.shelf(g, 0, 0, 0, 0xa8845a, 1.2, 4, (o, y, i, w) => {
        for (let k = 0; k < 3; k++) for (let q = 0; q < 1 + (i + k) % 2; q++) Cy(o, .15, .15, .1, M('plaster', pick([0xd9b050, 0xe8d49a, 0xb8703a]), 0xf0e0b0), -w / 2 + .23 + k * .37, y + .05 + q * .102, .01);
      });
    },
    w(g) {
      shelfW(g, 1.1, -.05);
      for (let k = 0; k < 4; k++) Cy(g, .1, .1, .09, M('plaster', pick([0xd9b050, 0xe8d49a]), 0xf0e0b0), -.4 + k * .26, .01, .11);
      P.pan(g, -.2, -.42, .05, .14, steel);
    },
    t(g) {
      B(g, .36, .02, .22, wood(0x7a5636), 0, .01, 0);
      add(g, new THREE.CylinderGeometry(.13, .13, .09, 24, 1, false, 0, 4.7), M('plaster', 0xe0b850, 0xf0e0b0), -.02, .065, 0);
      P.loaf(g, .3, 0, .06, .5);
    }
  },
  cats: {
    f(g) {
      const m = M('weave', 0xc9ae86);
      Cy(g, .32, .32, .05, cloth(0x8a6a50), 0, .03, 0);
      Cy(g, .055, .055, 1.4, m, -.08, .7, 0);
      Cy(g, .25, .25, .06, cloth(0x8a6a50), .12, .72, .04);
      Cy(g, .28, .28, .07, cloth(0x8a6a50), -.08, 1.42, 0);
      cat(g, -.08, 1.46, 0, .3, 0xd98a3c);
      cat(g, .16, .75, .06, -.4, 0x5a5a60);
      cat(g, .55, 0, .35, -.6, 0xe8e0d0);
    },
    w(g) {
      for (let i = 0; i < 3; i++) { const o = grp(g, -.45 + i * .45, -.15 + i * .2, 0); shelfW(o, .36, 0); }
      cat(g, .45, .27, .1, -.5, 0x2c2a2c);
    },
    t(g) { Sp(g, .06, M('thatch', 0xb03a30), 0, .06, 0); P.mug(g, .2, 0, 0, 0xe8dfc8); }
  },
  bees: {
    f(g) {
      const c = M('weave', 0xd9ae5c);
      for (let i = 0; i < 6; i++) To(g, .3 - (i > 2 ? (i - 2) * .07 : 0), .055, c, -.25, .55 + i * .095, 0, 1.57);
      Sp(g, .09, c, -.25, 1.1, 0);
      B(g, .8, .06, .6, wood(0x8a6540), -.25, .46, 0);
      for (const a of [-1, 1]) for (const b of [-1, 1]) B(g, .06, .44, .06, wood(0x8a6540), -.25 + a * .32, .22, b * .22);
      Sp(g, .035, dark, -.25, .62, .33);
      for (let i = 0; i < 3; i++) P.jar(g, .38 + (i % 2) * .17, i == 2 ? .22 : 0, .2, 0xe09a20, 1.8);
    },
    w(g) {
      shelfW(g, 1.2, 0);
      for (let i = 0; i < 9; i++) P.jar(g, -.5 + i * .125, .015, .1, [0xe09a20, 0xc97a18, 0xf0b840][i % 3], 1.25);
      for (let i = 0; i < 7; i++) Cy(g, .085, .085, .02, wood([0xd9a040, 0xb8803a][i % 2]), i ? Math.cos(i * 1.047) * .155 : 0, .42 + (i ? Math.sin(i * 1.047) * .155 : 0), .015, Math.PI / 2, 0, 6);
    },
    t(g) { P.jar(g, 0, 0, 0, 0xe09a20, 1.7); P.loaf(g, .24, 0, 0, .3); P.vase(g, -.24, 0, 0, 0xe0b050, .9, [0xf0e8d8, 0xe0b050]); }
  },
  bread: {
    f(g) {
      const m = M('brick', 0xb06a48, 0xd0c0a8);
      Bn(g, 1.2, .8, .8, m, 0, .4, -.08);
      const o = Sp(g, .58, M('plaster', 0xe0cdb0, 0xc9a888), 0, .8, -.1, 1, .95, .72);
      Cy(g, .24, .24, .12, m, 0, .98, .24, Math.PI / 2);
      Cy(g, .18, .18, .125, glow(0xff7020, 1.6), 0, .98, .24, Math.PI / 2);
      B(g, 1.3, .06, .9, M('flag', 0x9a9184), 0, .8, -.05);
      Cy(g, .1, .1, 1.7, M('plaster', 0xe0cdb0), 0, 2.1, -.2);
      lamp(g, 0, 1.05, .6, 0xff8030, 3, 5);
      P.loaf(g, -.4, .83, .25, .4);
      P.loaf(g, .42, .83, .25, -.4);
    },
    w(g) {
      shelfW(g, 1.1, .05);
      for (let i = 0; i < 4; i++) P.loaf(g, -.4 + i * .27, .065, .11, 1.4);
      for (let i = 0; i < 3; i++) {
        Cy(g, .012, .012, .4, wood(0x9c7a52), -.3 + i * .3, -.3, .05);
        Cy(g, .035, .035, .22, wood(0xb08a5c), -.3 + i * .3, -.25, .05);
      }
    },
    t(g) { B(g, .4, .02, .26, wood(0x9c7a52), 0, .01, 0); P.loaf(g, 0, .02, 0); Cy(g, .025, .025, .36, wood(0xc9a878), .02, .04, .17, 0, 1.57); }
  },
  stars: {
    f(g) {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.09 + .5;
        Cy(g, .016, .016, 1.15, wood(0x5a3c24), Math.cos(a) * .22, .54, Math.sin(a) * .22, -Math.sin(a) * .38, Math.cos(a) * .38, 8);
      }
      const o = grp(g, 0, 1.15, 0, .6);
      Cy(o, .065, .055, .9, brass, 0, .08, 0, 1.05);
      Cy(o, .08, .08, .09, wood(0x5a3c24), 0, .3, .4, 1.05);
      Cy(o, .03, .03, .16, dark, 0, -.17, -.44, 1.05);
    },
    w(g) {
      const m = C(0x1c2c4a, .9);
      B(g, 1.25, .8, .015, m, 0, .05, 0);
      B(g, 1.3, .03, .03, wood(0x54371f), 0, .46, 0);
      B(g, 1.3, .03, .03, wood(0x54371f), 0, -.36, 0);
      let p;
      for (let i = 0; i < 46; i++) Sp(g, R(.004, .011), glow(0xf5e8c0, 1), R(-.58, .58), R(-.3, .4), .01);
      for (const q of [[-.45, .3], [-.3, .22], [-.18, .24], [-.02, .1], [.2, .16], [.24, -.05], [.02, -.08]]) {
        Sp(g, .016, glow(0xffe9a0, 1.4), q[0], q[1], .012);
        if (p) {
          const dx = q[0] - p[0], dy = q[1] - p[1];
          B(g, Math.hypot(dx, dy), .004, .003, C(0xd9c080), (q[0] + p[0]) / 2, (q[1] + p[1]) / 2, .011, 0, 0, Math.atan2(dy, dx));
        }
        p = q;
      }
    },
    t(g) {
      Cy(g, .06, .08, .02, brass, 0, .01, 0);
      Sp(g, .1, M('plaster', 0x3f7a9a, 0x7a9a4a), 0, .16, 0);
      To(g, .115, .006, brass, 0, .16, 0, 0, .4);
    }
  },
  sewing: {
    f(g) {
      P.table(g, -.12, 0, .9, .5, 0x7a5636);
      const m = C(0x1f2224, .2);
      B(g, .34, .04, .16, wood(0x54371f), -.2, .79, 0);
      B(g, .07, .22, .09, m, -.07, .91, 0);
      B(g, .3, .07, .08, m, -.19, 1, 0, 0, 0, 0, .03);
      Cy(g, .025, .025, .13, m, -.32, .92, 0);
      Cy(g, .065, .065, .02, brass, -.02, .97, 0, 0, 1.57);
      B(g, .3, .012, .34, cloth(0xb8506e, 'dots', 0xf5e8dc), -.38, .815, .1);
      const f = grp(g, .55, 0, .1);
      Cy(f, .012, .012, .8, brass, 0, .4, 0);
      Cy(f, .15, .17, .03, wood(0x54371f), 0, .015, 0);
      La(f, [[0, .75], [.16, .76], [.17, .88], [.115, 1.05], [.165, 1.25], [.14, 1.4], [.05, 1.46], [.045, 1.52], [0, 1.53]], cloth(0x3f6a7a, 'floral', 0xf0e0c0));
    },
    w(g) {
      board(g, 1.15, .55);
      for (let i = 0; i < 24; i++) {
        const x = -.48 + (i % 8) * .137, y = .17 - Math.floor(i / 8) * .17;
        Cy(g, .035, .035, .08, C(pick([0xb03a30, 0x3f6a8a, 0xe0b050, 0x5a8a45, 0x8a5a8a, 0xf0e8d8, 0xd98a60]), .8), x, y, .06, Math.PI / 2 - .4);
      }
    },
    t(g) {
      B(g, .3, .02, .22, cloth(0x3f6a7a, 'plaid', 0xe8dfc8), 0, .01, 0, .2);
      B(g, .28, .02, .2, cloth(0xb8506e, 'dots', 0xf5e8dc), 0, .03, 0, -.1);
      Sp(g, .04, C(0xb03a30, .9), .24, .03, 0);
    }
  },
  pottery: {
    f(g) {
      Cy(g, .3, .34, .5, wood(0x7a5636), -.2, .25, .1);
      Cy(g, .22, .22, .04, M('stone', 0x8f877a), -.2, .55, .1);
      La(g, [[0, 0], [.09, 0], [.13, .1], [.11, .2], [.07, .26], [.09, .3], [.08, .3], [.05, .25], [0, .1]], C(0xa87050, .3), -.2, .57, .1);
      P.stool(g, -.2, .65);
      [[.35, .2, .9], [.55, .3, .6], [.4, .48, .5]].forEach(([x, z, s], i) => {
        const o = grp(g, x, 0, z, 0, s * 1.6);
        La(o, [[0, 0], [.1, 0], [.16, .15], [.13, .32], [.07, .4], [.1, .44], [.08, .44], [.05, .4], [0, .3]], C([0x3d6f7a, 0xb5653f, 0xd9c08a][i], .3));
      });
    },
    w(g) {
      for (const y of [-.2, .2]) {
        const o = grp(g, 0, y, 0);
        shelfW(o, 1.25, 0);
        for (let i = 0; i < 6; i++) P.vase(o, -.52 + i * .21, .015, .1, pick([0x3d6f7a, 0xb5653f, 0xd9c08a, 0x6a7a5a, 0x7a3a34]), R(.7, 1.05));
      }
    },
    t(g) { P.vase(g, 0, 0, 0, 0xb5653f, 1.2, [0xe0b050]); P.bowl(g, .27, 0, 0, 0x3d6f7a); }
  },
  guitar: {
    f(g) {
      guitar(g, -.4, .28, 0, .06, 0xc9823c);
      guitar(g, 0, .28, 0, -.06, 0x7a2f1c);
      B(g, .5, .5, .3, C(0x2a2624, .8), .5, .25, 0);
      B(g, .42, .34, .01, cloth(0x8a7a5c), .5, .22, .155);
      for (let i = 0; i < 4; i++) Cy(g, .014, .014, .02, brass, .36 + i * .09, .44, .16, Math.PI / 2);
    },
    w(g) {
      for (let i = 0; i < 5; i++) {
        const x = -.45 + (i % 3) * .45, y = i < 3 ? .22 : -.18;
        Cy(g, .165, .165, .012, dark, x + (i > 2 ? .22 : 0), y, .01, Math.PI / 2, 0, 40);
        Cy(g, .055, .055, .014, C(pick([0xb03a30, 0xe0b050, 0x3f6a8a]), .6), x + (i > 2 ? .22 : 0), y, .011, Math.PI / 2);
      }
    },
    t(g) {
      B(g, .36, .1, .3, wood(0x5a2f1c), 0, .05, 0);
      Cy(g, .13, .13, .014, dark, -.03, .108, 0);
      Cy(g, .04, .04, .016, C(0xb03a30), -.03, .109, 0);
      B(g, .012, .012, .18, steel, .13, .125, .02, .5);
    }
  },
  travel: {
    f(g) {
      const tr = (x, y, z, w, h, d, c, ry) => {
        const o = grp(g, x, y, z, ry);
        B(o, w, h, d, M('weave', c), 0, h / 2, 0, 0, 0, 0, .025);
        for (const a of [-1, 1]) B(o, .05, h + .012, d + .012, wood(0x5a3420), a * w * .3, h / 2, 0);
        B(o, .09, .06, .02, brass, 0, h * .7, d / 2 + .005);
      };
      tr(0, 0, 0, 1, .42, .5, 0x7a4a2c, 0);
      tr(-.08, .43, 0, .8, .24, .42, 0x3f5f5a, .08);
      tr(.04, .68, 0, .6, .18, .36, 0xa87a4a, -.12);
      Cy(g, .1, .12, .02, wood(0x54371f), .02, .87, 0);
      Sp(g, .16, M('plaster', 0x4a8aa8, 0xb8a05a), .02, 1.08, 0);
      To(g, .185, .009, brass, .02, 1.08, 0, 0, .3);
    },
    w(g) {
      B(g, 1.25, .8, .015, paper, 0, .05, 0);
      const c = [0xb8a070, 0x9aa870, 0xc09070, 0xa89a80];
      for (const [x, y, sx, sy] of [[-.38, .2, .17, .13], [-.28, -.12, .09, .17], [.05, .24, .12, .08], [.08, -.02, .12, .17], [.34, .2, .24, .15], [.46, -.14, .1, .07]]) {
        const o = Sp(g, 1, C(pick(c), .9), x, y, .005, sx, sy, .006);
        o.rotation.z = R(-.4, .4);
      }
      for (let i = 0; i < 5; i++) Sp(g, .014, C(0xb03a30, .3), R(-.45, .45), R(-.15, .3), .02);
      B(g, 1.32, .04, .04, wood(0x54371f), 0, .47, 0);
      B(g, 1.32, .04, .04, wood(0x54371f), 0, -.37, 0);
    },
    t(g) {
      B(g, .4, .004, .28, paper, 0, .003, 0, .2);
      Cy(g, .05, .05, .02, brass, .1, .015, 0);
      Cy(g, .042, .042, .022, china, .1, .015, 0);
      B(g, .008, .003, .07, C(0xb03a30), .1, .028, 0, .6);
    }
  },
  tea: {
    f(g) {
      P.round(g, 0, 0, .42, 0x54371f, cloth(0xb03a30, 'floral', 0xf5e8d0));
      La(g, [[0, 0], [.12, 0], [.06, .05], [.06, .09], [.15, .2], [.16, .38], [.1, .46], [.05, .48], [.07, .52], [0, .53]], brass, 0, .78, 0);
      for (const a of [-1, 1]) To(g, .05, .01, brass, a * .19, 1.08, 0);
      Cy(g, .012, .012, .1, brass, 0, .95, .17, 1.57);
      La(g, [[0, 0], [.05, 0], [.07, .05], [.03, .1], [0, .12]], china, 0, 1.31, 0);
      for (let i = 0; i < 4; i++) { const a = .5 + i * .8; P.mug(g, Math.cos(a) * .3, .78, Math.sin(a) * .3, 0xf0e8d8); }
    },
    w(g) {
      shelfW(g, 1.2, .05);
      for (let i = 0; i < 6; i++) {
        B(g, .13, .17, .11, C([0x7a2f2a, 0x2f5f5a, 0xd9a840, 0x3f4f7a, 0x7a5a3a, 0x5a7a45][i], .35), -.46 + i * .185, .15, .1, 0, 0, 0, .02);
        B(g, .08, .05, .004, paper, -.46 + i * .185, .14, .157);
      }
      for (let i = 0; i < 6; i++) P.mug(g, -.46 + i * .185, -.13, .1, [0xf0e8d8, 0x3d6f7a][i % 2]);
    },
    t(g) {
      La(g, [[0, 0], [.06, 0], [.1, .07], [.07, .13], [.02, .15], [.02, .17], [0, .18]], C(0x3d6f7a, .2), 0, 0, 0);
      Tube(g, [[.08, .05, 0], [.14, .08, 0], [.16, .14, 0]], .014, C(0x3d6f7a, .2));
      To(g, .05, .01, C(0x3d6f7a, .2), -.11, .08, 0);
      P.mug(g, .25, 0, .1, 0xf0e8d8);
      P.plate(g, -.3, 0, .08, 1);
    }
  },
  plants: {
    f(g) { P.plant(g, -.35, 0, 0, 1.5, 0); P.plant(g, .3, 0, .1, 1.2, 2); P.plant(g, .02, 0, .42, .75, 1); },
    w(g) {
      for (const [y, w] of [[.2, 1.2], [-.25, .8]]) {
        const o = grp(g, 0, y, 0);
        shelfW(o, w, 0);
        for (let i = 0; i < w * 4; i++) {
          const q = grp(o, -w / 2 + .15 + i * .25, .015, .1, 0, .5);
          La(q, [[0, 0], [.1, 0], [.14, .2], [.12, .2], [0, .18]], terra);
          bush(q, 0, .3, 0, .17, pick([0x5a8a45, 0x3f7a3f, 0x86a850]), 140, 1, .05);
          scatter(q, 60, l => {
            const t = R();
            l.position.set(R(-.16, .16), .2 - t * .6, .12 + R(.06));
            l.rotation.set(0, R(-.6, .6), 3.1 + R(-.5, .5));
            l.scale.setScalar(.05);
          }, 0x5a8f45);
        }
      }
    },
    t(g) { P.plant(g, 0, 0, 0, .5, 1); }
  },
  carving: {
    f(g) {
      const m = wood(0x7a5636);
      B(g, 1.2, .08, .5, m, 0, .82, 0);
      for (const a of [-1, 1]) for (const b of [-1, 1]) B(g, .09, .8, .09, m, a * .5, .4, b * .18);
      B(g, 1.1, .04, .42, m, 0, .25, 0);
      const bird = (x, y, z, s, c) => {
        const o = grp(g, x, y, z, R(-.6, .6), s);
        Sp(o, .08, wood(c), 0, .1, 0, 1.4, .9, .8);
        Sp(o, .05, wood(c), .1, .18, 0);
        add(o, new THREE.ConeGeometry(.015, .05, 8), wood(0x3a2616), .16, .18, 0, 0, 0, -1.57);
        B(o, .1, .012, .05, wood(c), -.13, .12, 0, 0, 0, -.3);
        Cy(o, .06, .07, .03, m, 0, .015, 0);
      };
      bird(-.35, .86, 0, 1.2, 0xb08050);
      bird(0, .86, .05, .9, 0xd9b070);
      bird(.35, .86, -.05, 1.4, 0x8a5030);
      Cy(g, .13, .15, .4, wood(0xa8845a), -.3, .47, 0);
      scatter(g, 90, o => { o.position.set(R(-.5, .5), .02, R(.2, .6)); o.rotation.set(-1.4, 0, R(6)); o.scale.setScalar(.035); }, 0xd9b888);
    },
    w(g) {
      board(g, 1.2, .55, 0x5a3c24);
      for (let i = 0; i < 8; i++) {
        const x = -.5 + i * .14;
        Cy(g, .017, .014, .13, wood(0xb08050), x, .1, .04);
        B(g, .02 + (i % 3) * .008, .16, .008, steel, x, -.05, .04);
      }
    },
    t(g) {
      const o = grp(g, 0, 0, 0);
      Sp(o, .08, wood(0xb08050), 0, .08, 0, 1.4, .9, .8);
      Sp(o, .05, wood(0xb08050), .1, .16, 0);
      P.mug(g, .28, 0, 0, 0x5a7a45);
    }
  },
  bicycle: {
    f(g) {
      const o = grp(g, 0, .33, 0, .12), m = C(0x2f6a6a, .25);
      for (const x of [-.5, .5]) {
        To(o, .31, .02, dark, x, 0, 0);
        To(o, .29, .008, steel, x, 0, 0);
        for (let i = 0; i < 8; i++) Cy(o, .002, .002, .58, steel, x, 0, 0, 0, i * .39, 4);
      }
      for (const [a, b] of [[[-.5, 0], [-.18, .45]], [[-.5, 0], [-.08, -.02]], [[-.08, -.02], [-.2, .55]], [[-.08, -.02], [.36, .42]], [[-.18, .45], [.34, .48]], [[.5, 0], [.32, .62]]]) Tube(o, [[...a, 0], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], [...b, 0]], .016, m);
      B(o, .24, .05, .12, wood(0x5a3420), -.21, .58, 0, 0, 0, 0, .025);
      Tube(o, [[.25, .7, .25], [.33, .66, .1], [.33, .66, -.1], [.25, .7, -.25]], .013, steel);
      B(o, .2, .16, .28, M('weave', 0xb08a5c), .48, .5, 0, 0, 0, 0, .03);
    },
    w(g) {
      To(g, .28, .015, dark, -.35, .05, .03);
      for (let i = 0; i < 8; i++) Cy(g, .002, .002, .55, steel, -.35, .05, .03, 0, i * .39, 4);
      P.pic(g, .3, .1, 0, 0, .5, .38, 0);
    },
    t(g) { Sp(g, .11, C(0xb03a30, .3), 0, .07, 0, 1.1, .7, .85); P.mug(g, .25, 0, 0, 0xe0b050); }
  },
  football: {
    f(g) {
      B(g, 1, .3, .4, wood(0x8a6540), 0, .3, 0);
      Sp(g, .12, C(0xf5f5f0, .4), -.3, .57, 0);
      for (let i = 0; i < 7; i++) { const a = i * 2.4; Sp(g, .032, dark, -.3 + Math.cos(a) * .1, .57 + Math.sin(i) * .06, .07, 1, 1, .6); }
      La(g, [[0, 0], [.09, 0], [.02, .05], [.03, .14], [.11, .34], [.1, .34], [0, .2]], brass, .12, .45, 0);
      La(g, [[0, 0], [.07, 0], [.015, .04], [.02, .1], [.08, .24], [.07, .24], [0, .15]], steel, .36, .45, 0);
      for (const a of [0, 1]) Sp(g, .07, C(0x1f2224, .4), -.15 + a * .18, .06, .4, .8, .8, 1.7);
    },
    w(g) {
      Cy(g, .012, .012, 1.1, wood(0x54371f), 0, .4, .04, 0, 1.57);
      for (const [x, c, d] of [[-.3, 0xb03a30, 0xf0e8d8], [.32, 0x2f4f8a, 0xe0b050]]) {
        const m = cloth(c, 'stripe', d);
        B(g, .4, .52, .04, m, x, .1, .04, 0, 0, 0, .02);
        for (const a of [-1, 1]) B(g, .17, .18, .04, m, x + a * .25, .27, .04, 0, 0, a * .5, .02);
      }
    },
    t(g) { P.bowl(g, 0, 0, 0, 0x2f4f8a, [0xe0c080]); P.mug(g, .24, 0, 0, 0xb03a30); }
  },
  saddle: {
    f(g) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) Cy(g, .025, .025, .85, wood(0x8a6540), a * .3, .42, b * .16, -b * .25, 0, 8);
      B(g, .8, .08, .1, wood(0x8a6540), 0, .82, 0);
      const m = C(0x6a3418, .3);
      Sp(g, .3, m, 0, .92, 0, 1, .32, .75);
      Sp(g, .09, m, .24, 1.03, 0, .7, 1, 1.2);
      Sp(g, .13, m, -.26, 1.02, 0, .5, .8, 1.6);
      for (const b of [-1, 1]) { B(g, .32, .42, .03, m, 0, .72, b * .24, 0, b * .15, 0, .02); To(g, .05, .01, steel, 0, .42, b * .28); }
    },
    w(g) {
      board(g, 1.1, .1);
      for (let i = 0; i < 4; i++) {
        const x = -.42 + i * .28;
        Cy(g, .012, .012, .1, brass, x, 0, .06, 1.57);
        if (i % 2) To(g, .1, .018, metal(0x6a6c70, .4), x, -.16, .05, 0, 0, 4.4);
        else Tube(g, [[x, 0, .08], [x - .09, -.25, .07], [x, -.42, .07], [x + .09, -.25, .07], [x, 0, .08]], .011, C(0x5a2c14, .4));
      }
      P.pic(g, 0, .33, 0, 0, .45, .3, 2);
    },
    t(g) { P.bowl(g, 0, 0, 0, 0x7a5636, [0xb03a30, 0x86a040]); }
  },
  birds: {
    f(g) {
      const m = brass;
      Cy(g, .16, .18, .03, m, 0, .015, 0);
      Cy(g, .014, .014, 1.9, m, 0, .95, -.18);
      Tube(g, [[0, 1.88, -.18], [0, 1.98, -.08], [0, 1.9, .04]], .012, m);
      const o = grp(g, 0, 1.2, .04);
      Cy(o, .24, .24, .03, m, 0, 0, 0);
      for (let i = 0; i < 18; i++) {
        const a = i * .349;
        Tube(o, [[Math.cos(a) * .23, 0, Math.sin(a) * .23], [Math.cos(a) * .23, .38, Math.sin(a) * .23], [Math.cos(a) * .13, .58, Math.sin(a) * .13], [0, .66, 0]], .004, m);
      }
      Cy(o, .008, .008, .4, wood(0x7a5636), 0, .2, 0, 0, 1.57);
      for (const [x, c] of [[-.08, 0xe8c030], [.08, 0x4a9ac0]]) {
        Sp(o, .045, C(c, .7), x, .27, 0, .8, 1.3, .9);
        Sp(o, .03, C(c, .7), x, .345, .01);
        add(o, new THREE.ConeGeometry(.01, .025, 6), C(0xd98030), x, .345, .045, 0, 1.57);
      }
      P.plant(g, .5, 0, .1, .9, 2);
    },
    w(g) {
      for (let i = 0; i < 4; i++) {
        const o = P.pic(g, (i % 2 ? .3 : -.3), i < 2 ? .22 : -.2, 0, 0, .34, .28, 2);
        Sp(o, .05, C([0xb03a30, 0xe0b050, 0x3f7a9a, 0x7a5636][i], .8), 0, -.02, .02, 1.5, 1, .15);
        Sp(o, .028, C([0xb03a30, 0xe0b050, 0x3f7a9a, 0x7a5636][i], .8), .07, .03, .022, 1, 1, .15);
      }
    },
    t(g) {
      for (const a of [-1, 1]) { Cy(g, .035, .028, .15, dark, a * .045, .035, 0, 1.57); }
      B(g, .05, .04, .05, dark, 0, .04, 0);
      B(g, .2, .02, .15, C(0x3f5f3f), .24, .01, 0, .3);
    }
  },
  ship: {
    f(g) {
      B(g, 1.1, .75, .4, wood(0x5a3420), 0, .38, 0);
      B(g, 1.16, .04, .46, wood(0x5a3420), 0, .77, 0);
      const o = grp(g, 0, .79, 0);
      Sp(o, .16, wood(0x7a3a20), 0, .13, 0, 2.4, .7, .7);
      B(o, .7, .03, .15, wood(0xc9a878), 0, .2, 0);
      for (const x of [-.2, 0, .2]) {
        Cy(o, .008, .01, .6, wood(0x54371f), x, .48, 0, 0, 0, 8);
        for (let i = 0; i < 3; i++) { const s = Sp(o, .1, cloth(0xf0e6cc), x, .34 + i * .15, .02, (1.2 - i * .22), .62, .3); }
      }
      for (const a of [-1, 1]) B(o, .03, .12, .16, wood(0x54371f), a * .2, .05, 0);
    },
    w(g) {
      const m = wood(0x7a4a28);
      To(g, .27, .035, m, 0, .05, .04);
      Cy(g, .06, .06, .08, brass, 0, .05, .04, Math.PI / 2);
      for (let i = 0; i < 4; i++) Cy(g, .018, .018, .8, m, 0, .05, .04, 0, i * .785, 8);
      To(g, .16, .04, C(0xf0e8d8, .6), .58, .0, .04);
      for (let i = 0; i < 4; i++) To(g, .16, .042, C(0xb03a30, .6), .58, 0, .041, 0, 0, .5).rotation.z = i * 1.57;
    },
    t(g) {
      Cy(g, .035, .035, .2, C(0x9ac0b0, .05, { transparent: true, opacity: .45 }), 0, .06, 0, 0, 1.57);
      Cy(g, .012, .012, .07, C(0x9ac0b0, .05), .13, .06, 0, 0, 1.57);
      Sp(g, .02, wood(0x7a3a20), 0, .05, 0, 2, .6, .7);
      P.mug(g, .28, 0, 0, 0x2f4f6a);
    }
  },
  cradle: {
    f(g) {
      const m = wood(0xc9a272), o = grp(g, -.2, 0, 0);
      for (const a of [-1, 1]) {
        To(o, .3, .025, m, a * .32, .33, 0, 0, 1.57, 3.14).rotation.set(3.14, 1.57, 0);
        B(o, .04, .45, .42, m, a * .36, .42, 0);
      }
      for (const b of [-1, 1]) for (let i = 0; i < 7; i++) Cy(o, .012, .012, .32, m, -.3 + i * .1, .42, b * .2, 0, 0, 8);
      for (const b of [-1, 1]) B(o, .74, .035, .035, m, 0, .59, b * .2);
      B(o, .68, .12, .36, cloth(0x9ac0c0, 'patch', 0xf5e8d0), 0, .4, 0, 0, 0, 0, .05);
      const h = grp(g, .5, 0, .35, -.7, .85), w = wood(0xe0cda8);
      Sp(h, .13, w, 0, .42, 0, 1.7, .9, .8);
      B(h, .1, .28, .09, w, .2, .58, 0, 0, 0, -.4, .04);
      Sp(h, .07, w, .31, .7, 0, 1.6, .85, .8);
      for (const a of [-1, 1]) for (const b of [-1, 1]) Cy(h, .02, .02, .32, w, a * .15, .22, b * .07, 0, a * .15, 8);
      for (const b of [-1, 1]) To(h, .55, .018, wood(0xb03a30), 0, .6, b * .09, 0, 0, 1.4).rotation.z = 4.01;
      B(h, .15, .02, .16, cloth(0xb03a30), -.02, .54, 0);
    },
    w(g) {
      for (let i = 0; i < 9; i++) {
        const x = -.6 + i * .15;
        const o = add(g, new THREE.ConeGeometry(.065, .15, 3), cloth([0xe0a0a0, 0x9ac0c0, 0xe8d090][i % 3]), x, .3 - Math.sin(i / 8 * 3.14) * .1, .02, 0, 0, 3.14);
        o.scale.z = .1;
      }
      P.pic(g, -.25, -.1, 0, 0, .3, .3, 2, 0xe8dfc8);
      P.pic(g, .25, -.1, 0, 0, .3, .3, 3, 0xe8dfc8);
    },
    t(g) {
      Sp(g, .07, M('thatch', 0xc09060), 0, .07, 0);
      Sp(g, .05, M('thatch', 0xc09060), 0, .17, 0);
      for (const a of [-1, 1]) Sp(g, .018, M('thatch', 0xc09060), a * .035, .21, 0);
      P.mug(g, .22, 0, 0, 0xe8a0a0);
    }
  },
  camera: {
    f(g) {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.09 + .5;
        Cy(g, .014, .014, 1.2, wood(0x8a6540), Math.cos(a) * .2, .58, Math.sin(a) * .2, -Math.sin(a) * .32, Math.cos(a) * .32, 8);
      }
      B(g, .3, .26, .05, wood(0x7a3a20), 0, 1.28, .12);
      for (let i = 0; i < 6; i++) B(g, .24 - (i % 2) * .02, .21 - (i % 2) * .02, .025, dark, 0, 1.28, .08 - i * .028);
      B(g, .3, .28, .04, wood(0x7a3a20), 0, 1.28, -.1);
      Cy(g, .055, .06, .1, brass, 0, 1.28, .19, 1.57);
      Cy(g, .042, .042, .102, C(0x1a2430, .05), 0, 1.28, .191, 1.57);
    },
    w(g) {
      for (const y of [.25, -.12]) {
        Tube(g, [[-.65, y + .08, .03], [0, y, .03], [.65, y + .08, .03]], .003, dark);
        for (let i = 0; i < 5; i++) {
          const x = -.5 + i * .25, o = grp(g, x, y - .08 + Math.abs(i - 2) * .025, .035);
          o.rotation.z = R(-.08, .08);
          B(o, .17, .2, .004, C(0xf5f0e4), 0, 0, 0, 0, 0, 0, .002);
          P.pic(o, 0, .015, -.014, 0, .13, .13, i, 0xf5f0e4);
        }
      }
    },
    t(g) {
      B(g, .16, .1, .07, C(0x2a2826, .4), 0, .05, 0);
      Cy(g, .035, .035, .06, steel, 0, .05, .05, 1.57);
      for (let i = 0; i < 4; i++) B(g, .13, .003, .1, C(0xf5f0e4), .22 + i * .02, .003 + i * .003, .03, i * .4);
    }
  },
  radio: {
    f(g) {
      P.table(g, 0, 0, 1.1, .5, 0x6e4a2e);
      const c = [0x2a3a34, 0x3a3a3e, 0x5a4a34];
      for (let i = 0; i < 3; i++) {
        B(g, .32, .26, .26, C(c[i], .4), -.36 + i * .35, .9, -.08);
        Cy(g, .05, .05, .01, glow(0xffc860, .9), -.42 + i * .35, .95, .053, 1.57);
        for (let k = 0; k < 3; k++) Cy(g, .016, .016, .02, brass, -.44 + i * .35 + k * .075, .83, .055, 1.57);
      }
      B(g, .42, .15, .2, C(0x5a4a34, .4), -.2, 1.11, -.08);
      Cy(g, .025, .025, .06, steel, .3, .98, .1);
      Cy(g, .03, .03, .12, dark, .3, .8, .15);
      Tube(g, [[-.1, 1.18, -.1], [.2, 1.9, -.2], [.4, 2.4, -.25]], .005, copper);
      P.chair(g, 0, .55, 3.14);
    },
    w(g) {
      const cs = [0xb03a30, 0x3f6a8a, 0xe0b050, 0x5a8a45, 0xf0e8d8];
      for (let i = 0; i < 15; i++) {
        B(g, .2, .13, .004, C(pick(cs), .8), -.48 + (i % 5) * .24, .25 - Math.floor(i / 5) * .17, .004, 0, 0, R(-.05, .05));
        B(g, .12, .03, .005, paper, -.48 + (i % 5) * .24, .25 - Math.floor(i / 5) * .17, .006);
      }
    },
    t(g) {
      B(g, .3, .2, .14, wood(0x7a4a28), 0, .1, 0, 0, 0, 0, .04);
      Cy(g, .06, .06, .01, cloth(0xc9ae86), -.06, .1, .07, 1.57);
      Cy(g, .03, .03, .01, glow(0xffc860, 1), .08, .13, .07, 1.57);
    }
  },
  garden: {
    f(g) {
      const m = wood(0x8a6540);
      B(g, 1.1, .07, .5, m, 0, .75, 0);
      for (const a of [-1, 1]) for (const b of [-1, 1]) B(g, .07, .74, .07, m, a * .48, .37, b * .18);
      B(g, 1.1, .4, .03, m, 0, .97, -.24);
      for (let i = 0; i < 3; i++) {
        const o = grp(g, -.38 + i * .3, .79, 0, 0, .7);
        La(o, [[0, 0], [.1, 0], [.14, .2], [.12, .2], [0, .18]], terra);
        bush(o, 0, .3, 0, .15, 0x5a8a45, 120, 1, .05);
        flowers(o, 26, 0, .4, 0, .13, .06, .13, [[0xb03a50, 0xe07a90], [0xe0b050, 0xf0d070], [0x7a5aa0, 0x9a80c0]][i], .045);
      }
      La(g, [[0, 0], [.13, 0], [.13, .22], [.11, .24], [0, .24]], metal(0x6f8a80, .4), .4, .79, .05);
      Tube(g, [[.5, .85, .05], [.62, 1, .05], [.7, 1.05, .05]], .016, metal(0x6f8a80, .4));
      for (let i = 0; i < 4; i++) Sp(g, .13, C([0xd97a28, 0xc96a20][i % 2], .5), -.35 + i * .24, .11, .3, 1, .75, 1);
    },
    w(g) {
      board(g, 1.2, .08);
      for (let i = 0; i < 5; i++) {
        const x = -.48 + i * .24;
        Cy(g, .012, .012, .55, wood(0xb08a5c), x, -.25, .05);
        B(g, .1 + (i % 2) * .05, .13, .015, steel, x, -.55, .05);
      }
      P.pic(g, 0, .32, 0, 0, .5, .32, 3);
    },
    t(g) { P.vase(g, 0, 0, 0, 0x7a9ab0, 1.3, [0xb03a50, 0xf0d070, 0xf0e8d8]); }
  },
});
S.quilts = {
  f(g) {
    const m = wood(0x8a6540);
    for (const a of [-1, 1]) Cy(g, .02, .02, 1.75, m, a * .4, .86, -.12, -.16, 0, 8);
    for (let i = 0; i < 4; i++) {
      Cy(g, .015, .015, .8, m, 0, .4 + i * .4, -.06 - i * .062, 0, 1.57, 8);
      if (i) B(g, .66, .34, .06, cloth([0, 0xb8506e, 0x3f6a7a, 0xd9a03c][i], ['', 'patch', 'plaid', 'patch'][i], 0xf5e8d0), 0, .24 + i * .4, -.04 - i * .062, 0, -.16, 0, .025);
    }
  },
  w(g) {
    Cy(g, .013, .013, 1.35, wood(0x54371f), 0, .45, .04, 0, 1.57);
    B(g, 1.2, .95, .03, cloth(0x3f6a8a, 'patch', 0xf3dfb8), 0, -.03, .035, 0, 0, 0, .012);
  },
  t(g) {
    B(g, .34, .05, .26, cloth(0xb8506e, 'patch', 0xf5e8d0), 0, .025, 0, 0, 0, 0, .02);
    B(g, .32, .05, .25, cloth(0xd9a03c, 'plaid', 0xf5e8d0), 0, .075, 0, .1, 0, 0, .02);
  }
};
for (const k of ['table', 'round', 'chair', 'stool', 'sofa', 'armchair', 'shelf', 'kitchen', 'fridge', 'dresser', 'sideboard', 'fire', 'stove', 'bed', 'tub', 'basin', 'loo']) {
  const make = P[k];
  P[k] = (...a) => { const o = make(...a) || a[0].children.at(-1); o.solid = true; return o; };
}
Object.assign(HOMES, { brass, iron, steel, copper, china, dark, paper, terra, cat, board, shelfW, guitar });
}
