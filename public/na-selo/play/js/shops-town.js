// shops-town.js — The market square's five businesses and the outfit shop
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';
// Each is { where, size, ex, wins, out(), inn, in() }: see SHOPS.put in shops.js.
{
const { R, pick, M, C, glow, wood, cloth, metal, add, B, Bn, Cy, Sp, La, To, Tube, grp, lamp, scatter, bush, flowers, P } = HOMES, X = SHOPS.X, PI = Math.PI;
const { iron, steel, brass, gold, copper, chrome, china, dark, white, terra } = X;
const st = ['stone', 0xa89c88, 0xc9bfa8], pl = (a, b) => ['plaster', a, b ?? a];
const shoe = (g, x, y, z, r = .1, m = iron) => { const o = To(g, r, r * .2, m, x, y, z, 0, 0, 4.4); o.rotation.z = -.63 - PI / 2 + PI; return o; };
const anvil = (g, x, y, z, s = 1, ry = 0) => { const q = grp(g, x, y, z, ry, s); B(q, .3, .1, .22, iron, 0, .05, 0); B(q, .16, .14, .14, iron, 0, .16, 0); B(q, .46, .13, .2, metal(0x4a4d50, .3), .02, .29, 0, 0, 0, 0, .02); const c = Cy(q, .015, .075, .3, metal(0x4a4d50, .3), -.34, .3, 0, 0, PI / 2); return q; };
const hammer = (g, x, y, z, ry = 0, rz = 0) => { const q = grp(g, x, y, z, ry); q.rotation.z = rz; Cy(q, .014, .017, .4, wood(0x9c7a52), 0, 0, 0); B(q, .15, .07, .07, iron, 0, .2, 0); };
const sword = (g, x, y, z, rz) => { const q = grp(g, x, y, z); q.rotation.z = rz; B(q, .05, .8, .012, steel, 0, .3, 0); add(q, new THREE.ConeGeometry(.025, .1, 4), steel, 0, .75, 0); B(q, .26, .035, .04, brass, 0, -.11, 0); Cy(q, .017, .017, .17, wood(0x4a2a1c), 0, -.21, 0); Sp(q, .032, brass, 0, -.31, 0); };
const wheel = (g, x, y, z, r, ry = 0, rx = 0) => { const q = grp(g, x, y, z, ry); q.rotation.x = rx; To(q, r, .045, wood(0x7a5636), 0, 0, 0); To(q, r + .035, .015, iron, 0, 0, 0); for (let i = 0; i < 10; i++) { const a = i * PI / 5; Cy(q, .02, .024, r, wood(0x9c7a52), Math.sin(a) * r / 2, Math.cos(a) * r / 2, 0, 0, -a); } Cy(q, .09, .09, .16, wood(0x5a3c24), 0, 0, 0, PI / 2); Cy(q, .05, .05, .19, iron, 0, 0, 0, PI / 2); return q; };
SHOPS.kit = { shoe, anvil, hammer, sword, wheel };

// ==================== THE BLACKSMITH ====================
SHOPS.add({ id: 'smith', x: 40, z: 8, ry: PI / 2, w: 7, d: 6, h: 3,
  ex: { wall: ['stone', 0x8f887c, 0xb8ae9c], base: ['stone', 0x6f6a62, 0x8f887c], quoin: 0xb0a690, roof: ['slate', 0x4e565e, 0x6a6258], shape: 'gx', rise: 2.2, trim: 0x4a3524, door: 0x3a2a20, chim: ['brick', 0x8a4a38, 0xb8a890], ch: 3, cx: -2.3, cz: -.9 },
  wins: [{ f: 'f', c: 2, y: 1.55, w: 1.3, h: 1.1, nb: 1, ns: 1 }, { f: 'f', c: -2, y: 1.55, w: 1.3, h: 1.1, nb: 1, ns: 1 }],
  out(g, L, k) {
    const f = k.fz, m = wood(0x5a3c24);
    X.sign(g, L, 'BLACKSMITH', 2.5, .4, 0, 2.5, f + .24, { bg: 0x26262a, fg: '#ffb45a', frame: iron, sub: 0, size: .62 });
    X.hang(g, 2.95, 2.05, f, 0x26262a, q => { anvil(q, 0, -.2, .045, .8); });
    // the open forge under a lean-to, left of the door
    for (const x of [-3.35, -1.15]) { const p = grp(g, x, 0, f + 1.65); p.solid = true; B(p, .15, 2.2, .15, m, 0, 1.1, 0); B(p, .24, .14, .24, M('flag', 0x9a9184), 0, .07, 0); B(p, .08, .6, .08, m, x < -2 ? .2 : -.2, 1.95, 0, 0, 0, x < -2 ? -.75 : .75); }
    B(g, 2.5, .14, .14, m, -2.25, 2.22, f + 1.65); for (let i = 0; i < 5; i++) B(g, .08, .1, 1.95, m, -3.25 + i * .5, 2.42, f + .95, 0, .17);
    for (let i = 0; i < 7; i++) B(g, 2.75, .03, .31, M('slate', 0x4e565e, 0x6a6258), -2.25, 2.66 - i * .047, f + .15 + i * .28, 0, .1).kind = 'basic';
    const hearth = grp(g, -2.55, 0, f + .55); hearth.solid = true; Bn(hearth, 1.15, .8, .75, M('brick', 0x8a4a38, 0xb8a890), 0, .4, 0); B(hearth, 1.25, .09, .85, M('flag', 0x7a746a), 0, .84, 0);
    for (let i = 0; i < 34; i++) Sp(hearth, R(.035, .06), i % 3 ? C(0x1c1a1a, .8) : glow(0xff6a1a, 3), R(-.4, .4), .91, R(-.25, .25)); X.flame(hearth, 0, .92, 0, .9);
    B(hearth, .04, .04, .75, metal(0xff8a3a, .4), .3, .95, .3, .3); 
    const stump = grp(g, -1.55, 0, f + 1.15); stump.solid = true; Cy(stump, .23, .27, .5, wood(0x7a5636), 0, .25, 0); To(stump, .245, .014, iron, 0, .4, 0, PI / 2); anvil(stump, 0, .5, 0, 1, .5); hammer(stump, .1, .87, .02, .4, PI / 2);
    X.barrel(g, -3.2, f + 1.25, .72); for (let i = 0; i < 3; i++) Cy(g, .012, .012, .8, iron, -3.2 + i * .06, .75, f + 1.22, .1 - i * .1, .15);
    // right of the door: finished work for sale, a wheel in for repair
    wheel(g, 1.35, .54, f + .22, .48, 0, -.16); wheel(g, 1.85, .46, f + .42, .4, -.2, -.2);
    B(g, 1.5, .07, .05, m, 2.35, 2.28, f + .05); X.row(5, 1.75, 2.95, (x, i) => { if (i < 4) shoe(g, x, 2.16, f + .09, .085, metal(0x6a6d70, .35)); });
    shoe(g, 0, 2.27, f + .12, .11, gold);
    const rack = grp(g, 2.85, 0, f + .55); rack.solid = true; for (const s of [-1, 1]) B(rack, .06, 1, .06, m, s * .42, .5, 0); B(rack, .95, .06, .08, m, 0, .95, 0); B(rack, .95, .06, .3, m, 0, .2, 0);
    X.row(5, -.34, .34, (x, i) => { Cy(rack, .015, .015, 1.15, wood(0x9c7a52), x, .72, .06, -.08); i % 2 ? B(rack, .16, .2, .015, iron, x, 1.36, .02) : [-.05, 0, .05].forEach(a => Cy(rack, .006, .006, .22, iron, x + a, 1.38, .02)); });
    HOMES.lantern(g, .98, 1.85, f + .16);
  },
  inn: { wall: ['brick', 0x8a5a48, 0xb8a898], trim: 0x4a3524, floor: ['flag', 0x7f786c, 0x5a544c], beams: 0x3a2616, ceil: ['boards', 0x6a4a30], bare: 1 },
  in(g, L, k) {
    const { ix, iz, H } = k, m = wood(0x6e4a2e), br = M('brick', 0x7a4030, 0xa89888);
    // the great forge, its hood running up through the roof
    const f = grp(g, -ix + 1, 0, -iz + .68); f.solid = true; Bn(f, 1.9, .82, 1.25, br, 0, .41, 0); B(f, 2, .1, 1.35, M('flag', 0x6f6a62), 0, .87, 0); Bn(f, .5, .42, .06, C(0x0d0b0a, 1), .4, .36, .61);
    for (let i = 0; i < 90; i++) Sp(f, R(.035, .07), i % 5 < 2 ? glow(pick([0xff5a12, 0xff8a2a]), 3) : C(0x191616, .85), R(-.62, .62), .94 + R(0, .05), R(-.4, .42)); X.flame(f, 0, .96, 0, 1.7, 16);
    const hood = add(f, new THREE.CylinderGeometry(.34, 1.25, .85, 4, 1), metal(0x3a3c40, .45), 0, 2.02, -.02, PI / 4); hood.scale.z = .74; Bn(f, .5, H - 2.4, .42, metal(0x3a3c40, .45), 0, (H + 2.4) / 2, 0); B(f, 1.8, .06, .05, copper, 0, 1.6, .64);
    lamp(f, 0, 1.35, .75, 0xff7a30, 13, 9, true); lamp(f, .1, 1.05, .3, 0xff7a30, 5, 5);
    B(f, .05, .05, .9, glow(0xffa040, 3), .45, 1.0, .5, .25); Cy(f, .02, .02, .6, iron, .58, 1.0, 1.0, PI / 2 - .05, 0);
    // bellows
    const bl = grp(g, -ix + 2.5, 0, -iz + .55); bl.solid = true; for (const s of [-1, 1]) B(bl, .07, .75, .07, m, s * .3, .37, 0); B(bl, .62, .05, .8, m, 0, .72, 0); add(bl, new THREE.CylinderGeometry(.36, .3, .28, 14), M('panel', 0x5a3020), 0, .89, 0); B(bl, .66, .05, .84, m, 0, 1.06, 0, 0, .1); Cy(bl, .02, .02, .9, m, .2, 1.3, .35, .9);
    // the anvil in the middle, a bar half worked
    const a = grp(g, .15, 0, -.35); a.solid = true; Cy(a, .28, .33, .5, wood(0x7a5636), 0, .25, 0); for (const y of [.12, .4]) To(a, .3, .015, iron, 0, y, 0, PI / 2); anvil(a, 0, .5, 0, 1.25, -.4); B(a, .5, .03, .04, glow(0xff8a30, 3), .15, .98, .05, .5); hammer(a, .05, 1.02, -.04, .9, PI / 2); lamp(a, .2, 1.2, .2, 0xff8a40, 1.5, 3);
    // quenching trough and barrel
    const tr = grp(g, -ix + .4, 0, .9); tr.solid = true; B(tr, .5, .45, 1.2, wood(0x6e4a2e), 0, .3, 0); B(tr, .4, .02, 1.1, C(0x3a5a68, .05), 0, .51, 0); for (const s of [-1, 1]) B(tr, .54, .5, .05, iron, 0, .3, s * .4);
    X.barrel(g, -ix + .42, 2.1, .95); for (let i = 0; i < 4; i++) Cy(g, .012, .012, 1.2, iron, -ix + .4 + i * .05, .95, 2.1, .1 - i * .08, .12 - i * .06);
    // tongs and hammers on the left wall
    const tl = grp(g, -ix + .02, 1.55, 1.1, PI / 2); B(tl, 1.9, .1, .04, m, 0, .4, .02); X.row(8, -.82, .82, (x, i) => { if (i % 2) hammer(tl, x, .12, .07); else for (const s of [-1, 1]) { Cy(tl, .011, .011, .62, iron, x + s * .025, .05, .06, 0, s * .07); } });
    // back wall: swords crossed over a shield, a row of shoes
    const sh = grp(g, 1.55, 2.02, -iz + .06, 0, 1.25); Sp(sh, .36, metal(0x8a2a24, .4), 0, 0, 0, 1, 1, .2); To(sh, .36, .03, steel, 0, 0, .02); Sp(sh, .08, brass, 0, 0, .07); sword(sh, 0, -.05, .1, .8); sword(sh, 0, -.05, .12, -.8);
    B(g, 1.7, .08, .04, m, 1.55, 1.36, -iz + .02); X.row(6, .85, 2.25, x => shoe(g, x, 1.24, -iz + .06, .09, metal(0x7a7d80, .3)));
    // grindstone
    const gs = grp(g, 1.2, 0, -iz + .55); gs.solid = true; for (const s of [-1, 1]) { B(gs, .06, .75, .08, m, s * .16, .37, .16, 0, .25); B(gs, .06, .75, .08, m, s * .16, .37, -.16, 0, -.25); } Cy(gs, .36, .36, .12, M('flag', 0xa8a294), 0, .74, 0, 0, PI / 2); Cy(gs, .02, .02, .55, iron, .05, .74, 0, 0, PI / 2); Tube(gs, [[.32, .74, 0], [.32, .56, 0], [.42, .56, 0]], .014, iron);
    // the bench: vice, chisels, work in hand; racks of finished iron
    const bn = grp(g, ix - .36, 0, .75, -PI / 2); bn.solid = true; B(bn, 2.6, .09, .65, wood(0x8a6540), 0, .84, 0, 0, 0, 0, .02); for (const x of [-1.2, 0, 1.2]) for (const z of [-.24, .24]) B(bn, .1, .8, .1, m, x, .4, z); B(bn, 2.5, .04, .55, m, 0, .22, 0);
    const v = grp(bn, -.9, .89, .2); B(v, .16, .16, .14, metal(0x3f5a6a, .4), 0, .1, 0); B(v, .2, .1, .05, steel, 0, .22, .04); B(v, .2, .1, .05, steel, 0, .22, .12); Cy(v, .02, .02, .3, steel, 0, .13, .2, PI / 2); Cy(v, .009, .009, .24, steel, 0, .13, .34, 0, PI / 2);
    X.row(4, -.3, .2, x => shoe(bn, x, .9, .05, .08, metal(0x7a7d80, .3)).rotation.set(PI / 2, 0, R(6), 'YXZ')); B(bn, .5, .05, .3, m, .75, .91, 0); X.row(6, .55, .95, x => Cy(bn, .012, .008, .26, steel, x, .95, 0, PI / 2)); X.row(4, -1, 1, (x, i) => i % 2 ? X.crate(bn, x, .24, 0, .45, .4, .22, [0x2a2a2c, 0x3a3a3e], 0, .05) : X.sack(bn, x, 0, 0x4a4440, .75, .24));
    const wr = grp(g, ix - .02, 1.75, .75, -PI / 2); B(wr, 2.4, 1, .03, M('boards', 0x6e4a2e), 0, 0, .015); const gate = grp(wr, -.75, 0, .06); for (const y of [-.36, .36]) B(gate, .7, .03, .03, iron, 0, y, 0); X.row(6, -.32, .32, x => { Cy(gate, .01, .01, .85, iron, x, 0, 0); add(gate, new THREE.ConeGeometry(.02, .07, 4), iron, x, .46, 0); });
    X.row(3, -.1, .3, x => { B(wr, .13, .3, .02, iron, x, .15, .05); Cy(wr, .012, .012, .5, wood(0x9c7a52), x, -.2, .06); }); To(wr, .24, .025, iron, .8, .1, .06); To(wr, .15, .018, iron, .8, .1, .07); 
    // chains, coal, lantern
    for (const x of [.4, .62]) for (let i = 0; i < 12; i++) To(g, .035, .009, iron, x, H - .2 - i * .06, .9, 0, i % 2 ? PI / 2 : 0); Tube(g, [[.4, H - .9, .9], [.4, H - 1.02, .92], [.48, H - 1.05, .92], [.5, H - .97, .92]], .015, iron);
    const cb = grp(g, 2.6, 0, -iz + .5); cb.solid = true; B(cb, .85, .4, .7, m, 0, .2, 0); for (let i = 0; i < 60; i++) Sp(cb, R(.04, .08), C(0x201d1d, .6), R(-.36, .36), .4 + R(0, .1), R(-.28, .28)); Cy(cb, .015, .015, .8, m, .1, .75, .1, .4); B(cb, .22, .28, .02, iron, .1, .42, -.04, 0, .4);
    P.pendant(g, 1.2, 2.15, .7, 0x3a3c40, 0, 14); P.pendant(g, -1.4, 2.15, 1.2, 0x3a3c40, 0, 10); lamp(g, 1.4, 2.0, -1.4, 0xffc890, 7, 7); X.pic(L, .8, .55, 1.5, 1.75, iz - .03, PI, X.chalk('To do', [['Mill hinges', 'Mon'], ['Bay mare, 4 shoes', 'Tue'], ['Cart tyre', 'Fri']], '#ffb45a'));
  } });

// ==================== THE BAKERY ====================
const breads = {
  bag(g, x, y, z, rx = 0, rz = 0) { const q = grp(g, x, y, z); q.rotation.set(rx, 0, rz); const c = Sp(q, .045, M('plaster', 0xc98a42, 0xe8b870), 0, 0, 0, 1, 6.5, 1); for (let i = -3; i < 4; i++) B(q, .05, .012, .02, C(0xf3d9a4, .9), 0, i * .07, .04, 0, 0, .5); },
  round(g, x, y, z, s = 1) { Sp(g, .12 * s, M('plaster', 0xb87434, 0xe0b070), x, y + .05 * s, z, 1, .62, 1); for (const a of [-.4, .4]) B(g, .17 * s, .01, .014, C(0xf3dcae, .9), x, y + .124 * s, z, a * 2); },
  tin(g, x, y, z, ry = 0) { const q = grp(g, x, y, z, ry); B(q, .24, .1, .12, M('plaster', 0xc08040), 0, .05, 0, 0, 0, 0, .02); Sp(q, .075, M('plaster', 0xb06a2c, 0xd99a50), 0, .1, 0, 1.6, .6, .85); },
  crois(g, x, y, z, ry = 0) { const q = grp(g, x, y, z, ry); for (let i = -3; i < 4; i++) Sp(q, .042 - Math.abs(i) * .007, M('plaster', 0xd08a3a, 0xf0c070), i * .036, .03, Math.abs(i) * Math.abs(i) * .006, 1, .9, 1.1); },
  pretzel(g, x, y, z, s = 1, m = M('plaster', 0xa8602a, 0xc98442)) { const q = grp(g, x, y, z, 0, s); To(q, .11, .035, m, -.09, .03, 0); To(q, .11, .035, m, .09, .03, 0); To(q, .13, .035, m, 0, -.06, 0, 0, 0, 6.28); for (let i = 0; i < 12; i++) B(q, .012, .012, .012, china, R(-.18, .18), R(-.14, .12), .035); },
  donut(g, x, y, z, c) { To(g, .05, .026, M('plaster', 0xc98a42), x, y + .024, z, PI / 2); To(g, .05, .022, C(c, .3), x, y + .034, z, PI / 2); },
  cake(g, x, y, z, c, s = 1, tiers = 1) { Cy(g, .03 * s, .1 * s, .1 * s, china, x, y + .05 * s, z); Cy(g, .17 * s, .17 * s, .015, china, x, y + .105 * s, z); for (let t = 0; t < tiers; t++) { const r = (.145 - t * .045) * s, yy = y + .11 * s + t * .1 * s; Cy(g, r, r, .1 * s, C(c, .5), x, yy + .05 * s, z); To(g, r, .014 * s, china, x, yy + .1 * s, z, PI / 2); X.row(8, 0, PI * 1.75, a => Sp(g, .016 * s, C(0xc82838, .25), x + Math.cos(a) * r * .75, yy + .115 * s, z + Math.sin(a) * r * .75)); } } };
SHOPS.breads = breads;
SHOPS.add({ id: 'bakery', x: 64, z: 6, ry: -PI / 2, w: 7, d: 6, h: 3,
  ex: { wall: pl(0xf0dcb0, 0xd9b880), base: ['brick', 0xb06a4c, 0xe0d0b8], quoin: 0xe8dcc4, roof: ['pantile', 0xb0522e, 0xd08050], shape: 'gz', rise: 2.3, trim: 0xf7efdc, door: 0x3f7a78, chim: ['brick', 0xa86048, 0xd0c0a8], cx: 1.6, cz: -1.4, ch: 2.6, cy: 4.1 },
  wins: [{ f: 'f', c: 2.05, y: 1.5, w: 1.5, h: 1.35, nb: 1, ns: 1 }, { f: 'f', c: -2.05, y: 1.45, w: 1.8, h: 1.3, nb: 1, ns: 1 }],
  out(g, L, k) {
    const f = k.fz, t = M('paint', 0x3f7a78);
    X.sign(g, L, 'BAKERY', 2.9, .62, 0, 3.55, f + .1, { bg: 0x3f7a78, fg: '#fff0cc', sub: 'fresh from the oven since dawn' });
    // the bow window, full of the morning's baking
    const b = grp(g, -2.05, 0, f); b.solid = true; B(b, 2.1, .75, .55, t, 0, .4, .26); B(b, 2.2, .06, .65, white, 0, .8, .28); B(b, 2.2, .1, .65, white, 0, 2.14, .28); for (const x of [-1.03, 1.03]) B(b, .06, 1.3, .06, white, x, 1.46, .55); for (const x of [-.35, .35]) B(b, .03, 1.3, .03, white, x, 1.46, .56); B(b, 2.06, .03, .03, white, 0, 1.78, .56);
    for (const x of [-.7, 0, .7]) B(b, .56, .5, .02, M('paint', 0x4f8f8c), x, .4, .54);
    X.glass(L, 2.06, 1.3, .015, -2.05, 1.46, f + .55); B(b, 1.9, .03, .22, white, 0, 1.38, .14);
    breads.cake(b, -.7, .83, .32, 0xf4b8c4, 1.25, 2); breads.cake(b, .72, .83, .32, 0x6a3a22, 1.15); X.row(3, -.32, .32, (x, i) => breads.round(b, x, .83, .36, 1.05)); X.row(5, -.8, .8, (x, i) => i % 2 ? breads.crois(b, x, 1.4, .14) : breads.tin(b, x, 1.4, .14));
    X.awning(g, -2.05, 2.42, f + .1, 2.35, .95, 0x3f7a78, 0xfbf3e0, .3); X.awning(g, 2.05, 2.42, f + .05, 1.9, .9, 0x3f7a78, 0xfbf3e0, .3);
    X.hang(g, 1.02, 2.55, f, 0xfbf0d8, q => breads.pretzel(q, 0, .03, .05, 1.15), .32);
    // the bread cart
    const c = grp(g, 2.2, 0, f + 1.0); c.solid = true; B(c, 1.35, .08, .7, wood(0xa8794c), 0, .68, 0); for (const s of [-1, 1]) { B(c, 1.35, .14, .03, wood(0x8a6540), 0, .78, s * .35); SHOPS.kit.wheel(c, .35, .38, s * .42, .34); B(c, .06, .68, .06, wood(0x6e4a2e), -.55, .34, s * .28); Cy(c, .022, .022, .55, wood(0x6e4a2e), -.9, .74, s * .28, 0, PI / 2 + .12); }
    for (const [x, n] of [[-.42, 0], [.02, 1], [.45, 2]]) { La(c, [[0, 0], [.16, 0], [.2, .22], [.18, .22], [.15, .03], [0, .03]], M('weave', 0xb98a50), x, .72, 0); if (n == 0) for (let i = 0; i < 6; i++) breads.bag(c, x + R(-.09, .09), 1.0, R(-.09, .09), R(-.2, .2), R(-.2, .2)); else for (let i = 0; i < 4; i++) breads.round(c, x + (i % 2 - .5) * .17, .9, (i > 1 ? .5 : -.5) * .17, .75); }
    X.sack(g, 3.25, f + .45, 0xe4d8b8, 1); X.sack(g, 3.05, f + .3, 0xd8c8a4, .9); X.aboard(g, L, -.95, f + 1.35, .25, 'Today', ['Sourdough', 'Seeded cob', 'Cherry tart'], 0x3f7a78);
    HOMES.lantern(g, .9, 1.85, f + .16); X.pot(g, -3.35, f + .9, 0xb5653f, .26, 0x5a8a45, [0xf0d060, 0xf5f0e0]);
  },
  inn: { wall: pl(0xf7e8c8, 0xecd4a0), wains: 0x5a9492, trim: 0xf7efdc, floor: ['check', 0xf0e4cc, 0xc07a50], beams: 0x9c7a52, ceil: pl(0xfaf2e0) },
  in(g, L, k) {
    const { ix, iz, H } = k, m = wood(0xa8794c), br = M('brick', 0xb06a4c, 0xe0d0b8);
    // the glass counter
    const c = grp(g, -.9, 0, .45); c.solid = true; B(c, 3.6, .5, .7, M('paint', 0x3f7a78), 0, .27, 0); X.row(5, -1.4, 1.4, x => B(c, .58, .34, .02, M('paint', 0x5a9492), x, .28, .355)); B(c, 3.6, .03, .62, china, 0, .54, 0); B(c, 3.66, .06, .4, m, 0, 1.18, -.14); for (const x of [-1.78, 0, 1.78]) B(c, .03, .62, .03, brass, x, .86, .33); B(c, 3.6, .015, .34, china, 0, .86, -.1);
    X.glass(L, 3.56, .64, .012, -.9, .86, .8); X.glass(L, 3.56, .012, .4, -.9, 1.18, .65);
    X.row(15, -1.6, 1.6, (x, i) => { const z = .17; if (i < 5) breads.crois(c, x, .56, z, .3); else if (i < 10) { breads.donut(c, x, .56, z + .06, pick([0xf29ab4, 0x5a3018, 0xf8f0dc, 0xf4c84a])); breads.donut(c, x, .56, z - .1, pick([0xf29ab4, 0x5a3018, 0xf8f0dc])); } else { Cy(c, .08, .065, .04, M('plaster', 0xd9a050), x, .58, z); Cy(c, .066, .066, .01, C(pick([0xb0202c, 0xf0b030, 0x5a2a5a]), .2), x, .602, z); } });
    X.row(9, -1.6, 1.6, (x, i) => { if (i % 3 == 2) breads.cake(c, x, .87, -.08, [0xf4b8c4, 0xfaf0dc, 0x6a3a22][(i - 2) / 3], .72); else { B(c, .13, .09, .2, C(i % 2 ? 0xf0d8a0 : 0x7a4428, .6), x, .92, -.08); B(c, .13, .02, .2, china, x, .975, -.08); } });
    breads.cake(c, -1.45, 1.21, -.14, 0xf9e4ea, 1.25, 3); X.till(c, 1.35, 1.21, -.14, 0); La(c, [[0, 0], [.17, 0], [.21, .12], [.19, .12], [.15, .02], [0, .02]], M('weave', 0xb98a50), .5, 1.21, -.12); for (let i = 0; i < 6; i++) breads.round(c, .5 + Math.cos(i) * .1, 1.26, -.12 + Math.sin(i) * .09, .5);
    // the brick oven with the fire going, and the peel
    const o = grp(g, 2.15, 0, -iz + .72); o.solid = true; Bn(o, 2.1, .95, 1.4, br, 0, .47, 0); B(o, 2.2, .08, 1.5, M('flag', 0xb8ac98), 0, .98, 0); const dm = Sp(o, .82, M('plaster', 0xe6cfa4, 0xc9a878), 0, 1.02, -.1, 1.16, .98, .82); for (let i = 0; i < 9; i++) { const a = PI * i / 8; B(o, .13, .16, .16, br, Math.cos(a) * .42, 1.08 + Math.sin(a) * .42, .58, 0, 0, a - PI / 2); }
    Cy(o, .37, .37, .03, C(0x140c08, 1), 0, 1.08, .585, PI / 2); B(o, .9, .1, .1, M('flag', 0xb8ac98), 0, 1.03, .62); X.flame(o, 0, 1.08, .63, .95, 12); Bn(o, .55, H - 1.75, .5, br, 0, (H + 1.75) / 2, -.2); lamp(o, 0, 1.3, 1.1, 0xff8a3a, 9, 8, true);
    Cy(o, .22, .22, .04, C(0x140c08, 1), 0, .42, .69, PI / 2); for (let i = 0; i < 6; i++) Cy(o, .06, .06, .3, wood(0x7a5636), -.15 + (i % 3) * .14, .32 + Math.floor(i / 3) * .12, .62, PI / 2);
    B(g, .3, .42, .02, m, .72, 1.75, -iz + .1); Cy(g, .017, .017, 1.45, m, .72, .85, -iz + .12, .02);
    // racks of loaves the length of the back wall
    const rk = grp(g, -1.75, 0, -iz + .24); rk.solid = true; for (const x of [-1.5, 0, 1.5]) B(rk, .06, 2.2, .4, m, x, 1.1, 0); for (let j = 0; j < 4; j++) { const y = .35 + j * .52; B(rk, 3, .04, .42, m, 0, y, 0, 0, .12); X.row(9, -1.32, 1.32, (x, i) => { if (Math.abs(x) < .1) return; if (j == 3) breads.round(rk, x, y + .03, .02, 1.05); else if (j == 2) breads.tin(rk, x, y + .03, .03, PI / 2); else if (j == 1) breads.round(rk, x, y + .03, .02, .95); else { La(rk, [[0, 0], [.12, 0], [.15, .18], [0, .18]], M('weave', 0xb98a50), x, y + .02, 0); for (let q = 0; q < 3; q++) breads.crois(rk, x, y + .18, -.05 + q * .05, q); } }); }
    // baguettes upright by the door, the dough table, flour
    const bk = grp(g, -ix + .45, 0, 1.95); bk.solid = true; La(bk, [[0, 0], [.22, 0], [.28, .55], [.25, .55], [.2, .03], [0, .03]], M('weave', 0xb98a50)); for (let i = 0; i < 13; i++) breads.bag(bk, R(-.16, .16), .68, R(-.16, .16), R(-.15, .15), R(-.15, .15));
    P.table(g, ix - .7, .95, .8, 1.5, 0xb98a5a); const T = grp(g, ix - .7, .775, .95); Cy(T, .32, .32, .012, C(0xfaf6ec, .95), 0, .005, 0); Sp(T, .15, C(0xf3e4c4, .8), .02, .04, -.3, 1.1, .6, 1.1); Sp(T, .12, C(0xf3e4c4, .8), -.1, .04, .1, 1.2, .5, 1); Cy(T, .035, .035, .4, m, .15, .04, .28, PI / 2, 0); La(T, [[0, 0], [.1, 0], [.18, .13], [.165, .13], [.09, .02], [0, .02]], china, .05, 0, .58); 
    X.sack(g, ix - .35, 2.15, 0xe4d8b8, 1.1); X.sack(g, ix - .8, 2.4, 0xd8c8a4, 1); X.sack(g, 1.45, 2.35, 0xe4d8b8, .9);
    X.pic(L, 1.25, .95, ix - .04, 1.85, .9, -PI / 2, X.chalk("Today's bake", [['Sourdough', '4'], ['Farmhouse tin', '3'], ['Baguette', '2'], ['Croissant', '2'], ['Cherry tart', '3']])); P.pic(g, -ix + .02, 1.8, .4, PI / 2, .8, .55, 1);
    for (const x of [-2, -.2]) P.pendant(g, x, 2.15, .55, 0x3f7a78, 1, 8); lamp(g, -1.2, 2.3, -1.6, 0xffd0a0, 7, 8); lamp(g, 1.8, 2.3, 1.2, 0xffd0a0, 6, 8);
  } });

// ==================== THE SUPERMARKET ====================
const goods = [0xc83a30, 0x3868b8, 0xe8b030, 0x48984a, 0xe8762c, 0x8a4a9a, 0xf0ead8, 0x2a8a94];
const LB = SHOPS.labels;
// stems, leaves and a name card for a crate of n: apples, cabbages, pears, oranges, tomatoes, lemons, aubergines, potatoes
const fruit = (q, n, d) => { LB.put(q, 'veg' + n, 0, .085, d, .3, .09, { one: 1 }); for (const o of [...q.children]) { if (o.scale.x !== 1 || o.scale.y === 1) continue; const { x, y, z } = o.position, r = .052 * o.scale.y, lf = C(0x4a8a34, .6);
  if (n == 0 || n == 2) { Cy(q, .004, .005, .03, dark, x, y + r + .01, z, .2, .2); Sp(q, .016, lf, x + .016, y + r + .012, z, 1.3, .3, .7); if (n == 2) Sp(q, .034, C(0x9ac04a, .4), x, y + r * .7, z, 1, 1.1, 1); }
  else if (n == 1) for (let i = 0; i < 4; i++) Sp(q, .05, C(i % 2 ? 0x7ab85a : 0x9ad07a, .6), x + Math.cos(i * 1.57) * .03, y + .01, z + Math.sin(i * 1.57) * .03, 1, 1.1, 1);
  else if (n == 3) Sp(q, .008, lf, x, y + r, z, 1, .5, 1); else if (n == 4 || n == 6) for (let i = 0; i < 3; i++) B(q, .045, .005, .012, lf, x, y + r + .002, z, i * 1.05, 0, 0, 0);
  else if (n == 5) Sp(q, .02, C(0xf4d040, .4), x + .045, y + .01, z, 1.3, .8, .8); else for (let i = 0; i < 2; i++) Sp(q, .007, C(0x6a4a24), x + R(-.03, .03), y + r * .8, z + R(-.02, .02)); } };
const pack = (g, x, y, z, k, c) => { const n = goods.indexOf(c);
  if (k == 0) { B(g, .15, .24, .09, C(c, .5), x, y + .12, z, 0, 0, 0, 0); B(g, .152, .012, .03, C(0xfaf4e4, .6), x, y + .236, z, 0, 0, 0, 0); LB.put(g, 'box' + n, x, y + .12, z, .148, .236, { d: .0462 }); }
  else if (k == 1) { Cy(g, .05, .05, .13, steel, x, y + .065, z); for (const h of [.006, .126]) To(g, .051, .005, steel, x, y + h, z, PI / 2); To(g, .034, .003, chrome, x, y + .131, z, PI / 2); LB.wrap(g, 'tin' + n, x, y + .066, z, .0525, .104); }
  else if (k == 2) { X.bottle(g, x, y, z, c, 1); Cy(g, .017, .017, .03, C([0xfaf4e4, 0xfaf4e4, 0xc83a30, 0x2a2a2a, 0x48984a, 0xe8b030, 0xe8b030, 0xfaf4e4][n], .4), x, y + .275, z); LB.wrap(g, 'bot' + n, x, y + .082, z, .0385, .088); }
  else { P.jar(g, x, y, z, c, 1.15); LB.wrap(g, 'jar' + n, x, y + .056, z, .0535, .062); } };
SHOPS.add({ id: 'market', x: 52, z: 14, ry: PI, w: 10, d: 8, h: 3.4,
  ex: { wall: ['brick', 0xb8745a, 0xe4d6c0], base: ['stone', 0x9a978e, 0xc0bbac], quoin: 0xe8dcc4, roof: ['slate', 0x55616c, 0x75705f], shape: 'hip', rise: 2, trim: 0xf5efe0, door: 0x2f6a44, nochim: 1 },
  wins: [-1, 1].map(a => ({ f: 'f', c: a * 2.75, y: 1.45, w: 3, h: 1.6, nb: 1, ns: 1 })),
  out(g, L, k) {
    const f = k.fz, gr = M('paint', 0x2f6a44);
    B(g, k.w + .1, .72, .16, gr, 0, 2.92, f + .08).kind = 'basic'; B(g, k.w + .2, .07, .24, white, 0, 3.3, f + .1); B(g, k.w + .2, .06, .22, M('paint', 0xe8a02c), 0, 2.55, f + .1);
    X.pic(L, 6.4, .62, 0, 2.93, f + .17, 0, (c, W, H) => { c.fillStyle = '#2f6a44'; c.fillRect(0, 0, W, H); X.text(c, 'SUPERMARKET', W / 2, H * .54, Math.round(H * .74), '#fff3d4', 'bold Georgia, serif'); for (const s of [-1, 1]) { const x = W / 2 + s * W * .43; c.fillStyle = '#e04030'; c.beginPath(); c.arc(x - H * .1, H * .55, H * .2, 0, 7); c.arc(x + H * .1, H * .55, H * .2, 0, 7); c.fill(); c.fillStyle = '#7ab84a'; c.beginPath(); c.ellipse(x + H * .1, H * .25, H * .14, H * .06, -.5, 0, 7); c.fill(); } }, { out: 1 });
    for (const x of [-k.w / 2 + .15, -1, 1, k.w / 2 - .15]) { B(g, .22, 2.5, .14, gr, x, 1.25, f + .06); B(g, .3, .2, .2, white, x, .1, f + .07); }
    for (const a of [-1, 1]) X.awning(g, a * 2.85, 2.5, f + .12, 3.5, 1.15, 0x2f6a44, 0xfbf3e0, .4);
    // fruit and vegetables stacked in crates on the pavement
    const stand = (x, sets) => { const q = grp(g, x, 0, f + .75); q.solid = true; for (let j = 0; j < 2; j++) { B(q, 2.7, .05, .5, wood(0x8a6540), 0, .72 - j * .32, -.25 + j * .48, 0, .25); X.row(4, -1, 1, (xx, i) => fruit(X.crate(q, xx, .73 - j * .32, -.25 + j * .48, .62, .46, .16, sets[j * 4 + i], 0, i == 1 && !j ? .08 : .055, .25), [A, Ca, Gn, Or, To2, Le, Au, Po].indexOf(sets[j * 4 + i]), .24)); } for (const s of [-1, 1]) for (const z of [-.45, .4]) B(q, .06, z < 0 ? .7 : .38, .06, wood(0x6e4a2e), s * 1.25, z < 0 ? .35 : .19, z); };
    const A = [0xc82e2a, 0xd84a34], Gn = [0x7ab03a, 0x8ac04a], Or = [0xf08a24, 0xe87a1c], Le = [0xf4d040, 0xf0c830], To2 = [0xd83020], Au = [0x4a2a5a, 0x3a2048], Po = [0xb8925c, 0xa88048], Ca = [0x5a9a3c, 0x7ab85a];
    stand(-2.9, [A, Ca, Gn, Or, To2, Le, Au, Po]); stand(2.9, [Le, Or, A, Ca, Gn, Po, To2, Au]);
    // a trolley, and the day's offers
    const t = grp(g, -1.05, 0, f + 1.25, .5); t.solid = true; for (let i = 0; i < 7; i++) { B(t, .42, .008, .008, chrome, 0, .5 + i * .05, .32); B(t, .42, .008, .008, chrome, 0, .5 + i * .05, -.32); for (const s of [-1, 1]) B(t, .008, .008, .64, chrome, s * .21, .5 + i * .05, 0); } for (let i = 0; i < 8; i++) { for (const s of [-1, 1]) B(t, .008, .32, .008, chrome, s * .21, .65, -.32 + i * .09); B(t, .42, .008, .008, chrome, 0, .5, -.32 + i * .09); } for (const a of [-1, 1]) for (const b of [-1, 1]) { Cy(t, .045, .045, .03, dark, a * .18, .05, b * .28, 0, PI / 2); Cy(t, .01, .01, .42, chrome, a * .18, .28, b * .28); } Cy(t, .018, .018, .46, M('paint', 0xe8a02c), 0, .9, -.38, 0, PI / 2); X.row(4, -.1, .1, (x, i) => pack(t, x, .51, i * .12 - .18, i % 4, goods[i]));
    X.aboard(g, L, 1.15, f + 1.45, -.2, 'Offers', ['Apples 2 for 1', 'Milk half price', 'Farm eggs'], 0x2f6a44);
    HOMES.lantern(g, -.92, 2.0, f + .22); HOMES.lantern(g, .92, 2.0, f + .22); LB.flush(L, g);
  },
  inn: { wall: ['paint', 0xf6efdc], wains: 0x4f8a62, trim: 0xf5efe0, floor: ['tile', 0xe6dfd0, 0xb8ae9c], ceil: ['paint', 0xfaf6ea] },
  in(g, L, k) {
    const { ix, iz, H } = k, w1 = wood(0xb08a58), gr = M('paint', 0x2f6a44);
    // two aisles of shelving, open both sides
    for (const [z, e] of [[-1.45, 0], [.75, 3]]) { const a = grp(g, -1.2, 0, z); a.solid = true; B(a, 4.4, .12, .8, gr, 0, .06, 0); B(a, 4.4, 1.55, .05, w1, 0, .8, 0); for (const x of [-2.2, 2.2]) B(a, .06, 1.6, .84, w1, x, .8, 0); B(a, 4.5, .06, .88, gr, 0, 1.62, 0);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const y = .16 + j * .48; B(a, 4.36, .03, .38, w1, 0, y, s * .21); B(a, 4.36, .045, .012, C(0xf4c840, .6), 0, y, s * .405); let q = -2.08; let n = j * 2 + (s > 0 ? 1 : 0) + e; while (q < 2.05) { const kd = n % 4, c = goods[(n * 3 + j) % 8], m = 4; for (let i = 0; i < m && q < 2.1; i++, q += kd ? .115 : .165) pack(a, q, y + .015, s * .27, kd, c); LB.put(a, 'tag' + (n * 5 + j) % 8, q - (kd ? .29 : .41), y, s * .413, .13, .06, { one: 1, rx: 0, d: 0, flip: s < 0 }); n++; q += .03; } }
      X.row(5, -1.8, 1.8, (x, i) => { for (let q = 0; q < 6; q++) pack(a, x + (q % 3 - 1) * .17, 1.65, q > 2 ? .15 : -.12, (i + e) % 2 ? 0 : 1, goods[(i * 2 + e) % 8]); });
      B(a, 1.4, .3, .03, gr, 0, 2.55, 0); for (const s of [-.6, .6]) Cy(a, .006, .006, H - 2.7, dark, s, (H + 2.7) / 2, 0); for (const s of [0, PI]) X.pic(L, 1.36, .26, -1.2, 2.55, z + (s ? -.02 : .02), s, (c, W, HH) => { c.fillStyle = '#2f6a44'; c.fillRect(0, 0, W, HH); X.text(c, e ? 'TINS & CEREAL' : 'JARS & PASTA', W / 2, HH * .54, Math.round(HH * .56), '#fff3d4', 'bold Georgia, serif', W * .9); }, { lit: .85 }); }
    // cold cabinets down the right wall, lit inside
    const c = grp(g, ix - .36, 0, -1.1, -PI / 2); c.solid = true; B(c, 4.6, .3, .66, C(0xdfe4e6, .3), 0, .15, 0); B(c, 4.6, .24, .66, gr, 0, 2.18, 0); B(c, 4.6, 1.8, .05, C(0xf4f8fa, .4), 0, 1.15, -.3); for (let i = 0; i < 6; i++) B(c, .06, 1.8, .62, C(0xdfe4e6, .3), -2.27 + i * .908, 1.15, 0); B(c, 4.5, .04, .05, glow(0xe8f6ff, 2), 0, 2.03, .22);
    for (let j = 0; j < 4; j++) { B(c, 4.5, .025, .5, C(0xe8eef0, .3), 0, .34 + j * .43, -.02); X.row(30, -2.12, 2.12, (x, i) => { const b = Math.floor(i / 6); if (Math.abs(((x + 2.27) % .908)) < .06 || Math.abs(((x + 2.27) % .908) - .908) < .07) return; const y = .355 + j * .43; if (i % 6 == 2) LB.put(c, 'tag' + (b * 3 + j) % 8, x, y - .02, .238, .13, .055, { one: 1 }); if (b == 0) { X.bottle(c, x, y, .08, 0xfafaf6, 1.05); Cy(c, .018, .018, .03, C([0x3868b8, 0x48984a, 0xc83a30, 0x3868b8][j], .4), x, y + .288, .08); LB.wrap(c, j == 3 ? 'cold7' : 'cold0', x, y + .086, .08, .041, .092); } else if (b == 1) { Cy(c, .06, .06, .05, C(0xf4d060, .5), x, y + .03, .08); Cy(c, .06, .06, .05, C([0xf0b040, 0xfaf0d0][j % 2], .5), x, y + .085, .08); LB.wrap(c, 'cold1', x, y + .03, .08, .0625, .046); LB.wrap(c, 'cold1', x, y + .085, .08, .0625, .046); } else if (b == 2) { X.bottle(c, x, y, .08, [0xf08a24, 0xd83a40, 0x8ac04a, 0xf0c030][j], 1.05); Cy(c, .018, .018, .03, C(0xfaf4e4, .4), x, y + .288, .08); LB.wrap(c, ['cold2', 'bot0', 'bot3', 'bot6'][j].replace('bot0', 'jar0').replace('bot3', 'cold2'), x, y + .086, .08, .041, .092); } else if (b == 3) { B(c, .125, .14, .12, C([0x3868b8, 0xf0ead8, 0xc83a30, 0x48984a][j], .5), x, y + .07, .08, 0, 0, 0, 0); LB.put(c, ['cold3', 'cold4', 'cold4', 'cold3'][j], x, y + .066, .142, .118, .096, { one: 1 }); B(c, .127, .008, .122, white, x, y + .13, .08, 0, 0, 0, 0); } else { B(c, .12, .05, .2, C(0xf4f0e8, .4), x, y + .03, .06, 0, 0, 0, 0); B(c, .09, .03, .15, C([0xc84a44, 0xe88a78][j % 2], .3), x, y + .06, .06, 0, 0, 0, 0); for (const u of [-.025, .02]) B(c, .012, .032, .15, C(0xf8d8c8, .4), x + u, y + .061, .06, 0, 0, 0, 0); LB.put(c, 'cold' + (5 + j % 2), x, y + .03, .163, .1, .05, { one: 1 }); } }); }
    for (let i = 0; i < 5; i++) { const zz = -1.1 + 2.27 - .454 - i * .908; X.glass(L, .84, 1.76, .02, ix - .7, 1.16, zz, PI / 2, .13); Cy(c, .012, .012, .5, chrome, 2.27 - .908 * i - .85, 1.15, .36); } for (const z of [-2.4, -1.1, .2]) lamp(g, ix - 1.1, 1.7, z, 0xe8f0ff, 3.5, 5);
    // fresh produce down the left wall and across the back
    const cols = [[0xc82e2a], [0x7ab03a], [0xf08a24], [0xf4d040], [0xd83020], [0x4a2a5a], [0xb8925c], [0x5a9a3c]]; const pr = grp(g, -ix + .5, 0, .3, PI / 2); pr.solid = true; for (let j = 0; j < 2; j++) { B(pr, 4, .05, .5, w1, 0, .8 - j * .3, -.2 + j * .45, 0, .25); X.row(6, -1.65, 1.65, (x, i) => fruit(X.crate(pr, x, .81 - j * .3, -.2 + j * .45, .6, .42, .15, cols[(i + j * 3) % 8], 0, .055, .25), [0, 2, 3, 5, 4, 6, 7, 1][(i + j * 3) % 8], .22)); } B(pr, 4, .5, .9, gr, 0, .22, 0);
    X.pic(L, 2.2, .5, -ix + .04, 2.35, .3, PI / 2, (cx, W, HH) => { cx.fillStyle = '#e8a02c'; cx.fillRect(0, 0, W, HH); X.text(cx, 'FRESH TODAY', W / 2, HH * .54, Math.round(HH * .56), '#3a2410', 'bold Georgia, serif', W * .9); }, { lit: .85 });
    for (let j = 0; j < 4; j++) X.shelf(g, -.6, .5 + j * .5, -iz, 0, 7, .36, 0xb08a58, (q, y, z) => { X.row(40, -3.35, 3.35, (x, i) => pack(q, x, y, z, [2, 1, 3, 0][(Math.floor(i / 5) + j) % 4], goods[(Math.floor(i / 5) * 3 + j) % 8])); X.row(8, -3, 3, (x, i) => LB.put(q, 'tag' + (i * 3 + j) % 8, x, y - .012, z + .19, .13, .055, { one: 1 })); });
    // the till by the door
    const t = grp(g, 2.9, 0, iz - 1.3); t.solid = true; B(t, 2.1, .85, .7, gr, 0, .43, 0); B(t, 2.2, .06, .78, w1, 0, .88, 0); B(t, 1.25, .025, .5, dark, -.35, .92, 0); for (let i = 0; i < 5; i++) pack(t, -.8 + i * .2, .93, R(-.12, .12), i % 4, goods[i]); X.till(t, .75, .91, 0, 0, 0x5a6a70); B(t, .3, .02, .3, steel, .4, .925, 0); for (let i = 0; i < 6; i++) B(t, .5, .012, .22, C(goods[i], .5), -.4, .3 + i * .09, .365, 0, .5);
    for (let i = 0; i < 6; i++) { B(g, .44, .05, .32, C(0xc83a30, .5), 1.15, .1 + i * .07, iz - .5); } Tube(g, [[.95, .5, iz - .5], [1.0, .68, iz - .5], [1.3, .68, iz - .5], [1.35, .5, iz - .5]], .012, chrome);
    for (const x of [-3.2, 0, 3]) for (const z of [-2.6, -.35, 2.2]) { B(g, 1.2, .05, .22, glow(0xfff2d8, 1.6), x, H - .05, z); lamp(g, x, H - .35, z, 0xfff0d8, 5.5, 8); }
    LB.flush(L, g);
  } });

