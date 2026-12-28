// world.js — Garage + drivable car, well, nature, traffic and buses
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ---------- Player car types (garage sports car + the car-park fleet) ----------
// All types share the same footprint physics; forward is +z (matches driving math).
// eyeY sits just ABOVE each car's tallest roof piece (like the sports car's
// 1.15 over its 0.83 cabin) so the view is never inside glass or roof panels
const CAR_TYPES = {
  sports:    { name: 'sports car',   body: '#e02020', eyeY: 1.15 },
  family:    { name: 'family car',   body: '#3c78c8', eyeY: 1.4 },
  suv:       { name: 'SUV',          body: '#3c8a50', eyeY: 2.0 },
  van:       { name: 'van',          body: '#d9a03c', eyeY: 1.85 },
  pickup:    { name: 'pickup truck', body: '#8a5ca8', eyeY: 1.7 },
  taxi:      { name: 'taxi',         body: '#f0c020', eyeY: 1.4 },
  limo:      { name: 'limousine',    body: '#141418', eyeY: 1.4 },
  jeep:      { name: 'jeep',         body: '#5a6a34', eyeY: 1.65 },
  hatchback: { name: 'hatchback',    body: '#d94a7a', eyeY: 1.25 },
  buggy:     { name: 'dune buggy',   body: '#ff7a1a', eyeY: 1.05 },
};
function carEyeY(type) { return (CAR_TYPES[type] || CAR_TYPES.sports).eyeY; }

function makeCarMesh(type = 'sports', cols = {}) {
  const def = CAR_TYPES[type] || CAR_TYPES.sports;
  const bodyM = new THREE.MeshLambertMaterial({ color: cols.body || def.body });
  const trimM = new THREE.MeshLambertMaterial({ color: cols.trim || '#f2f2f0' });
  const wheelM = new THREE.MeshLambertMaterial({ color: cols.wheel || '#232323' });
  const g = new THREE.Group();
  const box = (m2, w, h, d, x, y, z) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m2);
    b.position.set(x, y, z);
    b.castShadow = true;
    g.add(b);
    return b;
  };
  const wheel = (x, z, r) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.18, 12), wheelM);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, r, z);
    g.add(w);
  };
  const lights = (y, z) => {
    for (const hx of [-0.4, 0.4]) box(mat.lamp, 0.18, 0.07, 0.05, hx, y, z);
  };
  if (type === 'family') {
    box(bodyM, 1.35, 0.5, 2.9, 0, 0.5, 0);
    box(mat.glass, 1.15, 0.36, 1.4, 0, 0.92, -0.15);
    box(trimM, 1.2, 0.06, 1.5, 0, 1.13, -0.15);
    for (const [wx, wz] of [[-0.7, -1], [0.7, -1], [-0.7, 1], [0.7, 1]]) wheel(wx, wz, 0.26);
    lights(0.55, 1.47);
  } else if (type === 'suv') {
    box(bodyM, 1.5, 0.75, 2.9, 0, 0.75, 0);
    box(mat.glass, 1.35, 0.5, 2.0, 0, 1.35, -0.2);
    box(bodyM, 1.4, 0.1, 2.1, 0, 1.63, -0.2);
    for (const rx of [-0.55, 0.55]) box(trimM, 0.07, 0.07, 1.9, rx, 1.72, -0.2);
    for (const [wx, wz] of [[-0.78, -1], [0.78, -1], [-0.78, 1], [0.78, 1]]) wheel(wx, wz, 0.3);
    lights(0.85, 1.47);
  } else if (type === 'van') {
    box(bodyM, 1.5, 1.1, 3.3, 0, 0.95, 0);
    box(mat.glass, 1.3, 0.5, 0.08, 0, 1.3, 1.66);
    box(mat.glass, 1.52, 0.4, 1.6, 0, 1.3, 0.2);
    box(trimM, 1.52, 0.1, 3.3, 0, 1.55, 0);
    for (const [wx, wz] of [[-0.78, -1.15], [0.78, -1.15], [-0.78, 1.15], [0.78, 1.15]]) wheel(wx, wz, 0.28);
    lights(0.65, 1.67);
  } else if (type === 'pickup') {
    box(bodyM, 1.4, 0.85, 1.3, 0, 0.8, 0.7);
    box(bodyM, 1.4, 0.45, 0.8, 0, 0.6, 1.5);
    box(mat.glass, 1.25, 0.35, 0.9, 0, 1.3, 0.6);
    // the bed runs right up to the back of the cab — one connected truck
    box(bodyM, 1.4, 0.12, 1.85, 0, 0.5, -0.85);
    for (const sx of [-0.66, 0.66]) box(trimM, 0.08, 0.35, 1.85, sx, 0.72, -0.85);
    box(trimM, 1.4, 0.35, 0.08, 0, 0.72, -1.74);
    for (const [wx, wz] of [[-0.75, -1.1], [0.75, -1.1], [-0.75, 1.1], [0.75, 1.1]]) wheel(wx, wz, 0.28);
    lights(0.65, 1.87);
  } else if (type === 'taxi') {
    box(bodyM, 1.35, 0.5, 2.9, 0, 0.5, 0);
    box(mat.glass, 1.15, 0.36, 1.4, 0, 0.92, -0.15);
    box(trimM, 1.2, 0.06, 1.5, 0, 1.13, -0.15);
    box(mat.dark, 0.36, 0.12, 0.24, 0, 1.19, -0.15);           // roof light box
    for (const [wx, wz] of [[-0.7, -1], [0.7, -1], [-0.7, 1], [0.7, 1]]) wheel(wx, wz, 0.26);
    lights(0.55, 1.47);
  } else if (type === 'limo') {
    box(bodyM, 1.4, 0.48, 4.2, 0, 0.5, 0);
    box(mat.glass, 1.2, 0.32, 3.0, 0, 0.9, -0.1);
    box(trimM, 1.25, 0.06, 3.1, 0, 1.09, -0.1);
    for (const [wx, wz] of [[-0.72, -1.7], [0.72, -1.7], [-0.72, -0.2], [0.72, -0.2],
                            [-0.72, 1.3], [0.72, 1.3]]) wheel(wx, wz, 0.27);
    lights(0.55, 2.17);
  } else if (type === 'jeep') {
    box(bodyM, 1.4, 0.55, 2.6, 0, 0.62, 0);
    box(bodyM, 1.3, 0.3, 0.5, 0, 0.95, 1.15);                  // low windscreen frame
    box(mat.glass, 1.1, 0.32, 0.06, 0, 0.98, 1.0);
    for (const rx of [-0.58, 0.58])                            // roll bar
      box(trimM, 0.08, 0.65, 0.08, rx, 1.15, 0.2);
    box(trimM, 1.2, 0.08, 0.08, 0, 1.45, 0.2);
    box(mat.dark, 0.4, 0.4, 0.1, 0, 0.65, -1.35);              // spare wheel on the back
    for (const [wx, wz] of [[-0.72, -1.0], [0.72, -1.0], [-0.72, 1.0], [0.72, 1.0]]) wheel(wx, wz, 0.32);
    lights(0.55, 1.35);
  } else if (type === 'hatchback') {
    box(bodyM, 1.25, 0.48, 2.1, 0, 0.48, 0);
    box(mat.glass, 1.08, 0.32, 1.2, 0, 0.86, -0.05);
    box(trimM, 1.1, 0.05, 1.3, 0, 1.03, -0.05);
    for (const [wx, wz] of [[-0.65, -0.72], [0.65, -0.72], [-0.65, 0.72], [0.65, 0.72]]) wheel(wx, wz, 0.24);
    lights(0.5, 1.07);
  } else if (type === 'buggy') {
    box(bodyM, 1.15, 0.28, 1.9, 0, 0.34, 0);                   // low open tub, no roof
    for (const rx of [-0.5, 0.5]) {                            // tube roll cage
      box(trimM, 0.06, 0.55, 0.06, rx, 0.66, 0.35);
      box(trimM, 0.06, 0.55, 0.06, rx, 0.66, -0.55);
    }
    box(trimM, 1.05, 0.06, 0.06, 0, 0.93, 0.35);
    box(trimM, 1.05, 0.06, 0.06, 0, 0.93, -0.55);
    for (const [wx, wz] of [[-0.66, -0.82], [0.66, -0.82], [-0.66, 0.82], [0.66, 0.82]]) wheel(wx, wz, 0.3);
    lights(0.34, 0.97);
  } else { // sports
    box(bodyM, 1.3, 0.34, 2.6, 0, 0.37, 0);
    box(bodyM, 1.24, 0.2, 0.8, 0, 0.3, 1.65);
    box(mat.glass, 1.05, 0.3, 1.15, 0, 0.68, -0.1);
    box(trimM, 1.25, 0.05, 0.3, 0, 0.78, -1.25);
    for (const spx of [-0.45, 0.45])
      fbox(g, 0.06, 0.2, 0.08, mat.dark, spx, 0.63, -1.25);
    for (const [wx, wz] of [[-0.68, -0.95], [0.68, -0.95], [-0.68, 0.95], [0.68, 0.95]]) wheel(wx, wz, 0.24);
    lights(0.36, 2.03);
  }
  return g;
}

