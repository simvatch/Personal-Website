// dad.js — the second half of the story. When the Founders' Festival opens, a
// stranger is standing at the back of the crowd: your father, home after twelve
// years. He lives in a red bungalow he built himself at the sports park, and his
// twenty quests — every one of them several steps long — run from the stables to
// the summit of the boulder hill and back to Mum's kitchen, ending with why he
// left.
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ==================== his bungalow, at the west end of the park ====================
const BUNGALOW = { x: 96, z: -18, w: 10, d: 8 };
const dadRed  = new THREE.MeshLambertMaterial({ color: 0xb03028 });
const dadTrim = new THREE.MeshLambertMaterial({ color: 0xf2ece0 });
const dadRoof = new THREE.MeshLambertMaterial({ color: 0x4a3a30 });
const brassMat = new THREE.MeshLambertMaterial({ color: 0xb8a44c });
let dadDoor = null, DOOR_GAP = null, doorBlock = null;

{
  const { x, z, w, d } = BUNGALOW;
  const T = houseTransform(x, z, 0);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  scene.add(g);

  const t = 0.18, h = 2.9, doorW = 1.4, doorH = 2.2;
  const ix = w / 2 - t, iz = d / 2 - t, fz = d / 2 - t / 2;
  addNoHorses(x, z, w / 2, d / 2);
  addRoom(x, z, w / 2, d / 2);
  addNoHorses(x, z + fz + 1.25, 2.65, 1.3);     // the veranda
  const segW = (w - 2 * t - doorW) / 2;

  const wall = (wid, hei, dep, lx, ly, lz, collide = true, m = dadRed) => {
    const b = fbox(g, wid, hei, dep, m, lx, ly, lz);
    if (collide) T.addWall(lx, lz, wid / 2, dep / 2, 0, h); // capped so the roof above is walkable
    return b;
  };
  wall(segW, h, t, -(doorW / 2 + segW / 2), h / 2, fz);
  wall(segW, h, t,  (doorW / 2 + segW / 2), h / 2, fz);
  wall(doorW, h - doorH, t, 0, doorH + (h - doorH) / 2, fz, false);
  wall(w - 2 * t, h, t, 0, h / 2, -fz);
  wall(t, h, d, -(w / 2 - t / 2), h / 2, 0);
  wall(t, h, d,  (w / 2 - t / 2), h / 2, 0);
  fbox(g, w + 0.1, 0.16, 0.1, dadTrim, 0, h - 0.1, fz + t / 2);   // white eaves board

  // a low, wide bungalow roof — nothing like the village's steep cottages
  fbox(g, w, 0.12, d, dadRed, 0, h + 0.06, 0);
  T.addCeil(0, 0, w / 2, d / 2, h);
  addRoofSteps(T, (w + 1.6) / 2, (d + 1.6) / 2, h + 0.12, 1.5);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2 * (w + 1.6), 1.5, 4), dadRoof);
  roof.position.y = h + 0.12 + 0.75;
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = (d + 1.6) / (w + 1.6);
  roof.castShadow = true;
  g.add(roof);
  fbox(g, 0.55, 1.5, 0.55, mat.stoneD, 3.0, h + 0.8, -1.4).castShadow = true;

  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * t, d - 2 * t), mat.floor);
  fl.rotation.x = -Math.PI / 2;
  fl.position.y = 0.035;
  fl.receiveShadow = true;
  g.add(fl);
  for (const wx of [-3.2, 3.2]) fbox(g, 1.1, 1.0, t + 0.08, mat.glass, wx, 1.6, fz);
  for (const wz of [-1.6, 1.6]) fbox(g, t + 0.08, 1.0, 1.1, mat.glass, -(w / 2 - t / 2), 1.6, wz);

  // veranda: he built it facing the avenue so he could watch the road home
  fbox(g, 5.0, 0.16, 2.2, mat.woodL, 0, 0.08, fz + 1.2);
  T.addPlat(0, fz + 1.2, 2.5, 1.1, 0.16);
  for (const px of [-2.2, 2.2]) {
    fbox(g, 0.12, 2.2, 0.12, dadTrim, px, 1.19, fz + 2.15);
    T.addBox(px, fz + 2.15, 0.1, 0.1, 0, 2.3);
  }
  fbox(g, 5.3, 0.1, 2.6, dadRoof, 0, 2.35, fz + 1.25);
  T.addPlat(0, fz + 1.25, 2.65, 1.3, 2.4); // veranda roof is solid from above
  addPath(x, z + d / 2 + 4.4, 3.2, 6);          // path up from the avenue

  // the water butt on the corner of the veranda — the key lives under it
  const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 1.0, 12), mat.wood);
  butt.position.set(x + 3.1, 0.5, z + fz + 0.6);
  butt.castShadow = true;
  scene.add(butt);
  addObstacle(x + 3.1, z + fz + 0.6, 0.5, 0.5, 0, 1.1);

  const pivot = new THREE.Group();
  pivot.position.set(-doorW / 2, 0, fz);
  fbox(pivot, doorW - 0.06, doorH - 0.06, 0.09, mat.woodD, doorW / 2, doorH / 2, 0).castShadow = true;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat.lamp);
  knob.position.set(doorW - 0.18, 1.05, 0.08);
  pivot.add(knob);
  g.add(pivot);
  dadDoor = { pivot, x, z: z + d / 2, openAngle: 1.9, locked: bungalowLocked };
  doors.push(dadDoor);
  // Until the key turns up under the water butt the doorway is a solid wall,
  // so the step that says the door is locked is telling the truth.
  DOOR_GAP = [x, z + fz, doorW / 2, t / 2 + 0.1, doorH];

  const sign = makeSign('R. ASHBOURNE');
  sign.position.set(0, 2.63, fz + 2.53);        // along the front of the veranda roof, which would hide it on the wall
  fbox(g, 2.4, 0.45, 0.04, mat.woodD, 0, 2.63, fz + 2.5);
  g.add(sign);

  // --- inside: a life lived out of a kit bag ---
  fbox(g, 1.5, 0.32, 2.0, mat.wood, -(ix - 0.85), 0.16, -(iz - 1.2));      // his bed
  fbox(g, 1.4, 0.2, 1.9, mat.white, -(ix - 0.85), 0.42, -(iz - 1.2));
  fbox(g, 1.1, 0.1, 1.1, dadRed, -(ix - 0.85), 0.53, -(iz - 0.9));
  T.addBox(-(ix - 0.85), -(iz - 1.2), 0.8, 1.05, 0, 1.2);
  makeTable(g, T, 1.2, 1.5, 0, 0, 1e9, 1.2, 0.9);
  makeChair(g, T, 1.2, 2.4, Math.PI);
  makeKitchenRun(g, T, -1.6, -(iz - 0.35), 1.6);
  makeRug(g, 0.4, 0.6, 1.1, mat.rugB);
  // the workbench the whole sports park was drawn up on
  fbox(g, 2.6, 0.85, 0.6, mat.woodD, 2.6, 0.43, -(iz - 0.4));
  fbox(g, 2.7, 0.07, 0.68, mat.woodL, 2.6, 0.89, -(iz - 0.4));
  T.addBox(2.6, -(iz - 0.4), 1.35, 0.35);
  for (let i = 0; i < 4; i++)
    fbox(g, 0.06, 0.5, 0.06, mat.metal, 1.8 + i * 0.35, 1.45, -(iz - 0.1));  // tools on the wall
  // a shelf of tarnished cups from the years before he went away
  fbox(g, 2.2, 0.06, 0.28, mat.woodL, -1.8, 1.75, -(iz - 0.14));
  for (let i = 0; i < 5; i++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.18, 10), brassMat);
    cup.position.set(-2.6 + i * 0.42, 1.87, -(iz - 0.14));
    g.add(cup);
  }
  // a warm light inside so the place isn't dark once the door is open
  const innerLight = new THREE.PointLight(0xffcf9a, 2.2, 9, 2);
  innerLight.position.set(0.4, 2.2, -0.4);
  g.add(innerLight);

  // the photograph hanging inside the door: three people, a long time ago
  const frame = fbox(g, 0.5, 0.4, 0.04, mat.woodD, 2.4, 1.9, iz - 0.02);
  frame.castShadow = false;
  fbox(g, 0.42, 0.32, 0.02,
       new THREE.MeshLambertMaterial({ map: photoTexture() }), 2.4, 1.9, iz - 0.05);
}

// ---------- the locked front door ----------
// `reunion` step 2 sends you to the water butt for the key. Before that the
// doorway blocks like any other wall and the door will not swing.
function bungalowLocked() {
  const q = questById('reunion');
  return q.state !== 'done' && q.state !== 'ready' && q.stage < 2;
}
// Called every frame from updateDoors: cheap, and idempotent, so it also puts
// the block back after a reset and takes it away after a reload mid-story.
function bungalowDoorSync() {
  const want = bungalowLocked();
  if (want && !doorBlock)
    doorBlock = addObstacle(DOOR_GAP[0], DOOR_GAP[1], DOOR_GAP[2], DOOR_GAP[3], 0, DOOR_GAP[4]);
  else if (!want && doorBlock) { removeObstacle(doorBlock); doorBlock = null; }
}

// The strongbox on his bedroom floor: iron, bolted, and the key long gone.
const STRONGBOX = [BUNGALOW.x + 3.2, BUNGALOW.z - 2.4];
{
  const b = new THREE.Group();
  fbox(b, 0.75, 0.5, 0.5, mat.metal, 0, 0.25, 0);
  fbox(b, 0.78, 0.1, 0.53, mat.dark, 0, 0.53, 0);
  for (const sx of [-0.26, 0.26]) fbox(b, 0.06, 0.52, 0.55, mat.dark, sx, 0.26, 0);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10), brassMat);
  plate.rotation.x = Math.PI / 2;
  plate.position.set(0, 0.3, 0.27);
  b.add(plate);
  b.position.set(STRONGBOX[0], 0, STRONGBOX[1]);
  b.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(b);
  addObstacle(STRONGBOX[0], STRONGBOX[1], 0.45, 0.35, 0, 0.6);
}

// ==================== Dad ====================
// He waits at the back of the festival crowd until the first quest sends him
// home, and then he is out on his veranda for the rest of the story.
const DAD_PLAZA = [-10.4, 4.8];
const DAD_HOME = [BUNGALOW.x, BUNGALOW.z + 6.6];
const dad = buildNPC(DAD_PLAZA[0], DAD_PLAZA[1], -Math.PI / 2,
                     'I know that face... (E)', 0xb03028,
                     { hairColor: 0x9a9a94, radius: 0, look: { wear: 'shirt', beard: true, pants: 0x4e4436 } });
dad.group.visible = false;      // nobody in the village has seen him in years
dad.group.position.set(0, 0, -400);   // and nobody can bump into him or greet him either

// Called by festivalNight when Mum's story closes — and again every time a
// finished game is reloaded, so it has to be safe to run twice.
function dadArrive() {
  if (!dad.group.visible) dad.group.position.set(DAD_PLAZA[0], 0, DAD_PLAZA[1]);
  dad.group.visible = true;
  if (questById('reunion').state === 'none')
    toast('A grey-haired stranger is watching from the back of the crowd...');
  updateMarkers();
}
function dadGoHome() {
  dad.home = { x: DAD_HOME[0], z: DAD_HOME[1] };
  dad.homeRot = Math.PI;
  dad.group.position.set(DAD_HOME[0], 0, DAD_HOME[1]);
  dad.group.rotation.y = Math.PI;
  dad.target = null;
}
// Once the reunion is done he moves in for good — quests from here on are
// given from inside the house, not out on the veranda.
const DAD_INSIDE = { x: BUNGALOW.x - 1.0, z: BUNGALOW.z + 1.0 };
function dadGoInside() {
  dad.home = { x: DAD_INSIDE.x, z: DAD_INSIDE.z };
  dad.homeRot = 0;
  dad.group.position.set(DAD_INSIDE.x, 0, DAD_INSIDE.z);
  dad.group.rotation.y = 0;
  dad.target = null;
}

