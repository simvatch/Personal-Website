// buildings.js — Furniture, signs, and every enterable house
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ---------- Furniture helpers (local coords within a house group) ----------
function fbox(parent, w, h, d, material, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

function makeTable(g, T, lx, lz, yOff = 0, obMin = 0, obMax = 1e9, w = 1.3, d = 0.9) {
  fbox(g, w, 0.08, d, mat.woodL, lx, yOff + 0.74, lz);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    fbox(g, 0.09, 0.7, 0.09, mat.wood, lx + sx * (w / 2 - 0.1), yOff + 0.35, lz + sz * (d / 2 - 0.1));
  T.addBox(lx, lz, w / 2, d / 2, obMin, obMax);
}

function makeChair(g, T, lx, lz, ry, yOff = 0, obMin = 0, obMax = 1e9) {
  const c = new THREE.Group();
  fbox(c, 0.44, 0.07, 0.44, mat.woodL, 0, 0.44, 0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    fbox(c, 0.07, 0.42, 0.07, mat.wood, sx * 0.17, 0.21, sz * 0.17);
  fbox(c, 0.44, 0.55, 0.07, mat.woodL, 0, 0.73, -0.19);
  c.position.set(lx, yOff, lz);
  c.rotation.y = ry;
  g.add(c);
  T.addBox(lx, lz, 0.25, 0.25, obMin, obMax);
}

function makeSofa(g, T, lx, lz, ry, yOff = 0, obMin = 0, obMax = 1e9) {
  const s = new THREE.Group();
  fbox(s, 1.9, 0.45, 0.8, mat.cushion, 0, 0.28, 0);
  fbox(s, 1.9, 0.6, 0.2, mat.cushion, 0, 0.75, -0.3);
  fbox(s, 0.2, 0.62, 0.8, mat.cushion, -0.85, 0.42, 0);
  fbox(s, 0.2, 0.62, 0.8, mat.cushion, 0.85, 0.42, 0);
  s.position.set(lx, yOff, lz);
  s.rotation.y = ry;
  g.add(s);
  const along = Math.abs(Math.sin(ry)) > 0.5;
  T.addBox(lx, lz, along ? 0.45 : 1.0, along ? 1.0 : 0.45, obMin, obMax);
}

function makeShelf(g, T, lx, lz, ry, yOff = 0, obMin = 0, obMax = 1e9) {
  const s = new THREE.Group();
  fbox(s, 1.2, 1.8, 0.32, mat.wood, 0, 0.9, 0);
  for (const sy of [0.5, 0.95, 1.4]) fbox(s, 1.1, 0.05, 0.3, mat.woodL, 0, sy, 0.01);
  // books
  const cols = [0xa84848, 0x4878a8, 0x58a858, 0xc8a838];
  for (let i = 0; i < 8; i++) {
    const bm = new THREE.MeshLambertMaterial({ color: cols[i % 4] });
    fbox(s, 0.09, 0.3, 0.2, bm, -0.45 + (i % 4) * 0.13 + (i > 3 ? 0.35 : 0), (i > 3 ? 1.0 : 0.55) + 0.16, 0.02);
  }
  s.position.set(lx, yOff, lz);
  s.rotation.y = ry;
  g.add(s);
  const along = Math.abs(Math.sin(ry)) > 0.5;
  T.addBox(lx, lz, along ? 0.2 : 0.65, along ? 0.65 : 0.2, obMin, obMax);
}

function makeKitchenRun(g, T, lx, lz, len, yOff = 0, obMin = 0, obMax = 1e9) {
  // counter run along the back wall (local -z), with a stove at the right end
  fbox(g, len, 0.9, 0.6, mat.wood, lx, yOff + 0.45, lz);
  fbox(g, len + 0.06, 0.06, 0.66, mat.woodL, lx, yOff + 0.93, lz);
  const stX = lx + len / 2 + 0.45;
  fbox(g, 0.75, 0.9, 0.65, mat.metal, stX, yOff + 0.45, lz);
  fbox(g, 0.7, 0.05, 0.6, mat.dark, stX, yOff + 0.94, lz);
  // pots on the counter
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 10), mat.stoneD);
  pot.position.set(lx - len / 4, yOff + 1.04, lz);
  g.add(pot);
  T.addBox(lx + 0.22, lz, len / 2 + 0.62, 0.35, obMin, obMax);
}

function makeRug(g, lx, lz, r, material, yOff = 0) {
  const rug = new THREE.Mesh(new THREE.CircleGeometry(r, 20), material);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(lx, yOff + 0.045, lz);
  rug.receiveShadow = true;
  g.add(rug);
}

// ---------- Shop signs & goods ----------
const goodsMats = [0xd94848, 0x48a848, 0xd9a03c, 0x4878c8, 0xe8e8e8, 0x8a5ca8]
  .map(c => new THREE.MeshLambertMaterial({ color: c }));
const loafMat = new THREE.MeshLambertMaterial({ color: 0xc98a50 });
mat.shop  = new THREE.MeshLambertMaterial({ color: 0xc8d4e0 });
mat.brick = new THREE.MeshLambertMaterial({ color: 0xb0604a });

mat.glassC = new THREE.MeshLambertMaterial({ color: 0xd8ecf4, transparent: true, opacity: 0.35 });
mat.rose   = new THREE.MeshLambertMaterial({ color: 0xe8c8d4 });

function makePoster(title, sub, bg) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 320;
  const c = cv.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, 256, 320);
  c.strokeStyle = '#ffffff';
  c.lineWidth = 8;
  c.strokeRect(10, 10, 236, 300);
  c.textAlign = 'center';
  c.fillStyle = '#ffffff';
  c.font = 'bold 56px Arial';
  c.fillText(title, 128, 130);
  c.font = 'bold 36px Arial';
  c.fillText(sub, 128, 200);
  c.font = 'bold 30px Arial';
  c.fillStyle = '#ffe94a';
  c.fillText('TODAY!', 128, 262);
  return new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.05),
                        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
}

function makeAwning(parent, cx, cy, cz, width, colA, colB) {
  const n = Math.max(4, Math.round(width / 0.3));
  const seg = width / n;
  const mats = [new THREE.MeshLambertMaterial({ color: colA }),
                new THREE.MeshLambertMaterial({ color: colB })];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(seg, 0.04, 0.75), mats[i % 2]);
    s.position.set(cx - width / 2 + seg * (i + 0.5), cy, cz + 0.3);
    s.rotation.x = 0.45;
    s.castShadow = true;
    parent.add(s);
  }
}

