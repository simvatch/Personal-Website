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

// ---------- Shop signs & goods ----------
const goodsMats = [0xd94848, 0x48a848, 0xd9a03c, 0x4878c8, 0xe8e8e8, 0x8a5ca8]
  .map(c => new THREE.MeshLambertMaterial({ color: c }));

mat.glassC = new THREE.MeshLambertMaterial({ color: 0xd8ecf4, transparent: true, opacity: 0.35 });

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

// ---------- Enterable house builder (single story) ----------
// The plain homes, each with a look of its own, are built in homes-build.js
let homesBuilt = 0;
function buildHouse(x, z, rotY) { HOMES.home(homesBuilt++, x, z, rotY); }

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
// (shops.js, shops-town.js)
for (const id of ['market', 'hair', 'tavern', 'bakery', 'smith']) SHOPS.put(id);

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
