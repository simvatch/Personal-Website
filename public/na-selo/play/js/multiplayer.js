// multiplayer.js — PeerJS multiplayer, team quests, minigames, wardrobe
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ==================== Local multiplayer (PeerJS, host + join code) ====================
const net = { mode: null, peer: null, conns: [], host: null, code: null };
const remotePlayers = new Map(); // id -> remote player record
let uiOpen = false;

// ---- appearance (persisted) ----
const AP_KEY = 'villagewalk_ap';
let myAp = { name: 'Player' + Math.floor(10 + Math.random() * 90),
             skin: '#e8b890', hair: '#3a2a18', eye: '#2a4a8a', shirt: '#4878c8', pants: '#4a4a5c',
             style: 'short',
             // your golf ball, picked once and kept — see claimBallColour for how
             // a clash with someone already in the lobby is settled
             ball: GOLF_BALL_COLOURS[Math.floor(Math.random() * GOLF_BALL_COLOURS.length)] };
try { Object.assign(myAp, JSON.parse(localStorage.getItem(AP_KEY) || '{}')); } catch (e) {}
if (typeof myAp.ball !== 'number') myAp.ball = GOLF_BALL_COLOURS[0];
setMyGolfColour(myAp.ball);
// Two players on the same green with the same ball cannot tell them apart, so
// one of them moves to the first free one. Only ever the one with the higher id:
// if both moved they would land on the same colour again and swap for ever.
function claimBallColour() {
  const others = [...remotePlayers.values()].filter(rp => rp.ap);
  if (!others.some(rp => rp.ap.ball === myAp.ball && String(rp.ap.uid) < myAp.uid)) return;
  const taken = new Set(others.map(rp => rp.ap.ball));
  const free = GOLF_BALL_COLOURS.find(c => !taken.has(c));
  if (free === undefined) return;    // more players than colours: share
  myAp.ball = free;
  setMyGolfColour(myAp.ball);
  saveAp();
  netSend({ t: 'ap', ap: myAp });
}
function saveAp() { localStorage.setItem(AP_KEY, JSON.stringify(myAp)); }

// ---- who you are, between sessions ----
// PeerJS hands out a fresh peer id every time you connect, so team-quest history
// is keyed on this instead: a random id kept in this browser and carried in your
// appearance, which every player already receives.
if (!myAp.uid) {
  myAp.uid = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  saveAp();
}

// ---- team-quest history: how many each person has finished ----
// Older saves hold one tally per person played with; the furthest of them counts.
const TEAM_KEY = 'villagewalk_team';
let myPairs = {};
try { myPairs = JSON.parse(localStorage.getItem(TEAM_KEY) || '{}') || {}; } catch (e) {}

function uidOf(rp) { return rp && rp.ap && rp.ap.uid; }
// everyone in the lobby, as { uid, pairs } — the host is the only one who holds
// the others' tallies, so only the host computes the group's starting quest
function lobbyRecords() {
  return [{ uid: myAp.uid, pairs: myPairs },
          ...[...remotePlayers.values()].map(rp => ({ uid: uidOf(rp), pairs: rp.pairs || {} }))]
         .filter(r => r.uid);
}
function teamDone(pairs) { return Math.max(0, ...Object.values(pairs)); }
// The team starts wherever the person furthest back has got to
function groupStartIdx() {
  const recs = lobbyRecords();
  if (recs.length < 2) return mpQ.idx;
  return Math.min(mpQuests.length, ...recs.map(r => teamDone(r.pairs)));
}
// Quest number n counts for everyone it was next for: someone who dropped in
// halfway through a later one still has the ones in between to play
function recordTeamProgress(n) {
  if (teamDone(myPairs) === n - 1) {
    myPairs[myAp.uid] = n;
    localStorage.setItem(TEAM_KEY, JSON.stringify(myPairs));
  }
  for (const rp of remotePlayers.values()) {
    const u = uidOf(rp);
    if (u && teamDone(rp.pairs || {}) === n - 1) rp.pairs = { ...rp.pairs, [u]: n };
  }
}

// ---- shared cars: claiming, releasing, painting (host is the referee) ----
// Every car's spawn spot doubles as a parking slot (its own bay, in whichever
// car park or garage it started in). On reload we no longer trust the saved
// x/z literally — a car left in the middle of the road would just sit there
// as a jam — instead each car is dropped into the nearest free slot to where
// it was left. Slots are claimed nearest-first and removed from the pool, so
// two cars never land on the same bay; if the closest car park is full, the
// nearest still-open slot is naturally in a different one.
const PARKING_SLOTS = worldCars.map(c => ({ x: c.x, z: c.z, yaw: c.yaw }));
// Matches the globally closest (car, slot) pair first, then the next closest
// among what's left, and so on — not car-array order. Order-based matching
// would let an earlier car claim a slot a later car was actually nearer to
// (e.g. a van left far away "winning" the garage over a pickup parked right
// outside it, just because the van comes first in the list).
function assignParking(cars) {
  const pending = cars.slice();
  const free = PARKING_SLOTS.slice();
  while (pending.length && free.length) {
    let bestC = 0, bestS = 0, bestD = Infinity;
    for (let ci = 0; ci < pending.length; ci++) {
      const c = pending[ci];
      for (let si = 0; si < free.length; si++) {
        const d = Math.hypot(free[si].x - c.x, free[si].z - c.z);
        if (d < bestD) { bestD = d; bestC = ci; bestS = si; }
      }
    }
    const slot = free.splice(bestS, 1)[0];
    const c = pending.splice(bestC, 1)[0];
    c.x = slot.x; c.z = slot.z; c.yaw = slot.yaw;
  }
}
const CARS_KEY = 'villagewalk_cars';
try { // recall where each car was left (as a hint for the nearest slot), and any paint job
  const saved = JSON.parse(localStorage.getItem(CARS_KEY) || '[]');
  const painted = [];
  saved.forEach((s, i) => {
    if (!s || !worldCars[i]) return;
    const c = worldCars[i];
    const cols = s.cols || s; // older saves stored just the cols object
    if (cols && (cols.body || cols.trim || cols.wheel)) { c.cols = cols; painted.push(c); }
    if (isFinite(s.x) && isFinite(s.z)) { c.x = s.x; c.z = s.z; c.yaw = s.yaw || 0; }
  });
  assignParking(worldCars);
  worldCars.forEach(c => painted.includes(c) ? rebuildCarMesh(c) : syncCar(c));
} catch (e) {}
// My own cars and horses, set aside while I am in somebody else's village
let ownWorld = null;
function carLayout() {
  return worldCars.filter(c => !c.temp).map(c =>
    ({ x: +c.x.toFixed(2), z: +c.z.toFixed(2), yaw: +c.yaw.toFixed(3), cols: c.cols }));
}
function saveCars() {
  localStorage.setItem(CARS_KEY, JSON.stringify(ownWorld ? ownWorld.cars : carLayout()));
}
addEventListener('beforeunload', saveCars);

// ---- the stable's horses: same idea, just position and heading (no paint) ----
const HORSES_KEY = 'villagewalk_horses';
try { // restore where each horse was left, rather than back in its stall
  (JSON.parse(localStorage.getItem(HORSES_KEY) || '[]')).forEach((s, i) => {
    if (!s || !horses[i]) return;
    const h = horses[i];
    if (isFinite(s.x) && isFinite(s.z)) { h.x = s.x; h.z = s.z; h.yaw = s.yaw || 0; syncHorse(h); }
  });
} catch (e) {}
function horseLayout() {
  // one an event has moved is saved where it will go back to
  return horses.map(h => h.back || h).map(s => ({ x: +s.x.toFixed(2), z: +s.z.toFixed(2), yaw: +s.yaw.toFixed(3) }));
}
function saveHorses() {
  localStorage.setItem(HORSES_KEY, JSON.stringify(ownWorld ? ownWorld.horses : horseLayout()));
}
addEventListener('beforeunload', saveHorses);

// Set my own layout aside on joining
function keepOwnWorld() {
  if (ownWorld) return;
  ownWorld = { cars: carLayout(), horses: horseLayout() };
  for (const h of horses) h.back = null;
}
// Put my own layout back on leaving, except what I am using
function restoreOwnWorld() {
  if (!ownWorld) return;
  const own = ownWorld, wasClear = !spotBlocked(pos.x, pos.z);
  ownWorld = null;
  own.cars.forEach((s, i) => {
    const c = worldCars[i];
    placeCar(c, c === playerCar ? { x: c.x, z: c.z, yaw: c.yaw, cols: s.cols } : s);
  });
  own.horses.forEach((s, i) => {
    const h = horses[i];
    h.back = null;
    if (h === horse) return;
    h.x = s.x; h.z = s.z; h.yaw = s.yaw; h.y = 0;
    syncHorse(h);
  });
  // Step clear of anything put back on top of me
  if (wasClear && !driving && !riding && !horse && !rowing && spotBlocked(pos.x, pos.z))
    [pos.x, pos.z] = exitSpot(pos.x, pos.z, yaw);
}
// Move a car, repainting it only if its colours changed
function placeCar(c, s) {
  c.x = s.x; c.z = s.z; c.yaw = s.yaw;
  const cols = s.cols || {};
  if (JSON.stringify(cols) === JSON.stringify(c.cols)) { syncCar(c); return; }
  c.cols = cols;
  rebuildCarMesh(c);
}

function carsSnapshot() {
  return worldCars.filter(c => !c.temp).map(c =>
    ({ x: +c.x.toFixed(2), z: +c.z.toFixed(2), yaw: +c.yaw.toFixed(3), drv: c.driver, cols: c.cols }));
}
function applyCarsSnapshot(cars, skip) {
  if (!cars) return;
  cars.forEach((s, i) => {
    const c = worldCars[i];
    if (!c || (skip && skip(c, i))) return;
    c.driver = s.drv || null;
    placeCar(c, s);
  });
}

// Joining while at the wheel: keep the car if it is free there, or step out of it
function applyJoinCars(cars) {
  const i = playerCar ? worldCars.indexOf(playerCar) : -1, theirs = cars && cars[i];
  applyCarsSnapshot(cars, c => c === playerCar);
  if (!theirs) return;
  const c = playerCar;
  if (theirs.drv && theirs.drv !== myId()) {
    c.driver = theirs.drv;
    placeCar(c, theirs);
    loseCar(c);
    return;
  }
  c.driver = myId();
  placeCar(c, { x: c.x, z: c.z, yaw: c.yaw, cols: theirs.cols });
  netSend({ t: 'carTake', i });
}
// Put me back on my feet when somebody else has my car
function loseCar(c) {
  driving = false;
  playerCar = null;
  stepOff(c.x, c.z, c.yaw);
  toast('Someone else got there first!');
}

function claimCar(i) {
  const c = worldCars[i];
  if (c.driver && c.driver !== myId()) { toast('Someone is already driving that!'); return; }
  c.driver = myId();
  playerCar = c;
  driving = true;
  yaw = c.yaw + Math.PI;
  pitch = 0;
  if (net.mode === 'host') hostBroadcast({ t: 'carSt', i, drv: 'host' });
  else netSend({ t: 'carTake', i });
  toast('W / S — drive · A / D — steer · E — get out');
}

// step out: the car stays where it is and becomes free for everyone
function freeMyCar() {
  const c = playerCar;
  if (!c) return;
  const i = worldCars.indexOf(c);
  c.driver = null;
  syncCar(c);
  if (net.mode === 'host')
    hostBroadcast({ t: 'carSt', i, drv: null, x: +c.x.toFixed(2), z: +c.z.toFixed(2), yaw: +c.yaw.toFixed(3) });
  else
    netSend({ t: 'carPark', i, x: +c.x.toFixed(2), z: +c.z.toFixed(2), yaw: +c.yaw.toFixed(3) });
  playerCar = null;
  saveCars();
}

// ---- shared horses: claimed and released like the cars (host is the referee) ----
function horseSpot(h) { return { x: +h.x.toFixed(3), z: +h.z.toFixed(3), yaw: +h.yaw.toFixed(3) }; }
function horseMsg(i) { return { t: 'horseSt', i, rdr: horses[i].rider, ...horseSpot(horses[i]) }; }
function inDerby() { return !!COMP.on && COMP.on.ev.mode === 'horse'; }
function claimHorse(h) {
  // the derby hands out its own horses, so those are never refused
  if (h.rider && h.rider !== myId() && !inDerby()) { toast('Someone is already riding that!'); return false; }
  const i = horses.indexOf(h);
  h.rider = myId();
  if (net.mode === 'host') hostBroadcast(horseMsg(i));
  else netSend({ t: 'horseTake', i, derby: inDerby() ? 1 : 0 });
  return true;
}
// step off: the horse stays where it is and becomes free for everyone
function freeMyHorse(h) {
  if (h.rider !== myId()) return;
  const i = horses.indexOf(h);
  h.rider = null;
  if (net.mode === 'host') hostBroadcast(horseMsg(i));
  else if (net.mode) {
    h.settle = true;                 // older snapshots must not drag it back
    netSend({ t: 'horsePark', i, ...horseSpot(h) });
  }
}
// Who has a horse and where it stands, as the host says
function setHorse(d) {
  const h = horses[d.i];
  if (!h) return;
  const mine = h === horse, parked = h.settle;
  h.settle = false;
  if (!d.rdr && (mine || parked)) {   // word back about my own parking: it is already where it belongs
    if (sportSnap.h && sportSnap.h[d.i]) sportSnap.h[d.i] = [h.x, h.z, h.yaw];
    return;
  }
  h.rider = d.rdr || null;
  if (mine && (d.rdr === myId() || inDerby())) return;   // the derby swaps horses at the start line
  if (!d.rdr && !mine) easeInto(h, d.x, d.z, d.yaw);
  h.x = d.x; h.z = d.z; h.yaw = d.yaw; h.y = 0;
  syncHorse(h);
  if (sportSnap.h && sportSnap.h[d.i]) sportSnap.h[d.i] = [d.x, d.z, d.yaw];
  if (mine) loseHorse(h);
}
function applyHorsesSnapshot(list, skip) {
  (list || []).forEach((d, i) => {
    const h = horses[i];
    if (!h || (skip && skip(h, i))) return;
    if (h === horse && (!d.rdr || d.rdr === myId())) { h.rider = null; claimHorse(h); }   // still riding: claim it here too
    else setHorse(d);
  });
}
function hostFreeHorse(h, i) {
  h.rider = null; h.y = 0;
  syncHorse(h);
  hostBroadcast(horseMsg(i));
}

function myId() { return net.mode === 'host' ? 'host' : net.mode && net.peer ? net.peer.id : 'me'; }   // still 'me' while connecting
function playerCount() { return 1 + remotePlayers.size; }
function nameOf(pid) {
  if (pid === GONE) return HAND.goneName;
  if (pid === myId()) return myAp.name;
  const rp = remotePlayers.get(pid);
  return rp ? rp.name : 'Player';
}

// ---- where the others are: a short timeline for each of them ----
// Reports come some fourteen times a second, and never evenly. Each says when it
// was made, so what moves is drawn a moment late, gliding from one report to the
// next at the speed it really had. Position, heading and jump height come off
// the same timeline, so they stay in step. A sample is { ts, v, veh, p }: v holds
// x, y, z and heading, then the same for a horse, car or boat; p is the report.
const POSE_GAP = 70;                 // ms between reports while anything changes
const TRACK_REACH = 100;             // ms a track may run on past the last report
const TRACK_SNAP = 5;                // metres: anything further was not travelled, but put there
const trackA = [0, 0, 0, 0, 0, 0, 0, 0], trackB = [0, 0, 0, 0, 0, 0, 0, 0];
const TRACK_SURE = 25;               // how many reports made on the move it takes to know somebody's delay
function newTrack() {
  return { q: [], sure: 0, back: 0, want: 0, at: 0, era: 0, out: [0, 0, 0, 0, 0, 0, 0, 0], err: [0, 0, 0, 0, 0, 0, 0, 0] };
}
function turnBy(d) { return Math.atan2(Math.sin(d), Math.cos(d)); }
function trackAdd(tr, s, now) {
  const q = tr.q;
  let last = q[q.length - 1];
  if (s.ts === undefined) { s.ts = now; s.old = 0; }   // from an older version: when it got here
  // the first of them, or the sender's clock started again
  if (!last || s.ts < last.ts - 1000 || s.ts > last.ts + 300000) {
    tr.q = [s]; s.era = ++tr.era;
    tr.back = tr.want = now - s.ts - (s.old || 0) + POSE_GAP + 15;
    tr.at = tr.sure = 0; tr.fresh = true;
    return;
  }
  if (s.ts <= last.ts) return;
  const late = tr.at > last.ts;                   // already running on past the last report
  if (late) trackAt(tr, tr.at, trackA);
  let gap = s.ts - last.ts;
  if (gap < 300) {                                // how far back it has to be, for this one to have come in time
    const need = Math.min(tr.want + 120, now - last.ts + 4);    // one long hitch is not the rule
    const guess = tr.sure < TRACK_SURE && need < tr.want - 150;   // the first guess was well out: it was held up on the way
    tr.want += (need - tr.want) * (need > tr.want || guess ? 0.3 : 0.05);
    tr.sure++;
  } else if (!handingOver()) {                    // nothing is sent while nobody moves, so it stood there until now
    // The delay learnt from somebody standing still, or while the game was still loading,
    // may be far too long. This is the moment to put it right: there is nothing to see yet.
    const need = now - s.ts + POSE_GAP + 15;
    if (need < tr.want - (tr.sure < TRACK_SURE ? 0 : 250)) {
      tr.want = need;
      if (tr.at >= last.ts) tr.back = need;
    }
    last = { ts: s.ts - POSE_GAP, v: last.v, veh: last.veh, p: last.p, era: last.era };
    q.push(last);
    gap = POSE_GAP;
  }
  const far = Math.hypot(s.v[0] - last.v[0], s.v[2] - last.v[2]);
  const cut = s.veh !== last.veh || (far > 1.5 && far / gap > 0.03);
  s.era = cut ? ++tr.era : last.era;
  q.push(s);
  if (q.length > 40) q.shift();
  if (late) {                                     // it was not where I had guessed: ease that away
    trackAt(tr, tr.at, trackB);
    trackEase(tr, trackA, trackB);
  }
}
function trackEase(tr, a, b) {
  for (let i = 0; i < 8; i += 4) {
    if (Math.hypot(a[i] - b[i], a[i + 2] - b[i + 2]) > TRACK_SNAP) { tr.err.fill(0, i, i + 4); continue; }
    for (let j = i; j < i + 3; j++) tr.err[j] += a[j] - b[j];
    tr.err[i + 3] += turnBy(a[i + 3] - b[i + 3]);
  }
}
// The track at time t, written into `out`. Returns the report that holds then.
function trackAt(tr, t, out) {
  const q = tr.q;
  let i = q.length - 1;
  while (i > 0 && q[i].ts > t) i--;
  const a = q[i], b = q[i + 1];
  let u = 0, from = a, to = a;
  if (b) { if (b.era === a.era && t > a.ts) { to = b; u = (t - a.ts) / (b.ts - a.ts); } }
  else if (i && q[i - 1].era === a.era && t > a.ts) {   // run on a little, but not up or down
    from = q[i - 1]; to = a;
    // while the lobby finds a new host nobody hears anything, so everyone is taken to carry on as they were
    const reach = handingOver() ? 2500 : TRACK_REACH;
    u = 1 + Math.min(reach, t - a.ts) / Math.max(POSE_GAP / 2, a.ts - from.ts);
  }
  for (let k = 0; k < 8; k++) {
    const d = to.v[k] - from.v[k];
    out[k] = from.v[k] + (k % 4 === 3 ? turnBy(d) : d) * (k % 4 === 1 ? Math.min(1, u) : u);
  }
  return a;
}
// Move a track on to now. tr.out is where to draw it.
function trackPlay(tr, now, dt) {
  const off = tr.want - tr.back, room = dt * 80;        // speeding up or slowing down by 8% does not show
  tr.back = Math.abs(off) > 400 ? tr.want : tr.back + Math.max(-room, Math.min(room, off));
  tr.at = Math.max(tr.at, now - tr.back);
  const s = trackAt(tr, tr.at, trackB);
  if (tr.fresh || tr.shown === undefined) { tr.fresh = false; tr.err.fill(0); }
  else if (s.era !== tr.shown.era) {                    // got on, got off, or was put somewhere else
    tr.err.fill(0);
    trackEase(tr, tr.out, trackB);
    if (s.veh !== tr.shown.veh) tr.err.fill(0, 4);
  }
  tr.shown = s;
  const k = Math.exp(-dt * 9);
  for (let i = 0; i < 8; i++) { tr.err[i] *= k; tr.out[i] = trackB[i] + tr.err[i]; }
  while (tr.q.length > 2 && tr.q[1].ts < tr.at) tr.q.shift();
  return s.p;
}
// A player's own report
function heardPose(rp, d) {
  rp.tgt = d;
  rp.heardAt = performance.now();
  const m = d.m, x = d.x, z = d.z;
  if (!isFinite(x) || !isFinite(d.y) || !isFinite(z)) return;
  const v = [x, d.y, z, d.yaw || 0, x, 0, z, 0];
  const ride = (px, h, pz, a) => { if (isFinite(px) && isFinite(pz)) { v[4] = px; v[5] = h || 0; v[6] = pz; v[7] = a || 0; } };
  if (m === 3) ride(d.hx, d.hj, d.hz, d.hy);
  else if (m === 1) ride(d.cx, 0, d.cz, d.cy);
  else if (m === 4) ride(d.bx, 0, d.bz, d.by);
  const veh = m === 3 ? 'h' + d.hi : m === 1 ? 'c' + (d.rc ? 'r' : d.ci) : m || 0;
  trackAdd(rp.track, { ts: d.ts, old: d.old, v, veh, p: d }, performance.now());
}
// Something let go of on the move is already where it was left, while its track is
// still a moment behind. So it is drawn easing over the last of the way.
function easeInto(o, x, z, yaw) {
  const p = o.mesh.position, dx = p.x - x, dz = p.z - z;
  const far = Math.hypot(dx, dz);
  o.off = far > 0.02 && far < TRACK_SNAP ? { x: dx, z: dz, yaw: turnBy((o.off ? o.off.yaw : 0) + o.yaw - yaw) } : null;
}
function easeTick(list, sync, dt) {
  const k = Math.exp(-dt * 7);
  for (const o of list) {
    if (!o.off) continue;
    o.off.x *= k; o.off.z *= k; o.off.yaw *= k;
    if (Math.abs(o.off.x) + Math.abs(o.off.z) + Math.abs(o.off.yaw) < 0.01) o.off = null;
    sync(o);
  }
}

