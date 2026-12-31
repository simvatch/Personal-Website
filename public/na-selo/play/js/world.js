// world.js — Garage + drivable car, well, nature, traffic and buses
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ---------- Player car types (garage sports car + the car-park fleet) ----------
// They all drive alike; forward is +z (matches driving math).
// What they look like, and how big they are (carSize), is in cars.js.
// eyeY sits just ABOVE each car's tallest roof piece (like the sports car's
// 1.76 over its 1.62 roof) so the view is never inside glass or roof panels
const CAR_TYPES = {
  sports:    { name: 'sports car',   body: '#e02020', eyeY: 1.76 },
  family:    { name: 'family car',   body: '#3c78c8', eyeY: 2.14 },
  suv:       { name: 'SUV',          body: '#3c8a50', eyeY: 2.3 },
  van:       { name: 'van',          body: '#d9a03c', eyeY: 2.45 },
  pickup:    { name: 'pickup truck', body: '#8a5ca8', eyeY: 2.21 },
  taxi:      { name: 'taxi',         body: '#f0c020', eyeY: 2.25 },
  limo:      { name: 'limousine',    body: '#1a1a20', eyeY: 2.02 },
  jeep:      { name: 'jeep',         body: '#5a6a34', eyeY: 2.15 },
  hatchback: { name: 'hatchback',    body: '#d94a7a', eyeY: 2.02 },
  buggy:     { name: 'dune buggy',   body: '#ff7a1a', eyeY: 1.97 },
};
const BUS_EYE = 3.55;                    // a passenger's, up on the roof
function carEyeY(type) { return (CAR_TYPES[type] || CAR_TYPES.sports).eyeY; }

// ---------- Drivable cars (shared world objects) ----------
// Every drivable car is one shared entity: whoever claims it first drives it,
// and it leaves its spot on every player's screen. playerCar points at the
// car I'm currently driving (null when on foot).
const worldCars = [];
let playerCar = null;
let driving = false;

function syncCar(c) {
  const off = c.off;                // still easing into where it was left (multiplayer.js)
  c.mesh.position.set(c.x + (off ? off.x : 0), 0, c.z + (off ? off.z : 0));
  c.mesh.rotation.y = c.yaw + (off ? off.yaw : 0);
  rollWheels(c.mesh);
  // keep the walk-blocking obstacle under the car (AABB of the rotated body)
  const s = Math.abs(Math.sin(c.yaw)), co = Math.abs(Math.cos(c.yaw));
  const z = carSize(c.type), half = (z.front + z.back) / 2, on = (z.front - z.back) / 2;
  const hx = z.hw * co + half * s, hz = z.hw * s + half * co;
  const mx = c.x + Math.sin(c.yaw) * on, mz = c.z + Math.cos(c.yaw) * on;   // the middle of the bodywork
  const o = c.obstacle;
  o.minX = mx - hx; o.maxX = mx + hx;
  o.minZ = mz - hz; o.maxZ = mz + hz;
  if (c.away) o.minX = o.maxX = o.minZ = o.maxZ = 1e6;   // nothing there to walk into
}
// Off the road for a race (see roadTick in multiplayer.js): not to be seen, met or
// got into, but it keeps its place, its paint and its driver throughout.
function setCarAway(c, on) {
  c.away = on;
  c.mesh.visible = !on;
  syncCar(c);
}

// Nobody jumps over a car, not even a low one, or comes down on top of it
const CAR_WALL = 2.35;
function addWorldCar(type, x, z, yaw) {
  const c = { type, x, z, yaw, speed: 0, cols: {}, driver: null,
              mesh: makeCarMesh(type),
              obstacle: { minX: 0, maxX: 0, minZ: 0, maxZ: 0, minY: 0, maxY: CAR_WALL } };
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
  paintCar(c.mesh, c.cols);
  syncCar(c);
}

