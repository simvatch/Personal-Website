// sports.js — the eastern sports district: the ground it stands on, its venues,
// and the things you can ride, swim, row, kick and putt once you are there.
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ---------- district materials ----------
const sp = {
  turf:    new THREE.MeshLambertMaterial({ color: 0x54923f }),
  turfDk:  new THREE.MeshLambertMaterial({ color: 0x4a8438 }),
  clay:    new THREE.MeshLambertMaterial({ color: 0xb0653c }),
  track:   new THREE.MeshLambertMaterial({ color: 0xa8422e }),
  sand:    new THREE.MeshLambertMaterial({ color: 0xd9c48a }),
  line:    new THREE.MeshBasicMaterial({ color: 0xf4f4f0 }),
  water:   new THREE.MeshLambertMaterial({ color: 0x2f6f9e }),
  poolW:   new THREE.MeshLambertMaterial({ color: 0x2f9ec4 }),
  tile:    new THREE.MeshLambertMaterial({ color: 0xd8e4ea }),
  post:    new THREE.MeshLambertMaterial({ color: 0x8a6a3c }),
  netM:    new THREE.MeshLambertMaterial({ color: 0xf0f0f0, transparent: true, opacity: 0.55 }),
  white:   new THREE.MeshLambertMaterial({ color: 0xf2f2f0 }),
  green:   new THREE.MeshLambertMaterial({ color: 0x3f7d34 }),
  poleRed: new THREE.MeshLambertMaterial({ color: 0xb81e28 }),   // the jumps in the riding school
  poleBlue: new THREE.MeshLambertMaterial({ color: 0x2458a4 }),
  stableW: new THREE.MeshLambertMaterial({ color: 0xc9a97a }),
  stableR: new THREE.MeshLambertMaterial({ color: 0x8a4a32 }),
};

// A flat painted rectangle on the grass (pitch markings, lanes, aprons).
function slab(x, z, w, d, m, y = 0.02, rotY = 0) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
  p.rotation.x = -Math.PI / 2;
  p.rotation.z = rotY;
  p.position.set(x, y, z);
  p.receiveShadow = true;
  scene.add(p);
  return p;
}
function line(x, z, w, d, rotY = 0) { return slab(x, z, w, d, sp.line, 0.03, rotY); }
// A hollow rectangle of painted line, i.e. the markings round a pitch.
function lineBox(x, z, w, d, t = 0.18) {
  line(x, z - d / 2, w, t); line(x, z + d / 2, w, t);
  line(x - w / 2, z, t, d); line(x + w / 2, z, t, d);
}

// ---------- roads, lanes and the walk out from the village ----------
// The village ring road ends at x 77; this is the avenue east to the district.
addRoad(135.5, 0, 119, 9, 0.02);         // main avenue, stopping at the roundabout
addRoad(150, 0, 9, 190, 0.02);           // north-south spine
addRoad(139, 62, 130, 8, 0.02);          // northern cross road, out to the village ring road
addRoad(139, -62, 130, 8, 0.02);         // southern cross road, out to the village ring road
addRoad(150, 100, 9, 84, 0.02);          // lane up to the links and the hurdle ground
// The cross roads meet the village ring road itself (x 74) at their west end —
// one continuous road rather than a second, near-parallel link a few metres in.
addRoad(204, -35.5, 8, 45, 0.02);        // east link: runs behind the archery butts, cross
                                          // road down to the roundabout's south arm

// ---------- roundabout at the far end, so traffic can turn and come back ----------
// Round, with a round island. The four strips below only mark out the square it sits in:
// streets.js paves three of its corners and draws the kerbs and lines, carOnRoad (world.js)
// keeps cars on the circle, and park.js builds the island. The fourth corner, towards
// the car park, stays open as the way in to it.
const ROUNDABOUT = {
  x: 200, z: 0, r: 13, island: 5.2, wall: 4.15,
  // which part of it is (x, z)? 'island', 'road', 'corner' (paved), or '' for none of it
  part(x, z) {
    const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz);
    if (Math.abs(dx) > this.r || Math.abs(dz) > this.r) return '';
    if (d < this.island) return 'island';
    if (d <= this.r || (dx > 0 && dz < 0)) return 'road';
    return dx < 0 && Math.abs(dz) < 4.5 ? 'road' : 'corner';      // the mouth of the avenue
  },
};
{
  const { x: RX, z: RZ, wall } = ROUNDABOUT, first = roadRects.length;
  addRoad(RX, RZ + 9, 26, 8, 0.02);       // the four arms leave a hole in the middle
  addRoad(RX, RZ - 9, 26, 8, 0.02);
  addRoad(RX - 9, RZ, 8, 10, 0.02);
  addRoad(RX + 9, RZ, 8, 10, 0.02);
  for (const r of roadRects.slice(first)) r.round = true;
  for (const a of [0.24, 0.6, 0.97, 1.33]) {                    // the flower bed: a round wall, near enough
    const hx = Math.cos(a) * wall, hz = Math.sin(a) * wall;
    addObstacle(RX, RZ, hx, hz, 0, 0.56);
    addPlatform(RX, RZ, hx, hz, 0.56);                          // jump up and you stand on it
  }
  buildTree(RX, RZ, 1.2);
}

// ---------- second car park, south of the roundabout ----------
// A visitor lot for the far side of the district — five different cars,
// each paintable at its own toolbox (same idea as the village car park).
// Squeezed into the strip between the new east link (x 200-208, running behind
// the archery butts) and the river's eastern run (banks from x 218) — a single
// file of bays down the aisle rather than a row across it, off the roundabout's
// south arm (x 187-213, z -13..-5).
{
  addRoad(213, -24, 8, 30, 0.018);           // the lot, reaching up to the roundabout arm
  const lineZs = [-9, -15, -21, -27, -33, -39];
  for (const lz of lineZs) line(213, lz, 3.6, 0.16);
  const fleet2 = [['taxi', -12], ['limo', -18], ['jeep', -24],
                  ['hatchback', -30], ['buggy', -35.7]];
  for (const [type, z] of fleet2) addWorldCar(type, 213, z, Math.PI);
  buildToolbox(213, -38.65, 0);         // clear of the last car's nose
  toolboxSpots.push([213, -38.65, false]);
  const bg2 = new THREE.Group();
  fbox(bg2, 0.12, 2.6, 0.12, mat.woodD, 0, 1.3, 0);
  const sign2 = bothSides(makeSign('CAR PARK'), 0.02);
  sign2.position.set(0, 2.85, 0);
  bg2.add(sign2);
  bg2.position.set(214.6, 0, -7);      // on the pavement, clear of the drive
  bg2.rotation.y = Math.PI;
  scene.add(bg2);
  // its two posts are made solid in park.js
}

// ---------- centre lines ----------
// The village rings have had dashes down the middle since the start (setup.js);
// the district's roads were bare tarmac, which made them read as car parks from
// a distance. Same dash, laid down every 6m and lifted either side of a junction
// and through the roundabout, where a centre line does not belong.
function parkDashes(from, to, fixed, alongX, gaps = []) {
  for (let a = from; a <= to; a += 6) {
    if (gaps.some(([g0, g1]) => a > g0 && a < g1)) continue;
    addDash(alongX ? a : fixed, alongX ? fixed : a, alongX);
  }
}
parkDashes(82, 184, 0, true, [[144, 156]]);                        // the avenue, minus the spine crossing
parkDashes(-90, 90, 150, false, [[-8, 8], [56, 68], [-68, -56]]);  // north-south spine
parkDashes(78, 200, 62, true, [[144, 156]]);                       // northern cross road
parkDashes(78, 200, -62, true, [[144, 156]]);                      // southern cross road
parkDashes(70, 138, 150, false);                                   // the lane up to the links
parkDashes(-57, -14, 204, false);                                  // east link, behind the archery

// ---------- a new link road, so the park bus has an actual block to loop ----------
// The district only had one road running north-south (the spine), so nothing
// in it was a real loop — any route was forced to double back on itself
// somewhere. This adds a second north-south link, well clear of the
// athletics field, closing a genuine rectangle with the avenue and the
// northern cross road: a real block, on real tarmac the whole way round.
addRoad(86, 31, 6, 62, 0.02);      // the link itself: avenue up to the cross road
addRoad(91, 62, 14, 8, 0.02);      // short spur tying it into the cross road
parkDashes(6, 56, 86, false);

// ---------- the park bus: a real loop, four honest corners ----------
// East along the avenue, north up the new link, east along the cross road,
// south down the spine — never the same stretch of road twice, so it never
// reads as a U-turn.
const PARK_ROAD = { x0: 86, x1: 150, z0: 0, z1: 62 };
const parkRoute = makeRoute(PARK_ROAD, [], [32, 95, 158, 221]);
// Three of these four sit on the inner (track-side) edge of the loop, and the
// athletics oval fills almost the whole inside of that loop — set in from the
// road the way the south stop is, they land right on the running track.
// Pushed out past the track's fenced clearance instead, they stay beside the
// road without a bus shelter standing in someone's lane.
for (const [sx, sz, rot] of [[118, 6.6, Math.PI], [153.5, 31, -Math.PI / 2],
                             [118, 67.5, Math.PI], [82.5, 31, Math.PI / 2]])
  buildBusStop(sx, sz, rot);
// lane 0 keeps them on their own side of the road, leaving room to overtake
addVehicle(makeBus(0x38a06a), parkRoute, 10, 1, 0, 5.2, true);
addVehicle(makeBus(0x38a06a), parkRoute, 10 + parkRoute.PERIM / 2, 1, 0, 5.2, true);

// The other two festival posters (see quests.js) go up out here, now that
// these shelters exist — pinPosterAt finds the nearest busShelters entry.
for (const [px, pz] of [[118, 6.6], [118, 67.5]])
  addPoint('posters', px, pz, 2.2, 'Press E to pin up a festival poster', 'Poster pinned', null)
    .reveal = pinPosterAt(px, pz);

// ---------- park loop traffic: NPC cars circling the cross roads + spine ----------
// The cross roads run out to the village ring road (x74), closing them and the
// spine into a real loop, so local traffic has somewhere to drive besides the avenue.
const parkLoopRoute = makeRoute({ x0: 74, x1: 150, z0: -62, z1: 62 }, [], []);
for (let i = 0; i < 4; i++)
  addVehicle(makeCar(carColors[(i + 1) % carColors.length]),
             parkLoopRoute, i * parkLoopRoute.PERIM / 4, 1, -2.2, 6.5, false);   // well over: on x 74 the ring road's cars come the other way
for (let i = 0; i < 3; i++)
  addVehicle(makeCar(carColors[(i + 6) % carColors.length]),
             parkLoopRoute, i * parkLoopRoute.PERIM / 3 + 20, -1, 2.2, 7, false);

// A sign where the avenue leaves the village.
{
  const g = new THREE.Group();
  fbox(g, 0.16, 3.2, 0.16, mat.woodD, -1.6, 1.6, 0);
  fbox(g, 0.16, 3.2, 0.16, mat.woodD, 1.6, 1.6, 0);
  fbox(g, 3.6, 0.9, 0.12, mat.woodL, 0, 2.9, 0);
  const s = makeSign('SPORTS PARK');
  s.position.set(0, 2.9, 0.09);
  g.add(s);
  g.position.set(92, 0, 6.5);
  g.rotation.y = -Math.PI / 2;
  scene.add(g);
  // you walk between the posts, which park.js makes solid
}

// Houses along the avenue, and a scatter of trees through the whole district.
for (const [hx, hz, rot] of [[112, 14, Math.PI], [126, 14, Math.PI], [140, 14, Math.PI],
                             [112, -14, 0], [126, -14, 0], [140, -14, 0],
                             [168, 14, Math.PI], [182, 14, Math.PI],
                             [168, -14, 0], [182, -14, 0]]) {
  const wall = [mat.wall, sp.stableW, mat.wall2 || mat.wall][Math.abs(hx + hz) % 3] || mat.wall;
  const kind = ['living', 'dining', 'kitchen'][Math.abs(hx * 3 + hz) % 3];
  buildHouse(hx, hz, rot, 8, 7, 3.1, wall, mat.roof, kind);
}
for (const [tx, tz] of [[104, 7.5], [119, 7.5], [133, 7.5], [161, 7.5], [175, 7.5], [183, 7.5],
                        [104, -7.5], [119, -7.5], [133, -7.5], [161, -7.5], [175, -7.5], [183, -7.5],
                        [100, 56], [128, 56], [198, 56], [100, -56], [128, -56],
                        [141, 70], [141, 108], [159, 70], [159, 130], [100, 104], [100, 130]])
  buildTree(tx, tz, 0.9 + ((tx * 7 + tz * 3) % 5) * 0.12);

// ==================== 1. Stables, horse track and training ground ====================
// pulled 8m back off the yard: the block used to all but touch Dad's red
// bungalow (BUNGALOW in dad.js, z -22..-14)
const STABLE = { x: 110, z: -36 };
// the coats that go with these colours, and the horse itself, are in horses.js
const HORSE_COLOURS = [
  ['Chestnut', 0x8a4a24], ['Bay', 0x6b3a1c], ['Black', 0x2a2420], ['Grey', 0x9a9a96],
  ['Palomino', 0xd9b06a], ['Roan', 0xa87c6a], ['Dun', 0xc0a068], ['White', 0xeceae2],
  ['Piebald', 0x4a4038], ['Strawberry', 0xc07a5c],
];

