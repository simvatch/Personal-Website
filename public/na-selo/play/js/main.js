// main.js — The render/update loop
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// Pick the village up where it was left: single-player quest progress is saved
// to this browser, so a refresh no longer starts the story again.
{ // first of all the place you will be standing in; the rest is built once you can see it (later.js)
  let at = [pos.x, pos.z];
  try { const w = JSON.parse(localStorage.getItem(SP_KEY)).where; if (isFinite(w.x) && isFinite(w.z)) at = [w.x, w.z]; } catch (e) { /* no save */ }
  LATER.near(...at, 45);
}
townStart();             // the paths people walk come first, so that no save can change them
spRestore();
spReady = true;
buildHorseSolids();
gfxStart();

// ---------- Main loop ----------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  if (!GFX.frame && !gfxReady()) { LATER.tick(); return; }     // the graphics card is getting ready for the first picture
  const dt = Math.min(clock.getDelta(), 0.05);
  // X during a minigame or a fixture stops the world: clocks, racers, traffic
  // and boulders all hold still until it is resumed (see multiplayer.js).
  const paused = gamePaused();
  if (!paused) {
    updateNPCs(dt, clock.elapsedTime);
    updateDoors(dt);
    for (const s of spinners) s.rotation.y += dt * 2.5;
    for (const s of swingers) s.rotation.z = Math.sin(clock.elapsedTime * 1.6 + s.userData.ph) * 0.08;
    updateVehicles(dt, townTime());
    updateHill(dt);
    updateRiver(dt);
    updateSports(dt);
    updateFerries(dt);
    updateCompetition(dt);
    updateDad(dt);
    mpUpdate(dt);
  } else if (net.mode) {
    // only my game is paused: the rest of the lobby plays on
    updateVehicles(dt, townTime());
    updateRiver(dt);
    updateFerries(dt);
    mpUpdate(dt);
  }
  if (!paused || net.mode) { updateHorseMeshes(dt); updateDay(dt); }
  if (!paused) updateTown(dt);
  if (GFX.frame % gfx().map === 0) drawMinimap();
  touchTick(dt);
  controlsTick(dt);

  const locked = !paused && document.pointerLockElement === renderer.domElement;
  const it = locked ? nearestInteract() : null;
  promptEl.style.display = it && it.label ? 'block' : 'none';     // (a stroke of the oars has its own bar)
  if (it) promptEl.textContent = padWords(it.label);

  if (locked) {
    if (horse || rowing) {
    // riding and rowing steer themselves in updateSports; the camera just follows.
    // A horse is a real spot on the ground, so a refresh mid-ride should drop
    // you back there rather than wherever you last stood on your own feet.
    if (horse) spNote(pos.x, pos.y, pos.z, yaw);
    } else if (swimming) {
    swimStep(dt);                       // see swim.js
    } else if (fieldJumping()) {
    // mid long jump: updateCompetition is flying the player, so the walk
    // controller keeps its hands off until they land
    } else if (ferry) {
    // stood on the ferry deck; updateFerries is steering, the river is the road
    } else if (riding) {
    // carried along by the bus, seeing the village from up top
    pos.set(riding.mesh.position.x, BUS_EYE, riding.mesh.position.z);
    spNote(pos.x, pos.y, pos.z, yaw); // the road under the bus is real ground — safe to reload into
    } else if (driving) {
    // no rolling starts either: the car is held on the line through the 3-2-1
    if (mgCountingDown()) playerCar.speed = 0;
    else updateDriving(dt);
    pos.set(playerCar.x, carEyeY(playerCar.type), playerCar.z); // behind-the-wheel view
    spNote(pos.x, pos.y, pos.z, yaw); // the road under the car is real ground — safe to reload into
    } else {
    // nobody jumps the gun: during a minigame's 3-2-1 you can look around but
    // not move off the start line
    const held = mgCountingDown() || competitionCountdown() || competitionStandStill();
    const forward = held ? 0 : moveForward();
    const strafe = held ? 0 : moveSide();

    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    let mx = (-sin * forward + cos * strafe);
    let mz = (-cos * forward - sin * strafe);
    const mlen = Math.hypot(mx, mz);
    if (mlen > 1) { mx /= mlen; mz /= mlen; }   // a stick pushed halfway walks slowly

    const fromX = pos.x, fromZ = pos.z;
    pos.x += mx * PLAYER.speed * dt;
    pos.z += mz * PLAYER.speed * dt;

    collide();
    stayDry(fromX, fromZ);

    const floorY = groundHeightAt(pos.x, pos.z, pos.y - PLAYER.height);

    if (keys['Space'] && onGround && !held) {
      vel.y = PLAYER.jumpVel;
      onGround = false;
    }
    vel.y -= PLAYER.gravity * dt;
    pos.y += vel.y * dt;
    // ceilings and roofs are solid: a jump stops just under them instead of
    // poking the camera through into the floor above or the open sky
    const ceilY = ceilingHeightAt(pos.x, pos.z, pos.y - PLAYER.height);
    if (vel.y > 0 && pos.y > ceilY - 0.15) {
      pos.y = ceilY - 0.15;
      vel.y = 0;
    }
    if (pos.y <= floorY + PLAYER.height && vel.y <= 0) {
      pos.y = floorY + PLAYER.height;
      vel.y = 0;
      onGround = true;
    } else if (onGround && vel.y <= 0 && pos.y - floorY - PLAYER.height < 0.5 && !natureClear(pos.x, pos.z)) {
      // walking down the hill or into the river bed: keep to the slope, no skipping
      pos.y = floorY + PLAYER.height;
      vel.y = 0;
    } else if (pos.y > floorY + PLAYER.height + 0.01) {
      onGround = false;
    }

    // keep the walker on the ground mesh (it runs to ±300); this used to stop at
    // ±100, which walled off the sports park on foot while cars and horses —
    // which set pos from the vehicle, below — sailed straight through
    pos.x = Math.max(-290, Math.min(290, pos.x));
    pos.z = Math.max(-290, Math.min(290, pos.z));

    // remember this spot for the next refresh (see spNote in quests.js)
    // (a lent footbridge will not be there to come back to)
    if (onGround && !onLentBridge()) spNote(pos.x, pos.y, pos.z, yaw);
    }
  }

  holdBehindRope();

  aimSun();

  camera.position.copy(pos);
  if (rowing) rowerEye();
  camera.rotation.set(0, 0, 0);
  camera.rotateY(yaw);
  camera.rotateX(pitch);
  swimRoll();

  natureTick(dt);
  watchfireTick(dt);
  ITEMS.tick();
  rowingTick(paused && !net.mode ? 0 : dt);
  LATER.tick();
  gfxTick(performance.now());
  renderer.render(scene, camera);
}
animate();

function fitScreen() {
  camera.aspect = window.innerWidth / window.innerHeight;
  // a phone held upright sees further up and down, so the sides are not lost
  camera.fov = camera.aspect < 1 ? Math.min(96, 72 / Math.sqrt(camera.aspect)) : 72;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  sizeMirrorRT();
}
addEventListener('resize', fitScreen);
fitScreen();