// ---- avatars for remote players ----
function makeNameSprite(name) {
  const cv = document.createElement('canvas');
  let c2 = cv.getContext('2d');
  c2.font = 'bold 44px Georgia, serif';
  cv.width = Math.max(60, Math.ceil(c2.measureText(name).width) + 24);
  cv.height = 58;
  c2 = cv.getContext('2d');
  c2.font = 'bold 44px Georgia, serif';
  c2.textAlign = 'center'; c2.textBaseline = 'middle';
  c2.lineWidth = 8; c2.strokeStyle = 'rgba(20,14,8,0.85)';
  c2.strokeText(name, cv.width / 2, 30);
  c2.fillStyle = '#ffffff';
  c2.fillText(name, cv.width / 2, 30);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
  spr.scale.set(cv.width * 0.006, cv.height * 0.006, 1);
  return spr;
}

// ---- hairstyles (cut at the salon on the market square) ----
// The hair itself is modelled in bodyHair, in people.js.
const HAIR_STYLES = [
  { id: 'short',    name: 'Short crop' },
  { id: 'bob',      name: 'Bob' },
  { id: 'long',     name: 'Long' },
  { id: 'ponytail', name: 'Ponytail' },
  { id: 'bun',      name: 'Top bun' },
  { id: 'pigtails', name: 'Pigtails' },
  { id: 'afro',     name: 'Afro' },
  { id: 'mohawk',   name: 'Mohawk' },
  { id: 'curly',    name: 'Curls' },
  { id: 'waves',    name: 'Long waves' },
  { id: 'braid',    name: 'Side braid' },
  { id: 'twinbraids', name: 'Twin braids' },
  { id: 'spacebuns', name: 'Space buns' },
  { id: 'locs',     name: 'Locs' },
  { id: 'bowl',     name: 'Bowl cut' },
  { id: 'quiff',    name: 'Quiff' },
  { id: 'spiky',    name: 'Spikes' },
  { id: 'mullet',   name: 'Mullet' },
  { id: 'buzz',     name: 'Buzz cut' },
  { id: 'bald',     name: 'Clean shave' },
];
function makeAvatar(ap) {
  const p = makePerson({ skin: ap.skin, shirt: ap.shirt, pants: ap.pants, hair: ap.hair, eye: ap.eye, style: ap.style, outfit: ap.outfit || 'classic' });
  const nameSpr = makeNameSprite(ap.name || 'Player');
  nameSpr.position.y = p.top + 0.2;
  p.group.add(nameSpr);
  p.tag = nameSpr;
  return p;
}

// ---- held items: whatever is in my hands, mirrored into everyone else's hands ----
// The local copies live on the camera (only I see those), so remote players get a
// clone of the same mesh parented to their avatar's right hand instead.
function heldKeys() {
  const held = Object.keys(hands).filter(k => hands[k].visible && hands[k].parent.visible)
    .flatMap(k => [k, ...(spares[k] || []).map(() => k)]);   // two loaves, two entries
  // what I am swinging or shooting with is in my right hand, ahead of any errands
  return held.sort((a, b) => SPORT_KIT.includes(hands[b]) - SPORT_KIT.includes(hands[a]));
}
function heldWater() { return bucket.visible && bucket.userData.water.visible ? 1 : 0; }

// One thing to a hand is held as usual; more are shared out and piled up in each
function setRemoteHeld(rp, load, water) {
  const tag = load.join() + (water ? '+w' : '');
  if (rp.heldTag === tag) return;
  rp.heldTag = tag;
  for (const item of rp.held) item.removeFromParent();
  rp.held = [];
  const known = load.filter(k => hands[k]);
  // a club or a bow needs the right hand to itself
  const kit = known.length && SPORT_KIT.includes(hands[known[0]]);
  const right = known.filter((k, i) => kit ? i === 0 : i % 2 === 0);
  const left = known.filter((k, i) => kit ? i > 0 : i % 2 === 1);
  fillHand(rp, rp.av.arms[1], right, water);
  fillHand(rp, rp.av.arms[0], left, water);
}
function fillHand(rp, arm, keys, water) {
  const items = keys.map(key => {
    const item = hands[key].clone(true), hold = item.userData.remote;
    if (hold) item.scale.setScalar(hold.s);
    item.position.set(...(hold ? hold.p : [0, -0.72, 0.12]));    // just past the hand, in front of the avatar
    item.rotation.set(...(hold ? hold.r : [0, 0, 0]));
    item.visible = true;
    if (key === 'bucket') {
      const w = item.getObjectByName('water');
      if (w) w.visible = !!water;
    }
    return item;
  });
  if (items.length > 1) pileUp(items);
  // parented to the arm, so it swings along with the walk cycle, but turned
  // back at the fist: the arm leans outwards and what it carries hangs level
  const grip = new THREE.Group();
  grip.position.y = -0.57;
  grip.rotation.z = -arm.parent.rotation.z;
  for (const item of items) { item.position.y += 0.57; grip.add(item); }
  arm.add(grip);
  rp.held.push(grip);
}
// Stacked from the palm up, in front of the arm, and never above the shoulder
const PILE = { base: -0.7, tall: 0.75, wide: 0.3, z: 0.27 };
function pileUp(items) {
  const box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3();
  const measure = item => { item.position.set(0, 0, 0); item.updateMatrixWorld(true); box.setFromObject(item); box.getSize(size); };
  let total = 0;
  for (const item of items) {
    measure(item);
    const fit = Math.min(1, PILE.wide / Math.max(size.x, size.y, size.z));
    item.scale.multiplyScalar(fit);
    total += size.y * fit;
  }
  const squeeze = Math.min(1, PILE.tall / total);
  let y = PILE.base;
  for (const item of items) {
    item.scale.multiplyScalar(squeeze);
    measure(item);
    box.getCenter(mid);
    item.position.set(-mid.x, y - box.min.y, PILE.z - mid.z);
    y += size.y;
  }
}

function addRemote(id, ap, pose) {
  removeRemote(id);
  const av = makeAvatar(ap);
  scene.add(av.group);
  const rp = { id, name: ap.name, ap, av, walk: 0, held: [], heldTag: '',
               cur: { x: -46, y: PLAYER.height, z: -22, yaw: 0 }, tgt: null, track: newTrack() };
  if (pose) { Object.assign(rp.cur, { x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw || 0 }); heardPose(rp, pose); }
  rp.ballMesh = golfBallMesh(typeof ap.ball === 'number' ? ap.ball : GOLF_BALL_COLOURS[0]);
  rp.ballMesh.visible = false;             // only shown once they have played a shot
  scene.add(rp.ballMesh);
  remotePlayers.set(id, rp);
  updateMpHud(); renderQuests();
  claimBallColour();                       // make sure our colours still differ
  return rp;
}
function dropRig(rp) {
  if (rp.rig) { scene.remove(rp.rig.mesh); dropPerson(rp.rig.rider); rp.rig = null; }
}
function dropRaceCar(rp) {
  if (rp.raceCar) { scene.remove(rp.raceCar.mesh); rp.raceCar = null; }
}
function removeRemote(id) {
  const rp = remotePlayers.get(id);
  if (!rp) return;
  scene.remove(rp.av.group);
  dropPerson(rp.av);
  if (rp.ballMesh) scene.remove(rp.ballMesh);
  dropRaceCar(rp);
  dropRig(rp);
  if (rp.mount) rp.mount.remote = false;
  remotePlayers.delete(id);
  updateMpHud(); renderQuests();
}
function setRemoteAp(id, ap) {
  const rp = remotePlayers.get(id);
  if (!rp) return;
  const looks = a => JSON.stringify({ ...a, ball: 0 }), same = looks(ap) === looks(rp.ap);
  rp.ap = ap; rp.name = ap.name;
  if (!same) {                         // a new ball alone needs no new body
    scene.remove(rp.av.group);
    dropPerson(rp.av);
    rp.av = makeAvatar(ap);
    rp.held = []; rp.heldTag = ''; // new arms — the next pose re-attaches the item
    scene.add(rp.av.group);
  }
  if (rp.ballMesh && typeof ap.ball === 'number') rp.ballMesh.skin.color.setHex(ap.ball);
  claimBallColour();
}

// ---- networking ----
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const mpStatusEl = document.getElementById('mpStatus');
const mpHudEl = document.getElementById('mpHud');
function mpStatus(msg) { mpStatusEl.textContent = msg; }
function updateMpHud() {
  if (!net.mode) { mpHudEl.style.display = 'none'; return; }
  const n = playerCount();
  mpHudEl.style.display = 'block';
  mpHudEl.textContent = (net.mode === 'host' ? `HOSTING · code ${net.code}` : `JOINED ${net.code}`) +
                        ` · ${n} player${n > 1 ? 's' : ''}`;
}
function netSend(msg) {
  if (!net.mode) return;
  if (net.mode === 'host') { msg.id = 'host'; hostBroadcast(msg); }
  else if (HAND.on || HAND.settling) { if (/^(sd|ses|car|horse|boat)/.test(msg.t)) HAND.queue.push(msg); else if (!HAND.on && net.host && net.host.open) net.host.send(msg); }
  else {
    handNote(msg);
    if (net.host && net.host.open) net.host.send(msg);
  }
}
function hostBroadcast(msg, except) {
  for (const c of net.conns) if (c !== except && c.open) c.send(msg);
}

function showHostCode() {
  const codeEl = document.getElementById('mpCodeShow');
  codeEl.textContent = net.code;
  codeEl.style.display = 'block';
  mpStatus('Hosting! Friends enter this code and press Join:');
}
function wireHost(peer) {
  peer.on('connection', conn => {
    conn.on('data', d => { conn.heard = performance.now(); hostOnData(conn, d); });
    conn.on('close', () => hostDrop(conn));
    conn.on('error', () => hostDrop(conn));
  });
  peer.on('error', e => { if (e.type === 'unavailable-id' && net.mode === 'host' && net.peer === peer) stepDown(); });
  // the introductions server can drop us without touching anyone already playing
  peer.on('disconnected', () => { if (net.peer === peer && !peer.destroyed) setTimeout(() => { if (peer.disconnected && !peer.destroyed) peer.reconnect(); }, 2000); });
}
// The library that connects players takes a second to start, so it waits until
// somebody asks for company
const PEER_SRC = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
let peerLoading = false;
function withPeer(go) {
  if (window.Peer) { go(); return; }
  if (peerLoading) return;
  peerLoading = true;
  const s = document.createElement('script');
  s.src = PEER_SRC;
  s.onload = () => { peerLoading = false; go(); };
  s.onerror = () => {
    peerLoading = false;
    s.remove();
    mpStatus('Could not load what is needed to connect players — check your internet connection and try again.');
  };
  document.head.appendChild(s);
}
function hostGame() {
  if (net.mode || net.peer || peerLoading) return;
  mpStatus('Starting host...');
  withPeer(hostStartUp);
}
function hostStartUp() {
  const code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  const peer = new Peer('villagewalk-' + code);
  net.peer = peer;
  peer.on('open', () => {
    net.mode = 'host'; net.code = code;
    if (horse) horse.rider = 'host';
    if (rowing) joinCrew();
    showHostCode();
    updateMpHud(); renderQuests();
  });
  wireHost(peer);
  peer.on('error', e => {
    if (net.mode || net.peer !== peer) return;   // only while this one is starting up
    mpStatus('Host error: ' + e.type + ' — try again');
    peer.destroy(); net.peer = null;
  });
}

// Everyone's latest position in one message a tick, rather than one each. What the
// others send is passed on without waiting for my own next one.
let relayT = 0;
function hostSendPoses(mine) {
  relayT = 0.04;
  const p = mine ? [{ ...mine, id: 'host' }] : [];
  for (const rp of remotePlayers.values()) if (rp.fresh) { p.push({ ...rp.tgt, id: rp.id }); rp.fresh = false; }
  if (p.length) hostBroadcast({ t: 'poses', p });
}
function snapPose() {
  const p = { x: +pos.x.toFixed(3), y: +pos.y.toFixed(3), z: +pos.z.toFixed(3), yaw: +yaw.toFixed(3),
              gx: +golf.x.toFixed(2), gz: +golf.z.toFixed(2) };
  if (ferry) p.fr = FERRY.boats.indexOf(ferry);   // which launch I am on (see ferryOf)
  return p;
}
// All there is to say about where I am and what I am on
function myPose() {
  const msg = { ...snapPose(), b: myActivity(),
                m: driving ? 1 : riding ? 2 : horse ? 3 : rowing ? 4 : swimming ? 5 : 0 };
  const [held, ...more] = heldKeys();
  if (held) { msg.h = held; msg.hw = heldWater(); }
  if (more.length) msg.h2 = more;
  // how far into the stroke or the draw I am, so it plays out for anyone
  // watching rather than just jumping the ball or the arrow
  if (typeof swingT !== 'undefined' && swingT > 0) msg.sw = +(1 - swingT / SWING_TIME).toFixed(2);
  if (typeof drawT !== 'undefined' && drawT > 0) msg.dr = +(1 - drawT / 0.4).toFixed(2);
  if (riding) msg.bi = vehicles.indexOf(riding);
  if (showsBridge()) msg.br = 1;       // so nobody without a footbridge sees me walk on air
  if (watchfire.userData.lit) msg.wf = 1;   // and the fire on the hill burns for them as well
  if (horse) {   // carry the horse with the rider, so it is not left in its stall
    msg.hi = horses.indexOf(horse);
    msg.hx = +horse.x.toFixed(3); msg.hz = +horse.z.toFixed(3);
    msg.hy = +horse.yaw.toFixed(3); msg.hj = +(horse.y || 0).toFixed(3);
  }
  const me = swimming && swimRacer();
  if (me && me.turned) { msg.tn = 1; if (SWIM.flip) msg.fl = +Math.max(0.01, SWIM.flip.p).toFixed(2); }   // turned at the wall, or turning
  if (rowing) {
    msg.bx = +boat.x.toFixed(3); msg.bz = +boat.z.toFixed(3); msg.by = +boat.yaw.toFixed(3);
    if (haveOars()) { const S = (boat.race ? boat.one : boat.four).shell; msg.ro = [+S.phase.toFixed(2), Math.sign(S.pull)]; }   // where I am in the stroke
  }
  if (driving && playerCar) {
    if (playerCar.temp) msg.rc = 1; else msg.ci = worldCars.indexOf(playerCar);
    msg.cx = +playerCar.x.toFixed(3); msg.cz = +playerCar.z.toFixed(3); msg.cy = +playerCar.yaw.toFixed(3);
  }
  return msg;
}
// When this frame was, by my own clock. (While the tab is hidden there are no frames. The last
// one may be minutes old, and whoever joins then would see me that far behind.)
function poseTime() { return Math.round(document.hidden ? performance.now() : clock.oldTime); }

function hostOnData(conn, d) {
  switch (d.t) {
    case 'bye': hostDrop(conn); break;
    case 'hi': {
      if (d.back && handBack(conn, d)) break;
      const stale = net.conns.find(c => c.peer === conn.peer);
      if (stale) hostDrop(stale);
      net.conns.push(conn);
      const joiner = addRemote(conn.peer, d.ap, null);
      joiner.pairs = d.pairs || {};
      remoteScores.set(conn.peer, d.scores || null);
      rememberScores(d.ap && d.ap.uid, d.ap && d.ap.name, d.scores);
      hostBroadcast({ t: 'rivals', who: [{ uid: d.ap && d.ap.uid, name: d.ap && d.ap.name, scores: d.scores }] }, conn);
      hostBroadcastBoard();
      hostSendOrder();
      conn.send({ t: 'welcome', you: conn.peer, mp: mpSnapshot(), cars: carsSnapshot(), horses: horses.map((h, i) => horseMsg(i)), crew: boat.crew, board: sessionBoard, fer: ferrySnapshot(),
        rivals: [{ uid: myAp.uid, name: myAp.name, scores: myScores },
                 ...[...remotePlayers.values()].filter(r => r.id !== conn.peer)
                    .map(r => ({ uid: uidOf(r), name: r.name, scores: remoteScores.get(r.id) }))],
        players: [{ id: 'host', ap: myAp, pose: { ...myPose(), ts: poseTime() } },
                  ...[...remotePlayers.values()].filter(r => r.id !== conn.peer)
                     .map(r => ({ id: r.id, ap: r.ap, pose: r.tgt && { ...r.tgt, old: Math.round(performance.now() - r.heardAt) } }))] });   // old: how long ago that was
      hostBroadcast({ t: 'join', id: conn.peer, ap: d.ap }, conn);
      toast(`${d.ap.name} joined the village!`);
      hostBroadcast({ t: 'toast', msg: `${d.ap.name} joined the village!` }, conn);
      hostSyncTeamStart();
      break;
    }
    case 'pose': {
      const rp = remotePlayers.get(conn.peer);
      if (!rp) break;
      heardPose(rp, d); rp.fresh = true;
      if (document.hidden) hostSendPoses();   // no frames run in a tab nobody can see
      break;
    }
    case 'horseTake': { // first come, first served, except for the derby's own
      const h = horses[d.i];
      if (!h) break;
      if (!h.rider || h.rider === conn.peer || d.derby) {
        setHorse({ ...horseMsg(d.i), rdr: conn.peer });
        hostBroadcast({ ...horseMsg(d.i), rdr: conn.peer }, conn);
      } else conn.send(horseMsg(d.i));
      break;
    }
    case 'horsePark': {
      const h = horses[d.i];
      if (!h) break;
      if (h.rider !== conn.peer) { conn.send(horseMsg(d.i)); break; }
      setHorse({ ...d, rdr: null });
      hostBroadcast(horseMsg(d.i));   // the rider too, so they know it is settled
      break;
    }
    case 'boatOn':
      if (boat.crew.includes(conn.peer)) conn.send({ t: 'crew', c: boat.crew });
      else if (boat.crew.length >= SHELLS.four.seats.length) conn.send({ t: 'crew', c: boat.crew, full: 1 });
      else hostCrew([...boat.crew, conn.peer]);
      break;
    case 'boatOff': hostCrew(boat.crew.filter(id => id !== conn.peer)); break;
    case 'ap': setRemoteAp(conn.peer, d.ap); hostBroadcast({ t: 'ap', id: conn.peer, ap: d.ap }, conn); break;
    case 'carTake': { // first come, first served — the host referees
      const c = worldCars[d.i];
      if (!c) break;
      if (!c.driver || c.driver === conn.peer) {
        c.driver = conn.peer;
        hostBroadcast({ t: 'carSt', i: d.i, drv: conn.peer }, conn);
      } else {
        conn.send({ t: 'carSt', i: d.i, drv: c.driver,
                    x: +c.x.toFixed(2), z: +c.z.toFixed(2), yaw: +c.yaw.toFixed(3) });
      }
      break;
    }
    case 'carPark': {
      const c = worldCars[d.i];
      if (!c || c.driver !== conn.peer) break;
      c.driver = null;
      easeInto(c, d.x, d.z, d.yaw);
      c.x = d.x; c.z = d.z; c.yaw = d.yaw;
      syncCar(c);
      hostBroadcast({ t: 'carSt', i: d.i, drv: null, x: d.x, z: d.z, yaw: d.yaw }, conn);
      break;
    }
    case 'carPaint': {
      const c = worldCars[d.i];
      if (!c) break;
      c.cols = d.cols;
      rebuildCarMesh(c);
      hostBroadcast({ t: 'carPaint', i: d.i, cols: d.cols }, conn);
      break;
    }
    case 'mpReq': startMpQuest(); break;
    case 'rest': if (!DAY.resting) restOnBench(); break;   // a guest on a bench
    case 'mpHit': hostMpHit(conn.peer, d.i); break;
    // a casual kick: clients ask, the host kicks (not while a match has the ball)
    case 'kick': if (ownBall() && !(COMP.on && COMP.on.goals)) { ball.vx = d.vx; ball.vz = d.vz; } break;
    case 'scoreUpd': {
      remoteScores.set(conn.peer, d.scores);
      const rp = remotePlayers.get(conn.peer);
      rememberScores(uidOf(rp), rp && rp.name, d.scores);
      hostBroadcast({ t: 'rivals', who: [{ uid: uidOf(rp), name: rp && rp.name, scores: d.scores }] }, conn);
      hostBroadcastBoard();
      break;
    }
    case 'show': hostShow(conn.peer, d); break;
    default: hostSesMsg(conn.peer, d);
  }
}
function hostDrop(conn) {
  const i = net.conns.indexOf(conn);
  if (i < 0) return;                 // already dealt with
  net.conns.splice(i, 1);
  hostSendOrder();
  hostForget(conn.peer);
  hostSyncTeamStart();
  hostBroadcastBoard();
}
// free a car where it stands
function hostFreeCar(c, i) {
  c.driver = null;
  syncCar(c);
  hostBroadcast({ t: 'carSt', i, drv: null, x: +c.x.toFixed(2), z: +c.z.toFixed(2), yaw: +c.yaw.toFixed(3) });
}
function hostForget(pid) {
  const rp = remotePlayers.get(pid);
  if (rp) {
    toast(`${rp.name} left.`);
    hostSesDrop(pid);
    hostBroadcast({ t: 'leave', id: pid });
    removeRemote(pid);
  }
  worldCars.forEach((c, i) => { if (c.driver === pid && !c.temp) hostFreeCar(c, i); });
  horses.forEach((h, i) => { if (h.rider === pid) hostFreeHorse(h, i); });
  if (boat.crew.includes(pid)) hostCrew(boat.crew.filter(id => id !== pid));
  remoteScores.delete(pid);
}

