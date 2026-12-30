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
//   goals  — 5-a-side, first to so many goals wins (football)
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
    path: [[POOL_WATER.x0 + 1.5, POOL.z], [POOL_WATER.x1 - 1.5, POOL.z]], laps: 2, lanes: 2.4, marked: 5,
    blurb: 'Two lengths of the pool. To turn, press E just before you touch the wall: too early or too late costs you time.' },
  { id: 'regatta', venue: 'Rowing', name: 'Regatta', kind: 'race', mode: 'boat', aiPool: 3,
    path: [[LAKE.x - ROW.half, LAKE.z], [LAKE.x + ROW.half, LAKE.z]], laps: 1, lanes: ROW.gap, marked: ROW.lanes,
    blurb: 'The length of the lake, a marked lane each. Press E in the green for every stroke: too early or too late and the boat slows down.' },
  { id: 'derby', venue: 'Racecourse', name: 'The Park Derby', kind: 'race', mode: 'horse', aiPool: 3,
    oval: { x: HTRACK.x, z: HTRACK.z, rx: HTRACK.rx, rz: HTRACK.rz, w: HTRACK.w }, laps: 1, lanes: 4,
    blurb: 'One circuit of the turf. Take a horse from the stables first.' },
  { id: 'archery', venue: 'Archery', name: 'Target Round', kind: 'score', aiPool: 3, attempts: 6,
    spot: [ARCHERY.x, ARCHERY.z], best: 'high', unit: 'pts', throwDir: [1, 0],
    blurb: 'Six arrows. Gold is ten, and the rings count down from there.' },
  { id: 'golf', venue: 'Golf', name: 'Stroke Play', kind: 'holes', aiPool: 3, holes: GOLF.length,
    best: 'low', unit: 'strokes',
    blurb: 'Face your line, press E, then stop the power in the green. Twelve holes, fewest strokes wins.' },
  { id: 'football', venue: 'Football', name: 'Five-a-side', kind: 'goals', aiPool: 9,
    blurb: 'Five against five in coloured shirts.' },   // how many goals and how long: see eventBlurb
  { id: 'tennis', venue: 'Tennis', name: 'Singles', kind: 'rally', aiPool: 1,
    blurb: 'Serve and return: get to where the ball lands to send it back. Games make sets.' },
];
const eventById = id => EVENTS.find(e => e.id === id);
function eventBlurb(ev, goals) {
  return ev.blurb + (ev.kind === 'goals' ? ` First to ${goals} goals wins, or whoever leads after ${FOOT_MINUTES[goals]} minutes.` : '');
}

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
    sitInBoat();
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
// The code calls every round a set; only tennis does so on the screen.
const COMP = { on: null };   // { ev, sets, setNo, useAI, field:[], phase, t, results:[] }
const ROUND_CHOICES = [1, 3, 5];
const cleanSets = n => ROUND_CHOICES.includes(n) ? n : 1;
function roundWord(c) { return c.ev.kind === 'rally' ? 'set' : 'round'; }
// 'Round 2 of 3', or nothing at all when there is only the one
function roundTag(c) {
  const w = roundWord(c);
  return c.sets > 1 ? `${w[0].toUpperCase()}${w.slice(1)} ${c.setNo} of ${c.sets}` : '';
}
function roundCount(c, n) { return `${n} ${roundWord(c)}${n === 1 ? '' : 's'}`; }
// a star for each round won so far, beside the name on the board
function roundStars(c, k) { const n = c.sets > 1 && c.wins[k] || 0; return n ? ' ' + '★'.repeat(n) : ''; }
function joinNames(list) { return list.length < 2 ? list[0] || '' : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`; }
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
  const mesh = launchShell(makeShell('one'));
  const rider = makeAvatar(ap);
  mesh.shell.riders.push(rider);                   // rowing.js sits them down and rows
  poseShell(mesh);
  seatRower(rider, mesh, 0);
  fitSkirt(rider);
  mesh.add(rider.group);
  return { mesh, rider };
}
// ---- AI competitors ----
const AI_NAMES = ['Ash', 'Bree', 'Cass', 'Dev', 'Eli', 'Fen', 'Gale', 'Hux', 'Ida', 'Jo'];
// Team strips, so you can tell at a glance who you are playing with.
const TEAM_KIT = [{ shirt: '#e03a3a', pants: '#f2f2f0', name: 'Reds' },
                  { shirt: '#2a5ca8', pants: '#2a2a3a', name: 'Blues' }];
const racerSpread = (i, dice) => 0.86 + (i % 4) * 0.06 + dice() * 0.1;
function makeAIRacer(i, ev, team, diff) {
  const kit = team !== undefined ? TEAM_KIT[team] : null;
  const ap = { name: AI_NAMES[i % AI_NAMES.length],
               skin: ['#e8b890', '#c68642', '#8d5524', '#f1c27d'][i % 4],
               hair: ['#3a2a18', '#6a4a2a', '#1a1a1a', '#c8a45c'][i % 4],
               eye: '#2a4a8a',
               shirt: kit ? kit.shirt : ['#d94848', '#4878c8', '#48a848', '#e8d84a', '#8a5ca8'][i % 5],
               pants: kit ? kit.pants : '#4a4a5c',
               style: ['short', 'bob', 'ponytail', 'afro'][i % 4] };
  const spread = racerSpread(i, compRand);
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
    if (ev) giveKit(c, ev.id);
  }
  return c;
}
// An archer carries a bow and a thrower a javelin, in the same hand as a golfer's club
function giveKit(c, id) {
  if (id !== 'archery' && id !== 'javelin') return;
  let g;
  if (id === 'javelin') g = makeJavelinMesh();
  else {
    // the player's bow is built of a dozen pieces; from the side of the range two will do
    g = new THREE.Group();
    const stave = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.018, 5, 10, 2.3), mat.woodD);
    stave.rotation.z = Math.PI - 1.15;           // the middle of the bend at -x...
    stave.scale.y = 0.95;
    const bend = new THREE.Group();
    bend.rotation.y = -Math.PI / 2;              // ...which is away from the archer
    bend.scale.x = 0.42;
    bend.add(stave);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.73, 4), sp.white);
    string.position.z = -0.07;
    g.add(bend, string);
    newLook(g, 'bow');
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 5), mat.woodL);
    stick.rotation.x = Math.PI / 2;
    c.nocked = newLook(new THREE.Group().add(stick), 'nocked');
    g.add(c.nocked);
    g.scale.setScalar(1.45);
  }
  g.position.set(0, c.nocked ? -0.4 : -0.62, 0.02);   // gripped at the fist
  c.kit = g;
  c.av.arms[0].add(g);
  holdKit(c, true);
}
// Turned to suit wherever the arm is. ready: there is a javelin, or an arrow, still to go
function holdKit(c, ready, draw = 0) {
  if (!c.kit) return;
  if (c.nocked) {
    c.kit.rotation.set(1.5, Math.PI, 0);         // upright once the arm is raised, level while it hangs
    c.nocked.visible = ready;
    c.nocked.position.z = -0.2 + draw * 0.16;
  } else {
    c.kit.rotation.x = -c.av.arms[0].rotation.x - 0.3;   // always point first
    c.kit.visible = ready;
  }
}
// Getting ready to shoot or throw, and coming back to rest after it
function kitPose(f, ev, now) {
  const due = f.attempt < ev.attempts ? f.nextAt - now : 99, ramp = (from, to) => Math.max(0, Math.min(1, (from - due) / (from - to)));
  const after = f.arm > 0 ? f.arm / 0.45 : 0, up = after || ramp(1.3, 0.7);
  if (ev.id === 'archery') {
    const draw = after ? 0 : ramp(0.8, 0.15);
    f.av.arms[0].rotation.x = -1.5 * up;
    f.av.arms[1].rotation.x = -1.4 * up + draw * 0.45;
    clearHead(f.av);
    holdKit(f, !after && due < 2.4, draw);
  } else {
    f.av.arms[0].rotation.x = -2.6 * up;         // back over the shoulder, then through
    clearHead(f.av);
    holdKit(f, !after && due < 2.4);
  }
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
    newLook(g, 'hurdle', [h, half * 2], { turn: [0, Math.PI / 2, 0], far: 60 });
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
function startCompetition(evId, sets, useAI, diff = 'medium', solo = true, goals) {
  const ev = eventById(evId);
  if (!ev) return;
  if (!DIFFICULTY[diff]) diff = 'medium';
  if (COMP.on) { toast('A fixture is already under way.'); return; }
  if (SES.wait) { toast(`You are down for ${activityName(SES.wait.kind, SES.wait.id)} — waiting for the others.`); return; }
  const room = findRoom('comp', evId);
  if (room.busy) { toast(room.busy); return; }
  COMP.on = { ev, sets: cleanSets(sets), setNo: 1, target: cleanGoals(goals), useAI, diff, solo, court: room.court, field: [], phase: 'count', t: 3.99,
              results: [], wins: {}, standings: {}, elapsed: 0, rng: mulberry((Math.random() * 1e9) | 0) };
  buildField();
  compStartToast();
}
function compStartToast() {
  const c = COMP.on, tag = roundTag(c);
  toast(`${c.ev.name} — ${tag ? tag.toLowerCase() + ', ' : ''}${DIFFICULTY[c.diff].name.toLowerCase()}. Get ready!`);
}
function reqCompetition(evId, sets, useAI, diff = 'medium', goals) {
  if (net.mode && playerCount() >= 2) reqActivity('comp', evId, { sets, useAI, diff, goals: cleanGoals(goals) });
  else startCompetition(evId, sets, useAI, diff, true, goals);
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
    return;
  }
  // whoever could still have caught the leader may be the one who has just gone
  const still = inSeries(c);
  if (c.setNo > 1 && c.phase !== 'intro' && seriesDecided(c, c.setNo - 1, still)) {
    const last = { t: 'compSet', s: c.setNo, order: still, cut: 1, end: 1, in: still, w: { ...c.wins }, st: { ...c.standings } };
    sesSend(c, last);
    applySet(last);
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
  COMP.on = { ev, sets: cleanSets(sets), setNo: 1, target: askedGoals(w.opts), useAI, diff: DIFFICULTY[diff] ? diff : 'medium', shared: true, field: [],
              phase: 'intro', t: 3.99, results: [], wins: {}, standings: {}, elapsed: 0,
              sid: d.sid, lead: d.lead, party: d.order, teams: d.teams, court: d.court, horses: d.horses, rng: mulberry(d.seed) };
  buildField();
  compBegin(d.wait);
}

// ---- fixture intro overlay: the rules, with Ready and Quit (see sessions.js) ----
const compIntroEl = document.getElementById('compIntro');
function showCompIntro(ev, opts) {
  uiOpen = true;
  document.exitPointerLock();
  document.getElementById('compIntroTitle').textContent = ev.name;
  const n = cleanSets(opts && opts.sets), rounds = roundCount({ ev }, n);
  document.getElementById('compIntroDesc').textContent = touchWords(eventBlurb(ev, askedGoals(opts))) +
    (n > 1 ? ` ${rounds[0].toUpperCase()}${rounds.slice(1)}: whoever wins the most takes the series.` : '');
  compIntroEl.style.display = 'block';
}
function compBegin(wait) {
  if (!COMP.on || COMP.on.phase !== 'intro') return;
  COMP.on.phase = 'count';
  COMP.on.t = 3.99;
  // measured on this device's own clock: no two devices agree on the time of day
  COMP.on.goAt = wait ? Date.now() + wait : null;
  compStartToast();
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
  // (people are where they picked on the invitation, and the AI even it up)
  const teamGame = ev.kind === 'goals', side = [0, 0];
  if (teamGame) c.field.forEach((f, i) => {
    const pick = c.teams && c.teams[f.isMe ? myId() : f.peer];
    side[f.team = pick === undefined ? i % 2 : pick]++;
  });
  for (let i = 0; humans + i < want; i++) {
    const team = teamGame ? (side[1] < side[0] ? 1 : 0) : undefined;
    if (teamGame) side[team]++;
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
  if (ev.mode === 'boat') { boat.race = true; syncBoat(); }   // and a single scull at that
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
    f.turned = false; f.flip = 0;              // the turn in the pool
    if (f.isMe) SWIM.flip = null;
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
        sitInBoat();
      } else {
        pos.set(f.startX, PLAYER.height, f.startZ);
      }
      yaw = Math.atan2(-start.dx, -start.dz);
      if (ev.mode === 'boat') { yaw = facing; pitch = -0.27; }   // rowers face the way they came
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
  let waiting = 0;
  c.field.forEach((f, i) => {
    const off = (i - (c.field.length - 1) / 2) * 2.6;
    f.lineX = ev.spot[0] + nx * off;
    f.lineZ = ev.spot[1] + nz * off;
    f.facing = facing;
    // The javelin line runs across the road. The others wait and throw from the
    // pavement and the grass beside it, clear of the cars, one behind another.
    if (ev.id === 'javelin' && f.isAI) {
      f.lineX = ev.spot[0] - waiting * 2.2;
      f.lineZ = ev.spot[1] + 6.8 + (waiting % 2) * 1.8;
      waiting++;
    }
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
  if (!ev.spot && ev.kind !== 'holes') return;
  if (ev.kind === 'holes') toFirstTee(); else standNear(...ev.spot);
  if (ev.id === 'archery') { yaw = -Math.PI / 2; pitch = 0.03; }   // facing the butts
  toast(`Over to the ${ev.venue.toLowerCase()} — ${ev.name}.`);
}
function standNear(x, z) {
  pos.set(x, PLAYER.height, spotBlocked(x, z - 2) ? z : z - 2);
  vel.y = 0;
}
function toFirstTee() { standNear(GOLF[0].tee[0] - 2, GOLF[0].tee[1]); }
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
  cancelGolfShot();
  if (COMP.on.goals) resetBall();   // or it rolls on into the net with nobody playing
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
    if (now !== was && now > 0) toast(c.said ? `${c.said} ${roundTag(c)} in ${now}...` : `${now}...`);
    if (c.t <= 0) {
      c.phase = 'run'; c.elapsed = 0;
      if (c.ev.id === 'javelin') javelinHand.visible = true;   // one in hand to throw
      toast('GO!');
    }
    renderStandings(c);   // the board is up through the countdown, not only once play starts
    return;
  }
  if (c.phase !== 'run') return;
  // shared races, and the AI at golf, go by the clock: dt stops at 0.05, so on a slow device the AI would
  // fall behind where everybody else sees them
  const now = performance.now();
  if (c.sid && (c.ev.kind === 'race' || c.ev.kind === 'holes') && now - c.tickAt < 1000) dt = Math.max(dt, (now - c.tickAt) / 1000);
  c.tickAt = now;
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
  if (ev.id === 'golf') return golfOut(x, z) < reach + 1.5;   // the box round the links takes in a street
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
  if (ev.mode === 'swim') return 3.6;       // so that on Hard they push a good swimmer (see SWIM.top)
  return PLAYER.speed;
}
// Nobody in the pool is on the way back until they have made their turn at the wall
function swumTo(c, f, d) {
  if (c.ev.mode !== 'swim') return d;
  const [[ax, az], [bx, bz]] = c.path, wall = Math.hypot(bx - ax, bz - az);
  return f.turned ? Math.max(d, wall) : Math.min(d, wall - 1.01);     // (pathProgress looks at the way back from a metre off)
}
// An AI swimmer's step along the course. The turn takes them as long as it takes you.
function aiSwum(c, f, step, dt) {
  const [[ax, az], [bx, bz]] = c.path, wall = Math.hypot(bx - ax, bz - az);
  if (f.flip) {
    f.flip += dt / TURN.time;
    if (f.flip >= 1) { f.flip = 0; f.heading += Math.PI; }
    else if (f.flip < 0.7) step = 0;
  } else if (!f.turned && f.progress + step >= wall) {
    f.turned = true; f.flip = 0.001;
    return wall;
  }
  return f.progress + step;
}
function swimOn(f, x, z, dt) {
  f.av.group.position.set(x, 0, z);
  f.av.group.rotation.y = f.heading;
  f.walk += dt;
  swimPose(f.av, f.walk, POOL.surface, f.flip);
}
// The AI clear the hurdles just as you do. It is only for show: their pace stays the same.
function hopHurdle(f, ev) {
  for (const [at, high] of ev.hurdles) {
    const u = (f.progress - at) / 1.6;               // -1 at take-off, 0 over the bar, 1 on landing
    if (Math.abs(u) >= 1) continue;
    const up = 1 - u * u;
    f.av.group.position.y = (high + 0.15) * up;
    f.av.legs[0].rotation.x = -1.5 * up; f.av.legs[1].rotation.x = 1.1 * up;      // one leg ahead, one behind
    f.av.arms[0].rotation.x = 0.9 * up; f.av.arms[1].rotation.x = -1.2 * up;
    return;
  }
}
function updateRace(dt) {
  const c = COMP.on, ev = c.ev, path = c.path;
  const base = racerSpeed(ev) * (ev.mode === 'boat' && c.diff === 'hard' ? 1.06 : 1);   // Hard rowers leave little room for a crooked line
  for (const f of c.field) {
    if (f.done !== null) {
      if (ev.mode === 'swim' && f.isAI) swimOn(f, f.av.swim.x, f.av.swim.z, dt);   // home: treading water at the wall
      continue;
    }
    if (f.isMe) {
      f.progress = Math.max(f.progress, swumTo(c, f, pathProgress(path, pos.x, pos.z, f.progress)));
    } else if (f.rp) {
      if (f.gone) continue;
      // their own device calls the finish (see applyCompUp)
      if (f.rp.tgt && f.rp.tgt.tn) f.turned = true;
      f.progress = Math.min(c.dist - 0.1,
        Math.max(f.progress, swumTo(c, f, pathProgress(path, f.rp.cur.x, f.rp.cur.z, f.progress))));
      // (their boat is moved by mpUpdate, with everything else of theirs)
    } else {
      // AI runs the line at its own pace, with a little ebb and flow
      const wobble = 1 + Math.sin(c.elapsed * 1.3 + f.pace * 9) * 0.06;
      const step = base * f.racePace * wobble * dt;
      f.progress = ev.mode === 'swim' ? aiSwum(c, f, step, dt) : f.progress + step;
      const p = raceLine(ev, path, f.progress);
      let px = p.x + p.nx * f.lane, pz = p.z + p.nz * f.lane;
      [px, pz] = keepOnOval(ev, px, pz);
      if (f.flip) {                                                     // up to the wall and off it again
        const near = 0.5 * Math.sin(Math.PI * f.flip);
        px += Math.sin(f.heading) * near; pz += Math.cos(f.heading) * near;
      }
      const turn = f.flip ? 0 : turnBy(Math.atan2(p.dx, p.dz) - f.heading);
      const heading = f.heading += Math.max(-6 * dt, Math.min(6 * dt, turn));
      if (ev.mode === 'horse') placeHorse(f.mesh, px, 0, pz, heading);
      else if (f.mesh) {
        f.mesh.position.set(px, BOAT_Y, pz);
        f.mesh.rotation.y = heading + (f.yawOff || 0);
      } else if (ev.mode === 'swim') {
        swimOn(f, px, pz, dt);
      } else {
        f.av.group.position.set(px, 0, pz);
        f.av.group.rotation.y = heading;
        f.walk += dt * 9;
        const swing = Math.sin(f.walk) * 0.55;
        f.av.legs[0].rotation.x = swing; f.av.legs[1].rotation.x = -swing;
        f.av.arms[0].rotation.x = -swing * 0.8; f.av.arms[1].rotation.x = swing * 0.8;
        if (ev.hurdles) hopHurdle(f, ev);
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
          // nothing heard since: the host may have gone, and other finishes with it
          const quiet = HAND.on || HAND.settling || HAND.expect || (net.mode === 'client' && performance.now() - HAND.heard > 600);
          if (c.shared && quiet) toast(`Finished in ${at.toFixed(1)}s`);
          else toast(`Finished ${ordinal(ahead + 1)} in ${at.toFixed(1)}s`);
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

// ---- results, rounds and standings ----
// In a shared fixture the lead calls every round, so all the boards agree.
function finishSet() {
  const c = COMP.on;
  if (!isLead(c) || !sureOfHost(c)) return;      // (it is asked again every frame)
  let order = c.results.length ? c.results : rankByScore();
  if (c.ev.kind === 'race')
    order = rankRace(c);
  order = order.filter(f => !f.gone);
  // equal scores share a place, and a shared first place is a round to each of them
  const pl = [], level = (a, b) => !c.goals && (c.ev.kind === 'score' || c.ev.kind === 'holes') && (a.score || 0) === (b.score || 0);
  order.forEach((f, i) => pl.push(i && level(f, order[i - 1]) ? pl[i - 1] : i));
  const d = { t: 'compSet', s: c.setNo, order: order.map(f => c.field.indexOf(f)), pl,
              goals: c.goals ? [c.goals.us, c.goals.them] : null, w: { ...c.wins }, st: { ...c.standings } };
  scoreSet(c, d);                      // (applySet starts again from w and st, here as everywhere)
  d.in = inSeries(c);
  d.end = seriesDecided(c, c.setNo, d.in) ? 1 : 0;
  sesSend(c, d);
  applySet(d);
}
// Everyone who can still win the series: the two teams, or whoever has not left.
// In tennis that includes the ones sitting this set out.
function inSeries(c) {
  return c.ev.kind === 'goals' ? [0, 1] : c.field.map((f, i) => i).filter(i => !c.field[i].gone);
}
// Is there somebody whom nobody can catch in the rounds that are left? It is reckoned
// as the series is scored below: a rival wins every round still to come, shared ones
// included, while the leader comes last in all of theirs. If even that only makes them
// level on rounds, the places decide, except in football, where level is a draw.
function seriesDecided(c, done, ids) {
  if (done >= c.sets) return true;
  const won = k => c.wins[k] || 0, pts = k => c.standings[k] || 0;
  const tennis = c.ev.kind === 'rally', best = tennis ? 2 : ids.length;
  const toPlay = k => {
    if (!tennis) return c.sets - done;
    let n = 0;
    for (let s = done + 1; s <= c.sets; s++) if (tennisPair(c, s).includes(k)) n++;
    return n;
  };
  return ids.some(a => ids.every(b => {
    if (a === b) return true;
    const gap = won(a) - won(b) - toPlay(b);
    return gap > 0 || (gap === 0 && c.ev.kind !== 'goals' && pts(a) + toPlay(a) > pts(b) + toPlay(b) * best);
  }));
}
// Add one round to the running totals; gives back whoever won it
function scoreSet(c, d) {
  const teamGame = !!d.goals, drawn = teamGame && d.goals[0] === d.goals[1];
  const add = (k, n) => { c.standings[k] = (c.standings[k] || 0) + n; };
  const place = i => d.pl ? d.pl[i] : i;
  if (teamGame) {
    add(0, d.goals[0] > d.goals[1] ? 2 : drawn ? 1 : 0);
    add(1, d.goals[1] > d.goals[0] ? 2 : drawn ? 1 : 0);
    if (d.goals[1] > d.goals[0]) d.order = [1, 0]; else d.order = [0, 1];
  } else d.order.forEach((k, i) => add(k, d.order.length - place(i)));
  const top = drawn ? [] : teamGame ? [d.order[0]] : d.order.filter((k, i) => place(i) === 0);
  for (const k of top) c.wins[k] = (c.wins[k] || 0) + 1;
  return top;
}
function applySet(d) {
  const c = COMP.on;
  if (!c || c.phase === 'intro' || d.s < c.setNo || !d.order.length) return;
  c.setNo = d.s;                       // one went missing while the host was changing: catch up
  if (d.w) { c.wins = { ...d.w }; c.standings = { ...d.st }; }
  const teamGame = c.ev.kind === 'goals';
  if (d.goals && c.goals) {            // the last goal may not have got here yet
    if (d.goals[0] + d.goals[1] > c.goals.us + c.goals.them)
      toast(`⚽ GOAL for the ${TEAM_KIT[d.goals[0] > c.goals.us ? 0 : 1].name}! ${d.goals[0]} — ${d.goals[1]}`);
    [c.goals.us, c.goals.them] = d.goals;
  }
  const nameFor = k => teamGame ? 'the ' + TEAM_KIT[k].name : c.field[k].name;
  const me = c.field.find(f => f.isMe);
  const mine = teamGame ? me.team : c.field.indexOf(me);
  const drawn = teamGame && !d.cut && d.goals[0] === d.goals[1];
  const top = d.cut ? [] : scoreSet(c, d);     // cut: somebody left, and that settled it
  // football: the score, the winners' goals first, and whether it was the clock that ended it
  const hi = teamGame && !d.cut && Math.max(...d.goals), score = teamGame && !d.cut ? ` ${hi}–${Math.min(...d.goals)}` : '';
  const onTime = teamGame && !d.cut && hi < c.target ? ' on time' : '';
  c.said = `${roundTag(c).replace(/ of .*/, '')}: ` + (drawn ? `time is up, a${score} draw.`
    : `${joinNames(top.map(nameFor))} ${top.length > 1 ? 'share' : teamGame ? 'take' : 'takes'} it${score}${onTime}.`);
  if (d.end === undefined ? c.setNo >= c.sets : d.end) {
    // Most rounds won takes it. Level on those, the better places over all the
    // rounds decide; level on both, they share it. Football is left as a draw.
    const won = k => c.wins[k] || 0, pts = k => c.standings[k] || 0, series = c.sets > 1;
    const ids = d.in || d.order, most = Math.max(...ids.map(won)), level = ids.filter(k => won(k) === most);
    if (teamGame && level.length > 1) {
      lastBoard(c, ids, `series drawn, ${most}–${most}`);
      endCompetition(`${c.ev.name}: honours even — ${series ? 'the series ends in a draw' : `time is up, and it ends${score}`}${series && most ? `, ${roundCount(c, most)} each` : ''}.`);
      return;
    }
    const best = Math.max(...level.map(pts)), champs = level.filter(k => pts(k) === best);
    if (champs.includes(mine)) {
      recordFixtureWin(c.ev.id, c.diff);
      // The Hard win needs AI in the field
      if (typeof questSportResult === 'function' && c.field.some(f => f.isAI)) questSportResult(c.ev.id, 'winhard', c.diff);
    }
    const who = joinNames(champs.map(nameFor)), what = series ? 'series' : 'fixture';
    // the leader's rounds against the next best, and what there was no need to play
    const tally = `${most}–${Math.max(0, ...ids.filter(k => !champs.includes(k)).map(won))}`;
    const spare = [];
    for (let s = c.setNo + (d.cut ? 0 : 1); s <= c.sets; s++) spare.push(s);
    const rest = spare.length ? `${roundWord(c)}${spare.length > 1 ? 's' : ''} ${joinNames(spare)}` : '';
    const verb = champs.length > 1 ? 'share' : teamGame ? 'win' : 'wins';
    lastBoard(c, ids, `${who} ${verb}${champs.length > 1 ? ' it' : ' ' + tally}${rest && ` · ${rest} not needed`}`);
    const how = !series ? (score && `,${score}${onTime}`) : champs.length > 1 ? `, level on ${roundCount(c, most)} each`
      : level.length > 1 ? ` on better places — ${joinNames(level.map(nameFor))} won ${roundCount(c, most)} each`
      : ' ' + tally;
    endCompetition(`🏆 ${c.ev.name}: ${who} ${verb} the ${what}${how}!` +
      (rest && ` Nobody can catch up now, so ${rest} ${spare.length > 1 ? 'are' : 'is'} not needed.`));
    return;
  }
  c.setNo++;
  c.results = [];
  c.phase = 'count';
  c.t = 3.99;
  c.goAt = c.sid ? Date.now() + 3990 : null;   // by the clock, or a slow device would start late and see the others held on the line
  c.fb = null;                         // the last round's ball and score are done with
  for (const f of c.field) {
    f.done = null; f.progress = 0; f.score = undefined; f.attempt = 0; f.nextAt = undefined;
    f.holesDone = 0; f.roundOver = false; f.arm = 0;
    // fresh legs, or the same racer would win every round by the same distance
    if (f.isAI && c.ev.kind === 'race') f.racePace = racerSpread(f.no, f.rng) * diffOf(c).race;
  }
  if (c.ev.kind === 'race') placeOnStartLine();
  else if (c.ev.kind === 'score') lineUpField(c.ev);
  else if (c.ev.kind === 'goals') { c.goals = null; kickoff(); }
  else if (c.ev.kind === 'holes') { placeGolfers(); toFirstTee(); }
  else if (c.ev.kind === 'rally') placeTennis();
  if (c.ev.id === 'javelin') { clearJavelins(); gaugeReset(); }
  if (c.ev.id === 'longjump') { clearJump(); gaugeReset(); }
  if (c.ev.id === 'archery') clearAiArrows();
  toast(`${c.said} Now for ${roundTag(c).toLowerCase()}...`);
}
// The board as it stands at the very end: who won the series, and by how much. It stays
// up a while after the fixture has closed, and onlookers are sent it too.
const BOARD_STAYS = 9000;
let boardUntil = 0;
function lastBoard(c, ids, line) {
  if (c.sets > 1) {
    const won = k => c.wins[k] || 0, pts = k => c.standings[k] || 0;
    c.over = `Final: ${line}`;
    c.table = ids.slice().sort((a, b) => won(b) - won(a) || pts(b) - pts(a));
    renderStandings(c);
    boardUntil = performance.now() + BOARD_STAYS;
    setTimeout(() => { if (!COMP.on) renderStandings(null); }, BOARD_STAYS + 50);
  }
  if (net.mode && isLead(c)) showLast(c);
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
    // the arm goes back before a throw and comes over after it; an archer draws the string
    if (f.arm > 0) f.arm = Math.max(0, f.arm - dt);
    if (f.kit) kitPose(f, ev, c.elapsed);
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
const GOLF_TEE_OFFS = [[1.6, 1.2], [-1.6, 1.2], [1.6, -1.2], [-1.6, -1.2], [0, 2], [0, -2]];
const AI_MAX_STROKES = 8;          // pick it up after this, so nobody holds the round up

function placeGolfers() {
  const c = COMP.on;
  placeGolfBall(0);                // my card starts at the first tee, wherever the ball was
  golf.strokes = 0;
  c.golfT = 0; c.golfRush = false;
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
  f.ball.position.set(f.bx, golfBallY(f.bx, f.bz), f.bz);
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
    if (inGolfPond(f.bx, f.bz)) { [f.bx, f.bz] = f.from; f.bvx = f.bvz = 0; }   // the same rule as mine
    f.ball.position.set(f.bx, golfBallY(f.bx, f.bz), f.bz);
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
  f.from = [f.bx, f.bz];
  const dx = h.cup[0] - f.bx, dz = h.cup[1] - f.bz;
  const dist = Math.hypot(dx, dz) || 1;
  // Three kinds of shot, so a hole plays out the way the card says: an approach
  // up the fairway, a chip that leaves a short one, then the putt. Aiming
  // everything at the pin had them holing out in two every time.
  // On Hard they play like somebody who knows the course: about two shots a hole.
  const band = COMP.on.diff === 'hard' ?
               dist > 5 ? { lo: 0.74, sp: 0.28, sk: 0.18 } : dist > 1.5 ? { lo: 0.82, sp: 0.28, sk: 0.17 } : { lo: 0.95, sp: 0.20, sk: 0.11 }
             : dist > 5 ? { lo: 0.55, sp: 0.30, sk: 0.34 }      // approach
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
// The AI play in steps of one length, so that their cards come out the same on every
// device, however fast. Once every person has holed out they play on at ten times the
// pace: nobody wants to wait a minute and a half for the result.
const GOLF_STEP = 1 / 60, GOLF_RUSH = 10;
function updateHolesEvent(dt) {
  const c = COMP.on, ev = c.ev;
  const left = f => !f.gone && (f.holesDone || 0) < ev.holes;
  if (!c.golfRush && !c.field.some(f => !f.isAI && left(f)) && c.field.some(left)) {
    c.golfRush = true;
    toast('Your round is done. The others are playing out their last holes.');
  }
  c.golfT += dt * (c.golfRush ? GOLF_RUSH : 1);
  for (; c.golfT > GOLF_STEP / 2; c.golfT -= GOLF_STEP)
    for (const f of c.field) if (f.isAI && f.av) updateAIGolfer(f, ev, GOLF_STEP);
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
  if (!c && performance.now() < boardUntil) return;     // the final board of a series
  if (!c) { compEl.style.display = 'none'; matchEl.style.display = 'none'; return; }
  const ev = c.ev;
  // Football gets a scoreboard over the pitch instead of the corner table: in a
  // ten-a-side match the only numbers that matter are the two on the board.
  if (ev.kind === 'goals') {
    compEl.style.display = 'none';
    const g = c.goals || { us: 0, them: 0 };
    mbKitA.style.background = TEAM_KIT[0].shirt;
    mbKitB.style.background = TEAM_KIT[1].shirt;
    mbNameA.textContent = TEAM_KIT[0].name + roundStars(c, 0);
    mbNameB.textContent = roundStars(c, 1).trim() + (c.wins[1] && c.sets > 1 ? ' ' : '') + TEAM_KIT[1].name;
    mbScoreA.textContent = g.us;
    mbScoreB.textContent = g.them;
    const left = Math.max(0, footTime(c) - c.elapsed);
    const tag = roundTag(c);
    mbClock.textContent = c.over || (tag && tag + ' · ') + `first to ${c.target} · ` + (c.phase === 'count' ? 'kick-off'
      : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`);
    matchEl.style.display = 'flex';
    return;
  }
  matchEl.style.display = 'none';
  let rows;
  if (c.over) {                        // places in the series, not in its last round
    const won = k => c.wins[k] || 0, same = (a, b) => won(a) === won(b) && c.standings[a] === c.standings[b];
    compEl.innerHTML = `<h3>${ev.name}</h3><p class="sub">${esc(c.over)}</p>` + c.table.map((k, i) => {
      const f = c.field[k], n = c.table.findIndex(o => same(o, k)) + 1;
      return `<div class="row${f.isMe ? ' me' : ''}"><span>${n}. ${esc(f.name)}${roundStars(c, k)}</span><span>${won(k)} won</span></div>`;
    }).join('');
    compEl.style.display = 'block';
    return;
  }
  const tag = roundTag(c), sub = (tag && tag + ' · ') + diffOf(c).name;
  const name = (f, i) => `${i + 1}. ${esc(f.name)}${roundStars(c, c.field.indexOf(f))}`;
  if (ev.kind === 'rally') {
    const g = c.game;
    if (!g) return;
    const call = tennisCall(g.pts);
    // my own row on top when I am playing, the near side first when watching
    const rows2 = mySide() < 0 ? [1, 0] : [0, 1];
    compEl.innerHTML = `<h3>${ev.name}</h3>` +
      `<p class="sub">${sub} · ` +
      (c.sets > 1 ? `sets ${rows2.map(k => c.wins[g.pair[k]] || 0).join('–')} · ` : '') +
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
      return `<div class="row${f.isMe ? ' me' : ''}"><span>${name(f, i)}</span><span>${state}</span></div>`;
    });
  } else {
    // equal scores share a place here too, just as they do when the round is settled
    const list = rankByScore(), at = f => list.findIndex(o => (o.score || 0) === (f.score || 0));
    rows = list.map(f =>
      `<div class="row${f.isMe ? ' me' : ''}"><span>${name(f, at(f))}</span>` +
      `<span>${f.score === undefined ? '—' : f.score.toFixed(ev.unit === 'm' ? 2 : 0) + (ev.unit === 'pts' ? ' pts' : ev.unit === 'm' ? 'm' : '')}</span></div>`);
  }
  compEl.innerHTML = `<h3>${ev.name}</h3>` +
    `<p class="sub">${sub}` +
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
// the number of rounds is remembered too, one answer for every event
const ROUNDS_KEY = 'villagewalk_rounds';
try { fixSets = cleanSets(+localStorage.getItem(ROUNDS_KEY)); } catch (e) {}
// and so is how many goals a football match is to
const GOALS_KEY = 'villagewalk_goals';
let fixGoals = 5;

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
      h.className = 'venue' + (EVENTS.filter(e => e.venue === venue).length === 1 ? ' lone' : '');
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
  document.getElementById('fixBlurb').textContent = touchWords(eventBlurb(eventById(fixSel), fixGoals));
  fixEl.classList.toggle('football', eventById(fixSel).kind === 'goals');    // 'First to' is only for them
  for (const n of FOOT_GOALS) document.getElementById('fixGoal' + n).className = fixGoals === n ? 'on' : '';
  // green once you have won the event at that level, red until you have
  for (const k of DIFF_KEYS) {
    const db = document.getElementById('fixDiff' + k);
    const won = fixtureWon(fixSel, k);
    db.className = (won ? 'done' : 'todo') + (fixDiff[fixSel] === k ? ' on' : '');
    db.title = won ? 'Beaten at this level' : 'Not beaten at this level yet';
  }
  document.getElementById('fixSetWord').textContent = eventById(fixSel).kind === 'rally' ? 'Sets' : 'Rounds';
  for (const n of ROUND_CHOICES) document.getElementById('fixSet' + n).className = fixSets === n ? 'on' : '';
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
  else if (fixSolo) startCompetition(fixSel, fixSets, true, level, true, fixGoals);
  else reqCompetition(fixSel, fixSets, fixAI, level, fixGoals);
});
document.getElementById('fixCancel').addEventListener('click', closeFixtures);
document.getElementById('fixAI').addEventListener('click', () => { fixAI = !fixAI; renderFixtures(); });
document.getElementById('fixModeMulti').addEventListener('click', () => { fixSolo = false; renderFixtures(); });
document.getElementById('fixModeSolo').addEventListener('click', () => { fixSolo = true; renderFixtures(); });
for (const n of ROUND_CHOICES)
  document.getElementById('fixSet' + n).addEventListener('click', () => {
    fixSets = n;
    try { localStorage.setItem(ROUNDS_KEY, n); } catch (e) {}
    renderFixtures();
  });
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
  javMsgEl.textContent = padWords(angleStage ? 'E to set the angle'
                                             : `Angle ${GAUGE.angle.toFixed(0)}° · E to ${go}`);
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
  drawGaugeMarker(u, angleStage ? `${(dial.lo + u * (dial.hi - dial.lo)).toFixed(0)}°` : `${Math.round(u * 100)}%`);
}
// the marker, sweeping up and down the scale
function drawGaugeMarker(u, val) {
  const x0 = 34, w = 26, my = 14 + (javCanvas.height - 28) * (1 - u);
  javCtx.fillStyle = '#ffd435';
  javCtx.beginPath();
  javCtx.moveTo(x0 - 4, my); javCtx.lineTo(x0 - 20, my - 8); javCtx.lineTo(x0 - 20, my + 8);
  javCtx.closePath(); javCtx.fill();
  javCtx.fillRect(x0, my - 1.5, w, 3);
  javCtx.font = '11px Georgia, serif';
  javCtx.fillStyle = '#f0e2c0';
  javCtx.textAlign = 'left';
  javCtx.fillText(val, x0 + w + 6, my + 4);
}
function hideGauge() { javMeterEl.style.display = 'none'; }
// Golf: the whole scale is coloured. Green is the power that drops the ball in from
// where it lies, wherever on the scale that falls, fading through yellow to red both ways.
const GOLF_FADE = 9;          // metres from the edge of the green to full red
function drawGolfGauge(u, [lo, hi]) {
  javMeterEl.style.display = 'block';
  javTitleEl.textContent = 'Power';
  javMsgEl.textContent = padWords('E to hit the ball');
  const x0 = 34, w = 26, y0 = 14, h = javCanvas.height - 28;
  javCtx.clearRect(0, 0, javCanvas.width, javCanvas.height);
  for (let y = 0; y < h; y++) {
    const m = (1 - (y + 0.5) / h) * GOLF_REACH;      // how far this much power rolls the ball
    const off = Math.max(lo - m, m - hi);
    javCtx.fillStyle = off <= 0 ? '#2fb344' : `hsl(${Math.round(58 * (1 - Math.min(1, off / GOLF_FADE)))} 88% 50%)`;
    javCtx.fillRect(x0, y0 + y, w, 1);
  }
  javCtx.strokeStyle = 'rgba(255,230,160,0.6)';
  javCtx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  javCtx.fillStyle = '#1c140a';                      // the yellow marker would be lost on the yellow
  javCtx.fillRect(x0, y0 + h * (1 - u) - 3, w, 6);
  drawGaugeMarker(u, `${Math.round(u * 100)}%`);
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
// Five a side, with the places five-a-side has: a keeper, a man at the back, two
// out wide and one up front. The device that referees (the lead) plays the match
// out for everybody; the others draw what they are sent (see followMatch).
// Along the pitch is measured from the middle towards the goal a side attacks, so
// one set of numbers does for both: +25 is their goal line, -25 our own.
const FOOT_GOALS = [3, 5, 10];                       // 'first to' on the fixtures board
const FOOT_MINUTES = { 3: 5, 5: 8, 10: 12 };         // whoever leads by then has won
const cleanGoals = n => FOOT_GOALS.includes(n) ? n : 5;
function footTime(c) { return FOOT_MINUTES[c.target] * 60; }
// With no word of a target, an older version of the game is asking: that plays to ten
function askedGoals(o) { return o && o.goals === undefined ? 10 : cleanGoals(o && o.goals); }

const FOOT_MOUTH = 3.6, FOOT_DRAG = 5.5, FOOT_TOUCH = 1.0;
// Who the computer's players are, by how many of them a side has. Any humans are
// free to roam, so it is the front man's place that is given up first.
const FOOT_ROLES = [[], ['keeper'], ['keeper', 'back'], ['keeper', 'back', 'front'],
  ['keeper', 'back', 'left', 'right'], ['keeper', 'back', 'left', 'right', 'front']];
const FOOT_HOME = { keeper: [-23.8, 0], back: [-15, 0], left: [-10, -8.5], right: [-10, 8.5], front: [-8.2, 0] };
const FOOT_HUMAN_HOME = [[-8.2, 0], [-10.5, -4.5], [-10.5, 4.5], [-15, -5], [-15, 5]];
// What a level means on the pitch: seconds before they make up their mind and before
// they get a foot in, how wide they shoot and pass (radians) and from how far out,
// how closely they mark, how often the ball gets away from them, and the keeper's
// speed (m/s), reaction (s) and how often he lets one through his hands
const FOOT_LEVEL = {
  easy:   { think: 0.6,  tackle: 0.8,  win: 0.45, err: 0.2,  range: 11, mark: 0.2,  loose: 0.28, keep: 2.7, react: 0.42, spill: 0.22 },
  medium: { think: 0.32, tackle: 0.42, win: 0.6,  err: 0.11, range: 15, mark: 0.5,  loose: 0.1,  keep: 3.6, react: 0.29, spill: 0.1 },
  hard:   { think: 0.05, tackle: 0.09, win: 0.91, err: 0.042, range: 30, mark: 0.9, loose: 0.01, keep: 4.9, react: 0.18, spill: 0.05 },
};
try { fixGoals = cleanGoals(+localStorage.getItem(GOALS_KEY)); } catch (e) {}
for (const n of FOOT_GOALS)
  document.getElementById('fixGoal' + n).addEventListener('click', () => {
    fixGoals = n;
    try { localStorage.setItem(GOALS_KEY, n); } catch (e) {}
    renderFixtures();
  });
const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function kickoff() {
  const c = COMP.on;
  c.goals = { us: 0, them: 0 };
  const ai = [[], []], people = [0, 0];
  for (const f of c.field) if (f.isAI) ai[f.team].push(f);      // (the sides were settled in buildField)
  const human = ai.map((l, t) => c.field.some(f => !f.isAI && f.team === t));
  c.field.forEach(f => {
    if (!f.isAI) { f.home = FOOT_HUMAN_HOME[(people[f.team]++ + (ai[f.team].length === 3 ? 1 : 0)) % 5]; return; }   // three have a front man of their own
    const list = ai[f.team];
    f.role = FOOT_ROLES[Math.min(5, list.length)][list.indexOf(f)] || 'front';
    f.home = FOOT_HOME[f.role];
    // with people on one side only, their team-mates are steady players at any level:
    // it is the opposition that gets better or worse
    f.lv = human[f.team] && !human[1 - f.team] ? 'medium' : c.diff;
    f.run = 6.2 * f.pace / DIFFICULTY[c.diff].pace * DIFFICULTY[f.lv].pace;
  });
  c.m = null;
  formUp((c.setNo + 1) % 2);
  toast(`You are with the ${TEAM_KIT[c.field.find(f => f.isMe).team].name} — first to ${c.target} goals. ${TEAM_KIT[c.m.side].name} to kick off.`);
}
// Everyone back in their own half and the ball on the centre spot, for the start and
// after each goal. `side` has the kick-off.
function formUp(side) {
  const c = COMP.on;
  resetBall();
  c.m = { n: c.m ? c.m.n + 1 : 1, st: 'set', kind: 'kick-off', side, x: PITCH.x, z: PITCH.z, t: 0,
          team: side, by: null, to: null, at: -9, now: c.m ? c.m.now : 0, still: 0, hold: null, go: [null, null], think: [0, 0.05] };
  let taker = false;
  for (const f of c.field) {
    if (!f.home) continue;
    const s = f.team ? -1 : 1;
    let [u, w] = f.home;
    if (f.team === side && !taker && !f.gone && (!f.isAI || f.role === 'front') && f.home[0] === -8.2) { taker = true; u = -1.7; }
    if (f.isAI) {
      f.px = PITCH.x + u * s; f.pz = PITCH.z + w * s;
      f.vx = f.vz = 0; f.tx = f.px; f.tz = f.pz;
      f.cool = f.slow = f.tk = 0; f.job = 'hold'; f.rest = true; f.spotAt = 0; f.sx = undefined;
      f.head = s > 0 ? Math.PI / 2 : -Math.PI / 2;      // facing the goal they attack
      if (f.av) footPose(f, 0);
    } else if (f.isMe) {
      pos.set(PITCH.x + u * s, PLAYER.height, PITCH.z + w * s);
      vel.y = 0;
      yaw = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    }
    if (!f.isAI) f.px = undefined;
  }
}
// The ball is out: say whose it is
function footSay(kind, side) { toast(`${kind[0].toUpperCase()}${kind.slice(1)} to the ${TEAM_KIT[side].name}.`); }

// Stand, jog or run: legs and arms in time with the ground covered
function footPose(f, dt) {
  const v = Math.hypot(f.vx, f.vz), g = f.av.group, k = Math.min(1, v / 5);
  g.position.set(f.px, 0, f.pz);
  g.rotation.y = f.head;
  f.walk = (f.walk || 0) + v * 1.55 * dt;
  const swing = Math.sin(f.walk) * 0.75 * k * (f.av.stride || 1);
  const kick = f.kickT > 0 ? Math.sin((1 - f.kickT / 0.3) * Math.PI) * 1.1 : 0;
  if (f.kickT > 0) f.kickT -= dt;
  f.av.legs[0].rotation.x = kick ? -kick : swing;
  f.av.legs[1].rotation.x = kick ? kick * 0.3 : -swing;
  f.av.arms[0].rotation.x = -swing * 0.9 - (f.arms || 0);
  f.av.arms[1].rotation.x = swing * 0.9 - (f.arms || 0);
  if (f.arms) clearHead(f.av);
  fitSkirt(f.av);
}

// ---- where the ball will be ----
const footSpot = { x: 0, z: 0 };
function ballIn(t) {
  const v = Math.hypot(ball.vx, ball.vz);
  if (v < 0.05) { footSpot.x = ball.x; footSpot.z = ball.z; return footSpot; }
  const s = v > FOOT_DRAG * t ? v * t - FOOT_DRAG * t * t / 2 : v * v / (2 * FOOT_DRAG);
  footSpot.x = ball.x + ball.vx / v * s; footSpot.z = ball.z + ball.vz / v * s;
  return footSpot;
}
// How long somebody running at v needs to get to it. The spot is left in footSpot.
function footReach(f, v) {
  for (let t = 0; t < 2.6; t += 0.2) {
    const b = ballIn(t);
    if (Math.hypot(b.x - f.px, b.z - f.pz) - 0.6 <= v * t) return t;
  }
  const b = ballIn(2.6);
  return Math.max(2.6, Math.hypot(b.x - f.px, b.z - f.pz) / v);
}
function footNear(list, x, z, not) {
  let d = 99;
  for (const o of list) if (o !== not) d = Math.min(d, Math.hypot(o.px - x, o.pz - z));
  return d;
}
// How much room a ball along the ground from a to b has: the closest opponent to the
// line, less what they can cover while it is on its way. Below nought it is cut out.
function footLane(ax, az, bx, bz, foes) {
  const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
  let room = 6;
  for (const o of foes) {
    const along = ((o.px - ax) * dx + (o.pz - az) * dz) / l;
    if (along < 0 || along > l + 0.5) continue;
    room = Math.min(room, Math.abs((o.px - ax) * dz - (o.pz - az) * dx) / l - 0.8 - along * 0.1);
  }
  return room;
}

// ---- the match itself, on the lead's device ----
function footMatch(c, dt) {
  const m = c.m;
  m.now += dt;
  const men = [];
  for (const f of c.field) {
    if (f.gone) continue;
    if (!f.isAI) {                                     // a person: go by where they are
      const p = entrantAt(f), put = f.px === undefined || Math.hypot(p.x - f.px, p.z - f.pz) > 3, k = Math.min(1, dt * 7);
      f.vx = put ? 0 : f.vx + ((p.x - f.px) / Math.max(dt, 1e-3) - f.vx) * k;
      f.vz = put ? 0 : f.vz + ((p.z - f.pz) / Math.max(dt, 1e-3) - f.vz) * k;
      f.px = p.x; f.pz = p.z;
    } else if (f.vx === undefined || f.head === undefined) {   // I have only just taken over as referee
      f.vx = f.vz = 0; f.tx = f.px; f.tz = f.pz; f.cool = f.slow = f.tk = 0; f.head = f.av.group.rotation.y; f.job = 'hold'; f.spotAt = 0;
    }
    men.push(f);
  }
  const sides = [men.filter(f => !f.team), men.filter(f => f.team)];
  // twice ten times a second they look about them; the running in between is smooth
  for (const t of [0, 1]) if ((m.think[t] -= dt) <= 0) { m.think[t] = 0.1; footThink(c, t, sides[t], sides[1 - t]); }
  if (m.st === 'goal' || m.st === 'out') footDead(c, dt);
  else if (m.st === 'set') footSet(c, dt, sides);
  else footLive(c, dt, sides);
  if (COMP.on !== c || c.m !== m) return;
  for (const f of men) if (f.isAI && f.av) footRun(c, f, men, dt);
  ball.mesh.position.set(ball.x, ball.r, ball.z);
  ball.mesh.rotation.x += ball.vz * dt / ball.r;
  ball.mesh.rotation.z -= ball.vx * dt / ball.r;
}
function footRoll(dt) {
  const v = Math.hypot(ball.vx, ball.vz);
  if (v < 0.05) { ball.vx = ball.vz = 0; return; }
  const k = Math.max(0, 1 - FOOT_DRAG * dt / v);
  ball.vx *= k; ball.vz *= k;
  ball.x += ball.vx * dt; ball.z += ball.vz * dt;
}
// Somebody has sent it on its way
function footHit(c, f, vx, vz, to) {
  const m = c.m;
  ball.vx = vx; ball.vz = vz;
  m.by = f; m.team = f.team; m.at = m.now; m.to = to || null; m.still = 0;
  if (m.st === 'set') { m.st = 'play'; f.cool = Math.max(f.cool || 0, 0.9); }
}
// A person kicking, whether by running into it or by pressing E
function footKick(c, f, vx, vz) {
  const m = c.m;
  if (!f || f.gone || !m || m.st === 'goal' || m.st === 'out' || m.hold || c.phase !== 'run') return false;
  if (m.st === 'set' && (m.side !== f.team || m.t < 0.4)) return false;
  footHit(c, f, vx, vz);
  return true;
}
function footPeople(c, sides) {
  if (Math.hypot(ball.vx, ball.vz) >= 6) return;
  for (const l of sides) for (const f of l) {
    if (f.isAI) continue;
    const dx = ball.x - f.px, dz = ball.z - f.pz, d = Math.hypot(dx, dz) || 1;
    if (d < ball.r + PLAYER.radius + 0.1 && footKick(c, f, dx / d * 9, dz / d * 9)) return;
  }
}
function footLive(c, dt, sides) {
  const m = c.m;
  m.still += dt;
  if (m.hold) {                                        // in the keeper's hands
    const f = m.hold.f, s = f.team ? -1 : 1;
    ball.vx = ball.vz = 0;
    ball.x = f.px + s * 0.55; ball.z = f.pz;
    if ((m.hold.t -= dt) <= 0) { m.hold = null; f.arms = 0; footPass(c, f, sides[f.team], sides[1 - f.team], true); }
    return;
  }
  footRoll(dt);
  footPeople(c, sides);
  for (const l of sides) for (const f of l) if (f.isAI) footTouch(c, f, sides[f.team], sides[1 - f.team], dt);
  const x = ball.x - PITCH.x, z = ball.z - PITCH.z;
  if (Math.abs(x) > PITCH.hw) {
    const end = x > 0 ? 0 : 1;                         // the side attacking this end
    if (Math.abs(z) < FOOT_MOUTH) {
      if (end) c.goals.them++; else c.goals.us++;
      toast(`⚽ GOAL for the ${TEAM_KIT[end].name}! ${c.goals.us} — ${c.goals.them}`);
      m.st = 'goal'; m.side = 1 - end; m.t = 2.4;
      return;
    }
    const s = x > 0 ? 1 : -1, wide = z > 0 ? 1 : -1;
    if (m.team === end) footOut(m, 'goal kick', 1 - end, s * (PITCH.hw - 3.5), wide * 2.5);
    else footOut(m, 'corner', end, s * (PITCH.hw - 0.4), wide * (PITCH.hd - 0.4));
  } else if (Math.abs(z) > PITCH.hd)
    footOut(m, 'kick-in', 1 - m.team, clampTo(x, 1 - PITCH.hw, PITCH.hw - 1), Math.sign(z) * (PITCH.hd - 0.2));
}
function footOut(m, kind, side, x, z) {
  Object.assign(m, { st: 'out', kind, side, x: PITCH.x + x, z: PITCH.z + z, t: 0.8, to: null });
  footSay(kind, side);
}
// It is over the line: let it run on, into the net or up to the rope, then restart
function footDead(c, dt) {
  const m = c.m, goal = m.st === 'goal';
  footRoll(dt);
  if (goal) { ball.vx *= 0.9; ball.vz *= 0.9; ball.z = clampTo(ball.z, PITCH.z - 3.3, PITCH.z + 3.3); }
  ball.x = clampTo(ball.x, PITCH.x - PITCH.hw - (goal ? 1.4 : 1.5), PITCH.x + PITCH.hw + (goal ? 1.4 : 1.5));
  if (!goal) ball.z = clampTo(ball.z, PITCH.z - PITCH.hd - 1.2, PITCH.z + PITCH.hd + 1.2);
  if ((m.t -= dt) > 0) return;
  if (goal) { formUp(m.side); return; }
  m.st = 'set'; m.t = 0; m.team = m.side; m.go = [null, null];
  ball.x = m.x; ball.z = m.z; ball.vx = ball.vz = 0;
}
// A dead ball waits for one of the side it belongs to. A person near it gets the first
// go; after nine seconds with nobody willing, play simply goes on.
function footSet(c, dt, sides) {
  const m = c.m, mates = sides[m.side], foes = sides[1 - m.side];
  m.x = clampTo(m.x, PITCH.x - PITCH.hw + 0.2, PITCH.x + PITCH.hw - 0.2); m.z = clampTo(m.z, PITCH.z - PITCH.hd + 0.2, PITCH.z + PITCH.hd - 0.2);
  ball.x = m.x; ball.z = m.z; ball.vx = ball.vz = 0;
  m.t += dt;
  footPeople(c, sides);
  if (m.st !== 'set') return;
  const f = m.go[m.side];
  if (f && f.isAI && m.t > 1.2 && Math.hypot(f.px - ball.x, f.pz - ball.z) < 1.1) { footPass(c, f, mates, foes, true); return; }
  if (m.t > 9) { m.st = 'play'; m.still = 9; }
}

// ---- ten times a second: who does what ----
function footThink(c, team, mates, foes) {
  const m = c.m, s = team ? -1 : 1, ours = m.team === team, dead = m.st !== 'play';
  const bu = (ball.x - PITCH.x) * s, bw = (ball.z - PITCH.z) * s;
  const out = mates.filter(f => f.isAI && f.role !== 'keeper'), keeper = mates.find(f => f.role === 'keeper');
  const put = (f, u, w) => {
    f.tx = PITCH.x + clampTo(u, -23.5, 23.5) * s; f.tz = PITCH.z + clampTo(w, -14.6, 14.6) * s;
  };
  // --- who goes for the ball: whoever is there first, and they stick at it ---
  const was = m.go[team];
  let go = null, best = 1e9;
  if (m.st === 'set') {
    if (m.side === team) {
      const list = m.kind === 'goal kick' && keeper ? [keeper] : out.length ? out : keeper ? [keeper] : [];
      for (const f of list) { const d = Math.hypot(f.px - ball.x, f.pz - ball.z) - (f === was ? 2 : 0); if (d < best) { best = d; go = f; } }
      const person = mates.some(f => !f.isAI && (m.kind === 'kick-off' ? !out.some(o => o.role === 'front') : Math.hypot(f.px - ball.x, f.pz - ball.z) < best + 1));
      if (person && m.kind !== 'goal kick' && m.t < 4.5) go = null;
    }
  } else if (m.st === 'play' && !m.hold) {
    let theirs = false;                                // a person on our side has it, or is off to get it
    for (const f of out) {
      const t = footReach(f, f.run) - (f === was ? 0.35 : 0) - (f === m.to ? 0.8 : 0);
      if (t < best) { best = t; go = f; }
    }
    for (const f of mates) {
      if (f.isAI) continue;
      const dx = ball.x - f.px, dz = ball.z - f.pz, d = Math.hypot(dx, dz) || 1, to = (f.vx * dx + f.vz * dz) / d;
      if (m.still < 2.2 && (d < 2.6 || (m.by === f && d < 7) || (m.to === f && d < 12) || (to > 2.5 && footReach(f, 7) < best + 0.3))) theirs = true;
    }
    if (theirs) go = null;
    // the keeper comes out only for what he is sure to reach first
    if (keeper && bu < -15 && Math.abs(bw) < 8 && Math.hypot(ball.vx, ball.vz) < 7) {
      const t = footReach(keeper, 5), d = Math.min(...foes.map(o => footReach(o, 6.5)));
      if (t < d - 0.25 && t < best + 0.2 && !theirs) go = keeper;
    }
  }
  m.go[team] = go;
  // --- the second man stands off, between the ball and our goal ---
  let cover = null;
  if (!ours && !dead) {
    let d = 1e9;
    for (const f of out) {
      if (f === go) continue;
      const k = Math.hypot(f.px - PITCH.x - (bu - 4.5) * s, f.pz - PITCH.z - bw * 0.65 * s) + (f.role === 'front' ? 6 : 0) - (f.job === 'cover' ? 2 : 0);
      if (k < d) { d = k; cover = f; }
    }
  }
  // --- everybody else keeps the shape, which moves up, back and across with the ball ---
  const marked = new Set(), push = ours ? 3.5 : -3;
  for (const f of out) {
    f.job = f === go ? 'go' : f === cover ? 'cover' : 'hold';
    if (m.st === 'goal' || (m.st === 'set' && m.kind === 'kick-off')) { if (f !== go) put(f, ...f.home); continue; }
    if (f === go) continue;
    if (f === cover) { put(f, bu - 4.5, bw * 0.65); continue; }
    let u, w;
    if (f.role === 'back') { u = clampTo(bu * 0.55 - 10 + push, -20, 5); w = bw * 0.35; }
    else if (f.role === 'front') { u = clampTo(bu * 0.55 + 7 + push, -7, 19); w = ours ? -bw * 0.45 : bw * 0.3; }
    else {
      const side = f.role === 'left' ? -1 : 1, far = bw * side < 0;
      u = clampTo(bu * 0.65 + (ours ? (far ? 8.5 : 3.5) : far ? -6 : -3), -17, 18);   // never all in a row
      w = side * (ours ? 10.5 : 7) + bw * (ours ? 0.12 : 0.35);
    }
    const lv = FOOT_LEVEL[f.lv];
    if (ours) {                                        // find some room, and a line to the man on the ball
      if (m.now > f.spotAt || f.sx === undefined) {
        f.spotAt = m.now + 0.7 + compRand() * 0.6;
        let top = -1e9;
        for (const [a, b] of FOOT_LOOK) {
          const x = PITCH.x + clampTo(u + a, -21, 21) * s, z = PITCH.z + clampTo(w + b, -13.8, 13.8) * s;
          const v = Math.min(6, footNear(foes, x, z)) * 0.6 + clampTo(footLane(ball.x, ball.z, x, z, foes), -1, 2) * 1.1 +
                    Math.min(7, footNear(mates, x, z, f)) * 0.45 - Math.hypot(a, b) * 0.22 + (Math.hypot(a - f.sx, b - f.sz) < 0.1 ? 0.9 : 0);
          if (v > top) { top = v; f.nx = a; f.nz = b; }
        }
        f.sx = f.nx; f.sz = f.nz;
      }
      u += f.sx; w += f.sz;
    } else {                                           // pick somebody up, goal side of them
      f.sx = undefined;
      const x = PITCH.x + u * s, z = PITCH.z + w * s;
      let who = null, d = 11;
      for (const o of foes) {
        if (o === m.by || o.role === 'keeper' || marked.has(o)) continue;
        const k = Math.hypot(o.px - x, o.pz - z) - (o === f.man ? 1.5 : 0);
        if (k < d) { d = k; who = o; }
      }
      f.man = who;
      if (who) {
        marked.add(who);
        const ou = (who.px - PITCH.x) * s, ow = (who.pz - PITCH.z) * s;
        u += (ou - 2 - u) * lv.mark; w += (ow * 0.88 - w) * lv.mark;
      }
    }
    if (m.st === 'set' && m.side !== team) {           // give them room at a dead ball
      const d = Math.hypot(u - bu, w - bw);
      if (d < 5) { const k = 5 / Math.max(d, 0.1); u = bu + (u - bu) * k - (d < 0.1 ? 5 : 0); w = bw + (w - bw) * k; }
    }
    put(f, u, w);
  }
  if (keeper) keeper.job = go === keeper ? 'go' : 'keep';
}
const FOOT_LOOK = [[0, 0], [4, 0], [-4, 0], [0, 3.5], [0, -3.5], [3.5, 3], [3.5, -3], [7, 0]];

// The keeper stays on his line, square to the ball, and gets across to a shot
function footKeep(c, f, dt) {
  const m = c.m, s = f.team ? -1 : 1, lv = FOOT_LEVEL[f.lv];
  const bu = (ball.x - PITCH.x) * s + 25, bw = (ball.z - PITCH.z) * s, vu = ball.vx * s, vw = ball.vz * s;   // from his own line
  let u = -24.2 + clampTo((14 - bu) * 0.12, 0, 1.4), w = clampTo(bw * 1.8 / Math.max(3, bu * 0.45), -2.7, 2.7);
  const shot = vu < -5 && m.st === 'play' && m.team !== f.team;
  f.seen = shot ? (f.seen || 0) + dt : 0;
  if (shot && f.seen > lv.react) {
    const t = Math.max(0, bu - 0.8) / -vu, at = bw + vw * t;
    if (Math.abs(at) < FOOT_MOUTH + 1) { u = -24.4; w = clampTo(at, -3.4, 3.4); }
  }
  f.tx = PITCH.x + u * s; f.tz = PITCH.z + w * s;
  f.arms = m.hold && m.hold.f === f ? 1.1 : shot ? 0.9 : 0;
}

// ---- feet on the ball ----
function footTouch(c, f, mates, foes, dt) {
  const m = c.m, lv = FOOT_LEVEL[f.lv];
  f.cool = Math.max(0, f.cool - dt);
  f.slow = Math.max(0, f.slow - dt);
  if (m.st !== 'play' || m.hold) return;
  const d = Math.hypot(ball.x - f.px, ball.z - f.pz), v = Math.hypot(ball.vx, ball.vz);
  if (f.role === 'keeper') {
    if (d > 1.15 || f.cool > 0) return;
    if (m.team !== f.team && v > 7 && compRand() < lv.spill) { f.cool = 0.6; return; }
    m.hold = { f, t: 1.1 };                            // and he has it
    m.by = f; m.team = f.team; m.at = m.now; m.to = null; m.still = 0;
    return;
  }
  if (d > FOOT_TOUCH || f.cool > 0) { if (d > 1.7) f.tk = 0; return; }
  const rival = m.by && m.by !== f && m.by.team !== f.team && Math.hypot(ball.x - m.by.px, ball.z - m.by.pz) < 1.9;
  if (m.by && m.by !== f && m.by.team === f.team && !m.by.isAI && m.now - m.at < 0.6) return;   // not off a team-mate's toes
  if (rival) {                                         // somebody has it: a foot in, sooner or later
    if ((f.tk += dt) < lv.tackle) return;
    f.tk = 0;
    if (compRand() > lv.win) { f.cool = 0.8; f.slow = 0.6; return; }
    m.by.cool = Math.max(m.by.cool || 0, 0.7); m.by.slow = 0.5;
  } else if (v > 11 && m.to !== f && compRand() < 0.5) { f.cool = 0.25; return; }   // too hot to stop
  if (m.by !== f || m.now - m.at > 1.5) f.got = m.now;
  const s = f.team ? -1 : 1, gx = PITCH.x + PITCH.hw * s, near = footNear(foes, f.px, f.pz), held = m.now - f.got;
  if (m.by !== f && compRand() < lv.loose) {           // it gets away from him
    const a = Math.atan2(gx - ball.x, PITCH.z - ball.z) + (compRand() - 0.5) * 2.4;
    f.cool = 0.5; footHit(c, f, Math.sin(a) * 6.5, Math.cos(a) * 6.5); return;
  }
  if (held >= lv.think || (near < 1.8 && held >= lv.think * 0.4)) {
    if (footShoot(c, f, mates, foes, near)) return;
    if (held > 0.25 && footPass(c, f, mates, foes, false, near, held)) return;
  }
  // carry it: the open way forward, in short touches
  const on = Math.atan2(gx - ball.x, (PITCH.z - ball.z) * 0.9);
  let turn = 0, top = -1e9;
  for (const a of [0, 0.5, -0.5, 1, -1, 1.7, -1.7]) {
    const x = ball.x + Math.sin(on + a) * 3.2, z = ball.z + Math.cos(on + a) * 3.2;
    let k = Math.cos(a) * 1.5 + Math.min(4.5, footNear(foes, x, z)) * 0.75;
    if (Math.abs(z - PITCH.z) > PITCH.hd - 1.2 || Math.abs(x - PITCH.x) > PITCH.hw - 1) k -= 4;
    if (Math.abs(turnBy(on + a - f.head)) > 2) k -= 0.8;
    if (k > top) { top = k; turn = a; }
  }
  const go = f.run * 0.84 + (near > 4 ? 2 : 1.1);
  f.cool = 0.24;
  footHit(c, f, Math.sin(on + turn) * go, Math.cos(on + turn) * go);
}
function footShoot(c, f, mates, foes, near) {
  const s = f.team ? -1 : 1, lv = FOOT_LEVEL[f.lv], gx = PITCH.x + PITCH.hw * s;
  const u = (gx - ball.x) * s, w = Math.abs(ball.z - PITCH.z), d = Math.hypot(u, Math.max(0, w - 2));
  if (d > lv.range || u < 0.3 || w > u * 1.7 + 2.5) return false;
  const keeper = foes.find(o => o.role === 'keeper'), others = foes.filter(o => o !== keeper);
  let aim = 0, top = -1e9;
  for (const z of [-2.6, 0, 2.6]) {                    // the open side of the keeper, past the rest
    const room = Math.min(1.2, footLane(ball.x, ball.z, gx, PITCH.z + z, others));
    const k = room * 2 + (keeper ? Math.min(3.5, Math.abs(keeper.pz - PITCH.z - z)) : 2);
    if (k > top) { top = k; aim = z; }
  }
  if (top < 1.6 && d > 6) return false;                // nothing on
  if (d > 9 && near > 3 && compRand() < 0.55) return false;   // room to get closer first
  const a = Math.atan2(gx - ball.x, PITCH.z + aim - ball.z) + (compRand() + compRand() - 1) * lv.err * 1.5;
  const power = 14 + compRand() * 3 + d * 0.15;
  f.cool = 0.9; f.kickT = 0.3;
  footHit(c, f, Math.sin(a) * power, Math.cos(a) * power);
  return true;
}
// To the best placed of the others. must: it has to go somewhere (a keeper, a restart)
function footPass(c, f, mates, foes, must, near = 9, held = 9) {
  const s = f.team ? -1 : 1, lv = FOOT_LEVEL[f.lv];
  let who = null, top = -1e9;
  for (const o of mates) {
    if (o === f || (o.role === 'keeper' && !(near < 2 && (f.px - PITCH.x) * s < -8))) continue;
    const x = o.px + o.vx * 0.45, z = o.pz + o.vz * 0.45, d = Math.hypot(x - ball.x, z - ball.z);
    if (d < 3.5 || d > (must ? 30 : 21)) continue;
    const lane = footLane(ball.x, ball.z, x, z, foes);
    if (lane < (f.lv === 'easy' ? -0.7 : 0) && !must) continue;
    const k = clampTo(lane, -2, 2) * 0.7 + Math.min(6, footNear(foes, x, z)) * 0.3 + clampTo((x - f.px) * s, -8, 12) * 0.13 -
              (d > 15 ? 0.4 : 0) + (o.isAI ? 0 : 0.7);
    if (k > top) { top = k; who = o; f.ax = x; f.az = z; }
  }
  // happy on the ball with room in front, keener to be rid of it the closer they get
  if (!must && (!who || top < (near < 2.2 ? 1 : 2.7) - Math.min(1.2, held * 0.45))) return false;
  if (!who) {                                          // nobody: up the wing with it
    f.ax = PITCH.x + 6 * s; f.az = PITCH.z + (f.pz > PITCH.z ? 9 : -9);
    if (Math.hypot(f.ax - ball.x, f.az - ball.z) < 4) f.ax += 9 * s;
  }
  const d = Math.hypot(f.ax - ball.x, f.az - ball.z);
  const a = Math.atan2(f.ax - ball.x, f.az - ball.z) + (compRand() + compRand() - 1) * lv.err * 0.75;
  const v = Math.min(18, Math.sqrt(22 + 2 * FOOT_DRAG * d));
  f.cool = 0.8; f.kickT = 0.3;
  footHit(c, f, Math.sin(a) * v, Math.cos(a) * v, who);
  return true;
}

// ---- running: up to speed and round corners like somebody with a body to move ----
function footRun(c, f, men, dt) {
  const m = c.m, chase = f.job === 'go' && m.st !== 'goal';
  let top = f.run * (chase ? 1 : 0.86);
  if (f.role === 'keeper' && !chase) { footKeep(c, f, dt); top = f.seen > 0 ? FOOT_LEVEL[f.lv].keep : 3.2; }
  if (chase) {
    if (m.st === 'play' && m.by === f) { top *= 0.88; ballIn(0.15); } else footReach(f, f.run);
    f.tx = clampTo(footSpot.x, PITCH.x - PITCH.hw - 0.5, PITCH.x + PITCH.hw + 0.5);
    f.tz = clampTo(footSpot.z, PITCH.z - PITCH.hd - 0.5, PITCH.z + PITCH.hd + 0.5);
    if (m.st === 'set') { f.tx -= Math.sign(ball.x - PITCH.x || (f.team ? -1 : 1)) * -0.55; if (m.kind === 'kick-in') f.tz = ball.z + Math.sign(ball.z - PITCH.z) * 0.6; }
  }
  if (m.hold && m.hold.f === f) { f.tx = f.px; f.tz = f.pz; }
  const dx = f.tx - f.px, dz = f.tz - f.pz, d = Math.hypot(dx, dz);
  // once there they stay put until it is worth moving again: no shuffling on the spot
  f.rest = f.role === 'keeper' ? d < 0.12 : chase ? d < 0.15 : d < (f.rest ? 1.4 : 0.4);
  if (f.slow > 0) top *= 0.4;
  const want = f.rest ? 0 : chase && m.st === 'play' ? top : Math.min(top, d * 2.2 + 0.3);
  let wx = d > 0.01 ? dx / d * want : 0, wz = d > 0.01 ? dz / d * want : 0;
  // room for each other
  for (const o of men) {
    if (o === f) continue;
    const ox = f.px - o.px, oz = f.pz - o.pz, g = Math.hypot(ox, oz) || 0.01;
    const r = chase ? (o.team === f.team ? 1.8 : 0.95) : o.team === f.team ? 2.8 : 1.5;
    if (g < r) { const k = (1 - g / r) * (chase ? 3 : 5); wx += ox / g * k; wz += oz / g * k; }
    if (g < 0.75) { const k = (0.75 - g) * Math.min(1, dt * 12); f.px += ox / g * k; f.pz += oz / g * k; }
  }
  const ax = wx - f.vx, az = wz - f.vz, a = Math.hypot(ax, az), can = (f.role === 'keeper' ? 26 : 13) * dt;
  const k = a > can ? can / a : 1;
  f.vx += ax * k; f.vz += az * k;
  f.px = clampTo(f.px + f.vx * dt, PITCH.x - PITCH.hw - 1, PITCH.x + PITCH.hw + 1);
  f.pz = clampTo(f.pz + f.vz * dt, PITCH.z - PITCH.hd - 1, PITCH.z + PITCH.hd + 1);
  // facing where they run; watching the ball when they stand, and the keeper always
  const run = Math.hypot(f.vx, f.vz) > 1.3 && f.role !== 'keeper';
  const face = run ? Math.atan2(f.vx, f.vz) : Math.atan2(ball.x - f.px, ball.z - f.pz);
  f.head += clampTo(turnBy(face - f.head), -7 * dt, 7 * dt);
  footPose(f, dt);
}

function updateGoals(dt) {
  const c = COMP.on;
  if (!c.goals) kickoff();
  // Only the lead (or a solo game) actually plays this match out
  // — a real client's copy of the ball and the AI would otherwise run its own
  // physics on its own timing and its own dice, and every device would end up
  // with a different score. A client instead just glides its own ball and
  // forwards toward whatever the host broadcasts (see followMatch).
  if (!isLead(c)) { followMatch(c, dt); return; }
  if (!c.goals.full) footMatch(c, dt);         // no more goals once it is over
  const reached = c.goals.us >= c.target || c.goals.them >= c.target;
  if (reached || c.elapsed >= footTime(c)) {
    const mates = c.field.filter(f => f.team === 0);
    const opp = c.field.filter(f => f.team === 1);
    mates.forEach(f => f.score = c.goals.us);
    opp.forEach(f => f.score = c.goals.them);
    c.goals.full = true;
    c.results = c.goals.us >= c.goals.them ? [...mates, ...opp] : [...opp, ...mates];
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
function tennisPair(c, setNo = c.setNo) {
  const h = c.field.map((f, i) => i).filter(i => !c.field[i].gone);
  const a = (2 * (setNo - 1)) % h.length;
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
// Is this ball on its way to a person from an AI on Hard? Those come over quicker.
function hardShot(c, to) {
  const [a, b] = [c.field[c.game.pair[1 - to]], c.field[c.game.pair[to]]];
  return c.diff === 'hard' && !!a && !!b && !!a.isAI && !b.isAI;
}
const TENNIS_SHORT = 3.4;
// Send the ball to one of the pair (0 near, 1 far), from wherever it was struck.
function startRally(to, from) {
  const c = COMP.on, side = to ? -1 : 1;
  const [x, z] = from || [entrantAt(c.field[c.game.pair[1 - to]]).x, TCOURT.z - 10 * side];
  let tx = TCOURT.x + (compRand() - 0.5) * 8, deep = 8;
  if (from && hardShot(c, to)) {                 // on Hard they play it away from you, long or short
    const at = entrantAt(c.field[c.game.pair[to]]).x - TCOURT.x, away = Math.abs(at) < 1 ? (compRand() < 0.5 ? -1 : 1) : -Math.sign(at);
    const corner = compRand() < 0.1;             // now and then a quick one, short into the corner
    tx = TCOURT.x + (compRand() < 0.6 ? away : -away) * (corner ? 5.2 : 1.6 + compRand() * 2.6);
    deep = corner ? TENNIS_SHORT : 5.5 + compRand() * 5;
  }
  playShot([x, z, tx, TCOURT.z + deep * side, to]);
}
function playShot(shot) {
  const c = COMP.on;
  setRally(shot);
  sesSend(c, { t: 'tn', s: c.setNo, r: shot, pts: c.game.pts, games: c.game.games });
}
// If the host goes, the other player neither sees this shot nor is seen to run for it.
// So just before it lands the referee makes sure that the host is there; if not, the
// ball waits for the new one, and the same shot is played again for both of them.
function shotSeen(c, r) {
  if (r.seen || r.t < r.flight - 0.35) return true;
  if (HAND.on || HAND.settling || HAND.expect) r.again = true;
  if (!sureOfHost(c)) return false;
  if (r.again) playShot([r.x, r.z, r.tx, r.tz, r.to]);
  else r.seen = true;
  return !r.again;
}
function tennisBallMesh() {
  return newLook(new THREE.Group().add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshLambertMaterial({ color: 0xdcf24a }))), 'tennisball', [], { far: 60 });
}
function setRally([x, z, tx, tz, to]) {
  const c = COMP.on;
  // worked out from where it lands, so that it takes as long on every device
  const flight = !hardShot(c, to) ? 1.1 : Math.abs(tz - TCOURT.z) < TENNIS_SHORT + 0.1 ? 0.72 : 0.9;
  c.rally = { x, z, tx, tz, to, t: 0, flight, swung: false };
  if (!c.ballMesh) {
    c.ballMesh = tennisBallMesh();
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
  if (c.game.over) { if (referee) finishSet(); return; }
  if (referee) {
    const quit = pair.findIndex(f => f.gone);
    if (quit >= 0) { c.game.games[1 - quit] = 4; endTennisSet(); return; }
    if (!c.rally) startRally(0);
  }
  updateOpponent(c, dt);
  const r = c.rally;
  if (!r) return;
  r.t += dt;
  const seen = !referee || shotSeen(c, r);
  if (c.rally !== r) return;                       // played again
  const k = Math.min(1, r.t / r.flight);
  const x = r.x + (r.tx - r.x) * k, z = r.z + (r.tz - r.z) * k;
  c.ballMesh.position.set(x, 0.3 + Math.sin(k * Math.PI) * 1.9, z);
  if (k < 1 || !seen) return;
  // the ball has landed on someone's side: were they there to send it back?
  const f = pair[r.to], at = entrantAt(f);
  const reach = Math.hypot(at.x - r.tx, at.z - r.tz);
  if (f.isMe && reach < 3.2 && !r.swung) { r.swung = true; swingRacket(); toast('Returned!'); }
  if (!referee) return;
  let back;
  if (f.isAI) {
    // they have to have got there, and even then the odd one gets away
    // (on Hard they go for more, so a few more of theirs go out)
    back = reach < 3.4 && compRand() < 0.52 + compSkill() * 0.33 + f.pace * 0.06 - (c.diff === 'hard' ? 0.04 : 0);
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
  g.over = true;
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
