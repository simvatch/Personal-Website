// restaurants.js — What is inside the six restaurants, and the lamp that lights whichever you are in
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ---------- building blocks, all in a room's own coordinates (door at +z) ----------
const roomPaints = new Map();
function tone(hex, k = 1.15) {          // a touch brighter than the outdoor colours: no sun gets in here
  const key = hex + '|' + k;
  if (!roomPaints.has(key)) {
    const m = new THREE.MeshLambertMaterial({ color: hex });
    m.color.multiplyScalar(k);
    roomPaints.set(key, m);
  }
  return roomPaints.get(key);
}
const roomGlows = new Map();
function glowing(hex) {
  if (!roomGlows.has(hex)) roomGlows.set(hex, new THREE.MeshBasicMaterial({ color: hex }));
  return roomGlows.get(hex);
}
function flat(m) { return glowing(m.color.clone().multiplyScalar(0.62).getHex()); }   // the underside of something, evenly lit
function solid(par, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true;
  par.add(o);
  return o;
}
function cyl(par, r0, r1, h, m, x, y, z, seg = 14) { return solid(par, new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z); }
function orb(par, r, m, x, y, z, sy = 1) {
  const o = solid(par, new THREE.SphereGeometry(r, 12, 9), m, x, y, z);
  o.scale.y = sy;
  return o;
}
function ring(par, r, tube, m, x, y, z, rx = Math.PI / 2, ry = 0) { return solid(par, new THREE.TorusGeometry(r, tube, 7, 18), m, x, y, z, rx, ry); }
function paintCanvas(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// A framed picture or a painted board. ry: 0 on the back wall, PI/2 on the left, -PI/2 on the right
function picture(par, w, h, x, y, z, ry, frame, draw, px = 200) {
  const p = new THREE.Group();
  if (frame) fbox(p, w + 0.1, h + 0.1, 0.03, frame, 0, 0, 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: paintCanvas(Math.round(w * px), Math.round(h * px), draw), transparent: !frame }));
  m.position.z = 0.022;
  p.add(m);
  p.position.set(x, y, z);
  p.rotation.y = ry;
  par.add(p);
  return p;
}
function writeLines(c, lines, x, y, gap, font, col, align = 'center') {
  c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, x, y + i * gap, c.canvas.width * 0.84));
}

// ---------- the shell: floor, lined walls, ceiling, and the light over the middle ----------
const litRooms = [];
function fitRoom(x, z, rotY, w, d, h, o) {
  const T = houseTransform(x, z, rotY), g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);
  const ix = w / 2 - 0.15, iz = d / 2 - 0.15, S = 0.65;      // S: half the doorway
  const map = paintCanvas(256, 256, o.floor);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(ix * 2 / o.tile, iz * 2 / o.tile);
  const fm = new THREE.MeshLambertMaterial({ map });
  fm.color.setScalar(1.15);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(ix * 2, iz * 2), fm);
  fl.rotation.x = -Math.PI / 2;
  fl.position.y = 0.05;
  fl.receiveShadow = true;
  g.add(fl);
  const dado = o.dado || 0.95, side = ix - S, mid = (ix + S) / 2;
  const line = (m, y0, y1, out) => {
    const hh = y1 - y0, y = (y0 + y1) / 2;
    fbox(g, ix * 2, hh, out, m, 0, y, -iz + out / 2);
    fbox(g, out, hh, iz * 2, m, -ix + out / 2, y, 0);
    fbox(g, out, hh, iz * 2, m, ix - out / 2, y, 0);
    for (const s of [-1, 1]) fbox(g, side, hh, out, m, s * mid, y, iz - out / 2);
  };
  line(o.wall, 0.05, h - 0.02, 0.03);
  line(o.panel, 0.05, dado, 0.045);
  line(o.rail, dado, dado + 0.07, 0.07);
  line(o.rail, 0.05, 0.17, 0.06);
  line(o.rail, h - 0.14, h - 0.02, 0.08);
  fbox(g, S * 2, h - 2.17, 0.03, o.wall, 0, (h + 2.13) / 2, iz - 0.015);
  fbox(g, S * 2, 0.12, 0.08, o.rail, 0, h - 0.08, iz - 0.04);      // the moulding runs on over the door
  // painted flat, like the porch roof: the light sits just below it
  fbox(g, ix * 2, 0.02, iz * 2, flat(o.ceiling), 0, h - 0.012, 0);
  const [lx, lz] = T.toWorld(0, 0.3);
  litRooms.push({ room: roomAt(x, z), x: lx, y: h - 0.45, z: lz, colour: o.light || 0xffe2b8 });
  return { g, T, ix, iz, h };
}
// One lamp, carried from room to room: a light of its own in each would slow down
// the whole village, and you can only be in one of them
const roomLamp = new THREE.PointLight(0xffffff, 0, 11, 1.4);
scene.add(roomLamp);
function lightRoom() {
  const here = roomAt(pos.x, pos.z), lit = pos.y < 3 && here && litRooms.find(r => r.room === here);
  roomLamp.intensity = lit ? 11 : 0;
  if (!lit) return;
  roomLamp.position.set(lit.x, lit.y, lit.z);
  roomLamp.color.setHex(lit.colour);
}

