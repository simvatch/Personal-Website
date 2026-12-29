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
RIVER.spring = [HILL.x, HILL.z + HILL.baseHalf + 1.5];   // the mouth of the spring
RIVER.gate = [HILL.x, HILL.z + 2.4];                     // the sluice stones at the summit

// ---------- materials ----------
const riverMat = {
  stone: new THREE.MeshLambertMaterial({ color: 0x8f8f8f }),
};

const riverBlocks = [];     // collision boxes, only in the obstacle list while it flows
// The eastern crossing is a hole in that wall — but an open hole would let you
// walk over the water and make the footbridge pondless, so it is filled with
// water like everywhere else until the bridge is actually standing on it.
const crossingBlocks = [];

// Every collision box carries a `_flowDist` (and the water a distance to match): how far along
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

// Is this point in the mouth of a crossing, where the bed runs under a bridge?
function inCrossing(x, z) {
  for (const c of RIVER.crossings)
    if (Math.hypot(x - c.x, z - c.z) < c.r) return c;
  return null;
}

// ---------- what stops you walking into it ----------
// The bed, the banks, the water and the cascade are drawn by landscape.js.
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
}

addObstacle(RIVER.spring[0], RIVER.spring[1] - 0.9, 2.4, 1.5, 0, 0.6);   // the stone mouth of the spring, up to the bridge wall

// ---------- the old road bridge on the ring road ----------
// It has stood since the founder's day, which is why the ring road never had to
// care that the river was there. Parapets sit outside the asphalt.
{
  const c = RIVER.crossings[0];
  for (const sz of [-4.1, 4.1]) {
    addObstacle(c.x, c.z + sz, 5.86, 0.3, 0, 0.95);
  }
  for (const sz of [-3.43, 3.43]) addPlatform(c.x, c.z + sz, 6.4, 0.43, 0.12);   // the footways; bridges.js draws it all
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
  for (const sx of [-3.85, 3.85])   // clear of the launches either side of the middle
    for (const sz of [-1.6, 1.6]) {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 1.5, 10), NATURE.stoneMat);
      pier.position.set(c.x + sx, 0.05, c.z + sz);
      pier.castShadow = true;
      scene.add(pier);
    }
  // the timber that stands on them is put together in bridges.js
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
const flowUnits = riverBlocks.concat(crossingBlocks);
function startRiver() {
  if (RIVER.flowing) return;
  // Loading a save where the gate is already cleared should show a full river,
  // not replay a minute of the water working its way downhill.
  if (typeof spLoading !== 'undefined' && spLoading) { fillRiverInstantly(); return; }
  RIVER.flowing = true;
  RIVER.fillDist = 0;
  toast('Water! The spring gate is open — listen, it\'s running again.');
}
// Replaying a finished save should not re-run the multi-minute animation —
// jump straight to "already full" instead.
function fillRiverInstantly() {
  RIVER.flowing = true;
  RIVER.fillDist = Infinity;
  for (const b of riverBlocks) if (!obstacles.includes(b)) obstacles.push(b);
  for (const b of crossingBlocks) if (!obstacles.includes(b)) obstacles.push(b);
}
function updateRiver(dt) {
  if (!RIVER.flowing || RIVER.fillDist === Infinity) return;
  RIVER.fillDist += dt * RIVER_FILL_RATE;
  let reachedEnd = true;
  for (const u of flowUnits) {
    if (u._flowDist > RIVER.fillDist) { reachedEnd = false; continue; }
    if (!obstacles.includes(u)) obstacles.push(u);   // riverBlocks / crossingBlocks entries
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
    addObstacle(c.x, c.z + sz, FOOT.run, 0.14, 0.3, FOOT.top + 1.8);   // out of reach of a jump, as the river's edge is
  toast('The eastern crossing is open again!');
}

// True when a point is in the running water — used to keep the wolves, and
// anything else that wanders, out of the river.
function inRiver(x, z) {
  if (!RIVER.flowing) return false;
  for (const b of RIVER.bridgeBuilt ? riverBlocks : riverBlocks.concat(crossingBlocks))
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return true;
  return false;
}
