// compete.js — the fixtures booth at the sports park entrance, and the
// competitive events it runs: races, contests and matches against AI opponents
// or the other players in the lobby.
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ==================== event definitions ====================
// kind:
//   race   — follow a path (on foot, horse, boat or swimming); first home wins
//   score  — N attempts, highest total wins        (archery)
//   holes  — N holes, fewest strokes wins          (golf)
//   goals  — timed 5-a-side, most goals wins       (football)
//   rally  — serve and return, games make sets     (tennis)
// aiPool is how many AI competitors join in a solo game.
const EVENTS = [
  // The track is an oval with no straights, so the dashes run along it too —
  // raceDist takes a slice of the lap rather than the whole circuit.
  { id: 'sprint', venue: 'Athletics', name: 'Sprint', kind: 'race', mode: 'foot', aiPool: 3,
    oval: { x: ATH.x, z: ATH.z, rx: ATH.rx, rz: ATH.rz, w: ATH.w }, raceDist: 60, lanes: 2.2,
    blurb: 'Sixty metres flat out along the track.' },
  { id: 'lap400', venue: 'Athletics', name: 'One Lap', kind: 'race', mode: 'foot', aiPool: 3,
    oval: { x: ATH.x, z: ATH.z, rx: ATH.rx, rz: ATH.rz, w: ATH.w }, laps: 1, lanes: 2.2,
    blurb: 'A full circuit of the track.' },
  { id: 'longjump', venue: 'Athletics', name: 'Long Jump', kind: 'score', aiPool: 3, attempts: 3,
    spot: LONGJUMP.board, best: 'high', unit: 'm', throwDir: [1, 0],
    blurb: 'Three jumps. E sets the angle, E again sets the power — a flat, fast jump goes furthest.' },
  { id: 'javelin', venue: 'Athletics', name: 'Javelin', kind: 'score', aiPool: 3, attempts: 3,
    spot: [ATH.x + 12, ATH.z + 21], best: 'high', unit: 'm', throwDir: [1, 0],
    blurb: 'Three throws for distance. E sets the angle, E again sets the power — time both well.' },
  { id: 'hurdles', venue: 'Athletics', name: 'Hurdles', kind: 'race', mode: 'foot', aiPool: 3,
    oval: { x: ATH.x, z: ATH.z, rx: ATH.rx, rz: ATH.rz, w: ATH.w }, raceDist: 90, lanes: 2.4,
    hurdles: [[14, 0.5], [30, 0.62], [46, 0.5], [62, 0.7], [78, 0.55]],
    blurb: 'Five flights round the track. Space to clear them.' },
  { id: 'swim', venue: 'Pool', name: 'Freestyle Race', kind: 'race', mode: 'swim', aiPool: 3,
    path: [[POOL_WATER.x0 + 1.5, POOL.z], [POOL_WATER.x1 - 1.5, POOL.z]], laps: 2, lanes: 2.4,
    blurb: 'Two lengths of the pool. Everyone in the water.' },
  { id: 'regatta', venue: 'Rowing', name: 'Regatta', kind: 'race', mode: 'boat', aiPool: 3,
    path: [[LAKE.x - ROW.half, LAKE.z], [LAKE.x + ROW.half, LAKE.z]], laps: 1, lanes: ROW.gap, marked: ROW.lanes,
    blurb: 'The length of the lake, a marked lane each.' },
  { id: 'derby', venue: 'Racecourse', name: 'The Park Derby', kind: 'race', mode: 'horse', aiPool: 3,
    oval: { x: HTRACK.x, z: HTRACK.z, rx: HTRACK.rx, rz: HTRACK.rz, w: HTRACK.w }, laps: 1, lanes: 4,
    blurb: 'One circuit of the turf. Take a horse from the stables first.' },
  { id: 'archery', venue: 'Archery', name: 'Target Round', kind: 'score', aiPool: 3, attempts: 6,
    spot: [ARCHERY.x, ARCHERY.z], best: 'high', unit: 'pts', throwDir: [1, 0],
    blurb: 'Six arrows. Gold is ten, and the rings count down from there.' },
  { id: 'golf', venue: 'Golf', name: 'Stroke Play', kind: 'holes', aiPool: 3, holes: GOLF.length,
    best: 'low', unit: 'strokes',
    blurb: 'The full round, fewest strokes wins. Your card carries between holes.' },
  { id: 'football', venue: 'Football', name: 'Five-a-side', kind: 'goals', aiPool: 9,
    target: 10, dur: 600,
    blurb: 'Five against five in coloured shirts. First to ten goals takes it.' },
  { id: 'tennis', venue: 'Tennis', name: 'Singles', kind: 'rally', aiPool: 1,
    blurb: 'Serve and return: get to where the ball lands to send it back. Games make sets.' },
];
const eventById = id => EVENTS.find(e => e.id === id);

// ---- an invisible fence round every fixture ----
// Worked out from the venue each event is held at, so nobody wanders off the
// track mid-race. Riding or rowing sets the camera from the horse or the boat,
// so those have to be held back rather than the camera.
const VENUE_BOUNDS = {
  Athletics:  { x0: ATH.x - ATH.rx - 12, x1: ATH.x + ATH.rx + 12,
                z0: ATH.z - ATH.rz - 12, z1: ATH.z + ATH.rz + 12 },
  Pool:       { x0: POOL.x - POOL.hw + 1, x1: POOL.x + POOL.hw - 1,
                z0: POOL.z - POOL.hd + 1, z1: POOL.z + POOL.hd - 1 },
  Rowing:     { x0: LAKE.x - LAKE.hw - 3, x1: LAKE.x + LAKE.hw + 3,
                z0: LAKE.z - LAKE.hd - 3, z1: LAKE.z + LAKE.hd + 3 },
  Racecourse: { x0: HTRACK.x - HTRACK.rx - 10, x1: HTRACK.x + HTRACK.rx + 10,
                z0: HTRACK.z - HTRACK.rz - 10, z1: HTRACK.z + HTRACK.rz + 10 },
  Archery:    { x0: ARCHERY.x - 8, x1: ARCHERY.x + ARCHERY.len + 8,
                z0: ARCHERY.z - 9, z1: ARCHERY.z + 9 },
  Golf:       { x0: GOLF_BOUNDS.x0 - 4, x1: GOLF_BOUNDS.x1 + 4,
                z0: GOLF_BOUNDS.z0 - 4, z1: GOLF_BOUNDS.z1 + 4 },
  Football:   { x0: PITCH.x - PITCH.hw - 6, x1: PITCH.x + PITCH.hw + 6,
                z0: PITCH.z - PITCH.hd - 6, z1: PITCH.z + PITCH.hd + 6 },
  Tennis:     { x0: TENNIS[0][0] - 12, x1: TENNIS[0][0] + 12,
                z0: TENNIS[0][1] - 20, z1: TENNIS[0][1] + 20 },
};
function eventBounds(ev) { return VENUE_BOUNDS[ev.venue]; }
// On foot round the oval, the infield is out of bounds as well: cutting the
// corner across the grass used to be quicker than running the bend. Anyone who
// strays inside the track is pushed back out to the inner lane edge.
const INFIELD_SLACK = 2.9;   // how far inside the centre line you may stray (track is ATH.w wide)
function holdOnTrack(ev) {
  if (!ev.oval || ev.mode !== 'foot') return;
  const o = ev.oval;
  const dx = pos.x - o.x, dz = pos.z - o.z;
  const u = Math.hypot(dx / o.rx, dz / o.rz);   // 1 = on the centre line
  const r = Math.hypot(dx, dz);
  if (u >= 1) {                                 // no running round the outside of the hurdles either
    const k = Math.min(1, 1 / u + (o.w / 2) / r);
    pos.x = o.x + dx * k;
    pos.z = o.z + dz * k;
    return;
  }
  if (r < 1e-4) { pos.x = o.x; pos.z = o.z + o.rz; return; } // dead centre: put them on the track
  const k = Math.min(1 / u, Math.max(1, 1 / u - INFIELD_SLACK / r));
  pos.x = o.x + dx * k;
  pos.z = o.z + dz * k;
}
function holdInsideBounds(ev) {
  const b = eventBounds(ev);
  if (!b) return;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  if (typeof horse !== 'undefined' && horse) {
    horse.x = clamp(horse.x, b.x0, b.x1);
    horse.z = clamp(horse.z, b.z0, b.z1);
    syncHorse(horse);
    pos.set(horse.x, pos.y, horse.z);
  } else if (typeof rowing !== 'undefined' && rowing) {
    boat.x = clamp(boat.x, b.x0, b.x1);
    boat.z = clamp(boat.z, b.z0, b.z1);
    syncBoat();
    pos.set(boat.x, pos.y, boat.z);
  } else {
    pos.x = clamp(pos.x, b.x0, b.x1);
    pos.z = clamp(pos.z, b.z0, b.z1);
    if (!fieldJumping()) holdOnTrack(ev);   // a jump in the air is not off the track
  }
}

// ==================== the fixtures booth ====================
// A market stall at the park entrance where the steward takes your entry.
const BOOTH = { x: 98, z: 10 };
{
  const g = new THREE.Group();
  const postM = mat.woodD;
  const bright = [0xd94848, 0xf0c030, 0x3ca8d9, 0x48b04a, 0xc86ac8].map(
    c => new THREE.MeshLambertMaterial({ color: c }));
  for (const [px, pz] of [[-2.4, -1.4], [2.4, -1.4], [-2.4, 1.4], [2.4, 1.4]])
    fbox(g, 0.16, 2.4, 0.16, postM, px, 1.2, pz);
  fbox(g, 5.2, 0.9, 0.5, bright[3], 0, 1.0, -1.1);           // painted counter front
  fbox(g, 5.4, 0.14, 0.7, mat.woodL, 0, 1.5, -1.1);          // counter top
  fbox(g, 5.2, 0.12, 3.0, mat.woodL, 0, 2.45, 0);            // roof deck
  for (let i = 0; i < 10; i++)                                // scalloped colour awning
    for (const side of [1.5, -1.5]) {
      fbox(g, 5.2 / 10, 0.1, 1.2, bright[i % bright.length],
           -2.6 + (i + 0.5) * (5.2 / 10), 2.55, side);
      const scallop = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 10, 1, false, 0, Math.PI),
                                     bright[i % bright.length]);
      scallop.rotation.set(Math.PI / 2, 0, side > 0 ? Math.PI : 0);
      scallop.position.set(-2.6 + (i + 0.5) * (5.2 / 10), 2.5, side + (side > 0 ? 0.6 : -0.6));
      g.add(scallop);
    }
  const board = fbox(g, 3.6, 1.1, 0.12, bright[0], 0, 3.2, -1.4);
  board.castShadow = true;
  const s = makeSign('FIXTURES');
  s.position.set(0, 3.2, -1.33);
  g.add(s);
  for (const [bx, bz] of [[-1.9, -0.85], [1.9, -0.85]]) {     // trophies on the counter
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.3, 10), mat.lamp);
    cup.position.set(bx, 1.72, bz);
    g.add(cup);
  }
  // bunting strung between the corner posts
  for (let i = 0; i < 12; i++) {
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 3),
                                bright[i % bright.length]);
    flag.rotation.x = Math.PI;
    flag.position.set(-2.4 + i * (4.8 / 11), 2.9 - Math.sin(i / 11 * Math.PI) * 0.28, 1.55);
    g.add(flag);
  }
  // a pennant on a tall pole so the booth reads from down the avenue
  fbox(g, 0.12, 5.4, 0.12, postM, -2.7, 2.7, 1.5);
  const pennant = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.7),
    new THREE.MeshLambertMaterial({ color: 0xf0c030, side: THREE.DoubleSide }));
  pennant.position.set(-1.95, 5.0, 1.5);
  g.add(pennant);
  g.position.set(BOOTH.x, 0, BOOTH.z);
  g.rotation.y = -Math.PI / 2;
  scene.add(g);
  const T = houseTransform(BOOTH.x, BOOTH.z, -Math.PI / 2);
  T.addBox(0, -1.1, 2.6, 0.25);
  addPath(BOOTH.x, BOOTH.z, 7, 5);
}
const steward = buildNPC(BOOTH.x - 1.9, BOOTH.z, -Math.PI / 2,
                         'Entering a competition? (E)', 0xff5a1e, { radius: 0,
                         hairColor: 0x2a2a2a,
                         look: { wear: 'shirt', hat: 'cap', hatColor: 0xf0c030, tache: true } });
{
  // a bright official: peaked cap, whistle and a rosette, so he is obviously
  // the person to talk to
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.262, 0.12, 20, 1, true),
                              new THREE.MeshLambertMaterial({ color: 0xf2f2f0, side: THREE.DoubleSide }));
  sash.position.y = 1.05;
  sash.rotation.z = 0.5;
  sash.scale.z = 0.88;
  steward.group.add(sash);
  const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10),
                                 new THREE.MeshLambertMaterial({ color: 0x3ca8d9 }));
  rosette.rotation.x = Math.PI / 2;
  rosette.position.set(0.1, 1.1, 0.24);
  steward.group.add(rosette);
  setMarker(steward, '★', '#ffd435');
}

// ==================== competition state ====================
const COMP = { on: null };   // { ev, sets, setNo, useAI, field:[], phase, t, results:[] }
// Every random draw that decides what an AI does (pace, shot rolls, angles...)
// comes from this instead of Math.random(), seeded the same way on every
// device (see hostStartComp/startCompetition) — so the whole field plays out
// identically for everyone in the lobby, the same trick the plaza minigames
// use (mulberry() lives in multiplayer.js).
function compRand() { return (COMP.on && COMP.on.rng) ? COMP.on.rng() : Math.random(); }

// Casual play (the loose ball, the golf ball, wandering horses) is paused while
// a fixture is on, so a stray kick cannot interfere with a match.
function competitionPaused() { return !!COMP.on; }
// Throwers, jumpers and archers stay on their mark for the whole event
function competitionStandStill() { return !!COMP.on && COMP.on.ev.kind === 'score'; }
// Nobody moves until the countdown reaches zero — and that has to cover the
// ready-up wait too: clicking Ready hides the rules and locks the mouse back
// on straight away, before everyone else in the lobby necessarily has, so
// without holding 'intro' as well the quickest reader just walks off the
// line while the rest are still stood reading it.
function competitionCountdown() {
  return !!COMP.on && (COMP.on.phase === 'count' || COMP.on.phase === 'intro');
}
// you are committed once a mounted or afloat event begins: no stepping off
// the horse, out of the boat or out of the pool mid-race
function competitionHoldsMount() {
  return !!COMP.on && ['horse', 'boat', 'swim'].includes(COMP.on.ev.mode);
}
// javelins fly straight across the spine road — see JAV_ROAD_HOLD in world.js
function javelinBlocksTraffic() {
  for (const rp of remotePlayers.values()) if (rp.tgt && rp.tgt.b === 'javelin') return true;
  return !!COMP.on && COMP.on.ev.id === 'javelin' &&
         (COMP.on.phase === 'count' || COMP.on.phase === 'run');
}