function joinGame(code) {
  if (net.mode || net.peer || peerLoading || !code || code.length < 4) { if (!code || code.length < 4) mpStatus('Enter the 5-letter code first.'); return; }
  mpStatus('Connecting...');
  withPeer(() => joinStartUp(code));
}
function joinStartUp(code) {
  const peer = new Peer();
  net.peer = peer;
  peer.on('error', e => {
    if (net.mode) { if (HAND.on && HAND.fail) HAND.fail(); return; }
    if (net.peer !== peer) return;
    mpStatus('Could not join (' + e.type + ') — check the code.');
    peer.destroy(); net.peer = null;
    if (HAND.retry > 0) { HAND.retry--; setTimeout(() => joinGame(code), 2000); }
  });
  peer.on('open', () => {
    const conn = peer.connect('villagewalk-' + code.toUpperCase().trim(), { reliable: true });
    conn.on('open', () => {
      HAND.retry = 0;
      net.mode = 'client'; net.host = conn; net.code = code.toUpperCase().trim();
      conn.send({ t: 'hi', ap: myAp, scores: myScores, pairs: myPairs });
      mpStatus(`Joined ${net.code}! ${playWord()} to play.`);
      updateMpHud(); renderQuests();
    });
    wireToHost(conn);
  });
}
function wireToHost(conn) {
  HAND.heard = performance.now();
  conn.on('data', d => { if (net.host === conn) { HAND.heard = performance.now(); clientOnData(d); } });
  conn.on('close', () => { if (net.host === conn) hostLost(); });
}
function clientOnData(d) {
  switch (d.t) {
    case 'bye': hostLost(); break;
    case 'hb': break;
    case 'order': HAND.order = d.o; break;
    case 'moved': handMoved(d); break;
    case 'show': onShow(d.from, d); break;
    case 'showFx': if (!COMP.on) spawnRemoteFx(d.m); break;
    case 'settled': HAND.settling = false; handCalm(); handFlush(); sendCompUp(); break;    // (see handDone)
    case 'welcome': {
      if (HAND.on) {                 // the same host after all, but it had given us up
        HAND.on = false;
        if (compShared(COMP.on)) endCompetition('You lost the connection for a moment, so the game is over.');
        else if (mg) mgFinish('You lost the connection for a moment, so the game is over.');
        for (const id of [...remotePlayers.keys()]) removeRemote(id);
      }
      for (const p of d.players) addRemote(p.id, p.ap, p.pose);
      applyMpSnapshot(d.mp);
      keepOwnWorld();
      applyJoinCars(d.cars); // cars sit where the host says they are
      applyHorsesSnapshot(d.horses);
      setCrew(d.crew || []);
      ferryNews(d.fer);
      if (rowing) joinCrew();
      sessionBoard = d.board || null;
      for (const r of d.rivals || []) rememberScores(r.uid, r.name, r.scores);
      if (scoreboardOpen) renderScoreboard();
      break;
    }
    // The new host's cars, minus mine and any I have still to report
    case 'cars': applyCarsSnapshot(d.cars, (c, i) => c === playerCar || HAND.queue.some(m => /^car/.test(m.t) && m.i === i)); break;
    case 'horses': applyHorsesSnapshot(d.horses, (h, i) => HAND.queue.some(m => /^horse/.test(m.t) && m.i === i)); break;
    case 'horseSt': setHorse(d); break;
    case 'crew': setCrew(d.c, d.full); break;
    case 'carSt': {
      const c = worldCars[d.i];
      if (!c) break;
      const wasMine = playerCar === c;
      c.driver = d.drv || null;
      if (d.x !== undefined && !(wasMine && d.drv === myId())) {
        if (!d.drv && !wasMine) easeInto(c, d.x, d.z, d.yaw);
        c.x = d.x; c.z = d.z; c.yaw = d.yaw;
        syncCar(c);
      }
      if (wasMine && d.drv && d.drv !== myId()) loseCar(c); // lost the race for this car
      break;
    }
    case 'carPaint': {
      const c = worldCars[d.i];
      if (!c) break;
      c.cols = d.cols;
      rebuildCarMesh(c);
      break;
    }
    case 'veh': {
      vehNet.on = true;
      vehNet.cyc = d.cyc;
      daySync(d.hr);
      townSync(d.wt);
      for (let i = 0; i < vehicles.length; i++) {
        vehicles[i].sT = d.s[i];
        vehicles[i].waitT = d.w[i];
      }
      break;
    }
    case 'fer': ferryNews(d.b); break;
    case 'join': addRemote(d.id, d.ap, null); break;
    case 'leave': removeRemote(d.id); break;
    case 'poses':
      for (const p of d.p) { const rp = remotePlayers.get(p.id); if (rp) heardPose(rp, p); }
      break;
    case 'ap': setRemoteAp(d.id, d.ap); break;
    case 'toast': toast(d.msg); break;
    case 'mp': applyMpSnapshot(d); if (d.msg) toast(d.msg); break;
    case 'scoreBoard': sessionBoard = d.board; if (scoreboardOpen) renderScoreboard(); break;
    case 'rivals': for (const r of d.who || []) rememberScores(r.uid, r.name, r.scores); break;
    case 'sport': sportSnap.b = d.b; sportSnap.g = d.g; sportSnap.bo = d.bo; sportSnap.h = d.h; break;
    default: sesOnMsg(d);
  }
}
function clientReset() {
  if (compShared(COMP.on)) endCompetition('Fixture over — the host left.');
  const wasPlaying = !!mg;
  sesReset();
  for (const id of [...remotePlayers.keys()]) removeRemote(id);
  specClear();
  mgCleanup();
  vehNet.on = false; // back to simulating traffic locally
  for (const v of vehicles) delete v.sT;
  for (const c of worldCars) if (playerCar !== c) c.driver = null; // everyone else is gone
  for (const h of horses) { h.rider = h === horse ? 'me' : null; h.settle = false; }
  boat.crew = []; boat.aboard = false;
  restoreOwnWorld();
  remoteScores.clear();
  sessionBoard = null;
  if (scoreboardOpen) renderScoreboard();
  HAND.on = HAND.settling = false; HAND.queue = []; HAND.said = []; HAND.calm = 0;
  net.mode = null; net.host = null; net.code = null;
  if (net.peer) { net.peer.destroy(); net.peer = null; }
  if (wasPlaying) toast('Minigame over — the host left.');
  updateMpHud(); renderQuests();
}

// ---- 40 team quests (require 2+ players; started at the plaza team board) ----
const mpQuests = [
  { t: 'gather', x: 0, z: 0, r: 4, title: 'Meet at the Well', desc: 'Warm-up: every player stands at the plaza well together.' },
  { t: 'sync2', a: [-8, -8], b: [8, 8], la: 'south-west lamp', lb: 'north-east lamp', win: 6, title: 'Twin Flames', desc: 'Two players light opposite plaza lamps within six seconds of each other.' },
  { t: 'collect', item: 'streamer', pts: [[-6, 14], [7, 15], [14, -6], [-14, 6], [0, -14], [-15, -13]], title: 'Scattered Streamers', desc: 'The wind blew festival streamers across the plaza. Collect all six as a team.' },
  { t: 'relay', a: [64, 4], b: [1.5, -56.5], la: 'bakery door', lb: 'big-house porch', title: 'Hot Handoff', desc: 'One player picks up bread at the bakery; a DIFFERENT player must receive it at the big house porch.' },
  { t: 'gather', x: -13.5, z: 0, r: 3.2, title: 'Stage Huddle', desc: 'The whole team gathers at the plaza stage.' },
  { t: 'collect', item: 'mushroom', pts: [[-21, -5], [22, -6], [-7, -23], [7, 21], [25, 8], [-23, 7], [9, -22], [-8, 23]], title: 'Mushroom Muster', desc: 'Eight mushrooms for the festival soup, spread all around the plaza ring.' },
  { t: 'sync2', a: [52, 0], b: [0, 0], la: 'market square', lb: 'plaza well', win: 30, title: 'Market & Square', desc: 'Split up! One player signals from the market while another answers from the well — within 30 seconds.' },
  { t: 'relay', a: [49, -37], b: [49, -47], la: 'maze gate', lb: 'maze heart', title: 'Maze Relay', desc: 'One player marks the maze entrance, then a DIFFERENT player must reach the maze heart.' },
  { t: 'gather', x: 96, z: 15, r: 4, title: 'Summit Meeting', desc: "Every player climbs the eastern hill to the founder's cairn." },
  { t: 'collect', item: 'litter', pts: [[28, -28], [28, 28], [-28, 28], [-28, -28], [0, 31], [0, -31], [31, 0], [-31, 0]],
    // one distinct piece of rubbish per spot, in the same order as pts
    items: ['apple core', 'banana peel', 'fish skeleton', 'bottle', 'plastic fork', 'knife', 'pizza box', 'can'],
    title: 'Ring Litter Patrol', desc: 'Tidy the inner ring road for the parade — litter at all eight spots.' },
  { t: 'sync2', a: [8, 24.4], b: [8, -24.4], la: 'north shelter', lb: 'south shelter', win: 20, title: 'Two Stops', desc: 'Check both inner bus shelters within 20 seconds of each other.' },
  { t: 'relay', a: [0, -1.8], b: [-46.5, -31.5], la: 'the well', lb: "Mum's kitchen", title: 'Water Chain', desc: 'Draw water at the well; a DIFFERENT player delivers word to Mum in the kitchen.' },
  { t: 'gather', x: -39.25, z: -30, r: 3.5, title: 'Pit Crew', desc: 'Team meeting in the garage, around the sports car.' },
  { t: 'collect', item: 'confetti bag', pts: [[44, -4], [60, -4], [47, 7], [57, 7], [52, -8], [52, 14], [43, 14], [61, 14], [46, -8], [58, -5.2]], title: 'Confetti Crumbs', desc: 'Ten bags of confetti are hidden around the market square.' },
  { t: 'sync2', a: [69.6, 6.5], b: [-67.6, 6], la: 'east ring shelter', lb: 'west ring shelter', win: 75, title: 'Crosstown Signals', desc: 'Signal from the east AND west ring-road shelters within 75 seconds — take the car or the bus!' },
  { t: 'relay', a: [44.5, 6.5], b: [52, -3], la: 'the forge', lb: "the founder's statue", title: 'Iron Errand', desc: "Collect a bracket from the forge; a DIFFERENT player fits it at the founder's plinth." },
  { t: 'gather', x: 49, z: -47, r: 2.5, title: 'Heart of Hedges', desc: 'The ENTIRE team meets in the heart of the hedge maze.' },
  { t: 'collect', item: 'lost lantern', pts: [[-45.8, -13.8], [20, -46], [-22.9, 44], [64, 22], [-60.1, 13.6], [37.1, -18], [-4.9, 66], [71.2, 14], [-25.8, -45], [12.3, 50]], title: 'Lost Lanterns', desc: 'Ten festival lanterns blew away across the whole village. Split up and find them all.' },
  { t: 'sync2', a: [0, 74], b: [0, -74], la: 'north ring road', lb: 'south ring road', win: 60, title: 'Poles Apart', desc: 'One player on the northern ring road, one on the southern — signal within 60 seconds.' },
  { t: 'gather', x: -13.5, z: 0, r: 3.2, title: 'Curtain Call', desc: 'The whole troupe takes a bow together at the plaza stage!' },

  // ---- the next twenty range further afield and demand tighter teamwork ----
  { t: 'gather', x: 100, z: 0, r: 4, title: 'Avenue Meet', desc: 'Everyone regroups out on the new avenue before pressing on to the park.' },
  { t: 'sync2', a: [82, -6], b: [184, -6], la: 'avenue west end', lb: 'avenue east end', win: 45, title: 'Avenue Echo', desc: 'Signal from both ends of the avenue within 45 seconds — it is a fair run between them.' },
  { t: 'collect', item: 'bunting roll', pts: [[70, 10], [90, -6], [110, 14], [128, -8], [144, 10], [158, -6], [176, 14], [96, 20], [120, -18], [150, 22]], title: 'Bunting the Avenue', desc: 'Ten rolls of bunting need stringing the length of the avenue.' },
  { t: 'relay', a: [110, -30.5], b: [166, -30], la: 'the stables', lb: 'the pool hall', title: 'Stable to Pool', desc: 'One player grabs a feed bucket at the stables; a DIFFERENT player must deliver it to the pool hall.' },
  { t: 'gather', x: 180, z: 18, r: 3, title: 'Pitchside Huddle', desc: 'The team huddles on the football pitch before the big kick-off.' },
  { t: 'sync2', a: [118, 16], b: [102, 74], la: 'the running track', lb: 'the golf links', win: 40, title: 'Track & Links', desc: 'Signal from the track AND the golf links within 40 seconds — it is a long way between them.' },
  { t: 'collect', item: 'rosette', pts: [[110, -30], [120, -68], [180, 18], [118, 16], [166, -30], [160, -46], [102, 74], [207, -75], [182, 84], [158, 20], [140, 54], [140, -54]], title: 'Rosettes All Round', desc: 'Twelve prize rosettes need collecting from every corner of the sports park.' },
  { t: 'relay', a: [160, -46], b: [207, -75], la: 'the archery field', lb: 'the boathouse', title: 'Field to Boathouse', desc: 'One player recovers a stray arrow at the archery field; a DIFFERENT player must carry it to the boathouse.' },
  { t: 'gather', x: 52, z: 0, r: 5, title: 'Full Village Roll Call', desc: 'Every last one of you gathers back in the market square to be counted.' },
  { t: 'sync2', a: [-58, 22], b: [182, 84], la: 'the west lane', lb: 'the tennis courts', win: 90, title: 'West to Tennis', desc: 'Signal from the far west lane AND the tennis courts within 90 seconds — nearly the whole width of the map.' },
  { t: 'collect', item: 'festival flag', pts: [[-40, -20], [40, -20], [-40, 20], [40, 20], [60, 10], [-60, 10], [90, -5], [130, 5], [170, -5], [0, 60], [0, -60], [110, -60], [200, -20], [-30, 60]], title: 'Flags for the Route', desc: 'Fourteen flags need planting the whole way along the parade route, from the village out to the park.' },
  { t: 'relay', a: [10.5, 46], b: [112, -104], la: 'the north flower fields', lb: 'the old racecourse', title: 'North to the Course', desc: 'One player picks a bouquet up north; a DIFFERENT player must carry it all the way to the racecourse.' },
  { t: 'gather', x: 112, z: -104, r: 4, title: 'Racecourse Reunion', desc: 'The team meets far out at the old racecourse, further than anyone has walked together yet.' },
  { t: 'sync2', a: [-46, -7.6], b: [206, -64], la: 'the west quarter', lb: 'the boathouse lake', win: 50, title: 'Coast to Coast', desc: 'Signal from the western houses AND the boathouse lake within 50 seconds — take vehicles, you will need them.' },
  { t: 'collect', item: 'lantern oil jar', pts: [[-30, -30], [30, -30], [-30, 30], [30, 30], [80, 0], [-80, 0], [0, 80], [0, -80], [120, 20], [120, -40], [160, 40], [160, -60], [200, -30], [-50, -40], [50, 56], [90, 90]], title: 'Oil for Every Lantern', desc: 'Sixteen jars of lantern oil are scattered the length and breadth of the village and park.' },
  { t: 'relay', a: [102, 74], b: [-58, 22], la: 'the golf links', lb: 'the west lane', title: 'Links to the West', desc: 'One player takes a golf ball at the links; a DIFFERENT player must carry it clear across to the west lane.' },
  { t: 'gather', x: -13.5, z: 0, r: 3, title: 'One Last Muster', desc: 'One final gathering at the plaza stage before the closing signal.' },
  { t: 'sync2', a: [0, 74], b: [112, -104], la: 'the north ring road', lb: 'the old racecourse', win: 45, title: 'Ring to Racecourse', desc: 'Signal from the northern ring road AND the racecourse within 45 seconds — the longest stretch of all.' },
  { t: 'collect', item: 'festival banner', pts: [[-60, -60], [60.5, -60], [-60, 60], [60, 60], [0, 3.2], [100, 0], [-100, 0], [150, 0], [180, 20], [180, -20], [140, 54], [140, -54], [207, -75], [102, 74], [-58, 22], [-46, -7.6], [10.5, 46], [112, -104]], title: 'Banners of the Whole Village', desc: 'Eighteen banners, one for every corner of the village and the park beyond — the biggest haul yet.' },
  { t: 'gather', x: -13.5, z: 0, r: 3.2, title: 'Grand Finale Bow', desc: 'Every player who ever wore a team badge takes one last bow together at the plaza stage!' },
];
let mpQ = { idx: 0, state: 'none', prog: 0, taken: [], aBy: null, aT: 0 };
const mpOrbs = [];
function activeMpQuest() { return mpQuests[mpQ.idx] || null; }
function mpSnapshot() { return { t: 'mp', idx: mpQ.idx, state: mpQ.state, prog: mpQ.prog, taken: mpQ.taken, aBy: mpQ.aBy }; }
function applyMpSnapshot(s) {
  if (!s) return;
  if (s.fin) recordTeamProgress(s.fin);
  mpQ.idx = s.idx; mpQ.state = s.state; mpQ.prog = s.prog;
  mpQ.taken = s.taken || []; mpQ.aBy = s.aBy || null;
  rebuildMpOrbs(); renderQuests();
}
function broadcastMp(msg, fin) {
  const s = mpSnapshot();
  if (msg) s.msg = msg;
  if (fin) s.fin = fin;   // fin = the quest number just finished, for the tallies
  hostBroadcast(s);
  applyMpSnapshot(s);
  if (msg) toast(msg);
}
// Line the lobby up on the right quest. Never mid-quest: a roster change during
// one is applied the moment it finishes.
function hostSyncTeamStart() {
  if (net.mode !== 'host' || mpQ.state === 'active') return;
  const idx = groupStartIdx();
  if (idx === mpQ.idx) return;
  const back = idx < mpQ.idx;
  mpQ.idx = idx; mpQ.prog = 0; mpQ.taken = []; mpQ.aBy = null;
  broadcastMp(back ? `Team quests rewound to ${idx + 1}/${mpQuests.length} — where the furthest back of you has got to.`
                   : `Team quests resume at ${idx + 1}/${mpQuests.length} — welcome back!`);
}

