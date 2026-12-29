// player.js — First-person controller, input, collision
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ---------- Player controller ----------
const PLAYER = {
  height: 1.7,
  radius: 0.45,
  speed: 7.5,
  // apex = jumpVel^2 / (2 * gravity) = 1.56m, comfortably over the 1.2m-tall
  // fence collision boxes (6.5 peaked at 1.17m — just under, which felt broken)
  jumpVel: 7.5,
  gravity: 18,
};

// Spawn on the porch of the player's teal house, facing the street
const pos = new THREE.Vector3(-46, 0.18 + PLAYER.height, -24.4);
const vel = new THREE.Vector3();
let yaw = Math.PI;
let pitch = 0;
let onGround = true;

const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; });
addEventListener('keyup',   e => { keys[e.code] = false; });
// Let go of every key when the window loses focus
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// Forward and sideways, from -1 to 1: the keys plus a controller's stick
const stick = { x: 0, y: 0 };
function moveForward() {
  const k = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  return Math.max(-1, Math.min(1, k + stick.y));
}
function moveSide() {
  const k = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  return Math.max(-1, Math.min(1, k + stick.x));
}

// Take the mouse back after a panel. The browser can refuse, so if it does,
// bring the start screen back rather than leave the player with no input.
function grabMouse() {
  try {
    const p = renderer.domElement.requestPointerLock();
    if (p && p.catch) p.catch(() => { /* handled below */ });
  } catch (e) { /* handled below */ }
  setTimeout(() => {
    if (document.pointerLockElement !== renderer.domElement && !uiOpen) overlay.style.display = 'flex';
  }, 300);
}

const overlay = document.getElementById('overlay');
const crosshair = document.getElementById('crosshair');
overlay.addEventListener('click', grabMouse);
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  overlay.style.display = (locked || uiOpen) ? 'none' : 'flex';
  crosshair.style.display = locked ? 'block' : 'none';
});
document.addEventListener('mousemove', e => {
  if (document.pointerLockElement !== renderer.domElement || TOUCH.on) return;
  yaw -= e.movementX * 0.0022;
  pitch -= e.movementY * 0.0022;
  pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, pitch));
});

// Cylinder-vs-AABB horizontal collision (respecting vertical ranges)
function collide() {
  const feet = pos.y - PLAYER.height;
  for (const o of obstacles) {
    if (feet >= o.maxY - 0.01 || pos.y <= o.minY + 0.01) continue;
    const nx = Math.max(o.minX, Math.min(pos.x, o.maxX));
    const nz = Math.max(o.minZ, Math.min(pos.z, o.maxZ));
    const dx = pos.x - nx, dz = pos.z - nz;
    const distSq = dx * dx + dz * dz;
    if (distSq < PLAYER.radius * PLAYER.radius) {
      if (distSq > 1e-9) {
        const dist = Math.sqrt(distSq);
        const push = PLAYER.radius - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        const left = pos.x - o.minX, right = o.maxX - pos.x;
        const near = pos.z - o.minZ, far = o.maxZ - pos.z;
        const m = Math.min(left, right, near, far);
        if (m === left) pos.x = o.minX - PLAYER.radius;
        else if (m === right) pos.x = o.maxX + PLAYER.radius;
        else if (m === near) pos.z = o.minZ - PLAYER.radius;
        else pos.z = o.maxZ + PLAYER.radius;
      }
    }
  }
  // Don't walk through villagers
  for (const n of npcs) {
    if (n.raceHidden) continue;                 // cleared off the course for a fixture
    if (pos.y - PLAYER.height > 1.8) continue;
    const dx = pos.x - n.group.position.x;
    const dz = pos.z - n.group.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.75 && d > 1e-4) {
      pos.x += (dx / d) * (0.75 - d);
      pos.z += (dz / d) * (0.75 - d);
    }
  }
  // ... or through cars and buses
  for (const v of vehicles) {
    if (v.hidden || pos.y - PLAYER.height > 2.2) continue;
    const dx = pos.x - v.mesh.position.x;
    const dz = pos.z - v.mesh.position.z;
    const rr = v.isBus ? 2.7 : 1.6;
    const d = Math.hypot(dx, dz);
    if (d < rr && d > 1e-4) {
      pos.x += (dx / d) * (rr - d);
      pos.z += (dz / d) * (rr - d);
    }
  }
}