// ---- how hard the opposition play ----
// One dial per level, read wherever an AI's ability is worked out:
//   pace  — how fast they chase (football, tennis)
//   race  — how fast they run, row, swim and ride (always under your top speed)
//   skill — how well they do at everything scored rather than raced: the
//           distances they throw and jump, their target shooting, and how
//           accurately they strike a golf ball
// Each sport remembers the level you last played it at, so the fixtures board
// comes up set the way you left that event.
const DIFFICULTY = {
  easy:   { name: 'Easy',   pace: 0.74, race: 0.74, skill: 0.55 },
  medium: { name: 'Medium', pace: 0.92, race: 0.84, skill: 0.8 },
  hard:   { name: 'Hard',   pace: 1.08, race: 0.905, skill: 1.05 },
};
const DIFF_KEYS = ['easy', 'medium', 'hard'];
function diffOf(c) { return DIFFICULTY[(c && c.diff) || 'medium']; }
// how good this competition's AI are, 0-ish (poor) to just over 1 (excellent)
function compSkill() { return diffOf(COMP.on).skill; }

// A rowed boat for a racer who isn't "me": built the same way whether the
// entrant is AI or a real player elsewhere in the lobby — the world only has
// the one boat you can actually sit in and steer, so anyone else racing needs
// their own hull to be seen in at all.
function riggedBoat(ap) {
  const mesh = makeRowBoat();
  const rider = makeAvatar(ap);
  // The avatar's hips sit 0.72 above its origin and the thwart's top face is at
  // 0.66, so the origin belongs just below the gunwale — at 0.28 the rower was
  // perched a third of a metre above the seat, rowing thin air.
  rider.group.position.set(0, 0.66 - 0.72, 0.2);   // sat on the middle thwart
  rider.legs[0].rotation.x = -1.45;                // knees up, feet on the floor
  rider.legs[1].rotation.x = -1.45;
  rider.arms[0].rotation.x = -1.1;                 // hands out on the oars
  rider.arms[1].rotation.x = -1.1;
  fitSkirt(rider);
  mesh.add(rider.group);
  scene.add(mesh);
  return { mesh, rider };
}
// ---- AI competitors ----
const AI_NAMES = ['Ash', 'Bree', 'Cass', 'Dev', 'Eli', 'Fen', 'Gale', 'Hux', 'Ida', 'Jo'];
// Team strips, so you can tell at a glance who you are playing with.
const TEAM_KIT = [{ shirt: '#e03a3a', pants: '#f2f2f0', name: 'Reds' },
                  { shirt: '#2a5ca8', pants: '#2a2a3a', name: 'Blues' }];
function makeAIRacer(i, ev, team, diff) {
  const kit = team !== undefined ? TEAM_KIT[team] : null;
  const ap = { name: AI_NAMES[i % AI_NAMES.length],
               skin: ['#e8b890', '#c68642', '#8d5524', '#f1c27d'][i % 4],
               hair: ['#3a2a18', '#6a4a2a', '#1a1a1a', '#c8a45c'][i % 4],
               eye: '#2a4a8a',
               shirt: kit ? kit.shirt : ['#d94848', '#4878c8', '#48a848', '#e8d84a', '#8a5ca8'][i % 5],
               pants: kit ? kit.pants : '#4a4a5c',
               style: ['short', 'bob', 'ponytail', 'afro'][i % 4] };
  const spread = 0.86 + (i % 4) * 0.06 + compRand() * 0.1;
  const c = { no: i, name: ap.name, progress: 0, walk: 0, shirt: ap.shirt,
              // a spread of paces so the field is not a dead heat every time,
              // lifted or held back by the level you chose
              pace: spread * ((diff && diff.pace) || 0.92),
              racePace: spread * ((diff && diff.race) || 0.84),
              rng: mulberry((compRand() * 1e9) | 0),   // own dice, so every device rolls the same
              done: null, isAI: true };
  // a rider needs a horse under them and a crew needs a boat, or the field just
  // sprints across the turf and the water
  if (ev && ev.mode === 'horse') {
    c.mesh = makeHorseMesh(HORSE_COLOURS[(i + 1) % HORSE_COLOURS.length][1]);
    c.yawOff = -Math.PI / 2;                       // the horse model's nose is +x
    c.rider = makeAvatar(ap);
    c.rider.group.position.set(-0.1, SADDLE_Y, 0);   // in the saddle
    c.rider.group.rotation.y = Math.PI / 2;        // facing the way the horse runs
    c.rider.legs[0].rotation.x = -0.5;             // astride, knees forward
    c.rider.legs[1].rotation.x = -0.5;
    c.rider.legs[0].rotation.z = -ASTRIDE;
    c.rider.legs[1].rotation.z = ASTRIDE;
    c.rider.arms[0].rotation.x = -0.9;             // hands down on the reins
    c.rider.arms[1].rotation.x = -0.9;
    c.mesh.add(c.rider.group);
    c.mesh.userData.horse.rider = c.rider.group;   // rises and falls with the saddle
    scene.add(c.mesh);
  } else if (ev && ev.mode === 'boat') {
    const rig = riggedBoat(ap);
    c.mesh = rig.mesh;
    c.rider = rig.rider;
    c.yawOff = 0;
  } else {
    c.av = makeAvatar(ap);
    scene.add(c.av.group);
  }
  return c;
}
function clearField() {
  if (!COMP.on) return;
  clearGolfers();
  clearAiArrows();
  for (const c of COMP.on.field) {
    c.jump = null;
    if (c.av) scene.remove(c.av.group);
    if (c.mesh) scene.remove(c.mesh);
    if (c.isAI) dropPerson(c.av || c.rider);
    if (c.mesh && c.rp && c.rp.av) c.rp.av.group.visible = true;   // give their body back
  }
  COMP.on.field.length = 0;
  for (const p of COMP.on.props || []) {
    scene.remove(p.group);
    for (const o of p.obs) removeObstacle(o);
  }
  COMP.on.props = null;
  if (COMP.on.ballMesh) { scene.remove(COMP.on.ballMesh); COMP.on.ballMesh = null; }
}
// Hurdles are put out for the race and taken in again afterwards, so the track
// is clear for the sprint and the lap.
function buildEventProps(ev, c = COMP.on) {
  c.props = [];
  if (!ev.hurdles) return c.props;
  const barM = [new THREE.MeshLambertMaterial({ color: 0xd94848 }),
                new THREE.MeshLambertMaterial({ color: 0xf0f0f0 })];
  const half = (c.field.length * (ev.lanes || 2.4)) / 2 + 1;   // wide enough for the field
  for (const [d, h] of ev.hurdles) {
    const p = pathAt(c.path, d);
    const g = new THREE.Group();
    for (const sz of [-half, half]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.1, 0.12), mat.woodD);
      post.position.set(0, (h + 0.1) / 2, sz);
      g.add(post);
    }
    const segs = Math.max(4, Math.round(half));
    for (let i = 0; i < segs; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, (half * 2) / segs), barM[i % 2]);
      seg.position.set(0, h, -half + (i + 0.5) * ((half * 2) / segs));
      seg.castShadow = true;
      g.add(seg);
    }
    g.position.set(p.x, 0, p.z);
    // the bar is built along local Z, so turn it a quarter turn off the running
    // direction — square across the lanes rather than pointing down them
    g.rotation.y = Math.atan2(p.dx, p.dz) + Math.PI / 2;
    scene.add(g);
    // short boxes strung along the bar, so the solid part follows its angle
    const obs = [], bits = Math.ceil(half * 2 / 0.4);
    for (let i = 0; i < bits; i++) {
      const off = -half + (i + 0.5) * (half * 2 / bits);
      obs.push(addObstacle(p.x - p.dz * off, p.z + p.dx * off, 0.2, 0.2, 0, h + 0.08));
    }
    c.props.push({ group: g, obs });
  }
  return c.props;
}

// ---- the course a race follows ----
function eventPath(ev) {
  if (ev.oval) {
    const p = [];
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      p.push([ev.oval.x + Math.cos(a) * ev.oval.rx, ev.oval.z + Math.sin(a) * ev.oval.rz]);
    }
    return p;
  }
  // a there-and-back course for straights raced over several lengths
  return ev.laps > 1 ? [...ev.path, ...ev.path.slice(0, -1).reverse()] : ev.path;
}
function pathLen(path) {
  let n = 0;
  for (let i = 0; i < path.length - 1; i++)
    n += Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
  return n;
}
function pathAt(path, d) {
  let left = Math.max(0, d);
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (left <= len || i === path.length - 2) {
      const t = len ? Math.min(1, left / len) : 0;
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t,
               dx: (bx - ax) / (len || 1), dz: (bz - az) / (len || 1) };
    }
    left -= len;
  }
}
// The same for the field: a lap is drawn in 48 straight pieces, and whoever follows
// those turns in jerks. So on an oval this gives the true curve and its direction.
// Up and down a pool "sideways" stays put, or everyone would change lanes at the turn.
function raceLine(ev, path, d) {
  if (!ev.oval) {
    const p = pathAt(path, d), [[ax, az], [bx, bz]] = path, len = Math.hypot(bx - ax, bz - az) || 1;
    return { ...p, nx: -(bz - az) / len, nz: (bx - ax) / len };
  }
  const n = path.length - 1;
  let left = Math.max(0, d), i = 0, u = 0;
  for (; i < n; i++) {
    const len = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    if (left <= len || i === n - 1) { u = Math.min(1, left / len); break; }
    left -= len;
  }
  const a = ((i + u) / n) * Math.PI * 2 - Math.PI / 2, { x, z, rx, rz } = ev.oval;
  const tx = -Math.sin(a) * rx, tz = Math.cos(a) * rz, l = Math.hypot(tx, tz);
  return { x: x + Math.cos(a) * rx, z: z + Math.sin(a) * rz, dx: tx / l, dz: tz / l, nx: -tz / l, nz: tx / l };
}
// How far along the course a competitor has got, so we can rank the field.
// `prev` matters: on a lap or an out-and-back leg the same point on the ground
// sits at two places along the course, and without a hint the nearest-point
// answer snaps back to the start and the finish is never reached.
function pathProgress(path, x, z, prev = 0) {
  const near = [];
  let anyBest = 0, anyD = Infinity, run = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1];
    const vx = bx - ax, vz = bz - az;
    // the way back only counts once the turn has been reached
    if (i && prev < run - 1 && vx * (ax - path[i - 1][0]) + vz * (az - path[i - 1][1]) < 0) break;
    const len2 = vx * vx + vz * vz;
    const len = Math.sqrt(len2);
    const t = len2 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / len2)) : 0;
    const d = Math.hypot(x - (ax + vx * t), z - (az + vz * t));
    const along = run + len * t;
    if (d < anyD) { anyD = d; anyBest = along; }
    if (along >= prev - 2 && along <= prev + 14) near.push({ along, d });
    run += len;
  }
  if (!near.length) return anyBest;
  // At a turn the swimmer stands where both legs meet, so the two readings tie.
  // Break ties forward — a competitor only ever goes on round the course.
  const bestD = Math.min(...near.map(n => n.d));
  return Math.max(...near.filter(n => n.d <= bestD + 0.75).map(n => n.along));
}

// ==================== running a fixture ====================
// Solo (or with AI only) play starts straight away. With others in the lobby
// it follows the same shape as the plaza minigames: everyone is teleported to
// the venue and shown the rules, and the countdown only begins once every
// player still around has clicked Ready.
function startCompetition(evId, sets, useAI, diff = 'medium', solo = true) {
  const ev = eventById(evId);
  if (!ev) return;
  if (!DIFFICULTY[diff]) diff = 'medium';
  if (COMP.on) { toast('A fixture is already under way.'); return; }
  if (SES.wait) { toast(`You are down for ${activityName(SES.wait.kind, SES.wait.id)} — waiting for the others.`); return; }
  const room = findRoom('comp', evId);
  if (room.busy) { toast(room.busy); return; }
  COMP.on = { ev, sets, setNo: 1, useAI, diff, solo, court: room.court, field: [], phase: 'count', t: 3.99,
              results: [], standings: {}, elapsed: 0, rng: mulberry((Math.random() * 1e9) | 0) };
  buildField();
  toast(`${ev.name} — set 1 of ${sets}, ${DIFFICULTY[diff].name.toLowerCase()}. Get ready!`);
}
function reqCompetition(evId, sets, useAI, diff = 'medium') {
  if (net.mode && playerCount() >= 2) reqActivity('comp', evId, { sets, useAI, diff });
  else startCompetition(evId, sets, useAI, diff);
}
// Someone has walked out or lost their connection: nobody waits for them.
function compPlayerGone(d) {
  const c = COMP.on;
  c.lead = d.lead;
  const f = c.field.find(o => o.peer === d.id);
  if (!f) return;
  f.gone = true;
  if (f.mesh) { scene.remove(f.mesh); f.mesh = null; }
  toast(`${d.name} left ${c.ev.name}.`);
  if (!isLead(c)) return;
  const left = c.field.filter(o => !o.gone);
  if (left.length < 2 || (c.ev.kind === 'rally' && left.filter(o => !o.isAI).length < 2)) {
    const msg = 'Fixture over — not enough players left.';
    sesSend(c, { t: 'compEnd', msg });
    endCompetition(msg);
  }
}
// ---- my own card, sent to everyone else in the fixture ----
function sendCompUp() {
  const c = COMP.on;
  if (!compShared(c)) return;
  const i = c.field.findIndex(f => f.isMe), me = c.field[i];
  if (!me) return;
  sesSend(c, { t: 'compUp', i, s: c.setNo, a: me.attempt || 0, sc: me.score || 0,
            h: me.holesDone || 0, d: me.done === null ? -1 : me.done });
}
function applyCompUp(d) {
  const c = COMP.on;
  if (!compShared(c) || d.s !== c.setNo) return;
  const f = c.field[d.i];
  if (!f || f.isMe || f.isAI) return;
  f.attempt = d.a; f.score = d.sc; f.holesDone = d.h;
  if (d.d >= 0 && f.done === null) { f.done = d.d; f.progress = c.dist || 0; c.results.push(f); }
}
// Everyone who took a place is sent to the venue together. Every device seeds
// its AI the same way, so the field runs out the same everywhere.
function compLaunch(w, d) {
  const ev = eventById(w.id), { sets, useAI, diff } = w.opts;
  COMP.on = { ev, sets, setNo: 1, useAI, diff: DIFFICULTY[diff] ? diff : 'medium', shared: true, field: [],
              phase: 'intro', t: 3.99, results: [], standings: {}, elapsed: 0,
              sid: d.sid, lead: d.lead, party: d.order, court: d.court, horses: d.horses, rng: mulberry(d.seed) };
  buildField();
  compBegin(d.wait);
}

