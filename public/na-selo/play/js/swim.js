// swim.js — Swimming: the stroke, the glide, your own arms, and the rings on the water
// Part of Na Selo. Files share one global scope and load in order (see index.html).
// sports.js says when you are in the pool; the pool itself is POOL and POOL_WATER there.
'use strict';

const SWIM = {
  top: 3.9,          // metres a second, once under way: a little quicker than any AI
  eye: 0.55,         // how high the eyes are above the water
  edge: 1.8,         // this near a side you can climb out
  vx: 0, vz: 0, phase: 0, work: 0, t: 0, beat: 0,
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

// ---------- moving ----------
// Called in place of the walk while you are in the water (see main.js)
function swimStep(dt) {
  const froze = competitionCountdown();
  const forward = froze ? 0 : moveForward(), side = froze ? 0 : moveSide(), sin = Math.sin(yaw), cos = Math.cos(yaw);
  let mx = -sin * forward + cos * side, mz = -cos * forward - sin * side;
  const len = Math.hypot(mx, mz), push = Math.min(1, len);
  if (len > 1) { mx /= len; mz /= len; }
  if (froze) SWIM.vx = SWIM.vz = 0;
  // it takes a stroke or two to get going, and you glide on when you stop
  const k = 1 - Math.exp(-dt * (push ? 3 : 1.1));
  SWIM.vx += (mx * SWIM.top - SWIM.vx) * k;
  SWIM.vz += (mz * SWIM.top - SWIM.vz) * k;
  const surge = 1 + 0.13 * push * Math.sin(SWIM.phase * Math.PI * 4);       // a little with every pull
  pos.x += SWIM.vx * surge * dt;
  pos.z += SWIM.vz * surge * dt;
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
  pos.set(x, POOL.surface + SWIM.eye + Math.sin(SWIM.t * 1.9) * 0.025 + Math.sin(SWIM.phase * Math.PI * 4) * 0.035 * SWIM.work, z);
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
  SWIM.phase = 0; SWIM.work = 0; SWIM.beat = 0; SWIM.wall = -1;
  swimSplash(pos.x, pos.z, 1.8, COMP.on ? 0 : 12, 0.9);
}

// every frame, in the water or not
function swimTick(dt) {
  SWIM.t += dt;
  swimArms.visible = swimming;
  if (swimming) {
    swimArms.userData.skin.color.set(myAp.skin || '#e8b890');
    swimArms.rotation.x = -pitch;
    swimArms.children.forEach((arm, i) => swimArmAt(arm, (SWIM.phase + i * 0.5) % 1, SWIM.work, SWIM.t));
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