// ---------- Drivable cars (shared world objects) ----------
// Every drivable car is one shared entity: whoever claims it first drives it,
// and it leaves its spot on every player's screen. playerCar points at the
// car I'm currently driving (null when on foot).
const worldCars = [];
let playerCar = null;
let driving = false;

function syncCar(c) {
  c.mesh.position.set(c.x, 0, c.z);
  c.mesh.rotation.y = c.yaw;
  // keep the walk-blocking obstacle under the car (AABB of the rotated body)
  const s = Math.abs(Math.sin(c.yaw)), co = Math.abs(Math.cos(c.yaw));
  const hx = 0.78 * co + 1.75 * s, hz = 0.78 * s + 1.75 * co;
  const o = c.obstacle;
  o.minX = c.x - hx; o.maxX = c.x + hx;
  o.minZ = c.z - hz; o.maxZ = c.z + hz;
}

function addWorldCar(type, x, z, yaw) {
  const c = { type, x, z, yaw, speed: 0, cols: {}, driver: null,
              mesh: makeCarMesh(type),
              obstacle: { minX: 0, maxX: 0, minZ: 0, maxZ: 0, minY: 0, maxY: 1.1 } };
  scene.add(c.mesh);
  obstacles.push(c.obstacle);
  worldCars.push(c);
  syncCar(c);
  return c;
}

// Temporary cars (the race grid) are taken back out of the world afterwards.
function removeWorldCar(c) {
  scene.remove(c.mesh);
  removeObstacle(c.obstacle);
  const i = worldCars.indexOf(c);
  if (i >= 0) worldCars.splice(i, 1);
}

function rebuildCarMesh(c) {
  scene.remove(c.mesh);
  c.mesh = makeCarMesh(c.type, c.cols);
  scene.add(c.mesh);
  syncCar(c);
}

// The car may only move where all four corners sit on asphalt
// (union of the road rectangles, so junction overlaps stay drivable).
function carOnRoad(x, z, yaw) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  for (const [f, l] of [[1.5, 0.65], [1.5, -0.65], [-1.5, 0.65], [-1.5, -0.65]]) {
    const px = x + s * f + c * l;
    const pz = z + c * f - s * l;
    let on = false;
    for (const r of roadRects)
      if (px >= r.minX && px <= r.maxX && pz >= r.minZ && pz <= r.maxZ) { on = true; break; }
    if (!on) return false;
  }
  return true;
}

// AI traffic is solid: true when the car at (x,z) would overlap a vehicle body.
// Uses each vehicle's oriented box (long axis +x, rotated by its yaw) so you can
// pass close alongside stopped traffic without phantom collisions.
function hitsTraffic(x, z) {
  for (const v of vehicles) {
    if (v.hidden) continue;
    const dx = x - v.mesh.position.x, dz = z - v.mesh.position.z;
    const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw);
    const lx = dx * cy - dz * sy, lz = dx * sy + dz * cy;
    const qx = Math.max(0, Math.abs(lx) - (v.isBus ? 2.35 : 1.0));
    const qz = Math.max(0, Math.abs(lz) - (v.isBus ? 0.65 : 0.55));
    if (qx * qx + qz * qz < 1.1 * 1.1) return true;
  }
  return false;
}

// The other world cars are solid too — point-vs-oriented-box like hitsTraffic.
// Player cars face +z at yaw 0 (unlike AI traffic, which faces +x).
function carBoxHit(x, z, cx, cz, cyaw) {
  const dx = x - cx, dz = z - cz;
  const s = Math.sin(cyaw), co = Math.cos(cyaw);
  const lz = s * dx + co * dz, lx = co * dx - s * dz; // local forward / lateral
  const qx = Math.max(0, Math.abs(lx) - 0.9), qz = Math.max(0, Math.abs(lz) - 1.9);
  return qx * qx + qz * qz < 1.0;
}
function hitsWorldCars(x, z, except) {
  for (const c of worldCars) {
    if (c === except) continue;
    if (carBoxHit(x, z, c.x, c.z, c.yaw)) return true;
  }
  return false;
}