function startMpQuest() {
  if (net.mode !== 'host' || playerCount() < 2 || mpQ.state === 'active' || mpQ.idx >= mpQuests.length) return;
  mpQ.state = 'active'; mpQ.prog = 0; mpQ.taken = []; mpQ.aBy = null;
  broadcastMp(`Team quest started: ${activeMpQuest().title}`);
}
function completeMpQuest() {
  const q = activeMpQuest();
  mpQ = { idx: mpQ.idx + 1, state: 'none', prog: 0, taken: [], aBy: null, aT: 0 };
  broadcastMp(`Team quest complete: ${q.title} (${mpQ.idx}/${mpQuests.length})`, mpQ.idx);
  hostSyncTeamStart();   // a newcomer who arrived mid-quest is taken into account now
}
function hostMpHit(pid, i) {
  const q = activeMpQuest();
  if (net.mode !== 'host' || !q || mpQ.state !== 'active') return;
  if (q.t === 'collect') {
    if (mpQ.taken.includes(i)) return;
    mpQ.taken.push(i); mpQ.prog = mpQ.taken.length;
    if (mpQ.prog >= q.pts.length) completeMpQuest();
    else broadcastMp(`${mpItemName(q, i)} collected by ${nameOf(pid)} (${mpQ.prog}/${q.pts.length})`);
  } else if (q.t === 'sync2' || q.t === 'relay') {
    if (i === 0) { mpQ.aBy = pid; mpQ.aT = performance.now(); broadcastMp(`${nameOf(pid)} marked the first spot (${q.la})!`); }
    else if (!mpQ.aBy) broadcastMp(`Mark the first spot (${q.la}) first!`);
    else if (mpQ.aBy === pid) broadcastMp('A DIFFERENT player must take the second spot!');
    else if (q.t === 'sync2' && (performance.now() - mpQ.aT) / 1000 > q.win) { mpQ.aBy = null; broadcastMp('Too slow — the window closed. Try again!'); }
    else completeMpQuest();
  }
}
// a gathering does not wait for anyone off playing a sport
function gatherNeed() {
  let n = myActivity() ? 0 : 1;
  for (const rp of remotePlayers.values()) if (!rp.tgt || !rp.tgt.b) n++;
  return Math.max(2, n);
}
function playersInZone(x, z, r) {
  let n = Math.hypot(pos.x - x, pos.z - z) < r ? 1 : 0;
  for (const rp of remotePlayers.values())
    if (Math.hypot(rp.cur.x - x, rp.cur.z - z) < r) n++;
  return n;
}
// ground-level spot marker (ring + small floating orb) — replaces the old
// giant translucent pillars, which towered over the whole village
function makeSpotMarker(color, r) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 26),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6),
    new THREE.MeshBasicMaterial({ color }));
  orb.position.y = 1.15;
  g.add(orb);
  return g;
}

// ---- litter props for Ring Litter Patrol: a different piece of rubbish per spot ----
const litterMats = {
  bone:  new THREE.MeshLambertMaterial({ color: 0xeae4d2 }),
  card:  new THREE.MeshLambertMaterial({ color: 0xc9a271 }),
  glass: new THREE.MeshLambertMaterial({ color: 0x3f7a45 }),
  tin:   new THREE.MeshLambertMaterial({ color: 0xb9bfc6 }),
  plast: new THREE.MeshLambertMaterial({ color: 0xf2f2ef }),
  peel:  new THREE.MeshLambertMaterial({ color: 0xe3c34a }),
  flesh: new THREE.MeshLambertMaterial({ color: 0xf2e2b8 }),
  skin:  new THREE.MeshLambertMaterial({ color: 0xc0332e }),
  stalk: new THREE.MeshLambertMaterial({ color: 0x6a4a28 }),
  dark:  new THREE.MeshLambertMaterial({ color: 0x3a3a40 }),
};
function makeLitterMesh(kind) {
  const g = new THREE.Group();
  const put = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  switch (kind) {
    case 'apple core': // eaten to the middle: pale core, red ends, stalk on top
      put(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10), litterMats.flesh, 0, 0.16, 0);
      put(new THREE.CylinderGeometry(0.13, 0.06, 0.08, 10), litterMats.skin, 0, 0.28, 0);
      put(new THREE.CylinderGeometry(0.06, 0.13, 0.08, 10), litterMats.skin, 0, 0.04, 0);
      put(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6), litterMats.stalk, 0, 0.37, 0);
      break;
    case 'banana peel': // three strips splayed out from the stalk
      put(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6), litterMats.stalk, 0, 0.11, 0);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        put(new THREE.CylinderGeometry(0.018, 0.07, 0.34, 6), litterMats.peel,
            Math.cos(a) * 0.14, 0.05, Math.sin(a) * 0.14, Math.cos(a) * 1.35, 0, -Math.sin(a) * 1.35);
      }
      break;
    case 'fish skeleton': { // spine, ribs, skull and tail fin
      put(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), litterMats.bone, 0, 0.05, 0, 0, 0, Math.PI / 2);
      for (let i = -2; i <= 2; i++)
        put(new THREE.CylinderGeometry(0.011, 0.011, 0.17, 5), litterMats.bone, i * 0.075, 0.05, 0, Math.PI / 2, 0, 0);
      put(new THREE.SphereGeometry(0.06, 8, 6), litterMats.bone, 0.29, 0.06, 0);
      put(new THREE.ConeGeometry(0.09, 0.14, 4), litterMats.bone, -0.31, 0.05, 0, 0, 0, Math.PI / 2);
      break;
    }
    case 'bottle': // green glass, tipped over on its side
      put(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 10), litterMats.glass, 0, 0.09, 0, 0, 0, Math.PI / 2);
      put(new THREE.CylinderGeometry(0.045, 0.075, 0.1, 8), litterMats.glass, -0.2, 0.09, 0, 0, 0, Math.PI / 2);
      put(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 8), litterMats.glass, -0.31, 0.09, 0, 0, 0, Math.PI / 2);
      put(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8), litterMats.skin, -0.38, 0.09, 0, 0, 0, Math.PI / 2);
      break;
    case 'plastic fork':
      put(new THREE.BoxGeometry(0.3, 0.02, 0.055), litterMats.plast, 0.09, 0.02, 0);
      put(new THREE.BoxGeometry(0.07, 0.02, 0.11), litterMats.plast, -0.09, 0.02, 0);
      for (const tz of [-0.04, 0, 0.04])
        put(new THREE.BoxGeometry(0.12, 0.018, 0.022), litterMats.plast, -0.18, 0.02, tz);
      break;
    case 'knife':
      put(new THREE.BoxGeometry(0.17, 0.035, 0.05), litterMats.dark, 0.13, 0.03, 0);
      put(new THREE.BoxGeometry(0.28, 0.016, 0.075), litterMats.tin, -0.08, 0.025, 0);
      put(new THREE.ConeGeometry(0.038, 0.1, 4), litterMats.tin, -0.26, 0.025, 0, 0, Math.PI / 4, -Math.PI / 2);
      break;
    case 'pizza box': { // flat carton with the lid propped open, a crust left inside
      put(new THREE.BoxGeometry(0.5, 0.05, 0.5), litterMats.card, 0, 0.025, 0);
      const lid = put(new THREE.BoxGeometry(0.5, 0.04, 0.5), litterMats.card, 0, 0.19, -0.34, -1.15);
      lid.castShadow = true;
      put(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 6), litterMats.peel, 0.1, 0.07, 0.08, 0, 0, Math.PI / 2);
      break;
    }
    case 'can': // drinks can on its side, dented lid
      put(new THREE.CylinderGeometry(0.085, 0.085, 0.26, 12), litterMats.tin, 0, 0.085, 0, 0, 0, Math.PI / 2);
      put(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), litterMats.dark, 0.14, 0.085, 0, 0, 0, Math.PI / 2);
      put(new THREE.CylinderGeometry(0.088, 0.088, 0.07, 12), litterMats.skin, 0, 0.085, 0, 0, 0, Math.PI / 2);
      break;
    default:
      put(new THREE.SphereGeometry(0.12, 8, 6), litterMats.card, 0, 0.12, 0);
  }
  const look = { 'apple core': 'core', 'banana peel': 'banana', 'fish skeleton': 'fishbone', bottle: 'bottle', 'plastic fork': 'fork', knife: 'knife', 'pizza box': 'pizza', can: 'can' }[kind];
  return look ? newLook(g, look) : g;
}
// ---- distinct pickup props for the other team-quest collectibles, so nothing
// on the ground is left as a plain floating orb ----
// Curled paper streamer: one long ribbon coiled along the ground
function makeStreamerMesh(color) {
  const g = new THREE.Group();
  const coil = (turns, length, r, tone, x, z, turn) => {
    const n = turns * 14, P = [], I = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = t * turns * Math.PI * 2, k = r * (0.65 + 0.35 * Math.sin(t * Math.PI));
      const sag = Math.sin(t * 5) * 0.03;
      for (const side of [-0.5, 0.5]) P.push((t - 0.5) * length + side * 0.045, k + 0.006 - Math.cos(a) * k, Math.sin(a) * k + sag);
      if (i < n) { const j = i * 2; I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setIndex(I);
    geo.computeVertexNormals();
    addPart(g, geo, new THREE.MeshLambertMaterial({ color: tone, side: THREE.DoubleSide }), x, 0, z, 0, turn, 0);
  };
  coil(5, 0.55, 0.065, color, 0, 0, 0.2);
  coil(3, 0.3, 0.045, new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.55), 0.04, 0.14, -0.6);
  return newLook(g, 'streamer', [color]);
}
function makeConfettiBagMesh() {
  // a cinched cloth pouch with a knotted neck, spilling a few flecks of confetti
  const g = new THREE.Group();
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshLambertMaterial({ color: 0xd9c090 }));
  sack.scale.set(1, 0.85, 1);
  sack.position.y = 0.14;
  sack.castShadow = true;
  g.add(sack);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.08, 8), new THREE.MeshLambertMaterial({ color: 0xb08a54 }));
  neck.position.y = 0.26;
  g.add(neck);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 5, 8), new THREE.MeshLambertMaterial({ color: 0x8a5a2a }));
  tie.position.y = 0.29;
  tie.rotation.x = Math.PI / 2;
  g.add(tie);
  const flecks = [0xd93030, 0x40c8e0, 0xffd435, 0x4a9c4a, 0xd94aa8];
  for (let i = 0; i < 5; i++) {
    const fleck = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.03), new THREE.MeshLambertMaterial({ color: flecks[i] }));
    fleck.position.set(Math.cos(i * 1.5) * 0.2, 0.008, Math.sin(i * 1.5) * 0.2);
    fleck.rotation.y = i;
    g.add(fleck);
  }
  return newLook(g, 'confetti');
}
function makeBuntingRollMesh() {
  // a partly-unrolled string of triangular pennants
  const g = new THREE.Group();
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), new THREE.MeshLambertMaterial({ color: 0xe8dcc0 }));
  roll.rotation.z = Math.PI / 2;
  roll.position.y = 0.06;
  roll.castShadow = true;
  g.add(roll);
  const flagColors = [0xd93030, 0xffd435, 0x40c8e0, 0x4a9c4a, 0xd94aa8];
  for (let i = 0; i < flagColors.length; i++) {
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 3), new THREE.MeshLambertMaterial({ color: flagColors[i] }));
    flag.rotation.z = -Math.PI / 2;
    flag.rotation.y = Math.PI / 2;
    flag.position.set(0.1 + i * 0.1, 0.02, 0);
    g.add(flag);
  }
  return newLook(g, 'bunting');
}
function makeRosetteMesh(color = 0xd93030) {
  // a pleated prize rosette with two ribbon tails
  const g = new THREE.Group();
  const pleats = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14, 1, false),
                                new THREE.MeshLambertMaterial({ color }));
  pleats.castShadow = true;
  g.add(pleats);
  const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 12), new THREE.MeshLambertMaterial({ color: 0xd9b23c }));
  medal.position.y = 0.02;
  g.add(medal);
  for (const tx of [-0.045, 0.045]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.01), new THREE.MeshLambertMaterial({ color }));
    tail.position.set(tx, -0.1, 0.11);
    tail.rotation.x = -0.25;
    tail.rotation.z = tx > 0 ? 0.15 : -0.15;
    g.add(tail);
  }
  g.rotation.x = Math.PI / 2;
  g.position.y = 0.1;
  return newLook(g, 'rosette', [color], { turn: [-Math.PI / 2, 0, 0] });
}
function makeFestivalFlagMesh(color = 0xd93030) {
  // a small pennant planted on a stick
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.55, 6), mat.woodD);
  pole.position.y = 0.275;
  pole.castShadow = true;
  g.add(pole);
  const flag = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 3), new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  flag.rotation.z = -Math.PI / 2;
  flag.rotation.x = Math.PI / 2;
  flag.position.set(0.11, 0.46, 0);
  g.add(flag);
  return newLook(g, 'festflag', [color]);
}
function makeOilJarMesh() {
  // a squat corked jar, amber oil visible through the neck
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.2, 10), new THREE.MeshLambertMaterial({ color: 0x8a6a44 }));
  body.position.y = 0.1;
  body.castShadow = true;
  g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.06, 10), new THREE.MeshLambertMaterial({ color: 0x8a6a44 }));
  neck.position.y = 0.23;
  g.add(neck);
  const oil = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 10), new THREE.MeshLambertMaterial({ color: 0xd98a1e }));
  oil.position.y = 0.27;
  g.add(oil);
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.05, 8), new THREE.MeshLambertMaterial({ color: 0xc9a271 }));
  cork.position.y = 0.31;
  g.add(cork);
  return newLook(g, 'oiljar');
}
function makeFestivalBannerMesh() {
  // a banner strung between two short poles, planted on the ground
  const g = new THREE.Group();
  for (const px of [-0.32, 0.32]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6), mat.woodD);
    pole.position.set(px, 0.31, 0);
    pole.castShadow = true;
    g.add(pole);
  }
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.015), new THREE.MeshLambertMaterial({ color: 0xd93860 }));
  cloth.position.set(0, 0.46, 0);
  cloth.castShadow = true;
  g.add(cloth);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.017), new THREE.MeshLambertMaterial({ color: 0xffd435 }));
  stripe.position.set(0, 0.46, 0);
  g.add(stripe);
  return newLook(g, 'banner');
}
// Round paper lantern, blown over on its side
function makePaperLanternMesh(color) {
  const g = new THREE.Group(), lamp = new THREE.Group();
  const gold = lambert(0xe0b040), rib = lambert(new THREE.Color(color).multiplyScalar(0.62));
  addPart(lamp, new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshBasicMaterial({ color })).scale.y = 0.85;
  for (const [y, r] of [[-0.1, 0.188], [0, 0.222], [0.1, 0.188]])
    addPart(lamp, new THREE.TorusGeometry(r, 0.008, 5, 20), rib, 0, y, 0, Math.PI / 2, 0, 0);
  for (const y of [-0.19, 0.19]) addPart(lamp, new THREE.CylinderGeometry(0.09, 0.09, 0.045, 12), gold, 0, y, 0);
  addPart(lamp, new THREE.TorusGeometry(0.06, 0.009, 5, 12, Math.PI), gold, 0, 0.21, 0);
  addPart(lamp, new THREE.ConeGeometry(0.035, 0.16, 7), gold, 0, -0.3, 0);
  lamp.position.y = 0.23;
  lamp.rotation.z = 1.15;
  g.add(lamp);
  return newLook(g, 'paperlantern', [color]);
}
// the name shown on the prompt and in the "collected by" message
function mpItemName(q, i) { return (q.items && q.items[i]) || q.item; }

function rebuildMpOrbs() {
  for (const o of mpOrbs) scene.remove(o);
  mpOrbs.length = 0;
  const q = activeMpQuest();
  if (!q || mpQ.state !== 'active') return;
  const pillar = (x, z, color) => {
    const m = makeSpotMarker(color, 1.1);
    m.position.set(x, paveLift(x, z), z);
    scene.add(m); mpOrbs.push(m);
  };
  if (q.t === 'gather') pillar(q.x, q.z, 0x40e0a0);
  if (q.t === 'sync2' || q.t === 'relay') { pillar(q.a[0], q.a[1], 0x40c8e0); pillar(q.b[0], q.b[1], 0xff9440); }
  if (q.t === 'collect')
    for (let i = 0; i < q.pts.length; i++) {
      if (mpQ.taken.includes(i)) continue;
      let orb, y = 0;
      const flagColors = [0xd93030, 0xffd435, 0x40c8e0, 0x4a9c4a, 0xd94aa8, 0xff9440];
      switch (q.item) {
        case 'mushroom': // a real purple toadstool, not a floating orb
          orb = makeMushroomMesh(0x9a4fc8, 2.6, true);
          break;
        case 'litter': // a different piece of rubbish at every spot
          orb = makeLitterMesh(mpItemName(q, i));
          orb.scale.setScalar(1.7);
          break;
        case 'lost lantern':
          orb = makePaperLanternMesh([0xf04838, 0xff9430, 0xffd040, 0xf070a8, 0x58c8d8][i % 5]);
          orb.scale.setScalar(1.6);
          break;
        case 'streamer':
          orb = makeStreamerMesh(flagColors[i % flagColors.length]);
          orb.scale.setScalar(1.6);
          break;
        case 'confetti bag':
          orb = makeConfettiBagMesh();
          orb.scale.setScalar(1.6);
          break;
        case 'bunting roll':
          orb = makeBuntingRollMesh();
          orb.scale.setScalar(1.6);
          break;
        case 'rosette':
          orb = makeRosetteMesh(flagColors[i % flagColors.length]);
          orb.scale.setScalar(2);
          y = 0.3;
          break;
        case 'festival flag':
          orb = makeFestivalFlagMesh(flagColors[i % flagColors.length]);
          orb.scale.setScalar(1.4);
          break;
        case 'lantern oil jar':
          orb = makeOilJarMesh();
          orb.scale.setScalar(1.8);
          break;
        case 'festival banner':
          orb = makeFestivalBannerMesh();
          orb.scale.setScalar(1.3);
          break;
        default:
          orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6),
                               new THREE.MeshBasicMaterial({ color: 0xffd435 }));
          y = 0.6;
      }
      orb.position.set(q.pts[i][0], y + paveLift(...q.pts[i]), q.pts[i][1]);
      orb.rotation.y = i * 0.9;
      scene.add(orb); mpOrbs.push(orb);
    }
}
function mpProgressText() {
  const q = activeMpQuest();
  if (!q) return '';
  if (q.t === 'gather') return `${playersInZone(q.x, q.z, q.r)}/${gatherNeed()} players in the zone`;
  if (q.t === 'collect') return `${mpQ.prog}/${q.pts.length} collected`;
  return mpQ.aBy ? `First spot marked by ${nameOf(mpQ.aBy)} — a different player to the second spot!`
                 : `Mark the first spot (${q.la}).`;
}
function mpQuestHTML() {
  let h = '<p class="sect">Team quests (multiplayer)</p>';
  if (playerCount() < 2) return h + '<p class="empty">Waiting for more players to join...</p>';
  if (mpQ.idx >= mpQuests.length) return h + `<p class="empty">All ${mpQuests.length} team quests complete — what a crew!</p>`;
  const q = activeMpQuest();
  if (mpQ.state !== 'active')
    return h + `<p class="empty">Next: <b>${q.title}</b> (${mpQ.idx + 1}/${mpQuests.length}) — start it at the team board by the plaza.</p>`;
  return h + `<div class="quest"><h3>${q.title}</h3><p>${q.desc}</p><p class="status">${mpProgressText()}</p></div>`;
}

