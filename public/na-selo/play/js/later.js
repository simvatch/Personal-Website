// later.js — Lets the game start once the place you are in is built, and builds the rest while it runs
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// Whatever the rules of the game go by (walls, doors, paths, prices of things) is made
// straight away as always. Only looks may wait: LATER.add(x, z, make) puts off make()
// until the first pictures have been drawn, the nearest places first. make may be a
// generator, which stops at each yield so that no frame has to wait for all of it.
'use strict';

const LATER = (() => {
  const jobs = [];
  let total = 0;
  // at: [x, z], or a list of them for something spread over several places; null: everywhere, so once what is close by is done
  function add(at, make) { jobs.push({ at: at && (Array.isArray(at[0]) ? at : [at]), make, run: null }); total++; }
  const far = (j, x, z) => { let d = Infinity; if (!j.at) return 45; for (const [a, b] of j.at) d = Math.min(d, Math.hypot(a - x, b - z)); return d; };
  // carry on with a job for as long as `until` allows. Says whether it is finished
  function work(j, until) {
    if (!j.run) { const r = j.make(); if (!r || !r.next) return true; j.run = r; }
    while (!j.run.next().done) if (performance.now() > until) return false;
    return true;
  }
  function nearest(x, z) {
    let best = 0, d = Infinity;
    for (let i = 0; i < jobs.length; i++) { const e = far(jobs[i], x, z); if (e < d) { d = e; best = i; } }
    return [best, d];
  }
  // Everything that can be seen close by from (x, z), now
  function near(x, z, r) {
    for (let i = jobs.length - 1; i >= 0; i--) {
      const d = far(jobs[i], x, z);
      if (!jobs[i].at || d > r) continue;
      work(jobs[i], Infinity);
      jobs.splice(i, 1);
    }
  }
  // Something new to draw: done() puts it up once the graphics card has its shader ready.
  // (Drawn straight away, the whole game would stand still until then.)
  const waiting = [];
  function show(mesh, done) {
    if (!GFX.frame) { done(); return; }             // still loading: see warmFirst in perf.js
    const had = new Set(renderer.info.programs);
    renderer.compile({ traverseVisible() {}, traverse(f) { f(mesh); } }, camera, scene);
    const mine = renderer.info.programs.filter(p => !had.has(p));
    for (const m of [].concat(mesh.material)) { const p = renderer.properties.get(m).currentProgram; if (p && !mine.includes(p)) mine.push(p); }
    waiting.push({ mine, done });
  }
  function showReady() {
    for (let i = 0; i < waiting.length; i++) {
      const w = waiting[i];
      if (w.mine.some(p => !p.isReady())) continue;
      for (const p of w.mine) p.getUniforms();
      waiting.splice(i--, 1);
      w.done();
    }
  }
  // Once a frame. Behind the menu there is time to spare; while you play, only a
  // little is done in each frame unless it is right in front of you.
  let turn = 0;
  function tick() {
    if (waiting.length) { showReady(); if (!jobs.length && !waiting.length) builtAll(); }
    if (!jobs.length) return;
    const t = performance.now(), playing = inPlay();
    let n = 0;
    do {
      const [i, d] = nearest(pos.x, pos.z);          // asked afresh each time: you may have moved on
      if (playing && d > 40 && !n && ++turn % 2) break;
      if (!work(jobs[i], t + (playing ? 5 : 30))) break;
      jobs.splice(i, 1);
      n++;
    } while (jobs.length && performance.now() - t < (playing ? 4 : 25));
    GFX.warm = Math.max(GFX.warm, 0.8);             // a slow frame now says nothing about the device
    if (!jobs.length && !waiting.length) builtAll();
  }
  return { add, near, tick, show, get left() { return jobs.length + waiting.length; }, get total() { return total; } };
})();
