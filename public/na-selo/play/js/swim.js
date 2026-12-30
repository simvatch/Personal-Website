// swim.js — Swimming: the stroke, the glide, your own arms, and the rings on the water
// Part of Na Selo. Files share one global scope and load in order (see index.html).
// sports.js says when you are in the pool; the pool itself is POOL and POOL_WATER there.
'use strict';

const SWIM = {
  top: 3.9,          // metres a second, once under way: a little quicker than any AI
  eye: 0.55,         // how high the eyes are above the water
  edge: 1.8,         // this near a side you can climb out
  vx: 0, vz: 0, phase: 0, work: 0, t: 0, beat: 0,
  flip: null,        // the turn being made in a race
  early: 0, bump: 0, // seconds left of having pressed too soon, or of drifting back off the wall
  wall: -1,          // the end wall last touched since getting in (see reachWall in dad.js)
};

// ---------- rings and drops where an arm goes in ----------
const swimRings = [], swimDrops = [];
{
  const ring = new THREE.RingGeometry(0.8, 1, 24).rotateX(-Math.PI / 2), drop = new THREE.SphereGeometry(0.011, 7, 5);
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.renderOrder = 2; m.userData.age = 9;
    scene.add(m); swimRings.push(m);
  }
  const mat = new THREE.MeshBasicMaterial({ color: 0xe8f6ff });
  for (let i = 0; i < 20; i++) {
    const m = new THREE.Mesh(drop, mat);
    m.visible = false; m.userData.v = new THREE.Vector3();
    scene.add(m); swimDrops.push(m);
  }
}
let swimRingNo = 0, swimDropNo = 0;
// far: how wide the drops start; vx, vz: they fly on with whoever made them, or a fast swimmer would run into them
function swimSplash(x, z, size = 1, drops = 0, far = 0.05, vx = 0, vz = 0) {
  if (!inPoolWater(x, z)) return;
  const m = swimRings[swimRingNo++ % swimRings.length];
  m.position.set(x, POOL.surface + 0.02, z);
  m.userData.age = 0; m.userData.size = size;
  m.scale.setScalar(0.1); m.visible = true;
  for (let i = 0; i < drops; i++) {
    const d = swimDrops[swimDropNo++ % swimDrops.length], a = Math.random() * Math.PI * 2, s = 0.3 + Math.random() * 0.7;
    d.position.set(x + Math.cos(a) * far, POOL.surface + 0.03, z + Math.sin(a) * far);
    d.userData.v.set(vx + Math.cos(a) * s, 1 + Math.random() * 0.9, vz + Math.sin(a) * s);
    d.visible = true;
  }
}

// ---------- your own arms ----------
// They hang level with the water however you tilt your head, and run back to
// shoulders behind the view, so that a cut end never shows.
const swimArms = new THREE.Group();
{
  const skin = new THREE.MeshLambertMaterial({ color: 0xe8b890 });
  swimArms.userData.skin = skin;
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();                 // the hand, and an arm a metre long to stretch back from it
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.06, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), skin);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skin);
    hand.scale.set(0.95, 0.42, 1.6);
    hand.position.z = -0.07;
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), skin);
    thumb.scale.z = 2.4; thumb.rotation.y = side * 0.5; thumb.position.set(-side * 0.058, 0, -0.045);
    arm.add(fore, hand, thumb);
    arm.userData.side = side;
    arm.userData.fore = fore;
    arm.rotation.order = 'YXZ';
    swimArms.add(arm);
  }
  swimArms.visible = false;
  camera.add(swimArms);
}
// One turn of the arm, p from 0 to 1: reaching ahead, the pull under the water, and back over it
function swimArmAt(arm, p, work, t) {
  const s = arm.userData.side, a = p * Math.PI * 2, w = work;
  const y = Math.sin(a) > 0 ? -0.55 - Math.sin(a) * 0.4 : -0.55 - Math.sin(a) * 0.27;    // down in the pull, up in the return
  const rest = Math.sin(t * 1.7 + s) * 0.05;                                             // treading water
  arm.position.set(s * (0.27 + 0.16 * (1 - w) + Math.max(0, -Math.sin(a)) * 0.08 * w), -0.53 * (1 - w) + y * w, (-0.62 + rest) * (1 - w) + (-0.68 - Math.cos(a) * 0.32) * w);
  const { x: hx, y: hy, z: hz } = arm.position, dx = hx - s * 0.24, dy = hy + 0.4, dz = hz - 0.6, flat = Math.hypot(dx, dz);     // from the shoulder to the hand
  arm.rotation.set(Math.atan2(dy, flat), Math.atan2(-dx, -dz), 0);
  arm.userData.fore.scale.z = Math.hypot(flat, dy);
}