const horses = [];
function addHorse(name, colour, x, z, yaw) {
  const mesh = makeHorseMesh(colour);
  mesh.position.set(x, 0, z);
  mesh.rotation.y = yaw - Math.PI / 2;  // the model's nose is +x, travel is +z
  mesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(mesh);
  const h = { name, colour, x, z, yaw, speed: 0, y: 0, vy: 0, onGround: true, rider: null, mesh,
              obstacle: Object.assign(addObstacle(x, z, 1.1, 1.1, 0, 2.6), { horse: true }) };
  horses.push(h);
  // Calibrate the box to the horse's actual (slimmer, yaw-aligned) footprint
  // right away — left at the full 1.1x1.1 square, a stalled horse nearly fills
  // its 2.4m-wide stall and leaves no room to stand close enough to mount it.
  syncHorse(h);
  return h;
}
function syncHorse(h) {
  const off = h.off;                // still easing into where it was left (multiplayer.js)
  placeHorse(h.mesh, h.x + (off ? off.x : 0), h.y || 0, h.z + (off ? off.z : 0), h.yaw + (off ? off.yaw : 0));
  const s = Math.abs(Math.sin(h.yaw)), c = Math.abs(Math.cos(h.yaw));
  const hx = 0.5 * c + 1.2 * s, hz = 0.5 * s + 1.2 * c;
  const o = h.obstacle;
  o.minX = h.x - hx; o.maxX = h.x + hx; o.minZ = h.z - hz; o.maxZ = h.z + hz;
}

// The stable block: ten stalls under one roof, open along the front.
{
  const g = new THREE.Group();
  const W = 24, D = 9, H = 3.4, t = 0.2;
  fbox(g, W, H, t, sp.stableW, 0, H / 2, -D / 2);                  // back wall
  fbox(g, t, H, D, sp.stableW, -W / 2, H / 2, 0);                  // ends
  fbox(g, t, H, D, sp.stableW, W / 2, H / 2, 0);
  for (let i = 0; i <= 10; i++)                                    // stall dividers
    fbox(g, 0.16, 2.2, D - 1.4, mat.woodD, -W / 2 + i * (W / 10), 1.1, -0.5);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 0.3, D + 1.4), sp.stableR);
  roof.position.y = H + 0.15;
  roof.castShadow = true;
  g.add(roof);
  for (const rz of [-D / 2 + 0.4, D / 2 - 0.4])                    // eave posts
    for (let i = 0; i <= 5; i++)
      fbox(g, 0.18, H, 0.18, mat.woodD, -W / 2 + i * (W / 5), H / 2, rz);
  const s = makeSign('STABLES');
  s.position.set(0, H + 0.9, D / 2 + 0.2);
  g.add(s);
  g.position.set(STABLE.x, 0, STABLE.z);
  scene.add(g);
  const T = houseTransform(STABLE.x, STABLE.z, 0);
  T.addWall(0, -D / 2, W / 2, t / 2);                               // walls are solid
  T.addWall(-W / 2, 0, t / 2, D / 2);
  T.addWall(W / 2, 0, t / 2, D / 2);
  // Flagged as a fence rather than a wall: it still blocks walking through, but
  // shouldn't stop the mount prompt from reaching a horse boxed in on both
  // sides — only the actual stable walls should do that (see wallBetween).
  for (let i = 0; i <= 10; i++)
    T.addBox(-W / 2 + i * (W / 10), -0.5, 0.08, (D - 1.4) / 2).fence = true;
  // one horse per stall, each a different colour, all facing out
  HORSE_COLOURS.forEach(([name, colour], i) => {
    addHorse(name, colour, STABLE.x - W / 2 + (i + 0.5) * (W / 10), STABLE.z + 1.2, 0);
  });
  addPath(STABLE.x, STABLE.z + 8, W, 8);
}

// The horse track: a turf oval with a rail, west of the spine road.
const HTRACK = { x: 115, z: -88, rx: 24, rz: 18, w: 6 };  // pulled off the spine road (clear to x 145)
{
  for (let i = 0; i < 72; i++) {                                   // turf ring
    const a = (i / 72) * Math.PI * 2, a2 = ((i + 1) / 72) * Math.PI * 2;
    const mx = HTRACK.x + Math.cos((a + a2) / 2) * HTRACK.rx;
    const mz = HTRACK.z + Math.sin((a + a2) / 2) * HTRACK.rz;
    const seg = slab(mx, mz, 3.6, HTRACK.w, sp.turfDk, 0.02,
                     -Math.atan2(Math.cos((a + a2) / 2) * HTRACK.rz,
                                 -Math.sin((a + a2) / 2) * HTRACK.rx));
    seg.receiveShadow = true;
  }
  for (let i = 0; i < 48; i++) {                                   // white running rail
    const a = (i / 48) * Math.PI * 2;
    const px = HTRACK.x + Math.cos(a) * (HTRACK.rx - HTRACK.w / 2 - 0.6);
    const pz = HTRACK.z + Math.sin(a) * (HTRACK.rz - HTRACK.w / 2 - 0.6);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), sp.white);
    post.position.set(px, 0.55, pz);
    scene.add(post);
  }
  signPost('RACECOURSE', HTRACK.x, HTRACK.z + HTRACK.rz + 4);
}

// The training ground: a sand school with jumps, east of the stables.
const SCHOOL = { x: 120, z: -46, hw: 18, hd: 11.5 };
{
  slab(SCHOOL.x, SCHOOL.z, SCHOOL.hw * 2, SCHOOL.hd * 2, sp.sand);
  buildFence(SCHOOL.x - SCHOOL.hw, SCHOOL.z - SCHOOL.hd, SCHOOL.x + SCHOOL.hw, SCHOOL.z - SCHOOL.hd);
  // North fence stops short of the stable block (x 98-122), same as the west
  // fence's gap below — otherwise it runs flush across the stalls' open front
  // and blocks the mount prompt on every horse but the two nearest the corner.
  buildFence(124, SCHOOL.z + SCHOOL.hd, SCHOOL.x + SCHOOL.hw, SCHOOL.z + SCHOOL.hd);
  buildFence(SCHOOL.x + SCHOOL.hw, SCHOOL.z - SCHOOL.hd, SCHOOL.x + SCHOOL.hw, SCHOOL.z + SCHOOL.hd);
  buildFence(SCHOOL.x - SCHOOL.hw, SCHOOL.z - SCHOOL.hd, SCHOOL.x - SCHOOL.hw, SCHOOL.z + 4);
  // (the stable block stands across the north end, down to z -40.5 and out to x 122)
  for (const [jx, jz, ry] of [[-13, -5, 0], [-4, -1, 0], [5, -5, 0], [13, 4, 0],
                              [-8, -8.6, Math.PI / 2], [9, -8, Math.PI / 2]]) {
    const j = new THREE.Group();
    for (const sx of [-1.6, 1.6]) fbox(j, 0.16, 1.3, 0.16, sp.white, sx, 0.65, 0);
    for (let b = 0; b < 3; b++)
      fbox(j, 3.2, 0.14, 0.14, b % 2 ? sp.poleBlue : sp.poleRed, 0, 0.45 + b * 0.28, 0);
    newLook(j, 'jump', [], { far: 70 });
    j.position.set(SCHOOL.x + jx, 0, SCHOOL.z + jz);
    j.rotation.y = ry;
    scene.add(j);
    // solid to about a metre, so the rails are something you actually jump
    const across = ry === 0;
    addObstacle(SCHOOL.x + jx, SCHOOL.z + jz, across ? 1.7 : 0.2, across ? 0.2 : 1.7, 0, 1.02);
  }
}

// ==================== 2. Athletics track ====================
const ATH = { x: 118, z: 39, rx: 22, rz: 15, lanes: 5, w: 7 };  // clear of the spine road and the avenue houses
{
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * Math.PI * 2, a2 = ((i + 1) / 80) * Math.PI * 2;
    const am = (a + a2) / 2;
    slab(ATH.x + Math.cos(am) * ATH.rx, ATH.z + Math.sin(am) * ATH.rz, 3.2, ATH.w, sp.track, 0.02,
         -Math.atan2(Math.cos(am) * ATH.rz, -Math.sin(am) * ATH.rx));
  }
  for (let l = 1; l < ATH.lanes; l++)                              // lane lines
    for (let i = 0; i < 80; i++) {
      const am = (i / 80) * Math.PI * 2;
      const f = (l / ATH.lanes - 0.5) * ATH.w;
      const nx = Math.cos(am), nz = Math.sin(am);
      slab(ATH.x + nx * (ATH.rx + f), ATH.z + nz * (ATH.rz + f), 2.6, 0.12, sp.line, 0.035,
           -Math.atan2(nx * ATH.rz, -nz * ATH.rx));
    }
  slab(ATH.x, ATH.z, ATH.rx * 1.5, ATH.rz * 1.3, sp.turf, 0.018); // infield
  signPost('ATHLETICS', ATH.x, ATH.z - ATH.rz - 5);
}

// ---- long jump: runway and sand pit, laid down the middle of the infield ----
// Wide enough for the whole field to jump abreast from one line, and long enough
// that the best jump still lands in sand (see the gauges in compete.js). The
// whole structure has to sit inside the track's inner edge — the infield is an
// ellipse, so its corners are far tighter than its middle, and a runway laid out
// to the west ran straight over the lanes on the bend.
const LONGJUMP = {
  board: [ATH.x - 8, ATH.z],                       // where the field takes off from
  pit: { x0: ATH.x - 7, x1: ATH.x + 6, z0: ATH.z - 7, z1: ATH.z + 8 },   // starts at the board
  apron: { x0: ATH.x - 14, z0: ATH.z - 4, z1: ATH.z + 5 },               // the run-up behind it
};
{
  const p = LONGJUMP.pit, a = LONGJUMP.apron;
  const [bx, bz] = LONGJUMP.board;
  slab((a.x0 + bx) / 2, (a.z0 + a.z1) / 2,
       bx - a.x0, a.z1 - a.z0, sp.clay, 0.021);                          // the run-up
  slab((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2,
       p.x1 - p.x0, p.z1 - p.z0, sp.sand, 0.022);                        // the pit
  line(bx, bz, 0.3, p.z1 - p.z0);                                        // the take-off board
}

// ==================== 3. Football pitch ====================
const PITCH = { x: 192, z: 36, hw: 25, hd: 16 };  // pulled east off the spine road (x 145.5-154.5), which used to sit under the west goal
{
  slab(PITCH.x, PITCH.z, PITCH.hw * 2 + 6, PITCH.hd * 2 + 6, sp.turf, 0.018);
  lineBox(PITCH.x, PITCH.z, PITCH.hw * 2, PITCH.hd * 2);
  line(PITCH.x, PITCH.z, 0.18, PITCH.hd * 2);                      // halfway
  for (let i = 0; i < 40; i++) {                                   // centre circle
    const a = (i / 40) * Math.PI * 2;
    // first arg is the tangential length, second the radial thickness
    line(PITCH.x + Math.cos(a) * 7, PITCH.z + Math.sin(a) * 7, 1.2, 0.18,
         -Math.atan2(Math.cos(a), -Math.sin(a)));
  }
  line(PITCH.x, PITCH.z, 0.5, 0.5);                                // centre spot
  for (const s of [-1, 1]) {                                       // penalty boxes
    lineBox(PITCH.x + s * (PITCH.hw - 7), PITCH.z, 14, 24);
    lineBox(PITCH.x + s * (PITCH.hw - 2.5), PITCH.z, 5, 11);
  }
  // goals: posts, crossbar and a net panel behind
  for (const s of [-1, 1]) {
    const gx = PITCH.x + s * PITCH.hw;
    const g = new THREE.Group();
    for (const pz of [-3.7, 3.7]) fbox(g, 0.2, 2.5, 0.2, sp.white, 0, 1.25, pz);
    fbox(g, 0.2, 0.2, 7.6, sp.white, 0, 2.5, 0);
    const net = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.5, 7.6), sp.netM);
    net.position.set(s * 1.9, 1.25, 0);
    g.add(net);
    fbox(g, 2.0, 0.1, 0.16, sp.white, s * 1.0, 0.05, -3.7);
    fbox(g, 2.0, 0.1, 0.16, sp.white, s * 1.0, 0.05, 3.7);
    newLook(g, 'goal', [], { far: 110, turn: [0, -s * Math.PI / 2, 0] });
    g.position.set(gx, 0, PITCH.z);
    scene.add(g);
    addObstacle(gx, PITCH.z - 3.7, 0.12, 0.12, 0, 2.5);
    addObstacle(gx, PITCH.z + 3.7, 0.12, 0.12, 0, 2.5);
    // the net panel itself is solid, so nobody can stroll in through the back
    // of the goal instead of round the posts
    addObstacle(gx + s * 1.9, PITCH.z, 0.15, 3.8, 0, 2.5);
  }
  signPost('FOOTBALL', PITCH.x, PITCH.z - PITCH.hd - 6);
}
// the ball itself — kickable, and it never leaves the pitch
const ball = { x: PITCH.x, z: PITCH.z, vx: 0, vz: 0, r: 0.34,
               mesh: new THREE.Group().add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), sp.white)) };