// ==================== wolves ====================
// They came down out of the eastern hills the year the water stopped, and they
// have been working the stable paddocks ever since. Out on the field only while
// there is wolf work to do.
const WOLF_ZONE = { x0: 92, x1: 140, z0: -80, z1: -34 };
const wolves = [];
function makeWolfMesh() {
  const g = new THREE.Group();
  const fur = new THREE.MeshLambertMaterial({ color: 0x5a5a58 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x33322f });
  fbox(g, 0.55, 0.5, 1.35, fur, 0, 0.72, 0);                 // body
  fbox(g, 0.42, 0.38, 0.42, fur, 0, 0.92, 0.8);              // head
  fbox(g, 0.22, 0.2, 0.28, dark, 0, 0.83, 1.08);             // muzzle
  for (const ex of [-0.14, 0.14]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 4), fur);
    ear.position.set(ex, 1.18, 0.76);
    g.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5),
                               new THREE.MeshBasicMaterial({ color: 0xffd050 }));
    eye.position.set(ex, 0.98, 0.98);
    g.add(eye);
  }
  for (const [lx, lz] of [[-0.2, -0.45], [0.2, -0.45], [-0.2, 0.5], [0.2, 0.5]])
    fbox(g, 0.14, 0.5, 0.16, dark, lx, 0.25, lz);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.65), fur);
  tail.position.set(0, 0.82, -0.85);
  tail.rotation.x = 0.5;
  g.add(tail);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
for (let i = 0; i < 5; i++) {
  const mesh = makeWolfMesh();
  mesh.visible = false;
  scene.add(mesh);
  const x = WOLF_ZONE.x0 + 6 + i * 8.5, z = WOLF_ZONE.z0 + 8 + (i % 3) * 12;
  wolves.push({ mesh, x, z, sx: x, sz: z, yaw: Math.random() * 6.28, alive: true,
                tx: x, tz: z, waitT: Math.random() * 3, walk: Math.random() * 6, howl: 5 + i * 4 });
}
// ---------- the fight: five hits down you, and the pack drives you off ----------
const PLAYER_MAX_HEALTH = 5;
const WOLF_AGGRO_RANGE = 18;   // how far a wolf notices you, once the hunt is on
const WOLF_ATTACK_RANGE = 1.3;
let playerHealth = PLAYER_MAX_HEALTH;
let wolfHitCooldown = 0;       // shared, so a pile-on can't strip your health in one frame
const healthHud = document.getElementById('healthHud');
function renderHealthHud() {
  let s = '';
  for (let i = 0; i < PLAYER_MAX_HEALTH; i++) s += i < playerHealth ? '♥' : '♡';
  healthHud.textContent = s;
}
function wolfBite(w) {
  if (wolfHitCooldown > 0) return;
  wolfHitCooldown = 1.0;
  playerHealth--;
  renderHealthHud();
  // knocked back along the line from the wolf, so it isn't just standing on you
  const dx = pos.x - w.x, dz = pos.z - w.z, d = Math.hypot(dx, dz) || 1;
  pos.x += (dx / d) * 2.4;
  pos.z += (dz / d) * 2.4;
  if (playerHealth > 0) {
    toast(`A wolf gets its teeth in! (${playerHealth}/${PLAYER_MAX_HEALTH})`);
  } else {
    wolvesKillPlayer();
  }
}
// Downed: the pack scatters back to five and you start the hunt stage over,
// safe on your father's porch. Everything before the hunt (the bow, the
// arrows) stays done — only the wolves-killed count resets.
function wolvesKillPlayer() {
  const hunt = questById('wolfhunt');
  hunt.progress = 0;
  for (const w of wolves) {
    w.alive = true;
    w.x = w.sx; w.z = w.sz; w.tx = w.sx; w.tz = w.sz;
    w.waitT = 1 + Math.random() * 2;
  }
  playerHealth = PLAYER_MAX_HEALTH;
  wolfHitCooldown = 1.5;
  renderHealthHud();
  // off the horse or out of the car first, or you would be carried on from there
  if (horse) dismountHorse();
  if (driving) { playerCar.speed = 0; driving = false; freeMyCar(); }
  pos.set(BUNGALOW.x, PLAYER.height, BUNGALOW.z + 8);
  vel.y = 0;
  toast('The pack drives you off. Five wolves again — the hunt starts over from your father\'s door.');
  renderQuests();
  spSave();
}
// Hidden while step one has you reading tracks on the ground — nothing to
// see yet. Out from the kill site onward, and while the pack is hunted; gone after.
function wolvesLoose() {
  const tracks = questById('wolftracks'), hunt = questById('wolfhunt');
  if (hunt.state === 'active') return true;
  if (tracks.state === 'ready') return true;
  return tracks.state === 'active' && tracks.stage > 0;
}
// Only the middle step of the hunt actually brings them down — before that you
// are counting tracks, and after it the pack is gone.
function wolvesShootable() {
  const hunt = questById('wolfhunt');
  return hunt.state === 'active' && hunt.stage === 2;
}
function updateWolves(dt) {
  const loose = wolvesLoose();
  const tracks = questById('wolftracks');
  if (!killSitePoint.taken) killSitePoint.mesh.visible = tracks.stage >= 1;
  const hunting = wolvesShootable();
  if (hunting) wolfHitCooldown = Math.max(0, wolfHitCooldown - dt);
  else playerHealth = PLAYER_MAX_HEALTH;   // fresh before/after the actual fight
  if (healthHud.style.display !== (hunting ? 'block' : 'none')) {
    healthHud.style.display = hunting ? 'block' : 'none';
    if (hunting) renderHealthHud();
  }
  for (const w of wolves) {
    const show = loose && w.alive;
    w.mesh.visible = show;
    if (!show) continue;
    const distToPlayer = Math.hypot(pos.x - w.x, pos.z - w.z);
    const aggro = hunting && !mg && distToPlayer < WOLF_AGGRO_RANGE;
    if (aggro) {
      w.tx = pos.x; w.tz = pos.z; w.waitT = 0.15;   // keep re-aiming at you
    } else {
      w.waitT -= dt;
      if (w.waitT <= 0) {                       // pick somewhere new to prowl
        w.waitT = 2 + Math.random() * 4;
        for (let k = 0; k < 8; k++) {
          const tx = WOLF_ZONE.x0 + Math.random() * (WOLF_ZONE.x1 - WOLF_ZONE.x0);
          const tz = WOLF_ZONE.z0 + Math.random() * (WOLF_ZONE.z1 - WOLF_ZONE.z0);
          if (!npcBlocked(tx, tz) && !inRiver(tx, tz)) { w.tx = tx; w.tz = tz; break; }
        }
      }
    }
    const dx = w.tx - w.x, dz = w.tz - w.z;
    const d = Math.hypot(dx, dz);
    const speed = aggro ? 5.6 : 3.4;
    if (d > 0.4) {
      const step = Math.min(d, speed * dt);
      const nx = w.x + (dx / d) * step, nz = w.z + (dz / d) * step;
      if (!npcBlocked(nx, nz) && !inRiver(nx, nz)) { w.x = nx; w.z = nz; }
      else w.waitT = 0;
      let turn = Math.atan2(dx, dz) - w.yaw;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      w.yaw += turn * Math.min(1, dt * (aggro ? 7 : 4));
      w.walk += dt * (aggro ? 16 : 10);
    }
    w.mesh.position.set(w.x, Math.abs(Math.sin(w.walk)) * 0.05, w.z);   // a loping run
    w.mesh.rotation.y = w.yaw;
    if (!aggro) {
      w.howl -= dt;
      if (w.howl <= 0) {
        w.howl = 18 + Math.random() * 22;
        if (Math.hypot(pos.x - w.x, pos.z - w.z) < 50) toast('A wolf howls somewhere out across the paddocks...');
      }
    }
    if (aggro && distToPlayer < WOLF_ATTACK_RANGE) wolfBite(w);
  }
  if (!hunting) return;
  // the same arrows the archery field looses, only these ones have a use
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    for (const w of wolves) {
      if (!w.alive || !w.mesh.visible) continue;
      if (Math.hypot(a.x - w.x, a.z - w.z) < 1.1 && a.y < 1.6) {
        w.alive = false;
        w.mesh.visible = false;
        scene.remove(a.g);
        arrows.splice(i, 1);
        stageHit(questById('wolfhunt'), 'Wolf down');
        break;
      }
    }
  }
}

// ==================== the strongbox: picking the lock ====================
// Five pins. A pick sweeps each one in turn and you set it with Enter; catch it
// outside the shear line and the whole lock drops back to the first pin. The
// later pins have a narrower window and a quicker sweep, so it is the last two
// that beat you.
const LOCK = { pins: 5, at: 0, t: 0, open: false, quest: null };
const LOCK_PINS = [
  { pos: 0.50, half: 0.155, period: 1.5 },
  { pos: 0.34, half: 0.125, period: 1.3 },
  { pos: 0.66, half: 0.100, period: 1.15 },
  { pos: 0.42, half: 0.080, period: 0.95 },
  { pos: 0.60, half: 0.065, period: 0.8 },
];
const lockEl = document.getElementById('lockPick');
const lockCtx = document.getElementById('lockCanvas').getContext('2d');
const lockMsgEl = document.getElementById('lockMsg');

// Both panels hand the mouse back the way the statue build does, including its
// workaround for Chrome refusing a pointer lock straight after an Esc.
function panelRelock() { grabMouse(); }
function openLockPick(q) {
  LOCK.quest = q;
  LOCK.at = 0;
  LOCK.t = 0;
  LOCK.open = true;
  uiOpen = true;
  document.exitPointerLock();
  lockMsgEl.textContent = touchWords('Pin 1 of 5 — Enter when the pick is in the green.');
  lockEl.style.display = 'block';
}
function closeLockPick() {
  LOCK.open = false;
  uiOpen = false;
  lockEl.style.display = 'none';
  panelRelock();
}
function lockSweep(period) {
  const u = (LOCK.t % period) / period;
  return u < 0.5 ? u * 2 : 2 - u * 2;
}
function lockSet() {
  if (LOCK.at >= LOCK.pins) return;   // already open, just closing
  const pin = LOCK_PINS[LOCK.at];
  if (Math.abs(lockSweep(pin.period) - pin.pos) <= pin.half) {
    LOCK.at++;
    LOCK.t = 0;
    if (LOCK.at >= LOCK.pins) {
      lockMsgEl.textContent = 'The last pin gives. The lid swings up.';
      drawLock();
      stageHit(LOCK.quest, 'The lock is open');
      // straight from the lock into the letters, both under uiOpen the whole
      // time so the pointer never gets offered back to the world in between
      setTimeout(() => {
        LOCK.open = false;
        lockEl.style.display = 'none';
        openLetters();
      }, 1200);
      return;
    }
    lockMsgEl.textContent = `Pin ${LOCK.at + 1} of ${LOCK.pins} — it gets tighter from here.`;
  } else {
    LOCK.at = 0;
    LOCK.t = 0;
    lockMsgEl.textContent = 'The pick slips and every pin drops. Start again.';
  }
}
function drawLock() {
  const c = lockCtx, W = 300, H = 150;
  c.clearRect(0, 0, W, H);
  c.fillStyle = '#1e1610';
  c.fillRect(0, 0, W, H);
  const colW = W / LOCK.pins;
  for (let i = 0; i < LOCK.pins; i++) {
    const pin = LOCK_PINS[i];
    const x = i * colW + colW / 2, w = 26, y0 = 14, h = H - 40;
    const done = i < LOCK.at, live = i === LOCK.at;
    c.fillStyle = 'rgba(0,0,0,0.5)';
    c.fillRect(x - w / 2, y0, w, h);
    if (done) {
      c.fillStyle = 'rgba(120,220,110,0.7)';
      c.fillRect(x - w / 2, y0, w, h);
    } else {
      const by = y0 + h * (1 - pin.pos - pin.half);
      c.fillStyle = live ? 'rgba(120,220,110,0.5)' : 'rgba(120,220,110,0.15)';
      c.fillRect(x - w / 2, by, w, h * pin.half * 2);
    }
    c.strokeStyle = live ? '#ffd435' : 'rgba(255,230,160,0.35)';
    c.lineWidth = live ? 2 : 1;
    c.strokeRect(x - w / 2 + 0.5, y0 + 0.5, w - 1, h - 1);
    if (live) {                                   // the pick, riding the pin
      const my = y0 + h * (1 - lockSweep(pin.period));
      c.fillStyle = '#ffd435';
      c.fillRect(x - w / 2 - 3, my - 2, w + 6, 4);
    }
    c.font = '11px Georgia, serif';
    c.fillStyle = done ? '#a8d8a0' : '#f0e2c0';
    c.textAlign = 'center';
    c.fillText(String(i + 1), x, H - 10);
  }
}
addEventListener('keydown', e => {
  if (!LOCK.open) return;
  if (e.code === 'Enter' || e.code === 'NumpadEnter') lockSet();
  else if (e.code === 'Backspace') { closeLockPick(); return; }
  else return;
  e.preventDefault();
});