function updateDriving(dt) {
  const c = playerCar;
  const throttle = moveForward();
  const steer = moveSide();
  if (throttle) c.speed += throttle * 10 * dt;
  else c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 7 * dt);
  c.speed = Math.max(-5, Math.min(14, c.speed));

  // safety valves: if already off-road or overlapping something, allow moving out of it
  const offRoad = !carOnRoad(c.x, c.z, c.yaw);
  const inTraffic = hitsTraffic(c.x, c.z) || hitsWorldCars(c.x, c.z, c);
  const blocked = (px, pz) => hitsTraffic(px, pz) || hitsWorldCars(px, pz, c);
  const ok = (px, pz, py) => (offRoad || carOnRoad(px, pz, py)) && (inTraffic || !blocked(px, pz));

  let dy = 0;
  if (steer && Math.abs(c.speed) > 0.1)
    dy = -steer * 2.6 * Math.max(0.4, Math.min(1, Math.abs(c.speed) / 4)) * dt;

  let moved = false;
  if (dy) {
    // prefer the turning arc; if it doesn't fit, pivot in place; if even that is
    // blocked (flush against an edge), nudge sideways until the rotation fits —
    // steering must never go dead
    const tx = c.x + Math.sin(c.yaw + dy) * c.speed * dt;
    const tz = c.z + Math.cos(c.yaw + dy) * c.speed * dt;
    if (ok(tx, tz, c.yaw + dy)) { c.x = tx; c.z = tz; moved = true; c.yaw += dy; yaw += dy; }
    else {
      let px = c.x, pz = c.z, fits = ok(c.x, c.z, c.yaw + dy);
      if (!fits) {
        const perp = [[Math.cos(c.yaw), -Math.sin(c.yaw)], [-Math.cos(c.yaw), Math.sin(c.yaw)]];
        outer: for (const n of [0.1, 0.2, 0.35]) {
          for (const [ux, uz] of perp) {
            if (ok(c.x + ux * n, c.z + uz * n, c.yaw + dy)) {
              px = c.x + ux * n; pz = c.z + uz * n; fits = true; break outer;
            }
          }
        }
      }
      if (fits) { c.x = px; c.z = pz; c.yaw += dy; yaw += dy; }
    }
  }
  if (!moved) {
    const nx = c.x + Math.sin(c.yaw) * c.speed * dt;
    const nz = c.z + Math.cos(c.yaw) * c.speed * dt;
    if (ok(nx, nz, c.yaw)) { c.x = nx; c.z = nz; }
    else if (ok(nx, c.z, c.yaw)) { c.x = nx; c.speed *= 0.9; } // slide along the edge
    else if (ok(c.x, nz, c.yaw)) { c.z = nz; c.speed *= 0.9; }
    else c.speed = 0; // hard stop — steering stays live so you can turn away
  }
  syncCar(c);
}

function buildGarage(x, z) {
  const T = houseTransform(x, z, 0);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  scene.add(g);
  const w = 4.5, d = 6, t = 0.18, h = 2.7;
  const fz2 = d / 2 - t / 2;
  function wallBox(wid, hei, dep, lx, ly, lz, collide = true) {
    const b = fbox(g, wid, hei, dep, pWallMat, lx, ly, lz);
    if (collide) T.addBox(lx, lz, wid / 2, dep / 2, 0, h); // capped so the roof above is walkable
    return b;
  }
  // front wall with a wide garage opening
  wallBox(0.65, h, t, -1.925, h / 2, fz2);
  wallBox(0.65, h, t,  1.925, h / 2, fz2);
  wallBox(3.2, h - 2.2, t, 0, 2.2 + (h - 2.2) / 2, fz2, false);
  // east + back walls (west side adjoins the house)
  wallBox(t, h, d, w / 2 - t / 2, h / 2, 0);
  wallBox(w, h, t, 0, h / 2, -fz2);
  // flat roof + trim
  fbox(g, w + 0.4, 0.16, d + 0.4, pRoofMat, 0, h + 0.08, 0);
  T.addCeil(0, 0, w / 2, d / 2, h);
  T.addPlat(0, 0, (w + 0.4) / 2, (d + 0.4) / 2, h + 0.16); // flat roof is solid from above
  fbox(g, w + 0.44, 0.16, 0.12, pTrimMat, 0, h - 0.1, fz2 + t / 2);
  // concrete floor
  const gf = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, d - 0.2), mat.stoneD);
  gf.rotation.x = -Math.PI / 2;
  gf.position.y = 0.032;
  gf.receiveShadow = true;
  g.add(gf);
  // rolled-up door drum above the opening
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.2, 10), mat.metal);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 2.32, fz2 - 0.18);
  g.add(drum);
  // the sports car, parked nose-out — press E to drive it (first come, first served!)
  addWorldCar('sports', x + 0.1, z - 0.4, 0);
  // the garage floor counts as drivable so the car can pull out onto the driveway
  roadRects.push({ minX: x - 1.9, maxX: x + 1.9, minZ: z - 2.7, maxZ: z + 3.5 });
}
buildGarage(-39.25, -30);
// driveway from the garage to the west road + walkway from the porch to the driveway
addRoad(-39.25, -15, 4, 24.5, 0.018);
addPath(-42.6, -25, 6.5, 2.2);

// ---------- Well (real shaft: hole in the ground, water at the bottom) ----------
{
  const well = new THREE.Group();
  const stoneOpen = new THREE.MeshLambertMaterial({ color: 0x8f8f8f, side: THREE.DoubleSide });
  const shaftMat  = new THREE.MeshLambertMaterial({ color: 0x55524c, side: THREE.DoubleSide });
  const deepWater = new THREE.MeshLambertMaterial({ color: 0x2e5f92 });

  // outer stone ring (open-ended so you can look down inside)
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.52, 1.0, 14, 1, true), stoneOpen);
  outer.position.y = 0.5;
  outer.castShadow = outer.receiveShadow = true;
  well.add(outer);
  // flat rim on top of the ring
  const rim = new THREE.Mesh(new THREE.RingGeometry(1.26, 1.5, 14), mat.stoneD);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 1.0;
  well.add(rim);
  // shaft wall descending below ground level
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 3.6, 14, 1, true), shaftMat);
  shaft.position.y = -0.8;
  well.add(shaft);
  // water at the bottom of the shaft
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.28, 14), deepWater);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -2.3;
  well.add(water);

  // posts, crossbar, rope and hanging pail, roof
  for (const sx of [-1.2, 1.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), mat.wood);
    post.position.set(sx, 1.6, 0);
    post.castShadow = true;
    well.add(post);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), mat.woodD);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 2.55;
  well.add(bar);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.15, 6),
                              new THREE.MeshLambertMaterial({ color: 0xb8a878 }));
  rope.position.y = 1.98;
  well.add(rope);
  const pail = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.2, 10), mat.wood);
  pail.position.y = 1.32;
  pail.castShadow = true;
  well.add(pail);
  const wroof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1, 4), mat.roof2);
  wroof.position.y = 3.1;
  wroof.rotation.y = Math.PI / 4;
  wroof.castShadow = true;
  well.add(wroof);
  scene.add(well);
  addObstacle(0, 0, 1.6, 1.6);
}