// Is there room for the player to stand at (x, z)? Same tests as collide(), but
// asked before moving there instead of after. feet: how high they would stand.
function spotBlocked(x, z, feet = 0) {
  const head = feet + PLAYER.height;
  for (const o of obstacles) {
    if (o.maxY <= feet + 0.01 || o.minY >= head - 0.01) continue; // underfoot, or clears the head
    const nx = Math.max(o.minX, Math.min(x, o.maxX));
    const nz = Math.max(o.minZ, Math.min(z, o.maxZ));
    const dx = x - nx, dz = z - nz;
    if (dx * dx + dz * dz < PLAYER.radius * PLAYER.radius - 1e-3) return true;   // leaning on it is not in it
  }
  if (feet > 1.8) return false;                // up above everybody and everything on wheels
  for (const v of vehicles)
    if (!v.hidden && Math.hypot(x - v.mesh.position.x, z - v.mesh.position.z) < (v.isBus ? 2.7 : 1.6)) return true;
  for (const n of npcs)
    if (!n.raceHidden && Math.hypot(x - n.group.position.x, z - n.group.position.z) < 0.75) return true;
  return false;
}

// Is there a solid wall between two points at roughly head height? Distance-only
// interact checks (mount a horse, board a boat...) can otherwise fire straight
// through a stable wall if someone is standing close on the far side of it.
function wallBetween(x1, z1, x2, z2, ignore) {
  for (const o of obstacles) {
    if (o === ignore) continue;   // the target's own collision box sits right at (x2, z2)
    if (o.fence) continue;        // stall dividers etc: block walking, not the mount/interact prompt
    if (o.maxY <= 0.3 || o.minY >= 2.2) continue; // low kerbs and overhead beams don't block sightlines
    if (segmentHits(o, x1, z1, x2, z2)) return true;
  }
  return false;
}
// Liang-Barsky: clip the segment against the box, see if any of it survives
function segmentHits(o, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, x1 - o.minX], [dx, o.maxX - x1], [-dz, z1 - o.minZ], [dz, o.maxZ - z1]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t0 < t1;
}
// Is a wall of a building between the player and (x, z)? Furniture does not
// count: you can talk to somebody over a counter.
function sightBlocked(x, z) {
  return walls.some(o => o.minY < pos.y && o.maxY > pos.y && segmentHits(o, pos.x, pos.z, x, z));
}
// Speech bubbles are drawn over everything, so they only show in the open or
// between two people in the same building
function canHear(x, z) {
  return roomAt(pos.x, pos.z) === roomAt(x, z) && !sightBlocked(x, z);
}

