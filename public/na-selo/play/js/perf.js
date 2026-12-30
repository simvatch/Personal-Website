// perf.js — Merges the scenery, tests the device and scales the graphics to suit
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ==================== merging the scenery ====================
// Everything that never moves is drawn as a few big meshes instead of thousands
// of small ones. Each merged part is watched: the moment anything moves, hides
// or recolours it, it goes back to being an ordinary mesh of its own.
const BATCH_CELL = 60;             // metres per merged block, so off-screen ones are skipped
const batchDynamic = new WeakSet(); // touched while watching: never merged
const batchWatch = new Map();       // object → { undo, recs }
let batched = false;

function batchDefine(o, key, onChange) {
  let v = o[key];
  Object.defineProperty(o, key, {
    configurable: true, enumerable: true,
    get: () => v,
    set: n => { if (n !== v) { v = n; onChange(); } },
  });
  return () => Object.defineProperty(o, key, { configurable: true, enumerable: true, writable: true, value: v });
}
function batchWatchObject(o) {
  if (batchWatch.has(o)) return;
  const undo = [], hit = () => batchTouched(o);
  for (const v of [o.position, o.scale])
    for (const k of ['x', 'y', 'z']) undo.push(batchDefine(v, k, hit));
  for (const r of [o.rotation, o.quaternion]) {
    const was = r._onChangeCallback;
    r._onChangeCallback = () => { was(); hit(); };
    undo.push(() => { r._onChangeCallback = was; });
  }
  undo.push(batchDefine(o, 'visible', hit));
  if (o.isMesh) for (const k of ['material', 'geometry', 'castShadow', 'receiveShadow']) undo.push(batchDefine(o, k, hit));
  batchWatch.set(o, { undo, recs: [] });
}
function batchUnwatch(o) {
  const w = batchWatch.get(o);
  if (!w) return;
  batchWatch.delete(o);
  for (const f of w.undo) f();
  for (const rec of w.recs) batchRelease(rec);
  if (stillSet.has(o)) { stillWatch(o); stillWake(o); }
}
// It moved: this object and everything inside it are ordinary meshes from now on
function batchTouched(o) {
  batchDynamic.add(o);
  batchUnwatch(o);
  o.traverse(batchUnwatch);
}
// Take one mesh back out of its merged block
function batchRelease(rec) {
  if (rec.out) return;
  rec.out = true;
  const a = rec.block.geometry.attributes.position;
  a.array.fill(0, rec.start * 3, (rec.start + rec.count) * 3);
  a.addUpdateRange(rec.start * 3, rec.count * 3);
  a.needsUpdate = true;
  const p = rec.mesh.parent;
  if (p && !p.children.includes(rec.mesh)) p.children.push(rec.mesh);
  if (p && stillOn) stillClimb(p);
}
{
  const remove = THREE.Object3D.prototype.remove;
  THREE.Object3D.prototype.remove = function (...list) {
    for (const o of list) if (o && batchWatch.has(o)) batchTouched(o);
    return remove.apply(this, list);
  };
}