// ---------- Trees ----------
function buildTree(x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.3 * s, 2.2 * s, 7), mat.wood);
  trunk.position.y = 1.1 * s;
  trunk.castShadow = true;
  g.add(trunk);
  const leafMat = Math.random() > 0.5 ? mat.leaf : mat.leaf2;
  const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 * s, 0), leafMat);
  c1.position.y = 3.0 * s;
  c1.castShadow = true;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 * s, 0), leafMat);
  c2.position.set(0.7 * s, 2.4 * s, 0.4 * s);
  c2.castShadow = true;
  g.add(c2);
  g.position.set(x, 0, z);
  g.rotation.y = Math.random() * Math.PI * 2;
  scene.add(g);
  addObstacle(x, z, 0.45 * s, 0.45 * s);
}
const treeSpots = [
  [-22, -6], [-24, 7], [22, -7], [24, 8], [-7, -24], [8, -22], [-8, 24], [7, 22],
  [-24, -24], [22, -22], [-23, 23], [24, 24], [-44, -5], [45, 6], [-6, -46], [5, 44],
  [-33, -37], [42, -30], [-38, 32], [40, 34], [-27, -45], [22, -46], [-24, 44], [20, 46],
  [-50, 15], [52, -14], [14, -52], [-15, 52], [-8, -58], [8, -60],
  [70, 14], [79, -16], [68, -18], [80, 6], [36, -18],
  [-6, 66], [7, 68], [-18, 64], [-66, 6], [-68, -8], [-54, 18],
];
for (const [x, z] of treeSpots) buildTree(x, z, 0.85 + Math.random() * 0.5);

// ---------- Fences ----------
function buildFence(x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const n = Math.max(2, Math.round(len / 2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), mat.woodD);
    post.position.set(x1 + dx * t, 0.55, z1 + dz * t);
    post.castShadow = true;
    scene.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.1), mat.wood);
  rail.position.set((x1 + x2) / 2, 0.85, (z1 + z2) / 2);
  rail.rotation.y = -Math.atan2(dz, dx);
  rail.castShadow = true;
  scene.add(rail);
  addObstacle((x1 + x2) / 2, (z1 + z2) / 2, Math.abs(dx) / 2 + 0.15, Math.abs(dz) / 2 + 0.15, 0, 1.2);
}
buildFence(-9, -10, -9, -19);
buildFence(9, -10, 9, -19);
buildFence(-9, 10, -9, 19);
buildFence(9, 10, 9, 19);
buildFence(-10, -9, -19, -9);
buildFence(10, 9, 19, 9);

// ---------- Lamp posts ----------
function buildLamp(x, z) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3, 8), mat.metal);
  pole.position.set(x, 1.5, z);
  pole.castShadow = true;
  scene.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), mat.lamp);
  head.position.set(x, 3.1, z);
  scene.add(head);
  const glow = new THREE.PointLight(0xffdf90, 6, 12, 2);
  glow.position.set(x, 3, z);
  scene.add(glow);
  addObstacle(x, z, 0.15, 0.15);
}
buildLamp(-8, -8);
buildLamp(8, 8);
buildLamp(8, -8);
buildLamp(-8, 8);
buildLamp(45, -5);
buildLamp(59, 5);

// ---------- Crates ----------
function buildCrate(x, z, s = 0.9) {
  const c = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat.wood);
  c.position.set(x, s / 2, z);
  c.rotation.y = Math.random() * 0.8;
  c.castShadow = c.receiveShadow = true;
  scene.add(c);
  addObstacle(x, z, s * 0.6, s * 0.6, 0, s);
}
buildCrate(-11.5, -12);
buildCrate(-10.8, -12.6, 0.7);
buildCrate(17.2, -12.2);
buildCrate(13, 12.5, 0.8);
buildCrate(-15.5, 33.8);

// ---------- Traffic: cars and buses on the ring road ----------
// Routes: rectangular loops with crossing (traffic light) and bus-stop distances
function makeRoute(R, crossings, stops) {
  const L1 = R.x1 - R.x0, L2 = R.z1 - R.z0;
  return { R, L1, L2, PERIM: 2 * (L1 + L2), crossings, stops };
}
const outerRoute = makeRoute(ROAD, [72, 220, 368, 514], [76, 226.5, 361, 508]);
const innerRoute = makeRoute(INNER, [28, 84, 140, 196], [36, 132]);

// position + segment direction at distance s along a ring (counter-clockwise)
function ringPos(route, s) {
  const { R, L1, L2, PERIM } = route;
  s = ((s % PERIM) + PERIM) % PERIM;
  if (s < L1) return { x: R.x0 + s, z: R.z0, dx: 1, dz: 0 };
  s -= L1;
  if (s < L2) return { x: R.x1, z: R.z0 + s, dx: 0, dz: 1 };
  s -= L2;
  if (s < L1) return { x: R.x1 - s, z: R.z1, dx: -1, dz: 0 };
  s -= L1;
  return { x: R.x0, z: R.z1 - s, dx: 0, dz: -1 };
}

function makeCar(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 0.95),
                              new THREE.MeshLambertMaterial({ color }));
  body.position.y = 0.55;
  body.castShadow = true;
  g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.45, 0.85), mat.glass);
  cabin.position.set(-0.15, 1.0, 0);
  cabin.castShadow = true;
  g.add(cabin);
  for (const [wx, wz] of [[-0.6, -0.45], [-0.6, 0.45], [0.6, -0.45], [0.6, 0.45]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 10), mat.dark);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.22, wz);
    g.add(wheel);
  }
  for (const hz of [-0.28, 0.28]) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.14), mat.lamp);
    light.position.set(0.96, 0.55, hz);
    g.add(light);
  }
  return g;
}

function makeBus(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.6, 1.15),
                              new THREE.MeshLambertMaterial({ color }));
  body.position.y = 1.05;
  body.castShadow = true;
  g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.25, 1.17), mat.white);
  roof.position.y = 1.95;
  g.add(roof);
  const windows = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.5, 1.17), mat.glass);
  windows.position.set(-0.3, 1.45, 0);
  g.add(windows);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.95), mat.glass);
  windshield.position.set(2.31, 1.45, 0);
  g.add(windshield);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.6), mat.white);
  board.position.set(2.32, 1.85, 0);
  g.add(board);
  for (const [wx, wz] of [[-1.6, -0.55], [-1.6, 0.55], [1.6, -0.55], [1.6, 0.55]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 10), mat.dark);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.3, wz);
    g.add(wheel);
  }
  for (const hz of [-0.35, 0.35]) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.16), mat.lamp);
    light.position.set(2.32, 0.7, hz);
    g.add(light);
  }
  return g;
}

const vehicles = [];
let riding = null; // bus the player is currently on

// The javelin lands well short of the athletics oval, straight across the
// spine road (x 145.5-154.5) — this box covers that crossing plus the spread
// of the throwing line, so traffic holds clear of it while javelins are live.
const JAV_ROAD_HOLD = { x: 150, z: 60, hw: 12, hd: 18 };

function addVehicle(mesh, route, s, dir, lane, speed, isBus) {
  scene.add(mesh);
  const p = ringPos(route, s);
  vehicles.push({ mesh, route, s, dir, lane, speed, isBus,
                  yaw: Math.atan2(-p.dz * dir, p.dx * dir), waitT: 0 });
}

