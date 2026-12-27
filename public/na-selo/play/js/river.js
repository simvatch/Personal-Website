// river.js — the founder's river: the dry bed it left behind, the spring on the
// boulder hill that once fed it, the cascade down the north face, and the two
// crossings. The bed is laid out from the start and stands dry; clearing the
// spring gate (see dad.js) sends the water down it, and only then does the
// river become something you have to bridge.
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// The course, north-west to south-east: it wells up at the foot of the boulder
// hill's NORTH face — the opposite side from where the Boulder Climb starts —
// runs out over the ring road, along the top of the map, down the eastern edge
// clear of every road in the sports park, and empties into the rowing lake.
const RIVER = {
  // Wide enough for two launches to pass abreast (see the lane offset in
  // ferry.js) rather than queuing nose to tail down a single-file channel.
  width: 8.0,
  // The last leg swings wide of the boathouse quay: run straight at the lake's
  // north-east corner and the river comes down on top of the cox and the oars
  // his crew have lost along the bank.
  path: [[-46, 69], [-43, 82], [-18, 98], [40, 112], [92, 146], [150, 160],
         [205, 150], [232, 96], [232, 20], [232, -42], [216, -78], [203, -92]],
  // Where the bed is left open. The ring road has carried a stone bridge since
  // the founder's day (so the traffic never stops); the eastern crossing is the
  // one that washed away, and the one you rebuild.
  crossings: [{ x: -44.9, z: 74, r: 8.0, road: true },
              { x: 232, z: 20, r: 6.5, road: false }],
  flowing: false,
  bridgeBuilt: false,
};
// The bed sits in a shallow trough: the banks stand a little proud of the ground,
// the bed a little below them, and the water fills the dip between the two. The
// water plane has to sit above the (wider) bank plane or the bank simply paints
// over it — the whole river would render as a strip of dry sand.
RIVER.bankY = 0.10;
RIVER.bedY = 0.02;
RIVER.waterY = 0.14;
RIVER.spring = [HILL.x, HILL.z + HILL.baseHalf + 1.5];   // the mouth of the spring
RIVER.gate = [HILL.x, HILL.z + 2.4];                     // the sluice stones at the summit

// ---------- materials ----------
const riverMat = {
  bed:   new THREE.MeshLambertMaterial({ color: 0xa8813f }),   // yellow-brown silt, sunk below the banks
  bank:  new THREE.MeshLambertMaterial({ color: 0xc2b48a }),
  // A flat lit color this dark still reads as pale grey-blue under the strong
  // hemisphere + sun lighting outdoors, so a touch of emissive keeps it reading
  // as deep water rather than washing out to a puddle colour.
  water: new THREE.MeshLambertMaterial({ color: 0x123a5c, emissive: 0x0a1f33 }),   // deep, dark and not for wading
  foam:  new THREE.MeshLambertMaterial({ color: 0xbfe0ef }),
  stone: new THREE.MeshLambertMaterial({ color: 0x8f8f8f }),
};

const riverWater = [];      // every wet surface: hidden until the spring is cleared
const riverBlocks = [];     // collision boxes, only in the obstacle list while it flows
// The eastern crossing is a hole in that wall — but an open hole would let you
// walk over the water and make the footbridge pondless, so it is filled with
// water like everywhere else until the bridge is actually standing on it.
const crossingBlocks = [];

// Every wet surface and collision box also carries a `_flowDist`: how far along
// the course, from the summit gate down to the river's mouth, it sits. Opening
// the gate does not switch the whole river on at once — the water runs down
// the hill and out along the bed, reaching each of these in turn (updateRiver,
// below, advances a leading edge along `_flowDist` over real time).
function markFlow(x, dist) { x._flowDist = dist; return x; }
// The bed is built before the cascade appears below it in this file, but the
// cascade is upstream of the bed in the actual flow, so its length has to be
// known up front to offset every bed distance that follows it.
const CASCADE_STEP = 6;                                // "distance" per hill tier
const CASCADE_DIST = (HILL.tiers + 1) * CASCADE_STEP;   // summit gate to foot
const SPRING_DIST = CASCADE_DIST + 4;                   // the basin itself
let bedFlowLen = 0;   // cumulative bed length as the path loop below walks it