// The car may only move where all four corners sit on asphalt
// (union of the road rectangles, so junction overlaps stay drivable).
// The ends of a long one may hang over: it still has to turn round on a drive 4 m wide.
function carOnRoad(x, z, yaw, type) {
  const s = Math.sin(yaw), c = Math.cos(yaw), k = carSize(type);
  const w = k.hw - 0.08, a = Math.min(1.7, k.front - 0.15), b = -Math.min(1.7, k.back - 0.15);
  for (const [f, l] of [[a, w], [a, -w], [b, w], [b, -w]]) {
    const px = x + s * f + c * l;
    const pz = z + c * f - s * l;
    const part = ROUNDABOUT.part(px, pz);
    if (part && part !== 'road') return false;    // up on the island, or a paved corner
    let on = part === 'road';
    if (!on) for (const r of roadRects)
      if (px >= r.minX && px <= r.maxX && pz >= r.minZ && pz <= r.maxZ) { on = true; break; }
    if (!on) return false;
  }
  return true;
}

// Do two vehicles touch? Each is a box the size of its bodywork, turned the way it
// faces (sin and cos of its yaw; a and b their carSize), with a hand's width between.
function boxesTouch(ax, az, as, ac, a, bx, bz, bs, bc, b) {
  const ha = (a.front + a.back) / 2, hb = (b.front + b.back) / 2;
  const ma = (a.front - a.back) / 2, mb = (b.front - b.back) / 2;
  const dx = bx + bs * mb - ax - as * ma, dz = bz + bc * mb - az - ac * ma;
  const c = Math.abs(as * bs + ac * bc), s = Math.abs(as * bc - ac * bs), gap = 0.1;
  return Math.abs(dx * as + dz * ac) < ha + hb * c + b.hw * s + gap && Math.abs(dx * ac - dz * as) < a.hw + hb * s + b.hw * c + gap &&
         Math.abs(dx * bs + dz * bc) < hb + ha * c + a.hw * s + gap && Math.abs(dx * bc - dz * bs) < b.hw + ha * s + a.hw * c + gap;
}
// AI traffic is solid: true when car c, put at (x, z) facing yaw, would overlap a
// vehicle. (Traffic faces +x at yaw 0, player cars +z.)
function hitsTraffic(c, x, z, yaw) {
  const s = Math.sin(yaw), co = Math.cos(yaw), k = carSize(c.type);
  for (const v of vehicles) {
    const p = v.mesh.position;
    if (v.hidden || Math.abs(p.x - x) > 7 || Math.abs(p.z - z) > 7) continue;
    if (boxesTouch(x, z, s, co, k, p.x, p.z, Math.cos(v.yaw), -Math.sin(v.yaw), v.size)) return true;
  }
  return false;
}
// The other world cars are solid too
function hitsWorldCars(c, x, z, yaw) {
  const s = Math.sin(yaw), co = Math.cos(yaw), k = carSize(c.type);
  for (const o of worldCars) {
    if (o === c || o.away || Math.abs(o.x - x) > 7 || Math.abs(o.z - z) > 7) continue;
    if (boxesTouch(x, z, s, co, k, o.x, o.z, Math.sin(o.yaw), Math.cos(o.yaw), carSize(o.type))) return true;
  }
  return false;
}
// The way from the nearest point of a vehicle's bodywork to (x, z), as wayX, wayZ,
// and how far that is: 0 for somebody inside it, who is shown the quickest way out.
const vehicleWay = { x: 0, z: 0 };
function vehicleGap(v, x, z) {
  const p = v.mesh.position, fx = Math.cos(v.yaw), fz = -Math.sin(v.yaw), k = v.size, half = (k.front + k.back) / 2;
  const dx = x - p.x, dz = z - p.z, along = dx * fx + dz * fz, side = dx * fz - dz * fx;
  let a = along - Math.max(-half, Math.min(half, along)), b = side - Math.max(-k.hw, Math.min(k.hw, side));
  const d = Math.hypot(a, b);
  if (d < 1e-4) { if (half - Math.abs(along) < k.hw - Math.abs(side)) { a = Math.sign(along) || 1; b = 0; } else { a = 0; b = Math.sign(side) || 1; } }
  else { a /= d; b /= d; }
  vehicleWay.x = fx * a + fz * b; vehicleWay.z = fz * a - fx * b;
  return d < 1e-4 ? -Math.min(half - Math.abs(along), k.hw - Math.abs(side)) : d;
}