// ---- finding somewhere to stand ----
// The car or horse (x, z) is in the middle of: what you are getting off. A horse
// being ridden is not in `obstacles`, but it is solid again once you are off it.
function ownBoxes(x, z) {
  return [...worldCars, ...horses].map(v => v.obstacle)
    .filter(o => x > o.minX - 0.1 && x < o.maxX + 0.1 && z > o.minZ - 0.1 && z < o.maxZ + 0.1);
}
// Dad's bungalow, before you have the key: nobody gets in, and nobody is left inside
function lockedIn(x, z) {
  return bungalowLocked() && x > BUNGALOW.x - BUNGALOW.w / 2 && x < BUNGALOW.x + BUNGALOW.w / 2 &&
         z > BUNGALOW.z - BUNGALOW.d / 2 && z < BUNGALOW.z + BUNGALOW.d / 2;
}
// Could you walk away from (x, z)? Looks for a way to a spot a few strides off, so
// nobody is put in the pocket between a horse and the back wall of its stall.
function canWalkOff(x, z, feet, own = []) {
  const step = 0.4, far = 5, r = PLAYER.radius - 0.05;
  const near = new Set([...own, ...obstacles].filter(o => o.maxX > x - far - 1 && o.minX < x + far + 1 && o.maxZ > z - far - 1 &&
    o.minZ < z + far + 1 && o.maxY > feet + 1.3 && o.minY < feet + PLAYER.height));   // anything lower can be jumped
  const free = (px, pz) => {
    for (const o of near) {
      const dx = px - Math.max(o.minX, Math.min(px, o.maxX)), dz = pz - Math.max(o.minZ, Math.min(pz, o.maxZ));
      if (dx * dx + dz * dz < r * r) return false;
    }
    return true;
  };
  const seen = new Set(['0,0']), todo = [[0, 0]];
  while (todo.length) {
    const [i, j] = todo.pop();
    if (Math.hypot(i, j) * step > far) return true;
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      const k = a + ',' + b;
      if (seen.has(k)) continue;
      seen.add(k);
      if (free(x + a * step, z + b * step)) todo.push([a, b]);
    }
  }
  return false;
}
// Where to put someone stepping out of a vehicle at (x, z) facing yaw: the
// driver's side if it is free, otherwise round the car until somewhere is.
// Never through a wall or a fence, into water, into a locked house, or into a
// corner with no way out.
function exitSpot(x, z, yaw, feet = groundHeightAt(x, z, 0)) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);   // forward
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);  // driver's side
  const tries = [[rx, rz, 1.7], [-rx, -rz, 1.7], [rx, rz, 2.6], [-rx, -rz, 2.6],
                 [-fx, -fz, 2.9], [fx, fz, 2.9], [rx - fx, rz - fz, 2.2], [-rx - fx, -rz - fz, 2.2]];
  for (let d = 0.8; d < 12; d += 0.7)            // then anywhere round about, nearest first
    for (let i = 0; i < 16; i++) { const a = yaw + Math.PI / 2 + i * Math.PI / 8; tries.push([Math.sin(a), Math.cos(a), d]); }
  const own = ownBoxes(x, z), room = roomAt(x, z);
  const near = obstacles.filter(o => o.maxX > x - 13 && o.minX < x + 13 && o.maxZ > z - 13 && o.minZ < z + 13 && !own.includes(o));
  const inOwn = (px, pz) => own.some(o => Math.hypot(px - Math.max(o.minX, Math.min(px, o.maxX)), pz - Math.max(o.minZ, Math.min(pz, o.maxZ))) < PLAYER.radius);
  const spots = tries.map(([ux, uz, d]) => {
    const len = Math.hypot(ux, uz) || 1;
    return [x + (ux / len) * d, z + (uz / len) * d];
  }).filter(([px, pz]) => {
    const g = groundHeightAt(px, pz, feet);
    return Math.abs(g - feet) < 1 && !spotBlocked(px, pz, g) && !inOwn(px, pz) && !inLake(px, pz) && !inPoolWater(px, pz) && !lockedIn(px, pz);
  });
  // Checking the endpoint alone isn't enough: it can land in the open floor
  // just past a wall, close enough that the offset skips clean over it —
  // that's how parking against a building dropped you inside.
  const clearWay = ([px, pz]) => !near.some(o => o.maxY > feet + 0.3 && o.minY < feet + 1.6 && segmentHits(o, x, z, px, pz));
  const wayOut = ([px, pz]) => canWalkOff(px, pz, groundHeightAt(px, pz, feet), own);
  const sameRoom = s => roomAt(...s) === room;
  return spots.find(s => sameRoom(s) && clearWay(s) && wayOut(s))
      // hemmed in: over a fence if need be, or in at a door
      || spots.find(s => sameRoom(s) && wayOut(s)) || spots.find(wayOut)
      || [x + rx * 1.7, z + rz * 1.7]; // boxed in on every side — the old behaviour
}
// Put me on my feet beside what I was riding or driving at (x, z)
function stepOff(x, z, yaw) {
  const [ex, ez] = exitSpot(x, z, yaw);
  pos.set(ex, groundHeightAt(ex, ez, groundHeightAt(x, z, 0)) + PLAYER.height, ez);
  vel.y = 0;
}

// Highest walkable surface under the player (0 = ground)
function groundHeightAt(x, z, feetY) {
  let g = paveLift(x, z);            // the pavements stand a kerb's height up
  const land = natureGround(x, z);   // the boulder hill, or the dip of the river bed
  if (land > g || (land < 0 && g === 0)) g = land;
  for (const p of platforms) {
    if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ &&
        p.topY <= feetY + 0.45 && p.topY > g) g = p.topY;
  }
  return g;
}

// Lowest solid ceiling above the player's feet at (x, z) (Infinity = open sky)
function ceilingHeightAt(x, z, feetY) {
  let c = Infinity;
  for (const p of ceilings) {
    if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ &&
        p.botY > feetY + 0.2 && p.botY < c) c = p.botY;
  }
  return c;
}

function updateDoors(dt) {
  // doors swing for ANY player near them — remote positions are synced, so
  // every device sees the same door open when someone walks through
  if (typeof bungalowDoorSync === 'function') bungalowDoorSync();
  for (const dr of doors) {
    if (dr.locked && dr.locked()) { dr.pivot.rotation.y += (0 - dr.pivot.rotation.y) * Math.min(1, dt * 4); continue; }
    let near = Math.hypot(pos.x - dr.x, pos.z - dr.z) < 2.4 && pos.y - PLAYER.height < 1.5;
    if (!near) {
      for (const rp of remotePlayers.values()) {
        if (Math.hypot(rp.cur.x - dr.x, rp.cur.z - dr.z) < 2.4 && rp.cur.y - PLAYER.height < 1.5) { near = true; break; }
      }
    }
    const target = near ? dr.openAngle : 0;
    dr.pivot.rotation.y += (target - dr.pivot.rotation.y) * Math.min(1, dt * 4);
  }
}