function makePoleTexture() {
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

function makeSalonChair(g, T, lx, lz, ry, recline = 0) {
  const c = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.06, 10), mat.metal);
  base.position.y = 0.03; c.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.32, 8), mat.metal);
  pole.position.y = 0.22; c.add(pole);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.48), mat.cushion);
  seat.position.y = 0.44; seat.castShadow = true; c.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.6, 0.12), mat.cushion);
  back.geometry.translate(0, 0.3, 0); // hinge at the bottom edge so reclining looks natural
  back.position.set(0, 0.48, -0.24);
  back.rotation.x = -recline;
  back.castShadow = true; c.add(back);
  for (const ax of [-0.3, 0.3]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.4), mat.cushion);
    arm.position.set(ax, 0.56, -0.02);
    c.add(arm);
  }
  c.position.set(lx, 0, lz);
  c.rotation.y = ry;
  g.add(c);
  T.addBox(lx, lz, 0.32, 0.32);
}

function makeHangSign(icon) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#7a5230';
  c.fillRect(0, 0, 128, 128);
  c.strokeStyle = '#4a2e16';
  c.lineWidth = 8;
  c.strokeRect(4, 4, 120, 120);
  if (icon === 'mug') {
    c.fillStyle = '#e8a838';
    c.fillRect(38, 48, 44, 52);
    c.fillStyle = '#ffffff';
    c.fillRect(34, 34, 52, 16);
    c.strokeStyle = '#e8a838';
    c.lineWidth = 9;
    c.beginPath();
    c.arc(88, 72, 16, -Math.PI / 2, Math.PI / 2);
    c.stroke();
  } else { // anvil
    c.fillStyle = '#3a3a3e';
    c.fillRect(26, 44, 76, 20);
    c.fillRect(52, 62, 26, 20);
    c.fillRect(40, 80, 50, 14);
    c.beginPath();
    c.moveTo(26, 44);
    c.quadraticCurveTo(8, 54, 26, 64);
    c.fill();
  }
  const pivot = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.3, 0.025), mat.metal);
  rod.position.y = -0.15;
  pivot.add(rod);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
  board.position.y = -0.6;
  board.rotation.y = Math.PI / 2;
  pivot.add(board);
  pivot.userData.ph = Math.random() * 6;
  swingers.push(pivot);
  return pivot;
}

function makeBottles(parent, cx, cy, cz, n, spacing = 0.15) {
  for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.12 + (i % 3) * 0.03, 6),
      goodsMats[(i + 1) % 6]);
    b.position.set(cx, cy, cz + (i - (n - 1) / 2) * spacing);
    parent.add(b);
  }
}

function makeSign(text) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 96;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#5a3c22';
  cx.fillRect(0, 0, 512, 96);
  cx.strokeStyle = '#3a2612';
  cx.lineWidth = 10;
  cx.strokeRect(5, 5, 502, 86);
  cx.font = 'bold 52px Georgia, serif';
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  cx.fillStyle = '#f0dfae';
  cx.fillText(text, 256, 52, 470);
  return new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.45),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })
  );
}

// The same picture on the back too, readable from there: the two faces stand
// `gap` apart, with room for a post between them
function bothSides(sign, gap) {
  const g = sign.geometry, z = gap / 2, copy = a => new THREE.Float32BufferAttribute([...a.array, ...a.array], a.itemSize);
  for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, copy(g.attributes[k]));
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < 4; i++) {
    p.setZ(i, z);
    p.setXYZ(i + 4, -p.getX(i), p.getY(i), -z);
    n.setZ(i + 4, -1);
  }
  const at = [...g.index.array];
  g.setIndex([...at, ...at.map(i => i + 4)]);
  return sign;
}
// A board on a post, to be read from in front and from behind
function signPost(text, x, z, rotY = 0) {
  const s = bothSides(makeSign(text), 0.22), g = new THREE.Group();
  fbox(g, 0.16, 3.2, 0.16, mat.woodD, 0, 1.6, 0);
  fbox(g, 2.4, 0.45, 0.2, mat.woodD, 0, 3.2, 0);
  s.position.y = 3.2;
  g.add(s);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);
}