// ---- fixture intro overlay: the rules, with Ready and Quit (see sessions.js) ----
const compIntroEl = document.getElementById('compIntro');
function showCompIntro(ev) {
  uiOpen = true;
  document.exitPointerLock();
  document.getElementById('compIntroTitle').textContent = ev.name;
  document.getElementById('compIntroDesc').textContent = touchWords(ev.blurb);
  compIntroEl.style.display = 'block';
}
function compBegin(wait) {
  if (!COMP.on || COMP.on.phase !== 'intro') return;
  COMP.on.phase = 'count';
  COMP.on.t = 3.99;
  // measured on this device's own clock: no two devices agree on the time of day
  COMP.on.goAt = wait ? Date.now() + wait : null;
  toast(`${COMP.on.ev.name} — set 1 of ${COMP.on.sets}, ${DIFFICULTY[COMP.on.diff].name.toLowerCase()}. Get ready!`);
}
function buildField() {
  const c = COMP.on, ev = c.ev;
  clearField();
  // the human entrants: me, plus anyone in the lobby, in that shared order
  leaveWheels();
  if (ev.kind === 'rally') useCourt(c.court || 0);
  if (compShared(c)) {
    const me = myId();
    for (const id of c.party) {   // the same order on every device
      if (id === me) c.field.push({ name: myAp.name, isMe: true, progress: 0, done: null });
      else {
        const rp = remotePlayers.get(id);
        const f = { name: nameOf(id), peer: id, rp, progress: 0, done: null, gone: !rp };
        // a regatta: give them their own boat to be seen in, the same way an
        // AI crew gets one — there is only ever the one boat you can row
        // yourself, so without this the other rower is invisible out on the lake
        if (ev.mode === 'boat' && rp) {
          const rig = riggedBoat(rp.ap);
          f.mesh = rig.mesh; f.rider = rig.rider; f.yawOff = 0;
        }
        c.field.push(f);
      }
    }
  } else {
    c.field.push({ name: myAp.name, isMe: true, progress: 0, done: null });
  }
  // top up with AI if asked for (always, in a solo game)
  const humans = c.field.length;
  const want = c.useAI || humans < 2 ? Math.max(ev.aiPool + 1, humans) : humans;
  // for a team game, split the field before building so each side gets its kit
  const teamGame = ev.kind === 'goals';
  for (let i = 0; humans + i < want; i++) {
    const team = teamGame ? (humans + i) % 2 : undefined;
    const ai = makeAIRacer(i, ev, team, diffOf(c));
    if (teamGame) ai.team = team;
    c.field.push(ai);
  }
  clearCourseNPCs();
  if (ev.kind === 'race') placeOnStartLine();
  else goToVenue(ev);
  if (ev.kind === 'score') lineUpField(ev);
  else if (ev.kind === 'goals') kickoff();
  else if (ev.kind === 'holes') placeGolfers();
  else if (ev.kind === 'rally') placeTennis();
  buildEventProps(ev);
}
// How far apart the field can line up without anyone straying off the track.
function laneSpacing(ev, n) {
  const want = ev.lanes || 2.2;
  // more boats than lanes: close up, so the outside ones still clear the quay
  if (ev.marked && n > ev.marked) return want * (ev.marked - 1) / (n - 1);
  if (!ev.oval || !ev.oval.w || n < 2) return want;
  const usable = ev.oval.w - 1.4;              // leave a margin inside each edge
  return Math.min(want, usable / (n - 1));
}
function placeOnStartLine() {
  const c = COMP.on, ev = c.ev;
  const path = eventPath(ev);
  c.path = path;
  c.dist = ev.raceDist || pathLen(path) * (ev.laps && ev.oval ? ev.laps : 1);
  const start = raceLine(ev, path, 0);
  if (horse) keepSpot(horse);
  // the entrant needs the right craft too — take a horse or the boat for them
  if (ev.mode === 'horse' && horse && c.horses) dismountHorse();   // everyone takes the mount they are given
  if (ev.mode === 'horse' && !horse) {
    // picking whichever horse "isn't taken yet" is a race in the other sense
    // of the word: every device runs this at once, from its own view of who
    // has mounted what so far, and network lag means two devices can easily
    // both call the same horse free and mount it at the same moment. The
    // field order is identical everywhere by now, so
    // handing out horses by each entrant's fixed slot in it never collides.
    const idx = c.field.findIndex(f => f.isMe);
    const free = c.horses && c.horses.length ? c.horses.map(i => horses[i]) : horses.filter(h => !h.rider);
    const mine = (free.length ? free : horses)[(idx < 0 ? 0 : idx) % (free.length || horses.length)];
    if (mine) mountHorse(mine);
  }
  if (ev.mode === 'boat') leaveCrew();          // a boat each for the race
  if (ev.mode === 'boat' && !rowing) boardBoat();
  if (ev.mode !== 'horse' && horse) dismountHorse();
  if (ev.mode !== 'boat' && rowing) leaveBoat();
  if (ev.mode !== 'swim' && swimming) swimming = false;
  if (typeof ferry !== 'undefined' && ferry) leaveFerry();
  // Spread the field across the lanes, square to the course. On an oval the
  // course is the centre line of a track only so wide, so the lane spacing is
  // squeezed to fit rather than taken as read: at four runners the derby's
  // 4m lanes put the inside horse 6m in from the centre line — out on the
  // infield, cutting the corner across grass the player's horse is railed off.
  const nx = -start.dz, nz = start.dx;
  const lanes = laneSpacing(ev, c.field.length);
  c.field.forEach((f, i) => {
    // where lanes are marked on the water everyone starts in the middle of one,
    // filling them from the centre outwards; otherwise the field is centred
    const n = c.field.length, slot = ev.marked && n <= ev.marked ? i + Math.floor((ev.marked - n) / 2) - (ev.marked - 1) / 2 : i - (n - 1) / 2;
    const off = slot * lanes;
    f.lane = off;
    f.startX = start.x + nx * off;
    f.startZ = start.z + nz * off;
    f.progress = 0;
    f.heading = Math.atan2(start.dx, start.dz);
    if (f.isMe) {
      const facing = Math.atan2(start.dx, start.dz);
      if (ev.mode === 'horse' && horse) {
        horse.x = f.startX; horse.z = f.startZ; horse.yaw = facing; horse.speed = 0;
        syncHorse(horse);
        pos.set(f.startX, RIDE_EYE + horse.mesh.position.y, f.startZ);
      } else if (ev.mode === 'boat' && rowing) {
        boat.x = f.startX; boat.z = f.startZ; boat.yaw = facing; boat.speed = 0;
        syncBoat();
        pos.set(f.startX, BOAT_EYE, f.startZ);
      } else {
        pos.set(f.startX, PLAYER.height, f.startZ);
      }
      yaw = Math.atan2(-start.dx, -start.dz);
      vel.y = 0;
    } else if (f.mesh) {
      const facing = Math.atan2(start.dx, start.dz);
      if (ev.mode === 'horse') placeHorse(f.mesh, f.startX, 0, f.startZ, facing);
      else { f.mesh.position.set(f.startX, BOAT_Y, f.startZ); f.mesh.rotation.y = facing + (f.yawOff || 0); }
    } else if (f.av) {
      f.av.group.position.set(f.startX, 0, f.startZ);
      f.av.group.rotation.y = Math.atan2(start.dx, start.dz);
      if (ev.mode === 'swim') swimPose(f.av, 0, POOL.surface);
    }
  });
}
// The field events have no start line to spread the entrants along, and an AI
// competitor that is never given a position stands at the world origin — back in
// the village, throwing from the plaza. So everyone is drawn up in one line
// across the runway, abreast and facing the same way, with the player in it.
function lineUpField(ev) {
  const c = COMP.on;
  if (!ev.spot) return;
  const [dx, dz] = ev.throwDir || [0, 1];
  const facing = Math.atan2(dx, dz);
  const nx = -dz, nz = dx;                     // across the throw, so the line is square to it
  c.field.forEach((f, i) => {
    const off = (i - (c.field.length - 1) / 2) * 2.6;
    f.lineX = ev.spot[0] + nx * off;
    f.lineZ = ev.spot[1] + nz * off;
    f.facing = facing;
    if (f.isMe) {
      pos.set(f.lineX, PLAYER.height, f.lineZ);
      vel.y = 0;
      yaw = facing + Math.PI;                  // the walker's yaw runs the other way round
      pitch = 0.02;
    } else if (f.av) {
      f.av.group.position.set(f.lineX, 0, f.lineZ);
      f.av.group.rotation.y = facing;
      f.jump = null;
      standPose(f.av);                     // waiting their turn, stood upright
    }
  });
}
// Nobody wants to walk the length of the park to their own fixture: the steward
// sends you straight to the venue.
function goToVenue(ev) {
  if (horse) dismountHorse();
  if (rowing) leaveBoat();
  if (typeof ferry !== 'undefined' && ferry) leaveFerry();
  if (typeof swimming !== 'undefined' && swimming) swimming = false;
  let spot = ev.spot;
  if (ev.kind === 'holes') spot = [GOLF[0].tee[0] - 2, GOLF[0].tee[1]];
  if (!spot) return;
  const [ex, ez] = spotBlocked(spot[0], spot[1] - 2) ? spot : [spot[0], spot[1] - 2];
  pos.set(ex, PLAYER.height, ez);
  vel.y = 0;
  if (ev.id === 'archery') { yaw = -Math.PI / 2; pitch = 0.03; }   // facing the butts
  toast(`Over to the ${ev.venue.toLowerCase()} — ${ev.name}.`);
}
// Step out of a car or off a bus before being sent to a venue.
function leaveWheels() {
  if (driving) { playerCar.speed = 0; driving = false; freeMyCar(); }
  riding = null;
}
function endCompetition(msg) {
  if (!COMP.on) return;
  // hand the mouse back if a menu was up when it ended
  const menuUp = COMP.on.paused, { sid, leaving } = COMP.on;
  if (pausedKind === 'comp') closePauseMenu(false);
  // a regatta ends wherever it ends — out on the open water, more often than
  // not — so bring the boat home to the pier and step back onto dry land
  // rather than leaving the rower stranded mid-lake with the fixture gone
  if (COMP.on && COMP.on.ev && COMP.on.ev.mode === 'boat' && typeof rowing !== 'undefined' && rowing) {
    boat.x = LAKE.x + 4; boat.z = LAKE.z + LAKE.hd - 5; boat.yaw = Math.PI / 2; boat.speed = 0;
    syncBoat();
    leaveBoat();
  }
  // same for a derby: dismount properly (grounds the horse, frees its obstacle
  // box, steps you off it) instead of just cutting away and leaving it looking
  // ridden by nobody, mid-stride, to anyone still looking at it
  if (typeof horse !== 'undefined' && horse) dismountHorse();
  clearJump();
  racketHand.visible = false;
  racketT = 0;
  clearJavelins();
  clearField();
  if (sid && !leaving) { SPEC.over = myActivity(); SPEC.overT = performance.now() + 1500; }
  COMP.on = null;
  clearCourseNPCs();
  if (sid) sesAsk({ t: leaving ? 'sesQuit' : 'sesOver', sid });
  if (menuUp && msg) grabMouse();
  javMeterEl.style.display = 'none';
  if (msg) toast(msg);
  renderStandings(null);
}

// ---- anything carried is put away during an event ----
// Only the sport's own kit stays out. The items sit in a group that is hidden as
// a whole, so quests can still put things in your hands or take them away.
const SPORT_KIT = [racketHand, javelinHand, clubHand, bowHand];
const carried = new THREE.Group();
camera.add(carried);
function stowCarried() {
  for (const k in hands) {
    if (SPORT_KIT.includes(hands[k])) continue;
    for (const item of [hands[k], ...(spares[k] || [])]) if (item.parent !== carried) carried.add(item);
  }
  carried.visible = !COMP.on;
  if (carried.visible) arrangeCarried();
}

// ---- nothing in your hands sits inside anything else ----
// Every item has a place of its own, but there are more items than places. When
// what you hold changes, whatever was there first stays put and each newcomer
// takes the nearest clear spot to its usual one.
const heldHome = new Map();   // item -> its usual place
const heldBox = new Map();    // item -> its bounds, measured from that place
let heldOrder = [], heldTag = '';
function measureHeld(item) {
  if (heldHome.has(item)) return;
  heldHome.set(item, item.position.clone());
  const copy = item.clone(true);
  copy.position.set(0, 0, 0);
  copy.updateMatrixWorld(true);
  heldBox.set(item, new THREE.Box3().setFromObject(copy, true));
}
function arrangeCarried() {
  const held = [];
  for (const k in hands) {
    measureHeld(hands[k]);
    if (!hands[k].visible || SPORT_KIT.includes(hands[k])) continue;
    held.push(hands[k], ...(spares[k] || []));
  }
  const kit = SPORT_KIT.filter(k => k.visible);
  const tag = [...kit, ...held].map(o => o.id).join() + '|' + camera.fov.toFixed(1) + '|' + camera.aspect.toFixed(2);
  if (tag === heldTag) return;
  heldTag = tag;
  held.forEach(measureHeld);
  for (const item of heldHome.keys())           // forget spares that were handed over
    if (!item.parent) { heldHome.delete(item); heldBox.delete(item); }
  heldOrder = [...heldOrder.filter(o => held.includes(o)), ...held.filter(o => !heldOrder.includes(o))];

  const tall = Math.tan(camera.fov * Math.PI / 360), wide = tall * camera.aspect;
  // how much of the screen a box covers: left, right, bottom, top
  const onScreen = b => {
    const near = Math.max(0.1, -b.max.z), far = Math.max(0.1, -b.min.z);
    return [Math.min(b.min.x / near, b.min.x / far), Math.max(b.max.x / near, b.max.x / far),
            Math.min(b.min.y / near, b.min.y / far), Math.max(b.max.y / near, b.max.y / far)];
  };
  const shared = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
  const GAP = 0.015;
  const placed = kit.map(k => {
    const box = heldBox.get(k).clone().translate(heldHome.get(k));
    return { box, scr: onScreen(box) };
  });
  const box = new THREE.Box3(), at = new THREE.Vector3(), best = new THREE.Vector3();
  for (const item of heldOrder) {
    const home = heldHome.get(item);
    let bestCost = Infinity;
    const attempt = (x, y, z) => {
      at.set(x, y, z);
      box.copy(heldBox.get(item)).translate(at);
      const s = onScreen(box), area = (s[1] - s[0]) * (s[3] - s[2]);
      let cost = 0;
      if (!at.equals(home)) {
        // near its usual place, on the screen, and out of the middle of the view
        cost = Math.abs(x - home.x) + Math.abs(y - home.y) * 1.5 + Math.abs(z - home.z) * 1.2;
        cost += 3 * (1 - shared(s[0], s[1], -wide, wide) / (s[1] - s[0]));
        cost += 3 * Math.max(0, s[3] + 0.2);
      }
      for (const p of placed) {
        const dx = shared(box.min.x - GAP, box.max.x + GAP, p.box.min.x, p.box.max.x);
        const dy = shared(box.min.y - GAP, box.max.y + GAP, p.box.min.y, p.box.max.y);
        const dz = shared(box.min.z - GAP, box.max.z + GAP, p.box.min.z, p.box.max.z);
        if (dx && dy && dz) cost += 10 + 100 * Math.min(dx, dy, dz);   // inside each other
        const o = p.scr;                                              // one hiding the other
        cost += shared(s[0], s[1], o[0], o[1]) * shared(s[2], s[3], o[2], o[3]) /
                Math.min(area, (o[1] - o[0]) * (o[3] - o[2]));
      }
      if (cost < bestCost) { bestCost = cost; best.copy(at); }
    };
    attempt(home.x, home.y, home.z);
    if (bestCost > 0)
      for (let x = -0.96; x <= 0.97; x += 0.04)
        for (let y = -0.54; y <= -0.2; y += 0.04)
          for (let z = -0.95; z <= -0.5; z += 0.09) attempt(x, y, z);
    item.position.copy(best);
    const b = heldBox.get(item).clone().translate(best);
    placed.push({ box: b, scr: onScreen(b) });
  }
}