// ==================== the spring gate: nine sluice stones ====================
// The founder's gate is a grid of nine stones, and they are linked: shifting one
// moves the four around it as well. Every one has to end up clear at once.
const GATE = { open: false, quest: null, cur: 4, cells: new Array(9).fill(true) };
function gateNeighbours(i) {
  const r = Math.floor(i / 3), c = i % 3, out = [i];
  if (r > 0) out.push(i - 3);
  if (r < 2) out.push(i + 3);
  if (c > 0) out.push(i - 1);
  if (c < 2) out.push(i + 1);
  return out;
}
function gateToggle(i) { for (const n of gateNeighbours(i)) GATE.cells[n] = !GATE.cells[n]; }
function gateScramble() {
  // Scrambled by working backwards from open, so the gate is always solvable —
  // not every arrangement of nine linked stones can be cleared.
  GATE.cells.fill(true);
  for (let k = 0; k < 12; k++) gateToggle(Math.floor(Math.random() * 9));
  if (GATE.cells.every(v => v)) gateToggle(4);   // never hand it over already open
}
gateScramble();
const gateEl = document.getElementById('springGate');
const gateCtx = document.getElementById('gateCanvas').getContext('2d');
const gateMsgEl = document.getElementById('gateMsg');

function openSpringGate(q) {
  GATE.quest = q;
  GATE.open = true;
  uiOpen = true;
  document.exitPointerLock();
  gateMsgEl.textContent = 'Every stone shifts the four around it.';
  gateEl.style.display = 'block';
  drawGate();
}
function closeSpringGate() {
  GATE.open = false;
  uiOpen = false;
  gateEl.style.display = 'none';
  panelRelock();
}
function gatePress() {
  if (GATE.cells.every(v => v)) return;   // already open, just closing
  gateToggle(GATE.cur);
  if (GATE.cells.every(v => v)) {
    gateMsgEl.textContent = 'The whole gate lifts at once — and the hill starts to roar.';
    drawGate();
    stageHit(GATE.quest, 'The gate is open');
    setTimeout(closeSpringGate, 1400);
    return;
  }
  gateMsgEl.textContent = `${GATE.cells.filter(v => v).length}/9 stones clear.`;
}
function drawGate() {
  const c = gateCtx, S = 240, cell = 68, pad = (S - cell * 3) / 2;
  c.clearRect(0, 0, S, S);
  c.fillStyle = '#1e1610';
  c.fillRect(0, 0, S, S);
  for (let i = 0; i < 9; i++) {
    const x = pad + (i % 3) * cell, y = pad + Math.floor(i / 3) * cell;
    c.fillStyle = GATE.cells[i] ? '#3f7fae' : '#6b6459';    // water showing, or stone
    c.fillRect(x + 3, y + 3, cell - 6, cell - 6);
    if (!GATE.cells[i]) {
      c.fillStyle = '#544e45';
      c.fillRect(x + 12, y + 12, cell - 24, cell - 24);
    }
    c.strokeStyle = i === GATE.cur ? '#ffd435' : 'rgba(255,230,160,0.3)';
    c.lineWidth = i === GATE.cur ? 3 : 1;
    c.strokeRect(x + 3.5, y + 3.5, cell - 7, cell - 7);
  }
}
addEventListener('keydown', e => {
  if (!GATE.open) return;
  const r = Math.floor(GATE.cur / 3), col = GATE.cur % 3;
  if (e.code === 'ArrowUp' || e.code === 'KeyW') GATE.cur = ((r + 2) % 3) * 3 + col;
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') GATE.cur = ((r + 1) % 3) * 3 + col;
  else if (e.code === 'ArrowLeft' || e.code === 'KeyA') GATE.cur = r * 3 + (col + 2) % 3;
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') GATE.cur = r * 3 + (col + 1) % 3;
  else if (e.code === 'Enter' || e.code === 'NumpadEnter') gatePress();
  else if (e.code === 'Backspace') { closeSpringGate(); return; }
  else return;
  drawGate();
  e.preventDefault();
});


// ==================== the photograph: three people, a long time ago ====================
// Drawn once into an offscreen canvas so the same picture hangs on the wall as
// a texture and fills the viewer panel when you take it down to look at it.
// A tall man on the left, your mother on the right, and you between them —
// small enough that he is still holding your hand.
function drawPhoto(c, W, H) {
  c.fillStyle = '#d8c49a';                                   // aged paper
  c.fillRect(0, 0, W, H);
  const grd = c.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#c3ad7e');
  grd.addColorStop(0.62, '#d6c49c');
  grd.addColorStop(0.63, '#9a8b5e');                          // the grass line
  grd.addColorStop(1, '#7d7048');
  c.fillStyle = grd;
  c.fillRect(0, 0, W, H);

  // the sports park behind them: the hill, and the roof of the house he built
  c.fillStyle = 'rgba(120,104,70,0.55)';
  c.beginPath();
  c.moveTo(0, H * 0.63);
  c.quadraticCurveTo(W * 0.28, H * 0.34, W * 0.62, H * 0.63);
  c.fill();
  c.fillStyle = 'rgba(140,80,64,0.6)';
  c.fillRect(W * 0.74, H * 0.47, W * 0.16, H * 0.16);
  c.beginPath();
  c.moveTo(W * 0.71, H * 0.47);
  c.lineTo(W * 0.82, H * 0.38);
  c.lineTo(W * 0.93, H * 0.47);
  c.fill();

  const person = (x, foot, hgt, coat, hair, wide) => {
    const headR = hgt * 0.115;
    const bodyTop = foot - hgt + headR * 2;
    c.fillStyle = coat;                                       // body
    c.beginPath();
    c.moveTo(x - hgt * wide, foot);
    c.lineTo(x - hgt * wide * 0.8, bodyTop);
    c.lineTo(x + hgt * wide * 0.8, bodyTop);
    c.lineTo(x + hgt * wide, foot);
    c.closePath();
    c.fill();
    c.fillStyle = '#c7a882';                                  // face
    c.beginPath();
    c.arc(x, bodyTop - headR * 0.9, headR, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = hair;                                       // hair
    c.beginPath();
    c.arc(x, bodyTop - headR * 1.1, headR, Math.PI, 0);
    c.fill();
  };

  const base = H * 0.90;
  person(W * 0.30, base, H * 0.62, '#5d5340', '#4a4438', 0.13);          // him, dark coat
  person(W * 0.70, base, H * 0.58, '#7a5a52', '#3e332c', 0.14);          // your mother
  person(W * 0.50, base, H * 0.30, '#8f7a4e', '#6a5330', 0.15);          // you, very small

  // hands: he never let go of the small one
  c.strokeStyle = '#c7a882';
  c.lineWidth = Math.max(2, H * 0.012);
  c.beginPath();
  c.moveTo(W * 0.37, H * 0.62);
  c.lineTo(W * 0.455, H * 0.70);
  c.moveTo(W * 0.63, H * 0.63);
  c.lineTo(W * 0.545, H * 0.70);
  c.stroke();

  // sepia bloom, then the soft white border of a printed photograph
  const bloom = c.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.78);
  bloom.addColorStop(0, 'rgba(255,236,190,0)');
  bloom.addColorStop(1, 'rgba(74,54,30,0.45)');
  c.fillStyle = bloom;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = '#efe4c8';
  c.lineWidth = Math.max(4, H * 0.035);
  c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, W - c.lineWidth, H - c.lineWidth);
}
function photoTexture() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 196;
  drawPhoto(cv.getContext('2d'), cv.width, cv.height);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace ?? tex.colorSpace;
  return tex;
}

// the little window you read it in
const photoEl = document.getElementById('photoView');
const photoMsgEl = document.getElementById('photoMsg');
const photoCanvas = document.getElementById('photoCanvas');
const PHOTO = { open: false };
function openPhoto(msg) {
  PHOTO.open = true;
  uiOpen = true;
  document.exitPointerLock();
  drawPhoto(photoCanvas.getContext('2d'), photoCanvas.width, photoCanvas.height);
  photoMsgEl.textContent = msg || 'Three people at the park gate. One of them is you, very small.';
  photoEl.style.display = 'block';
}
function closePhoto() {
  PHOTO.open = false;
  uiOpen = false;
  photoEl.style.display = 'none';
  panelRelock();
}
addEventListener('keydown', e => {
  if (!PHOTO.open) return;
  if (e.code === 'Backspace' || e.code === 'Enter' || e.code === 'NumpadEnter') {
    closePhoto();
    e.preventDefault();
  }
});

// ==================== the strongbox letters: read them, one at a time ====================
// One every year, and never sent — the lid comes up on all twelve at once.
const LETTERS = [
  { year: 'Year one', text: "I meant to write something worth reading and instead I have been sat an hour with the pen dry. The valley put a figure on what I owed it and I am paying it off a labourer's wage at a time. That part I can explain. The rest I cannot, so I will just say: you are seven now. I know because I counted." },
  { year: 'Year two', text: 'Rented a room over a feed merchant\'s. It smells of grain and I do not mind it. Saw a boy your age on the street here, same walk as you, and had to stop and stand still a minute. Still paying it down. Slower than I hoped.' },
  { year: 'Year three', text: 'Half of it is gone now. I keep the sum written on the inside of this box lid so I cannot pretend to myself it is smaller than it is. I built a fence today for a man who reminded me of nobody, and was glad of it.' },
  { year: 'Year five', text: "Missed two years of writing even to a box nobody reads. No excuse except that it got harder, not easier. I hope your mother is telling you I am somewhere sensible and not making something of this into a mystery for you to solve." },
  { year: 'Year eight', text: "Debt's paid. Have been for a month. I have not gone home and I could not tell you honestly why, except that I have pictured it so many times I am frightened of the real thing not matching. That is a coward's reason and I know it." },
  { year: 'Year eleven', text: 'A man at the yard asked if I had family. I said a son, back home. First time in years I have said it out loud to anyone. Felt like putting a key back in a lock I had convinced myself was painted shut.' },
  { year: 'Year twelve', text: 'Packing the van tonight. If you are reading this it means I finally walked in the front door instead of writing another one of these and putting it under the others. Twelve of them. One for every year I owe you an explanation in person, which I mean to give, badly, starting now.' },
];
const lettersEl = document.getElementById('lettersView');
const lettersYearEl = document.getElementById('lettersYear');
const lettersTextEl = document.getElementById('lettersText');
const lettersCountEl = document.getElementById('lettersCount');
const LETTERS_STATE = { open: false, i: 0 };
function renderLetter() {
  const l = LETTERS[LETTERS_STATE.i];
  lettersYearEl.textContent = l.year;
  lettersTextEl.textContent = l.text;
  lettersCountEl.textContent = `${LETTERS_STATE.i + 1} / ${LETTERS.length}`;
}
function letterStep(d) {
  LETTERS_STATE.i = (LETTERS_STATE.i + d + LETTERS.length) % LETTERS.length;
  renderLetter();
}
function openLetters() {
  LETTERS_STATE.open = true;
  LETTERS_STATE.i = 0;
  uiOpen = true;
  document.exitPointerLock();
  renderLetter();
  lettersEl.style.display = 'block';
}
function closeLetters() {
  LETTERS_STATE.open = false;
  uiOpen = false;
  lettersEl.style.display = 'none';
  panelRelock();
}
document.getElementById('lettersPrev').addEventListener('click', () => letterStep(-1));
document.getElementById('lettersNext').addEventListener('click', () => letterStep(1));
addEventListener('keydown', e => {
  if (!LETTERS_STATE.open) return;
  if (e.code === 'ArrowLeft') { letterStep(-1); e.preventDefault(); }
  else if (e.code === 'ArrowRight') { letterStep(1); e.preventDefault(); }
  else if (e.code === 'Backspace' || e.code === 'Enter' || e.code === 'NumpadEnter') {
    closeLetters();
    e.preventDefault();
  }
});
// a finger swipe does the same as the arrow keys
let lettersTouchX = null;
lettersEl.addEventListener('touchstart', e => { lettersTouchX = e.touches[0].clientX; });
lettersEl.addEventListener('touchend', e => {
  if (lettersTouchX === null) return;
  const dx = e.changedTouches[0].clientX - lettersTouchX;
  if (Math.abs(dx) > 40) letterStep(dx < 0 ? 1 : -1);
  lettersTouchX = null;
});