const carColors = [0xd94848, 0x4878c8, 0x48a848, 0xd9a03c, 0xe8e8e8, 0x555560, 0x8a5ca8, 0x3c8a8a, 0xc06818, 0x86304a];
for (let i = 0; i < 8; i++)
  addVehicle(makeCar(carColors[i % 10]), outerRoute, i * outerRoute.PERIM / 8 + 6, 1, -0.9, 7, false);
for (let i = 0; i < 8; i++)
  addVehicle(makeCar(carColors[(i + 5) % 10]), outerRoute, i * outerRoute.PERIM / 8 + 32, -1, 2.2, 8, false);
for (let i = 0; i < 2; i++)
  addVehicle(makeCar(carColors[(i + 3) % 10]), innerRoute, i * innerRoute.PERIM / 2 + 10, 1, -0.9, 6, false);
for (let i = 0; i < 2; i++)
  addVehicle(makeCar(carColors[(i + 8) % 10]), innerRoute, i * innerRoute.PERIM / 2 + 60, -1, 2.2, 6.5, false);
// red buses ride the outer ring; blue buses loop the inner village ring
// (two per route, half a loop apart, so one is never far from a stop)
addVehicle(makeBus(0xc03028), outerRoute, 20, 1, -2.2, 5.5, true);
addVehicle(makeBus(0xc03028), outerRoute, 20 + outerRoute.PERIM / 2, 1, -2.2, 5.5, true);
addVehicle(makeBus(0x2858b8), innerRoute, 100, 1, -2.2, 5.0, true);
addVehicle(makeBus(0x2858b8), innerRoute, 100 + innerRoute.PERIM / 2, 1, -2.2, 5.0, true);

// While joined to a host, traffic is host-authoritative: clients don't simulate,
// they glide each vehicle toward the host's latest snapshot (see multiplayer.js).
const vehNet = { on: false, cyc: 0 };

// Vehicles pulled off the road (the ring road is cleared during a car race):
// they stop moving, vanish, and stop being solid — see setTrafficHidden().
function updateVehicles(dt, t) {
  if (vehNet.on && net.mode === 'client') {
    vehNet.cyc = (vehNet.cyc + dt) % 16;
    setLightVisuals(vehNet.cyc < 9 ? 'green' : (vehNet.cyc < 10.5 ? 'yellow' : 'red'));
    for (const v of vehicles) {
      if (v.hidden) continue;
      if (v.waitT > 0) v.waitT -= dt;
      if (v.sT !== undefined) {
        const P = v.route.PERIM;
        let diff = ((v.sT - v.s) % P + P) % P;
        if (diff > P / 2) diff -= P;
        if (Math.abs(diff) > 12) v.s = v.sT;
        else v.s += diff * Math.min(1, dt * 8);
      }
      placeVehicle(v, dt);
    }
    return;
  }
  const cyc = t % 16;
  const phase = cyc < 9 ? 'green' : (cyc < 10.5 ? 'yellow' : 'red');
  setLightVisuals(phase);
  for (const v of vehicles) {
    // cleared off the road for my race, but still running for everyone else
    if (v.waitT > 0) {
      v.waitT -= dt;
    } else {
      const P = v.route.PERIM;
      const step = v.speed * dt;
      const fwd = sT => (((sT - v.s) * v.dir) % P + P) % P;
      let hold = false;
      // stop at the line when the light isn't green
      if (phase !== 'green') {
        for (const cs of v.route.crossings) {
          const dd = fwd(cs);
          if (dd > 2.0 && dd <= 2.0 + step + 0.6) { hold = true; break; }
        }
      }
      // don't rear-end the vehicle ahead in the same lane
      if (!hold) {
        for (const o of vehicles) {
          if (o === v || o.route !== v.route || o.lane !== v.lane) continue;
          const dd = fwd(o.s);
          if (dd > 0.001 && dd < (v.isBus || o.isBus ? 6 : 3.5)) { hold = true; break; }
        }
      }
      // hold clear of the spine crossing while javelins are landing near it
      if (!hold && typeof javelinBlocksTraffic === 'function' && javelinBlocksTraffic()) {
        if (Math.abs(v.mesh.position.x - JAV_ROAD_HOLD.x) < JAV_ROAD_HOLD.hw &&
            Math.abs(v.mesh.position.z - JAV_ROAD_HOLD.z) < JAV_ROAD_HOLD.hd) hold = true;
      }
      // give way to any player or player car on the road ahead
      if (!hold && !v.hidden) {
        const p0 = ringPos(v.route, v.s);
        const fx = p0.dx * v.dir, fz = p0.dz * v.dir;
        const targets = [];
        for (const wc of worldCars) targets.push([wc.x, wc.z]);
        if (!riding && !driving) targets.push([pos.x, pos.z]);
        for (const rp of remotePlayers.values())
          if (!rp.tgt || rp.tgt.m === 0) targets.push([rp.cur.x, rp.cur.z]);
        for (const [tx, tz] of targets) {
          const rx = tx - v.mesh.position.x, rz = tz - v.mesh.position.z;
          const ahead = rx * fx + rz * fz;
          if (ahead > -1 && ahead < 8 && Math.abs(rx * fz - rz * fx) < 2.8) { hold = true; break; }
        }
      }
      if (!hold) {
        if (v.isBus) {
          let arrived = false;
          for (const st of v.route.stops) {
            const dd = fwd(st);
            if (dd > 0.001 && dd <= step) { v.s = st; v.waitT = 4; arrived = true; break; }
          }
          if (!arrived) v.s += step * v.dir;
        } else {
          v.s += step * v.dir;
        }
      }
    }
    placeVehicle(v, dt);
  }
}

function placeVehicle(v, dt) {
  const p = ringPos(v.route, v.s);
  v.mesh.position.set(p.x + p.dz * v.lane, 0, p.z - p.dx * v.lane);
  const targetYaw = Math.atan2(-p.dz * v.dir, p.dx * v.dir);
  let dyaw = targetYaw - v.yaw;
  dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
  v.yaw += dyaw * Math.min(1, dt * 5);
  v.mesh.rotation.y = v.yaw;
}

// ---------- Bus stops ----------
function makeBusSignHead() {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = '#2858b8';
  c.fillRect(0, 0, 128, 64);
  c.strokeStyle = '#ffffff';
  c.lineWidth = 5;
  c.strokeRect(3, 3, 122, 58);
  c.fillStyle = '#ffffff';
  c.font = 'bold 38px Arial';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('BUS', 64, 34);
  return new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.28),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
}