// ---------- the turn at the wall, in a race ----------
// The only way to turn round in a race: E at the right moment as the wall comes up.
// Too soon and it is lost for a moment; too late and you hit the wall and drift back.
const TURN = {
  time: 0.8,         // how long the roll takes
  from: 1.6,         // E counts from this near the wall...
  near: 5,           // ...and the gauge is up from here
  gap: 0.9,          // how near the wall the middle of the roll is
  out: 2,            // and how far from it you come out,
  push: 5.2,         // this fast
};
const smooth = p => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); };
// My own place in a swimming race under way, until I am home
function swimRacer() {
  const c = COMP.on;
  if (!c || c.ev.mode !== 'swim' || c.phase !== 'run') return null;
  return c.field.find(f => f.isMe && f.done === null) || null;
}
// The way to swim now, out or back
function swimWay(me) {
  const [[ax, az], [bx, bz]] = COMP.on.path, len = Math.hypot(bx - ax, bz - az), s = me.turned ? -1 : 1;
  return [s * (bx - ax) / len, s * (bz - az) / len];
}
// From me to the wall where the turn is (the course runs along the pool)
function turnGap() {
  const [[ax], [bx]] = COMP.on.path;
  return bx > ax ? POOL_WATER.x1 - pos.x : pos.x - POOL_WATER.x0;
}
function turnReady(me) { return !!me && !me.turned && !SWIM.flip && SWIM.bump <= 0 && turnGap() < TURN.near; }
function swimInteract(cand) {
  const me = swimRacer();
  if (!turnReady(me)) return;
  const now = turnGap() <= TURN.from;
  if (SWIM.early > 0) cand(pos.x, pos.z, 99, 'Too early!', () => {});
  else cand(pos.x, pos.z, 99, now ? 'Press E now!' : 'Press E right at the wall to turn', () => {
    if (!now) { SWIM.early = 0.7; return; }
    const [dx, dz] = swimWay(me);
    const line = Math.atan2(-dx, -dz);
    me.turned = true;
    SWIM.flip = { p: 0, gap: turnGap(), yaw: line + turnBy(yaw - line), line, pitch, dx, dz };
    swimSplash(pos.x, pos.z, 1.8, 10, 0.5);
  });
}
function flipStep(dt) {
  const f = SWIM.flip;
  f.p = Math.min(1, f.p + dt / TURN.time);
  const q = Math.max(0, f.p * 2 - 1), t = smooth(f.p * 2);
  const gap = f.p < 0.5 ? f.gap + (TURN.gap - f.gap) * t : TURN.gap + (TURN.out - TURN.gap) * q * q;
  pos.x = f.dx > 0 ? POOL_WATER.x1 - gap : POOL_WATER.x0 + gap;
  yaw = f.yaw + (f.line - f.yaw) * t;
  pitch = f.pitch * (1 - t);
  if (f.p < 1) return;
  SWIM.flip = null;
  yaw = turnBy(f.line + Math.PI);
  pitch = 0;
  SWIM.phase = 0; SWIM.beat = 0;
  SWIM.vx = -f.dx * TURN.push; SWIM.vz = -f.dz * TURN.push;
  swimSplash(pos.x, pos.z, 1.8, 10, 0.5, SWIM.vx, SWIM.vz);
}
// Head over heels, then half round on to your front: together they leave you facing back (see main.js)
function swimRoll() {
  if (!SWIM.flip) return;
  camera.rotateX(-Math.PI * smooth(SWIM.flip.p / 0.75));
  camera.rotateZ(Math.PI * smooth((SWIM.flip.p - 0.45) / 0.55));
}
// The gauge the throws use: it fills as the wall comes up, and E belongs in the green
let turnGauge = false;
function drawTurnGauge() {
  const on = turnReady(swimRacer());
  if (!on) { if (turnGauge) hideGauge(); turnGauge = false; return; }
  turnGauge = true;
  javMeterEl.style.display = 'block';
  javTitleEl.textContent = 'Turn';
  javMsgEl.textContent = SWIM.early > 0 ? 'Too early!' : padWords('E in the green');
  const x0 = 34, w = 26, y0 = 14, h = javCanvas.height - 28, green = h * (TURN.from - 0.4) / (TURN.near - 0.4);
  const u = Math.max(0, Math.min(1, (TURN.near - turnGap()) / (TURN.near - 0.4)));
  javCtx.clearRect(0, 0, javCanvas.width, javCanvas.height);
  javCtx.fillStyle = 'rgba(0,0,0,0.45)';
  javCtx.fillRect(x0, y0, w, h);
  javCtx.fillStyle = '#2fb344';
  javCtx.fillRect(x0, y0, w, green);
  javCtx.strokeStyle = 'rgba(255,230,160,0.6)';
  javCtx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  javCtx.fillStyle = SWIM.early > 0 ? '#e05a4a' : '#ffd34a';
  javCtx.fillRect(x0 - 5, y0 + h * (1 - u) - 2, w + 10, 4);
}
// Somebody else's turn: they say how far through it they are, and it plays on here by our own clock
function flipSeen(o, fl, dt) {
  if (fl && !o.flip) o.flip = fl;
  else if (o.flip) o.flip = Math.min(1, o.flip + dt / TURN.time);
  if (!fl && o.flip >= 1) o.flip = 0;
  return o.flip < 1 ? o.flip : 0;
}
// blue all round while your head is under
const underwater = new THREE.Mesh(new THREE.PlaneGeometry(4, 4),
  new THREE.MeshBasicMaterial({ color: 0x2b8fc4, transparent: true, opacity: 0.4, depthTest: false, depthWrite: false }));
