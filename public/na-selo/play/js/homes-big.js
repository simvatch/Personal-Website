// homes-big.js — The three special houses: Mum's, the big one in the south, and Dad's bungalow
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// Stairs, floors, doors and everything a quest points at stay where the story
// expects them; (x, z) below are measured from the middle of each house.
'use strict';

{
const { R, pick, M, C, glow, wood, cloth, metal, B, Bn, Cy, Sp, La, To, Tube, add, grp, lamp, sheet, scatter, bush, flowers,
        P, S, brass, iron, steel, china, dark, paper, cat, board, shelfW } = HOMES;
const PI = Math.PI, kilim = (a, b) => M('kilim', a, b);
const win = (f, c, y, w = 1, h = 1.1, o = {}) => ({ f, c, y, w, h, ...o });
const from = (wins, y0, y1, faces = 'fblr') => wins.filter(q => !q.blind && q.y > y0 && q.y < y1 && faces.includes(q.f)).map(q => ({ ...q, y: q.y - y0 }));

const cups = (g, n, w, m) => {
  for (let i = 0; i < n; i++) {
    const s = .7 + (i * 7 % 5) * .13, x = -w / 2 + w * i / (n - 1);
    La(g, [[0, 0], [.055 * s, 0], [.015, .04], [.02, .09], [.075 * s, .22 * s], [.065 * s, .22 * s], [0, .12]], m, x, 0, 0);
    for (const a of [-1, 1]) To(g, .03 * s, .006, m, x + a * .08 * s, .16 * s, 0);
  }
};
// An inside wall across the house at z, papered differently on each side; gap: where the door is
function partition(g, x0, x1, gap, h, z, th, back, front, trim) {
  const tm = M('paint', trim), mid = (x0 + x1) / 2, L = x1 - x0, dx = (gap[0] + gap[1]) / 2, dw = gap[1] - gap[0], dh = 2;
  for (const [a, b] of [[x0, gap[0]], [gap[1], x1]]) Bn(g, b - a, h, th - .01, tm, (a + b) / 2, h / 2, z);
  Bn(g, dw, h - dh, th - .01, tm, dx, (h + dh) / 2, z);
  for (const s of [-1, 1]) {
    const o = add(g, sheet(L, h, [{ x: s * (dx - mid), y: dh / 2, w: dw, h: dh }], .45), s < 0 ? back : front, mid, 0, z + s * th / 2, s < 0 ? PI : 0);
    o.isSheet = true;
    if (s < 0) continue;                          // the bedroom side stays flat: a mirror hangs on it (see multiplayer.js)
    for (const a of [-1, 1]) B(g, .09, dh + .08, .03, tm, dx + a * (dw / 2 + .04), dh / 2 + .04, z + th / 2);
    B(g, dw + .18, .09, .03, tm, dx, dh + .04, z + th / 2);
  }
}
// The rail round the top of a staircase: along z at x, then across the end at z1
function banister(g, x, z0, z1, xs, zEnd, y, c) {
  const m = wood(c), n = Math.round((z1 - z0) / .3);
  for (let i = 0; i <= n; i++) Cy(g, .018, .018, .88, m, x, y + .44, z0 + (z1 - z0) * i / n);
  for (const z of [z0, z1]) B(g, .08, 1, .08, m, x, y + .5, z);
  B(g, .07, .06, z1 - z0 + .06, m, x, y + .92, (z0 + z1) / 2);
  for (let i = 0; i <= 4; i++) Cy(g, .018, .018, .88, m, xs[0] + (xs[1] - xs[0]) * i / 4, y + .44, zEnd);
  B(g, xs[1] - xs[0], .06, .07, m, (xs[0] + xs[1]) / 2, y + .92, zEnd);
}
// Boards of a floor between two storeys, seen at the edge of the stairwell
const slab = (g, rects, top, th, c) => { for (const [x0, x1, z0, z1] of rects) Bn(g, x1 - x0, th - .012, z1 - z0, wood(c), (x0 + x1) / 2, top - th / 2 - .001, (z0 + z1) / 2); };

// ---------- what the two tall houses share ----------
const W = 9, D = 8, t = .18, ix = W / 2 - t, iz = D / 2 - t, UP = 3.05, TH = .18, fz = D / 2 - t / 2;
const WELL = { x: -3.735, z: -.5, w: 1.17, d: 4.4 };                  // the hole over the west stairs
function tallHouse(x, z, H, topY) {
  const T = houseTransform(x, z, 0), doorW = 1.4, segW = (W - 2 * t - doorW) / 2;
  addRoom(x, z, W / 2, D / 2);
  for (const a of [-1, 1]) T.addWall(a * (doorW / 2 + segW / 2), fz, segW / 2, t / 2, 0, topY);   // capped, so the roof is walkable
  T.addWall(0, fz, doorW / 2, t / 2, 2.2, topY);                       // over the door is solid on the upper floors
  T.addWall(0, -fz, (W - 2 * t) / 2, t / 2, 0, topY);
  for (const a of [-1, 1]) T.addWall(a * (W / 2 - t / 2), 0, t / 2, D / 2, 0, topY);
  T.addCeil(0, 0, W / 2, D / 2, topY);
  // the first floor, with its stairwell
  for (const [cx, cz, hx, hz] of [[.585, 0, 7.47 / 2, iz], [-3.735, (1.7 + iz) / 2, .585, (iz - 1.7) / 2], [-3.735, -(2.7 + iz) / 2, .585, (iz - 2.7) / 2]]) {
    T.addPlat(cx, cz, hx, hz, UP);
    T.addCeil(cx, cz, hx, hz, UP - TH);
  }
  // ten steps up the west wall, front to back
  for (let i = 0; i < 10; i++) T.addPlat(-3.735, 3 - .66 * i, .585, .33, .305 * (i + 1));
  T.addBox(-3.735, -2.36, .585, 1.46, 0, 1.5);
  T.addBox(-3.735, .05, .585, .95, 0, .6);
  T.addBox(-3.1, -.5, .08, 2.2, UP - .05, UP + 1.1);
  T.addBox(-3.735, 1.7, .585, .08, UP - .05, UP + 1.1);
  return T;
}
const FLOOR1 = [[-3.15, ix, -iz, iz], [-ix, -3.15, 1.7, iz], [-ix, -3.15, -iz, -2.7]];
function ground(x, z, w, d) {                     // a plain floor: it keeps the grass out (see grass.js)
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  scene.add(g);
  fbox(g, w - .1, .02, d - .1, mat.stoneD, 0, .012, 0).castShadow = false;
  return g;
}
function hang(g, T, ex, x, doorW, doorH, d, th) {
  const pivot = new THREE.Group();
  pivot.position.set(-doorW / 2, 0, d / 2 - th / 2);
  const leaf = HOMES.door(ex, doorW, doorH);
  pivot.add(leaf);
  g.add(pivot);
  const [dx, dz] = T.toWorld(0, d / 2);
  leaf.place.splice(0, 2, dx, dz);
  const door = { pivot, x: dx, z: dz, openAngle: 1.9 };
  doors.push(door);
  return door;
}
const outer = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); return g; };
// One storey, lit by its own lamps. `make` puts things in; whatever is solid can be bumped into
function storey(T, y, h, top, make) {
  const r = new THREE.Group();
  make(r);
  const lot = HOMES.lotOf(r, { hx: ix, hz: iz, y0: y, h });
  HOMES.bumps(T, lot, y > 1 ? y : 0, top);
  return lot;
}
function bathroom(g, o) {
  P.tub(g, o.tub, 3.25, o.tub > 0 ? PI : 0);
  P.basin(g, o.basin, 1.52, 0, o.cab);
  P.loo(g, o.loo, 3.42, PI);
  P.rug(g, o.rugX, 2.45, 1.5, .75, o.rug);
  P.stool(g, o.stool, 3.45, 0x8a6540, .48);
  for (let i = 0; i < 3; i++) B(g, .3, .07, .24, cloth([0xf5f0e4, 0xd9604a, 0xf5f0e4][i]), o.stool, .54 + i * .072, 3.45, .1 * i, 0, 0, .03);
  for (const a of [-1, 1]) Sp(g, .07, glow(0xffd090, 3.5), o.basin + a * .5, 1.65, 1.33);
  lamp(g, o.basin, 1.75, 1.85, 0xffc080, 3.5, 5);
  P.pendant(g, o.rugX, 2.05, 2.5, o.lamp, 1, 7);
}

