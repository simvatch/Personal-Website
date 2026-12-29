// setup.js — Renderer, lighting, materials, collision registry, ground, roads, doors
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// Make player-typed text safe to put in HTML
function esc(s) { return String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }

// ---------- Renderer / scene / camera ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ec8e8);
scene.fog = new THREE.Fog(0x9ec8e8, 110, 420); // the world runs out to the sports park now

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 600);
scene.add(camera); // so items held in hand (children of the camera) render

// ---------- Lighting ----------
scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x556b3e, 1.05));

const sun = new THREE.DirectionalLight(0xfff2d0, 1.5);
sun.position.set(40, 60, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -95;
sun.shadow.camera.right = 95;
sun.shadow.camera.top = 95;
sun.shadow.camera.bottom = -95;
sun.shadow.camera.far = 200;
scene.add(sun);

// ---------- Materials ----------
const mat = {
  grass:  new THREE.MeshLambertMaterial({ color: 0x6a9c48 }),
  path:   new THREE.MeshLambertMaterial({ color: 0xb59a6a }),
  wall:   new THREE.MeshLambertMaterial({ color: 0xe8dcc0 }),
  wall2:  new THREE.MeshLambertMaterial({ color: 0xd9c6a0 }),
  roof:   new THREE.MeshLambertMaterial({ color: 0xa8442e }),
  roof2:  new THREE.MeshLambertMaterial({ color: 0x7a4a30 }),
  wood:   new THREE.MeshLambertMaterial({ color: 0x6e4a2e }),
  woodD:  new THREE.MeshLambertMaterial({ color: 0x54371f }),
  woodL:  new THREE.MeshLambertMaterial({ color: 0x9c7a52 }),
  floor:  new THREE.MeshLambertMaterial({ color: 0x8a6a44 }),
  leaf:   new THREE.MeshLambertMaterial({ color: 0x3e7a34 }),
  leaf2:  new THREE.MeshLambertMaterial({ color: 0x4f8f3c }),
  stone:  new THREE.MeshLambertMaterial({ color: 0x8f8f8f }),
  stoneD: new THREE.MeshLambertMaterial({ color: 0x6f6f6f }),
  water:  new THREE.MeshLambertMaterial({ color: 0x3a6ea8 }),
  lamp:   new THREE.MeshBasicMaterial({ color: 0xffe9a0 }),
  metal:  new THREE.MeshLambertMaterial({ color: 0x3a3a3a }),
  steel:  new THREE.MeshLambertMaterial({ color: 0x98a2ac }),
  glass:  new THREE.MeshLambertMaterial({ color: 0x8fc4e0 }),
  white:  new THREE.MeshLambertMaterial({ color: 0xf2f2f0 }),
  cushion:new THREE.MeshLambertMaterial({ color: 0x7a4a55 }),
  rug:    new THREE.MeshLambertMaterial({ color: 0xa85c48 }),
  rugB:   new THREE.MeshLambertMaterial({ color: 0x4a6ea8 }),
  dark:   new THREE.MeshLambertMaterial({ color: 0x2a2a2a }),
  blanket:new THREE.MeshLambertMaterial({ color: 0xd94848 }),
  mattress:new THREE.MeshLambertMaterial({ color: 0x5c8fd9 }),
  toy:    new THREE.MeshLambertMaterial({ color: 0xe8a83c }),
  teddy:  new THREE.MeshLambertMaterial({ color: 0x8a5c34 }),
};

// ---------- Collision registry ----------
// Obstacles: AABB with a vertical range. Player is a vertical cylinder.
// Platforms: walkable tops (stairs, second floor).
const obstacles = [];
const platforms = [];
// Whole footprints of buildings people can walk into but horses cannot
const noHorses = [];
// The solid walls of buildings, and the floor plan inside them: nobody is seen,
// heard or spoken to through these (see sightBlocked in player.js)
const walls = [], rooms = [];
function addRoom(cx, cz, halfX, halfZ) {
  rooms.push({ minX: cx - halfX, maxX: cx + halfX, minZ: cz - halfZ, maxZ: cz + halfZ });
}
// Which building (x, z) is inside, if any
function roomAt(x, z) {
  return rooms.find(r => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);
}
function addNoHorses(cx, cz, halfX, halfZ) {
  noHorses.push({ minX: cx - halfX, maxX: cx + halfX, minZ: cz - halfZ, maxZ: cz + halfZ, minY: 0, maxY: 1e9 });
}
function addObstacle(cx, cz, halfX, halfZ, minY = 0, maxY = 1e9) {
  const o = { minX: cx - halfX, maxX: cx + halfX, minZ: cz - halfZ, maxZ: cz + halfZ, minY, maxY };
  obstacles.push(o);
  return o; // keep the handle to remove it again (minigame props are temporary)
}
function removeObstacle(o) {
  const i = obstacles.indexOf(o);
  if (i >= 0) obstacles.splice(i, 1);
}
function addPlatform(cx, cz, halfX, halfZ, topY) {
  platforms.push({ minX: cx - halfX, maxX: cx + halfX, minZ: cz - halfZ, maxZ: cz + halfZ, topY });
}
// Pyramid roofs are solid from above: concentric stepped platforms approximate
// the slope, so anyone falling onto a roof lands on it instead of dropping
// through into the rooms below. (hx/hz are the roof's base half-extents.)
function addRoofSteps(T, hx, hz, baseY, height, steps = 4) {
  for (let i = 0; i < steps; i++) {
    const f = (steps - i) / steps;
    T.addPlat(0, 0, hx * f, hz * f, baseY + (i / steps) * height);
  }
}
// Ceilings: solid undersides (floor slabs, roofs) that a jump may not pass through.
const ceilings = [];
function addCeiling(cx, cz, halfX, halfZ, botY) {
  ceilings.push({ minX: cx - halfX, maxX: cx + halfX, minZ: cz - halfZ, maxZ: cz + halfZ, botY });
}

// Local→world helper for house parts. House rotations are multiples of 90°,
// so local AABBs map to world AABBs.
function houseTransform(x, z, rotY) {
  const c = Math.round(Math.cos(rotY)), s = Math.round(Math.sin(rotY));
  const swap = s !== 0;
  return {
    toWorld(lx, lz) { return [x + lx * c + lz * s, z - lx * s + lz * c]; },
    addBox(lx, lz, hx, hz, minY = 0, maxY = 1e9) {
      const [wx, wz] = this.toWorld(lx, lz);
      return addObstacle(wx, wz, swap ? hz : hx, swap ? hx : hz, minY, maxY);
    },
    addWall(...box) { walls.push(this.addBox(...box)); },
    addPlat(lx, lz, hx, hz, topY) {
      const [wx, wz] = this.toWorld(lx, lz);
      addPlatform(wx, wz, swap ? hz : hx, swap ? hx : hz, topY);
    },
    addCeil(lx, lz, hx, hz, botY) {
      const [wx, wz] = this.toWorld(lx, lz);
      addCeiling(wx, wz, swap ? hz : hx, swap ? hx : hz, botY);
    },
  };
}

// ---------- Ground / paths ----------
// Ground with holes cut for the things that go below it: the well shaft, and
// the swimming pool basin out in the sports park (see sports.js, which builds
// the tiled tank that sits in this hole).
const POOL_HOLE = { x0: 170, x1: 190, z0: -36, z1: -24 };
const groundShape = new THREE.Shape();
groundShape.moveTo(-300, -300);
groundShape.lineTo(300, -300);
groundShape.lineTo(300, 300);
groundShape.lineTo(-300, 300);
const wellHole = new THREE.Path();
wellHole.absarc(0, 0, 1.3, 0, Math.PI * 2, true);
groundShape.holes.push(wellHole);
{
  // the ground plane lies in XY before being laid flat, so z maps to -y here
  const h = new THREE.Path();
  h.moveTo(POOL_HOLE.x0, -POOL_HOLE.z0);
  h.lineTo(POOL_HOLE.x0, -POOL_HOLE.z1);
  h.lineTo(POOL_HOLE.x1, -POOL_HOLE.z1);
  h.lineTo(POOL_HOLE.x1, -POOL_HOLE.z0);
  groundShape.holes.push(h);
}
// Seamless mottled lawn: two sizes mixed up close, fading to one even green far away
const lawnMat = (() => {
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d');
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#6a9c48'; c.fillRect(0, 0, S, S);
  const spot = (x, y, r, col) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x + ox + r < 0 || x + ox - r > S || y + oy + r < 0 || y + oy - r > S) continue;
      const f = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      f.addColorStop(0, col + '0.3)'); f.addColorStop(1, col + '0)');
      c.fillStyle = f;
      c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  };
  for (let i = 0; i < 70; i++) spot(rnd() * S, rnd() * S, 32 + rnd() * 68, i % 2 ? 'rgba(70,122,44,' : 'rgba(146,178,86,');
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = i % 2 ? 'rgba(62,104,38,0.3)' : 'rgba(158,192,98,0.28)';
    c.fillRect(rnd() * S, rnd() * S, 1.3, 2 + rnd() * 5);
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / 9, 1 / 9);
  map.anisotropy = 4;
  const m = new THREE.MeshLambertMaterial({ map });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb *= 0.35 + 0.65 * texture2D(map, vMapUv * 0.137 + 0.31).g / 0.33;
      vec3 even = texture2D(map, vMapUv, 16.0).rgb;
      even *= 0.35 + 0.65 * even.g / 0.33;
      diffuseColor.rgb = mix(diffuseColor.rgb, even, 0.92 * smoothstep(20.0, 95.0, length(vViewPosition)));`);
  };
  return m;
})();
const ground = new THREE.Mesh(new THREE.ShapeGeometry(groundShape, 24), lawnMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function addPath(x, z, w, d, rotY = 0) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat.path);
  p.rotation.x = -Math.PI / 2;
  p.rotation.z = rotY;
  p.position.set(x, 0.02, z);
  p.receiveShadow = true;
  scene.add(p);
}
// Plaza (with the same hole cut out so the well shaft shows through)
{
  const plazaShape = new THREE.Shape();
  plazaShape.moveTo(-9, -9);
  plazaShape.lineTo(9, -9);
  plazaShape.lineTo(9, 9);
  plazaShape.lineTo(-9, 9);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 1.3, 0, Math.PI * 2, true);
  plazaShape.holes.push(hole);
  const plaza = new THREE.Mesh(new THREE.ShapeGeometry(plazaShape, 24), mat.path);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.02;
  plaza.receiveShadow = true;
  scene.add(plaza);
}
addPath(0, -32, 4, 46);
addPath(0, 32, 4, 46);
addPath(-32, 0, 4, 46, Math.PI / 2);
addPath(32, 0, 4, 46, Math.PI / 2);
addPath(0, -57, 3.4, 8); // lane extension to the big house
addPath(0, 60, 4, 16);              // north lane extension (new houses)
addPath(-60, 0, 4, 16, Math.PI / 2); // west lane extension (new houses)
addPath(52, 0, 20, 20);             // market square (east end of the lane)

// ---------- Ring road around the village ----------
const ROAD = { x0: -72, x1: 74, z0: -74, z1: 74 };
const roadMat = new THREE.MeshLambertMaterial({ color: 0x3d3d42 });
const roadRects = []; // drivable asphalt for the player's sports car
function addRoad(x, z, w, d, y = 0.015) {
  const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
  r.rotation.x = -Math.PI / 2;
  r.position.set(x, y, z);
  r.receiveShadow = true;
  scene.add(r);
  roadRects.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
}
addRoad((ROAD.x0 + ROAD.x1) / 2, ROAD.z0, ROAD.x1 - ROAD.x0 + 6, 6);
addRoad((ROAD.x0 + ROAD.x1) / 2, ROAD.z1, ROAD.x1 - ROAD.x0 + 6, 6);
addRoad(ROAD.x0, 0, 6, ROAD.z1 - ROAD.z0 - 6);
addRoad(ROAD.x1, 0, 6, ROAD.z1 - ROAD.z0 - 6);
// centre-line dashes
const dashMat = new THREE.MeshBasicMaterial({ color: 0xd8d8c0 });
function addDash(x, z, alongX) {
  const dsh = new THREE.Mesh(new THREE.PlaneGeometry(alongX ? 2 : 0.14, alongX ? 0.14 : 2), dashMat);
  dsh.rotation.x = -Math.PI / 2;
  dsh.position.set(x, 0.03, z);
  scene.add(dsh);
}
for (let x = ROAD.x0 + 4; x < ROAD.x1 - 2; x += 6) { addDash(x, ROAD.z0, true); addDash(x, ROAD.z1, true); }
for (let z = ROAD.z0 + 6; z < ROAD.z1 - 4; z += 6) { addDash(ROAD.x0, z, false); addDash(ROAD.x1, z, false); }
// connectors from the village lanes out to the ring road
addPath(0, 70, 4, 6);
addPath(0, -69, 4, 6);
addPath(67, 0, 4, 10, Math.PI / 2);
addPath(-68, 0, 4, 6, Math.PI / 2);

// ---------- Inner village ring + entry roads ----------
const INNER = { x0: -28, x1: 28, z0: -28, z1: 28 };
addRoad((INNER.x0 + INNER.x1) / 2, INNER.z0, INNER.x1 - INNER.x0 + 6, 6);
addRoad((INNER.x0 + INNER.x1) / 2, INNER.z1, INNER.x1 - INNER.x0 + 6, 6);
addRoad(INNER.x0, 0, 6, INNER.z1 - INNER.z0 - 6);
addRoad(INNER.x1, 0, 6, INNER.z1 - INNER.z0 - 6);
for (let x = INNER.x0 + 4; x < INNER.x1 - 2; x += 6) { addDash(x, INNER.z0, true); addDash(x, INNER.z1, true); }
for (let z = INNER.z0 + 6; z < INNER.z1 - 4; z += 6) { addDash(INNER.x0, z, false); addDash(INNER.x1, z, false); }
// entry roads linking the outer ring to the inner ring / market
addRoad(0, 51, 6, 40, 0.025);   // north entry (paves over the lane)
addRoad(-22, -50, 6, 42);       // south-west entry
addRoad(36.5, 0, 11, 6, 0.025); // east entry: inner ring to market square
addRoad(66.5, 0, 9, 6, 0.025);  // east entry: market square to ring
addRoad(-50, 0, 38, 6, 0.025);  // west entry (paves over the lane)
for (let z = 35; z <= 67; z += 6) addDash(0, z, false);
for (let z = -35; z >= -67; z -= 6) addDash(-22, z, false);
for (let x = -35; x >= -65; x -= 6) addDash(x, 0, true);

// ---------- Crosswalks ----------
const zebraMat = new THREE.MeshBasicMaterial({ color: 0xe8e8e8 });
function addCrosswalk(cx, cz, roadAlongX) {
  for (let o = -2.6; o <= 2.61; o += 0.74) {
    const bar = new THREE.Mesh(
      new THREE.PlaneGeometry(roadAlongX ? 2.6 : 0.45, roadAlongX ? 0.45 : 2.6), zebraMat);
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(roadAlongX ? cx : cx + o, 0.032, roadAlongX ? cz + o : cz);
    scene.add(bar);
  }
}
addCrosswalk(0, -28, true);  addCrosswalk(0, 28, true);
addCrosswalk(28, 0, false);  addCrosswalk(-28, 0, false);
addCrosswalk(0, -74, true);  addCrosswalk(0, 74, true);
addCrosswalk(74, 0, false);  addCrosswalk(-72, 0, false);

// ---------- Traffic lights ----------
const lampMats = {
  rOn: new THREE.MeshBasicMaterial({ color: 0xff3020 }), rOff: new THREE.MeshBasicMaterial({ color: 0x481410 }),
  yOn: new THREE.MeshBasicMaterial({ color: 0xffc020 }), yOff: new THREE.MeshBasicMaterial({ color: 0x483810 }),
  gOn: new THREE.MeshBasicMaterial({ color: 0x30e040 }), gOff: new THREE.MeshBasicMaterial({ color: 0x104818 }),
};
const lightUnits = [];
function buildTrafficLight(x, z) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.0, 8), mat.metal);
  pole.position.set(x, 1.5, z);
  pole.castShadow = true;
  scene.add(pole);
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.26), mat.dark);
  housing.position.set(x, 3.2, z);
  scene.add(housing);
  const unit = {};
  const ys = { r: 3.42, y: 3.2, g: 2.98 };
  for (const k of ['r', 'y', 'g']) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), lampMats[k + 'Off']);
    lamp.position.set(x, ys[k], z);
    scene.add(lamp);
    unit[k] = lamp;
  }
  lightUnits.push(unit);
  addObstacle(x, z, 0.12, 0.12);
}
for (const [lx, lz] of [[3.2, -24.8], [31.2, 3.2], [3.2, 31.2], [-24.8, 3.2],
                        [3.2, -70.8], [77.2, 3.2], [3.2, 77.2], [-68.8, 3.2]])
  buildTrafficLight(lx, lz);
function setLightVisuals(phase) {
  for (const u of lightUnits) {
    u.r.material = phase === 'red' ? lampMats.rOn : lampMats.rOff;
    u.y.material = phase === 'yellow' ? lampMats.yOn : lampMats.yOff;
    u.g.material = phase === 'green' ? lampMats.gOn : lampMats.gOff;
  }
}

// ---------- Doors (swing open when approached) ----------
const doors = [];
const spinners = []; // meshes that slowly rotate (barber pole)
const swingers = []; // pivots that sway gently (hanging shop signs)