ball.mesh.children[0].castShadow = true;
ball.mesh.position.set(ball.x, ball.r, ball.z);
scene.add(ball.mesh);
{
  const patch = new THREE.Mesh(new THREE.IcosahedronGeometry(0.345, 1),
                               new THREE.MeshLambertMaterial({ color: 0x2a2a2a, wireframe: true }));
  ball.mesh.add(patch);
  newLook(ball.mesh, 'football', [], { far: 70 });
}
function kickBall(power = 13) {
  const dx = ball.x - pos.x, dz = ball.z - pos.z;
  const d = Math.hypot(dx, dz) || 1;
  const vx = (dx / d) * power, vz = (dz / d) * power;
  // one device owns the ball: anyone else asks for the kick rather than taking it
  if (!ownBall()) {
    const m = { t: 'kick', vx: +vx.toFixed(2), vz: +vz.toFixed(2) };
    if (COMP.on && COMP.on.goals) sesTellLead(COMP.on, m); else if (net.mode === 'client') netSend(m);
  }
  else if (COMP.on && COMP.on.goals) {
    if (!footKick(COMP.on, COMP.on.field.find(f => f.isMe), vx, vz)) { toast('The ball is not in play for you just now.'); return; }
  } else { ball.vx = vx; ball.vz = vz; }
  toast('Thump!');
}
function resetBall() {
  ball.x = PITCH.x; ball.z = PITCH.z; ball.vx = ball.vz = 0;
}
function updateBall(dt) {
  // rolling friction
  const sp2 = Math.hypot(ball.vx, ball.vz);
  if (sp2 > 0.02) {
    const drop = Math.min(sp2, 5.5 * dt);
    ball.vx -= (ball.vx / sp2) * drop;
    ball.vz -= (ball.vz / sp2) * drop;
    ball.x += ball.vx * dt;
    ball.z += ball.vz * dt;
  } else { ball.vx = ball.vz = 0; }
  // the touchlines are walls: the ball stays on the pitch
  const lx = PITCH.hw - ball.r, lz = PITCH.hd - ball.r;
  const inGoalMouth = Math.abs(ball.z - PITCH.z) < 3.6;
  if (ball.x < PITCH.x - lx) {
    if (inGoalMouth) { toast('⚽ GOAL!'); resetBall(); }
    else { ball.x = PITCH.x - lx; ball.vx = Math.abs(ball.vx) * 0.55; }
  } else if (ball.x > PITCH.x + lx) {
    if (inGoalMouth) { toast('⚽ GOAL!'); resetBall(); }
    else { ball.x = PITCH.x + lx; ball.vx = -Math.abs(ball.vx) * 0.55; }
  }
  if (ball.z < PITCH.z - lz) { ball.z = PITCH.z - lz; ball.vz = Math.abs(ball.vz) * 0.55; }
  else if (ball.z > PITCH.z + lz) { ball.z = PITCH.z + lz; ball.vz = -Math.abs(ball.vz) * 0.55; }
  // running into it nudges it along
  if (!riding && !driving && Math.hypot(pos.x - ball.x, pos.z - ball.z) < ball.r + PLAYER.radius + 0.1
      && Math.hypot(ball.vx, ball.vz) < 6) kickBall(9);
  // ... and the same for anyone else on the pitch
  if (net.mode === 'host')
    for (const rp of remotePlayers.values()) {
      const dx = ball.x - rp.cur.x, dz = ball.z - rp.cur.z, d = Math.hypot(dx, dz) || 1;
      if (d < ball.r + PLAYER.radius + 0.1 && Math.hypot(ball.vx, ball.vz) < 6) {
        ball.vx = dx / d * 9; ball.vz = dz / d * 9;
      }
    }
  ball.mesh.position.set(ball.x, ball.r, ball.z);
  ball.mesh.rotation.x += ball.vz * dt / ball.r;
  ball.mesh.rotation.z -= ball.vx * dt / ball.r;
}

// ==================== 4. Tennis courts ====================
const TENNIS = [[170, 84], [194, 84]];
for (const [cx, cz] of TENNIS) {
  slab(cx, cz, 20, 34, sp.clay);
  lineBox(cx, cz, 11, 24);                                          // doubles box
  lineBox(cx, cz, 8.2, 24);
  line(cx, cz, 8.2, 0.12);                                          // service line
  line(cx, cz - 6, 8.2, 0.12); line(cx, cz + 6, 8.2, 0.12);
  const netG = new THREE.Group();
  for (const px of [-5.8, 5.8]) fbox(netG, 0.14, 1.1, 0.14, sp.post, px, 0.55, 0);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.95, 0.06), sp.netM);
  mesh.position.y = 0.5;
  netG.add(mesh);
  fbox(netG, 11.6, 0.09, 0.09, sp.white, 0, 1.0, 0);
  newLook(netG, 'tennisnet', [], { far: 80 });
  netG.position.set(cx, 0, cz);
  scene.add(netG);
  addObstacle(cx, cz, 5.9, 0.1, 0, 1.0);
}
signPost('TENNIS', 182, 66);

// ==================== 5. Indoor pool ====================
const POOL = { x: 180, z: -30, hw: 16, hd: 11, depth: 1.7, surface: -0.35 };
{
  const g = new THREE.Group();
  const H = 6.5, t = 0.3;
  for (const [bx, bz, bw, bd] of [[0, -POOL.hd, POOL.hw * 2, t], [0, POOL.hd, POOL.hw * 2, t],
                                  [-POOL.hw, 0, t, POOL.hd * 2], [POOL.hw, 0, t, POOL.hd * 2]]) {
    // leave a doorway in the west wall
    if (bx === -POOL.hw) {
      fbox(g, t, H, POOL.hd - 1.6, sp.tile, bx, H / 2, -POOL.hd / 2 - 0.8);
      fbox(g, t, H, POOL.hd - 1.6, sp.tile, bx, H / 2, POOL.hd / 2 + 0.8);
      fbox(g, t, H - 2.4, 3.2, sp.tile, bx, H - (H - 2.4) / 2, 0);
      continue;
    }
    fbox(g, bw, H, bd, sp.tile, bx, H / 2, bz);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(POOL.hw * 2 + 1, 0.4, POOL.hd * 2 + 1), sp.stableR);
  roof.position.y = H + 0.2;
  roof.castShadow = true;
  g.add(roof);
  for (const wz of [-POOL.hd, POOL.hd])                             // clerestory windows
    for (const wx of [-8, 0, 8])
      fbox(g, 3.4, 1.4, 0.12, mat.glass, wx, H - 1.6, wz);
  g.position.set(POOL.x, 0, POOL.z);
  scene.add(g);
  const T = houseTransform(POOL.x, POOL.z, 0);
  addNoHorses(POOL.x, POOL.z, POOL.hw + t / 2, POOL.hd + t / 2);
  T.addBox(0, -POOL.hd, POOL.hw, t / 2);
  T.addBox(0, POOL.hd, POOL.hw, t / 2);
  T.addBox(POOL.hw, 0, t / 2, POOL.hd);
  T.addBox(-POOL.hw, -POOL.hd / 2 - 0.8, t / 2, (POOL.hd - 1.6) / 2);
  T.addBox(-POOL.hw, POOL.hd / 2 + 0.8, t / 2, (POOL.hd - 1.6) / 2);
  // tiled deck — laid as a frame round the tank, or it would roof the hole over
  {
    const ix0 = POOL.x - POOL.hw + 0.3, ix1 = POOL.x + POOL.hw - 0.3;
    const iz0 = POOL.z - POOL.hd + 0.3, iz1 = POOL.z + POOL.hd - 0.3;
    slab((ix0 + POOL_HOLE.x0) / 2, (iz0 + iz1) / 2, POOL_HOLE.x0 - ix0, iz1 - iz0, sp.tile, 0.05);
    slab((POOL_HOLE.x1 + ix1) / 2, (iz0 + iz1) / 2, ix1 - POOL_HOLE.x1, iz1 - iz0, sp.tile, 0.05);
    slab((POOL_HOLE.x0 + POOL_HOLE.x1) / 2, (iz0 + POOL_HOLE.z0) / 2,
         POOL_HOLE.x1 - POOL_HOLE.x0, POOL_HOLE.z0 - iz0, sp.tile, 0.05);
    slab((POOL_HOLE.x0 + POOL_HOLE.x1) / 2, (POOL_HOLE.z1 + iz1) / 2,
         POOL_HOLE.x1 - POOL_HOLE.x0, iz1 - POOL_HOLE.z1, sp.tile, 0.05);
  }
  {
    const W = POOL_HOLE.x1 - POOL_HOLE.x0, D = POOL_HOLE.z1 - POOL_HOLE.z0;
    const cx = (POOL_HOLE.x0 + POOL_HOLE.x1) / 2, cz = (POOL_HOLE.z0 + POOL_HOLE.z1) / 2;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.2, D), sp.tile);
    floor.position.set(cx, -POOL.depth - 0.1, cz);   // tank bottom
    scene.add(floor);
    for (const [wx, wz, ww, wd] of [[cx, POOL_HOLE.z0 - 0.1, W + 0.4, 0.2],
                                    [cx, POOL_HOLE.z1 + 0.1, W + 0.4, 0.2],
                                    [POOL_HOLE.x0 - 0.1, cz, 0.2, D],
                                    [POOL_HOLE.x1 + 0.1, cz, 0.2, D]]) {
      const up = 0.045;           // to just under the deck, or the lawn flickers in the crack between
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, POOL.depth + up, wd), sp.tile);
      wall.position.set(wx, (up - POOL.depth) / 2, wz);
      scene.add(wall);
    }
    // the surface itself, a little below the deck like real water
    slab(cx, cz, W, D, sp.poolW, POOL.surface);
    for (let l = 1; l < 5; l++)
      slab(cx, cz - D / 2 + l * (D / 5), W, 0.16, sp.line, POOL.surface + 0.01);
  }
  // the hall would be pitch dark under its roof otherwise
  const lamp = new THREE.PointLight(0xdff0ff, 1.5, 46, 1.6);
  lamp.position.set(0, 5.2, 0);
  g.add(lamp);
  // a proper door in the west wall, hinged and swinging like the village ones
  const frame = new THREE.Group();
  for (const fz of [-1.6, 1.6]) fbox(frame, 0.34, 2.4, 0.16, mat.woodD, 0, 1.2, fz);
  fbox(frame, 0.34, 0.18, 3.36, mat.woodD, 0, 2.4, 0);
  frame.position.set(-POOL.hw, 0, 0);
  g.add(frame);
  const pivot = new THREE.Group();
  pivot.position.set(-POOL.hw, 0, -1.5);
  const panel = fbox(pivot, 0.1, 2.2, 2.9, mat.glass, 0, 1.1, 1.45);
  panel.castShadow = true;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat.lamp);
  knob.position.set(0.08, 1.1, 2.7);
  pivot.add(knob);
  g.add(pivot);
  doors.push({ pivot, x: POOL.x - POOL.hw, z: POOL.z - 1.5, openAngle: -1.9 });

  // Pool ladders, the usual handrail kind: a pair of posts standing on the deck,
  // bent over the coping, then dropping into the water with rungs between them.
  for (const side of [-1, 1]) {
    const lad = new THREE.Group();
    const inward = -side;                       // which way the water is from here
    const railTop = 1.05;                       // grab-rail height above the deck
    const footY = -POOL.depth + 0.15;           // where the rails stop, near the tank floor
    const reach = 0.62;                         // how far the bend carries them out over the water
    for (const rz of [-0.45, 0.45]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, railTop, 10), mat.metal);
      post.position.set(0, railTop / 2, rz);    // standing on the deck
      lad.add(post);
      const bend = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, reach, 10), mat.metal);
      bend.rotation.z = Math.PI / 2;
      bend.position.set(inward * reach / 2, railTop, rz);
      lad.add(bend);
      const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, railTop - footY, 10), mat.metal);
      drop.position.set(inward * reach, (railTop + footY) / 2, rz);  // sinking into the pool
      lad.add(drop);
    }
    // Rungs between the two drop rails. The top one breaks the surface, so the
    // ladder reads as a ladder — the rest are under water, which is opaque.
    for (let r = 0; r < 4; r++) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.9, 8), mat.metal);
      rung.rotation.x = Math.PI / 2;
      rung.position.set(inward * reach, POOL.surface + 0.12 - r * 0.34, 0);
      lad.add(rung);
    }
    lad.position.set(side * (10 + 0.55), 0, side * 3);  // on the coping, rails over the water
    g.add(lad);
  }

  const s = makeSign('SWIMMING POOL');
  s.position.set(POOL.x - POOL.hw - 0.4, 4.4, POOL.z);
  s.rotation.y = -Math.PI / 2;
  scene.add(s);
  addPath(POOL.x - POOL.hw - 5, POOL.z, 10, 4, Math.PI / 2);
}
const POOL_WATER = { x0: POOL_HOLE.x0, x1: POOL_HOLE.x1, z0: POOL_HOLE.z0, z1: POOL_HOLE.z1 };
function inPoolHall(x, z) { return Math.abs(x - POOL.x) < POOL.hw && Math.abs(z - POOL.z) < POOL.hd; }
function inPoolWater(x, z) {
  return x > POOL_WATER.x0 && x < POOL_WATER.x1 && z > POOL_WATER.z0 && z < POOL_WATER.z1;
}