// ==================== Mum's: teal boards, navy slates, home ====================
HOMES.mum = (x, z) => {
  const teal = 0x2aa198, white = 0xf2f2ea, LOFT = 5.9, H = 7.9, oak = 0xa8794c, T = tallHouse(x, z, 5.9, H);
  const wins = [win('f', -3.15, 1.6, 1, 1.2, { nb: 1 }), win('f', 3.15, 1.6, 1, 1.2, { nb: 1 }), win('f', -2.7, 4.45), win('f', 0, 4.45, .9), win('f', 2.7, 4.45),
                win('f', -2.5, 6.6, .8, .6, { ns: 1, nb: 1 }), win('f', 2.5, 6.6, .8, .6, { ns: 1, nb: 1 }), win('b', 1.1, 1.72, 1.4, 1.05, { nb: 1, ns: 1, pot: 1 }),
                win('b', -1.5, 4.7, 1.1, 1.1, { nb: 1, ns: 1 }), win('l', .5, 1.6, 1, 1.1, { blind: 1 }), win('l', .5, 4.6), win('r', .5, 4.6, 1, 1.1, { blind: 1, nb: 1 }),
                win('b', -1.6, 7.25, 1.1, .8, { ns: 1, nb: 1 }), win('b', 1.6, 7.25, 1.1, .8, { ns: 1, nb: 1 })];
  const ex = { n: 40, w: W, d: D, h: H, t, size: [1.4, 2.2], wall: ['boards', 0x52b5aa], trim: 0xf5f1e4, corner: 1, base: ['stone', 0x8f887a, 0xb0a898], bh: .45,
               band: [3.02, 5.85], roof: ['slate', 0x34476e, 0x4a5878], shape: 'hip', rise: 2.8, ov: .6, loft: 1, door: 0xe0a53c, dw: 1, shut: 0x2a3d66,
               box: [0xd9506a, 0xf0a0b0, 0xf5f0e0], ch: 2.2, cy: 9.85, cur: 0xf5ecd8, wins,
               porch: { w: 4.6, d: 2.3, h: 2.43, deck: .18, posts: 2.1, z: fz + 2.25, roof: ['slate', 0x34476e, 0x4a5878] } };
  HOMES.roofSteps(T, W, D, H, .6, 2.8, 'hip');

  // --- outside ---
  HOMES.seed(45);
  const g = outer(x, z);
  HOMES.shell(g, ex);
  HOMES.porch(g, ex, D / 2);
  for (const a of [-1, 1]) HOMES.rails(g, a * 2.25, fz + .2, fz + 2.3, .18, ex.trim);
  { // somewhere to sit on the porch
    const m = 0x7a4a28;
    P.chair(grp(g, -1.6, .18, fz + .75, .35), 0, 0, 0, m, cloth(0x3f6a7a, 'plaid', 0xf0e6d0));
    P.plant(g, 1.9, .18, fz + 1.9, .8, 1);
    T.addBox(-1.6, fz + .75, .24, .24, 0, 1.1);
    T.addBox(1.9, fz + 1.9, .16, .16, 0, 1.1);
  }
  for (const bx of [-4.2, -3.55, -2.9, 2.9, 3.55]) {
    bush(g, bx, .27, D / 2 + .42, .32, 0x4b7a35, 90, .9);
    flowers(g, 26, bx, .46, D / 2 + .5, .28, .15, .26, pick([[0xd9506a, 0xf0a0b0], [0xf0d060, 0xf5f0e0], [0x7a5aa8, 0xa890d0]]), .05);
  }
  HOMES.outside(g);
  const floor = ground(x, z, W, D);
  fbox(floor, 4.5, .02, 2.2, mat.stoneD, 0, .012, fz + 1.25).castShadow = false;
  T.addPlat(0, fz + 1.25, 2.3, 1.15, .18);
  T.addPlat(0, fz + 1.3, 2.45, 1.35, 2.53);        // the porch roof is solid from above
  T.addPlat(0, fz + .8, 2.2, .8, 2.7);
  for (const a of [-1, 1]) {
    T.addBox(a * 2.1, fz + 2.25, .1, .1, 0, 2.4);
    T.addBox(a * 2.25, fz + 1.25, .07, 1.05, 0, 1);
  }
  hang(floor, T, ex, x, 1.4, 2.2, D, t);

  // --- the way up to the loft, on the east wall, back to front ---
  for (const [cx, cz, hx, hz] of [[-.585, 0, 7.47 / 2, iz], [3.735, -(2.06 + iz) / 2, .585, (iz - 2.06) / 2], [3.735, (2.7 + iz) / 2, .585, (iz - 2.7) / 2]]) {
    T.addPlat(cx, cz, hx, hz, LOFT);
    T.addCeil(cx, cz, hx, hz, LOFT - TH);
  }
  for (let i = 0; i < 10; i++) T.addPlat(3.735, -3 + .66 * i, .585, .33, UP + .285 * (i + 1));
  T.addBox(3.735, 2.36, .585, 1.46, UP, UP + 1.5);
  T.addBox(3.735, -.05, .585, .95, UP, UP + .6);
  T.addBox(3.1, .32, .08, 2.38, LOFT - .05, LOFT + 1.1);
  T.addBox(3.735, -2.06, .585, .08, LOFT - .05, LOFT + 1.1);
  T.addWall(-1.375, 1.2, 1.775, .07, UP - .05, LOFT);
  T.addWall(2.225, 1.2, .925, .07, UP - .05, LOFT);
  const WELL2 = { x: 3.735, z: .32, w: 1.17, d: 4.76 };

  // --- downstairs: kitchen, table, and the sofa by the television ---
  HOMES.seed(140);
  const down = storey(T, .035, UP - TH - .035, UP - TH, r => {
    const g = grp(r, 0, .035, 0), red = cloth(0xd9604a);
    HOMES.room(g, { w: ix * 2, d: iz * 2, h: UP - TH - .035, wall: ['floral', 0xeef0e2, 0x7ab8ae], wains: white, floor: ['planks', 0xb8895a, 0x7a5230], beams: 0xb08a5c,
                    curtain: [0xf5ecd8, 'floral', 0xd9604a], wins: from(wins, .035, 2.8), door: [1.4, 2.165], over: [WELL] });
    P.stairs(r, WELL.x, 3, WELL.w, oak, kilim(0x2f7f78, 0xf0dcb0));
    P.kitchen(g, 1.0, -3.5, 3.2, 0xf0e8d4, oak, false);
    P.fridge(g, 3.2, -3.48, 0x9ad0c4);
    P.dresser(g, -1.65, -3.56, 0, teal, 1.3);
    for (let i = 0; i < 4; i++) P.pan(g, 2.1 + i * .2, 2.25 - (i % 2) * .04, -3.76, .1);
    P.table(g, .6, -1.5, 1.7, .95, oak, cloth(0xd9604a, 'plaid', 0xf5ecd8));
    P.chair(g, -.5, -1.5, PI / 2 - .1, oak, cloth(teal));
    P.chair(g, 1.75, -1.45, -PI / 2 + .12, oak, cloth(teal));
    P.vase(g, .6, .785, -1.4, 0xf0e8d4, 1.2, [0xd9506a, 0xf0d060, 0xf5f0e0]);
    P.pendant(g, .6, 2.02, -1.45, 0xf0c070, 1, 9);
    P.rug(g, -.3, 1.0, 3, 2.1, kilim(0x2f7f78, 0xf0d8a8));
    P.sofa(g, -2.45, 1, PI / 2, red, cloth(teal, 'patch', 0xf5e8c8), 2);
    const low = grp(g, -1.1, 0, 1);
    low.solid = true;
    B(low, .6, .05, 1, wood(0x8a5c38), 0, .38, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) Cy(low, .03, .02, .36, wood(0x8a5c38), a * .22, .18, b * .4);
    P.mug(g, -1.1, .407, .8, 0xe0a53c);
    P.bowl(g, -1.1, .407, 1.15, 0x2f7f78);
    P.armchair(g, 1.7, .55, -.5, cloth(teal), red);
    const tv = grp(g, 3.95, 0, 1.35, -PI / 2);
    tv.solid = true;
    B(tv, 1.5, .5, .45, wood(0x54371f), 0, .27, 0);
    B(tv, 1.3, .8, .09, dark, 0, 1.02, 0, 0, 0, 0, .03);
    Bn(tv, 1.2, .7, .01, C(0x0c1218, .08), 0, 1.02, .046);
    B(tv, .5, .03, .22, dark, 0, .55, 0);
    P.pic(g, 4.29, 2.05, 1.35, -PI / 2, .7, .4, 0);
    P.fire(g, 4.05, -.85, -PI / 2, 'tile', 0x2f8f86);
    P.plant(g, 3.95, 0, 2.6, 1, 0);
    P.flamp(g, -2.75, -.35, 0xf0c878);
    P.pic(g, -.4, 1.8, -3.78, 0, .4, .5, 3);
    B(g, 1.1, .015, .6, M('weave', 0x8a6a48), 0, .012, 3.45);
    B(g, .07, .26, iz * 2, M('paint', white), ix - .03, UP - TH - .17, 0);   // boxes in the edge of the garage roof next door
    slab(r, FLOOR1, UP, TH, oak);
  });

  // --- upstairs: her bedroom at the back, the bathroom in front ---
  const Y1 = UP + .012, h1 = LOFT - TH - Y1;
  HOMES.seed(141);
  const mid = storey(T, Y1, h1, LOFT - TH, r => {
    const all = grp(r, 0, Y1, 0), oak2 = 0x9c6a40, w = wood(oak2), trim = 0xf5f1e4;
    const bed = grp(all, 0, 0, -1.31), bath = grp(all, 0, 0, 2.51), wall = ['stripe', 0xd4ebe4, 0xa8d4ca], tile = ['tile', 0x43aca2, 0xf2ead8];
    const shift = (list, z) => list.map(q => q.f === 'l' || q.f === 'r' ? { ...q, c: q.c - z } : q);
    HOMES.room(bed, { w: ix * 2, d: 5.02, h: h1, skip: 'f', wall, wains: white, floor: ['planks', 0xc09a6c, 0x8a6440], curtain: [0xf5ecd8, 'dots', teal],
                      wins: shift(from(wins, Y1, 5.7, 'bl'), -1.31), well: [{ ...WELL, z: WELL.z + 1.31 }], over: [{ ...WELL2, z: WELL2.z + 1.31 }] });
    HOMES.room(bath, { w: ix * 2, d: 2.62, h: h1, skip: 'b', wall: ['paint', 0xf0ecdc], floor: ['check', 0xf2ead8, 0x2f7f78], curtain: [0xf5ecd8, 'dots', teal],
                       wins: from(wins, Y1, 5.7, 'f'), well: [{ ...WELL, z: WELL.z - 2.51 }], over: [{ ...WELL2, z: WELL2.z - 2.51 }] });
    partition(all, -3.15, 3.15, [.4, 1.3], h1, 1.2, .14, M(...wall), M('paint', 0xf0ecdc), trim);
    // tiles up to the window sills
    for (const [l, tx, tz, ry] of [[ix * 2 - .02, 0, 3.79, 0], [3.5, -1.4, 1.3, 0], [1.8, 2.24, 1.3, 0]]) Bn(all, l, .78, .03, M(...tile), tx, .39, tz, ry);
    // the mock-up's double bed, and the lamp on the side away from the stairs
    P.bed(all, 1.3, -2.72, 1.7, cloth(teal, 'patch', 0xf5e0b8), oak2);
    const stand = grp(all, .12, 0, -3.5);
    stand.solid = true;
    B(stand, .46, .5, .42, w, 0, .27, 0);
    B(stand, .38, .16, .02, w, 0, .38, .22);
    Sp(stand, .015, brass, 0, .38, .24);
    P.tlamp(all, .12, .52, -3.52, 0xf0c070, 2.6);
    P.pic(all, 1.3, 1.85, -3.79, 0, .95, .5, 0);
    P.rug(all, .9, -1.15, 2.8, 1.4, kilim(0xd9604a, 0xf5e0b8));
    // wardrobe against the bathroom wall
    const ward = grp(all, 2.4, 0, .8, PI);
    ward.solid = true;
    B(ward, 1.3, 1.95, .58, w, 0, .99, 0);
    for (const a of [-1, 1]) {
      B(ward, .6, 1.72, .02, w, a * .32, 1.02, .3);
      B(ward, .42, 1.45, .012, C(0xc9d8d8, .04, { metalness: 1 }), a * .32, 1.05, .312);
      Sp(ward, .02, brass, a * .05, 1, .325);
    }
    B(ward, 1.4, .07, .66, w, 0, 2, 0);
    B(ward, .5, .26, .4, M('weave', 0xb08a5c), -.25, 2.16, 0);
    P.armchair(all, -1.6, -2.95, .5, cloth(0xd9604a), cloth(0xf0d8a8));
    P.flamp(all, -.75, -3.45, 0xf0c070);
    P.pendant(all, .2, 2.15, -.6, 0xf5e8d0, 1, 7);
    cat(all, 1.7, .66, -2.1, .4, 0xd98a3c);
    bathroom(all, { tub: -2.05, basin: 2.3, loo: 1.35, stool: -.75, rugX: .3, rug: kilim(0xd9604a, 0xf5e0b8), cab: 0xe0a53c, lamp: 0xf0c878 });
    banister(all, -3.1, -2.7, 1.7, [-4.3, -3.15], 1.7, 0, 0x54371f);
    const up = grp(r, 3.735, UP, 0, PI);
    up.scale.y = .285 / .305;
    P.stairs(up, 0, 3, WELL2.w, oak2);
    slab(r, [[-ix, 3.15, -iz, iz], [3.15, ix, -iz, -2.06], [3.15, ix, 2.7, iz]], LOFT, TH, oak2);
  });

  // --- the loft: games, under the roof boards ---
  const Y2 = LOFT + .012;
  HOMES.seed(142);
  const top = storey(T, Y2, H - Y2, H, r => {
    const g = grp(r, 0, Y2, 0), wd = 0x54371f, m = wood(wd), h = H - Y2, plum = cloth(0x8a5ca8);
    HOMES.room(g, { w: ix * 2, d: iz * 2, h, wall: ['boards', 0xe8dcc0], floor: ['planks', 0xa87a4c, 0x6a4428], ceil: null, curtain: [0x2a3d66, 'stripe', 0xf0eadc],
                    wins: from(wins, Y2, H, 'fb').map(q => ({ ...q, nc: q.f === 'f' })), well: [WELL2] });
    // boards follow the slope of the roof up to a flat bit in the middle
    const rise = 1.35, inset = 2.25, boards = M('boards', 0xd9c49a), len = Math.hypot(rise, inset);
    for (const [hw, off, ry] of [[ix, iz, 0], [ix, iz, PI], [iz, ix, PI / 2], [iz, ix, -PI / 2]]) {
      const geo = sheet(1, 1, [], .12), p = geo.attributes.position, q = grp(g, 0, h, 0, ry);
      for (let i = 0; i < p.count; i++) {          // stood at the back, leaning over the room
        const k = p.getY(i), u = p.getX(i) * 2 * (hw - inset * k);
        geo.attributes.uv.setXY(i, u, k * len);
        p.setXYZ(i, u, k * rise, -off + inset * k);
      }
      geo.computeVertexNormals();
      add(q, geo, boards).isSheet = true;
    }
    const flat = add(g, sheet((ix - inset) * 2, (iz - inset) * 2, [], .5), boards, 0, h + rise, -(iz - inset));
    flat.rotation.x = PI / 2;
    flat.isSheet = true;
    for (const a of [-1, 1]) {
      B(g, .12, .12, iz * 2, wood(0x8a5c38), a * (ix - .04), h - .02, 0);
      B(g, ix * 2, .12, .12, wood(0x8a5c38), 0, h - .02, a * (iz - .04));
    }
    { // table football
      const q = grp(g, -1.8, 0, -1.2);
      q.solid = true;
      B(q, 1.5, .28, .85, m, 0, .78, 0);
      B(q, 1.36, .02, .7, M('stripe', 0x3c8a4a, 0x4a9c58), 0, .925, 0);
      for (const b of [-1, 1]) {
        B(q, 1.54, .14, .06, m, 0, .97, b * .42);
        B(q, .06, .14, .84, m, b * .75, .97, 0);
        for (const c of [-1, 1]) B(q, .1, .66, .1, m, b * .64, .33, c * .32);
      }
      for (let i = 0; i < 6; i++) {
        const rx = -.56 + i * .225;
        Cy(q, .012, .012, 1.3, steel, rx, 1.0, i % 2 ? .1 : -.1, PI / 2);
        Cy(q, .024, .024, .12, dark, rx, 1.0, i % 2 ? .78 : -.78, PI / 2);
        for (let j = 0; j < 3; j++) {
          B(q, .05, .13, .035, C(i % 2 ? 0x3858c0 : 0xd03030, .4), rx, .985, -.22 + j * .22);
          Sp(q, .026, C(0xe8c8a0, .6), rx, 1.07, -.22 + j * .22);
        }
      }
      Sp(q, .02, C(0xffffff, .3), .1, .955, .12);
    }
    { // table tennis
      const q = grp(g, 1.2, 0, 1.6), net = C(0xf5f5f0, .9);
      q.solid = true;
      B(q, 2.3, .05, 1.3, C(0x2858a8, .4), 0, .76, 0);
      for (const lz of [-.63, 0, .63]) B(q, 2.3, .004, .02, china, 0, .787, lz);
      for (const lx of [-1.14, 1.14]) B(q, .02, .004, 1.3, china, lx, .787, 0);
      for (const a of [-1, 1]) for (const b of [-1, 1]) Cy(q, .025, .025, .74, steel, a, .37, b * .5);
      for (let i = 0; i < 4; i++) B(q, .006, .008, 1.4, net, 0, .81 + i * .038, 0);
      for (let i = 0; i <= 14; i++) B(q, .006, .13, .008, net, 0, .86, -.7 + i * .1);
      for (const [px, pz, c] of [[-.7, .25, 0xd03030], [.75, -.2, 0x202020]]) {
        Cy(q, .085, .085, .014, C(c, .6), px, .8, pz);
        B(q, .13, .022, .03, wood(0xb08a5c), px + .13, .8, pz);
      }
      Sp(q, .022, C(0xffa030, .3), -.35, .81, .1);
    }
    P.rug(g, -.6, .4, 2.6, 1.5, kilim(0xa83a4a, 0xf0d8a8));
    for (const [bx, bz, c] of [[-2.9, 1.7, plum], [-1.55, 2.7, cloth(teal)]]) {
      const q = grp(g, bx, 0, bz);
      q.solid = true;
      Sp(q, .5, c, 0, .29, 0, 1, .6, 1);
      Sp(q, .38, c, -.1, .56, .16, 1.05, .8, .6);
    }
    const s = grp(g, 0, 1.45, -3.8);
    shelfW(s, 1.5, 0);
    cups(grp(s, 0, .015, .1), 6, 1.2, brass);
    P.shelf(g, 0, -3.64, 0, 0x8a5c38, 1.4, 3);
    Tube(g, [[-3.6, 1.9, -3.7], [-1.2, 1.74, -3.62], [1.2, 1.86, -3.62], [3.6, 1.78, -3.7]], .006, dark);
    for (let i = 0; i < 11; i++) Sp(g, .035, glow(0xffc060, 5), -3 + i * .6, 1.79 + Math.sin(i * .9) * .03, -3.62);
    lamp(g, 0, 1.7, -3, 0xffb868, 3, 6);
    P.top = h + rise;
    P.pendant(g, 0, 2.2, .3, 0xe0a53c, 0, 11);
    S.guitar.f(grp(g, 2.6, 0, -3.5, 0, .9));
    S.football.w(grp(g, -2.95, 1.5, -3.8));
    banister(g, 3.1, -2.06, 2.7, [3.15, 4.3], -2.06, 0, wd);
  });
  HOMES.inside([down], x, z, 0, W / 2, D / 2);
  HOMES.inside([mid], x, z, 0, W / 2, D / 2, UP);
  HOMES.inside([top], x, z, 0, W / 2, D / 2, LOFT);

  // Laid only once Dad's "threeplates" quest sets the table: see setThirdPlace in buildings.js
  const later = fill => {
    const r = new THREE.Group();
    fill(grp(r, 0, .035, 0));
    const m = HOMES.meshOf([HOMES.bake(r, { hx: ix, hz: iz, y0: .035, h: 2.8 })], false);
    m.position.set(x, 0, z);
    m.visible = false;
    scene.add(m);
    return m;
  };
  P.top = 2.835;
  const chair = later(g => { P.chair(g, .6, -2.3, 0, oak, cloth(teal)); lamp(g, .6, 1.9, -1.45, 0, 9); });
  const plates = later(g => {
    for (const [px, pz] of [[-.02, -1.45], [1.22, -1.45], [.6, -1.76]]) {
      P.plate(g, px, .785, pz, 1);
      P.mug(g, px + .19, .785, pz - .1, 0x2f7f78);
    }
    P.loaf(g, .95, .785, -1.7);
    lamp(g, .6, 1.9, -1.45, 0, 9);
  });
  return { chair, plates };
};

