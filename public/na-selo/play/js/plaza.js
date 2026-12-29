// plaza.js — How the plaza and the market square look: the paving, the well, the founder's
// plinth, and every lamp post, fence and crate
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// Only looks live here. What you bump into, and the lamps' real lights, are laid
// down in world.js, which lists what it wants drawn in PROPS. The models are made
// with the kit in homes.js and the paving with the materials in streets.js, so
// the plaza matches the houses and pavements round it.
//   PLAZA.pave   [x0, x1, z0, z1] of every stretch of paving here (grass keeps off it)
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
  return { pave };
})();