// Nor over people: they step out of the way, but it takes them a moment. Moving
// off again from somebody is always allowed. Races are run without them.
function carHitsPerson(c, x, z) {
  if (mg || COMP.on) return false;
  const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
  const k = carSize(c.type), half = (k.front + k.back) / 2, on = (k.front - k.back) / 2;
  const gap = (g, px, pz) => {
    const dx = g.x - px, dz = g.z - pz;
    return Math.hypot(Math.max(0, Math.abs(dx * co - dz * s) - k.hw), Math.max(0, Math.abs(dx * s + dz * co - on) - half));
  };
  for (const n of npcs) {
    const g = n.group.position;
    if (n.raceHidden || !n.group.visible || Math.abs(g.x - x) > 4 || Math.abs(g.z - z) > 4) continue;
    const to = gap(g, x, z);
    if (to < 0.35 && Math.hypot(g.x - x, g.z - z) < Math.hypot(g.x - c.x, g.z - c.z)) return true;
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
  const offRoad = !carOnRoad(c.x, c.z, c.yaw, c.type);
  const blocked = (px, pz, py) => hitsTraffic(c, px, pz, py) || hitsWorldCars(c, px, pz, py);
  const inTraffic = blocked(c.x, c.z, c.yaw);
  const ok = (px, pz, py) => (offRoad || carOnRoad(px, pz, py, c.type)) && (inTraffic || !blocked(px, pz, py)) && !carHitsPerson(c, px, pz);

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
    if (collide) T.addWall(lx, lz, wid / 2, dep / 2, 0, h); // capped so the roof above is walkable
    return b;
  }
  // front wall with a wide garage opening
  wallBox(0.65, h, t, -1.925, h / 2, fz2);
  wallBox(0.65, h, t,  1.925, h / 2, fz2);
  wallBox(3.2, h - 2.5, t, 0, 2.5 + (h - 2.5) / 2, fz2, false);   // high enough for the van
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
  drum.position.set(0, 2.6, fz2 - 0.18);
  g.add(drum);
  // the sports car, parked nose-out — press E to drive it (first come, first served!)
  // (far enough forward that the limousine, which an old save may put here, fits too)
  addWorldCar('sports', x + 0.1, z - 0.1, 0);
  // the garage floor counts as drivable so the car can pull out onto the driveway
  // (as wide as the doorway, so that nothing scrapes through its sides)
  roadRects.push({ minX: x - 1.55, maxX: x + 1.55, minZ: z - 2.7, maxZ: z + 3.5 });
}
buildGarage(-39.25, -30);
// driveway from the garage to the west road + walkway from the porch to the driveway
addRoad(-39.25, -15, 4, 24.5, 0.018);
addPath(-43.55, -25, 4.6, 2.2);          // up to its edge and no further, or the two flicker

// ---------- What plaza.js draws ----------
// Here is only what you bump into. The well (a real shaft, down through the hole
// in the ground), lamp posts, fences and crates are modelled in plaza.js.
const PROPS = { lamps: [], fences: [], crates: [] };
addObstacle(0, 0, 1.6, 1.6);           // the well

// ---------- Trees ----------
// Only the trunk's footprint is laid down here. landscape.js grows the tree once
// everything is standing, so it can pick a kind that has room for its branches.
function buildTree(x, z, s = 1) {
  NATURE.trees.push([x, z, s]);
  addObstacle(x, z, 0.45 * s, 0.45 * s).tree = true;
}
const treeSpots = [
  [-22, -6], [-24, 7], [22, -7], [24, 8], [-7, -24], [8, -22], [-8, 24], [7, 22],
  [-24, -24], [22, -22], [-23, 23], [24, 24], [-44, -5], [45, 6], [-6, -46], [5, 44],
  [-33, -37], [42, -30], [-38, 32], [40, 34], [-27, -45], [22, -46], [-24, 44], [20, 46],
  [-50, 15], [52, -14], [14, -52], [-15, 52], [-8, -58], [8, -60],
  [70, 14], [79, -16], [68, -18], [80, 6], [36, -18],
  [-6, 66], [7, 68], [-18, 64], [-66, 6], [-68, -8], [-54, 18],
];
// The same trunks every time and on every screen: people walk round them, so a
// thicker one here or there changes which pavements join up
for (const [x, z] of treeSpots) buildTree(x, z, 0.85 + NATURE.hash(x, z, 1) * 0.5);