function stripes() {
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 64, 64);
  const cols = ['#d02828', '#2848c0'];
  c.lineWidth = 10;
  for (let i = -2; i < 6; i++) {
    c.strokeStyle = cols[(i + 10) % 2];
    c.beginPath();
    c.moveTo(i * 16 - 8, 70);
    c.lineTo(i * 16 + 24, -6);
    c.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}
// ==================== THE HAIRDRESSER ====================
const scissors = (q, s = 1) => { for (const a of [-1, 1]) { const b = grp(q, 0, 0, .05, 0, s); b.rotation.z = a * .32; B(b, .035, .34, .012, steel, 0, .12, 0, 0, 0, 0, 0); To(b, .05, .014, gold, a * .012, -.12, 0); } Sp(q, .018, gold, 0, 0, .065); };
SHOPS.add({ id: 'hair', x: 44, z: -12, ry: 0, w: 7, d: 6, h: 3,
  ex: { wall: pl(0xeec4c0, 0xd9a09c), base: ['brick', 0xd8c8bc, 0xf0e8dc], corner: 1, roof: ['slate', 0x6a5a68, 0x8a7480], shape: 'gz', rise: 2.3, trim: 0xfbf4ea, door: 0xa8385c, cx: 1.8, cz: -1.2, cy: 4 },
  out(g, L, k) {
    const f = k.fz;
    X.sign(g, L, 'HAIRDRESSER', 3.3, .62, 0, 3.55, f + .1, { bg: 0xa8385c, fg: '#fff2e4', sub: 'cuts, curls and colour' });
    for (const a of [-1, 1]) X.awning(g, a * 2.08, 2.45, f + .05, 1.95, .9, 0xc85a7c, 0xfdf4ec, .3);
    // the turning pole
    const p = grp(g, -1.03, 1.55, f + .22); Cy(p, .1, .1, .12, brass, 0, -.42, 0); Cy(p, .1, .1, .12, brass, 0, .42, 0); Sp(p, .1, china, 0, .54, 0); Sp(p, .07, brass, 0, -.52, 0); B(p, .05, .05, .24, brass, 0, .42, -.12); B(p, .05, .05, .24, brass, 0, -.42, -.12);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .74, 24), new THREE.MeshLambertMaterial({ map: stripes(), emissive: 0x444444 })); pole.position.set(-1.03, 1.55, f + .22); L.add(pole); spinners.push(pole);
    X.hang(g, 1.03, 2.05, f, 0xfbf0e4, q => scissors(q, 1), .31);
    // wigs on stands in the windows
    for (const a of [-1, 1]) { B(g, 1.5, .05, .28, white, a * 2.08, .9, f - .3); X.row(3, a * 2.08 - .5, a * 2.08 + .5, (x, i) => { Cy(g, .05, .07, .18, white, x, 1.0, f - .3); Sp(g, .1, C(0xe8cdb4, .5), x, 1.2, f - .3, .85, 1.15, .95); Sp(g, .125, M('grain', [0x5a2a18, 0xe0b050, 0xa8385c, 0x2a1c18, 0xc86030, 0xd8d0c4][i + (a + 1) * 1.5]), x, 1.25, f - .33, 1, 1, .95); for (const s of [-1, 1]) Sp(g, .06, M('grain', [0x5a2a18, 0xe0b050, 0xa8385c, 0x2a1c18, 0xc86030, 0xd8d0c4][i + (a + 1) * 1.5]), x + s * .1, 1.14, f - .32, .8, 1.7, .9); }); }
    for (const a of [-1, 1]) X.pot(g, a * 1.45, f + .45, 0xfbf0e4, .27, 0x4f7a3c, [0xf0a0b8, 0xfbe0e4, 0xd84a78], 1, C(0xfbf0e4, .4));
    const b = grp(g, 2.5, 0, f + .5); b.solid = true; B(b, 1.3, .06, .38, white, 0, .46, 0); for (const s of [-1, 1]) Tube(b, [[s * .5, 0, .15], [s * .5, .25, .05], [s * .5, .44, 0], [s * .5, .8, -.2]], .018, brass); for (let i = 0; i < 2; i++) B(b, 1.3, .1, .03, white, 0, .65 + i * .15, -.19, 0, -.1);
    X.aboard(g, L, -2.5, f + 1.1, .2, 'Walk in', ['Cut  12', 'Perm  25', 'Colour  30'], 0xa8385c);
  },
  inn: { wall: ['stripe', 0xfbe8e4, 0xf0c4c8], wains: 0xfbf4ea, trim: 0xfbf4ea, floor: ['check', 0xf7f0e8, 0x4a3a44], ceil: ['paint', 0xfdf8f0] },
  in(g, L, k) {
    const { ix, iz, H } = k, pk = C(0xb8406a, .3);
    const chair = (x, z, ry, back = 0) => { const q = grp(g, x, 0, z, ry); q.solid = true; La(q, [[0, 0], [.28, 0], [.27, .04], [.06, .07], [.045, .4], [0, .4]], chrome); B(q, .56, .14, .54, pk, 0, .5, 0, 0, 0, 0, .05); const b = grp(q, 0, .56, -.24); b.rotation.x = -.12 - back; B(b, .54, .62, .13, pk, 0, .32, 0, 0, 0, 0, .05); B(b, .3, .17, .1, pk, 0, .75, .01, 0, 0, 0, .04); for (const s of [-1, 1]) { B(q, .07, .05, .44, pk, s * .32, .76, 0, 0, 0, 0, .02); Cy(q, .014, .014, .25, chrome, s * .32, .63, .15); } B(q, .4, .03, .16, chrome, 0, .2, .42, 0, .15); };
    // styling stations: mirrors ringed with bulbs
    for (const z of [-1.1, .9]) { const q = grp(g, -ix, 0, z, PI / 2); const s = grp(q); s.solid = true; B(s, 1.4, .06, .46, C(0xfaf4ec, .2), 0, .84, .23); B(s, 1.2, .5, .38, M('paint', 0xf3d4d4), 0, .56, .19); for (const a of [-1, 1]) { B(s, .54, .4, .02, M('paint', 0xfbf4ea), a * .29, .56, .39); Sp(s, .02, gold, a * .06, .56, .41); }
      B(q, 1.12, 1.42, .05, gold, 0, 1.68, .03); B(q, 1, 1.3, .06, C(0xc4d6dc, .03, { metalness: 1 }), 0, 1.68, .035); for (let i = 0; i < 6; i++) for (const a of [-1, 1]) Sp(q, .036, glow(0xffeccc, 3), a * .56, 1.1 + i * .23, .08); X.row(4, -.38, .38, x => Sp(q, .036, glow(0xffeccc, 3), x, 2.4, .08)); lamp(q, 0, 1.8, .5, 0xffe0c0, 5, 6);
      X.row(5, -.55, -.1, (x, i) => X.bottle(q, x, .87, .14, [0xe87aa8, 0x7ac0c8, 0xf0c860, 0xa88ad0, 0xf4f0e8][i], .85)); La(q, [[0, 0], [.05, 0], [.055, .13], [.045, .13], [0, .02]], C(0x9ad0d8, .1), .2, .87, .15); for (let i = 0; i < 4; i++) B(q, .012, .2, .025, [dark, pk, gold, dark][i], .18 + i * .015, 1.02, .15, 0, 0, (i - 1.5) * .15); 
      const hd = grp(q, .45, .92, .22, .5); Cy(hd, .045, .055, .2, pk, 0, 0, 0, PI / 2); B(hd, .04, .15, .05, pk, 0, -.02, -.05, 0, .2); chair(-ix + 1.2, z, -PI / 2); }
    for (const z of [-1.1, .9]) X.pic(L, 1, 1.3, -ix + .072, 1.68, z, PI / 2, (c, w, h) => { c.fillStyle = '#f0ccd0'; c.fillRect(0, 0, w, h); c.fillStyle = '#f8e4dc'; for (let i = 0; i < 9; i++) c.fillRect(i * w / 9, 0, w / 18, h); c.fillStyle = '#f6efe0'; c.fillRect(0, h * .66, w, h * .34); c.fillStyle = '#b8406a'; for (const x of [.3, .72]) { c.beginPath(); c.roundRect(w * (x - .15), h * .62, w * .3, h * .38, 18); c.fill(); } c.fillStyle = '#e8a8bc'; for (const x of [.3, .72]) { c.beginPath(); c.arc(w * x, h * .5, w * .12, PI, 0); c.fill(); } const s = c.createLinearGradient(0, 0, w, h); s.addColorStop(0, 'rgba(225,240,246,.75)'); s.addColorStop(.35, 'rgba(225,240,246,.25)'); s.addColorStop(.5, 'rgba(255,255,255,.6)'); s.addColorStop(.62, 'rgba(225,240,246,.25)'); s.addColorStop(1, 'rgba(200,222,232,.5)'); c.fillStyle = s; c.fillRect(0, 0, w, h); });
    // the backwash: chair tipped to a basin
    for (const x of [1.0, 2.3]) { const b = grp(g, x, 0, -iz + .34); b.solid = true; B(b, .6, .8, .42, M('paint', 0xf3d4d4), 0, .42, 0); La(b, [[0, .02], [.14, .03], [.24, .17], [.27, .17], [.18, 0], [0, 0]], china, 0, .86, .06); Tube(b, [[0, .85, -.14], [0, 1.22, -.14], [0, 1.24, -.02], [0, 1.16, .03]], .014, chrome); chair(x, -iz + 1.02, 0, .55); }
    X.shelf(g, 1.65, 1.62, -iz, 0, 2.4, .2, 0xfbf4ea, (q, y, z) => { X.row(7, -1.05, .4, (x, i) => { for (let j = 0; j < 3; j++) Cy(q, .055, .055, .19, cloth([0xf3a8bc, 0xfbf4ea, 0xa8d4d0][(i + j) % 3]), x + (j == 2 ? .055 : j * .11) - .02, y + (j == 2 ? .15 : .055), z, PI / 2); }); P.plant(q, .85, y, z, .55, 1); });
    // two hood dryers against the right wall, and the magazines
    for (const z of [-.75, .3]) { const q = grp(g, ix - .45, 0, z, -PI / 2); P.armchair(q, 0, 0, 0, pk, cloth(0xfbe8e4, 'dots', 0xd84a78)); Cy(q, .02, .02, 1.5, chrome, 0, .85, -.4); const hdr = add(q, new THREE.SphereGeometry(.27, 20, 12, 0, 6.3, 0, 1.75), C(0xf6c4d0, .15, { side: 2 }), 0, 1.4, -.05); To(q, .265, .018, chrome, 0, 1.36, -.05, PI / 2); Cy(q, .1, .14, .1, chrome, 0, 1.7, -.05); Tube(q, [[0, 1.6, -.4], [0, 1.78, -.3], [0, 1.74, -.05]], .018, chrome); }
    // shelves of colour, reception
    for (let j = 0; j < 3; j++) X.shelf(g, ix, 1.15 + j * .4, 1.75, -PI / 2, 1.5, .2, 0xfbf4ea, (q, y, z) => X.row(9, -.62, .62, (x, i) => (i + j) % 3 ? X.bottle(q, x, y, z, [0xe87aa8, 0x7ac0c8, 0xf0c860, 0xa88ad0, 0xf4f0e8][Math.floor(i / 2 + j) % 5], .95) : B(q, .1, .17, .08, C([0xa8385c, 0x3a5a78, 0xe0a040][j], .4), x, y + .085, z, 0, 0, 0, 0)));
    const r = grp(g, 1.95, 0, iz - .85); r.solid = true; B(r, 1.5, .95, .5, M('panel', 0xf3d4d4), 0, .48, 0); B(r, 1.62, .06, .62, C(0xfaf4ec, .15), 0, .98, 0); X.till(r, .4, 1.01, 0, PI, 0xc87a94); P.vase(r, -.5, 1.01, 0, 0xfbf0e4, 1.1, [0xd84a78, 0xf0a0b8, 0xfbe0e4]); B(r, .3, .02, .22, dark, -.1, 1.02, -.05, .1);
    X.framed(g, L, .7, .95, -.4, 1.85, -iz + .03, 0, 0xd9a63c, (c, W, HH) => { c.fillStyle = '#a8385c'; c.fillRect(0, 0, W, HH); c.fillStyle = '#f4cdb4'; c.beginPath(); c.ellipse(W * .52, HH * .42, W * .19, HH * .19, 0, 0, 7); c.fill(); c.fillRect(W * .45, HH * .55, W * .14, HH * .14); c.fillStyle = '#3a1a14'; c.beginPath(); c.arc(W * .5, HH * .3, W * .27, PI * .85, PI * 2.1); c.quadraticCurveTo(W * .85, HH * .6, W * .68, HH * .66); c.quadraticCurveTo(W * .74, HH * .4, W * .6, HH * .28); c.quadraticCurveTo(W * .3, HH * .35, W * .34, HH * .62); c.quadraticCurveTo(W * .1, HH * .55, W * .24, HH * .3); c.fill(); X.text(c, 'the new wave', W / 2, HH * .87, Math.round(HH * .1), '#ffeedd', 'italic Georgia, serif'); });
    P.rround(g, .2, .75, .85, [0xc85a7c, 0xfbe8e4, 0xc85a7c, 0xfbe8e4]); P.plant(g, -ix + .35, 0, iz - .4, 1.1, 0);
    P.pendant(g, -1, 2.25, 0, 0xf3a8bc, 1, 9); P.pendant(g, 1.4, 2.25, .5, 0xf3a8bc, 1, 9); lamp(g, 1.4, 2.4, -1.6, 0xfff0e0, 6, 8);
  } });