// ==================== results coming back from the fixtures booth ====================
// A step can ask for a finishing time, a mark in a field event, or a series won
// at the hard setting. Only the step that is actually live is listening.
function questSportResult(evId, kind, value) {
  for (const q of quests) {
    if (q.state !== 'active' || !q.stages) continue;
    const s = questStage(q).sport;
    if (!s) continue;
    if (s.kind === 'time' && kind === 'time' && s.ev === evId) {
      if (value <= s.target) stageHit(q, 'Inside the time');
      else toast(`${value.toFixed(1)}s — he wants ${s.target}s or better. Go again.`);
    } else if (s.kind === 'score' && kind === 'score' && s.ev === evId) {
      if (value >= s.target) stageHit(q, s.name || 'Mark posted');
    } else if (s.kind === 'winhard' && kind === 'winhard' && value === 'hard') {
      stageHit(q, 'Won on hard');
    }
  }
}

// ==================== the twenty ====================
const dadQuests = [
  { id: 'reunion', main: true, requires: 'eve', giver: dad, title: 'The Man at the Back',
    desc: 'A grey-haired stranger watched the whole festival from the edge of the lamplight, and he knew your name before you said it. He says he has a place out at the sports park, and that he would rather explain it there than here.',
    stages: [
      { text: 'Walk out east to the red bungalow at the sports park.' },
      { text: 'The door is locked. He always kept a key under the water butt.' },
      { text: 'Look at what is hanging inside the door.' },
    ],
    statusReady: 'Talk to your father on his veranda.',
    readyToast: 'A photograph of three people. One of them is you, very small.',
    bubbleActive: 'The red house, west end of the park. I will be there.',
    bubbleReady: 'You came. (E)', bubbleDone: 'Twelve years. Let me start at the beginning.',
    nudge: 'The stranger from the festival is waiting out at the sports park.',
    remind: 'He nods east. "Down the avenue, past the fixtures booth. You cannot miss the red one."',
    onDone: dadGoInside },

  { id: 'unpack', main: true, requires: 'reunion', giver: dad, title: 'Still Living Out of Crates',
    desc: 'He never really moved in. Four crates of his have been sitting out in the weather around the park since the spring he came back, and the inside of the house looks like a man expecting to leave again.',
    stages: [
      { text: 'Find his four crates around the park.', n: 4 },
      { text: 'Stow them: the workbench and the shelf by the bed.', n: 2 },
      { text: 'Light the stove, so the place smells like somebody lives here.' },
    ],
    statusReady: 'Tell him the house is straight.',
    bubbleActive: 'Four of them. I kept meaning to.',
    bubbleReady: 'All squared away? (E)', bubbleDone: 'Feels like a house now. Nearly.' },

  { id: 'kitbag', main: true, requires: 'unpack', giver: dad, title: 'The Old Kit Bag',
    desc: 'He built every venue in this park and left something of himself at each one. Five pieces of his old kit are lying where he last used them — and the bag they belong in is behind the fixtures booth.',
    stages: [
      { text: 'Recover his kit: stables, track, pitch, poolside and lake quay.', n: 5 },
      { text: 'Find the kit bag itself, behind the fixtures booth.' },
      { text: 'Pack it, on the bed in the bungalow.' },
    ],
    statusReady: 'Take the packed bag back to your father.',
    bubbleActive: 'I competed in all of it, once.',
    bubbleReady: 'You found the lot? (E)', bubbleDone: 'Your mother packed that bag. I never unpacked it.' },

  { id: 'firstlesson', main: true, requires: 'kitbag', giver: dad, title: 'First Lesson',
    desc: 'Before he explains anything, he wants to see you run. Spikes on, walk the track so you know where the bends are, then enter the Sprint at the booth and come home in 8.6 seconds or better.',
    stages: [
      { text: 'Take his spiked shoes from the bungalow.' },
      { text: 'Walk the athletics track and check all four lane markers.', n: 4 },
      { text: 'Run the Sprint at the fixtures booth in 8.6s or better.',
        sport: { kind: 'time', ev: 'sprint', target: 8.6 } },
    ],
    statusReady: 'Tell him what you ran.',
    readyToast: 'That is a proper time. He was watching from the rail.',
    bubbleActive: 'The booth by the park gate. Sprint. Go.',
    bubbleReady: 'I saw it. (E)', bubbleDone: 'You run like I did. That is not entirely a compliment.',
    remind: 'Dad: "Spikes first, walk the bends, then the steward at the booth. 8.6 or better."' },

  { id: 'wolftracks', main: true, requires: 'firstlesson', giver: dad, title: 'Something in the Paddocks',
    desc: 'The groom has lost two horses this month and nobody will say the word out loud. Dad will. Read the ground between the stables and the racecourse, find where it happened, and tell the groom what is really out there.',
    stages: [
      { text: 'Find the four sets of tracks south of the stables.', n: 4 },
      { text: 'Follow them to the kill site, out past the sand school.' },
      { text: 'Tell the groom at the stables what you found.' },
    ],
    statusReady: 'Report back to your father.',
    bubbleActive: 'Wolves. I know tracks when I see them.',
    bubbleReady: 'Well? (E)', bubbleDone: 'A pack of five. They came the year the water went.' },

  { id: 'wolfhunt', main: true, requires: 'wolftracks', giver: dad, title: 'The Pack',
    desc: 'Five wolves work the paddocks between the stables and the racecourse. Take a bow from the archery field, thin them out, and get the horses back out to grass.',
    stages: [
      { text: 'Gather three loose arrows at the archery field.', n: 3 },
      { text: 'Take a bow from the archery instructor.' },
      { text: 'Hunt the pack with the bow, south of the stables.', n: 5 },
      { text: 'Open the paddock gate and let the horses out.' },
    ],
    statusReady: 'Tell your father the paddocks are quiet.',
    bubbleActive: 'Bow from the butts. Aim low, and lead them.',
    bubbleReady: 'All five? (E)', bubbleDone: 'The valley can sleep. That is the easy half done.',
    remind: 'Dad: "The bow comes to hand at the archery field. Then work the ground south of the stables."' },

  { id: 'stablewatch', main: true, requires: 'wolfhunt', giver: dad, title: 'Give Them Their Legs Back',
    desc: 'The horses have stood in their stalls for a month. Saddle one, walk the course to see what a month of neglect has done to the rail, then take it round in the Park Derby inside eighteen seconds.',
    stages: [
      { text: 'Fetch his old saddle from the bungalow workbench.' },
      { text: 'Walk the racecourse and check the three broken rail posts.', n: 3 },
      { text: 'Ride the Park Derby in 18s or better.',
        sport: { kind: 'time', ev: 'derby', target: 18 } },
    ],
    statusReady: 'Tell him how the horse went.',
    readyToast: 'The horse has its wind back — and so, nearly, does he.',
    bubbleActive: 'Take the black one. She has the most left in her.',
    bubbleReady: 'How did she go? (E)', bubbleDone: 'Your grandfather rode that course. So did I.' },

  { id: 'mumsword', main: true, requires: 'stablewatch', giver: dad, turnin: mum,
    title: 'A Letter He Cannot Deliver',
    desc: 'He has written to your mother and cannot make himself walk into the village to hand it over. He asks you to go the long way and look at three things on the road in, so you can tell him honestly whether the village would have him back.',
    stages: [
      { text: 'Take the letter from his workbench.' },
      { text: "Stop at the founder's statue, the plaza well and the festival stage.", n: 3 },
      { text: "Carry the letter to Mum's kitchen." },
    ],
    statusReady: "Give Mum the letter, at home in the village.",
    hand: 'letter', handOn: 'stage', turninLabel: 'Press E to give Mum the letter',
    bubbleActive: 'Straight there. Do not read it.',
    bubbleDone: 'She reads it twice, then folds it away. "Tell him I know."',
    remind: 'Dad: "Statue, well, stage. Then the house. Look at all three properly."' },

  { id: 'strongbox', main: true, requires: 'mumsword', giver: dad, title: 'The Iron Strongbox',
    desc: 'There is a bolted iron box on his bedroom floor and the key went into the river twelve years ago. There is a set of picks in the toolbox at the village car park, and the hinges will need oil from the blacksmith before anything moves at all.',
    stages: [
      { text: 'Borrow the picks from the toolbox at the village car park.' },
      { text: 'Get a can of oil from the blacksmith on the market square.' },
      { text: 'Pick the five-pin lock on the strongbox.' },
    ],
    statusReady: 'Ask him what the box was for.',
    readyToast: 'The lid comes up. It is full of letters — all addressed to you.',
    bubbleActive: 'Take your time with it. It has waited this long.',
    bubbleReady: 'You opened it. (E)',
    bubbleDone: 'One every year. I never could work out how to send the first.',
    remind: 'Dad: "Picks from the car park, oil from the smith. Then Enter on the green, and do not rush the last two pins."' },

  { id: 'letters', main: true, requires: 'strongbox', giver: dad, title: 'Three He Did Send',
    desc: 'Three of the letters never made the box — he left them at the places he was working the year he wrote them. Find all three, then sit at his table and read them in the order they were written.',
    stages: [
      { text: 'Find the letters: the racecourse, the tennis courts, the golf tees.', n: 3 },
      { text: 'There is a fourth, weighted under a stone at the lake quay.' },
      { text: 'Sit at his table and read them through.' },
    ],
    statusReady: 'Ask him about the year the letters stop.',
    bubbleActive: 'I wrote them on the job and never went back for them.',
    bubbleReady: 'You have read them. (E)', bubbleDone: 'They stop the year I ran out of things to promise.' },

  { id: 'dryspring', main: true, requires: 'letters', giver: dad, title: 'The Water That Stopped',
    desc: 'Every letter circles the same year: the year the valley river dried up, the crops failed and the village gave up the festival. It began at a spring on the north face of the boulder hill. Go and see what is left of it.',
    stages: [
      { text: 'Find the spring on the north face of the boulder hill.' },
      { text: 'Follow the dry bed east — three reaches of it.', n: 3 },
      { text: "Climb to the summit and find the founder's sluice gate." },
    ],
    statusReady: 'Tell him what the spring looks like now.',
    readyToast: 'A stone mouth, a dry basin, and a jammed iron gate at the top of the hill.',
    bubbleActive: 'North face. The far side from where the climbers start.',
    bubbleReady: 'Dry, is it. (E)',
    bubbleDone: 'I know why. I was the one holding the bar that day.',
    nudge: 'Your father is waiting at the bungalow.',
    remind: 'Dad: "Round the back of the hill — the side nobody climbs. Then all the way up."' },

  { id: 'springgate', main: true, requires: 'dryspring', giver: dad, title: "The Founder's Gate",
    desc: 'Under the watchfire is the sluice the founder cut: nine stones that let the hill feed the valley. Dad jammed it in a race twelve years ago and could never work it loose alone. Clear the fallen rock first — then every stone you shift will move the four around it.',
    stages: [
      { text: 'Clear three fallen rocks out of the channel at the summit.', n: 3 },
      { text: 'Work the gate until all nine stones are clear.' },
      { text: 'Go down the north face and watch the spring come back.' },
    ],
    statusReady: 'Get back to him and tell him the water is running.',
    readyToast: 'Water comes down the terraces like something let out of a cage.',
    bubbleActive: 'Nine stones. They move together — that is the whole trick of it.',
    bubbleReady: 'I can hear it from here. (E)',
    bubbleDone: 'Twelve years I have been trying to give that back.',
    onDone: startRiver,
    remind: 'Dad: "Top of the hill, by the watchfire. Arrow keys and Enter, and think two moves ahead."' },

  { id: 'followwater', main: true, requires: 'springgate', giver: dad, title: 'Follow It Down',
    desc: 'The river has cut its old course again: out over the ring road, along the top of the valley, down the eastern side and into the rowing lake. Walk the whole length of it and see what it has taken with it.',
    stages: [
      { text: 'Walk the upper reaches, from the ring road to the north bend.', n: 3 },
      { text: 'Walk the lower reaches, down the eastern side to the lake.', n: 3 },
      { text: 'Tell the cox at the boathouse the lake is rising.' },
    ],
    statusReady: 'Report back on the river.',
    bubbleActive: 'It will find the lake. It always did.',
    bubbleReady: 'All the way down? (E)', bubbleDone: 'The lake is three feet higher already.' },

  { id: 'bridge', main: true, requires: 'followwater', giver: dad, title: 'The Eastern Crossing',
    desc: 'The water has cut the eastern park off at the old crossing, where nothing is left but four stone piers. Timber from the village, iron from the park, and he will raise a footbridge on them tonight.',
    stages: [
      { text: 'Gather four loads of timber from around the village.', n: 4 },
      { text: 'Gather four loads of iron from around the sports park.', n: 4 },
      { text: 'Haul the lot out to the piers at the eastern crossing.' },
    ],
    statusReady: 'Fetch your father to the crossing.',
    bubbleActive: 'Good timber and good iron. Nothing rotten.',
    bubbleReady: 'That is a bridge, that is. (E)',
    bubbleDone: 'Up by nightfall. Your grandfather would have liked that.',
    onDone: buildFootbridge },

  { id: 'lakerun', main: true, requires: 'bridge', giver: dad, title: 'The Water Is Yours Now',
    desc: 'The pool is the thing in this park he is proudest of, and you have never swum in it. Goggles from the coach, two lengths to find the walls, then the Freestyle Race in twelve seconds or better.',
    stages: [
      { text: 'Get a pair of goggles from the swimming coach.' },
      { text: 'Swim a length: touch both ends of the pool.', n: 2 },
      { text: 'Race the Freestyle in 12s or better.',
        sport: { kind: 'time', ev: 'swim', target: 12 } },
    ],
    statusReady: 'Tell him how the swim went.',
    bubbleActive: 'Long strokes. Do not fight it.',
    bubbleReady: 'Well? (E)', bubbleDone: 'I built that pool the winter I could not come home.' },

  { id: 'steadyhand', main: true, requires: 'lakerun', giver: dad, title: 'A Steady Hand',
    desc: 'You shot wolves with that bow. Now he would like to see you shoot for a card: thirty points or better over a six-arrow Target Round — and the quiver goes back to the instructor afterwards.',
    stages: [
      { text: 'Collect four arrows left down the archery field.', n: 4 },
      { text: 'Score 30 or more in the archery Target Round at the booth.',
        sport: { kind: 'score', ev: 'archery', target: 30, name: 'Thirty on the card' } },
      { text: 'Hand the quiver back to the archery instructor.' },
    ],
    statusReady: 'Show him your card.',
    bubbleActive: 'Six arrows. Breathe out on the loose.',
    bubbleReady: 'Thirty? (E)', bubbleDone: 'Better than I ever shot. I mean that.' },

  { id: 'founderscup', main: true, requires: 'steadyhand', giver: dad, title: "The Founder's Cup",
    desc: 'The one he never won. Two marks at the athletics field — a long jump of five metres and a javelin of forty — and the cup itself is in a box under the fixtures booth.',
    stages: [
      { text: 'Post a long jump of 5.00m or better.',
        sport: { kind: 'score', ev: 'longjump', target: 5, name: 'Five metres' } },
      { text: 'Post a javelin throw of 40m or better.',
        sport: { kind: 'score', ev: 'javelin', target: 40, name: 'Forty metres' } },
      { text: 'Collect the cup from the steward at the fixtures booth.' },
    ],
    statusReady: 'Put the cup in his hands.',
    bubbleActive: 'Five and forty. I managed one of them, once.',
    bubbleReady: 'Both of them?! (E)', bubbleDone: 'It goes on the shelf. Top row.' },

  { id: 'oldrival', main: true, requires: 'founderscup', giver: dad, title: 'Nobody Goes Easy',
    desc: 'The park has a reputation to keep and he wants it kept properly. Read the honours board, win any fixture outright with the level set to Hard, and put your own name up there.',
    stages: [
      { text: 'Read the honours board at the fixtures booth.' },
      { text: 'Win any fixture at the booth on the Hard setting, with AI opponents.',
        sport: { kind: 'winhard' } },
      { text: 'Carve your name into the honours board.' },
    ],
    statusReady: 'Tell him you took it.',
    readyToast: 'Won on Hard, and your name is on the board under his.',
    bubbleActive: 'Hard. Any event. No excuses afterwards.',
    bubbleReady: 'On hard? (E)', bubbleDone: 'That is the park finished, then. Now the rest of it.' },

  { id: 'thetruth', main: true, requires: 'oldrival', giver: dad, title: 'Why He Went',
    desc: 'He will not tell it straight. Three people saw that day: the groom at the stables, the jockey at the racecourse and Old Maren at the plaza. Hear all three, then open the boathouse locker where he says the rest of it is — and take what is inside to somebody who can read it.',
    stages: [
      { text: 'Hear all three accounts of the day the water stopped.', n: 3 },
      { text: 'Search the boathouse locker at the lake quay.' },
      { text: 'Take the debt book to Old Maren at the plaza and have her read it.' },
    ],
    statusReady: 'Take what you found back to your father.',
    readyToast: "Maren turns every page. \"Paid in full. Twelve years of it, in his hand.\"",
    bubbleActive: 'Ask them. I would rather you heard it from someone else first.',
    bubbleReady: 'You have been to the locker. (E)',
    bubbleDone: 'I owed the valley a river. I could not come home until I could give it back.',
    remind: 'Dad: "The groom, the jockey, and Maren. Then the locker at the quay."' },

  { id: 'threeplates', main: true, requires: 'thetruth', giver: dad, turnin: mum,
    title: 'Both of You, At the Same Table',
    desc: 'The debt is paid, the river runs and the festival is lit. There is one door left he has not been able to walk through. Lay a third place at your own table, get something worth eating on it, and then go and fetch your mother.',
    stages: [
      { text: 'Set a third place at the table in your house.' },
      { text: 'Fetch a fresh loaf from the bakery on the market square.' },
      { text: 'Pick flowers from the north quarter for the table.' },
    ],
    statusReady: 'Tell Mum that Dad is waiting on the veranda.',
    readyToast: 'Three plates, bread and flowers. It has been a long time since there were three.',
    bubbleActive: 'I will follow you. Give me a minute at the door.',
    bubbleReady: 'You have been out at the park all week... (E)',
    bubbleDone: 'She takes off her apron, and the two of you walk east together.',
    onDone: familyEnding },
];
for (const q of dadQuests) {
  q.state = 'none';
  q.progress = 0;
  q.stage = 0;
  if (!q.turnin) q.turnin = q.giver;
  if (!q.total) q.total = 1;
  q.statusActive = q.statusActive || q.stages[0].text;
  quests.push(q);
}