// ==================== 6. Archery field ====================
const ARCHERY = { x: 162, z: -49.5, len: 34 };
{
  slab(ARCHERY.x + ARCHERY.len / 2, ARCHERY.z, ARCHERY.len + 12, 14, sp.turf, 0.018);
  line(ARCHERY.x, ARCHERY.z, 0.3, 13);                              // shooting line
  for (let i = 0; i < 5; i++) {                                     // straw butts
    const tz = ARCHERY.z - 5 + i * 2.5;
    const t = new THREE.Group();
    for (const sz of [-0.7, 0.7]) fbox(t, 0.12, 1.9, 0.12, mat.woodD, -0.2, 0.95, sz);   // behind the straw
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.22, 16), sp.sand);
    face.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    face.position.set(0, 1.5, 0);
    t.add(face);
    // each ring a little deeper than the one round it, or they flicker through each other
    for (const [rr, col, deep] of [[0.62, 0xf2f2f0, 0.24], [0.42, 0x2a5ca8, 0.26], [0.22, 0xd94848, 0.28], [0.09, 0xf0c030, 0.3]]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, deep, 16),
                                  new THREE.MeshLambertMaterial({ color: col }));
      ring.rotation.set(Math.PI / 2, 0, Math.PI / 2);
      ring.position.set(0, 1.5, 0);
      t.add(ring);
    }
    newLook(t, 'target', [], { far: 30, turn: [0, Math.PI / 2, 0] });
    t.position.set(ARCHERY.x + ARCHERY.len, 0, tz);
    t.rotation.y = Math.PI;
    scene.add(t);
    addObstacle(ARCHERY.x + ARCHERY.len, tz, 0.3, 0.9, 0, 2.4);
  }
  signPost('ARCHERY', ARCHERY.x - 3, ARCHERY.z, -Math.PI / 2);      // facing the road, and the archers
}
// arrows in flight
const arrows = [];
// shared by the player's own shot and every AI archer, so an arrow looks the
// same whoever loosed it
function makeArrowMesh() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), mat.woodL);
  shaft.rotation.x = Math.PI / 2;
  g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), mat.metal);
  head.rotation.x = Math.PI / 2;
  head.position.z = 0.5;
  g.add(head);
  return newLook(g, 'shaft', [], { far: 60 });
}
function shootArrow() {
  drawBow();
  const g = makeArrowMesh();
  scene.add(g);
  const dirX = -Math.sin(yaw) * Math.cos(pitch);
  const dirY = Math.sin(pitch);
  const dirZ = -Math.cos(yaw) * Math.cos(pitch);
  const x = pos.x, y = pos.y - 0.2, z = pos.z;
  const vx = dirX * 42, vy = dirY * 42 + 3, vz = dirZ * 42;
  arrows.push({ g, x, y, z, vx, vy, vz, t: 0 });
  // Other players in the same fixture only ever see their own shot fly —
  // everyone else's bow is a first-person prop attached to their own camera.
  // Send the real shot so it shows up as an actual arrow on their screens too.
  if (COMP.on && COMP.on.ev.id === 'archery') sesSend(COMP.on, { t: 'compFx', k: 'arrow', x, y, z, vx, vy, vz });
}
// A shot fired by someone else in the lobby: it flies and can stick in the
// butts, but it never scores here — the archer's own device is the one that
// counts it.
function spawnRemoteArrow(x, y, z, vx, vy, vz) {
  const g = makeArrowMesh();
  scene.add(g);
  arrows.push({ g, x, y, z, vx, vy, vz, t: 0, remote: true });
}
// An arrow covers two metres in a slow frame, enough to go clean through a butt,
// so its flight is worked out in steps no longer than a frame at 60 a second
function updateArrows(dt) {
  const n = Math.max(1, Math.ceil(dt * 60 - 0.1));
  for (let i = 0; i < n; i++) moveArrows(dt / n);
}
function moveArrows(dt) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    a.vy -= 9.8 * dt;
    a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
    a.t += dt;
    a.g.position.set(a.x, a.y, a.z);
    a.g.rotation.set(Math.atan2(a.vy, Math.hypot(a.vx, a.vz)), Math.atan2(a.vx, a.vz), 0);
    // scoring: within the butt face
    if (Math.abs(a.x - (ARCHERY.x + ARCHERY.len)) < 0.4 && a.y > 0.6 && a.y < 2.4) {
      const tz = Math.round((a.z - ARCHERY.z + 5) / 2.5) * 2.5 + ARCHERY.z - 5;
      const miss = Math.hypot(a.z - tz, a.y - 1.5);
      if (miss < 0.85) {
        if (a.remote) { scene.remove(a.g); arrows.splice(i, 1); continue; }
        const pts = miss < 0.09 ? 10 : miss < 0.22 ? 7 : miss < 0.42 ? 5 : 3;
        if (!compAttempt('archery', pts))
          toast(miss < 0.09 ? '🎯 Gold — bullseye!' : miss < 0.22 ? 'Red — 7 points!'
                : miss < 0.42 ? 'Blue — 5 points!' : 'White — 3 points.');
        scene.remove(a.g); arrows.splice(i, 1); continue;
      }
    }
    const wall = o => a.y > o.minY && a.y < o.maxY && segmentHits(o, a.x - a.vx * dt, a.z - a.vz * dt, a.x, a.z);
    if (a.y <= 0.02 || a.t > 8 || walls.some(wall)) { scene.remove(a.g); arrows.splice(i, 1); }
  }
}

// ==================== 7. Rowing lake ====================
// A rectangular regatta lake — straight banks, so there is a real course to row.
const LAKE = { x: 178, z: -88, hw: 25, hd: 20 };
// Six marked lanes down the middle of it, lane 1 to the south. The water, the
// banks and the buoys are drawn by landscape.js; a regatta lines up in these.
const ROW = { lanes: 6, gap: 5, half: 20,
              z: i => LAKE.z + (i - 2.5) * 5 };
{
  // the quay on the north shore, drawn in bridges.js
  addPlatform(LAKE.x, LAKE.z + LAKE.hd - 1, 7, 2, 0.72);
  signPost('ROWING LAKE', LAKE.x, LAKE.z + LAKE.hd + 1.3);   // in the strip between the bank and the cross road
}
function inLake(x, z) {
  return Math.abs(x - LAKE.x) < LAKE.hw && Math.abs(z - LAKE.z) < LAKE.hd;
}
// Over the fence or out on the water, and not on the quay
function lakeWet(x, z) {
  return Math.abs(x - LAKE.x) < LAKE.hw + 1.2 && Math.abs(z - LAKE.z) < LAKE.hd + 1.2 && !(Math.abs(x - LAKE.x) <= 7 && z >= LAKE.z + LAKE.hd - 3);
}
// The fences can be jumped and the quay has an open side, so the water itself turns a
// walker back too. from: where they stood before this step. Anyone already out on it
// (an old save, say) is put ashore.
function stayDry(fromX, fromZ) {
  if (!lakeWet(pos.x, pos.z)) return;
  if (lakeWet(fromX, fromZ)) { toBank(pos.x, pos.z); return; }
  if (!lakeWet(pos.x, fromZ)) pos.z = fromZ;            // slide along the edge
  else if (!lakeWet(fromX, pos.z)) pos.x = fromX;
  else { pos.x = fromX; pos.z = fromZ; }
}
// Low fences along every bank keep the lake a rowing-only body of water — the
// only way in is off the quay and into the boat. A gap is left in the north
// fence for the quay itself, which the boat is reached from.
{
  const gap = 7.4, fh = 1.3;              // hard up to the ends of the deck
  addObstacle(LAKE.x, LAKE.z - LAKE.hd - 0.5, LAKE.hw + 1, 0.3, 0, fh);           // south bank
  addObstacle(LAKE.x - LAKE.hw - 0.5, LAKE.z, 0.3, LAKE.hd + 1, 0, fh);           // west bank
  addObstacle(LAKE.x + LAKE.hw + 0.5, LAKE.z, 0.3, LAKE.hd + 1, 0, fh);           // east bank
  const sideHalf = (LAKE.hw - gap) / 2;
  addObstacle(LAKE.x - gap - sideHalf, LAKE.z + LAKE.hd + 0.5, sideHalf, 0.3, 0, fh); // north, west of quay
  addObstacle(LAKE.x + gap + sideHalf, LAKE.z + LAKE.hd + 0.5, sideHalf, 0.3, 0, fh); // north, east of quay
}
// The quay stands on piles in the water. It is a walkable platform rather than a
// collision box, so nothing used to stop a boat rowing straight through it.
const QUAY = { x0: LAKE.x - 7.8, x1: LAKE.x + 7.8,
               z0: LAKE.z + LAKE.hd - 3.8, z1: LAKE.z + LAKE.hd + 1.8 };
function boatCanGo(x, z) {
  if (!inLake(x, z) || x < LAKE.x - 22.05 || x > LAKE.x + 24.1) return false;   // short of the lane numbers at each end
  return !(x > QUAY.x0 && x < QUAY.x1 && z > QUAY.z0 && z < QUAY.z1);
}
// The shell on the lake seats four; in a regatta the same boat is drawn as a single
// scull. Both are built in rowing.js, which also moves the sculls.
const boat = { x: LAKE.x + 4, z: LAKE.z + LAKE.hd - 5, yaw: Math.PI / 2, speed: 0,
               mesh: new THREE.Group(), four: makeShell('four'), one: makeShell('one'), crew: [], aboard: false, race: false };
boat.one.visible = false;
boat.mesh.add(boat.four, boat.one);
scene.add(boat.mesh);
shells.push(boat.four, boat.one);
function syncBoat() {
  boat.four.visible = !boat.race;
  boat.one.visible = boat.race;
  for (const m of [boat.four, boat.one]) {
    m.position.set(boat.x, BOAT_Y, boat.z);
    m.rotation.y = boat.yaw;
  }
}
syncBoat();

// ==================== 8. Golf links, twelve holes ====================
// Tee and cup for each hole; the flags stand in the cups.
// A flag with its hole number painted on, so you can tell the twelve apart from
// across the links.
function makeFlagFace(n) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 72;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#c01f2e';                      // as on the detailed flag
  cx.fillRect(0, 0, 128, 72);
  cx.font = 'bold 54px Georgia, serif';
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  cx.fillStyle = '#ffffff';
  cx.fillText(String(n), 64, 38);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;         // or the red comes out pink
  return new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
}
// Out along the east side in long rows, west beside the river, and home to the sign:
// tee x, z, cup x, z.
const GOLF = [];
{
  const holes = [[104, 74, 130, 73], [138, 81, 114, 84], [106, 92, 131, 96], [138, 104, 112, 108],
                 [106, 117, 132, 120], [138, 130, 113, 139], [105, 137, 84, 121], [78, 115, 56, 103],
                 [48, 99, 36, 87], [43, 85, 66, 86], [73, 84, 87, 98], [93, 107, 90, 77]];
  holes.forEach(([tx, tz, hx, hz], i) => {
    const dx = hx - tx, dz = hz - tz, len = Math.hypot(dx, dz), sway = i % 2 ? 2.6 : -2.6;
    GOLF.push({ n: i + 1, tee: [tx, tz], cup: [hx, hz], par: len > 25.5 ? 4 : 3,
                bend: [tx + dx / 2 - dz / len * sway, tz + dz / 2 + dx / len * sway] });   // each fairway bends once
    const hole = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 12), mat.dark);
    cup.position.set(0, 0.03, 0);
    hole.add(cup);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), sp.white);
    pole.position.set(0, 1.1, 0);
    hole.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), makeFlagFace(i + 1));
    flag.position.set(0.45, 1.95, 0);
    hole.add(flag);
    const flagBack = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), makeFlagFace(i + 1));
    flagBack.position.set(0.45, 1.95, -0.01);
    flagBack.rotation.y = Math.PI;                 // readable from either side of the green
    hole.add(flagBack);
    newLook(hole, 'golfflag', [i + 1], { far: 80, lift: 0.045 });
    hole.position.set(hx, 0, hz);
    scene.add(hole);
  });
  signPost('GOLF LINKS', 98, 68);
}
// Everything the links cover, as a box. The plot itself is not square: see golfOut.
const GOLF_BOUNDS = { x0: 31, x1: 143.4, z0: 66.9, z1: 151 };
// Metres outside the plot (negative inside it): the tennis road, the two roads to the
// south, and the bank of the founder's river.
function golfOut(x, z) {
  return Math.max(31 - x, x - 143.4, 66.9 - z, Math.min(79.6 - z, 79.8 - x),
                  ((z - 112) * 52 - (x - 40) * 34) / 62.13 + 7.4, ((z - 146) * 58 - (x - 92) * 14) / 59.67 + 7.4);
}
// Sand and water: centre x, z and half sizes. js/park.js draws them.
const GOLF_TRAPS = [[124.9, 77, 2.5, 1.6], [110.7, 79.2, 2.3, 1.6], [119.7, 87.1, 2.5, 1.6], [116.8, 77.5, 1.7, 1.4],
  [134.4, 91.3, 2.3, 1.6], [108.7, 103.2, 2.3, 1.6], [117.8, 111, 2.5, 1.6], [135.1, 115.1, 2.3, 1.6],
  [114.5, 132.1, 1.7, 1.4], [78.8, 123.6, 2.3, 1.6], [90.5, 121.1, 2.5, 1.6], [58.8, 108.9, 2.5, 1.6],
  [60.8, 82.1, 2.5, 1.6], [92.6, 96.5, 2.3, 1.6], [80.6, 96.6, 2.5, 1.6], [95, 74.1, 2.3, 1.6]];
const GOLF_PONDS = [[62, 94.6, 8.6, 4], [121, 124.6, 6.4, 2.7]];
// Under 1 inside that sand or water, whose edges wander
function golfBlob(x, z, [cx, cz, rx, rz]) {
  const n = Math.atan2(z - cz, x - cx);
  return Math.hypot((x - cx) / rx, (z - cz) / rz) + 0.1 * Math.sin(n * 3 + cx) + 0.06 * Math.sin(n * 2 + cz);
}
// How far the turf rises at a bunker's lip or a pond's bank, and so how high a ball lies
function golfRise(x, z) {
  let y = 0;
  for (const t of GOLF_TRAPS) {
    if (Math.abs(x - t[0]) > 5 || Math.abs(z - t[1]) > 5) continue;
    const d = golfBlob(x, z, t);
    y += 0.2 * Math.exp(-(((d - 1.16) / 0.17) ** 2)) + (d < 1 ? 0.04 * d * d : 0);
  }
  for (const t of GOLF_PONDS) y += 0.16 * Math.exp(-(((golfBlob(x, z, t) - 1.16) / 0.1) ** 2));
  return y;
}
function golfBallY(x, z) { return 0.16 + golfRise(x, z); }
function inGolfPond(x, z) { return GOLF_PONDS.some(t => golfBlob(x, z, t) < 0.98); }
// nobody walks on the water: boxes laid across each pond
for (const [cx, cz, rx, rz] of GOLF_PONDS)
  for (let i = 0; i < 6; i++) {
    const a = -1 + (i + 0.5) / 3;
    addObstacle(cx, cz + a * rz, rx * Math.sqrt(1 - a * a) * 0.95, rz / 6, 0, 3);
  }