// ---------- Restaurant-front icon boards ----------
// A square painted board, mounted either side of the door, so each restaurant
// reads at a glance from outside without anyone having to walk up and read text.
function makeFoodIcon(kind) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  const round = (x, y, w, h, r) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  };
  c.fillStyle = '#f0dfae';
  round(4, 4, 248, 248, 18); c.fill();
  c.strokeStyle = '#3a2612'; c.lineWidth = 8; round(4, 4, 248, 248, 18); c.stroke();
  if (kind === 'burger') {
    c.fillStyle = '#d9a03c'; c.beginPath(); c.arc(128, 92, 76, Math.PI, 0); c.fill();       // top bun
    c.fillStyle = '#4a8a3c'; c.fillRect(56, 92, 144, 20);                                    // lettuce
    c.fillStyle = '#8a4a2a'; c.fillRect(52, 112, 152, 28);                                    // patty
    c.fillStyle = '#e8c030'; c.beginPath();
    c.moveTo(52, 140); c.lineTo(90, 140); c.lineTo(70, 158); c.closePath(); c.fill();          // cheese drip
    c.moveTo(150, 140); c.lineTo(188, 140); c.lineTo(168, 158); c.closePath(); c.fill();
    c.fillStyle = '#d9a03c'; c.fillRect(48, 158, 160, 26);                                    // bottom bun
    c.fillStyle = '#f2f2f0';
    for (const sx of [88, 128, 168]) { c.beginPath(); c.arc(sx, 78, 4, 0, Math.PI * 2); c.fill(); }
  } else if (kind === 'fish') {
    c.fillStyle = '#d9a03c';
    c.beginPath(); c.ellipse(108, 110, 62, 34, -0.15, 0, Math.PI * 2); c.fill();               // fish body
    c.beginPath(); c.moveTo(164, 100); c.lineTo(202, 78); c.lineTo(196, 118); c.closePath(); c.fill(); // tail
    c.fillStyle = '#3a2612'; c.beginPath(); c.arc(78, 100, 5, 0, Math.PI * 2); c.fill();       // eye
    c.strokeStyle = '#b0703c'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(95, 110); c.lineTo(140, 110); c.stroke();
    c.fillStyle = '#e8c030';
    for (const [cx2, cy2] of [[54, 176], [82, 184], [110, 176], [138, 184]])
      { c.fillRect(cx2 - 8, cy2 - 20, 16, 40); }                                              // chips
  } else if (kind === 'dragon') {
    c.fillStyle = '#b03028'; round(4, 4, 248, 248, 18); c.fill();
    c.strokeStyle = '#3a2612'; c.lineWidth = 8; round(4, 4, 248, 248, 18); c.stroke();
    c.strokeStyle = '#d9a03c'; c.lineWidth = 16; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(56, 190); c.bezierCurveTo(70, 130, 130, 150, 128, 100);
    c.bezierCurveTo(126, 60, 180, 70, 196, 40);
    c.stroke();
    c.fillStyle = '#d9a03c';
    c.beginPath(); c.moveTo(196, 40); c.lineTo(224, 30); c.lineTo(206, 62); c.closePath(); c.fill(); // head/snout
    c.beginPath(); c.arc(202, 44, 5, 0, Math.PI * 2); c.fillStyle = '#f2f2f0'; c.fill();       // eye
    c.strokeStyle = '#d9a03c'; c.lineWidth = 6;
    for (const [x1, y1, x2, y2] of [[80, 150, 60, 130], [110, 130, 96, 106], [140, 108, 150, 84]])
      { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }                       // spines
  } else if (kind === 'pizza') {
    c.fillStyle = '#e8c030';
    c.beginPath(); c.moveTo(128, 44); c.lineTo(214, 200); c.lineTo(42, 200); c.closePath(); c.fill(); // cheese slice
    c.fillStyle = '#c83030';
    for (const [px, py] of [[110, 100], [150, 110], [95, 145], [140, 155], [170, 160], [118, 175]])
      { c.beginPath(); c.arc(px, py, 12, 0, Math.PI * 2); c.fill(); }                          // pepperoni
    c.strokeStyle = '#d9a03c'; c.lineWidth = 14; c.lineCap = 'round';
    c.beginPath(); c.moveTo(46, 200); c.lineTo(128, 44); c.lineTo(210, 200); c.stroke();        // crust
  } else if (kind === 'sushi') {
    let i = 0;
    for (const [sx, sc] of [[68, '#e87a3c'], [128, '#d94848'], [188, '#e8a838']]) {
      c.fillStyle = '#f2f2f0';
      c.beginPath(); c.arc(sx, 130, 34, 0, Math.PI * 2); c.fill();                             // rice
      c.strokeStyle = '#2a2a2e'; c.lineWidth = 10;
      c.beginPath(); c.arc(sx, 130, 34, 0, Math.PI * 2); c.stroke();                           // nori wrap
      c.fillStyle = sc;
      c.beginPath(); c.arc(sx, 118, 16, 0, Math.PI * 2); c.fill();                             // topping
      i++;
    }
  } else if (kind === 'curry') {
    c.fillStyle = '#8a4a2a';
    c.beginPath(); c.ellipse(128, 150, 84, 40, 0, 0, Math.PI * 2); c.fill();                   // bowl
    c.fillStyle = '#d9a03c';
    c.beginPath(); c.ellipse(128, 130, 74, 30, 0, 0, Math.PI * 2); c.fill();                    // curry
    c.fillStyle = '#c83030';
    for (const [px, py] of [[100, 122], [140, 118], [160, 134], [110, 140]])
      { c.beginPath(); c.arc(px, py, 8, 0, Math.PI * 2); c.fill(); }                            // chilli/veg
    c.strokeStyle = '#e8e0c8'; c.lineWidth = 6; c.lineCap = 'round';
    for (const sx of [96, 128, 160]) {                                                          // steam
      c.beginPath();
      c.moveTo(sx, 90); c.bezierCurveTo(sx - 14, 70, sx + 14, 55, sx, 36);
      c.stroke();
    }
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  return m;
}