// ==================== where each step sends you ====================
// Props built here rather than reused, so a bridge timber does not look like a
// festival crate.
function makeToolCrate() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), mat.woodD);
  box.position.y = 0.25; box.castShadow = true; g.add(box);
  for (const py of [0.08, 0.44]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.64), mat.steel);
    band.position.y = py; g.add(band);
  }
  return g;
}
function makeKitProp(colour) {
  const g = new THREE.Group();
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8),
                             new THREE.MeshLambertMaterial({ color: colour }));
  bag.scale.set(1.5, 0.8, 0.9);
  bag.position.y = 0.21;
  bag.castShadow = true;
  g.add(bag);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 12, Math.PI), mat.woodD);
  strap.position.y = 0.36;
  g.add(strap);
  return g;
}
function makeTowelProp(colour) {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: colour });
  // a loosely folded towel: a stack of flat, slightly offset slabs rather
  // than one block, so it reads as cloth and not a weight
  const layers = [[0.5, 0.34, 0, 0, 0.02],
                   [0.46, 0.30, 0.02, -0.015, 0.07],
                   [0.4, 0.26, -0.03, 0.02, 0.12]];
  for (const [w, d, ox, oz, oy] of layers) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, d), m);
    slab.position.set(ox, oy, oz);
    slab.rotation.y = ox * 0.6;
    slab.castShadow = true;
    g.add(slab);
  }
  return g;
}
function makeShinPadProp(colour) {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: colour });
  const strapM = new THREE.MeshLambertMaterial({ color: 0x2a2a28 });
  // a pair of shin guards, standing on end side by side: a solid flattened
  // paddle shape (closed, so it reads from every angle) with a rounded cap
  // and two dark straps across the front
  for (const side of [-1, 1]) {
    const pad = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.3, 12), m);
    shell.scale.z = 0.45;
    shell.position.y = 0.15;
    shell.castShadow = true;
    pad.add(shell);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), m);
    cap.scale.z = 0.45;
    cap.position.y = 0.3;
    cap.castShadow = true;
    pad.add(cap);
    for (const oy of [0.08, 0.2]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.02), strapM);
      strap.position.set(0, oy, 0.028);
      pad.add(strap);
    }
    pad.position.set(side * 0.14, 0, 0);
    g.add(pad);
  }
  return g;
}
function makeBootProp(colour) {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: colour });
  const soleM = new THREE.MeshLambertMaterial({ color: 0x2a2420 });
  // a pair of riding boots, standing: a low foot and a tall leaning shaft
  for (const side of [-1, 1]) {
    const boot = new THREE.Group();
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.32), soleM);
    sole.position.set(0, 0.015, 0.02);
    boot.add(sole);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.28), m);
    foot.position.set(0, 0.075, 0.03);
    foot.castShadow = true;
    boot.add(foot);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.42, 10), m);
    shaft.position.set(0, 0.33, -0.09);
    shaft.rotation.x = -0.16;
    shaft.castShadow = true;
    boot.add(shaft);
    boot.position.set(side * 0.13, 0, 0);
    boot.rotation.y = side * 0.4;
    g.add(boot);
  }
  return g;
}
function makeSpikeShoeProp(colour) {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: colour });
  const soleM = new THREE.MeshLambertMaterial({ color: 0xeeeeee });
  const spikeM = new THREE.MeshLambertMaterial({ color: 0x888888 });
  // a pair of sprint spikes, low and pointed, sole studded with short spikes
  for (const side of [-1, 1]) {
    const shoe = new THREE.Group();
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.3), soleM);
    sole.position.y = 0.012;
    shoe.add(sole);
    const upper = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), m);
    upper.scale.set(1, 0.7, 1.7);
    upper.position.set(0, 0.06, 0);
    upper.castShadow = true;
    shoe.add(upper);
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.1), m);
    tongue.position.set(0, 0.1, -0.08);
    shoe.add(tongue);
    for (const [sx, sz] of [[-0.03, 0.08], [0.03, 0.08], [-0.03, -0.02], [0.03, -0.02], [0, -0.11]]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.03, 5), spikeM);
      spike.position.set(sx, -0.014, sz);
      shoe.add(spike);
    }
    shoe.position.set(side * 0.12, 0.02, 0);
    shoe.rotation.y = side * 0.35;
    g.add(shoe);
  }
  return g;
}
function makeVestProp(colour) {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: colour });
  const trimM = new THREE.MeshLambertMaterial({ color: 0xf2ece0 });
  // a rowing vest, standing up on its hem: a solid torso panel (so it
  // reads from every angle, not just face-on), a collar patch and a
  // high-vis stripe across the chest, with shoulder straps over the top
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.09), m);
  body.position.y = 0.22;
  body.castShadow = true;
  g.add(body);
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.1), trimM);
  collar.position.set(0, 0.4, 0);
  g.add(collar);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.1), trimM);
  stripe.position.set(0, 0.22, 0);
  g.add(stripe);
  for (const sx of [-0.11, 0.11]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.24), m);
    strap.position.set(sx, 0.4, -0.06);
    strap.rotation.x = -0.5;
    strap.castShadow = true;
    g.add(strap);
  }
  return g;
}
function makeDuffelProp(colour) {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: colour });
  const trimM = new THREE.MeshLambertMaterial({ color: 0x3a3228 });
  // an old kit bag, lying on its side: a cylindrical body, round end caps,
  // a zip seam down the top and a carry strap
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.62, 12), m);
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.19;
  body.castShadow = true;
  g.add(body);
  for (const ex of [-0.31, 0.31]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12), trimM);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(ex, 0.19, 0);
    g.add(cap);
  }
  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.02, 0.03), trimM);
  zip.position.set(0, 0.38, 0);
  g.add(zip);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 6, 12, Math.PI * 1.3), trimM);
  strap.rotation.z = Math.PI / 2;
  strap.rotation.y = Math.PI / 2;
  strap.position.set(0, 0.34, 0);
  g.add(strap);
  return g;
}
// A bouquet just for the family table, built the same way as the side quest's
// but kept as its own prop: sharing `hands.flowers` with "A Fresh Bouquet"
// meant finishing this quest could leave you holding flowers forever if that
// unrelated side quest was still active — now the two can never collide.
const tableFlowersHand = makeBouquetMesh(0xf4f0e8, 0x2f5fb8, [0x3f6fd8, 0xf6f6f2, 0x8fb8f0, 0xf6f6f2, 0x3f6fd8], 0xf0cc48);
// The same blue and white flowers, growing in a clump
function makeTableFlowersPatch() {
  const g = new THREE.Group(), eye = lambert(0xf0cc48);
  const cols = [0x3f6fd8, 0xf6f6f2, 0x8fb8f0].map(lambert);
  for (const [i, x, z, h] of [[0, 0, 0, 0.36], [1, -0.13, 0.05, 0.28], [2, 0.12, 0.07, 0.3], [1, 0.07, -0.12, 0.33], [0, -0.09, -0.11, 0.25]]) {
    addPart(g, new THREE.CylinderGeometry(0.01, 0.014, h, 5), mat.leaf2, x, h / 2, z);
    addPart(g, new THREE.SphereGeometry(0.055, 7, 5), mat.leaf2, x + 0.04, h * 0.35, z, 0, 0, 0.6).scale.set(1, 0.18, 0.4);
    addBloom(g, cols[i], eye, x, h, z, 1.05);
  }
  return g;
}
handItem(tableFlowersHand, -0.32, -0.4, -0.68, -0.06);
hands.tableFlowers = tableFlowersHand;
// Wolf prints: a pad and four toes each
function makeTracksProp() {
  const g = new THREE.Group();
  const m = lambert(0x4a4034);
  for (let i = 0; i < 5; i++) {
    const paw = new THREE.Group();
    addPart(paw, new THREE.CircleGeometry(0.085, 10), m, 0, 0, 0, -Math.PI / 2, 0, 0).scale.x = 1.2;
    for (const [x, z] of [[-0.105, 0.08], [-0.042, 0.135], [0.042, 0.135], [0.105, 0.08]])
      addPart(paw, new THREE.CircleGeometry(0.036, 8), m, x, 0, z, -Math.PI / 2, 0, 0);
    paw.position.set((i % 2) * 0.4 - 0.2, 0.028, i * 0.55);
    paw.rotation.y = (i % 2 ? -1 : 1) * 0.12;
    g.add(paw);
  }
  return g;
}
// Kill site: churned earth, hoofprints, a torn halter and grey mane
function makeKillSiteProp() {
  const g = new THREE.Group();
  const earth = lambert(0x5a4632), wet = lambert(0x3e3024), leather = lambert(0x7a4a28), mane = lambert(0xb4b4b8);
  for (const [x, z, r, sx] of [[0, 0, 0.8, 1.3], [0.8, 0.6, 0.5, 1.2], [-0.8, 0.5, 0.45, 1.4], [0.2, 1.2, 0.5, 1.5]])
    addPart(g, new THREE.CircleGeometry(r, 9), earth, x, 0.024 + r * 0.004, z, -Math.PI / 2, 0, x).scale.x = sx;
  for (const [x, z, a] of [[-0.35, 0.1, 0.3], [0.3, -0.25, 1.2], [0.85, 0.65, 2.1], [-0.8, 0.5, 4], [0.1, 1.15, 5.2]])
    addPart(g, new THREE.RingGeometry(0.07, 0.12, 12, 1, 0, Math.PI * 1.5), wet, x, 0.034, z, -Math.PI / 2, 0, a);
  for (let i = 0; i < 9; i++)
    addPart(g, new THREE.IcosahedronGeometry(0.05 + (i % 3) * 0.025, 0), i % 2 ? earth : wet,
            Math.cos(i * 2.4) * (0.5 + i * 0.09), 0.04, 0.4 + Math.sin(i * 2.4) * (0.4 + i * 0.07), i, i, 0);
  addPart(g, new THREE.TorusGeometry(0.16, 0.02, 5, 16, Math.PI * 1.6), leather, 0.1, 0.06, 0.45, -Math.PI / 2, 0, 0.5);
  addPart(g, new THREE.BoxGeometry(0.34, 0.015, 0.045), leather, 0.4, 0.05, 0.3, 0, 0.5, 0);
  addPart(g, new THREE.TorusGeometry(0.035, 0.009, 5, 12), mat.steel, 0.24, 0.06, 0.4, -Math.PI / 2, 0, 0);
  for (let i = 0; i < 6; i++)
    addPart(g, new THREE.BoxGeometry(0.26, 0.008, 0.012), mane, -0.4, 0.045 + i * 0.004, 0.65 + i * 0.022, 0, i * 0.22 - 0.5, 0);
  return g;
}
function makeLetterProp() {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 0.16), mat.white);
  paper.position.y = 0.02;
  paper.rotation.y = Math.random();
  paper.castShadow = true;
  g.add(paper);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.016, 8),
                              new THREE.MeshLambertMaterial({ color: 0xa82828 }));
  seal.position.y = 0.032;
  g.add(seal);
  return g;
}
// The quay letter, pinned down by a beach stone
function makeWeightedLetterProp() {
  const g = makeLetterProp();
  addPart(g, new THREE.SphereGeometry(0.075, 9, 7), riverMat.stone, -0.055, 0.06, -0.035, 0, 0.6, 0).scale.set(1.25, 0.65, 0.9);
  return g;
}
// English saddle: dipped seat, curved flaps, girth straps and stirrups
function makeSaddleProp() {
  const g = new THREE.Group();
  const leather = new THREE.MeshLambertMaterial({ color: 0x8a5230, side: THREE.DoubleSide });
  const dark = new THREE.MeshLambertMaterial({ color: 0x5e3620, side: THREE.DoubleSide });
  const pad = lambert(0xe8dfca);
  // a sheet bent over the horse's back: x across, z front to back
  const sheet = (half, from, to, height, m) => {
    const geo = new THREE.PlaneGeometry(1, 1, 12, 10), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, v = p.getY(i) + 0.5, z = from + (to - from) * v;
      const wide = half * (0.72 + 0.28 * Math.sin(v * Math.PI));
      p.setXYZ(i, Math.sin(u * 1.35) * wide, height(v) - (1 - Math.cos(u * 1.35)) * half * 1.35, z);
    }
    geo.computeVertexNormals();
    return addPart(g, geo, m);
  };
  const dip = v => 0.3 + Math.pow(Math.abs(v - 0.45) * 2, 2.2) * 0.075;
  sheet(0.2, -0.25, 0.25, () => 0.265, pad);
  sheet(0.185, -0.21, 0.13, () => 0.282, dark);
  sheet(0.125, -0.22, 0.23, dip, leather);
  addPart(g, new THREE.TorusGeometry(0.085, 0.02, 7, 14, Math.PI), leather, 0, 0.3, 0.215, -0.3, 0, 0).scale.y = 0.9;
  addPart(g, new THREE.TorusGeometry(0.055, 0.017, 7, 12, Math.PI), leather, 0, 0.32, -0.21, 0.3, 0, 0);
  for (const side of [-1, 1]) {
    addPart(g, new THREE.BoxGeometry(0.012, 0.1, 0.026), dark, side * 0.188, 0.11, -0.03);
    addPart(g, new THREE.TorusGeometry(0.035, 0.007, 6, 14, Math.PI), mat.steel, side * 0.188, 0.035, -0.03, 0, Math.PI / 2, 0);
    addPart(g, new THREE.BoxGeometry(0.026, 0.008, 0.08), mat.steel, side * 0.188, 0.033, -0.03);
    addPart(g, new THREE.SphereGeometry(0.009, 6, 5), lambert(0xe0b63e), side * 0.09, 0.315, -0.17);
  }
  return g;
}
function makeTimberProp() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 1.5), mat.woodL);
    beam.position.set((i - 1) * 0.25, 0.09 + (i === 1 ? 0.16 : 0), 0);
    beam.castShadow = true;
    g.add(beam);
  }
  return g;
}
function makeIronProp() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.2), mat.steel);
    bar.position.set((i % 2) * 0.16 - 0.08, 0.06 + Math.floor(i / 2) * 0.11, 0);
    bar.castShadow = true;
    g.add(bar);
  }
  return g;
}
// Three broadheads for the hunt, tied with cord
function makeArrowBundle() {
  const g = new THREE.Group();
  for (const [x, z, lean] of [[-0.045, 0, 0.09], [0.045, 0.01, -0.09], [0, 0.05, 0]]) {
    const arrow = makeArrowStick(0x6a5a48, 0xd8d0bc, true);
    arrow.position.set(x * 0.5, 0, z);
    arrow.rotation.z = lean;
    g.add(arrow);
  }
  addPart(g, new THREE.CylinderGeometry(0.055, 0.055, 0.05, 9), lambert(0xc8a468), 0, 0.42, 0.018);
  return g;
}
// Leather quiver of target arrows, feathers up
function makeQuiverProp() {
  const g = new THREE.Group();
  const hide = lambert(0x8a5a30), trim = lambert(0x4a2e1a);
  addPart(g, new THREE.CylinderGeometry(0.085, 0.055, 0.62, 12), hide, 0, 0.25, 0);
  for (const [y, r] of [[-0.04, 0.06], [0.54, 0.092]])
    addPart(g, new THREE.CylinderGeometry(r, r, 0.045, 12), trim, 0, y, 0);
  addPart(g, new THREE.CylinderGeometry(0.075, 0.075, 0.01, 12), mat.dark, 0, 0.563, 0);
  // shoulder strap hanging slack, and a stitched cross
  addPart(g, new THREE.TorusGeometry(0.26, 0.011, 5, 18, Math.PI), trim, -0.07, 0.26, 0, 0, 0, Math.PI / 2 + 0.05).scale.y = 0.38;
  for (const t of [-0.7, 0.7]) addPart(g, new THREE.BoxGeometry(0.012, 0.16, 0.012), trim, 0, 0.3, 0.073, -0.05, 0, t);
  for (const [x, z] of [[-0.035, -0.015], [0.035, -0.02], [0, 0.035], [0.005, -0.045]]) {
    const arrow = makeArrowStick(0xf0c830, 0x2f6fc0);
    arrow.position.set(x, 0.03, z);
    arrow.rotation.set(z * 1.5, x * 20, -x * 1.5);
    g.add(arrow);
  }
  return g;
}
function makeRockProp() {
  const r = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), riverMat.stone);
  r.position.y = 0.22;
  r.rotation.set(Math.random(), Math.random() * 3, 0);
  r.castShadow = true;
  const g = new THREE.Group();
  g.add(r);
  return g;
}
function makePicksProp() {
  const g = new THREE.Group();
  const roll = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.2),
                              new THREE.MeshLambertMaterial({ color: 0x6a4028 }));
  g.add(roll);
  for (let i = 0; i < 5; i++) {
    const pick = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.26), mat.steel);
    pick.position.set(-0.12 + i * 0.06, 0.025, -0.05);
    g.add(pick);
  }
  return g;
}
function makeOilCanProp() {
  const g = new THREE.Group();
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.18, 12), mat.steel);
  can.position.y = 0.09;
  g.add(can);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.08, 12), dadRed);
  top.position.y = 0.22;
  g.add(top);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.2, 6), mat.steel);
  spout.position.set(0.05, 0.32, 0);
  spout.rotation.z = -0.5;
  g.add(spout);
  return g;
}
function makeGogglesProp() {
  const g = new THREE.Group();
  const lens = new THREE.MeshLambertMaterial({ color: 0x2f9ec4 });
  for (const sx of [-0.08, 0.08]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 14), mat.dark);
    rim.position.set(sx, 0.06, 0);
    g.add(rim);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 14), lens);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(sx, 0.06, 0);
    g.add(glass);
  }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 6, 16, Math.PI), mat.dark);
  strap.rotation.x = -Math.PI / 2;
  strap.position.y = 0.06;
  g.add(strap);
  return g;
}
function makeCupProp() {
  const g = new THREE.Group();
  const gold = new THREE.MeshLambertMaterial({ color: 0xd0a63c });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.06, 12), mat.woodD);
  base.position.y = 0.03;
  g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.12, 8), gold);
  stem.position.y = 0.12;
  g.add(stem);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.06, 0.2, 14), gold);
  bowl.position.y = 0.28;
  g.add(bowl);
  for (const sx of [-0.13, 0.13]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12), gold);
    handle.position.set(sx, 0.29, 0);
    g.add(handle);
  }
  return g;
}
function makeLedgerProp() {
  const g = new THREE.Group();
  const cover = new THREE.MeshLambertMaterial({ color: 0x5a3426 });
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.32), dadTrim);
  g.add(pages);
  for (const y of [-0.032, 0.032]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.014, 0.35), cover);
    board.position.y = y;
    g.add(board);
  }
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.078, 0.35), cover);
  spine.position.x = -0.135;
  g.add(spine);
  return g;
}