// ==================== the big house: timbers, stone and a houseful of children ====================
HOMES.south = (x, z) => {
  const H = 5.7, oak = 0x8a5c38, T = tallHouse(x, z, H, H), green = 0x2f5f4a;
  const wins = [win('f', -2.7, 1.65), win('f', 2.7, 1.65), win('f', -2.7, 4.45), win('f', 0, 4.45), win('f', 2.7, 4.45), win('b', 1.05, 1.62, 1.3, 1.1, { nb: 1, ns: 1, pot: 1 }),
                win('b', 1.85, 4.7, 1.1, 1, { nb: 1, ns: 1 }), win('l', .6, 1.65, 1, 1.1, { blind: 1 }), win('l', .5, 4.5, .95), win('r', .6, 1.65, 1, 1.1, { blind: 1 }), win('r', .5, 4.5, .95)];
  const ex = { n: 42, w: W, d: D, h: H, t, size: [1.4, 2.2], wall: ['plaster', 0xeadcbc, 0xc8b088], trim: 0xf2ead8, frame: 0x54371f, fy: 3.05,
               base: ['stone', 0x8f887a, 0xb0a898], bh: .8, roof: ['pantile', 0xa8442e, 0xc87850], shape: 'gx', rise: 3.5, ov: .55, door: green,
               box: [0xd9506a, 0xf0d060, 0xf5f0e0], chim: ['stone', 0x9a9184, 0xc0b8a8], ch: 3, cur: 0x2f5f4a, wins, feats: ['hood', 'lantern', 'lantern:-1', 'ivy:-1', 'pots', 'bench'] };
  HOMES.roofSteps(T, W, D, H, .55, 3.5, 'gx');
  T.addWall(-1.125, 1.2, 2.025, .07, UP - .05, H);
  T.addWall(3.11, 1.2, 1.21, .07, UP - .05, H);

  HOMES.seed(47);
  const g = outer(x, z);
  HOMES.shell(g, ex);
  HOMES.outside(g);
  HOMES.standing(g);
  hang(ground(x, z, W, D), T, ex, x, 1.4, 2.2, D, t);
  addPath(x, z + D / 2 + 1.2, 2.6, 2.6);

  HOMES.seed(240);
  const down = storey(T, .035, UP - TH - .035, UP - TH, r => {
    const g = grp(r, 0, .035, 0), red = cloth(0x8a2f28), gold = cloth(0xd9a03c);
    HOMES.room(g, { w: ix * 2, d: iz * 2, h: UP - TH - .035, wall: ['plaster', 0xf0dcb4, 0xe0c088], floor: ['flag', 0xb8a88e, 0x8a7e6a], beams: 0x54371f, trim: oak,
                    curtain: [green, 'plaid', 0xf0e0b8], wins: from(wins, .035, 2.8), door: [1.4, 2.165], over: [WELL] });
    P.stairs(r, WELL.x, 3, WELL.w, oak, red);
    P.kitchen(g, -1.35, -3.5, 2.6, green, oak, false);
    for (let i = 0; i < 5; i++) P.pan(g, -2.2 + i * .3, 1.75 - (i % 2) * .05, -3.76, .13 - i * .01);
    B(g, 1.6, .03, .04, iron, -1.6, 2.0, -3.76);
    P.fridge(g, 2.35, -3.48, 0xf0e4c4);
    P.dresser(g, 3.45, -3.56, 0, green, 1.2);
    P.table(g, .55, -1.2, 2.3, 1, oak, cloth(0xd9a03c, 'plaid', 0xf5ecd8));
    for (const [cx, cz, ry] of [[-.2, -1.85, 0], [.55, -1.85, .1], [1.3, -1.85, 0], [-.85, -1.2, 1.6], [1.95, -1.15, -1.6]]) P.chair(g, cx, cz, ry, oak, cloth(green));
    for (const px of [-.2, .55, 1.3]) {
      P.plate(g, px, .785, -1.45, 1);
      P.plate(g, px, .785, -.93, 1);
      P.mug(g, px + .2, .785, -1.4, pick([0xb03a30, 0x3f6a8a]));
    }
    P.bowl(g, .15, .785, -1.18);
    P.loaf(g, .95, .785, -1.18);
    P.pendant(g, .55, 2.0, -1.15, 0xe8c070, 2, 11);
    P.fire(g, 4.05, .75, -PI / 2, 'stone', 0xa09788, 12);
    P.pic(g, 3.83, 2.15, .75, -PI / 2, .8, .5, 0);
    P.rug(g, 2.3, 1.25, 2.3, 2.1, kilim(0x8a2f28, 0xf0d8a0));
    P.sofa(g, .95, 1.35, PI / 2, red, cloth(0xd9a03c, 'patch', 0xf5e8c8), 1.8);
    P.armchair(g, 3.78, 2.9, PI, cloth(green), gold);   // clear of the timber that lies at 3, 2
    B(g, .5, .3, .5, M('weave', 0xb08a5c), 2.1, .16, .8, .2, 0, 0, .08);
    [0xb03a30, 0x3f6a8a, 0xe0b050, 0x5a8a45].forEach((c, i) => B(g, .13, .13, .13, C(c, .5), 1.85 + i * .16 - (i > 2 ? .4 : 0), .1 + (i > 2 ? .131 : 0), 1.7, i * .3));
    P.shelf(g, 4.1, -1.65, -PI / 2, oak, 1.1, 5);
    P.plant(g, -2.75, 0, -.6, 1, 0);
    cat(g, 2.85, .03, .72, -.8, 0x5a5a60);
    B(g, 1.1, .015, .6, M('weave', 0x7a4a3a), 0, .012, 3.45);
    slab(r, FLOOR1, UP, TH, oak);
  });

  const Y1 = UP + .012, h1 = H - Y1 - .01;
  HOMES.seed(241);
  const up = storey(T, Y1, h1, H, r => {
    const all = grp(r, 0, Y1, 0), pine = 0xb08a5c, wall = ['dots', 0xbfd8e4, 0xf5e8b8], toys = [0xb03a30, 0xe0b050, 0x3f6a9a, 0x5a8a45];
    const kids = grp(all, 0, 0, -1.31), bath = grp(all, 0, 0, 2.51), shift = (list, z) => list.map(q => q.f === 'l' || q.f === 'r' ? { ...q, c: q.c - z } : q);
    HOMES.room(kids, { w: ix * 2, d: 5.02, h: h1, skip: 'f', wall, wains: 0xf5f0e4, floor: ['planks', 0xc9a478, 0x9a744c], curtain: [0xe0b050, 'stripe', 0xf5f0e4],
                       wins: shift(from(wins, Y1, H, 'blr'), -1.31), well: [{ ...WELL, z: WELL.z + 1.31 }] });
    HOMES.room(bath, { w: ix * 2, d: 2.62, h: h1, skip: 'b', wall: ['plaster', 0xe8d8b8, 0xd8c098], floor: ['flag', 0xc0b096, 0x8a7e6a], trim: green,
                       curtain: [0xf5ecd8, 'stripe', 0x7a9a78], wins: from(wins, Y1, H, 'f'), well: [{ ...WELL, z: WELL.z - 2.51 }] });
    partition(all, -3.15, ix, [.9, 1.9], h1, 1.2, .14, M(...wall), M('plaster', 0xe8d8b8, 0xd8c098), 0xf2ead8);
    P.bed(all, 3.68, -2.72, 1.1, cloth(0xb03a30, 'patch', 0xf5e0b0), pine);
    P.bed(all, -.3, -2.72, 1.1, cloth(0x3f6a9a, 'patch', 0xf5e0b0), pine);
    const chest = grp(all, 1.85, 0, -3.48);
    chest.solid = true;
    B(chest, 1, .45, .5, wood(0xd9623c), 0, .24, 0);
    B(chest, 1.04, .05, .54, wood(0xd9623c), 0, .49, 0);
    for (const [bx, s, c] of [[-.25, 1, 0xa87a4a], [.25, .75, 0xe8d8b8]]) {   // two bears
      const q = grp(chest, bx, .52, .05, bx * .8, s * 1.3), m = M('thatch', c);
      Sp(q, .12, m, 0, .11, 0, 1, 1.05, .9);
      Sp(q, .085, m, 0, .28, .01);
      Sp(q, .04, M('thatch', 0xf0e0c0), 0, .265, .075);
      Sp(q, .012, dark, 0, .28, .112);
      for (const a of [-1, 1]) {
        Sp(q, .033, m, a * .06, .35, 0);
        Sp(q, .009, dark, a * .03, .305, .083);
        Sp(q, .045, m, a * .1, .14, .06);
        Sp(q, .05, m, a * .07, .03, .1);
      }
    }
    P.pic(all, 3.68, 1.65, -3.79, 0, .5, .4, 3);
    P.pic(all, -.3, 1.65, -3.79, 0, .5, .4, 0);
    P.rround(all, 1.8, -1.05, 1.25, [0xd9623c, 0xf0e0b0, 0x3f6a9a, 0xe0b050, 0xf0e0b0]);
    { // a wooden train, a ball and a tower of bricks
      const q = grp(all, 2.5, .02, -.75, -.5);
      for (let i = 0; i < 3; i++) {
        B(q, .2, .13, .13, C([0xb03a30, 0x3f6a9a, 0x5a8a45][i], .4), i * -.27, .1, 0, 0, 0, 0, .02);
        for (const a of [-1, 1]) for (const b of [-1, 1]) Cy(q, .035, .035, .02, dark, i * -.27 + a * .06, .035, b * .07, PI / 2);
      }
      Cy(q, .025, .035, .1, dark, .05, .21, 0);
      B(q, .09, .12, .13, C(0xb03a30, .4), -.06, .2, 0);
      Sp(all, .16, C(0x48a848, .35), 1.0, .17, -.7);
      const tower = grp(all, 1.55, 0, -1.5);
      for (let i = 0; i < 6; i++) {
        const l = i < 3 ? 0 : i < 5 ? 1 : 2;
        B(tower, .14, .14, .14, C([0xe0b050, 0xb03a30, 0x3f6a9a, 0x5a8a45, 0xd98a30, 0x8a5ca8][i], .5), (l === 0 ? i - 1 : l === 1 ? i - 3.5 : 0) * .15, .09 + l * .141, 0, R(-.15, .15));
      }
    }
    for (let i = 0; i < 15; i++)                  // bunting
      add(all, new THREE.ConeGeometry(.09, .2, 3), cloth(toys[i % 4]), -3 + i * .5, 2.4 - Math.sin((i % 6) / 6 * PI) * .12, -3.76, 0, 0, PI).scale.z = .1;
    for (const nx of [2.8, .6]) {
      const q = grp(all, nx, 0, -3.55);
      q.solid = true;
      B(q, .4, .5, .38, wood(pine), 0, .27, 0);
      P.tlamp(q, 0, .52, 0, 0xf0c060, 2);
    }
    P.shelf(all, 4.12, -.85, -PI / 2, pine, 1.2, 3);
    { // rocking horse
      const q = grp(all, -2.0, 0, .3, .9), w = wood(0xe0cda8);
      q.solid = true;
      Sp(q, .14, w, 0, .45, 0, 1.7, .9, .8);
      B(q, .11, .3, .1, w, .22, .62, 0, 0, 0, -.4, .04);
      Sp(q, .075, w, .33, .75, 0, 1.6, .85, .8);
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) Cy(q, .022, .022, .34, w, a * .16, .24, b * .08, 0, a * .15);
        To(q, .6, .02, wood(0xb03a30), 0, .65, a * .1, 0, 0, 1.4).rotation.z = 4.01;
      }
      B(q, .18, .025, .18, cloth(0xb03a30), -.02, .58, 0);
      Tube(q, [[-.22, .5, 0], [-.34, .45, 0], [-.36, .28, 0]], .03, M('thatch', 0x8a5c38));
    }
    P.pendant(all, 1, 2.05, -.9, 0xf5e0b0, 1, 8);
    bathroom(all, { tub: 3.2, basin: -1.2, loo: -1.35, stool: 1.4, rugX: .6, rug: kilim(green, 0xf0dcb0), cab: green, lamp: 0xb87848 });
    banister(all, -3.1, -2.7, 1.7, [-4.3, -3.15], 1.7, 0, 0x54371f);
  });
  HOMES.inside([down], x, z, 0, W / 2, D / 2);
  HOMES.inside([up], x, z, 0, W / 2, D / 2, UP);
};