// ---------- furniture ----------
function pendant(g, x, z, top, drop, shade, bulb = 0xffe9a0, r = 0.2) {
  cyl(g, 0.012, 0.012, drop, mat.dark, x, top - drop / 2, z, 5);
  cyl(g, 0.05, r, r * 0.8, shade, x, top - drop - r * 0.4, z, 14);
  orb(g, r * 0.42, glowing(bulb), x, top - drop - r * 0.85, z);
}
function lantern(g, x, y, z, col, r = 0.2, cap = tone(0xe0b040), sy = 1.15) {
  orb(g, r, glowing(col), x, y, z, sy);
  for (const s of [-1, 1]) cyl(g, r * 0.45, r * 0.45, r * 0.2, cap, x, y + s * r * sy, z, 10);
  cyl(g, 0.01, 0.01, 0.6, cap, x, y + r * sy + 0.3, z, 4);
  cyl(g, 0.025, 0.012, 0.2, cap, x, y - r * sy - 0.16, z, 6);
}
function chair(g, T, x, z, ry, frame, seat) {
  const c = new THREE.Group();
  fbox(c, 0.42, 0.06, 0.42, seat, 0, 0.46, 0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) fbox(c, 0.05, 0.44, 0.05, frame, sx * 0.17, 0.22, sz * 0.17);
  for (const s of [-1, 1]) fbox(c, 0.05, 0.55, 0.05, frame, s * 0.17, 0.74, -0.18);
  for (const y of [0.68, 0.84, 0.99]) fbox(c, 0.38, 0.07, 0.035, frame, 0, y, -0.18);
  c.position.set(x, 0, z);
  c.rotation.y = ry;
  g.add(c);
  T.addBox(x, z, 0.23, 0.23);
}
function stool(g, T, x, z, seat, leg = mat.steel, h = 0.66) {
  cyl(g, 0.17, 0.2, 0.04, leg, x, 0.07, z);
  cyl(g, 0.035, 0.035, h - 0.08, leg, x, h / 2, z, 8);
  cyl(g, 0.19, 0.17, 0.1, seat, x, h, z, 16);
  T.addBox(x, z, 0.19, 0.19);
}
function roundTable(g, T, x, z, r, topM, leg, cloth) {
  cyl(g, r * 0.5, r * 0.6, 0.05, leg, x, 0.075, z);
  cyl(g, 0.06, 0.08, 0.64, leg, x, 0.4, z, 10);
  if (cloth) cyl(g, r + 0.02, r + 0.07, 0.24, cloth, x, 0.64, z, 24);
  cyl(g, r, r, 0.05, topM, x, 0.755, z, 24);
  T.addBox(x, z, r * 0.85, r * 0.85);
}
function squareTable(g, T, x, z, w, d, topM, leg) {
  fbox(g, w, 0.06, d, topM, x, 0.75, z);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) fbox(g, 0.07, 0.72, 0.07, leg, x + sx * (w / 2 - 0.08), 0.36, z + sz * (d / 2 - 0.08));
  T.addBox(x, z, w / 2, d / 2);
}
// A padded bench with a high back. ry 0: you sit facing +z
function booth(g, T, x, z, w, ry, cover, base) {
  const b = new THREE.Group();
  fbox(b, w, 0.3, 0.5, base, 0, 0.2, 0);
  fbox(b, w, 0.16, 0.54, cover, 0, 0.43, 0.01);
  fbox(b, w, 0.7, 0.14, cover, 0, 0.8, -0.22);
  fbox(b, w + 0.04, 0.06, 0.18, base, 0, 1.17, -0.22);
  for (let i = 1; i < 4; i++) fbox(b, 0.02, 0.62, 0.01, base, -w / 2 + i * w / 4, 0.8, -0.145);
  b.position.set(x, 0, z);
  b.rotation.y = ry;
  g.add(b);
  const turned = Math.abs(Math.sin(ry)) > 0.5;
  T.addBox(x, z, turned ? 0.28 : w / 2, turned ? w / 2 : 0.28);
}
function plate(g, x, y, z, r = 0.14, m = tone(0xf6f2e8)) { cyl(g, r, r * 0.7, 0.025, m, x, y + 0.012, z, 18); }
function plantPot(g, T, x, z, pot, leaf, h = 0.9) {
  cyl(g, 0.2, 0.14, 0.34, pot, x, 0.22, z);
  cyl(g, 0.03, 0.04, h * 0.5, mat.wood, x, 0.35 + h * 0.2, z, 6);
  for (const [dx, dy, dz, r] of [[0, 0.75, 0, 0.26], [0.14, 0.55, 0.08, 0.2], [-0.13, 0.58, -0.06, 0.2], [0.02, 0.5, -0.14, 0.18]])
    solid(g, new THREE.IcosahedronGeometry(r, 1), leaf, x + dx, 0.2 + dy * h, z + dz);
  T.addBox(x, z, 0.22, 0.22);
}
// The counter runs across the back of the room, with the kitchen shut off behind it:
// the cook stands at (1, -1.86)
function kitchenCounter(R, front, top, apron) {
  const { g, T, ix, iz } = R, x0 = -1.6, w = ix - x0;
  fbox(g, w, 0.92, 0.5, front, x0 + w / 2, 0.51, -1.2);
  fbox(g, w + 0.08, 0.07, 0.64, top, x0 + w / 2 - 0.04, 1.0, -1.2);
  fbox(g, 0.4, 0.92, 1.1, front, x0 + 0.2, 0.51, -2.0);
  fbox(g, 0.48, 0.07, 1.36, top, x0 + 0.2, 0.999, -2.18);
  if (apron) for (let i = 0; i < 6; i++) fbox(g, w / 6 - 0.12, 0.6, 0.03, apron, x0 + (i + 0.5) * w / 6, 0.52, -0.945);
  T.addBox(x0 + w / 2, -1.2, w / 2, 0.32);
  T.addBox(x0 + 0.2, -2.1, 0.24, iz - 2.1);
}
function backCounter(R, x0, x1, body, top) {
  const { g, T, iz } = R;
  fbox(g, x1 - x0, 0.86, 0.5, body, (x0 + x1) / 2, 0.48, -iz + 0.3);
  fbox(g, x1 - x0 + 0.04, 0.06, 0.54, top, (x0 + x1) / 2, 0.94, -iz + 0.32);
  T.addBox((x0 + x1) / 2, -iz + 0.3, (x1 - x0) / 2, 0.27);
}
const checks = (a, b, n = 2) => (c, w, h) => {
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(i * w / n, j * h / n, w / n, h / n); }
  c.strokeStyle = 'rgba(0,0,0,0.16)'; c.lineWidth = 3;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c.strokeRect(i * w / n, j * h / n, w / n, h / n);
};
const planks = (...cols) => (c, w, h) => {
  const n = 4;
  for (let i = 0; i < n; i++) {
    c.fillStyle = cols[i % cols.length]; c.fillRect(0, i * h / n, w, h / n);
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(0, i * h / n, w, 3); c.fillRect((i * 97) % w, i * h / n, 3, h / n);
    c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(20 + i * 30, i * h / n + 22, w * 0.5, 3); c.fillRect(70, i * h / n + 44, w * 0.35, 2);
  }
};
const chalkboard = (title, items, tint) => (c, w, h) => {
  c.fillStyle = '#26302b'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20);
  writeLines(c, [title], w / 2, h * 0.15, 0, `bold ${Math.round(h * 0.13)}px Georgia, serif`, tint);
  c.fillStyle = tint; c.fillRect(w * 0.25, h * 0.25, w * 0.5, 3);
  const gap = h * 0.68 / items.length, f = `${Math.round(Math.min(gap * 0.62, w * 0.075))}px Georgia, serif`;
  writeLines(c, items.map(i => i[0]), w * 0.09, h * 0.37, gap, f, '#f3efe2', 'left');
  writeLines(c, items.map(i => i[1]), w * 0.91, h * 0.37, gap, f, '#f3efe2', 'right');
};
const TABLES = [[-2.2, 0.25], [-2.2, 1.95], [2.2, 0.25], [2.2, 1.95]];

// ---------- Trattoria Roma ----------
{
  const red = tone(0xc23a2c), green = tone(0x3f7a4a), cream = tone(0xf7ecd2), wood = tone(0x7a4a2a), pale = tone(0xc79a62), brick = tone(0xb5654a);
  const R = fitRoom(36, 62, Math.PI, 7, 6, 3.1, { floor: checks('#c8694a', '#ecd9b8'), tile: 1.1, wall: tone(0xf3dcae), panel: green, rail: wood, ceiling: cream });
  const { g, T, ix, iz, h } = R;
  kitchenCounter(R, wood, cream, green);
  backCounter(R, -0.9, 3.3, wood, cream);
  // the wood oven: a brick dome in the corner with a fire in its mouth
  fbox(g, 1.5, 0.95, 1.5, tone(0x9a8a78), -2.55, 0.52, -2.05);
  fbox(g, 1.6, 0.08, 1.6, cream, -2.52, 1.02, -2.02);
  const dome = orb(g, 0.72, brick, -2.55, 1.05, -2.1, 1.05);
  dome.scale.z = 0.95;
  solid(g, new THREE.TorusGeometry(0.3, 0.09, 8, 16, Math.PI), tone(0x8a4030), -2.55, 1.08, -1.42);
  solid(g, new THREE.CircleGeometry(0.29, 16, 0, Math.PI), glowing(0xff7a20), -2.55, 1.07, -1.4);
  solid(g, new THREE.CircleGeometry(0.17, 12, 0, Math.PI), glowing(0xffd860), -2.55, 1.07, -1.395);
  cyl(g, 0.17, 0.2, 1.2, brick, -2.55, 2.4, -2.25);
  for (let i = 0; i < 5; i++) cyl(g, 0.06, 0.06, 0.5, i % 2 ? wood : pale, -2.95 + i * 0.2, 0.2, -1.24, 8).rotation.x = Math.PI / 2;
  T.addBox(-2.5, -2.05, 0.85, 0.85);
  // pizzas along the counter
  const crust = tone(0xd9a050), sauce = tone(0xd0482c), cheese = tone(0xf6dc80), basil = tone(0x3f8a3c);
  const pizza = (x, y, z, r) => {
    cyl(g, r + 0.04, r + 0.04, 0.02, pale, x, y + 0.01, z, 20);
    cyl(g, r, r, 0.03, crust, x, y + 0.035, z, 20);
    cyl(g, r * 0.86, r * 0.86, 0.01, sauce, x, y + 0.055, z, 20);
    for (let i = 0; i < 6; i++) cyl(g, r * 0.17, r * 0.17, 0.012, i % 2 ? basil : cheese, x + Math.cos(i * 1.05) * r * 0.55, y + 0.062, z + Math.sin(i * 1.05) * r * 0.55, 8);
  };
  pizza(-0.3, 1.035, -1.2, 0.22); pizza(0.4, 1.035, -1.2, 0.22); pizza(2.3, 1.035, -1.2, 0.24);
  // shelves of wine and tins either side of the window
  for (const x of [1.35, 2.6]) for (const y of [1.45, 1.95]) {
    fbox(g, 1.05, 0.05, 0.26, wood, x, y, -iz + 0.17);
    for (let i = 0; i < 6; i++) {
      const m = [tone(0x2f5a34), tone(0x6a1f2a), tone(0xc8a040)][(i + (x > 2 ? 1 : 0)) % 3];
      cyl(g, 0.04, 0.045, 0.2, m, x - 0.42 + i * 0.17, y + 0.125, -iz + 0.17, 8);
      cyl(g, 0.015, 0.02, 0.09, m, x - 0.42 + i * 0.17, y + 0.27, -iz + 0.17, 6);
    }
  }
  // garlic, salami and peppers hanging over the counter
  fbox(g, 3.6, 0.05, 0.05, wood, 1.4, 2.62, -1.2);
  for (let i = 0; i < 9; i++) {
    const x = -0.2 + i * 0.4;
    cyl(g, 0.008, 0.008, 0.16, pale, x, 2.53, -1.2, 4);
    if (i % 3 === 0) for (let k = 0; k < 4; k++) orb(g, 0.055, cream, x + (k % 2 ? 0.035 : -0.035), 2.44 - k * 0.07, -1.2);
    else if (i % 3 === 1) cyl(g, 0.055, 0.055, 0.34, tone(0x9a3c34), x, 2.28, -1.2, 10);
    else for (let k = 0; k < 3; k++) solid(g, new THREE.ConeGeometry(0.035, 0.16, 6), red, x + (k - 1) * 0.05, 2.38 - (k % 2) * 0.05, -1.2, Math.PI);
  }
  // check cloths, wicker bottles with candles
  const cloth = new THREE.MeshLambertMaterial({ map: paintCanvas(128, 128, checks('#cf4236', '#fff6e8', 8)) });
  TABLES.forEach(([x, z], i) => {
    roundTable(g, T, x, z, 0.46, cream, wood, red);
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), cloth);
    c.rotation.x = -Math.PI / 2; c.position.set(x, 0.783, z); c.receiveShadow = true; g.add(c);
    chair(g, T, x - 0.78, z, Math.PI / 2, wood, pale);
    chair(g, T, x + 0.78, z, -Math.PI / 2, wood, pale);
    orb(g, 0.07, tone(0xb98a4a), x, 0.84, z);
    cyl(g, 0.02, 0.03, 0.12, tone(0x2f5a34), x, 0.94, z, 8);
    cyl(g, 0.014, 0.014, 0.09, cream, x, 1.04, z, 6);
    solid(g, new THREE.ConeGeometry(0.014, 0.05, 6), glowing(0xffc040), x, 1.11, z);
    for (const s of [-1, 1]) plate(g, x + s * 0.27, 0.785, z, 0.12);
    if (i % 2) pizza(x + 0.24, 0.8, z, 0.1);
    pendant(g, x, z, h, 0.75, i % 2 ? green : red);
  });
  picture(g, 1.5, 0.95, ix - 0.07, 1.75, 1.1, -Math.PI / 2, wood, (c, w, hh) => {   // Vesuvius over the bay
    const s = c.createLinearGradient(0, 0, 0, hh * 0.6); s.addColorStop(0, '#f7b267'); s.addColorStop(1, '#ffe6b8');
    c.fillStyle = s; c.fillRect(0, 0, w, hh);
    c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(w * 0.76, hh * 0.3, 18, 0, 7); c.fill();
    c.fillStyle = '#7a6a94'; c.beginPath(); c.moveTo(w * 0.08, hh * 0.62); c.lineTo(w * 0.36, hh * 0.2); c.lineTo(w * 0.42, hh * 0.24); c.lineTo(w * 0.48, hh * 0.2); c.lineTo(w * 0.86, hh * 0.62); c.fill();
    c.fillStyle = '#3f86a8'; c.fillRect(0, hh * 0.6, w, hh * 0.4);
    c.fillStyle = 'rgba(255,240,200,0.6)'; for (let i = 0; i < 12; i++) c.fillRect((i * 67) % w, hh * (0.65 + (i % 6) * 0.05), 34, 3);
    c.fillStyle = '#f6f0e2'; c.beginPath(); c.moveTo(w * 0.3, hh * 0.78); c.lineTo(w * 0.3, hh * 0.5); c.lineTo(w * 0.4, hh * 0.78); c.fill();
    c.fillStyle = '#8a3a2a'; c.fillRect(w * 0.24, hh * 0.79, w * 0.18, 8);
  });
  picture(g, 1.1, 1.2, -ix + 0.07, 1.75, 1.1, Math.PI / 2, wood, chalkboard('Menù', [['Margherita', '6'], ['Diavola', '8'], ['Lasagne', '9'], ['Gnocchi', '8'], ['Tiramisù', '5']], '#ffd98a'));
  // green, white and red bunting across the room
  for (const z of [0.95, 2.5]) for (let i = 0; i < 15; i++) {
    const x = -3.1 + i * 0.443, f = new THREE.CircleGeometry(0.15, 3);
    const flag = new THREE.Mesh(f, [green, cream, red][i % 3]);
    flag.material = flag.material.clone(); flag.material.side = THREE.DoubleSide;
    flag.rotation.z = -Math.PI / 2; flag.position.set(x, 2.84 - Math.sin(i / 14 * Math.PI) * 0.12, z); g.add(flag);
  }
  plantPot(g, T, -3.0, 2.6 - 0.02, brick, tone(0x6f8f4a));
}