underwater.position.z = -0.3;
underwater.renderOrder = 9;
underwater.visible = false;
camera.add(underwater);

// ---------- moving ----------
// Called in place of the walk while you are in the water (see main.js)
function swimStep(dt) {
  if (SWIM.flip) { flipStep(dt); return; }
  SWIM.early -= dt; SWIM.bump -= dt;
  const me = swimRacer(), way = me && swimWay(me);
  if (way) {                               // a racer looks about, but not back
    const line = Math.atan2(-way[0], -way[1]), off = turnBy(yaw - line);
    if (Math.abs(off) > 1.2) yaw = line + Math.sign(off) * 1.2;
  }
  const froze = competitionCountdown() || SWIM.bump > 0;
  const forward = froze ? 0 : moveForward(), side = froze ? 0 : moveSide(), sin = Math.sin(yaw), cos = Math.cos(yaw);
  let mx = -sin * forward + cos * side, mz = -cos * forward - sin * side;
  if (way) {                               // nor swims back
    const back = Math.min(0, mx * way[0] + mz * way[1]);
    mx -= back * way[0]; mz -= back * way[1];
  }
  const len = Math.hypot(mx, mz), push = Math.min(1, len);
  if (len > 1) { mx /= len; mz /= len; }
  if (competitionCountdown()) SWIM.vx = SWIM.vz = 0;
  // it takes a stroke or two to get going, and you glide on when you stop
  const k = 1 - Math.exp(-dt * (push ? 3 : 1.1));
  SWIM.vx += (mx * SWIM.top - SWIM.vx) * k;
  SWIM.vz += (mz * SWIM.top - SWIM.vz) * k;
  const surge = 1 + 0.13 * push * Math.sin(SWIM.phase * Math.PI * 4);       // a little with every pull
  pos.x += SWIM.vx * surge * dt;
  pos.z += SWIM.vz * surge * dt;
  if (me && !me.turned && SWIM.bump <= 0 && turnGap() < 0.42) {
    SWIM.bump = 0.7; SWIM.early = 0;
    pos.x -= way[0] * (0.42 - turnGap());        // clear of the side, or swimHold would stop the drift
    SWIM.vx = -way[0] * 3.2; SWIM.vz = -way[1] * 3.2;
    swimSplash(pos.x, pos.z, 1.5, 8, 0.4);
    toast(touchWords('You hit the wall! Swim at it again and press E just before you touch it.'));
  }
  SWIM.work += ((push > 0.1 ? 1 : 0) - SWIM.work) * Math.min(1, dt * 5);
  if (push > 0.1) SWIM.phase = (SWIM.phase + dt * 0.85 * (0.5 + push * 0.5)) % 1;
  if (keys.Space && swimEdge() < 0.9 && !competitionHoldsMount()) { keys.Space = false; exitWater(); }
}
function swimEdge() {
  const w = POOL_WATER;
  return Math.min(pos.x - w.x0, w.x1 - pos.x, pos.z - w.z0, w.z1 - pos.z);
}
// Keep a swimmer in the pool and at the surface; a side stops them
function swimHold() {
  const w = POOL_WATER, x = Math.max(w.x0 + 0.4, Math.min(w.x1 - 0.4, pos.x)), z = Math.max(w.z0 + 0.4, Math.min(w.z1 - 0.4, pos.z));
  if (x !== pos.x) SWIM.vx = 0;
  if (z !== pos.z) SWIM.vz = 0;
  pos.set(x, POOL.surface + SWIM.eye + Math.sin(SWIM.t * 1.9) * 0.025 + Math.sin(SWIM.phase * Math.PI * 4) * 0.035 * SWIM.work - (SWIM.flip ? Math.sin(Math.PI * SWIM.flip.p) * 0.95 : 0), z);
  vel.y = 0;
  reachWall();
}
// Where to stand on the deck: the nearest side, moved along it past a bench or whatever is there
function swimOut() {
  const w = POOL_WATER, out = 1, spots = [];
  for (let i = 0; i < 40; i++) {
    const d = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5;
    const x = Math.max(w.x0, Math.min(w.x1, pos.x + d)), z = Math.max(w.z0, Math.min(w.z1, pos.z + d));
    for (const [sx, sz] of [[w.x0 - out, z], [w.x1 + out, z], [x, w.z0 - out], [x, w.z1 + out]])
      spots.push([Math.hypot(sx - pos.x, sz - pos.z), sx, sz]);
  }
  spots.sort((a, b) => a[0] - b[0]);
  return (spots.find(s => !spotBlocked(s[1], s[2])) || spots[0]).slice(1);
}
function swimBegin() {
  const w = POOL_WATER, x = pos.x, z = pos.z;
  pos.x = Math.max(w.x0 + 0.8, Math.min(w.x1 - 0.8, x));
  pos.z = Math.max(w.z0 + 0.8, Math.min(w.z1 - 0.8, z));
  // jumped or walked in: carry on the same way for a moment
  SWIM.vx = Math.sign(Math.round((pos.x - x) * 10)) * 1.5; SWIM.vz = Math.sign(Math.round((pos.z - z) * 10)) * 1.5;
  SWIM.phase = 0; SWIM.work = 0; SWIM.beat = 0; SWIM.wall = -1; SWIM.flip = null; SWIM.early = SWIM.bump = 0;
  swimSplash(pos.x, pos.z, 1.8, COMP.on ? 0 : 12, 0.9);
}