// A flat strip laid along a segment. `slab` in sports.js takes a rotation in the
// ground plane; the same trick works here, worked out from the segment's own
// direction so a diagonal reach of river is not a staircase of squares.
function riverStrip(ax, az, bx, bz, w, material, y) {
  const len = Math.hypot(bx - ax, bz - az);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len + w * 0.9, w), material);
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = -Math.atan2(bz - az, bx - ax);
  m.position.set((ax + bx) / 2, y, (az + bz) / 2);
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

// Is this point in the mouth of a crossing, where the bed runs under a bridge?
function inCrossing(x, z) {
  for (const c of RIVER.crossings)
    if (Math.hypot(x - c.x, z - c.z) < c.r) return c;
  return null;
}

// ---------- the bed, laid the length of the course ----------
{
  const P = RIVER.path, W = RIVER.width;
  // Distance-along-flow at each path vertex, so both loops below (segments,
  // then joints) can tag their pieces without re-walking the path.
  const cum = [SPRING_DIST];
  for (let i = 0; i < P.length - 1; i++)
    cum.push(cum[i] + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]));
  const boxHalf = W / 2 - 0.4;   // collision square half-width, scaled with the channel
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1];
    riverStrip(ax, az, bx, bz, W + 3.0, riverMat.bank, RIVER.bankY);   // sandy margin
    riverStrip(ax, az, bx, bz, W, riverMat.bed, RIVER.bedY);           // the silted bed
    riverWater.push(markFlow(riverStrip(ax, az, bx, bz, W - 0.6, riverMat.water, RIVER.waterY), cum[i]));
    // Collision, stepped along the segment so a diagonal reach blocks the way
    // it looks. Left out at the crossings, and in the lake, where the water is
    // already somebody else's problem.
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / 3));
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const gap = inCrossing(x, z);
      if (inLake(x, z)) continue;
      if (gap && gap.road) continue;              // the road bridge already spans it
      // Taller than the player's 1.56m jump apex, or the river would be four
      // metres of standing water you could hurdle and the bridge would be
      // decoration. A horse still clears it, the way it clears the training
      // jumps — updateHorse waves anything airborne through.
      (gap ? crossingBlocks : riverBlocks).push(
        markFlow({ minX: x - boxHalf, maxX: x + boxHalf, minZ: z - boxHalf, maxZ: z + boxHalf, minY: 0, maxY: 1.8 }, cum[i] + len * t));
    }
  }
  // rounded joints, so the corners are not notched
  for (let i = 1; i < P.length - 1; i++) {
    const [x, z] = P[i];
    for (const [r, m, y] of [[(W + 3) / 2, riverMat.bank, 0.046], [W / 2, riverMat.bed, 0.051]]) {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 16), m);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(x, y, z);
      scene.add(disc);
    }
    const wet = new THREE.Mesh(new THREE.CircleGeometry((W - 0.6) / 2, 16), riverMat.water);
    wet.rotation.x = -Math.PI / 2;
    wet.position.set(x, RIVER.waterY + 0.001, z);
    scene.add(wet);
    riverWater.push(markFlow(wet, cum[i]));
  }
  // boulders strewn along the banks, so the bed reads as a watercourse even dry
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let d = 6; d < len; d += 11) {
      const side = ((i + d) % 2) ? 1 : -1;
      const off = (W / 2 + 1.1) * side;
      const rx = ax + dx * d - dz * off, rz = az + dz * d + dx * off;
      if (inCrossing(rx, rz) || inLake(rx, rz)) continue;
      const r = 0.4 + ((i * 5 + d) % 4) * 0.14;
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), riverMat.stone);
      rock.position.set(rx, r * 0.55, rz);
      rock.rotation.set(d, i, d * 0.5);
      rock.castShadow = true;
      scene.add(rock);
    }
  }
}

// ---------- the cascade down the hill's north face ----------
// One ribbon of water per terrace, dropping from the summit gate to the spring
// at the foot. Hidden with the rest of the river until the gate is opened.
for (let t = HILL.tiers; t >= 0; t--) {
  const half = HILL.baseHalf - t * HILL.inset;
  const top = t * HILL.step;
  const dist = (HILL.tiers - t) * CASCADE_STEP;   // 0 at the summit gate, growing downhill
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(2.6, HILL.inset + 0.35), riverMat.foam);
  fall.rotation.x = -Math.PI / 2;
  fall.position.set(HILL.x, top + 0.02, HILL.z + half - HILL.inset / 2);
  riverWater.push(markFlow(fall, dist));
  scene.add(fall);
  if (t > 0) {  // the drop over the lip of each terrace
    const lip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, HILL.step + 0.06), riverMat.water);
    lip.position.set(HILL.x, top - HILL.step / 2, HILL.z + half + 0.03);
    riverWater.push(markFlow(lip, dist + CASCADE_STEP / 2));
    scene.add(lip);
  }
}