// ---- 5 competitive minigames (started at the coloured posts by the stage) ----
// bounds: invisible fence (world AABB) that keeps racers inside the course
const minigames = [
  { title: 'Maze Race', t: 'seq', spawn: [49, -34], seq: [[49, -47]], hint: 'First to the maze heart wins!',
    bounds: { x0: 36, x1: 70, z0: -68, z1: -31 } }, // fits the whole 15x15 hedge maze (x 38..68, z -36..-66)
  { title: 'Ring Run', t: 'seq', spawn: [0, -26], seq: [[28, -28], [28, 28], [-28, 28], [-28, -28], [0, -28]], hint: 'Race the inner ring, corner to corner!',
    bounds: { x0: -33, x1: 33, z0: -33, z1: 33 } },
  // coins respawn somewhere else the moment they are grabbed, so the round always
  // runs the full minute — the score is simply how many you collected
  { title: 'Coin Scramble', t: 'scatter', spawn: [0, 0], count: 10, dur: 60, hint: 'How many coins can you grab in 60 seconds?',
    bounds: { x0: -19, x1: 19, z0: -19, z1: 19 } },
  { title: 'Lamplighter Dash', t: 'seq', spawn: [0, 0], seq: [[-8, -8], [8, -8], [-8, 8], [8, 8]], hint: 'Touch all four lamps — fastest wins!',
    bounds: { x0: -13, x1: 13, z0: -13, z1: 13 } },
  // A hurdle course laid out for the race and cleared away afterwards. `course`
  // runs west to east along z, with [distance from the start, height] hurdles —
  // a running jump peaks at 1.56m, so nothing here is taller than 1.0.
  // An 84m course on the open grass north-east of the plaza, folded into a Z so
  // it fits: east, left up the short leg, then west again. `path` is the racing
  // line and `bars` are distances along it, so hurdles land square to whichever
  // leg they sit on. Legs are axis-aligned — the hurdle colliders are AABBs.
  // Hurdles sit 7m apart (a running jump covers about 6m) and none is placed on
  // a corner; the checkpoints are the two corners plus the finish, so the turns
  // have to be run rather than cut.
  { title: 'Hurdle Dash', t: 'seq',
    course: { path: [[110, 88], [146, 88], [146, 102], [112, 102]], lane: 3.2,
      bars: [[8, 0.5], [15, 0.7], [22, 0.55], [29, 0.85], [41, 0.6],
             [57, 0.75], [64, 0.9], [71, 0.65], [78, 1.0]] },
    spawn: [110, 88], seq: [[146, 88], [146, 102], [112, 102]], cpR: 3,
    hint: 'Nine hurdles, two hard turns — fastest to the finish wins!',
    bounds: { x0: 104, x1: 154, z0: 82, z1: 108 } },
  // a full lap of the outer ring road, at the wheel. Every racer is handed their
  // own car on the start grid; checkpoints sit on the road's centre line, in the
  // same direction the AI traffic flows (east along the south road first).
  // Race up the boulder hill. Boulders roll the whole time (see updateHill) and
  // a hit sends you back to the foot, so the fastest line is not always the
  // straightest one.
  { title: 'Boulder Climb', t: 'seq', hill: true, spawn: [HILL.foot[0], HILL.foot[1]],
    seq: [[HILL.x, HILL.z]], cpR: 3.2,
    hint: 'First to the summit — mind the boulders!',
    bounds: { x0: HILL.x - HILL.baseHalf - 10, x1: HILL.x + HILL.baseHalf + 10,
              z0: HILL.z - HILL.baseHalf - 10, z1: HILL.z + HILL.baseHalf + 10 } },
  // abreast: how many cars fit side by side on the start line (the road is 6m wide)
  { title: 'Ring Road Lap', t: 'seq', car: true, cpR: 5, spawn: [0, -74], startYaw: Math.PI / 2, abreast: 3,
    seq: [[74, -74], [74, 0], [74, 74], [0, 74], [-72, 74], [-72, 0], [-72, -74], [0, -74]],
    hint: 'One lap of the ring road — fastest time wins!',
    bounds: { x0: -84, x1: 86, z0: -86, z1: 86 } },
];
const MG_OFFS = [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4], [1.4, 1.4], [-1.4, -1.4], [1.4, -1.4]];
let mg = null;
function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t2 = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t2 = t2 + Math.imul(t2 ^ t2 >>> 7, 61 | t2) ^ t2;
    return ((t2 ^ t2 >>> 14) >>> 0) / 4294967296;
  };
}
function reqMg(i) {
  if (!net.mode || playerCount() < 2) { toast('Minigames need at least 2 players — host or join a game!'); return; }
  reqActivity('mg', i);
}
function mgLaunch(w, d) {
  const def = minigames[w.id];
  mg = { def, g: w.id, phase: 'intro', cd: 3.99, step: 0, seed: d.seed, myScore: 0,
         spawnIdx: Math.max(0, d.order.indexOf(myId())), coins: [], beacon: null,
         tally: {}, gen: new Array(def.count || 0).fill(0), props: null, tempCars: null,
         callClock: def.dur || 0, nextCall: 30, finishes: [],
         party: d.order.slice(), sid: d.sid, lead: d.lead,
         goAt: performance.now() + 3990 };   // the start by the clock, the same moment for everyone
  mgBegin();
}
// Someone has walked out or lost their connection
function mgPlayerGone(d) {
  mg.lead = d.lead;
  mg.party = mg.party.filter(id => id !== d.id);
  const car = (mg.tempCars || []).find(c => c.driver === d.id);
  if (car) { removeWorldCar(car); mg.tempCars.splice(mg.tempCars.indexOf(car), 1); }
  toast(`${d.name} left ${mg.def.title}.`);
  if (!isLead(mg) || mg.party.length > 1) return;
  leadEndMg(`${mg.def.title} over — everyone else left.`);
}
function leadEndMg(msg) {
  sesSend(mg, { t: 'mgEnd', msg });
  mgFinish(msg);
}

// Put away any panel that is open before something shared takes the screen
function closeAllPanels() {
  for (const id of ['wardrobe', 'wardrobePreview', 'fixtures', 'salon', 'boutique', 'carbox', 'carboxPreview', 'scoreboard',
                    'statueBuild', 'lockPick', 'springGate', 'photoView', 'lettersView'])
    document.getElementById(id).style.display = 'none';
  sbOpen = scoreboardOpen = LOCK.open = GATE.open = PHOTO.open = LETTERS_STATE.open = false;
  uiOpen = false;
}

// ---- minigame intro overlay: rules + picture, with Ready and Quit (see sessions.js) ----
const mgIntroEl = document.getElementById('mgIntro');

function drawMgGraphic(def) {
  const cv = document.getElementById('mgIntroCanvas');
  const c = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  c.fillStyle = '#9ec8e8'; c.fillRect(0, 0, W, H);            // sky
  c.fillStyle = '#7aa86a'; c.fillRect(0, H * 0.58, W, H * 0.42); // grass
  const runner = (x, y) => {
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y - 24, 6, 0, Math.PI * 2); c.stroke();
    c.beginPath();
    c.moveTo(x, y - 18); c.lineTo(x, y - 4);
    c.moveTo(x, y - 14); c.lineTo(x + 10, y - 8);
    c.moveTo(x, y - 14); c.lineTo(x - 8, y - 18);
    c.moveTo(x, y - 4); c.lineTo(x + 9, y + 4);
    c.moveTo(x, y - 4); c.lineTo(x - 9, y + 2);
    c.stroke();
  };
  const racecar = (x, y) => {
    c.fillStyle = '#d94848';
    c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x - 20, y - 9);
    c.lineTo(x - 6, y - 9); c.lineTo(x + 1, y - 17); c.lineTo(x + 13, y - 17);
    c.lineTo(x + 17, y - 9); c.lineTo(x + 22, y - 9); c.lineTo(x + 22, y); c.closePath(); c.fill();
    c.fillStyle = '#2a2a2a';
    for (const wx of [x - 12, x + 13]) { c.beginPath(); c.arc(wx, y, 5, 0, Math.PI * 2); c.fill(); }
  };
  if (def.hill) {    // stepped hill with boulders coming down and a climber below
    const baseY = H * 0.92, peak = H * 0.2, x0 = 60, x1 = W - 60;
    for (let t = 0; t < 8; t++) {
      const f = t / 8, nf = (t + 1) / 8;
      c.fillStyle = t % 3 === 2 ? '#6f7a63' : '#5f8a48';
      const y = baseY - (baseY - peak) * f, h = (baseY - peak) / 8;
      const w0 = (x1 - x0) / 2 * (1 - f), w1 = (x1 - x0) / 2 * (1 - nf);
      c.beginPath();
      c.moveTo(W / 2 - w0, y); c.lineTo(W / 2 + w0, y);
      c.lineTo(W / 2 + w1, y - h); c.lineTo(W / 2 - w1, y - h);
      c.closePath(); c.fill();
    }
    c.fillStyle = '#ffb040';                                  // the watchfire on top
    c.beginPath(); c.moveTo(W / 2, peak - 16); c.lineTo(W / 2 + 9, peak); c.lineTo(W / 2 - 9, peak);
    c.closePath(); c.fill();
    c.fillStyle = '#7a6a58';                                  // boulders bouncing down
    for (const [bx, by, br] of [[W / 2 - 46, baseY - 62, 11], [W / 2 + 34, baseY - 40, 9], [W / 2 + 62, baseY - 12, 12]]) {
      c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fill();
    }
    runner(34, baseY - 4);
  } else if (def.course) {
    // the course seen from above, so the turns are obvious before you set off
    const path = def.course.path;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [px, pz] of path) {
      minX = Math.min(minX, px); maxX = Math.max(maxX, px);
      minZ = Math.min(minZ, pz); maxZ = Math.max(maxZ, pz);
    }
    const pad = 34, k = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxZ - minZ));
    const px = x => pad + (x - minX) * k, pz = z => pad + (z - minZ) * k;
    c.strokeStyle = '#e8e2d0'; c.lineWidth = 15; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath();
    path.forEach(([x, z], i) => (i ? c.lineTo(px(x), pz(z)) : c.moveTo(px(x), pz(z))));
    c.stroke();
    c.strokeStyle = '#d94848'; c.lineWidth = 4;    // hurdles, square across the lane
    for (const [d] of def.course.bars) {
      const p = coursePoint(path, d);
      c.save();
      c.translate(px(p.x), pz(p.z));
      c.rotate(-Math.atan2(p.dz, p.dx));
      c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 8); c.stroke();
      c.restore();
    }
    c.fillStyle = '#ff70e8';                       // the two corners and the finish
    for (let i = 1; i < path.length; i++) {
      c.beginPath(); c.arc(px(path[i][0]), pz(path[i][1]), 6, 0, Math.PI * 2); c.fill();
    }
    runner(px(path[0][0]) - 4, pz(path[0][1]) + 6);
    c.fillStyle = '#2a2a2a'; c.font = 'bold 12px Georgia'; c.textAlign = 'left';
    c.fillText('start', px(path[0][0]) - 16, pz(path[0][1]) + 24);
  } else if (def.t === 'scatter') {
    for (let i = 0; i < 11; i++) { // scattered coins
      const x = 60 + (i * 71) % 250, y = H * 0.6 + 10 + (i * 37) % 42;
      c.fillStyle = '#f0c030';
      c.beginPath(); c.ellipse(x, y, 9, 6, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#a87818'; c.lineWidth = 1.5; c.stroke();
    }
    // stopwatch
    c.fillStyle = '#f0f0f0'; c.beginPath(); c.arc(292, 40, 22, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#2a2a2a'; c.fillRect(288, 10, 8, 6);
    c.font = 'bold 13px Georgia'; c.textAlign = 'center'; c.fillText('60s', 292, 45);
    runner(34, H * 0.62 + 26);
  } else {
    const n = def.seq.length, y = H * 0.62, x0 = 84, x1 = W - 52;
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; c.setLineDash([7, 7]);
    c.beginPath(); c.moveTo(40, y); c.lineTo(x1, y); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < n; i++) { // numbered checkpoints along the course
      const x = n === 1 ? x1 : x0 + (x1 - x0) * (i / (n - 1));
      c.fillStyle = '#ff70e8'; c.beginPath(); c.arc(x, y, 13, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.stroke();
      c.font = 'bold 14px Georgia'; c.fillStyle = '#ffffff'; c.textAlign = 'center';
      c.fillText(String(i + 1), x, y + 5);
    }
    // chequered finish flag past the last checkpoint
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x1 + 18, y - 2); c.lineTo(x1 + 18, y - 46); c.stroke();
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 4; s++) {
        c.fillStyle = (r + s) % 2 ? '#2a2a2a' : '#ffffff';
        c.fillRect(x1 + 18 + s * 6, y - 46 + r * 6, 6, 6);
      }
    if (def.car) racecar(40, y); else runner(36, y);
  }
}