const CUP_SPEED = 5;    // how slowly a ball must be moving to drop in
// Everyone plays their own ball, and no two are the same colour — on a shared
// green that is the only way to tell whose is whose.
const GOLF_BALL_COLOURS = [0xf2f2f0, 0xffe14a, 0xff7043, 0x4ad0ff, 0xb04aff,
                           0x4aff8a, 0xff4a9e, 0x8a6a3c];
function golfBallMesh(colour) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8),
                           new THREE.MeshLambertMaterial({ color: colour }));
  m.castShadow = true;
  const g = newLook(new THREE.Group().add(m), 'golfplay', [], { tint: m.material, far: 50 });
  g.skin = m.material;                           // recolour this and both versions follow
  return g;
}
const golf = { hole: 0, strokes: 0, x: GOLF[0].tee[0], z: GOLF[0].tee[1], vx: 0, vz: 0,
               colour: GOLF_BALL_COLOURS[0] };
golf.mesh = golfBallMesh(golf.colour);
scene.add(golf.mesh);
function setMyGolfColour(colour) {
  golf.colour = colour;
  golf.mesh.skin.color.setHex(colour);
}
function placeGolfBall(i) {
  golf.hole = i;
  golf.x = GOLF[i].tee[0]; golf.z = GOLF[i].tee[1];
  golf.vx = golf.vz = 0;
  cancelGolfShot();
}
// Playing a shot: face where you want it to go and press E, which sets the line and
// starts the power gauge; press E again to hit it. The gauge is drawn in compete.js.
const GOLF_REACH = 31.5;      // metres the ball rolls at full power: a little over the longest hole
const GOLF_SWEEP = 2.4;       // seconds for the marker to run up the gauge and back down
const GOLF_DRAG = 6;          // m/s² the turf takes off a rolling ball
const golfShot = { on: false, yaw: 0, t: 0 };
// How far short of the pin, and how far past it, a straight ball still drops in
function golfWindow() {
  const h = GOLF[golf.hole], d = Math.hypot(h.cup[0] - golf.x, h.cup[1] - golf.z);
  return [Math.min(d - 0.5, GOLF_REACH * 0.95), d + CUP_SPEED * CUP_SPEED / (2 * GOLF_DRAG) - 0.1];
}
function golfSweep() {                       // the marker, from 0 at the bottom to 1 at the top
  const u = (golfShot.t % GOLF_SWEEP) / GOLF_SWEEP;
  return u < 0.5 ? u * 2 : 2 - u * 2;
}
function cancelGolfShot() {
  if (!golfShot.on) return;
  golfShot.on = false;
  hideGauge();
}
function putt() {
  if (!golfShot.on) { golfShot.on = true; golfShot.yaw = yaw; golfShot.t = 0; return; }
  const h = GOLF[golf.hole];
  const power = Math.sqrt(2 * GOLF_DRAG * Math.max(0.3, golfSweep() * GOLF_REACH));
  cancelGolfShot();
  golf.from = [golf.x, golf.z];
  golf.vx = -Math.sin(golfShot.yaw) * power;      // my ball is mine to play; the others see where it ends up
  golf.vz = -Math.cos(golfShot.yaw) * power;
  golf.strokes++;
  swingClub();
  toast(`Hole ${h.n} — stroke ${golf.strokes} (par ${h.par})`);
}
function updateGolf(dt) {
  if (golfShot.on) {
    if (horse || rowing || swimming || Math.hypot(pos.x - golf.x, pos.z - golf.z) > 2.6) cancelGolfShot();   // walked off
    else { golfShot.t += dt; drawGolfGauge(golfSweep(), golfWindow()); }
  }
  const s = Math.hypot(golf.vx, golf.vz);
  if (s > 0.05) {
    // moved at the average speed over the frame, so a shot rolls as far on a slow device as on a fast one
    const drop = Math.min(s, GOLF_DRAG * dt), k = 1 - drop / s / 2;
    golf.x += golf.vx * k * dt; golf.z += golf.vz * k * dt;
    golf.vx -= (golf.vx / s) * drop; golf.vz -= (golf.vz / s) * drop;
    const h = GOLF[golf.hole];
    // it has to be dropping in, not hurtling across: a ball at pace rides over
    if (Math.hypot(golf.x - h.cup[0], golf.z - h.cup[1]) < 0.55 && s < CUP_SPEED) {
      const over = golf.strokes - h.par;
      toast(`⛳ Hole ${h.n} in ${golf.strokes} — ${over === 0 ? 'par' : over < 0 ? 'under par!' : 'over par'}`);
      compHoleDone(golf.strokes);
      golf.strokes = 0;
      if (golf.hole + 1 < GOLF.length) placeGolfBall(golf.hole + 1);
      else { toast('All twelve holes played — nice round!'); placeGolfBall(0); }
      return;
    }
  } else { golf.vx = golf.vz = 0; }
  // in a pond: back to where it was played from, with nothing added
  if (inGolfPond(golf.x, golf.z)) {
    [golf.x, golf.z] = golf.from || GOLF[golf.hole].tee;
    golf.vx = golf.vz = 0;
    toast('💦 In the water! Play it again from the same place, no penalty.');
  }
  // out of bounds: drop it back on the tee rather than losing it in the fields
  if (golfOut(golf.x, golf.z) > 1.5) {
    const h = GOLF[golf.hole];
    golf.x = h.tee[0]; golf.z = h.tee[1]; golf.vx = golf.vz = 0;
    golf.strokes++;
    toast('Out of bounds — one shot penalty, play again from the tee.');
  }
  golf.mesh.position.set(golf.x, golfBallY(golf.x, golf.z), golf.z);
}

placeGolfBall(0);

// ==================== kit you hold: a golf club and a bow ====================
// Both hang off the camera like the village's carried items, appear when you are
// close enough to use them, and animate on the shot.
// Built by a function because the other golfers carry one too (see the AI in
// compete.js) — same club, gripped by an avatar instead of hung off the camera.
function makeClubMesh() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 6), mat.metal);
  shaft.position.y = -0.18;
  g.add(shaft);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6), mat.dark);
  grip.position.y = 0.2;
  g.add(grip);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.06), mat.metal);
  head.position.set(0.05, -0.64, 0);
  g.add(head);
  return newLook(g, 'club');
}
const clubHand = makeClubMesh();
const CLUB_REST = 0.6;                       // held out over the ball, so that its head is in view
{
  clubHand.position.set(0.46, -0.3, -0.95);   // high enough that the swing stays in frame
  clubHand.rotation.set(CLUB_REST, 0, 0.35);
  clubHand.visible = false;
  camera.add(clubHand);
}
const bowHand = new THREE.Group();
{
  // Built segment by segment rather than from a torus, so the stave definitely
  // bows the right way: the belly faces the archer and the back curves out
  // toward the target, with the string drawn across the near side.
  const R = 0.36, SPAN = 2.2, SEGS = 10;
  const pt = a => new THREE.Vector3(0, Math.sin(a) * R, -Math.cos(a) * R * 0.42 - 0.06);
  for (let i = 0; i < SEGS; i++) {
    const a0 = -SPAN / 2 + (i / SEGS) * SPAN, a1 = -SPAN / 2 + ((i + 1) / SEGS) * SPAN;
    const p0 = pt(a0), p1 = pt(a1);
    const len = p0.distanceTo(p1);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, len * 1.05, 6), mat.woodD);
    seg.position.copy(p0).lerp(p1, 0.5);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0),
                                      p1.clone().sub(p0).normalize());
    bowHand.add(seg);
  }
  const tip = pt(SPAN / 2);
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, tip.y * 2, 4), sp.white);
  string.position.z = tip.z;                    // straight between the tips, nearest the archer
  bowHand.add(string);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), mat.dark);
  grip.position.copy(pt(0));
  bowHand.add(grip);
  newLook(bowHand, 'bow');
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 5), mat.woodL);
  stick.rotation.x = Math.PI / 2;
  const arrow = newLook(new THREE.Group().add(stick), 'nocked');   // apart from the bow: it is let go
  arrow.position.set(0, 0, -0.2);
  hideInCopies(bowHand.userData, 'arrow', arrow);
  bowHand.add(arrow);
  bowHand.position.set(0.32, -0.34, -0.62);
  bowHand.visible = false;
  camera.add(bowHand);
}
// Both were first-person-only props — nobody else ever saw you holding a club
// or a bow, only the ball or the arrow moving on their own. Putting them in
// `hands` mirrors one into whoever else is looking, the same as a bucket.
hands.club = clubHand;
hands.bow = bowHand;
// Once the archery instructor has handed it over (wolfhunt stage 1+) the bow
// travels with you, so it can be drawn out at the paddocks and not just at
// the butts.
function hasBow() { return questById('wolfhunt').stage >= 1; }
const SWING_TIME = 0.55;   // long enough for the follow-through to read
let swingT = 0, drawT = 0;
function swingClub() { swingT = SWING_TIME; }
function drawBow() { drawT = 0.4; }
function swingTick(dt) {
  // show the club by the ball and the bow on the shooting line
  const nearBall = !horse && !rowing && !swimming &&
                   Math.hypot(pos.x - golf.x, pos.z - golf.z) < 4;
  const atButts = !horse && !rowing && !swimming &&
                  Math.abs(pos.x - ARCHERY.x) < 8 && Math.abs(pos.z - ARCHERY.z) < 8;
  const hunting = !horse && !rowing && !swimming && hasBow() && wolvesShootable();
  // during an event, only in the sport that uses it
  const other = id => !!COMP.on && COMP.on.ev.id !== id;
  clubHand.visible = !other('golf') && (nearBall || swingT > 0);
  bowHand.visible = !other('archery') && (atButts || hunting || drawT > 0);
  if (swingT > 0) {
    swingT = Math.max(0, swingT - dt);
    const p = 1 - swingT / SWING_TIME;
    // The shaft hangs down from the grip, so rotation.x sweeps the head: negative
    // takes it back behind you, zero is straight down at the ball, positive
    // carries it up and forward. So the stroke runs low-to-high — a short nip
    // back, accelerating down through the ball, then up into the follow-through.
    if (p < 0.62) {
      const q = p / 0.62;
      clubHand.rotation.x = -0.35 + q * q * 2.25;      // through the bottom, then up
      clubHand.rotation.z = 0.35 - q * 0.45;
    } else {
      const q = (p - 0.62) / 0.38;                     // settle back to address
      clubHand.rotation.x = 1.9 + (CLUB_REST - 1.9) * q;
      clubHand.rotation.z = -0.1 + 0.45 * q;
    }
  } else { clubHand.rotation.set(CLUB_REST, 0, 0.35); }
  if (drawT > 0) {
    drawT = Math.max(0, drawT - dt);
    const p = 1 - drawT / 0.4;
    bowHand.userData.arrow.position.z = -0.2 + p * 0.5; // the shaft leaves the bow
    bowHand.position.x = 0.32 - Math.sin(p * Math.PI) * 0.05;
  } else {
    bowHand.userData.arrow.position.z = -0.2;
    bowHand.position.x = 0.32;
  }
}

