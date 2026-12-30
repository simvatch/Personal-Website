// shops.js — What the twelve shops and restaurants are made from, and how one is put on its plot
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';
// Built with the same shapes as the houses (homes.js). See shops-town.js and shops-food.js.
const SHOPS = { list: [], X: {} };
{
const { R, pick, M, C, glow, wood, cloth, metal, uvw, add, B, Bn, Cy, Sp, La, To, Tube, grp, lamp, sheet, paint, scatter, bush, flowers, P, S } = HOMES, PI = Math.PI;
const iron = metal(0x2b2c2e, .5), steel = metal(0xa9adb0, .25), brass = metal(0xb8924a, .3), gold = metal(0xd9a63c, .3), copper = metal(0xb8683c, .28), chrome = metal(0xd0d6da, .1),
  china = C(0xf3efe4, .25), dark = C(0x1b1b1d, .4), white = M('paint', 0xf5f0e4), terra = M('plaster', 0xb5653f, 0xc98560);
const X = Object.assign(SHOPS.X, { iron, steel, brass, gold, copper, chrome, china, dark, white, terra });
// ---------- lettering and pictures: canvas textures on flat boards ----------
X.tex = (w, h, draw, px = 220) => {
  const cv = document.createElement('canvas'); cv.width = Math.round(w * px); cv.height = Math.round(h * px);
  draw(cv.getContext('2d'), cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
X.pic = (L, w, h, x, y, z, ry, draw, o = {}) => {
  const map = X.tex(w, h, draw, o.px), m = o.out
    ? new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: o.lit ?? .3, transparent: !!o.clear, side: o.two ? 2 : 0 })
    : new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(o.lit ?? .72), transparent: !!o.clear, side: o.two ? 2 : 0 });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(o.rx || 0, ry, o.rz || 0, 'YXZ'); L.add(q); return q;
};
X.text = (c, s, x, y, size, col, font = 'Georgia, serif', max, al = 'center') => { c.font = `${size}px ${font}`.replace(/^(\d+)px (bold|italic bold|italic) /, '$2 $1px '); c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y, max); };
const hex = c => '#' + c.toString(16).padStart(6, '0');
// a raised signboard with a moulded frame
X.sign = (g, L, s, w, h, x, y, z, o = {}) => {
  const bg = o.bg ?? 0x3a2a1c, fg = o.fg || '#f3dfa8', f = o.frame || gold;
  B(g, w + .12, h + .12, .07, f, x, y, z); B(g, w, h, .09, M('paint', bg), x, y, z);
  X.pic(L, w, h, x, y, z + .05, 0, (c, W, H) => {
    c.fillStyle = hex(bg); c.fillRect(0, 0, W, H); c.strokeStyle = fg; c.globalAlpha = .55; c.lineWidth = H * .025; c.strokeRect(H * .08, H * .08, W - H * .16, H * .84); c.globalAlpha = 1;
    const two = o.sub; c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = H * .05; c.shadowOffsetY = H * .03;
    X.text(c, s, W / 2, H * (two ? .42 : .54), Math.round(H * (o.size || (two ? .46 : .58))), fg, o.font || 'bold Georgia, serif', W * .88);
    if (two) X.text(c, two, W / 2, H * .77, Math.round(H * .19), fg, 'italic Georgia, serif', W * .8);
  }, { out: 1, lit: o.lit ?? .35 });
};
// a sign hung out on an iron arm: make(q) builds the emblem facing +z, both ways
X.hang = (g, x, y, z, bg, make, r = .36) => {
  Cy(g, .02, .02, .95, iron, x, y + .5, z + .47, PI / 2); Tube(g, [[x, y + .1, z], [x, y + .3, z + .28], [x, y + .48, z + .6]], .013, iron);
  for (const s of [-1, 1]) Cy(g, .008, .008, .16, iron, x, y + .42, z + .52 + s * .2);
  const q = grp(g, x, y, z + .52, PI / 2); Cy(q, r + .03, r + .03, .05, gold, 0, 0, 0, PI / 2); Cy(q, r, r, .07, M('paint', bg), 0, 0, 0, PI / 2);
  for (const s of [0, PI]) make(grp(q, 0, 0, 0, s));
};
X.awning = (g, x, y, z, w, dep, a, b, drop = .45) => {
  const n = Math.max(4, Math.round(w / .26)) | 1, sw = w / n, len = Math.hypot(dep, drop), t = Math.atan2(drop, dep);
  for (let i = 0; i < n; i++) {
    const m = cloth(i % 2 ? b : a), q = x - w / 2 + sw * (i + .5);
    B(g, sw, .025, len, m, q, y - drop / 2, z + dep / 2, 0, t).kind = 'basic';
    B(g, sw, .17, .02, m, q, y - drop - .08, z + dep, 0, 0, 0, 0); Cy(g, sw / 2, sw / 2, .02, m, q, y - drop - .165, z + dep, PI / 2);
  }
  for (const s of [-1, 1]) Cy(g, .015, .015, len, iron, x + s * w / 2, y - drop / 2 - .1, z + dep / 2, PI / 2 + t);
};
X.barrel = (g, x, z, s = 1, y = 0, c = 0x7a5636) => {
  const q = grp(g, x, y, z, R(6), s); q.solid = true;
  La(q, [[0, 0], [.25, 0], [.3, .2], [.32, .42], [.3, .64], [.25, .84], [.22, .84], [.22, .8], [0, .8]], wood(c));
  for (const h of [.1, .3, .56, .74]) To(q, .262 + .05 * Math.sin(h / .84 * PI), .013, iron, 0, h, 0, PI / 2); return q;
};
// lying on its side, end towards +z
X.keg = (g, x, y, z, r = .3, l = .7, c = 0x7a5636) => {
  const q = grp(g, x, y, z), k = La(q, [[0, -l / 2], [r * .84, -l / 2], [r, 0], [r * .84, l / 2], [0, l / 2]], wood(c)); k.rotation.x = PI / 2;
  for (const s of [-.36, -.18, .18, .36]) To(q, r * (1 - Math.abs(s) * .26), .012, iron, 0, 0, s * l); Cy(q, .02, .02, .1, brass, 0, -r * .5, l / 2 + .04, PI / 2); Cy(q, .012, .012, .09, brass, 0, -r * .5 + .04, l / 2 + .07);
};
X.crate = (g, x, y, z, w, d, h, cols, ry = 0, r = .055, tilt = 0) => {
  const q = grp(g, x, y, z, ry), m = wood(0xb08a58); q.rotation.set(tilt, ry, 0, 'YXZ'); B(q, w, .02, d, m, 0, .01, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { B(q, w, h * .42, .015, m, 0, h * (.24 + i * .5), s * d / 2); B(q, .015, h * .42, d, m, s * w / 2, h * (.24 + i * .5), 0); }
  const nx = Math.max(1, Math.floor(w / r / 1.95)), nz = Math.max(1, Math.floor(d / r / 1.95));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) Sp(q, r, C(pick(cols), .35), (i - (nx - 1) / 2) * r * 1.95, h - r * .35 + R(0, .025), (j - (nz - 1) / 2) * r * 1.95, 1, R(.85, 1), 1); return q;
};
X.sack = (g, x, z, c = 0xd8c8a4, s = 1, y = 0) => { const q = grp(g, x, y, z, R(6), s); Sp(q, .25, cloth(c), 0, .24, 0, 1, 1.15, .8); Cy(q, .09, .05, .12, cloth(c), 0, .55, 0); To(q, .065, .012, wood(0x8a6540), 0, .5, 0, PI / 2); return q; };
X.bottle = (g, x, y, z, c, s = 1) => { Cy(g, .036 * s, .036 * s, .17 * s, C(c, .1), x, y + .085 * s, z); Cy(g, .013 * s, .034 * s, .05 * s, C(c, .1), x, y + .195 * s, z); Cy(g, .012 * s, .012 * s, .06 * s, C(c, .1), x, y + .245 * s, z); B(g, .05 * s, .06 * s, .074 * s, C(0xefe3c4, .8), x, y + .08 * s, z); };
X.row = (n, a, b, f) => { for (let i = 0; i < n; i++) f(a + (n > 1 ? (b - a) * i / (n - 1) : 0), i); };
X.shelf = (g, x, y, z, ry, w, dep, c, fill) => { const q = grp(g, x, y, z, ry); B(q, w, .035, dep, wood(c), 0, 0, dep / 2); for (const s of [-1, 1]) B(q, .03, .16, dep * .8, iron, s * (w / 2 - .12), -.09, dep * .4); fill(q, .018, dep / 2); return q; };
X.stool = (g, x, z, m, leg = chrome, h = .68) => { const q = grp(g, x, 0, z); q.solid = true; La(q, [[0, 0], [.2, 0], [.19, .03], [.04, .06], [.03, h - .06], [0, h - .06]], leg); To(q, .13, .01, leg, 0, .22, 0, PI / 2); Cy(q, .19, .18, .09, m, 0, h, 0); To(q, .185, .014, leg, 0, h - .03, 0, PI / 2); };
X.booth = (g, x, z, w, ry, m, base) => {
  const q = grp(g, x, 0, z, ry); q.solid = true; B(q, w, .3, .5, base, 0, .17, 0); B(q, w, .16, .54, m, 0, .42, .02, 0, 0, 0, .05);
  const n = Math.round(w / .24); for (let i = 0; i < n; i++) B(q, w / n - .01, .66, .15, m, -w / 2 + w / n * (i + .5), .82, -.2, 0, -.08, 0, .05); B(q, w + .04, .06, .17, base, 0, 1.17, -.24);
};
// restaurant counter: across the back with the kitchen shut off behind, as in the game now
X.counter = (g, k, front, top, panel) => {
  const x0 = -1.6, w = k.ix - x0, q = grp(g); q.solid = true;
  B(q, w, .94, .5, front, x0 + w / 2, .49, -1.2); B(q, w + .06, .06, .66, top, x0 + w / 2 - .02, .99, -1.2); B(q, w, .1, .05, dark, x0 + w / 2, .05, -.94);
  const e = grp(g); e.solid = true; B(e, .4, .94, k.iz - 1.45, front, x0 + .2, .49, -(k.iz + 1.45) / 2); B(e, .48, .06, k.iz - 1.45, top, x0 + .2, .99, -(k.iz + 1.45) / 2);
  if (panel) X.row(6, x0 + w / 12, k.ix - w / 12, x => { B(g, w / 6 - .1, .66, .03, panel, x, .54, -.945); B(g, w / 6 - .24, .5, .03, front, x, .54, -.935); });
};
X.back = (g, k, body, top) => { const q = grp(g); q.solid = true; B(q, 4.2, .86, .5, body, 1.2, .45, -k.iz + .27); B(q, 4.24, .05, .55, top, 1.2, .91, -k.iz + .29); X.row(6, -.55, 2.95, x => { B(g, .6, .62, .02, body, x, .46, -k.iz + .53); Sp(g, .018, brass, x + .22, .62, -k.iz + .55); }); };
X.chalk = (title, items, tint = '#ffd98a') => (c, w, h) => {
  c.fillStyle = '#242c28'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 9; i++) c.fillRect((i * 97) % w, 0, 26, h);
  X.text(c, title, w / 2, h * .13, Math.round(h * .12), tint, 'bold Georgia, serif', w * .86); c.fillStyle = tint; c.fillRect(w * .2, h * .22, w * .6, 2);
  const gap = h * .7 / items.length, f = Math.round(Math.min(gap * .62, w * .085));
  items.forEach(([a, b], i) => { X.text(c, a, w * .08, h * .33 + i * gap, f, '#f3efe2', 'Georgia, serif', w * .66, 'left'); X.text(c, b, w * .92, h * .33 + i * gap, f, tint, 'Georgia, serif', w * .2, 'right'); });
};
X.framed = (g, L, w, h, x, y, z, ry, c, draw, o) => { const q = grp(g, x, y, z, ry); B(q, w + .1, h + .1, .04, wood(c), 0, 0, 0); const n = .026; X.pic(L, w, h, x + Math.sin(ry) * n, y, z + Math.cos(ry) * n, ry, draw, o); };
X.aboard = (g, L, x, z, ry, title, lines, c = 0x54371f) => {
  const q = grp(g, x, 0, z, ry), l = grp(L, x, 0, z, ry); q.solid = true;
  for (const s of [1, -1]) { const b = grp(q, 0, 0, 0, s > 0 ? 0 : PI); B(b, .62, 1, .035, wood(c), 0, .5, .17, 0, -.18); }
  X.pic(l, .52, .8, 0, .54, .19, 0, (cx, w, h) => { cx.fillStyle = '#242c28'; cx.fillRect(0, 0, w, h); X.text(cx, title, w / 2, h * .17, Math.round(h * .13), '#ffd98a', 'bold Georgia, serif', w * .9); lines.forEach((t, i) => X.text(cx, t, w / 2, h * (.38 + i * .17), Math.round(h * .095), '#f5f1e4', 'Georgia, serif', w * .9)); }, { out: 1, rx: -.18, px: 400 });
};
X.paper = (g, x, y, z, r, c, top, sy = 1.1, li = 3) => {   // a paper lantern on a cord
  const q = grp(g, x, y, z); if (top) Cy(q, .006, .006, top - y, dark, 0, (top - y) / 2, 0);
  Sp(q, r, C(c, .7, { emissive: c, emissiveIntensity: 1 }), 0, 0, 0, 1, sy, 1); for (const a of [-.6, -.3, 0, .3, .6]) To(q, r * Math.sqrt(1 - a * a) * 1.005, .004, dark, 0, a * r * sy, 0, PI / 2);
  for (const s of [-1, 1]) Cy(q, r * .42, r * .42, r * .16, gold, 0, s * r * sy, 0); Cy(q, .012, .02, r * .9, C(0xc83028), 0, -r * sy - r * .5, 0); if (li) lamp(q, 0, -.05, 0, 0xffb060, li, 7);
};
X.glass = (L, w, h, d, x, y, z, ry = 0, op = .16) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshPhongMaterial({ color: 0xe4f4f8, transparent: true, opacity: op, shininess: 120, specular: 0xffffff, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 3; m.userData.nature = true; L.add(m); };
X.garland = (g, a, b, sag, cols, r = .05, n = 26) => { for (let i = 0; i <= n; i++) { const t = i / n; Sp(g, r, C(cols[i % cols.length], .8), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t); } };
X.bunting = (g, a, b, sag, cols, n = 15) => { Tube(g, [0, .25, .5, .75, 1].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t]), .006, dark);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, f = add(g, new THREE.CircleGeometry(.13, 3), HOMES.M('weave', cols[i % cols.length], cols[i % cols.length], { side: 2 }), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag - .07, a[2] + (b[2] - a[2]) * t, Math.abs(b[0] - a[0]) > .1 ? 0 : PI / 2, 0, -PI / 2); } };
X.pot = (g, x, z, c, r = .3, leaf = 0x4f8238, fl, s = 1, m) => { const q = grp(g, x, 0, z, 0, s); q.solid = true; La(q, [[0, 0], [.17, 0], [.23, .34], [.26, .36], [.26, .42], [.21, .42], [.2, .36], [0, .36]], m || M('plaster', c)); bush(q, 0, .42 + r * .75, 0, r, leaf, 130, 1.05); if (fl) flowers(q, 26, 0, .46 + r * .9, 0, r * .8, r * .7, r * .8, fl, .05); return q; };
X.flame = (g, x, y, z, s = 1, n = 9) => { for (let i = 0; i < n; i++) { const h = R(.14, .34) * s; add(g, new THREE.ConeGeometry(.045 * s, h, 7), glow(pick([0xff7a1a, 0xffa030, 0xffd060]), 3), x + R(-.17, .17) * s, y + h / 2, z + R(-.08, .08) * s); } };
X.candle = (g, x, y, z, li = 1) => { Cy(g, .018, .018, .1, china, x, y + .05, z); add(g, new THREE.ConeGeometry(.012, .045, 6), glow(0xffc040, 3), x, y + .125, z); if (li) lamp(g, x, y + .2, z, 0xffb060, li, 4); };
X.till = (g, x, y, z, ry = 0, c = 0xb8924a) => { const q = grp(g, x, y, z, ry), m = metal(c, .35); B(q, .42, .12, .38, wood(0x54371f), 0, .06, 0); B(q, .38, .2, .24, m, 0, .22, -.05, 0, -.2, 0, .03); for (let i = 0; i < 12; i++) Cy(q, .015, .015, .02, china, -.12 + (i % 4) * .08, .2 + Math.floor(i / 4) * .045, .1 - Math.floor(i / 4) * .035, .8); B(q, .32, .14, .08, m, 0, .4, -.08, 0, 0, 0, .02); B(q, .22, .08, .01, china, 0, .4, -.035); };
// ---------- put a business on its plot ----------
// Each one is described in shops-town.js or shops-food.js: how its outside looks (ex, wins),
// what stands about it (out), its room (inn) and what is in there (in). Anything marked
// `solid` is something to bump into. L holds what cannot be baked: signs, pictures and glass.
SHOPS.add = s => SHOPS.list.push(s);
SHOPS.put = id => {
  const n = SHOPS.list.findIndex(s => s.id === id), s = SHOPS.list[n], { x, z, ry, w, d, h } = s;
  const t = .15, dw = 1.3, dh = 2.15, fz = d / 2, T = houseTransform(x, z, ry), side = Math.round(Math.sin(ry)) !== 0;
  const LIFT = .05;                               // the floor: a road runs under one corner of the bakery
  const hx = (side ? d : w) / 2, hz = (side ? w : d) / 2, segW = (w - 2 * t - dw) / 2, mid = dw / 2 + (w / 2 - dw / 2) / 2;
  addNoHorses(x, z, hx, hz);
  addRoom(x, z, hx, hz);
  // the walls: capped, so the roof above is walkable
  for (const a of [-1, 1]) {
    T.addWall(a * (dw + segW) / 2, fz - t / 2, segW / 2, t / 2, 0, h);
    T.addWall(a * (w - t) / 2, 0, t / 2, d / 2, 0, h);
  }
  T.addWall(0, -(fz - t / 2), (w - 2 * t) / 2, t / 2, 0, h);
  T.addCeil(0, 0, w / 2, d / 2, h);

  const at = y => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; return q; };
  // a plain slab under the floor: it also tells the grass where not to grow (see grass.js)
  const slab = at(0);
  fbox(slab, w - .1, .02, d - .1, mat.stoneD, 0, .024, 0).castShadow = false;
  scene.add(slab);

  // ---- outside ----
  const k = { w, d, h, fz, ix: w / 2 - t, iz: d / 2 - t, H: h - LIFT - .01 };
  const wins = [...(s.wins || [-1, 1].map(a => ({ f: 'f', c: a * mid, y: 1.5, w: 1.6, h: 1.4, nb: 1, ns: 1 }))),
                { f: 'l', c: 0, y: 1.6, w: 1, h: 1.1, blind: 1 }, { f: 'r', c: 0, y: 1.6, w: 1, h: 1.1, blind: 1 }];
  const ex = { trim: 0xf2ead8, cur: 0xe8dcc0, ...s.ex, w, d, h, n, wins, feats: s.ex.feats || [] };
  HOMES.roofSteps(T, w, d, h, ex.ov || .45, ex.rise || h * .72, ex.shape);
  HOMES.seed(n + 205);
  const g = at(0), L = at(0);
  scene.add(L);
  HOMES.shell(g, ex);
  s.out(g, L, k);
  HOMES.outside(g, true);
  (function stand(o) { HOMES.standing(o); for (const c of o.children) if (!c.solid) stand(c); })(g);
  if (s.deck) T.addPlat(0, fz + s.deck[1] / 2, s.deck[0] / 2, s.deck[1] / 2, .1);

  const pivot = new THREE.Group();
  pivot.position.set(-dw / 2, 0, fz - t / 2);
  const leaf = HOMES.door(ex, dw, dh);
  pivot.add(leaf);
  slab.add(pivot);
  const [dx, dz] = T.toWorld(0, fz), [px, pz] = T.toWorld(0, fz + 1);
  leaf.place.splice(0, 2, dx, dz);
  doors.push({ pivot, x: dx, z: dz, openAngle: 1.9 });
  addPath(px, pz, 2.2, 2.2);

  // ---- inside ----
  HOMES.seed(n + 305);
  const r = new THREE.Group(), all = grp(r, 0, LIFT, 0), LI = new THREE.Group();
  LI.position.y = LIFT;
  HOMES.room(all, { ...s.inn, w: w - 2 * t, d: d - 2 * t, h: k.H, wins: wins.filter(q => !q.blind), door: [dw, dh - LIFT] });
  P.top = k.H;
  s.in(all, LI, k);
  const lot = HOMES.lotOf(r, { hx: k.ix, hz: k.iz, y0: LIFT, h: k.H });
  HOMES.bumps(T, lot, 0, h);
  HOMES.inside([lot], x, z, ry, w / 2, d / 2).add(LI);      // so the pictures come and go with the room
};
}
