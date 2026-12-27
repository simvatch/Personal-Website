// ferry.js — the river ferry. Once the water is back, four launches work the
// river between six landings, turning round at each end. The jetties stood there
// all along, weathered, from when the river last ran — so the service needs no
// building, only water.
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

const FERRY = { speed: 16, dock: 4.5, boats: [], stops: [], length: 0 };
let ferry = null;            // the launch you are aboard, or null

// Cumulative distance to each corner of the course, so a landing can be named by
// the bend it sits on and every boat can be driven by one number.
const riverRun = [0];
for (let i = 1; i < RIVER.path.length; i++)
  riverRun.push(riverRun[i - 1] + Math.hypot(RIVER.path[i][0] - RIVER.path[i - 1][0],
                                             RIVER.path[i][1] - RIVER.path[i - 1][1]));
FERRY.length = riverRun[riverRun.length - 1];

// Where a boat is, and which way it points, `d` metres down the river.
function riverAt(d) {
  d = Math.max(0, Math.min(FERRY.length, d));
  let i = 0;
  while (i < riverRun.length - 2 && riverRun[i + 1] < d) i++;
  const [ax, az] = RIVER.path[i], [bx, bz] = RIVER.path[i + 1];
  const len = riverRun[i + 1] - riverRun[i] || 1;
  const t = (d - riverRun[i]) / len;
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t,
           dx: (bx - ax) / len, dz: (bz - az) / len };
}

// Six landings, spread the length of the valley. `vertex` is the corner of the
// course each stands on, `side` which bank it is built out from, and `reach` how
// far out — the crossing needs more, to clear the footbridge ramp.
const FERRY_STOPS = [
  { vertex: 0,  name: 'Spring Landing', side: 1,  reach: 5.3, off: 12 },   // clear of the road bridge, not under it
  { vertex: 3,  name: 'North Meadow',   side: 1,  reach: 5.3 },
  { vertex: 5,  name: 'Top Bend',       side: 1,  reach: 5.3 },
  { vertex: 7,  name: 'Park North',     side: 1,  reach: 5.3 },
  { vertex: 8,  name: 'The Crossing',   side: 1,  reach: 5.3, off: -13 },   // short of the bridge
  { vertex: 11, name: 'Lake Quay',      side: -1, reach: 6.1 },   // east shore, not the water
];
for (const st of FERRY_STOPS) {
  st.d = riverRun[st.vertex] + (st.off || 0);
  const p = riverAt(Math.min(st.d, FERRY.length - 0.01));
  // out to one side, square to the current, so the jetty stands on the bank
  st.jx = p.x + p.dz * st.reach * st.side;
  st.jz = p.z - p.dx * st.reach * st.side;
  FERRY.stops.push(st);

  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 3.4), mat.woodL);
  deck.position.y = 0.31;
  deck.castShadow = deck.receiveShadow = true;
  g.add(deck);
  for (const px of [-1.3, 1.3]) for (const pz of [-1.5, 1.5]) {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.8, 7), mat.woodD);
    pile.position.set(px, 0.4, pz);
    g.add(pile);
  }
  for (const px of [-1.45, 1.45]) {          // a rail down each side of the jetty
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 3.4), mat.wood);
    rail.position.set(px, 1.05, 0);
    g.add(rail);
    for (const pz of [-1.5, 0, 1.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 0.12), mat.woodD);
      post.position.set(px, 0.72, pz);
      g.add(post);
    }
  }
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), mat.woodD);
  mast.position.set(0, 1.3, -1.5);
  g.add(mast);
  const sign = makeSign(st.name.toUpperCase());
  sign.scale.set(0.66, 0.66, 1);
  sign.position.set(0, 2.25, -1.42);
  g.add(sign);
  g.position.set(st.jx, 0, st.jz);
  g.rotation.y = Math.atan2(p.dx, p.dz);
  scene.add(g);
  addPlatform(st.jx, st.jz, 1.5, 1.7, 0.4);
  // the two side rails are solid; the ends stay open so you can walk aboard
  for (const px of [-1.45, 1.45])
    addObstacle(st.jx + p.dz * px, st.jz - p.dx * px, 0.55, 0.55, 0.4, 1.5);
}