// ---------- Sakura Sushi ----------
{
  const dark = tone(0x3a2a22), wood = tone(0xc99a66), paper = tone(0xfbf3e0), red = tone(0xc8342c), pink = tone(0xf2a8bc), nori = tone(0x26332c), rice = tone(0xfffaf0), salmon = tone(0xf28a58);
  const R = fitRoom(60, 62, Math.PI, 7, 6, 3.1, { floor: planks('#a8784c', '#9c6c42', '#b08254', '#946640'), tile: 1.6, wall: tone(0xf1e6d0), panel: dark, rail: tone(0x5a3c28), ceiling: wood, light: 0xffdcb0 });
  const { g, T, ix, iz, h } = R;
  kitchenCounter(R, wood, dark);
  backCounter(R, -0.9, 3.3, dark, wood);
  // the belt: a raised track along the counter with a plate every hand's width
  fbox(g, 4.7, 0.07, 0.34, mat.steel, 0.85, 1.07, -1.2);
  fbox(g, 4.6, 0.01, 0.26, tone(0x2c2c30), 0.85, 1.11, -1.2);
  const plates = [0xd94848, 0x4878c8, 0x48a878, 0xe8c030, 0x9a6ac0].map(c => tone(c));
  for (let i = 0; i < 12; i++) {
    const x = -1.25 + i * 0.382, y = 1.115;
    plate(g, x, y, -1.2, 0.125, plates[i % 5]);
    if (i % 3 === 0) for (const s of [-1, 1]) { fbox(g, 0.06, 0.035, 0.11, rice, x + s * 0.045, y + 0.045, -1.2); fbox(g, 0.065, 0.02, 0.13, salmon, x + s * 0.045, y + 0.072, -1.2); }
    else if (i % 3 === 1) for (const [dx, dz] of [[-0.045, -0.03], [0.045, -0.03], [0, 0.045]]) { cyl(g, 0.036, 0.036, 0.045, nori, x + dx, y + 0.05, -1.2 + dz, 12); cyl(g, 0.029, 0.029, 0.048, rice, x + dx, y + 0.05, -1.2 + dz, 12); cyl(g, 0.012, 0.012, 0.051, i % 2 ? salmon : red, x + dx, y + 0.05, -1.2 + dz, 8); }
    else { solid(g, new THREE.ConeGeometry(0.06, 0.1, 3), rice, x, y + 0.075, -1.2); fbox(g, 0.05, 0.05, 0.012, nori, x, y + 0.055, -1.165); }
  }
  for (let i = 0; i < 6; i++) stool(g, T, -1.2 + i * 0.8, -0.55, red, dark, 0.7);
  // the split curtain over the kitchen
  fbox(g, 4.9, 0.06, 0.06, dark, 0.88, 2.72, -1.2);
  for (let i = 0; i < 6; i++) picture(g, 0.74, 0.5, -1.15 + i * 0.81, 2.44, -1.2, 0, null, (c, w, hh) => {
    c.fillStyle = '#274a78'; c.fillRect(0, 0, w, hh);
    c.fillStyle = '#f6efe0'; c.beginPath(); c.arc(w / 2, hh / 2, hh * 0.3, 0, 7); c.fill();
    c.fillStyle = i % 2 ? '#c8342c' : '#274a78'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(w / 2 + Math.sin(k * 1.257) * 13, hh / 2 - Math.cos(k * 1.257) * 13, 9, 0, 7); c.fill(); }
  });
  // paper screens down both sides
  const screen = (x, z, ry, n) => {
    const s = new THREE.Group();
    fbox(s, n * 0.8, 1.9, 0.02, glowing(0xf4e6c6), 0, 1.15, 0);
    for (let i = 0; i <= n * 2; i++) fbox(s, i % 2 ? 0.025 : 0.06, 1.96, 0.04, dark, -n * 0.4 + i * 0.4, 1.15, 0.01);
    for (const y of [0.2, 0.68, 1.16, 1.64, 2.12]) fbox(s, n * 0.8, 0.03, 0.036, dark, 0, y, 0.01);
    s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
  };
  screen(-ix + 0.09, 1.1, Math.PI / 2, 4);
  screen(ix - 0.09, 1.1, -Math.PI / 2, 4);
  // low tables on straw mats, with cushions
  const straw = tone(0xcdbf82), edge = tone(0x3c5a44);
  for (const s of [-1, 1]) {
    const x = s * 2.2, z = 1.45;
    fbox(g, 2.0, 0.05, 2.0, edge, x, 0.075, z);
    for (const k of [-1, 1]) fbox(g, 0.94, 0.03, 1.9, straw, x + k * 0.48, 0.09, z);
    fbox(g, 1.0, 0.07, 0.8, dark, x, 0.42, z);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) fbox(g, 0.09, 0.32, 0.09, dark, x + a * 0.4, 0.24, z + b * 0.3);
    T.addBox(x, z, 0.5, 0.4, 0, 1.0);
    for (const [a, b, m] of [[-0.75, 0, red], [0.75, 0, red], [0, -0.68, pink], [0, 0.68, pink]]) fbox(g, 0.42, 0.09, 0.42, m, x + a, 0.15, z + b);
    cyl(g, 0.09, 0.07, 0.11, tone(0x4a6a5a), x, 0.51, z); ring(g, 0.05, 0.012, dark, x, 0.6, z, 0);
    for (const k of [-1, 1]) {
      plate(g, x + k * 0.3, 0.455, z, 0.1, plates[k + 1]);
      cyl(g, 0.035, 0.028, 0.06, paper, x + k * 0.18, 0.49, z + 0.22, 10);
      for (const q of [0, 0.03]) fbox(g, 0.012, 0.012, 0.24, wood, x + k * (0.43 + q), 0.462, z);
    }
    lantern(g, x, 2.3, z, 0xffe2b0, 0.26, dark, 0.9);
  }
  // the rising sun, with blossom across it
  picture(g, 0.8, 1.1, -2.5, 1.8, -iz + 0.06, 0, dark, (c, w, hh) => {
    c.fillStyle = '#f7ecd6'; c.fillRect(0, 0, w, hh);
    c.fillStyle = '#d23a30'; c.beginPath(); c.arc(w * 0.55, hh * 0.38, w * 0.3, 0, 7); c.fill();
    c.strokeStyle = '#4a3226'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, hh * 0.85); c.quadraticCurveTo(w * 0.45, hh * 0.72, w * 0.9, hh * 0.3); c.stroke();
    c.lineWidth = 4; c.beginPath(); c.moveTo(w * 0.45, hh * 0.71); c.lineTo(w * 0.35, hh * 0.45); c.stroke();
    c.fillStyle = '#f2a0b8'; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(w * (0.2 + (i * 0.37) % 0.75), hh * (0.35 + (i * 0.23) % 0.48), 9, 0, 7); c.fill(); }
  });
  // a blossom tree in a pot, and the beckoning cat
  cyl(g, 0.26, 0.2, 0.36, tone(0x3a5a78), -2.6, 0.23, -2.1);
  cyl(g, 0.04, 0.07, 0.9, dark, -2.6, 0.8, -2.1, 7);
  for (const [dx, dy, dz, r] of [[0, 1.35, 0, 0.3], [0.28, 1.2, 0.1, 0.22], [-0.26, 1.25, -0.05, 0.24], [0.05, 1.12, 0.26, 0.2], [0.1, 1.56, -0.08, 0.2]])
    solid(g, new THREE.IcosahedronGeometry(r, 1), pink, -2.6 + dx, dy, -2.1 + dz);
  T.addBox(-2.6, -2.1, 0.35, 0.35);
  const cat = [2.7, 0.97, -iz + 0.3];
  orb(g, 0.13, paper, cat[0], cat[1] + 0.12, cat[2], 1.15); orb(g, 0.11, paper, cat[0], cat[1] + 0.33, cat[2]);
  for (const s of [-1, 1]) { solid(g, new THREE.ConeGeometry(0.035, 0.07, 4), red, cat[0] + s * 0.065, cat[1] + 0.45, cat[2]); orb(g, 0.014, mat.dark, cat[0] + s * 0.04, cat[1] + 0.35, cat[2] + 0.1); }
  cyl(g, 0.03, 0.035, 0.2, paper, cat[0] + 0.13, cat[1] + 0.32, cat[2] + 0.03, 8); orb(g, 0.035, tone(0xe8b830), cat[0], cat[1] + 0.2, cat[2] + 0.12);
  for (let i = 0; i < 5; i++) cyl(g, 0.045, 0.05, 0.22 + (i % 2) * 0.05, [paper, tone(0x3a5a78), red][i % 3], 1.0 + i * 0.25, 1.08, -iz + 0.28, 10);
}