// ---- per-frame ----
function updateCompetition(dt) {
  stowCarried();
  clearCourseNPCs();                 // before the start as well as during play
  const c = COMP.on;
  if (!c) return;
  if (c.phase === 'intro') return;   // reading the rules, waiting for the others to ready up
  holdInsideBounds(c.ev);
  if (c.ev.kind === 'rally' && c.game) holdOnOwnSide(c);
  updateJavelinFlights(dt);
  updateJumpFlight(dt);
  if (c.phase === 'count') {
    const was = Math.ceil(c.t);
    // counting down to a shared instant in real time, where one was handed
    // down (a real multiplayer start) — not just dt ticks from whenever this
    // particular device happened to get the message
    c.t = c.goAt ? (c.goAt - Date.now()) / 1000 : c.t - dt;
    const now = Math.ceil(c.t);
    if (now !== was && now > 0) toast(c.said ? `${c.said} Set ${c.setNo} of ${c.sets} in ${now}...` : `${now}...`);
    if (c.t <= 0) {
      c.phase = 'run'; c.elapsed = 0;
      if (c.ev.id === 'javelin') javelinHand.visible = true;   // one in hand to throw
      toast('GO!');
    }
    renderStandings(c);   // the board is up through the countdown, not only once play starts
    return;
  }
  if (c.phase !== 'run') return;
  c.elapsed += dt;
  updateRacket(dt);
  if (c.ev.kind === 'race') updateRace(dt);
  else if (c.ev.kind === 'score') updateScoreEvent(dt);
  else if (c.ev.kind === 'holes') updateHolesEvent(dt);
  else if (c.ev.kind === 'goals') updateGoals(dt);
  else if (c.ev.kind === 'rally') updateRally(dt);
  renderStandings(COMP.on);   // the event may have just ended and cleared itself
}

// ---- clearing the course of bystanders ----
// A villager whose wander patch overlaps a track ends up stood on the racing
// line, and the field runs straight through them. For the length of a fixture
// anyone inside the course is taken off it and put back afterwards.
const hiddenNPCs = new Set();
// The part of a venue that has to be clear: the roped area, all the links for
// golf, and for the javelin everywhere a throw can land.
const JAV_REACH = 55;
function playArea(ev, court = COMP.on && COMP.on.court) {
  if (ev.id === 'golf') return GOLF_BOUNDS;
  const f = ev.id === 'tennis' ? ROPED[court ? 'court1' : 'court'] : ROPED[COMP_PLACES[ev.id].key];
  return { x0: f.cx - f.rx, x1: ev.id === 'javelin' ? ev.spot[0] + JAV_REACH : f.cx + f.rx,
           z0: f.cz - f.rz, z1: f.cz + f.rz };
}
// reach: how much further out than (x, z) counts, for someone who wanders
function onCourse(ev, x, z, reach = 0, court = 0) {
  const o = ev.oval;
  if (!o) {
    const b = playArea(ev, court), m = reach + 1.5;
    return x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m;
  }
  const dx = x - o.x, dz = z - o.z;
  const r = Math.hypot(dx, dz);
  const u = Math.hypot(dx / o.rx, dz / o.rz);
  const edge = (o.w || 6) / 2 + 1.5 + reach;         // the band, plus a little clearance
  return u <= 1 || r * (1 - 1 / u) <= edge;          // on the track, or inside it
}
// The course I am on, or the roped-off ones I could be watching
function busyCourses() {
  if (COMP.on) return [[COMP.on.ev, COMP.on.court]];
  const out = [];
  for (const key of liveVenues()) {
    const ev = EVENTS.find(e => COMP_PLACES[e.id].key === key.replace(/^court1$/, 'court'));
    if (ev && ev.id !== 'golf') out.push([ev, key === 'court1' ? 1 : 0]);   // the links have no rope
  }
  return out;
}
function clearCourseNPCs() {
  const busy = busyCourses();
  if (!busy.length && !hiddenNPCs.size) return;
  for (const n of npcs) {
    // on it now, or with a wander patch that would bring them onto it
    const off = busy.some(([ev, court]) =>
      onCourse(ev, n.group.position.x, n.group.position.z, 0, court) ||
      (n.radius > 0 && onCourse(ev, n.home.x, n.home.z, n.radius + 0.8, court)));
    if (off && !n.raceHidden) {
      n.raceHidden = true;
      n.wasShown = n.group.visible;
      n.group.visible = false;
      if (n.marker) n.marker.visible = false;
      hiddenNPCs.add(n);
    } else if (!off && n.raceHidden) {
      n.raceHidden = false;
      n.group.visible = n.wasShown;
      hiddenNPCs.delete(n);
    }
  }
}

// A belt-and-braces rail for the AI: whatever the lane maths works out to, a
// runner on an oval is held between the inner and outer edges of the track, so
// none of the field ever strays onto the infield.
function keepOnOval(ev, x, z) {
  const o = ev.oval;
  if (!o || !o.w) return [x, z];
  const dx = x - o.x, dz = z - o.z;
  const u = Math.hypot(dx / o.rx, dz / o.rz);          // 1 = on the centre line
  const r = Math.hypot(dx, dz);
  if (r < 1e-4) return [o.x, o.z + o.rz];
  const edge = o.w / 2 - 0.5;                          // how far off the centre line is still track
  const lo = Math.max(0, 1 - edge / r), hi = 1 + edge / r;
  const scale = u < lo ? lo / u : u > hi ? hi / u : 1;
  return [o.x + dx * scale, o.z + dz * scale];
}
function racerSpeed(ev) {
  if (ev.mode === 'horse') return 11;
  if (ev.mode === 'boat') return 4.6;
  if (ev.mode === 'swim') return 3.2;
  return PLAYER.speed;
}
function updateRace(dt) {
  const c = COMP.on, ev = c.ev, path = c.path;
  const base = racerSpeed(ev);
  for (const f of c.field) {
    if (f.done !== null) continue;
    if (f.isMe) {
      f.progress = Math.max(f.progress, pathProgress(path, pos.x, pos.z, f.progress));
    } else if (f.rp) {
      if (f.gone) continue;
      // their own device calls the finish (see applyCompUp)
      f.progress = Math.min(c.dist - 0.1,
        Math.max(f.progress, pathProgress(path, f.rp.cur.x, f.rp.cur.z, f.progress)));
      // (their boat is moved by mpUpdate, with everything else of theirs)
    } else {
      // AI runs the line at its own pace, with a little ebb and flow
      const wobble = 1 + Math.sin(c.elapsed * 1.3 + f.pace * 9) * 0.06;
      f.progress += base * f.racePace * wobble * dt;
      const p = raceLine(ev, path, f.progress);
      let px = p.x + p.nx * f.lane, pz = p.z + p.nz * f.lane;
      [px, pz] = keepOnOval(ev, px, pz);
      const turn = turnBy(Math.atan2(p.dx, p.dz) - f.heading);          // half a second to turn at the wall
      const heading = f.heading += Math.max(-6 * dt, Math.min(6 * dt, turn));
      if (ev.mode === 'horse') placeHorse(f.mesh, px, 0, pz, heading);
      else if (f.mesh) {
        f.mesh.position.set(px, BOAT_Y, pz);
        f.mesh.rotation.y = heading + (f.yawOff || 0);
      } else if (ev.mode === 'swim') {
        f.av.group.position.set(px, 0, pz);
        f.av.group.rotation.y = heading;
        f.walk += dt;
        swimPose(f.av, f.walk, POOL.surface);
      } else {
        f.av.group.position.set(px, 0, pz);
        f.av.group.rotation.y = heading;
        f.walk += dt * 9;
        const swing = Math.sin(f.walk) * 0.55;
        f.av.legs[0].rotation.x = swing; f.av.legs[1].rotation.x = -swing;
        f.av.arms[0].rotation.x = -swing * 0.8; f.av.arms[1].rotation.x = swing * 0.8;
      }
    }
    if (f.progress >= c.dist) {
      f.done = c.elapsed;
      c.results.push(f);
      if (f.isMe) {
        sendCompUp();
        const set = c.setNo, at = f.done, crossed = () => {
          if (COMP.on !== c || c.setNo !== set) return;    // all over already: the result says it
          const ahead = c.field.filter(o => o !== f && o.done !== null && o.done < at).length;
          toast(`Finished ${ordinal(ahead + 1)} in ${at.toFixed(1)}s`);
        };
        // neck and neck, somebody else's finish may still be on its way here
        if (c.shared) setTimeout(crossed, 700); else crossed();
        // your father sets times to beat; see dad.js
        if (typeof questSportResult === 'function') questSportResult(ev.id, 'time', c.elapsed);
      }
    }
  }
  const waiting = c.field.some(f => f.done === null && !f.gone);
  const late = c.shared && c.results.length && c.elapsed - c.results[0].done > 60;
  if (!waiting || late) finishSet();
}
function ordinal(n) {
  return n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd'
            : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
}

// ---- results, sets and standings ----
// In a shared fixture the lead calls every set, so all the boards agree.
function finishSet() {
  const c = COMP.on;
  if (!isLead(c)) return;
  let order = c.results.length ? c.results : rankByScore();
  if (c.ev.kind === 'race')
    order = rankRace(c);
  const d = { t: 'compSet', s: c.setNo, order: order.filter(f => !f.gone).map(f => c.field.indexOf(f)),
              goals: c.goals ? [c.goals.us, c.goals.them] : null };
  sesSend(c, d);
  if (net.mode && c.setNo >= c.sets) showLast(c);
  applySet(d);
}
function applySet(d) {
  const c = COMP.on;
  if (!c || c.phase === 'intro' || d.s !== c.setNo) return;
  const teamGame = !!d.goals;
  const nameFor = k => teamGame ? 'the ' + TEAM_KIT[k].name : c.field[k].name;
  const me = c.field.find(f => f.isMe);
  const mine = teamGame ? me.team : c.field.indexOf(me);
  const add = (k, n) => { c.standings[k] = (c.standings[k] || 0) + n; };
  const drawn = teamGame && d.goals[0] === d.goals[1];
  if (teamGame) {
    add(0, d.goals[0] > d.goals[1] ? 2 : drawn ? 1 : 0);
    add(1, d.goals[1] > d.goals[0] ? 2 : drawn ? 1 : 0);
    if (d.goals[1] > d.goals[0]) d.order = [1, 0]; else d.order = [0, 1];
  } else d.order.forEach((k, i) => add(k, d.order.length - i));
  c.said = drawn ? `Set ${c.setNo}: a draw.` : `Set ${c.setNo}: ${nameFor(d.order[0])} ${teamGame ? 'take' : 'takes'} it.`;
  if (c.setNo >= c.sets) {
    const table = Object.entries(c.standings).sort((a, b) => b[1] - a[1]);
    const champ = +table[0][0];
    if (teamGame && table[0][1] === table[1][1]) {
      endCompetition(`${c.ev.name}: honours even — it ends in a draw.`);
      return;
    }
    if (champ === mine) {
      recordFixtureWin(c.ev.id, c.diff);
      // The Hard win needs AI in the field
      if (typeof questSportResult === 'function' && c.field.some(f => f.isAI)) questSportResult(c.ev.id, 'winhard', c.diff);
    }
    const who = nameFor(champ);
    endCompetition(`🏆 ${c.ev.name}: ${who} ${teamGame ? 'win' : 'wins'} the ${c.sets > 1 ? 'series' : 'fixture'}!`);
    return;
  }
  c.setNo++;
  c.results = [];
  c.phase = 'count';
  c.t = 3.99;
  c.goAt = null;   // a later set counts down locally — see compBegin for the shared-clock start
  for (const f of c.field) {
    f.done = null; f.progress = 0; f.score = 0; f.attempt = 0; f.nextAt = undefined;
    f.holesDone = 0; f.roundOver = false;
  }
  if (c.ev.kind === 'race') placeOnStartLine();
  else if (c.ev.kind === 'score') lineUpField(c.ev);
  else if (c.ev.kind === 'goals') { c.goals = null; kickoff(); }
  else if (c.ev.kind === 'holes') placeGolfers();
  else if (c.ev.kind === 'rally') placeTennis();
  if (c.ev.id === 'javelin') clearJavelins();
  if (c.ev.id === 'longjump') { clearJump(); gaugeReset(); }
  if (c.ev.id === 'archery') clearAiArrows();
  toast(`${c.said} Now for set ${c.setNo} of ${c.sets}...`);
}
// Those who are home by their times, then the rest by how far they have got
function rankRace(c) {
  return [...c.field].sort((a, b) => a.done !== null && b.done !== null ? a.done - b.done
    : a.done !== null ? -1 : b.done !== null ? 1 : (b.progress || 0) - (a.progress || 0));
}
function rankByScore() {
  const c = COMP.on;
  const high = c.ev.best !== 'low';
  return [...c.field].sort((a, b) => high ? (b.score || 0) - (a.score || 0)
                                          : (a.score || 0) - (b.score || 0));
}