function showMgIntro(def) {
  uiOpen = true;
  document.exitPointerLock();
  document.getElementById('mgIntroTitle').textContent = def.title;
  document.getElementById('mgIntroDesc').textContent = def.hint;
  document.getElementById('mgIntroHow').textContent = touchWords((def.t === 'scatter'
    ? 'Coins are scattered around the plaza, and every one you grab pops back up somewhere else. Collect as many as you can before the 60 seconds are up — the biggest haul wins.'
    : def.course
    ? 'Eighty-four metres, nine hurdles and two hard left turns. Tap Space to jump — the bars get taller as you go, and running into one stops you dead. Round both corner rings on the way; the pink ring always marks your next one. First to the finish wins.'
    : def.hill
    ? 'Climb the terraces to the watchfire at the summit. Boulders come down the slope the whole way — one hit and you wake up at the bottom and start again. First to the top wins.'
    : 'Race through every checkpoint in order — the glowing pink ring (and the pink dot on your minimap) marks the next one. First player to the finish wins.')
    + (def.car
       ? ' You start at the wheel of your own car on the grid — stay on the asphalt, the whole lap is on the ring road.'
       : ' You will be teleported to the start, and an invisible fence keeps everyone inside the course.'));
  drawMgGraphic(def);
  if (def.hill) warmBoulders();
  mgIntroEl.style.display = 'block';
}
function mgBegin() {
  if (!mg || mg.phase !== 'intro') return;
  mg.phase = 'count';
  mg.cd = 3.99;
  toast(`${mg.def.title} — everyone is ready!`);
  // teleport to the start line right as the countdown begins, not once it ends,
  // so players spend the 3-2-1 looking at the course instead of walking to it
  riding = null;
  // get off whatever we were on before the countdown teleports us to the line
  if (typeof horse !== 'undefined' && horse) dismountHorse();
  if (typeof rowing !== 'undefined' && rowing) leaveBoat();
  if (typeof swimming !== 'undefined' && swimming) swimming = false;
  if (typeof ferry !== 'undefined' && ferry) leaveFerry();
  if (mg.def.car) mgGridStart();
  else {
    if (driving) { playerCar.speed = 0; driving = false; freeMyCar(); }
    const off = MG_OFFS[mg.spawnIdx % MG_OFFS.length];
    pos.set(mg.def.spawn[0] + off[0], PLAYER.height + 0.2, mg.def.spawn[1] + off[1]);
    vel.y = 0;
    if (mg.def.course) {   // face down the first leg, not wherever you happened to be looking
      const p = coursePoint(mg.def.course.path, 0);
      yaw = Math.atan2(-p.dx, -p.dz);
      pitch = 0;
    }
  }
  mgMakeTargets();
}
// Clear the ring road for a race. The AI gives way to any world car within 8m
// ahead of it, so five race cars on the ring would freeze traffic solid — and a
// stopped bus is a wall. Inner-ring traffic keeps running; the race never goes there.
// The park loop shares the ring's east side, so routes that overlap it clear too.
function usesRingRoad(R) {
  const near = (a, b) => Math.abs(a - b) < 6;
  return R === ROAD ||
    ((near(R.x0, ROAD.x1) || near(R.x1, ROAD.x0) || near(R.x0, ROAD.x0) || near(R.x1, ROAD.x1)) && R.z0 < ROAD.z1 && R.z1 > ROAD.z0) ||
    ((near(R.z0, ROAD.z1) || near(R.z1, ROAD.z0) || near(R.z0, ROAD.z0) || near(R.z1, ROAD.z1)) && R.x0 < ROAD.x1 && R.x1 > ROAD.x0);
}
// Only the race cars may be on the course, on everybody's screen. Whoever is racing
// is shown none of the village's own cars. For the rest of the lobby those standing on
// the ring road are out of the way too, but nobody has a car taken from under them, or
// the bus they are on: they drive on, and the racers neither see nor touch them.
// It is worked out from who is racing at the moment, so however the race ends, for one
// or for all, everything is back where it was.
let roadShut = false, roadTold = false;
function inCarRace() { return !!mg && !!mg.tempCars && driving; }
function onRingRoad(c) {
  const dx = Math.max(ROAD.x0 - c.x, c.x - ROAD.x1), dz = Math.max(ROAD.z0 - c.z, c.z - ROAD.z1);
  return dx < 6 && dz < 6 && Math.max(dx, dz) > -6;
}
function roadTick() {
  const racing = !!mg && !!mg.tempCars, was = roadShut;
  let shut = racing;
  for (const rp of remotePlayers.values()) if (rp.tgt && rp.tgt.b === MG_PLACES[6].key) shut = true;
  if (!shut && !was) return;
  roadShut = shut;
  if (!shut || !was) roadTold = false;
  for (const c of worldCars) {
    const away = shut && !c.temp && (racing || (!c.driver && c !== playerCar && onRingRoad(c)));
    if (away !== !!c.away) setCarAway(c, away);
  }
  vehicles.forEach((v, i) => {
    if (!v.route || !usesRingRoad(v.route.R)) return;
    let aboard = v === riding;
    if (!racing) for (const rp of remotePlayers.values()) if (rp.tgt && rp.tgt.m === 2 && rp.tgt.bi === i) aboard = true;
    v.hidden = shut && !aboard;
    v.mesh.visible = !v.hidden;
  });
  if (shut && !racing && !roadTold && driving && onRingRoad(playerCar)) {
    roadTold = true;
    toast('There is a race on the ring road. The racers cannot see your car: they drive straight through it.');
  }
  // nobody is left inside a car that has come back
  if (!shut && !driving && !riding && !horse && pos.y < 2.8)
    for (const c of worldCars) if (!c.away && ownBoxes(pos.x, pos.z).includes(c.obstacle)) { stepOff(c.x, c.z, c.yaw); break; }
}
// Car races put a brand-new sports car on the grid for every racer, rather than
// borrowing the village's cars: nobody can be left on foot because someone else
// is out driving, and everyone gets the same machine. Every device builds the
// same grid in party order, so worldCars indices still line up across the wire.
// The cars are taken back out of the world when the race ends.
function mgGridStart() {
  const def = mg.def;
  if (driving) { playerCar.speed = 0; driving = false; freeMyCar(); } // park the village car first
  riding = null;
  // side by side on the line; more than fit across the road go in rows behind,
  // each row centred, so a short one looks through the gaps of the one in front
  mg.tempCars = mg.party.map((id, k) => {
    const row = Math.floor(k / def.abreast), n = Math.min(def.abreast, mg.party.length - row * def.abreast);
    const c = addWorldCar('sports', def.spawn[0] - 4 - row * 5,
                          def.spawn[1] + (k % def.abreast - (n - 1) / 2) * 2.2, def.startYaw);
    c.temp = true;
    c.driver = id;   // assigned by start number: no scramble, no contention
    return c;
  });
  const mine = mg.tempCars[mg.spawnIdx];
  playerCar = mine;
  driving = true;
  yaw = mine.yaw + Math.PI; // look down the road, the way the car points
  pitch = 0;
  pos.set(mine.x, carEyeY(mine.type), mine.z);
  vel.y = 0;
  roadTick();
  toast('W / S — drive · A / D — steer');
}
// take the grid back out of the world once the race is over
function mgClearRaceCars() {
  if (!mg || !mg.tempCars) return;
  for (const c of mg.tempCars) {
    if (playerCar === c) {   // step out where there is room, rather than inside the car
      stepOff(c.x, c.z, c.yaw);
      driving = false;
      playerCar = null;
    }
    removeWorldCar(c);
  }
  mg.tempCars = null;
}
// Walk `dist` metres along a course path: where you are, and which way you face.
// Returns the leg direction as a unit vector so hurdles can be laid square to it.
function coursePoint(path, dist) {
  let d = dist;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (d <= len || i === path.length - 2) {
      const t = len ? d / len : 0;
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t,
               dx: (bx - ax) / len, dz: (bz - az) / len };
    }
    d -= len;
  }
}
function courseLength(path) {
  let n = 0;
  for (let i = 0; i < path.length - 1; i++)
    n += Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
  return n;
}
// Build the hurdles: a painted bar on two posts, solid up to its own height, so
// you have to jump rather than walk through. Each one is turned to face along
// the leg it stands on. Removed again at cleanup.
function mgBuildCourse(c) {
  mg.props = [];
  const barMats = [new THREE.MeshLambertMaterial({ color: 0xd94848 }),
                   new THREE.MeshLambertMaterial({ color: 0xf0f0f0 })];
  const hw = c.lane;
  for (const [d, h] of c.bars) {
    const p = coursePoint(c.path, d);
    const g = new THREE.Group();
    for (const sz of [-hw, hw]) {                       // uprights
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.1, 0.12), mat.woodD);
      post.position.set(0, (h + 0.1) / 2, sz);
      post.castShadow = true;
      g.add(post);
    }
    for (let i = 0; i < 4; i++) {                       // striped bar across the lane
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, hw / 2), barMats[i % 2]);
      seg.position.set(0, h, -hw + hw / 4 + i * (hw / 2));
      seg.castShadow = true;
      g.add(seg);
    }
    newLook(g, 'hurdle', [h, hw * 2], { turn: [0, Math.PI / 2, 0], far: 60 });
    g.position.set(p.x, 0, p.z);
    g.rotation.y = Math.atan2(p.dx, p.dz) + Math.PI / 2;   // bar square across the leg
    scene.add(g);
    // legs are axis-aligned, so the rotated hurdle still has an exact AABB
    const alongX = Math.abs(p.dx) > 0.5;
    mg.props.push({ group: g,
      obs: addObstacle(p.x, p.z, alongX ? 0.2 : hw, alongX ? hw : 0.2, 0, h + 0.08) });
  }
  // low kerbs down both sides of every leg, so the course reads as a track
  const kerbM = new THREE.MeshLambertMaterial({ color: 0xe8e2d0 });
  for (let i = 0; i < c.path.length - 1; i++) {
    const [ax, az] = c.path[i], [bx, bz] = c.path[i + 1];
    const len = Math.hypot(bx - ax, bz - az) + (hw + 0.6) * 2; // overrun to close the corners
    const yaw = Math.atan2(bx - ax, bz - az);
    for (const side of [-1, 1]) {
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, len), kerbM);
      k.position.set((ax + bx) / 2 + Math.cos(yaw) * side * (hw + 0.6), 0.06,
                     (az + bz) / 2 - Math.sin(yaw) * side * (hw + 0.6));
      k.rotation.y = yaw;
      scene.add(k);
      mg.props.push({ group: k, obs: null }); // decorative: you can run over the kerb
    }
  }
}
function mgMakeTargets() {
  if (mg.def.course) mgBuildCourse(mg.def.course);
  if (mg.def.t === 'seq') {
    mg.beacon = makeSpotMarker(0xff70e8, mg.def.cpR || 2.4);
    mg.beacon.position.set(mg.def.seq[0][0], 0, mg.def.seq[0][1]);
    scene.add(mg.beacon);
  } else {
    const rng = mulberry(mg.seed);
    const gold = new THREE.MeshLambertMaterial({ color: 0xf0c030 });
    for (let i = 0; i < mg.def.count; i++) {
      const [cx2, cz2] = coinSpot(rng);
      const mesh = newLook(new THREE.Group().add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 12), gold)), 'coin');
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(cx2, 0.55, cz2);
      scene.add(mesh);
      mg.coins.push({ x: cx2, z: cz2, mesh, taken: false, sent: false });
    }
  }
}
// a random spot on the plaza for a coin. The host picks respawn spots and tells
// everyone, so all devices agree; the seeded rng only lays out the opening set.
function coinSpot(rnd = Math.random) {
  const a = rnd() * Math.PI * 2, r = 4.5 + rnd() * 13;
  return [Math.cos(a) * r, Math.sin(a) * r];
}
// keep a fresh coin away from whoever just grabbed one, so nobody can farm one spot
function coinRespawnSpot() {
  const here = [[pos.x, pos.z], ...[...remotePlayers.values()].map(r => [r.cur.x, r.cur.z])];
  let best = coinSpot(), bestD = -1;
  for (let k = 0; k < 8; k++) {
    const [x, z] = k ? coinSpot() : best;
    let d = Infinity;
    for (const [px, pz] of here) d = Math.min(d, Math.hypot(x - px, z - pz));
    if (d > bestD) { best = [x, z]; bestD = d; }
    if (bestD > 6) break;
  }
  return best;
}
function coinRespawn(i, x, z) {
  const c = mg && mg.coins[i];
  if (!c) return;
  mg.gen[i]++; // every device bumps the slot together, so claims stay comparable
  c.x = x; c.z = z; c.taken = false; c.sent = false;
  if (c.mesh) { c.mesh.position.set(x, 0.55, z); c.mesh.visible = true; }
}
function mgCleanup() {
  if (!mg) return;
  if (mg.def.car) mgClearRaceCars();       // the road is given back in roadTick
  for (const p of mg.props || []) {        // hurdles are only there for the race
    scene.remove(p.group);
    if (p.obs) removeObstacle(p.obs);
  }
  mg.props = null;
  closePauseMenu(false);   // whoever takes the screen next asks for the mouse back
  if (mg.beacon) scene.remove(mg.beacon);
  for (const c of mg.coins) if (c.mesh) scene.remove(c.mesh);
  const { sid, leaving } = mg;
  mg = null;
  sesAsk({ t: leaving ? 'sesQuit' : 'sesOver', sid });
}
function mgFinish(msg) {
  // ending it from the pause menu leaves nobody holding the mouse: take it back
  const wasPaused = !!(mg && mg.paused);
  if (mg && mg.def.t === 'scatter' && mg.myScore > 0) recordOwnScore(mg.g, mg.myScore);
  mgCleanup();
  if (wasPaused) grabMouse();
  toast(msg);
}
function leadMgDone(pid, ms) {
  if (mg && isLead(mg)) mg.finishes.push({ name: nameOf(pid), ms });     // called in mgTick
}
function leadCallWinner() {
  const best = mg.finishes.reduce((a, b) => b.ms < a.ms ? b : a);
  leadEndMg(`🏁 ${best.name} wins ${mg.def.title} in ${(best.ms / 1000).toFixed(1)}s!`);
}
function leadCoin(pid, i, gen) {
  if (!mg || !isLead(mg) || mg.phase !== 'run' || mg.def.t !== 'scatter') return;
  if (!mg.coins[i] || gen !== mg.gen[i]) return; // a stale claim on an already-grabbed coin
  const [x, z] = coinRespawnSpot();
  sesSend(mg, { t: 'coinGot', i, gen, id: pid, x: +x.toFixed(2), z: +z.toFixed(2) });
  coinTaken(i, pid);
  coinRespawn(i, x, z);
}
function leadEndCoins() {
  const parts = Object.entries(mg.tally).sort((a, b) => b[1] - a[1]).map(([pid, n]) => `${nameOf(pid)}: ${n}`);
  leadEndMg(`🪙 Coin Scramble over — ${parts.join(' · ') || 'no coins taken!'}`);
}
function coinTaken(i, id) {
  if (!mg || !mg.coins[i]) return;
  const c = mg.coins[i];
  c.taken = true;
  mg.tally[id] = (mg.tally[id] || 0) + 1;   // everyone keeps count, in case the lead leaves
  if (c.mesh) c.mesh.visible = false;
  if (id === myId()) { mg.myScore++; toast(`Coin! (${mg.myScore})`); }
}
// true while a minigame's 3-2-1 is running — the main loop holds players still
function mgCountingDown() { return !!mg && mg.phase === 'count'; }
function mgTick(dt) {
  if (!mg) return;
  if (mg.finishes.length && isLead(mg) && sureOfHost(mg)) { leadCallWinner(); return; }
  if (mg.phase === 'count') {
    const prev = Math.ceil(mg.cd);
    mg.cd = (mg.goAt - performance.now()) / 1000;   // by the clock: frame times are cut short on a slow device
    const now2 = Math.ceil(mg.cd);
    if (now2 !== prev && now2 > 0) toast(`${mg.def.title}: ${now2}...`);
    if (mg.cd <= 0) {
      mg.phase = 'run'; mg.t0 = performance.now();
      toast('GO!');
    }
    return;
  }
  if (mg.phase !== 'run') return;
  // invisible course fence: keep the racer inside the play area
  if (mg.def.bounds) {
    const b = mg.def.bounds;
    pos.x = Math.max(b.x0, Math.min(b.x1, pos.x));
    pos.z = Math.max(b.z0, Math.min(b.z1, pos.z));
  }
  if (mg.def.t === 'seq') {
    const [tx2, tz2] = mg.def.seq[mg.step];
    if (Math.hypot(pos.x - tx2, pos.z - tz2) < (mg.def.cpR || 3)) {
      mg.step++;
      if (mg.step >= mg.def.seq.length) {
        mg.phase = 'done';
        const ms = performance.now() - mg.t0;
        if (mg.beacon) { scene.remove(mg.beacon); mg.beacon = null; }
        toast(`Finished in ${(ms / 1000).toFixed(1)}s — waiting for results...`);
        recordOwnScore(mg.g, ms);
        if (isLead(mg)) leadMgDone(myId(), ms);
        else sesTellLead(mg, { t: 'mgDone', ms });
        return;
      } else {
        toast(`Checkpoint ${mg.step}/${mg.def.seq.length}`);
        mg.beacon.position.set(mg.def.seq[mg.step][0], 0, mg.def.seq[mg.step][1]);
      }
    }
  } else {
    // everyone runs the clock for the "30 seconds left" calls; the lead ends the round
    mg.callClock = mg.def.dur - (performance.now() - mg.t0) / 1000;
    if (mg.callClock <= 0) { if (isLead(mg) && sureOfHost(mg)) leadEndCoins(); return; }
    if (mg.callClock <= mg.nextCall && mg.nextCall > 0) {
      toast(`${mg.nextCall} seconds left — ${mg.myScore} coin${mg.myScore === 1 ? '' : 's'}!`);
      mg.nextCall = mg.nextCall > 10 ? 10 : mg.nextCall > 5 ? 5 : mg.nextCall - 1;
    }
    for (let i = 0; i < mg.coins.length; i++) {
      const c = mg.coins[i];
      if (c.mesh && !c.taken) c.mesh.rotation.z += dt * 3;
      if (!c.taken && !c.sent && Math.hypot(pos.x - c.x, pos.z - c.z) < 1.5) {
        c.sent = true;
        if (isLead(mg)) leadCoin(myId(), i, mg.gen[i]);
        else sesTellLead(mg, { t: 'mgCoin', i, gen: mg.gen[i] });
      }
    }
  }
}

// ==================== pause menu (X) ====================
// Anything competitive can be stopped mid-play: the multiplayer minigames and
// the sports fixtures at the booth. Everyone in the same game stops together;
// a game of your own is only paused for you.
const pauseEl = document.getElementById('pauseMenu');
let pausedKind = null;   // 'mg' | 'comp' while the menu is up

function gamePaused() {
  return !!(mg && mg.paused) || !!(COMP.on && COMP.on.paused);
}
// which thing X would pause right now (nothing, once it is over)
function pausableKind() {
  if (mg && (mg.phase === 'count' || mg.phase === 'run')) return 'mg';
  if (COMP.on && (COMP.on.phase === 'count' || COMP.on.phase === 'run')) return 'comp';
  return null;
}

function openPauseMenu(kind, by) {
  pausedKind = kind;
  uiOpen = true;
  document.exitPointerLock();
  document.getElementById('pauseTitle').textContent =
    'Paused — ' + (kind === 'mg' ? mg.def.title : COMP.on.ev.name);
  document.getElementById('pauseSub').textContent =
    by && by !== myAp.name ? `${by} paused the game.` : '';
  document.getElementById('pauseHint').textContent = kind === 'mg' || compShared(COMP.on)
      ? 'Everyone in this game is paused. Restarting starts it over for all of you; exiting only takes you out of it.'
      : `Restart plays the fixture again from ${COMP.on.sets > 1 ? roundWord(COMP.on) + ' one' : 'the start'}; exit retires from it.`;
  pauseEl.style.display = 'block';
}
// relock: hand control back to the game. Skipped when something else is about
// to take over the screen (a restart puts the minigame intro straight back up).
function closePauseMenu(relock = true) {
  if (pauseEl.style.display !== 'block') return;
  pauseEl.style.display = 'none';
  pausedKind = null;
  uiOpen = false;
  if (relock) grabMouse();
}

// ---- minigames: the host decides, everyone follows ----
function mgSetPaused(on, by) {
  if (!mg) return;
  mg.paused = on;
  if (on) mg.pausedAt = performance.now();
  else { const gap = performance.now() - mg.pausedAt; mg.t0 += gap; mg.goAt += gap; }   // time stood still
  if (on) openPauseMenu('mg', by);
  else { closePauseMenu(); toast('Resumed!'); }
}

// ---- fixtures: a real match against someone else in the lobby pauses for
// both of you together, the same way a minigame does — X mid-derby used to
// only freeze your own screen while the other rider carried on regardless.
// Playing solo, or solo-with-AI inside a lobby (see fixSolo), stays local:
// nobody else is actually in that fixture with you to pause.
function compRestart() {
  const c = COMP.on;
  if (!c) return;
  if (compShared(c)) {
    sesAsk({ t: 'sesAgain', sid: c.sid });
    return;
  }
  const { sets, useAI, diff, target } = c;
  const id = c.ev.id;
  endCompetition(null);
  startCompetition(id, sets, useAI, diff, true, target);
}
function quitFixture() {
  const shared = compShared(COMP.on);
  COMP.on.leaving = true;
  endCompetition(shared ? `You left ${COMP.on.ev.name}.` : 'Retired from the fixture.');
}
function compSetPaused(on, by) {
  if (!COMP.on) return;
  compHold(on);
  if (on) openPauseMenu('comp', by);
  else { closePauseMenu(); toast('Resumed!'); }
}
// Whatever goes by the clock stands still for as long as the pause lasts
function compHold(on) {
  const c = COMP.on, now = Date.now();
  if (on && !c.paused) c.pausedAt = now;
  if (!on && c.paused && c.goAt) c.goAt += now - c.pausedAt;
  if (!on) c.tickAt = performance.now();
  c.paused = on;
}
function pauseGame() {
  const kind = pausableKind();
  if (!kind) return;
  const g = kind === 'mg' ? mg : COMP.on;
  if (compShared(g)) sesAsk({ t: 'sesPause', sid: g.sid, on: true });
  else { compHold(true); openPauseMenu(kind); }     // (a minigame is always shared)
}
function resumeGame() {
  const g = mg && mg.paused ? mg : COMP.on;
  if (!g || !g.paused) return;
  if (compShared(g)) sesAsk({ t: 'sesPause', sid: g.sid, on: false });
  else { compHold(false); closePauseMenu(); }
}

addEventListener('keydown', e => {
  if (e.code !== 'KeyX' || e.repeat) return;
  if (e.target && e.target.tagName === 'INPUT') return;   // typing in a text field
  if (gamePaused()) resumeGame();
  else pauseGame();
});
document.getElementById('pauseResume').addEventListener('click', resumeGame);
document.getElementById('pauseRestart').addEventListener('click', () => {
  if (pausedKind === 'mg') {
    sesAsk({ t: 'sesAgain', sid: mg.sid });
  } else if (pausedKind === 'comp') {
    closePauseMenu(!compShared(COMP.on));
    compRestart();
  }
});
document.getElementById('pauseExit').addEventListener('click', () => {
  if (pausedKind === 'mg') {
    mg.leaving = true;
    mgFinish(`You left ${mg.def.title}.`);
  } else if (pausedKind === 'comp') {
    quitFixture();
  }
});

// ---- world objects: team board + minigame posts ----
// (what they look like is in plaza.js)
addObstacle(6.5, 12, 0.9, 0.25);
const MG_COLORS = [0xd94848, 0x4878c8, 0xe8d84a, 0x48a848, 0x8a5ca8, 0x7a6a58, 0xe08a30];
const mgPosts = minigames.map((def, i) => {
  const x = -17.5, z = -5 + i * 2.5;
  addObstacle(x, z, 0.15, 0.15);
  return { x, z };
});

// ---- high scores: local per device, aggregated across the current session ----
// seq games: lower time wins. scatter (Coin Scramble): higher coin count wins.
const SCORES_KEY = 'villagewalk_scores';
let myScores = minigames.map(() => null); // [{ value, name }] | null, one slot per minigame
try {
  const saved = JSON.parse(localStorage.getItem(SCORES_KEY) || 'null');
  if (Array.isArray(saved)) myScores = minigames.map((_, i) => saved[i] || null);
} catch (e) {}
// ---- everyone you have ever played with, and their best runs ----
// Scores arrive over the wire while a lobby is up, but the board is worth
// keeping afterwards: play solo and you still see the times to beat.
const RIVALS_KEY = 'villagewalk_rivals';
let rivals = {};   // uid -> { name, scores: [{ value, name } | null] }
try { rivals = JSON.parse(localStorage.getItem(RIVALS_KEY) || '{}') || {}; } catch (e) {}

function rememberScores(uid, name, scores) {
  if (!uid || uid === myAp.uid || !Array.isArray(scores)) return;
  const r = rivals[uid] || (rivals[uid] = { name, scores: [] });
  if (name) r.name = name;                       // they may have renamed themselves
  let changed = false;
  minigames.forEach((def, i) => {
    const s = scores[i];
    if (!s || typeof s.value !== 'number') return;
    if (scoreBetter(i, s.value, r.scores[i] ? r.scores[i].value : null)) {
      r.scores[i] = { value: s.value, name: name || s.name };
      changed = true;
    }
  });
  if (changed || !rivals[uid].saved) {
    rivals[uid].saved = true;
    localStorage.setItem(RIVALS_KEY, JSON.stringify(rivals));
  }
  if (scoreboardOpen) renderScoreboard();
}
// what everyone has ever managed at one game, best first — you included
function allTimeRows(gameIdx) {
  const rows = [];
  const mine = myScores[gameIdx];
  if (mine) rows.push({ name: mine.name || myAp.name, value: mine.value, me: true });
  for (const r of Object.values(rivals)) {
    const s = r.scores && r.scores[gameIdx];
    if (s) rows.push({ name: r.name || s.name, value: s.value });
  }
  rows.sort((a, b) => (minigames[gameIdx].t === 'scatter' ? b.value - a.value : a.value - b.value));
  return rows;
}

function scoreBetter(gameIdx, value, against) {
  if (against == null) return true;
  return minigames[gameIdx].t === 'scatter' ? value > against : value < against;
}
function recordOwnScore(gameIdx, value) {
  const cur = myScores[gameIdx];
  if (!scoreBetter(gameIdx, value, cur ? cur.value : null)) return;
  myScores[gameIdx] = { value, name: myAp.name };
  localStorage.setItem(SCORES_KEY, JSON.stringify(myScores));
  toast(`New personal best — ${minigames[gameIdx].title}!`);
  if (net.mode === 'host') {
    hostBroadcast({ t: 'rivals', who: [{ uid: myAp.uid, name: myAp.name, scores: myScores }] });
    hostBroadcastBoard();
  } else if (net.mode === 'client') netSend({ t: 'scoreUpd', scores: myScores });
}
// host-only: each connected player's declared scores, merged into one session board
const remoteScores = new Map(); // peer id -> scores array
let sessionBoard = null; // combined board (host computes; clients receive it)
function computeSessionBoard() {
  return minigames.map((def, i) => {
    let best = myScores[i];
    for (const arr of remoteScores.values()) {
      const s = arr && arr[i];
      if (s && scoreBetter(i, s.value, best ? best.value : null)) best = s;
    }
    return best || null;
  });
}
function hostBroadcastBoard() {
  sessionBoard = computeSessionBoard();
  hostBroadcast({ t: 'scoreBoard', board: sessionBoard });
  if (scoreboardOpen) renderScoreboard();
}

// ---- high score board (world object + interactable panel) ----
addObstacle(-17.5, -8, 1.05, 0.25);
PLAZA.boards({ scores: [-17.5, -8, 0], team: [6.5, 12, Math.PI + 0.5],
               games: mgPosts.map((p, i) => ({ ...p, title: minigames[i].title, color: MG_COLORS[i] })) });