// ---------- Golden Dragon ----------
{
  const red = tone(0xb8281f), deep = tone(0x7a1a18), gold = tone(0xe2ae3a), black = tone(0x2a1a16), jade = tone(0x3f9a78), bamboo = tone(0xd8b070), white = tone(0xf8f4ea);
  const R = fitRoom(36, 50, Math.PI / 2, 7, 6, 3.1, { floor: checks('#3a1c18', '#6a2a22'), tile: 1.3, wall: tone(0xcf4030), panel: black, rail: gold, ceiling: deep, light: 0xffd49a });
  const { g, T, ix, iz, h } = R;
  kitchenCounter(R, red, black, gold);
  backCounter(R, -0.9, 3.3, black, mat.steel);
  // a wok over the flame, and towers of steamers
  cyl(g, 0.26, 0.12, 0.13, tone(0x3a3a40), 0.2, 1.09, -iz + 0.32, 18);
  ring(g, 0.15, 0.03, glowing(0x4aa0ff), 0.2, 0.985, -iz + 0.32);
  for (let i = 0; i < 6; i++) orb(g, 0.045, [tone(0xe8902c), jade, red][i % 3], 0.2 + Math.cos(i) * 0.11, 1.16, -iz + 0.32 + Math.sin(i) * 0.1);
  const steamer = (x, y, z, n, r = 0.15) => {
    for (let i = 0; i < n; i++) { cyl(g, r, r, 0.075, bamboo, x, y + 0.04 + i * 0.085, z, 18); cyl(g, r + 0.008, r + 0.008, 0.014, tone(0x9a6a38), x, y + 0.075 + i * 0.085, z, 18); }
    cyl(g, r * 0.3, r, 0.05, tone(0xc79a58), x, y + n * 0.085 + 0.025, z, 18);
  };
  steamer(-0.9, 1.035, -1.2, 4); steamer(-0.5, 1.035, -1.2, 2); steamer(2.6, 1.035, -1.2, 3); steamer(2.95, 1.035, -1.2, 5);
  steamer(1.9, 0.97, -iz + 0.32, 3, 0.18); steamer(2.4, 0.97, -iz + 0.32, 4, 0.18);
  // dumplings under the counter lamp
  plate(g, 1.8, 1.035, -1.2, 0.2, white);
  for (let i = 0; i < 7; i++) orb(g, 0.045, tone(0xfbeccb), 1.8 + (i ? Math.cos(i * 1.05) * 0.11 : 0), 1.085, -1.2 + (i ? Math.sin(i * 1.05) * 0.11 : 0), 0.85);
  // pillars with gold collars, clear of the doorway
  for (const [x, z] of [[-1.15, -0.72], [ix - 0.2, -0.72]]) {
    cyl(g, 0.12, 0.12, h - 0.1, red, x, h / 2, z, 16);
    for (const y of [0.15, 0.3, h - 0.3, h - 0.15]) cyl(g, 0.16, 0.16, 0.07, gold, x, y, z, 16);
    T.addBox(x, z, 0.14, 0.14);
  }
  // two big round tables, each with a turning tray in the middle
  for (const s of [-1, 1]) {
    const x = s * 2.15, z = 1.25;
    const mat2 = new THREE.Mesh(new THREE.CircleGeometry(1.12, 28), tone(0x9a2a20)); mat2.rotation.x = -Math.PI / 2; mat2.position.set(x, 0.062, z); mat2.receiveShadow = true; g.add(mat2);
    ring(g, 1.12, 0.018, gold, x, 0.06, z);
    roundTable(g, T, x, z, 0.62, black, black, red);
    cyl(g, 0.3, 0.3, 0.03, gold, x, 0.815, z, 24);
    orb(g, 0.085, jade, x, 0.91, z, 0.85); cyl(g, 0.012, 0.02, 0.1, jade, x + 0.1, 0.92, z, 6).rotation.z = -0.9; orb(g, 0.02, gold, x, 0.99, z);
    steamer(x - 0.18, 0.83, z + 0.08, 1, 0.09); plate(g, x + 0.12, 0.83, z - 0.18, 0.08, white);
    for (const [a, b, r] of [[-0.87, 0, Math.PI / 2], [0.87, 0, -Math.PI / 2], [0, -0.87, 0], [0, 0.87, Math.PI]]) {
      chair(g, T, x + a, z + b, r, black, red);
      plate(g, x + a * 0.52, 0.785, z + b * 0.52, 0.09, white);
      cyl(g, 0.03, 0.022, 0.045, white, x + a * 0.5 + (b ? 0.16 : 0), 0.805, z + b * 0.5 + (a ? 0.16 : 0), 8);
    }
    lantern(g, x, 2.25, z, 0xf04a30, 0.27);
  }
  for (const x of [-2.9, -1.0, 1.0, 2.9]) lantern(g, x, 2.5, 2.35, 0xf04a30, 0.16);
  for (const x of [0.0, 1.9]) lantern(g, x, 2.42, -1.2, 0xf04a30, 0.17);
  // the dragon himself, the length of the left wall
  picture(g, 2.9, 1.15, -ix + 0.07, 1.85, 1.1, Math.PI / 2, gold, (c, w, hh) => {
    c.fillStyle = '#7a1512'; c.fillRect(0, 0, w, hh);
    c.strokeStyle = 'rgba(226,174,58,0.35)'; c.lineWidth = 3; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc((i * 83) % w, hh * (0.75 + (i % 3) * 0.12), 26, Math.PI, 0); c.stroke(); }
    const at = t => [w * (0.08 + t * 0.72), hh * (0.52 + Math.sin(t * 9.5) * 0.23)];
    for (let i = 0; i <= 130; i++) { const t = i / 130, [x, y] = at(t); c.fillStyle = '#b87a1c'; c.beginPath(); c.arc(x, y + 4, 6 + t * 20, 0, 7); c.fill(); }
    for (let i = 0; i <= 130; i++) { const t = i / 130, [x, y] = at(t); c.fillStyle = i % 6 < 3 ? '#f2c14a' : '#e0a030'; c.beginPath(); c.arc(x, y, 4 + t * 19, 0, 7); c.fill(); }
    c.fillStyle = '#d8402c'; for (let i = 4; i < 26; i++) { const t = i / 27, [x, y] = at(t), r = 6 + t * 20; c.beginPath(); c.moveTo(x - 8, y - r + 4); c.lineTo(x, y - r - 13); c.lineTo(x + 8, y - r + 4); c.fill(); }
    const [hx, hy] = at(1);
    c.fillStyle = '#f2c14a'; c.beginPath(); c.ellipse(hx + 34, hy - 6, 48, 30, 0.1, 0, 7); c.fill(); c.beginPath(); c.ellipse(hx + 74, hy + 6, 26, 17, 0.1, 0, 7); c.fill();
    c.strokeStyle = '#fff0c0'; c.lineWidth = 6; c.lineCap = 'round'; for (const k of [0, 1]) { c.beginPath(); c.moveTo(hx + 10 + k * 14, hy - 28); c.quadraticCurveTo(hx - 12 + k * 14, hy - 58, hx - 30 + k * 18, hy - 60); c.stroke(); }
    c.lineWidth = 3; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(hx + 90, hy + 6); c.quadraticCurveTo(hx + 124, hy + k * 34, hx + 104, hy + k * 52); c.stroke(); }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(hx + 44, hy - 14, 10, 0, 7); c.fill(); c.fillStyle = '#1a0a08'; c.beginPath(); c.arc(hx + 47, hy - 14, 5, 0, 7); c.fill();
    c.fillStyle = '#fff4c8'; c.beginPath(); c.arc(w * 0.955, hh * 0.24, 15, 0, 7); c.fill();
  });
  // fish tank against the right wall, glowing
  fbox(g, 0.42, 0.75, 1.5, black, ix - 0.27, 0.42, 1.25 + 1.0 - 0.02);
  R.tank = true;
  fbox(g, 0.36, 0.55, 1.4, glowing(0x4ab4cc), ix - 0.27, 1.08, 2.2);
  fbox(g, 0.44, 0.06, 1.52, gold, ix - 0.27, 1.38, 2.2);
  for (let i = 0; i < 6; i++) {
    const y = 0.92 + (i % 3) * 0.14, z = 1.65 + i * 0.21, o = i % 2 ? glowing(0xff7a28) : glowing(0xfff2e0);
    const f = orb(g, 0.05, o, ix - 0.465, y, z); f.scale.set(0.25, 0.7, 1.2);
    solid(g, new THREE.ConeGeometry(0.035, 0.06, 4), o, ix - 0.465, y, z - 0.075, Math.PI / 2).scale.x = 0.25;
  }
  T.addBox(ix - 0.27, 2.2, 0.23, 0.6);
  picture(g, 1.0, 1.0, ix - 0.07, 1.95, 0.4, -Math.PI / 2, gold, (c, w, hh) => {
    c.fillStyle = '#c62a20'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#f0c050'; c.lineWidth = 6; c.strokeRect(16, 16, w - 32, hh - 32);
    writeLines(c, ['福'], w / 2, hh / 2 + 6, 0, `bold ${Math.round(hh * 0.62)}px "Microsoft YaHei", "PingFang SC", serif`, '#f7cf60');
  });
  plantPot(g, T, -2.9, -1.4, jade, tone(0x4a9a50), 1.3);
  picture(g, 0.9, 1.1, -2.5, 1.75, -iz + 0.06, 0, gold, chalkboard('Dim Sum', [['Har gow', '5'], ['Siu mai', '5'], ['Char siu bao', '4'], ['Spring rolls', '4'], ['Egg tart', '3']], '#ffb060'));
}