// ==================== scoring events: archery, long jump, javelin ====================
function updateScoreEvent(dt) {
  const c = COMP.on, ev = c.ev;
  // AI take their attempts on a timer so the board fills alongside yours
  for (const f of c.field) {
    if (!f.isAI) continue;
    f.attempt = f.attempt || 0;
    f.nextAt = f.nextAt === undefined ? 2 + f.rng() * 3 : f.nextAt;
    if (f.attempt < ev.attempts && c.elapsed > f.nextAt) {
      f.attempt++;
      f.nextAt = c.elapsed + 3 + f.rng() * 4;
      // the level sets both the floor they never drop below and how much of the
      // upper range they can reach
      const k = compSkill();
      const roll = ev.id === 'archery' ? Math.min(10, Math.round((2 + f.rng() * 8 * f.pace) * k))
                 : ev.id === 'longjump' ? +((2.6 + f.rng() * 3.4 * f.pace) * k).toFixed(2)
                 : +((20 + f.rng() * 25 * f.pace) * k).toFixed(1);
      f.score = ev.best === 'low' ? Math.min(f.score ?? 1e9, roll)
                                  : (ev.id === 'archery' ? (f.score || 0) + roll
                                                         : Math.max(f.score || 0, roll));
      if (ev.id === 'javelin') aiThrowJavelin(f, roll);
      else if (ev.id === 'longjump') aiJump(f, roll);
      else if (ev.id === 'archery') aiShootArrow(f, roll);
    }
    // the throwing arm comes over after the release; an archer draws the
    // string back instead of a full overarm swing
    if (f.av && f.arm > 0) {
      f.arm = Math.max(0, f.arm - dt);
      if (ev.id === 'archery') {
        const p = 1 - f.arm / 0.45;
        const draw = p < 0.7 ? p / 0.7 : 1 - (p - 0.7) / 0.3;
        f.av.arms[0].rotation.x = -0.15 - draw * 0.9;
        f.av.arms[1].rotation.x = -0.15 - draw * 0.5;
      } else {
        const sw = Math.sin((1 - f.arm / 0.45) * Math.PI);
        f.av.arms[0].rotation.x = -0.2 - sw * 2.6;
        clearHead(f.av);
      }
    }
    if (f.jump) updateAIJump(f, dt);
  }
  updateAiArrows(dt);
  if (gaugeFor(ev)) updateGauge(dt, ev);
  const me = c.field.find(f => f.isMe);
  const allDone = c.field.every(f => f.gone || (f.attempt || 0) >= ev.attempts);
  // the round closes when everyone has had their attempts, or when the clock
  // beats an athlete who has wandered off and stopped competing
  if (allDone || c.elapsed > 150) finishSet();
}
// called by the venues when the player scores an attempt
function compAttempt(evId, value) {
  const c = COMP.on;
  if (!c || c.ev.id !== evId || c.phase !== 'run') return false;
  const me = c.field.find(f => f.isMe);
  if (!me || (me.attempt || 0) >= c.ev.attempts) return false;
  me.attempt = (me.attempt || 0) + 1;
  me.score = c.ev.id === 'archery' ? (me.score || 0) + value : Math.max(me.score || 0, value);
  toast(`Attempt ${me.attempt}/${c.ev.attempts}: ${value}${c.ev.unit === 'pts' ? '' : c.ev.unit} ` +
        `(total ${me.score.toFixed ? me.score.toFixed(1) : me.score})`);
  sendCompUp();
  if (typeof questSportResult === 'function') questSportResult(evId, 'score', me.score);
  return true;
}

// ==================== golf stroke play ====================
// The other golfers play the course for real rather than scoring off-screen:
// each one has their own ball and club, walks up to wherever they last hit it,
// swings, and moves on to the next tee when they hole out. You can stand and
// watch any of them play a shot.
const GOLF_TEE_OFFS = [[1.6, 1.2], [-1.6, 1.2], [1.6, -1.2], [-1.6, -1.2], [0, 2.2], [0, -2.2]];
const AI_MAX_STROKES = 8;          // pick it up after this, so nobody holds the round up

function placeGolfers() {
  const c = COMP.on;
  placeGolfBall(0);                // my card starts at the first tee, wherever the ball was
  golf.strokes = 0;
  let slot = 0;
  for (const f of c.field) {
    if (!f.av) continue;
    f.slot = slot++;
    startAIHole(f, 0);
  }
}
// Put a golfer on the tee of a hole with their ball in front of them.
function startAIHole(f, hole) {
  const h = GOLF[Math.min(hole, GOLF.length - 1)];
  const [ox, oz] = GOLF_TEE_OFFS[(f.slot || 0) % GOLF_TEE_OFFS.length];
  f.hole = hole;
  f.strokes = 0;
  if (!f.ball) {
    // their ball takes the colour of their shirt, so it reads as theirs
    f.ball = golfBallMesh(new THREE.Color(f.shirt || '#f2f2f0').getHex());
    scene.add(f.ball);
  }
  f.bx = h.tee[0] + ox; f.bz = h.tee[1] + oz;
  f.bvx = 0; f.bvz = 0;
  f.ball.position.set(f.bx, 0.16, f.bz);
  if (!f.club) {
    f.club = makeClubMesh();
    f.club.position.set(0, -0.62, 0.05);        // gripped at the fist
    f.club.rotation.set(0.25, 0, -0.4);
    f.av.arms[0].add(f.club);
  }
  f.av.group.position.set(f.bx - 1, 0, f.bz);
  f.swing = 0;
  f.struck = false;
  f.settle = 0;
}
function clearGolfers() {
  if (!COMP.on) return;
  for (const f of COMP.on.field) {
    if (f.ball) { scene.remove(f.ball); f.ball = null; }
    f.club = null;                               // goes with the avatar it hangs off
  }
}
// The swing itself: arms back over the shoulder, then down and through, then a
// follow-through that relaxes to the address again. `p` runs 0 → 1 across it.
const AI_SWING_TIME = 0.9;
const AI_SWING_CONTACT = 0.665;      // where the arms sweep past the ball
function aiSwingPose(f, p) {
  let a;
  if (p < 0.55) a = (p / 0.55) * 1.5;                            // take it back
  else if (p < 0.78) a = 1.5 - ((p - 0.55) / 0.23) * 3.0;        // down and through
  else a = -1.5 * (1 - (p - 0.78) / 0.22);                       // follow-through, relaxing
  f.av.arms[0].rotation.x = a;
  f.av.arms[1].rotation.x = a * 0.8;
}
// One golfer's turn: walk to the ball, swing at it, watch it run.
function updateAIGolfer(f, ev, dt) {
  const h = GOLF[Math.min(f.hole, GOLF.length - 1)];
  const g = f.av.group;
  // The swing runs on its own clock — the ball leaves part way through it, so
  // this has to keep ticking while the ball is still rolling or the golfer
  // would freeze at the moment of contact with no follow-through.
  if (f.swing > 0) {
    f.swing = Math.max(0, f.swing - dt);
    const p = 1 - f.swing / AI_SWING_TIME;
    aiSwingPose(f, p);
    if (!f.struck && p >= AI_SWING_CONTACT) { f.struck = true; strikeAIBall(f, h); }
    if (f.swing === 0) { f.av.arms[0].rotation.x = 0; f.av.arms[1].rotation.x = 0; }
  }
  // the ball, rolling out after a stroke
  const sp = Math.hypot(f.bvx, f.bvz);
  if (sp > 0.05) {
    const drop = Math.min(sp, 6 * dt);
    f.bvx -= (f.bvx / sp) * drop; f.bvz -= (f.bvz / sp) * drop;
    f.bx += f.bvx * dt; f.bz += f.bvz * dt;
    f.ball.position.set(f.bx, 0.16, f.bz);
    // holed, or given up on
    if ((Math.hypot(f.bx - h.cup[0], f.bz - h.cup[1]) < 0.55 && sp < CUP_SPEED) ||
        f.strokes >= AI_MAX_STROKES) {
      f.bvx = f.bvz = 0;
      f.holesDone = (f.holesDone || 0) + 1;
      f.score = (f.score || 0) + f.strokes;
      if (f.holesDone < ev.holes) startAIHole(f, f.hole + 1);
      else { f.ball.visible = false; f.roundOver = true; }
    }
    return;
  }
  f.bvx = f.bvz = 0;
  if (f.roundOver || (f.holesDone || 0) >= ev.holes) return;
  if (f.swing > 0) return;                       // stood over it, mid-swing
  // walk up to the ball, addressing it from the side away from the cup
  const ax = f.bx - (h.cup[0] - f.bx), az = f.bz - (h.cup[1] - f.bz);
  const len = Math.hypot(ax - f.bx, az - f.bz) || 1;
  const tx = f.bx + ((ax - f.bx) / len) * 0.9, tz = f.bz + ((az - f.bz) / len) * 0.9;
  const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
  if (d > 0.15) {
    const step = Math.min(4.2 * f.pace * dt, d);
    g.position.x += (dx / d) * step;
    g.position.z += (dz / d) * step;
    g.rotation.y = Math.atan2(dx, dz);
    f.walk = (f.walk || 0) + step * 2.4;
    const sw = Math.sin(f.walk * 2) * 0.5;
    f.av.legs[0].rotation.x = sw; f.av.legs[1].rotation.x = -sw;
    f.av.arms[0].rotation.x = -sw * 0.7; f.av.arms[1].rotation.x = sw * 0.7;
    return;
  }
  // stood over it: face the cup, take a moment, then swing
  f.av.legs[0].rotation.x = 0; f.av.legs[1].rotation.x = 0;
  g.rotation.y = Math.atan2(h.cup[0] - f.bx, h.cup[1] - f.bz);
  f.settle = (f.settle || 0) + dt;
  if (f.settle > 0.6) { f.settle = 0; f.swing = AI_SWING_TIME; f.struck = false; }
}
// The stroke itself: aimed at the cup, with an error that shrinks as they get
// closer, so they take a few shots to get down rather than holing from the tee.
function strikeAIBall(f, h) {
  f.strokes++;
  const dx = h.cup[0] - f.bx, dz = h.cup[1] - f.bz;
  const dist = Math.hypot(dx, dz) || 1;
  // Three kinds of shot, so a hole plays out the way the card says: an approach
  // up the fairway, a chip that leaves a short one, then the putt. Aiming
  // everything at the pin had them holing out in two every time.
  const band = dist > 5 ? { lo: 0.55, sp: 0.30, sk: 0.34 }      // approach
             : dist > 1.5 ? { lo: 0.75, sp: 0.40, sk: 0.30 }    // chip
             : { lo: 0.95, sp: 0.20, sk: 0.12 };                // putt
  // An easy opponent sprays it off line and leaves it short; a hard one does
  // neither. Both matter now that a ball has to be dropping in to count.
  const k = compSkill();
  const spread = (1.05 - f.pace * 0.35) * band.sk * (1.6 - k);
  const a = Math.atan2(dx, dz) + (f.rng() - 0.5) * spread;
  const reach = dist * (band.lo + f.rng() * band.sp) * (0.72 + k * 0.28);
  const want = Math.sqrt(Math.max(1, 2 * 6 * reach));   // friction is 6 m/s²
  f.bvx = Math.sin(a) * want;
  f.bvz = Math.cos(a) * want;
}
function updateHolesEvent(dt) {
  const c = COMP.on, ev = c.ev;
  for (const f of c.field) {
    if (!f.isAI || !f.av) continue;
    updateAIGolfer(f, ev, dt);
  }
  const me = c.field.find(f => f.isMe);
  if (me && c.field.every(f => f.gone || (f.holesDone || 0) >= ev.holes))
    finishSet();
}
function compHoleDone(strokes) {
  const c = COMP.on;
  if (!c || c.ev.kind !== 'holes' || c.phase !== 'run') return;
  const me = c.field.find(f => f.isMe);
  if (!me || (me.holesDone || 0) >= c.ev.holes) return;
  me.holesDone = (me.holesDone || 0) + 1;
  me.score = (me.score || 0) + strokes;
  sendCompUp();
  toast(`Hole ${me.holesDone}/${c.ev.holes} — ${strokes} strokes (card: ${me.score})`);
}

// ==================== racket in hand for tennis ====================
let racketT = 0;
const RACKET_REST = -0.4;
function swingRacket() { racketT = 0.34; }
function updateRacket(dt) {
  const playing = !!COMP.on && COMP.on.ev.kind === 'rally';
  racketHand.visible = playing || racketT > 0;
  if (racketT > 0) {
    racketT = Math.max(0, racketT - dt);
    const p = 1 - racketT / 0.34;                      // a flat drive across the body
    racketHand.rotation.z = RACKET_REST + Math.sin(p * Math.PI) * 1.8;
    racketHand.rotation.y = Math.sin(p * Math.PI) * 0.9;
  } else if (playing) {
    racketHand.rotation.set(0, 0, RACKET_REST);
  }
}