// ---------- Enterable house builder (single story) ----------
// The plain homes, each with a look of its own, are built in homes-build.js
let homesBuilt = 0;
function buildHouse(x, z, rotY, w, d, h, wallMat, roofMat, variant, signText) {
  if (['dining', 'kitchen', 'living'].includes(variant)) { HOMES.home(homesBuilt++, x, z, rotY); return; }
  const T = houseTransform(x, z, rotY);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);

  const t = 0.15, doorW = 1.3, doorH = 2.15;
  const ix = w / 2 - t, iz = d / 2 - t; // interior half-extents
  const side = Math.round(Math.sin(rotY)) !== 0;
  addNoHorses(x, z, (side ? d : w) / 2, (side ? w : d) / 2);
  addRoom(x, z, (side ? d : w) / 2, (side ? w : d) / 2);

  function wallBox(wid, hei, dep, lx, ly, lz, collide = true) {
    const m = fbox(g, wid, hei, dep, wallMat, lx, ly, lz);
    if (collide) T.addWall(lx, lz, wid / 2, dep / 2, 0, h); // capped so the roof above is walkable
    return m;
  }

  // Front wall (+z) with door gap
  const fz = d / 2 - t / 2;
  const segW = (w - 2 * t - doorW) / 2;
  wallBox(segW, h, t, -(doorW / 2 + segW / 2), h / 2, fz);
  wallBox(segW, h, t,  (doorW / 2 + segW / 2), h / 2, fz);
  wallBox(doorW, h - doorH, t, 0, doorH + (h - doorH) / 2, fz, false); // lintel
  // Back + side walls
  wallBox(w - 2 * t, h, t, 0, h / 2, -fz);
  wallBox(t, h, d, -(w / 2 - t / 2), h / 2, 0);
  wallBox(t, h, d,  (w / 2 - t / 2), h / 2, 0);

  // Ceiling + roof + chimney
  fbox(g, w, 0.12, d, wallMat, 0, h + 0.06, 0);
  T.addCeil(0, 0, w / 2, d / 2, h);
  addRoofSteps(T, (w + 0.8) / 2, (d + 0.8) / 2, h + 0.12, h * 0.75);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2 * (w + 0.8), h * 0.75, 4), roofMat);
  roof.position.y = h + 0.12 + h * 0.375;
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = (d + 0.8) / (w + 0.8);
  roof.castShadow = true;
  g.add(roof);
  const chim = fbox(g, 0.6, 1.6, 0.6, mat.stoneD, w / 3, h + 0.9, -d / 5);
  chim.castShadow = true;

  // Wooden floor
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * t, d - 2 * t), mat.floor);
  fl.rotation.x = -Math.PI / 2;
  fl.position.y = 0.035;
  fl.receiveShadow = true;
  g.add(fl);

  // Windows (poke through the wall so they show inside and out)
  for (const wx of [-(doorW / 2 + segW / 2), doorW / 2 + segW / 2])
    fbox(g, 0.9, 0.9, t + 0.08, mat.glass, wx, 1.6, fz);
  fbox(g, 0.9, 0.9, t + 0.08, mat.glass, 0, 1.6, -fz);

  // Swinging door (hinged on the left, opens inward)
  const pivot = new THREE.Group();
  pivot.position.set(-doorW / 2, 0, fz);
  const panel = fbox(pivot, doorW - 0.06, doorH - 0.06, 0.08, mat.woodD, doorW / 2, doorH / 2, 0);
  panel.castShadow = true;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat.lamp);
  knob.position.set(doorW - 0.18, 1.05, 0.07);
  pivot.add(knob);
  g.add(pivot);
  const [dwx, dwz] = T.toWorld(0, d / 2);
  doors.push({ pivot, x: dwx, z: dwz, openAngle: 1.9 });

  // Doorstep
  const [px, pz] = T.toWorld(0, d / 2 + 1);
  addPath(px, pz, 2.2, 2.2);

  // Interior furnishing
  if (variant === 'dining') {
    makeTable(g, T, 0, -0.2);
    makeChair(g, T, -1.05, -0.2, Math.PI / 2);
    makeChair(g, T,  1.05, -0.2, -Math.PI / 2);
    fbox(g, 1.6, 0.9, 0.45, mat.wood, 0, 0.45, -(iz - 0.28));
    T.addBox(0, -(iz - 0.28), 0.8, 0.28);
    makeRug(g, 0, -0.2, 1.25, mat.rug);
  } else if (variant === 'kitchen') {
    makeKitchenRun(g, T, -0.8, -(iz - 0.35), 1.6);
    fbox(g, 0.45, 1.85, 0.9, mat.wood, -(ix - 0.28), 0.93, 0.6);
    T.addBox(-(ix - 0.28), 0.6, 0.28, 0.5);
    makeTable(g, T, 0.9, 0.7, 0, 0, 1e9, 0.95, 0.95);
    makeChair(g, T, 0.9, 1.55, Math.PI, 0);
    makeRug(g, 0.3, 0.3, 0.9, mat.rugB);
  } else if (variant === 'living') {
    makeSofa(g, T, -(ix - 0.5), 0, Math.PI / 2);
    fbox(g, 0.9, 0.34, 0.6, mat.woodL, -(ix - 1.8), 0.17, 0);
    T.addBox(-(ix - 1.8), 0, 0.5, 0.35);
    makeShelf(g, T, 0.8, -(iz - 0.22), 0);
    makeRug(g, -(ix - 1.8), 0, 1.1, mat.rug);
    makeChair(g, T, 0.4, 1.0, Math.PI * 0.85);
  } else if (variant === 'market') {
    // two aisles of shelving stacked with colorful goods
    for (const az of [-1.2, 1.1]) {
      fbox(g, 4.2, 1.35, 0.85, mat.woodL, -1.2, 0.68, az);
      T.addBox(-1.2, az, 2.1, 0.45);
      for (let i = 0; i < 6; i++)
        fbox(g, 0.5, 0.35, 0.35, goodsMats[(i + (az > 0 ? 3 : 0)) % 6], -3 + i * 0.72, 1.53, az);
    }
    // back wall shelf
    fbox(g, w - 2.2, 1.9, 0.45, mat.wood, 0, 0.95, -(iz - 0.26));
    T.addBox(0, -(iz - 0.26), (w - 2.2) / 2, 0.26);
    for (let i = 0; i < 7; i++)
      fbox(g, 0.55, 0.4, 0.3, goodsMats[i % 6], -3.3 + i * 1.1, 1.35, -(iz - 0.28));
    // refrigerated cabinet along the right wall
    fbox(g, 0.55, 2.0, 4.0, mat.white, ix - 0.3, 1.0, -0.8);
    const fridgeGlass = fbox(g, 0.06, 1.2, 3.6, mat.glassC, ix - 0.6, 1.25, -0.8);
    fridgeGlass.castShadow = false;
    T.addBox(ix - 0.45, -0.8, 0.45, 2.05);
    // produce bins piled with fruit
    for (const [bz, fruitCol] of [[1.9, 0x48a848], [0.7, 0xd94848]]) {
      fbox(g, 0.95, 0.5, 0.75, mat.woodL, -(ix - 0.7), 0.25, bz);
      T.addBox(-(ix - 0.7), bz, 0.55, 0.45);
      const fm = new THREE.MeshLambertMaterial({ color: fruitCol });
      for (let i = 0; i < 6; i++) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), fm);
        f.position.set(-(ix - 0.7) + ((i % 3) - 1) * 0.24, 0.58, bz + (i < 3 ? -0.15 : 0.15));
        g.add(f);
      }
    }
    // stack of shopping baskets by the door
    for (let i = 0; i < 3; i++)
      fbox(g, 0.4, 0.09, 0.3, goodsMats[0], -1.6, 0.1 + i * 0.1, iz - 0.7);
    // checkout counter by the door
    fbox(g, 1.8, 0.95, 0.65, mat.wood, ix - 1.4, 0.48, iz - 1.2);
    T.addBox(ix - 1.4, iz - 1.2, 0.95, 0.38);
    // --- colourful facade: fascia bands, pilasters, big panes, ad posters, awnings ---
    fbox(g, w, 0.6, 0.1, new THREE.MeshLambertMaterial({ color: 0xe86830 }), 0, h - 0.25, fz + t / 2 + 0.02);
    fbox(g, w, 0.16, 0.1, new THREE.MeshLambertMaterial({ color: 0xf0c030 }), 0, h - 0.62, fz + t / 2 + 0.02);
    for (const px of [-(w / 2 - 0.16), w / 2 - 0.16])
      fbox(g, 0.28, h, 0.12, new THREE.MeshLambertMaterial({ color: 0xf0c030 }), px, h / 2, fz + t / 2);
    for (const wx of [-2.75, 2.75]) {
      const pane = fbox(g, 1.8, 1.4, t + 0.12, mat.glass, wx, 1.55, fz);
      pane.castShadow = false;
    }
    const ads = [
      ['FRESH', 'APPLES', '#c83030', -4.2], ['MILK', '2 FOR 1', '#3868c8', -1.35],
      ['BREAD', '½ PRICE', '#c88820', 1.35], ['EGGS', 'FARM FRESH', '#3c9848', 4.2],
    ];
    for (const [a, b, col, px] of ads) {
      const p = makePoster(a, b, col);
      p.position.set(px, 1.55, fz + t / 2 + 0.03);
      g.add(p);
    }
    makeAwning(g, -2.75, 2.42, fz + t / 2, 2.1, 0xe86830, 0xf0f0f0);
    makeAwning(g, 2.75, 2.42, fz + t / 2, 2.1, 0xe86830, 0xf0f0f0);
  } else if (variant === 'hair') {
    // styling stations: framed mirror, counter with product bottles, swivel salon chair
    for (const lz of [-1.1, 0.9]) {
      fbox(g, 0.1, 1.15, 0.9, mat.woodD, -(ix - 0.07), 1.5, lz);
      fbox(g, 0.07, 0.95, 0.72, mat.glass, -(ix - 0.13), 1.5, lz);
      fbox(g, 0.5, 0.82, 0.95, mat.woodL, -(ix - 0.3), 0.41, lz);
      T.addBox(-(ix - 0.3), lz, 0.32, 0.5);
      makeBottles(g, -(ix - 0.3), 0.9, lz, 4, 0.17);
      makeSalonChair(g, T, -(ix - 1.2), lz, -Math.PI / 2);
    }
    // hair-wash station at the back: reclined chair + white basin
    makeSalonChair(g, T, 1.6, -(iz - 1.0), Math.PI, 0.5);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.24, 10), mat.white);
    basin.position.set(1.6, 0.95, -(iz - 0.35));
    g.add(basin);
    T.addBox(1.6, -(iz - 0.35), 0.28, 0.22);
    // product shelves on the right wall, lined with bottles
    for (const sy of [0.85, 1.25, 1.65]) {
      fbox(g, 0.32, 0.05, 1.7, mat.woodL, ix - 0.2, sy, 0.4);
      makeBottles(g, ix - 0.2, sy + 0.1, 0.4, 6, 0.26);
    }
    // reception desk + waiting corner with magazine table
    fbox(g, 1.5, 0.95, 0.5, mat.wood, 1.7, 0.48, iz - 0.85);
    T.addBox(1.7, iz - 0.85, 0.8, 0.3);
    makeChair(g, T, -2.4, iz - 0.95, Math.PI);
    makeChair(g, T, -1.7, iz - 0.95, Math.PI);
    fbox(g, 0.5, 0.44, 0.5, mat.woodL, -2.95, 0.22, 1.1);
    T.addBox(-2.95, 1.1, 0.3, 0.3);
    fbox(g, 0.26, 0.02, 0.34, goodsMats[3], -3.0, 0.46, 1.05);
    fbox(g, 0.26, 0.02, 0.34, goodsMats[0], -2.88, 0.48, 1.16);
    makeRug(g, -0.4, -0.2, 1.0, mat.rugB);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.25, 8), mat.rug);
    pot.position.set(ix - 0.45, 0.13, -(iz - 0.45)); g.add(pot);
    const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), mat.leaf);
    plant.position.set(ix - 0.45, 0.5, -(iz - 0.45)); g.add(plant);
    // --- exterior: rose band, striped awning, spinning barber pole ---
    fbox(g, w, 0.45, 0.1, new THREE.MeshLambertMaterial({ color: 0xe87aa8 }), 0, 2.55, fz + t / 2 + 0.02);
    makeAwning(g, 0, 2.3, fz + t / 2, 2.6, 0xe87aa8, 0xf0f0f0);
    const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.85, 10),
      new THREE.MeshLambertMaterial({ map: makePoleTexture() }));
    bPole.position.set(1.25, 1.7, fz + 0.3);
    g.add(bPole);
    spinners.push(bPole);
    for (const cy of [1.24, 2.16]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6),
        new THREE.MeshLambertMaterial({ color: 0xd9b93c }));
      cap.position.set(1.25, cy, fz + 0.3);
      g.add(cap);
    }
    fbox(g, 0.08, 0.08, 0.3, mat.metal, 1.25, 2.0, fz + 0.12);
    T.addBox(1.25, d / 2 + 0.3, 0.16, 0.16);
  } else if (variant === 'tavern') {
    // bar along the back wall with mugs
    fbox(g, 5, 1.0, 0.7, mat.woodD, -1, 0.5, -(iz - 0.5));
    fbox(g, 5.2, 0.08, 0.8, mat.woodL, -1, 1.04, -(iz - 0.5));
    T.addBox(-1, -(iz - 0.5), 2.6, 0.4);
    for (let i = 0; i < 5; i++) {
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 8), mat.stoneD);
      mug.position.set(-3.0 + i * 1.0, 1.15, -(iz - 0.5));
      g.add(mug);
    }
    // back-bar shelves lined with bottles
    for (const sy of [1.55, 1.95]) {
      fbox(g, 4.6, 0.05, 0.28, mat.woodL, -1, sy, -(iz - 0.16));
      for (let i = 0; i < 7; i++) {
        const bot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 0.16 + (i % 3) * 0.04, 6),
          goodsMats[(i + 2) % 6]);
        bot.position.set(-3.1 + i * 0.7, sy + 0.13, -(iz - 0.16));
        g.add(bot);
      }
    }
    // bar stools
    for (const sx of [-2.6, -1.0, 0.6]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.58, 8), mat.woodD);
      leg.position.set(sx, 0.29, -(iz - 1.3));
      g.add(leg);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 10), mat.woodL);
      seat.position.set(sx, 0.62, -(iz - 1.3));
      seat.castShadow = true;
      g.add(seat);
      T.addBox(sx, -(iz - 1.3), 0.2, 0.2);
    }
    // stone fireplace on the left wall with a crackling glow
    fbox(g, 0.9, h, 1.0, mat.stone, -(ix - 0.45), h / 2, 0.6);
    T.addBox(-(ix - 0.45), 0.6, 0.5, 0.55);
    fbox(g, 0.1, 0.6, 0.7, mat.dark, -(ix - 0.92), 0.4, 0.6);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 6),
                                new THREE.MeshBasicMaterial({ color: 0xffa030 }));
    fire.position.set(-(ix - 0.98), 0.35, 0.6);
    g.add(fire);
    const fireGlow = new THREE.PointLight(0xff7020, 3, 6, 2);
    fireGlow.position.set(-(ix - 1.2), 1.0, 0.6);
    g.add(fireGlow);
    // barrels: two standing, one resting on top
    for (const [bx, bz] of [[ix - 0.6, -(iz - 0.7)], [ix - 0.6, -(iz - 1.6)]]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.8, 10), mat.wood);
      barrel.position.set(bx, 0.4, bz);
      barrel.castShadow = true;
      g.add(barrel);
      T.addBox(bx, bz, 0.4, 0.4);
    }
    const topBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.75, 10), mat.woodD);
    topBarrel.position.set(ix - 0.6, 1.06, -(iz - 1.15));
    topBarrel.rotation.x = Math.PI / 2;
    topBarrel.castShadow = true;
    g.add(topBarrel);
    // dartboard on the right wall
    for (const [r, th, col] of [[0.28, 0.035, 0x2a2a2a], [0.2, 0.045, 0xe8dcc0], [0.12, 0.055, 0xa83030]]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r, th, 14),
                                  new THREE.MeshLambertMaterial({ color: col }));
      ring.rotation.z = Math.PI / 2;
      ring.position.set(ix - 0.09, 1.7, -1.5);
      g.add(ring);
    }
    // seating: square table, round table, candles
    makeTable(g, T, -2.2, 1.0);
    makeChair(g, T, -3.15, 1.0, Math.PI / 2);
    makeChair(g, T, -1.2, 1.0, -Math.PI / 2);
    const rBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.06, 10), mat.woodD);
    rBase.position.set(1.8, 0.03, 1.4); g.add(rBase);
    const rPed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.65, 8), mat.woodD);
    rPed.position.set(1.8, 0.38, 1.4); g.add(rPed);
    const rTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 14), mat.woodL);
    rTop.position.set(1.8, 0.73, 1.4);
    rTop.castShadow = true;
    g.add(rTop);
    T.addBox(1.8, 1.4, 0.55, 0.55);
    makeChair(g, T, 0.8, 1.4, Math.PI / 2);
    makeChair(g, T, 2.8, 1.4, -Math.PI / 2);
    for (const [cx2, cz2, cy2] of [[-2.2, 1.0, 0.83], [1.8, 1.4, 0.81]]) {
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 6), mat.white);
      candle.position.set(cx2, cy2, cz2);
      g.add(candle);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 5),
                                   new THREE.MeshBasicMaterial({ color: 0xffc040 }));
      flame.position.set(cx2, cy2 + 0.08, cz2);
      g.add(flame);
    }
    makeRug(g, -0.2, 0.6, 1.3, mat.rug);
    // --- exterior: timber framing, swinging mug sign, lantern, barrels ---
    const beamMat = new THREE.MeshLambertMaterial({ color: 0x4a3420 });
    fbox(g, w, 0.14, 0.08, beamMat, 0, 2.2, fz + t / 2 + 0.02);
    for (const px of [-3.3, -1.6, 1.6, 3.3])
      fbox(g, 0.14, h, 0.08, beamMat, px, h / 2, fz + t / 2 + 0.02);
    fbox(g, 0.05, 0.05, 0.55, mat.metal, 2.6, 2.62, fz + 0.28);
    const tSign = makeHangSign('mug');
    tSign.position.set(2.6, 2.62, fz + 0.53);
    g.add(tSign);
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), mat.lamp);
    lantern.position.set(-1.2, 2.35, fz + 0.15);
    g.add(lantern);
    const lGlow = new THREE.PointLight(0xffdf90, 4, 8, 2);
    lGlow.position.set(-1.2, 2.3, fz + 0.4);
    g.add(lGlow);
    for (const [obx, obz] of [[1.9, fz + 0.6], [2.7, fz + 0.55]]) {
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.78, 10), mat.wood);
      ob.position.set(obx, 0.39, obz);
      ob.castShadow = true;
      g.add(ob);
      T.addBox(obx, d / 2 + obz - fz, 0.36, 0.36, 0, 0.85);
    }
  } else if (variant === 'bakery') {
    // display counter with a slanted glass case full of pastries
    fbox(g, 2.6, 0.95, 0.6, mat.wood, -0.9, 0.48, 0.6);
    fbox(g, 2.7, 0.06, 0.66, mat.woodL, -0.9, 0.98, 0.6);
    T.addBox(-0.9, 0.6, 1.35, 0.33);
    const caseGlass = fbox(g, 2.6, 0.42, 0.05, mat.glassC, -0.9, 1.2, 0.88);
    caseGlass.rotation.x = -0.25;
    caseGlass.castShadow = false;
    for (let i = 0; i < 3; i++)
      fbox(g, 0.3, 0.14, 0.16, loafMat, -1.8 + i * 0.9, 1.09, 0.5);
    const donutMats = [new THREE.MeshLambertMaterial({ color: 0xe89ab0 }), loafMat,
                       new THREE.MeshLambertMaterial({ color: 0x6a4020 })];
    for (let i = 0; i < 3; i++) {
      const donut = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.032, 6, 10), donutMats[i]);
      donut.rotation.x = Math.PI / 2;
      donut.position.set(-1.7 + i * 0.7, 1.05, 0.74);
      g.add(donut);
    }
    // cake on a stand at the end of the counter
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 10), mat.white);
    stand.position.set(0.15, 1.04, 0.6); g.add(stand);
    const cCake = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 12), donutMats[0]);
    cCake.position.set(0.15, 1.13, 0.6); g.add(cCake);
    // stone oven with a glowing mouth + flour sacks
    fbox(g, 1.6, 1.7, 0.95, mat.stone, 1.6, 0.85, -(iz - 0.55));
    T.addBox(1.6, -(iz - 0.55), 0.85, 0.5);
    fbox(g, 0.7, 0.55, 0.1, mat.dark, 1.6, 0.75, -(iz - 1.02));
    const ember = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.06),
                                 new THREE.MeshBasicMaterial({ color: 0xff8830 }));
    ember.position.set(1.6, 0.7, -(iz - 1.06));
    g.add(ember);
    const sackMat = new THREE.MeshLambertMaterial({ color: 0xd9cbb0 });
    for (const [sx2, sz2] of [[0.3, -(iz - 0.5)], [0.7, -(iz - 0.95)]]) {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), sackMat);
      sack.position.set(sx2, 0.22, sz2);
      sack.scale.y = 0.8;
      sack.castShadow = true;
      g.add(sack);
    }
    T.addBox(0.5, -(iz - 0.72), 0.5, 0.45, 0, 0.55);
    // wall shelf with loaves
    fbox(g, 0.35, 0.06, 1.8, mat.woodL, -(ix - 0.2), 1.5, -0.5);
    for (let i = 0; i < 3; i++)
      fbox(g, 0.28, 0.13, 0.15, loafMat, -(ix - 0.2), 1.6, -1.1 + i * 0.6);
    // --- exterior: bay display window with baked goods behind glass ---
    const bx0 = -1.9, bz0 = fz + t / 2;
    fbox(g, 2.0, 0.1, 0.55, mat.woodD, bx0, 0.72, bz0 + 0.27);   // display base
    fbox(g, 2.0, 0.08, 0.55, mat.woodD, bx0, 2.08, bz0 + 0.27);  // display top
    for (const [pw, pd, gx, gz] of [[2.0, 0.04, 0, 0.53], [0.04, 0.5, -0.98, 0.27], [0.04, 0.5, 0.98, 0.27]]) {
      const pane = fbox(g, pw, 1.28, pd, mat.glassC, bx0 + gx, 1.4, bz0 + gz);
      pane.castShadow = false;
    }
    for (let i = 0; i < 3; i++)
      fbox(g, 0.3, 0.15, 0.17, loafMat, bx0 - 0.6 + i * 0.6, 0.85, bz0 + 0.2);
    const dCake = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 12), donutMats[0]);
    dCake.position.set(bx0 - 0.35, 0.92, bz0 + 0.38);
    g.add(dCake);
    for (let i = 0; i < 2; i++) {
      const dd = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 6, 10), donutMats[2 - i]);
      dd.rotation.x = Math.PI / 2;
      dd.position.set(bx0 + 0.35 + i * 0.35, 0.82, bz0 + 0.38);
      g.add(dd);
    }
    T.addBox(bx0, d / 2 + 0.3, 1.05, 0.32);
    makeAwning(g, bx0, 2.3, bz0, 2.2, 0xb0604a, 0xf0e0c0);
  } else if (variant === 'smith') {
    // big forge: stone base, glowing coals with flames, metal hood and chimney pipe
    fbox(g, 1.5, 0.95, 1.1, mat.stone, -(ix - 0.9), 0.48, -(iz - 0.7));
    T.addBox(-(ix - 0.9), -(iz - 0.7), 0.8, 0.6);
    const coals = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 10),
                                 new THREE.MeshBasicMaterial({ color: 0xff7020 }));
    coals.position.set(-(ix - 0.9), 0.99, -(iz - 0.7));
    g.add(coals);
    for (let i = 0; i < 3; i++) {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 5),
                                   new THREE.MeshBasicMaterial({ color: i === 1 ? 0xffd060 : 0xffa030 }));
      flame.position.set(-(ix - 0.9) + (i - 1) * 0.18, 1.12, -(iz - 0.7) + (i % 2) * 0.12);
      g.add(flame);
    }
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.8, 0.8, 4), mat.metal);
    hood.position.set(-(ix - 0.9), 1.85, -(iz - 0.7));
    hood.rotation.y = Math.PI / 4;
    g.add(hood);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.8, 8), mat.metal);
    pipe.position.set(-(ix - 0.9), 2.6, -(iz - 0.7));
    g.add(pipe);
    const forgeGlow = new THREE.PointLight(0xff7020, 4, 7, 2);
    forgeGlow.position.set(-(ix - 1.2), 1.3, -(iz - 1.1));
    g.add(forgeGlow);
    // anvil on a stump with a hammer resting on it
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.5, 9), mat.wood);
    stump.position.set(0.4, 0.25, -0.4); stump.castShadow = true; g.add(stump);
    fbox(g, 0.62, 0.2, 0.24, mat.metal, 0.4, 0.6, -0.4);
    fbox(g, 0.18, 0.1, 0.14, mat.metal, 0.78, 0.62, -0.4); // horn
    T.addBox(0.4, -0.4, 0.35, 0.3);
    fbox(g, 0.3, 0.035, 0.035, mat.wood, 0.52, 0.73, -0.33);
    fbox(g, 0.09, 0.1, 0.09, mat.metal, 0.4, 0.74, -0.33);
    // grindstone on a wooden frame
    fbox(g, 0.5, 0.5, 0.12, mat.wood, 1.9, 0.25, -2.05);
    const wheelStone = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 12), mat.stoneD);
    wheelStone.rotation.z = Math.PI / 2;
    wheelStone.position.set(1.9, 0.55, -2.05);
    wheelStone.castShadow = true;
    g.add(wheelStone);
    T.addBox(1.9, -2.05, 0.3, 0.22);
    // workbench on the right wall with tongs and a horseshoe
    fbox(g, 0.55, 0.08, 1.5, mat.woodL, ix - 0.35, 0.82, 1.6);
    for (const lz2 of [1.0, 2.2])
      fbox(g, 0.08, 0.8, 0.08, mat.woodD, ix - 0.35, 0.41, lz2);
    fbox(g, 0.04, 0.03, 0.45, mat.metal, ix - 0.28, 0.87, 1.35);
    fbox(g, 0.04, 0.03, 0.45, mat.metal, ix - 0.44, 0.87, 1.75);
    const benchShoe = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 10, Math.PI * 1.3), mat.metal);
    benchShoe.rotation.x = Math.PI / 2;
    benchShoe.position.set(ix - 0.35, 0.88, 2.05);
    g.add(benchShoe);
    T.addBox(ix - 0.35, 1.6, 0.32, 0.8, 0, 1.0);
    // wall display: swords and horseshoes on the back wall
    for (const sx of [-1.0, -0.6]) {
      fbox(g, 0.06, 0.85, 0.03, mat.metal, sx, 1.75, -(iz - 0.1));
      fbox(g, 0.24, 0.05, 0.05, mat.woodD, sx, 1.36, -(iz - 0.1));
      fbox(g, 0.05, 0.16, 0.05, mat.woodD, sx, 1.26, -(iz - 0.1));
    }
    for (let i = 0; i < 3; i++) {
      const shoe = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 10, Math.PI * 1.3), mat.metal);
      shoe.position.set(1.2 + i * 0.5, 1.75, -(iz - 0.09));
      shoe.rotation.z = Math.PI * 0.85;
      g.add(shoe);
    }
    // tool rack + quench barrel
    fbox(g, 0.1, 1.2, 1.6, mat.woodD, ix - 0.08, 1.2, -0.6);
    for (let i = 0; i < 3; i++)
      fbox(g, 0.06, 0.7, 0.08, mat.metal, ix - 0.16, 1.1, -1.1 + i * 0.5);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.75, 10), mat.wood);
    barrel.position.set(-(ix - 0.5), 0.38, 1.4);
    barrel.castShadow = true; g.add(barrel);
    T.addBox(-(ix - 0.5), 1.4, 0.4, 0.4);
    // --- exterior: lean-to canopy, swinging anvil sign, lucky horseshoe, firewood, cart wheel ---
    for (const px of [-1.1, 1.1]) {
      fbox(g, 0.12, 2.3, 0.12, mat.woodD, px, 1.15, fz + 1.0);
      T.addBox(px, d / 2 + 1.0, 0.1, 0.1);
    }
    const canopy = fbox(g, 3.2, 0.07, 1.7, mat.roof2, 0, 2.5, fz + 0.55);
    canopy.rotation.x = 0.3;
    fbox(g, 0.05, 0.05, 0.5, mat.metal, 2.3, 2.35, fz + 0.2);
    const sSign = makeHangSign('anvil');
    sSign.position.set(2.3, 2.35, fz + 0.42);
    g.add(sSign);
    const lucky = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12, Math.PI * 1.3), mat.metal);
    lucky.position.set(-1.5, 2.3, fz + 0.08);
    lucky.rotation.z = Math.PI * 0.85;
    g.add(lucky);
    for (const [lx2, ly2] of [[2.45, 0.1], [2.7, 0.1], [2.58, 0.27]]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 7), mat.wood);
      log.rotation.x = Math.PI / 2;
      log.position.set(lx2, ly2, fz + 0.5);
      log.castShadow = true;
      g.add(log);
    }
    T.addBox(2.58, d / 2 + 0.5, 0.35, 0.5, 0, 0.5);
    const wheel = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 14), mat.wood);
    wheel.add(rim);
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.8, 0.03), mat.woodL);
      spoke.rotation.z = i * Math.PI / 3;
      wheel.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 8), mat.woodD);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    wheel.position.set(-2.3, 0.47, fz + 0.2);
    wheel.rotation.x = -0.12;
    g.add(wheel);
    T.addBox(-2.3, d / 2 + 0.2, 0.45, 0.16, 0, 0.95);
  }

  if (signText) {
    const sign = makeSign(signText);
    // the market has a painted band over its door, so there the name goes on that
    if (variant === 'market') sign.position.set(0, h - 0.27, fz + t / 2 + 0.08);
    else sign.position.set(0, doorH + 0.5, fz + t / 2 + 0.03);
    g.add(sign);
  }
}