// ---------- Taste of Delhi ----------
{
  const plum = tone(0x7a2a5a), teal = tone(0x1f7a7a), saffron = tone(0xf09a28), brass = tone(0xe0b048), wood = tone(0x6a3a22), clay = tone(0xb86a3c), cream = tone(0xfbe9c8), pink = tone(0xe0508a);
  const R = fitRoom(60, 50, -Math.PI / 2, 7, 6, 3.1, { floor: (c, w, h) => {
    c.fillStyle = '#e9d3a8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1f7a7a'; for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { c.beginPath(); c.arc(x, y, w * 0.33, 0, 7); c.fill(); }
    c.fillStyle = '#f0b050'; for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { c.beginPath(); c.arc(x, y, w * 0.2, 0, 7); c.fill(); }
    c.fillStyle = '#b8433a'; for (let i = 0; i < 8; i++) { c.save(); c.translate(w / 2, h / 2); c.rotate(i * Math.PI / 4); c.beginPath(); c.ellipse(0, -w * 0.17, w * 0.055, w * 0.13, 0, 0, 7); c.fill(); c.restore(); }
    c.fillStyle = '#f0b050'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.07, 0, 7); c.fill();
  }, tile: 1.2, wall: tone(0xf4b04a), panel: teal, rail: brass, ceiling: tone(0xf8dca0), light: 0xffd8a0 });
  const { g, T, ix, iz, h } = R;
  kitchenCounter(R, wood, brass, saffron);
  backCounter(R, -0.9, 3.3, wood, brass);
  // the tandoor in the corner, coals alight, naan on the lid
  fbox(g, 1.35, 0.6, 1.3, tone(0x9a6a48), -2.6, 0.35, -2.1);
  cyl(g, 0.36, 0.58, 0.7, clay, -2.6, 0.98, -2.1, 20);
  ring(g, 0.36, 0.07, tone(0xd08850), -2.6, 1.34, -2.1);
  cyl(g, 0.33, 0.33, 0.02, glowing(0xff7a20), -2.6, 1.31, -2.1, 18);
  for (let i = 0; i < 4; i++) cyl(g, 0.01, 0.01, 0.85, mat.steel, -2.72 + i * 0.08, 1.5, -2.1, 5).rotation.z = 0.2 - i * 0.12;
  T.addBox(-2.6, -2.1, 0.72, 0.7);
  // spices: heaped bowls on the counter, jars on the shelves
  const spice = [0xe08a1a, 0xc8321e, 0xe8c838, 0x7a9a3c, 0x8a4a22, 0xf0a040].map(c => tone(c));
  for (let i = 0; i < 6; i++) { cyl(g, 0.13, 0.08, 0.08, brass, -0.95 + i * 0.3, 1.075, -1.2, 16); solid(g, new THREE.ConeGeometry(0.115, 0.1, 14), spice[i], -0.95 + i * 0.3, 1.155, -1.2); }
  for (const x of [1.35, 2.6]) for (const y of [1.4, 1.85, 2.3]) {
    fbox(g, 1.1, 0.045, 0.24, wood, x, y, -iz + 0.17);
    for (let i = 0; i < 6; i++) { cyl(g, 0.065, 0.065, 0.17, spice[(i + Math.round(y * 5)) % 6], x - 0.43 + i * 0.172, y + 0.11, -iz + 0.17, 10); cyl(g, 0.045, 0.045, 0.04, brass, x - 0.43 + i * 0.172, y + 0.215, -iz + 0.17, 10); }
  }
  // curry in copper pans, and a stack of naan
  for (const [x, m] of [[1.7, spice[0]], [2.15, spice[1]], [2.6, spice[3]]]) { cyl(g, 0.17, 0.13, 0.12, tone(0xc87848), x, 1.095, -1.2, 18); cyl(g, 0.155, 0.155, 0.012, m, x, 1.15, -1.2, 18); }
  for (let i = 0; i < 4; i++) cyl(g, 0.13, 0.13, 0.022, tone(i % 2 ? 0xf0d090 : 0xe2b468), 3.02 + (i % 2) * 0.02, 1.05 + i * 0.024, -1.2, 14);
  // drapes gathered under the ceiling, saffron and pink by turns
  for (let k = 0; k < 6; k++) for (let i = 0; i < 9; i++) {
    const t0 = i / 9, t1 = (i + 1) / 9, y = t => h - 0.16 - Math.sin(t * Math.PI) * 0.3, x = t => -3.2 + t * 6.4;
    const len = Math.hypot(x(t1) - x(t0), y(t1) - y(t0));
    const s = fbox(g, len + 0.03, 0.02, 0.5, [saffron, pink, plum].map(flat)[k % 3], (x(t0) + x(t1)) / 2, (y(t0) + y(t1)) / 2, -0.55 + k * 0.62);
    s.rotation.z = Math.atan2(y(t1) - y(t0), x(t1) - x(t0));
  }
  // scalloped arches down the sides, each with a painted scene
  const scene2 = kind => (c, w, hh) => {
    c.clearRect(0, 0, w, hh);
    const arch = (m, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(m, hh - m); c.lineTo(m, hh * 0.38); c.bezierCurveTo(m, hh * 0.16, w * 0.4, hh * 0.18, w / 2, m); c.bezierCurveTo(w * 0.6, hh * 0.18, w - m, hh * 0.16, w - m, hh * 0.38); c.lineTo(w - m, hh - m); c.fill(); };
    arch(2, '#e0b048'); arch(14, '#7a2a5a');
    c.save(); arch(24, kind ? '#f7a860' : '#2a5a8a'); c.clip();
    if (kind) {                               // a palace at sunset
      c.fillStyle = '#ffe0a0'; c.beginPath(); c.arc(w / 2, hh * 0.45, w * 0.25, 0, 7); c.fill();
      c.fillStyle = '#fff6e6'; c.fillRect(w * 0.27, hh * 0.62, w * 0.46, hh * 0.2);
      c.beginPath(); c.ellipse(w / 2, hh * 0.58, w * 0.14, hh * 0.1, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(w / 2 - 8, hh * 0.5); c.lineTo(w / 2, hh * 0.42); c.lineTo(w / 2 + 8, hh * 0.5); c.fill();
      for (const x of [0.2, 0.8]) { c.fillRect(w * x - 5, hh * 0.5, 10, hh * 0.32); c.beginPath(); c.arc(w * x, hh * 0.5, 9, 0, 7); c.fill(); }
      c.fillStyle = '#c87a50'; c.beginPath(); c.ellipse(w / 2, hh * 0.82, w * 0.07, hh * 0.13, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#3a8a7a'; c.fillRect(0, hh * 0.82, w, hh);
    } else {                                  // an elephant in her best
      c.fillStyle = '#f4d060'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc((i * 47) % w, hh * (0.22 + (i % 3) * 0.07), 3, 0, 7); c.fill(); }
      c.fillStyle = '#3a8a4a'; c.fillRect(0, hh * 0.84, w, hh);
      c.fillStyle = '#9aa4b0'; c.beginPath(); c.ellipse(w * 0.54, hh * 0.62, w * 0.24, hh * 0.13, 0, 0, 7); c.fill(); c.beginPath(); c.arc(w * 0.32, hh * 0.54, w * 0.13, 0, 7); c.fill();
      for (const x of [0.38, 0.48, 0.6, 0.7]) c.fillRect(w * x - 8, hh * 0.66, 17, hh * 0.19);
      c.strokeStyle = '#9aa4b0'; c.lineWidth = 13; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.23, hh * 0.57); c.quadraticCurveTo(w * 0.15, hh * 0.72, w * 0.21, hh * 0.78); c.stroke();
      c.fillStyle = '#7c8894'; c.beginPath(); c.ellipse(w * 0.38, hh * 0.54, w * 0.07, hh * 0.08, 0, 0, 7); c.fill();
      c.fillStyle = '#d8386a'; c.fillRect(w * 0.43, hh * 0.5, w * 0.22, hh * 0.14); c.fillStyle = '#f4c040'; c.fillRect(w * 0.43, hh * 0.62, w * 0.22, 6);
      c.fillStyle = '#1a1a20'; c.beginPath(); c.arc(w * 0.28, hh * 0.52, 4, 0, 7); c.fill();
    }
    c.restore();
  };
  for (const s of [-1, 1]) for (const [i, z] of [[0, 0.2], [1, 1.8]])
    picture(g, 1.15, 1.45, s * (ix - 0.075), 1.85, z, -s * Math.PI / 2, null, scene2((i + (s > 0 ? 1 : 0)) % 2));
  TABLES.forEach(([x, z], i) => {
    const s = Math.sign(x);
    squareTable(g, T, x - s * 0.05, z, 0.8, 0.9, wood, brass);
    fbox(g, 0.34, 0.012, 1.02, i % 2 ? pink : plum, x - s * 0.05, 0.787, z);
    booth(g, T, s * (ix - 0.35), z, 1.2, -s * Math.PI / 2, i % 2 ? plum : teal, wood);
    for (const [k, m] of [[-0.35, saffron], [0.35, pink]]) fbox(g, 0.12, 0.3, 0.32, m, s * (ix - 0.46), 0.7, z + k, 0).rotation.z = s * -0.2;
    chair(g, T, x - s * 0.78, z, s * Math.PI / 2, wood, saffron);
    for (const k of [-1, 1]) { cyl(g, 0.16, 0.16, 0.015, brass, x - s * 0.05 + k * 0.22, 0.8, z, 18); for (const [a, b, m] of [[0.06, 0.05, 0], [-0.06, 0.05, 1], [0, -0.07, 3]]) { cyl(g, 0.045, 0.035, 0.035, tone(0xf0c868), x - s * 0.05 + k * 0.22 + a, 0.825, z + b, 10); cyl(g, 0.038, 0.038, 0.008, spice[m], x - s * 0.05 + k * 0.22 + a, 0.842, z + b, 10); } }
    // a pierced brass lamp
    cyl(g, 0.01, 0.01, 0.5, brass, x, h - 0.5, z, 5); orb(g, 0.15, brass, x, 2.24, z, 1.15); orb(g, 0.1, glowing(0xffc860), x, 2.1, z, 0.7);
    for (let q = 0; q < 6; q++) orb(g, 0.028, glowing(0xffe090), x + Math.cos(q * 1.05) * 0.14, 2.25, z + Math.sin(q * 1.05) * 0.14);
  });
}