// ==================== the standings panel ====================
const compEl = document.getElementById('compBoard');
const matchEl = document.getElementById('matchBoard');
// Tennis calls its points 15, 30 and 40, with deuce and advantage past that.
const TENNIS_CALLS = ['0', '15', '30', '40'];
function tennisCall([a, b]) {
  if (a >= 3 && b >= 3) {
    if (a === b) return ['Deuce', 'Deuce'];
    return a > b ? ['Ad', '—'] : ['—', 'Ad'];
  }
  return [TENNIS_CALLS[Math.min(3, a)], TENNIS_CALLS[Math.min(3, b)]];
}
function renderStandings(c) {
  if (!c) { compEl.style.display = 'none'; matchEl.style.display = 'none'; return; }
  const ev = c.ev;
  // Football gets a scoreboard over the pitch instead of the corner table: in a
  // ten-a-side match the only numbers that matter are the two on the board.
  if (ev.kind === 'goals') {
    compEl.style.display = 'none';
    const g = c.goals || { us: 0, them: 0 };
    mbKitA.style.background = TEAM_KIT[0].shirt;
    mbKitB.style.background = TEAM_KIT[1].shirt;
    mbNameA.textContent = TEAM_KIT[0].name;
    mbNameB.textContent = TEAM_KIT[1].name;
    mbScoreA.textContent = g.us;
    mbScoreB.textContent = g.them;
    const left = Math.max(0, (ev.dur || 0) - c.elapsed);
    mbClock.textContent = c.phase === 'count' ? 'kick-off'
      : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    matchEl.style.display = 'flex';
    return;
  }
  matchEl.style.display = 'none';
  let rows;
  if (ev.kind === 'rally') {
    const g = c.game;
    if (!g) return;
    const call = tennisCall(g.pts);
    // my own row on top when I am playing, the near side first when watching
    const rows2 = mySide() < 0 ? [1, 0] : [0, 1];
    compEl.innerHTML = `<h3>${ev.name}</h3>` +
      `<p class="sub">Set ${c.setNo} of ${c.sets} · ${diffOf(c).name} · ` +
      `games ${g.games[rows2[0]]}–${g.games[rows2[1]]}</p>` +
      rows2.map(k => { const f = c.field[g.pair[k]];
        return `<div class="row${f.isMe ? ' me' : ''}"><span>${f.isMe ? 'You' : esc(f.name)}</span><span>${call[k]}</span></div>`; }).join('');
    compEl.style.display = 'block';
    return;
  }
  if (ev.kind === 'race') {
    rows = rankRace(c).map((f, i) => {
      const pct = Math.min(100, Math.round((f.progress / c.dist) * 100));
      const state = f.done !== null ? `${f.done.toFixed(1)}s` : `${pct}%`;
      return `<div class="row${f.isMe ? ' me' : ''}"><span>${i + 1}. ${esc(f.name)}</span><span>${state}</span></div>`;
    });
  } else {
    rows = rankByScore().map((f, i) =>
      `<div class="row${f.isMe ? ' me' : ''}"><span>${i + 1}. ${esc(f.name)}</span>` +
      `<span>${f.score === undefined ? '—' : (f.score.toFixed ? f.score.toFixed(ev.unit === 'm' ? 2 : 0) : f.score)}` +
      `${ev.unit === 'pts' ? ' pts' : ev.unit === 'm' ? 'm' : ev.unit === 'strokes' ? '' : ''}</span></div>`);
  }
  compEl.innerHTML = `<h3>${ev.name}</h3>` +
    `<p class="sub">Set ${c.setNo} of ${c.sets} · ${diffOf(c).name}` +
    `${c.phase === 'count' ? ' — get ready' : ''}</p>` +
    rows.join('');
  compEl.style.display = 'block';
}

// ==================== the entry panel at the booth ====================
const fixEl = document.getElementById('fixtures');
let fixSel = EVENTS[0].id, fixSets = 1, fixAI = true;
// With others actually in the lobby, the steward asks first whether this is a
// real fixture against them or you just fancy a game on your own — solo play
// only ever means AI, so the level picker only need show up when AI are
// actually going to be on the field.
let fixSolo = false;
// the level is remembered per sport: the football team you beat on hard should
// still be on hard next time, without dragging the golf up with it
const fixDiff = {};
for (const ev of EVENTS) fixDiff[ev.id] = 'medium';
try {
  const saved = JSON.parse(localStorage.getItem('villagewalk_diff') || '{}');
  for (const k in saved) if (fixDiff[k] && DIFFICULTY[saved[k]]) fixDiff[k] = saved[k];
} catch (e) {}
function saveDiff() { localStorage.setItem('villagewalk_diff', JSON.stringify(fixDiff)); }

// Which levels of each event you have won outright, kept per device alongside
// the minigame high scores — so the board shows at a glance what is left to do.
const WON_KEY = 'villagewalk_won';
let fixWon = {};
try { fixWon = JSON.parse(localStorage.getItem(WON_KEY) || '{}') || {}; } catch (e) {}
function fixtureWon(evId, diff) { return !!(fixWon[evId] && fixWon[evId][diff]); }
function recordFixtureWin(evId, diff) {
  if (fixtureWon(evId, diff)) return;
  (fixWon[evId] = fixWon[evId] || {})[diff] = 1;
  try { localStorage.setItem(WON_KEY, JSON.stringify(fixWon)); } catch (e) {}
  const ev = eventById(evId);
  const swept = DIFF_KEYS.every(k => fixtureWon(evId, k));
  toast(swept ? `${ev.name}: every level cleared!`
              : `${ev.name} cleared on ${DIFFICULTY[diff].name}.`);
}
function renderFixtures() {
  const list = document.getElementById('fixList');
  list.innerHTML = '';
  let venue = null;
  for (const ev of EVENTS) {
    if (ev.venue !== venue) {
      venue = ev.venue;
      const h = document.createElement('div');
      h.className = 'venue';
      h.textContent = venue;
      list.appendChild(h);
    }
    const b = document.createElement('button');
    const swept = DIFF_KEYS.every(k => fixtureWon(ev.id, k));
    b.textContent = ev.name + (swept ? ' ✓' : '');
    if (ev.id === fixSel) b.className = 'on';
    if (swept) b.title = 'Won on every level';
    b.addEventListener('click', () => { fixSel = ev.id; renderFixtures(); });
    list.appendChild(b);
  }
  document.getElementById('fixBlurb').textContent = touchWords(eventById(fixSel).blurb);
  // green once you have won the event at that level, red until you have
  for (const k of DIFF_KEYS) {
    const db = document.getElementById('fixDiff' + k);
    const won = fixtureWon(fixSel, k);
    db.className = (won ? 'done' : 'todo') + (fixDiff[fixSel] === k ? ' on' : '');
    db.title = won ? 'Beaten at this level' : 'Not beaten at this level yet';
  }
  // a real lobby to play against — otherwise there is nobody to ask, and it is
  // solo (vs AI) whether you like it or not
  const hasLobby = !!net.mode && playerCount() >= 2;
  document.getElementById('fixModeRow').style.display = hasLobby ? 'block' : 'none';
  if (!hasLobby) fixSolo = true;
  const modeMulti = document.getElementById('fixModeMulti');
  const modeSolo = document.getElementById('fixModeSolo');
  modeMulti.className = !fixSolo ? 'on' : '';
  modeSolo.className = fixSolo ? 'on' : '';
  const aiBtn = document.getElementById('fixAI');
  // playing solo is always against AI; only a real multiplayer fixture can
  // choose to leave AI out
  aiBtn.style.display = (hasLobby && !fixSolo) ? 'block' : 'none';
  aiBtn.textContent = fixAI ? 'With AI opponents' : 'Lobby players only';
  if (fixSolo) fixAI = true;
  // the level only matters once AI are actually going to show up
  document.getElementById('fixDiffRow').style.display = fixAI ? 'flex' : 'none';
}
function openFixtures() {
  uiOpen = true;
  document.exitPointerLock();
  fixSolo = !(net.mode && playerCount() >= 2);   // default to multiplayer when there is one
  renderFixtures();
  fixEl.style.display = 'block';
}
function closeFixtures() {
  fixEl.style.display = 'none';
  uiOpen = false;
  grabMouse();
}
document.getElementById('fixGo').addEventListener('click', () => {
  const level = fixDiff[fixSel];
  closeFixtures();
  // "by myself" skips the lobby entirely, even mid-multiplayer-session — no
  // ready-up, and nobody else in the game is drawn into it
  if (mg) toast('Finish the minigame first.');
  else if (fixSolo) startCompetition(fixSel, fixSets, true, level, true);
  else reqCompetition(fixSel, fixSets, fixAI, level);
});
document.getElementById('fixCancel').addEventListener('click', closeFixtures);
document.getElementById('fixAI').addEventListener('click', () => { fixAI = !fixAI; renderFixtures(); });
document.getElementById('fixModeMulti').addEventListener('click', () => { fixSolo = false; renderFixtures(); });
document.getElementById('fixModeSolo').addEventListener('click', () => { fixSolo = true; renderFixtures(); });
for (const k of DIFF_KEYS)
  document.getElementById('fixDiff' + k).addEventListener('click', () => {
    fixDiff[fixSel] = k;
    saveDiff();
    renderFixtures();
  });

// ============ field events: the aim-and-power gauges, and what they launch ============
// Two swinging gauges, both stopped with E: the first sets the launch angle, the
// second the effort behind it. Nothing is scored off the timing directly — the
// two readings become a real launch, and the mark is wherever the javelin (or
// the jumper) actually comes down. Good timing pays off through the physics.
const GAUGE = {
  stage: 'idle',      // idle → angle → power → (in the air)
  t: 0,               // sweep clock
  angle: 45,          // degrees, locked at the end of the angle stage
  flying: false,      // one attempt in the air at a time
};
// Per-event dials. `best` is the angle that carries furthest, picked out on the
// scale; for power the sweet spot is simply as hard as you can.
const GAUGES = {
  javelin:  { angle: { lo: 12, hi: 72, best: 45, period: 1.5 },
              power: { lo: 13, hi: 22, period: 1.1 } },
  // A jumper is not a catapult: the steeper they go off the board, the more of
  // the run-up is spent going up instead of along (see takeOff). That tilts the
  // best angle down from a projectile's 45° to about 22°, which is where real
  // long jumpers take off. A well-timed pair carries ~7.3m — clear of a good AI
  // jump (up to 6m); a mistimed one barely two.
  longjump: { angle: { lo: 8, hi: 46, best: 19, period: 1.3 },
              power: { lo: 7, hi: 12, period: 1.0 }, angleCost: 0.55 },
};
const JAV_THROW_Y = 1.75;    // the javelin is released above the shoulder
const LJ_TAKEOFF_Y = 0.55;   // the jumper's centre as they leave the board

function gaugeFor(ev) { return ev && GAUGES[ev.id]; }
// A triangle wave over [0,1]: the marker runs up the scale and back down again.
function gaugeSweep(period) {
  const u = (GAUGE.t % period) / period;
  return u < 0.5 ? u * 2 : 2 - u * 2;
}
function gaugeReset() {
  GAUGE.stage = 'idle';
  GAUGE.t = 0;
  javMeterEl.style.display = 'none';
}
// E at the runway: start the angle gauge, stop it, then stop the power gauge.
function fieldPressE() {
  const c = COMP.on;
  const g = c && gaugeFor(c.ev);
  if (!g || GAUGE.flying) return;
  if (GAUGE.stage === 'idle') { GAUGE.stage = 'angle'; GAUGE.t = 0; return; }
  if (GAUGE.stage === 'angle') {
    GAUGE.angle = g.angle.lo + gaugeSweep(g.angle.period) * (g.angle.hi - g.angle.lo);
    GAUGE.stage = 'power';
    GAUGE.t = 0;
    return;
  }
  const v = g.power.lo + gaugeSweep(g.power.period) * (g.power.hi - g.power.lo);
  if (c.ev.id === 'javelin') throwJavelin(v, GAUGE.angle);
  else takeOff(v, GAUGE.angle);
  gaugeReset();
}
// The player's throw. The javelin leaves the hand and the mark is whatever
// distance it covers before it lands, so the flight is the scoring, not a
// decoration on top of it.
// ---- AI archers: a visible arrow for every rolled score, so the butts are not
// the only place anything happens ----
const aiArrows = [];
function aiShootArrow(f, pts) {
  f.arm = 0.45;
  const x0 = f.lineX !== undefined ? f.lineX : (f.av ? f.av.group.position.x : ARCHERY.x);
  const z0 = f.lineZ !== undefined ? f.lineZ : (f.av ? f.av.group.position.z : ARCHERY.z);
  // aim at the nearest butt to this archer's lane, same as the player's own
  // shots are scored against in updateArrows
  const laneZ = Math.max(ARCHERY.z - 5, Math.min(ARCHERY.z + 5,
    Math.round((z0 - ARCHERY.z + 5) / 2.5) * 2.5 + ARCHERY.z - 5));
  // turn the points back into a miss distance from centre, in a random direction
  const miss = pts >= 10 ? 0.05 + Math.random() * 0.03
             : pts >= 7  ? 0.12 + Math.random() * 0.09
             : pts >= 5  ? 0.24 + Math.random() * 0.17
             : pts >= 3  ? 0.44 + Math.random() * 0.35
             :             0.85 + Math.random() * 0.6;
  const ang = Math.random() * Math.PI * 2;
  const a = { k: 'aia', x0, z0, tx: ARCHERY.x + ARCHERY.len, ty: 1.5 + Math.sin(ang) * miss,
              tz: laneZ + Math.cos(ang) * miss, dur: 0.5 + Math.random() * 0.15 };
  flyAiArrow(a);
  showFx(a);
}
function flyAiArrow({ x0, z0, tx, ty, tz, dur }) {
  const g = makeArrowMesh();
  scene.add(g);
  aiArrows.push({ g, x0, y0: 1.55, z0, tx, ty, tz, t: 0, dur, stuck: 0 });
}
function updateAiArrows(dt) {
  for (let i = aiArrows.length - 1; i >= 0; i--) {
    const a = aiArrows[i];
    if (a.stuck > 0) {
      a.stuck += dt;
      if (a.stuck > 1.3) { scene.remove(a.g); aiArrows.splice(i, 1); }
      continue;
    }
    a.t += dt;
    const p = Math.min(1, a.t / a.dur);
    const x = a.x0 + (a.tx - a.x0) * p;
    const z = a.z0 + (a.tz - a.z0) * p;
    const y = a.y0 + (a.ty - a.y0) * p + Math.sin(p * Math.PI) * 0.6;   // a gentle arc
    a.g.position.set(x, y, z);
    a.g.rotation.set(0, Math.atan2(a.tx - a.x0, a.tz - a.z0), 0);
    if (p >= 1) { a.g.position.set(a.tx, a.ty, a.tz); a.stuck = 0.001; }
  }
}
function clearAiArrows() {
  for (const a of aiArrows) scene.remove(a.g);
  aiArrows.length = 0;
}
// A throw or shot arriving from someone else in the lobby: just play it out —
// their own device is the one that scores it.
function spawnRemoteFx(d) {
  if (d.k === 'aia') flyAiArrow(d);
  else if (d.k === 'jav') spawnJavelin(d.x, d.y, d.z, d.vx, d.vy, d.vz, {});
  else if (d.k === 'arrow') spawnRemoteArrow(d.x, d.y, d.z, d.vx, d.vy, d.vz);
  else if (d.k === 'ljmark') markSand(d.x, d.z);
}
function throwJavelin(speed, angleDeg) {
  const c = COMP.on;
  const ev = c ? c.ev : null;
  const [dx, dz] = (ev && ev.throwDir) || [1, 0];
  const a = angleDeg * Math.PI / 180;
  javelinHand.visible = false;
  GAUGE.flying = true;
  const vx = dx * Math.cos(a) * speed, vy = Math.sin(a) * speed, vz = dz * Math.cos(a) * speed;
  spawnJavelin(pos.x, JAV_THROW_Y, pos.z, vx, vy, vz, { mine: true, fromX: pos.x, fromZ: pos.z });
  // like the arrow, a thrown javelin is otherwise invisible to everyone else
  // in the fixture — send the real throw so they see it leave your hand too.
  sesSend(c, { t: 'compFx', k: 'jav', x: pos.x, y: JAV_THROW_Y, z: pos.z, vx, vy, vz });
}
// AI throws look the same from the outside: their rolled mark is turned back
// into a launch speed at a sensible angle, so the javelin really does land there.
function aiThrowJavelin(f, metres) {
  const c = COMP.on;
  const [dx, dz] = (c.ev.throwDir) || [1, 0];
  const a = (40 + Math.random() * 10) * Math.PI / 180;
  // range of a throw from height h: solve for the speed that carries `metres`
  const g = 9.8, sa = Math.sin(a), ca = Math.cos(a);
  const speed = Math.sqrt(g * metres * metres /
                          (2 * ca * ca * (metres * Math.tan(a) + JAV_THROW_Y)));
  f.arm = 0.45;
  const x = f.lineX !== undefined ? f.lineX : (f.av ? f.av.group.position.x : 0);
  const z = f.lineZ !== undefined ? f.lineZ : (f.av ? f.av.group.position.z : 0);
  spawnJavelin(x, JAV_THROW_Y, z, dx * ca * speed, sa * speed, dz * ca * speed, {});
  showFx({ k: 'jav', x, y: JAV_THROW_Y, z, vx: dx * ca * speed, vy: sa * speed, vz: dz * ca * speed });
}

