// plaza.js — How the plaza and the market square look: the paving, the well, the founder's
// plinth, and every lamp post, fence and crate
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// Only looks live here. What you bump into, and the lamps' real lights, are laid
// down in world.js, which lists what it wants drawn in PROPS. The models are made
// with the kit in homes.js and the paving with the materials in streets.js, so
// the plaza matches the houses and pavements round it.
//   PLAZA.pave   [x0, x1, z0, z1] of every stretch of paving here (grass keeps off it)
//   PLAZA.boards the high score board, the team quest board and the minigame stands,
//                put up by multiplayer.js, which knows where they go
'use strict';

const PLAZA = (() => {
  const { M, C, wood, B, Bn, Cy, Sp, La, To, add, grp, scatter, flowers, R } = HOMES, PI = Math.PI;
  const HALF = 9, LANE = 2, END = 22.6;            // the square, half a lane's width, and where the ring's pavement starts
  const Y = 0.022, ROSE = 4.85;                    // the rings of cobbles round the well reach this far
  const stone = 0xa89c88, pale = 0xc9bfa8;         // the footings of the houses
  const oak = wood(0x7a5636), oakD = wood(0x5e4028), iron = C(0x23332f, .5), band = C(0x3b3f40, .4);
  const cap = M('plaster', pale, stone), stoneM = M('stone', stone, pale), tiles = M('pantile', 0xa8442e, 0xc87850);
  // solid shapes: always drawn, and they throw a shadow. Flat ones are always drawn and throw none
  const solid = o => { o.kind = 'basic'; return o; }, flat = o => { o.kind = 'mid'; return o; };
  HOMES.seed(77);

  // ==================== shapes that go round ====================
  // A line of [radius, height] points swept round the well. Each stretch is flat, and
  // carries the texture `reps` whole times round, so that it meets itself without a seam.
  // `size` is how many metres one repeat covers (SIZE in homes.js), `rows` squeezes it up the line.
  function sweep(pts, size, reps, rows = 1, from = 0, to = PI * 2, n = 32) {
    const P = [], N = [], U = [], I = [];
    let v = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const [r0, y0] = pts[k], [r1, y1] = pts[k + 1], l = Math.hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / l, ny = -(r1 - r0) / l;
      const base = P.length / 3;
      for (let i = 0; i <= n; i++) {
        const a = from + (to - from) * i / n, c = Math.cos(a), s = Math.sin(a);
        P.push(c * r0, y0, s * r0, c * r1, y1, s * r1);
        N.push(c * nr, ny, s * nr, c * nr, ny, s * nr);
        U.push(i / n * reps * size, v * rows, i / n * reps * size, (v + l) * rows);
        if (i < n) { const q = base + i * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); }
      }
      v += l;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    return g;
  }

  // ==================== the ground ====================
  const pave = [[-HALF, HALF, -HALF, HALF], [-LANE, LANE, -END, -HALF], [-LANE, LANE, HALF, END], [-END, -HALF, -LANE, LANE], [HALF, END, -LANE, LANE]];
  const market = { x: 52, z: 0, half: 10, px: 52, pz: -4, rose: 2.7 };        // the square, and the plinth on it (quests.js)
  function groundMesh(m, rects, more) {            // flat, facing up, textured in metres
    const P = [], I = [], size = m.userData.size;
    for (const [x0, x1, z0, z1] of rects) {
      const s = P.length / 3;
      P.push(x0, Y, z0, x1, Y, z0, x1, Y, z1, x0, Y, z1);
      I.push(s, s + 2, s + 1, s, s + 3, s + 2);
    }
    if (more) {                                    // drawn in XY, so z is -y
      const s = P.length / 3, p = more.attributes.position;
      for (let i = 0; i < p.count; i++) P.push(p.getX(i), Y, -p.getY(i));
      for (const i of more.index.array) I.push(s + i);
    }
    const g = new THREE.BufferGeometry(), n = P.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => +(i % 3 === 1)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => (i % 2 ? -P[(i >> 1) * 3 + 2] : P[(i >> 1) * 3]) / size), 2));
    g.setIndex(I);
    const o = new THREE.Mesh(g, m);
    o.receiveShadow = true;
    o.userData.nature = true;                      // grass.js reads PLAZA.pave instead
    o.matrixAutoUpdate = false;
    scene.add(o);
  }
  {
    // the bare patches at the doors round the green are paved to match
    const doorsteps = [];
    scene.traverse(o => {
      if (o.isMesh && o.material === mat.path && o.position.x === market.x && o.position.z === market.z) market.old = o;
      if (o.isMesh && o.material === mat.path && Math.abs(o.position.x) < END - 1 && Math.abs(o.position.z) < END - 1) doorsteps.push(o);
    });
    const steps = doorsteps.map(o => {
      const w = o.geometry.parameters.width / 2, d = o.geometry.parameters.height / 2, { x, z } = o.position;
      o.removeFromParent();
      o.geometry.dispose();
      return [x - w, x + w, z - d, z + d];
    });
    market.old.removeFromParent();
    market.old.geometry.dispose();
    // the market square: brick, with a border of slabs and a ring left open round the plinth
    const { x, z, half, px, pz, rose } = market, x0 = x - half, x1 = x + half, z0 = z - half, z1 = z + half, b = .8;
    const court = new THREE.Shape(), round = new THREE.Path();
    court.moveTo(x0 + b, -z1 + b); court.lineTo(x1 - b, -z1 + b); court.lineTo(x1 - b, -z0 - b); court.lineTo(x0 + b, -z0 - b);
    round.absarc(px, -pz, rose, 0, PI * 2, true);
    court.holes.push(round);
    groundMesh(STREET.rowM, [], new THREE.ShapeGeometry(court, 16));
    groundMesh(STREET.paveM, [[x0, x1, z0, z0 + b], [x0, x1, z1 - b, z1], [x0, x0 + b, z0 + b, z1 - b], [x1 - b, x1, z0 + b, z1 - b]]);
    pave.push([x0, x1, z0, z1], ...steps);
    const E = HALF - .7, field = new THREE.Shape(), hole = new THREE.Path();
    field.moveTo(-E, -E); field.lineTo(E, -E); field.lineTo(E, E); field.lineTo(-E, E);
    hole.absarc(0, 0, ROSE, 0, PI * 2, true);
    field.holes.push(hole);
    groundMesh(STREET.paveM, steps, new THREE.ShapeGeometry(field, 16));
    // a border of brick, and the four lanes
    groundMesh(STREET.rowM, [[-HALF, HALF, -HALF, -E], [-HALF, HALF, E, HALF], [-HALF, -E, -E, E], [E, HALF, -E, E], ...pave.slice(1, 5)]);
  }

  const root = grp(new THREE.Group());
  {
    // rings of setts, with pale stone between; each ring has its own number of stones
    const ring = (r0, r1, m, size, reps, rows) => flat(add(root, sweep([[r1, Y], [r0, Y]], size, reps, rows, 0, PI * 2, 48), m));
    const sett = M('brick', 0x9a8f80, 0x6e6558), warm = M('brick', 0xb0765a, 0x7a6a58), slab = M('flag', pale, 0x8a7f6e);
    ring(1.3, 2.0, slab, 2.6, 5, .93);
    ring(2.0, 3.35, sett, 1.3, 9, .39);
    ring(3.35, 3.65, slab, 2.6, 9, 2.17);
    ring(3.65, ROSE - .3, warm, 1.3, 14, .45);
    ring(ROSE - .3, ROSE + .01, slab, 2.6, 13, 2.1);
    // edging stones between the paving and the grass
    const greys = market.greys = [0xb5ab9a, 0xa89e8d, 0xbdb4a4].map(c => M('plaster', c, stone));
    const edge = (alongX, at, a, b) => {
      const n = Math.round((b - a) / .85), l = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const s = a + (i + .5) * l, m = greys[i * 7 % 3];
        flat(alongX ? Bn(root, l - .015, .16, .16, m, s, 0, at) : Bn(root, .16, .16, l - .015, m, at, 0, s));
      }
    };
    for (const s of [-1, 1]) for (const [a, b] of [[-HALF - .08, -LANE], [LANE, HALF + .08]]) { edge(true, s * HALF, a, b); edge(false, s * HALF, a + .16 * (a < -LANE), b - .16 * (b > LANE)); }
    for (const s of [-1, 1]) for (const [a, b] of [[-END, -HALF - .08], [HALF + .08, END]]) { edge(true, s * LANE, a, b); edge(false, s * LANE, a, b); }
  }

  // ==================== the well ====================
  // The crossbar stays at 2.55 and the rim at 1: the festival lantern hangs from one (quests.js)
  {
    const g = grp(root);
    solid(add(g, sweep([[1.56, 0], [1.54, .13], [1.47, .17]], 1.3, 6, 1), M('brick', stone, 0x7a7264)));
    solid(add(g, sweep([[1.47, .15], [1.42, .86]], 2.2, 4, 1.1), stoneM));
    // the shaft, darker the deeper it goes, and the water
    flat(add(g, sweep([[1.27, -.7], [1.27, .9]].reverse(), 2.2, 4), M('stone', 0x8a8172, 0x9c9484)));
    flat(add(g, sweep([[1.27, -2.4], [1.27, -.7]].reverse(), 2.2, 4), M('stone', 0x4c4a44, 0x3c3a36)));
    flat(add(g, new THREE.CircleGeometry(1.28, 24), C(0x2a5f7c, .1), 0, -2.3, 0, 0, -PI / 2));
    // twelve coping stones
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * PI * 2 + .012, b = (i + 1) / 12 * PI * 2 - .012, m = M('plaster', [0xc4baa6, 0xb8ae9b, 0xcdc4b2][i * 5 % 3], stone);
      solid(add(g, sweep([[1.21, .84], [1.54, .84], [1.56, .87], [1.56, .97], [1.52, 1], [1.24, 1], [1.21, .97], [1.21, .84]], 3, .3, 1, a, b, 4), m));
    }
    solid(add(g, sweep([[1.53, .97], [1.24, .97]], 1.3, 6), C(0x6e6558, 1)));      // mortar, showing between them
    // frame
    const X = 1.36, eave = 2.86, run = 1.3, rise = .92, slope = Math.atan2(rise, run), L = Math.hypot(run, rise);
    for (const s of [-1, 1]) {
      Bn(g, .28, .1, .3, cap, s * X, 1.04, 0).kind = 'basic';
      solid(B(g, .19, 1.92, .19, oak, s * X, 1.96, 0));
      solid(B(g, .17, .16, 2.3, oak, s * X, eave, 0));                       // the beam across, its braces and rafters
      solid(B(g, .13, rise - .1, .13, oak, s * X, eave + rise / 2, 0));
      for (const t of [-1, 1]) {
        solid(B(g, .09, .8, .09, oakD, s * X, eave - .33, t * .33, 0, t * PI / 4));
        solid(B(g, .1, .12, L + .02, oak, s * X, eave + rise / 2 + .04, t * run / 2, 0, t * slope));
        solid(B(g, .05, .17, L + .1, oakD, s * 1.79, eave + rise / 2 + .1, t * run / 2, 0, t * slope));
      }
      solid(B(g, .09, .62, .09, oakD, s * (X - .25), eave - .24, 0, 0, 0, s * -PI / 4));
    }
    solid(B(g, 3.5, .13, .13, oak, 0, eave + rise - .02, 0));
    solid(B(g, 2.6, .13, .13, oak, 0, eave - .01, 0));
    // roof: boards beneath, tiles on top, and a ridge of round tiles
    for (const t of [-1, 1]) {
      const at = (out, up) => [eave + rise / 2 + .06 + Math.cos(slope) * up - Math.sin(slope) * out, t * (run / 2 + Math.sin(slope) * up + Math.cos(slope) * out)];
      const [y0, z0] = at(.04, .06), [y1, z1] = at(.06, .11);
      solid(B(g, 3.52, .03, L + .12, M('boards', 0x8a6844), 0, y0, z0, 0, t * slope));
      solid(B(g, 3.6, .07, L + .18, tiles, 0, y1, z1, 0, t * slope));
    }
    for (let i = 0; i < 9; i++) solid(Cy(g, .1, .115, .42, M('plaster', 0xa8442e, 0xc87850), -1.6 + i * .4, eave + rise + .19, 0, 0, PI / 2));
    // windlass: a turned bar, the rope wound round it, and a crank
    solid(Cy(g, .065, .065, 2.56, oakD, 0, 2.55, 0, 0, PI / 2));
    const rope = M('weave', 0xc2ae7c, 0x9a8656);
    for (let i = 0; i < 9; i++) To(g, .078, .02, rope, -.16 + i * .04, 2.55, 0, 0, PI / 2).kind = 'near';
    for (const s of [-1, 1]) Cy(g, .11, .11, .04, band, s * 1.24, 2.55, 0, 0, PI / 2);
    Cy(g, .022, .022, .3, band, 1.55, 2.55, 0, 0, PI / 2);
    B(g, .03, .36, .045, band, 1.68, 2.39, 0);
    Cy(g, .026, .026, .2, oak, 1.78, 2.23, 0, 0, PI / 2);
    // rope and pail
    solid(Cy(g, .017, .017, .98, rope, 0, 2.02, .07));
    const pail = grp(g, 0, 1.2, .07);
    La(pail, [[0, .02], [.13, .02], [.13, 0], [.175, .28], [.155, .28], [.12, .04], [0, .04]], oak).kind = 'basic';
    for (const [y, r] of [[.05, .141], [.22, .169]]) To(pail, r, .01, band, 0, y, 0, PI / 2);
    To(pail, .165, .009, band, 0, .27, 0, 0, 0, PI);
    // flowers at the foot, in the four corners where nobody can stand
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      scatter(g, 90, o => {
        const a = R(6.28), r = R(.25);
        o.position.set(x * 1.27 + Math.cos(a) * r, R(.03, .3 - r * .7), z * 1.27 + Math.sin(a) * r);
        o.rotation.set(R(-1.2, .2), R(6), R(-.6, .6));
        o.scale.setScalar(R(.05, .09));
      }, [0x4b7a35, 0x5f8f3f, 0x3e6a2e]);
      flowers(g, 16, x * 1.27, .29, z * 1.27, .19, .05, .19, [0xd9506a, 0xf0d060, 0xf5f0e0, 0x9aa8e0]);
    }
    // ivy up one side
    scatter(g, 230, o => {
      const a = 2.5 + R(-1, 1) * R(.65), y = R() * R(.3, 1) * .84, r = 1.49 - y * .05;
      o.position.set(Math.cos(a) * r, y + .02, Math.sin(a) * r);
      o.lookAt(Math.cos(a + R(-.4, .4)) * 4, y + R(.4, 1.6), Math.sin(a + R(-.4, .4)) * 4);
      o.rotateZ(R(6));
      o.scale.setScalar(R(.04, .075));
    }, [0x3e6a2e, 0x4b7a35, 0x5a8238]);
  }
  // the frame of the lamplighters' notice (its painted face is in quests.js)
  {
    const g = grp(root, 0, 0, 2.1);
    for (const s of [-1, 1]) solid(B(g, .09, 2.02, .09, oak, s * .81, 1.01, 0));
    for (const y of [1.36, 1.94]) solid(B(g, 1.6, .06, .07, oak, 0, y, 0));
    solid(B(g, 1.53, .54, .024, oakD, 0, 1.65, 0));
    for (const t of [-1, 1]) solid(B(g, 1.94, .035, .2, M('shingle', 0x7a4a30, 0x9a6a44), 0, 2.07, t * .075, 0, t * .6));
  }

  // ==================== the market square ====================
  // Everything here is measured from the middle of the square
  const square = grp(new THREE.Group(), market.x, 0, market.z);
  {
    const { greys, rose } = market, px = market.px - market.x, pz = market.pz - market.z;
    const ring = (r0, r1, m, size, reps, rows) => flat(add(square, sweep([[r1, Y], [r0, Y]], size, reps, rows, 0, PI * 2, 48), m, px, 0, pz));
    ring(0, 1.25, M('flag', pale, 0x8a7f6e), 2.6, 3, 1);
    ring(1.25, rose - .3, M('brick', 0x9a8f80, 0x6e6558), 1.3, 7, .39);
    ring(rose - .3, rose + .01, M('flag', pale, 0x8a7f6e), 2.6, 7, 2.1);
    // the founder's plinth: a step, a block and a cap, its top at 0.7 for the statue
    const g = grp(square, px, 0, pz);
    solid(B(g, 1.48, .16, 1.48, cap, 0, .08, 0));
    solid(B(g, 1.16, .42, 1.16, stoneM, 0, .36, 0));
    solid(B(g, 1.26, .06, 1.26, cap, 0, .18, 0));
    solid(B(g, 1.35, .14, 1.35, cap, 0, .63, 0, 0, 0, 0, .03));
    // edging stones, wherever the paving meets grass
    const edge = (alongX, at, a, b) => {
      const n = Math.max(1, Math.round((b - a) / .85)), l = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const s = a + (i + .5) * l, m = greys[i * 7 % 3];
        flat(alongX ? Bn(square, l - .015, .16, .16, m, s, 0, at) : Bn(square, .16, .16, l - .015, m, at, 0, s));
      }
    };
    edge(true, -10, -4.5, 3.5);                    // between the hairdresser and the tavern
    edge(true, 10, -9, -5); edge(true, 10, 5, 10.08);
    edge(false, -10, -9, -5.4); edge(false, 10, -8.5, -5.4);
    // the tree by the smithy stands in a round bed, small enough to clear the
    // piece of the statue that lies beside it (quests.js)
    const bed = grp(square, 45 - market.x, 0, 6 - market.z);
    flat(add(bed, sweep([[.46, .04], [0, .04]], 3, 1, 1, 0, PI * 2, 16), M('plaster', 0x5a4430, 0x46341f)));
    for (let i = 0; i < 10; i++)
      flat(add(bed, sweep([[.56, 0], [.56, .07], [.43, .07], [.43, .03]], 3, .2, 1, i * PI / 5 + .02, (i + 1) * PI / 5 - .02, 3), greys[i % 3]));
    scatter(bed, 45, o => {
      const a = R(6.28), r = R(.2, .4);
      o.position.set(Math.cos(a) * r, R(.05, .13), Math.sin(a) * r);
      o.rotation.set(R(-1.2, .2), R(6), R(-.6, .6));
      o.scale.setScalar(R(.04, .07));
    }, [0x4b7a35, 0x5f8f3f, 0x3e6a2e]);
    flowers(bed, 6, .2, .15, .22, .1, .03, .1, [0xd9506a, 0xf0d060, 0xf5f0e0]);
    flowers(bed, 6, -.24, .15, .18, .1, .03, .1, [0x9aa8e0, 0xf5f0e0]);
  }

  // ==================== lamps, fences and crates ====================
  const bulb = C(0, 1, { emissive: 0xffe2a0, night: true });
  function lampPost(g, x, z) {
    const o = grp(g, x, 0, z);
    solid(add(o, sweep([[.2, 0], [.2, .1], [.15, .14], [.15, .14]].slice(0, 3), 3, 1, 1, 0, PI * 2, 10), cap));
    solid(Cy(o, .1, .14, .36, iron, 0, .3, 0));
    solid(Cy(o, .045, .065, 2.4, iron, 0, 1.66, 0));
    To(o, .07, .02, iron, 0, .52, 0, PI / 2);
    To(o, .055, .016, iron, 0, 2.62, 0, PI / 2);
    solid(Cy(o, .16, .06, .1, iron, 0, 2.87, 0));
    solid(Cy(o, .17, .12, .4, bulb, 0, 3.11, 0));
    solid(Cy(o, .03, .24, .2, iron, 0, 3.4, 0));
    Sp(o, .035, iron, 0, 3.52, 0);
    return o;
  }
  function fence(g, x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(2, Math.round(len / 2));
    const o = grp(g, x1, 0, z1, -Math.atan2(z2 - z1, x2 - x1));
    for (let i = 0; i <= n; i++) {
      const x = len * i / n;
      solid(B(o, .15, 1.04, .15, oakD, x, .52, 0));
      solid(add(o, new THREE.ConeGeometry(.12, .1, 4), oakD, x, 1.09, 0, PI / 4));
      if (i < n) for (const y of [.42, .85]) solid(B(o, len / n - .13, .13, .055, oak, x + len / n / 2, y + R(-.012, .012), 0, 0, 0, R(-.008, .008)));
    }
  }
  function crate(g, x, z, s) {
    const o = grp(g, x, 0, z, NATURE.hash(x, z, 5) * .8), e = s / 2 - .035;
    solid(B(o, s - .06, s - .04, s - .06, M('planks', 0xa87a4c, 0x7a5636), 0, s / 2, 0));
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) solid(B(o, .08, s, .08, oak, a * e, s / 2, b * e));
      for (const y of [.05, s - .05]) { solid(B(o, s - .14, .09, .05, oak, 0, y, a * (e + .01))); solid(B(o, .05, .09, s - .14, oak, a * (e + .01), y, 0)); }
    }
  }
  // Shared out by neighbourhood, so that each lot is only drawn in full from close by
  const lots = new Map([['0,0', root], ['50,0', square]]);
  const near = (x, z) => {
    const cx = Math.abs(x) < 25 && Math.abs(z) < 25 ? 0 : Math.round(x / 50) * 50, cz = cx === 0 && Math.abs(z) < 25 ? 0 : Math.round(z / 50) * 50, k = cx + ',' + cz;
    return lots.get(k) || lots.set(k, grp(new THREE.Group(), cx, 0, cz)).get(k);
  };
  const put = (x, z, make) => { const g = near(x, z); make(g, g.position.x, g.position.z); };
  for (const [x, z] of PROPS.lamps) put(x, z, (g, ox, oz) => {
    const o = lampPost(g, x - ox, z - oz);
    if (g === root) solid(B(o, .34, .03, .03, iron, .15, 2.47, 0));          // the arm its pennant hangs from (quests.js)
  });
  for (const [x1, z1, x2, z2] of PROPS.fences) put((x1 + x2) / 2, (z1 + z2) / 2, (g, ox, oz) => fence(g, x1 - ox, z1 - oz, x2 - ox, z2 - oz));
  for (const [x, z, s] of PROPS.crates) put(x, z, (g, ox, oz) => crate(g, x - ox, z - oz, s));
  for (const g of lots.values()) HOMES.outside(g);
  HOMES.finish();

  // ==================== the notice boards and the minigame stands ====================
  // All their painted faces share one picture, S wide and high, so they are drawn together
  function boards({ scores, team, games }) {
    const S = 1024, cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = cv.height = S;
    const cream = '#f3e6c4', ink = '#3a2612', gold = '#f0c030', css = n => '#' + n.toString(16).padStart(6, '0');
    const disc = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); };
    const line = (w, s, ...p) => { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    const poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); };
    const text = (s, x, y, size, f, wide) => { c.font = `bold ${size}px Georgia, serif`; c.fillStyle = f; c.fillText(s, x, y, wide); };
    const at = (x, y, w, h, draw) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(w, h); c.restore(); };
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = c.lineJoin = 'round';
    // the two names
    for (const [i, s] of ['HIGH SCORES', 'TEAM QUESTS'].entries()) at(i * 512, 312, 512, 80, (w, h) => {
      c.fillStyle = '#5a3c22'; c.fillRect(0, 0, w, h);
      c.strokeStyle = gold; c.lineWidth = 3; c.strokeRect(8, 8, w - 16, h - 16);
      text(s, w / 2, h / 2 + 3, 50, cream, w - 50);
    });
    // high scores: a cup between laurels, and a rostrum, on a green board
    at(0, 0, 512, 310, (w, h) => {
      c.fillStyle = '#2f5f4a'; c.fillRect(0, 0, w, h);
      c.strokeStyle = cream; c.lineWidth = 4; c.strokeRect(12, 12, w - 24, h - 24);
      for (const [x, y, n, f] of [[256, 190, 1, gold], [146, 222, 2, '#c8ccd0'], [366, 240, 3, '#c8854a']]) {
        c.fillStyle = cream; c.fillRect(x - 54, y, 108, 286 - y);
        disc(x, y + 28, 19, f); text(n, x, y + 30, 26, ink);
      }
      line(9, gold, [218, 66], [196, 70], [204, 102], [232, 116]); line(9, gold, [294, 66], [316, 70], [308, 102], [280, 116]);
      poly(gold, [214, 48], [298, 48], [290, 108], [266, 138], [246, 138], [222, 108]);
      c.fillStyle = gold; c.fillRect(249, 134, 14, 28); c.fillRect(226, 160, 60, 14);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
        const a = .5 + i * .36;
        c.save(); c.translate(256 + s * Math.sin(a) * 100, 104 + Math.cos(a) * 74); c.rotate(-s * (a - .5));
        c.fillStyle = '#9cc468'; c.beginPath(); c.ellipse(0, 0, 17, 7, 0, 0, PI * 2); c.fill(); c.restore();
      }
    });
    // team quests: notes pinned to a board, and four friends hand in hand
    at(512, 0, 512, 310, (w, h) => {
      c.fillStyle = '#b98d58'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(80,50,20,.22)' : 'rgba(255,225,170,.2)'; c.fillRect(R(w), R(h), 3, 3); }
      const note = (x, y, nw, nh, turn, f, pin, draw) => {
        c.save(); c.translate(x, y); c.rotate(turn);
        c.fillStyle = 'rgba(40,22,8,.35)'; c.fillRect(-nw / 2 + 5, -nh / 2 + 6, nw, nh);
        c.fillStyle = f; c.fillRect(-nw / 2, -nh / 2, nw, nh);
        draw(); disc(0, -nh / 2 + 11, 7, pin); c.restore();
      };
      note(256, 160, 270, 236, 0, cream, '#c23a34', () => {
        ['#d94848', '#4878c8', '#48a848', '#e0a63a'].forEach((f, i) => {
          const x = -87 + i * 58;
          if (i) line(8, '#8a5c34', [x - 42, 14], [x - 29, 26], [x - 16, 14]);
          disc(x, -34, 18, '#c68a5c');
          c.fillStyle = f; c.beginPath(); c.roundRect(x - 18, -12, 36, 52, 12); c.fill();
          c.fillStyle = ink; c.fillRect(x - 13, 38, 10, 24); c.fillRect(x + 3, 38, 10, 24);
        });
        text('2 or more players', 0, 90, 25, ink, 240);
      });
      const lines = n => () => { for (let i = 0; i < n; i++) line(4, '#a08a66', [-34, -14 + i * 18], [i === n - 1 ? 8 : 34, -14 + i * 18]); };
      note(64, 92, 92, 104, -.09, '#f7efd8', '#4878c8', lines(4)); note(62, 226, 90, 92, .07, '#e6efd0', '#48a848', lines(3));
      note(449, 88, 92, 96, .08, '#f6dcd0', '#e0a63a', lines(3)); note(450, 222, 92, 104, -.06, '#f7efd8', '#8a5ca8', lines(4));
    });
    // one picture for each minigame, in the order multiplayer.js lists them
    const runner = (x, y, k, f) => {
      disc(x + 6 * k, y - 34 * k, 8 * k, f);
      line(8 * k, f, [x + 3 * k, y - 22 * k], [x - 3 * k, y - 2 * k]);
      line(6 * k, f, [x - 15 * k, y - 8 * k], [x - 9 * k, y - 20 * k], [x + 3 * k, y - 21 * k], [x + 12 * k, y - 11 * k], [x + 20 * k, y - 18 * k]);
      line(6 * k, f, [x - 22 * k, y + 14 * k], [x - 10 * k, y + 12 * k], [x - 3 * k, y - 2 * k], [x + 10 * k, y + 8 * k], [x + 6 * k, y + 24 * k]);
    };
    const pictures = [
      () => {                                      // the maze
        for (const [r, gap] of [[78, 1], [52, 3], [26, 0]]) {
          const p = [[-r, -r], [r, -r], [r, r], [-r, r]], a = p[gap], b = p[(gap + 1) % 4], m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          line(11, cream, m(.62), b, p[(gap + 2) % 4], p[(gap + 3) % 4], a, m(.38));
        }
        disc(0, 0, 9, gold);
      },
      () => { c.lineWidth = 24; c.strokeStyle = cream; c.strokeRect(-66, -66, 132, 132); c.setLineDash([12, 12]); c.lineWidth = 3; c.strokeStyle = ink; c.strokeRect(-66, -66, 132, 132); c.setLineDash([]); runner(0, 6, 1.35, cream); },
      () => { for (const [x, y, r] of [[-34, 34, 36], [38, 40, 34], [4, -30, 42]]) { disc(x, y, r, '#8a5f10'); disc(x - 3, y - 3, r - 3, gold); c.lineWidth = 4; c.strokeStyle = '#a87818'; c.beginPath(); c.arc(x - 3, y - 3, r - 12, 0, PI * 2); c.stroke(); } },
      () => {                                      // a lamp, alight
        disc(0, -34, 52, 'rgba(255,240,170,.4)');
        poly('#fff2b8', [-24, -58], [24, -58], [16, -10], [-16, -10]); poly(ink, [-36, -58], [36, -58], [0, -84]);
        c.fillStyle = ink; c.fillRect(-20, -11, 40, 8); c.fillRect(-5, -6, 10, 80); c.fillRect(-20, 70, 40, 10);
      },
      () => { runner(-6, -22, 1.35, cream); for (const x of [-56, 56]) line(9, cream, [x, 30], [x, 78]); line(15, cream, [-68, 34], [68, 34]); line(6, '#d94848', [-44, 34], [-22, 34]); line(6, '#d94848', [22, 34], [44, 34]); },
      () => {                                      // the hill, with boulders coming down it
        poly('#86a852', [-92, 80], [-58, 34], [-34, 26], [-6, -36], [18, -44], [44, 6], [62, 20], [92, 80]);
        line(6, ink, [8, -42], [8, -88]); poly('#d94848', [11, -88], [46, -76], [11, -62]);
        for (const [x, y, r] of [[-46, 8, 17], [58, -4, 14], [-20, 56, 15]]) { disc(x, y, r, '#4c463e'); disc(x - 2, y - 3, r - 4, '#b5ab9a'); }
      },
      () => {                                      // a car on the road
        c.fillStyle = '#3d3d42'; c.fillRect(-96, 40, 192, 40);
        for (const x of [-76, -24, 28]) { c.fillStyle = cream; c.fillRect(x, 58, 30, 5); }
        poly('#c23a34', [-78, 34], [-80, 2], [-46, -6], [-24, -38], [28, -38], [50, -4], [78, 4], [80, 34]);
        poly('#bfe0ee', [-34, -6], [-18, -29], [0, -29], [0, -6]); poly('#bfe0ee', [8, -6], [8, -29], [24, -29], [38, -6]);
        for (const x of [-46, 46]) { disc(x, 36, 18, '#1d1d20'); disc(x, 36, 8, '#c8ccd0'); }
      },
    ];
    const TW = 256, TH = 308, tile = i => [i % 4 * TW, 400 + Math.floor(i / 4) * (TH + 4)];
    games.forEach(({ title, color }, i) => at(...tile(i), TW, TH, (w, h) => {
      c.fillStyle = css(color); c.fillRect(0, 0, w, h);
      c.strokeStyle = cream; c.lineWidth = 5; c.strokeRect(11, 11, w - 22, h - 22);
      c.save(); c.translate(w / 2, 124); if (pictures[i]) pictures[i](); c.restore();
      c.fillStyle = cream; c.fillRect(11, h - 74, w - 22, 63);
      text(title, w / 2, h - 41, 31, ink, w - 40);
    }));

    // ---- the woodwork, and the painted faces on both sides of it ----
    const all = grp(new THREE.Group(), -8, 0, 0), P = [], N = [], U = [], I = [], v = new THREE.Vector3();
    const shingle = M('shingle', 0x7a4a30, 0x9a6a44);
    function face(g, w, h, y, off, [u, t, uw, th]) {
      g.updateWorldMatrix(true, false);
      for (const s of [1, -1]) {
        const base = P.length / 3;
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          P.push(...v.set(s * a * w / 2, y + b * h / 2, s * off).applyMatrix4(g.matrixWorld).toArray());
          N.push(...v.set(0, 0, s).transformDirection(g.matrixWorld).toArray());
          U.push((u + (a + 1) / 2 * uw) / S, 1 - (t + (1 - b) / 2 * th) / S);
        }
        I.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    const roof = (g, w, y, deep) => {
      for (const t of [-1, 1]) solid(B(g, w, .04, deep, shingle, 0, y, t * deep * .4, 0, t * .6));
      solid(B(g, w + .04, .05, .07, oakD, 0, y + deep * .3, 0));
    };
    function board([x, z, turn], half, u) {        // half: from the middle to a post
      const g = grp(all, x + 8, 0, z, turn), w = half * 2 - .13, h = w * 310 / 512, th = w * 80 / 512, y = .92 + h / 2, ty = .92 + h + .07 + th / 2, top = ty + th / 2;
      for (const s of [-1, 1]) {
        solid(B(g, .13, top + .1, .13, oak, s * half, (top + .1) / 2, 0));
        solid(B(g, .22, .16, .24, cap, s * half, .08, 0));
      }
      solid(B(g, w, top - .9, .05, M('boards', 0x8a6844), 0, (top + .9) / 2, 0));
      for (const e of [.89, .92 + h + .035, top + .03]) solid(B(g, w, .06, .1, oak, 0, e, 0));
      roof(g, half * 2 + .4, top + .15, .28);
      face(g, w, h, y, .029, [u, 0, 512, 310]);
      face(g, w, th, ty, .029, [u, 312, 512, 80]);
    }
    board(scores, .96, 0);
    board(team, .82, 512);
    games.forEach(({ x, z }, i) => {               // facing the plaza
      const g = grp(all, x + 8, 0, z, PI / 2), w = .74, h = w * TH / TW, y = 1.5;
      solid(B(g, .12, 2.02, .12, oak, 0, 1.01, 0));
      solid(B(g, .26, .14, .26, cap, 0, .07, 0));
      solid(B(g, w + .02, h + .02, .13, oakD, 0, y, 0));
      for (const s of [-1, 1]) { solid(B(g, .06, h + .12, .17, oak, s * (w / 2 + .03), y, 0)); solid(B(g, w, .06, .17, oak, 0, y + s * (h / 2 + .03), 0)); }
      roof(g, w + .3, y + h / 2 + .13, .22);
      face(g, w, h, y, .071, [...tile(i), TW, TH]);
    });
    HOMES.outside(all);
    HOMES.finish();
    const map = new THREE.CanvasTexture(cv), geo = new THREE.BufferGeometry();
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    geo.setIndex(I);
    // glowing a little, so that they can be read after dark
    const faces = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .18 }));
    faces.receiveShadow = true;
    scene.add(faces);
  }
  return { pave, boards };
})();