// Watch the whole village for a moment, to learn what moves
function batchObserve() {
  const skip = new Set([camera]);
  const walk = o => {
    if (skip.has(o)) return;
    if (o !== scene) batchWatchObject(o);
    for (const c of o.children) walk(c);
  };
  walk(scene);
}
function batchKey(m) {
  const t = m.material;
  if (t.userData?.nature || m.userData.nature || m.isInstancedMesh || t.vertexColors || Array.isArray(t) || t.map || t.transparent || t.isShaderMaterial || !m.geometry.attributes.normal) return null;
  if (!t.isMeshLambertMaterial && !t.isMeshBasicMaterial) return null;
  if (t.emissive && t.emissive.getHex()) return null;
  return [t.type, t.side, t.flatShading, t.fog, m.castShadow, m.receiveShadow, m.layers.mask, m.renderOrder].join();
}
// What the merged pieces will be painted with, made ready before they are (see LATER.show)
function batchPrepare() {
  const seen = new Set();
  for (const o of batchWatch.keys()) {
    if (!o.isMesh || !batchKey(o)) continue;
    const t = o.material, key = [t.type, t.side, t.flatShading, t.fog].join();
    if (seen.has(key)) continue;
    seen.add(key);
    const m = t.clone();
    m.vertexColors = true;
    LATER.show(new THREE.Mesh(HOMES.EMPTY, m), () => {});
  }
}
function batchScenery() {
  if (batched) return;
  batched = true;
  scene.updateMatrixWorld(true);
  const groups = new Map(), centre = new THREE.Vector3();
  const walk = o => {
    if (o !== scene && (!batchWatch.has(o) || !o.visible || batchDynamic.has(o))) { o.traverse(batchUnwatch); return; }
    if (o.isMesh && !o.children.length) {
      const key = batchKey(o);
      if (!key) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.geometry.boundingSphere.radius > 150) return;      // the ground stays as it is
      centre.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
      const k = key + '|' + Math.floor(centre.x / BATCH_CELL) + '|' + Math.floor(centre.z / BATCH_CELL);
      (groups.get(k) || groups.set(k, []).get(k)).push(o);
      return;
    }
    for (const c of o.children) walk(c);
  };
  walk(scene);
  const taken = new Set(), byColour = new Map();
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    let nv = 0, ni = 0;
    for (const m of list) {
      nv += m.geometry.attributes.position.count;
      ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
    }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3);
    const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const first = list[0];
    const material = first.material.clone();
    material.color.set(0xffffff);
    material.vertexColors = true;
    const block = new THREE.Mesh(new THREE.BufferGeometry(), material);
    let at = 0, ii = 0;
    for (const m of list) {
      const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, col = m.material.color;
      nm.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(P, (at + i) * 3);
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (at + i) * 3);
        col.toArray(C, (at + i) * 3);
      }
      const count = g.index ? g.index.count : p.count, flip = m.matrixWorld.determinant() < 0;
      for (let i = 0; i < count; i++) {
        const j = flip ? i - i % 3 + [0, 2, 1][i % 3] : i;
        I[ii++] = at + (g.index ? g.index.getX(j) : j);
      }
      const rec = { block, mesh: m, start: at, count: p.count, out: false };
      for (let o = m; o && o !== scene; o = o.parent) batchWatch.get(o).recs.push(rec);
      (byColour.get(m.material) || byColour.set(m.material, []).get(m.material)).push(rec);
      taken.add(m);
      at += p.count;
    }
    block.geometry.setAttribute('position', new THREE.BufferAttribute(P, 3));
    block.geometry.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    block.geometry.setAttribute('color', new THREE.BufferAttribute(C, 3));
    block.geometry.setIndex(new THREE.BufferAttribute(I, 1));
    block.geometry.computeBoundingSphere();
    block.castShadow = first.castShadow;
    block.receiveShadow = first.receiveShadow;
    block.layers.mask = first.layers.mask;
    block.renderOrder = first.renderOrder;
    block.matrixAutoUpdate = false;
    scene.add(block);
  }
  // a recoloured material pulls out everything painted with it
  for (const [m, recs] of byColour) {
    const hit = () => { for (const r of recs) batchTouched(r.mesh); };
    for (const k of ['r', 'g', 'b']) batchDefine(m.color, k, hit);
  }
  const parents = new Set([...taken].map(m => m.parent));
  for (const p of parents) p.children = p.children.filter(c => !taken.has(c));
  // whatever was not merged no longer needs watching
  for (const [o, w] of [...batchWatch]) if (!w.recs.length) batchUnwatch(o);
}

// ==================== things that stay where they are ====================
// Three.js works out afresh, for every picture, where each of the thousands of
// parts of the village stands. Hardly any of them have moved. So each is watched:
// it is left alone until something moves it, and rests again half a second after
// it stops. Whatever is added later is an ordinary object, worked out every time.
const stillSet = new WeakSet();    // everything under this arrangement
const stillAwake = new Set();      // the ones on the move, or only just stopped
const movingRoots = [];            // villagers, cars and the like: compared each frame instead
let stillOn = false;