// ---- the long jump: the same two gauges, but it is you that flies ----
// The camera goes with the jump, so the mark you get is the distance your own
// body covered off the board.
let ljFlight = null;
function fieldJumping() { return !!ljFlight; }
function takeOff(speed, angleDeg) {
  const c = COMP.on;
  const g = gaugeFor(c.ev);
  const [dx, dz] = (c.ev.throwDir) || [1, 0];
  const a = angleDeg * Math.PI / 180;
  // the steeper the takeoff, the less of the run-up survives it
  const t = (angleDeg - g.angle.lo) / (g.angle.hi - g.angle.lo);
  speed *= 1 - (g.angleCost || 0) * t;
  GAUGE.flying = true;
  ljFlight = { fromX: pos.x, fromZ: pos.z,
               vx: dx * Math.cos(a) * speed, vy: Math.sin(a) * speed, vz: dz * Math.cos(a) * speed };
  pos.y = PLAYER.height + LJ_TAKEOFF_Y;
}
const LJ_PAUSE = 1.4;   // stand in the pit a moment, next to the mark, before hopping back
function updateJumpFlight(dt) {
  if (!ljFlight) return;
  const j = ljFlight;
  if (j.landed) {
    // held here on purpose — see below, this is the pause before the teleport
    j.t += dt;
    if (j.t < LJ_PAUSE) return;
    ljFlight = null;
    const c = COMP.on;
    const me = c && c.field.find(f => f.isMe);
    if (me && (me.attempt || 0) < (c.ev.attempts || 0)) { pos.x = j.fromX; pos.z = j.fromZ; }
    return;
  }
  j.vy -= 9.8 * dt;
  pos.x += j.vx * dt;
  pos.z += j.vz * dt;
  pos.y += j.vy * dt;
  if (pos.y > PLAYER.height) return;
  // down in the pit: the mark is how far the jump carried
  pos.y = PLAYER.height;
  vel.y = 0;
  GAUGE.flying = false;
  markSand(pos.x, pos.z);
  // everyone else in the fixture should see the scuff too, not just where their
  // own jumps have landed
  sesSend(COMP.on, { t: 'compFx', k: 'ljmark', x: pos.x, z: pos.z });
  const m = +Math.hypot(pos.x - j.fromX, pos.z - j.fromZ).toFixed(2);
  if (!compAttempt('longjump', m)) toast(`${m}m — but no jump was counted.`);
  // a moment in the pit before hopping back to the board for the next attempt
  j.landed = true;
  j.t = 0;
}
function clearJump() {
  ljFlight = null;
  GAUGE.flying = false;
  clearSandMarks();
}
// The AI jump too, so the pit is not the only place nothing happens: their
// rolled mark is turned back into a hop of exactly that length.
function aiJump(f, metres) {
  const c = COMP.on;
  const [dx, dz] = (c.ev.throwDir) || [1, 0];
  const a = (20 + Math.random() * 6) * Math.PI / 180;
  const ca = Math.cos(a), sa = Math.sin(a);
  const speed = Math.sqrt(9.8 * metres * metres /
                          (2 * ca * ca * (metres * Math.tan(a) + LJ_TAKEOFF_Y)));
  f.jump = { x: f.lineX, z: f.lineZ, vx: dx * ca * speed, vy: sa * speed, vz: dz * ca * speed, y: LJ_TAKEOFF_Y };
}
function standPose(av) {
  av.legs[0].rotation.x = 0; av.legs[1].rotation.x = 0;
  av.arms[0].rotation.x = 0; av.arms[1].rotation.x = 0;
  clearHead(av);
}
function updateAIJump(f, dt) {
  const j = f.jump;
  if (!j || !f.av) return;
  j.vy -= 9.8 * dt;
  j.x += j.vx * dt; j.z += j.vz * dt; j.y += j.vy * dt;
  if (j.y <= 0) {                                  // landed — walk back to the board
    markSand(j.x, j.z);
    f.av.group.position.set(f.lineX, 0, f.lineZ);
    standPose(f.av);                               // upright again for the next attempt
    f.jump = null;
    return;
  }
  f.av.group.position.set(j.x, j.y, j.z);
  // They leave the board upright and gather into the tuck over the first part of
  // the flight, rather than springing off already doubled over.
  j.t = (j.t || 0) + dt;
  const tuck = Math.min(1, j.t / 0.35);
  f.av.legs[0].rotation.x = -0.9 * tuck;
  f.av.legs[1].rotation.x = -0.9 * tuck;
  f.av.arms[0].rotation.x = -1.8 * tuck;
  f.av.arms[1].rotation.x = -1.8 * tuck;
  clearHead(f.av);
  fitSkirt(f.av);
}

// ---- footprints in the pit ----
// Every landing scuffs the sand where it came down, so the pit carries a record
// of the round. Cleared with the fixture so it does not build up for ever.
const sandMarks = [];
const sandMarkMat = new THREE.MeshLambertMaterial({ color: 0xb59a63 });
function markSand(x, z) {
  const p = typeof LONGJUMP === 'undefined' ? null : LONGJUMP.pit;
  if (!p || x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) return;   // only in the sand
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), sandMarkMat);
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = Math.random() * Math.PI;
  m.scale.set(1, 1.5, 1);                          // a scuff, longer than it is wide
  m.position.set(x, 0.024, z);                     // just proud of the sand slab
  scene.add(m);
  sandMarks.push(m);
  if (sandMarks.length > 40) scene.remove(sandMarks.shift());
}
function clearSandMarks() {
  for (const m of sandMarks) scene.remove(m);
  sandMarks.length = 0;
}

// ---- javelins in the air ----
// Pointing the shaft down its own velocity with Euler angles gets the axes in a
// tangle once the throw runs along x, so the mesh's nose is aimed at the flight
// direction outright.
const javelins = [];
const JAV_NOSE = new THREE.Vector3(0, 0, 1);   // the axis the mesh is built along
const javAim = new THREE.Vector3();
function aimJavelin(g, vx, vy, vz) {
  javAim.set(vx, vy, vz).normalize();
  g.quaternion.setFromUnitVectors(JAV_NOSE, javAim);
}
function spawnJavelin(x, y, z, vx, vy, vz, opts) {
  const g = makeJavelinMesh();
  scene.add(g);
  javelins.push({ g, x, y, z, vx, vy, vz, t: 0, stuck: 0, ...opts });
}
function updateJavelinFlights(dt) {
  for (let i = javelins.length - 1; i >= 0; i--) {
    const j = javelins[i];
    if (j.stuck) {                                   // quivering in the turf, then cleared away
      j.stuck -= dt;
      if (j.stuck <= 0) { scene.remove(j.g); javelins.splice(i, 1); }
      continue;
    }
    j.vy -= 9.8 * dt;
    j.x += j.vx * dt; j.y += j.vy * dt; j.z += j.vz * dt;
    j.t += dt;
    j.g.position.set(j.x, j.y, j.z);
    aimJavelin(j.g, j.vx, j.vy, j.vz);
    if (j.y > 0.05 && j.t < 12) continue;
    j.g.position.set(j.x, 0.55, j.z);   // landed: left standing at the angle it came down at
    j.stuck = 4;
    if (j.mine) {
      GAUGE.flying = false;
      const m = +Math.hypot(j.x - j.fromX, j.z - j.fromZ).toFixed(1);
      const c = COMP.on;
      if (!compAttempt('javelin', m)) toast(`${m}m — but no throw was counted.`);
      const me = c && c.field.find(f => f.isMe);
      if (me && (me.attempt || 0) < (c.ev.attempts || 0)) javelinHand.visible = true;
    }
  }
}
function clearJavelins() {
  for (const j of javelins) scene.remove(j.g);
  javelins.length = 0;
  GAUGE.flying = false;
  javelinHand.visible = false;
  gaugeReset();
}

// ---- the gauge itself ----
const javMeterEl = document.getElementById('javMeter');
const javCanvas = document.getElementById('javCanvas');
const javCtx = javCanvas.getContext('2d');
const javTitleEl = document.getElementById('javTitle');
const javMsgEl = document.getElementById('javMsg');
function updateGauge(dt, ev) {
  const g = gaugeFor(ev);
  if (!g || GAUGE.stage === 'idle') { javMeterEl.style.display = 'none'; return; }
  GAUGE.t += dt;
  const angleStage = GAUGE.stage === 'angle';
  const dial = angleStage ? g.angle : g.power;
  const u = gaugeSweep(dial.period);
  const go = ev.id === 'javelin' ? 'throw' : 'jump';
  javMeterEl.style.display = 'block';
  javTitleEl.textContent = angleStage ? 'Angle' : 'Power';
  javMsgEl.textContent = angleStage ? 'E to set the angle'
                                    : `Angle ${GAUGE.angle.toFixed(0)}° · E to ${go}`;
  const W = javCanvas.width, H = javCanvas.height, x0 = 34, w = 26, y0 = 14, h = H - 28;
  javCtx.clearRect(0, 0, W, H);
  // the scale, with the band that carries furthest picked out
  javCtx.fillStyle = 'rgba(0,0,0,0.45)';
  javCtx.fillRect(x0, y0, w, h);
  const bandY = (frac, half) => [y0 + h * (1 - frac - half), h * half * 2];
  // 45° is the best angle for range; for power it is simply as hard as you can
  const bestFrac = angleStage ? (dial.best - dial.lo) / (dial.hi - dial.lo) : 1;
  const [by, bh] = bandY(bestFrac, 0.09);
  javCtx.fillStyle = 'rgba(120,220,110,0.55)';
  javCtx.fillRect(x0, Math.max(y0, by), w, Math.min(bh, y0 + h - Math.max(y0, by)));
  javCtx.strokeStyle = 'rgba(255,230,160,0.6)';
  javCtx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  // the marker, sweeping up and down the scale
  const my = y0 + h * (1 - u);
  javCtx.fillStyle = '#ffd435';
  javCtx.beginPath();
  javCtx.moveTo(x0 - 4, my); javCtx.lineTo(x0 - 20, my - 8); javCtx.lineTo(x0 - 20, my + 8);
  javCtx.closePath(); javCtx.fill();
  javCtx.fillRect(x0, my - 1.5, w, 3);
  javCtx.font = '11px Georgia, serif';
  javCtx.fillStyle = '#f0e2c0';
  javCtx.textAlign = 'left';
  const val = angleStage ? `${(dial.lo + u * (dial.hi - dial.lo)).toFixed(0)}°`
                        : `${Math.round(u * 100)}%`;
  javCtx.fillText(val, x0 + w + 6, my + 4);
}

// press-E at the booth (called from nearestInteract)
function competeInteract(cand, grounded) {
  if (!grounded) return;
  const c = COMP.on;
  if (c && c.phase === 'run' && c.ev.kind === 'score' && c.ev.spot) {
    const me = c.field.find(f => f.isMe);
    if (me && (me.attempt || 0) < c.ev.attempts && c.ev.id !== 'archery') {
      const go = c.ev.id === 'javelin' ? 'throw' : 'jump';
      if (!GAUGE.flying && !fieldJumping())
        cand(c.ev.spot[0], c.ev.spot[1], 12,   // reaches the outside lanes of a full field
             GAUGE.stage === 'idle'
               ? `Press E to line up your ${go} (${(me.attempt || 0) + 1}/${c.ev.attempts})`
               : GAUGE.stage === 'angle' ? 'Press E to set the angle'
               : `Press E to ${go}`, fieldPressE);
    }
  }
  if (COMP.on) {
    cand(BOOTH.x, BOOTH.z, 3.2, 'Press E to retire from the fixture',
         quitFixture);
    return;
  }
  cand(BOOTH.x, BOOTH.z, 3.2, 'Press E: enter a competition', openFixtures);
  cand(steward.group.position.x, steward.group.position.z, 3.2, 'Press E: enter a competition', openFixtures);
}

