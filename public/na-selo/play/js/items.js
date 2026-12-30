// items.js — Shows the detailed models of the things you handle, and the plain ones where that is wiser
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
//   newLook(group, 'apple')           the shapes already in the group become its plain
//                                     version; the model of that name is shown up close
//   newLook(group, 'furlong', [3])    ...built with those arguments
//   newLook(group, 'goal', [], { far: 90 })   ...and seen from that many metres
//
// The plain version is drawn from a distance. The two lower graphics levels show a
// lighter cut of the model instead: fewer corners, plain colours and no reflections,
// so nearly all of a thing is one mesh, and only from nearer by.
// Each model is built once, when somebody first comes near, and shared by every copy.
'use strict';

const ITEMS = (() => {
  const looks = new Map(), slots = [], finishes = new Map(), shiny = [], waiting = [];
  let sky = null, light = -1, compiled = 0, looksReady = false;

  // ---------- one material for every surface that differs only in colour ----------
  function finish(m) {
    const key = [m.map?.uuid, m.normalMap?.uuid, m.normalScale?.x, m.roughness, m.metalness, m.side, m.clearcoat, m.clearcoatRoughness, m.emissive.getHex(),
                 m.emissiveIntensity, m.transparent, m.opacity, m.depthWrite, m.alphaTest, m.envMapIntensity].join();
    if (finishes.has(key)) return finishes.get(key);
    const o = { vertexColors: true, roughness: m.roughness, metalness: m.metalness, side: m.side, transparent: m.transparent, opacity: m.opacity,
                depthWrite: m.depthWrite, alphaTest: m.alphaTest, map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity };
    const n = m.clearcoat ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: m.clearcoat, clearcoatRoughness: m.clearcoatRoughness }) : new THREE.MeshStandardMaterial(o);
    n.normalScale.copy(m.normalScale);
    n.envMap = sky || (sky = KIT.sky(renderer));
    n.userData.env = m.envMapIntensity;
    n.envMapIntensity = m.envMapIntensity * Math.max(0, light);
    shiny.push(n);
    finishes.set(key, n);
    return n;
  }
  // the same for the lighter cut, where colour is all that is kept
  function plainFinish(m) {
    const key = ['lite', m.map?.uuid, m.side, m.emissive.getHex(), m.emissiveIntensity, m.transparent, m.opacity, m.depthWrite, m.alphaTest].join();
    if (!finishes.has(key)) finishes.set(key, new THREE.MeshLambertMaterial({ vertexColors: true, side: m.side, transparent: m.transparent, opacity: m.opacity,
      depthWrite: m.depthWrite, alphaTest: m.alphaTest, map: m.map, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity }));
    return finishes.get(key);
  }
  // ---------- a model of many parts becomes a few meshes ----------
  function join(model, lite) {
    model.updateMatrixWorld(true);
    const sets = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color(), t = new THREE.Color();
    (function walk(o) {
      if (!o.visible) return;
      if (o.isMesh) { const m = (lite ? plainFinish : finish)(o.material); (sets.get(m) || sets.set(m, []).get(m)).push(o); }
      o.children.forEach(walk);
    })(model);
    const out = [];
    for (const [material, list] of sets) {
      let nv = 0, ni = 0;
      for (const { geometry: g } of list) { nv += g.attributes.position.count; ni += (g.index || g.attributes.position).count; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), U = material.map || material.normalMap ? new Float32Array(nv * 2) : null;
      const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let at = 0, ii = 0;
      for (const o of list) {
        const { position: p, normal: n, uv, color } = o.geometry.attributes, x = o.geometry.index, w = o.matrixWorld, count = (x || p).count, flip = w.determinant() < 0;
        nm.getNormalMatrix(w);
        c.copy(o.material.color);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(w).toArray(P, (at + i) * 3);
          v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (at + i) * 3);
          (color ? t.fromBufferAttribute(color, i).multiply(c) : c).toArray(C, (at + i) * 3);
          if (U && uv) { U[(at + i) * 2] = uv.getX(i); U[(at + i) * 2 + 1] = uv.getY(i); }
        }
        for (let i = 0; i < count; i++) { const j = flip ? i - i % 3 + [0, 2, 1][i % 3] : i; I[ii++] = at + (x ? x.getX(j) : j); }
        at += p.count;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      g.setIndex(new THREE.BufferAttribute(I, 1));
      g.computeBoundingSphere();
      out.push({ geometry: g, material, cast: !material.transparent || material.alphaTest > 0.1 });
    }
    return out;
  }
  // the shader is made ready before the thing is first shown, or the game would stand still for it
  function warm(parts) {
    const had = renderer.info.programs.length;
    for (const p of parts) {
      if (p.material.userData.warm || !GFX.frame) continue;
      p.material.userData.warm = true;
      const m = new THREE.Mesh(p.geometry, p.material);
      renderer.compile({ traverseVisible() {}, traverse(f) { f(m); } }, camera, scene);
      compiled++;
    }
    parts.waits = renderer.info.programs.slice(had);
  }
  // is the graphics card done with it?
  const isWarm = parts => { if (parts.waits && parts.waits.every(p => p.isReady())) parts.waits = null; return !parts.waits; };
  // the ones made of very many parts are cut more simply, or they would cost the most to draw
  const FINE = { jump: 0.22, sushi: 0.25, feed: 0.2, fcrate: 0.28, quiver: 0.3, shell: 0.4, shard0: 0.3, shard1: 0.35, bouquet: 0.34, tableflowers: 0.34, stewpot: 0.3, patch: 0.32,
                 target: 0.35, iron: 0.35, towel: 0.35, stewgoods: 0.35, killsite: 0.35, weed: 0.35, basket: 0.35, shard4: 0.4, chest: 0.35, tracks: 0.4 };
  const ROUND = ['football', 'golfball', 'golfplay'];     // cut any more simply and a ball has corners
  const lite = () => GFX.level > 1;
  const nameOfLook = (id, args) => (lite() ? 'lite ' : '') + id + '|' + args.join();
  function build(id, args) {
    const key = nameOfLook(id, args);
    if (!looks.has(key)) {
      const l = lite(), fine = FINE[id] || 0.5;
      KIT.fine = l && !ROUND.includes(id) ? Math.min(fine, 0.3) : fine;
      KIT.flat = l;
      const parts = join(MODELS[id](...args), l);
      KIT.flat = false;
      warm(parts);
      looks.set(key, parts);
    }
    return looks.get(key);
  }

  // ---------- the places a model is shown ----------
  function fill(s) {
    s.high.clear();                              // it may hold the cut for another graphics level
    for (const p of build(s.id, s.args)) {
      let m = p.material;
      if (s.o.tint) { m = m.clone(); m.color = s.o.tint.color; if (!lite()) { m.envMap = sky; shiny.push(m); } }     // follows the plain one's colour
      const o = new THREE.Mesh(p.geometry, m);
      o.castShadow = p.cast && !s.o.noShadow;
      o.receiveShadow = true;
      o.matrixAutoUpdate = false;                // it never moves within its group
      o.updateMatrix();
      s.high.add(o);
    }
    s.made = lite() ? 'lite' : 'full';
  }
  const right = s => s.made === (lite() ? 'lite' : 'full');
  function show(s, near, d = 0) {
    if (near && !right(s)) fill(s);
    if (!s.high.parent) return;
    if (s.high.visible !== near) { s.high.visible = near; s.low.visible = !near; s.woken = true; }
    // its plain parts are out of the merged scenery now, so far off they are put away
    if (s.woken && !near) {
      if (s.size === undefined) { const q = new THREE.Box3().setFromObject(s.low).getSize(new THREE.Vector3()); s.size = Math.max(q.x, q.y, q.z, 0) || 0; }
      const seen = d < Math.max(40, s.size * 110);
      if (s.low.visible !== seen) s.low.visible = seen;
    }
  }
  const REACH_OF = [1, 0.6, 0.5, 0.4];             // at each graphics level
  const range = s => (s.o.far || 32) * REACH_OF[GFX.level];
  function register(g, low, high, id, args, o, made = '') {
    const s = { g: new WeakRef(g), low, high, id, args, o, made };
    slots.push(s);
    // copies are made all through the game, for people's hands and for arrows in the air
    g.clone = function (deep = true) {
      const c = Object.getPrototypeOf(this).clone.call(this, deep);
      if (deep) register(c, c.children[this.children.indexOf(low)], c.children[this.children.indexOf(high)], id, args, o, s.made);
      return c;
    };
    // ready already: no need to be seen plain first
    if (looksReady && looks.has(nameOfLook(id, args))) show(s, true);
    return s;
  }
  function newLook(g, id, args = [], o = {}) {
    if (!MODELS[id]) throw new Error('No model called ' + id);
    const low = new THREE.Group(), high = new THREE.Group();
    if (o.turn) high.rotation.set(...o.turn);      // where the two were built facing different ways
    if (o.lift) high.position.y = o.lift;
    for (const c of [...g.children]) low.add(c);
    high.visible = false;
    g.add(low, high);
    register(g, low, high, id, args, o);
    return g;
  }

  // Leave this one as it is: see-through outlines and the like
  function plain(g) {
    for (const s of slots) if (s.g.deref() === g) { g.remove(s.high); s.low.visible = true; slots.splice(slots.indexOf(s), 1); break; }
    delete g.clone;
  }

  // ---------- every frame ----------
  let turn = 0, ahead = 0, idle = 0, wait = 0, was = false;
  function tick() {
    if (!GFX.frame) return;                          // the first picture has the plain ones
    looksReady = true;
    const day = Math.round((0.1 + 0.9 * (1 - DAY.night)) * 25) / 25;
    if (day !== light) { light = day; for (const m of shiny) m.envMapIntensity = (m.userData.env ?? 1) * day; }
    if (was !== lite()) { was = lite(); ahead = 0; }
    // behind the menu the rest are built ahead, so that none has to be made while you play
    if (!inPlay() && ahead < slots.length && ++idle % 3 === 0 && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) {
      while (ahead < slots.length && looks.has(nameOfLook(slots[ahead].id, slots[ahead].args))) ahead++;
      if (ahead < slots.length) build(slots[ahead].id, slots[ahead].args);
    }
    // a tenth of them each frame
    const n = Math.ceil(slots.length / 10), eye = camera.position;
    let budget = was && ++wait % 7 ? 0 : 1;           // no more than one new model in a frame, and fewer where frames are slow
    for (let i = 0; i < n && slots.length; i++) {
      turn = (turn + 1) % slots.length;
      const s = slots[turn], g = s.g.deref();
      if (!g) { slots[turn] = slots[slots.length - 1]; slots.pop(); continue; }
      const e = g.matrixWorld.elements, d = Math.hypot(e[12] - eye.x, e[13] - eye.y, e[14] - eye.z), r = range(s);
      const near = d < (s.high.visible ? r * 1.1 : r);
      if (near && !right(s) && !looks.has(nameOfLook(s.id, s.args))) {
        if (!budget || !g.visible) continue;
        budget--;
        build(s.id, s.args);
      }
      if (near && !right(s) && !isWarm(looks.get(nameOfLook(s.id, s.args)))) continue;
      show(s, near, d);
    }
  }
  return { newLook, plain, tick, build, slots, looks, finishes, get compiled() { return compiled; } };
})();
const newLook = ITEMS.newLook;
// A link from a thing to a part of it. Copying a thing writes out all it carries
// with it, pictures and all, so the link is kept out of sight of that.
function hideInCopies(data, key, value) { Object.defineProperty(data, key, { value, enumerable: false, configurable: true, writable: true }); }