// Houses ringed around the plaza and along the lanes
const variants = ['dining', 'kitchen', 'living'];
const houseSpecs = [
  [-14, -14, 0,            6, 5, 3,   mat.wall,  mat.roof ],
  [ 14, -14, 0,            7, 5, 3.2, mat.wall2, mat.roof2],
  [-14,  16, Math.PI,      6, 5, 3,   mat.wall2, mat.roof ],
  [ 15,  15, Math.PI,      5, 5, 2.8, mat.wall,  mat.roof2],
  [-13, -34, Math.PI / 2,  6, 5, 3,   mat.wall,  mat.roof2],
  [ 13, -36, -Math.PI / 2, 7, 6, 3.4, mat.wall2, mat.roof ],
  [-12,  36, Math.PI / 2,  6, 5, 3,   mat.wall2, mat.roof2],
  [ 34, -12, -Math.PI / 2, 6, 5, 3,   mat.wall,  mat.roof ],
  [ 36,  15.6, -Math.PI / 2, 7, 5, 3.2, mat.wall2, mat.roof2],   // clear of the smithy
  [-34.25, -13, Math.PI / 2, 6, 5, 3, mat.wall,  mat.roof2],
  [-35,  14, Math.PI / 2,  6, 6, 3.4, mat.wall2, mat.roof ],
  [ 12,  38, Math.PI,      6, 5, 3,   mat.wall,  mat.roof ],
  // northern quarter
  [-12,  48, Math.PI / 2,  6, 5, 3,   mat.wall,  mat.roof ],
  [ 12,  50, -Math.PI / 2, 6, 5, 3,   mat.wall2, mat.roof2],
  [-14,  58, Math.PI / 2,  7, 5, 3.2, mat.wall2, mat.roof ],
  [ 14,  60, -Math.PI / 2, 6, 5, 3,   mat.wall,  mat.roof2],
  // western quarter
  [-48, -12, 0,            6, 5, 3,   mat.wall2, mat.roof ],
  [-60, -12, 0,            7, 5, 3.2, mat.wall,  mat.roof2],
  [-46,  12, Math.PI,      6, 5, 3,   mat.wall,  mat.roof ],
  [-60,  12, Math.PI,      6, 6, 3.4, mat.wall2, mat.roof2],
  // homes above the market square
  [ 44,  22, Math.PI,      6, 5, 3,   mat.wall2, mat.roof ],
  [ 62,  22, Math.PI,      6, 5, 3,   mat.wall,  mat.roof2],
];
houseSpecs.forEach((s, i) => buildHouse(...s, variants[i % 3]));