function makeFerryMesh() {
  const g = new THREE.Group();
  const hullM = new THREE.MeshLambertMaterial({ color: 0x7a4a2a });
  const trimM = new THREE.MeshLambertMaterial({ color: 0xe8dcc0 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 5.0), hullM);
  hull.position.y = 0.35;
  hull.castShadow = true;
  g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.8, 4), hullM);
  bow.rotation.set(Math.PI / 2, 0, Math.PI / 4);
  bow.position.set(0, 0.35, 3.3);
  bow.scale.set(1, 1, 0.7);
  g.add(bow);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 4.8), mat.woodL);
  deck.position.y = 0.5;
  g.add(deck);
  for (const tz of [-1.4, 0.2, 1.6]) {       // benches for the passengers
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.4), mat.woodD);
    seat.position.set(0, 0.72, tz);
    g.add(seat);
  }
  for (const px of [-1.05, 1.05]) for (const pz of [-1.8, 1.8]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.08), trimM);
    post.position.set(px, 1.3, pz);
    g.add(post);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 4.2),
                                new THREE.MeshLambertMaterial({ color: 0x2a6a3c }));
  canopy.position.y = 2.05;
  canopy.castShadow = true;
  g.add(canopy);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.08), trimM);
  rail.position.set(0, 0.95, -2.45);
  g.add(rail);
  // the mast is kept short: everything aboard has to clear the footbridge deck
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), mat.woodD);
  pole.position.set(0, 2.35, -2.2);
  g.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.36),
    new THREE.MeshLambertMaterial({ color: 0x48a848, side: THREE.DoubleSide }));
  flag.position.set(0.35, 2.55, -2.2);
  g.add(flag);
  return g;
}

// Four launches, spread down the river, half of them heading each way, so a
// landing is never long without one.
for (let i = 0; i < 4; i++) {
  const mesh = makeFerryMesh();
  mesh.visible = false;
  scene.add(mesh);
  const at = Math.round((i / 4) * (FERRY.stops.length - 1));
  FERRY.boats.push({ mesh, s: FERRY.stops[at].d, dir: i % 2 ? -1 : 1,
                     wait: 1 + i * 1.5, target: at, atStop: FERRY.stops[at],
                     x: FERRY.stops[at].jx, z: FERRY.stops[at].jz, yaw: 0 });
}

// Which landing is next in the direction a boat is going? At the two ends it
// turns round and works back up the river.
function ferryNextTarget(f) {
  const i = FERRY.stops.indexOf(f.atStop);
  let n = i + f.dir;
  if (n < 0 || n >= FERRY.stops.length) { f.dir = -f.dir; n = i + f.dir; }
  f.target = n;
}

// The river is wide enough for two launches to pass abreast: a boat keeps to
// the side of the centreline that matches its direction, the way traffic
// keeps to one side of a road, so boats heading opposite ways clear each
// other instead of needing to queue.
const FERRY_LANE = 2.0;
// Boats travelling the *same* way share a lane and still can't overtake, so
// a following boat's desired move is capped against the one ahead of it.
// Boats heading opposite ways are in different lanes and never need this.
const FERRY_GAP = 6;