// ---------- the spring itself: a stone mouth at the foot of the north face ----------
{
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {          // a horseshoe of kerbstones
    const a = -Math.PI * 0.15 + (i / 6) * Math.PI * 1.3;
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.5), riverMat.stone);
    s.position.set(Math.cos(a) * 2.0, 0.27, Math.sin(a) * 2.0);
    s.rotation.y = -a;
    s.castShadow = true;
    g.add(s);
  }
  const basin = new THREE.Mesh(new THREE.CircleGeometry(1.9, 18), riverMat.water);
  basin.rotation.x = -Math.PI / 2;
  basin.position.y = RIVER.waterY + 0.015;
  riverWater.push(markFlow(basin, SPRING_DIST));
  g.add(basin);
  g.position.set(RIVER.spring[0], 0, RIVER.spring[1]);
  scene.add(g);
  addObstacle(RIVER.spring[0], RIVER.spring[1], 2.4, 2.4, 0, 0.6);
}

// ---------- the old road bridge on the ring road ----------
// It has stood since the founder's day, which is why the ring road never had to
// care that the river was there. Parapets sit outside the asphalt.
{
  const c = RIVER.crossings[0];
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11, 0.18, 9), riverMat.stone);
  deck.position.set(c.x, 0.09, c.z);
  deck.receiveShadow = true;
  scene.add(deck);
  for (const sz of [-4.1, 4.1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(11, 0.75, 0.5), riverMat.stone);
    wall.position.set(c.x, 0.55, c.z + sz);
    wall.castShadow = true;
    scene.add(wall);
    addObstacle(c.x, c.z + sz, 5.5, 0.3, 0, 0.95);
  }
  addPlatform(c.x, c.z, 5.5, 4.5, 0.18);
  // the asphalt already runs over it; this keeps the deck drivable in its own right
  roadRects.push({ minX: c.x - 5.4, maxX: c.x + 5.4, minZ: c.z - 3.2, maxZ: c.z + 3.2 });
}

// ---------- the eastern crossing: stumps now, a footbridge once you build it ----------
// The river runs north-south along here, so the bridge is built east-west, ACROSS
// it. And it is built high, on stepped approaches, because the ferry works this
// reach — a deck at knee height would have the launches sailing through it.
const FOOT = { deck: 3.2, span: 13, width: 4.4, steps: 8, tread: 1.1 };
FOOT.top = FOOT.deck + 0.12;                      // the surface you actually walk on
FOOT.rise = FOOT.top / FOOT.steps;                // 0.42m a step: just inside the stride up
FOOT.run = FOOT.span / 2 + FOOT.steps * FOOT.tread;   // half the whole structure, bank to bank
const footbridge = new THREE.Group();
{
  const c = RIVER.crossings[1];
  // the piers of the bridge that washed away, left standing in the bed
  for (const sx of [-3.4, 3.4])
    for (const sz of [-1.6, 1.6]) {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.8, 8), riverMat.stone);
      pier.position.set(c.x + sx, 0.4, c.z + sz);
      pier.castShadow = true;
      scene.add(pier);
    }
  // the span, carried on trestles standing on those piers
  const deck = new THREE.Mesh(new THREE.BoxGeometry(FOOT.span, 0.24, FOOT.width), mat.woodL);
  deck.position.set(0, FOOT.deck, 0);
  deck.castShadow = deck.receiveShadow = true;
  footbridge.add(deck);
  for (const sx of [-3.4, 3.4])
    for (const sz of [-1.7, 1.7]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, FOOT.deck, 0.24), mat.woodD);
      leg.position.set(sx, FOOT.deck / 2, sz);
      leg.castShadow = true;
      footbridge.add(leg);
    }
  // a stepped approach up each bank
  for (const dir of [-1, 1])
    for (let i = 0; i < FOOT.steps; i++) {
      const top = FOOT.top - (i + 1) * FOOT.rise;
      const x = dir * (FOOT.span / 2 + (i + 0.5) * FOOT.tread);
      const step = new THREE.Mesh(new THREE.BoxGeometry(FOOT.tread, top, FOOT.width), mat.woodL);
      step.position.set(x, top / 2, 0);
      step.castShadow = step.receiveShadow = true;
      footbridge.add(step);
    }
  // handrail the whole way over, dropping with the steps at each end
  for (const sz of [-2.1, 2.1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(FOOT.span, 0.12, 0.12), mat.wood);
    rail.position.set(0, FOOT.top + 1.05, sz);
    footbridge.add(rail);
    for (let x = -FOOT.run + 1; x <= FOOT.run; x += 2.2) {
      const down = Math.max(0, (Math.abs(x) - FOOT.span / 2) / FOOT.tread);
      const h = Math.max(0.6, FOOT.top - down * FOOT.rise);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), mat.woodD);
      post.position.set(x, h + 0.5, sz);
      post.castShadow = true;
      footbridge.add(post);
    }
  }
  footbridge.position.set(c.x, 0, c.z);
  footbridge.visible = false;
  scene.add(footbridge);
}