// ==================== five-a-side football ====================
// Ten players: you plus four team-mates against five. They chase the ball and
// hoof it at the goal they are attacking — simple, but it plays like a match.
function kickoff() {
  const c = COMP.on;
  c.goals = { us: 0, them: 0 };
  c.field.forEach((f, i) => {
    f.team = i % 2;   // the same split on every device: evens Reds, odds Blues
    // everyone keeps the spot they line up on, so a restart is just "go home"
    const side = f.team === 0 ? -1 : 1, slot = i >> 1;
    f.homeX = f.isAI ? PITCH.x + side * (6 + (i % 3) * 5) : PITCH.x + side * 8;
    f.homeZ = f.isAI ? PITCH.z + ((i % 5) - 2) * 6 : PITCH.z + slot * 3;
  });
  formUp();
  toast(`You are with the ${TEAM_KIT[c.field.find(f => f.isMe).team].name} — first to ${c.ev.target} goals.`);
}
// Kickoff shape: ball on the centre spot, everyone back where they started.
// Used both to set the match up and to restart it after a goal, so a scrum in
// front of one goal does not simply carry on from where it left off.
function formUp() {
  const c = COMP.on;
  resetBall();
  for (const f of c.field) {
    if (f.homeX === undefined) continue;
    if (f.isMe) {
      pos.set(f.homeX, PLAYER.height, f.homeZ);
      vel.y = 0;
      yaw = f.team === 0 ? -Math.PI / 2 : Math.PI / 2;   // facing the goal you attack
      continue;
    }
    if (!f.av) continue;
    f.px = f.homeX;
    f.pz = f.homeZ;
    f.av.group.position.set(f.px, 0, f.pz);
    f.av.group.rotation.y = f.team === 0 ? Math.PI / 2 : -Math.PI / 2;  // facing the goal they attack
    f.cool = 0;
  }
}
function updateGoals(dt) {
  const c = COMP.on;
  if (!c.goals) kickoff();
  // Only the lead (or a solo game) actually plays this match out
  // — a real client's copy of the ball and the AI would otherwise run its own
  // physics on its own timing and its own dice, and every device would end up
  // with a different score. A client instead just glides its own ball and
  // forwards toward whatever the host broadcasts (see applySportSnapshot).
  const follows = !isLead(c);
  if (follows) followMatch(c, dt);
  if (!follows) {
    const before = { us: c.goals.us, them: c.goals.them };
    for (const f of c.field) {
      if (!f.isAI || !f.av) continue;
      const attackX = PITCH.x + (f.team === 0 ? PITCH.hw : -PITCH.hw);
      // the two nearest to the ball chase it; the rest hold a shape
      const dToBall = Math.hypot(f.px - ball.x, f.pz - ball.z);
      const chasing = c.field.filter(o => o.isAI && o.team === f.team)
                             .sort((a, b) => Math.hypot(a.px - ball.x, a.pz - ball.z)
                                           - Math.hypot(b.px - ball.x, b.pz - ball.z))
                             .slice(0, 2).includes(f);
      let tx, tz;
      if (chasing) { tx = ball.x; tz = ball.z; }
      else { tx = (ball.x + attackX) / 2; tz = PITCH.z + (f.pz - PITCH.z) * 0.8; }
      const dx = tx - f.px, dz = tz - f.pz, d = Math.hypot(dx, dz) || 1;
      const sp = (chasing ? 6.2 : 4.4) * f.pace;
      f.px += (dx / d) * sp * dt;
      f.pz += (dz / d) * sp * dt;
      f.px = Math.max(PITCH.x - PITCH.hw, Math.min(PITCH.x + PITCH.hw, f.px));
      f.pz = Math.max(PITCH.z - PITCH.hd, Math.min(PITCH.z + PITCH.hd, f.pz));
      f.av.group.position.set(f.px, 0, f.pz);
      f.av.group.rotation.y = Math.atan2(dx, dz);
      f.walk = (f.walk || 0) + dt * 8;
      const swing = Math.sin(f.walk) * 0.5;
      f.av.legs[0].rotation.x = swing; f.av.legs[1].rotation.x = -swing;
      // a boot at goal when they get to it
      f.cool = Math.max(0, (f.cool || 0) - dt);
      if (dToBall < 1.3 && f.cool <= 0) {
        f.cool = 0.6;
        const gx = attackX - ball.x, gz = PITCH.z - ball.z;
        const gd = Math.hypot(gx, gz) || 1;
        const power = 9 + compRand() * 7;
        ball.vx = (gx / gd) * power + (compRand() - 0.5) * 3;
        ball.vz = (gz / gd) * power + (compRand() - 0.5) * 3;
      }
    }
    updateBall(dt);                                  // the match drives the ball itself
    // updateBall resets the ball to the centre when it goes in; spot the change
    if (ball.x === PITCH.x && ball.z === PITCH.z && (ball.vx === 0 && ball.vz === 0)) {
      if (c.lastBallAt && Math.abs(c.lastBallAt[0] - PITCH.x) > PITCH.hw - 1.5) {
        if (c.lastBallAt[0] > PITCH.x) c.goals.us++; else c.goals.them++;
        toast(`⚽ ${c.goals.us} — ${c.goals.them}`);
      }
    }
    c.lastBallAt = [ball.x, ball.z];
    if (c.goals.us !== before.us || c.goals.them !== before.them) {
      formUp();
      c.lastBallAt = [ball.x, ball.z];   // the restart is not another goal
    }
  }
  const reached = c.ev.target && (c.goals.us >= c.ev.target || c.goals.them >= c.ev.target);
  if (!follows && (reached || c.elapsed >= c.ev.dur)) {
    const mates = c.field.filter(f => f.team === 0);
    const opp = c.field.filter(f => f.team === 1);
    mates.forEach(f => f.score = c.goals.us);
    opp.forEach(f => f.score = c.goals.them);
    c.results = c.goals.us >= c.goals.them ? [...mates, ...opp] : [...opp, ...mates];
    toast(`${reached ? 'Full time' : 'Time up'}: ${c.goals.us} — ${c.goals.them}`);
    finishSet();
  }
}

// ==================== tennis ====================
// A rally you play with your feet: the ball crosses the net, and you have to be
// near where it lands to send it back. Games make sets.
// With more than two people in the lobby the pairs rotate from set to set and
// everyone else watches from beside the court.
const TCOURT = { x: TENNIS[0][0], z: TENNIS[0][1], hw: 5.5, hd: 12 };
// Two courts, so two matches can be on at once
function useCourt(i) {
  [TCOURT.x, TCOURT.z] = TENNIS[i];
  Object.assign(VENUE_BOUNDS.Tennis, { x0: TCOURT.x - 12, x1: TCOURT.x + 12 });
}
// The first of the pair has the near (+z) baseline, the second the far one.
function mySide() {
  const c = COMP.on;
  if (!c || !c.game) return 1;
  const k = c.game.pair.findIndex(i => c.field[i].isMe);
  return k < 0 ? 0 : k ? -1 : 1;
}
function tennisPvP(c) { return c.ev.kind === 'rally' && !!c.shared && !!c.game; }
function tennisPair(c) {
  const h = c.field.map((f, i) => i).filter(i => !c.field[i].gone);
  const a = (2 * (c.setNo - 1)) % h.length;
  return [h[a], h[(a + 1) % h.length]];
}
// Both players on their baselines, facing each other over the net.
function placeTennis() {
  const c = COMP.on;
  c.game = { pts: [0, 0], games: [0, 0], pair: tennisPair(c) };
  c.rally = null;
  const side = mySide();
  leaveWheels();
  if (horse) dismountHorse();
  if (rowing) leaveBoat();
  if (ferry) leaveFerry();
  swimming = false;
  if (side) {
    pos.set(TCOURT.x, PLAYER.height, TCOURT.z + (TCOURT.hd - 1) * side);
    yaw = side > 0 ? 0 : Math.PI;
  } else {
    pos.set(TCOURT.x + 9, PLAYER.height, TCOURT.z + 3);
    yaw = Math.PI / 2;
    toast('You are watching this set — your turn comes round in another.');
  }
  pitch = 0;
  vel.y = 0;
  c.game.pair.forEach((i, k) => {
    const f = c.field[i];
    if (!f.isAI) return;
    f.px = TCOURT.x; f.pz = TCOURT.z + 9 * (k ? -1 : 1);
    f.av.group.position.set(f.px, 0, f.pz);
    f.av.group.rotation.y = k ? 0 : Math.PI;
  });
}
// Keep each player fenced to their own baseline half
// and the width of the court, so nobody can just walk round the net to poach
// the other side's shots. Anyone watching stays off the court.
function holdOnOwnSide(c) {
  const side = mySide();
  if (!side) { pos.x = Math.max(TCOURT.x + TCOURT.hw + 1.5, pos.x); return; }
  const lo = side > 0 ? TCOURT.z : TCOURT.z - TCOURT.hd;
  const hi = side > 0 ? TCOURT.z + TCOURT.hd : TCOURT.z;
  pos.x = Math.max(TCOURT.x - TCOURT.hw, Math.min(TCOURT.x + TCOURT.hw, pos.x));
  pos.z = Math.max(lo, Math.min(hi, pos.z));
}
// Where an entrant is stood: me, someone else in the lobby, or an AI.
function entrantAt(f) {
  return f.isMe ? pos : f.rp ? f.rp.cur : { x: f.px, z: f.pz };
}
// Send the ball to one of the pair (0 near, 1 far), from wherever it was struck.
function startRally(to, from) {
  const c = COMP.on, side = to ? -1 : 1;
  const [x, z] = from || [entrantAt(c.field[c.game.pair[1 - to]]).x, TCOURT.z - 10 * side];
  setRally([x, z, TCOURT.x + (compRand() - 0.5) * 8, TCOURT.z + 8 * side, to]);
  sesSend(c, { t: 'tn', s: c.setNo, r: [x, z, c.rally.tx, c.rally.tz, to],
                    pts: c.game.pts, games: c.game.games });
}
function setRally([x, z, tx, tz, to]) {
  const c = COMP.on;
  c.rally = { x, z, tx, tz, to, t: 0, flight: 1.1, swung: false };
  if (!c.ballMesh) {
    c.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8),
                                new THREE.MeshLambertMaterial({ color: 0xdcf24a }));
    scene.add(c.ballMesh);
  }
}
// The lead referees a shared match; everyone else plays its rallies back.
function applyTennis(d) {
  const c = COMP.on;
  if (!compShared(c) || c.ev.kind !== 'rally' || !c.game || d.s !== c.setNo) return;
  const old = c.game;
  c.game = { pts: d.pts, games: d.games, pair: old.pair };
  setRally(d.r);
  const won = [0, 1].findIndex(k => d.games[k] > old.games[k] ||
                                    (d.games[k] === old.games[k] && d.pts[k] > old.pts[k]));
  if (won >= 0 && (d.games[0] !== old.games[0] || d.games[1] !== old.games[1] || d.pts[won] > old.pts[won]))
    callPoint(won, d.games[won] > old.games[won]);
}
// The opponent plays the far half: they chase down where the ball is going,
// swing at it, and drift back to the baseline between shots.
function updateOpponent(c, dt) {
  const opp = c.field.find(f => f.isAI);
  if (!opp || !opp.av) return;
  const r = c.rally;
  if (!opp.racket) {                                 // they play with one too
    opp.racket = makeRacketMesh();
    opp.racket.position.set(0, -0.62, 0.02);         // gripped at the fist
    // the mesh is built head-up, so turn it over and cant it out from the hip:
    // hanging it straight down puts it through the avatar's legs, and angling it
    // forward only shows it edge-on to the player it is facing
    opp.racket.rotation.set(Math.PI - 0.25, 0, -0.8);
    opp.av.arms[0].add(opp.racket);                  // the arm the swing below drives
  }
  // chase the bounce when the ball is theirs, otherwise cover the middle
  const chasing = r && r.to === 1;
  const tx = chasing ? r.tx : TCOURT.x;
  const tz = chasing ? r.tz : TCOURT.z - 9;
  const dx = tx - opp.px, dz = tz - opp.pz, d = Math.hypot(dx, dz);
  const step = Math.min(7 * dt, d);
  if (d > 0.05) { opp.px += (dx / d) * step; opp.pz += (dz / d) * step; }
  opp.av.group.position.set(opp.px, 0, opp.pz);
  opp.av.group.rotation.y = 0;                       // facing you down the court
  opp.walk = (opp.walk || 0) + step * 3;
  const stride = d > 0.15 ? Math.sin(opp.walk * 2) * 0.5 : 0;
  opp.av.legs[0].rotation.x = stride;
  opp.av.legs[1].rotation.x = -stride;
  // the swing itself
  opp.swing = Math.max(0, (opp.swing || 0) - dt);
  const sw = opp.swing > 0 ? Math.sin((1 - opp.swing / 0.35) * Math.PI) : 0;
  opp.av.arms[0].rotation.x = -0.3 - sw * 2.2;
  opp.av.arms[0].rotation.z = 0.4 + sw * 0.8;
  opp.av.arms[1].rotation.x = -0.2;
}
function updateRally(dt) {
  const c = COMP.on;
  if (!c.game) placeTennis();
  const referee = isLead(c);
  const pair = c.game.pair.map(i => c.field[i]);
  if (referee) {
    const quit = pair.findIndex(f => f.gone);
    if (quit >= 0) { c.game.games[1 - quit] = 4; endTennisSet(); return; }
    if (!c.rally) startRally(0);
  }
  updateOpponent(c, dt);
  const r = c.rally;
  if (!r) return;
  r.t += dt;
  const k = Math.min(1, r.t / r.flight);
  const x = r.x + (r.tx - r.x) * k, z = r.z + (r.tz - r.z) * k;
  c.ballMesh.position.set(x, 0.3 + Math.sin(k * Math.PI) * 1.9, z);
  if (k < 1) return;
  // the ball has landed on someone's side: were they there to send it back?
  const f = pair[r.to], at = entrantAt(f);
  const reach = Math.hypot(at.x - r.tx, at.z - r.tz);
  if (f.isMe && reach < 3.2 && !r.swung) { r.swung = true; swingRacket(); toast('Returned!'); }
  if (!referee) return;
  let back;
  if (f.isAI) {
    // they have to have got there, and even then the odd one gets away
    back = reach < 3.4 && compRand() < 0.52 + compSkill() * 0.33 + f.pace * 0.06;
    if (back) f.swing = 0.35;
  } else back = reach < (f.isMe ? 3.2 : 3.8);   // a little slack for the network
  if (back) startRally(1 - r.to, [r.tx, r.tz]);
  else point(1 - r.to);
}
function callPoint(k, game) {
  const c = COMP.on, g = c.game, side = mySide();
  const mine = side ? (k === 0) === (side > 0) : null;
  const who = c.field[g.pair[k]].name;
  if (game) toast(mine === null ? `Game to ${who}.` : mine ? 'Game to you.' : 'Game against.');
  else {
    const call = tennisCall(g.pts);
    const score = mine === false ? `${call[1 - k]}–${call[k]}` : `${call[k]}–${call[1 - k]}`;
    toast((mine === null ? `Point to ${who}` : mine ? 'Point to you' : 'Point against') + ` — ${score}`);
  }
}
function endTennisSet() {
  const c = COMP.on, g = c.game;
  const w = g.games[0] > g.games[1] ? 0 : 1;
  g.pair.forEach((i, k) => { c.field[i].score = g.games[k]; });
  c.results = [c.field[g.pair[w]], c.field[g.pair[1 - w]]];
  if (c.ballMesh) { scene.remove(c.ballMesh); c.ballMesh = null; }
  c.rally = null;
  finishSet();
}
function point(k) {
  const c = COMP.on, g = c.game;
  g.pts[k]++;
  const game = g.pts[k] >= 4 && g.pts[k] - g.pts[1 - k] >= 2;
  if (game) { g.games[k]++; g.pts = [0, 0]; }
  callPoint(k, game);
  if (g.games[k] >= 4) { endTennisSet(); return; }
  startRally(g.pts[0] + g.pts[1] === 0 ? 0 : compRand() < 0.5 ? 0 : 1);
}