// A swimmer's pose, shared by everyone in the water: the AI in a race, other
// players in the lobby and onlookers. Under way it is a front crawl, face down
// along the surface; stopped, they tread water upright with the head out.
// Put the group where the head is and turn it first, every frame: from how far
// that has moved the pose tells how fast they go, and which way.
// flip: how far through a turn at the wall they are, from 0 to 1; 0 when not turning.
const SWIM_HEAD = BODY.hipY + BODY.headY;        // from the feet to the middle of the head
function swimPose(av, t, surfaceY, flip = 0) {
  const g = av.group, { x, z } = g.position;
  let m = av.swim;
  if (!m || t < m.t || Math.hypot(x - m.x, z - m.z) > 3) m = av.swim = { x, z, t, vx: 0, vz: 0, yaw: g.rotation.y, flat: 0, beat: 0 };
  const dt = Math.min(0.1, t - m.t);
  if (dt > 0) {
    const k = Math.min(1, dt * 8);
    m.vx += ((x - m.x) / dt - m.vx) * k;
    m.vz += ((z - m.z) / dt - m.vz) * k;
  }
  m.x = x; m.z = z; m.t = t;
  if (flip) { rollPose(av, m, flip, surfaceY); return; }
  if (m.roll) {                                  // out of the turn and off the other way
    m.yaw = m.roll.yaw + Math.PI;
    m.flat = 1;
    m.vx = Math.sin(m.yaw) * 3; m.vz = Math.cos(m.yaw) * 3;
    m.roll = null;
  }
  const going = Math.hypot(m.vx, m.vz) > 0.7;
  const turn = turnBy((going ? Math.atan2(m.vx, m.vz) : g.rotation.y) - m.yaw);
  m.yaw += Math.max(-7 * dt, Math.min(7 * dt, turn));
  m.flat += ((going ? 1 : 0) - m.flat) * Math.min(1, dt * 4);
  // lying down swings the legs out behind; near a side there may not be room for them
  const w = m.flat, sin = Math.sin(m.yaw), cos = Math.cos(m.yaw), P = POOL_WATER;
  const room = Math.min(sin > 0 ? (x - P.x0) / sin : sin < 0 ? (x - P.x1) / sin : 9, cos > 0 ? (z - P.z0) / cos : cos < 0 ? (z - P.z1) / cos : 9);
  const lean = Math.min(1.47 * w, Math.asin(Math.max(0, Math.min(1, (room - 0.15) / (SWIM_HEAD + 0.05))))), back = Math.sin(lean) * SWIM_HEAD;
  m.lean = lean;
  g.position.set(x - sin * back, surfaceY + 0.31 - 0.3 * w - Math.cos(lean) * SWIM_HEAD, z - cos * back);
  const a = t * 5.5, s = Math.sin(a);
  g.rotation.set(lean, m.yaw, 0, 'YXZ');
  g.rotateY(-s * 0.3 * w);                       // the shoulder of the arm that is out of the water comes up
  // the crawl: up out of the water, over, in ahead and pulled back underneath. Treading water: hands sculling in front
  av.arms.forEach((arm, i) => {
    const p = a + i * Math.PI, rest = -0.75 + Math.sin(t * 2.4 + i * Math.PI) * 0.3;
    arm.rotation.x = Math.atan2(Math.sin(p) * w + Math.sin(rest) * (1 - w), Math.cos(p) * w + Math.cos(rest) * (1 - w));
  });
  clearHead(av);
  const kick = Math.sin(t * 15) * 0.24 * w + Math.sin(t * 3) * 0.4 * (1 - w);
  av.legs[0].rotation.x = kick;
  av.legs[1].rotation.x = -kick;
  // the name stays straight above the head
  av.tag.position.set(0, av.top + 0.2 - SWIM_HEAD, 0).applyQuaternion(g.quaternion.clone().invert());
  av.tag.position.y += SWIM_HEAD;
  // rings where each hand goes in
  const beat = Math.floor(a / Math.PI);
  if (beat !== m.beat) {
    m.beat = beat;
    const side = beat % 2 ? -0.3 : 0.3;
    if (w > 0.5) swimSplash(x + sin * 0.45 + cos * side, z + cos * 0.45 - sin * side, 0.7);
    else if (beat % 3 === 0) swimSplash(x, z, 0.7);
  }
}
// The turn: tucked up and head over heels, then half round on to the front, facing back
const rollUp = new THREE.Vector3();
function rollPose(av, m, p, surfaceY) {
  const g = av.group, r = m.roll || (m.roll = { yaw: m.yaw, lean: m.lean || 0 });
  const tuck = Math.sin(Math.PI * p), h = SWIM_HEAD * (1 - 0.4 * tuck);      // what they turn about: the head, then the hips
  g.rotation.set(r.lean + (Math.PI * 2 - 1.47 - r.lean) * smooth(p / 0.85), r.yaw, 0, 'YXZ');
  g.rotateY(Math.PI * smooth((p - 0.45) / 0.55));
  rollUp.set(0, h, 0).applyQuaternion(g.quaternion);
  g.position.set(m.x - rollUp.x, surfaceY + 0.01 - 0.35 * tuck - rollUp.y, m.z - rollUp.z);
  for (const leg of av.legs) leg.rotation.x = -1.9 * tuck;
  for (const arm of av.arms) arm.rotation.x = -Math.PI + 1.9 * tuck;         // stretched out, hugging the knees, stretched out
  clearHead(av);
  av.tag.position.set(0, av.top + 0.2 - SWIM_HEAD, 0).applyQuaternion(g.quaternion.clone().invert());
  av.tag.position.y += SWIM_HEAD;
}
// Out of the water: everything the crawl tipped over is set straight again
function swimPoseOff(av) {
  if (!av.swim) return;
  av.group.rotation.set(0, av.swim.yaw, 0, 'XYZ');
  av.tag.position.set(0, av.top + 0.2, 0);
  for (const part of [...av.arms, ...av.legs]) part.rotation.set(0, 0, 0);
  av.swim = null;
}

// ==================== riding, swimming and rowing ====================
let horse = null;      // the horse being ridden
let swimming = false;
let rowing = false;

// Horses are only for riding in your own time, or in the derby
function ridingAllowed() {
  return !mg && (!COMP.on || COMP.on.ev.mode === 'horse');
}
function sendToStall(h) {
  const i = horses.indexOf(h);
  h.x = STABLE.x - 12 + (i + 0.5) * 2.4; h.z = STABLE.z + 1.2; h.yaw = 0;
  h.y = 0; h.vy = 0; h.speed = 0;
  syncHorse(h);
}
// Where a horse was before an event moved it, so it can go back afterwards
function keepSpot(h) { if (!h.back) h.back = { x: h.x, z: h.z, yaw: h.yaw }; }
function returnHorses(areas) {
  if (mg || COMP.on) return;
  let moved = false;
  for (const h of horses) {
    const s = h.back;
    if (!s || h === horse || h.remote || h.rider || areas.some(b => onArea(b, s))) continue;
    h.x = s.x; h.z = s.z; h.yaw = s.yaw;
    h.y = 0; h.vy = 0; h.speed = 0;
    h.back = null;
    syncHorse(h);
    moved = true;
  }
  if (moved) saveHorses();
}
// no nose or tail over the line either
function onArea(b, h, reach = 2.5) {
  return h.x > b.x0 - reach && h.x < b.x1 + reach && h.z > b.z0 - reach && h.z < b.z1 + reach;
}
// A loose horse never stands on a course that is in use: it goes to its stall.
// Every device checks this, so it holds whoever is looking after the horses.
function clearHorsesOff() {
  const areas = [];
  if (COMP.on) areas.push(eventBounds(COMP.on.ev), playArea(COMP.on.ev));
  for (const key of liveVenues()) {
    const f = ROPED[key];
    if (key === 'javelin') areas.push(playArea(eventById('javelin')));   // as far as a throw can land
    else if (f) areas.push({ x0: f.cx - f.rx, x1: f.cx + f.rx, z0: f.cz - f.rz, z1: f.cz + f.rz });
    else if (key === 'golf') areas.push(VENUE_BOUNDS.Golf);
  }
  returnHorses(areas);
  if (!areas.length && !mg) return;
  for (const h of horses) {
    if (h === horse || h.remote || h.rider) continue;
    if (mg ? h.z !== STABLE.z + 1.2 : areas.some(b => onArea(b, h))) {
      keepSpot(h);
      sendToStall(h);
    }
  }
}
function mountHorse(h) {
  if (!ridingAllowed() || !claimHorse(h)) return;
  if (COMP.on) keepSpot(h);
  else h.back = null;               // taken out for a ride, so it stays where it is left
  horse = h;
  h.speed = 0;
  // its own box would block every step it takes, so park it while it is ridden
  h.parked = { minX: h.obstacle.minX, maxX: h.obstacle.maxX,
               minZ: h.obstacle.minZ, maxZ: h.obstacle.maxZ };
  removeObstacle(h.obstacle);
  yaw = h.yaw + Math.PI;
  pitch = 0;
  toast(`${h.name} — W / S to ride, A / D to turn, E to dismount`);
}
// Put a horse down on clear, level ground. Dismounting mid-jump used to leave it
// frozen in the air, and dismounting over a rail or against a fence left it
// standing in the woodwork, so back it off to somewhere it can actually stand.
function groundHorse(h) {
  h.y = 0; h.vy = 0; h.onGround = true; h.speed = 0;
  const standable = (x, z) => inPaddock(x, z) && !inLake(x, z) && !inPoolWater(x, z) &&
                              !spotBlocked(x, z) &&   // its own box is out of the list while ridden
                              !solidsNear(h, x, z).some(s => horseTouches(s, x, z, h.yaw));
  if (standable(h.x, h.z)) return;
  // first try backing straight up, the way it came in
  for (let d = 1.5; d <= 7; d += 0.5) {
    const bx = h.x - Math.sin(h.yaw) * d, bz = h.z - Math.cos(h.yaw) * d;
    if (standable(bx, bz)) { h.x = bx; h.z = bz; return; }
  }
  // otherwise take the nearest clear ground in any direction
  for (let d = 1.5; d <= 12; d += 1) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const nx = h.x + Math.cos(a) * d, nz = h.z + Math.sin(a) * d;
      if (standable(nx, nz)) { h.x = nx; h.z = nz; return; }
    }
  }
}
function dismountHorse() {
  if (!horse) return;
  const h = horse;
  groundHorse(h);                   // on the ground and out of the fence first
  syncHorse(h);                     // so its collision box matches where it ended up
  obstacles.push(h.obstacle);       // solid again now nobody is on it
  stepOff(h.x, h.z, h.yaw);
  horse = null;
  freeMyHorse(h);                   // anyone may take it now
  saveHorses();
}
// Put me back on my feet when somebody else has my horse
function loseHorse(h) {
  h.speed = 0;
  obstacles.push(h.obstacle);
  stepOff(h.x, h.z, h.yaw);
  horse = null;
  toast('Someone else got there first!');
}
// Inside the running rail is the infield, not the course — a horse cannot cut
// across the middle of the racecourse.
function inRaceInfield(x, z) {
  const inner = HTRACK.w / 2 + 0.6;
  const dx = (x - HTRACK.x) / (HTRACK.rx - inner), dz = (z - HTRACK.z) / (HTRACK.rz - inner);
  return dx * dx + dz * dz < 1;
}
// The horses belong to the park: they will not be ridden off across the county.
const PADDOCK = { x0: 86, x1: 208, z0: -114, z1: 140 };
function inPaddock(x, z) {
  return x > PADDOCK.x0 && x < PADDOCK.x1 && z > PADDOCK.z0 && z < PADDOCK.z1;
}
// Would this move push the horse, nose to tail, into a villager? Moves that
// open the gap are always allowed, so it can never get stuck against one.
const HORSE_BODY = { back: -0.75, front: 1.75, r: 0.75 };
function horseGap(n, x, z, yaw) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const dx = n.group.position.x - x, dz = n.group.position.z - z;
  const along = Math.max(HORSE_BODY.back, Math.min(HORSE_BODY.front, dx * fx + dz * fz));
  return Math.hypot(dx - fx * along, dz - fz * along);
}
function horseHitsNPC(h, x, z, yaw) {
  for (const n of npcs) {
    if (n.raceHidden) continue;                 // cleared off the course for a fixture
    const gap = horseGap(n, x, z, yaw);
    if (gap < HORSE_BODY.r && gap < horseGap(n, h.x, h.z, h.yaw)) return true;
  }
  return false;
}
// Scenery with no collision box of its own (signposts, stall posts, boulders,
// the quay) that is still too solid for a horse to walk through.
const horseSolids = [];
function buildHorseSolids() {
  scene.updateMatrixWorld(true);
  const moving = new Set([camera, ball.mesh, golf.mesh, boat.mesh]);
  for (const list of [npcs, vehicles, horses, worldCars, wolves])
    for (const m of list) moving.add(m.group || m.mesh);
  const props = new Set(points.map(p => p.mesh).filter(Boolean));
  const add = (b, mesh, prop) => {
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    if (!inPaddock(cx, cz) || b.max.y < 0.35 || b.min.y > 2.5 || b.max.x - b.min.x > 60) return;
    if (inRaceInfield(cx, cz) && !prop) return;                  // the running rail has its own test
    const o = { minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z,
                minY: b.min.y, maxY: b.max.y, mesh, prop };
    const leaves = mesh.geometry.type === 'IcosahedronGeometry' && b.min.y > 1;
    const covers = k => leaves ? boxGap(k, o) < 0.15         // a horse may stand under a tree
      : o.minX > k.minX - 0.2 && o.maxX < k.maxX + 0.2 && o.minZ > k.minZ - 0.2 && o.maxZ < k.maxZ + 0.2;
    if (obstacles.some(k => k.maxY > 0.2 && covers(k))) return;   // already solid
    horseSolids.push(o);
  };
  const walk = (o, prop) => {
    if (moving.has(o) || o.userData.nature || grassTufts.includes(o)) return;   // trees and stones have boxes of their own; grass is not in the way
    prop = prop || props.has(o);
    if (o.isInstancedMesh) {
      o.geometry.computeBoundingBox();
      const m = new THREE.Matrix4();
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        add(o.geometry.boundingBox.clone().applyMatrix4(m).applyMatrix4(o.matrixWorld), o, prop);
      }
    } else if (o.isMesh && o.geometry.type !== 'PlaneGeometry') {
      o.geometry.computeBoundingBox();
      add(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), o, prop);
    }
    for (const c of o.children) walk(c, prop);
  };
  walk(scene, false);
  // any horse left by an older save where it can no longer be reached goes back to its stall
  for (const h of horses) if (horseLost(h)) sendToStall(h);
}
// Indoors, in the water, or in the middle of something put there since
function horseLost(h) {
  if (inGolfPond(h.x, h.z) || inPoolWater(h.x, h.z) || inLake(h.x, h.z) ||
      noHorses.some(o => h.x > o.minX - 0.5 && h.x < o.maxX + 0.5 && h.z > o.minZ - 0.5 && h.z < o.maxZ + 0.5)) return true;
  const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw), others = new Set(horses.map(o => o.obstacle));
  return solidsNear(h, h.x, h.z).some(s => {
    if (s.v || s.o.prop || others.has(s.o)) return false;
    if (solidGap(s, h.x, h.z) < 0.3) return true;
    for (let d = HORSE_BODY.back; d <= HORSE_BODY.front && !s.low; d += 0.25)
      if (solidGap(s, h.x + fx * d, h.z + fz * d) < HORSE_SIDE - 0.2) return true;    // leaning on it is not in it
    return false;
  });
}
function boxGap(a, b) {
  return Math.max(a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);
}
function stillThere(mesh) {
  let o = mesh;
  for (; o !== scene; o = o.parent) if (!o || !o.visible) return false;
  return true;
}
// Everything near (x, z) that a horse at this height cannot pass through
const HORSE_SIDE = 0.5, HORSE_TOP = 2.6;
function solidsNear(h, x, z) {
  const near = [], racing = !!(COMP.on && COMP.on.ev.mode === 'horse');
  const own = new Set(), cars = new Set(worldCars.map(c => c.obstacle));
  own.add(h.obstacle);
  if (racing) for (const o of horses) if (o.remote) own.add(o.obstacle);   // rivals never box you in
  const consider = o => {
    if (o.minX > x + 4 || o.maxX < x - 4 || o.minZ > z + 4 || o.maxZ < z - 4) return;
    if (o.maxY <= 0.01 || o.minY >= HORSE_TOP || own.has(o)) return;
    const low = o.maxY <= 1.35 && !cars.has(o);     // low enough to jump
    if (low && h.y > 0.9) return;
    near.push({ o, low });
  };
  for (const o of obstacles) consider(o);
  for (const o of noHorses) consider(o);
  for (const o of horseSolids) if (!(o.prop && COMP.on)) if (stillThere(o.mesh)) consider(o);
  for (const v of vehicles) {
    if (v.hidden || Math.hypot(v.mesh.position.x - x, v.mesh.position.z - z) > 8) continue;
    near.push({ o: { minX: -v.size.back, maxX: v.size.front, minZ: -v.size.hw, maxZ: v.size.hw }, v });
  }
  return near;
}
function solidGap(s, px, pz) {
  if (s.v) {                                        // into the vehicle's own axes
    const dx = px - s.v.mesh.position.x, dz = pz - s.v.mesh.position.z;
    const c = Math.cos(s.v.yaw), n = Math.sin(s.v.yaw);
    px = dx * c - dz * n; pz = dx * n + dz * c;
  }
  const o = s.o;
  return Math.hypot(px - Math.max(o.minX, Math.min(px, o.maxX)), pz - Math.max(o.minZ, Math.min(pz, o.maxZ)));
}
function horseTouches(s, x, z, yaw) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  for (let d = HORSE_BODY.back; d <= HORSE_BODY.front; d += 0.25)
    if (solidGap(s, x + fx * d, z + fz * d) < HORSE_SIDE) return true;
  return false;
}
// Would this move put any part of the horse into something solid? If it is
// already touching (a landing, a car pulling up) it may still move clear.
function horseHitsSolid(h, near, x, z, yaw) {
  for (const s of near) {
    if (!horseTouches(s, x, z, yaw)) continue;
    if (!horseTouches(s, h.x, h.z, h.yaw)) return true;
    if (!s.low && solidGap(s, x, z) < solidGap(s, h.x, h.z) - 1e-6) return true;
  }
  return false;
}
// How far the horse reaches over the running rail (0 = clear of it)
function overRail(x, z, yaw) {
  const rx = HTRACK.rx - HTRACK.w / 2 - 0.6 + HORSE_SIDE, rz = HTRACK.rz - HTRACK.w / 2 - 0.6 + HORSE_SIDE;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  let over = 0;
  for (let d = HORSE_BODY.back; d <= HORSE_BODY.front; d += 0.25)
    over = Math.max(over, 1 - Math.hypot((x + fx * d - HTRACK.x) / rx, (z + fz * d - HTRACK.z) / rz));
  return over;
}
function horseCanBe(h, near, x, z, yaw) {
  if (horseHitsNPC(h, x, z, yaw) || horseHitsSolid(h, near, x, z, yaw)) return false;
  const over = overRail(x, z, yaw);
  return over === 0 || over < overRail(h.x, h.z, h.yaw);
}
const RIDE_EYE = 2.55;             // a rider's eyes, above the horse's feet
function updateHorse(dt) {
  const h = horse;
  if (typeof competitionCountdown === 'function' && competitionCountdown()) {
    h.speed = 0;                       // held at the start until the flag drops
    syncHorse(h);
    pos.set(h.x, RIDE_EYE + h.mesh.position.y, h.z);
    return;
  }
  const near = solidsNear(h, h.x, h.z);
  const reins = inPlay();              // with the menu up, or typing a name, they hang loose
  const throttle = reins ? moveForward() : 0;
  const steer = reins ? moveSide() : 0;
  if (throttle) h.speed += throttle * 9 * dt;
  else h.speed -= Math.sign(h.speed) * Math.min(Math.abs(h.speed), 6 * dt);
  h.speed = Math.max(-4, Math.min(12, h.speed));
  if (steer && Math.abs(h.speed) > 0.1) {
    const dy = -steer * 2.2 * Math.min(1, Math.abs(h.speed) / 4) * dt;
    if (horseCanBe(h, near, h.x, h.z, h.yaw + dy)) {   // the head swings wide on a turn
      h.yaw += dy;
      yaw += dy;
    }
  }
  // Space takes off over the training jumps; the horse clears about 1.5m
  if (reins && keys['Space'] && h.onGround) { h.vy = 7.2; h.onGround = false; }
  h.vy = (h.vy || 0) - 18 * dt;
  h.y = Math.max(0, (h.y || 0) + h.vy * dt);
  if (h.y <= 0) { h.y = 0; h.vy = 0; h.onGround = true; }
  // Meeting something at a shallow angle turns the horse along it, rather than
  // jamming its nose there
  const step = h.speed * dt;
  const ahead = (a, d) => horseCanBe(h, near, h.x + Math.sin(h.yaw + a) * d, h.z + Math.cos(h.yaw + a) * d, h.yaw + a);
  if (step > 0 && !ahead(0, step)) {
    for (let a = 0.05; a <= 0.6; a += 0.05) {
      const side = ahead(a, 1) ? 1 : ahead(-a, 1) ? -1 : 0;   // a clear metre that way, or it is head-on
      if (!side) continue;
      const turn = side * Math.min(a, 3 * dt);
      if (horseCanBe(h, near, h.x, h.z, h.yaw + turn)) { h.yaw += turn; yaw += turn; }
      break;
    }
  }
  const nx = h.x + Math.sin(h.yaw) * h.speed * dt;
  const nz = h.z + Math.cos(h.yaw) * h.speed * dt;
  // a horse goes anywhere on open ground, but not through walls or into water
  // Move along each axis in turn, so meeting a fence at an angle slides you
  // along it instead of stopping you dead.
  const canStand = (tx, tz) => {
    if (!inPaddock(tx, tz)) return false;
    if (inLake(tx, tz) || inPoolWater(tx, tz)) return false;
    if (inRaceInfield(tx, tz)) return false;      // the running rail keeps you on the turf
    return horseCanBe(h, near, tx, tz, h.yaw);    // airborne clears the jumps, not walls or people
  };
  if (!inPaddock(nx, nz) && !h.warned) {
    toast('The horse will not leave the sports park.');
    h.warned = 1;
  }
  if (canStand(nx, nz)) { h.x = nx; h.z = nz; h.warned = 0; }
  else {
    const ox = h.x, oz = h.z;
    if (canStand(nx, h.z)) { h.x = nx; h.warned = 0; }           // slide along z-facing walls
    else if (canStand(h.x, nz)) { h.z = nz; h.warned = 0; }      // slide along x-facing walls
    // nose-on, or as good as: bleed speed rather than locking up, so you can back off
    if (Math.hypot(h.x - ox, h.z - oz) < Math.abs(step) * 0.35) h.speed *= 0.4;
  }
  syncHorse(h);
  pos.set(h.x, RIDE_EYE + h.mesh.position.y, h.z);
  vel.y = 0;
}