const scoreboardEl = document.getElementById('scoreboard');
let scoreboardOpen = false;
function fmtScore(gameIdx, value) {
  return minigames[gameIdx].t === 'scatter'
    ? `${value} coin${value === 1 ? '' : 's'}`
    : `${(value / 1000).toFixed(2)}s`;
}
function renderScoreboard() {
  const el = document.getElementById('scoreList');
  // in a lobby the board is the live one the host keeps; on your own it is the
  // full record — you and everyone you have ever played with, ranked
  if (net.mode) {
    const board = sessionBoard || computeSessionBoard();
    el.innerHTML = '<p class="hint">Best across everyone currently playing</p>'
      + minigames.map((def, i) => {
          const s = board[i];
          return `<div class="quest"><h3>${def.title}</h3><p class="status">` +
                 (s ? `${fmtScore(i, s.value)} — ${esc(s.name)}` : 'No record yet') + '</p></div>';
        }).join('');
    return;
  }
  const others = Object.keys(rivals).length;
  el.innerHTML = `<p class="hint">Every run on this device${others ? `, and ${others} player${others > 1 ? 's' : ''} you have played with` : ''}</p>`
    + minigames.map((def, i) => {
        const rows = allTimeRows(i);
        if (!rows.length) return `<div class="quest"><h3>${def.title}</h3><p class="status">No record yet</p></div>`;
        return `<div class="quest"><h3>${def.title}</h3>` + rows.map((r, rank) =>
          `<p class="row${r.me ? ' me' : ''}"><span class="rank">${rank + 1}</span>` +
          `<span class="who">${esc(r.name)}</span><span class="val">${fmtScore(i, r.value)}</span></p>`).join('') +
          '</div>';
      }).join('');
}
function openScoreboard() {
  uiOpen = true;
  scoreboardOpen = true;
  document.exitPointerLock();
  renderScoreboard();
  scoreboardEl.style.display = 'block';
}
document.getElementById('sbDone').addEventListener('click', () => {
  scoreboardEl.style.display = 'none';
  scoreboardOpen = false;
  uiOpen = false;
  grabMouse();
});

// ---- interactions (called from nearestInteract) ----
function mpInteract(cand, grounded, feet) {
  // the wardrobe on the second floor of your house
  if (feet > 2.5 && feet < 5)
    cand(-43.6, -29.2, 2.2, 'Press E to open the wardrobe', openWardrobe);
  if (!grounded) return;
  // the styling chairs inside the HAIRDRESSER (house at 44,-12, chairs at local x -2.15)
  cand(41.85, -13.1, 1.7, 'Press E to sit for a haircut', openSalon);
  cand(41.85, -11.1, 1.7, 'Press E to sit for a haircut', openSalon);
  // the lady at the counter of the outfit shop
  if (roomAt(pos.x, pos.z) === BOUTIQUE.room)
    cand(BOUTIQUE.lady.group.position.x, BOUTIQUE.lady.group.position.z, 2.8, 'Press E to look at the outfits', openBoutique);
  cand(-17.5, -8, 2.4, 'Press E to view the high scores', openScoreboard);
  cand(6.5, 12, 2.6, 'Press E: team quest board', () => {
    if (!net.mode || playerCount() < 2) { toast('Team quests need at least 2 players — host or join a game!'); return; }
    if (mpQ.idx >= mpQuests.length) { toast(`All ${mpQuests.length} team quests are done — what a crew!`); return; }
    if (mpQ.state === 'active') { toast(`${activeMpQuest().title}: ${mpProgressText()}`); return; }
    if (net.mode === 'host') startMpQuest();
    else netSend({ t: 'mpReq' });
  });
  mgPosts.forEach((p, i) => cand(p.x, p.z, 2.2, `Press E to start minigame: ${minigames[i].title}`, () => reqMg(i),
    net.mode ? 0 : -2));        // on your own it only says you need company, so anybody beside it comes first
  const q = activeMpQuest();
  if (net.mode && q && mpQ.state === 'active') {
    if (q.t === 'collect')
      q.pts.forEach((pt, i) => {
        if (!mpQ.taken.includes(i))
          cand(pt[0], pt[1], 2, `Press E to collect the ${mpItemName(q, i)}`, () => sendMpHit(i), 2);
      });
    if (q.t === 'sync2' || q.t === 'relay') {
      cand(q.a[0], q.a[1], 2.4, `Press E: first spot (${q.la})`, () => sendMpHit(0), 2);
      cand(q.b[0], q.b[1], 2.4, `Press E: second spot (${q.lb})`, () => sendMpHit(1), 2);
    }
  }
}
function sendMpHit(i) {
  if (net.mode === 'host') hostMpHit('host', i);
  else netSend({ t: 'mpHit', i });
}

// ---- per-frame update ----
// Somebody else at the wheel. Only the open cars show who is in them: hips (across, up,
// along, in metres from the middle of the car) and how much smaller they sit. The rest
// have a solid cabin behind the glass, so there the name over the roof has to do.
const OPEN_SEATS = { jeep: { x: 0.3, y: 1.34, z: -0.1, s: 0.86 }, buggy: { x: 0.14, y: 0.88, z: -0.28, s: 0.72 } };
function seatDriver(rp, car) {
  const av = rp.av, g = av.group, tag = av.tag;
  if (!car) {
    if (!av.inCar) return;
    av.inCar = null;                   // out again: all of them, at their usual size
    for (const part of g.children) part.visible = true;
    g.scale.setScalar(1);
    tag.scale.set(tag.material.map.image.width * 0.006, tag.material.map.image.height * 0.006, 1);
    return;
  }
  const at = OPEN_SEATS[car.type], size = at ? at.s : 1, y = at ? at.y - 0.72 * size : 0;
  const m = car.mesh, a = m.rotation.y, x = at ? at.x : 0, z = at ? at.z : 0;
  if (av.inCar !== car.type) {
    av.inCar = car.type;
    for (const part of g.children) part.visible = part === tag || !!at;
    g.scale.setScalar(size);
    tag.scale.set(tag.material.map.image.width * 0.006 / size, tag.material.map.image.height * 0.006 / size, 1);
  }
  g.visible = m.visible;
  g.position.set(m.position.x + Math.sin(a) * z + Math.cos(a) * x, m.position.y + y, m.position.z + Math.cos(a) * z - Math.sin(a) * x);
  g.rotation.y = a;
  tag.position.y = at ? av.top + 0.2 / size : carEyeY(car.type) + 0.25;
  if (!at) showDriver(m, rp.ap);         // seen through the glass (cars.js)
  if (!at) { if (av.skirt) av.skirt.visible = false; return; }
  for (const leg of av.legs) leg.rotation.x = -1.05;
  for (const arm of av.arms) arm.rotation.x = -0.85;
  clearHead(av);
  fitSkirt(av);
}
let lastPose = '', lastPoseAt = 0, poseSame = 0;
let poseT = 0, gatherT = 0, vehT = 0, vehNo = 0, sportT = 0, lastSport = '', sportSame = 0;
// where passengers stand on a launch, across and along, and how many are aboard each
// (behind me first: anybody close in front fills the view)
const DECK_SPOTS = [[0, 0], [0, -0.9], [0, -1.7], [0, 1.6], [0, -2.4], [0.2, -1.3], [-0.2, -0.45], [0.2, -2.1]];
const deckTaken = FERRY.boats.map(() => 0);
function mpUpdate(dt) {
  previewTick(dt); // live wardrobe preview (works in single player too)
  mirrorUpdate(dt); // the bedroom mirror renders before the main view does
  carPrevTick(dt); // live car toolbox preview
  roadTick();
  easeTick(horses, syncHorse, dt);
  easeTick(worldCars, syncCar, dt);
  deckTaken.fill(0);
  if (ferry) deckTaken[FERRY.boats.indexOf(ferry)] = 1;       // I stand in the middle myself
  for (const rp of remotePlayers.values()) {
    if (!rp.track.q.length) continue;
    // t is the report they are at by now, a moment behind the latest one in rp.tgt
    const t = trackPlay(rp.track, clock.oldTime, dt), at = rp.track.out;
    const k = Math.min(1, dt * 10);
    const ox = rp.cur.x, oz = rp.cur.z;
    rp.cur.x = at[0]; rp.cur.y = at[1]; rp.cur.z = at[2]; rp.cur.yaw = at[3];
    const sp = Math.hypot(rp.cur.x - ox, rp.cur.z - oz) / Math.max(dt, 1e-4);
    rp.walk += dt * Math.min(11, sp * 2.2);
    const deck = t.fr !== undefined ? FERRY.boats[t.fr] : null;   // carried, not walking
    const swing = sp > 0.5 && !deck ? Math.sin(rp.walk * 8) * 0.5 : 0;
    rp.av.legs[0].rotation.x = swing * rp.av.stride;
    rp.av.legs[1].rotation.x = -swing * rp.av.stride;
    rp.av.arms[0].rotation.x = -swing * 0.7;
    rp.av.arms[1].rotation.x = swing * 0.7;
    setRemoteHeld(rp, t.h ? [t.h, ...(t.h2 || [])] : [], t.hw);
    // the stroke or the draw itself, not just the club or the bow sat in hand
    if (t.h === 'club' && t.sw !== undefined) aiSwingPose(rp, t.sw);
    else if (t.h === 'bow' && t.dr !== undefined) {
      rp.av.arms[0].rotation.x = -0.15 - t.dr * 0.9;
      rp.av.arms[1].rotation.x = -0.15 - t.dr * 0.5;
    }
    // their golf ball, wherever they have knocked it to
    if (rp.ballMesh && t.gx !== undefined) {
      rp.ballMesh.visible = true;
      const b = rp.ballMesh.position;
      b.x += (t.gx - b.x) * k; b.z += (t.gz - b.z) * k;
      b.y = golfBallY(b.x, b.z);
    }
    if (t.m !== 4) unseatRower(rp.av);
    if (t.m !== 5) swimPoseOff(rp.av);
    const drv = t.m === 1;
    const bus = t.m === 2 && vehicles[t.bi] ? vehicles[t.bi] : null;
    // a remote rider's horse follows them: without this they appear to float
    const mount = t.m === 3 && horses[t.hi] && horses[t.hi].rider === rp.id ? horses[t.hi] : null;
    if (rp.mount && rp.mount !== mount) { rp.mount.remote = false; rp.mount = null; }
    // already let go, but here still to be seen pulling up: they stay on till then
    const last = !mount && t.m === 3 && horses[t.hi] && horses[t.hi].off && !horses[t.hi].rider ? horses[t.hi] : null;
    const seat = mount !== horse && mount || last;
    if (mount && mount !== horse) {
      if (t.b === 'racecourse') keepSpot(mount);          // it goes back after the derby
      else if (rp.mount !== mount) mount.back = null;
      rp.mount = mount;
      mount.remote = true;                 // the host's snapshot leaves it alone
      mount.off = null;
      mount.x = at[4]; mount.y = at[5]; mount.z = at[6]; mount.yaw = at[7];
      syncHorse(mount);
    }
    const racingBoat = t.m === 4 && t.b === 'lake' && !(COMP.on && COMP.on.ev.mode === 'boat');
    if (racingBoat) {
      if (!rp.rig) rp.rig = riggedBoat(rp.ap);   // a single scull of their own
      rp.rig.mesh.position.set(at[4], BOAT_Y, at[6]);
      rp.rig.mesh.rotation.y = at[7];
      rp.rig.mesh.shell.heard = t.ro || null;
    } else dropRig(rp);
    // outside a race, the world has only the one boat, and whoever has the oars moves it
    if (t.m === 4 && boat.crew[0] === rp.id && (!rowing || boat.aboard) && !racingBoat) {
      const db = turnBy(at[7] - boat.yaw);
      boat.x = at[4]; boat.z = at[6]; boat.yaw += db;
      syncBoat();
      boat.four.shell.heard = t.ro || null;
      if (rowing) { yaw += db; sitInBoat(); }             // a passenger turns with the boat
    }
    // in my own regatta they are the rower in the boat of theirs that I see
    const rival = t.m === 4 && COMP.on && COMP.on.ev.mode === 'boat' ? COMP.on.field.find(f => f.mesh && (f.rp === rp || f.peer === rp.id)) : null;
    if (rival) rival.rp = rp;            // they may have dropped out for a moment and come back
    if (rival && COMP.on.phase === 'run') {
      rival.mesh.position.set(at[4], BOAT_Y, at[6]);
      rival.mesh.rotation.y = at[7];
      rival.mesh.shell.heard = t.ro || null;
    }
    rp.av.group.visible = !drv && !racingBoat && !rival && !(bus && bus.hidden);
    rp.av.tag.position.y = rp.av.top + (bus ? 0.55 : 0.2);    // clear of the bus roof
    if (bus) {
      // seat the avatar inside the bus, facing the way it drives
      // the bus is solid, so keep everything up to the hair under its roof
      rp.av.group.position.set(bus.mesh.position.x, bus.mesh.position.y + 3.1 - rp.av.top, bus.mesh.position.z);
      rp.av.group.rotation.y = bus.yaw + Math.PI / 2;
      for (const part of rp.av.legs) part.rotation.x = -1.45;
      for (const part of rp.av.arms) part.rotation.x = 0;
    } else if (t.m === 5) {
      // in the water: the shared swimming pose, so they are not standing on it
      rp.av.group.position.set(rp.cur.x, 0, rp.cur.z);
      rp.av.group.rotation.y = rp.cur.yaw + Math.PI;
      rp.swimT = (rp.swimT || 0) + dt;
      swimPose(rp.av, rp.swimT, POOL.surface, flipSeen(rp, t.fl, dt));
    } else if (t.m === 4 && boat.crew.includes(rp.id) && (!rowing || boat.aboard)) {
      // in their seat, facing the stern, everyone pulling together
      seatRower(rp.av, boat.four, boat.crew.indexOf(rp.id), true);
    } else if (t.m === 4) {
      // sitting in the boat, not standing on the water
      rp.av.group.position.set(rp.cur.x, BOAT_Y + 0.57, rp.cur.z);
      rp.av.group.rotation.y = rp.cur.yaw + Math.PI;
      for (const part of rp.av.legs) part.rotation.x = -1.2;
    } else if (seat) {
      // in the saddle, facing the way the horse runs (updateHorseMeshes sets how high)
      const g = seat.mesh, a = g.rotation.y + Math.PI / 2;
      rp.av.group.position.set(g.position.x - Math.sin(a) * 0.1, rp.av.group.position.y, g.position.z - Math.cos(a) * 0.1);
      rp.av.group.rotation.y = a;
      g.userData.horse.seat = rp.av.group;
      for (const part of rp.av.legs) part.rotation.x = -0.5;
      for (const part of rp.av.arms) part.rotation.x = -0.9;
    } else if (deck) {
      // on the launch as I see it, one behind the other down the open middle of it
      const [dx, dz] = DECK_SPOTS[deckTaken[t.fr]++ % DECK_SPOTS.length], s = Math.sin(deck.yaw), c = Math.cos(deck.yaw);
      rp.av.group.position.set(deck.x + s * dz + c * dx, ferryDeckY(deck), deck.z + c * dz - s * dx);
      rp.av.group.rotation.y = rp.cur.yaw + Math.PI;
    } else {
      rp.av.group.position.set(rp.cur.x, rp.cur.y - PLAYER.height, rp.cur.z);
      rp.av.group.rotation.y = rp.cur.yaw + Math.PI; // view yaw → model facing
    }
    const splay = seat ? ASTRIDE : 0;   // knees either side of the horse
    rp.av.legs[0].rotation.z = -splay;
    rp.av.legs[1].rotation.z = splay;
    clearHead(rp.av);
    fitSkirt(rp.av);
    // move the shared car they're driving (never my own)
    const racer = drv && t.rc;
    let car = racer ? worldCars.find(c => c.temp && c.driver === rp.id) : drv ? worldCars[t.ci] : null;
    if (car && car.driver !== rp.id) car = null;          // given up by now, and standing where it was left
    if (racer && !car) {   // a race I am not in: a car just for looking at
      if (!rp.raceCar) { rp.raceCar = { type: 'sports', x: t.cx, z: t.cz, yaw: t.cy, mesh: makeCarMesh('sports'), obstacle: {} }; scene.add(rp.raceCar.mesh); }
      car = rp.raceCar;
    } else dropRaceCar(rp);
    if (car && car !== playerCar) {
      car.off = null;
      car.x = at[4]; car.z = at[6]; car.yaw = at[7];
      syncCar(car);
    }
    seatDriver(rp, car);
  }
  if (!net.mode) return;
  poseT -= dt;
  if (poseT <= 0) {
    poseT = Math.max(0, poseT + POSE_GAP / 1000);
    const msg = { t: 'pose', ...myPose() };
    // stood still: say so once, so nobody sees me run on, and then once a second
    const now = JSON.stringify(msg);
    poseSame = now === lastPose ? poseSame + 1 : 0;
    lastPose = now;
    const quiet = poseSame > 1 && performance.now() - lastPoseAt < 1000;
    if (!quiet) lastPoseAt = performance.now();
    msg.ts = poseTime();
    if (net.mode === 'host') hostSendPoses(quiet ? null : msg);
    else if (!quiet) netSend(msg);
  } else if (net.mode === 'host' && (relayT -= dt) <= 0) hostSendPoses(null);
  if (net.mode === 'host') {
    sportT -= dt;
    if (sportT <= 0) {
      sportT = 0.2;
      const msg = { t: 'sport',
        b: [+ball.x.toFixed(2), +ball.z.toFixed(2)],
        bo: rowing || boat.crew.length ? null : [+boat.x.toFixed(2), +boat.z.toFixed(2), +boat.yaw.toFixed(3)],
        // (a ridden horse is in its rider's own messages)
        h: horses.map(h => h === horse || h.rider ? 0 : [+h.x.toFixed(3), +h.z.toFixed(3), +h.yaw.toFixed(3)]) };
      // nothing moved: say so once more, and then only now and then for latecomers
      const now = JSON.stringify(msg);
      sportSame = now === lastSport ? sportSame + 1 : 0;
      lastSport = now;
      if (sportSame < 2 || sportSame % 10 === 0) hostBroadcast(msg);
    }
    vehT -= dt;
    if (vehT <= 0) {
      vehT = 0.15;
      const msg = { t: 'veh',
        s: vehicles.map(v => +v.s.toFixed(1)),
        w: vehicles.map(v => +v.waitT.toFixed(1)),
        cyc: +(townTime() % 16).toFixed(2), hr: +DAY.h.toFixed(3) };
      if (vehNo++ % 10 === 0) msg.wt = +townTime().toFixed(2);   // the clock the villagers walk by (townsfolk.js)
      hostBroadcast(msg);
    }
  }
  if (net.mode === 'host') {
    gatherT -= dt;
    if (gatherT <= 0) {
      gatherT = 0.25;
      const q = activeMpQuest();
      if (q && mpQ.state === 'active') {
        if (q.t === 'gather') {
          const n = playersInZone(q.x, q.z, q.r);
          if (n !== mpQ.prog) { mpQ.prog = n; broadcastMp(); }
          if (n >= gatherNeed()) completeMpQuest();
        } else if (q.t === 'sync2' && mpQ.aBy && (performance.now() - mpQ.aT) / 1000 > q.win) {
          mpQ.aBy = null;
          broadcastMp('The window closed — mark the first spot again!');
        }
      }
    }
  }
  sesTick(dt);
  specTick(dt);
  if (!mg || !mg.paused) mgTick(dt);
}

// remote players + team objectives on the minimap
function mpMapDots(toX, toY) {
  for (const rp of remotePlayers.values()) {
    mmCtx.fillStyle = '#ffd700';
    mmCtx.beginPath(); mmCtx.arc(toX(rp.cur.x), toY(rp.cur.z), 2.2, 0, Math.PI * 2); mmCtx.fill();
  }
  const q = activeMpQuest();
  if (net.mode && q && mpQ.state === 'active') {
    const dots = [];
    if (q.t === 'gather') dots.push([q.x, q.z]);
    if (q.t === 'collect') q.pts.forEach((p, i) => { if (!mpQ.taken.includes(i)) dots.push(p); });
    if (q.t === 'sync2' || q.t === 'relay') dots.push(q.a, q.b);
    mmCtx.fillStyle = '#40e0d0';
    for (const [dx2, dz2] of dots) { mmCtx.beginPath(); mmCtx.arc(toX(dx2), toY(dz2), 2.4, 0, Math.PI * 2); mmCtx.fill(); }
  }
  if (mg && mg.phase === 'run' && mg.def.t === 'seq' && mg.step < mg.def.seq.length) {
    const [tx2, tz2] = mg.def.seq[mg.step];
    mmCtx.fillStyle = '#ff70e8';
    mmCtx.beginPath(); mmCtx.arc(toX(tx2), toY(tz2), 3, 0, Math.PI * 2); mmCtx.fill();
  }
}