// ==================== Dad's bungalow: red boards and a life lived out of a kit bag ====================
// Gives back its door, which dad.js keeps locked until the key turns up
HOMES.dad = (x, z) => {
  const w = 10, d = 8, h = 2.9, t = .18, ix = w / 2 - t, iz = d / 2 - t, fz = d / 2 - t / 2, T = houseTransform(x, z, 0), oak = 0x8a5c38, red = 0xb03a2e;
  const wins = [win('f', -3.6, 1.6, 1.1, 1.05), win('f', 3.6, 1.6, 1.1, 1.05), win('l', -1.6, 1.65, 1.1, 1), win('l', 1.6, 1.6, 1.1, 1.05), win('r', .3, 1.6, 1, 1.1, { blind: 1 }),
                win('b', 2.7, 1.98, 1.5, .65, { nc: 1, ns: 1 })];
  const ex = { n: 41, w, d, h, t, size: [1.4, 2.2], wall: ['boards', red], trim: 0xf2ece0, corner: 1, base: ['stone', 0x8f887a, 0xb0a898], bh: .4,
               roof: ['shingle', 0x5a4638, 0x7a6450], shape: 'hip', rise: 1.9, ov: .8, door: 0x3f5f4a, shut: 0xf2ece0, chim: ['stone', 0x8a8478, 0xb0a898], ch: 2.2, cx: -1.6, cz: -2.6,
               cur: red, wins, porch: { w: 5, d: 2.2, h: 2.29, deck: .16, posts: 2.2, z: fz + 2.15, roof: ['shingle', 0x5a4638, 0x7a6450] } };
  // walls (capped, so the roof above is walkable), roof and veranda
  const segW = (w - 2 * t - 1.4) / 2;
  addNoHorses(x, z, w / 2, d / 2);
  addRoom(x, z, w / 2, d / 2);
  addNoHorses(x, z + fz + 1.25, 2.65, 1.3);
  for (const a of [-1, 1]) {
    T.addWall(a * (.7 + segW / 2), fz, segW / 2, t / 2, 0, h);
    T.addWall(a * (w / 2 - t / 2), 0, t / 2, d / 2, 0, h);
    T.addBox(a * 2.2, fz + 2.15, .1, .1, 0, 2.3);
  }
  T.addWall(0, -fz, (w - 2 * t) / 2, t / 2, 0, h);
  T.addCeil(0, 0, w / 2, d / 2, h);
  HOMES.roofSteps(T, w, d, h, .8, 1.9, 'hip');
  T.addPlat(0, fz + 1.2, 2.5, 1.1, .16);
  T.addPlat(0, fz + 1.25, 2.65, 1.3, 2.4);
  T.addPlat(0, fz + .75, 2.3, .8, 2.56);
  addPath(x, z + d / 2 + 4.4, 3.2, 6);            // path up from the avenue

  HOMES.seed(46);
  const g = outer(x, z);
  HOMES.shell(g, ex);
  HOMES.porch(g, ex, d / 2);
  { // the water butt on the corner of the veranda: the key lives under it
    const q = grp(g, 3.1, 0, fz + .6);
    La(q, [[0, 0], [.4, 0], [.47, .5], [.41, 1], [.37, 1], [.37, .93], [0, .93]], wood(0x6e4a2e));
    for (const y of [.18, .82]) To(q, .435, .02, iron, 0, y, 0, PI / 2);
    Cy(q, .37, .37, .01, C(0x4a6a78, .05), 0, .95, 0);
    T.addBox(3.1, fz + .6, .5, .5, 0, 1.1);
  }
  const logs = grp(g, -3.6, 0, d / 2 + .34);
  for (let i = 0; i < 26; i++) {
    const r = Math.floor(i / 7);
    Cy(logs, .085, .085, .5, wood(pick([0x8a6540, 0x7a5636, 0xa07a50])), -.55 + (i % 7) * .18 + (r % 2) * .09, .1 + r * .155, 0, PI / 2);
  }
  T.addBox(-3.6, d / 2 + .34, .65, .25, 0, .7);
  for (const b of [0, 1]) {                       // his boots, by the door
    Cy(g, .06, .055, .3, C(0x3a5a3a, .35), .95 + b * .16, .32, fz + .4);
    Sp(g, .065, C(0x3a5a3a, .35), .95 + b * .16, .2, fz + .47, .9, .7, 1.5);
  }
  P.stool(grp(g, -1.6, .16, fz + .7), 0, 0, 0x8a6540, .5);
  P.mug(g, -1.6, .69, fz + .7, 0xb5653f);
  T.addBox(-1.6, fz + .7, .17, .17, 0, .8);
  HOMES.outside(g);
  const floor = ground(x, z, w, d);
  fbox(floor, 4.9, .02, 2.1, mat.stoneD, 0, .012, fz + 1.2).castShadow = false;
  const door = hang(floor, T, ex, x, 1.4, 2.2, d, t);

  HOMES.seed(300);
  const r = new THREE.Group();
  {
    const g = grp(r, 0, .035, 0), plaid = cloth(red, 'plaid', 0x2a2a28), m = wood(oak);
    HOMES.room(g, { w: ix * 2, d: iz * 2, h: h - .045, wall: ['boards', 0xc99a68], floor: ['planks', 0x9a6a40, 0x5a3820], beams: 0x4a3020, trim: 0x6a4428, ceil: ['boards', 0xd8b888],
                    curtain: [red, 'plaid', 0x2a2a28], wins: from(wins, .035, h), door: [1.4, 2.165] });
    P.bed(g, -3.97, -2.72, 1.45, plaid, 0x5a3820);
    P.stove(g, -1.6, -3.45, 0);
    P.kitchen(g, -.1, -3.5, 1.9, 0x5a6a50, oak, false);
    const s = grp(g, -.1, 1.78, -3.81);
    shelfW(s, 1.8, 0, oak);
    cups(grp(s, 0, .015, .11), 8, 1.55, metal(0xa8904c, .45));
    { // the workbench the whole sports park was drawn up on; quests leave things on it, so the middle is clear
      const q = grp(g, 2.75, -.035, -3.34);
      q.solid = true;
      B(q, 2.7, .09, .94, m, 0, .88, 0);
      for (const a of [-1, 0, 1]) B(q, .1, .84, .8, m, a * 1.25, .42, 0);
      B(q, 2.5, .04, .75, m, 0, .28, 0);
      for (let i = 0; i < 5; i++) B(q, .34, .22, .5, M('grain', pick([0x7a5636, 0xa87a4a])), -1 + i * .48, .42, 0);
      board(grp(q, 0, 1.3, -.46), 2.6, .5, 0x5a3820);
      for (let i = 0; i < 10; i++) {
        const tx = -1.15 + i * .255;
        Cy(q, .018, .016, .13, wood(0xb06a30), tx, 1.45, -.42);
        B(q, .02 + (i % 4) * .015, .17, .01, steel, tx, 1.29, -.42);
      }
      B(q, .5, .008, .4, C(0x3f6a9a, .8), -1.0, .93, .1, .1);
      for (let i = 0; i < 6; i++) B(q, i % 2 ? .2 : .012, .004, i % 2 ? .008 : .2, paper, -1.14 + i * .055, .937, .1, .1);
      B(q, .12, .1, .2, metal(0x4a5a6a, .5), 1.2, .98, .3);
      P.tlamp(q, 1.05, .925, -.28, 0xd9a050, 2.8);
    }
    P.rug(g, -.8, .7, 3, 2.1, kilim(0x7a2a22, 0xd9b070));
    P.table(g, 1.2, 1.3, 1.3, .9, oak);
    P.chair(g, 1.25, 2.1, PI + .2, oak, cloth(red));
    P.chair(g, .25, 1.2, 1.7, oak, cloth(red));
    P.mug(g, .95, .785, 1.05, 0xf0e8d8);
    for (let i = 0; i < 4; i++) B(g, .2, .003, .28, paper, 1.45 + i * .03, .775 + i * .003, 1.35, i * .4);
    P.pendant(g, .9, 1.95, .9, 0xc9803c, 0, 11);
    P.armchair(g, -2.6, .1, .95, cloth(0x5a6a50), plaid);
    P.stool(g, -3.5, .55, oak, .5);
    P.tlamp(g, -3.5, .52, .55, 0xe0a050, 2.6);
    // three people on a wall, and what is left of his boxing days
    P.pic(g, 4.79, 1.75, .3, -PI / 2, .8, .6, 1);
    const q = grp(g, 4.55, 0, .3, -PI / 2);
    q.solid = true;
    B(q, 1.2, .42, .4, wood(0x5a3820), 0, .21, 0);
    for (const a of [-1, 1]) Sp(q, .12, C(a > 0 ? red : 0xf0f0ea, .5), a * .28, .54, 0);
    B(g, .32, .32, .6, cloth(0x4a5a40), 4.45, .17, 1.35, .2, 0, 0, .1);
    B(g, 1.1, .015, .6, M('weave', 0x6a5a4a), 0, .012, 3.45);
  }
  const lot = HOMES.lotOf(r, { hx: ix, hz: iz, y0: .035, h: h - .045 });
  HOMES.bumps(T, lot, 0, h);
  HOMES.inside([lot], x, z, 0, w / 2, d / 2);
  return door;
};
}
