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

// Is there room for the player to stand on the ground at (x, z)? Same tests as
// collide(), but asked before moving there instead of after.
function spotBlocked(x, z) {
  const head = PLAYER.height;
  for (const o of obstacles) {
    if (o.maxY <= 0.01 || o.minY >= head - 0.01) continue; // underfoot, or clears the head
    const nx = Math.max(o.minX, Math.min(x, o.maxX));
    const nz = Math.max(o.minZ, Math.min(z, o.maxZ));
    const dx = x - nx, dz = z - nz;
    if (dx * dx + dz * dz < PLAYER.radius * PLAYER.radius) return true;
  }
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
    // Liang-Barsky: clip the segment against the box, see if any of it survives
    const dx = x2 - x1, dz = z2 - z1;
    let t0 = 0, t1 = 1, hit = true;
    for (const [p, q] of [[-dx, x1 - o.minX], [dx, o.maxX - x1], [-dz, z1 - o.minZ], [dz, o.maxZ - z1]]) {
      if (p === 0) { if (q < 0) { hit = false; break; } continue; }
      const r = q / p;
      if (p < 0) { if (r > t1) { hit = false; break; } if (r > t0) t0 = r; }
      else { if (r < t0) { hit = false; break; } if (r < t1) t1 = r; }
    }
    if (hit && t0 < t1) return true;
  }
  return false;
}

// Where to put someone stepping out of a vehicle at (x, z) facing yaw: the
// driver's side if it is free, otherwise round the car until somewhere is.
// Parking tight against a wall used to drop you inside the building.
function exitSpot(x, z, yaw) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);   // forward
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);  // driver's side
  const tries = [[rx, rz, 1.7], [-rx, -rz, 1.7], [rx, rz, 2.6], [-rx, -rz, 2.6],
                 [-fx, -fz, 2.9], [fx, fz, 2.9], [rx - fx, rz - fz, 2.2], [-rx - fx, -rz - fz, 2.2]];
  for (const [ux, uz, d] of tries) {
    const len = Math.hypot(ux, uz) || 1;
    const px = x + (ux / len) * d, pz = z + (uz / len) * d;
    // Checking the endpoint alone isn't enough: it can land in the open floor
    // just past a wall, close enough that the offset skips clean over it —
    // that's how parking against a building dropped you inside.
    if (!spotBlocked(px, pz) && !wallBetween(x, z, px, pz)) return [px, pz];
  }
  return [x + rx * 1.7, z + rz * 1.7]; // boxed in on every side — the old behaviour
}

// Highest walkable surface under the player (0 = ground)
function groundHeightAt(x, z, feetY) {
  let g = 0;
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