// ---------- Fences ----------
function buildFence(x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  PROPS.fences.push([x1, z1, x2, z2]);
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
  PROPS.lamps.push([x, z]);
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
  PROPS.crates.push([x, z, s]);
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

const vehicles = [];
let riding = null; // bus the player is currently on

// The javelin lands well short of the athletics oval, straight across the
// spine road (x 145.5-154.5) — this box covers that crossing plus the spread
// of the throwing line, so traffic holds clear of it while javelins are live.
const JAV_ROAD_HOLD = { x: 150, z: 60, hw: 12, hd: 18 };

function addVehicle(mesh, route, s, dir, lane, speed, isBus) {
  scene.add(mesh);
  const p = ringPos(route, s);
  vehicles.push({ mesh, route, s, dir, lane, speed, isBus, size: carSize(isBus ? 'bus' : 'traffic'),
                  yaw: Math.atan2(-p.dz * dir, p.dx * dir), waitT: 0 });
}

// Cars going round with the buses keep left of the centre line and clear of a bus
const CAR_LANE = -0.66;
const carColors = [0xd94848, 0x4878c8, 0x48a848, 0xd9a03c, 0xe8e8e8, 0x555560, 0x8a5ca8, 0x3c8a8a, 0xc06818, 0x86304a];
for (let i = 0; i < 8; i++)
  addVehicle(makeCar(carColors[i % 10]), outerRoute, i * outerRoute.PERIM / 8 + 6, 1, CAR_LANE, 7, false);
for (let i = 0; i < 8; i++)
  addVehicle(makeCar(carColors[(i + 5) % 10]), outerRoute, i * outerRoute.PERIM / 8 + 32, -1, 2.2, 8, false);
for (let i = 0; i < 2; i++)
  addVehicle(makeCar(carColors[(i + 3) % 10]), innerRoute, i * innerRoute.PERIM / 2 + 10, 1, CAR_LANE, 6, false);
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
// they vanish and stop being solid, but keep to their timetable — see roadTick().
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
    const p = ringPos(v.route, v.s);
    v.hx = p.dx * v.dir; v.hz = p.dz * v.dir;                // the way it is going
  }
  takeTurns(dt);
  for (const v of vehicles) {

    if (v.waitT > 0) {
      v.waitT -= dt;
    } else {
      const P = v.route.PERIM;
      let step = v.speed * dt;
      const fwd = sT => (((sT - v.s) * v.dir) % P + P) % P;
      let hold = false;
      // stop at the line when the light isn't green, nose short of the stripes (1.3 m of them)
      if (phase !== 'green') {
        const line = v.size.front + 1.6;
        for (const cs of v.route.crossings) {
          const dd = fwd(cs);
          if (dd > line && dd <= line + step + 0.6) { hold = true; break; }
        }
      }
      // don't rear-end the vehicle ahead in the same lane, nor one that has come
      // onto this stretch of road by another route
      if (!hold) {
        const at = v.mesh.position;
        let room = Infinity;
        for (const o of vehicles) {
          if (o === v) continue;
          let ahead;
          if (o.route === v.route) {
            if (o.lane !== v.lane) continue;
            ahead = fwd(o.s);
          } else {
            if (o.hidden || v.hidden || o.hx * v.hx + o.hz * v.hz < 0.5) continue;
            const rx = o.mesh.position.x - at.x, rz = o.mesh.position.z - at.z;
            if (Math.abs(rx * v.hz - rz * v.hx) > o.size.hw + v.size.hw) continue;
            ahead = rx * v.hx + rz * v.hz;
          }
          if (ahead > 0.001) room = Math.min(room, ahead - v.size.front - o.size.back - 1.2);
        }
        if (room <= 0) hold = true; else step = Math.min(step, room);
      }
      // hold clear of the spine crossing while javelins are landing near it
      if (!hold && typeof javelinBlocksTraffic === 'function' && javelinBlocksTraffic()) {
        if (Math.abs(v.mesh.position.x - JAV_ROAD_HOLD.x) < JAV_ROAD_HOLD.hw &&
            Math.abs(v.mesh.position.z - JAV_ROAD_HOLD.z) < JAV_ROAD_HOLD.hd) hold = true;
      }
      // give way to any player or player car on the road ahead
      if (v.yields) hold = true;                              // at a junction or a tight corner
      if (!hold && !v.hidden) {
        hold = someoneAhead(v);
        v.gaveWay = hold ? (v.gaveWay || 0) + dt : 0;
        hold = makeRoom(v, dt) || hold;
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

// Where two roads cross, or a bus swings wide round a corner, two vehicles may be about to
// need the same piece of road. Whoever is nearer to it goes first and the other waits.
const WAY_LOOK = [0, 1.5, 3, 4.5, 6];               // metres along the road to come
function takeTurns(dt) {
  const paths = new Map();
  const path = v => paths.get(v) || paths.set(v, (v.waitT > 0 ? [0] : WAY_LOOK).map(u => {
    const p = lanePos(v.route, v.s + u * v.dir, v.lane);
    return { u, x: p.x, z: p.z, fx: p.dx * v.dir, fz: p.dz * v.dir };
  })).get(v);
  const waits = new Set();
  for (let i = 0; i < vehicles.length; i++) {
    const a = vehicles[i], p = a.mesh.position;
    if (a.hidden) continue;
    for (let j = i + 1; j < vehicles.length; j++) {
      const b = vehicles[j], q = b.mesh.position;
      if (b.hidden || Math.abs(p.x - q.x) > 18 || Math.abs(p.z - q.z) > 18) continue;
      if ((a.route === b.route && a.lane === b.lane) || a.hx * b.hx + a.hz * b.hz > 0.5) continue;   // one behind the other: see below
      let best = null, sum = Infinity;
      for (const k of path(a)) for (const l of path(b))
        if (k.u + l.u < sum && boxesTouch(k.x, k.z, k.fx, k.fz, a.size, l.x, l.z, l.fx, l.fz, b.size)) { sum = k.u + l.u; best = k.u > l.u ? a : b; }
      if (best) waits.add(best);
    }
  }
  for (const v of vehicles) {
    // three of them could wait for one another for ever, so nobody does for long
    v.yieldT = waits.has(v) ? (v.yieldT || 0) + dt : Math.max(0, (v.yieldT || 0) - dt * 2);
    if (v.yieldT > 7) v.goT = 3;
    if (v.goT > 0) { v.goT -= dt; v.yieldT = 0; }
    v.yields = waits.has(v) && !(v.goT > 0);
  }
}

// Is anybody in the way of this vehicle, along the road as it will really take it? (Measured
// straight ahead, a car following it round a corner counted as in front, and there they
// both stood for good.) A player's car is in the way if the two would touch; it is given a
// wide berth at first, but one that stays put is squeezed past if there is room at all.
function someoneAhead(v) {
  const at = v.mesh.position, near = (x, z, r) => Math.abs(x - at.x) < r && Math.abs(z - at.z) < r;
  const stands = (x, z) => {
    if (!near(x, z, 11)) return false;
    for (let u = 0; u <= 7; u++) {
      const p = lanePos(v.route, v.s + u * v.dir, v.lane), rx = x - p.x, rz = z - p.z;
      if (Math.abs((rx * p.dx + rz * p.dz) * v.dir) < 1 && Math.abs(rx * p.dz - rz * p.dx) < 2.8) return true;
    }
    return false;
  };
  v.inWay = null;
  for (const c of worldCars) {
    if (c.away || !near(c.x, c.z, 15)) continue;
    const k = carSize(c.type), s = Math.sin(c.yaw), co = Math.cos(c.yaw), on = (k.front - k.back) / 2;
    wideBody.front = v.size.front; wideBody.back = v.size.back;
    wideBody.hw = v.size.hw + Math.max(0, 0.6 - Math.max(0, (v.gaveWay || 0) - 1.5) * 0.3);
    for (let u = 0.4; u <= 4; u += 0.6) {
      const p = lanePos(v.route, v.s + u * v.dir, v.lane), fx = p.dx * v.dir, fz = p.dz * v.dir;
      if ((c.x + s * on - p.x) * fx + (c.z + co * on - p.z) * fz > 0 &&           // behind or beside its tail is not ahead
          boxesTouch(p.x, p.z, fx, fz, wideBody, c.x, c.z, s, co, k)) { v.inWay = c; v.inWayAt = u; return true; }
    }
  }
  for (const h of horses) if (h !== horse && !h.rider && stands(h.x, h.z)) return true;   // left standing in the road
  if (!riding && !driving && stands(pos.x, pos.z)) return true;
  for (const rp of remotePlayers.values())
    if ((!rp.tgt || rp.tgt.m === 0 || rp.tgt.m === 3) && stands(rp.cur.x, rp.cur.z)) return true;
  return false;
}
const wideBody = { front: 0, back: 0, hw: 0 };
// Nose to nose with somebody at the wheel, neither could ever go on. After a moment the
// vehicle backs off, up to five metres, and waits there until they have moved. True: stay put.
function makeRoom(v, dt) {
  const c = v.inWay;
  if (c && c.driver && v.gaveWay > 3 && v.inWayAt < 1.7) {
    if (!v.room || v.room.c !== c || Math.hypot(v.room.x - c.x, v.room.z - c.z) > 0.5) v.room = { c, x: c.x, z: c.z, left: 5 };
    if (v.room.left > 0 && backOff(v, 2 * dt)) v.room.left -= 2 * dt;
  }
  const r = v.room;
  if (r && (!r.c.driver || r.c.away || Math.hypot(r.x - r.c.x, r.z - r.c.z) > 0.5)) v.room = null;
  if (v.room && v.room.left > 0 && v.room.left < 5 && !v.inWay && backOff(v, 2 * dt)) v.room.left -= 2 * dt;
  return !!v.room;
}
// Back by `far`, and whoever is close behind with it. False if there is no room to.
function backOff(v, far, more = 5) {
  const P = v.route.PERIM, p = lanePos(v.route, v.s - v.dir, v.lane), fx = p.dx * v.dir, fz = p.dz * v.dir;
  const behind = (x, z) => (x - p.x) * fx + (z - p.z) * fz < 0;
  for (const c of worldCars)
    if (!c.away && Math.abs(c.x - p.x) < 9 && Math.abs(c.z - p.z) < 9 && behind(c.x, c.z) &&
        boxesTouch(p.x, p.z, fx, fz, v.size, c.x, c.z, Math.sin(c.yaw), Math.cos(c.yaw), carSize(c.type))) return false;
  const stands = (x, z) => behind(x, z) && Math.hypot(x - p.x, z - p.z) < v.size.back + 1.5;
  if ((!riding && !driving && stands(pos.x, pos.z)) || horses.some(h => stands(h.x, h.z))) return false;
  for (const rp of remotePlayers.values()) if (stands(rp.cur.x, rp.cur.z)) return false;
  for (const o of vehicles) {
    if (o === v || o.hidden) continue;
    const gap = o.route === v.route ? (o.lane !== v.lane ? 99 : (((v.s - o.s) * v.dir) % P + P) % P - v.size.back - o.size.front)
      : o.hx * fx + o.hz * fz > 0.5 && behind(o.mesh.position.x, o.mesh.position.z) &&
        boxesTouch(p.x, p.z, fx, fz, v.size, o.mesh.position.x, o.mesh.position.z, Math.cos(o.yaw), -Math.sin(o.yaw), o.size) ? 0 : 99;
    if (gap < 1 && (more < 1 || !backOff(o, far, more - 1))) return false;
  }
  v.s -= far * v.dir;
  return true;
}

// The same, out in its lane and rounding the corners: from BEND metres before one to
// as far after it the lane is a curve. (Square corners made a car jump sideways into
// the oncoming lane.) Worked out from s alone, so it is the same on every device.
const BEND = 6;
function lanePos(route, s, lane) {
  const { L1, L2, PERIM } = route, on = q => { q.x += q.dz * lane; q.z -= q.dx * lane; return q; };
  s = ((s % PERIM) + PERIM) % PERIM;
  const u = [0, L1, L1 + L2, 2 * L1 + L2, PERIM].map(c => s - c).find(d => Math.abs(d) < BEND);
  if (u === undefined) return on(ringPos(route, s));
  const a = on(ringPos(route, s - u - BEND)), b = on(ringPos(route, s - u + BEND)), t = (u + BEND) / (2 * BEND);
  const cx = a.dx ? b.x : a.x, cz = a.dx ? a.z : b.z;          // where the two lanes would meet square
  const dx = (1 - t) * (cx - a.x) + t * (b.x - cx), dz = (1 - t) * (cz - a.z) + t * (b.z - cz), len = Math.hypot(dx, dz);
  return { x: (1 - t) * ((1 - t) * a.x + 2 * t * cx) + t * t * b.x, z: (1 - t) * ((1 - t) * a.z + 2 * t * cz) + t * t * b.z, dx: dx / len, dz: dz / len };
}
function placeVehicle(v, dt) {
  const p = lanePos(v.route, v.s, v.lane);
  v.mesh.position.set(p.x, 0, p.z);
  const targetYaw = Math.atan2(-p.dz * v.dir, p.dx * v.dir);
  let dyaw = targetYaw - v.yaw;
  dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
  v.yaw += dyaw * Math.min(1, dt * 5);
  v.mesh.rotation.y = v.yaw;
  rollWheels(v.mesh);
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
  return bothSides(new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.28),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })), 0.02);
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
  head.position.set(1.7, 2.74, 0.35);       // on top of the pole, not behind it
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
  const sign = bothSides(makeSign('CAR PARK'), 0.02);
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
  const sign = bothSides(makeSign(label), 0.02);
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
// A hill you can walk straight up from any side, with boulders coming down it.
// Its measurements are still those of the 28 terraces it was first built from;
// landscape.js shapes it, dresses it in rock and grass and sets the stones on it.
const HILL = { x: -46, z: 52, tiers: 28, step: 0.42, inset: 0.46, topHalf: 3.0 };
HILL.height = HILL.tiers * HILL.step;                    // 11.76m to the summit
HILL.baseHalf = HILL.topHalf + HILL.tiers * HILL.inset;  // 15.88m from centre to foot
HILL.foot = [HILL.x, HILL.z - HILL.baseHalf - 6];        // where climbers start, village side