const busShelters = []; // { x, z, group } — the poster quest pins to the ring-road ones
function buildBusStop(x, z, rotY) {
  const T = houseTransform(x, z, rotY);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);
  const shelterBlue = new THREE.MeshLambertMaterial({ color: 0x3c6ac0 });
  for (const px of [-1.15, 1.15]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.1), mat.metal);
    post.position.set(px, 1.15, -0.3);
    post.castShadow = true;
    g.add(post);
    T.addBox(px, -0.3, 0.1, 0.1);
  }
  const backP = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 0.05), mat.glassC);
  backP.position.set(0, 1.25, -0.33);
  g.add(backP);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.07, 1.3), shelterBlue);
  roof.position.set(0, 2.32, 0.1);
  roof.castShadow = true;
  g.add(roof);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.4), mat.woodL);
  bench.position.set(0, 0.5, -0.12);
  bench.castShadow = true;
  g.add(bench);
  for (const bx of [-0.7, 0.7]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.35), mat.metal);
    leg.position.set(bx, 0.25, -0.12);
    g.add(leg);
  }
  T.addBox(0, -0.2, 1.1, 0.25, 0, 1.0);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), mat.metal);
  pole.position.set(1.7, 1.3, 0.35);
  g.add(pole);
  T.addBox(1.7, 0.35, 0.07, 0.07);
  const head = makeBusSignHead();
  head.position.set(1.7, 2.5, 0.35);
  g.add(head);
  busShelters.push({ x, z, group: g });
}
buildBusStop(4, -69.6, Math.PI);       // outer ring: south
buildBusStop(7, 69.6, 0);              // outer ring: north
buildBusStop(69.6, 6.5, Math.PI / 2);  // outer ring: east, by the market
buildBusStop(-67.6, 6, -Math.PI / 2);  // outer ring: west
buildBusStop(8, -24.4, Math.PI);       // inner ring: south of the plaza
buildBusStop(8, 24.4, 0);              // inner ring: north of the plaza

// ---------- Car park (off the south-west entry road) ----------
// Showroom cars anyone can take as their own ride, plus spawn spots for the
// cars of players who join a multiplayer game.
function buildToolbox(x, z, rotY = 0) {
  const g = new THREE.Group();
  const red = new THREE.MeshLambertMaterial({ color: 0xc03028 });
  fbox(g, 0.7, 0.55, 0.45, mat.woodD, 0, 0.28, 0);  // work bench
  fbox(g, 0.62, 0.3, 0.38, red, 0, 0.7, 0);         // toolbox body
  fbox(g, 0.64, 0.08, 0.4, red, 0, 0.89, 0);        // lid
  fbox(g, 0.3, 0.06, 0.06, mat.dark, 0, 0.97, 0);   // handle
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);
  addObstacle(x, z, 0.4, 0.3);
}
// [x, z, indoors] — the garage one is walled in, the car park one is out in the open
const toolboxSpots = [[-37.7, -32.5, true], [-40.3, -59.2, false]];
buildToolbox(-37.7, -32.5, -Math.PI / 2);
buildToolbox(-40.3, -59.2, Math.PI / 2);

{
  // asphalt joins the south-west entry road (x -25..-19) so you can drive out
  addRoad(-33, -63, 16, 10, 0.018);
  // painted parking bays
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xe8e8e8 });
  for (const lx of [-40.75, -37.25, -33.75, -30.25, -26.75]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 3.6), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(lx, 0.03, -66);
    scene.add(line);
  }
  // the fleet, noses toward the aisle — all drivable, first come first served
  const fleet = [['van', -39], ['suv', -35.5], ['family', -32], ['pickup', -28.5]];
  for (const [type, x] of fleet) addWorldCar(type, x, -66, 0);
  // sign at the entrance
  const bg = new THREE.Group();
  fbox(bg, 0.12, 2.6, 0.12, mat.woodD, 0, 1.3, 0);
  const sign = makeSign('CAR PARK');
  sign.position.set(0, 2.85, 0);
  bg.add(sign);
  bg.position.set(-26.2, 0, -56.8);
  bg.rotation.y = -Math.PI / 4;
  scene.add(bg);
  addObstacle(-26.2, -56.8, 0.15, 0.15);
}
// ---------- Three more car parks, out in the green belt between the rings ----------
// Same idea as the village and district car parks: a single-file aisle of
// five bays, a toolbox to repaint whichever car you're driving, and a spur
// road tying the lot back into the nearest ring road.
function buildFieldCarPark(cx, cz, spur, fleet, label) {
  addRoad(cx, cz, 8, 34, 0.018);                       // the aisle itself
  addRoad(spur[0], spur[1], spur[2], spur[3], 0.018);  // spur out to the ring road
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xe8e8e8 });
  for (let dz = -15; dz <= 15; dz += 6) {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.16), lineMat);
    ln.rotation.x = -Math.PI / 2;
    ln.position.set(cx, 0.03, cz + dz);
    scene.add(ln);
  }
  for (const [type, dz] of fleet) addWorldCar(type, cx, cz + dz, 0);
  buildToolbox(cx + 4.5, cz + 15, -Math.PI / 2);
  toolboxSpots.push([cx + 4.5, cz + 15, false]);
  const bg = new THREE.Group();
  fbox(bg, 0.12, 2.6, 0.12, mat.woodD, 0, 1.3, 0);
  const sign = makeSign(label);
  sign.position.set(0, 2.85, 0);
  bg.add(sign);
  bg.position.set(cx, 0, cz - 18);
  scene.add(bg);
  addObstacle(cx, cz - 18, 0.15, 0.15);
}
// Sites picked by scanning the whole map for ground clear of every existing
// mesh — not just collision obstacles, since decorative things like fences,
// wells and farm props don't block walking but still occupy the ground —
// each within reach of an existing road: open grass out past the village's
// own outer ring on the west side (two sites, well apart) and a stretch
// south of the sports district's outer ring road.
buildFieldCarPark(-95, 20, [-86, 20, 26, 8],
  [['family', -12], ['suv', -6], ['van', 0], ['pickup', 6], ['taxi', 12]], 'MEADOW CAR PARK');
buildFieldCarPark(-95, -55, [-86, -55, 26, 8],
  [['limo', -12], ['jeep', -6], ['hatchback', 0], ['buggy', 6], ['sports', 12]], 'WESTFIELD CAR PARK');
buildFieldCarPark(55, -95, [55, -75, 12, 12],
  [['family', -12], ['van', -6], ['suv', 0], ['taxi', 6], ['pickup', 12]], 'SOUTHFIELD CAR PARK');

// Inside the garage bay, or on the apron in front of its opening (which faces
// north). Used to stop reaching through the garage walls from outside.
function inGarageBay(x, z) {
  return x > -41.6 && x < -36.9 && z > -33.2 && z < -24;
}
// press-E spots for the toolboxes (called from nearestInteract)
function carLotInteract(cand, grounded) {
  if (!grounded) return;
  for (const [tx, tz, indoors] of toolboxSpots) {
    // the garage toolbox sits behind walls: you have to actually be in there
    if (indoors && !inGarageBay(pos.x, pos.z)) continue;
    cand(tx, tz, 2.2, 'Press E to open the car toolbox', openCarbox);
  }
}