// ---------- turning it on ----------
// Both of these are called again when a saved game is replayed, so both have to
// be safe to run twice.
// How fast the leading edge travels, in "flow distance" units per second (see
// `_flowDist` above) — the whole course is a couple of hundred units long, so
// this takes the better part of a minute to reach the lake.
const RIVER_FILL_RATE = 5.5;
const flowUnits = riverWater.concat(riverBlocks, crossingBlocks);
function startRiver() {
  if (RIVER.flowing) return;
  // Loading a save where the gate is already cleared should show a full river,
  // not replay a minute of the water working its way downhill.
  if (typeof spLoading !== 'undefined' && spLoading) { fillRiverInstantly(); return; }
  RIVER.flowing = true;
  RIVER.fillDist = 0;
  for (const m of riverWater) m.visible = false;
  toast('Water! The spring gate is open — listen, it\'s running again.');
}
// Replaying a finished save should not re-run the multi-minute animation —
// jump straight to "already full" instead.
function fillRiverInstantly() {
  RIVER.flowing = true;
  RIVER.fillDist = Infinity;
  for (const m of riverWater) m.visible = true;
  for (const b of riverBlocks) if (!obstacles.includes(b)) obstacles.push(b);
  for (const b of crossingBlocks) if (!obstacles.includes(b)) obstacles.push(b);
}
function updateRiver(dt) {
  if (!RIVER.flowing || RIVER.fillDist === Infinity) return;
  RIVER.fillDist += dt * RIVER_FILL_RATE;
  let reachedEnd = true;
  for (const u of flowUnits) {
    if (u._flowDist > RIVER.fillDist) { reachedEnd = false; continue; }
    if (u instanceof THREE.Object3D) u.visible = true;
    else if (!obstacles.includes(u)) obstacles.push(u);   // riverBlocks / crossingBlocks entries
  }
  if (reachedEnd) {
    RIVER.fillDist = Infinity;
    toast('The founder\'s river runs its full length again.');
  }
}
function buildFootbridge() {
  if (RIVER.bridgeBuilt) return;
  RIVER.bridgeBuilt = true;
  footbridge.visible = true;
  const c = RIVER.crossings[1];
  addPlatform(c.x, c.z, FOOT.span / 2, 2.2, FOOT.top);              // the span itself
  for (let i = 0; i < FOOT.steps; i++) {                            // and each step up to it
    const top = FOOT.top - (i + 1) * FOOT.rise;
    for (const dir of [-1, 1])
      addPlatform(c.x + dir * (FOOT.span / 2 + (i + 0.5) * FOOT.tread), c.z,
                  FOOT.tread / 2, 2.2, top);
  }
  for (const sz of [-2.15, 2.15])   // the handrails are solid, so nobody walks off the side
    addObstacle(c.x, c.z + sz, FOOT.run, 0.14, 0.3, FOOT.top + 1.3);
  toast('The eastern crossing is open again!');
}
for (const m of riverWater) m.visible = false;   // dry until the gate is opened

// True when a point is in the running water — used to keep the wolves, and
// anything else that wanders, out of the river.
function inRiver(x, z) {
  if (!RIVER.flowing) return false;
  for (const b of RIVER.bridgeBuilt ? riverBlocks : riverBlocks.concat(crossingBlocks))
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return true;
  return false;
}