// ==================== Quest items in hand ====================
const dadHands = [];
// step counts on past the last stage: 'ready' is stages.length
function dadHand(key, questId, mesh, scale, at, rot, when) {
  mesh.scale.setScalar(scale);
  handItem(mesh, at[0], at[1], at[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  hands[key] = mesh;
  dadHands.push({ mesh, quest: questById(questId), when });
}
// size, position and turn in another player's hand
function remoteHold(key, s, p, r = [0, 0, 0]) { hands[key].userData.remote = { s, p, r }; }
const LEFT = [-0.34, -0.36, -0.72];
dadHand('dadCrate', 'unpack', makeToolCrate(), 0.4, [-0.3, -0.48, -0.75], [0, 0.4, 0],
        (step, n) => (step === 0 && n > 0) || step === 1);
dadHand('duffel', 'kitbag', makeDuffelProp(0x6a5a3c), 0.28, [-0.28, -0.38, -0.85], [0, 0, Math.PI / 2],
        step => step >= 2);
dadHand('spikes', 'firstlesson', makeSpikeShoeProp(0xd94848), 0.45, LEFT, [0.45, 0, -0.08],
        step => step >= 1);
dadHand('wolfArrows', 'wolfhunt', makeArrowBundle(), 0.45, LEFT, [0.3, 0.3, 0],
        (step, n) => (step === 0 && n > 0) || step === 1 || step === 2);
dadHand('saddle', 'stablewatch', makeSaddleProp(), 0.6, [-0.32, -0.42, -0.75], [0.3, 1.95, 0],
        step => step === 1 || step === 2);
dadHand('lockPicks', 'strongbox', makePicksProp(), 0.6, [-0.32, -0.32, -0.68], [0.5, 0.2, 0],
        step => step === 1 || step === 2);
dadHand('oilCan', 'strongbox', makeOilCanProp(), 0.6, [0.32, -0.42, -0.7], [0, 0.3, 0],
        step => step === 2);
dadHand('dadLetters', 'letters', makeLetterProp(), 0.9, [-0.24, -0.34, -0.62], [0.5, 0, 0.1],
        (step, n) => (step === 0 && n > 0) || step === 1 || step === 2);
dadHand('timber', 'bridge', makeTimberProp(), 0.28, [-0.34, -0.38, -0.8], [0.1, 0.5, 0],
        (step, n) => (step === 0 && n > 0) || step === 1 || step === 2);
dadHand('iron', 'bridge', makeIronProp(), 0.32, [0.34, -0.38, -0.8], [0.1, -0.5, 0],
        (step, n) => (step === 1 && n > 0) || step === 2);
dadHand('goggles', 'lakerun', makeGogglesProp(), 0.7, [-0.3, -0.34, -0.68], [0.2, 0.3, 0],
        step => step === 1 || step === 2);
dadHand('quiverArrows', 'steadyhand', makeQuiverProp(), 0.45, LEFT, [0.3, 0.3, 0],
        (step, n) => (step === 0 && n > 0) || step === 1 || step === 2);
dadHand('foundersCup', 'founderscup', makeCupProp(), 0.65, [-0.32, -0.46, -0.72], [0, 0.3, 0],
        step => step >= 3);
dadHand('ledger', 'thetruth', makeLedgerProp(), 0.6, [-0.3, -0.34, -0.68], [0.6, 0.2, 0],
        step => step >= 2);

remoteHold('dadCrate', 0.75, [-0.05, -0.85, 0.3]);
remoteHold('duffel', 0.8, [0, -0.98, 0.05], [0, Math.PI / 2, 0]);
remoteHold('spikes', 0.9, [0, -0.72, 0.24]);
remoteHold('wolfArrows', 1, [-0.08, -0.9, 0.12]);
remoteHold('saddle', 1, [0, -0.74, 0.28]);
remoteHold('lockPicks', 0.8, [0, -0.67, 0.2]);
remoteHold('oilCan', 0.9, [0, -0.75, 0.18]);
remoteHold('dadLetters', 1.1, [0, -0.67, 0.18], [0.5, 0, 0]);
remoteHold('timber', 0.75, [0, -0.78, 0.15]);
remoteHold('iron', 0.8, [0, -0.72, 0.15]);
remoteHold('goggles', 1, [0, -0.72, 0.16]);
remoteHold('quiverArrows', 1, [-0.08, -0.9, 0.12]);
remoteHold('foundersCup', 1, [0, -0.78, 0.2]);
remoteHold('ledger', 0.9, [0, -0.72, 0.16], [0.6, 0, 0]);

function updateDadHands() {
  const free = !COMP.on && !horse && !swimming && !rowing;
  for (const h of dadHands) {
    const q = h.quest;
    const held = q.state === 'active' || q.state === 'ready';
    h.mesh.visible = free && held && !!h.when(q.state === 'ready' ? q.stages.length : q.stage, q.progress);
  }
}

// a small helper, because nearly every step below is "here are N spots"
function stagePoints(questId, stage, spots, r, label, thing, meshFn, y) {
  for (const [x, z] of spots) {
    const p = addPoint(questId, x, z, r, label, thing, meshFn ? meshFn() : null, undefined, y);
    p.stage = stage;
    if (y !== undefined) p.minY = y - 0.7;
  }
}
// and one, for a single-spot step
function stagePoint(questId, stage, x, z, r, label, thing, mesh, fn, y) {
  const p = addPoint(questId, x, z, r, label, thing, mesh, fn, y);
  p.stage = stage;
  return p;
}

// -- 1. reunion: the house, the key, the photograph --
stagePoint('reunion', 0, BUNGALOW.x, BUNGALOW.z + 5.8, 3.2,
           'Press E to look over the red bungalow', null, null,
           q => { toast('Red boards, a wide veranda, and one light left on inside.'); stageHit(q); return 'keep'; });
stagePoint('reunion', 1, BUNGALOW.x + 3.1, BUNGALOW.z + 4.5, 2.0,
           'Press E to tip up the water butt', null, null,
           q => { toast('A brass key, green with age. The door swings open.'); dadGoHome(); stageHit(q); bungalowDoorSync(); return 'keep'; });
stagePoint('reunion', 2, BUNGALOW.x + 2.4, BUNGALOW.z + 3.6, 2.2,
           'Press E to look at the photograph', null, null,
           q => { openPhoto('Three people at the park gate. One of them is you, very small.');
                  stageHit(q); return 'keep'; });

// -- 2. unpack: crates outside, then stowed, then the stove --
stagePoints('unpack', 0, [[89, -13], [101, -24], [92, -26], [104, -14]], 2,
            'Press E to shoulder the crate', 'Crate', makeToolCrate);
stagePoints('unpack', 1, [[BUNGALOW.x + 2.6, BUNGALOW.z - 3.2], [BUNGALOW.x - 3.9, BUNGALOW.z - 2.5]], 1.8,
            'Press E to stow the crate', 'Crate stowed', null);
stagePoint('unpack', 2, BUNGALOW.x - 1.6, BUNGALOW.z - 3.4, 1.8,
           'Press E to light the stove', null, null,
           q => { toast('The stove catches. The whole house smells of woodsmoke.'); stageHit(q); return 'keep'; });

// -- 3. kitbag: the kit, the bag, the packing --
const kitPoints = [];
const kitFound = [];
function kitHeld() {
  for (const p of kitPoints) if (p.taken && !kitFound.includes(p)) kitFound.push(p);
  return kitFound[kitFound.length - 1];
}
{
  const kit = [[110, -30.6, 0x8a5c34, 'Riding boots'], [118, 26, 0xd94848, 'Spiked shoes'],
               [166, 36, 0xff7a00, 'Shin pads'], [166, -21, 0x2f9ec4, 'A worn towel'],
               [178, -70.5, 0x3c5ca8, 'A rowing vest', 0.72]]; // up on the quay deck
  for (const [x, z, col, what, y] of kit) {
    const mesh = what === 'A worn towel' ? makeTowelProp(col)
                : what === 'Shin pads' ? makeShinPadProp(col)
                : what === 'Riding boots' ? makeBootProp(col)
                : what === 'Spiked shoes' ? makeSpikeShoeProp(col)
                : what === 'A rowing vest' ? makeVestProp(col)
                : makeKitProp(col);
    const p = addPoint('kitbag', x, z, 2.2, `Press E to pick up the ${what.toLowerCase().replace(/^a /, '')}`, what, mesh, undefined, y);
    p.stage = 0;
    // the latest piece found stays in hand until the bag turns up
    dadHand('kit' + kitPoints.length, 'kitbag', mesh.clone(true), 0.45, LEFT, [0.3, 0.3, 0],
            step => step < 2 && kitHeld() === p);
    remoteHold('kit' + kitPoints.length, 0.9, [0, -0.72, 0.24]);
    kitPoints.push(p);
  }
}
const kitBagPoint = stagePoint('kitbag', 1, 98, 13.4, 2.4, 'Press E to pull out the old kit bag', null, makeDuffelProp(0x6a5a3c),
           q => { toast('His bag, stiff with age, still with the village crest on it.');
                  stageHit(q); });
stagePoint('kitbag', 2, BUNGALOW.x - 3.9, BUNGALOW.z - 2.2, 2.0,
           'Press E to pack the kit bag', null, null,
           q => { toast('Everything he was, back in one bag.');
                  stageHit(q); });

// -- 4. firstlesson: spikes, the bends, the Sprint --
// left out on the workbench counter, where he was still tinkering with them
stagePoint('firstlesson', 0, BUNGALOW.x + 2.6, BUNGALOW.z - 3.51, 2.0,
           'Press E to take the spiked shoes', null, makeSpikeShoeProp(0xd94848),
           q => { toast('Worn to the leather, and exactly your size.'); stageHit(q); }, 0.93);
stagePoints('firstlesson', 1, [[118, 23.4], [118, 54.6], [95.4, 39], [140.6, 39]], 3,
            'Press E to check the lane marker', 'Marker checked', null);

// -- 5. wolftracks: tracks, kill site, the groom --
// (118, -60) used to sit right on the southern cross road (dark tarmac —
// the prints were nearly invisible against it); moved onto the grass verge.
stagePoints('wolftracks', 0, [[104, -43.5], [118, -68], [98, -70], [131, -44]], 2.4,
            'Press E to read the tracks', 'Tracks', makeTracksProp);
// Sits right at the corner of the training field — same prints as the stage 0
// spots, so it has to stay hidden until then or it reads as one more track you
// can't pick up (see updateWolves, which reveals it once step one is done).
const killSitePoint = stagePoint('wolftracks', 1, 139.9, -57.2, 3.0, 'Press E to look at what is left here', null, makeKillSiteProp(),
           q => { toast('A grey mare, and the ground churned for twenty yards. Five sets of prints.'); stageHit(q); return 'keep'; });
killSitePoint.mesh.visible = false;
stagePoint('wolftracks', 2, spN.groom.group.position.x + 1.4, spN.groom.group.position.z + 1.2, 2.6,
           'Press E to tell the groom', null, null,
           q => { toast('The groom goes very quiet. "I knew. I did not want to know."'); stageHit(q); return 'keep'; });

// -- 6. wolfhunt: arrows, the bow, the pack (see updateWolves), the paddock gate --
stagePoints('wolfhunt', 0, [[168, -47], [176, -52], [184, -45]], 2.2,
            'Press E to pick up the arrow', 'Arrow', () => makeArrowProp(0x6a5a48, 0xd8d0bc, true));
stagePoint('wolfhunt', 1, spN.archer.group.position.x + 1.2, spN.archer.group.position.z + 1.2, 2.6,
           'Press E to ask for a bow', null, null,
           q => { toast('"Take mine. Bring it back strung, or not at all."'); stageHit(q); });
stagePoint('wolfhunt', 3, 110, -28.4, 2.6, 'Press E to open the paddock gate', null, null,
           q => { toast('The gate swings open. Ten heads come up: they can smell the grass from here.'); stageHit(q); return 'keep'; });

// -- 7. stablewatch: saddle, rail posts, the Derby --
stagePoint('stablewatch', 0, BUNGALOW.x + 3.0, BUNGALOW.z - 2.9, 2.0,
           'Press E to take the old saddle', null, makeSaddleProp(),
           q => { toast('Cracked leather, and his initials burned into the flap.'); stageHit(q); }, 0.93);
stagePoints('stablewatch', 1, [[120, -68.5], [96.5, -88], [143.5, -88]], 3.4,
            'Press E to mend the rail post', 'Rail post mended', null);

// -- 8. mumsword: the letter, three stops, the kitchen --
stagePoint('mumsword', 0, BUNGALOW.x + 2.2, BUNGALOW.z - 3.0, 2.0,
           'Press E to take the letter', null, makeLetterProp(),
           q => { carry('letter', 'mumsword');
                  toast('Sealed, and addressed in a very careful hand.');
                  stageHit(q); }, 0.93);
stagePoints('mumsword', 1, [[52, -2.6], [0, 0], [-13.5, 0]], 3.0,
            'Press E to stop and look', 'Looked', null);
stagePoint('mumsword', 2, -45.8, -32.4, 2.4, 'Press E to carry the letter inside', null, null,
           q => { stageHit(q); return 'keep'; });

// -- 9. strongbox: picks, oil, then the lock --
stagePoint('strongbox', 0, -40.3, -59.2, 2.4, 'Press E to borrow the lock picks', null, null,
           q => { toast('A roll of picks at the bottom of the toolbox.'); stageHit(q); return 'keep'; });
stagePoint('strongbox', 1, 44.5, 6.0, 2.4, 'Press E to ask the smith for oil', null, null,
           q => { toast('"Iron that old? Take the whole can."'); stageHit(q); return 'keep'; });
stagePoint('strongbox', 2, STRONGBOX[0], STRONGBOX[1], 2.0,
           'Press E to work the strongbox lock', null, null,
           q => { openLockPick(q); return 'keep'; });

// -- 10. letters: three on the job, one at the quay, then read them --
stagePoints('letters', 0, [[126, -88], [194, 78], [98, 74]], 2,
            'Press E to pick up the letter', 'Letter', makeLetterProp);
stagePoint('letters', 1, 172, -70, 2.4, 'Press E to lift the stone at the quay', null, makeWeightedLetterProp(),
           q => { toast('The last one he wrote out here, and never posted either.'); stageHit(q); return 'keep'; }, 0.72);
stagePoint('letters', 2, BUNGALOW.x + 1.2, BUNGALOW.z + 1.5, 2.2,
           'Press E to sit and read the letters', null, null,
           q => { toast('Four years of a man explaining himself to a child who never got them.'); stageHit(q); return 'keep'; });

// The summit isn't a flat disc — the ground within reach of these points dips
// as much as 3m off the true peak height, so a tight minY here silently
// dropped the prompt the moment you stood anywhere but the exact high point.
const SUMMIT_MIN_Y = HILL.height - 3.5;

// -- 11. dryspring: the spring, the dry bed, the gate --
stagePoint('dryspring', 0, RIVER.spring[0], RIVER.spring[1] + 3.2, 3.4,
           'Press E to look into the dry spring', null, null,
           q => { toast('Not a drop. The bed runs away east, white as bone.'); stageHit(q); return 'keep'; });
stagePoints('dryspring', 1, [[-43, 79], [-18, 95], [40, 108]], 4.5,
            'Press E to follow the dry bed', 'Reach followed', null);
stagePoint('dryspring', 2, RIVER.gate[0], RIVER.gate[1] + 1.6, 3.4,
           'Press E to examine the founder\'s sluice gate', null, null,
           q => { toast('Nine iron stones, jammed solid, with a snapped bar still wedged in them.'); stageHit(q); return 'keep'; },
           HILL.height).minY = SUMMIT_MIN_Y;

// -- 12. springgate: clear the rock, work the gate, watch it run --
for (const [dx, dz] of [[-2.6, 1.2], [2.4, 1.6], [0.4, 3.2]]) {
  const p = addPoint('springgate', RIVER.gate[0] + dx, RIVER.gate[1] + dz, 2.2,
                     'Press E to heave the fallen rock clear', 'Rock cleared', makeRockProp(),
                     undefined, HILL.height);
  p.stage = 0;
  p.minY = HILL.height - 7.5;   // the rocks lie on the slope, the lowest of them well below the top
}
stagePoint('springgate', 1, RIVER.gate[0], RIVER.gate[1], 3.2,
           "Press E to work the founder's sluice gate", null, null,
           q => { openSpringGate(q); return 'keep'; }, HILL.height).minY = SUMMIT_MIN_Y;
stagePoint('springgate', 2, RIVER.spring[0], RIVER.spring[1] + 3.2, 4.0,
           'Press E to watch the spring come back', null, null,
           q => { toast('It comes out of the stone mouth hard enough to hear from the village.'); stageHit(q); return 'keep'; });

// -- 13. followwater: upper reaches, lower reaches, the cox --
stagePoints('followwater', 0, [[-43, 79], [-18, 95], [40, 108]], 4.5,   // on the near bank, as dryspring's are
            'Press E to follow the water', 'Reach walked', null);
stagePoints('followwater', 1, [[150, 156], [232, 60], [212, -80]], 4.5,
            'Press E to follow the water', 'Reach walked', null);
// the last two lie in midstream: a longer reach, so either bank will do once it is full
for (const p of points) if (p.questId === 'followwater' && p.stage === 1 && p.x > 200) p.r = 6.5;
stagePoint('followwater', 2, spN.cox.group.position.x + 1.2, spN.cox.group.position.z + 1.2, 2.8,
           'Press E to tell the cox about the river', null, null,
           q => { toast('"Three feet up since Tuesday. We can put the eight out at last."'); stageHit(q); return 'keep'; });

// -- 14. bridge: village timber, park iron, the haul out to the piers --
stagePoints('bridge', 0, [[-40, -61], [3, -60], [61, -21], [-65, 7]], 2.2,
            'Press E to load up the timber', 'Timber', makeTimberProp);
stagePoints('bridge', 1, [[110, -32], [178, 20], [150, 152], [168, -37]], 2.2,
            'Press E to load up the iron', 'Iron', makeIronProp);
stagePoint('bridge', 2, 229, 26, 3.4, 'Press E to drop the load at the piers', null, null,
           q => { toast('Eight loads on the bank, and four good piers waiting.'); stageHit(q); return 'keep'; });

// -- 15. lakerun: goggles, lengths, the race --
stagePoint('lakerun', 0, spN.coach.group.position.x + 1.2, spN.coach.group.position.z + 1.4, 2.6,
           'Press E to ask the coach for goggles', null, null,
           q => { toast('"Mind the deep end. It is deeper than it looks."'); stageHit(q); return 'keep'; });
stagePoints('lakerun', 1, [[POOL_WATER.x0 - 2.6, POOL.z], [POOL_WATER.x1 + 2.6, POOL.z]], 2.6,
            'Press E to touch the end wall', 'Wall touched', null);

// -- 16. steadyhand: arrows, the round, the quiver back --
stagePoints('steadyhand', 0, [[170, -55], [182, -43], [190, -56], [176, -57]], 2.2,
            'Press E to pick up the arrow', 'Arrow', () => makeArrowProp(0xf0c830, 0x2f6fc0));
stagePoint('steadyhand', 2, spN.archer.group.position.x + 1.2, spN.archer.group.position.z + 1.2, 2.6,
           'Press E to hand the quiver back', null, null,
           q => { toast('"Thirty? On six arrows? Your father shot twenty-two."'); stageHit(q); return 'keep'; });

// -- 17. founderscup: two marks, then the cup itself --
stagePoint('founderscup', 2, 98, 7.4, 2.6, 'Press E to collect the cup', null, null,
           q => { toast('Tarnished, dented, and engraved with a year he never got to fill in.'); stageHit(q); return 'keep'; });

// -- 18. oldrival: the board, the win, your name --
stagePoint('oldrival', 0, 96.6, 10, 2.6, 'Press E to read the honours board', null, null,
           q => { toast('Every event, every year — and one name, over and over, until twelve years ago.'); stageHit(q); return 'keep'; });
stagePoint('oldrival', 2, 96.6, 10, 2.6, 'Press E to carve your name into the board', null, null,
           q => { toast('Your name, one line under his.'); stageHit(q); return 'keep'; });

// -- 19. thetruth: three accounts (see dadInteract), the locker, Maren --
stagePoint('thetruth', 1, LAKE.x, LAKE.z + LAKE.hd - 2.6, 3.2,
           'Press E to open the boathouse locker', null, null,
           q => { toast('A ledger, water-stained, every page in the same careful hand.'); stageHit(q); return 'keep'; });
stagePoint('thetruth', 2, maren.group.position.x + 1.2, maren.group.position.z + 1.2, 2.8,
           'Press E to show Old Maren the debt book', null, null,
           q => { stageHit(q); return 'keep'; });

// -- 20. homecoming: the table, the bread, the flowers --
stagePoint('threeplates', 0, -45.4, -31.6, 2.4, 'Press E to set a third place at the table',
           null, null, q => { toast('Three plates, and the good ones.'); setThirdPlace(true); stageHit(q); return 'keep'; });
stagePoint('threeplates', 1, 62.4, 6.4, 2.6, 'Press E to ask the baker for a loaf', null, null,
           q => { carry('bread', 'threeplates');
                  toast('"For the three of you? Take the big one."'); stageHit(q); return 'keep'; });
stagePoint('threeplates', 2, 12.4, 46.2, 2.6, 'Press E to pick flowers for the table', null, makeTableFlowersPatch(),
           q => { putDown('bread', 'threeplates');
                  carry('tableFlowers', 'threeplates');
                  toast('The ones your mother always liked.'); stageHit(q); return 'keep'; });

// What his quests put in your hands and on the table, after a reload
function dadRestore() {
  const at = (id, from, to = 99) => {
    const q = questById(id);
    const s = q.state === 'active' ? q.stage : q.state === 'ready' ? 98 : q.state === 'done' ? 99 : -1;
    return s >= from && s < to;
  };
  // the wolves already brought down stay down
  if (at('wolfhunt', 2, 3)) for (const w of wolves.slice(0, questById('wolfhunt').progress)) w.alive = false;
  if (at('mumsword', 1, 99)) carry('letter', 'mumsword');
  if (at('threeplates', 2, 3)) carry('bread', 'threeplates');
  if (at('threeplates', 3, 99)) carry('tableFlowers', 'threeplates');
  if (at('threeplates', 1, 100)) setThirdPlace(true);
}

// Home, at the teal house: Mum in her kitchen, Dad come in from the sports
// park at last, and the two of them together at the table you set for three.
function familyEnding() {
  putDown('tableFlowers', 'threeplates');
  dad.group.position.set(-45.9, 0.16, -32.5);
  dad.group.rotation.y = 0.6;
  dad.home = { x: -45.9, z: -32.5 };
  dad.homeRot = 0.6;
  dad.target = null;
  setBubble(dad, 'I am not going anywhere. Not this time.');
  setBubble(mum, 'Both my men, in one place.');
  // just a warm light over the table — no decorations. The festival bunting
  // belongs to the plaza; this is only the two of them, home.
  const glow = new THREE.PointLight(0xffc878, 4, 12, 2);
  glow.position.set(-45.4, 2.2, -31.8);
  addLamp(glow);
}

// ---------- the three accounts, which are people rather than places ----------
const truthTellers = [
  [spN.groom,  'Groom: "He carried the bar himself. Nobody asked him to — he would not have anyone else near it."'],
  [spN.jockey, 'Jockey: "It was a race. He was winning. Then the whole channel went, and the water with it."'],
  [maren,      'Old Maren: "The village put a price on the damage. He never argued it. He just went away and started paying."'],
];
function dadInteract(cand, grounded) {
  if (!grounded) return;
  // the photograph stays on its nail: once you have seen it, you can look again
  const rq = questById('reunion');
  if (!PHOTO.open && (rq.state === 'done' || rq.state === 'ready' || rq.stage > 2))
    cand(BUNGALOW.x + 2.4, BUNGALOW.z + 3.6, 2.2, 'Press E to look at the photograph',
         () => openPhoto());
  const q = questById('thetruth');
  if (q.state !== 'active' || q.stage !== 0) return;
  const [n, line] = truthTellers[q.progress] || [];
  if (!n) return;
  cand(n.group.position.x, n.group.position.z, 2.8,
       'Press E to ask about the day the water stopped', () => {
    toast(line);
    stageHit(q, 'Account heard');
  }, 2);
}

function updateDad(dt) {
  updateDadHands();
  updateWolves(dt);
  if (LOCK.open) { LOCK.t += dt; drawLock(); }
  // belt and braces: an old save from before this point stopped resetting
  // itself could still have it marked "not taken" — hide it on sight once
  // the quest has moved past pulling it out, whatever the save says.
  if (kitBagPoint.mesh.visible && questById('kitbag').stage > 1) {
    kitBagPoint.mesh.visible = false;
    kitBagPoint.taken = true;
  }
}

updateMarkers();