// every frame, in the water or not
function swimTick(dt) {
  SWIM.t += dt;
  if (SWIM.flip && (!swimming || !swimRacer())) SWIM.flip = null;     // the race is over
  drawTurnGauge();
  swimArms.visible = swimming;
  underwater.visible = swimming && pos.y < POOL.surface;
  if (swimming) {
    swimArms.userData.skin.color.set(myAp.skin || '#e8b890');
    swimArms.rotation.x = -pitch;
    // in the turn both hands go out in front
    const both = SWIM.flip ? Math.min(1, SWIM.flip.p * 6) : 0;
    swimArms.children.forEach((arm, i) => {
      const p = (SWIM.phase + i * 0.5) % 1;
      swimArmAt(arm, p < 0.5 ? p * (1 - both) : 1 - (1 - p) * (1 - both), SWIM.work, SWIM.t);
    });
    // each arm goes in once a turn, just as it starts to pull
    const beat = Math.floor(SWIM.phase * 2);
    if (beat !== SWIM.beat) {
      SWIM.beat = beat;
      const s = beat ? 1 : -1, sin = Math.sin(yaw), cos = Math.cos(yaw);
      swimSplash(pos.x - sin * 1 + cos * s * 0.27, pos.z - cos * 1 - sin * s * 0.27, 0.6, 3, 0.05, SWIM.vx * 0.9, SWIM.vz * 0.9);
    }
  }
  for (const m of swimRings) {
    if (!m.visible) continue;
    const a = m.userData.age += dt;
    if (a > 1.3) { m.visible = false; continue; }
    m.scale.setScalar((0.12 + a * 0.75) * m.userData.size);
    m.material.opacity = 0.5 * (1 - a / 1.3);
  }
  for (const d of swimDrops) {
    if (!d.visible) continue;
    d.userData.v.y -= 9 * dt;
    d.position.addScaledVector(d.userData.v, dt);
    if (d.position.y < POOL.surface) d.visible = false;
  }
}