// ---------- Market square businesses ----------
buildHouse(52,  14, Math.PI,       10, 8, 3.4, mat.shop,  mat.roof2, 'market', 'SUPERMARKET');
buildHouse(44, -12, 0,              7, 6, 3,   mat.rose,  mat.roof,  'hair',   'HAIRDRESSER');
buildHouse(60, -12, 0,              9, 7, 3.2, mat.brick, mat.roof2, 'tavern', 'THE THIRSTY TRAVELLER');
buildHouse(64,   6, -Math.PI / 2,   7, 6, 3,   mat.wall2, mat.roof,  'bakery', 'BAKERY');
buildHouse(40,   8, Math.PI / 2,    7, 6, 3,   mat.brick, mat.roof2, 'smith',  'BLACKSMITH');

// ---------- The big house, and the player's (teal — one of a kind in the village) ----------
// Both are built in homes-big.js.
HOMES.south(0, -62);
// The third chair and the set of plates/cups stay hidden until Dad's
// "threeplates" quest lays the table — see setThirdPlace(), called from dad.js.
let thirdChairGroup = null, dinnerPlatesGroup = null;
function setThirdPlace(shown) {
  if (thirdChairGroup) thirdChairGroup.visible = shown;
  if (dinnerPlatesGroup) dinnerPlatesGroup.visible = shown;
}
const pWallMat = new THREE.MeshLambertMaterial({ color: 0x2aa198 });
const pTrimMat = new THREE.MeshLambertMaterial({ color: 0xf2f2ea });
const pRoofMat = new THREE.MeshLambertMaterial({ color: 0x2a3d66, side: THREE.DoubleSide });

{
  const { chair, plates } = HOMES.mum(-46, -30);
  thirdChairGroup = chair;
  dinnerPlatesGroup = plates;
}
HOMES.finish();