// ---- wardrobe UI ----
const wardEl = document.getElementById('wardrobe');
const pvBox = document.getElementById('wardrobePreview');
let pvRenderer = null, pvScene = null, pvCam = null, pvAvatar = null, pvSpin = 0;

// the look currently shown in the wardrobe inputs (not yet saved)
function draftAp() {
  return {
    name: document.getElementById('wName').value.trim() || myAp.name,
    skin: document.getElementById('wSkin').value,
    hair: document.getElementById('wHair').value,
    eye: document.getElementById('wEye').value,
    shirt: document.getElementById('wShirt').value,
    pants: document.getElementById('wPants').value,
    style: myAp.style, // the cut comes from the salon, not the wardrobe
    outfit: myAp.outfit, // and the clothes from the outfit shop
  };
}
// which panel the preview is currently mirroring (wardrobe, salon or outfit shop)
let pvDraft = draftAp;
function refreshPreview() {
  if (!pvScene) return;
  if (pvAvatar) { pvScene.remove(pvAvatar.group); dropPerson(pvAvatar); }
  pvAvatar = makeAvatar(pvDraft());
  pvAvatar.group.rotation.y = pvSpin;
  pvScene.add(pvAvatar.group);
}
function openPreview() {
  if (!pvRenderer) {
    pvRenderer = new THREE.WebGLRenderer({ canvas: document.getElementById('previewCanvas'),
                                           antialias: true, alpha: true });
    pvRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    pvRenderer.setSize(260, 340);   // the page size, so sharp screens do not double it
    pvScene = new THREE.Scene();
    pvScene.add(new THREE.HemisphereLight(0xcfe8ff, 0x556b3e, 1.25));
    const dl = new THREE.DirectionalLight(0xfff2d0, 1.6);
    dl.position.set(2, 3, 2.5);
    pvScene.add(dl);
    pvCam = new THREE.PerspectiveCamera(38, 260 / 340, 0.1, 20);
    pvCam.position.set(0, 1.4, 4);   // far enough back for the name tag
    pvCam.lookAt(0, 1.22, 0);
    for (const id of ['wName', 'wSkin', 'wHair', 'wEye', 'wShirt', 'wPants'])
      document.getElementById(id).addEventListener('input', refreshPreview);
  }
  refreshPreview();
  pvBox.style.display = 'block';
}
function previewTick(dt) {
  if (!pvAvatar || pvBox.style.display !== 'block') return;
  pvSpin += dt * 0.9;
  pvAvatar.group.rotation.y = pvSpin;
  pvRenderer.render(pvScene, pvCam);
}

function openWardrobe() {
  uiOpen = true;
  pvDraft = draftAp;
  document.exitPointerLock();
  document.getElementById('wName').value = myAp.name;
  document.getElementById('wSkin').value = myAp.skin;
  document.getElementById('wHair').value = myAp.hair;
  document.getElementById('wEye').value = myAp.eye;
  document.getElementById('wShirt').value = myAp.shirt;
  document.getElementById('wPants').value = myAp.pants;
  wardEl.style.display = 'block';
  openPreview();
}
document.getElementById('wDone').addEventListener('click', () => {
  myAp.name = (document.getElementById('wName').value.trim() || myAp.name).slice(0, 12);
  myAp.skin = document.getElementById('wSkin').value;
  myAp.hair = document.getElementById('wHair').value;
  myAp.eye = document.getElementById('wEye').value;
  myAp.shirt = document.getElementById('wShirt').value;
  myAp.pants = document.getElementById('wPants').value;
  saveAp();
  document.getElementById('mpName').value = myAp.name;
  netSend({ t: 'ap', ap: myAp });
  toast('Looking sharp!');
  wardEl.style.display = 'none';
  pvBox.style.display = 'none';
  uiOpen = false;
  grabMouse();
});

// ---- hair salon UI (the chair at the HAIRDRESSER on the market square) ----
const salonEl = document.getElementById('salon');
let salonStyle = 'short';

function salonDraft() { return { ...myAp, style: salonStyle, hair: document.getElementById('sHair').value }; }
function renderSalonStyles() {
  const box = document.getElementById('salonStyles');
  const at = box.scrollTop;               // on a phone the list scrolls: stay where it was
  box.innerHTML = '';
  for (const s of HAIR_STYLES) {
    const b = document.createElement('button');
    b.textContent = s.name;
    if (s.id === salonStyle) b.className = 'on';
    b.addEventListener('click', () => { salonStyle = s.id; renderSalonStyles(); refreshPreview(); });
    box.appendChild(b);
  }
  box.scrollTop = at;
}
// where the list scrolls, open it at what you are wearing (only works once it is showing)
function showChosen(list) {
  const on = document.querySelector('#' + list + ' .on');
  if (on) on.scrollIntoView({ block: 'nearest' });
}
function openSalon() {
  uiOpen = true;
  pvDraft = salonDraft;
  document.exitPointerLock();
  salonStyle = myAp.style || 'short';
  document.getElementById('sHair').value = myAp.hair;
  renderSalonStyles();
  salonEl.style.display = 'block';
  showChosen('salonStyles');
  openPreview();
}
document.getElementById('sHair').addEventListener('input', refreshPreview);
document.getElementById('sSit').addEventListener('click', () => {
  myAp.style = salonStyle;
  myAp.hair = document.getElementById('sHair').value;
  saveAp();
  netSend({ t: 'ap', ap: myAp }); // everyone else sees the new cut straight away
  toast(`New look: ${HAIR_STYLES.find(s => s.id === salonStyle).name}!`);
  salonEl.style.display = 'none';
  pvBox.style.display = 'none';
  pvDraft = draftAp;
  uiOpen = false;
  grabMouse();
});

// ---- outfit shop UI (the counter at THE OUTFIT SHOP on restaurant row) ----
// Only the cut changes here: the colours are still the ones from the wardrobe.
const boutiqueEl = document.getElementById('boutique');
let shopOutfit = 'classic';

function boutiqueDraft() { return { ...myAp, outfit: shopOutfit }; }
function renderOutfits() {
  const box = document.getElementById('outfitList');
  const at = box.scrollTop;
  box.innerHTML = '';
  for (const o of OUTFITS) {
    const b = document.createElement('button');
    b.textContent = o.name;
    if (o.id === shopOutfit) b.className = 'on';
    b.addEventListener('click', () => { shopOutfit = o.id; renderOutfits(); refreshPreview(); });
    box.appendChild(b);
  }
  box.scrollTop = at;
}
function openBoutique() {
  uiOpen = true;
  pvDraft = boutiqueDraft;
  document.exitPointerLock();
  shopOutfit = OUTFITS.some(o => o.id === myAp.outfit) ? myAp.outfit : 'classic';
  renderOutfits();
  boutiqueEl.style.display = 'block';
  showChosen('outfitList');
  openPreview();
}
document.getElementById('oDone').addEventListener('click', () => {
  myAp.outfit = shopOutfit;
  saveAp();
  netSend({ t: 'ap', ap: myAp });
  toast(`New outfit: ${OUTFITS.find(o => o.id === shopOutfit).name}!`);
  boutiqueEl.style.display = 'none';
  pvBox.style.display = 'none';
  pvDraft = draftAp;
  uiOpen = false;
  grabMouse();
});

// ---- car toolbox UI (same idea as the wardrobe, for your car) ----
const carboxEl = document.getElementById('carbox');
const cpBox = document.getElementById('carboxPreview');
let cpRenderer = null, cpScene = null, cpCam = null, cpCar = null, cpSpin = 0;
let cpTarget = null; // the world car being painted

function draftCarCols() {
  return { body: document.getElementById('cBody').value,
           trim: document.getElementById('cTrim').value,
           wheel: document.getElementById('cWheel').value };
}
function refreshCarPreview() {
  if (!cpScene || !cpTarget) return;
  if (cpCar && cpCar.userData.kind === cpTarget.type) { paintCar(cpCar, draftCarCols()); return; }
  if (cpCar) cpScene.remove(cpCar);
  const k = carSize(cpTarget.type);
  cpCam.position.set(0, 2.5, 3 + (k.front + k.back) * 0.72);   // far enough back to fit it in
  cpCam.lookAt(0, carEyeY(cpTarget.type) * 0.42, 0);
  cpCar = makeCarMesh(cpTarget.type, draftCarCols());
  cpCar.rotation.y = cpSpin;
  cpScene.add(cpCar);
}
function openCarbox() {
  // paint the nearest car — bring one to the toolbox first
  cpTarget = null;
  let bd = 10;
  for (const c of worldCars) {
    if (c.away) continue;
    const d = Math.hypot(pos.x - c.x, pos.z - c.z);
    if (d < bd) { bd = d; cpTarget = c; }
  }
  if (!cpTarget) { toast('Park a car next to the toolbox to paint it!'); return; }
  uiOpen = true;
  document.exitPointerLock();
  const def = CAR_TYPES[cpTarget.type];
  document.querySelector('#carbox h2').textContent = `Paint the ${def.name}`;
  const [cBody, cTrim, cWheel] = carColours(cpTarget.type, cpTarget.cols);
  document.getElementById('cBody').value = cBody;
  document.getElementById('cTrim').value = cTrim;
  document.getElementById('cWheel').value = cWheel;
  if (!cpRenderer) {
    cpRenderer = new THREE.WebGLRenderer({ canvas: document.getElementById('carPrevCanvas'),
                                           antialias: true, alpha: true });
    cpRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    cpRenderer.setSize(300, 220);
    cpScene = new THREE.Scene();
    cpScene.add(new THREE.HemisphereLight(0xcfe8ff, 0x556b3e, 1.25));
    const dl = new THREE.DirectionalLight(0xfff2d0, 1.6);
    dl.position.set(2, 3, 2.5);
    cpScene.add(dl);
    cpCam = new THREE.PerspectiveCamera(40, 300 / 220, 0.1, 20);

    for (const id of ['cBody', 'cTrim', 'cWheel'])
      document.getElementById(id).addEventListener('input', refreshCarPreview);
  }
  refreshCarPreview();
  carboxEl.style.display = 'block';
  cpBox.style.display = 'block';
}
function carPrevTick(dt) {
  if (!cpCar || cpBox.style.display !== 'block') return;
  cpSpin += dt * 0.8;
  cpCar.rotation.y = cpSpin;
  cpRenderer.render(cpScene, cpCam);
}
document.getElementById('cDone').addEventListener('click', () => {
  if (cpTarget) {
    cpTarget.cols = draftCarCols();
    rebuildCarMesh(cpTarget);
    saveCars();
    const i = worldCars.indexOf(cpTarget);
    if (net.mode === 'host') hostBroadcast({ t: 'carPaint', i, cols: cpTarget.cols });
    else netSend({ t: 'carPaint', i, cols: cpTarget.cols });
    toast(`Fresh paint on the ${CAR_TYPES[cpTarget.type].name} — looking sharp!`);
  }
  carboxEl.style.display = 'none';
  cpBox.style.display = 'none';
  uiOpen = false;
  grabMouse();
});

// ---- menu wiring ----
{
  const nameIn = document.getElementById('mpName');
  const codeIn = document.getElementById('mpCode');
  nameIn.value = myAp.name;
  nameIn.addEventListener('change', () => {
    myAp.name = (nameIn.value.trim() || myAp.name).slice(0, 12);
    saveAp();
    netSend({ t: 'ap', ap: myAp });
  });
  document.getElementById('mpBox').addEventListener('click', e => e.stopPropagation());
  document.getElementById('mpHostBtn').addEventListener('click', () => { nameIn.dispatchEvent(new Event('change')); hostGame(); });
  const doJoin = () => { nameIn.dispatchEvent(new Event('change')); joinGame(codeIn.value); };
  document.getElementById('mpJoinBtn').addEventListener('click', doJoin);
  codeIn.addEventListener('keydown', e => { if (e.key === 'Enter') doJoin(); });
}

// ==================== the mirrors ====================
// A full-length mirror on the partition wall beside the wardrobe, and a wider one
// in the outfit shop, so you can actually see the look you just picked. It is a real planar reflection: the
// room is rendered a second time from a camera reflected through the glass.
//
// In first person you have no body, so the mirror gets one — an avatar of you,
// built from the same makeAvatar() everyone else sees, kept on its own layer so
// only the mirror's camera can see it. Walk about and it walks with you.
const MIRROR = { meLayer: 3,    // your reflection: mirror camera only
                 glassLayer: 5 }; // the glass: main camera only, never in its own reflection
// Both face the same way, towards smaller z, so one camera and one picture serve
// whichever you are standing at. `near` says when that is.
const MIRRORS = [{
  // the wall face is at z -28.87; the glass stands 4cm proud of it, or the two
  // planes z-fight and the wall wins — which is a mirror showing you wallpaper
  x: -46.5, z: -28.91,
  w: 0.95, h: 1.85, y0: 3.12,   // standing on the second-floor slab (top 3.05)
  near: feet => feet > 2.5 && feet < 5.6 && Math.hypot(pos.x + 46.5, pos.z + 28.91) < 8,
}, {
  ...BOUTIQUE.mirror,
  near: feet => feet < 2 && roomAt(pos.x, pos.z) === BOUTIQUE.room,
}];

for (const MIRROR of MIRRORS) {
  const frameM = new THREE.MeshLambertMaterial({ color: MIRROR.frame || 0x6a4c28 });
  const post = (w, h, y, x) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), frameM);
    b.position.set(MIRROR.x + x, y, MIRROR.z - 0.01);
    b.castShadow = true;
    scene.add(b);
  };
  const fw = MIRROR.w + 0.16, fh = MIRROR.h + 0.16;
  post(fw, 0.08, MIRROR.y0 - 0.04, 0);                  // sill
  post(fw, 0.08, MIRROR.y0 + MIRROR.h + 0.04, 0);       // head
  post(0.08, fh, MIRROR.y0 + MIRROR.h / 2, -fw / 2 + 0.04);
  post(0.08, fh, MIRROR.y0 + MIRROR.h / 2,  fw / 2 - 0.04);
}

// the reflection is rendered at the window's aspect, then sampled in screen
// space — that is what makes a flat plane behave like a mirror from every angle.
// The image comes off a camera rotated into place rather than mirrored, so the
// winding order stays sane and the shader flips it left-for-right instead.
// It is painted in the same colours as the screen, so that it shares the screen's
// shaders (see the lake in landscape.js). Otherwise every one of them is built a
// second time on the first look, which stops the game for seconds. A clipping plane
// would do the same, so what is behind the glass is cut off by the camera itself.
const mirrorRT = new THREE.WebGLRenderTarget(1, 1);
mirrorRT.isXRRenderTarget = true;
mirrorRT.texture.colorSpace = THREE.SRGBColorSpace;
mirrorRT.texture.internalFormat = 'RGBA8';   // the colours are ready for the screen: store them as they are
const mirrorCam = new THREE.PerspectiveCamera(camera.fov, 1, 0.1, 300);
const mirrorSeen = new THREE.Matrix4(), mirrorView = new THREE.Frustum(), mirrorBall = new THREE.Sphere();
const mirrorClip = new THREE.Plane(), mirrorCut = new THREE.Vector4(), mirrorCorner = new THREE.Vector4();
// Tilts the camera's near plane onto the glass, so that nothing behind it is drawn
function mirrorCutAt(z) {
  mirrorCam.updateMatrixWorld();
  mirrorClip.normal.set(0, 0, -1);
  mirrorClip.constant = z;
  mirrorClip.applyMatrix4(mirrorCam.matrixWorldInverse);
  const n = mirrorClip.normal, p = mirrorCam.projectionMatrix.elements, c = mirrorCorner;
  mirrorCut.set(n.x, n.y, n.z, mirrorClip.constant);
  c.set((Math.sign(n.x) + p[8]) / p[0], (Math.sign(n.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
  mirrorCut.multiplyScalar(2 / mirrorCut.dot(c));
  p[2] = mirrorCut.x; p[6] = mirrorCut.y; p[10] = mirrorCut.z + 1; p[14] = mirrorCut.w;
}
function sizeMirrorRT() {
  const w = Math.min(1024, Math.round(window.innerWidth * 0.6 * (typeof GFX === 'undefined' ? 1 : gfx().mirror)));
  const h = Math.round(w * window.innerHeight / window.innerWidth);
  mirrorRT.setSize(w, h);
  mirrorCam.fov = camera.fov;
  mirrorCam.aspect = window.innerWidth / window.innerHeight;
  mirrorCam.updateProjectionMatrix();
}
sizeMirrorRT();

const mirrorMat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: mirrorRT.texture } },
    vertexShader: `varying vec4 vClip;
      void main() { vClip = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = vClip; }`,
    // the picture is already in the screen's colours, so it goes on as it is
    fragmentShader: `uniform sampler2D tex; varying vec4 vClip;
      void main() {
        vec2 uv = vClip.xy / vClip.w * 0.5 + 0.5;
        uv.x = 1.0 - uv.x;                       // the left-for-right of a real mirror
        gl_FragColor = texture2D(tex, uv);
      }`,
  });
for (const m of MIRRORS) {
  m.glass = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.h), mirrorMat);
  m.glass.position.set(m.x, m.y0 + m.h / 2, m.z);
  m.glass.rotation.y = Math.PI;   // a plane faces +z by default: turn it to face the room
  m.glass.layers.set(MIRROR.glassLayer);
  scene.add(m.glass);
}
camera.layers.enable(MIRROR.glassLayer);
mirrorCam.layers.enable(MIRROR.meLayer);

let mirrorMe = null;       // your reflection, rebuilt whenever your look changes
let mirrorSig = '';
let mirrorWalk = 0, mirrorPrev = { x: 0, z: 0 };

function mirrorUpdate(dt) {
  // only the rooms they are in can see them — no reason to render the village
  // twice anywhere else
  const feet = pos.y - PLAYER.height;
  const near = MIRRORS.find(m => m.near(feet));
  for (const m of MIRRORS) m.glass.visible = m === near;
  if (mirrorMe) mirrorMe.group.visible = !!near;
  if (!near) return;
  mirrorSeen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  mirrorBall.center.copy(near.glass.position); mirrorBall.radius = Math.hypot(near.w, near.h) / 2 + 0.4;
  if (!mirrorView.setFromProjectionMatrix(mirrorSeen).intersectsSphere(mirrorBall)) { if (mirrorMe) mirrorMe.group.visible = false; return; }

  const sig = JSON.stringify([myAp.skin, myAp.hair, myAp.eye, myAp.shirt, myAp.pants, myAp.style, myAp.outfit, myAp.name]);
  if (sig !== mirrorSig) {
    if (mirrorMe) { scene.remove(mirrorMe.group); dropPerson(mirrorMe); }
    mirrorMe = makeAvatar(myAp);
    mirrorMe.group.traverse(o => o.layers.set(MIRROR.meLayer));
    scene.add(mirrorMe.group);
    mirrorSig = sig;
  }

  // stand your reflection where you are, walking when you walk
  mirrorMe.group.position.set(pos.x, feet, pos.z);
  mirrorMe.group.rotation.y = yaw + Math.PI;
  const sp = Math.hypot(pos.x - mirrorPrev.x, pos.z - mirrorPrev.z) / Math.max(dt, 1e-4);
  mirrorPrev.x = pos.x; mirrorPrev.z = pos.z;
  mirrorWalk += dt * Math.min(11, sp * 2.2);
  const swing = sp > 0.5 ? Math.sin(mirrorWalk * 8) * 0.5 : 0;
  mirrorMe.legs[0].rotation.x = swing * mirrorMe.stride;
  mirrorMe.legs[1].rotation.x = -swing * mirrorMe.stride;
  mirrorMe.arms[0].rotation.x = -swing * 0.7;
  mirrorMe.arms[1].rotation.x = swing * 0.7;

  // the view from behind the glass: same eye height, the same distance the other
  // side of the wall, turned to face back into the room (yaw → PI - yaw)
  mirrorCam.position.set(pos.x, pos.y, 2 * near.z - pos.z);
  mirrorCam.rotation.set(0, 0, 0);
  mirrorCam.rotateY(Math.PI - yaw);
  mirrorCam.rotateX(pitch);
  mirrorCam.fov = camera.fov;
  mirrorCam.far = 40;               // the room, and a glimpse out of the door
  mirrorCam.updateProjectionMatrix();
  mirrorCutAt(near.z);

  renderer.setRenderTarget(mirrorRT);
  // the shadows are the ones the main view drew: no need to work them out twice
  const sh = renderer.shadowMap, was = [sh.autoUpdate, sh.needsUpdate];
  sh.autoUpdate = sh.needsUpdate = false;
  renderer.render(scene, mirrorCam);
  [sh.autoUpdate, sh.needsUpdate] = was;
  renderer.setRenderTarget(null);
}