// ---------- Ranch House Burgers ----------
{
  const red = tone(0xd0302c), white = tone(0xfaf6ee), black = tone(0x26262a), chrome = tone(0xc4ccd4), mint = tone(0x8ad0c0), bun = tone(0xd9963c), patty = tone(0x6a3a22), leaf = tone(0x5aa83c), cheese = tone(0xf6c030), tomato = tone(0xd84030);
  const R = fitRoom(36, 38, 0, 7, 6, 3.1, { floor: checks('#1f1f24', '#f4f0e6'), tile: 0.9, wall: tone(0xf4e8d0), panel: red, rail: chrome, ceiling: white, light: 0xfff0d8 });
  const { g, T, ix, iz, h } = R;
  kitchenCounter(R, red, white, null);
  for (const y of [0.28, 0.5, 0.72]) fbox(g, 4.9, 0.05, 0.03, chrome, 0.88, y, -0.94);
  backCounter(R, -0.9, 3.3, chrome, tone(0x9aa4ae));
  // the flat-top: patties sizzling, extractor over
  fbox(g, 1.6, 0.05, 0.42, black, 1.0, 0.99, -iz + 0.32);
  for (let i = 0; i < 8; i++) { cyl(g, 0.085, 0.085, 0.035, patty, 0.4 + (i % 4) * 0.4, 1.03, -iz + 0.22 + (i > 3 ? 0.2 : 0), 14); if (i % 3 === 0) fbox(g, 0.14, 0.01, 0.14, cheese, 0.4 + (i % 4) * 0.4, 1.053, -iz + 0.22 + (i > 3 ? 0.2 : 0), 0.6); }
  fbox(g, 1.8, 0.16, 0.6, chrome, 1.0, 2.1, -iz + 0.36); fbox(g, 0.7, 0.85, 0.4, chrome, 1.0, 2.6, -iz + 0.26);
  fbox(g, 1.7, 0.02, 0.5, glowing(0xfff0c8), 1.0, 2.01, -iz + 0.36);
  // burgers and shakes lined up to go out
  const burger = (x, y, z, k = 1) => {
    cyl(g, 0.09 * k, 0.085 * k, 0.04 * k, bun, x, y + 0.02 * k, z, 14); cyl(g, 0.1 * k, 0.1 * k, 0.015 * k, leaf, x, y + 0.048 * k, z, 9); cyl(g, 0.093 * k, 0.093 * k, 0.035 * k, patty, x, y + 0.072 * k, z, 14);
    fbox(g, 0.16 * k, 0.012 * k, 0.16 * k, cheese, x, y + 0.095 * k, z, 0.5); cyl(g, 0.085 * k, 0.085 * k, 0.014 * k, tomato, x, y + 0.108 * k, z, 14); orb(g, 0.092 * k, bun, x, y + 0.118 * k, z, 0.62);
  };
  const shake = (x, y, z, m) => { cyl(g, 0.055, 0.035, 0.18, m, x, y + 0.09, z, 12); orb(g, 0.055, white, x, y + 0.19, z, 0.8); orb(g, 0.02, red, x, y + 0.245, z); cyl(g, 0.007, 0.007, 0.16, red, x + 0.025, y + 0.25, z, 5).rotation.z = -0.2; };
  for (const x of [-0.6, 2.0, 2.5]) { fbox(g, 0.42, 0.02, 0.3, red, x, 1.045, -1.2); burger(x - 0.08, 1.055, -1.2); for (let i = 0; i < 6; i++) fbox(g, 0.018, 0.12, 0.018, cheese, x + 0.12 + (i % 3) * 0.024, 1.12, -1.22 + (i > 2 ? 0.03 : 0)); fbox(g, 0.09, 0.08, 0.07, red, x + 0.144, 1.09, -1.205); }
  shake(-0.15, 1.035, -1.2, tone(0xf4a0b4)); shake(0.05, 1.035, -1.12, tone(0x8a5a3a)); shake(3.0, 1.035, -1.2, tone(0xfbeab8));
  for (let i = 0; i < 5; i++) stool(g, T, -1.0 + i * 0.95, -0.55, red, chrome, 0.68);
  // the menu in lights over the kitchen
  const menuBox = (x, t, items) => { fbox(g, 1.62, 0.62, 0.08, chrome, x, 2.6, -1.2); picture(g, 1.52, 0.52, x, 2.6, -1.165, 0, null, (c, w, hh) => { c.fillStyle = '#fff4d8'; c.fillRect(0, 0, w, hh); c.fillStyle = '#d0302c'; c.fillRect(0, 0, w, hh * 0.27); writeLines(c, [t], w / 2, hh * 0.15, 0, `bold ${Math.round(hh * 0.2)}px Arial`, '#fff'); writeLines(c, items, w / 2, hh * 0.43, hh * 0.22, `bold ${Math.round(hh * 0.16)}px Arial`, '#3a2a20'); }); };
  menuBox(-0.75, 'BURGERS', ['Ranch House  7', 'Double Cheese  9', 'Smoky Bacon  8']); menuBox(0.9, 'SIDES', ['Fries  3', 'Onion rings  4', 'Slaw  2']); menuBox(2.55, 'SHAKES', ['Strawberry  4', 'Chocolate  4', 'Vanilla  4']);
  // red booths face to face down each side
  for (const s of [-1, 1]) {
    const x = s * 2.35;
    for (const [z, r] of [[0.32, 0], [2.42, Math.PI]]) booth(g, T, x, z, 1.7, r, red, white);
    fbox(g, 1.55, 0.06, 0.8, white, x, 0.76, 1.37); fbox(g, 1.59, 0.045, 0.84, chrome, x, 0.75, 1.37);
    cyl(g, 0.06, 0.06, 0.7, chrome, x, 0.4, 1.37, 10); cyl(g, 0.28, 0.32, 0.04, chrome, x, 0.07, 1.37, 18);
    T.addBox(x, 1.37, 0.78, 0.42);
    cyl(g, 0.03, 0.035, 0.15, red, x + s * 0.62, 0.865, 1.32, 10); solid(g, new THREE.ConeGeometry(0.02, 0.05, 8), red, x + s * 0.62, 0.965, 1.32);
    cyl(g, 0.03, 0.035, 0.15, cheese, x + s * 0.62, 0.865, 1.42, 10); solid(g, new THREE.ConeGeometry(0.02, 0.05, 8), cheese, x + s * 0.62, 0.965, 1.42);
    for (const [a, b] of [[-0.3, -0.2], [0.25, 0.2]]) { plate(g, x + a, 0.79, 1.37 + b, 0.15, mint); burger(x + a, 0.815, 1.37 + b); }
    shake(x - 0.1, 0.79, 1.55, tone(0xf4a0b4));
    pendant(g, x, 1.37, h, 0.75, red, 0xfff0c0, 0.24);
  }
  // the jukebox in the corner by the kitchen
  fbox(g, 0.95, 1.05, 0.5, tone(0x8a3a24), -2.55, 0.58, -2.45);
  solid(g, new THREE.CylinderGeometry(0.475, 0.475, 0.5, 24, 1, false, -Math.PI / 2, Math.PI), tone(0x8a3a24), -2.55, 1.1, -2.45, Math.PI / 2, 0, 0).rotation.set(-Math.PI / 2, 0, 0);
  for (const [r, m] of [[0.43, 0xff5a8a], [0.36, 0xffc040], [0.29, 0x50d0e0]]) solid(g, new THREE.TorusGeometry(r, 0.026, 6, 24, Math.PI), glowing(m), -2.55, 1.1, -2.19);
  for (const s of [-1, 1]) for (const [r, m] of [[0.43, 0xff5a8a], [0.36, 0xffc040]]) fbox(g, 0.05, 0.9, 0.03, glowing(m), -2.55 + s * r, 0.65, -2.19);
  fbox(g, 0.56, 0.24, 0.03, glowing(0xfff2c8), -2.55, 1.14, -2.19); fbox(g, 0.56, 0.42, 0.03, chrome, -2.55, 0.55, -2.19);
  for (let i = 0; i < 5; i++) fbox(g, 0.03, 0.38, 0.02, black, -2.75 + i * 0.1, 0.55, -2.17);
  T.addBox(-2.55, -2.45, 0.5, 0.28);
  // neon, records and a road sign
  picture(g, 1.7, 0.85, -ix + 0.07, 2.05, 1.37, Math.PI / 2, black, (c, w, hh) => {
    c.fillStyle = '#17171c'; c.fillRect(0, 0, w, hh); c.lineCap = 'round';
    for (const [lw, a] of [[16, 0.2], [9, 0.45], [4, 1]]) { c.lineWidth = lw; c.strokeStyle = `rgba(80,220,235,${a})`; c.strokeRect(18, 18, w - 36, hh - 36); }
    c.shadowColor = '#ff4a7a'; c.shadowBlur = 22; writeLines(c, ['EAT'], w * 0.33, hh * 0.52, 0, `bold ${Math.round(hh * 0.5)}px Arial`, '#ff8aa8');
    c.shadowColor = '#ffb030'; c.fillStyle = '#ffd070'; c.beginPath(); c.arc(w * 0.75, hh * 0.46, 42, Math.PI, 0); c.fill(); c.fillRect(w * 0.75 - 42, hh * 0.6, 84, 15); c.fillStyle = '#ff7050'; c.fillRect(w * 0.75 - 46, hh * 0.5, 92, 11);
  });
  for (const [z, y, c] of [[0.6, 1.95, 0xd0302c], [1.37, 2.25, 0xf6c030], [2.14, 1.95, 0x50b0a0]]) {
    solid(g, new THREE.CylinderGeometry(0.27, 0.27, 0.02, 28), black, ix - 0.06, y, z, 0, 0, Math.PI / 2); solid(g, new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20), tone(c), ix - 0.065, y, z, 0, 0, Math.PI / 2);
  }
}