function enterWater() {
  swimming = true;
  swimBegin();
  if (!COMP.on) toast('Swimming — W A S D to swim. At the side, E or Space to climb out');
}
function exitWater() {
  swimming = false;
  // step out onto the nearest bit of tiled deck
  const [ex, ez] = swimOut();
  pos.set(ex, PLAYER.height, ez);
  vel.y = 0;
}
function updateSwim() {
  // if something moved us out of the hall (a minigame start, say), stop swimming
  // rather than dragging the player back into the water from across the park
  if (Math.abs(pos.x - POOL.x) > POOL.hw + 4 || Math.abs(pos.z - POOL.z) > POOL.hd + 4) {
    swimming = false;
    return;
  }
  swimHold();
}

// ---- sharing the boat: boat.crew lists who is aboard in the order they got in ----
// The first of them has the bow seat, the mirror and the steering; the rest row in
// time behind. In a regatta everyone has a single scull of their own, so nobody
// racing is on the list.
function boatRacing() { return !!COMP.on && COMP.on.ev.mode === 'boat'; }
function haveOars() { return !boat.aboard || boat.crew[0] === myId(); }
function joinCrew() {
  if (!net.mode || boatRacing()) return;
  boat.aboard = true;
  if (!boat.crew.includes(myId())) boat.crew.push(myId());
  if (net.mode === 'host') hostCrew(boat.crew);
  else netSend({ t: 'boatOn' });
}
function leaveCrew() {
  if (!boat.aboard) return;
  boat.aboard = false;
  boat.crew = boat.crew.filter(id => id !== myId());
  if (net.mode === 'host') hostCrew(boat.crew);
  else netSend({ t: 'boatOff' });
}
function hostCrew(crew) {
  setCrew(crew);
  hostBroadcast({ t: 'crew', c: boat.crew });
}
// Who is aboard, as the host says
function setCrew(list, full) {
  const me = myId(), was = boat.crew.indexOf(me);
  boat.crew = list.filter(id => id !== me || boat.aboard);
  if (!boat.aboard) return;
  if (!boat.crew.includes(me)) {
    if (full) { boat.aboard = false; leaveBoat(); toast('The boat is full!'); return; }
    boat.crew.push(me);                // the host has not heard I got in yet
  }
  const seat = boat.crew.indexOf(me);
  if (was > 0 && seat === 0) { boat.speed = 0; rowReset(); toast(touchWords('You set the stroke now — press E in the green for each stroke, A / D to steer, and watch the mirror')); }
  else if (was === 0 && seat > 0) toast(`${nameOf(boat.crew[0])} sets the stroke and steers — you row along`);
}
// Where a seat is in the world: 0 is the bow
function boatSeat(i) {
  const d = SHELLS[boat.race ? 'one' : 'four'].seats[Math.max(0, i)] || 0;
  return [boat.x + Math.sin(boat.yaw) * d, boat.z + Math.cos(boat.yaw) * d];
}
function sitInBoat() {
  const [x, z] = boatSeat(boat.aboard ? boat.crew.indexOf(myId()) : 0);
  pos.set(x, BOAT_EYE, z);
  vel.y = 0;
}