function updateFerries(dt) {
  for (const f of FERRY.boats) {
    f.mesh.visible = RIVER.flowing;
    if (!RIVER.flowing) { f.ns = f.s; continue; }
    if (f.wait > 0) {
      f.wait -= dt;
      if (f.wait <= 0) { ferryNextTarget(f); f.atStop = null; }
      f.ns = f.s;
    } else {
      const goal = FERRY.stops[f.target].d;
      const step = FERRY.speed * dt;
      f.ns = Math.abs(goal - f.s) <= step ? goal : f.s + Math.sign(goal - f.s) * step;
    }
  }
  if (RIVER.flowing) {
    // Boats can't pass each other, so their order along the river never
    // changes — resolve neighbour pairs left-to-right then right-to-left so
    // a boat squeezed from both sides settles instead of overlapping either.
    const order = FERRY.boats.slice().sort((a, b) => a.s - b.s);
    for (let i = 0; i < order.length - 1; i++) {
      const a = order[i], b = order[i + 1];
      if (a.dir !== b.dir) continue;   // different lanes — free to pass
      if (b.ns - a.ns < FERRY_GAP) {
        const mid = (a.ns + b.ns) / 2;
        a.ns = Math.min(a.ns, mid - FERRY_GAP / 2);
        b.ns = Math.max(b.ns, mid + FERRY_GAP / 2);
      }
    }
    for (let i = order.length - 1; i > 0; i--) {
      const a = order[i - 1], b = order[i];
      if (a.dir !== b.dir) continue;
      if (b.ns - a.ns < FERRY_GAP) a.ns = Math.min(a.ns, b.ns - FERRY_GAP);
    }
  }
  for (const f of FERRY.boats) {
    if (!RIVER.flowing) continue;
    f.s = f.ns;
    if (f.wait <= 0) {
      const goal = FERRY.stops[f.target].d;
      // held short of the dock by a boat still occupying the lane ahead —
      // wait for the lane to clear rather than counting this as arrival
      if (Math.abs(goal - f.s) < 0.05) {
        f.s = goal;
        f.atStop = FERRY.stops[f.target];
        f.wait = FERRY.dock;
      }
    }
    const p = riverAt(f.s);
    // offset across the channel by direction, not just sat on the centreline —
    // this is what actually keeps opposite-direction boats clear of each other
    f.x = p.x - p.dz * FERRY_LANE * f.dir;
    f.z = p.z + p.dx * FERRY_LANE * f.dir;
    // pointing the way it is going, which is backwards on the return leg
    const heading = Math.atan2(p.dx, p.dz) + (f.dir < 0 ? Math.PI : 0);
    let turn = heading - f.yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    f.yaw += turn * Math.min(1, dt * 3);
    f.mesh.position.set(f.x, 0, f.z);
    f.mesh.rotation.y = f.yaw;
  }
  // riding one: you stand on the deck and the river does the walking
  if (ferry) {
    pos.set(ferry.x, 2.15, ferry.z);
    vel.y = 0;
    if (ferry.atStop && ferry.wait > FERRY.dock - 0.1) toast(`Now calling at ${ferry.atStop.name}`);
  }
}

function boardFerry(f) {
  ferry = f;
  // face the way the boat is pointing — otherwise you keep whatever look
  // direction you had on the jetty, which is rarely the way it's about to sail
  yaw = f.yaw + Math.PI;
  pitch = 0;
  toast('Aboard the ferry — press E at any landing to step ashore.');
}
function leaveFerry() {
  if (!ferry) return;
  const st = ferry.atStop || FERRY.stops[ferry.target];
  pos.set(st.jx, PLAYER.height + 0.4, st.jz);
  vel.y = 0;
  ferry = null;
}
// true while the launch you are on is tied up and you may get off
function ferryDocked() { return !!ferry && ferry.wait > 0.3 && !!ferry.atStop; }

// press-E spots for the ferry (called from nearestInteract)
function riverInteract(cand, grounded) {
  if (!RIVER.flowing || !grounded || ferry) return;
  for (const f of FERRY.boats) {
    if (f.wait <= 0.3 || !f.atStop) continue;
    cand(f.atStop.jx, f.atStop.jz, 4.5,
         `Press E to board the ferry at ${f.atStop.name}`, () => boardFerry(f));
  }
}