// Height of the hill's walkable surface at a point (0 = off the hill).
function hillHeightAt(x, z) { return Math.max(0, natureGround(x, z)); }

// ---- boulders: spawned at the summit, roll straight down the fall line ----
// Turn the whole slope's difficulty up or down from here: `every` is the gap
// between spawns in seconds and `max` caps how many are on the hill at once.
// A boulder takes roughly 2s to reach the bottom, so `every: 0.13` keeps about
// 15 of them coming down at any moment.
const BOULDER = { every: 0.13, jitter: 0.12, burst: 2, max: 44, speed: 6.5, speedVar: 3.5 };
const boulders = [];
let boulderT = 0;
// `rnd` rolls the dice. In a race `age` says how long ago this one set off.
function spawnBoulder(rnd = Math.random, age) {
  const a = rnd() * Math.PI * 2;
  const r = 0.5 + rnd() * 0.5;
  const b = { a, r, d: HILL.topHalf * 0.6, shape: rnd(),
              spd: BOULDER.speed + rnd() * BOULDER.speedVar,
              sx: rnd() * 2 - 1, sz: rnd() * 2 - 1, age };
  if (age * b.spd > HILL.baseHalf + 2) return;      // been and gone already
  b.mesh = NATURE.stone(r, b.shape);
  scene.add(b.mesh);
  boulders.push(b);
}
// The first boulder ever drawn holds the picture up while its shader is prepared,
// so have that done while everybody is still reading the rules
function warmBoulders() { renderer.compile(NATURE.stone(1), camera, scene); }
function clearBoulders() {
  for (const b of boulders) scene.remove(b.mesh);
  boulders.length = 0;
}
// In the Boulder Climb everyone has to meet the same boulders at the same moment.
// They all come from the game's own seed, and where each one is follows from the
// time since the start and not from frames, so a hitch on one screen changes nothing.
const hillRace = { g: null, rng: null, next: 0, t: 0 };
function raceBoulders(g) {
  const h = hillRace;
  if (h.g !== g) { clearBoulders(); h.g = g; h.rng = mulberry(g.seed ^ 0x5eed); h.next = h.t = 0; }
  const t = Math.max(0, performance.now() - g.goAt) / 1000;
  for (const b of boulders) b.age += t - h.t;
  h.t = t;
  while (h.next <= t) {
    for (let n = 0; n < BOULDER.burst; n++) spawnBoulder(h.rng, t - h.next);
    h.next += BOULDER.every + h.rng() * BOULDER.jitter;
  }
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
  const race = typeof mg !== 'undefined' && mg && mg.def.hill && mg.phase === 'run' ? mg : null;
  if (race) raceBoulders(race);
  else if (hillRace.g) { hillRace.g = null; clearBoulders(); }
  else if (live) {
    boulderT -= dt;
    if (boulderT <= 0) {
      boulderT = BOULDER.every + Math.random() * BOULDER.jitter;
      for (let n = 0; n < BOULDER.burst && boulders.length < BOULDER.max; n++) spawnBoulder();
    }
  } else if (boulders.length) {
    clearBoulders();
  }
  const feet = pos.y - PLAYER.height;
  // Up on the crown, where they only just set off, there is no dodging them. The
  // way over to the sluice gate is safe there; a race is run to the old rules.
  const onTop = !race && Math.hypot(pos.x - HILL.x, pos.z - HILL.z) < 4;
  for (let i = boulders.length - 1; i >= 0; i--) {
    const b = boulders[i];
    const was = b.d;
    if (race) b.d = HILL.topHalf * 0.6 + b.spd * b.age;
    else b.d += b.spd * dt;
    const bx = HILL.x + Math.cos(b.a) * b.d, bz = HILL.z + Math.sin(b.a) * b.d;
    const by = hillHeightAt(bx, bz) + b.r;
    b.mesh.position.set(bx, by, bz);
    const roll = (b.d - was) / b.r;   // tumbling, about an axis across its path
    b.mesh.rotateOnWorldAxis(new THREE.Vector3(b.sz, 0, -b.sx).normalize(), roll);
    // they come to rest at the foot of the slope, short of where climbers start
    if (b.d > HILL.baseHalf + 2) { scene.remove(b.mesh); boulders.splice(i, 1); continue; }
    // squashed by a boulder: only while you are actually up on the hill
    if (live && !onTop && !driving && !riding &&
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
  for (let i = 0; i < 5; i++) {              // solid all round: boxes laid across it
    const a = -0.8 + i * 0.4;
    addObstacle(48, 50 + a * 1.65, 1.65 * Math.sqrt(1 - a * a), 0.33, 0, 0.47);
  }
  buildTree(48, 50, 1.1);
  for (const [tx, tz] of [[30, 64], [66, 64], [30, 36], [66, 36], [48, 32]])
    buildTree(tx, tz, 0.9 + ((tx * 7 + tz * 3) % 5) * 0.12);
}
for (const id of ['roma', 'sakura', 'dragon', 'delhi', 'ranch', 'catch']) SHOPS.put(id);      // shops-food.js
HOMES.finish();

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