// ---------- Boulder Hill (north-west field) ----------
// A stepped hill you can actually walk up: each terrace is a walkable platform,
// and every riser is 0.42m — just under the 0.45m the player steps up
// automatically — so you climb by walking at it. Boulders come down it.
// 28 terraces, so the summit is 11.8m up — the footprint stays inside the clear
// north-west field, the extra height comes from a steeper 0.46m terrace.
const HILL = { x: -46, z: 52, tiers: 28, step: 0.42, inset: 0.46, topHalf: 3.0 };
HILL.height = HILL.tiers * HILL.step;                    // 11.76m to the summit
HILL.baseHalf = HILL.topHalf + HILL.tiers * HILL.inset;  // 15.88m from centre to foot
HILL.foot = [HILL.x, HILL.z - HILL.baseHalf - 6];        // where climbers start, village side

// Height of the hill's walkable surface at a point (0 = off the hill).
function hillHeightAt(x, z) {
  const d = Math.max(Math.abs(x - HILL.x), Math.abs(z - HILL.z)); // square terraces
  if (d >= HILL.baseHalf) return 0;
  return Math.min(HILL.tiers, Math.floor((HILL.baseHalf - d) / HILL.inset)) * HILL.step;
}
{
  const rockM = new THREE.MeshLambertMaterial({ color: 0x8d9481 });
  const grassM = new THREE.MeshLambertMaterial({ color: 0x74a25a });
  for (let t = 1; t <= HILL.tiers; t++) {
    const half = HILL.baseHalf - t * HILL.inset;
    const top = t * HILL.step;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(half * 2, top, half * 2),
                                t % 3 === 0 ? rockM : grassM);
    slab.position.set(HILL.x, top / 2, HILL.z);
    // the summit wears the same lawn as the village
    if (t === HILL.tiers) {
      const uv = slab.geometry.attributes.uv, p = slab.geometry.attributes.position;
      for (let i = 8; i < 12; i++) uv.setXY(i, HILL.x + p.getX(i), -HILL.z - p.getZ(i));
      slab.material = [grassM, grassM, lawnMat, grassM, grassM, grassM];
    }
    slab.receiveShadow = true;
    slab.castShadow = true;
    scene.add(slab);
    addPlatform(HILL.x, HILL.z, half, half, top);
  }
  // Standing stones wedged into the terraces: cover you have to weave around
  // while the loose rock comes down. The layout is fixed, not random, so every
  // player is climbing exactly the same slope. The low ones can be hurdled; the
  // tallest stand 1.65m above their terrace, past the 1.56m jump, so those are
  // walls you have to go around.
  for (let t = 2; t < HILL.tiers - 1; t += 2) {
    const band = HILL.baseHalf - t * HILL.inset - HILL.inset / 2; // middle of this terrace
    const n = 3 + (t % 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 0.9;
      const cs = Math.cos(a), sn = Math.sin(a);
      const m = Math.max(Math.abs(cs), Math.abs(sn));   // project onto the square terrace
      const sx = HILL.x + (cs / m) * band, sz = HILL.z + (sn / m) * band;
      const r = 0.42 + ((t * 7 + i * 3) % 5) * 0.17;    // 0.42 .. 1.1
      const top = t * HILL.step;
      const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), rockM);
      stone.position.set(sx, top + r * 0.6, sz);
      stone.rotation.set(t * 0.7, i * 1.3, t * 0.4);
      stone.castShadow = true;
      scene.add(stone);
      addObstacle(sx, sz, r * 0.85, r * 0.85, top, top + r * 1.5);
    }
  }
  // a few boulders resting at the foot, so the hill reads as what it is
  for (const [bx, bz, br] of [[-0.8, -1.06, 0.7], [1.05, -0.9, 0.5], [-1.1, 0.95, 0.6], [0.9, 1.1, 0.45]]) {
    const r = new THREE.Mesh(new THREE.IcosahedronGeometry(br, 0), rockM);
    r.position.set(HILL.x + bx * (HILL.baseHalf + 2), br * 0.7, HILL.z + bz * (HILL.baseHalf + 2));
    r.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    r.castShadow = true;
    scene.add(r);
    addObstacle(r.position.x, r.position.z, br * 0.9, br * 0.9, 0, br * 1.4);
  }
}

// ---- boulders: spawned at the summit, roll straight down the fall line ----
// Turn the whole slope's difficulty up or down from here: `every` is the gap
// between spawns in seconds and `max` caps how many are on the hill at once.
// A boulder takes roughly 2s to reach the bottom, so `every: 0.13` keeps about
// 15 of them coming down at any moment.
const BOULDER = { every: 0.13, jitter: 0.12, burst: 2, max: 44, speed: 6.5, speedVar: 3.5 };
const boulders = [];
const boulderMat = new THREE.MeshLambertMaterial({ color: 0x7a6a58 });
let boulderT = 0;
function spawnBoulder() {
  const a = Math.random() * Math.PI * 2;
  const r = 0.5 + Math.random() * 0.5;
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), boulderMat);
  mesh.castShadow = true;
  scene.add(mesh);
  boulders.push({ a, r, d: HILL.topHalf * 0.6, mesh,
                  spd: BOULDER.speed + Math.random() * BOULDER.speedVar,
                  sx: Math.random() * 2 - 1, sz: Math.random() * 2 - 1 });
}
function clearBoulders() {
  for (const b of boulders) scene.remove(b.mesh);
  boulders.length = 0;
}
// true while something wants boulders rolling: the climb minigame, the
// watchfire quest, or dad's own climb to find the spring later in the story.
// Not springgate: that visit is spent working the gate puzzle at a standstill,
// not climbing, so the slope stays quiet for it.
function hillDanger() {
  if (typeof mg !== 'undefined' && mg && mg.def.hill && mg.phase === 'run') return true;
  if (typeof questById !== 'function') return false;
  return ['watchfire', 'dryspring'].some(id => {
    const q = questById(id);
    return !!q && q.state === 'active';
  });
}
function updateHill(dt) {
  // no point rolling rocks down an empty hill on the far side of the village
  const live = hillDanger() && Math.hypot(pos.x - HILL.x, pos.z - HILL.z) < 70;
  if (live) {
    boulderT -= dt;
    if (boulderT <= 0) {
      boulderT = BOULDER.every + Math.random() * BOULDER.jitter;
      for (let n = 0; n < BOULDER.burst && boulders.length < BOULDER.max; n++) spawnBoulder();
    }
  } else if (boulders.length) {
    clearBoulders();
  }
  const feet = pos.y - PLAYER.height;
  for (let i = boulders.length - 1; i >= 0; i--) {
    const b = boulders[i];
    b.d += b.spd * dt;
    const bx = HILL.x + Math.cos(b.a) * b.d, bz = HILL.z + Math.sin(b.a) * b.d;
    const by = hillHeightAt(bx, bz) + b.r;
    b.mesh.position.set(bx, by, bz);
    const roll = (b.spd * dt) / b.r;   // tumbling, about an axis across its path
    b.mesh.rotateOnWorldAxis(new THREE.Vector3(b.sz, 0, -b.sx).normalize(), roll);
    // they come to rest at the foot of the slope, short of where climbers start
    if (b.d > HILL.baseHalf + 2) { scene.remove(b.mesh); boulders.splice(i, 1); continue; }
    // squashed by a boulder: only while you are actually up on the hill
    if (live && !driving && !riding &&
        Math.hypot(pos.x - bx, pos.z - bz) < b.r + PLAYER.radius + 0.15 &&
        feet < by + b.r + 0.6 && feet > by - b.r - 1.8) {
      boulderHitPlayer();
      break;
    }
  }
}
// knocked back to the bottom of the hill
function boulderHitPlayer() {
  pos.set(HILL.foot[0] + (Math.random() * 4 - 2), PLAYER.height, HILL.foot[1]);
  vel.y = 0;
  toast('A boulder flattens you — back to the bottom!');
  if (typeof mg !== 'undefined' && mg && mg.def.hill) mg.step = 0;
}