function stillWatch(o) {
  const hit = () => stillWake(o), r = o.rotation, q = o.quaternion;
  for (const v of [o.position, o.scale]) for (const k of ['x', 'y', 'z']) batchDefine(v, k, hit);
  // these two call back even when they are given the turn they already had
  const at = [r.x, r.y, r.z, q.x, q.y, q.z, q.w];
  const turned = () => {
    if (at[0] === r._x && at[1] === r._y && at[2] === r._z && at[3] === q._x && at[4] === q._y && at[5] === q._z && at[6] === q._w) return;
    at[0] = r._x; at[1] = r._y; at[2] = r._z; at[3] = q._x; at[4] = q._y; at[5] = q._z; at[6] = q._w;
    hit();
  };
  for (const e of [r, q]) { const was = e._onChangeCallback; e._onChangeCallback = () => { was(); turned(); }; }
}
// something inside p has to be worked out, so the way down to it is open
function stillClimb(p) {
  for (; p && p !== scene; p = p.parent) if (!p.gfxFar) p.matrixWorldAutoUpdate = true;
}
function stillWake(o) {
  o.stirred = GFX.frame;
  if (o.matrixAutoUpdate) return;
  o.matrixAutoUpdate = true;
  stillAwake.add(o);
  stillClimb(o);
}
// once a frame, just before the picture
function stillTick() {
  if (!stillOn) return;
  for (const m of movingRoots) {
    const o = m.o, p = o.position, q = o.quaternion, s = o.scale;
    const same = m.x === p.x && m.y === p.y && m.z === p.z && m.a === q._x && m.b === q._y && m.c === q._z && m.d === q._w && m.s === s.x;
    if (o.matrixAutoUpdate === same) o.matrixAutoUpdate = !same;
    // it may have been shut while it stood still, and has to be opened again to be drawn in its new place
    if (!same && !o.gfxFar) o.matrixWorldAutoUpdate = true;
    if (!same) { m.x = p.x; m.y = p.y; m.z = p.z; m.a = q._x; m.b = q._y; m.c = q._z; m.d = q._w; m.s = s.x; }
  }
  if (GFX.frame % 30) return;
  for (const o of stillAwake) {
    if (GFX.frame - o.stirred < 30) continue;
    stillAwake.delete(o);
    o.matrixAutoUpdate = false;
    for (let p = o; p && p !== scene && stillSet.has(p); p = p.parent) {
      if (p.matrixAutoUpdate || p.children.some(c => c.matrixWorldAutoUpdate)) break;
      p.matrixWorldAutoUpdate = false;
    }
  }
}
// ==================== leaving out what cannot be seen ====================
// Three.js looks at every part of every villager, car and stall to see whether it is
// in view. Here a whole one that is out of view is passed over in one go: while the
// list of what to draw is made, the scene holds only those that may be in it.
const seenSphere = new THREE.Sphere(), seenFrustum = new THREE.Frustum(), seenMatrix = new THREE.Matrix4();
const seenBall = new Map();        // group -> { r, up } for what moves, { sphere } for what stands still, null: always looked at
let seenAll = null;                // the real list, while the short one is in its place
function seenPlain(o) {            // nothing in it that shines, or is drawn wherever it is
  let ok = true;
  o.traverse(p => { if (p.isLight || p.isInstancedMesh || p.isPoints || p.isSkinnedMesh || !p.frustumCulled && p.material) ok = false; });
  return ok;
}
function seenMeasure(o) {
  if (stillSet.has(o) && movingRoots.some(m => m.o === o)) return null;       // set in seenStart
  if (o.isMesh || !o.children.length || !stillSet.has(o) || o.matrixWorldAutoUpdate || !seenPlain(o)) return null;
  let sprite = false;
  o.traverse(p => { if (p.isSprite) sprite = true; });
  const box = new THREE.Box3().setFromObject(o);
  if (sprite || box.isEmpty()) return null;
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  sphere.radius += 1;
  return { sphere };
}
function seenStart() {
  for (const n of npcs) if (seenPlain(n.group)) seenBall.set(n.group, { r: 5, up: 1.5 });
  for (const c of [...vehicles.map(v => v.mesh), ...worldCars.map(c => c.mesh)]) if (seenPlain(c)) seenBall.set(c, { r: 7, up: 1.5 });
  scene.onBeforeRender = (r, s, cam) => {
    if (seenAll || LATER.left) return;
    seenFrustum.setFromProjectionMatrix(seenMatrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const short = [];
    for (const o of scene.children) {
      if (!o.visible || o.gfxFar) continue;
      if (o.children.length) {
        let b = seenBall.get(o);
        if (b && b.sphere && o.matrixWorldAutoUpdate) { seenBall.delete(o); b = null; }     // something in it is moving
        else if (b === undefined && !o.matrixWorldAutoUpdate) seenBall.set(o, b = seenMeasure(o));
        if (b) {
          if (!b.sphere) { seenSphere.center.setFromMatrixPosition(o.matrixWorld).y += b.up; seenSphere.radius = b.r; }
          if (!seenFrustum.intersectsSphere(b.sphere || seenSphere)) continue;
        }
      }
      short.push(o);
    }
    seenAll = scene.children;
    scene.children = short;
  };
  // the shadows come next, and those fall into view from things that are not
  const shadows = renderer.shadowMap.render;
  renderer.shadowMap.render = function (...a) { seenBack(); return shadows.apply(this, a); };
  scene.onAfterRender = seenBack;
}
function seenBack() { if (seenAll) { scene.children = seenAll; seenAll = null; } }

// What is in my hands goes wherever I look; what is put away need not
function skipHidden(o) {
  o.updateMatrixWorld = function (force) { if (this.visible) THREE.Object3D.prototype.updateMatrixWorld.call(this, force); };
}
function stillScenery() {
  if (stillOn) return;
  scene.updateMatrixWorld(true);
  stillOn = true;
  const roots = new Set([...npcs.map(n => n.group), ...vehicles.map(v => v.mesh), ...worldCars.map(c => c.mesh),
                         ...horses.map(h => h.mesh), ...wolves.map(w => w.mesh), ...FERRY.boats.map(f => f.mesh), boat.mesh]);
  const walk = o => {
    if (o === camera || o.isLight) return;
    if (roots.has(o) && o.parent === scene) {
      movingRoots.push({ o });
      stillSet.add(o);
    } else {
      o.matrixWorldAutoUpdate = false;
      if (o.matrixAutoUpdate) {
        o.matrixAutoUpdate = false;
        stillSet.add(o);
        if (!batchWatch.has(o)) stillWatch(o);
      }
    }
    for (const c of o.children) walk(c);
  };
  for (const c of scene.children) walk(c);
  scene.matrixAutoUpdate = false;
  const P = THREE.Object3D.prototype, add = P.add, copy = P.copy;
  P.add = function (...list) {
    add.apply(this, list);
    for (const o of list) {
      if (!o || !o.isObject3D) continue;
      if (stillSet.has(o)) { o.stirred = GFX.frame; o.matrixAutoUpdate = true; o.matrixWorldAutoUpdate = true; stillAwake.add(o); }
      if (this === camera || this.parent === camera) skipHidden(o);
    }
    if (stillSet.has(this)) stillClimb(this);
    return this;
  };
  // a copy of something at rest is an ordinary object
  P.copy = function (from, deep) {
    copy.call(this, from, deep);
    if (stillSet.has(from)) this.matrixAutoUpdate = this.matrixWorldAutoUpdate = true;
    return this;
  };
  for (const c of camera.children) { skipHidden(c); if (c === carried) c.children.forEach(skipHidden); }
  seenStart();
}

// ==================== how good the graphics are ====================
// Level 0 is the full picture and what every capable device keeps. The others
// are only ever used where the test below finds the device cannot keep up.
const GFX_LEVELS = [
  { name: 'full',   ratio: 2,    shadow: 2048, every: 1, far: 600, fog: [110, 420], people: Infinity, cars: 32, map: 1, mirror: 1 },
  { name: 'light',  ratio: 1.25, shadow: 1024, every: 2, far: 600, fog: [110, 420], people: 160, cars: 26, map: 3, mirror: 0.7 },
  { name: 'lower',  ratio: 1,    shadow: 1024, every: 4, far: 340, fog: [80, 320],  people: 90,  cars: 18, map: 6, mirror: 0.5 },
  { name: 'lowest', ratio: 0.75, shadow: 0,    every: 1, far: 230, fog: [55, 215],  people: 60,  cars: 12, map: 10, mirror: 0.35 },
];
const GFX_KEY = 'villagewalk_gfx';
const GFX = { level: 0, choice: 'auto', frame: 0, sum: 0, n: 0, last: 0, warm: 0, before: 0, good: 0, ups: 0, settled: false };
try { GFX.choice = localStorage.getItem(GFX_KEY) || 'auto'; } catch (e) { /* ignore */ }

function gfx() { return GFX_LEVELS[GFX.level]; }
// Only the grass near enough to see
function showGrass() {
  for (const t of grassTufts) {
    const c = t.boundingSphere.center;
    t.visible = GFX.level < 2 && Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < 85;
  }
}
function setGfx(level) {
  GFX.level = Math.max(0, Math.min(GFX_LEVELS.length - 1, level));
  const g = gfx();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, g.ratio));
  camera.far = g.far;
  camera.updateProjectionMatrix();
  scene.fog.near = g.fog[0];
  scene.fog.far = g.fog[1];
  showGrass();
  setSunShadow(g.shadow > 0);
  if (g.shadow && sun.shadow.mapSize.x !== g.shadow) {
    sun.shadow.mapSize.set(g.shadow, g.shadow);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  renderer.shadowMap.autoUpdate = g.every === 1;
  renderer.shadowMap.needsUpdate = true;
  sizeMirrorRT();
  if (GFX.frame) warmShaders();
  GFX.sum = GFX.n = 0;
  GFX.warm = 0.8;            // ignore the hitch of the change itself
}