// ---------- The Catch ----------
{
  const navy = tone(0x24507a), blue = tone(0x4a90bc), white = tone(0xf8f6ee), rope = tone(0xd0b078), wood = tone(0xa87848), red = tone(0xd8402c), gold = tone(0xf0bc48), steel = tone(0xb4bec6), sand = tone(0xe8d4a4);
  const R = fitRoom(60, 38, 0, 7, 6, 3.1, { floor: planks('#c8ab80', '#bc9f74', '#d2b68c', '#b4966c'), tile: 1.6, wall: tone(0xd8ecf2), panel: white, rail: navy, ceiling: white, light: 0xfff2dc });
  const { g, T, ix, iz, h } = R;
  for (let i = 0; i < 24; i++) for (const s of [-1, 1]) fbox(g, 0.012, 0.76, 0.02, blue, s * (ix - 0.045), 0.56, -iz + 0.25 + i * 0.24, 0);   // tongue and groove
  kitchenCounter(R, navy, wood);
  // the front of the counter is the side of a boat
  fbox(g, 4.95, 0.16, 0.05, white, 0.87, 0.85, -0.94); fbox(g, 4.95, 0.1, 0.05, red, 0.87, 0.2, -0.94);
  picture(g, 2.0, 0.34, 0.9, 0.53, -0.94, 0, null, (c, w, hh) => { c.clearRect(0, 0, w, hh); writeLines(c, ['THE CATCH'], w / 2, hh / 2 + 3, 0, `bold ${Math.round(hh * 0.8)}px Georgia, serif`, '#f8f0d8'); });
  for (const x of [-0.6, 2.4]) { ring(g, 0.2, 0.05, white, x, 0.53, -0.92, 0); for (let i = 0; i < 4; i++) fbox(g, 0.11, 0.115, 0.115, red, x + Math.cos(i * Math.PI / 2) * 0.2, 0.53 + Math.sin(i * Math.PI / 2) * 0.2, -0.92); }
  // the fish range: two fryers, a heated cabinet of battered fish and chips
  backCounter(R, -0.9, 3.3, steel, tone(0xd4dce2));
  for (const x of [0.4, 1.15]) {
    fbox(g, 0.58, 0.03, 0.36, tone(0xd89a30), x, 0.985, -iz + 0.32);
    fbox(g, 0.4, 0.12, 0.26, tone(0x8a949c), x, 1.05, -iz + 0.32); fbox(g, 0.03, 0.03, 0.4, mat.dark, x, 1.12, -iz + 0.62);
    for (let i = 0; i < 10; i++) fbox(g, 0.03, 0.03, 0.16, gold, x - 0.15 + (i % 5) * 0.075, 1.12 + (i > 4 ? 0.025 : 0), -iz + 0.32, i * 0.7);
  }
  fbox(g, 1.5, 0.04, 0.42, steel, 2.4, 1.5, -iz + 0.32); for (const x of [1.67, 3.13]) fbox(g, 0.03, 0.55, 0.42, steel, x, 1.24, -iz + 0.32); fbox(g, 1.4, 0.02, 0.04, glowing(0xffb050), 2.4, 1.47, -iz + 0.4);
  const fried = (x, y, z, ry) => { const f = orb(g, 0.1, gold, x, y, z, 0.4); f.scale.set(1.7, 0.4, 0.7); f.rotation.y = ry; solid(g, new THREE.ConeGeometry(0.06, 0.1, 4), gold, x - Math.cos(ry) * 0.18, y, z + Math.sin(ry) * 0.18, 0, ry, -Math.PI / 2).scale.z = 0.4; };
  for (let i = 0; i < 4; i++) fried(1.95 + i * 0.32, 1.02, -iz + 0.34, 0.9);
  // paper cones ready on the counter, with vinegar and salt
  for (const x of [-1.1, -0.75, 1.9]) { solid(g, new THREE.ConeGeometry(0.1, 0.24, 12, 1, true), white, x, 1.16, -1.2, Math.PI); for (let i = 0; i < 7; i++) fbox(g, 0.022, 0.16, 0.022, gold, x + Math.cos(i) * 0.045, 1.29 + (i % 3) * 0.02, -1.2 + Math.sin(i) * 0.045, i).rotation.z = (i % 3 - 1) * 0.2; }
  cyl(g, 0.035, 0.045, 0.17, tone(0x7a4422), 0.1, 1.12, -1.12, 10); cyl(g, 0.035, 0.04, 0.12, white, 0.24, 1.095, -1.12, 10); cyl(g, 0.036, 0.036, 0.03, steel, 0.24, 1.17, -1.12, 10);
  // picnic tables, the seats joined on
  for (const s of [-1, 1]) {
    const x = s * 2.2, z = 1.2;
    for (let i = 0; i < 4; i++) fbox(g, 0.2, 0.05, 2.0, i % 2 ? white : blue, x - 0.33 + i * 0.22, 0.76, z);
    for (const k of [-1, 1]) { fbox(g, 0.28, 0.05, 2.0, wood, x + k * 0.72, 0.46, z); for (const e of [-0.75, 0.75]) { const l = fbox(g, 0.07, 0.8, 0.07, wood, x + k * 0.38, 0.4, z + e); l.rotation.z = k * 0.42; } }
    for (const e of [-0.75, 0.75]) fbox(g, 1.6, 0.07, 0.06, wood, x, 0.4, z + e);
    T.addBox(x, z, 0.86, 1.0);
    for (const [a, b] of [[-0.18, -0.5], [0.18, 0.45]]) { fbox(g, 0.34, 0.012, 0.26, tone(0xe6e2d4), x + a, 0.792, z + b, 0.3); fried(x + a, 0.83, z + b, 0.4); for (let i = 0; i < 6; i++) fbox(g, 0.09, 0.02, 0.02, gold, x + a + 0.05 + (i % 3) * 0.02, 0.81 + (i > 2 ? 0.02 : 0), z + b + 0.07, i * 0.8); }
    cyl(g, 0.05, 0.05, 0.1, steel, x, 0.84, z, 12); for (let i = 0; i < 4; i++) fbox(g, 0.012, 0.14, 0.02, wood, x - 0.02 + (i % 2) * 0.04, 0.93, z - 0.02 + (i > 1 ? 0.04 : 0));
    // a ship's lantern over each
    cyl(g, 0.012, 0.012, 0.6, mat.dark, x, h - 0.3, z, 5); cyl(g, 0.06, 0.13, 0.08, navy, x, 2.48, z, 12); cyl(g, 0.09, 0.09, 0.18, glowing(0xffe4a0), x, 2.35, z, 12); cyl(g, 0.13, 0.13, 0.04, navy, x, 2.24, z, 12);
  }
  // ship's wheel on the left wall
  const wx = -ix + 0.1;
  ring(g, 0.4, 0.045, wood, wx, 1.95, 1.9, 0, Math.PI / 2); ring(g, 0.13, 0.05, wood, wx, 1.95, 1.9, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) fbox(g, 0.045, 1.1, 0.045, wood, wx, 1.95, 1.9).rotation.x = i * Math.PI / 4;
  orb(g, 0.06, gold, wx + 0.05, 1.95, 1.9);
  // a net hung on the right wall with the day's finds caught in it
  picture(g, 2.5, 1.25, ix - 0.07, 1.85, 1.2, -Math.PI / 2, null, (c, w, hh) => {
    c.clearRect(0, 0, w, hh); c.strokeStyle = '#b8965c'; c.lineWidth = 3;
    const dip = x => hh * (0.62 + 0.32 * Math.sin(x / w * Math.PI));
    for (let i = -8; i < 26; i++) for (const s of [-1, 1]) { c.beginPath(); let on = false; for (let k = 0; k <= 40; k++) { const y = 8 + k * hh / 40, x = i * 34 + s * (y - 8) + (s < 0 ? hh : 0); if (x < 4 || x > w - 4 || y > dip(x)) { on = false; continue; } if (on) c.lineTo(x, y); else { c.moveTo(x, y); on = true; } } c.stroke(); }
    c.lineWidth = 8; c.beginPath(); c.moveTo(0, 6); c.lineTo(w, 6); c.stroke();
    const fish = (x, y, col, k) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, 40 * k, 19 * k, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 34 * k, y); c.lineTo(x + 62 * k, y - 18 * k); c.lineTo(x + 62 * k, y + 18 * k); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 22 * k, y - 4, 6 * k, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(x - 23 * k, y - 4, 3 * k, 0, 7); c.fill(); };
    fish(w * 0.28, hh * 0.38, '#e8703c', 1.1); fish(w * 0.66, hh * 0.55, '#3c88b8', 1.3);
    c.fillStyle = '#f0b040'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 27, a = i * Math.PI / 5; c.lineTo(w * 0.46 + Math.sin(a) * r, hh * 0.3 - Math.cos(a) * r); } c.fill();
    for (const x of [0.12, 0.5, 0.88]) { c.fillStyle = '#d8402c'; c.beginPath(); c.arc(w * x, 14, 13, 0, 7); c.fill(); }
  });
  // portholes on the left, looking out at the sea
  for (const z of [0.1, 0.95]) { picture(g, 0.6, 0.6, -ix + 0.05, 1.8, z, Math.PI / 2, null, (c, w, hh) => { c.clearRect(0, 0, w, hh); c.save(); c.beginPath(); c.arc(w / 2, hh / 2, w * 0.47, 0, 7); c.clip(); c.fillStyle = '#a8dcf0'; c.fillRect(0, 0, w, hh); c.fillStyle = '#2f7aa8'; c.fillRect(0, hh * 0.55, w, hh); c.strokeStyle = '#dff4fa'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w * (0.25 + i * 0.25), hh * (0.68 + (i % 2) * 0.12), 11, Math.PI, 0); c.stroke(); } c.restore(); }); ring(g, 0.3, 0.04, gold, -ix + 0.08, 1.8, z, 0, Math.PI / 2); }
  picture(g, 0.95, 1.15, -2.45, 1.75, -iz + 0.06, 0, navy, chalkboard("Today's Catch", [['Cod & chips', '8'], ['Haddock', '8'], ['Scampi', '7'], ['Mushy peas', '2'], ['Pickled egg', '1']], '#8ad8f0'));
  // barrels and a lobster pot in the corner
  for (const [x, z] of [[-2.9, -2.35], [-2.2, -2.4]]) { cyl(g, 0.26, 0.26, 0.75, wood, x, 0.42, z, 14); for (const y of [0.2, 0.42, 0.64]) cyl(g, 0.275, 0.275, 0.04, tone(0x50585e), x, y, z, 14); T.addBox(x, z, 0.28, 0.28); }
  for (let i = 0; i < 6; i++) { const f = orb(g, 0.1, i % 2 ? steel : blue, -2.9 + Math.cos(i) * 0.12, 0.84, -2.35 + Math.sin(i) * 0.12, 0.5); f.scale.x = 1.4; f.rotation.y = i; }
  for (let i = 0; i < 3; i++) ring(g, 0.2 - i * 0.02, 0.025, rope, -2.2, 0.82 + i * 0.045, -2.4);
  // signal flags on a line
  for (let i = 0; i < 13; i++) { const x = -3 + i * 0.5; fbox(g, 0.26, 0.2, 0.012, [red, white, navy, gold, blue][i % 5], x, 2.78 - Math.sin(i / 12 * Math.PI) * 0.14, 2.4); fbox(g, 0.12, 0.08, 0.02, [white, red, gold, navy, white][i % 5], x, 2.78 - Math.sin(i / 12 * Math.PI) * 0.14, 2.4); }
}