// ---------- Restaurant district (north-east corner of the village) ----------
// A little food quarter tucked into the empty NE field, clear of the ring road
// and the market square: six restaurants ringed round a shared courtyard,
// reached by a lane off the north lane extension (the market square's own
// block of buildings runs right across a more direct route from the south).
addPath(20, 55, 4, 40, Math.PI / 2);     // lane east from the north lane extension
addPath(48, 50, 15, 15);                 // the courtyard itself
{
  const g = new THREE.Group();
  fbox(g, 0.16, 3.4, 0.16, mat.woodD, -1.7, 1.7, 0);
  fbox(g, 0.16, 3.4, 0.16, mat.woodD, 1.7, 1.7, 0);
  fbox(g, 3.8, 0.9, 0.12, mat.woodL, 0, 3.1, 0);
  const s = makeSign('RESTAURANT ROW');
  s.position.set(0, 3.1, 0.09);
  g.add(s);
  g.position.set(8, 0, 55);
  g.rotation.y = -Math.PI / 2;
  scene.add(g);
  addObstacle(8, 55, 1.8, 0.2);
}
{
  // a low stone planter at the centre of the courtyard
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.4, 16), mat.stoneD);
  rim.position.set(48, 0.2, 50);
  scene.add(rim);
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.1, 16), mat.stoneD);
  bed.position.set(48, 0.42, 50);
  scene.add(bed);
  buildTree(48, 50, 1.1);
  for (const [tx, tz] of [[30, 64], [66, 64], [30, 36], [66, 36], [48, 32]])
    buildTree(tx, tz, 0.9 + ((tx * 7 + tz * 3) % 5) * 0.12);
}
const restaurantWall  = new THREE.MeshLambertMaterial({ color: 0x3a3a42 });   // sushi: charcoal render
const restaurantRoof  = new THREE.MeshLambertMaterial({ color: 0x181818 });   // sushi: black tile
const dragonWall      = new THREE.MeshLambertMaterial({ color: 0xb03028 });   // chinese: lacquer red
const dragonRoof      = new THREE.MeshLambertMaterial({ color: 0xd9a03c });   // chinese: gold tile
const curryWall       = new THREE.MeshLambertMaterial({ color: 0xd97a3c });   // indian: warm ochre
const dinerRoof       = new THREE.MeshLambertMaterial({ color: 0x2a2a2a });   // burger: dark tin
const chippyWall      = new THREE.MeshLambertMaterial({ color: 0x3c74a0 });   // fish & chips: seaside blue
const chippyRoof      = new THREE.MeshLambertMaterial({ color: 0xd8d8d4 });   // fish & chips: pale slate
buildHouse(36, 62, Math.PI,      7, 6, 3.1, mat.wall2,       mat.roof,   'dining', 'TRATTORIA ROMA');
buildHouse(60, 62, Math.PI,      7, 6, 3.1, restaurantWall,  restaurantRoof, 'dining', 'SAKURA SUSHI');
buildHouse(36, 50, Math.PI / 2,  7, 6, 3.1, dragonWall,      dragonRoof, 'dining', 'GOLDEN DRAGON');
buildHouse(60, 50, -Math.PI / 2, 7, 6, 3.1, curryWall,       mat.roof2, 'dining', 'TASTE OF DELHI');
buildHouse(36, 38, 0,            7, 6, 3.1, mat.brick,       dinerRoof, 'dining', 'RANCH HOUSE BURGERS');
buildHouse(60, 38, 0,            7, 6, 3.1, chippyWall,      chippyRoof, 'dining', 'THE CATCH');

// ---------- Distant hills / clouds ----------
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3;
  const rad = 34 + Math.random() * 42;
  // place by hill size: the edge must clear the far side of the sports park
  const r = 250 + rad + Math.random() * 40;
  const hill = new THREE.Mesh(
    new THREE.SphereGeometry(rad, 12, 8),
    new THREE.MeshLambertMaterial({ color: 0x5c8a44 })
  );
  hill.position.set(Math.cos(a) * r, -12, Math.sin(a) * r);
  hill.scale.y = 0.55;
  scene.add(hill);
}
// Soft white clouds: rounded tops, flat pale undersides, all in one mesh
{
  const P = [], C = [], I = [];
  const top = new THREE.Color(0xffffff), under = new THREE.Color(0xd3e2ee), tint = new THREE.Color();
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + Math.random() * 0.3, far = 40 + Math.random() * 150;
    const cx = 60 + Math.cos(a) * far * 1.3, cz = Math.sin(a) * far, cy = 62 + Math.random() * 22;
    const size = 0.9 + Math.random() * 0.6, turn = Math.random() * 6, puffs = 6 + (i % 3);
    for (let j = 0; j < puffs; j++) {
      const t = j / (puffs - 1) - 0.5, r = (6.2 - Math.abs(t) * 7 + Math.random() * 1.4) * size;
      const along = t * 26 * size, side = (Math.random() - 0.5) * 6 * size;
      const px = cx + Math.cos(turn) * along - Math.sin(turn) * side, pz = cz + Math.sin(turn) * along + Math.cos(turn) * side;
      const s = new THREE.SphereGeometry(r, 16, 11), p = s.attributes.position, base = P.length / 3;
      for (let k = 0; k < p.count; k++) {
        const y = Math.max(p.getY(k) * 0.8, -r * 0.16);
        P.push(px + p.getX(k), cy + y, pz + p.getZ(k));
        tint.copy(under).lerp(top, Math.min(1, Math.max(0, (y / r + 0.16) * 2.2)));
        C.push(tint.r, tint.g, tint.b);
      }
      for (const k of s.index.array) I.push(base + k);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setIndex(I);
  const cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  // far clouds stay whole on the lower settings, which stop drawing sooner
  cloudMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\ngl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);');
  };
  scene.add(new THREE.Mesh(geo, cloudMat));
}