// ==================== THE THIRSTY TRAVELLER ====================
const mug = (g, x, y, z, s = 1, m = wood(0x9c6a3c)) => { const q = grp(g, x, y, z, 0, s); Cy(q, .06, .065, .14, m, 0, .07, 0); To(q, .064, .006, iron, 0, .03, 0, PI / 2); To(q, .062, .006, iron, 0, .11, 0, PI / 2); To(q, .04, .01, m, .09, .07, 0); for (let i = 0; i < 6; i++) Sp(q, .028, C(0xfffaf0, .8), Math.cos(i) * .035, .145, Math.sin(i) * .035); };
SHOPS.kit.mug = mug;
SHOPS.add({ id: 'tavern', x: 60, z: -12, ry: 0, w: 9, d: 7, h: 3.2,
  ex: { wall: pl(0xe8d8b0, 0xc8ac78), frame: 0x3a2616, base: st, bh: .6, roof: ['thatch', 0xb8955a, 0x8a7448], shape: 'gx', rise: 3, ov: .6, trim: 0x3a2616, door: 0x5a2a1c, dw: 1, cur: 0xc88a3a, chim: ['stone', 0x8f887a, 0xb0a898], cx: -3.4, cz: 0, ch: 2.6, feats: ['ivy:1'] },
  wins: [-1, 1].map(a => ({ f: 'f', c: a * 2.55, y: 1.55, w: 1.5, h: 1.15, nb: 1, ns: 1 })),
  out(g, L, k) {
    const f = k.fz, m = wood(0x6e4a2e);
    for (const a of [-1, 1]) for (let i = -3; i < 4; i++) for (const s of [-1, 1]) B(g, .012, 1.3, .012, iron, a * 2.55 + i * .22, 1.55, f - .05, 0, 0, s * .5, 0).kind = 'near';
    X.sign(g, L, 'THE THIRSTY TRAVELLER', 3.3, .4, 0, 2.52, f + .3, { bg: 0x2f3a2c, fg: '#f3cf7a', size: .5 });
    // the inn sign on its own post, painted both sides
    const p = grp(g, 3.6, 0, f + 1.9); p.solid = true; B(p, .16, 3.1, .16, wood(0x3a2616), 0, 1.55, 0); B(p, 1.05, .1, .1, wood(0x3a2616), -.45, 2.95, 0); B(p, .5, .07, .07, wood(0x3a2616), -.22, 2.72, 0, 0, 0, -.75); B(p, .8, .95, .07, gold, -.55, 2.3, 0); for (const s of [-.25, .25]) Cy(p, .009, .009, .15, iron, -.55 + s, 2.84, 0);
    for (const s of [0, PI]) X.pic(L, .7, .85, 3.05, 2.3, f + 1.9 + (s ? -.045 : .045), s, (c, W, H) => { const a = c.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#2a3a5a'); a.addColorStop(1, '#d88a4a'); c.fillStyle = a; c.fillRect(0, 0, W, H); c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(W * .74, H * .2, W * .1, 0, 7); c.fill(); c.fillStyle = '#3a4a2c'; c.beginPath(); c.moveTo(0, H * .7); c.quadraticCurveTo(W * .5, H * .5, W, H * .72); c.lineTo(W, H); c.lineTo(0, H); c.fill(); c.fillStyle = '#8a5a2c'; c.fillRect(W * .3, H * .42, W * .3, H * .34); c.strokeStyle = '#8a5a2c'; c.lineWidth = W * .06; c.beginPath(); c.arc(W * .62, H * .58, W * .11, -1.5, 1.5); c.stroke(); c.fillStyle = '#2a2a2a'; c.fillRect(W * .3, H * .48, W * .3, 5); c.fillRect(W * .3, H * .68, W * .3, 5); c.fillStyle = '#fffaf0'; for (const [x, y, r] of [[.33, .41, .07], [.43, .37, .09], [.55, .41, .08]]) { c.beginPath(); c.arc(W * x, H * y, W * r, 0, 7); c.fill(); } X.text(c, 'ALES & BEDS', W / 2, H * .9, Math.round(H * .085), '#ffe9b0', 'bold Georgia, serif'); }, { out: 1 });
    // barrels stacked under the left window; a table and benches on the right
    X.barrel(g, -3.95, f + .5, .95); X.barrel(g, -3.3, f + .55, .95); X.barrel(g, -3.62, f + .5, .9, .8); mug(g, -3.3, .8, f + .5, 1.1); 
    const t = grp(g, -1.9, 0, f + 1.7); t.solid = true; B(t, 1.7, .07, .75, m, 0, .74, 0); for (const s of [-1, 1]) { B(t, .08, .72, .5, m, s * .6, .36, 0); B(t, 1.7, .06, .3, m, 0, .44, s * .72); for (const a of [-1, 1]) B(t, .07, .42, .22, m, a * .65, .21, s * .72); } mug(t, -.4, .775, .1); mug(t, .25, .775, -.15); mug(t, .55, .775, .15); X.candle(t, 0, .775, 0, 0);
    for (const a of [-1, 1]) { HOMES.lantern(g, a * 1.05, 1.95, f + .2); B(g, 1.4, .18, .22, m, a * 2.55, .83, f + .16); scatter(g, 60, q => { q.position.set(a * 2.55 + R(-.65, .65), .96 + R(0, .1), f + .18 + R(-.08, .12)); q.rotation.set(R(-1, 1), R(6), R(6)); q.scale.setScalar(.075); }, 0x4f8238); flowers(g, 36, a * 2.55, .99, f + .22, .65, .07, .1, [0xc83038, 0xe86a4a, 0xf0c050], .05); }
    X.aboard(g, L, 1.25, f + 1.15, -.25, 'Tonight', ['Beef stew', 'Dark ale', 'Fiddle & song']);
  },
  inn: { wall: pl(0xd9bc84, 0xb8935c), wains: 0x4a2e1c, trim: 0x3a2616, floor: ['planks', 0x74492c, 0x4a2c1a], beams: 0x2e1c10, ceil: pl(0xc9a870), curtain: [0x7a2424] },
  in(g, L, k) { for (const [x, z] of [[-2.2, 1.4], [2.2, 1.2], [0, -1.2]]) lamp(g, x, 2.3, z, 0xffcf90, 8, 9);
    const { ix, iz, H } = k, m = wood(0x5a3420), top = wood(0x8a5a34);
    // the bar
    const b = grp(g, -1, 0, -iz + 1.15); b.solid = true; B(b, 5.4, 1.02, .5, m, 0, .51, 0); X.row(8, -2.35, 2.35, x => { B(b, .56, .7, .03, m, x, .5, .26); B(b, .42, .56, .03, M('grain', 0x7a4a2c), x, .5, .27); }); B(b, 5.6, .08, .72, top, 0, 1.06, .02, 0, 0, 0, .03); Cy(b, .022, .022, 5.3, brass, 0, .2, .42, 0, PI / 2); X.row(4, -2.4, 2.4, x => Cy(b, .012, .012, .18, brass, x, .2, .33, PI / 2));
    X.row(4, -.45, .45, (x, i) => { Cy(b, .03, .045, .12, brass, x, 1.16, -.05); Cy(b, .02, .02, .1, brass, x, 1.25, -.05); La(b, [[0, 0], [.024, 0], [.03, .1], [.018, .2], [.03, .3], [0, .33]], C([0x7a2020, 0x1f3a2c, 0x20304a, 0x1b1b1d][i], .2), x, 1.29, -.05); Tube(b, [[x, 1.2, -.02], [x, 1.22, .08], [x, 1.16, .1]], .009, brass); });
    mug(b, -1.7, 1.1, .12, 1.1); mug(b, -1.4, 1.1, .05, 1.1); mug(b, 1.4, 1.1, .1, 1.1); P.bowl(b, 2.1, 1.1, 0, 0x5a3420, [0xb8803c, 0xa06a2c]); X.till(b, 1, 1.1, -.08, PI);
    // shelves of bottles, casks racked beneath
    for (let j = 0; j < 3; j++) { const y = 1.35 + j * .4; B(g, 5.3, .04, .26, top, -1, y, -iz + .14); X.row(27, -3.5, 1.5, (x, i) => { if (Math.abs(x + 1) < .35 && j < 2) return; (i * 7 + j) % 5 ? X.bottle(g, x, y + .02, -iz + .14, [0x2f5a34, 0x6a2a1a, 0xb87a24, 0x1f3f5a, 0xd8c890][(i * 3 + j) % 5], R(.85, 1.1)) : mug(g, x, y + .02, -iz + .14, .95, metal(0x9a9d9f, .3)); }); } B(g, .62, .72, .05, gold, -1, 1.85, -iz + .04); B(g, .52, .62, .06, C(0xb8c4c4, .03, { metalness: 1 }), -1, 1.85, -iz + .045); for (const x of [-3.7, 1.7]) B(g, .08, 1.35, .3, m, x, 1.75, -iz + .15); B(g, 5.6, .1, .34, m, -1, 2.5, -iz + .16);
    X.row(6, -3.2, 1.2, x => X.keg(g, x, .42, -iz + .36, .3, .6)); B(g, 5.2, .14, .6, m, -1, .08, -iz + .36);
    X.row(5, -3, 1, x => { const q = grp(g, x, 0, -iz + 1.95); q.solid = true; Cy(q, .19, .17, .06, top, 0, .72, 0); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .78; Cy(q, .02, .024, .73, m, Math.cos(a) * .15, .36, Math.sin(a) * .15, Math.sin(a) * .12, -Math.cos(a) * .12); } To(q, .17, .012, m, 0, .28, 0, PI / 2); });
    // the hearth and two settles
    P.fire(g, -ix + .28, .9, PI / 2, 'stone', 0x8f887a, 12); mug(g, -ix + .35, 1.4, .5); X.candle(g, -ix + .35, 1.4, 1.35, .6); const ant = grp(g, -ix + .5, 2.15, .9, PI / 2); B(ant, .3, .36, .04, m, 0, 0, 0); for (const s of [-1, 1]) { Tube(ant, [[s * .05, .05, .05], [s * .25, .15, .18], [s * .36, .42, .14], [s * .3, .6, .1]], .018, C(0xd8c49a, .6)); Tube(ant, [[s * .26, .17, .17], [s * .4, .22, .25], [s * .44, .34, .25]], .012, C(0xd8c49a, .6)); Tube(ant, [[s * .35, .38, .15], [s * .48, .48, .18]], .011, C(0xd8c49a, .6)); }
    P.armchair(g, -ix + 1.55, 2.35, 2.5, cloth(0x7a2424), cloth(0x3a5a3a, 'plaid', 0xd8b878)); P.rug(g, -ix + 1.75, 1.0, 1.4, 2, M('kilim', 0x7a2424, 0xd8b070));
    // casks by the bar end, darts
    const cz = -iz + .7; for (const [x, z, y] of [[ix - .5, cz, 0], [ix - .5, cz + .75, 0], [ix - .5, cz + .37, .8]]) X.barrel(g, x, z, .95, y); const da = grp(g, ix - .03, 1.75, .2, -PI / 2); Cy(da, .36, .36, .04, dark, 0, 0, .02, PI / 2); for (const [r, c] of [[.27, 0xe8dcc0], [.255, 0x1f4a2c], [.235, 0xe8dcc0], [.16, 0xa83030], [.145, 0xe8dcc0], [.04, 0x1f4a2c], [.02, 0xc83030]]) Cy(da, r, r, .05 + (.3 - r) * .03, C(c, .7), 0, 0, .02, PI / 2); for (let i = 0; i < 10; i++) B(da, .006, .5, .005, iron, 0, 0, .053, 0, 0, i * PI / 10, 0); for (const [x, y] of [[.05, .08], [-.09, .02], [.02, -.1]]) { Cy(da, .006, .006, .13, brass, x, y, .11, PI / 2); B(da, .04, .04, .02, C(0xc83030), x, y, .18); }
    // tables, candlelight
    const tb = (x, z, r) => { P.round(g, x, z, r, 0x7a4a2c); X.candle(g, x, .775, z, 2.2); mug(g, x - .25, .775, z + .12, 1); mug(g, x + .22, .775, z - .2, 1); }; tb(-1.3, 1.5, .6); tb(2.5, 1.55, .62); for (const [x, z, r] of [[-2.15, 1.5, PI / 2], [-.45, 1.5, -PI / 2], [1.65, 1.6, PI / 2], [3.35, 1.55, -PI / 2], [2.5, .7, 0]]) P.chair(g, x, z, r, 0x5a3420); P.plate(g, 2.6, .775, 1.85, 1); P.loaf(g, 2.25, .775, 1.45, .5);
    // the cartwheel light
    const cw = grp(g, .7, 2.32, .5); const w = SHOPS.kit.wheel(cw, 0, 0, 0, .62); w.rotation.x = PI / 2; for (let i = 0; i < 3; i++) Tube(cw, [[Math.cos(i * 2.1) * .5, .03, Math.sin(i * 2.1) * .5], [Math.cos(i * 2.1) * .2, .4, Math.sin(i * 2.1) * .2], [0, H - 2.32, 0]], .01, iron); for (let i = 0; i < 8; i++) X.candle(cw, Math.cos(i * .785) * .62, .04, Math.sin(i * .785) * .62, 0); lamp(cw, 0, .1, 0, 0xffb868, 13, 11, true); lamp(g, -1, 2.3, -iz + 1.0, 0xffb868, 8, 7);
    X.framed(g, L, .85, .6, ix - .04, 1.85, 1.75, -PI / 2, 0x3a2616, (c, W, HH) => { c.fillStyle = '#e8d4a4'; c.fillRect(0, 0, W, HH); c.strokeStyle = '#7a5630'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(W * (.1 + i * .1), HH * (.5 + Math.sin(i * 1.7) * .22)); c.stroke(); X.text(c, 'ROADS HOME', W / 2, HH * .14, Math.round(HH * .1), '#5a3420', 'bold Georgia, serif'); });
  } });

// ==================== THE OUTFIT SHOP ====================
const silk = [0xd9605c, 0x5a8ac8, 0xf0c050, 0x6ab08a, 0xb07ac0, 0xf4efe4, 0x3f5a80, 0xe89858], cl = i => cloth(silk[((i % 8) + 8) % 8], ['weave', 'dots', 'weave', 'plaid', 'weave', 'stripe', 'weave', 'floral'][((i % 8) + 8) % 8], i % 2 ? 0xfbf3e8 : 0xf3e0d0);
const dress = (g, x, y, z, ry, i, stand = 1) => { const q = grp(g, x, y, z, ry), m = cl(i); if (stand) { Cy(q, .2, .24, .04, gold, 0, .02, 0); Cy(q, .018, .018, .8, gold, 0, .4, 0); }
  const sk = La(q, [[.42, .32], [.4, .36], [.3, .62], [.2, .86], [.125, 1.02], [.13, 1.06], [.17, 1.2], [.175, 1.3], [.13, 1.4], [.06, 1.45], [0, 1.46]], m); sk.scale.z = .8; To(q, .13, .022, gold, 0, 1.03, 0, PI / 2).scale.y = .8; Cy(q, .05, .055, .12, C(0xe8dccb, .5), 0, 1.5, 0); Sp(q, .03, gold, 0, 1.58, 0); for (const s of [-1, 1]) Sp(q, .075, m, s * .18, 1.34, 0, 1, .8, .9); return q; };
const suit = (g, x, y, z, ry, c, t = 0xc83a40) => { const q = grp(g, x, y, z, ry), m = cloth(c); Cy(q, .2, .24, .04, gold, 0, .02, 0); Cy(q, .018, .018, .8, gold, 0, .4, 0); for (const s of [-1, 1]) { Cy(q, .095, .075, .72, m, s * .1, .5, 0); Cy(q, .06, .05, .56, m, s * .26, 1.12, 0, 0, s * .12); } const b = La(q, [[.19, .72], [.2, .76], [.165, 1.02], [.2, 1.3], [.16, 1.4], [.06, 1.45], [0, 1.46]], m); b.scale.z = .72; B(q, .11, .34, .02, china, 0, 1.24, .125); B(q, .035, .3, .03, C(t, .4), 0, 1.22, .13); Cy(q, .05, .055, .12, C(0xe8dccb, .5), 0, 1.5, 0); Sp(q, .03, gold, 0, 1.58, 0); return q; };
SHOPS.add({ id: 'boutique', x: 48, z: 62.5, ry: PI, w: 10, d: 7, h: 3.3,
  ex: { wall: pl(0xf6ddd4, 0xe8bcb4), corner: 1, base: ['stone', 0xc8bcb0, 0xe4dcd0], roof: ['slate', 0x7a3a54, 0x985a70], shape: 'hip', rise: 2.3, trim: 0xfdf6ea, door: 0x7a2f54, nochim: 1, feats: ['vane'] },
  wins: [-1, 1].map(a => ({ f: 'f', c: a * 2.75, y: 1.4, w: 2.3, h: 1.8, nb: 1, ns: 1 })),
  out(g, L, k) {
    const f = k.fz, pm = M('paint', 0x7a2f54);
    X.sign(g, L, 'The Outfit Shop', 3.6, .6, 0, 2.83, f + .16, { bg: 0x7a2f54, fg: '#ffe2b0', font: 'italic bold Georgia, serif', size: .66 });
    for (const a of [-1, 1]) { const b = grp(g, a * 2.75, 0, f); b.solid = true; B(b, 2.5, .36, .85, pm, 0, .18, .42); for (const x of [-.8, 0, .8]) B(b, .66, .2, .02, M('paint', 0x98466e), x, .19, .855); B(b, 2.56, .05, .9, white, 0, .38, .43); B(b, 2.6, .14, .95, white, 0, 2.42, .45); B(b, 2.44, .02, .8, cloth(0xfbe4e0), 0, .41, .42); for (const x of [-1.2, 1.2]) for (const z of [.05, .82]) Cy(b, .03, .03, 2, gold, x, 1.4, z); X.glass(L, 2.4, 2, .015, a * 2.75, 1.4, f + .82, 0, .1); for (const s of [-1, 1]) X.glass(L, .015, 2, .76, a * 2.75 + s * 1.2, 1.4, f + .42, 0, .1);
      if (a < 0) { dress(b, -.6, .4, .42, .2, 4); dress(b, .45, .4, .45, -.15, 0); } else { suit(b, -.5, .4, .42, .15, 0x33507a); dress(b, .5, .4, .42, -.2, 2); } B(b, .34, .26, .16, pm, 0, .55, .62, .2); To(b, .08, .01, gold, 0, .7, .62); for (const s of [0, .13]) Sp(b, .05, C(0xc83a50, .15), a * -.95 + s, .45, .6, .8, .8, 2); X.awning(g, a * 2.75, 2.62, f + .3, 2.7, 1, 0xc85a7c, 0xfdf4ec, .3); }
    X.hang(g, 1.0, 1.95, f, 0xfdf4ec, q => { const d = dress(q, 0, -.27, .03, 0, 0, 0); d.scale.set(.33, .33, .12); d.position.y = -.31; }, .3);
    for (const a of [-1, 1]) { const t = X.pot(g, a * 1.1, f + .55, 0, .24, 0x3f6f35, 0, 1, C(0xfdf4ec, .4)); Cy(t, .02, .02, .5, wood(0x6e4a2e), 0, .85, 0); bush(t, 0, 1.2, 0, .24, 0x3f6f35, 130); flowers(t, 16, 0, 1.2, 0, .23, .22, .23, [0xf0a0b8, 0xfbe0e4], .045); }
    HOMES.lantern(g, -.95, 1.95, f + .2);
  },
  inn: { wall: ['floral', 0xfbe8e4, 0xe0a0a8], wains: 0xfdf6ea, trim: 0xe8c878, floor: ['herring', 0xc89a68], ceil: ['paint', 0xfdf8f0], curtain: 0 },
  in(g, L, k) {
    const { ix, iz, H } = k, wd = wood(0x9a6a44);
    // the mirror (the game's own glass goes in this frame) on its dais
    B(g, 1.96, 2.42, .05, gold, 0, 1.32, -iz + .045); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) Sp(g, .042, glow(0xfff0c8, 3), s * .98, .55 + i * .35, -iz + .13); lamp(g, s * 1.1, 1.7, -iz + .6, 0xffe4c4, 3, 5); } B(g, 1.2, .16, .08, gold, 0, 2.6, -iz + .06); Sp(g, .1, gold, 0, 2.7, -iz + .08);
    Cy(g, 1.35, 1.35, .03, cloth(0xc85a7c), 0, .02, -1.75); Cy(g, 1.15, 1.15, .035, cloth(0xfbe4e0), 0, .02, -1.75);
    // rails of clothes
    const hanger = (r, x, i) => { const q = grp(r, x, 1.5, 0, PI / 2), m = cl(i), kd = i % 3; To(q, .025, .005, chrome, 0, .06, 0); B(q, .36, .02, .02, wd, 0, 0, 0); if (kd == 1) { const s = La(q, [[.24, -.92], [.13, -.38], [.15, -.08], [.05, 0], [0, 0]], m); s.scale.z = .3; } else if (kd == 2) for (const s of [-1, 1]) B(q, .14, .78, .06, m, s * .08, -.42, 0); else { B(q, .36, .56, .08, m, 0, -.3, 0, 0, 0, 0, .03); for (const s of [-1, 1]) B(q, .09, .5, .07, m, s * .22, -.28, 0, 0, 0, s * .16, .03); } };
    const rail = (x, z, len, ry, n0) => { const r = grp(g, x, 0, z, ry); r.solid = true; for (const s of [-1, 1]) { Cy(r, .018, .018, 1.56, gold, s * len / 2, .82, 0); Cy(r, .018, .018, .5, gold, s * len / 2, .05, 0, PI / 2); Sp(r, .035, gold, s * len / 2, 1.62, 0); } Cy(r, .016, .016, len, gold, 0, 1.58, 0, 0, PI / 2); const n = Math.floor(len / .15); for (let i = 0; i < n; i++) hanger(r, -len / 2 + .12 + i * (len - .24) / (n - 1), i * 3 + n0); };
    rail(-ix + .45, 1.1, 2.6, PI / 2, 0); rail(-2.35, -.2, 1.7, 0, 2);
    X.shelf(g, -ix, 1.95, 1.1, PI / 2, 2.6, .3, 0x9a6a44, (q, y, z) => X.row(5, -1.05, 1.05, (x, i) => { const m = cl(i + 2); Cy(q, .18, .19, .015, m, x, y + .01, z); Cy(q, .1, .115, .12, m, x, y + .07, z); Cy(q, .117, .118, .03, C(silk[(i * 3) % 8], .5), x, y + .035, z); }));
    // changing rooms
    for (const [x, c] of [[-4.12, 0xc85a7c], [-2.65, 0x8ac4b4]]) { const p = grp(g, x + .72, 0, -iz + .58); p.solid = true; B(p, .06, 2.25, 1.15, M('paint', 0xfdf6ea), 0, 1.12, 0); Cy(g, .018, .018, 1.42, gold, x, 2.2, -iz + 1.13, 0, PI / 2); for (let i = 0; i < 11; i++) Cy(g, .05, .062, 2.02, cloth(c), x - .62 + i * .082, 1.17, -iz + 1.13 + (i % 2) * .045); for (let i = 0; i < 6; i++) To(g, .028, .005, gold, x - .6 + i * .16, 2.2, -iz + 1.13, 0, PI / 2); B(g, .6, .06, .32, wd, x + .1, .48, -iz + .2); To(g, .14, .02, gold, x - .3, 2.38, -iz + 1.13); }
    B(g, 3, .3, .05, M('paint', 0x7a2f54), -3.35, 2.75, -iz + 1.13); X.pic(L, 2.4, .24, -3.35, 2.75, -iz + 1.165, 0, (c, W, HH) => { c.fillStyle = '#7a2f54'; c.fillRect(0, 0, W, HH); X.text(c, 'Changing Rooms', W / 2, HH * .52, Math.round(HH * .72), '#ffe2b0', 'italic Georgia, serif'); }, { lit: .85 });
    // the counter
    const c = grp(g, 2.95, 0, -.6, -PI / 2); c.solid = true; B(c, 2.6, .95, .6, M('panel', 0xfdf6ea), 0, .48, 0); B(c, 2.74, .06, .74, wd, 0, .99, 0); X.till(c, .8, 1.02, .05, PI); for (let i = 0; i < 4; i++) B(c, .32, .055, .36, cl(i + 3), -.95, 1.05 + i * .056, 0, 0, 0, 0, .02); B(c, .26, .3, .14, M('paint', 0xc85a7c), -.4, 1.17, 0, .3); To(c, .07, .008, gold, -.4, 1.34, 0, 0, .3); Cy(c, .06, .07, .02, dark, .2, 1.03, -.1); Sp(c, .055, gold, .2, 1.05, -.1, 1, .8, 1); La(c, [[0, 0], [.1, 0], [.015, .1], [.015, .32], [.13, .33], [0, .34]], gold, .45, 1.02, .1); for (let i = 0; i < 5; i++) To(c, .035, .006, [gold, chrome][i % 2], .45 + Math.cos(i * 1.25) * .11, 1.27, .1 + Math.sin(i * 1.25) * .11);
    // shelves behind: jumpers, shoes, hats
    for (let j = 0; j < 4; j++) X.shelf(g, ix, .5 + j * .5, -.5, -PI / 2, 3.1, .34, 0x9a6a44, (q, y, z) => X.row(6, -1.28, 1.28, (x, i) => { if (j == 0) for (const s of [-1, 1]) { Sp(q, .05, C([0x5a2a1c, 0xc83a50, 0x24344a][i % 3], .15), x + s * .07, y + .045, z + .02, .8, .8, 2.1); B(q, .04, .05, .05, dark, x + s * .07, y + .02, z - .08); } else if (j == 3) { const m = cl(i + 1); Cy(q, .17, .18, .015, m, x, y + .01, z); Cy(q, .09, .11, .13, m, x, y + .07, z); Cy(q, .112, .114, .03, C(0x7a2f54, .4), x, y + .03, z); } else for (let n = 0; n < 4; n++) B(q, .34, .055, .27, cl(i * 2 + n + j), x, y + .03 + n * .058, z, 0, 0, 0, .02); }));
    // the table, dummies, a pouffe
    P.round(g, -1.95, 1.65, .6, 0x9a6a44, cloth(0xfbe4e0)); for (let i = 0; i < 5; i++) for (let n = 0; n < 3; n++) B(g, .25, .05, .2, cl(i + n * 3), -1.95 + Math.cos(i * 1.257) * .36, .8 + n * .052, 1.65 + Math.sin(i * 1.257) * .36, -i * 1.257, 0, 0, .015); P.vase(g, -1.95, .775, 1.65, 0xc85a7c, .9, [0xf0a0b8, 0xfbe0e4]);
    dress(g, 1.55, .0, -2.5, -.3, 3).solid = true; suit(g, 3.4, 0, 2.4, -2.6, 0x4a4a5c, 0xe0b050).solid = true; const pf = grp(g, 1.7, 0, 1.75); pf.solid = true; La(pf, [[0, 0], [.4, 0], [.46, .1], [.46, .36], [.38, .44], [0, .46]], cloth(0xc85a7c)); for (let i = 0; i < 8; i++) Cy(pf, .012, .012, .4, gold, Math.cos(i * .785) * .455, .23, Math.sin(i * .785) * .455);
    P.plant(g, 4.4, 0, 2.85, 1.25, 0); P.rug(g, 1.7, 1.2, 2.4, 1.7, M('kilim', 0xc85a7c, 0xfbe4d0));
    for (const [x, z] of [[-2.4, .9], [1.9, .9], [0, -1.3]]) { const q = grp(g, x, 2.55, z); Cy(q, .012, .012, H - 2.55, gold, 0, (H - 2.55) / 2, 0); To(q, .3, .016, gold, 0, 0, 0, PI / 2); To(q, .16, .014, gold, 0, .2, 0, PI / 2); for (let i = 0; i < 8; i++) { const a = i * .785; Cy(q, .016, .016, .08, china, Math.cos(a) * .3, .05, Math.sin(a) * .3); Sp(q, .022, glow(0xffe4b0, 5), Math.cos(a) * .3, .12, Math.sin(a) * .3, 1, 1.6, 1); for (let n = 1; n < 4; n++) Sp(q, .017, C(0xe8f4f8, .05), Math.cos(a) * .3 * (1 - n * .22), -.03 - n * .045, Math.sin(a) * .3 * (1 - n * .22)); } lamp(q, 0, -.1, 0, 0xffe0b8, 10, 10, true); }
    X.framed(g, L, 1.2, .7, ix - .04, 2.35, 2.1, -PI / 2, 0xd9a63c, (c2, W, HH) => { c2.fillStyle = '#c85a7c'; c2.fillRect(0, 0, W, HH); X.text(c2, 'New look,', W / 2, HH * .36, Math.round(HH * .25), '#fff6ea', 'italic bold Georgia, serif'); X.text(c2, 'same old you', W / 2, HH * .68, Math.round(HH * .18), '#fff6ea', 'italic Georgia, serif'); });
  } });
}