// The test: draw the village a few times, wait for each picture, take the middle one
function gfxTest(tries = 7) {
  const gl = renderer.getContext(), px = new Uint8Array(4), ms = [];
  for (let i = 0; i < tries; i++) {
    renderer.shadowMap.needsUpdate = true;
    const t = performance.now();
    renderer.render(scene, camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (i > 1) ms.push(performance.now() - t);       // the first two are still warming up
    if (i > 2 && ms[ms.length - 1] > 120) break;
  }
  return ms.sort((a, b) => a - b)[ms.length >> 1];
}
// Have the graphics card build every shader now, all at once and in the background.
// Left alone, each is built the moment something is first seen, and the game
// stands still until it is ready.
function warmShaders() { renderer.compile(scene, camera); }
function warmSlowly() { changeLights(() => {}); }        // the same a little at a time, so that no frame has to wait
// The first picture: only what is in it is made ready, while the rest of the map goes on
// being built (see later.js). gfxReady() says when it can be drawn without a wait.
let firstPrograms = null;
function warmFirst() {
  camera.position.copy(pos);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  scene.updateMatrixWorld(true);
  const seen = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), list = [];
  scene.traverseVisible(o => { if (o.material && (!o.frustumCulled || !o.geometry || seen.intersectsObject(o))) list.push(o); });
  camera.rotation.order = 'XYZ';
  renderer.compile({ traverseVisible() {}, traverse(f) { list.forEach(f); } }, camera, scene);
  firstPrograms = { list: [...renderer.info.programs], until: performance.now() + 5000 };
}
function gfxReady() {
  const f = firstPrograms;
  if (f && !inPlay() && performance.now() < f.until && f.list.some(p => !p.isReady())) return false;
  firstPrograms = null;
  document.body.classList.remove('loading');
  return true;
}
// One more lamp in the world, or the sun's shadows going on or off, means a new
// version of every shader. They are built first, one at a time so that the game
// runs on, and only then does the change itself happen. change(true) makes it and
// change(false) takes it back; off() says it is no longer wanted.
function changeLights(change, off = () => false) {
  const programs = renderer.info.programs, seen = new Set(), todo = [];
  scene.traverse(o => {
    if (!o.material) return;
    const key = [].concat(o.material).map(m => m.uuid) + (o.isInstancedMesh ? 'i' : '');
    if (!seen.has(key)) { seen.add(key); todo.push(o); }
  });
  let built = [];
  const step = () => {
    if (off()) return;
    const had = programs.length;
    change(true);
    while (todo.length && programs.length === had) {
      const o = todo.pop();
      renderer.compile({ traverseVisible() {}, traverse(f) { f(o); } }, camera, scene);
    }
    change(false);
    built = built.concat(programs.slice(had));
    if (built.length && built[0].isReady()) built.shift().getUniforms();
    if (todo.length || built.length) setTimeout(step, 30); else change(true);
  };
  step();
}
// The last of the map is up (see later.js): make it ready to draw
function builtAll() {
  if (stillOn) warmSlowly();
}
function addLamp(light) {
  if (!GFX.frame) { scene.add(light); return; }   // still loading: nothing is built yet
  changeLights(on => { if (on) scene.add(light); else scene.remove(light); });
}
let sunShadow = sun.castShadow;                  // what the graphics level asks for
function setSunShadow(on) {
  if (on === sunShadow) return;
  sunShadow = on;
  if (!GFX.frame) { sun.castShadow = on; return; }
  if (sun.castShadow !== on) changeLights(yes => { sun.castShadow = yes ? on : !on; }, () => sunShadow !== on);
}
function gfxStart() {
  renderer.debug.checkShaderErrors = false;   // a slow check that only helps while writing shaders
  batchObserve();
  if (GFX.choice === 'best') { setGfx(0); GFX.settled = true; }
  else if (GFX.choice === 'fast') { setGfx(3); GFX.settled = true; }
  natureLevel();
  warmFirst();
}
// Called every frame, before the picture is drawn
function gfxTick(now) {
  GFX.frame++;
  showGrass();
  carDetail(gfx().cars);
  if (GFX.frame === 5) batchPrepare();
  if (GFX.frame === 40) {
    batchScenery();
    stillScenery();
    if (!LATER.left) warmSlowly();
    if (!GFX.settled) {
      const ms = gfxTest();
      if (ms > 24) setGfx(ms > 70 ? 3 : ms > 42 ? 2 : 1);
    }
    GFX.last = 0;
    return;
  }
  const g = gfx();
  if (g.every > 1 && GFX.frame % g.every === 0) renderer.shadowMap.needsUpdate = true;
  if (g.people < Infinity || GFX.hid) gfxPeople(g.people);
  stillTick();
  const dt = GFX.last ? now - GFX.last : 0;
  GFX.last = now;
  if (GFX.settled || GFX.frame < 40 || !dt || dt > 500 || document.hidden) return;
  if (GFX.warm > 0) { GFX.warm -= dt / 1000; return; }
  GFX.sum += dt;
  GFX.n++;
  if (GFX.sum < 3000) return;
  const avg = GFX.sum / GFX.n;
  GFX.sum = GFX.n = 0;
  // the last step down changed nothing, so the screen itself is the limit: undo it
  if (GFX.before && avg > GFX.before * 0.93 && gfxTest(5) < 16) {
    GFX.before = 0; GFX.settled = true;
    setGfx(GFX.level - 1);
    return;
  }
  GFX.before = 0;
  // a passing slowdown is over: try the better picture again, twice at most
  GFX.good = avg < 18.5 ? GFX.good + 1 : 0;
  if (GFX.level > 0 && GFX.good >= 5 && GFX.ups < 2) { GFX.ups++; GFX.good = 0; setGfx(GFX.level - 1); return; }
  if (avg > 25 && GFX.level < GFX_LEVELS.length - 1) { GFX.before = avg; setGfx(GFX.level + 1); }
}
// On the lower levels, villagers and traffic too far off to make out are not
// drawn, nor are their arms and legs worked out
function gfxPeople(reach) {
  GFX.hid = reach < Infinity;
  for (const n of npcs) gfxFar(n.group, reach);
  for (const v of vehicles) gfxFar(v.mesh, reach * 1.5);
}
function gfxFar(o, reach) {
  const far = Math.hypot(o.position.x - pos.x, o.position.z - pos.z) > reach;
  if (far === !!o.gfxFar) return;
  o.gfxFar = far;
  o.matrixWorldAutoUpdate = !far;
  if (!far) o.updateMatrix();   // it may have moved while it was out of reach
  o.traverse(p => {
    if (!far && !p.matrixAutoUpdate && stillSet.has(p)) p.updateMatrix();   // it may have moved while nobody looked
    if (far) { p.gfxMask = p.layers.mask; p.layers.mask = 0; }
    else if (p.gfxMask !== undefined) p.layers.mask = p.gfxMask;
  });
}

// ---- the choice on the start screen ----
{
  const btn = document.getElementById('gfxBtn');
  const names = { auto: 'Auto', best: 'Best', fast: 'Fast' };
  const show = () => { btn.textContent = 'Graphics: ' + names[GFX.choice]; };
  btn.addEventListener('click', e => {
    e.stopPropagation();       // the overlay itself means "play"
    GFX.choice = { auto: 'best', best: 'fast', fast: 'auto' }[GFX.choice] || 'auto';
    try { localStorage.setItem(GFX_KEY, GFX.choice); } catch (err) { /* ignore */ }
    GFX.settled = GFX.choice !== 'auto';
    GFX.before = 0;
    setGfx(GFX.choice === 'fast' ? 3 : 0);
    if (GFX.choice === 'auto') { const ms = gfxTest(); if (ms > 24) setGfx(ms > 70 ? 3 : ms > 42 ? 2 : 1); }
    show();
  });
  show();
}