function boardBoat() {
  if (!boatRacing() && boat.crew.length >= SHELLS.four.seats.length) { toast('The boat is full!'); return; }
  rowing = true;
  boat.race = boatRacing();
  boat.speed = 0;
  rowReset();
  syncBoat();
  yaw = boat.yaw;                      // facing the stern, as rowers do: the mirror shows the way
  pitch = -0.27;
  joinCrew();
  const out = boatRacing() ? '' : TOUCH.on ? '. Jump at the bank to step out' : padWords('. Space at the bank to step out');
  toast(haveOars() ? touchWords('Press E in the green for each stroke. Steer with A / D') + out
                   : `${nameOf(boat.crew[0])} is steering — you row along${out}`);
}
// Several people often come ashore at the same moment, before anyone has heard where
// the others landed. So the places along the bank are dealt out in the order of the
// players' ids, and each takes the first of their own that is clear and empty.
function ashoreSpot(x, z, alongX) {
  const all = net.mode ? [myId(), ...remotePlayers.keys()].sort() : [0], n = Math.max(0, all.indexOf(myId()));
  const taken = (px, pz) => spotBlocked(px, pz) ||
    [...remotePlayers.values()].some(rp => rp.tgt && Math.hypot(rp.tgt.x - px, rp.tgt.z - pz) < 1);
  for (let i = n; i < 100; i += all.length) {
    const d = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.4;
    const px = alongX ? x + d : x, pz = alongX ? z : z + d;
    if (Math.abs(px - LAKE.x) > LAKE.hw + 2.5 || Math.abs(pz - LAKE.z) > LAKE.hd + 2.5) continue;
    if (!taken(px, pz)) return [px, pz];
  }
  return [x, z];
}
function leaveBoat() {
  rowing = false;
  leaveCrew();
  boat.race = false;
  syncBoat();
  toBank(boat.x, boat.z);
  boat.speed = 0;
}
// Step from (fromX, fromZ) on the lake onto whichever straight bank is nearest
function toBank(fromX, fromZ) {
  const dx = fromX - LAKE.x, dz = fromZ - LAKE.z;
  if (Math.abs(dx) / LAKE.hw > Math.abs(dz) / LAKE.hd) {
    // slide along the bank to dry land: the river runs in on the east side
    const x = LAKE.x + (dx < 0 ? -1 : 1) * (LAKE.hw + 2.4), wet = z => obstacles.some(o => o.maxY > 0.2 &&
      x > o.minX - 0.5 && x < o.maxX + 0.5 && z > o.minZ - 0.5 && z < o.maxZ + 0.5);
    let z = fromZ;
    for (let i = 1; wet(z) && i < 60; i++) z = fromZ + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5;
    pos.set(x, PLAYER.height, z);
  } else
    pos.set(fromX, PLAYER.height, LAKE.z + (dz < 0 ? -1 : 1) * (LAKE.hd + 2.4));
  [pos.x, pos.z] = ashoreSpot(pos.x, pos.z, Math.abs(dx) / LAKE.hw <= Math.abs(dz) / LAKE.hd);
  vel.y = 0;
}
// How far (x, z) is from the nearest part of the four on the lake
function boatGap(x, z) {
  const s = Math.sin(boat.yaw), c = Math.cos(boat.yaw), reach = SHELLS.four.clear[0];
  const along = Math.max(-reach, Math.min(reach, (x - boat.x) * s + (z - boat.z) * c));
  return Math.hypot(x - boat.x - s * along, z - boat.z - c * along);
}
// Left out in the middle with nobody aboard, say by someone whose game closed, it could
// not be reached from any bank: it goes back to the quay
function fetchBoat() {
  if (net.mode === 'client' || rowing || boat.crew.length) return;
  const near = SHELLS.four.clear.some(d => LAKE.hw - Math.abs(boat.x + Math.sin(boat.yaw) * d - LAKE.x) < 5.7 ||
                                           LAKE.hd - Math.abs(boat.z + Math.cos(boat.yaw) * d - LAKE.z) < 5.7);
  if (near) return;
  boat.x = LAKE.x + 4; boat.z = LAKE.z + LAKE.hd - 5; boat.yaw = Math.PI / 2; boat.speed = 0;
  syncBoat();
}
// Near enough to a bank to step out: side on to it, or with either end up against it
function boatAtBank() {
  const near = (x, z) => Math.max(Math.abs(x - LAKE.x) / LAKE.hw, Math.abs(z - LAKE.z) / LAKE.hd);
  return !competitionHoldsMount() && (near(boat.x, boat.z) > 0.72 ||
    SHELLS.four.clear.some(d => near(boat.x + Math.sin(boat.yaw) * d, boat.z + Math.cos(boat.yaw) * d) > 0.85));
}
function updateBoat(dt) {
  if (keys.Space && inPlay() && boatAtBank()) { keys.Space = PAD.jump = false; leaveBoat(); return; }   // E is for the stroke
  if (!haveOars()) { sitInBoat(); return; }   // a passenger: the rower's own device moves the boat
  if (typeof competitionCountdown === 'function' && competitionCountdown()) {
    boat.speed = 0;                    // held on the start line
    rowReset();
    syncBoat();
    sitInBoat();
    return;
  }
  const hull = SHELLS[boat.race ? 'one' : 'four'];
  // check bow, waist and stern rather than one point, so a long hull cannot
  // poke through the quay or overhang the bank, nor swing into them as it turns
  const fits = (x, z, a) => hull.clear.every(d => boatCanGo(x + Math.sin(a) * d, z + Math.cos(a) * d));
  const pulling = inPlay();            // nobody rows from the menu
  const throttle = pulling ? moveForward() : 0;
  const steer = pulling ? moveSide() : 0;
  rowSpeed(throttle, dt);              // forward is one stroke at a time, on E (rowing.js)
  if (steer && Math.abs(boat.speed) > 0.05) {
    const dy = -steer * hull.turn * dt;
    if (fits(boat.x, boat.z, boat.yaw + dy) || !fits(boat.x, boat.z, boat.yaw)) { boat.yaw += dy; yaw += dy; }
  }
  const nx = boat.x + Math.sin(boat.yaw) * boat.speed * dt;
  const nz = boat.z + Math.cos(boat.yaw) * boat.speed * dt;
  const clear = (x, z) => fits(x, z, boat.yaw);         // and slide along whatever it meets
  // Right up to whatever it meets: on a slow device one step is a quarter of a metre, and a
  // rower stopped short by a whole one never reached the finish
  const ox = boat.x, oz = boat.z;
  if (!clear(nx, nz))
    for (let part = 0.5, k = 0; part > 0.03; part /= 2)
      if (clear(ox + (nx - ox) * (k + part), oz + (nz - oz) * (k + part))) { k += part; boat.x = ox + (nx - ox) * k; boat.z = oz + (nz - oz) * k; }
  if (clear(nx, nz)) { boat.x = nx; boat.z = nz; }
  else if (clear(nx, boat.z)) boat.x = nx;
  else if (clear(boat.x, nz)) boat.z = nz;
  else boat.speed *= 0.3;
  syncBoat();
  sitInBoat();
}

// press-E spots for everything in the district (called from nearestInteract)
function sportsInteract(cand, grounded) {
  const held = typeof competitionHoldsMount === 'function' && competitionHoldsMount();
  if (horse) {
    if (!held) cand(pos.x, pos.z, 99, 'Press E to dismount', dismountHorse);
    return;
  }
  if (rowing) {
    const ashore = boatAtBank() ? `Press ${TOUCH.on ? 'Jump' : 'Space'} to step ashore` : '';
    if (haveOars()) cand(pos.x, pos.z, 99, ashore, rowStroke);
    else if (ashore) cand(pos.x, pos.z, 99, ashore, () => {});
    return;
  }
  if (swimming && held) { swimInteract(cand); return; }     // the turn at the wall (swim.js)
  if (swimming) { if (swimEdge() < SWIM.edge) cand(pos.x, pos.z, 99, 'Press E to climb out', exitWater); return; }
  if (!grounded) return;
  if (ridingAllowed()) for (const h of horses)
    if (!h.rider && Math.hypot(pos.x - h.x, pos.z - h.z) < 2.6 && !wallBetween(pos.x, pos.z, h.x, h.z, h.obstacle))
      cand(h.x, h.z, 2.6, `Press E to ride the ${h.name.toLowerCase()} horse`, () => mountHorse(h));
  const gap = boatGap(pos.x, pos.z);          // to its side, not its middle: it may lie anywhere along a bank
  if (gap < 7 && !venueLive('lake')) cand(pos.x, pos.z, 99, boat.crew.length ? 'Press E to get in the boat' : 'Press E to take the rowing boat', boardBoat, -gap);
  // the poolside: you have to be standing on the deck beside the water
  const nearWater = Math.max(POOL_WATER.x0 - pos.x, pos.x - POOL_WATER.x1,
                             POOL_WATER.z0 - pos.z, pos.z - POOL_WATER.z1);
  if (nearWater < 2.5 && !venueLive('pool')) cand(pos.x, pos.z, 3, 'Press E to get in the pool', enterWater, -nearWater - 1.2);   // after anyone right beside you
  cand(ball.x, ball.z, 2.2, 'Press E to kick the ball', () => kickBall(17));
  if (golfShot.on) cand(pos.x, pos.z, 99, 'Press E to hit the ball', putt, 99);      // before anything else nearby
  else if (!golf.vx && !golf.vz)
    cand(golf.x, golf.z, 2.2, `Face your line, then press E for power (hole ${GOLF[golf.hole].n})`, putt);
  if (Math.abs(pos.x - ARCHERY.x) < 6 && Math.abs(pos.z - ARCHERY.z) < 7 && !venueLive('archery')) {
    if (arrowsLeft() > 0) cand(ARCHERY.x, ARCHERY.z, 12, 'Press E to loose an arrow', shootArrow);
  }
  else if (hasBow() && wolfInSight())
    cand(pos.x, pos.z, 99, 'Press E to loose an arrow', shootArrow);
}
// In a fixture you only have so many, counting any still in the air
function arrowsLeft() {
  const c = COMP.on;
  if (!c || c.ev.id !== 'archery') return Infinity;
  const me = c.field.find(f => f.isMe);
  return c.ev.attempts - ((me && me.attempt) || 0) - arrows.filter(a => !a.remote).length;
}
// On the hunt the bow comes before anything else only with a wolf about where you
// are looking. Otherwise it waits until there is nothing else to press E for.
function wolfInSight() {
  if (!wolvesShootable()) return false;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  return wolves.some(w => {
    const dx = w.x - pos.x, dz = w.z - pos.z, d = Math.hypot(dx, dz);
    return w.alive && d < 25 && (d < 4 || (dx * fx + dz * fz) / d > 0.95) && !sightBlocked(w.x, w.z);
  });
}

// Loose objects (ball, golf ball, and any horse or boat nobody is riding) are
// the host's to simulate. Clients glide theirs toward the host's snapshot so
// everyone sees the same kick, the same putt and the same horse in the field.
const sportSnap = { b: null, g: null, bo: null, h: null };
// Whose device rolls the ball: the lead's in a match, otherwise the host's
function ownBall() {
  if (COMP.on && COMP.on.ev.kind === 'goals') return isLead(COMP.on);
  return net.mode !== 'client' && !matchElsewhere();
}
// In a match somebody else is refereeing: my ball and the AI go where theirs were
// last heard to be, and on from there the way they were moving
function followMatch(c, dt) {
  const m = c.fb, was = c.fbWas, k = Math.min(1, dt * 12);
  if (!m) return;
  const changed = c.goals.us !== m.g[0] || c.goals.them !== m.g[1];
  if (changed && m.g[0] + m.g[1] > 0) toast(`⚽ GOAL for the ${TEAM_KIT[m.g[0] > c.goals.us ? 0 : 1].name}! ${m.g[0]} — ${m.g[1]}`);
  [c.goals.us, c.goals.them] = m.g;
  // (an older version of the game does not say how play stands: a goal is all there is to go by)
  const [n, st, side, kind] = m.k || [c.m.n + (changed ? 1 : 0), 'play', 0, ''];
  if (n !== c.m.n) { formUp(side); c.m.n = n; }
  if (st === 'out' && c.m.st !== 'out') footSay(kind, side);
  Object.assign(c.m, { st, side, kind, x: m.b[0], z: m.b[1] });
  const age = Math.min(0.2, Math.max(0, (performance.now() - m.at) / 1000)), gap = was ? Math.max(0.05, (m.at - was.at) / 1000) : 1;
  const bx = m.b[0] + (m.b[2] || 0) * age, bz = m.b[1] + (m.b[3] || 0) * age, jump = Math.hypot(bx - ball.x, bz - ball.z) > 6 ? 1 : k;
  const ox = ball.x, oz = ball.z;
  ball.x += (bx - ball.x) * jump;
  ball.z += (bz - ball.z) * jump;
  ball.vx = m.b[2] || 0; ball.vz = m.b[3] || 0;       // for whoever has to take over
  ball.mesh.position.set(ball.x, ball.r, ball.z);
  ball.mesh.rotation.x += (ball.z - oz) / ball.r;
  ball.mesh.rotation.z -= (ball.x - ox) / ball.r;
  let i = 0;
  for (const f of c.field) {
    if (!f.isAI || !f.av) continue;
    const t = m.ai[i], o = was && was.ai[i++];
    if (!t) continue;
    const far = !o || gap > 0.4 || Math.hypot(t[0] - o[0], t[1] - o[1]) > 2;
    const tx = t[0] + (far ? 0 : (t[0] - o[0]) / gap * age), tz = t[1] + (far ? 0 : (t[1] - o[1]) / gap * age);
    const go = Math.hypot(tx - f.px, tz - f.pz) > 4 ? 1 : k, px = f.px, pz = f.pz;
    f.px += (tx - f.px) * go;
    f.pz += (tz - f.pz) * go;
    const v = Math.min(1, dt * 10);
    f.vx += ((go === 1 ? 0 : (f.px - px) / Math.max(dt, 1e-3)) - f.vx) * v;
    f.vz += ((go === 1 ? 0 : (f.pz - pz) / Math.max(dt, 1e-3)) - f.vz) * v;
    f.head += turnBy(t[2] - f.head) * k;
    footPose(f, dt);
  }
}
function applySportSnapshot(dt) {
  const k = Math.min(1, dt * 8);
  if (sportSnap.b && !(COMP.on && COMP.on.ev.kind === 'goals')) {
    ball.x += (sportSnap.b[0] - ball.x) * k;
    ball.z += (sportSnap.b[1] - ball.z) * k;
    ball.mesh.position.set(ball.x, ball.r, ball.z);
  }
  if (sportSnap.bo && !rowing && !boat.crew.length) {
    boat.x += (sportSnap.bo[0] - boat.x) * k;
    boat.z += (sportSnap.bo[1] - boat.z) * k;
    let d = sportSnap.bo[2] - boat.yaw;
    boat.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k;
    syncBoat();
  }
  if (sportSnap.h)
    horses.forEach((h, i) => {
      const t = sportSnap.h[i];
      if (!t || h === horse || h.remote || h.rider || h.settle) return;   // not ones being ridden or just parked
      h.x += (t[0] - h.x) * k;
      h.z += (t[1] - h.z) * k;
      let d = t[2] - h.yaw;
      h.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k;
      syncHorse(h);
    });
}
function updateSports(dt) {
  // step off the tiles and you are in the water — there is a real hole there now
  if (!swimming && !horse && !rowing && !driving && !riding &&
      inPoolWater(pos.x, pos.z) && pos.y - PLAYER.height < 0.4) enterWater();
  if (horse) updateHorse(dt);
  else if (rowing) updateBoat(dt);
  else if (swimming) updateSwim();
  swimTick(dt);
  fetchBoat();
  // a fixture takes over the pitch and the links: the casual knockabout pauses
  // so a stray kick cannot wander into a match in progress
  if (net.mode === 'client') applySportSnapshot(dt);
  else if (COMP.on && COMP.on.ev.kind === 'goals') { /* the match moves it */ }
  else if (matchElsewhere()) {
    const k = Math.min(1, dt * 10);
    ball.x += (farMatch.b[0] - ball.x) * k; ball.z += (farMatch.b[1] - ball.z) * k;
    ball.vx = ball.vz = 0;
    ball.mesh.position.set(ball.x, ball.r, ball.z);
  } else updateBall(dt);
  clearHorsesOff();
  updateGolf(dt);   // everyone rolls their own golf ball
  updateArrows(dt);
  swingTick(dt);
}
